import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { z } from 'zod';
import { validateCatalogImport, catalogKey } from './catalog-import';
import { scheduleSchema, duplicatePeople, effectivePerson, type Reference, type Schedule, type Fleet } from './schedule';
import type { Database, Json } from '@/integrations/supabase/types';
import type { SupabaseClient } from '@supabase/supabase-js';
async function owner(db: SupabaseClient<Database>, userId: string){const {data,error}=await db.from('app_access').select('user_id').eq('user_id',userId).maybeSingle();if(error||!data)throw new Error('Este sistema é de uso exclusivo do proprietário.');}
async function all<T>(query:(from:number,to:number)=>PromiseLike<{data:T[]|null,error:unknown}>){const rows:T[]=[];let offset=0;for(;;){const r=await query(offset,offset+499);if(r.error)throw new Error('Não foi possível carregar os dados. Tente novamente.');if(!r.data?.length)return rows;rows.push(...r.data);offset+=r.data.length;}}
const dayInput=z.object({date:z.string().regex(/^\d{4}-\d{2}-\d{2}$/),region:z.enum(['Presidente Dutra','Colinas'])});
export const getDiscarData=createServerFn({method:'GET'}).middleware([requireSupabaseAuth]).inputValidator(dayInput).handler(async({data,context})=>{
 await owner(context.supabase,context.userId); const db=context.supabase;
 const [employees,refs,fleets,fixed,days]=await Promise.all([
 all((a,b)=>db.from('colaboradores').select('*').order('nome').order('id').range(a,b)),
 all((a,b)=>db.from('correspondencias').select('*').order('id').range(a,b)),
 all((a,b)=>db.from('frotas').select('*').order('numero').order('id').range(a,b)),
 all((a,b)=>db.from('escala_fixa').select('*').eq('mes',data.date.slice(0,7)).order('frota').order('id').range(a,b)),
 all((a,b)=>db.from('escalas').select('id,data,regiao').order('data',{ascending:false}).order('id').range(a,b))]);
 const day=days.find(x=>x.data===data.date&&x.regiao===data.region);let schedule=null;
 if(day){const r=await db.from('escalas').select('*').eq('id',day.id).single();if(r.error)throw new Error('Não foi possível carregar a escala.'); const lines=await all((a,b)=>db.from('escala_linhas').select('*').eq('escala_id',day.id).order('ordem').order('id').range(a,b));schedule={...r.data,linhas:lines};}
 const absences=await all((a,b)=>db.from('ausencias').select('*').eq('data',data.date).order('id').range(a,b));
 return {employees,refs,fleets,fixed,days,schedule,absences};
});
function prepareSchedule(data:Schedule,refs:Reference[],fleets:Fleet[]):Schedule{
 const lines=data.linhas.map(l=>{
  const fleet=fleets.find(f=>f.id===l.frota_id);
  if(fleet&&fleet.regiao!==data.regiao)throw new Error(`A frota ${l.frota} pertence a ${fleet.regiao}. Revise a separação regional.`);
  return {...l,pa:data.regiao==='Colinas',equipe:l.equipe.map(p=>effectivePerson(p,refs))};
 });
 const duplicates=duplicatePeople(lines);if(duplicates.length)throw new Error(`Colaboradores repetidos em ${data.regiao}: ${duplicates.join(', ')}. Corrija antes de salvar.`);
 return {...data,linhas:lines};
}
async function scheduleReferences(db:SupabaseClient<Database>){
 const [refs,fleets]=await Promise.all([
  all((a,b)=>db.from('correspondencias').select('*').order('id').range(a,b)),
  all((a,b)=>db.from('frotas').select('*').order('id').range(a,b))]);
 return {refs:refs as Reference[],fleets:fleets as Fleet[]};
}
export const saveSchedule=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(scheduleSchema).handler(async({data,context})=>{
 await owner(context.supabase,context.userId);const {refs,fleets}=await scheduleReferences(context.supabase);const prepared=prepareSchedule(data,refs,fleets);
 const r=await context.supabase.rpc('save_schedule',{payload:prepared as unknown as Json});if(r.error)throw new Error(r.error.message);return r.data;
});
const regionalImportSchema=z.object({escalas:z.array(scheduleSchema).min(1).max(2)}).superRefine((value,ctx)=>{
 if(new Set(value.escalas.map(s=>s.regiao)).size!==value.escalas.length)ctx.addIssue({code:'custom',message:'Cada região pode aparecer apenas uma vez.'});
 if(new Set(value.escalas.map(s=>s.data)).size!==1)ctx.addIssue({code:'custom',message:'As escalas regionais devem ter a mesma data.'});
});
export const saveRegionalImport=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(regionalImportSchema).handler(async({data,context})=>{
 await owner(context.supabase,context.userId);const {refs,fleets}=await scheduleReferences(context.supabase);const escalas=data.escalas.map(s=>prepareSchedule(s,refs,fleets));
 const r=await context.supabase.rpc('save_schedule_pair',{payload:{escalas} as unknown as Json});if(r.error)throw new Error(r.error.message);return r.data;
});
const catalogInput=z.discriminatedUnion('kind',[
 z.object({kind:z.literal('employee'),id:z.string().uuid().optional(),nome:z.string().trim().min(2).max(200),codigo:z.string().max(30),cargo:z.enum(['Motorista','Ajudante']),tipo_motorista:z.string().max(30),regiao:z.enum(['Presidente Dutra','Colinas']),situacao:z.enum(['Ativo','Afastado'])}),
 z.object({kind:z.literal('fleet'),id:z.string().uuid().optional(),numero:z.string().trim().min(1).max(30),placa:z.string().trim().min(1).max(20),tipo:z.enum(['Própria','Fretada']),regiao:z.enum(['Presidente Dutra','Colinas']),sufixo:z.string().max(3)}),
 z.object({kind:z.literal('reference'),id:z.string().uuid(),colaborador_id:z.string().uuid()}),
 z.object({kind:z.literal('absence'),data:z.string().regex(/^\d{4}-\d{2}-\d{2}$/),colaborador_id:z.string().uuid(),motivo:z.enum(['Disponível','Folga','Falta','Atestado','Afastado'])}),
 z.object({kind:z.literal('fixed'),id:z.string().uuid(),equipe:z.array(scheduleSchema.shape.linhas.element.shape.equipe.element).max(4),saida:z.string().regex(/^\d{2}:\d{2}$/)})]);
export const saveCatalog=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(catalogInput).handler(async({data,context})=>{
 await owner(context.supabase,context.userId); const db=context.supabase;let result;
 if(data.kind==='employee'){const {kind,id,...values}=data;result=id?await db.from('colaboradores').update(values).eq('id',id):await db.from('colaboradores').insert(values);}
 else if(data.kind==='fleet'){const {kind,id,...values}=data;result=id?await db.from('frotas').update(values).eq('id',id):await db.from('frotas').insert(values);}
 else if(data.kind==='reference'){const ref=await db.from('correspondencias').select('cargo').eq('id',data.id).single();const emp=await db.from('colaboradores').select('cargo').eq('id',data.colaborador_id).single();if(ref.error||emp.error||ref.data.cargo!==emp.data.cargo)throw new Error('Escolha um colaborador do mesmo cargo.');result=await db.from('correspondencias').update({colaborador_id:data.colaborador_id}).eq('id',data.id);}
 else if(data.kind==='absence'){const {kind,...values}=data;result=await db.from('ausencias').upsert(values,{onConflict:'data,colaborador_id'});}
 else result=await db.from('escala_fixa').update({equipe:data.equipe as unknown as NonNullable<Json>,saida:data.saida}).eq('id',data.id);
 if(result.error)throw new Error('Não foi possível salvar. Confira os campos e tente novamente.');return {ok:true};
});

export const importCatalog=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(validateCatalogImport).handler(async({data,context})=>{
 await owner(context.supabase,context.userId);const db=context.supabase;
 const existing=data.kind==='employees'?await all((a,b)=>db.from('colaboradores').select('*').order('id').range(a,b)):data.kind==='fleets'?await all((a,b)=>db.from('frotas').select('*').order('id').range(a,b)):await all((a,b)=>db.from('escala_fixa').select('*').eq('mes',data.rows[0]?.mes??'').order('id').range(a,b));
 if(data.kind==='fixed'){
  const {refs,fleets}=await scheduleReferences(db);const employees=await all((a,b)=>db.from('colaboradores').select('id,cargo').order('id').range(a,b));
  for(const row of data.rows){if(!fleets.some(f=>f.id===row.frota_id&&f.numero===row.frota))throw new Error('Frota não cadastrada. Reimporte a planilha.');for(const raw of row.equipe){const p=effectivePerson(raw,refs);if(!p.diarista&&!p.externo&&!employees.some(e=>e.id===p.colaborador_id&&e.cargo===(p.slot===0?'Motorista':'Ajudante')))throw new Error('Colaborador não reconhecido ou cargo incorreto.');}}
 }
 const rows=data.rows.map(row=>{const matches=existing.filter(e=>catalogKey(data.kind,e)===catalogKey(data.kind,row));if(matches.length>1)throw new Error('Cadastro ambíguo. Corrija os registros repetidos antes de importar.');return {...row,...(matches[0]?{id:matches[0].id}:{})};});
 const result=await db.rpc('import_catalog',{payload:{kind:data.kind,rows} as unknown as Json});if(result.error)throw new Error('Não foi possível importar. Nenhum cadastro foi alterado. Confira a planilha e tente novamente.');return {count:result.data};
});

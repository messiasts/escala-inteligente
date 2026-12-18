import { z } from 'zod';
export const personSchema = z.object({ slot: z.number().int().min(0).max(3), nome: z.string().max(200), codigo: z.string().max(30).default(''), colaborador_id: z.string().uuid().nullable().default(null), diarista: z.boolean().default(false), externo: z.boolean().default(false) });
export const lineSchema = z.object({ id: z.string().uuid(), frota_id: z.string().uuid().nullable().default(null), frota: z.string().min(1).max(40), placa: z.string().max(20), saida: z.string().regex(/^\d{2}:\d{2}$/), mapa: z.string().max(80), rota: z.string().max(200), notas: z.string().max(1000), pa: z.boolean(), parada: z.boolean(), equipe: z.array(personSchema).max(4) });
export const scheduleSchema = z.object({ data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), regiao: z.enum(['Presidente Dutra','Colinas']), pa: z.string().max(1000), avulsos: z.array(personSchema).max(500), linhas: z.array(lineSchema).min(1).max(200), substituir: z.boolean().default(false) });
export type Person = z.infer<typeof personSchema>;
export type Line = z.infer<typeof lineSchema>;
export type Schedule = z.infer<typeof scheduleSchema>;
export type Region = Schedule['regiao'];
export interface Employee { id: string; codigo: string; nome: string; cargo: string; tipo_motorista: string; regiao: string; situacao: string; admissao: string | null }
export interface Reference { id: string; codigo: string; nome: string; nome_curto: string; cargo: string; colaborador_id: string | null }
export interface Fleet { id: string; numero: string; placa: string; tipo: string; regiao: string; sufixo: string }
export const normalize = (v: unknown) => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toUpperCase().replace(/\s+/g,' ');
export const clean = (v: unknown) => v == null || String(v).startsWith('#') ? '' : String(v).trim();
export function resolvePerson(code: string, name: string, slot: number, refs: Reference[], employees: Employee[]): Person {
 const cargo=slot===0?'Motorista':'Ajudante';
 const ref=refs.find(r=>r.codigo===code&&r.cargo===cargo) ?? refs.find(r=>r.cargo===cargo&&[normalize(r.nome),normalize(r.nome_curto)].includes(normalize(name)));
 const exact=employees.filter(e=>e.cargo===cargo&&normalize(e.nome)===normalize(name));
 return {slot,nome:name,codigo:code,colaborador_id:ref?.colaborador_id??(exact.length===1?exact[0]?.id??null:null),diarista:normalize(name).includes('DIARISTA'),externo:normalize(name)==='FRET'};
}
export function effectivePerson(p: Person, refs: Reference[]): Person { const ref=refs.find(r=>r.codigo===p.codigo&&r.cargo===(p.slot===0?'Motorista':'Ajudante')); return p.colaborador_id || p.diarista || p.externo ? p : {...p,colaborador_id:ref?.colaborador_id??null}; }
export function duplicatePeople(lines: Line[], refs: Reference[]=[]): string[] {
 const seen=new Set<string>(); const duplicates=new Set<string>();
 for(const l of lines.filter(x=>!x.parada)) for(const raw of l.equipe){const p=effectivePerson(raw,refs); if(p.externo)continue; const key=p.colaborador_id??(p.diarista?normalize(p.nome):`${p.slot===0?'Motorista':'Ajudante'}:${p.codigo||normalize(p.nome)}`); if(seen.has(key))duplicates.add(p.nome); seen.add(key);}
 return [...duplicates];
}
export function missingDrivers(lines: Line[]) {return lines.filter(l=>!l.parada&&!l.equipe.some(p=>p.slot===0&&p.nome.trim())).map(l=>l.frota);}
export function outsideEmployees(employees: Employee[],lines: Line[],refs: Reference[],region: string){const ids=new Set(lines.filter(l=>!l.parada).flatMap(l=>l.equipe.map(p=>effectivePerson(p,refs).colaborador_id)));return employees.filter(e=>e.regiao===region&&!ids.has(e.id));}
export function manualPerson(name: string, slot: number, kind: 'Diarista'|'Freteiro'): Person {
 return {slot,nome:name.trim(),codigo:'',colaborador_id:null,diarista:kind==='Diarista',externo:kind==='Freteiro'};
}
export function splitScheduleByRegion(schedule: Schedule, fleets: Fleet[], employees: Employee[]): Record<Region,Schedule> {
 const build=(region:Region):Schedule=>{
  const regionalLines=schedule.linhas.filter(line=>{
   const fleet=fleets.find(f=>f.id===line.frota_id)??fleets.find(f=>normalize(f.numero)===normalize(line.frota)&&(line.frota!=='FRET'||normalize(f.placa)===normalize(line.placa)));
   const lineRegion:Region=fleet?.regiao==='Colinas'||fleet?.regiao==='Presidente Dutra'?fleet.regiao:line.pa?'Colinas':schedule.regiao;
   return lineRegion===region;
  }).map(line=>({...line,pa:region==='Colinas'}));
  const avulsos=schedule.avulsos.filter(person=>{
   const employee=employees.find(e=>e.id===person.colaborador_id);
   return (employee?.regiao??schedule.regiao)===region;
  });
  return {...schedule,regiao:region,linhas:regionalLines,avulsos,substituir:false};
 };
 return {'Presidente Dutra':build('Presidente Dutra'),Colinas:build('Colinas')};
}
export function parseRows(rows: unknown[][], refs: Reference[], employees: Employee[], fleets: Fleet[], region: Region): Schedule {
 const hi=rows.findIndex(r=>r.some(v=>normalize(v)==='FROTA')&&r.some(v=>normalize(v)==='MOTORISTA'));
 if(hi<0)throw new Error('Não encontrei os títulos Frota e Motorista. Use o modelo da escala do dia.');
 const header=rows[hi]??[]; const index=new Map(header.map((v,i)=>[normalize(v),i]));
 const dateValue=rows.slice(0,hi).flat().find(v=>v instanceof Date||/^\d{2}[./]\d{2}[./]\d{2,4}$/.test(clean(v)));
 let date=''; if(dateValue instanceof Date)date=`${dateValue.getUTCFullYear()}-${String(dateValue.getUTCMonth()+1).padStart(2,'0')}-${String(dateValue.getUTCDate()).padStart(2,'0')}`;
 else if(dateValue){const parts=clean(dateValue).split(/[./]/);date=`${parts[2]?.length===2?'20':''}${parts[2]}-${parts[1]}-${parts[0]}`;}
 if(!date)throw new Error('A planilha não tem uma data válida no topo.');
 const pa=clean(rows.slice(0,hi).flat().find(v=>normalize(v).includes('FROTAS PA'))).split(':').slice(1).join(':').trim();
 const paKeys=pa.split('-').map(normalize); let parada=false; const linhas: Line[]=[];const avulsos: Person[]=[];
 for(const row of rows.slice(hi+1)){
  if(row.some(v=>normalize(v)==='FORA DA ESCALA')){parada=true;continue;}
  const get=(h:string)=>row[index.get(h)??-1]; const f=clean(get('FROTA')); if(normalize(f)==='FROTA')continue;
  const equipe: Person[]=[];
  ['MOTORISTA','AJUDANTE 1','AJUDANTE 2','AJUDANTE 3'].forEach((h,slot)=>{const name=clean(get(h));if(!name)return;const i=index.get(h);const code=slot<3&&i!==undefined?clean(row[i-1]):'';equipe.push(resolvePerson(code,name,slot,refs,employees));});
  if(!f){if(parada)avulsos.push(...equipe);continue;}
  const frota=/^\d+$/.test(f)?f.padStart(2,'0'):f; const placa=clean(get('PLACA')); const fleet=fleets.find(x=>normalize(x.numero)===normalize(frota)&&(frota!=='FRET'||normalize(x.placa)===normalize(placa)));
  const t=get('SAÍDA'); let saida='07:15'; if(t instanceof Date)saida=`${String(t.getUTCHours()).padStart(2,'0')}:${String(t.getUTCMinutes()).padStart(2,'0')}`;else if(typeof t==='number'){const m=Math.round(t*1440);saida=`${String(Math.floor(m/60)%24).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`;}else if(/^\d{2}:\d{2}/.test(clean(t)))saida=clean(t).slice(0,5);
  linhas.push({id:crypto.randomUUID(),frota_id:fleet?.id??null,frota,placa,saida,mapa:clean(get('MAPA')),rota:clean(get('ROTA')),notas:clean(get('NOTAS')),pa:paKeys.includes(normalize(frota)),parada,equipe});
 }
 return scheduleSchema.parse({data:date,regiao:region,pa,linhas,avulsos,substituir:false});
}

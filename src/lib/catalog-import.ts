import { z } from 'zod';
import { normalize, clean, resolvePerson, personSchema, type Employee, type Fleet, type Reference, type Region } from './schedule';
const regionSchema=z.enum(['Presidente Dutra','Colinas']);
const employee=z.object({codigo:z.string().trim().min(1).max(30),nome:z.string().trim().min(2).max(200),cargo:z.enum(['Motorista','Ajudante']),tipo_motorista:z.string().max(30),regiao:regionSchema,situacao:z.enum(['Ativo','Afastado'])});
const fleet=z.object({numero:z.string().min(1).max(30),placa:z.string().min(1).max(20),tipo:z.enum(['Própria','Fretada']),regiao:regionSchema,sufixo:z.string().max(3)});
const fixed=z.object({mes:z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),frota_id:z.string().uuid(),frota:z.string().min(1).max(30),saida:z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),equipe:z.array(personSchema).max(4)});
export const catalogImportSchema=z.discriminatedUnion('kind',[
 z.object({kind:z.literal('employees'),rows:z.array(employee).min(1).max(500)}),
 z.object({kind:z.literal('fleets'),rows:z.array(fleet).min(1).max(500)}),
 z.object({kind:z.literal('fixed'),rows:z.array(fixed).min(1).max(500)}),
]);
export type CatalogImport=z.infer<typeof catalogImportSchema>;
export type CatalogKind=CatalogImport['kind'];
export const catalogHeaders:Record<CatalogKind,string[]>= {
 employees:['Código','Nome completo','Cargo','Tipo motorista','Região','Situação'],
 fleets:['Frota','Placa','Tipo','Região','Sufixo'],
 fixed:['Frota','Placa','Saída','Motorista','Ajudante 1','Ajudante 2','Ajudante 3'],
};
export function catalogKey(kind:CatalogKind,row:Record<string,unknown>):string {
 if(kind==='employees')return [row['codigo'],row['cargo'],row['regiao']].map(normalize).join('|');
 if(kind==='fleets')return [row['numero'],row['regiao'],normalize(row['numero'])==='FRET'?row['placa']:''].map(normalize).join('|');
 return `${row['mes']}|${row['frota_id']}`;
}
export function validateCatalogImport(input:unknown):CatalogImport {
 const data=catalogImportSchema.parse(input);const keys=new Set<string>();
 for(const row of data.rows){const key=catalogKey(data.kind,row);if(keys.has(key))throw new Error('Há cadastros repetidos na planilha. Corrija antes de importar.');keys.add(key);}
 return data;
}
export function parseCatalogRows(kind:CatalogKind,rows:unknown[][],region:Region,month:string,employees:Employee[],fleets:Fleet[],refs:Reference[]):CatalogImport {
 const hi=rows.findIndex(r=>kind==='employees'?r.some(v=>['NOME','NOME COMPLETO','EMPREGADO','NOME DO EMPREGADO'].includes(normalize(v))):r.some(v=>normalize(v)==='FROTA')&&(kind!=='fixed'||r.some(v=>normalize(v)==='MOTORISTA')));
 if(hi<0)throw new Error('Títulos não encontrados. Use o modelo disponível nesta tela.');
 const heads=(rows[hi]??[]).map(normalize);const get=(r:unknown[],...names:string[])=>clean(r[heads.findIndex(h=>names.includes(h))]);
 const result:Record<string,unknown>[]=[];
 for(const [offset,r] of rows.slice(hi+1).entries()){
  if(r.every(v=>!clean(v)))continue;
  if(r.some(v=>normalize(v)==='FORA DA ESCALA'))break;
  if(r.some(v=>normalize(v)==='FROTA')||r.some(v=>normalize(v)==='NOME COMPLETO'))continue;
  const reg=get(r,'REGIAO')||region;const regNormalized=normalize(reg);const regiao=regNormalized==='COLINAS'?'Colinas':regNormalized==='PRESIDENTE DUTRA'?'Presidente Dutra':reg;
  try {
   if(kind==='employees'){
    const cargoRaw=normalize(get(r,'CARGO','FUNCAO'));const cargo=cargoRaw.includes('MOTORISTA')?'Motorista':cargoRaw.includes('AJUDANTE')?'Ajudante':cargoRaw;
    const situacaoRaw=normalize(get(r,'SITUACAO','STATUS')||'Ativo');
    result.push(employee.parse({codigo:get(r,'CODIGO','COD','MATRICULA'),nome:get(r,'NOME COMPLETO','NOME','EMPREGADO','NOME DO EMPREGADO'),cargo,tipo_motorista:get(r,'TIPO MOTORISTA','TIPO')||(cargoRaw.includes('PUXADOR')?'Puxador':cargo==='Motorista'?'Caminhão':''),regiao,situacao:situacaoRaw==='ATIVO'?'Ativo':situacaoRaw==='AFASTADO'?'Afastado':situacaoRaw}));
   }else{
    const raw=get(r,'FROTA');const numero=/^\d+$/.test(raw)?raw.padStart(2,'0'):raw;
    if(kind==='fleets'){const type=normalize(get(r,'TIPO')||'Própria');result.push(fleet.parse({numero,placa:get(r,'PLACA'),tipo:type==='PROPRIA'?'Própria':type==='FRETADA'?'Fretada':type,regiao,sufixo:get(r,'SUFIXO','MARCACAO')||numero.match(/\((N|TN)\)/)?.[1]||''}));}
    else{
     const candidates=fleets.filter(f=>normalize(f.numero)===normalize(numero)&&(normalize(numero)!=='FRET'||normalize(f.placa)===normalize(get(r,'PLACA'))));
     if(candidates.length!==1)throw new Error(`Frota ${numero} não encontrada ou ambígua. Cadastre a frota primeiro.`);
     const equipe=[0,1,2,3].flatMap(slot=>{const h=slot===0?'MOTORISTA':`AJUDANTE ${slot}`;const name=get(r,h);if(!name)return [];const idx=heads.indexOf(h);const p=resolvePerson(idx>0?clean(r[idx-1]):'',name,slot,refs,employees);if(!p.colaborador_id&&!p.diarista&&!p.externo)throw new Error(`Nome não reconhecido: ${name}. Confirme o cadastro ou a correspondência.`);return [p];});
     const time=r[heads.indexOf('SAIDA')];let saida=get(r,'SAIDA')||'07:15';if(time instanceof Date)saida=time.toISOString().slice(11,16);else if(typeof time==='number'){const minutes=Math.round(time*1440);saida=`${String(Math.floor(minutes/60)%24).padStart(2,'0')}:${String(minutes%60).padStart(2,'0')}`;}
     result.push(fixed.parse({mes:month,frota_id:candidates[0]?.id,frota:numero,saida,equipe}));
    }
   }
  }catch(error){throw new Error(`Linha ${hi+offset+2}: ${error instanceof z.ZodError?'Confira os campos obrigatórios, cargo, região e situação.':error instanceof Error?error.message:'Dados inválidos.'}`);}
 }
 return validateCatalogImport({kind,rows:result});
}
export async function readCatalog(file:File,kind:CatalogKind,region:Region,month:string,employees:Employee[],fleets:Fleet[],refs:Reference[]) {
 if(!file.name.toLowerCase().endsWith('.xlsx')||file.size>15*1024*1024)throw new Error('Selecione um arquivo .xlsx de até 15 MB.');
 const read=(await import('read-excel-file/browser')).default;const sheets=await read(file);const sheet=sheets.find(s=>normalize(s.sheet)===(kind==='fixed'?'FIXA':kind==='employees'?'COLABORADORES':'FROTAS'))??sheets[0];
 return parseCatalogRows(kind,sheet?.data??[],region,month,employees,fleets,refs);
}
export async function catalogTemplate(kind:CatalogKind) {
 const ExcelJS=await import('exceljs');const book=new ExcelJS.Workbook();const sheet=book.addWorksheet(kind==='fixed'?'FIXA':kind==='employees'?'Colaboradores':'Frotas');sheet.addRow(catalogHeaders[kind]);sheet.getRow(1).font={bold:true};sheet.columns.forEach(c=>{c.width=25;});const buffer=await book.xlsx.writeBuffer();return new Blob([buffer as BlobPart],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}

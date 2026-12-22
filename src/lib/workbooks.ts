import type { Schedule, Reference, Employee, Fleet, Line, Region } from './schedule';
import { parseRows } from './schedule';

export interface ExportOutside {
  nome: string;
  codigo?: string;
  cargo: string;
  motivo: string;
  frota?: string;
  avulso?: boolean;
}

export async function readSchedule(file: File, refs: Reference[], employees: Employee[], fleets: Fleet[], region: Region) {
  if (!file.name.toLowerCase().endsWith('.xlsx')) throw new Error('Selecione uma planilha Excel .xlsx.');
  if (file.size > 15 * 1024 * 1024) throw new Error('O arquivo deve ter até 15 MB.');
  const readXlsxFile = (await import('read-excel-file/browser')).default;
  const sheets = await readXlsxFile(file);
  const sheet = sheets.find(item => item.sheet === 'FIXA') ?? sheets[0];
  if (!sheet?.data.length) throw new Error('A planilha está vazia.');
  return parseRows(sheet.data, refs, employees, fleets, region);
}

const BLUE = 'FF1C3F94';
const BLUE_DARK = 'FF102A63';
const BLUE_SOFT = 'FFEAF0FC';
const ICE = 'FFF6F8FC';
const WHITE = 'FFFFFFFF';
const TEXT = 'FF17223B';
const MUTED = 'FF667085';
const BORDER = 'FFD9E0EC';
const YELLOW = 'FFFFE89B';
const GREEN = 'FFE7F6EF';
const RED = 'FFFDECEA';

export interface RegionalExport { schedule: Schedule; lines: Line[]; outside: ExportOutside[] }
export function groupOutside(outside:ExportOutside[]) {
 return [...outside].sort((a,b)=>a.motivo.localeCompare(b.motivo,'pt-BR')||a.cargo.localeCompare(b.cargo,'pt-BR')||a.nome.localeCompare(b.nome,'pt-BR'));
}
export async function exportRegionalSchedules(regions:RegionalExport[]) {
 const ExcelJS=await import('exceljs');const book=new ExcelJS.Workbook();book.creator='Discar Escalas';book.company='Ambev Discar';
 for(const region of ['Presidente Dutra','Colinas'] as Region[]){
  const data=regions.find(r=>r.schedule.regiao===region);if(!data)throw new Error('Carregue as duas regiões antes de exportar.');
  const {schedule,lines}=data;const active=lines.filter(l=>!l.parada);const parked=lines.filter(l=>l.parada);
  const outside=groupOutside([...data.outside,...schedule.avulsos.map(p=>({nome:p.nome,codigo:p.codigo,cargo:p.slot===0?'Motorista':'Ajudante',motivo:'Disponível',avulso:true}))]);
  const sheet=book.addWorksheet(region==='Colinas'?'COLINAS':'P. DUTRA',{views:[{state:'frozen',ySplit:6,showGridLines:false}]});
  const color=(row:import('exceljs').Row,bg:string,fg=TEXT,bold=false)=>{row.eachCell({includeEmpty:true},cell=>{cell.font={name:'Arial',size:10,bold,color:{argb:fg}};cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:bg}};cell.alignment={vertical:'middle',wrapText:true};cell.border={bottom:{style:'thin',color:{argb:BORDER}}};});};
  const banner=(text:string)=>{const row=sheet.addRow([text]);sheet.mergeCells(row.number,1,row.number,15);row.height=26;color(row,BLUE_SOFT,BLUE,true);return row;};
  sheet.mergeCells('A1:O2');const title=sheet.getCell('A1');title.value=`AMBEV DISCAR • ${region.toUpperCase()}`;title.font={name:'Montserrat Alternates',size:20,bold:true,color:{argb:WHITE}};title.fill={type:'pattern',pattern:'solid',fgColor:{argb:BLUE}};title.alignment={vertical:'middle',indent:1};sheet.getRow(1).height=25;sheet.getRow(2).height=20;
  sheet.mergeCells('A3:O3');sheet.getCell('A3').value=`${schedule.data.split('-').reverse().join('/')} • ${active.length} em rota • ${parked.length} paradas • ${outside.length} fora da escala`;sheet.getRow(3).height=24;sheet.getCell('A3').font={name:'Arial',size:11,color:{argb:MUTED}};
  sheet.mergeCells('A4:O4');sheet.getCell('A4').value='Diaristas: amarelo • Freteiros: azul • Códigos da escala ao lado dos nomes • Use os filtros da tabela';sheet.getCell('A4').font={size:9,color:{argb:MUTED}};
  banner('OPERAÇÃO DO DIA • FROTAS E EQUIPES');
  const headers=['Frota','Placa','Saída','Mapa','Cód. Motorista','Motorista','Cód. Ajudante 1','Ajudante 1','Cód. Ajudante 2','Ajudante 2','Cód. Ajudante 3','Ajudante 3','Rota','Situação','Identificação'];
  const values=[...active,...parked].map(l=>{const team=[0,1,2,3].flatMap(slot=>{const p=l.equipe.find(p=>p.slot===slot);return [p?.codigo??'',p?.nome??''];});return [l.frota,l.placa,l.saida,l.mapa,...team,l.rota,l.parada?'Parada':'Em rota',l.pa?'PA • Colinas':l.frota==='FRET'?'Fretada':'Própria'];});
  sheet.addTable({name:region==='Colinas'?'EquipeColinas':'EquipePD',ref:'A6',headerRow:true,totalsRow:false,style:{theme:'TableStyleMedium2',showRowStripes:true},columns:headers.map(name=>({name,filterButton:true})),rows:values});
  color(sheet.getRow(6),BLUE_DARK,WHITE,true);sheet.getRow(6).height=30;
  [...active,...parked].forEach((l,index)=>{const row=sheet.getRow(index+7);row.height=38;color(row,index%2?ICE:WHITE);l.equipe.forEach(p=>{if(p.diarista||p.externo)row.getCell(6+p.slot*2).fill={type:'pattern',pattern:'solid',fgColor:{argb:p.diarista?YELLOW:BLUE_SOFT}};});row.getCell(14).fill={type:'pattern',pattern:'solid',fgColor:{argb:l.parada?YELLOW:GREEN}};});
  sheet.addRow([]);banner('FORA DA ESCALA • ORGANIZADO POR MOTIVO E CARGO');
  let group='';for(const p of outside){const key=`${p.motivo} • ${p.cargo}`;if(key!==group){group=key;banner(`${key.toUpperCase()} • ${outside.filter(x=>x.motivo===p.motivo&&x.cargo===p.cargo).length} pessoas`);const row=sheet.addRow(['Código','Colaborador','Cargo','Motivo','Frota parada','Origem']);color(row,BLUE_DARK,WHITE,true);row.height=25;}
   const row=sheet.addRow([p.codigo??'',p.nome,p.cargo,p.motivo,p.frota??'',p.avulso?'Avulso':'Cadastro']);color(row,p.motivo==='Falta'?RED:p.motivo==='Disponível'?GREEN:YELLOW);row.height=38;

  }
  if(!outside.length)sheet.addRow(['Nenhum colaborador fora da escala.']);
  [12,38,14,16,13,38,13,38,13,38,13,38,34,14,20].forEach((width,i)=>{sheet.getColumn(i+1).width=width;});
  sheet.pageSetup={orientation:'landscape',paperSize:9,fitToPage:true,fitToWidth:1,fitToHeight:0,margins:{left:.2,right:.2,top:.3,bottom:.3,header:.1,footer:.1}};sheet.headerFooter.oddFooter='&LAmbev Discar&C&P de &N&R'+schedule.data;
 }
 const buffer=await book.xlsx.writeBuffer();return new Blob([buffer as BlobPart],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
export async function exportSchedule(schedule:Schedule,lines:Line[],outside:ExportOutside[]) {
 const other:Region=schedule.regiao==='Colinas'?'Presidente Dutra':'Colinas';
 return exportRegionalSchedules([{schedule,lines,outside},{schedule:{...schedule,regiao:other,linhas:[],avulsos:[]},lines:[],outside:[]}]);
}

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export async function deliverFile(blob: Blob, name: string) {
  const file = new File([blob], name, { type: blob.type });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: name }); return; }
    catch (error) { if ((error as DOMException).name === 'AbortError') return; }
  }
  downloadBlob(blob, name);
}

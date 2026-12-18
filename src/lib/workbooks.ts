import type { Schedule, Reference, Employee, Fleet, Line } from './schedule';
import { parseRows } from './schedule';
export async function readSchedule(file: File,refs:Reference[],employees:Employee[],fleets:Fleet[],region:'Presidente Dutra'|'Colinas'){
 if(!file.name.toLowerCase().endsWith('.xlsx'))throw new Error('Selecione uma planilha Excel .xlsx.');
 if(file.size>15*1024*1024)throw new Error('O arquivo deve ter até 15 MB.');
 const ExcelJS=await import('exceljs');const workbook=new ExcelJS.Workbook();await workbook.xlsx.load(await file.arrayBuffer());
 const ws=workbook.getWorksheet('FIXA')??workbook.worksheets[0];if(!ws)throw new Error('A planilha está vazia.');
 const rows:unknown[][]=[];ws.eachRow({includeEmpty:true},row=>{const cells:unknown[]=[];for(let i=1;i<=ws.columnCount;i++){const v=row.getCell(i).value;cells.push(v&&typeof v==='object'&&!(v instanceof Date)?'result' in v?v.result:'richText' in v?v.richText.map(x=>x.text).join(''):'text' in v?v.text:null:v);}rows.push(cells);});
 return parseRows(rows,refs,employees,fleets,region);
}
export async function exportSchedule(date:string,region:string,lines:Line[],outside:{nome:string;cargo:string;motivo:string}[]){
 const ExcelJS=await import('exceljs');const w=new ExcelJS.Workbook();const s=w.addWorksheet('Escala do dia');
 s.mergeCells('A1:J1');s.getCell('A1').value=`AMBEV DISCAR • ESCALA DE DISTRIBUIÇÃO • ${date.split('-').reverse().join('/')} • ${region}`;s.getCell('A1').font={bold:true,size:14,color:{argb:'FF1C3F94'}};s.getRow(1).height=30;
 s.addRow(['Frota','Placa','Saída','Mapa','Motorista','Ajudante 1','Ajudante 2','Ajudante 3','Rota','Notas']);
 const add=(l:Line)=>{const team=[0,1,2,3].map(slot=>l.equipe.find(p=>p.slot===slot));const r=s.addRow([l.frota,l.placa,l.saida,l.mapa,...team.map(p=>p?.nome??''),l.rota,l.notas]);team.forEach((p,i)=>{if(p?.diarista)r.getCell(i+5).fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFFFE89B'}};});if(l.pa)r.getCell(1).font={bold:true,color:{argb:'FF1C3F94'}};};
 lines.filter(l=>!l.parada).forEach(add);s.addRow([]);const label=s.addRow(['FORA DA ESCALA — FROTAS PARADAS']);label.font={bold:true,color:{argb:'FF1C3F94'}};lines.filter(l=>l.parada).forEach(add);s.addRow([]);const h=s.addRow(['COLABORADOR','CARGO','MOTIVO']);h.font={bold:true};outside.forEach(p=>s.addRow([p.nome,p.cargo,p.motivo]));
 s.columns.forEach((c,i)=>{c.width=[13,14,10,12,26,26,26,26,32,30][i]??20;});s.eachRow((r,n)=>{r.font={name:'Arial',size:10,...r.font};r.alignment={vertical:'middle',wrapText:true};if(n===2){r.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF1C3F94'}};r.font={name:'Arial',bold:true,color:{argb:'FFFFFFFF'}};}else if(n>2&&n%2===1&&!r.getCell(1).value?.toString().startsWith('FORA'))r.eachCell(c=>{if(c.fill?.type!=='pattern'||!c.fill.fgColor)c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFF4F6FA'}};});});s.views=[{state:'frozen',ySplit:2}];s.pageSetup={orientation:'landscape',paperSize:9,fitToPage:true,fitToWidth:1,fitToHeight:0};
 const buffer=await w.xlsx.writeBuffer();return new Blob([buffer as BlobPart],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
export function downloadBlob(blob:Blob,name:string){const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}

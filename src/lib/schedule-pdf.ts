import type { Line, Region } from './schedule';
import { groupOutside, type ExportOutside } from './workbooks';
export async function generateSchedulePdf(date:string,region:Region,lines:Line[],outside:ExportOutside[],includeOutside:boolean){
 const {PDFDocument,StandardFonts,rgb}=await import('pdf-lib');const doc=await PDFDocument.create();const page=doc.addPage([841.89,595.28]);const font=await doc.embedFont(StandardFonts.Helvetica);const bold=await doc.embedFont(StandardFonts.HelveticaBold);const blue=rgb(.11,.25,.58);const pale=rgb(.92,.95,.99);const ink=rgb(.09,.14,.23);const white=rgb(1,1,1);
 const safe=(v:string)=>v.replace(/[^\u0020-\u00ff]/g,'-');
 page.drawRectangle({x:20,y:519,width:802,height:56,color:blue});page.drawText('AMBEV DISCAR - ESCALA DO DIA',{x:32,y:548,size:17,font:bold,color:white});page.drawText(`${region} - ${date.split('-').reverse().join('/')}`,{x:32,y:531,size:11,font,color:white});
 const active=lines.filter(l=>!l.parada);const parked=includeOutside?lines.filter(l=>l.parada):[];const people=includeOutside?groupOutside(outside):[];
 type Row={cells:string[];header?:boolean;yellow?:boolean};const rows:Row[]=[{cells:['Frota','Placa','Saída','Mapa','Motorista','Ajudante 1','Ajudante 2','Ajudante 3','Rota'],header:true}];
 const name=(l:Line,slot:number)=>{const p=l.equipe.find(p=>p.slot===slot);return p?`${p.codigo?`${p.codigo} - `:''}${p.nome}`:'-';};
 for(const l of active)rows.push({cells:[l.frota,l.placa,l.saida,l.mapa,name(l,0),name(l,1),name(l,2),name(l,3),l.rota],yellow:l.equipe.some(p=>p.diarista)});
 if(parked.length){rows.push({cells:['FROTAS PARADAS','','','','','','','',''],header:true});for(const l of parked)rows.push({cells:[l.frota,l.placa,l.saida,'',name(l,0),name(l,1),name(l,2),name(l,3),'']});}
 if(people.length){rows.push({cells:['FORA DA ESCALA','Código','Cargo','Motivo','Colaborador','Frota','','',''],header:true});for(const p of people)rows.push({cells:['',p.codigo??'',p.cargo,p.motivo,p.nome,p.frota??'','','','']});}
 const widths=[40,66,35,48,135,115,115,115,33];
 const available=477;const rowHeight=Math.min(24,available/Math.max(1,rows.length));const size=Math.min(8.2,Math.max(3,rowHeight/2.7));let y=510;
 const wrap=(text:string,width:number)=>{const words=safe(text).split(' ');const result:string[]=[];let line='';for(const word of words){if(font.widthOfTextAtSize(`${line} ${word}`,size)>width-5&&line){result.push(line);line=word;}else line=line?`${line} ${word}`:word;}if(line)result.push(line);return result;};
 // All rows share a page; reduce the type size to keep long names inside their cells.
 for(const [index,row] of rows.entries()){page.drawRectangle({x:20,y:y-rowHeight,width:802,height:rowHeight,color:row.header?blue:row.yellow?rgb(1,.95,.72):index%2?pale:white});let x=20;row.cells.forEach((cell,i)=>{const width=widths[i]??33;const text=wrap(cell,width);const lineSize=Math.min(size,(rowHeight-3)/Math.max(1,text.length));for(const [j,line] of text.entries())page.drawText(line,{x:x+3,y:y-3-lineSize-j*lineSize,size:lineSize,font:row.header?bold:font,color:row.header?white:ink,maxWidth:width-5});x+=width;});y-=rowHeight;}
 page.drawText('Discar Escalas - Diaristas em amarelo - Documento do dia',{x:20,y:15,size:7,font,color:ink});doc.setTitle(`Escala ${date} - ${region}`);return new Blob([await doc.save() as BlobPart],{type:'application/pdf'});
}

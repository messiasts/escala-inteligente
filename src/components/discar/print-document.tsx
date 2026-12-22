import type { Line, Region } from '@/lib/schedule';
import { groupOutside, type ExportOutside } from '@/lib/workbooks';
interface PrintDocumentProps { date:string;region:Region;lines:Line[];logoUrl:string;preview?:boolean;includeOutside?:boolean;outside?:ExportOutside[] }
export function PrintDocument({date,region,lines,logoUrl,preview=false,includeOutside=false,outside=[]}:PrintDocumentProps){
 const active=lines.filter(l=>!l.parada);const parked=lines.filter(l=>l.parada);const third=active.some(l=>l.equipe.some(p=>p.slot===3&&p.nome));
 const formatted=date.split('-').reverse().join('/');
 return <section data-testid={preview?'print-preview':'print-document'} className={`${preview?'print-preview':'print-root'} print-document`}>
 <header className="print-header"><div className="print-brand"><img src={logoUrl} alt="Ambev Discar"/><div><h1>Escala do dia</h1><p>Distribuição • Ambev Discar</p></div></div><div className="print-region"><strong>{region}</strong><span>{formatted} • {active.length} frotas em rota</span></div></header>
 <section className="print-section"><table className="print-table"><thead><tr><th>Frota</th><th>Placa</th><th>Saída</th><th>Mapa</th><th>Motorista</th><th>Ajudante 1</th><th>Ajudante 2</th>{third&&<th>Ajudante 3</th>}<th>Rota</th></tr></thead><tbody>{active.map(l=><tr key={l.id}><td>{l.frota}{l.pa&&<span className="print-pa">PA</span>}</td><td>{l.placa||'—'}</td><td>{l.saida}</td><td>{l.mapa||'—'}</td>{[0,1,2,...(third?[3]:[])].map(slot=>{const p=l.equipe.find(p=>p.slot===slot);return <td key={slot}><span className={p?.diarista?'print-person print-diarista':p?.externo?'print-person print-freteiro':'print-person'}>{p?.codigo&&<small>{p.codigo} • </small>}{p?.nome||'—'}</span></td>;})}<td>{l.rota||'—'}</td></tr>)}</tbody></table></section>
 {includeOutside&&<section className="print-section"><h2 className="text-xs mb-1">Fora da escala</h2>{parked.length>0&&<p className="text-[8px] mb-1">Frotas paradas: {parked.map(l=>l.frota).join(', ')}</p>}<div className="print-outside-grid">{groupOutside(outside).map((p,i)=><div key={i}><strong>{p.motivo} • {p.cargo}</strong><span>{p.codigo?`${p.codigo} • `:''}{p.nome}{p.frota?` • Frota ${p.frota}`:''}</span></div>)}</div></section>}
 <footer className="print-footer"><span>Discar Escalas • {formatted}</span><span>Diaristas em amarelo • Freteiros em azul</span></footer></section>;
}
export function printDay(){
 const doc=document.querySelector<HTMLElement>('[data-testid="print-document"]');if(!doc)return;
 doc.style.display='block';doc.style.position='absolute';doc.style.width='281mm';doc.style.setProperty('zoom','1');
 const scale=Math.min(1,(194*96/25.4-2)/doc.getBoundingClientRect().height);
 doc.style.setProperty('--print-scale',String(scale));doc.style.removeProperty('display');doc.style.removeProperty('position');doc.style.removeProperty('width');doc.style.removeProperty('zoom');window.print();
}

import { describe,it,expect } from 'vitest';
import { parseRows, resolvePerson, duplicatePeople, outsideEmployees, type Employee, type Line, type Reference } from '../lib/schedule';
import day17 from './fixtures/day-17.json';
import day18 from './fixtures/day-18.json';
const rows=(raw:unknown[][])=>raw.map(r=>r.map(v=>v&&typeof v==='object'&&'date' in v?new Date(String(v.date)):v));
const emp=(id:string,cargo:string):Employee=>({id,codigo:'1',nome:id,cargo,tipo_motorista:'',regiao:'Presidente Dutra',situacao:'Ativo',admissao:null});
const refs:Reference[]=[{id:'r1',codigo:'3',nome:'Motorista',nome_curto:'Motorista',cargo:'Motorista',colaborador_id:'driver'},{id:'r2',codigo:'3',nome:'Ajudante',nome_curto:'Ajudante',cargo:'Ajudante',colaborador_id:'helper'}];
describe('Modelo Discar',()=>{
 it('18.12 separa 31 frotas em rota, 4 paradas e 7 avulsos',()=>{const s=parseRows(rows(day18),[],[],[],'Presidente Dutra');expect(s.data).toBe('2026-12-18');expect(s.linhas.filter(l=>!l.parada)).toHaveLength(31);expect(s.linhas.filter(l=>l.parada)).toHaveLength(4);expect(s.avulsos).toHaveLength(7);expect(s.linhas.find(l=>l.frota==='12(N)')?.equipe).toHaveLength(3);expect(s.linhas.every(l=>!l.mapa.includes('#')&&!l.rota.includes('#'))).toBe(true);});
 it('17.12 aceita ajudante 3 e mantém 36 frotas em rota',()=>{const s=parseRows(rows(day17),[],[],[],'Presidente Dutra');expect(s.linhas.filter(l=>!l.parada)).toHaveLength(36);expect(s.linhas.some(l=>l.equipe.some(p=>p.slot===3&&p.diarista))).toBe(true);expect(s.linhas.find(l=>l.frota==='01(N)')?.rota).toBe('SENADOR ALEXANDRE COSTA 01');});
 it('PA vem da lista exata do topo, sem marcar números por trecho',()=>{const s=parseRows(rows(day18),[],[],[],'Presidente Dutra');expect(s.linhas.filter(l=>l.pa).map(l=>l.frota)).toEqual(['02(N)','06(N)','28(N)','29(N)','32(N)','33(N)','34(N)','35(N)','36(N)']);});
 it('mantém 29 e 29(N) como frotas diferentes',()=>{const s=parseRows(rows(day18),[],[],[],'Presidente Dutra');expect(s.linhas.filter(l=>['29','29(N)'].includes(l.frota))).toHaveLength(2);});
 it('reconhece código e função sem misturar pessoas',()=>{expect(resolvePerson('3','x',0,refs,[]).colaborador_id).toBe('driver');expect(resolvePerson('3','x',1,refs,[]).colaborador_id).toBe('helper');});
 it('reconhece nome completo exato e mantém desconhecido pendente',()=>{expect(resolvePerson('','JOÃO SILVA',1,[],[{...emp('helper','Ajudante'),nome:'Joao Silva'}]).colaborador_id).toBe('helper');expect(resolvePerson('','João',1,[],[{...emp('helper','Ajudante'),nome:'Joao Silva'}]).colaborador_id).toBeNull();});
 it('avisa pessoa repetida em frotas ativas, não em frota parada',()=>{const s=parseRows(rows(day18),[],[],[],'Presidente Dutra');const l=s.linhas[0]!;const p=resolvePerson('3','Motorista',0,refs,[]);const a={...l,equipe:[p]};expect(duplicatePeople([a,{...a,id:'second'}])).toEqual(['Motorista']);expect(duplicatePeople([a,{...a,parada:true}])).toEqual([]);});
 it('quem não está em rota fica fora da escala por região',()=>{const s=parseRows(rows(day18),[],[],[],'Presidente Dutra');const a={...s.linhas[0]!,equipe:[resolvePerson('3','Motorista',0,refs,[])]};expect(outsideEmployees([emp('driver','Motorista'),emp('helper','Ajudante'),{...emp('other','Motorista'),regiao:'Colinas'}],[a],refs,'Presidente Dutra').map(e=>e.id)).toEqual(['helper']);});
 it('não lê arquivo sem os títulos do modelo',()=>{expect(()=>parseRows([['Qualquer título']],[],[],[],'Presidente Dutra')).toThrow('títulos');});
});

import { describe, expect, it } from 'vitest';
import { parseCatalogRows, validateCatalogImport } from '../lib/catalog-import';
const id='11111111-1111-4111-8111-111111111111';
const fleet={id,numero:'29(N)',placa:'ABC1D23',tipo:'Própria',regiao:'Colinas',sufixo:'N'};
const employee={id,codigo:'3',nome:'Motorista Teste',cargo:'Motorista',tipo_motorista:'Caminhão',regiao:'Colinas',situacao:'Ativo',admissao:null};
describe('Importação dos cadastros',()=>{
 it('lê colaboradores por cargo e região',()=>{const result=parseCatalogRows('employees',[['Código','Nome completo','Cargo','Região','Situação'],['3','Motorista Teste','Motorista puxador','Colinas','Afastado']], 'Presidente Dutra','2026-12',[],[],[]);expect(result.rows[0]).toMatchObject({codigo:'3',cargo:'Motorista',regiao:'Colinas',situacao:'Afastado',tipo_motorista:'Puxador'});});
 it('distingue frotas com sufixo e preserva sua região',()=>{const result=parseCatalogRows('fleets',[['Frota','Placa','Região'],['29(N)','ABC1D23','Colinas'],['29','ABC1D24','Presidente Dutra']], 'Presidente Dutra','2026-12',[],[],[]);expect(result.rows).toMatchObject([{numero:'29(N)',regiao:'Colinas',sufixo:'N'},{numero:'29',regiao:'Presidente Dutra'}]);});
 it('vincula equipe fixa ao mês e à frota cadastrada',()=>{const result=parseCatalogRows('fixed',[['Frota','Saída','Motorista'],['29(N)','07:15','Motorista Teste']], 'Presidente Dutra','2026-12',[employee],[fleet],[]);expect(result.rows[0]).toMatchObject({mes:'2026-12',frota_id:id,equipe:[{colaborador_id:id,slot:0}]});});
 it('bloqueia nomes não reconhecidos e não cria vínculos incertos',()=>{expect(()=>parseCatalogRows('fixed',[['Frota','Motorista'],['29(N)','Pessoa Desconhecida']], 'Colinas','2026-12',[],[fleet],[])).toThrow('Nome não reconhecido');});
 it('bloqueia registros repetidos e cargo inválido antes de salvar',()=>{const row={codigo:'3',nome:'Pessoa Teste',cargo:'Ajudante',tipo_motorista:'',regiao:'Colinas',situacao:'Ativo'};expect(()=>validateCatalogImport({kind:'employees',rows:[row,row]})).toThrow('repetidos');expect(()=>validateCatalogImport({kind:'employees',rows:[{...row,cargo:'Gerente'}]})).toThrow();});
});

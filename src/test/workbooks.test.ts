import { describe, expect, it } from 'vitest';
import ExcelJS from 'exceljs';
import { exportRegionalSchedules } from '../lib/workbooks';
import type { Line, Schedule } from '../lib/schedule';

const line: Line = {
  id: '11111111-1111-4111-8111-111111111111', frota_id: null, frota: '01(N)', placa: 'ABC1D23', saida: '07:15', mapa: '100', rota: 'Rota Centro', notas: 'Conferir carga', pa: false, parada: false,
  equipe: [
    { slot: 0, nome: 'Freteiro Exemplo', codigo: '', colaborador_id: null, diarista: false, externo: true },
    { slot: 1, nome: 'Diarista Exemplo', codigo: '', colaborador_id: null, diarista: true, externo: false },
  ],
};
const schedule: Schedule = { data: '2026-12-18', regiao: 'Presidente Dutra', pa: '', avulsos: [], linhas: [line], substituir: true };

describe('Exportação profissional', () => {
  it('unifica regiões em abas próprias, inclui códigos e agrupa ausências', async () => {
    const blob = await exportRegionalSchedules([{schedule,lines:[line],outside:[{ nome:'Pessoa Folga',cargo:'Ajudante',motivo:'Folga' },{nome:'Pessoa Falta',cargo:'Motorista',motivo:'Falta'}]},{schedule:{...schedule,regiao:'Colinas'},lines:[{...line,frota:'29(N)'}],outside:[]}]);
    const workbook = new ExcelJS.Workbook();
    const buffer = await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(blob);
    });
    await workbook.xlsx.load(buffer);

    expect(workbook.worksheets.map(sheet => sheet.name)).toEqual(['P. DUTRA','COLINAS']);
    expect(workbook.getWorksheet('P. DUTRA')?.getCell('A7').value).toBe('01(N)');
    expect(workbook.getWorksheet('P. DUTRA')?.getCell('M7').value).toBe('Rota Centro');
    expect(workbook.getWorksheet('COLINAS')?.getCell('A7').value).toBe('29(N)');
    const values=workbook.getWorksheet('P. DUTRA')?.getSheetValues().flat().join(' ');
    expect(values).toContain('FALTA • MOTORISTA');expect(values).toContain('FOLGA • AJUDANTE');
    expect(blob.size).toBeGreaterThan(5000);
  });
});

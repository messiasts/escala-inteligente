import { describe, expect, it } from 'vitest';
import ExcelJS from 'exceljs';
import { exportSchedule } from '../lib/workbooks';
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
  it('gera resumo, escala detalhada e fora da escala com dados do dia', async () => {
    const blob = await exportSchedule(schedule, [line], [{ nome: 'Colaborador Exemplo', cargo: 'Ajudante', motivo: 'Folga' }]);
    const workbook = new ExcelJS.Workbook();
    const buffer = await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(blob);
    });
    await workbook.xlsx.load(buffer);

    expect(workbook.worksheets.map(sheet => sheet.name)).toEqual(['Resumo', 'Escala do dia', 'Fora da escala']);
    expect(workbook.getWorksheet('Escala do dia')?.getCell('B5').value).toBe('01(N)');
    expect(workbook.getWorksheet('Escala do dia')?.getCell('K5').value).toBe('Rota Centro');
    expect(workbook.getWorksheet('Fora da escala')?.getCell('F5').value).toBe('Folga');
    expect(blob.size).toBeGreaterThan(5000);
  });
});

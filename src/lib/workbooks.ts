import type { Schedule, Reference, Employee, Fleet, Line, Region } from './schedule';
import { parseRows } from './schedule';

export interface ExportOutside {
  nome: string;
  cargo: string;
  motivo: string;
  frota?: string;
  avulso?: boolean;
}

export async function readSchedule(file: File, refs: Reference[], employees: Employee[], fleets: Fleet[], region: Region) {
  if (!file.name.toLowerCase().endsWith('.xlsx')) throw new Error('Selecione uma planilha Excel .xlsx.');
  if (file.size > 15 * 1024 * 1024) throw new Error('O arquivo deve ter até 15 MB.');
  const ExcelJS = await import('exceljs');
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(await file.arrayBuffer());
  const ws = workbook.getWorksheet('FIXA') ?? workbook.worksheets[0];
  if (!ws) throw new Error('A planilha está vazia.');
  const rows: unknown[][] = [];
  ws.eachRow({ includeEmpty: true }, row => {
    const cells: unknown[] = [];
    for (let i = 1; i <= ws.columnCount; i++) {
      const v = row.getCell(i).value;
      cells.push(v && typeof v === 'object' && !(v instanceof Date) ? 'result' in v ? v.result : 'richText' in v ? v.richText.map(x => x.text).join('') : 'text' in v ? v.text : null : v);
    }
    rows.push(cells);
  });
  return parseRows(rows, refs, employees, fleets, region);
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

export async function exportSchedule(schedule: Schedule, lines: Line[], outside: ExportOutside[]) {
  const ExcelJS = await import('exceljs');
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Discar Escalas';
  workbook.lastModifiedBy = 'Discar Escalas';
  workbook.created = new Date();
  workbook.modified = new Date();
  workbook.company = 'Ambev Discar';
  workbook.subject = `Escala de distribuição • ${schedule.regiao}`;

  const active = lines.filter(line => !line.parada);
  const parked = lines.filter(line => line.parada);
  const outsideRows: ExportOutside[] = [
    ...outside,
    ...schedule.avulsos.map(p => ({ nome: p.nome, cargo: p.slot === 0 ? 'Motorista' : 'Ajudante', motivo: 'Disponível', avulso: true })),
  ];
  const formattedDate = schedule.data.split('-').reverse().join('/');
  const people = active.flatMap(line => line.equipe).filter(p => p.nome && p.nome !== 'FRET');
  const diaristas = people.filter(p => p.diarista).length;
  const freteiros = people.filter(p => p.externo && p.nome !== 'FRET').length;

  const title = (sheet: import('exceljs').Worksheet, text: string, subtitle: string, lastColumn: number) => {
    sheet.mergeCells(1, 1, 2, lastColumn);
    const cell = sheet.getCell('A1');
    cell.value = text;
    cell.font = { name: 'Montserrat Alternates', size: 20, bold: true, color: { argb: WHITE } };
    cell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: BLUE } };
    for (let row = 1; row <= 2; row++) for (let column = 1; column <= lastColumn; column++) sheet.getCell(row, column).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: BLUE } };
    sheet.getRow(1).height = 27;
    sheet.getRow(2).height = 18;
    sheet.mergeCells(3, 1, 3, lastColumn);
    sheet.getCell('A3').value = subtitle;
    sheet.getCell('A3').font = { name: 'Arial', size: 10, color: { argb: MUTED } };
    sheet.getCell('A3').alignment = { vertical: 'middle', indent: 1 };
    sheet.getRow(3).height = 23;
  };

  const section = (sheet: import('exceljs').Worksheet, row: number, text: string, lastColumn: number) => {
    sheet.mergeCells(row, 1, row, lastColumn);
    const cell = sheet.getCell(row, 1);
    cell.value = text;
    cell.font = { name: 'Montserrat Alternates', size: 10, bold: true, color: { argb: BLUE } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: BLUE_SOFT } };
    cell.alignment = { vertical: 'middle', indent: 1 };
    sheet.getRow(row).height = 23;
  };

  const header = (row: import('exceljs').Row) => {
    row.height = 28;
    row.eachCell(cell => {
      cell.font = { name: 'Arial', size: 9, bold: true, color: { argb: WHITE } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: BLUE_DARK } };
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
      cell.border = { top: { style: 'thin', color: { argb: BLUE_DARK } }, left: { style: 'thin', color: { argb: BLUE_DARK } }, bottom: { style: 'thin', color: { argb: BLUE_DARK } }, right: { style: 'thin', color: { argb: BLUE_DARK } } };
    });
  };

  const body = (row: import('exceljs').Row, striped: boolean) => {
    row.height = 29;
    row.eachCell({ includeEmpty: true }, cell => {
      cell.font = { name: 'Arial', size: 9, color: { argb: TEXT } };
      cell.alignment = { vertical: 'middle', wrapText: true };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: striped ? ICE : WHITE } };
      cell.border = { top: { style: 'thin', color: { argb: BORDER } }, left: { style: 'thin', color: { argb: BORDER } }, bottom: { style: 'thin', color: { argb: BORDER } }, right: { style: 'thin', color: { argb: BORDER } } };
    });
  };

  const summary = workbook.addWorksheet('Resumo', { views: [{ showGridLines: false }] });
  title(summary, 'DISCAR ESCALAS', `Resumo executivo • ${formattedDate} • ${schedule.regiao}`, 6);
  section(summary, 5, 'VISÃO GERAL DA OPERAÇÃO', 6);
  summary.addRow([]);
  summary.getRow(6).values = ['Indicador', 'Quantidade', 'Detalhe', '', 'Documento', 'Valor'];
  header(summary.getRow(6));
  const metrics = [
    ['Frotas em rota', active.length, `${active.reduce((n, l) => n + l.equipe.filter(p => p.slot === 0 && p.nome).length, 0)} motoristas alocados`],
    ['Frotas paradas', parked.length, parked.map(l => l.frota).join(', ') || 'Nenhuma frota parada'],
    ['Pessoas escaladas', people.length, `${diaristas} diaristas • ${freteiros} freteiros`],
    ['Pessoas avulsas', schedule.avulsos.length, 'Relacionadas na aba Fora da escala'],
    ['Fora da escala', outsideRows.length, `${outsideRows.filter(p => p.motivo === 'Disponível').length} disponíveis para alocação`],
  ];
  metrics.forEach((metric, index) => {
    const row = summary.addRow([...metric, '', 'Região', schedule.regiao]);
    body(row, index % 2 === 1);
    row.getCell(2).font = { name: 'Montserrat Alternates', size: 14, bold: true, color: { argb: BLUE } };
    if (index === 0) { row.getCell(5).value = 'Data'; row.getCell(6).value = formattedDate; }
    if (index === 1) { row.getCell(5).value = 'Emitido por'; row.getCell(6).value = 'Discar Escalas'; }
  });
  section(summary, 13, 'DISPONIBILIDADE E AUSÊNCIAS', 6);
  summary.getRow(14).values = ['Motivo', 'Quantidade', 'Orientação'];
  header(summary.getRow(14));
  ['Disponível', 'Folga', 'Falta', 'Atestado', 'Afastado'].forEach((reason, index) => {
    const guidance = reason === 'Disponível' ? 'Pode ser alocado na operação' : reason === 'Folga' ? 'Folga programada' : reason === 'Falta' ? 'Ausência não justificada' : reason === 'Atestado' ? 'Ausência com atestado' : 'Afastamento cadastrado';
    const row = summary.addRow([reason, outsideRows.filter(p => p.motivo === reason).length, guidance]);
    body(row, index % 2 === 1);
    row.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: reason === 'Disponível' ? GREEN : reason === 'Falta' ? RED : YELLOW } };
  });
  section(summary, 21, 'LEITURA DO DOCUMENTO', 6);
  summary.mergeCells('A22:F22');
  summary.getCell('A22').value = 'Diaristas aparecem em amarelo; freteiros em azul-claro. Use os filtros das abas para localizar frotas, pessoas, rotas e motivos.';
  summary.getCell('A22').alignment = { wrapText: true, vertical: 'middle', indent: 1 };
  summary.getCell('A22').font = { name: 'Arial', size: 10, color: { argb: MUTED } };
  summary.getRow(22).height = 35;
  [28, 14, 45, 4, 18, 24].forEach((width, index) => { summary.getColumn(index + 1).width = width; });
  summary.pageSetup = { orientation: 'landscape', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 1, margins: { left: 0.3, right: 0.3, top: 0.5, bottom: 0.5, header: 0.2, footer: 0.2 } };

  const day = workbook.addWorksheet('Escala do dia', { views: [{ state: 'frozen', ySplit: 4, showGridLines: false }] });
  title(day, `ESCALA DE DISTRIBUIÇÃO • ${schedule.regiao.toUpperCase()}`, `${formattedDate} • ${active.length} frotas em rota • ${parked.length} paradas${schedule.regiao === 'Colinas' ? ' • Frotas PA' : ''}`, 14);
  const columns = ['Nº', 'Frota', 'Região', 'Placa', 'Saída', 'Mapa', 'Motorista', 'Ajudante 1', 'Ajudante 2', 'Ajudante 3', 'Rota', 'Observações', 'Situação', 'Identificação'];
  day.getRow(4).values = columns;
  header(day.getRow(4));
  [...active, ...parked].forEach((line, index) => {
    const team = [0, 1, 2, 3].map(slot => line.equipe.find(p => p.slot === slot));
    const identification = [line.pa ? 'PA' : '', line.frota === 'FRET' ? 'Fretada' : '', team.some(p => p?.diarista) ? 'Com diarista' : '', team.some(p => p?.externo && p.nome !== 'FRET') ? 'Com freteiro' : ''].filter(Boolean).join(' • ') || 'Equipe cadastrada';
    const row = day.addRow([index + 1, line.frota, schedule.regiao, line.placa, line.saida, line.mapa, ...team.map(p => p?.nome ?? ''), line.rota, line.notas, line.parada ? 'Parada' : 'Em rota', identification]);
    body(row, index % 2 === 1);
    row.getCell(2).font = { name: 'Arial', size: 10, bold: true, color: { argb: BLUE } };
    team.forEach((p, teamIndex) => {
      if (p?.diarista) row.getCell(teamIndex + 7).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: YELLOW } };
      if (p?.externo && p.nome !== 'FRET') row.getCell(teamIndex + 7).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: BLUE_SOFT } };
    });
    row.getCell(13).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: line.parada ? YELLOW : GREEN } };
  });
  day.autoFilter = { from: { row: 4, column: 1 }, to: { row: Math.max(4, day.rowCount), column: 14 } };
  [6, 11, 20, 14, 10, 13, 25, 25, 25, 25, 32, 32, 13, 25].forEach((width, index) => { day.getColumn(index + 1).width = width; });
  day.pageSetup = { orientation: 'landscape', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: 0.2, right: 0.2, top: 0.4, bottom: 0.4, header: 0.2, footer: 0.2 } };
  day.headerFooter.oddFooter = '&LAmbev Discar&C&P de &N&R' + formattedDate;

  const outsideSheet = workbook.addWorksheet('Fora da escala', { views: [{ state: 'frozen', ySplit: 4, showGridLines: false }] });
  title(outsideSheet, 'COLABORADORES FORA DA ESCALA', `${formattedDate} • ${schedule.regiao} • ${outsideRows.length} pessoas`, 6);
  outsideSheet.getRow(4).values = ['Colaborador', 'Cargo', 'Região', 'Origem', 'Frota parada', 'Motivo'];
  header(outsideSheet.getRow(4));
  outsideRows.forEach((p, index) => {
    const row = outsideSheet.addRow([p.nome, p.cargo, schedule.regiao, p.avulso ? 'Pessoa avulsa' : 'Cadastro de colaboradores', p.frota || '—', p.motivo]);
    body(row, index % 2 === 1);
    row.getCell(1).font = { name: 'Arial', size: 9, bold: true, color: { argb: TEXT } };
    row.getCell(6).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: p.motivo === 'Disponível' ? GREEN : p.motivo === 'Falta' ? RED : YELLOW } };
  });
  outsideSheet.autoFilter = { from: { row: 4, column: 1 }, to: { row: Math.max(4, outsideSheet.rowCount), column: 6 } };
  [34, 18, 22, 29, 18, 18].forEach((width, index) => { outsideSheet.getColumn(index + 1).width = width; });
  outsideSheet.pageSetup = { orientation: 'portrait', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: 0.35, right: 0.35, top: 0.5, bottom: 0.5, header: 0.2, footer: 0.2 } };
  outsideSheet.headerFooter.oddFooter = '&LAmbev Discar&C&P de &N&R' + formattedDate;

  const buffer = await workbook.xlsx.writeBuffer();
  return new Blob([buffer as BlobPart], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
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

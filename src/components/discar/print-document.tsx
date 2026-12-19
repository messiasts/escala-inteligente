import type { Line, Person, Region } from '@/lib/schedule';

export interface OutsidePrintPerson {
  nome: string;
  cargo: string;
  motivo: string;
  frota?: string;
  avulso?: boolean;
}

interface PrintDocumentProps {
  date: string;
  region: Region;
  lines: Line[];
  outside: OutsidePrintPerson[];
  avulsos: Person[];
  logoUrl: string;
  showOutside: boolean;
  showNotes: boolean;
  orientation: 'landscape' | 'portrait';
  preview?: boolean;
}

const person = (line: Line, slot: number) => line.equipe.find(p => p.slot === slot);

function PersonName({ value }: { value: Person | undefined }) {
  if (!value?.nome) return <span className="print-empty">—</span>;
  const kind = value.diarista ? 'Diarista' : value.externo && value.nome !== 'FRET' ? 'Freteiro' : '';
  return <span className={value.diarista ? 'print-person print-diarista' : value.externo ? 'print-person print-freteiro' : 'print-person'}>{value.nome}{kind && <small>{kind}</small>}</span>;
}

export function PrintDocument({ date, region, lines, outside, avulsos, logoUrl, showOutside, showNotes, orientation, preview = false }: PrintDocumentProps) {
  const active = lines.filter(line => !line.parada);
  const parked = lines.filter(line => line.parada);
  const people = active.reduce((total, line) => total + line.equipe.filter(p => p.nome && p.nome !== 'FRET').length, 0);
  const outsideRows: OutsidePrintPerson[] = [
    ...outside,
    ...avulsos.map(p => ({ nome: p.nome, cargo: p.slot === 0 ? 'Motorista' : 'Ajudante', motivo: 'Disponível', avulso: true })),
  ];
  const formattedDate = new Date(`${date}T12:00:00Z`).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' });
  const longDate = new Date(`${date}T12:00:00Z`).toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric', timeZone: 'UTC' });

  const fleetTable = (items: Line[], compact = false) => <table className="print-table">
    <thead><tr>
      <th>Frota</th><th>Placa</th><th>Saída</th><th>Mapa</th><th>Motorista</th><th>Ajudante 1</th><th>Ajudante 2</th>{!compact && <th>Ajudante 3</th>}<th>Rota</th>{showNotes && <th>Observações</th>}
    </tr></thead>
    <tbody>{items.map(line => <tr key={line.id}>
      <td><strong>{line.frota}</strong>{line.pa && <span className="print-pa">PA</span>}</td>
      <td>{line.placa || '—'}</td><td>{line.saida}</td><td>{line.mapa || '—'}</td>
      {[0, 1, 2, ...(!compact ? [3] : [])].map(slot => <td key={slot}><PersonName value={person(line, slot)} /></td>)}
      <td>{line.rota || '—'}</td>{showNotes && <td>{line.notas || '—'}</td>}
    </tr>)}</tbody>
  </table>;

  return <section data-testid={preview ? 'print-preview' : 'print-document'} className={`${preview ? 'print-preview' : 'print-root'} print-document ${orientation === 'portrait' ? 'print-portrait' : ''}`}>
    <header className="print-header">
      <div className="print-brand"><img src={logoUrl} alt="Ambev Discar" /><div><span>AMBEV DISCAR</span><h1>Escala de distribuição</h1><p>{longDate}</p></div></div>
      <div className="print-region"><small>REGIÃO</small><strong>{region}</strong><span>{formattedDate}</span></div>
    </header>
    <div className="print-summary">
      <div><strong>{active.length}</strong><span>Frotas em rota</span></div>
      <div><strong>{people}</strong><span>Pessoas escaladas</span></div>
      <div><strong>{parked.length}</strong><span>Frotas paradas</span></div>
      <div><strong>{outsideRows.length}</strong><span>Fora da escala</span></div>
    </div>
    <section className="print-section">
      <div className="print-section-title"><div><span>OPERAÇÃO DO DIA</span><h2>Frotas e equipes</h2></div><p>{region === 'Colinas' ? 'Frotas PA • Colinas' : 'Presidente Dutra'}</p></div>
      {fleetTable(active, orientation === 'portrait')}
    </section>
    {parked.length > 0 && <section className="print-section print-break-avoid">
      <div className="print-section-title"><div><span>FORA DA ESCALA</span><h2>Frotas paradas</h2></div><p>{parked.length} veículos</p></div>
      {fleetTable(parked, true)}
    </section>}
    {showOutside && <section className="print-section print-outside">
      <div className="print-section-title"><div><span>DISPONIBILIDADE</span><h2>Colaboradores fora da escala</h2></div><p>{outsideRows.length} pessoas</p></div>
      <table className="print-table print-reason-table"><thead><tr><th>Colaborador</th><th>Função</th><th>Origem</th><th>Frota parada</th><th>Motivo</th></tr></thead>
        <tbody>{outsideRows.map((p, index) => <tr key={`${p.nome}-${index}`}><td><strong>{p.nome}</strong></td><td>{p.cargo}</td><td>{p.avulso ? 'Pessoa avulsa' : 'Cadastro'}</td><td>{p.frota || '—'}</td><td><span className={`print-reason print-reason-${p.motivo.toLowerCase().replace('í', 'i')}`}>{p.motivo}</span></td></tr>)}</tbody>
      </table>
      {!outsideRows.length && <p className="print-no-data">Nenhum colaborador fora da escala nesta região.</p>}
    </section>}
    <footer className="print-footer"><span>Discar Escalas • Gestão de distribuição</span><span>Diaristas em amarelo • Freteiros em azul</span></footer>
  </section>;
}

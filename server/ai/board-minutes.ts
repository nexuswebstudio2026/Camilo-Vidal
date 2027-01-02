import PDFDocument from 'pdfkit';
import { createHash } from 'node:crypto';
import { boardResult, type BoardSession } from '../../shared/board-deliberation.js';

export type BoardMinutesRecord = {
  sessionId: string; number: number; folderId: string; fingerprint: string;
  status: 'guardada' | 'pendiente'; driveId?: string; driveUrl?: string; error?: string;
};

export function approvedBoardRounds(session: BoardSession) {
  return session.rounds.filter((round) => boardResult({ ...session,
    rounds: session.rounds.filter((r) => r.number <= round.number),
    turns: session.turns.filter((t) => t.round <= round.number),
  }).result === 'aprobada');
}

export function approvedMinutesFolder(session: BoardSession): string | null {
  for (const round of approvedBoardRounds(session).reverse()) {
    const text = round.prompt || session.proposal;
    if (!/\bactas?\b/i.test(text)) continue;
    const match = text.match(/https:\/\/drive\.google\.com\/drive\/(?:u\/\d+\/)?folders\/([A-Za-z0-9_-]{10,})/i);
    if (match) return match[1];
  }
  return null;
}

export function isMinutesRound(session: BoardSession, round: number): boolean {
  const text = session.rounds.find((r) => r.number === round)?.prompt || session.proposal;
  return /\bactas?\b/i.test(text);
}

export function minutesFingerprint(session: BoardSession): string {
  return createHash('sha256').update(JSON.stringify({ proposal: session.proposal, rounds: session.rounds,
    turns: session.turns, members: session.members })).digest('hex');
}

const voteLabel = { aprueba: 'Aprueba', no_aprueba: 'No aprueba', abstencion: 'Abstención' };
const resultLabel = { aprobada: 'Mayoría a favor', no_aprobada: 'Mayoría en contra', sin_mayoria: 'Sin mayoría', pendiente: 'Pendiente' };

export async function renderBoardMinutes(session: BoardSession, number: number): Promise<Buffer> {
  const doc = new PDFDocument({ size: 'A4', margin: 48, bufferPages: true,
    info: { Title: `Acta ${number} - Junta Directiva`, Author: 'Secretaría de Junta Directiva' } });
  const chunks: Buffer[] = [];
  const finished = new Promise<Buffer>((resolve, reject) => {
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
  });
  const date = new Date(session.createdAt).toLocaleString('es-CO', { timeZone: 'America/Bogota', dateStyle: 'long', timeStyle: 'short' });
  const heading = (title: string) => { doc.moveDown(0.8).font('Helvetica-Bold').fontSize(13).fillColor('#173e36').text(title); doc.moveDown(0.3).fillColor('#202b28').font('Helvetica').fontSize(10); };
  doc.font('Helvetica-Bold').fontSize(11).fillColor('#23705e').text('CAMILO VIDAL  |  JUNTA DIRECTIVA');
  doc.moveDown(0.4).fontSize(23).fillColor('#173e36').text(`Acta N.º ${String(number).padStart(4, '0')}`);
  if (!boardResult(session).complete) doc.fontSize(11).fillColor('#95601c').text('BORRADOR · Deliberación en curso');
  doc.moveDown(0.3).font('Helvetica').fontSize(10).fillColor('#35443f').text(`Fecha de la reunión: ${date} (Colombia)`);
  doc.text('Secretaría de Junta Directiva · Registro de deliberación de agentes de IA');
  heading('1. Asistencia');
  for (const member of session.members) {
    const participated = session.turns.some((t) => t.agentId === member.id);
    doc.text(`${member.name} — ${participated ? 'Participó en la deliberación' : 'Sin intervención registrada'}`);
  }
  heading('2. Orden de la reunión');
  doc.text('1. Presentación de la propuesta.\n2. Deliberación y votación por ronda.\n3. Registro de resultados y seguimiento.');
  heading('3. Propuestas y votaciones');
  doc.text(`Propuesta inicial: ${session.proposal}`);
  for (const round of session.rounds) {
    const turns = session.turns.filter((t) => t.round === round.number);
    const result = boardResult({ ...session, rounds: [round], turns });
    doc.moveDown(0.5).font('Helvetica-Bold').text(`Ronda ${round.number}`);
    doc.font('Helvetica');
    if (round.prompt) doc.text(`Seguimiento: ${round.prompt}`);
    for (const member of session.members) {
      const turn = turns.find((t) => t.agentId === member.id);
      doc.text(`${member.name}: ${turn ? voteLabel[turn.vote] + (turn.origin === 'asistente' ? ' (simulación del asistente)' : '') : 'Sin voto registrado'}`);
    }
    doc.font('Helvetica-Bold').text(`Resultado: ${resultLabel[result.result]} · ${result.aprueba} a favor, ${result.no_aprueba} en contra, ${result.abstencion} abstenciones`);
    doc.font('Helvetica');
  }
  heading('4. Constancia');
  doc.text('Documento generado a partir del registro de la Mesa Redonda. La asistencia corresponde a perfiles con intervenciones registradas. Las simulaciones del asistente se identifican en la votación.');
  const range = doc.bufferedPageRange();
  for (let i = range.start; i < range.start + range.count; i++) {
    doc.switchToPage(i);
    doc.font('Helvetica').fontSize(8).fillColor('#68756f').text(`Acta ${number} · Página ${i + 1} de ${range.count}`, 48, doc.page.height - 33, { lineBreak: false });
  }
  doc.end();
  return finished;
}

import fs from 'node:fs';
import path from 'node:path';
import type { JuntaDirectivaService } from './junta.service';

export interface JuntaProposalVote {
  role: string;
  title: string;
  vote: 'A_FAVOR' | 'EN_CONTRA' | 'ABSTENCION';
  reason: string;
}

export type JuntaProposalStatus = 'PENDIENTE' | 'APROBADA' | 'APROBADA_EJECUTADA' | 'RECHAZADA' | 'RECHAZADA_ARCHIVADA';

export interface JuntaProposal {
  id: string;
  createdAt: string;
  prompt: string;
  instructionFile: string;
  status: JuntaProposalStatus;
  votes: JuntaProposalVote[];
  tally: { favor: number; contra: number; abstencion: number; total: number };
  decisionNote: string;
  actaUpdatedAt?: string;
}

function slugId() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
  const rand = Math.random().toString(36).slice(2, 7);
  return `propuesta-${stamp}-${rand}`;
}

export class JuntaProposalsService {
  private readonly baseDir: string;

  constructor(rootDir = process.cwd()) {
    this.baseDir = path.join(rootDir, 'Junta Directiva - Camilo Vidal', 'propuestas');
  }

  private ensureDir() {
    fs.mkdirSync(this.baseDir, { recursive: true });
  }

  private fileFor(id: string) {
    return path.join(this.baseDir, `${id}.json`);
  }

  private instructionFor(id: string) {
    return path.join(this.baseDir, `${id}.md`);
  }

  list(): JuntaProposal[] {
    this.ensureDir();
    const files = fs.readdirSync(this.baseDir).filter((f) => f.endsWith('.json'));
    const items: JuntaProposal[] = [];
    for (const file of files) {
      try {
        const raw = JSON.parse(fs.readFileSync(path.join(this.baseDir, file), 'utf8')) as JuntaProposal;
        if (raw && raw.id) items.push(raw);
      } catch {
        // ignore bad file
      }
    }
    return items.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  }

  create(prompt: string): JuntaProposal {
    const clean = String(prompt || '').trim();
    if (!clean) throw new Error('La propuesta no puede estar vacía.');
    this.ensureDir();
    const id = slugId();
    const createdAt = new Date().toISOString();
    const instructionPath = this.instructionFor(id);
    const instruction = `# Propuesta para aprobación de Junta Directiva\n\n- ID: ${id}\n- Fecha: ${createdAt}\n- Estado: PENDIENTE\n\n## Instrucción para los miembros\nAnalicen la siguiente propuesta desde el rol de cada miembro de la Junta Directiva. Evalúen riesgos, viabilidad, impacto y coherencia con el proyecto. Emitan un voto: A FAVOR, EN CONTRA o ABSTENCIÓN, con una razón breve.\n\n## Propuesta\n${clean}\n\n## Regla de decisión\nLa mayoría de votos válidos (A FAVOR vs EN CONTRA) define el resultado. Abstenciones no cuentan como voto a favor ni en contra.\n`;
    fs.writeFileSync(instructionPath, instruction, 'utf8');

    const proposal: JuntaProposal = {
      id,
      createdAt,
      prompt: clean,
      instructionFile: instructionPath,
      status: 'PENDIENTE',
      votes: [],
      tally: { favor: 0, contra: 0, abstencion: 0, total: 0 },
      decisionNote: '',
    };
    fs.writeFileSync(this.fileFor(id), JSON.stringify(proposal, null, 2), 'utf8');
    return proposal;
  }

  private parseVote(text: string): { vote: JuntaProposalVote['vote']; reason: string } {
    const t = String(text || '');
    const upper = t.toUpperCase();
    let vote: JuntaProposalVote['vote'] = 'ABSTENCION';
    if (/\bA\s*FAVOR\b|\bA_FAVOR\b|\bAPRUEBO\b|\bAPROBAR\b/.test(upper)) vote = 'A_FAVOR';
    if (/\bEN\s*CONTRA\b|\bEN_CONTRA\b|\bRECHAZO\b|\bRECHAZAR\b/.test(upper)) vote = 'EN_CONTRA';
    const m = upper.match(/VOTO\s*[:\-]\s*(A\s*FAVOR|A_FAVOR|EN\s*CONTRA|EN_CONTRA|ABSTENCION|ABSTENCIÓN)/);
    if (m) {
      const v = m[1].replace(/\s+/g, '_').replace('ABSTENCIÓN', 'ABSTENCION');
      if (v === 'A_FAVOR' || v === 'EN_CONTRA' || v === 'ABSTENCION') vote = v;
    }
    const reason = t.replace(/\s+/g, ' ').trim().slice(0, 500);
    return { vote, reason };
  }

  async vote(id: string, junta: JuntaDirectivaService): Promise<JuntaProposal> {
    this.ensureDir();
    const file = this.fileFor(id);
    if (!fs.existsSync(file)) throw new Error('Propuesta no encontrada.');
    const proposal = JSON.parse(fs.readFileSync(file, 'utf8')) as JuntaProposal;
    const members = junta.listMembers();
    if (!members.length) throw new Error('No hay miembros de Junta Directiva para votar.');

    const votes: JuntaProposalVote[] = [];
    for (const member of members) {
      const prompt = [
        'Debes analizar la siguiente propuesta y emitir tu voto como miembro de la Junta Directiva.',
        'Responde en formato corto y claro.',
        'Incluye una línea exacta: VOTO: A_FAVOR o VOTO: EN_CONTRA o VOTO: ABSTENCION',
        'Luego una razón breve.',
        '',
        `PROPUESTA:\n${proposal.prompt}`,
      ].join('\n');
      try {
        const result = await junta.chat(member.role, prompt, []);
        const parsed = this.parseVote(result.reply);
        votes.push({ role: member.role, title: member.title, vote: parsed.vote, reason: parsed.reason });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Error al votar.';
        votes.push({ role: member.role, title: member.title, vote: 'ABSTENCION', reason: `No pudo votar: ${msg}`.slice(0, 500) });
      }
    }

    const favor = votes.filter((v) => v.vote === 'A_FAVOR').length;
    const contra = votes.filter((v) => v.vote === 'EN_CONTRA').length;
    const abstencion = votes.filter((v) => v.vote === 'ABSTENCION').length;
    const status: JuntaProposalStatus = favor > contra ? 'APROBADA' : 'RECHAZADA';
    const decisionNote = favor === contra
      ? 'Empate: la propuesta no alcanza mayoría a favor.'
      : status === 'APROBADA'
        ? 'Mayoría a favor: propuesta aprobada.'
        : 'Mayoría en contra: propuesta rechazada.';

    const updated: JuntaProposal = {
      ...proposal,
      status,
      votes,
      tally: { favor, contra, abstencion, total: votes.length },
      decisionNote,
      actaUpdatedAt: new Date().toISOString(),
    };
    fs.writeFileSync(file, JSON.stringify(updated, null, 2), 'utf8');

    const mdPath = this.instructionFor(id);
    if (fs.existsSync(mdPath)) {
      const lines = [
        '',
        '## Resultado',
        `- Estado: ${updated.status}`,
        `- A favor: ${favor}`,
        `- En contra: ${contra}`,
        `- Abstención: ${abstencion}`,
        `- Decisión: ${decisionNote}`,
        '',
        '## Votos',
        ...votes.map((v) => `- ${v.title} (${v.role}): ${v.vote} - ${v.reason}`),
        '',
      ];
      fs.appendFileSync(mdPath, lines.join('\n'), 'utf8');
    }

    return updated;
  }

  updateStatus(id: string, status: JuntaProposalStatus): JuntaProposal {
    this.ensureDir();
    const allowed: JuntaProposalStatus[] = ['PENDIENTE', 'APROBADA', 'APROBADA_EJECUTADA', 'RECHAZADA', 'RECHAZADA_ARCHIVADA'];
    if (!allowed.includes(status)) throw new Error('Estado no válido.');
    const file = this.fileFor(id);
    if (!fs.existsSync(file)) throw new Error('Propuesta no encontrada.');
    const proposal = JSON.parse(fs.readFileSync(file, 'utf8')) as JuntaProposal;
    const updated: JuntaProposal = { ...proposal, status, actaUpdatedAt: new Date().toISOString() };
    fs.writeFileSync(file, JSON.stringify(updated, null, 2), 'utf8');
    const mdPath = this.instructionFor(id);
    if (fs.existsSync(mdPath)) {
      fs.appendFileSync(mdPath, `\n## Actualización de estado\n- Estado: ${status}\n- Fecha: ${updated.actaUpdatedAt}\n`, 'utf8');
    }
    return updated;
  }
}

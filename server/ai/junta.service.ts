import { GoogleGenAI } from '@google/genai';
import fs from 'node:fs';
import path from 'node:path';
import type { ServerConfig } from '../config/env';

export interface JuntaMember {
  role: string;
  title: string;
  voting: boolean;
  profile: string | null;
  description: string;
  instructions: string;
}

interface EquipoJson {
  project?: string;
  members?: Array<{
    role?: string;
    title?: string;
    voting?: boolean;
    profile?: string;
    representative?: string;
  }>;
}

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

type OpenAiResponse = {
  output_text?: string;
  output?: Array<{ content?: Array<{ type?: string; text?: string }> }>;
  error?: { message?: string };
};

function responseText(response: OpenAiResponse): string {
  const direct = response.output_text?.trim();
  if (direct) return direct;
  return (response.output || [])
    .flatMap((item) => item.content || [])
    .filter((item) => item.type === 'output_text' && typeof item.text === 'string')
    .map((item) => item.text?.trim() || '')
    .filter(Boolean)
    .join('\n\n');
}

function parseTomlProfile(content: string): { name: string; description: string; instructions: string } {
  const name = content.match(/^name\s*=\s*"([\s\S]*?)"/m)?.[1]?.trim() || '';
  const description = content.match(/^description\s*=\s*"([\s\S]*?)"/m)?.[1]?.trim() || '';
  const instructionsMatch = content.match(/developer_instructions\s*=\s*"""([\s\S]*?)"""/m);
  const instructions = instructionsMatch?.[1]?.trim() || '';
  return { name, description, instructions };
}

export class JuntaDirectivaService {
  private readonly rootDir: string;
  private readonly equipoPath: string;

  constructor(private readonly config: ServerConfig) {
    this.rootDir = process.cwd();
    this.equipoPath = path.join(this.rootDir, 'Junta Directiva - Camilo Vidal', 'equipo.json');
  }

  private readEquipo(): EquipoJson {
    const candidates = [
      this.equipoPath,
      path.join(this.rootDir, 'Junta Directiva - Camilo Vidal', 'equipo.json'),
      path.join(process.cwd(), 'Junta Directiva - Camilo Vidal', 'equipo.json'),
      path.resolve(process.cwd(), 'public', 'Junta Directiva - Camilo Vidal', 'equipo.json'),
    ];
    for (const candidate of candidates) {
      try {
        if (candidate && fs.existsSync(candidate)) {
          return JSON.parse(fs.readFileSync(candidate, 'utf8')) as EquipoJson;
        }
      } catch {
        // try next
      }
    }
    return { members: [] };
  }

  listMembers(): JuntaMember[] {
    const equipo = this.readEquipo();
    return (equipo.members || []).map((member) => {
      const role = String(member.role || '').trim();
      const title = String(member.title || role || 'Miembro').trim();
      let description = '';
      let instructions = '';
      const profileRel = typeof member.profile === 'string' ? member.profile.trim() : '';
      if (profileRel) {
        const profilePath = path.resolve(this.rootDir, profileRel);
        if (fs.existsSync(profilePath)) {
          const parsed = parseTomlProfile(fs.readFileSync(profilePath, 'utf8'));
          description = parsed.description;
          instructions = parsed.instructions;
        }
      }
      return {
        role,
        title,
        voting: Boolean(member.voting),
        profile: profileRel || null,
        description,
        instructions,
      };
    }).filter((m) => m.role);
  }

  getProviderStatus(): { geminiAvailable: boolean; openAiAvailable: boolean; preferred: 'gemini' | 'openai' | null; model: string } {
    const geminiAvailable = Boolean(this.config.geminiApiKey);
    const openAiAvailable = Boolean(this.config.openAiApiKey);
    const preferred = geminiAvailable ? 'gemini' : openAiAvailable ? 'openai' : null;
    return {
      geminiAvailable,
      openAiAvailable,
      preferred,
      model: geminiAvailable ? 'gemini-3-flash-preview' : this.config.openAiModel,
    };
  }

  async chat(role: string, message: string, history: ChatMessage[]): Promise<{ reply: string; provider: string; model: string }> {
    const member = this.listMembers().find((m) => m.role === role);
    if (!member) throw new Error('Miembro de la Junta Directiva no encontrado.');
    const cleanMessage = String(message || '').trim().slice(0, 8000);
    if (!cleanMessage) throw new Error('Escribe un mensaje para el miembro de la junta.');

    const safeHistory = (Array.isArray(history) ? history : [])
      .filter((h) => h && (h.role === 'user' || h.role === 'assistant') && typeof h.content === 'string')
      .slice(-12)
      .map((h) => ({ role: h.role, content: h.content.slice(0, 4000) }));

    const systemInstruction = [
      `Eres ${member.title} dentro de la Junta Directiva del proyecto Camilo Vidal.`,
      member.description ? `Descripción del rol: ${member.description}` : '',
      member.instructions ? `Instrucciones del rol:\n${member.instructions}` : '',
      'Contexto: Respondes en español, con claridad, criterio y enfoque práctico. Eres parte de la Junta Directiva de Camilo Vidal (13 puestos, mayoría 7/13). No ejecutes acciones externas; solo orienta, analiza y recomienda. Cuando una acción requiera autorización del usuario o decisión de junta, indícalo explícitamente.',
      'Mantén la respuesta concreta y útil para el usuario.',
    ].filter(Boolean).join('\n\n');

    const status = this.getProviderStatus();
    if (!status.preferred) {
      throw new Error('No hay API key configurada. Configura GEMINI_API_KEY u OPENAI_API_KEY en el entorno del servidor.');
    }

    const tryGemini = async () => {
      const ai = new GoogleGenAI({ apiKey: this.config.geminiApiKey! });
      const contents = [
        ...safeHistory.map((h) => ({
          role: h.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: h.content }],
        })),
        { role: 'user', parts: [{ text: cleanMessage }] },
      ];
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents,
        config: {
          systemInstruction,
          temperature: 0.5,
        },
      });
      const reply = (response.text || '').trim();
      if (!reply) throw new Error('El modelo no devolvió una respuesta.');
      return { reply, provider: 'Gemini', model: 'gemini-3-flash-preview' };
    };

    const tryOpenAi = async () => {
      const input = [
        { role: 'system', content: systemInstruction },
        ...safeHistory.map((h) => ({ role: h.role, content: h.content })),
        { role: 'user', content: cleanMessage },
      ];
      const res = await fetch('https://api.openai.com/v1/responses', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${this.config.openAiApiKey}`,
        },
        body: JSON.stringify({
          model: this.config.openAiModel,
          input,
          max_output_tokens: 1200,
        }),
      });
      const payload = (await res.json().catch(() => ({}))) as OpenAiResponse;
      if (!res.ok) {
        const msg = payload.error?.message || `OpenAI respondió con estado ${res.status}.`;
        throw new Error(msg);
      }
      const reply = responseText(payload);
      if (!reply) throw new Error('OpenAI no devolvió una respuesta.');
      return { reply, provider: 'OpenAI', model: this.config.openAiModel };
    };

    const order: Array<'gemini' | 'openai'> = status.openAiAvailable && status.geminiAvailable
      ? (status.preferred === 'gemini' ? ['gemini', 'openai'] : ['openai', 'gemini'])
      : (status.preferred === 'gemini' ? ['gemini'] : ['openai']);

    let lastError: unknown;
    for (const provider of order) {
      try {
        return provider === 'gemini' ? await tryGemini() : await tryOpenAi();
      } catch (err) {
        lastError = err;
        const msg = err instanceof Error ? err.message : String(err);
        const authLike = /401|403|unauth|api key|invalid|permission/i.test(msg);
        const hasFallback = order.length > 1;
        if (!(authLike && hasFallback)) break;
      }
    }
    throw (lastError instanceof Error ? lastError : new Error('No se pudo obtener respuesta de la Junta Directiva.'));
  }
}

import { MessageSquare, Send, Users } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';

interface JuntaMember {
  role: string;
  title: string;
  voting: boolean;
  profile: string | null;
  description: string;
  instructions: string;
}

interface ProviderStatus {
  geminiAvailable: boolean;
  openAiAvailable: boolean;
  preferred: 'gemini' | 'openai' | null;
  model: string;
}

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export function AdminJuntaDirectivaTab() {
  const { authFetch } = useAuth();
  const [members, setMembers] = useState<JuntaMember[]>([]);
  const [provider, setProvider] = useState<ProviderStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedRole, setSelectedRole] = useState<string>('');
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState('');
  const [conversations, setConversations] = useState<Record<string, ChatMessage[]>>({});

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const res = await authFetch('/api/admin/junta/members');
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'No se pudo cargar la Junta Directiva.');
        if (!active) return;
        const list = (data.members || []) as JuntaMember[];
        setMembers(list);
        setProvider((data.provider || null) as ProviderStatus | null);
        setSelectedRole((prev) => prev || list[0]?.role || '');
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Error cargando la Junta Directiva.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [authFetch]);

  const selected = useMemo(() => members.find((m) => m.role === selectedRole) || null, [members, selectedRole]);
  const messages = selectedRole ? (conversations[selectedRole] || []) : [];

  const sendMessage = async () => {
    const text = draft.trim();
    if (!text || !selectedRole || sending) return;
    setChatError('');
    setSending(true);
    const nextHistory: ChatMessage[] = [...(conversations[selectedRole] || []), { role: 'user', content: text }];
    setConversations((prev) => ({ ...prev, [selectedRole]: nextHistory }));
    setDraft('');
    try {
      const res = await authFetch('/api/admin/junta/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: selectedRole, message: text, history: nextHistory.slice(-12) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo obtener respuesta.');
      const reply = String(data.reply || '').trim();
      setConversations((prev) => ({
        ...prev,
        [selectedRole]: [...(prev[selectedRole] || nextHistory), { role: 'assistant', content: reply }],
      }));
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Error al enviar el mensaje.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-editorial text-2xl font-semibold text-[var(--text-ink)]">Junta Directiva</h2>
          <p className="text-sm text-[var(--text-muted)]">
            Miembros vinculados desde <span className="font-mono text-xs">Junta Directiva - Camilo Vidal/equipo.json</span>. Selecciona un miembro para conversar.
          </p>
        </div>
        <div className="text-xs text-[var(--text-muted)] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2">
          {provider?.preferred ? (
            <span>
              Chat activo con <span className="font-medium text-[var(--text-ink)]">{provider.preferred === 'gemini' ? 'Gemini' : 'OpenAI'}</span>
              {provider.model ? ` (${provider.model})` : ''}
            </span>
          ) : (
            <span className="text-[var(--status-warning)]">Configura GEMINI_API_KEY u OPENAI_API_KEY para habilitar el chat.</span>
          )}
        </div>
      </div>

      {loading && <p className="text-sm text-[var(--text-muted)]">Cargando miembros de la Junta Directiva...</p>}
      {error && <p className="text-sm text-[var(--status-error)]">{error}</p>}

      {!loading && !error && members.length === 0 && (<p className="text-sm text-[var(--text-muted)]">No se encontraron miembros de la Junta Directiva. Verifica el archivo <span className="font-mono text-xs">Junta Directiva - Camilo Vidal/equipo.json</span>.</p>)}
      {!loading && !error && members.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <aside className="lg:col-span-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--border-hairline)] flex items-center gap-2">
              <Users className="w-4 h-4 text-[var(--brand-green)]" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-[var(--text-ink)]">Miembros ({members.length})</h3>
            </div>
            <ul className="max-h-[520px] overflow-auto p-2 space-y-1">
              {members.map((member) => {
                const active = member.role === selectedRole;
                return (
                  <li key={member.role}>
                    <button
                      type="button"
                      onClick={() => { setSelectedRole(member.role); setChatError(''); }}
                      className={`w-full text-left px-3 py-2.5 rounded-md border transition-colors ${
                        active
                          ? 'bg-[var(--brand-green-soft)] border-[var(--brand-green)]/20 text-[var(--text-ink)]'
                          : 'bg-transparent border-transparent hover:bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:text-[var(--text-ink)]'
                      }`}
                    >
                      <div className="text-sm font-medium leading-snug">{member.title}</div>
                      <div className="text-[11px] mt-0.5 opacity-80 flex items-center gap-2">
                        <span className="font-mono">{member.role}</span>
                        {member.voting && <span className="text-[var(--accent-gold)]">• voto</span>}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </aside>

          <section className="lg:col-span-8 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] flex flex-col min-h-[520px]">
            <div className="px-4 py-3 border-b border-[var(--border-hairline)]">
              {selected ? (
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-[var(--brand-green)]" aria-hidden="true" />
                    <h3 className="text-sm font-semibold text-[var(--text-ink)]">{selected.title}</h3>
                  </div>
                  <p className="text-xs text-[var(--text-muted)] line-clamp-2">
                    {selected.description || 'Miembro de la Junta Directiva de Camilo Vidal.'}
                  </p>
                </div>
              ) : (
                <p className="text-sm text-[var(--text-muted)]">Selecciona un miembro para iniciar el chat.</p>
              )}
            </div>

            <div className="flex-1 overflow-auto p-4 space-y-3 bg-[var(--bg-canvas)]/40">
              {selected && messages.length === 0 && (
                <div className="text-sm text-[var(--text-muted)] py-8 text-center">
                  Inicia la conversación con {selected.title}. El chat usa la API configurada en el servidor (Gemini u OpenAI).
                </div>
              )}
              {messages.map((msg, idx) => (
                <div key={`${msg.role}-${idx}`} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] rounded-lg px-3.5 py-2.5 text-sm whitespace-pre-wrap leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[var(--brand-green)] text-white'
                      : 'bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--text-ink)]'
                  }`}>
                    {msg.content}
                  </div>
                </div>
              ))}
              {sending && (
                <div className="flex justify-start">
                  <div className="max-w-[85%] rounded-lg px-3.5 py-2.5 text-sm bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--text-muted)]">
                    Pensando...
                  </div>
                </div>
              )}
            </div>

            <div className="p-3 border-t border-[var(--border-hairline)] space-y-2">
              {chatError && <p className="text-xs text-[var(--status-error)]">{chatError}</p>}
              <div className="flex gap-2">
                <textarea
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      void sendMessage();
                    }
                  }}
                  placeholder={selected ? `Escribe a ${selected.title}...` : 'Selecciona un miembro...'}
                  disabled={!selected || sending}
                  rows={2}
                  className="flex-1 resize-none rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-ink)] placeholder:text-[var(--text-muted)] disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => void sendMessage()}
                  disabled={!selected || sending || !draft.trim()}
                  className="self-end inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[var(--brand-green)] text-white text-sm font-medium hover:bg-[var(--brand-green-hover)] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                  Enviar
                </button>
              </div>
              <p className="text-[11px] text-[var(--text-muted)]">
                Enter para enviar, Shift+Enter para salto de línea. Las respuestas son orientativas y no ejecutan acciones externas.
              </p>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { BOARD_DECISION_CATEGORIES, GOVERNED_TEAMS, TEAM_DECISION_CATEGORIES, type GovernedTeamId, type GovernancePolicy, type TeamDecision } from '../../../shared/team-governance';
import { useAuth } from '../../context/AuthContext';

const field = 'mt-1 block w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 text-[var(--text-ink)]';
const button = 'inline-flex rounded-lg bg-[var(--brand-green)] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50';

export function TeamGovernance({ fixedTeamId }: { fixedTeamId?: GovernedTeamId }) {
  const { authFetch } = useAuth();
  const [policy, setPolicy] = useState<GovernancePolicy | null>(null);
  const [decisions, setDecisions] = useState<TeamDecision[]>([]);
  const [teamId, setTeamId] = useState<GovernedTeamId>(fixedTeamId || GOVERNED_TEAMS[0].id);
  const [title, setTitle] = useState('');
  const [detail, setDetail] = useState('');
  const [category, setCategory] = useState<string>(TEAM_DECISION_CATEGORIES[fixedTeamId || 'contable'][0].id);
  const scope = BOARD_DECISION_CATEGORIES.some((c) => c.id === category) ? 'elevar' : 'interna';
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    try {
      const response = await authFetch('/api/admin/ai/board/governance', { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'No se pudo consultar el modelo.');
      setPolicy(data.policy); setDecisions(data.decisions); setError('');
    } catch (e) { setError(e instanceof Error ? e.message : 'Error de consulta.'); }
  }, [authFetch]);
  useEffect(() => { void load(); }, [load]);

  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError('');
    try {
      const response = await authFetch('/api/admin/ai/board/governance/decisions', { method: 'POST',
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ teamId, title, detail, scope, category }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'No se pudo registrar la decisión.');
      setTitle(''); setDetail(''); await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Error guardando la decisión.'); }
    finally { setBusy(false); }
  }

  return <section className="space-y-5 text-[var(--text-ink)]">
    {fixedTeamId ? <h2 className="text-xl font-semibold">Decisiones del equipo</h2> : <header><p className="text-xs font-semibold uppercase text-[var(--brand-green)]">Equipos de trabajo</p>
      <h1 className="font-editorial text-3xl font-semibold">Autonomía de equipos</h1></header>}
    {error && <p role="alert" className="text-sm text-[var(--status-error)]">{error}</p>}
    <div className="space-y-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
      <h2 className="font-semibold">Modelo de gestión descentralizada</h2>
      <p className="text-sm">{policy ? 'Activo' : 'Pendiente de aprobación y ejecución'}</p>
      <p className="text-sm text-[var(--text-muted)]">La Junta define políticas, objetivos y presupuestos. Cada equipo decide asuntos internos dentro de sus facultades. Los gastos adicionales, cambios de alcance y asuntos que afecten a otros equipos se elevan a la Junta.</p>
      {policy && <p className="text-xs text-[var(--text-muted)]">Acuerdo de origen · {new Date(policy.activatedAt).toLocaleString('es-CO')} · {policy.origin === 'asistente' ? 'Votación simulada por el asistente' : 'Votación de IA'}</p>}
    </div>
    {!fixedTeamId && <div className="grid gap-3 sm:grid-cols-3">{GOVERNED_TEAMS.map((team) => <div key={team.id} className="rounded-lg border border-[var(--border-hairline)] p-3 text-sm font-semibold">{team.name}</div>)}</div>}
    {policy && <form onSubmit={submit} className="space-y-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
      <h2 className="font-semibold">Registrar una decisión</h2>
      {!fixedTeamId && <label className="block text-sm">Equipo<select className={field} value={teamId} onChange={(e) => {
        const id = e.target.value as GovernedTeamId;
        setTeamId(id); setCategory(TEAM_DECISION_CATEGORIES[id][0].id);
      }}>
        {GOVERNED_TEAMS.map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}</select></label>}
      <label className="block text-sm">Título<input required minLength={5} maxLength={150} className={field} value={title} onChange={(e) => setTitle(e.target.value)} /></label>
      <label className="block text-sm">Fundamento y alcance<textarea required minLength={10} maxLength={1500} className={field} value={detail} onChange={(e) => setDetail(e.target.value)} /></label>
      <label className="block text-sm">Tipo de decisión<select className={field} value={category} onChange={(e) => setCategory(e.target.value)}>
        <optgroup label="Facultades internas">{TEAM_DECISION_CATEGORIES[teamId as keyof typeof TEAM_DECISION_CATEGORIES].map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</optgroup>
        <optgroup label="Requiere Junta">{BOARD_DECISION_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</optgroup>
      </select></label>
      <p className="text-xs text-[var(--text-muted)]">{scope === 'elevar' ? 'Se creará una propuesta pendiente para la Junta.' : 'Se registrará como decisión interna del equipo.'}</p>
      <button disabled={busy} className={button}>{scope === 'elevar' ? 'Enviar a la Junta' : 'Guardar decisión'}</button>
    </form>}
    <div className="space-y-3"><h2 className="text-lg font-semibold">Registro de decisiones</h2>
      {!decisions.some((d) => !fixedTeamId || d.teamId === fixedTeamId) && <p className="text-sm text-[var(--text-muted)]">Aún no hay decisiones registradas.</p>}
      {decisions.filter((d) => !fixedTeamId || d.teamId === fixedTeamId).map((decision) => <article key={decision.id} className="space-y-1 rounded-lg border border-[var(--border-hairline)] p-3 text-sm">
        <strong>{decision.title}</strong><p>{GOVERNED_TEAMS.find((t) => t.id === decision.teamId)?.name} · {decision.scope === 'interna' ? 'Interna' : 'Elevada a la Junta'}</p>
        <p className="whitespace-pre-wrap">{decision.detail}</p>
        {decision.boardSessionId && <Link className="underline" to={`/dashboard/junta-directiva/agentes/mesa-redonda?reunion=${decision.boardSessionId}`}>Abrir propuesta en Mesa Redonda</Link>}
      </article>)}
    </div>
  </section>;
}

import { BookOpen, ExternalLink, Shuffle, Eye, ChevronRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import { PUC_CUENTAS, type PucAccount } from './pucCuentas';

const NIVEL_LABEL: Record<PucAccount['nivel'], string> = {
  clase: 'Clase',
  grupo: 'Grupo',
  cuenta: 'Cuenta',
  subcuenta: 'Subcuenta',
};

function getHierarchy(code: string) {
  const clase = code.slice(0, 1);
  const grupo = code.length >= 2 ? code.slice(0, 2) : '';
  const cuenta = code.length >= 4 ? code.slice(0, 4) : '';
  const find = (c: string) => PUC_CUENTAS.find((x) => x.codigo === c);
  return {
    clase: find(clase),
    grupo: grupo ? find(grupo) : undefined,
    cuenta: cuenta && cuenta !== code ? find(cuenta) : undefined,
  };
}

function pickRandom(items: PucAccount[], excludeCode?: string) {
  if (items.length === 0) return null;
  const pool = items.length > 1 ? items.filter((i) => i.codigo !== excludeCode) : items;
  return pool[Math.floor(Math.random() * pool.length)] || items[0];
}

export function AdminTesoreriaPucEstudioTab() {
  const [nivel, setNivel] = useState<'' | PucAccount['nivel']>('');
  const [clase, setClase] = useState('');
  const [mode, setMode] = useState<'tarjeta' | 'codigo-a-nombre' | 'nombre-a-codigo'>('tarjeta');
  const [current, setCurrent] = useState<PucAccount | null>(() => pickRandom(PUC_CUENTAS));
  const [revealed, setRevealed] = useState(false);
  const [score, setScore] = useState({ ok: 0, total: 0 });

  const pool = useMemo(() => {
    return PUC_CUENTAS.filter((c) => {
      if (nivel && c.nivel !== nivel) return false;
      if (clase && !c.codigo.startsWith(clase)) return false;
      return true;
    });
  }, [nivel, clase]);

  const next = (mark?: 'ok' | 'bad') => {
    if (mark) setScore((s) => ({ ok: s.ok + (mark === 'ok' ? 1 : 0), total: s.total + 1 }));
    setCurrent(pickRandom(pool, current?.codigo));
    setRevealed(false);
  };

  const currentHierarchy = current ? getHierarchy(current.codigo) : null;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-md bg-[var(--brand-green-soft)] flex items-center justify-center text-[var(--brand-green)] border border-[var(--brand-green)]/20">
          <BookOpen className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-xl font-semibold text-[var(--text-ink)] tracking-tight">Estudio PUC</h2>
          <p className="text-sm text-[var(--text-muted)]">Practica las cuentas contables (clase, grupo, cuenta y subcuenta). En puc.com.co cada código tiene descripción y dinámica.</p>
        </div>
      </div>

      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
        <label className="block">
          <span className="text-xs font-medium text-[var(--text-muted)]">Modo</span>
          <select value={mode} onChange={(e) => { setMode(e.target.value as any); setRevealed(false); }} className="mt-1 w-full px-3 py-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm text-[var(--text-ink)]">
            <option value="tarjeta">Tarjeta (ver y estudiar)</option>
            <option value="codigo-a-nombre">Práctica: código → nombre</option>
            <option value="nombre-a-codigo">Práctica: nombre → código</option>
          </select>
        </label>
        <label className="block">
          <span className="text-xs font-medium text-[var(--text-muted)]">Clase</span>
          <select value={clase} onChange={(e) => { setClase(e.target.value); setRevealed(false); setCurrent(null); setTimeout(()=>setCurrent(pickRandom(PUC_CUENTAS.filter(c=>(!nivel||c.nivel===nivel)&&(!e.target.value||c.codigo.startsWith(e.target.value))))),0); }} className="mt-1 w-full px-3 py-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm text-[var(--text-ink)]">
            <option value="">Todas</option>
            <option value="1">1 Activo</option>
            <option value="2">2 Pasivo</option>
            <option value="3">3 Patrimonio</option>
            <option value="4">4 Ingresos</option>
            <option value="5">5 Gastos</option>
            <option value="6">6 Costos de ventas</option>
            <option value="7">7 Costos de producción</option>
            <option value="8">8 Orden deudoras</option>
            <option value="9">9 Orden acreedoras</option>
          </select>
        </label>
        <label className="block">
          <span className="text-xs font-medium text-[var(--text-muted)]">Nivel</span>
          <select value={nivel} onChange={(e) => { const v = e.target.value as any; setNivel(v); setRevealed(false); setCurrent(pickRandom(PUC_CUENTAS.filter(c=>(!v||c.nivel===v)&&(!clase||c.codigo.startsWith(clase))))); }} className="mt-1 w-full px-3 py-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm text-[var(--text-ink)]">
            <option value="">Todos</option>
            <option value="clase">Clase</option>
            <option value="grupo">Grupo</option>
            <option value="cuenta">Cuenta</option>
            <option value="subcuenta">Subcuenta</option>
          </select>
        </label>
        <div className="flex items-end">
          <div className="text-sm text-[var(--text-muted)]">Pool: <span className="font-medium text-[var(--text-ink)]">{pool.length}</span> cuentas · Aciertos: <span className="font-medium text-[var(--brand-green)]">{score.ok}</span>/{score.total}</div>
        </div>
      </div>

      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5 sm:p-6 space-y-5">
        {!current ? (
          <div className="space-y-3">
            <p className="text-sm text-[var(--text-muted)]">No hay cuentas en el filtro seleccionado.</p>
            <button type="button" onClick={() => next()} className="btn btn-secondary">Intentar de nuevo</button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-[var(--brand-green-soft)] text-[var(--brand-green)] border border-[var(--brand-green)]/20">
                {NIVEL_LABEL[current.nivel]}
              </span>
              <a href={`https://puc.com.co/${current.codigo}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm text-[var(--brand-green)] hover:underline">
                Ver en puc.com.co <ExternalLink className="w-4 h-4" />
              </a>
            </div>

            <div className="rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-hairline)] p-5">
              {mode === 'nombre-a-codigo' && !revealed ? (
                <>
                  <p className="text-xs uppercase tracking-wide text-[var(--text-muted)] mb-2">Nombre</p>
                  <p className="text-2xl font-semibold text-[var(--text-ink)]">{current.nombre.replace(/\*$/, '')}</p>
                  <p className="mt-4 text-sm text-[var(--text-muted)]">¿Cuál es el código?</p>
                </>
              ) : mode === 'codigo-a-nombre' && !revealed ? (
                <>
                  <p className="text-xs uppercase tracking-wide text-[var(--text-muted)] mb-2">Código</p>
                  <p className="text-3xl font-mono font-semibold text-[var(--text-ink)]">{current.codigo}</p>
                  <p className="mt-4 text-sm text-[var(--text-muted)]">¿Cuál es el nombre y su nivel?</p>
                </>
              ) : (
                <>
                  <p className="text-xs uppercase tracking-wide text-[var(--text-muted)] mb-2">Código</p>
                  <p className="text-3xl font-mono font-semibold text-[var(--text-ink)]">{current.codigo}</p>
                  <p className="mt-3 text-lg text-[var(--text-ink)]">{current.nombre.replace(/\*$/, '')}</p>
                  <p className="mt-1 text-sm text-[var(--text-muted)]">Nivel: {NIVEL_LABEL[current.nivel]}</p>
                </>
              )}
            </div>

            {(revealed || mode === 'tarjeta') && currentHierarchy && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-lg border border-[var(--border-hairline)] p-3">
                  <p className="text-[11px] uppercase tracking-wide text-[var(--text-muted)]">Clase</p>
                  <p className="text-sm font-medium text-[var(--text-ink)] mt-1">{currentHierarchy.clase ? `${currentHierarchy.clase.codigo} — ${currentHierarchy.clase.nombre}` : '—'}</p>
                </div>
                <div className="rounded-lg border border-[var(--border-hairline)] p-3">
                  <p className="text-[11px] uppercase tracking-wide text-[var(--text-muted)]">Grupo</p>
                  <p className="text-sm font-medium text-[var(--text-ink)] mt-1">{currentHierarchy.grupo ? `${currentHierarchy.grupo.codigo} — ${currentHierarchy.grupo.nombre}` : '—'}</p>
                </div>
                <div className="rounded-lg border border-[var(--border-hairline)] p-3">
                  <p className="text-[11px] uppercase tracking-wide text-[var(--text-muted)]">Cuenta</p>
                  <p className="text-sm font-medium text-[var(--text-ink)] mt-1">{currentHierarchy.cuenta ? `${currentHierarchy.cuenta.codigo} — ${currentHierarchy.cuenta.nombre.replace(/\*$/, '')}` : (current.nivel === 'cuenta' ? `${current.codigo} — ${current.nombre.replace(/\*$/, '')}` : '—')}</p>
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {mode !== 'tarjeta' && !revealed ? (
                <button type="button" onClick={() => setRevealed(true)} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--brand-green)] text-white text-sm font-medium hover:opacity-90">
                  <Eye className="w-4 h-4" /> Ver respuesta
                </button>
              ) : mode !== 'tarjeta' ? (
                <>
                  <button type="button" onClick={() => next('ok')} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--brand-green)] text-white text-sm font-medium hover:opacity-90">La sabía</button>
                  <button type="button" onClick={() => next('bad')} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[var(--border-hairline)] text-sm font-medium text-[var(--text-ink)] hover:bg-[var(--bg-canvas)]">No la sabía</button>
                </>
              ) : null}
              <button type="button" onClick={() => next()} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[var(--border-hairline)] text-sm font-medium text-[var(--text-ink)] hover:bg-[var(--bg-canvas)]">
                <Shuffle className="w-4 h-4" /> Siguiente
              </button>
              <a href={`https://puc.com.co/${current.codigo}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[var(--border-hairline)] text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text-ink)] hover:bg-[var(--bg-canvas)]">
                Descripción y dinámica <ChevronRight className="w-4 h-4" />
              </a>
            </div>
          </>
        )}
      </div>

      <p className="text-xs text-[var(--text-muted)]">Tip: abre “Ver en puc.com.co” para estudiar la descripción y la dinámica (débitos/créditos) de cada código.</p>
    </div>
  );
}

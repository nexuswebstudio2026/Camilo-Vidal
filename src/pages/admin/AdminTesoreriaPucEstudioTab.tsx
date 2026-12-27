import { BookOpen, ExternalLink, Shuffle, Eye, ChevronRight, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { PUC_CUENTAS, type PucAccount } from './pucCuentas';

const NIVEL_LABEL: Record<PucAccount['nivel'], string> = {
  clase: 'Clase',
  grupo: 'Grupo',
  cuenta: 'Cuenta',
  subcuenta: 'Subcuenta',
};

type Asiento = {
  keywords: string[];
  titulo: string;
  debito: { codigo: string; nota?: string }[];
  credito: { codigo: string; nota?: string }[];
};

const ASIENTOS: Asiento[] = [
  { keywords: ['venta', 'mercancia', 'mercancía', 'credito', 'crédito'], titulo: 'Venta de mercancías a crédito', debito: [{ codigo: '1305', nota: 'Clientes (valor total)' }], credito: [{ codigo: '4135', nota: 'Comercio al por mayor y al por menor' }, { codigo: '2408', nota: 'IVA generado (si aplica)' }] },
  { keywords: ['venta', 'mercancia', 'mercancía', 'contado'], titulo: 'Venta de mercancías de contado', debito: [{ codigo: '1105', nota: 'Caja / o 1110 Bancos' }], credito: [{ codigo: '4135', nota: 'Comercio al por mayor y al por menor' }, { codigo: '2408', nota: 'IVA generado (si aplica)' }] },
  { keywords: ['compra', 'terreno', 'contado'], titulo: 'Compra de terreno de contado', debito: [{ codigo: '1504', nota: 'Terrenos' }], credito: [{ codigo: '1105', nota: 'Caja / o 1110 Bancos' }] },
  { keywords: ['compra', 'terreno', 'credito', 'crédito'], titulo: 'Compra de terreno a crédito', debito: [{ codigo: '1504', nota: 'Terrenos' }], credito: [{ codigo: '2205', nota: 'Proveedores / acreedores' }] },
  { keywords: ['compra', 'mercancia', 'mercancía', 'contado'], titulo: 'Compra de mercancía de contado', debito: [{ codigo: '6205', nota: 'Compra de mercancías' }, { codigo: '2408', nota: 'IVA descontable (si aplica)' }], credito: [{ codigo: '1105', nota: 'Caja / o 1110 Bancos' }] },
  { keywords: ['compra', 'mercancia', 'mercancía', 'credito', 'crédito'], titulo: 'Compra de mercancía a crédito', debito: [{ codigo: '6205', nota: 'Compra de mercancías' }, { codigo: '2408', nota: 'IVA descontable (si aplica)' }], credito: [{ codigo: '2205', nota: 'Proveedores nacionales' }] },
  { keywords: ['pago', 'salario', 'nomina', 'nómina'], titulo: 'Pago de salarios / nómina', debito: [{ codigo: '5105', nota: 'Gastos de personal' }, { codigo: '2505', nota: 'Salarios por pagar (si se liquida pasivo)' }], credito: [{ codigo: '1110', nota: 'Bancos / o 1105 Caja' }, { codigo: '2370', nota: 'Retenciones y aportes de nómina (si aplica)' }] },
  { keywords: ['recibo', 'salario', 'ingreso', 'sueldo'], titulo: 'Recibo de salario / ingreso personal', debito: [{ codigo: '1110', nota: 'Bancos / o 1105 Caja' }], credito: [{ codigo: '4135', nota: 'Ingreso/contrapartida según caso' }] },
  { keywords: ['pago', 'arriendo', 'arrendamiento'], titulo: 'Pago de arriendo', debito: [{ codigo: '5120', nota: 'Arrendamientos' }], credito: [{ codigo: '1105', nota: 'Caja / o 1110 Bancos' }] },
  { keywords: ['pago', 'servicios', 'publicos', 'públicos', 'luz', 'agua', 'telefono', 'teléfono'], titulo: 'Pago de servicios públicos', debito: [{ codigo: '5135', nota: 'Servicios' }], credito: [{ codigo: '1105', nota: 'Caja / o 1110 Bancos' }] },
  { keywords: ['aporte', 'socio', 'capital'], titulo: 'Aporte de capital', debito: [{ codigo: '1105', nota: 'Caja / o 1110 Bancos' }], credito: [{ codigo: '3105', nota: 'Capital suscrito y pagado' }] },
  { keywords: ['prestamo', 'préstamo', 'banco', 'obligacion', 'obligación'], titulo: 'Préstamo bancario recibido', debito: [{ codigo: '1110', nota: 'Bancos' }], credito: [{ codigo: '2105', nota: 'Obligaciones financieras - bancos nacionales' }] },
  { keywords: ['pago', 'prestamo', 'préstamo'], titulo: 'Pago de préstamo', debito: [{ codigo: '2105', nota: 'Obligaciones financieras' }, { codigo: '5305', nota: 'Gastos financieros (intereses, si aplica)' }], credito: [{ codigo: '1110', nota: 'Bancos / o 1105 Caja' }] },
  { keywords: ['cuenta', 'cobro', 'recaudo', 'cliente'], titulo: 'Recaudo de cuenta por cobrar a cliente', debito: [{ codigo: '1105', nota: 'Caja / o 1110 Bancos' }], credito: [{ codigo: '1305', nota: 'Clientes' }] },
  { keywords: ['pago', 'proveedor'], titulo: 'Pago a proveedor', debito: [{ codigo: '2205', nota: 'Proveedores nacionales' }], credito: [{ codigo: '1105', nota: 'Caja / o 1110 Bancos' }] },
  { keywords: ['compra', 'equipo', 'computo', 'computación', 'computador', 'contado'], titulo: 'Compra de equipo de cómputo de contado', debito: [{ codigo: '1528', nota: 'Equipo de computación y comunicación' }], credito: [{ codigo: '1105', nota: 'Caja / o 1110 Bancos' }] },
];

function getHierarchy(code: string) {
  const clase = code.slice(0, 1);
  const grupo = code.length >= 2 ? code.slice(0, 2) : '';
  const cuenta = code.length >= 4 ? code.slice(0, 4) : '';
  const find = (c: string) => PUC_CUENTAS.find((x) => x.codigo === c);
  return { clase: find(clase), grupo: grupo ? find(grupo) : undefined, cuenta: cuenta && cuenta !== code ? find(cuenta) : undefined };
}

function pickRandom(items: PucAccount[], excludeCode?: string) {
  if (items.length === 0) return null;
  const pool = items.length > 1 ? items.filter((i) => i.codigo !== excludeCode) : items;
  return pool[Math.floor(Math.random() * pool.length)] || items[0];
}

function normalizeText(s: string) {
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
}

function scoreAsiento(text: string, a: Asiento) {
  const t = normalizeText(text);
  let score = 0;
  for (const k of a.keywords) if (t.includes(normalizeText(k))) score += 1;
  return score;
}

export function AdminTesoreriaPucEstudioTab() {
  const [nivel, setNivel] = useState<'' | PucAccount['nivel']>('');
  const [clase, setClase] = useState('');
  const [mode, setMode] = useState<'tarjeta' | 'codigo-a-nombre' | 'nombre-a-codigo' | 'asiento'>('tarjeta');
  const [current, setCurrent] = useState<PucAccount | null>(() => pickRandom(PUC_CUENTAS));
  const [revealed, setRevealed] = useState(false);
  const [score, setScore] = useState({ ok: 0, total: 0 });
  const [asientoText, setAsientoText] = useState('');
  const [monto, setMonto] = useState('');

  const pool = useMemo(() => PUC_CUENTAS.filter((c) => (!nivel || c.nivel === nivel) && (!clase || c.codigo.startsWith(clase))), [nivel, clase]);

  const next = (mark?: 'ok' | 'bad') => {
    if (mark) setScore((s) => ({ ok: s.ok + (mark === 'ok' ? 1 : 0), total: s.total + 1 }));
    setCurrent(pickRandom(pool, current?.codigo));
    setRevealed(false);
  };

  const currentHierarchy = current ? getHierarchy(current.codigo) : null;

  const asientoMatches = useMemo(() => {
    const t = asientoText.trim();
    if (!t) return [];
    return ASIENTOS.map((a) => ({ a, s: scoreAsiento(t, a) }))
      .filter((x) => x.s > 0)
      .sort((x, y) => y.s - x.s)
      .slice(0, 5)
      .map((x) => x.a);
  }, [asientoText]);

  const renderCuenta = (codigo: string, nota?: string) => {
    const c = PUC_CUENTAS.find((x) => x.codigo === codigo);
    return (
      <div key={codigo + (nota || '')} className="flex items-start justify-between gap-3 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2">
        <div>
          <div className="text-sm text-[var(--text-ink)]"><span className="font-mono font-medium">{codigo}</span>{c ? ` — ${c.nombre.replace(/\*$/, '')}` : ''}</div>
          {nota && <div className="text-xs text-[var(--text-muted)] mt-0.5">{nota}</div>}
        </div>
        <a href={`https://puc.com.co/${codigo}`} target="_blank" rel="noopener noreferrer" className="text-xs text-[var(--brand-green)] hover:underline whitespace-nowrap">Ver</a>
      </div>
    );
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-md bg-[var(--brand-green-soft)] flex items-center justify-center text-[var(--brand-green)] border border-[var(--brand-green)]/20">
          <BookOpen className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-xl font-semibold text-[var(--text-ink)] tracking-tight">Estudio PUC</h2>
          <p className="text-sm text-[var(--text-muted)]">Practica cuentas contables y asientos (débitos/créditos). Cada código enlaza a puc.com.co para ver descripción y dinámica.</p>
        </div>
      </div>

      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
        <label className="block">
          <span className="text-xs font-medium text-[var(--text-muted)]">Modo</span>
          <select value={mode} onChange={(e) => { setMode(e.target.value as any); setRevealed(false); }} className="mt-1 w-full px-3 py-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm text-[var(--text-ink)]">
            <option value="tarjeta">Tarjeta (ver y estudiar)</option>
            <option value="codigo-a-nombre">Práctica: código → nombre</option>
            <option value="nombre-a-codigo">Práctica: nombre → código</option>
            <option value="asiento">Práctica: transacción → débito/crédito</option>
          </select>
        </label>
        <label className="block">
          <span className="text-xs font-medium text-[var(--text-muted)]">Clase</span>
          <select value={clase} onChange={(e) => { setClase(e.target.value); setRevealed(false); setCurrent(null); setTimeout(()=>setCurrent(pickRandom(PUC_CUENTAS.filter(c=>(!nivel||c.nivel===nivel)&&(!e.target.value||c.codigo.startsWith(e.target.value))))),0); }} className="mt-1 w-full px-3 py-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm text-[var(--text-ink)]">
            <option value="">Todas</option>
            <option value="1">1 Activo</option><option value="2">2 Pasivo</option><option value="3">3 Patrimonio</option><option value="4">4 Ingresos</option><option value="5">5 Gastos</option><option value="6">6 Costos de ventas</option><option value="7">7 Costos de producción</option><option value="8">8 Orden deudoras</option><option value="9">9 Orden acreedoras</option>
          </select>
        </label>
        <label className="block">
          <span className="text-xs font-medium text-[var(--text-muted)]">Nivel</span>
          <select value={nivel} onChange={(e) => { const v = e.target.value as any; setNivel(v); setRevealed(false); setCurrent(pickRandom(PUC_CUENTAS.filter(c=>(!v||c.nivel===v)&&(!clase||c.codigo.startsWith(clase))))); }} className="mt-1 w-full px-3 py-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm text-[var(--text-ink)]">
            <option value="">Todos</option><option value="clase">Clase</option><option value="grupo">Grupo</option><option value="cuenta">Cuenta</option><option value="subcuenta">Subcuenta</option>
          </select>
        </label>
        <div className="flex items-end">
          <div className="text-sm text-[var(--text-muted)]">Pool: <span className="font-medium text-[var(--text-ink)]">{pool.length}</span> · Aciertos: <span className="font-medium text-[var(--brand-green)]">{score.ok}</span>/{score.total}</div>
        </div>
      </div>

      {mode === 'asiento' ? (
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5 sm:p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <label className="block md:col-span-2">
              <span className="block text-sm font-medium text-[var(--text-ink)]">Escribe la transacción</span>
              <p className="text-xs text-[var(--text-muted)] mt-1">Ejemplo: “venta de mercancías a crédito”, “compra de terreno de contado”.</p>
              <div className="mt-2 relative">
                <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input value={asientoText} onChange={(e) => setAsientoText(e.target.value)} placeholder="Describe la operación..." className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm text-[var(--text-ink)]" />
              </div>
            </label>
            <label className="block">
              <span className="block text-sm font-medium text-[var(--text-ink)]">Valor (opcional)</span>
              <p className="text-xs text-[var(--text-muted)] mt-1">Para ver el asiento con monto.</p>
              <input value={monto} onChange={(e) => setMonto(e.target.value)} placeholder="Ej: 1.000.000" className="mt-2 w-full px-3 py-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm text-[var(--text-ink)]" />
            </label>
          </div>

          {asientoText.trim() && asientoMatches.length === 0 && (
            <p className="text-sm text-[var(--text-muted)]">No encontré un asiento sugerido. Intenta con palabras como: venta, compra, contado, crédito, terreno, mercancía, salario, arriendo, proveedor, cliente.</p>
          )}

          {asientoMatches.slice(0, 1).map((a) => {
            const rows: { codigo: string; cuenta: string; debito: string; credito: string }[] = [];
            const m = monto.trim();
            a.debito.forEach((d, i) => {
              const c = PUC_CUENTAS.find((x) => x.codigo === d.codigo);
              rows.push({ codigo: d.codigo, cuenta: c ? c.nombre.replace(/\*$/, '') : d.nota || '', debito: m || (i === 0 ? '—' : ''), credito: '' });
            });
            a.credito.forEach((d, i) => {
              const c = PUC_CUENTAS.find((x) => x.codigo === d.codigo);
              rows.push({ codigo: d.codigo, cuenta: c ? c.nombre.replace(/\*$/, '') : d.nota || '', debito: '', credito: m || (i === 0 ? '—' : '') });
            });
            return (
              <div key={a.titulo} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] overflow-hidden">
                <div className="px-4 py-3 border-b border-[var(--border-hairline)]">
                  <h3 className="text-sm font-semibold text-[var(--text-ink)]">{a.titulo}</h3>
                </div>
                <div className="overflow-auto">
                  <table className="min-w-full text-sm">
                    <thead className="bg-[var(--bg-elevated)] text-[var(--text-muted)]">
                      <tr>
                        <th className="text-left px-4 py-3 font-medium">Código</th>
                        <th className="text-left px-4 py-3 font-medium">Cuenta</th>
                        <th className="text-right px-4 py-3 font-medium">Débito</th>
                        <th className="text-right px-4 py-3 font-medium">Crédito</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r, idx) => (
                        <tr key={r.codigo + idx} className="border-t border-[var(--border-hairline)]">
                          <td className="px-4 py-2.5 font-mono text-[var(--text-ink)] whitespace-nowrap">
                            <a href={`https://puc.com.co/${r.codigo}`} target="_blank" rel="noopener noreferrer" className="hover:underline text-[var(--brand-green)]">{r.codigo}</a>
                          </td>
                          <td className="px-4 py-2.5 text-[var(--text-ink)]">{r.cuenta}</td>
                          <td className="px-4 py-2.5 text-right text-[var(--text-ink)] whitespace-nowrap">{r.debito || '—'}</td>
                          <td className="px-4 py-2.5 text-right text-[var(--text-ink)] whitespace-nowrap">{r.credito || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5 sm:p-6 space-y-5">
          {!current ? (
            <div className="space-y-3">
              <p className="text-sm text-[var(--text-muted)]">No hay cuentas en el filtro seleccionado.</p>
              <button type="button" onClick={() => next()} className="btn btn-secondary">Intentar de nuevo</button>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-[var(--brand-green-soft)] text-[var(--brand-green)] border border-[var(--brand-green)]/20">{NIVEL_LABEL[current.nivel]}</span>
                <a href={`https://puc.com.co/${current.codigo}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm text-[var(--brand-green)] hover:underline">Ver en puc.com.co <ExternalLink className="w-4 h-4" /></a>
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
                  <div className="rounded-lg border border-[var(--border-hairline)] p-3"><p className="text-[11px] uppercase tracking-wide text-[var(--text-muted)]">Clase</p><p className="text-sm font-medium text-[var(--text-ink)] mt-1">{currentHierarchy.clase ? `${currentHierarchy.clase.codigo} — ${currentHierarchy.clase.nombre}` : '—'}</p></div>
                  <div className="rounded-lg border border-[var(--border-hairline)] p-3"><p className="text-[11px] uppercase tracking-wide text-[var(--text-muted)]">Grupo</p><p className="text-sm font-medium text-[var(--text-ink)] mt-1">{currentHierarchy.grupo ? `${currentHierarchy.grupo.codigo} — ${currentHierarchy.grupo.nombre}` : '—'}</p></div>
                  <div className="rounded-lg border border-[var(--border-hairline)] p-3"><p className="text-[11px] uppercase tracking-wide text-[var(--text-muted)]">Cuenta</p><p className="text-sm font-medium text-[var(--text-ink)] mt-1">{currentHierarchy.cuenta ? `${currentHierarchy.cuenta.codigo} — ${currentHierarchy.cuenta.nombre.replace(/\*$/, '')}` : (current.nivel === 'cuenta' ? `${current.codigo} — ${current.nombre.replace(/\*$/, '')}` : '—')}</p></div>
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                {mode !== 'tarjeta' && !revealed ? (
                  <button type="button" onClick={() => setRevealed(true)} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--brand-green)] text-white text-sm font-medium hover:opacity-90"><Eye className="w-4 h-4" /> Ver respuesta</button>
                ) : mode !== 'tarjeta' ? (
                  <>
                    <button type="button" onClick={() => next('ok')} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--brand-green)] text-white text-sm font-medium hover:opacity-90">La sabía</button>
                    <button type="button" onClick={() => next('bad')} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[var(--border-hairline)] text-sm font-medium text-[var(--text-ink)] hover:bg-[var(--bg-canvas)]">No la sabía</button>
                  </>
                ) : null}
                <button type="button" onClick={() => next()} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[var(--border-hairline)] text-sm font-medium text-[var(--text-ink)] hover:bg-[var(--bg-canvas)]"><Shuffle className="w-4 h-4" /> Siguiente</button>
                <a href={`https://puc.com.co/${current.codigo}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[var(--border-hairline)] text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text-ink)] hover:bg-[var(--bg-canvas)]">Descripción y dinámica <ChevronRight className="w-4 h-4" /></a>
              </div>
            </>
          )}
        </div>
      )}

      <p className="text-xs text-[var(--text-muted)]">Tip: usa el modo “transacción → débito/crédito” para practicar asientos (ej. venta a crédito, compra de terreno de contado). Cada código abre su descripción/dinámica en puc.com.co.</p>
    </div>
  );
}

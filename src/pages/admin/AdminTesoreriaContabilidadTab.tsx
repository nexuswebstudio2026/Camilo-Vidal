import { BookOpen, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { TreasuryAccountRecord, TreasuryExpenseRecord, TreasuryIncomeRecord } from '../../../shared/types';
import { useAuth } from '../../context/AuthContext';

type LibroContable = {
  libro: string;
  descripcion: string;
  pucCodigos: string;
  pucDetalle: string;
};

type JournalLine = {
  key: string;
  fecha: string;
  comprobante: string;
  origen: 'Ingreso' | 'Gasto' | 'Cuenta por cobrar' | 'Cuenta por pagar';
  descripcion: string;
  codigoPuc: string;
  cuentaPuc: string;
  debito: number;
  credito: number;
};

const LIBROS: LibroContable[] = [
  {
    libro: 'Libro Diario',
    descripcion: 'Registra en orden cronológico todas las operaciones económicas (comprobantes de ingreso, egreso, facturas, nómina, ajustes).',
    pucCodigos: '1 al 9',
    pucDetalle: 'Aplica todas las clases PUC según la operación (Activo, Pasivo, Patrimonio, Ingresos, Gastos, Costos, Cuentas de orden).',
  },
  {
    libro: 'Libro Mayor y Balances',
    descripcion: 'Resume los movimientos y saldos de cada cuenta contable (débitos, créditos y saldo final) para elaborar el balance de comprobación.',
    pucCodigos: '1 al 7 (principal)',
    pucDetalle: 'Control por cuenta/subcuenta PUC: ej. 1105 Caja, 1110 Bancos, 1305 Clientes, 2205 Proveedores, 4135 Comercio al por mayor/menor.',
  },
  {
    libro: 'Libro de Inventarios y Balances',
    descripcion: 'Presenta el detalle de inventarios, activos, pasivos, patrimonio y el estado de resultados al cierre del período.',
    pucCodigos: '1, 2, 3, 4, 5, 6, 7',
    pucDetalle: 'Balance general (1 Activo, 2 Pasivo, 3 Patrimonio) y estado de resultados (4 Ingresos, 5 Gastos, 6 Costos de ventas, 7 Costos de producción/operación).',
  },
  {
    libro: 'Libro Auxiliar de Caja/Bancos',
    descripcion: 'Detalla entradas y salidas de efectivo y movimientos bancarios, conciliando con extractos.',
    pucCodigos: '1105 / 1110',
    pucDetalle: '1105 Caja, 1110 Bancos (monedas nacionales), 1120 Cuentas de ahorro.',
  },
  {
    libro: 'Libro Auxiliar de Clientes (Cartera)',
    descripcion: 'Controla cuentas por cobrar por cliente, facturas, abonos y saldos pendientes.',
    pucCodigos: '1305 / 1355',
    pucDetalle: '1305 Clientes (nacionales), 1355 Anticipo de impuestos y contribuciones (según caso), 1380 Deudores varios.',
  },
  {
    libro: 'Libro Auxiliar de Proveedores (Cuentas por pagar)',
    descripcion: 'Controla obligaciones con proveedores, compras a crédito, pagos y saldos.',
    pucCodigos: '2205 / 2335',
    pucDetalle: '2205 Proveedores nacionales, 2335 Costos y gastos por pagar, 2365 Retención en la fuente.',
  },
  {
    libro: 'Libro Auxiliar de Compras y Ventas',
    descripcion: 'Registra facturas de compra y venta para control tributario (IVA, retenciones) y soporte contable.',
    pucCodigos: '4135 / 6205 / 2408',
    pucDetalle: '4135 Ingresos por comercio, 6205 Compra de mercancías, 2408 IVA por pagar, 1355/2367 IVA retenido/descontable según caso.',
  },
  {
    libro: 'Libro Auxiliar de Nómina',
    descripcion: 'Detalla salarios, devengados, deducciones, aportes parafiscales y seguridad social.',
    pucCodigos: '5105 / 2370 / 2380',
    pucDetalle: '5105 Gastos de personal, 2370 Retenciones y aportes de nómina, 2380 Acreedores varios (seguridad social/parafiscales).',
  },
  {
    libro: 'Libro de Actas y Registro de Socios',
    descripcion: 'Registra decisiones de la asamblea/junta y la composición societaria (aplica según tipo de entidad).',
    pucCodigos: '31 / 3105 / 3115',
    pucDetalle: '31 Capital social, 3105 Capital suscrito y pagado, 3115 Aportes sociales, 3305 Reservas obligatorias (según acuerdos).',
  },
];

function toNumber(value: string | undefined): number {
  const n = Number(String(value || '').replace(/[^0-9.-]/g, ''));
  return Number.isFinite(n) ? n : 0;
}

function money(value: number): string {
  if (!value) return '';
  return value.toLocaleString('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });
}

function formatDate(value: string): string {
  const raw = String(value || '').trim();
  if (!raw) return '—';
  const d = new Date(raw);
  if (!Number.isNaN(d.getTime()) && /^\d{4}-\d{2}-\d{2}/.test(raw)) {
    return d.toLocaleDateString('es-CO');
  }
  return raw;
}

export function AdminTesoreriaContabilidadTab() {
  const { authFetch } = useAuth();
  const [selected, setSelected] = useState<string>('Libro Diario');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [ingresos, setIngresos] = useState<TreasuryIncomeRecord[]>([]);
  const [gastos, setGastos] = useState<TreasuryExpenseRecord[]>([]);
  const [cxc, setCxc] = useState<TreasuryAccountRecord[]>([]);
  const [cxp, setCxp] = useState<TreasuryAccountRecord[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [ingRes, gasRes, cxcRes, cxpRes] = await Promise.all([
        authFetch('/api/admin/tesoreria/ingresos'),
        authFetch('/api/admin/tesoreria/gastos'),
        authFetch('/api/admin/tesoreria/cuentas-por-cobrar'),
        authFetch('/api/admin/tesoreria/cuentas-por-pagar'),
      ]);
      const [ingData, gasData, cxcData, cxpData] = await Promise.all([
        ingRes.json(), gasRes.json(), cxcRes.json(), cxpRes.json(),
      ]);
      if (!ingRes.ok) throw new Error(ingData.error || 'No se pudieron cargar los ingresos.');
      if (!gasRes.ok) throw new Error(gasData.error || 'No se pudieron cargar los gastos.');
      if (!cxcRes.ok) throw new Error(cxcData.error || 'No se pudieron cargar las cuentas por cobrar.');
      if (!cxpRes.ok) throw new Error(cxpData.error || 'No se pudieron cargar las cuentas por pagar.');
      setIngresos(Array.isArray(ingData.records) ? ingData.records : []);
      setGastos(Array.isArray(gasData.records) ? gasData.records : []);
      setCxc(Array.isArray(cxcData.records) ? cxcData.records : []);
      setCxp(Array.isArray(cxpData.records) ? cxpData.records : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error cargando datos contables.');
    } finally {
      setLoading(false);
    }
  }, [authFetch]);

  useEffect(() => { void load(); }, [load]);

  const journalLines = useMemo<JournalLine[]>(() => {
    const lines: JournalLine[] = [];

    for (const r of ingresos) {
      const monto = toNumber(r.monto);
      const fecha = r.fecha_ingreso;
      const base = { keyBase: `ing-${r.id}`, fecha, comprobante: `Ingreso #${r.id}`, origen: 'Ingreso' as const, descripcion: r.descripcion || r.tipo_ingreso || 'Ingreso' };
      lines.push({ key: `${base.keyBase}-d`, ...base, codigoPuc: '1105', cuentaPuc: 'Caja / Bancos (disponible)', debito: monto, credito: 0 });
      lines.push({ key: `${base.keyBase}-c`, ...base, codigoPuc: '4135', cuentaPuc: `Ingresos (${r.tipo_ingreso || 'ingreso registrado'})`, debito: 0, credito: monto });
    }

    for (const r of gastos) {
      const monto = toNumber(r.monto);
      const fecha = r.fecha_gasto;
      const base = { keyBase: `gas-${r.id}`, fecha, comprobante: `Gasto #${r.id}`, origen: 'Gasto' as const, descripcion: r.descripcion || r.tipo_gasto || 'Gasto' };
      lines.push({ key: `${base.keyBase}-d`, ...base, codigoPuc: '5135', cuentaPuc: `Gastos (${r.tipo_gasto || 'gasto registrado'})`, debito: monto, credito: 0 });
      lines.push({ key: `${base.keyBase}-c`, ...base, codigoPuc: '1105', cuentaPuc: 'Caja / Bancos (disponible)', debito: 0, credito: monto });
    }

    for (const r of cxc) {
      const monto = toNumber(r.monto);
      const fecha = r.fecha_emision || r.fecha_vencimiento;
      const base = { keyBase: `cxc-${r.id}`, fecha, comprobante: `CxC #${r.id}`, origen: 'Cuenta por cobrar' as const, descripcion: `${r.descripcion || 'Cuenta por cobrar'}${r.tercero ? ` — ${r.tercero}` : ''}` };
      lines.push({ key: `${base.keyBase}-d`, ...base, codigoPuc: '1305', cuentaPuc: 'Clientes (cuenta por cobrar)', debito: monto, credito: 0 });
      lines.push({ key: `${base.keyBase}-c`, ...base, codigoPuc: '4135', cuentaPuc: 'Ingresos / facturación', debito: 0, credito: monto });
    }

    for (const r of cxp) {
      const monto = toNumber(r.monto);
      const fecha = r.fecha_emision || r.fecha_vencimiento;
      const base = { keyBase: `cxp-${r.id}`, fecha, comprobante: `CxP #${r.id}`, origen: 'Cuenta por pagar' as const, descripcion: `${r.descripcion || 'Cuenta por pagar'}${r.tercero ? ` — ${r.tercero}` : ''}` };
      lines.push({ key: `${base.keyBase}-d`, ...base, codigoPuc: '5135', cuentaPuc: 'Gastos / costos por pagar', debito: monto, credito: 0 });
      lines.push({ key: `${base.keyBase}-c`, ...base, codigoPuc: '2205', cuentaPuc: 'Proveedores nacionales (cuenta por pagar)', debito: 0, credito: monto });
    }

    return lines.sort((a, b) => {
      const da = String(a.fecha || '');
      const db = String(b.fecha || '');
      if (da !== db) return da.localeCompare(db);
      return a.comprobante.localeCompare(b.comprobante, 'es');
    });
  }, [ingresos, gastos, cxc, cxp]);

  const selectedBook = LIBROS.find((l) => l.libro === selected) ?? LIBROS[0];
  const totalDebito = journalLines.reduce((s, l) => s + l.debito, 0);
  const totalCredito = journalLines.reduce((s, l) => s + l.credito, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-editorial text-2xl font-semibold text-[var(--text-ink)]">Contabilidad</h2>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            Libros contables con datos reales registrados en Tesorería (PUC Colombia).
          </p>
        </div>
        <button type="button" onClick={() => void load()} className="inline-flex items-center gap-2 px-3 py-2 rounded-md border border-[var(--border-hairline)] text-sm text-[var(--text-ink)] hover:bg-[var(--bg-elevated)]">
          <RefreshCw className="w-4 h-4" aria-hidden="true" /> Actualizar
        </button>
      </div>

      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 sm:p-5 space-y-3">
        <p className="text-sm font-medium text-[var(--text-ink)]">Filtrar por libro contable</p>
        <div className="flex flex-wrap gap-2">
          {LIBROS.map((l) => {
            const active = selected === l.libro;
            return (
              <button
                key={l.libro}
                type="button"
                onClick={() => setSelected(l.libro)}
                className={`px-3 py-1.5 rounded-md text-xs sm:text-sm border transition-colors ${
                  active
                    ? 'bg-[var(--brand-green)] text-white border-[var(--brand-green)]'
                    : 'bg-[var(--bg-canvas)] text-[var(--text-ink)] border-[var(--border-hairline)] hover:bg-[var(--bg-elevated)]'
                }`}
                aria-pressed={active}
              >
                {l.libro}
              </button>
            );
          })}
        </div>
      </div>

      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--border-hairline)] flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-[var(--brand-green)]" aria-hidden="true" />
          <div>
            <h3 className="text-sm font-semibold text-[var(--text-ink)]">{selectedBook.libro}</h3>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              {selectedBook.descripcion} Códigos PUC relacionados: {selectedBook.pucCodigos}.
            </p>
          </div>
        </div>

        {selected === 'Libro Diario' ? (
          <>
            {error && <p className="px-4 py-3 text-sm text-[var(--status-error)]">{error}</p>}
            <div className="overflow-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-[var(--bg-canvas)] text-[var(--text-muted)]">
                  <tr>
                    <th className="text-left px-4 py-3 font-medium">Fecha</th>
                    <th className="text-left px-4 py-3 font-medium">Comprobante</th>
                    <th className="text-left px-4 py-3 font-medium">Descripción (dato real)</th>
                    <th className="text-left px-4 py-3 font-medium">Código PUC</th>
                    <th className="text-left px-4 py-3 font-medium">Cuenta contable</th>
                    <th className="text-right px-4 py-3 font-medium">Débito</th>
                    <th className="text-right px-4 py-3 font-medium">Crédito</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td className="px-4 py-4 text-[var(--text-muted)]" colSpan={7}>Cargando movimientos...</td></tr>
                  ) : journalLines.length === 0 ? (
                    <tr><td className="px-4 py-4 text-[var(--text-muted)]" colSpan={7}>No hay movimientos registrados en Ingresos, Gastos, Cuentas por cobrar o Cuentas por pagar.</td></tr>
                  ) : (
                    journalLines.map((line) => (
                      <tr key={line.key} className="border-t border-[var(--border-hairline)] align-top">
                        <td className="px-4 py-3 text-[var(--text-ink)] whitespace-nowrap">{formatDate(line.fecha)}</td>
                        <td className="px-4 py-3 text-[var(--text-ink)] whitespace-nowrap">
                          <div>{line.comprobante}</div>
                          <div className="text-xs text-[var(--text-muted)]">{line.origen}</div>
                        </td>
                        <td className="px-4 py-3 text-[var(--text-muted)] min-w-[240px]">{line.descripcion}</td>
                        <td className="px-4 py-3 text-[var(--text-ink)] font-medium whitespace-nowrap">{line.codigoPuc}</td>
                        <td className="px-4 py-3 text-[var(--text-muted)] min-w-[220px]">{line.cuentaPuc}</td>
                        <td className="px-4 py-3 text-right text-[var(--text-ink)] whitespace-nowrap">{money(line.debito)}</td>
                        <td className="px-4 py-3 text-right text-[var(--text-ink)] whitespace-nowrap">{money(line.credito)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
                {!loading && journalLines.length > 0 && (
                  <tfoot>
                    <tr className="border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)] font-medium">
                      <td className="px-4 py-3 text-[var(--text-ink)]" colSpan={5}>Totales</td>
                      <td className="px-4 py-3 text-right text-[var(--text-ink)] whitespace-nowrap">{money(totalDebito)}</td>
                      <td className="px-4 py-3 text-right text-[var(--text-ink)] whitespace-nowrap">{money(totalCredito)}</td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </>
        ) : (
          <div className="px-4 py-4 space-y-3">
            <p className="text-sm text-[var(--text-muted)]">
              Este libro usa como base los movimientos reales registrados en Tesorería. La vista detallada automática está disponible en <span className="font-medium text-[var(--text-ink)]">Libro Diario</span>.
            </p>
            <div className="overflow-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-[var(--bg-canvas)] text-[var(--text-muted)]">
                  <tr>
                    <th className="text-left px-4 py-3 font-medium">Libro contable</th>
                    <th className="text-left px-4 py-3 font-medium">Descripción</th>
                    <th className="text-left px-4 py-3 font-medium">Código PUC</th>
                    <th className="text-left px-4 py-3 font-medium">Cuentas PUC relacionadas</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-t border-[var(--border-hairline)] align-top">
                    <td className="px-4 py-3 text-[var(--text-ink)] font-medium min-w-[180px]">{selectedBook.libro}</td>
                    <td className="px-4 py-3 text-[var(--text-muted)] min-w-[260px]">{selectedBook.descripcion}</td>
                    <td className="px-4 py-3 text-[var(--text-ink)] whitespace-nowrap">{selectedBook.pucCodigos}</td>
                    <td className="px-4 py-3 text-[var(--text-muted)] min-w-[280px]">{selectedBook.pucDetalle}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <p className="text-xs text-[var(--text-muted)]">
        El Libro Diario se construye con datos reales de Ingresos, Gastos, Cuentas por cobrar y Cuentas por pagar. La asignación de cuentas PUC es una referencia contable inicial y puede ajustarse según la política contable.
      </p>
    </div>
  );
}

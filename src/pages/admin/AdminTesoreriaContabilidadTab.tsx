import { BookOpen } from 'lucide-react';

type LibroContable = {
  libro: string;
  descripcion: string;
  pucCodigos: string;
  pucDetalle: string;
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

const PUC_CLASES = [
  { codigo: '1', nombre: 'Activo', naturaleza: 'Débito', ejemplo: '1105 Caja, 1110 Bancos, 1305 Clientes, 1435 Inventarios' },
  { codigo: '2', nombre: 'Pasivo', naturaleza: 'Crédito', ejemplo: '2105 Obligaciones financieras, 2205 Proveedores, 2365 Retención en la fuente' },
  { codigo: '3', nombre: 'Patrimonio', naturaleza: 'Crédito', ejemplo: '3105 Capital suscrito y pagado, 3605 Utilidad del ejercicio, 3705 Utilidades acumuladas' },
  { codigo: '4', nombre: 'Ingresos', naturaleza: 'Crédito', ejemplo: '4135 Comercio al por mayor y menor, 4175 Devoluciones en ventas, 4210 Financieros' },
  { codigo: '5', nombre: 'Gastos', naturaleza: 'Débito', ejemplo: '5105 Gastos de personal, 5135 Servicios, 5140 Gastos legales, 5160 Depreciaciones' },
  { codigo: '6', nombre: 'Costos de ventas', naturaleza: 'Débito', ejemplo: '6135 Comercio al por mayor y menor, 6205 De mercancías' },
  { codigo: '7', nombre: 'Costos de producción u operación', naturaleza: 'Débito', ejemplo: '7105 Materia prima, 7205 Mano de obra directa, 7305 Costos indirectos' },
  { codigo: '8', nombre: 'Cuentas de orden deudoras', naturaleza: 'Débito', ejemplo: '8105 Bienes y valores entregados en custodia' },
  { codigo: '9', nombre: 'Cuentas de orden acreedoras', naturaleza: 'Crédito (contra)', ejemplo: '9105 Responsabilidades contingentes / contra de orden deudoras' },
];

export function AdminTesoreriaContabilidadTab() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-editorial text-2xl font-semibold text-[var(--text-ink)]">Contabilidad</h2>
        <p className="text-sm text-[var(--text-muted)] mt-1">
          Libros contables y referencia de códigos según el Plan Único de Cuentas (PUC) para comerciantes en Colombia.
        </p>
      </div>

      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--border-hairline)] flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-[var(--brand-green)]" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-[var(--text-ink)]">Libros contables</h3>
        </div>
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
              {LIBROS.map((row) => (
                <tr key={row.libro} className="border-t border-[var(--border-hairline)] align-top">
                  <td className="px-4 py-3 text-[var(--text-ink)] font-medium min-w-[180px]">{row.libro}</td>
                  <td className="px-4 py-3 text-[var(--text-muted)] min-w-[260px]">{row.descripcion}</td>
                  <td className="px-4 py-3 text-[var(--text-ink)] whitespace-nowrap">{row.pucCodigos}</td>
                  <td className="px-4 py-3 text-[var(--text-muted)] min-w-[280px]">{row.pucDetalle}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--border-hairline)]">
          <h3 className="text-sm font-semibold text-[var(--text-ink)]">Referencia PUC (clases de cuentas)</h3>
          <p className="text-xs text-[var(--text-muted)] mt-1">Estructura base del Plan Único de Cuentas (Decreto 2650 de 1993) usada en Colombia.</p>
        </div>
        <div className="overflow-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-[var(--bg-canvas)] text-[var(--text-muted)]">
              <tr>
                <th className="text-left px-4 py-3 font-medium">Código</th>
                <th className="text-left px-4 py-3 font-medium">Clase</th>
                <th className="text-left px-4 py-3 font-medium">Naturaleza</th>
                <th className="text-left px-4 py-3 font-medium">Ejemplos de cuentas</th>
              </tr>
            </thead>
            <tbody>
              {PUC_CLASES.map((row) => (
                <tr key={row.codigo} className="border-t border-[var(--border-hairline)]">
                  <td className="px-4 py-3 text-[var(--text-ink)] font-medium">{row.codigo}</td>
                  <td className="px-4 py-3 text-[var(--text-ink)]">{row.nombre}</td>
                  <td className="px-4 py-3 text-[var(--text-muted)]">{row.naturaleza}</td>
                  <td className="px-4 py-3 text-[var(--text-muted)]">{row.ejemplo}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-xs text-[var(--text-muted)]">
        Referencia informativa. La aplicación contable concreta puede requerir ajustes según el tipo de entidad, NIIF y políticas contables vigentes.
      </p>
    </div>
  );
}

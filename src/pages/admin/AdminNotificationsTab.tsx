import { Bell, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import type { TreasuryNotification } from '../../../shared/types';
import { useAuth } from '../../context/AuthContext';

export function AdminNotificationsTab() {
  const { authFetch, session } = useAuth();
  const canCreate = session.kind !== 'tesoreria' || session.permissions?.canCreate === true;
  const canUpdate = session.kind !== 'tesoreria' || session.permissions?.canUpdate === true;
  const [items, setItems] = useState<TreasuryNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await authFetch('/api/admin/tesoreria/notifications');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudieron cargar las notificaciones.');
      setItems(Array.isArray(data.notifications) ? data.notifications : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error cargando notificaciones.');
    } finally {
      setLoading(false);
    }
  }, [authFetch]);

  useEffect(() => { void load(); }, [load]);

  const runCheck = async () => {
    setBusy(true); setError(''); setMessage('');
    try {
      const res = await authFetch('/api/admin/tesoreria/notifications/check', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo verificar tesorería.');
      setItems(Array.isArray(data.notifications) ? data.notifications : []);
      setMessage(`Verificación completada. Hojas revisadas: ${(data.checked || []).join(', ') || '—'}. Nuevas notificaciones: ${data.created || 0}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al verificar.');
    } finally { setBusy(false); }
  };

  const setStatus = async (id: string, estado: 'aprobado' | 'rechazado') => {
    setBusy(true); setError(''); setMessage('');
    try {
      const res = await authFetch(`/api/admin/tesoreria/notifications/${encodeURIComponent(id)}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ estado }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo actualizar la notificación.');
      setItems((prev) => prev.map((n) => n.id === id ? (data.notification || n) : n));
      setMessage(estado === 'aprobado' ? 'Notificación aprobada.' : 'Notificación rechazada.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al actualizar.');
    } finally { setBusy(false); }
  };

  const pending = items.filter((n) => n.estado === 'notificacion');

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-editorial text-2xl font-semibold text-[var(--text-ink)] flex items-center gap-2">
            <Bell className="w-6 h-6 text-[var(--brand-green)]" aria-hidden="true" /> Notificaciones
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            El auxiliar contable verifica las subpáginas/hojas de Tesorería y reporta si hubo movimientos por fecha (día). Puedes aceptar o rechazar cada notificación.
          </p>
        </div>
        {canCreate && <button type="button" onClick={() => void runCheck()} disabled={busy} className="inline-flex items-center gap-2 px-3 py-2 rounded-md border border-[var(--border-hairline)] text-sm text-[var(--text-ink)] hover:bg-[var(--bg-elevated)] disabled:opacity-50">
          <RefreshCw className="w-4 h-4" aria-hidden="true" /> {busy ? 'Verificando...' : 'Verificar tesorería'}
        </button>}
      </div>

      {error && <p role="alert" className="text-sm text-[var(--status-error)]">{error}</p>}
      {message && <p role="status" className="text-sm text-[var(--brand-green)]">{message}</p>}

      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--border-hairline)]">
          <h3 className="text-sm font-semibold text-[var(--text-ink)]">Notificaciones ({pending.length} pendientes)</h3>
          <p className="text-xs text-[var(--text-muted)] mt-1">Se guardan en la hoja “Notificaciones” del Google Sheets de Equipo Contable y Financiero.</p>
        </div>
        {loading ? (
          <p className="p-4 text-sm text-[var(--text-muted)]">Cargando notificaciones...</p>
        ) : (
          <div className="overflow-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-[var(--bg-canvas)] text-[var(--text-muted)]">
                <tr>
                  <th className="text-left px-4 py-3 font-medium">Fecha revisión</th>
                  <th className="text-left px-4 py-3 font-medium">Módulo / Hoja</th>
                  <th className="text-left px-4 py-3 font-medium">Fecha movimiento</th>
                  <th className="text-left px-4 py-3 font-medium">Detalle</th>
                  <th className="text-left px-4 py-3 font-medium">Estado</th>
                  <th className="text-right px-4 py-3 font-medium">Acción</th>
                </tr>
              </thead>
              <tbody>
                {items.length === 0 ? (
                  <tr><td className="px-4 py-4 text-[var(--text-muted)]" colSpan={6}>No hay notificaciones. Pulsa “Verificar tesorería”.</td></tr>
                ) : items.map((n) => (
                  <tr key={n.id} className="border-t border-[var(--border-hairline)] align-top">
                    <td className="px-4 py-3 text-[var(--text-ink)] whitespace-nowrap">{n.fecha_revision || '—'}</td>
                    <td className="px-4 py-3 text-[var(--text-ink)] min-w-[180px]">
                      <div>{n.modulo || '—'}</div>
                      <div className="text-xs text-[var(--text-muted)] mt-0.5">{n.hoja || ''}</div>
                    </td>
                    <td className="px-4 py-3 text-[var(--text-muted)] whitespace-nowrap">{n.fecha_movimiento || '—'}</td>
                    <td className="px-4 py-3 text-[var(--text-ink)] min-w-[260px]">{n.detalle || '—'}</td>
                    <td className="px-4 py-3 text-[var(--text-muted)]">{n.estado}</td>
                    <td className="px-4 py-3 text-right">
                      {n.estado === 'notificacion' && canUpdate ? (
                        <div className="inline-flex gap-2">
                          <button type="button" disabled={busy} onClick={() => void setStatus(n.id, 'aprobado')} className="px-2.5 py-1.5 rounded-md border border-[var(--border-hairline)] text-xs hover:bg-[var(--bg-canvas)] disabled:opacity-50">Aceptar</button>
                          <button type="button" disabled={busy} onClick={() => void setStatus(n.id, 'rechazado')} className="px-2.5 py-1.5 rounded-md border border-[var(--border-hairline)] text-xs hover:bg-[var(--bg-canvas)] disabled:opacity-50">Rechazar</button>
                        </div>
                      ) : (
                        <span className="text-xs text-[var(--text-muted)]">{n.estado === 'notificacion' ? 'Pendiente' : n.resuelto_en ? `Resuelto: ${n.resuelto_en.slice(0,10)}` : 'Resuelto'}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

import { useCallback, useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Eye, Plus, RefreshCw } from 'lucide-react';
import { MANAGEMENT_EDITOR_STATES, civicStagePath } from '../../../shared/management-editor';
import type { ManagedPart, ManagedPoliticalRecord, ManagementEditorData, ManagementEditorState } from '../../../shared/management-editor';
import type { PoliticalRecord } from '../../../shared/types';
import { useAuth } from '../../context/AuthContext';

const INPUT = 'w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2.5 text-sm';
const LABEL = 'block space-y-1.5 text-sm font-medium text-[var(--text-ink)]';
const PANEL = 'surface card-pad space-y-5';
const STATES = Object.entries(MANAGEMENT_EDITOR_STATES) as Array<[ManagementEditorState, string]>;

const NEW_MANAGEMENT = {
  title: '', political_record_id: '', category: '', chronology: '', status: '', detail: '', location: '',
  community_role: '', problem: '', result: '', image_url: '', source_url: '',
  editorial_state: 'borrador' as ManagementEditorState, sort_order: '100', revision: '',
};
const NEW_PART = {
  title: '', detail: '', documentation_urls: '', editorial_state: 'borrador' as ManagementEditorState, sort_order: '100', revision: '',
};

type ManagementForm = typeof NEW_MANAGEMENT;
type PartForm = typeof NEW_PART;
type ShortField = keyof Pick<ManagementForm, 'title' | 'category' | 'chronology' | 'status' | 'location' | 'image_url' | 'source_url'>;
type LongField = keyof Pick<ManagementForm, 'detail' | 'community_role' | 'problem' | 'result'>;

const SHORT_FIELDS: Array<{ key: ShortField; label: string; length: number; placeholder?: string }> = [
  { key: 'title', label: 'Título', length: 180 },
  { key: 'category', label: 'Tema', length: 90, placeholder: 'Por ejemplo, Espacio público' },
  { key: 'chronology', label: 'Fecha o periodo', length: 130, placeholder: 'Por ejemplo, 2024' },
  { key: 'status', label: 'Estado de la gestión', length: 90, placeholder: 'Por ejemplo, En ejecución' },
  { key: 'location', label: 'Lugar', length: 180 },
  { key: 'image_url', label: 'URL de la imagen autorizada', length: 2000 },
  { key: 'source_url', label: 'URL de la fuente pública', length: 2000 },
];
const LONG_FIELDS: Array<{ key: LongField; label: string; length: number }> = [
  { key: 'detail', label: 'Descripción de lo realizado', length: 3000 },
  { key: 'problem', label: 'Situación inicial', length: 1800 },
  { key: 'community_role', label: 'Tu papel y quiénes participaron', length: 1800 },
  { key: 'result', label: 'Resultado comprobado o próximo paso', length: 1800 },
];

function managementValues(record: ManagedPoliticalRecord): ManagementForm {
  const { id: _id, visibility: _visibility, ...values } = record;
  return { ...NEW_MANAGEMENT, ...values, sort_order: String(record.sort_order) };
}

function partValues(record: ManagedPart): PartForm {
  const { title, detail, documentation_urls, editorial_state, sort_order, revision } = record;
  return { title, detail, documentation_urls: documentation_urls.join('\n'), editorial_state, sort_order: String(sort_order), revision };
}

function upsert<T extends { id: string; title: string; sort_order: number }>(records: T[], record: T) {
  return [...records.filter((item) => item.id !== record.id), record]
    .sort((a, b) => a.sort_order - b.sort_order || a.title.localeCompare(b.title, 'es'));
}

function EditorialFields({ state, order, setState, setOrder }: {
  state: ManagementEditorState;
  order: string;
  setState: (value: ManagementEditorState) => void;
  setOrder: (value: string) => void;
}) {
  return (
    <>
      <label className={LABEL}>Publicación
        <select className={INPUT} value={state} onChange={(event) => setState(event.target.value as ManagementEditorState)}>
          {STATES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <label className={LABEL}>Orden de visualización
        <input className={INPUT} required type="number" min="0" max="9999" step="1" value={order} onChange={(event) => setOrder(event.target.value)} />
      </label>
    </>
  );
}

function SavedState({ state }: { state: ManagementEditorState }) {
  return (
    <span className="inline-flex rounded-full border hairline px-2.5 py-1 text-xs font-semibold">
      {MANAGEMENT_EDITOR_STATES[state]}
    </span>
  );
}

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

export function AdminManagementsTab({ politicalRecords = [] }: { politicalRecords?: PoliticalRecord[] }) {
  const { authFetch } = useAuth();
  const [data, setData] = useState<ManagementEditorData>({ records: [], parts: [] });
  const [form, setForm] = useState<ManagementForm>(NEW_MANAGEMENT);
  const [part, setPart] = useState<PartForm>(NEW_PART);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [partId, setPartId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<ManagementEditorState | ''>('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<'management' | 'part' | null>(null);
  const [preview, setPreview] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const formHeading = useRef<HTMLHeadingElement>(null);
  const partHeading = useRef<HTMLHeadingElement>(null);
  const previewHeading = useRef<HTMLHeadingElement>(null);

  const request = useCallback(async <T,>(path: string, init?: RequestInit): Promise<T> => {
    const response = await authFetch('/api/admin/' + path, init);
    const body = await response.json().catch(() => null) as (T & { error?: string }) | null;
    if (!response.ok || !body) throw new Error(body?.error || 'No se pudo completar la solicitud.');
    return body;
  }, [authFetch]);

  const load = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError('');
    try {
      const result = await request<ManagementEditorData>('managements', { signal });
      if (!signal?.aborted) setData(result);
    } catch (reason) {
      if (!signal?.aborted) setError(errorMessage(reason, 'No se pudieron leer las gestiones.'));
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [request]);

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  useEffect(() => {
    if (preview) previewHeading.current?.focus();
  }, [preview]);

  const stages = politicalRecords.filter((record) => record.section === 'presidente_jac' || record.section === 'secretario_jac');
  const savedManagement = data.records.find((record) => record.id === editingId);
  const selectedStage = stages.find((record) => record.id === savedManagement?.political_record_id);
  const matchingParts = data.parts.filter((item) => item.management_id === editingId);
  const normalizedQuery = query.trim().toLocaleLowerCase('es');
  const matchingRecords = data.records.filter((item) =>
    (!filter || item.editorial_state === filter) &&
    (!normalizedQuery || [item.title, item.category, item.chronology, item.location, item.status]
      .some((value) => value?.toLocaleLowerCase('es').includes(normalizedQuery))),
  );

  function editManagement(item?: ManagedPoliticalRecord) {
    setEditingId(item?.id ?? null);
    setForm(item ? managementValues(item) : NEW_MANAGEMENT);
    setPartId(null);
    setPart(NEW_PART);
    setPreview(false);
    setError('');
    setMessage('');
    formHeading.current?.focus();
  }

  function editPart(item?: ManagedPart) {
    setPartId(item?.id ?? null);
    setPart(item ? partValues(item) : NEW_PART);
    setError('');
    setMessage('');
    partHeading.current?.focus();
  }

  async function saveManagement(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving('management');
    setError('');
    setMessage('');
    try {
      const path = editingId ? 'managements/' + encodeURIComponent(editingId) : 'managements';
      const { record } = await request<{ record: ManagedPoliticalRecord }>(path, {
        method: editingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, sort_order: Number(form.sort_order) }),
      });
      setData((current) => ({ ...current, records: upsert(current.records, record) }));
      setEditingId(record.id);
      setForm(managementValues(record));
      setMessage('Gestión guardada como ' + MANAGEMENT_EDITOR_STATES[record.editorial_state].toLocaleLowerCase('es') + '.');
    } catch (reason) {
      setError(errorMessage(reason, 'No se pudo guardar la gestión.'));
    } finally {
      setSaving(null);
    }
  }

  async function savePart(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingId) return;
    setSaving('part');
    setError('');
    setMessage('');
    try {
      const path = partId ? 'management-parts/' + encodeURIComponent(partId) : 'management-parts';
      const { record } = await request<{ record: ManagedPart }>(path, {
        method: partId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...part, management_id: editingId, sort_order: Number(part.sort_order) }),
      });
      setData((current) => ({ ...current, parts: upsert(current.parts, record) }));
      setPartId(null);
      setPart(NEW_PART);
      setMessage('Parte guardada en Google Sheets.');
    } catch (reason) {
      setError(errorMessage(reason, 'No se pudo guardar la parte.'));
    } finally {
      setSaving(null);
    }
  }

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <h1 className="font-editorial text-3xl font-semibold sm:text-4xl">Gestiones comunales</h1>
          <p className="max-w-prose text-sm text-[var(--text-muted)]">
            Registra acciones y resultados de la Junta. Guarda borradores, revisa cada ficha y añade documentación antes de publicarla.
          </p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={() => void load()} disabled={loading || !!saving}>
          <RefreshCw size={16} aria-hidden="true" /> Actualizar lista
        </button>
      </header>

      {error && <p role="alert" className="rounded-lg border border-[var(--status-error)] p-4 text-sm text-[var(--status-error)]">{error}</p>}
      {message && <p role="status" className="surface p-4 text-sm">{message}</p>}

      <section aria-labelledby="management-editor-list" className={PANEL}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="management-editor-list" className="card-title">Gestiones registradas</h2>
          <button type="button" className="btn btn-secondary" onClick={() => editManagement()} disabled={!!saving}>
            <Plus size={16} aria-hidden="true" /> Nueva gestión
          </button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className={LABEL}>Buscar gestiones
            <input className={INPUT} type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Título, tema, fecha o estado" />
          </label>
          <label className={LABEL}>Filtrar por publicación
            <select className={INPUT} value={filter} onChange={(event) => setFilter(event.target.value as ManagementEditorState | '')}>
              <option value="">Todas</option>
              {STATES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
        </div>
        {loading ? <p role="status" className="text-sm text-[var(--text-muted)]">Cargando gestiones…</p>
          : matchingRecords.length === 0 ? <p className="text-sm text-[var(--text-muted)]">No hay gestiones para mostrar.</p>
          : <ul className="max-h-96 divide-y divide-[var(--border-hairline)] overflow-y-auto">
            {matchingRecords.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0 space-y-1">
                  <p className="break-words font-semibold">{item.title}</p>
                  <p className="text-xs text-[var(--text-muted)]">{[item.category, item.chronology, item.status].filter(Boolean).join(' · ')}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <SavedState state={item.editorial_state} />
                  <button className="btn btn-secondary" type="button" disabled={!!saving} onClick={() => editManagement(item)} aria-label={'Editar ' + item.title}>
                    {editingId === item.id ? 'En edición' : 'Editar'}
                  </button>
                </div>
              </li>
            ))}
          </ul>}
      </section>

      <form onSubmit={(event) => void saveManagement(event)} className={PANEL} aria-labelledby="management-editor-form">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 ref={formHeading} id="management-editor-form" tabIndex={-1} className="card-title">{editingId ? 'Editar gestión' : 'Nueva gestión'}</h2>
          {savedManagement?.editorial_state === 'publicada' && selectedStage && (
            <a className="text-link text-sm" href={civicStagePath(selectedStage.section) + '/gestiones/' + encodeURIComponent(savedManagement.id)} target="_blank" rel="noreferrer">Abrir ficha pública ↗</a>
          )}
        </div>
        <fieldset className="grid min-w-0 gap-4 md:grid-cols-2" disabled={!!saving}>
          <label className={LABEL}>Etapa de la Junta
            <select required className={INPUT} value={form.political_record_id} onChange={(event) => setForm({ ...form, political_record_id: event.target.value })}>
              <option value="">Elige una etapa</option>
              {form.political_record_id && !stages.some((stage) => stage.id === form.political_record_id) && (
                <option value={form.political_record_id}>Etapa vinculada #{form.political_record_id}</option>
              )}
              {stages.map((stage) => <option key={stage.id} value={stage.id}>{stage.title}</option>)}
            </select>
          </label>
          {SHORT_FIELDS.map(({ key, label, length, placeholder }) => (
            <label className={LABEL} key={key}>{label}
              <input className={INPUT} value={form[key]} maxLength={length} placeholder={placeholder} required={key === 'title'} onChange={(event) => setForm({ ...form, [key]: event.target.value })} />
            </label>
          ))}
          {LONG_FIELDS.map(({ key, label, length }) => (
            <label className={LABEL + ' md:col-span-2'} key={key}>{label}
              <textarea className={INPUT} rows={3} maxLength={length} value={form[key]} onChange={(event) => setForm({ ...form, [key]: event.target.value })} />
            </label>
          ))}
          <EditorialFields state={form.editorial_state} order={form.sort_order} setState={(editorial_state) => setForm({ ...form, editorial_state })} setOrder={(sort_order) => setForm({ ...form, sort_order })} />
        </fieldset>
        <p className="text-sm text-[var(--text-muted)]">Los registros en borrador o archivados quedan fuera del sitio público. Usa enlaces e imágenes autorizados.</p>
        <div className="flex flex-wrap gap-3">
          <button type="button" aria-expanded={preview} aria-controls="management-preview" className="btn btn-secondary" onClick={() => setPreview(!preview)}>
            <Eye size={16} aria-hidden="true" /> {preview ? 'Ocultar vista previa' : 'Vista previa'}
          </button>
          <button type="submit" className="btn btn-primary" disabled={!!saving || loading}>{saving === 'management' ? 'Guardando…' : 'Guardar gestión'}</button>
        </div>
        <section id="management-preview" hidden={!preview} className="space-y-3 rounded-lg border hairline p-4" aria-labelledby="management-preview-title">
          <p className="eyebrow">Vista previa en el panel</p>
          <h3 ref={previewHeading} tabIndex={-1} id="management-preview-title" className="card-title">{form.title || 'Gestión sin título'}</h3>
          <p className="text-sm text-[var(--text-muted)]">{[form.category, form.chronology, form.status, form.location].filter(Boolean).join(' · ')}</p>
          {LONG_FIELDS.map(({ key, label }) => form[key] && <div key={key}><p className="text-sm font-semibold">{label}</p><p className="whitespace-pre-wrap text-sm">{form[key]}</p></div>)}
        </section>
      </form>

      <section aria-labelledby="management-parts" className={PANEL}>
        <h2 id="management-parts" className="card-title">Partes y documentación</h2>
        {!savedManagement ? <p className="text-sm text-[var(--text-muted)]">Guarda o selecciona una gestión para añadir etapas, avances o soportes.</p>
          : <>
            <p className="text-sm text-[var(--text-muted)]">Documentación de «{savedManagement.title}». Una parte publicada se muestra cuando su gestión también está publicada.</p>
            {matchingParts.length > 0 && (
              <ul className="divide-y divide-[var(--border-hairline)]">
                {matchingParts.map((item) => (
                  <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div><p className="font-semibold">{item.title}</p><p className="text-xs text-[var(--text-muted)]">{item.documentation_urls.length} {item.documentation_urls.length === 1 ? 'enlace' : 'enlaces'}</p></div>
                    <div className="flex flex-wrap items-center gap-2">
                      <SavedState state={item.editorial_state} />
                      <button type="button" className="btn btn-secondary" disabled={!!saving} onClick={() => editPart(item)} aria-label={'Editar parte ' + item.title}>Editar</button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <form onSubmit={(event) => void savePart(event)} className="space-y-4 border-t hairline pt-5" aria-labelledby="management-part-form">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 id="management-part-form" ref={partHeading} tabIndex={-1} className="font-semibold">{partId ? 'Editar parte' : 'Nueva parte'}</h3>
                {partId && <button type="button" className="btn btn-secondary" onClick={() => editPart()} disabled={!!saving}>Nueva parte</button>}
              </div>
              <fieldset className="grid min-w-0 gap-4 md:grid-cols-2" disabled={!!saving}>
                <label className={LABEL + ' md:col-span-2'}>Título de la parte
                  <input required className={INPUT} maxLength={180} value={part.title} onChange={(event) => setPart({ ...part, title: event.target.value })} />
                </label>
                <label className={LABEL + ' md:col-span-2'}>Detalle y avance
                  <textarea className={INPUT} maxLength={3000} rows={3} value={part.detail} onChange={(event) => setPart({ ...part, detail: event.target.value })} />
                </label>
                <label className={LABEL + ' md:col-span-2'}>Enlaces de evidencia (uno por línea)
                  <textarea className={INPUT} rows={3} maxLength={16000} value={part.documentation_urls} onChange={(event) => setPart({ ...part, documentation_urls: event.target.value })} />
                </label>
                <EditorialFields state={part.editorial_state} order={part.sort_order} setState={(editorial_state) => setPart({ ...part, editorial_state })} setOrder={(sort_order) => setPart({ ...part, sort_order })} />
              </fieldset>
              <button type="submit" className="btn btn-primary" disabled={!!saving}>{saving === 'part' ? 'Guardando…' : 'Guardar parte'}</button>
            </form>
          </>}
      </section>
    </div>
  );
}

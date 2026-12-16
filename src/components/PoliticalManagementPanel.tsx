import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { politicalManagementPath } from '../../shared/records';
import type { PoliticalManagementRecord } from '../../shared/types';
import { FacebookPostPreview } from './FacebookPostPreview';
import { ManagementDocumentation } from './ManagementDocumentation';
import { SITE_URL } from '../lib/seo';

function extractYear(chronology: string): string {
  const match = (chronology || '').match(/(19|20)\d{2}/);
  return match ? match[0] : 'Sin año';
}

function cityKey(value = ''): string {
  return value.trim().toLocaleLowerCase('es').normalize('NFD').replace(/\p{M}/gu, '');
}

export function PoliticalManagementPanel({
  title,
  records,
  loading,
  error,
  showAllByDefault = false,
  emptyMessage = 'Este registro aún no tiene gestiones vinculadas.',
}: {
  title: string;
  records: PoliticalManagementRecord[];
  loading: boolean;
  error: string;
  showAllByDefault?: boolean;
  emptyMessage?: string;
}) {
  const [filterCity, setFilterCity] = useState('');
  const [filterYear, setFilterYear] = useState<string>('');
  const [filterCategory, setFilterCategory] = useState<string>('');

  const cities = useMemo(() => {
    const names = new Map<string, string>();
    for (const { city } of records) {
      const name = city?.trim();
      if (name && !names.has(cityKey(name))) names.set(cityKey(name), name);
    }
    return [...names].sort(([, a], [, b]) => a.localeCompare(b, 'es'));
  }, [records]);

  const activeCity = cities.some(([key]) => key === filterCity) ? filterCity : '';
  const recordsInCity = useMemo(() => (
    activeCity ? records.filter(({ city }) => cityKey(city) === activeCity) : records
  ), [records, activeCity]);

  const years = useMemo(() => {
    const set = new Set<string>();
    for (const r of recordsInCity) set.add(extractYear(r.chronology));
    return Array.from(set).sort((a, b) => {
      if (a === 'Sin año') return 1;
      if (b === 'Sin año') return -1;
      return Number(b) - Number(a);
    });
  }, [recordsInCity]);

  const defaultYear = showAllByDefault ? '' : years[0] ?? '';
  const activeYear = years.includes(filterYear) ? filterYear : defaultYear;

  const recordsInYear = useMemo(() => {
    if (!activeYear) return recordsInCity;
    return recordsInCity.filter((r) => extractYear(r.chronology) === activeYear);
  }, [recordsInCity, activeYear]);

  const groups = useMemo(() => {
    const map = new Map<string, { key: string; label: string; category: string; items: PoliticalManagementRecord[] }>();
    for (const item of recordsInYear) {
      const category = item.category?.trim() || 'Sin categoría';
      const key = category.toLowerCase();
      if (!map.has(key)) map.set(key, { key, label: category, category, items: [] });
      map.get(key)!.items.push(item);
    }
    return Array.from(map.values()).map((g) => {
      const items = [...g.items].sort((a, b) => a.sort_order - b.sort_order);
      return { ...g, items };
    });
  }, [recordsInYear]);

  const defaultCategory = showAllByDefault ? '' : groups[0]?.key ?? '';
  const activeCategory = groups.some((g) => g.key === filterCategory)
    ? filterCategory
    : defaultCategory;

  const visibleGroups = useMemo(() => {
    if (!activeCategory) return groups;
    return groups.filter((g) => g.key === activeCategory);
  }, [groups, activeCategory]);

  const yearOptions = useMemo(() => {
    const options = years.map((y) => ({
      key: y,
      label: y,
      count: recordsInCity.filter((r) => extractYear(r.chronology) === y).length,
    }));
    return showAllByDefault
      ? [{ key: '', label: 'Todos los años', count: recordsInCity.length }, ...options]
      : options;
  }, [years, recordsInCity, showAllByDefault]);

  const categoryOptions = useMemo(() => {
    const options = groups.map((g) => ({ key: g.key, label: g.category, count: g.items.length }));
    return showAllByDefault
      ? [{ key: '', label: 'Todas las categorías', count: recordsInYear.length }, ...options]
      : options;
  }, [groups, recordsInYear.length, showAllByDefault]);

  const onYearChange = (year: string) => {
    setFilterYear(year);
    setFilterCategory('');
  };

  return (
    <section id="gestiones-vida-politica" aria-labelledby="gestiones-title" className="space-y-4">
      <div className="space-y-1">
        <p className="font-mono-tabular text-xs uppercase tracking-widest text-[var(--text-muted)]">
          Gestiones realizadas
        </p>
        <h2 id="gestiones-title" className="font-editorial text-2xl font-semibold text-[var(--text-ink)]">
          {title}
        </h2>
      </div>
      {loading ? (
        <p className="py-5 text-sm text-[var(--text-muted)]">Cargando gestiones desde Google Sheets…</p>
      ) : error ? (
        <p role="alert" className="py-5 text-sm text-[var(--status-error)]">{error}</p>
      ) : records.length === 0 ? (
        <p className="py-5 text-sm text-[var(--text-muted)]">{emptyMessage}</p>
      ) : (
        <div className="space-y-5">
          <div className="space-y-3">
            {cities.length > 0 && (
              <label className="block w-full max-w-xs space-y-2">
                <span className="block font-mono-tabular text-[11px] uppercase tracking-widest text-[var(--text-muted)]">Ciudad</span>
                <select
                  value={activeCity}
                  onChange={(event) => {
                    setFilterCity(event.target.value);
                    setFilterYear('');
                    setFilterCategory('');
                  }}
                  className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2 text-sm font-semibold text-[var(--text-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-gold)]"
                >
                  <option value="">Todas las ciudades</option>
                  {cities.map(([key, name]) => <option key={key} value={key}>{name}</option>)}
                </select>
              </label>
            )}
            <div className="space-y-2">
              <p className="font-mono-tabular text-[11px] uppercase tracking-widest text-[var(--text-muted)]">Año</p>
              <div className="flex flex-wrap gap-2" aria-label="Filtro por año">
                {yearOptions.map((opt) => {
                  const active = activeYear === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => onYearChange(opt.key)}
                      aria-pressed={active}
                      aria-label={`${opt.label} (${opt.count} ${opt.count === 1 ? 'gestión' : 'gestiones'})`}
                      title={`${opt.label} (${opt.count})`}
                      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-gold)] ${
                        active
                          ? 'border-[var(--accent-gold)] bg-[var(--accent-gold)] text-white'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-ink)] hover:border-[var(--accent-gold)]'
                      }`}
                    >
                      <span>{opt.label}</span>
                      <span
                        className={`shrink-0 rounded-full px-1.5 py-0.5 font-mono-tabular text-[11px] ${
                          active ? 'bg-white/20 text-white' : 'bg-[var(--bg-soft)] text-[var(--text-muted)]'
                        }`}
                      >
                        {opt.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <p className="font-mono-tabular text-[11px] uppercase tracking-widest text-[var(--text-muted)]">Categoría</p>
              <div className="flex flex-wrap gap-2" aria-label="Filtro por categoría">
                {categoryOptions.map((opt) => {
                  const active = activeCategory === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setFilterCategory(opt.key)}
                      aria-pressed={active}
                      aria-label={`${opt.label} (${opt.count} ${opt.count === 1 ? 'gestión' : 'gestiones'})`}
                      title={`${opt.label} (${opt.count})`}
                      className={`inline-flex max-w-[18rem] items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-gold)] ${
                        active
                          ? 'border-[var(--accent-gold)] bg-[var(--accent-gold)] text-white'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-ink)] hover:border-[var(--accent-gold)]'
                      }`}
                    >
                      <span className="truncate">{opt.label}</span>
                      <span
                        className={`shrink-0 rounded-full px-1.5 py-0.5 font-mono-tabular text-[11px] ${
                          active ? 'bg-white/20 text-white' : 'bg-[var(--bg-soft)] text-[var(--text-muted)]'
                        }`}
                      >
                        {opt.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="space-y-8">
            {visibleGroups.map((group) => (
              <div key={group.key} className="space-y-3">
                <div className="flex items-center gap-3">
                  <p className="font-mono-tabular text-xs uppercase tracking-widest text-[var(--text-muted)]">
                    {group.category}
                  </p>
                  {group.items.length > 1 && (
                    <span className="rounded-full border border-[var(--border-hairline)] px-2 py-0.5 text-[11px] text-[var(--text-muted)]">
                      {group.items.length} partes
                    </span>
                  )}
                </div>
                <ul className="grid gap-4 grid-cols-1 sm:grid-cols-2">
                  {group.items.map((item, idx) => {
                    const detailPath = politicalManagementPath(item);
                    const detailUrl = `${SITE_URL}${detailPath}`;
                    return (
                      <li key={detailPath} className="surface relative overflow-hidden">
                        <Link
                          to={detailPath}
                          aria-label={`Ver gestión ${item.title}`}
                          className="absolute inset-0 z-10 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-gold)]"
                        />
                        {item.image_url && (
                          <img
                            src={item.image_url}
                            alt={item.title}
                            loading="lazy"
                            className="h-44 w-full object-cover"
                          />
                        )}
                        <div className="space-y-2 p-5">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--text-muted)]">
                            {group.items.length > 1 && (
                              <span className="rounded bg-[var(--bg-soft)] px-1.5 py-0.5 font-mono-tabular text-[11px] text-[var(--accent-gold)]">Parte {idx + 1}</span>
                            )}
                            {item.category && <span className="text-[var(--accent-gold)]">{item.category}</span>}
                            {(item.category || group.items.length > 1) && (item.chronology || item.status) && <span aria-hidden="true">·</span>}
                            {(item.chronology || item.status) && <span>{item.chronology || item.status}</span>}
                            {item.city && <span>{item.city}</span>}
                          </div>
                          <h3 className="font-editorial text-xl font-semibold text-[var(--text-ink)]">{item.title}</h3>
                          {item.source_url && (
                            <div className="relative z-20">
                              <FacebookPostPreview url={item.source_url} fallbackText={item.detail} />
                            </div>
                          )}
                          <ManagementDocumentation urls={item.documentation_urls} heading="h4" />
                          <p className="text-sm sm:lead">{item.detail}</p>
                          <div className="relative z-20 flex items-center gap-3 pt-2">
                            <img
                              src={`https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(detailUrl)}`}
                              alt={`QR gestión ${item.id}`}
                              width={160}
                              height={160}
                              loading="lazy"
                              className="rounded border border-[var(--border-hairline)] bg-white p-1"
                            />
                            <div className="min-w-0 text-[11px] text-[var(--text-muted)]">
                              <p className="font-semibold text-[var(--text-ink)]">Código QR</p>
                              <p className="break-all">{detailUrl.replace(/^https?:\/\//, '')}</p>
                            </div>
                          </div>
                          <Link
                            to={detailPath}
                            className="relative z-20 inline-flex items-center gap-1 pt-1 text-xs font-semibold text-[var(--accent-gold)] underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-gold)]"
                          >
                            Ver gestión <span aria-hidden="true">→</span>
                          </Link>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

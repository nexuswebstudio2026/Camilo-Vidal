import { useEffect, useRef, useState, type ComponentType } from 'react';
import { ArrowLeft, Bell, ChevronRight, Grid2X2, LayoutDashboard, X, type LucideProps } from 'lucide-react';

type Icon = ComponentType<LucideProps>;
type Child<T extends string> = { id: T; label: string; icon: Icon };
type Leaf<T extends string> = Child<T> & { kind: 'item' };
type Group<T extends string> = {
  kind: 'group'; id: string; label: string; icon: Icon;
  children: Child<T>[]; nestedGroups?: Group<T>[]; nestedFirst?: boolean;
};
type Entry<T extends string> = Leaf<T> | Group<T>;

function childrenOf<T extends string>(group: Group<T>): Entry<T>[] {
  const children: Leaf<T>[] = group.children.map((child) => ({ ...child, kind: 'item' }));
  const groups = group.nestedGroups || [];
  return group.nestedFirst ? [...groups, ...children] : [...children, ...groups];
}

function colorFor(id: string): string {
  if (id.includes('tesoreria') || id.includes('libro')) return '#07856d';
  if (id.includes('contable')) return '#07856d';
  if (id.includes('inversion') || id.startsWith('eit_')) return '#b66b13';
  if (id.includes('desarrollo') || id.startsWith('edw_')) return '#2563eb';
  if (id.includes('equipos')) return '#b44263';
  if (id.includes('notificaciones')) return '#b66b13';
  if (id.includes('vida')) return '#8254c4';
  if (id.includes('config')) return '#b66b13';
  return '#2563eb';
}

export function MobilePanelNavigation<T extends string>({
  items, active, home, notifications, onSelect, open: controlledOpen, onOpenChange, onLogout,
}: {
  items: Entry<T>[]; active: T; home: T; notifications?: T; onSelect: (id: T) => void;
  open?: boolean; onOpenChange?: (open: boolean) => void; onLogout?: () => void;
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = (value: boolean) => { setInternalOpen(value); onOpenChange?.(value); };
  const [path, setPath] = useState<string[]>([]);
  const trigger = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  let entries = items;
  const groups: Group<T>[] = [];
  for (const id of path) {
    const group = entries.find((entry): entry is Group<T> => entry.kind === 'group' && entry.id === id);
    if (!group) break;
    groups.push(group);
    entries = childrenOf(group);
  }
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
      if (event.key !== 'Tab') return;
      const buttons = Array.from(dialog.current?.querySelectorAll<HTMLButtonElement>('button:not([disabled])') || []);
      if (!buttons.length) return;
      if (event.shiftKey && document.activeElement === buttons[0]) {
        event.preventDefault(); buttons[buttons.length - 1].focus();
      } else if (!event.shiftKey && document.activeElement === buttons[buttons.length - 1]) {
        event.preventDefault(); buttons[0].focus();
      }
    };
    document.addEventListener('keydown', keydown);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener('keydown', keydown);
      trigger.current?.focus();
    };
  }, [open]);
  useEffect(() => { if (open) heading.current?.focus(); }, [open, path]);
  useEffect(() => { if (open) setPath([]); }, [open]);
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1024px)');
    const change = () => { if (desktop.matches) setOpen(false); };
    desktop.addEventListener('change', change);
    return () => desktop.removeEventListener('change', change);
  }, []);
  function select(id: T) { setOpen(false); onSelect(id); }
  return <div data-mobile-panel-navigation className="lg:hidden">
    <nav aria-label="Navegación rápida del panel" className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))]">
      <div className="mx-auto flex max-w-lg gap-2">
        <button type="button" onClick={() => select(home)} aria-current={active === home ? 'page' : undefined}
          className="flex min-h-16 flex-1 flex-col items-center justify-center gap-1 rounded-xl text-xs font-medium text-[var(--text-ink)]">
          <LayoutDashboard className="size-5" aria-hidden="true" /> Inicio
        </button>
        <button ref={trigger} type="button" onClick={() => { setPath([]); setOpen(true); }} aria-expanded={open}
          className="flex min-h-16 flex-1 flex-col items-center justify-center gap-1 rounded-xl bg-[var(--brand-green-soft)] text-xs font-medium text-[var(--text-ink)]">
          <Grid2X2 className="size-5" aria-hidden="true" /> Aplicaciones
        </button>
        {notifications && <button type="button" onClick={() => select(notifications)}
          aria-current={active === notifications ? 'page' : undefined}
          className="flex min-h-16 flex-1 flex-col items-center justify-center gap-1 rounded-xl text-xs font-medium text-[var(--text-ink)]">
          <Bell className="size-5" aria-hidden="true" /> Notificaciones
        </button>}
      </div>
    </nav>
    {open && <section ref={dialog} role="dialog" aria-modal="true" aria-label="Aplicaciones del panel"
      className="fixed inset-0 z-[60] overflow-y-auto bg-[var(--bg-canvas)] pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto max-w-3xl p-4 sm:p-6">
        <header className="mb-5 flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            {path.length > 0 && <button type="button" onClick={() => setPath((p) => p.slice(0, -1))} aria-label="Volver al grupo anterior"
              className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border-hairline)]"><ArrowLeft className="size-5" /></button>}
            <h2 ref={heading} tabIndex={-1} className="text-xl font-semibold text-[var(--text-ink)] outline-none">{groups.at(-1)?.label || 'Aplicaciones'}</h2>
          </div>
          <button type="button" onClick={() => setOpen(false)} aria-label="Cerrar aplicaciones"
            className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border-hairline)]"><X className="size-5" /></button>
        </header>
        {path.length > 0 && <nav aria-label="Ruta de aplicaciones" className="mb-4 flex flex-wrap items-center gap-1 text-xs text-[var(--text-muted)]">
          <button type="button" onClick={() => setPath([])} className="min-h-8 underline">Aplicaciones</button>
          {groups.map((group, index) => <span key={group.id} className="inline-flex items-center gap-1">
            <ChevronRight className="size-3" aria-hidden="true" />
            {index === groups.length - 1 ? <span aria-current="page">{group.label}</span> :
              <button type="button" onClick={() => setPath((p) => p.slice(0, index + 1))} className="min-h-8 underline">{group.label}</button>}
          </span>)}
        </nav>}
        <nav aria-label="Grupos y funciones" className="grid grid-cols-3 gap-3 sm:grid-cols-4 sm:gap-4">
          {entries.map((entry) => {
            const Symbol = entry.icon;
            const activeItem = entry.kind === 'item' && entry.id === active;
            return <button key={entry.id} type="button" aria-current={activeItem ? 'page' : undefined}
              onClick={() => entry.kind === 'group' ? setPath((p) => [...p, entry.id]) : select(entry.id)}
              className={'flex min-h-28 min-w-0 flex-col items-center gap-2 rounded-2xl border p-2 text-center text-xs font-medium text-[var(--text-ink)] ' +
                (activeItem ? 'border-[var(--brand-green)] bg-[var(--brand-green-soft)]' : 'border-[var(--border-hairline)] bg-[var(--bg-surface)]')}>
              <span className="flex size-12 items-center justify-center rounded-2xl" style={{ backgroundColor: colorFor(entry.id) + '25', color: colorFor(entry.id) }}>
                <Symbol className="size-6" aria-hidden="true" />
              </span>
              <span className="min-w-0 break-words">{entry.label}</span>
            </button>;
          })}
        </nav>
        {path.length === 0 && onLogout && <button type="button" onClick={onLogout}
          className="mt-6 min-h-11 rounded-xl border border-[var(--border-hairline)] px-4 text-sm text-[var(--text-muted)]">
          Cerrar sesión
        </button>}
      </div>
    </section>}
  </div>;
}

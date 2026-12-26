interface Props {
  title: string;
  description: string;
  items?: string[];
}

export function AdminTesoreriaSectionTab({ title, description, items = [] }: Props) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-editorial text-2xl font-semibold text-[var(--text-ink)]">{title}</h2>
        <p className="text-sm text-[var(--text-muted)] mt-1">{description}</p>
      </div>

      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5 sm:p-6 space-y-4">
        <p className="text-sm text-[var(--text-ink)] font-medium">Sección preparada</p>
        <p className="text-sm text-[var(--text-muted)] leading-relaxed">
          Este módulo de tesorería ya está disponible en la navegación del panel. Aquí se gestionará la información de <span className="font-medium text-[var(--text-ink)]">{title.toLowerCase()}</span>.
        </p>
        {items.length > 0 && (
          <ul className="space-y-2 pt-1">
            {items.map((item) => (
              <li key={item} className="flex gap-2 text-sm text-[var(--text-muted)]">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[var(--brand-green)] shrink-0" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

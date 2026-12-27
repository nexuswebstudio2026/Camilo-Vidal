import { BookOpen } from 'lucide-react';

interface Props {
  title: string;
  description: string;
  items: string[];
}

export function AdminTesoreriaLibroSectionTab({ title, description, items }: Props) {
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[var(--text-ink)] flex items-center gap-3">
          <BookOpen className="w-7 h-7 text-[var(--brand-green)]" aria-hidden="true" />
          {title}
        </h1>
        <p className="text-sm text-[var(--text-muted)]">{description}</p>
      </header>

      <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5 space-y-3">
        <p className="text-sm font-medium text-[var(--text-ink)]">Contenido del libro</p>
        <ul className="space-y-2 text-sm text-[var(--text-muted)] list-disc pl-5">
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p className="text-xs text-[var(--text-muted)] pt-2 border-t border-[var(--border-hairline)]">
          Este libro hace parte de los libros contables de Tesorería. Se irá conectando a datos según el flujo contable.
        </p>
      </section>
    </div>
  );
}

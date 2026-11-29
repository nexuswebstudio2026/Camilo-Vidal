import { PublicPortrait } from '../../components/PublicPortrait';
import { usePublicData } from '../../context/PublicDataContext';

const BIO_TIMELINE = [
  {
    date: '17 de abril de 1994',
    title: 'Nacimiento en Girardot, Cundinamarca',
    text: 'Nació en el municipio de Girardot, departamento de Cundinamarca.',
  },
  {
    date: 'Educación primaria',
    title: 'Escuela Rafael Pombo de Girardot',
    text: 'Completó sus estudios de educación básica primaria en la Escuela Rafael Pombo de Girardot.',
  },
  {
    date: '2012',
    title: 'Grado de bachiller en el colegio INEM de Pasto',
    text: 'Se graduó como bachiller en 2012 en el colegio INEM de San Juan de Pasto.',
  },
  {
    date: 'Formación multidisciplinaria',
    title: 'Saberes complementarios y estudios actuales en ESAP',
    text: 'Ha adquirido conocimientos en contaduría, administración de empresas, mercadeo, derecho, programación web y administración pública. Actualmente cursa cuarto semestre de Administración Pública en la ESAP (estudio en curso).',
  },
  {
    date: 'Octubre de 2017',
    title: 'Regreso a Girardot',
    text: 'Regresó a Girardot en octubre de 2017 y fortaleció su participación en el trabajo barrial.',
  },
  {
    date: 'Marzo de 2018 – 2022',
    title: 'Secretario de Junta de Acción Comunal',
    text: 'Elegido secretario de la Junta de Acción Comunal de su barrio en marzo de 2018; desempeñó esta labor hasta 2022.',
  },
  {
    date: 'Abril de 2022 – 13 de marzo de 2026',
    title: 'Presidente de Junta de Acción Comunal',
    text: 'Elegido presidente en abril de 2022 con inicio de periodo el 1 de julio de 2022. Su mandato concluyó anticipadamente el 13 de marzo de 2026 al presentar su renuncia por amenazas personales.',
  },
];

export function HistoriaPage() {
  const { settings } = usePublicData();

  return (
    <article className="page-container section-pad space-y-12">
      <header className="border-b hairline pb-10">
        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_15rem] gap-8 items-center">
          <div className="space-y-4">
            <p className="eyebrow">
              Biografía completa · Datos confirmados
            </p>
            <h1 className="display-title">
              Historia de Andrés Camilo Vidal Canchón
            </h1>
            <p className="lead">
              Relato cronológico fiel a los hitos educativos y comunitarios confirmados, redactado sin agregar cargos, títulos, cifras ni circunstancias externas no verificadas.
            </p>
          </div>
          <PublicPortrait src={settings?.authorizedPhotoUrl} />
        </div>
      </header>

      <ol className="space-y-6">
        {BIO_TIMELINE.map((entry, idx) => (
          <li
            key={entry.title}
            className="surface card-pad space-y-2"
          >
            <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
              <span className="font-mono-tabular font-semibold text-[var(--accent-gold)]">
                0{idx + 1}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">{entry.date}</span>
            </div>
            <h2 className="card-title">
              {entry.title}
            </h2>
            <p className="text-sm sm:lead">
              {entry.text}
            </p>
          </li>
        ))}
      </ol>
    </article>
  );
}

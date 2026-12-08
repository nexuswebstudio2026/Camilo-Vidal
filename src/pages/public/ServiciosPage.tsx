import { ArrowRight, Building2, Code2, MessageCircle, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { INITIAL_SERVICES, type ServiceRecord } from '../../../shared/services';
import { usePublicData } from '../../context/PublicDataContext';

const WEB_BENEFITS = [
  'Sitio claro y fácil de usar en celular y computador.',
  'Estructura pensada para que la gente entienda tu proyecto y te contacte.',
  'Paneles e integraciones para administrar información sin depender de procesos manuales.',
];

const COMMUNITY_BENEFITS = [
  'Acompañamiento práctico basado en experiencia real en Junta de Acción Comunal.',
  'Organización de iniciativas, seguimiento y documentación de avances.',
  'Orientación sobre participación ciudadana y trabajo comunitario.',
];

function whatsappLink(value: string, message: string) {
  let number = value;
  if (/^https:\/\//i.test(value)) {
    try {
      const url = new URL(value);
      if (url.hostname === 'wa.me') number = url.pathname.slice(1);
      else if (url.hostname === 'api.whatsapp.com') number = url.searchParams.get('phone') ?? '';
      else return '';
    } catch { return ''; }
  }
  if (!/^[+\d\s()-]+$/.test(number)) return '';
  const digits = number.replace(/\D/g, '');
  const international = digits.length === 10 ? `57${digits}` : digits;
  return /^\d{11,15}$/.test(international) ? `https://wa.me/${international}?text=${encodeURIComponent(message)}` : '';
}

function ServiceList({ title, eyebrow, icon: Icon, records, benefits }: {
  title: string;
  eyebrow: string;
  icon: typeof Code2;
  records: ServiceRecord[];
  benefits: string[];
}) {
  return (
    <section className="surface card-pad space-y-6" aria-labelledby={title.toLowerCase().replace(/\s+/g, '-')}>
      <div className="space-y-3">
        <p className="eyebrow">{eyebrow}</p>
        <div className="flex items-center gap-3">
          <Icon aria-hidden="true" className="size-6 text-[var(--accent-gold)]" />
          <h2 id={title.toLowerCase().replace(/\s+/g, '-')} className="section-title">{title}</h2>
        </div>
      </div>
      {records.length === 0 && <p className="body-copy text-sm">Por ahora no hay servicios publicados en esta categoría.</p>}
      {records.length > 0 && <><ul className="space-y-4">
        {records.map((service) => (
          <li key={service.id} className="border-b hairline pb-4 last:border-b-0 last:pb-0">
            <h3 className="card-title">{service.title}</h3>
            <p className="body-copy mt-2 text-sm">{service.detail}</p>
          </li>
        ))}
      </ul>
      <ul className="space-y-2">
        {benefits.map((benefit) => (
          <li key={benefit} className="flex gap-3 text-sm text-[var(--text-muted)]">
            <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-[var(--accent-gold)]" />
            <span>{benefit}</span>
          </li>
        ))}
      </ul></>}
    </section>
  );
}

export function ServiciosPage() {
  const { settings } = usePublicData();
  const { hash } = useLocation();
  const [services, setServices] = useState<ServiceRecord[]>([...INITIAL_SERVICES]);

  useEffect(() => {
    if (hash === '#contacto') document.getElementById('contacto')?.scrollIntoView();
  }, [hash]);

  useEffect(() => {
    let active = true;
    fetch('/api/public/services', { headers: { Accept: 'application/json' } })
      .then(async (response) => {
        if (!response.ok) return;
        const data = (await response.json()) as { records?: ServiceRecord[] };
        if (active && Array.isArray(data.records)) {
          setServices(data.records.filter((record) => record.enabled));
        }
      })
      .catch(() => {
        /* fallback local */
      });
    return () => { active = false; };
  }, []);

  const webServices = services.filter((service) => service.category === 'web');
  const communityServices = services.filter((service) => service.category === 'comunal');
  const whatsappRaw = settings?.socialLinks?.find((item) => item.enabled && item.network.toLowerCase() === 'whatsapp')?.url.trim() ?? '';
  const webContact = whatsappLink(whatsappRaw, 'Hola Camilo, quisiera consultar por un proyecto web con Nexus Web Studio.');
  const communityContact = whatsappLink(whatsappRaw, 'Hola Camilo, quisiera consultar por acompañamiento para una iniciativa comunal.');

  return (
    <div>
      <section aria-labelledby="servicios-titulo" className="border-b hairline">
        <div className="page-container section-pad space-y-6">
          <p className="eyebrow">Servicios</p>
          <h1 id="servicios-titulo" className="display-title">Desarrollo web y acompañamiento comunitario</h1>
          <p className="lead max-w-3xl">
            Ofrezco soluciones digitales con Nexus Web Studio y acompañamiento basado en mi experiencia en trabajo
            comunitario y gestión pública. El objetivo es simple: que tu proyecto tenga claridad, evidencia y una forma
            real de avanzar.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link to="/servicios#contacto" className="btn btn-primary">Solicitar un servicio</Link>
            <Link to="/proyectos" className="btn btn-secondary">Ver proyectos</Link>
            <Link to="/vida-politica/presidente-jac" className="btn btn-secondary">Ver gestiones JAC</Link>
          </div>
        </div>
      </section>

      <section className="page-container section-pad grid gap-6 lg:grid-cols-2" aria-label="Categorías de servicios">
        <ServiceList
          eyebrow="Nexus Web Studio"
          title="Desarrollo web"
          icon={Code2}
          records={webServices}
          benefits={WEB_BENEFITS}
        />
        <ServiceList
          eyebrow="Trabajo comunitario"
          title="Acompañamiento político y comunal"
          icon={Building2}
          records={communityServices}
          benefits={COMMUNITY_BENEFITS}
        />
      </section>

      <section id="contacto" className="scroll-mt-24 border-t hairline bg-[var(--bg-elevated)]">
        <div className="page-container section-pad grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="space-y-4">
            <p className="eyebrow">Contacto</p>
            <h2 className="section-title">Cuéntame qué necesitas</h2>
            <p className="body-copy max-w-2xl">
              Si necesitas una página web, un panel para administrar información o acompañamiento para una iniciativa
              comunitaria, podemos conversar y definir el siguiente paso.
            </p>
            <ul className="space-y-2 text-sm text-[var(--text-muted)]">
              <li className="flex gap-3"><ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-[var(--accent-gold)]" /><span>Respuesta directa por WhatsApp o redes oficiales.</span></li>
              <li className="flex gap-3"><ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-[var(--accent-gold)]" /><span>Propuesta clara según tu necesidad y alcance.</span></li>
              <li className="flex gap-3"><ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-[var(--accent-gold)]" /><span>Trabajo con evidencia: proyectos y gestiones publicadas en este sitio.</span></li>
            </ul>
          </div>
          <aside className="surface card-pad space-y-4">
            <h3 className="card-title">Canal directo</h3>
            {webContact && communityContact ? (
              <div className="flex flex-col gap-3">
                <a href={webContact} target="_blank" rel="noopener noreferrer" className="btn btn-primary justify-center">
                  <MessageCircle className="size-4" aria-hidden="true" /> Consultar un proyecto web
                </a>
                <a href={communityContact} target="_blank" rel="noopener noreferrer" className="btn btn-secondary justify-center">
                  Consultar por acompañamiento comunal
                </a>
              </div>
            ) : (
              <p className="body-copy text-sm">El canal de WhatsApp se publicará pronto en los canales oficiales.</p>
            )}
            <p className="text-xs text-[var(--text-muted)]">También puedes usar los canales públicos al final de la página.</p>
            <Link to="/proyectos" className="text-link inline-flex items-center gap-2 text-sm font-semibold">
              Ver trabajos y proyectos <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </aside>
        </div>
      </section>
    </div>
  );
}

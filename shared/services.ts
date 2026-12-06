export type ServiceCategory = 'web' | 'comunal';

export interface ServiceRecord {
  id: string;
  category: ServiceCategory;
  title: string;
  detail: string;
  enabled: boolean;
  sort_order: number;
}

export const INITIAL_SERVICES: readonly ServiceRecord[] = [
  { id: 'sitios-web', category: 'web', title: 'Sitios web', detail: 'Diseño y desarrollo de sitios para presentar un negocio, una organización o un proyecto profesional.', enabled: true, sort_order: 10 },
  { id: 'paneles-e-integraciones', category: 'web', title: 'Paneles e integraciones', detail: 'Desarrollo de paneles para administrar información e integraciones con herramientas como Google Sheets.', enabled: true, sort_order: 20 },
  { id: 'iniciativas-comunales', category: 'comunal', title: 'Acompañamiento a iniciativas comunales', detail: 'Apoyo para organizar una iniciativa, definir sus próximos pasos y documentar sus avances.', enabled: true, sort_order: 30 },
  { id: 'participacion-ciudadana', category: 'comunal', title: 'Formación en participación ciudadana', detail: 'Orientación práctica sobre trabajo comunal, participación ciudadana y seguimiento de gestiones.', enabled: true, sort_order: 40 },
];

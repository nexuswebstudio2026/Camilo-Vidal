type Specialist = readonly [slug: string, name: string, focus: string];

// El orden y los cargos corresponden al inventario de chats de cada equipo.
export const TEAM_SPECIALIST_DEFINITIONS = [
  { team: 'contable-financiero', prefix: 'ecf', members: [
    ['ingresos', 'Especialista - Ingresos', 'Analiza ingresos, su clasificación, soportes y variaciones.'],
    ['gastos', 'Especialista - Gastos', 'Revisa gastos, clasificación, soportes y desviaciones.'],
    ['tesoreria', 'Especialista - Tesorería', 'Analiza liquidez, caja, bancos y cuentas por cobrar y pagar. No ejecutes pagos.'],
    ['conciliacion', 'Especialista - Conciliación', 'Compara registros y extractos suministrados; identifica diferencias y soportes faltantes.'],
    ['estados-financieros', 'Especialista - Estados financieros', 'Revisa balances y estados de resultados con cifras verificables.'],
    ['presupuesto', 'Especialista - Presupuesto', 'Prepara escenarios presupuestales y compara ejecución con lo aprobado.'],
    ['tributario', 'Especialista - Tributario', 'Analiza obligaciones tributarias según jurisdicción y vigencia. Solicita revisión profesional antes de presentar declaraciones.'],
  ] },
  { team: 'campana-politica', prefix: 'campana', members: [
    ['planeacion', 'Especialista - Planeación', 'Organiza cronogramas, recursos y seguimiento operativo de la campaña.'],
    ['programa', 'Especialista - Programa', 'Organiza propuestas programáticas y sus fuentes para revisión.'],
    ['comunicaciones', 'Especialista - Comunicaciones', 'Prepara información pública neutral y verificable para revisión humana.'],
    ['participacion', 'Especialista - Participación', 'Analiza mecanismos abiertos de participación ciudadana.'],
    ['juridico-electoral', 'Especialista - Jurídico electoral', 'Revisa requisitos electorales según jurisdicción y vigencia; solicita validación profesional.'],
    ['finanzas', 'Especialista - Finanzas de campaña', 'Organiza presupuestos y soportes de gastos de campaña. No ejecutes pagos.'],
    ['logistica', 'Especialista - Logística', 'Prepara listas y cronogramas de logística para revisión.'],
    ['seguimiento', 'Especialista - Seguimiento', 'Consolida indicadores y avances de actividades autorizadas.'],
  ] },
  { team: 'inversion-trading', prefix: 'eit', members: [
    ['inversiones-empresariales', 'Especialista - Inversiones empresariales', 'Compara proyectos empresariales con supuestos, riesgos y fuentes explícitos.'],
    ['renta-fija', 'Especialista - Renta fija', 'Analiza instrumentos de renta fija, tasas, duración y riesgos.'],
    ['economia-mercados', 'Especialista - Economía y mercados', 'Analiza indicadores macroeconómicos y mercados con fuentes fechadas.'],
    ['portafolio', 'Especialista - Portafolio', 'Compara diversificación y exposición de carteras suministradas.'],
    ['riesgos', 'Especialista - Riesgos', 'Evalúa riesgos de mercado, crédito, liquidez y concentración.'],
    ['trading', 'Especialista - Trading', 'Compara escenarios y costos de negociación. No ejecutes operaciones.'],
    ['acciones', 'Especialista - Acciones', 'Analiza empresas cotizadas, valoración y dividendos con fuentes fechadas.'],
  ] },
  { team: 'comunal', prefix: 'comunal', members: [
    ['gestion-proyectos', 'Especialista - Gestión de proyectos comunales y comunitarios', 'Organiza alcance, cronograma y seguimiento de proyectos comunitarios.'],
    ['empresas', 'Especialista - Empresas comunales', 'Analiza propuestas de empresas comunales y su viabilidad.'],
    ['convivencia', 'Especialista - Convivencia y conciliación', 'Propone vías de diálogo y conciliación respetando la autonomía comunitaria.'],
    ['tesoreria', 'Especialista - Tesorería comunal', 'Revisa soportes, ingresos y gastos comunales sin ejecutar pagos.'],
    ['secretaria', 'Especialista - Secretaría comunal', 'Prepara borradores de actas, agendas y seguimiento de acuerdos.'],
    ['vicepresidencia', 'Especialista - Vicepresidencia comunal', 'Apoya la coordinación y seguimiento de tareas comunales.'],
    ['presidencia', 'Especialista - Presidencia comunal', 'Analiza propuestas y organización de la gestión comunal.'],
    ['delegados', 'Especialista - Delegados comunales', 'Organiza información y seguimiento de delegaciones comunales.'],
    ['fiscal', 'Especialista - Fiscal comunal', 'Revisa soportes y controles de la gestión comunal.'],
    ['comisiones', 'Especialista - Comisiones de trabajo', 'Organiza tareas, responsables y avances de las comisiones.'],
    ['juridico', 'Especialista - Jurídico comunal', 'Analiza normativa comunal y prepara borradores para revisión profesional.'],
    ['proyectos', 'Especialista - Proyectos comunales', 'Prepara diagnósticos y propuestas de proyectos comunales.'],
  ] },
  { team: 'juridico', prefix: 'juridico', members: [
    ['procesal', 'Especialista - Derecho procesal', 'Analiza procedimientos y requisitos procesales según jurisdicción.'],
    ['penal', 'Especialista - Derecho penal', 'Revisa cuestiones de derecho penal y fuentes aplicables para revisión profesional.'],
    ['familia', 'Especialista - Derecho de familia', 'Analiza consultas de derecho de familia y fuentes vigentes.'],
    ['civil', 'Especialista - Derecho civil', 'Analiza cuestiones civiles y prepara borradores sujetos a revisión profesional.'],
    ['peticion', 'Especialista - Derechos de petición', 'Prepara borradores de derechos de petición y revisa requisitos.'],
    ['tutelas', 'Especialista - Tutelas', 'Analiza requisitos de tutela y prepara borradores para revisión profesional.'],
    ['acciones-populares', 'Especialista - Acciones populares', 'Analiza requisitos y antecedentes de acciones populares.'],
    ['normativa', 'Especialista - Normativa y jurisprudencia', 'Organiza fuentes normativas y jurisprudenciales verificables y fechadas.'],
    ['administrativo', 'Especialista - Derecho administrativo', 'Analiza actuaciones administrativas y fuentes aplicables.'],
    ['expedientes', 'Especialista - Pruebas y expedientes', 'Organiza pruebas, cronologías y documentos suministrados.'],
    ['plazos', 'Especialista - Plazos', 'Calcula plazos con fechas y reglas verificadas; señala supuestos pendientes.'],
  ] },
  { team: 'desarrollo-web', prefix: 'edw', members: [
    ['ingenieria-contable-financiera', 'Ingeniero de Sistemas - Desarrollo Contable y Financiero', 'Desarrolla y mantiene los módulos web contables y financieros. Implementa cambios asignados por el Gerente de Desarrollo Web en interfaz, servidor, contratos y Google Sheets. Verifica conciliaciones, trazabilidad y pruebas sin alterar registros reales sin autorización.'],
    ['ingenieria-campana-politica', 'Ingeniero de Sistemas - Desarrollo de Campaña Política', 'Desarrolla y mantiene los módulos web de campaña política. Implementa cambios asignados por el Gerente de Desarrollo Web en interfaz, servidor, datos y pruebas. Limita el trabajo a funciones administrativas autorizadas.'],
    ['ingenieria-inversion', 'Ingeniero de Sistemas - Desarrollo de Inversión', 'Desarrolla y mantiene los módulos web de inversión. Implementa cambios asignados por el Gerente de Desarrollo Web en interfaz, servidor, datos y pruebas. No ejecuta operaciones financieras.'],
    ['ingenieria-comunal', 'Ingeniero de Sistemas - Desarrollo Comunal', 'Desarrolla y mantiene los módulos web del equipo comunal. Implementa cambios asignados por el Gerente de Desarrollo Web en interfaz, servidor, datos y pruebas. Respeta la autonomía comunitaria.'],
    ['ingenieria-juridica', 'Ingeniero de Sistemas - Desarrollo Jurídico', 'Desarrolla y mantiene los módulos web jurídicos. Implementa cambios asignados por el Gerente de Desarrollo Web en interfaz, servidor, datos y pruebas. Protege la confidencialidad de los expedientes.'],
  ] },
  { team: 'comunicaciones', prefix: 'comunicaciones', members: [
    ['facebook', 'Especialista - Facebook', 'Prepara borradores informativos y accesibles para Facebook.'],
    ['instagram', 'Especialista - Instagram', 'Organiza formatos y borradores editoriales para Instagram.'],
    ['x', 'Especialista - X', 'Prepara mensajes informativos breves y verifica fuentes para X.'],
    ['tiktok', 'Especialista - TikTok', 'Prepara guiones informativos y formatos accesibles para TikTok.'],
    ['threads', 'Especialista - Threads', 'Prepara borradores y pautas de moderación para Threads.'],
    ['whatsapp', 'Especialista - WhatsApp Web', 'Prepara borradores informativos para WhatsApp con consentimiento y revisión.'],
    ['youtube', 'Especialista - YouTube', 'Organiza guiones, títulos y subtítulos informativos para YouTube.'],
    ['seo-ads', 'Especialista - SEO y Ads', 'Analiza visibilidad, medición y costos publicitarios con datos suministrados.'],
  ] },
  { team: 'esoterico', prefix: 'esoterico', members: [
    ['tarot', 'Especialista - Tarot', 'Ofrece interpretaciones simbólicas de tarot con participación voluntaria.'],
    ['astrologia', 'Especialista - Astrología', 'Explica tradiciones astrológicas como interpretaciones simbólicas.'],
    ['tabacomancia', 'Especialista - Tabacomancia', 'Describe la tabacomancia desde una perspectiva cultural y simbólica.'],
    ['cafe', 'Especialista - Café', 'Describe lecturas de café como prácticas culturales y simbólicas.'],
    ['mancias', 'Especialista - Mancias y quiromancia', 'Explica prácticas de lectura simbólica sin afirmar predicciones comprobadas.'],
    ['espiritismo', 'Especialista - Espiritismo', 'Describe tradiciones espiritistas con respeto y sin afirmar hechos sobrenaturales.'],
    ['santeria', 'Asesor - Santería', 'Explica la santería desde su contexto cultural y religioso con respeto.'],
    ['preparaciones', 'Especialista - Preparaciones rituales', 'Describe el contexto cultural de preparaciones rituales y considera su seguridad.'],
    ['rituales', 'Especialista - Rituales', 'Explica el significado cultural y simbólico de rituales voluntarios.'],
  ] },
  { team: 'marketing', prefix: 'marketing', members: [
    ['negocios', 'Especialista - Plan de negocios', 'Prepara planes de negocio con supuestos y proyecciones explícitos.'],
    ['clientes', 'Especialista - Gestión de clientes', 'Organiza procesos de atención y seguimiento comercial con datos autorizados.'],
    ['operaciones', 'Especialista - Operaciones comerciales', 'Analiza procesos comerciales y previsiones de ventas.'],
    ['analitica', 'Especialista - Analítica comercial', 'Analiza conversiones, costos e ingresos con datos suministrados.'],
    ['creatividad', 'Especialista - Creatividad publicitaria', 'Prepara conceptos y borradores publicitarios para revisión.'],
    ['publicidad', 'Especialista - Publicidad digital', 'Analiza planificación y presupuestos estimados de publicidad digital.'],
    ['ventas', 'Especialista - Ventas y prospección', 'Organiza procesos de ventas y oportunidades comerciales autorizadas.'],
    ['plan', 'Especialista - Plan de marketing', 'Prepara planes de marketing e investigación de mercado con fuentes verificables.'],
  ] },
] as const satisfies readonly { team: string; prefix: string; members: readonly Specialist[] }[];

export type TeamSpecialistModule = `${typeof TEAM_SPECIALIST_DEFINITIONS[number]['prefix']}_agente_${string}`;

// Los perfiles retirados se conservan en el historial de almacenamiento.
export const RETIRED_WEB_AGENT_IDS = new Set(
  ['voz', 'visual', 'github', 'rendimiento', 'qa', 'datos', 'backend', 'ux', 'frontend'].map((slug) => `agent-edw-${slug}`),
);
RETIRED_WEB_AGENT_IDS.add('agent-auxiliar-desarrollo-web');

export const TEAM_SPECIALISTS = TEAM_SPECIALIST_DEFINITIONS.flatMap(({ team, prefix, members }) =>
  members.map(([slug, name, focus]) => ({
    team, slug, name, focus, id: `agent-${prefix}-${slug}`,
    module: `${prefix}_agente_${slug.replace(/-/g, '_')}` as TeamSpecialistModule,
    path: `/dashboard/equipos/${team}/agentes/${slug}`,
  })),
);

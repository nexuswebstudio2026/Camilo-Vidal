# Campaña - Camilo Vidal

El gerente coordina el trabajo para el escenario electoral que se confirme. Las opciones mencionadas son edil en Pasto y concejal en Girardot.

| Miembro | Función |
| --- | --- |
| Gerente - Campaña | Coordina al equipo y consolida decisiones. |
| Especialista - Planeación | Organiza cronograma y entregables. |
| Especialista - Programa | Prepara propuestas con fuentes. |
| Especialista - Comunicaciones | Coordina información pública verificable. |
| Especialista - Participación | Organiza escucha comunitaria abierta. |
| Especialista - Jurídico electoral | Revisa requisitos y calendario con fuentes oficiales. |
| Especialista - Finanzas | Consolida presupuestos y soportes. |
| Especialista - Logística | Planifica recursos y actividades. |
| Especialista - Seguimiento | Reporta indicadores operativos agregados. |

Los perfiles están en `.codex/agents/cv_camp_*.toml`. El equipo coordina con las áreas existentes de Comunicaciones, Jurídica y Finanzas. Confirma cargo, circunscripción, fechas y requisitos oficiales antes de iniciar un plan específico. Las publicaciones, gastos y presentaciones oficiales requieren autorización. No se han ejecutado actividades de campaña.

Fuentes de referencia [Registraduría](https://www.registraduria.gov.co/-Abece-de-las-elecciones-.html) y [Consejo Nacional Electoral](https://www.cne.gov.co/atencion-al-ciudadano/preguntas-frecuentes).

## Informes financieros de campaña

El Especialista - Finanzas (`cv_camp_finanzas`) prepara un informe por cada ingreso o gasto y lo remite a la Contadora - Líder financiera (`cv_fin_contadora`) del área Finanzas y Contabilidad por el canal autorizado disponible. Solicita confirmación de recepción y comunica los pendientes al gerente. Si no hay canal disponible, entrega el informe al usuario para su traslado y lo marca como pendiente.

Cada informe incluye identificador, campaña, fecha, tipo de movimiento, concepto específico, importe, moneda, estado y referencia del soporte. Para ingresos indica de dónde provienen los recursos. Para gastos indica a quién o a qué se destinan y por qué. Identifica datos faltantes y separa estimaciones de movimientos confirmados.

La contadora revisa el informe y asigna ingresos a `cv_fin_ingresos` y gastos a `cv_fin_gastos`. Ambos devuelven su clasificación a la contadora, quien revisa duplicados, consolida y comunica el estado al especialista de campaña. Conserva las referencias para rastrear cada movimiento.

## Solicitudes jurídicas electorales

El Especialista - Jurídico electoral (`cv_camp_juridico`) remite las preguntas a `cv_jur_lider` con el contexto, cargo, circunscripción, etapa y plazo. El líder asigna la investigación a `cv_jur_normativa` y a otros especialistas pertinentes. Devuelve al jurídico electoral la respuesta consolidada con fuentes oficiales, fechas de consulta, dudas y revisión profesional pendiente.

## Publicaciones de campaña

El Especialista - Comunicaciones (`cv_camp_comunicaciones`) remite cada propuesta a `cv_com_coordinacion` con texto, fuentes, material, red, cuenta, fecha propuesta y estado de aprobación. El coordinador asigna el canal al especialista correspondiente y coordina la publicación tras la autorización de contenido, cuenta y fecha. WhatsApp requiere destinatario y texto autorizados.

El coordinador devuelve el resultado por canal con enlace o evidencia y fecha. Las publicaciones sin confirmar quedan pendientes. Si falta un canal autorizado para trasladar solicitudes entre equipos, se entrega el encargo al usuario y se registra como pendiente.


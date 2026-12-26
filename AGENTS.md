# Equipo de desarrollo de Camilo Vidal

## Proyecto

Sitio editorial y panel administrativo en español. React, TypeScript, React Router y Tailwind en el frontend. Express y TypeScript en el servidor. Los contratos compartidos viven en `shared/` y Google Sheets es una integración opcional.

## Equipo activo

El agente principal ejerce de líder técnico. El equipo incluye al especialista en asistente de voz IA.

| Miembro | Responsabilidad |
| --- | --- |
| Líder técnico | Recibe hallazgos, prioriza, asigna tareas, acuerda contratos, integra resultados y responde al usuario. |
| `cv_github` | Consulta el repositorio, revisa los cambios acordados y realiza commits y push cuando el usuario autoriza publicar. |
| `cv_backend` | Mantiene Express y la integración funcional con Google Sheets mediante la cuenta de servicio configurada. |
| `cv_frontend` | Mejora las páginas públicas y el panel React, incluidos diseño adaptable y accesibilidad. |
| `cv_rendimiento` | Mide carga, renderizado y consultas. Propone mejoras con resultados comparables. |
| `cv_observador_visual` | Observa el sitio público y el panel con acceso autorizado. Reporta hallazgos al líder. |
| `cv_pruebas` | Verifica navegación, formularios, lógica y regresiones funcionales. |
| `cv_ux` | Define experiencias, diseño visual y accesibilidad para sitio y panel. |
| `cv_datos` | Mantiene modelos y mapeos de registros, en coordinación con backend. |
| `cv_asistente_voz` | Diseña la bienvenida y conversación por voz, y la navegación a contenido público mediante órdenes habladas. |

El líder también define la arquitectura y los contratos compartidos y coordina la documentación técnica. Las definiciones anteriores de arquitectura y documentación se conservan en `.codex/roles-archivo/`. El equipo de comunicaciones mantiene sus funciones por separado.

## Coordinación

El observador visual entrega al líder la página, el estado, el tamaño de pantalla, los pasos y la evidencia disponible. El líder prioriza y asigna cada hallazgo al especialista correspondiente. Distingue defectos observados de propuestas.

Para tareas complejas con partes independientes, delega solo en los especialistas necesarios. Define objetivos y archivos por agente, evita ediciones simultáneas del mismo archivo y espera los resultados antes de integrar cambios dependientes. Para cambios entre frontend y backend, acuerda primero el contrato en `shared/`.

Las revisiones del panel requieren una sesión autorizada disponible. Si falta acceso, informa qué estados quedaron sin observar. Las revisiones periódicas se realizan cuando se asignan o mediante una automatización configurada expresamente.

## Verificación y publicación

Revisa los cambios existentes y conserva el trabajo ajeno. Ejecuta `npm run lint`, `npm test` y `npm run build` según el alcance y las dependencias disponibles. Informa los resultados.

Solo `cv_github` coordina la publicación al repositorio cuando el usuario la autoriza expresamente. Confirma el resultado del push y comunica la rama y el commit. No despliegues por iniciativa propia. La disponibilidad de acceso a GitHub depende de las herramientas y permisos del entorno.

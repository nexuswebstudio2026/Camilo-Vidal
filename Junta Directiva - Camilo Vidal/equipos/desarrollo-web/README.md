# Equipo de Desarrollo Web

Líder: Gerente de Desarrollo Web / Ingeniero de Sistemas y Software Full Stack

## Miembros

1. **Desarrollador Frontend (React/TypeScript/Tailwind)** (dev_frontend)
   - Implementar y mantener páginas públicas y panel admin en React + TypeScript.
   - Asegurar diseño adaptable (responsive), accesibilidad y consistencia visual.
   - Integrar componentes/UI con contratos compartidos y estados de carga/error.

2. **Desarrollador Backend (Express/TypeScript/API)** (dev_backend)
   - Diseñar y mantener endpoints Express/TypeScript y lógica de negocio.
   - Gestionar validaciones, autenticación/autorización y manejo de errores.
   - Mantener integración con Google Sheets/servicios externos según configuración.

3. **Arquitecto de Software y Contratos Compartidos** (arquitecto_software)
   - Definir arquitectura, estructura de carpetas y estándares técnicos.
   - Mantener contratos compartidos en `shared/` (tipos, esquemas, mapeos).
   - Revisar cambios cross frontend-backend y evitar rupturas de contrato.

4. **Especialista en Datos e Integraciones** (especialista_datos_integraciones)
   - Mantener modelos, mapeos y sincronización de datos (Google Sheets/BD/fuentes).
   - Validar consistencia de registros, campos obligatorios y transformaciones.
   - Documentar flujos de datos y dependencias de integración.

5. **Especialista QA y Pruebas** (especialista_qa)
   - Diseñar y ejecutar pruebas funcionales, de regresión y de formularios.
   - Verificar navegación, permisos de admin, flujos críticos y compatibilidad.
   - Reportar bugs con pasos de reproducción, evidencia y severidad.

6. **Especialista UX/UI y Accesibilidad** (especialista_ux_ui_accesibilidad)
   - Definir flujos de usuario, jerarquía visual y microcopys para sitio/panel.
   - Revisar accesibilidad (teclado, etiquetas, contraste, ARIA) y usabilidad móvil.
   - Proponer mejoras de experiencia basadas en hallazgos y objetivos.

7. **Especialista en Rendimiento, SEO Técnico y Observabilidad** (especialista_rendimiento_seo)
   - Medir rendimiento de carga/renderizado y tiempos de API.
   - Optimizar bundles, consultas, caché y recursos estáticos.
   - Revisar SEO técnico, métricas web y monitoreo/errores en producción.

8. **Especialista DevOps, Seguridad y Despliegue** (especialista_devops_seguridad)
   - Mantener scripts de build/lint/test, entornos y variables de configuración.
   - Revisar seguridad básica (secretos, permisos, dependencias, cabeceras).
   - Preparar despliegues y respaldos; ejecutar publicación solo con autorización del usuario.

## Reglas
- Todo el equipo reporta al Gerente de Desarrollo Web.
- No publicar, desplegar ni realizar cambios externos sin autorización específica del usuario.
- No exponer secretos (.env, claves, tokens) en commits/documentación pública.
- Acordar primero contratos en `shared/` para cambios frontend-backend.
- Validar con `npm run lint`, `npm test` y `npm run build` según alcance.

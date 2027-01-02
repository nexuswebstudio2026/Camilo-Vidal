# Conversaciones y tareas programadas

Cada perfil del panel permite escribir al agente y programar una instrucción una vez, diariamente o semanalmente. Las fechas se interpretan en la zona America/Bogota. El historial de conversación se mantiene durante la visita al perfil. Las tareas y su último resultado se guardan en el almacenamiento del proyecto.

## Ejecución

En local, el servidor consulta tareas vencidas cada minuto mientras permanece activo. Con Google Sheets configurado, las tareas se guardan allí. En local sin Sheets se usa el almacenamiento del proyecto.

En Vercel se requiere Google Sheets configurado, OPENAI_API_KEY y un CRON_SECRET aleatorio de al menos 16 caracteres. La ruta protegida /api/internal/agent-tasks/tick procesa tareas vencidas. Configura un programador externo autorizado que invoque la ruta cada minuto con el encabezado Authorization: Bearer seguido del secreto. Si el plan de Vercel admite esa frecuencia, también se puede añadir una entrada crons a vercel.json para esta ruta. La configuración se deja fuera del archivo para mantener compatible el despliegue con el plan Hobby.

El procesamiento es de mejor esfuerzo. Las ejecuciones pueden retrasarse y, ante fallos o solicitudes concurrentes, repetirse. Las tareas generan respuestas de IA y guardan el último resultado. No ejecutan pagos, publicaciones ni cambios de código. Cada ejecución puede consumir cuota de la API de OpenAI.

# Actas de la Junta Directiva

La Mesa Redonda genera un PDF por reunión finalizada, con independencia del resultado de la votación. Utiliza la carpeta de Drive indicada en un acuerdo aprobado anterior o la variable GOOGLE_DRIVE_BOARD_FOLDER_ID. La numeración se asigna por orden de reunión y se conserva en el registro del sistema. Las deliberaciones incompletas se identifican como borradores. La asistencia refleja intervenciones de perfiles de IA.

El panel muestra los archivos, los errores y las órdenes asignadas al gerente de Desarrollo Web. Los procesos conectados se ejecutan automáticamente. Los acuerdos sin un proceso conectado quedan pendientes de implementación y requieren intervención técnica. Permite reintentar el guardado y descargar cada PDF. Los archivos existentes se actualizan por su identificador de Drive.

Para crear archivos nuevos, la cuenta de servicio necesita acceso de escritura a una unidad compartida. Google no concede cuota de almacenamiento propia a las cuentas de servicio para crear archivos en Mi unidad.

Si la carpeta está en Mi unidad, se puede configurar una conexión OAuth de usuario con permiso de Google Drive. Guarda las siguientes variables únicamente en el entorno privado del servidor

- `GOOGLE_DRIVE_CLIENT_ID`
- `GOOGLE_DRIVE_CLIENT_SECRET`
- `GOOGLE_DRIVE_REFRESH_TOKEN`

El token debe proceder del consentimiento de la cuenta que puede escribir en la carpeta y tener el alcance de Drive utilizado por la aplicación. Sin esa conexión, los archivos nuevos en Mi unidad requieren una carga desde la cuenta del usuario. Las credenciales nunca deben incluirse en el repositorio.

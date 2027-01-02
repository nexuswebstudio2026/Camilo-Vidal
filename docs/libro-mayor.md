# Libro mayor y de balances

La ruta del panel es `/dashboard/equipos/contable-financiero/libros-contables/libro-mayor`.
El panel consulta el Diario en modo de lectura mediante `GET /api/admin/tesoreria/libro-mayor`.
La respuesta contiene filas por cuenta y mes, períodos y hallazgos. Cada fila incluye sus comprobantes del mes.

## Criterios

- Se contabilizan los estados Registrado, Confirmado, Aprobado y Contabilizado, incluidas sus variantes femeninas.
- Se aceptan fechas ISO, numéricas día/mes/año y fechas escritas en español como «sábado, 2 de enero de 2027».
- Se excluyen fechas imposibles, códigos o nombres ausentes, importes inválidos y registros sin comprobante. Los códigos admiten separadores de miles y conservan ceros iniciales.
- Si un código válido no coincide exactamente con el catálogo PUC, la partida se incluye provisionalmente y se señala para revisión. Así se conservan las contrapartidas del Diario. Sin catálogo se muestra un aviso.
- Cuando existe coincidencia, el Mayor usa el nombre del catálogo y señala diferencias con el nombre del Diario para revisar la clasificación. Los importes y códigos originales se conservan.
- Cada línea debe tener un débito o un crédito positivo. Los comprobantes desbalanceados se incluyen y se señalan para revisión.
- Para documentar la apertura del primer mes, el comprobante debe comenzar por `SALDO INICIAL`, tener fecha del primer día del mes y enlace de soporte. Estas líneas forman el saldo inicial y se muestran en el detalle. Las aperturas posteriores se excluyen para evitar duplicación.
- El saldo final de cada cuenta se arrastra al mes siguiente, incluso sin movimientos. El balance muestra diferencias de saldo inicial, movimientos y saldo final.

## Hoja de cálculo

La consulta no escribe en Sheets. La acción explícita «Generar hoja en Sheets» usa `POST /api/admin/tesoreria/libro-mayor/generate`. Si la hoja existe, la operación duplica su contenido como respaldo y actualiza las columnas A:J en un único lote de Sheets. Si falla el lote se informa el error. No se modifica el Diario.

Las pruebas de generación usan respuestas simuladas. Para validar una integración real se requiere una sesión autorizada y una hoja de prueba.

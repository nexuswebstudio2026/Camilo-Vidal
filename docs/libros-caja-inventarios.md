# Libros de caja e inventarios

Las rutas del panel bajo `/dashboard/equipos/contable-financiero/libros-contables/` son `caja` e `inventarios`.
Ambas consultan el Diario mediante `GET /api/admin/tesoreria/libros/:tipo` y reutilizan el cálculo del Mayor.
La consulta es de solo lectura y conserva el arrastre mensual y las aperturas documentadas.

Caja incluye el grupo PUC 1105. Bancos 1110 se consulta por separado. Inventarios incluye el grupo 14 y presenta valores monetarios en COP.
El Diario no aporta cantidades físicas ni costos unitarios suficientes para calcular existencias.

Cada cuenta permite consultar comprobantes y enlaces de soporte disponibles. Los códigos ausentes o sin coincidencia en el catálogo se señalan para clasificación. Las partidas con código válido sin coincidencia exacta se incluyen provisionalmente.
Los registros pendientes o anulados y los importes inválidos se excluyen y se señalan cuando corresponden al libro.

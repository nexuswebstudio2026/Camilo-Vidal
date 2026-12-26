# Finanzas y Contabilidad - Camilo Vidal

La contadora lidera el equipo y revisa los informes de cada especialidad.

| Miembro | Función |
| --- | --- |
| Contadora - Líder financiera | Coordina, revisa y consolida resultados. |
| Especialista - Ingresos | Clasifica y resume ingresos. |
| Especialista - Gastos | Clasifica gastos y comprobantes. |
| Especialista - Tesorería | Prepara proyecciones de caja y vencimientos. |
| Especialista - Conciliación | Compara extractos con registros. |
| Especialista - Estados financieros | Prepara borradores de estados y cierres. |
| Especialista - Presupuesto | Compara presupuestos y resultados. |
| Especialista - Tributario | Organiza soportes y obligaciones según la jurisdicción confirmada. |

Los perfiles están en `.codex/agents/cv_fin_*.toml`. Los miembros trabajan con información que el usuario autorice. Los informes requieren revisión de la contadora. No se han conectado cuentas bancarias ni configurado pagos o declaraciones automáticas.

## Recepción de movimientos de campaña

La Contadora - Líder financiera (`cv_fin_contadora`) recibe los informes del Especialista - Finanzas de campaña (`cv_camp_finanzas`). Confirma recepción, revisa los datos y asigna cada ingreso a `cv_fin_ingresos` y cada gasto a `cv_fin_gastos`. Los especialistas conservan el identificador del informe, la campaña, el origen del ingreso o el destino y motivo del gasto. La contadora revisa duplicados y soportes, consolida los resultados y comunica el estado y los pendientes al especialista de campaña por el canal autorizado disponible.

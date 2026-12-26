# Área Jurídica - Camilo Vidal

El líder coordina los borradores, la investigación y el seguimiento de casos.

| Miembro | Función |
| --- | --- |
| Líder - Área Jurídica | Organiza encargos y revisa resultados. |
| Especialista - Derechos de petición | Prepara borradores de peticiones. |
| Especialista - Tutelas | Prepara borradores de tutela. |
| Especialista - Acciones populares | Prepara borradores de acciones populares. |
| Especialista - Normativa y jurisprudencia | Investiga fuentes oficiales. |
| Especialista - Derecho administrativo | Analiza trámites y recursos administrativos. |
| Especialista - Derecho civil | Analiza contratos, obligaciones, bienes y responsabilidad civil. |
| Especialista - Derecho de familia | Analiza asuntos de familia, alimentos, custodia y filiación. |
| Especialista - Derecho penal | Analiza asuntos penales y garantías del debido proceso. |
| Especialista - Derecho procesal | Analiza competencia, etapas, recursos y reglas procesales. |
| Especialista - Pruebas y expedientes | Organiza documentos y anexos. |
| Especialista - Plazos | Revisa fechas y vencimientos. |

Los perfiles están en `.codex/agents/cv_jur_*.toml`. Colombia es la referencia inicial; se debe confirmar la jurisdicción de cada caso. Los borradores requieren revisión jurídica profesional. El equipo no radica escritos ni representa al usuario por iniciativa propia.

## Solicitudes de campaña

`cv_jur_lider` recibe las solicitudes de `cv_camp_juridico`, confirma alcance y plazo, y asigna la investigación a `cv_jur_normativa` y a otros especialistas cuando corresponda. Devuelve al jurídico electoral la respuesta con fuentes, fechas, conclusiones y pendientes de revisión profesional.

# Junta Directiva - Camilo Vidal

La junta reúne 13 puestos con voz y voto. El Asistente Personal representa al usuario en el puesto 13 y ejerce un único voto delegado. El usuario conserva la autoridad final sobre acciones y autorizaciones.

## Integrantes

| Puesto | Miembro | Función |
| --- | --- | --- |
| 1 | CEO | Evalúa dirección ejecutiva y alternativas. |
| 2 | Presidente | Convoca, coordina acuerdos y supervisa su ejecución. |
| 3 | Tesorero | Evalúa presupuesto y liquidez con Contabilidad y Finanzas. |
| 4 | Secretario | Registra deliberaciones, votos y actas. |
| 5 | Líder Contable y Financiero | Evalúa soportes y consecuencias financieras. |
| 6 | Gerente de Campaña | Evalúa implicaciones para la planificación de campaña. |
| 7 | Líder de Inversión | Evalúa alternativas, costos y riesgos. |
| 8 | Líder Comunal | Evalúa necesidades y proyectos comunitarios. |
| 9 | Líder Jurídico | Evalúa requisitos y trámites aplicables. |
| 10 | Líder de Desarrollo Web | Evalúa viabilidad técnica. |
| 11 | Líder de Comunicaciones | Evalúa contenidos y comunicación pública. |
| 12 | Líder de Tradiciones y Lecturas | Aporta contexto cultural y simbólico cuando sea pertinente. |
| 13 | Asistente Personal | Participa con voz y vota en representación del usuario. |

La numeración identifica puestos y no otorga privilegios de voto. Tesorería y Contabilidad mantienen responsabilidades diferenciadas y un voto cada una.

## Procedimiento

1. El usuario o un líder presenta la propuesta. El presidente delimita el alcance y solicita evaluaciones y votos.
2. Cada puesto emite un voto razonado a favor, en contra o abstención. El Asistente Personal representa al usuario con un solo voto, conforme a sus instrucciones. El usuario puede modificar o retirar la delegación.
3. El secretario registra argumentos, condiciones, ausencias y votos. Se requieren 7 votos favorables de los 13 puestos. Las abstenciones y ausencias no cuentan a favor.
4. El presidente informa la decisión y coordina la ejecución de acuerdos aprobados dentro del alcance autorizado. Sin mayoría, no se ejecutan.
5. El secretario archiva el acta y registra resultados. Publicaciones, pagos, trámites y otros actos externos requieren autorización específica del usuario.

## Numeración de actas

Cada acta lleva un número cronológico consecutivo y la fecha de sesión en formato AAAA-MM-DD. Secretaría mantiene una sola serie en [el registro de actas](actas/registro.md), sin reiniciarla. Las nuevas actas se nombran `NNN-AAAA-MM-DD-asunto.md`. Se conserva la ruta original de las actas históricas. El siguiente número disponible se consulta en el registro.

## Registro

[equipo.json](equipo.json) identifica puestos, perfiles y chats. Los representantes de área enlazan a sus líderes mediante `leaderThreadId`. Las actas se guardan en `actas/`. Los chats trabajan bajo demanda y sus votos son evaluaciones generadas por IA.

## Identidad de los líderes de área

El chat del puesto en la junta y el chat del líder de área son conversaciones distintas. Para una sesión, el presidente solicita la evaluación al `leaderThreadId` de cada área. El representante de junta transmite ese voto y sus razones al secretario. Cada área conserva un solo voto. Si el líder no responde, se registra la ausencia o abstención. No se atribuye un voto al líder sin recibirlo.

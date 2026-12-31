# La Minoría: Sobrevive

## 1. Objetivo

Juego web de eliminación para una reunión familiar de 15 a 20 personas. Cada participante juega desde el navegador de su celular. Gana la partida el último superviviente. Al terminar varias partidas, gana la noche quien acumule más puntos de competición.

Un superviviente es un jugador que aún tiene vida en la partida actual. Todos empiezan cada partida con una vida. Los eliminados pasan a espectadores y regresan en la siguiente partida.

## 2. Parámetros iniciales

| Parámetro | Valor |
|---|---|
| Jugadores | 5 a 20 por sala |
| Partidas por noche | 3 sugeridas |
| Opciones por dilema | 2, identificadas como A y B |
| Preguntas ofrecidas al estratega | 4 |
| Tiempo de selección | 20 segundos |
| Tiempo de votación | 15 segundos |
| Suspenso antes de revelar cantidades | 3 segundos |
| Pausa para ver eliminados | 10 segundos sugeridos, controlada por el anfitrión |
| Voto | Secreto, modificable hasta el cierre |
| Dispositivo | Navegador móvil, sin instalación |
| Pantalla general | Opcional, también accesible desde un celular |

Los tiempos son configurables antes de iniciar la partida. La hora del servidor determina los cierres. El anfitrión puede pausar cuando existan problemas de conexión.

## 3. Flujo de una partida

### 3.1 Sala de espera

1. El anfitrión crea una sala y recibe un código y un enlace para compartir como QR.
2. Cada jugador ingresa con un apodo y obtiene una sesión individual.
3. El anfitrión ve la lista de inscritos e inicia la partida.
4. Se congela la lista de competidores hasta la siguiente partida. Quienes lleguen tarde pueden observar y entrar en la siguiente.

### 3.2 Selección del estratega

1. El servidor elige al azar un jugador vivo entre quienes aún no hayan sido estrategas en la partida. Si todos los supervivientes ya lo fueron, reinicia el ciclo de selección.
2. El estratega recibe cuatro dilemas diferentes en privado.
3. Elige uno dentro del plazo. Su elección queda fijada al confirmarla.
4. Si no elige a tiempo, el servidor selecciona una de las cuatro preguntas al azar. En ese turno no se conceden bonos de estratega.
5. Los demás solo ven quién fue elegido y que está seleccionando.

El estratega también vota y puede ser eliminado. Las preguntas ofrecidas se extraen del banco sin repetirse dentro de la misma oferta. Para evitar que una persona conozca las preguntas futuras, la oferta se genera en el servidor.

### 3.3 Votación

1. El dilema elegido aparece para todos los supervivientes.
2. Cada uno pulsa A o B. Puede cambiar su elección mientras la votación esté abierta.
3. El servidor confirma cada voto aceptado. El celular muestra «Voto registrado» y la opción propia.
4. Nadie ve votos ajenos ni cantidades parciales, incluido el anfitrión.
5. Al alcanzar la hora de cierre, el servidor deja de aceptar votos. Se usa el último voto que haya quedado registrado antes del cierre.

Se permite conversar y tratar de convencer a otros. Las decisiones se registran individualmente.

### 3.4 Eliminación

Con tres o más supervivientes, si ambas opciones reciben votos y los totales son distintos, se elimina a todos los que eligieron la opción menos votada.

Ejemplo con cinco jugadores

| Opción | Votos | Resultado |
|---|---:|---|
| A | 3 | Sobreviven 3 |
| B | 2 | Se eliminan 2 |

El servidor guarda el resultado y los puntos una sola vez. Después comienza la revelación.

### 3.5 Revelación

1. Al cerrar, mostrar «Votación cerrada» y una cuenta de suspenso de unos 3 segundos.
2. Mostrar las cantidades de A y B y señalar cuál es la minoría.
3. Mostrar los nombres de los eliminados y los puntos otorgados.
4. Mantener el resultado visible hasta que el anfitrión pulse «Continuar», o durante el tiempo configurado si se habilitó avance automático.
5. Con más de dos supervivientes, elegir al siguiente estratega. Con dos, iniciar el duelo final. Con uno, declarar campeón.

El servidor entrega solo la información autorizada para cada etapa de la revelación. La animación es presentación local. El resultado ya está fijado en el servidor y no cambia durante la animación.

### 3.6 Duelo final

Cuando quedan dos jugadores se usa una pregunta de estimación numérica. Con dos votos binarios no es posible obtener una mayoría estricta con ambas opciones elegidas.

1. Mostrar una pregunta numérica a ambos finalistas, sin revelar la respuesta.
2. Cada uno envía una estimación privada dentro del plazo.
3. Gana quien quede más cerca de la respuesta correcta según la distancia absoluta.
4. Si las distancias son iguales, usar otra pregunta numérica.
5. Revelar la respuesta correcta, las estimaciones y el ganador.

Ejemplo de prueba

- Pregunta: ¿Cuántos minutos tiene una semana?
- Respuesta correcta: 10 080.
- Carlos responde 9 500, distancia 580.
- Valeria responde 10 200, distancia 120. Valeria gana.

### 3.7 Fin de partida y de noche

Al terminar una partida se muestra el campeón, los puntos y la clasificación. La siguiente partida restaura las vidas y conserva los puntos acumulados de la noche. Al finalizar las partidas previstas, gana la noche quien tenga más puntos. Los empatados en el primer puesto disputan un duelo numérico adicional.

## 4. Casos especiales

| Situación | Resolución |
|---|---|
| Todos votan A o todos B | Nadie cae por minoría. Se ofrece otro dilema. |
| A y B reciben igual cantidad | Nadie cae por minoría. Se ofrece otro dilema. |
| Dos dilemas consecutivos sin eliminación | Desempate numérico entre los supervivientes. Se elimina al más alejado de la respuesta. Si hay empate en la mayor distancia, solo esos jugadores repiten hasta resolverlo. |
| Jugador sin voto al cierre | Queda eliminado por inactividad. Se informa por separado. No recibe puntos esa ronda. |
| Nadie vota | Invalidar el turno y pausar para revisar conectividad. No asignar puntos ni declarar ganador. |
| Solo un jugador registra voto | Invalidar el turno y pausar para revisar conectividad, sin eliminar automáticamente a todos los demás. |
| Desconexión individual | Al reconectar se recupera la sesión y el estado. El último voto confirmado sigue válido. |
| Falla general | Pausar antes del cierre cuando sea posible. Si ya cerró y se confirma la falla, anular el turno de forma auditada y repetir con una pregunta nueva. |
| Empate en duelo numérico | Repetir con una pregunta nueva. |
| Falta respuesta numérica | Dar una oportunidad de reconexión controlada; si persiste, pierde por inactividad. Si ninguno responde, pausar y repetir. |

Primero se comprueba que hayan votado al menos dos jugadores. Si se cumple, se eliminan por inactividad los perfiles sin voto y se aplica la regla de minoría a los votos válidos. Si solo queda un superviviente, gana. Si quedan dos, pasan al duelo final después de revelar el resultado. La regla de dos turnos sin eliminación cuenta únicamente turnos válidos y se reinicia cuando cae alguien.

En los turnos repetidos por unanimidad o empate sin bajas no se otorgan puntos. Al resolver una ronda, los jugadores que sigan vivos reciben los puntos correspondientes. Si la falta de votos deja un solo superviviente, este gana la partida. Si nadie sobrevive por una falla, pausar y revisar antes de continuar.

Para la primera versión, el anfitrión decide cuándo pausar por fallas. Toda anulación debe guardar motivo y turno afectado. No se permite editar votos cerrados.

## 5. Puntuación

| Acción | Puntos |
|---|---:|
| Sobrevivir a una ronda resuelta | +10 |
| Ser estratega elegido y sobrevivir a la ronda resuelta | +10 |
| Cada rival eliminado por minoría en la pregunta elegida | +5 al estratega superviviente |
| Límite del bono por eliminaciones | +25 por ronda |
| Ganar una partida | +50 |
| Ser eliminado | 0 en esa ronda |

El estratega no recibe bono por jugadores eliminados por inactividad. En el desempate numérico por falta de eliminaciones, los supervivientes reciben +10 al resolverse y no hay bono de estratega. En el duelo final, el ganador recibe +10 por sobrevivir y +50 por ganar. No hay bono por selector en ese duelo.

Ejemplo con 20 jugadores y estratega superviviente

- A recibe 13 votos y B recibe 7.
- El estratega votó A.
- Supervivencia +10, estratega +10, eliminaciones min(7 × 5, 25) = +25.
- Total del estratega +45. Cada otro superviviente recibe +10.

Los puntos acumulados no se restan al caer. La clasificación de la noche se basa en puntos, mientras que el campeón de cada partida es el último superviviente.

## 6. Votos y privacidad

| Momento | Voto propio | Cantidades | Votos ajenos |
|---|---|---|---|
| Selección | No aplica | No | No |
| Votación abierta | Sí | No | No |
| Cierre y suspenso | Sí | Aún no | No |
| Revelación | Sí | Sí | Solo nombres de eliminados |
| Fin de partida | Sí | Sí | Historial opcional con consentimiento |

El historial individual está desactivado por defecto. Si todos aceptan antes de empezar, se puede habilitar su revelación al finalizar la partida. La aplicación solo conoce votos registrados, nunca promesas verbales.

La lista de eliminados, combinada con la opción minoritaria, permite deducir sus votos. Informar de ello antes de jugar y obtener consentimiento para esa revelación. Si se requiere mayor privacidad, mostrar solo cantidades y estado de vida en una pantalla privada por jugador, sin lista pública de eliminados ni clasificación identificable durante la partida. Las respuestas correctas de estimación permanecen en el servidor hasta su revelación autorizada. Ocultar elementos en React no protege datos que ya se enviaron al navegador.

## 7. Espectadores y modo fantasma

Los eliminados pueden ver el desarrollo y predecir cuál opción sobrevivirá en los siguientes dilemas. Una predicción correcta suma 5 puntos de espectador. Se acepta una predicción por persona y turno antes del cierre. Estos puntos llevan una clasificación separada y no influyen en la competición principal.

En el duelo numérico no se aceptan predicciones de opción. Los espectadores no votan en la partida ni cuentan para la mayoría.

## 8. Jugadores con celular compartido

Cada abuelo u otro participante puede tener un registro propio. Un acompañante abre «Cambiar jugador» en el mismo dispositivo, registra la elección que le comunicaron en privado y vuelve a su sesión.

Cada perfil conserva su identificador, voto y puntos. El cambio solo está permitido entre perfiles vinculados previamente al dispositivo mediante un código de acceso individual o una autorización de vinculación. No se permite seleccionar libremente cualquier nombre de la sala.

La ayuda es voluntaria. El acompañante podría conocer el voto de la persona asistida, así que conviene elegir alguien de confianza. Mantener botones grandes, texto legible y confirmación clara. Evitar depender de audio o color exclusivamente.

## 9. Eventos opcionales

Para la primera versión se pueden dejar desactivados. Si se habilitan, anunciarlos antes de votar.

| Evento | Efecto |
|---|---|
| Ronda doble | La supervivencia vale +20 en vez de +10. El resto de bonos se mantiene. |
| Poder del estratega | El estratega recibe 6 preguntas en vez de 4. |

Cada evento aparece como máximo una vez por partida y solo con tres o más supervivientes. Aplicar ronda doble también debe actualizar el cálculo de puntos del servidor. Evitar que los eventos cambien la regla de eliminación.

## 10. Banco de preguntas

Guardar cada pregunta con ID, texto, dos opciones, categoría, idioma y estado activo. Para preguntas numéricas guardar además la respuesta correcta y la unidad, disponibles solo en el servidor.

Ejemplos de dilemas

| Pregunta | A | B |
|---|---|---|
| ¿Qué prefieres perder por una semana? | Celular | Televisión |
| ¿Qué prefieres mostrar? | Fotos antiguas | Chats antiguos |
| ¿Qué elegirías? | Viajar al pasado | Viajar al futuro |
| ¿Qué prefieres repetir cada domingo? | Pachamanca | Pollo a la brasa |
| ¿Qué escogerías? | Ser famoso | Ser millonario y desconocido |
| ¿Quién debería organizar tus vacaciones? | Tu familia | Tú |

Preparar suficientes dilemas y preguntas numéricas para tres partidas. Revisar que ambos lados tengan atractivo y permitir excluir temas incómodos. No repetir una pregunta ya jugada dentro de la misma partida.

## 11. Pantallas React

| Ruta sugerida | Contenido |
|---|---|
| `/` | Crear o ingresar a sala |
| `/room/:code` | Sala de espera, nombre y estado |
| `/play/:code` | Selección privada, votación, revelación y puntos |
| `/host/:code` | Iniciar, pausar, continuar y revisar estado |
| `/board/:code` | Tablero público opcional, sin información privada |

Un mismo dispositivo puede abrir el tablero. La Smart TV es opcional y solo requiere un navegador compatible y conexión a internet. El anfitrión puede jugar desde otro dispositivo con su propio perfil. El rol de anfitrión no concede acceso a votos parciales ni respuestas correctas.

## 12. Arquitectura AWS propuesta

Usar React, TypeScript y Vite en el frontend. Publicar con AWS Amplify Hosting. Para el backend, definir recursos como código con AWS CDK integrado al backend de Amplify. Se propone una API GraphQL de AWS AppSync con resolvers Lambda y tablas DynamoDB. Esta variante permite controlar permisos y transiciones explícitamente.

| Servicio | Responsabilidad |
|---|---|
| Amplify Hosting | Compilar y publicar React por rama |
| AWS Amplify | Configuración del cliente y conexión con recursos AWS |
| Amazon Cognito Identity Pools | Credenciales temporales para invitados sin registro manual |
| AWS AppSync | Consultas, mutaciones y suscripciones por sala |
| AWS Lambda | Validar identidad, reglas, votos, puntuación y transiciones |
| Amazon DynamoDB | Estado de sala, perfiles, votos y resultados |
| Amazon CloudWatch | Logs, métricas y alarmas operativas |
| AWS Budgets | Alertas de gasto configuradas antes del evento |
| AWS CDK | Infraestructura reproducible y permisos de mínimo privilegio |

```mermaid
flowchart TD
    P["Celulares y tablero"] --> H["Amplify Hosting"]
    P --> C["Cognito Identity Pools"]
    P --> A["AppSync GraphQL"]
    C --> A
    A --> L["Lambda de juego"]
    L --> D["DynamoDB"]
    A -. "Eventos públicos de sala" .-> P
    L --> M["CloudWatch"]
```

No se necesita mantener un servidor EC2 para la partida. Configurar un entorno de desarrollo separado del que se usará en la fiesta. Elegir una región AWS cercana y verificar disponibilidad y costos antes de desplegar.

### 12.1 Autorización

- Usar Cognito Identity Pools para identificar dispositivos invitados con credenciales temporales firmadas mediante IAM.
- Al crear o ingresar a una sala, el backend vincula la identidad del dispositivo a perfiles autorizados. El código de sala permite localizar la sala, pero no concede permisos de anfitrión.
- El creador de la sala obtiene la capacidad de anfitrión registrada en el servidor. Proteger la recuperación del acceso con un mecanismo secreto independiente del código público.
- Para perfiles compartidos, emitir credenciales de perfil o códigos privados verificables por el backend. No confiar en un `playerId` enviado por el cliente como prueba de identidad.
- Validar pertenencia en consultas, mutaciones y al establecer suscripciones. Restringir IAM a campos GraphQL necesarios. Un filtro de suscripción por código de sala por sí solo no es autorización.
- Los invitados no tienen acceso directo a DynamoDB ni a operaciones administrativas internas.
- Evitar publicar respuestas correctas, tokens o votos secretos en eventos públicos y logs.

### 12.2 Tiempo real

La API expone eventos públicos de cambios de fase, resultados y clasificación. Las suscripciones de AppSync se enlazan a las mutaciones que devuelven esos eventos. Las operaciones de voto devuelven únicamente una confirmación privada y no disparan eventos públicos de voto.

Cada cliente se suscribe a su sala. La autorización de la suscripción debe comprobar la pertenencia antes de aceptar la conexión. Las mutaciones de transición devuelven el estado público permitido y su identificador de sala dentro del conjunto de campos requerido por la suscripción.

Las escrituras directas a DynamoDB no disparan por sí solas suscripciones GraphQL. Publicar los cambios a través de las mutaciones vinculadas. Si se agregan procesos en segundo plano, deberán invocar una mutación interna autorizada o usar un mecanismo de publicación explícito.

Después de una reconexión, consultar el estado actual y la versión. Descartar eventos antiguos y volver a consultar si hay saltos de versión. No usar consultas por segundo para simular el reloj. El cliente dibuja la cuenta regresiva a partir de `deadlineAt` y la referencia temporal del servidor.

### 12.3 Control de concurrencia

- Guardar un número de versión por sala y un identificador único por turno.
- Usar escrituras condicionales para que solo una transición avance desde una fase y versión determinadas.
- Cada voto incluye turno, perfil y opción. Validar identidad, vida, fase y plazo en el servidor.
- Guardar un registro por turno y jugador. Permitir reemplazarlo solo mientras esté abierto.
- Usar una transacción que compruebe el estado del turno y escriba el voto. El cierre cambia primero el estado a cerrado con condición de versión.
- Después del cierre, leer votos de forma consistente desde la tabla base, calcular el resultado y persistirlo con una clave idempotente por turno.
- Registrar resultado, vidas y puntos mediante una transacción con condiciones para impedir doble aplicación. La revelación usa el resultado guardado.
- Si varios clientes solicitan cerrar a la vez, uno gana la transición. Los demás reciben el estado vigente.
- Las pausas cambian el estado y el plazo en el servidor. Los clientes nunca deciden por su cuenta que un voto llegó a tiempo.

El cierre puede ser solicitado por un cliente cuando vence el plazo. El servidor valida que corresponda y aplica la transición de forma idempotente. El anfitrión también puede solicitarla. Si todos los clientes se desconectan, el siguiente que se conecte reconcilia el turno vencido. Para cierre garantizado sin clientes activos, añadir una programación de servidor y el mismo control de idempotencia.

## 13. Modelo de datos sugerido

| Entidad | Campos principales |
|---|---|
| Room | roomId, code, hostIdentityId, phase, version, currentMatchId |
| Player | playerId, roomId, nickname, status, nightPoints, spectatorPoints |
| DeviceBinding | identityId, playerId, roomId, role |
| Match | matchId, roomId, number, winnerId, status |
| Round | roundId, matchId, strategistId, phase, questionId, deadlineAt, version |
| Question | questionId, type, text, optionA, optionB, category |
| NumericAnswerKey | questionId, correctValue, unit, serverOnly |
| Vote | roundId, playerId, choice, acceptedAt |
| RoundResult | roundId, countA, countB, eliminatedIds, survivorIds |
| ScoreEntry | matchId, roundId, playerId, reason, points |
| Prediction | roundId, playerId, choice, points |

Las claves de votos y puntuaciones deben impedir duplicados. Separar datos privados del modelo público. Definir índices según consultas reales, como buscar sala por código y votos por turno. Aplicar una política de retención y limpieza de salas al terminar el evento.

## 14. Contratos orientativos

Estas operaciones describen el comportamiento esperado. Los nombres pueden adaptarse al esquema GraphQL.

| Operación | Actor | Resultado |
|---|---|---|
| createRoom | Invitado | Sala y acceso de anfitrión |
| joinRoom | Invitado | Perfil vinculado a su identidad |
| startMatch | Anfitrión | Nueva partida y estratega |
| getMyQuestionOffers | Estratega | Cuatro preguntas privadas |
| selectQuestion | Estratega | Confirmación de selección |
| castVote | Jugador vivo | Confirmación privada |
| submitEstimate | Finalista | Confirmación privada |
| closeRound | Cliente autorizado de sala | Resultado público tras validar plazo |
| advanceRound | Anfitrión | Nueva fase o duelo |
| pauseGame / resumeGame | Anfitrión | Estado actualizado |
| getRoomState | Miembro | Estado público y datos propios autorizados |
| onRoomEvent | Miembro | Cambios públicos de la sala |

Cuando una transición automática ocurra al vencer un plazo, cualquier miembro autorizado puede solicitarla. Las transiciones manuales requieren el rol de anfitrión. El cliente muestra el estado confirmado por el servidor.

## 15. Estados de la partida

```mermaid
stateDiagram-v2
    [*] --> LOBBY
    LOBBY --> SELECTING
    SELECTING --> VOTING
    VOTING --> REVEALING
    REVEALING --> SELECTING: Más de dos vivos
    REVEALING --> FINAL_DUEL: Dos vivos
    REVEALING --> MATCH_END: Un vivo
    FINAL_DUEL --> MATCH_END: Ganador definido
    MATCH_END --> LOBBY: Nueva partida
    MATCH_END --> NIGHT_END: Fin de la noche
```

Añadir estados internos de cierre, pausa y desempate numérico cuando corresponda. El estado de pausa conserva la fase anterior y el tiempo restante. Una reanudación emite una nueva versión y un nuevo plazo.

## 16. Rendimiento y operación

- Objetivo inicial de prueba con 20 jugadores más anfitrión y tablero opcional.
- Enviar solo eventos de cambios relevantes. No emitir un evento por cada voto.
- Usar capacidad bajo demanda en DynamoDB como punto de partida y revisar métricas reales.
- Aplicar límites de solicitudes y protección contra abuso en creación e ingreso a salas.
- Configurar alertas de errores, latencia y presupuesto. Las alertas de presupuesto no constituyen un límite automático de gasto.
- Verificar que la red familiar soporte los dispositivos conectados. Tener una alternativa de acceso móvil si falla el Wi-Fi.
- Probar la partida completa desde teléfonos reales antes de la reunión.

## 17. Pruebas de aceptación

- [ ] Con 5 votos repartidos 3/2, se eliminan exactamente los 2 de la minoría.
- [ ] Con 4 votos repartidos 2/2, se ofrece otra pregunta.
- [ ] Con unanimidad, nadie cae por minoría.
- [ ] Dos turnos consecutivos sin eliminación activan el desempate.
- [ ] Con dos jugadores vivos se inicia el duelo numérico.
- [ ] Un jugador puede cambiar su voto antes del cierre y no después.
- [ ] Ningún cliente recibe votos ajenos ni conteos antes de la revelación.
- [ ] Un invitado no puede modificar puntos ni controlar la sala.
- [ ] Un perfil no puede votar en nombre de otro sin autorización.
- [ ] Dos cierres simultáneos no duplican puntos ni eliminaciones.
- [ ] El bono del estratega nunca supera 25 puntos.
- [ ] Una desconexión y reconexión recupera el estado y voto confirmado.
- [ ] Dos perfiles autorizados en un celular votan de forma independiente.
- [ ] Los eliminados solo pueden emitir predicciones de espectador.
- [ ] El tablero opcional funciona sin exponer datos privados.
- [ ] El historial individual permanece oculto si no hay consentimiento.
- [ ] Una nueva partida restaura vidas y conserva puntos de la noche.
- [ ] La aplicación se prueba con 20 sesiones simultáneas y cambios de red.

## 18. Orden de implementación

1. Crear React con TypeScript y las pantallas de sala, juego y anfitrión con datos simulados.
2. Definir infraestructura AWS y autenticación de invitados.
3. Implementar creación de sala, vinculación de perfiles y lectura autorizada.
4. Implementar selección, votación, cierre y resultado con pruebas unitarias de reglas.
5. Conectar suscripciones, recuperación de estado y temporizadores.
6. Añadir puntos, duelo final y clasificación de la noche.
7. Incorporar jugadores compartidos y modo fantasma.
8. Añadir animaciones, tablero opcional y eventos especiales.
9. Ejecutar pruebas con varios dispositivos y revisar costos y permisos.

## 19. Referencias técnicas AWS

- [Amplify y recursos existentes](https://docs.amplify.aws/react/frontend/connect-to-existing-resources/)
- [Acceso de invitados con Cognito](https://docs.amplify.aws/react/build-a-backend/auth/concepts/guest-access/)
- [Suscripciones de AppSync](https://docs.aws.amazon.com/appsync/latest/devguide/aws-appsync-real-time-data.html)
- [Expresiones condicionales de DynamoDB](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Expressions.ConditionExpressions.html)
- [Suscripciones en Amplify](https://docs.amplify.aws/react/frontend/data/subscribe-data/)

Este documento define la propuesta funcional y técnica. Los contratos y recursos deben implementarse y validarse en el entorno AWS elegido antes de usar la partida real.

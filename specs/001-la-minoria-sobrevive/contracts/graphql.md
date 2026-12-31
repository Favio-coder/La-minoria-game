# Contrato GraphQL

El esquema ejecutable es `backend/schema.graphql`. Autorización única: IAM (Cognito invitado).

| Operación | Actor | Efecto |
|---|---|---|
| createRoom | invitado | sala, código y secreto de anfitrión (se muestra una vez) |
| joinRoom / watchRoom | invitado | perfil propio / observador |
| claimProfile / recoverHost | portador del código privado | vincula el dispositivo |
| addProfile, removePlayer, resetProfileCode, updateConfig | anfitrión | sala de espera |
| updateProfile, setReady | dueño del perfil o anfitrión | sala de espera |
| startMatch, advance, pause, resume, voidRound, nextMatch, endNight | anfitrión | transición |
| selectQuestion | estratega | abre la votación |
| castVote, castPrediction, submitEstimate | dueño del perfil | acuse privado, sin evento |
| tick | miembro | aplica un plazo vencido |
| heartbeat | miembro | presencia |
| getRoomState | miembro | estado público y datos propios |
| onRoomEvent(roomId) | miembro (validado al suscribirse) | estado público con versión |
| publishRoomEvent | solo rol de la Lambda | emite el evento |

`RoomSnapshot = { roomId, version, serverNow, state, mine, secret }`. `state` y `mine` son
AWSJSON. Errores: `errorType` con un código estable y mensaje en español.

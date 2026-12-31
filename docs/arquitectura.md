# Arquitectura

```mermaid
flowchart LR
  P["Celulares y tablero"] -->|sitio| H["Amplify Hosting"]
  P -->|credenciales de invitado| C["Cognito Identity Pool"]
  P -->|consultas y mutaciones IAM| A["AppSync"]
  A --> L["Lambda del juego"]
  L -->|escrituras condicionales| D["DynamoDB"]
  L -->|publishRoomEvent| A
  A -.->|onRoomEvent por sala| P
```

## Capas

| Capa | Archivo | Responsabilidad |
|---|---|---|
| Reglas | `backend/src/game/rules.js` | funciones puras: minoría, puntos, empates, duelo, clasificación |
| Motor | `backend/src/game/engine.js` | transiciones de fase sobre el estado |
| Vista | `backend/src/game/view.js` | única puerta de salida de datos públicos |
| Servicio | `backend/src/service.js` | identidad, permisos, plazos, límites, reintentos |
| Almacén | `backend/src/store/` | DynamoDB o memoria, misma interfaz |

El desarrollo local usa las mismas capas con el almacén en memoria y eventos SSE.

## Consistencia

- Cada cambio de sala es una escritura condicionada a `version`.
- Un voto es una transacción que comprueba fase, turno y plazo, y escribe un ítem por jugador.
- El cierre ocurre en dos pasos: `COUNTING` impide nuevos votos y luego se cuentan con lectura consistente.
- Vidas, puntos y registro de auditoría se escriben juntos, una vez por turno.
- Cualquier miembro puede pedir `tick`; el servidor solo lo aplica si el plazo venció.

## Privacidad y límites conocidos

- El anfitrión no recibe votos, conteos parciales, ofertas ni respuestas.
- La lista de caídos permite deducir su voto; cada persona lo acepta al entrar.
- Quien ayuda a otra persona desde su celular ve el voto de ella.
- Los códigos privados se guardan en el servidor solo como hash y se renuevan al usarse.
- Una suscripción ya abierta sigue recibiendo eventos públicos aunque se retire al jugador.
- Si todos cierran el navegador, el turno vencido se resuelve cuando alguien vuelve a entrar.

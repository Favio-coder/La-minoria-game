# Data Model

Tabla DynamoDB única, claves `pk` / `sk`, TTL `ttl` (48 h), capacidad bajo demanda.

| pk | sk | Contenido | Control |
|---|---|---|---|
| `CODE#<código>` | `CODE` | roomId | `attribute_not_exists` |
| `ROOM#<id>` | `STATE` | estado completo de la sala | `version` optimista |
| `ROOM#<id>` | `ACT#<roundId>#<playerId>` | voto, predicción o estimación | transacción contra `STATE` |
| `ROOM#<id>` | `RESULT#<roundId>` | resultado y puntos aplicados (auditoría) | `attribute_not_exists` |
| `ROOM#<id>` | `PRES#<identityId>` | última señal del dispositivo | ninguno |
| `RATE#<ámbito>` | `<ventana>` | contador de intentos | `ADD`, TTL |

## STATE

- `phase`: LOBBY, SELECTING, VOTING, NUMERIC, COUNTING, CLOSED, REVEAL_COUNTS, REVEAL_RESULT, PAUSED, MATCH_END, NIGHT_END.
- `players[]`: id, name, avatar, ready, status (`alive`/`dead`/`waiting`), nightPoints, spectatorPoints, wins, device, codeHash, connected.
- `match`: id, number, strategists[], used[], streak, winnerId.
- `round`: id, kind (`VOTE`/`NUMERIC`), purpose (`TIEBREAK`/`FINAL`/`NIGHT`), strategistId, auto, offers[], questionId, contenders[], grace, result, before.
- `deadlineAt`, `paused { from, remainingMs, reason }`, `audit[]`.

## Transiciones

```text
LOBBY → SELECTING → VOTING → COUNTING → CLOSED → REVEAL_COUNTS → REVEAL_RESULT
REVEAL_RESULT → SELECTING | NUMERIC | MATCH_END | NIGHT_END
NUMERIC → COUNTING → (NUMERIC con segunda oportunidad) | CLOSED → REVEAL_RESULT
MATCH_END → LOBBY | NUMERIC (duelo de la noche) | NIGHT_END;  NIGHT_END → LOBBY
fase activa ⇄ PAUSED
```

El resultado queda fijado en `COUNTING → CLOSED`. Vidas y puntos se aplican solo en la
transición a `REVEAL_RESULT`, junto con `RESULT#<roundId>`, en una transacción.

## Privacidad

`publicView` construye el evento con una lista explícita de campos. Nunca incluye: offers,
codeHash, device, hostSecretHash, votos, estimaciones previas al cierre ni la respuesta correcta.

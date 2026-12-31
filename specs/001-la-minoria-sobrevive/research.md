# Research

## Lenguaje
- **Decision**: JavaScript (ESM) en frontend, Lambda y CDK.
- **Rationale**: el proyecto es JavaScript y el encargo pide seguir al proyecto. La constitución exige planificar TypeScript, no lo impone.
- **Alternatives**: migrar a TypeScript; queda como posible mejora sin impacto funcional.

## Integración Amplify y CDK
- **Decision**: una sola app CDK crea backend y app de Amplify Hosting; el cliente usa la librería `aws-amplify` configurada con salidas del stack.
- **Rationale**: no existía backend Amplify; una sola herramienta y un solo stack por ambiente.
- **Alternatives**: Amplify Gen 2 (`ampx`), que añade otra capa sobre el mismo CDK.

## Publicación en tiempo real
- **Decision**: la Lambda confirma en DynamoDB y luego invoca la mutación interna `publishRoomEvent` firmada con su rol IAM. La suscripción solo se enlaza a esa mutación.
- **Rationale**: escribir en DynamoDB no dispara suscripciones; los invitados no tienen permiso IAM sobre esa mutación, así que no pueden falsificar eventos ni recortar campos.
- **Alternatives**: suscribirse a las mutaciones del cliente (el emisor decide qué campos llegan); DynamoDB Streams (más piezas).
- **Falla de publicación**: el estado ya está guardado; los clientes lo recuperan al vencer el plazo, al reconectar o en el latido.

## Almacenamiento
- **Decision**: tabla única. Un ítem `STATE` por sala con versión, y un ítem por acción privada.
- **Rationale**: un estado de 20 jugadores ocupa pocos KB; una sola escritura condicional hace atómicas vidas, puntos y fase.
- **Alternatives**: una tabla por entidad, con transacciones de más de 20 ítems.

## Votos concurrentes
- **Decision**: `TransactWriteItems` = `ConditionCheck` del estado (fase, turno, plazo) + `Put` del voto, con reintento y espera aleatoria ante `TransactionConflict`.
- **Rationale**: garantiza que ningún voto entra tras el cierre; 20 votos a la vez pueden chocar en el mismo ítem.

## Cierre sin servidor permanente
- **Decision**: cualquier miembro solicita `tick` al vencer el plazo; el servidor valida. Dos fases: `COUNTING` cierra, después se cuentan los votos.
- **Alternatives**: EventBridge Scheduler/Step Functions; innecesario mientras haya un cliente abierto, y el siguiente que entra reconcilia.

## Identidad
- **Decision**: identidad de Cognito Identity Pool por dispositivo; vínculo perfil-dispositivo en el servidor. Códigos privados guardados solo como hash.

## Desarrollo local
- **Decision**: el mismo servicio se ejecuta con almacén en memoria dentro del servidor de Vite (HTTP + SSE).
- **Rationale**: permite jugar y probar sin AWS usando exactamente las mismas reglas.

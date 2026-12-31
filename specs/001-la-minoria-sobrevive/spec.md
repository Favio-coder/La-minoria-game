# Feature Specification: La Minoría: Sobrevive (Edición Año Nuevo 2027)

**Feature Branch**: `001-la-minoria-sobrevive` (el directorio no es un repositorio git)
**Created**: 2026-12-31
**Status**: Accepted
**Input**: Juego web multijugador para 5 a 20 familiares. Fuente de reglas:
`src/spec/LA_MINORIA_SOBREVIVE_REGLAS_AWS.md`.

## User Scenarios & Testing

### User Story 1 - Jugar una partida completa (Priority: P1)

Un anfitrión crea una sala, los familiares entran desde su celular, votan A o B por
turnos y la minoría cae hasta que queda un campeón.

**Why this priority**: es el juego; sin esto no hay producto.

**Independent Test**: cinco navegadores juegan desde la creación de sala hasta el podio.

**Acceptance Scenarios**:

1. **Given** 5 votos repartidos 3/2, **When** cierra el turno, **Then** caen exactamente los 2 de la minoría.
2. **Given** un empate 2/2 o unanimidad, **When** se revela, **Then** nadie cae y sigue otra pregunta.
3. **Given** dos turnos válidos seguidos sin bajas, **When** se continúa, **Then** hay desempate numérico y cae el más lejano.
4. **Given** dos vivos, **When** se continúa, **Then** hay duelo final y gana el más cercano.
5. **Given** la votación abierta, **When** un jugador cambia su voto, **Then** cuenta el último confirmado antes del cierre.
6. **Given** la votación cerrada, **When** llega un voto, **Then** se rechaza.

### User Story 2 - Sala de espera y control del anfitrión (Priority: P1)

El anfitrión comparte código y QR, registra participantes, inicia, pausa, reanuda,
continúa la revelación, anula turnos con motivo y finaliza la noche.

**Why this priority**: sin sala ni control no se puede empezar ni sostener una partida.

**Independent Test**: crear sala, agregar 5 perfiles, editar, retirar e iniciar.

**Acceptance Scenarios**:

1. **Given** un nombre ya usado (sin distinguir mayúsculas ni tildes), **When** alguien lo elige, **Then** se rechaza.
2. **Given** un invitado sin rol de anfitrión, **When** intenta iniciar o pausar, **Then** se rechaza.
3. **Given** una pausa, **When** se reanuda, **Then** se conserva la fase y el tiempo restante.

### User Story 3 - Puntos, partidas y campeón de la noche (Priority: P2)

Los puntos se acumulan durante tres partidas y se corona a un campeón de la noche.

**Why this priority**: da continuidad a la reunión, pero una partida suelta ya es jugable.

**Independent Test**: simular tres partidas y comprobar totales y duelo por empate.

**Acceptance Scenarios**:

1. **Given** 20 jugadores, 13/7 y estratega superviviente, **Then** el estratega suma 45 y los demás supervivientes 10.
2. **Given** dos cierres simultáneos, **Then** los puntos se aplican una vez.
3. **Given** empate en el primer puesto de la noche, **Then** hay un duelo numérico entre los empatados.

### User Story 4 - Celular compartido y reconexión (Priority: P2)

Un familiar vincula con un código privado el perfil de un abuelo y vota por él desde
el mismo celular. Quien pierde la conexión recupera perfil, estado y voto.

**Why this priority**: incluye a quienes no tienen teléfono.

**Independent Test**: un dispositivo con dos perfiles vota distinto con cada uno.

**Acceptance Scenarios**:

1. **Given** dos perfiles vinculados, **When** votan, **Then** cada voto, vida y puntaje es independiente.
2. **Given** un perfil no vinculado, **When** el dispositivo intenta votar por él, **Then** se rechaza.
3. **Given** un voto confirmado, **When** se recarga la página, **Then** reaparece el voto.

### User Story 5 - Modo fantasma y tablero (Priority: P3)

Los eliminados predicen qué opción sobrevivirá; una TV opcional muestra lo público.

**Why this priority**: mantiene entretenidos a los eliminados, no es esencial.

**Independent Test**: un eliminado acierta y suma 5 puntos en la tabla de fantasmas.

**Acceptance Scenarios**:

1. **Given** un eliminado, **When** acierta la predicción, **Then** suma 5 puntos de espectador y ninguno de competición.
2. **Given** el tablero abierto, **When** la votación está en curso, **Then** no recibe conteos ni votos.

### Edge Cases

- Menos de dos votos: turno inválido, sin puntos, pausa por conectividad. No altera el contador de turnos sin bajas.
- Falta un voto con dos o más votos válidos: cae por inactividad, informado por separado, sin bono para el estratega.
- Empate con una baja por inactividad: es ronda resuelta, reinicia el contador y los vivos reciben +10.
- Falta una respuesta numérica: una única segunda oportunidad de 15 s; si persiste, pierde por inactividad.
- Nadie responde el duelo, o menos de dos en un desempate de tres o más: se pausa y se repite.
- Una partida de solo inactivos queda en pausa; el anfitrión puede finalizar la noche.
- Todos los clientes se desconectan: el primero que vuelve reconcilia el turno vencido.

## Requirements

### Functional Requirements

- **FR-001**: El sistema MUST admitir de 5 a 20 competidores por sala con nombre único y avatar.
- **FR-002**: El sistema MUST ejecutar las fases y tiempos: 20 s de selección, 15 s de voto, 3 s de suspenso.
- **FR-003**: El sistema MUST elegir al estratega al azar entre vivos, priorizando a quienes no lo fueron en la partida.
- **FR-004**: Las cuatro ofertas MUST ser visibles solo para el estratega; si no elige, el servidor escoge una sin bono.
- **FR-005**: El sistema MUST aplicar minoría, empate, unanimidad, inactividad, desempate y duelo como en las reglas.
- **FR-006**: El sistema MUST aplicar cada resultado y sus puntos exactamente una vez.
- **FR-007**: El sistema MUST rechazar votos fuera de fase o plazo, de eliminados o de perfiles no vinculados.
- **FR-008**: El sistema MUST ocultar votos, conteos, ofertas y respuestas a toda persona no autorizada, incluido el anfitrión.
- **FR-009**: El anfitrión MUST poder iniciar, pausar, reanudar, continuar, anular con motivo, abrir nueva partida y finalizar la noche.
- **FR-010**: Los perfiles creados por el anfitrión MUST vincularse mediante un código privado que se invalida al usarse.
- **FR-011**: Un dispositivo MUST poder tener varios perfiles con voto, vida y puntos propios.
- **FR-012**: Los eliminados MUST poder predecir A o B antes del cierre, con clasificación separada.
- **FR-013**: El sistema MUST acumular puntos entre partidas y coronar al campeón de la noche tras tres.
- **FR-014**: El anfitrión MUST poder habilitar y deshabilitar categorías; no se repiten preguntas en una partida.
- **FR-015**: Cada participante MUST aceptar antes de jugar que se muestre su nombre al caer (permite deducir su voto).
- **FR-016**: La interfaz MUST ser mobile first, en español, legible, sin depender solo del color y con sonidos desactivables.
- **FR-017**: El sistema MUST limitar los intentos de crear salas, ingresar y usar códigos privados.
- **FR-018**: El tablero MUST ser opcional y mostrar solo información pública.

### Key Entities

- **Sala**: código, anfitrión, configuración, fase, versión.
- **Perfil**: nombre, avatar, estado, puntos de noche, puntos de espectador, dispositivo vinculado.
- **Partida / Turno**: estratega, pregunta, plazo, resultado.
- **Acción privada**: voto, predicción o estimación; una por turno y perfil.
- **Resultado**: conteos, bajas, puntos otorgados; inmutable salvo anulación auditada.

## Success Criteria

- **SC-001**: Un grupo de 5 completa una partida desde crear la sala hasta el podio sin ayuda técnica.
- **SC-002**: 20 votos simultáneos se registran sin pérdidas ni duplicados.
- **SC-003**: Diez cierres simultáneos del mismo turno producen un solo resultado.
- **SC-004**: Ningún mensaje previo a la revelación contiene votos, conteos, ofertas ni respuestas.
- **SC-005**: La votación cabe sin desplazamiento horizontal en un celular de 320 px de ancho.

## Assumptions

- Tras empate o unanimidad se elige un nuevo estratega (reglas §3.5, paso 5).
- Una predicción acierta cuando coincide con la opción más votada; en empate nadie puntúa.
- La predicción se puede cambiar hasta el cierre, igual que el voto; se guarda una.
- El duelo final y el de la noche revelan las estimaciones; el desempate de varios solo la respuesta y quién cae.
- Eventos opcionales (ronda doble, poder del estratega) e historial individual de votos: fuera de esta versión.
- Quien llega tarde observa y compite en la siguiente partida.

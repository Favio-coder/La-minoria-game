# Tasks: La Minoría: Sobrevive

**Input**: spec.md, plan.md, research.md, data-model.md, contracts/

## Phase 1: Setup

- [x] T001 Dependencias, lint y Vitest en `package.json`, `eslint.config.js`, `vitest.config.js`
- [x] T002 Backend local integrado en `vite.config.js` y `backend/local/server.js`

## Phase 2: Foundational

- [x] T003 Reglas puras en `backend/src/game/rules.js` con `tests/unit/rules.test.js`
- [x] T004 [P] Banco de 104 dilemas y 36 numéricas en `backend/src/questions/`
- [x] T005 Motor y vista pública en `backend/src/game/engine.js` y `view.js`
- [x] T006 Servicio, permisos y límites en `backend/src/service.js`
- [x] T007 [P] Almacenes en `backend/src/store/`

## Phase 3: User Story 1 - Partida completa (P1)

- [x] T008 [US1] Pruebas de votación, desempate y duelo en `tests/integration/game.test.js`
- [x] T009 [US1] Fases en `src/components/stage/`
- [x] T010 [US1] Conexión en vivo en `src/hooks/useRoom.js`

## Phase 4: User Story 2 - Sala y anfitrión (P1)

- [x] T011 [US2] Inicio, ingreso y espera en `src/pages/`
- [x] T012 [US2] Panel, participantes y ajustes en `src/pages/HostView.jsx`

## Phase 5: User Story 3 - Puntos y noche (P2)

- [x] T013 [US3] Clasificación, podio y duelo de la noche

## Phase 6: User Story 4 - Celular compartido y reconexión (P2)

- [x] T014 [US4] Códigos privados y selector de perfil
- [x] T015 [US4] Pruebas de autorización y reconexión en `tests/integration/security.test.js`

## Phase 7: User Story 5 - Fantasmas y tablero (P3)

- [x] T016 [US5] Predicciones y tablero en `src/pages/BoardView.jsx`

## Phase 8: AWS

- [x] T017 Esquema, resolutores, Lambda y publicador en `backend/`
- [x] T018 Stack CDK en `infrastructure/` y pruebas de permisos
- [x] T019 Transacciones y 20 jugadores contra DynamoDB Local
- [ ] T020 `cdk bootstrap` y despliegue del ambiente dev (pospuesto por el responsable, 2026-12-31)
- [ ] T021 Verificar en AWS suscripciones, identidad de invitado, IP de origen en los límites y rutas SPA

## Phase 9: Cierre

- [x] T022 Recorrido completo en `tests/e2e/full-game.spec.js`
- [x] T023 README y `docs/`
- [ ] T024 Ensayo con teléfonos reales antes de la reunión (constitución, principio V)

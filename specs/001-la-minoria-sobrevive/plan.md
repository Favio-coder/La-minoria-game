# Implementation Plan: La Minoría: Sobrevive

**Branch**: `001-la-minoria-sobrevive` | **Date**: 2026-12-31 | **Spec**: [spec.md](./spec.md)

## Summary

Motor de reglas puro y servicio de transiciones independiente de AWS, con dos adaptadores:
DynamoDB/AppSync para el despliegue y memoria/SSE para desarrollo. React dibuja el estado
público confirmado por el servidor.

## Technical Context

**Language/Version**: JavaScript ESM, Node 22 en Lambda, React 19
**Primary Dependencies**: Vite, React Router, aws-amplify, AWS CDK, AWS SDK v3
**Storage**: DynamoDB (tabla única, bajo demanda)
**Testing**: Vitest, Playwright, DynamoDB Local
**Target Platform**: navegadores móviles; AWS serverless
**Project Type**: aplicación web con backend
**Performance Goals**: 20 votos simultáneos aceptados dentro del plazo
**Constraints**: sin sondeo por segundo; sin EC2; autoridad del servidor
**Scale/Scope**: una reunión, 20 jugadores, anfitrión y tablero

## Constitution Check

| Principio | Cumplimiento |
|---|---|
| I. Reglas verificables | `backend/src/game/rules.js` puro con pruebas por caso |
| II. Privacidad | `publicView` con lista de campos; consentimiento al entrar; pruebas de fuga |
| III. Autoridad del servidor | versión, transacciones, dos fases de cierre, anulación auditada |
| IV. Accesibilidad | botones grandes, texto e icono además de color, perfiles con código |
| V. Calidad y operación | alarmas, logs sin datos, prueba de 20 clientes. **Pendiente**: ensayo con teléfonos reales |

Sin violaciones. La constitución 1.0.0 no necesita cambios: TypeScript figura allí como
objetivo por planificar y esta versión mantiene JavaScript (ver research.md).

## Project Structure

```text
src/            components, pages, hooks, services, game, styles, assets
backend/        schema.graphql, resolvers/, local/, src/{game,questions,store}
infrastructure/ bin/, lib/
scripts/        despliegue de hosting
tests/          unit, integration, e2e
docs/           arquitectura, despliegue y costos
```

**Structure Decision**: un solo paquete npm; el frontend no importa nada de `backend/`, lo
que impide que las respuestas correctas terminen en el bundle (se comprueba tras el build).

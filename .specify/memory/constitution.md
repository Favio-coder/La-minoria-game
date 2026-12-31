<!--
Sync Impact Report
Version: plantilla inicial → 1.0.0
Principios añadidos: reglas verificables, privacidad, autoridad del servidor,
accesibilidad y operación responsable.
Secciones añadidas: restricciones técnicas y flujo de desarrollo.
Secciones eliminadas: ninguna. Seguimientos: ninguno.
-->
# Constitución de La Minoría: Sobrevive

## Core Principles

### I. Reglas explícitas y verificables
Las funcionalidades de juego deben respetar las reglas y casos especiales de
`src/spec/LA_MINORIA_SOBREVIVE_REGLAS_AWS.md`. Cada cambio de reglas debe
especificar sus resultados y contar con pruebas; las ambigüedades deben
aclararse antes de implementar decisiones que cambien el juego.

### II. Privacidad por diseño
El servidor no debe enviar votos ajenos, conteos prematuros, ofertas privadas ni
respuestas numéricas a clientes no autorizados. La revelación de eliminados y
del historial debe respetar el consentimiento descrito en las reglas. Los logs
no deben contener votos secretos, respuestas correctas ni tokens.

### III. Autoridad y consistencia del servidor
El servidor valida identidad, permisos, fases y plazos; el cliente solo presenta
el estado confirmado. Los cierres y la aplicación de resultados y puntos deben
ser idempotentes y protegerse frente a transiciones concurrentes. Las
anulaciones deben registrar el turno y el motivo sin editar votos cerrados.

### IV. Participación accesible
El juego debe funcionar en navegadores móviles sin instalación, con controles
grandes, texto legible y confirmaciones claras, sin depender solo del color o
del audio. Los perfiles en dispositivos compartidos requieren vinculación
autorizada y conservan votos y puntos independientes.

### V. Calidad y operación responsable
Las reglas, permisos, privacidad, reconexión y concurrencia deben verificarse con
pruebas apropiadas antes de usar el juego en una reunión. La operación debe
contemplar observabilidad, mínimo privilegio, control de costos y una prueba
con 20 sesiones y dispositivos reales.

## Restricciones técnicas

- La arquitectura objetivo propuesta es React, TypeScript y Vite con Amplify
  Hosting, Cognito Identity Pools, AppSync, Lambda, DynamoDB y AWS CDK.
  El proyecto existente utiliza JavaScript; la adopción de TypeScript debe
  planificarse, no suponerse ya completada.
- Mantener separados los entornos de desarrollo y del evento. Las alertas de
  presupuesto no son límites automáticos de gasto.
- Las suscripciones deben comprobar pertenencia a la sala y publicar solo datos
  autorizados; el código público de sala no concede permisos de anfitrión.
- Los eventos opcionales pueden permanecer desactivados en la primera versión.

## Flujo de desarrollo

- Usar el documento de reglas como fuente funcional y técnica inicial; conservar
  sus criterios de aceptación y registrar cambios o decisiones pendientes.
- Para cada funcionalidad, elaborar especificación, plan y tareas con Spec Kit,
  y comprobar las reglas de esta constitución durante la revisión.
- Priorizar reglas y pruebas de comportamiento, seguridad y consistencia antes
  de integrar animaciones o eventos opcionales.
- No considerar desplegada ni validada la arquitectura AWS hasta implementarla y
  comprobarla en el entorno elegido.

## Governance

Esta constitución guía las especificaciones, planes, tareas y revisiones del
proyecto. Una modificación debe documentar su motivo, impacto y cambios
necesarios en las especificaciones y ser aprobada por el responsable del
proyecto. La versión sigue SemVer: cambios incompatibles incrementan MAJOR;
nuevos principios o ampliaciones materiales, MINOR; aclaraciones, PATCH.
Ante conflictos con las reglas, detenerse y acordar una actualización explícita.

**Version**: 1.0.0 | **Ratified**: 2026-12-31 | **Last Amended**: 2026-12-31

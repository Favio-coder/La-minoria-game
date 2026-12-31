# La Minoría: Sobrevive

Juego web multijugador para 5 a 20 personas, Edición Familiar de Año Nuevo 2027. Cada quien
vota A o B desde su celular; la minoría cae y gana el último con vida.

## Jugar en casa sin AWS

```bash
npm install
npm run dev
```

Abre la dirección `Network` que imprime Vite (por ejemplo `http://192.168.1.20:5173`), crea la
sala y comparte el QR. Todos deben estar en la misma red wifi. Entra por esa dirección y no por
`localhost`, porque el QR usa la dirección con la que abriste la página. Las salas viven en la
memoria del proceso: si lo detienes o reinicias, se pierden. No edites el código durante la partida,
porque algunos cambios reinician el servidor.

## Cómo se juega

1. Un estratega elige una de cuatro preguntas (20 s).
2. Todos votan en secreto (15 s). Se puede cambiar el voto hasta el cierre.
3. Quienes votaron con la minoría caen. Quien no vota también.
4. Con dos vivos hay duelo numérico: gana el más cercano.
5. Tras tres partidas gana la noche quien tenga más puntos.

Una persona sin celular juega con ayuda: el anfitrión crea su perfil en **Agregar participante** y
da el código privado a un familiar, que lo ingresa en **Unirse a sala → Tengo un código privado**.

| Ruta | Uso |
|---|---|
| `/` | crear sala o unirse |
| `/join/CODIGO` | ingreso (destino del QR) |
| `/room/CODIGO`, `/play/CODIGO` | espera y juego |
| `/host/CODIGO` | panel del anfitrión |
| `/board/CODIGO` | tablero opcional para TV, solo datos públicos |

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | desarrollo con backend local en memoria |
| `npm run check` | lint, pruebas, build y revisión de que el bundle no lleve respuestas |
| `npm run test:e2e` | partida completa en navegadores (`npx playwright install chromium` la primera vez) |
| `npm run test:dynamo` | transacciones contra DynamoDB Local (requiere Docker) |
| `npm run test:load -- URL` | 20 dispositivos simultáneos contra un `npm run dev` abierto |
| `npm run synth`, `npm run diff:dev` | revisar infraestructura sin desplegar |
| `npm run deploy:dev` | desplegar backend y sitio en AWS |
| `npm run dev:aws` | interfaz local conectada al backend desplegado |

## Desplegar en AWS

Todavía no se ha desplegado. Requisitos, permisos, costos, cuotas y eliminación:
[docs/despliegue.md](docs/despliegue.md).

```bash
aws sts get-caller-identity                      # confirma la cuenta
npx cdk bootstrap                                # una vez por cuenta y región
npm run diff:dev
npm run deploy:dev                               # imprime la URL al terminar
```

## Estructura

```text
src/             interfaz React: pages, components, hooks, services, game, styles, assets
backend/         reglas puras, motor, servicio, almacenes, esquema GraphQL y resolutores
infrastructure/  stack CDK
scripts/         despliegue y verificaciones
tests/           unit, integration, e2e
specs/           artefactos de Spec Kit
docs/            arquitectura y despliegue
```

Diseño técnico: [docs/arquitectura.md](docs/arquitectura.md). Reglas:
[src/spec/LA_MINORIA_SOBREVIVE_REGLAS_AWS.md](src/spec/LA_MINORIA_SOBREVIVE_REGLAS_AWS.md).

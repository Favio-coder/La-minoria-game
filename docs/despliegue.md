# Despliegue en AWS

Estado: preparado y sintetizado, sin desplegar.

## Antes de empezar

1. `aws sts get-caller-identity` debe mostrar la cuenta correcta. Para usar otra:
   `export AWS_PROFILE=nombre-del-perfil`.
2. `npx cdk bootstrap` una vez por cuenta y región. Crea un bucket S3, un repositorio ECR y roles
   IAM de despliegue; el rol de ejecución usa `AdministratorAccess` por defecto.
3. `npm run diff:dev` muestra los recursos. Todos son nuevos y pertenecen al stack `LaMinoria-dev`.

El usuario necesita asumir los roles de CDK y permisos `amplify:CreateDeployment`,
`amplify:StartDeployment` y `amplify:GetJob` para publicar el sitio.

## Cuota de Lambda

Las cuentas nuevas pueden tener solo 10 ejecuciones simultáneas. El cliente reintenta, pero para 20
jugadores conviene pedir el aumento (sin costo; AWS puede tardar en aprobarlo):

```bash
aws lambda get-account-settings --query AccountLimit.ConcurrentExecutions
aws service-quotas request-service-quota-increase --service-code lambda --quota-code L-B99A9384 --desired-value 1000
```

## Desplegar

```bash
npm run deploy:dev
BUDGET_EMAIL=correo@ejemplo.com npm run deploy:dev   # añade alerta de presupuesto de 5 USD
```

El script despliega el stack, genera `.env.dev`, compila, sube el sitio y espera la confirmación de
Amplify. Para el ambiente del evento: `CONFIRM_PROD=si node scripts/deploy.mjs prod`.

Variables que genera, todas públicas: `VITE_AWS_REGION`, `VITE_APPSYNC_URL`, `VITE_IDENTITY_POOL_ID`.
Para compilar desde Git, conecta el repositorio en Amplify, define esas variables y usa `amplify.yml`.

## Recursos y costo estimado

| Servicio | Uso |
|---|---|
| AppSync | API y suscripciones |
| Lambda | reglas (ARM, 512 MB) y una función auxiliar de retención de logs |
| DynamoDB | tabla bajo demanda, los datos vencen a las 48 h |
| Cognito Identity Pools | identidad de invitados, sin costo |
| Amplify Hosting | sitio estático |
| CloudWatch | logs de 14 días y 3 alarmas |
| IAM, S3 y ECR (bootstrap) | permisos y archivos de despliegue |

Una noche de 3 horas con 22 dispositivos genera decenas de miles de operaciones. La estimación es
de menos de 1 USD al mes con ese uso; no incluye abuso ni otros recursos de la cuenta. Confírmalo en
la calculadora de precios de AWS. La alerta de presupuesto avisa, no detiene el gasto.

## Comprobar después de desplegar

1. Abre la URL y recarga una ruta interna, por ejemplo `/join/ABC234`.
2. Juega una partida con cinco dispositivos, incluyendo pausa y reconexión.
3. En DynamoDB, confirma que los ítems `RATE#...#ip#` llevan direcciones IP y no `unknown`. Si dicen
   `unknown`, todos comparten el mismo límite de intentos.
4. Revisa las alarmas `GameErrors`, `GameThrottles` y `GameLatency` en CloudWatch.

## Eliminar

`npx cdk destroy LaMinoria-dev` borra el stack y sus salas. No afecta al resto de la cuenta.

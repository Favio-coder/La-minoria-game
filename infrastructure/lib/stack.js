import { fileURLToPath } from 'node:url'
import { CfnOutput, Duration, RemovalPolicy, Stack } from 'aws-cdk-lib'
import * as amplify from 'aws-cdk-lib/aws-amplify'
import * as appsync from 'aws-cdk-lib/aws-appsync'
import * as budgets from 'aws-cdk-lib/aws-budgets'
import * as cloudwatch from 'aws-cdk-lib/aws-cloudwatch'
import * as cognito from 'aws-cdk-lib/aws-cognito'
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb'
import * as iam from 'aws-cdk-lib/aws-iam'
import * as lambda from 'aws-cdk-lib/aws-lambda'
import { NodejsFunction } from 'aws-cdk-lib/aws-lambda-nodejs'
import * as logs from 'aws-cdk-lib/aws-logs'

const root = (path) => fileURLToPath(new URL(`../../${path}`, import.meta.url))

// Únicas operaciones disponibles para invitados. publishRoomEvent queda fuera a propósito.
export const GUEST_FIELDS = {
  Query: ['getRoomState'],
  Mutation: [
    'createRoom', 'joinRoom', 'watchRoom', 'claimProfile', 'recoverHost', 'addProfile', 'resetProfileCode',
    'updateProfile', 'setReady', 'removePlayer', 'updateConfig', 'startMatch', 'pause', 'resume', 'advance',
    'voidRound', 'nextMatch', 'endNight', 'selectQuestion', 'castVote', 'castPrediction', 'submitEstimate',
    'tick', 'heartbeat',
  ],
  Subscription: ['onRoomEvent'],
}

// Rutas sin extensión van a index.html para que React Router las resuelva.
const SPA_SOURCE = '</^[^.]+$|\\.(?!(css|gif|ico|jpg|js|png|txt|svg|woff|woff2|ttf|map|json|webp)$)([^.]+$)/>'

export class LaMinoriaStack extends Stack {
  constructor(scope, id, { stage, budgetEmail, ...props }) {
    super(scope, id, props)
    const name = `la-minoria-${stage}`

    // ---------- Datos ----------
    const table = new dynamodb.Table(this, 'Table', {
      partitionKey: { name: 'pk', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'sk', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      timeToLiveAttribute: 'ttl',
      // Son salas temporales de 48 h; no hay datos que conservar al eliminar el stack.
      removalPolicy: RemovalPolicy.DESTROY,
    })

    // ---------- API ----------
    const api = new appsync.GraphqlApi(this, 'Api', {
      name,
      definition: appsync.Definition.fromFile(root('backend/schema.graphql')),
      authorizationConfig: { defaultAuthorization: { authorizationType: appsync.AuthorizationType.IAM } },
      logConfig: {
        fieldLogLevel: appsync.FieldLogLevel.ERROR,
        excludeVerboseContent: true,
        retention: logs.RetentionDays.TWO_WEEKS,
      },
      introspectionConfig: appsync.IntrospectionConfig.DISABLED,
      queryDepthLimit: 3,
    })

    const logGroup = new logs.LogGroup(this, 'GameLogs', {
      retention: logs.RetentionDays.TWO_WEEKS,
      removalPolicy: RemovalPolicy.DESTROY,
    })
    const game = new NodejsFunction(this, 'Game', {
      entry: root('backend/src/handler.js'),
      depsLockFilePath: root('package-lock.json'),
      projectRoot: root('.'),
      runtime: lambda.Runtime.NODEJS_22_X,
      architecture: lambda.Architecture.ARM_64,
      memorySize: 512,
      timeout: Duration.seconds(15),
      logGroup,
      environment: { TABLE_NAME: table.tableName, APPSYNC_URL: api.graphqlUrl },
      bundling: { minify: true, externalModules: [], format: 'esm', target: 'node22', mainFields: ['module', 'main'],
        banner: "import { createRequire } from 'node:module';const require = createRequire(import.meta.url);" },
    })
    game.addToRolePolicy(new iam.PolicyStatement({
      actions: ['dynamodb:GetItem', 'dynamodb:PutItem', 'dynamodb:UpdateItem', 'dynamodb:Query', 'dynamodb:ConditionCheckItem'],
      resources: [table.tableArn],
    }))
    game.addToRolePolicy(new iam.PolicyStatement({
      actions: ['appsync:GraphQL'],
      resources: [`${api.arn}/types/Mutation/fields/publishRoomEvent`],
    }))

    const runtime = appsync.FunctionRuntime.JS_1_0_0
    const gameSource = api.addLambdaDataSource('GameSource', game)
    const gameCode = appsync.Code.fromAsset(root('backend/resolvers/lambda.js'))
    for (const [typeName, fields] of Object.entries(GUEST_FIELDS)) {
      for (const fieldName of fields) {
        gameSource.createResolver(`${typeName}${fieldName}`, { typeName, fieldName, runtime, code: gameCode })
      }
    }
    api.addNoneDataSource('PublishSource').createResolver('publishRoomEvent', {
      typeName: 'Mutation', fieldName: 'publishRoomEvent', runtime,
      code: appsync.Code.fromAsset(root('backend/resolvers/publish.js')),
    })

    // ---------- Identidad de invitados ----------
    const pool = new cognito.CfnIdentityPool(this, 'Guests', {
      identityPoolName: name,
      allowUnauthenticatedIdentities: true,
      allowClassicFlow: false,
    })
    const guestRole = new iam.Role(this, 'GuestRole', {
      description: 'Invitados: solo operaciones GraphQL del juego',
      assumedBy: new iam.FederatedPrincipal('cognito-identity.amazonaws.com', {
        StringEquals: { 'cognito-identity.amazonaws.com:aud': pool.ref },
        'ForAnyValue:StringLike': { 'cognito-identity.amazonaws.com:amr': 'unauthenticated' },
      }, 'sts:AssumeRoleWithWebIdentity'),
      inlinePolicies: {
        Game: new iam.PolicyDocument({
          statements: [new iam.PolicyStatement({
            actions: ['appsync:GraphQL'],
            resources: Object.entries(GUEST_FIELDS).flatMap(([type, fields]) =>
              fields.map((field) => `${api.arn}/types/${type}/fields/${field}`)),
          })],
        }),
      },
    })
    new cognito.CfnIdentityPoolRoleAttachment(this, 'GuestRoles', {
      identityPoolId: pool.ref,
      roles: { unauthenticated: guestRole.roleArn },
    })

    // ---------- Hosting ----------
    const csp = [
      "default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data:", "font-src 'self' data:",
      `connect-src 'self' https://cognito-identity.${this.region}.amazonaws.com https://*.appsync-api.${this.region}.amazonaws.com wss://*.appsync-realtime-api.${this.region}.amazonaws.com`,
      "frame-ancestors 'none'", "base-uri 'none'", "form-action 'self'",
    ].join('; ')
    const site = new amplify.CfnApp(this, 'Site', {
      name,
      platform: 'WEB',
      customRules: [{ source: SPA_SOURCE, target: '/index.html', status: '200' }],
      customHeaders: [
        'customHeaders:',
        "  - pattern: '**/*'",
        '    headers:',
        ...[['Content-Security-Policy', csp], ['X-Content-Type-Options', 'nosniff'], ['Referrer-Policy', 'no-referrer'],
          ['Strict-Transport-Security', 'max-age=31536000']]
          .flatMap(([key, value]) => [`      - key: '${key}'`, `        value: "${value}"`]),
      ].join('\n'),
    })
    const branch = new amplify.CfnBranch(this, 'SiteBranch', {
      appId: site.attrAppId,
      branchName: stage,
      stage: stage === 'prod' ? 'PRODUCTION' : 'DEVELOPMENT',
      enableAutoBuild: false,
    })

    // ---------- Operación ----------
    const alarm = (alarmId, metric, threshold, alarmDescription) => new cloudwatch.Alarm(this, alarmId, {
      metric, threshold, alarmDescription, evaluationPeriods: 1,
      treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
      comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
    })
    const period = Duration.minutes(1)
    alarm('GameErrors', game.metricErrors({ period }), 3, 'Errores no controlados en la Lambda del juego')
    alarm('GameThrottles', game.metricThrottles({ period }), 1, 'La Lambda alcanzó el límite de concurrencia')
    alarm('GameLatency', game.metricDuration({ period, statistic: 'p95' }), 2000, 'p95 de la Lambda por encima de 2 s')

    if (budgetEmail) {
      new budgets.CfnBudget(this, 'Budget', {
        budget: { budgetName: name, budgetType: 'COST', timeUnit: 'MONTHLY', budgetLimit: { amount: 5, unit: 'USD' } },
        notificationsWithSubscribers: [{
          notification: { notificationType: 'ACTUAL', comparisonOperator: 'GREATER_THAN', threshold: 80 },
          subscribers: [{ subscriptionType: 'EMAIL', address: budgetEmail }],
        }],
      })
    }

    const outputs = {
      Region: this.region,
      AppsyncUrl: api.graphqlUrl,
      IdentityPoolId: pool.ref,
      AmplifyAppId: site.attrAppId,
      AmplifyBranch: branch.branchName,
      SiteUrl: `https://${stage}.${site.attrDefaultDomain}`,
    }
    for (const [key, value] of Object.entries(outputs)) new CfnOutput(this, key, { value })
  }
}

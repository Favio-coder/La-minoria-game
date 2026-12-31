import { App, Tags } from 'aws-cdk-lib'
import { LaMinoriaStack } from '../lib/stack.js'

const app = new App()
const stage = app.node.tryGetContext('stage') ?? 'dev'
if (!/^[a-z][a-z0-9]{1,9}$/.test(stage)) throw new Error('stage debe tener de 2 a 10 letras minúsculas o números')

const stack = new LaMinoriaStack(app, `LaMinoria-${stage}`, {
  stage,
  budgetEmail: app.node.tryGetContext('budgetEmail'),
  env: { account: process.env.CDK_DEFAULT_ACCOUNT, region: process.env.CDK_DEFAULT_REGION },
  description: `La Minoría: Sobrevive (${stage})`,
})
Tags.of(stack).add('project', 'la-minoria')
Tags.of(stack).add('stage', stage)

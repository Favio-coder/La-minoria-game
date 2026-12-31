import { readFileSync } from 'node:fs'
import { App } from 'aws-cdk-lib'
import { Match, Template } from 'aws-cdk-lib/assertions'
import { buildSchema, parse, validate } from 'graphql'
import { expect, it } from 'vitest'
import { GUEST_FIELDS, LaMinoriaStack } from '../../infrastructure/lib/stack.js'
import { DOCUMENTS } from '../../src/services/graphqlDocuments.js'

const sdl = readFileSync(new URL('../../backend/schema.graphql', import.meta.url), 'utf8')
const schema = buildSchema(`scalar AWSJSON\ndirective @aws_subscribe(mutations: [String!]) on FIELD_DEFINITION\n${sdl}`)

it('los documentos del cliente son válidos contra el esquema', () => {
  for (const [name, text] of Object.entries(DOCUMENTS)) expect(validate(schema, parse(text)), name).toEqual([])
})

it('todo campo del esquema tiene cliente y permiso, salvo la publicación interna', () => {
  const fields = ['Query', 'Mutation', 'Subscription'].flatMap((t) => Object.keys(schema.getType(t).getFields()))
  expect(fields.filter((f) => !Object.values(GUEST_FIELDS).flat().includes(f))).toEqual(['publishRoomEvent'])
  expect(Object.keys(DOCUMENTS).sort()).toEqual(Object.values(GUEST_FIELDS).flat().sort())
})

it('los invitados no pueden publicar eventos ni tocar DynamoDB', () => {
  const app = new App({ context: { 'aws:cdk:bundling-stacks': [] } })
  const template = Template.fromStack(new LaMinoriaStack(app, 'Test', { stage: 'test' }))
  const [guest] = Object.values(template.findResources('AWS::IAM::Role', { Properties: { Policies: Match.anyValue() } }))
    .filter((r) => JSON.stringify(r).includes('cognito-identity'))
  const policy = JSON.stringify(guest.Properties.Policies)
  expect(policy).toContain('fields/castVote')
  expect(policy).not.toContain('publishRoomEvent')
  expect(policy).not.toContain('dynamodb')
  expect(policy).not.toContain('"*"')
})

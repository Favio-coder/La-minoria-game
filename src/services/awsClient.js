import { Amplify } from 'aws-amplify'
import { CONNECTION_STATE_CHANGE, ConnectionState, generateClient } from 'aws-amplify/api'
import { Hub } from 'aws-amplify/utils'
import { DOCUMENTS, pickArgs } from './graphqlDocuments.js'
import { ApiError, networkError } from './errors.js'

const { VITE_AWS_REGION, VITE_APPSYNC_URL, VITE_IDENTITY_POOL_ID } = import.meta.env

// Identificadores públicos: el acceso lo decide IAM y el servidor, no estos valores.
Amplify.configure({
  Auth: { Cognito: { identityPoolId: VITE_IDENTITY_POOL_ID, allowGuestAccess: true } },
  API: { GraphQL: { endpoint: VITE_APPSYNC_URL, region: VITE_AWS_REGION, defaultAuthMode: 'iam' } },
})
const client = generateClient()

const parse = (data) => {
  if (!data?.state) return data
  return { ...data, state: JSON.parse(data.state), ...(data.mine && { mine: JSON.parse(data.mine) }) }
}

export async function send(operation, args) {
  try {
    const variables = pickArgs(operation, args)
    if (variables.config) variables.config = JSON.stringify(variables.config)
    const { data } = await client.graphql({ query: DOCUMENTS[operation], variables })
    return parse(data[operation])
  } catch (error) {
    const first = error?.errors?.[0]
    // Los errores de regla traen un código propio; el resto (red, límites) se puede reintentar.
    if (first?.errorType && /^[A-Z_]+$/.test(first.errorType) && first.errorType !== 'INTERNAL') {
      throw new ApiError(first.errorType, first.message)
    }
    throw networkError()
  }
}

export function subscribe(roomId, { onEvent, onConnected }) {
  const stopHub = Hub.listen('api', ({ payload }) => {
    if (payload.event === CONNECTION_STATE_CHANGE && payload.data.connectionState === ConnectionState.Connected) onConnected()
  })
  let subscription
  let retry
  const open = () => {
    subscription = client.graphql({ query: DOCUMENTS.onRoomEvent, variables: { roomId } }).subscribe({
      next: ({ data }) => data.onRoomEvent && onEvent(parse(data.onRoomEvent)),
      error: () => {
        clearTimeout(retry)
        retry = setTimeout(open, 3000)
      },
    })
  }
  open()
  return () => {
    clearTimeout(retry)
    subscription?.unsubscribe()
    stopHub()
  }
}

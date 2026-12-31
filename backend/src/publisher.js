// Publica un evento mediante la mutación interna, firmada con el rol IAM de la Lambda.
import { SignatureV4 } from '@smithy/signature-v4'
import { Sha256 } from '@aws-crypto/sha256-js'

const query = `mutation Publish($roomId: ID!, $version: Int!, $serverNow: Float!, $state: AWSJSON!) {
  publishRoomEvent(roomId: $roomId, version: $version, serverNow: $serverNow, state: $state) {
    roomId version serverNow state
  }
}`

export function createPublisher({ url, region, env = process.env }) {
  const { hostname, pathname } = new URL(url)
  const signer = new SignatureV4({
    service: 'appsync',
    region,
    sha256: Sha256,
    credentials: async () => ({
      accessKeyId: env.AWS_ACCESS_KEY_ID,
      secretAccessKey: env.AWS_SECRET_ACCESS_KEY,
      sessionToken: env.AWS_SESSION_TOKEN,
    }),
  })

  async function send(event) {
    const body = JSON.stringify({ query, variables: { ...event, state: JSON.stringify(event.state) } })
    const signed = await signer.sign({
      method: 'POST', protocol: 'https:', hostname, path: pathname,
      headers: { host: hostname, 'content-type': 'application/json' }, body,
    })
    const response = await fetch(url, {
      method: 'POST', headers: signed.headers, body, signal: AbortSignal.timeout(3000),
    })
    const { errors } = await response.json()
    if (!response.ok || errors?.length) throw new Error(`publish failed: ${response.status} ${errors?.[0]?.errorType ?? ''}`)
  }

  return async (event) => {
    try {
      await send(event)
    } catch {
      await send(event)
    }
  }
}

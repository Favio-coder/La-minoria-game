// Resolutor único de AppSync: envía a la Lambda la operación y la identidad verificada por IAM.
import { util } from '@aws-appsync/utils'

export function request(ctx) {
  const identity = ctx.identity
  return {
    operation: 'Invoke',
    payload: {
      operation: ctx.info.fieldName,
      args: ctx.args,
      identity: identity ? identity.cognitoIdentityId : null,
      ip: identity && identity.sourceIp ? identity.sourceIp[0] : null,
    },
  }
}

export function response(ctx) {
  if (ctx.error) {
    const detail = `${ctx.error.type} ${ctx.error.message}`
    // La Lambda no llegó a ejecutarse: el cliente puede reintentar cualquier operación.
    if (detail.includes('TooManyRequests') || detail.includes('Rate Exceeded') || detail.includes('Throttl')) {
      util.error('Hay mucha actividad. Reintentando.', 'THROTTLED')
    }
    util.error('Ocurrió un problema. Intenta otra vez.', 'INTERNAL')
  }
  const result = ctx.result
  if (result && result.error) {
    util.error(result.error.message, result.error.code)
  }
  return result ? result.data : null
}

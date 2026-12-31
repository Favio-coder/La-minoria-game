// publishRoomEvent no toca datos: AppSync entrega sus argumentos a los suscriptores de la sala.
export function request() {
  return { payload: null }
}

export function response(ctx) {
  return ctx.args
}

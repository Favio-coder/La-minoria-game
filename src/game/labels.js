export const POINT_LABELS = {
  SURVIVE: 'Sobrevivir',
  STRATEGIST: 'Estratega vivo',
  ELIMINATIONS: 'Rivales caídos',
  WIN: 'Ganar la partida',
}

export const CATEGORY_LABELS = {
  comida: 'Comida',
  vida: 'Vida cotidiana',
  viajes: 'Viajes',
  dinero: 'Dinero imaginario',
  absurdo: 'Situaciones absurdas',
  gustos: 'Preferencias personales',
  recuerdos: 'Recuerdos',
  cultura: 'Cultura general',
}

export const PURPOSE_LABELS = {
  TIEBREAK: { title: 'Desempate', rule: 'Pierde quien quede más lejos de la respuesta.' },
  FINAL: { title: 'Duelo final', rule: 'Gana quien quede más cerca de la respuesta.' },
  NIGHT: { title: 'Duelo de la noche', rule: 'Gana quien quede más cerca de la respuesta.' },
}

export const formatNumber = (value) => new Intl.NumberFormat('es-PE', { maximumFractionDigits: 2 }).format(value)

/** Interpreta lo que escribe un adulto: "10 080", "10.080", "10,080" o "3,5". */
export function parseNumber(text) {
  const clean = text.trim().replace(/\s/g, '')
  if (/^-?\d{1,3}([.,]\d{3})+$/.test(clean)) return Number(clean.replace(/[.,]/g, ''))
  return /^-?\d+([.,]\d+)?$/.test(clean) ? Number(clean.replace(',', '.')) : NaN
}

export const formatSecret = (code) => code.replace(/(.{4})(?=.)/g, '$1-')

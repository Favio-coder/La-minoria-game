import { expect, it } from 'vitest'
import { CATEGORIES, DILEMMAS } from '../../backend/src/questions/dilemmas.js'
import { NUMERIC } from '../../backend/src/questions/numeric.js'

const unique = (list) => new Set(list).size === list.length

it('hay al menos 100 dilemas completos y sin repetir', () => {
  expect(DILEMMAS.length).toBeGreaterThanOrEqual(100)
  expect(unique(DILEMMAS.map((q) => q.id))).toBe(true)
  expect(unique(DILEMMAS.map((q) => `${q.optionA}|${q.optionB}`))).toBe(true)
  for (const q of DILEMMAS) {
    expect(q.text && q.optionA && q.optionB).toBeTruthy()
    expect(q.optionA).not.toBe(q.optionB)
  }
})
it('cada categoría tiene suficientes dilemas', () => {
  expect(CATEGORIES).toHaveLength(8)
  for (const c of CATEGORIES) expect(DILEMMAS.filter((q) => q.category === c.id).length).toBeGreaterThanOrEqual(12)
})
it('hay al menos 30 preguntas numéricas con respuesta entera', () => {
  expect(NUMERIC.length).toBeGreaterThanOrEqual(30)
  expect(unique(NUMERIC.map((q) => q.text))).toBe(true)
  for (const q of NUMERIC) expect(Number.isInteger(q.answer)).toBe(true)
})

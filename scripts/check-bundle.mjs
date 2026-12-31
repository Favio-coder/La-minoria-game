// Comprueba que el bundle publicado no contenga el banco del servidor ni sus respuestas.
import { readdirSync, readFileSync } from 'node:fs'
import { NUMERIC } from '../backend/src/questions/numeric.js'
import { DILEMMAS } from '../backend/src/questions/dilemmas.js'

const files = readdirSync('dist', { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile() && /\.(js|css|html|map)$/.test(f.name))
const content = files.map((f) => readFileSync(`${f.parentPath}/${f.name}`, 'utf8')).join('\n')
const leaked = [...NUMERIC, ...DILEMMAS].filter((q) => content.includes(q.optionA && q.text === '¿Qué prefieres?' ? q.optionA + '"' : q.text))
if (leaked.length) {
  console.error(`El bundle contiene ${leaked.length} preguntas del servidor.`)
  process.exit(1)
}
console.log(`Bundle correcto: ${files.length} archivos sin preguntas ni respuestas del servidor.`)

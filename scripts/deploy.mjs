// Despliega backend y sitio de un ambiente. Uso: node scripts/deploy.mjs [dev]
// `prod` exige CONFIRM_PROD=si para evitar despliegues accidentales.
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'

const stage = process.argv[2] ?? 'dev'
if (stage === 'prod' && process.env.CONFIRM_PROD !== 'si') {
  console.error('Producción requiere CONFIRM_PROD=si')
  process.exit(1)
}
const run = (command, args, options = {}) => execFileSync(command, args, { stdio: 'inherit', ...options })
const aws = (...args) => JSON.parse(execFileSync('aws', [...args, '--output', 'json'], { encoding: 'utf8' }))

const outputsFile = `cdk-outputs.${stage}.json`
run('npx', ['cdk', 'deploy', `LaMinoria-${stage}`, '-c', `stage=${stage}`, '--outputs-file', outputsFile,
  ...(process.env.BUDGET_EMAIL ? ['-c', `budgetEmail=${process.env.BUDGET_EMAIL}`] : []),
  ...(process.argv.includes('--yes') ? ['--require-approval', 'never'] : [])])
const out = JSON.parse(readFileSync(outputsFile, 'utf8'))[`LaMinoria-${stage}`]

writeFileSync(`.env.${stage}`, [
  '# Generado por scripts/deploy.mjs. Identificadores públicos, no secretos.',
  `VITE_AWS_REGION=${out.Region}`, `VITE_APPSYNC_URL=${out.AppsyncUrl}`, `VITE_IDENTITY_POOL_ID=${out.IdentityPoolId}`, '',
].join('\n'))
run('npx', ['vite', 'build', '--mode', stage])
run('node', ['scripts/check-bundle.mjs'])

const zip = `site-${stage}.zip`
if (existsSync(zip)) rmSync(zip)
run('zip', ['-qr', `../${zip}`, '.'], { cwd: 'dist' })
const target = ['--app-id', out.AmplifyAppId, '--branch-name', out.AmplifyBranch, '--region', out.Region]
const { jobId, zipUploadUrl } = aws('amplify', 'create-deployment', ...target)
const upload = await fetch(zipUploadUrl, { method: 'PUT', body: readFileSync(zip), headers: { 'content-type': 'application/zip' } })
if (!upload.ok) throw new Error(`No se pudo subir el sitio: ${upload.status}`)
aws('amplify', 'start-deployment', ...target, '--job-id', jobId)
rmSync(zip)

let status
do {
  await new Promise((resolve) => setTimeout(resolve, 3000))
  status = aws('amplify', 'get-job', ...target, '--job-id', jobId).job.summary.status
} while (['PENDING', 'PROVISIONING', 'RUNNING'].includes(status))
if (status !== 'SUCCEED') throw new Error(`Amplify terminó con estado ${status}`)
console.log(`\nSitio publicado: ${out.SiteUrl}`)

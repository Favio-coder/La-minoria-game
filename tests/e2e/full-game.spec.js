import { expect, test } from '@playwright/test'

const NAMES = ['Richard', 'Carlos', 'Valeria', 'Daniela']
const shots = process.env.SHOTS_DIR

const shot = (page, name) => shots && page.screenshot({ path: `${shots}/${name}.png`, fullPage: true, animations: 'disabled' })
const button = (page, name) => page.getByRole('button', { name })

async function noOverflow(page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
}

test('de crear la sala a coronar al campeón de la noche', async ({ browser }) => {
  const errors = []
  const open = async (options) => {
    const page = await (await browser.newContext(options)).newPage()
    page.on('pageerror', (e) => errors.push(e.message))
    return page
  }

  // ---------- Sala ----------
  const host = await open()
  await host.goto('/')
  await shot(host, '01-inicio')
  await button(host, 'Crear sala').click()
  await expect(host).toHaveURL(/\/host\/[A-Z0-9]{6}$/)
  const code = host.url().split('/').at(-1)
  await host.getByText('Ajustes y categorías').click()
  await host.getByLabel('Partidas por noche').fill('1')
  await host.getByLabel('Segundos para el duelo').fill('15')
  await button(host, 'Guardar ajustes').click()

  const pages = []
  for (const name of NAMES) {
    const page = await open(name === 'Carlos' ? { viewport: { width: 320, height: 568 } } : {})
    await page.goto(`/join/${code}`)
    await page.getByLabel('Nombre o apodo').fill(name)
    await page.getByRole('checkbox').check()
    if (name === 'Richard') await shot(page, '02-unirse')
    await button(page, 'Entrar a jugar').click()
    await button(page, 'Estoy listo').click()
    await expect(button(page, '✔ Listo para jugar')).toBeVisible()
    pages.push(page)
  }

  // El anfitrión crea el perfil de un abuelo y Richard lo vincula en su celular.
  await host.getByText('Agregar participante').click()
  await host.getByLabel('Nombre o apodo').fill('Tío Jorge')
  await host.locator('.avatar-option', { hasText: 'Abuelo' }).click()
  await button(host, 'Agregar').click()
  const secret = await host.locator('.secret strong').innerText()
  await expect(button(host, 'Iniciar partida 1')).toBeDisabled()
  await shot(host, '03-anfitrion-espera')
  const richard = pages[0]
  await richard.goto(`/join/${code}`)
  await button(richard, 'Tengo un código privado').click()
  await richard.getByLabel('Código privado del perfil').fill(secret)
  await richard.getByRole('checkbox').check()
  await button(richard, 'Vincular a este celular').click()
  await expect(richard.getByText('Código privado de Tío Jorge')).toBeVisible()
  await shot(richard, '04-sala-espera')

  const board = await open({ viewport: { width: 1280, height: 720 }, isMobile: false })
  await board.goto(`/board/${code}`)
  await expect(board.getByText('Jugadores: 5 de 20')).toBeVisible()
  await shot(board, '05-tablero-espera')

  // Cada jugador: página y nombre (Richard y Tío Jorge comparten celular).
  const players = [...NAMES.map((name, i) => ({ name, page: pages[i] })), { name: 'Tío Jorge', page: richard }]
  const activate = async ({ name, page }) => {
    const tab = page.getByRole('navigation', { name: 'Cambiar jugador' }).getByRole('button', { name })
    if (await tab.count()) await tab.click()
  }

  // ---------- Turnos de votación ----------
  async function chooseQuestion() {
    await expect(host.getByText('es el estratega y está eligiendo')).toBeVisible()
    const name = await host.locator('.stage .big-name').innerText()
    const strategist = players.find((p) => p.name === name)
    await activate(strategist)
    await expect(strategist.page.locator('.offer')).toHaveCount(4)
    await strategist.page.locator('.offer').first().click()
    await noOverflow(strategist.page)
    await shot(strategist.page, '06-estratega')
    await button(strategist.page, 'Confirmar pregunta').click()
    await expect(host.getByText('Votación secreta en curso.')).toBeVisible()
  }
  const vote = async (player, option) => {
    await activate(player)
    await player.page.getByRole('button', { name: `Opción ${option}:` }).click()
    await expect(player.page.getByText(`registrad`).first()).toContainText(`: ${option}`)
  }
  const byName = (name) => players.find((p) => p.name === name)

  await button(host, 'Iniciar partida 1').click()
  await chooseQuestion()
  await vote(byName('Richard'), 'A')
  await vote(byName('Tío Jorge'), 'A')
  await vote(byName('Carlos'), 'B')
  await vote(byName('Carlos'), 'A') // cambio de voto
  await vote(byName('Valeria'), 'B')
  await vote(byName('Daniela'), 'B')
  await noOverflow(byName('Carlos').page)
  await shot(byName('Carlos').page, '07-votacion-320')
  await shot(board, '08-tablero-votacion')
  // Reconexión: el voto confirmado reaparece tras recargar.
  await byName('Valeria').page.reload()
  await expect(byName('Valeria').page.getByText('Voto registrado: B')).toBeVisible()
  await shot(byName('Valeria').page, '09-votacion')

  await expect(host.getByRole('heading', { name: 'Votación cerrada' })).toBeVisible({ timeout: 20_000 })
  await expect(host.locator('.bar__count').first()).toHaveText('3', { timeout: 10_000 })
  await shot(host, '10-conteo')
  await button(host, 'Continuar revelación').click()
  await expect(host.getByRole('heading', { name: '¡La minoría ha caído!' })).toBeVisible()
  await expect(host.locator('.fallen')).toContainText('Valeria')
  await expect(host.locator('.fallen')).toContainText('Daniela')
  await expect(richard.getByText(/Ganaste \+\d+ puntos/)).toBeVisible()
  await shot(richard, '11-resultado')
  await shot(board, '12-tablero-resultado')
  await button(host, 'Siguiente ronda').click()

  // ---------- Game over y modo fantasma ----------
  const valeria = byName('Valeria').page
  await expect(valeria.getByRole('heading', { name: 'GAME OVER' })).toBeVisible()
  await shot(valeria, '13-game-over')
  await button(valeria, 'Entrar al modo fantasma').click()
  await chooseQuestion()
  await vote(byName('Valeria'), 'A')
  await shot(valeria, '14-fantasma')
  await vote(byName('Richard'), 'A')
  await vote(byName('Tío Jorge'), 'A')
  await vote(byName('Carlos'), 'B')

  // Pausa y reanudación conservan el turno.
  await button(host, 'Pausar').click()
  await expect(richard.getByRole('heading', { name: 'Pausa' })).toBeVisible()
  await button(host, 'Reanudar').click()
  await button(host, 'Continuar revelación').click({ timeout: 30_000 })
  await expect(valeria.getByText('Acertaste: +5 puntos de fantasma')).toBeVisible()
  await button(host, 'Siguiente ronda').click()

  // ---------- Duelo final con los dos perfiles del mismo celular ----------
  await expect(host.getByRole('heading', { name: 'Duelo final' })).toBeVisible()
  await activate(byName('Richard'))
  await richard.getByLabel(/Tu respuesta en/).fill('100')
  await button(richard, 'Enviar 100').click()
  await expect(richard.getByText('Respuesta registrada: 100')).toBeVisible()
  await activate(byName('Tío Jorge'))
  await richard.getByLabel(/Tu respuesta en/).fill('10 000 000')
  await button(richard, /Enviar 10/).click()
  await expect(richard.getByText(/Respuesta registrada: 10/)).toBeVisible()
  await shot(richard, '15-duelo')
  await expect(host.getByText('Gana Richard')).toBeVisible({ timeout: 30_000 })
  await shot(host, '16-duelo-resultado')
  await button(host, 'Continuar').click()

  // ---------- Podio y campeón de la noche ----------
  await expect(richard.getByRole('heading', { name: '¡Tenemos campeón!' })).toBeVisible()
  await shot(richard, '17-podio')
  await button(host, 'Coronar campeón de la noche').click()
  await expect(board.getByRole('heading', { name: 'Campeón de la noche' })).toBeVisible()
  await expect(board.locator('.champion')).toContainText('Richard')
  await shot(board, '18-noche')
  await button(host, 'Empezar otra noche').click()
  await expect(richard).toHaveURL(new RegExp(`/room/${code}$`))
  expect(errors).toEqual([])
})

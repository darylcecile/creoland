import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { access, mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { promisify } from 'node:util'
import { preview } from 'vite'
import speech from '../../src/speech-index.json' with { type: 'json' }

const dir = resolve(process.env.GROUNDWORK_EVIDENCE_DIR)
const run = promisify(execFile)
const save = `JSON.parse(localStorage.getItem('creoland:profile:' + localStorage.getItem('creoland:current')))`
const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('AGENT_BROWSER_')))
await mkdir(dir, { recursive: true })
await writeFile(resolve(dir, 'browser.json'), '{}')

// The CLI's tap command aliases click. Use real Chromium touches.
async function touch(browser, origin, point, moved) {
  const endpoint = new URL(await browser('get', 'cdp-url'))
  const pages = await (await fetch(`http://${endpoint.host}/json/list`, { signal: AbortSignal.timeout(4000) })).json()
  const page = pages.find(p => p.type === 'page' && p.url === origin)
  const ws = new WebSocket(page.webSocketDebuggerUrl)
  function send(id, method, params) {
    const action = params.type ?? method
    return new Promise((resolve, reject) => {
      ws.onerror = () => reject(new Error(`Touch socket error during ${action}`))
      ws.onclose = () => reject(new Error(`Touch socket closed during ${action}`))
      AbortSignal.timeout(4000).onabort = () => reject(new Error(`CDP timeout: ${action}`))
      ws.onmessage = ({ data }) => {
        const reply = JSON.parse(data)
        if (reply.id !== id) return
        if (reply.error) reject(new Error(`${action}: ${reply.error.message}`))
        else resolve()
      }
      ws.send(JSON.stringify({ id, method, params }))
    })
  }
  try {
    await new Promise((ok, fail) => {
      ws.onopen = ok
      ws.onerror = fail
      AbortSignal.timeout(4000).onabort = () => fail(new Error('Touch connection timeout'))
    })
    await send(1, 'Emulation.setTouchEmulationEnabled', { enabled: true })
    await send(2, 'Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] })
    if (moved) {
      await browser('wait', '.pad-key.left[data-pressed="true"]')
      await moved()
    }
    await send(3, 'Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    if (moved) await browser('wait', '.pad-key.left[data-pressed="false"]')
  } finally {
    ws.close()
  }
}

async function study({ browser, read, click, text, shot, listen, word, tap }) {
  await click('Study')
  await text('0/144 topics complete')
  assert.equal(await read(`new Set([...document.querySelectorAll('.study-topic strong')].map(t => t.innerText)).size`), 144)
  await shot('topics')
  await click('Holding a conversation')
  const answer = '.study-key.choice .reply-choose[aria-label="Choose Ki manier?"]'
  await word('.study-key.choice', 'manier', answer)
  await shot('study-words')
  const row = await read(`document.querySelector('${answer}').closest('.reply-choice').getBoundingClientRect().toJSON()`)
  await listen(() => tap({ x: row.left + 6, y: row.top + row.height / 2 }), 'ki manier', 'studyRow')
  await browser('wait', `${answer}:enabled`)
  await browser('click', answer)
  await text('Correct reply!')
  const variants = '.study-note details.variants'
  const summary = `${variants} > summary`
  assert.equal(await read(`document.querySelector('${summary}').textContent`), 'Another way to say it')
  await browser('click', summary)
  await browser('wait', `${variants}[open] .variant-line`)
  const lines = await read(`[...document.querySelectorAll('${variants} .variant-line')].map(row => [
    row.querySelector('small').textContent, row.querySelector('.kreol-text').textContent,
    [...row.querySelectorAll('.kreol-word:enabled')].map(button => button.textContent),
    row.querySelector('button.krl-key:enabled')?.ariaLabel
  ])`)
  assert.deepEqual(lines, [
    ['Quick greeting', 'Ki manier?', ['Ki', 'manier'], 'Listen to the synthetic example: Ki manier?'],
    ['With a new acquaintance', 'Ki manier ou ete?', ['Ki', 'manier', 'ou', 'ete'], 'Listen to the synthetic example: Ki manier ou ete?'],
  ])
  const ou = `${variants} .kreol-word[aria-label="Listen to ou"]`
  await listen(ou, 'ou')
  await browser('wait', `${ou}.is-idle`)
  await shot('variants')
  await browser('click', summary)
  await browser('wait', `${variants}:not([open]) > summary`)
  const example = '[aria-label="Listen to the synthetic example: Ki manier?"]'
  const clip = await listen(`.study-note .krl-practice ${example}`, 'ki manier')
  assert.notEqual(clip, `/${speech.manier}`)
  const main = '.study-note .krl-practice button.krl-main'
  const mainLabel = label => browser('wait', '--fn', `document.querySelector('${main}')?.innerText.trim() === '${label}'`)
  await mainLabel('Speak')
  await browser('click', main)
  await browser('wait', `.krl-open ${example}`)
  await mainLabel('Record')
  await browser('click', main)
  await text('Say the phrase now.')
  await shot('recording')
  await browser('click', '.study-note .krl-open button.krl-stop')
  await mainLabel('My voice')
  await browser('click', main)
  await text('Did you say each word clearly?')
  await shot('comparison')
  const confirm = '.study-note .krl-open button.krl-gold'
  assert.equal(await read(`document.querySelector('${confirm}').innerText.trim()`), 'Yes')
  await browser('click', confirm)
  await mainLabel('Speak again')
  return clip
}

async function sega({ browser, read, click, text, shot, word }) {
  await click('Activities')
  await text('0 rounds completed')
  await browser('find', 'role', 'button', 'click', '--name', 'Séga practice')
  await browser('wait', '.isle-beats [aria-current="step"]')
  const cues = await read(`[...document.querySelectorAll('.isle-beats span')].map(s => s.innerText)`)
  assert.deepEqual([...cues].sort(), ['Boom', 'Sha', 'Ting'])
  const grid = '.isle-beats + .isle-grid'
  await word(grid, 'ravann', `${grid} > button[aria-label="Play ravann · Boom"]`)
  await shot('sega')
  for (const cue of cues) {
    assert.equal(await read(`document.querySelector('.isle-beats [aria-current="step"]').innerText`), cue)
    await browser('click', `${grid} > button[aria-label$="· ${cue}"]`)
  }
  await text('Round complete!')
  await text(/\b1 rounds? completed\b/)
  return cues
}

async function play(origin, name, width, height) {
  const session = `play-${randomUUID().slice(0, 12)}`
  const mobile = name === 'mobile'
  const evidence = { width, height, screens: [] }
  const options = { timeout: 12000, env: { ...env, AGENT_BROWSER_CONFIG: resolve(dir, 'browser.json'),
    AGENT_BROWSER_DEFAULT_TIMEOUT: '6000', AGENT_BROWSER_ARGS: '--use-fake-device-for-media-stream,--use-fake-ui-for-media-stream' } }
  async function browser(...args) {
    const settings = args[0] === 'screenshot' ? { ...options, timeout: 30000 } : options
    const { stdout } = await run('agent-browser', ['--session', session, ...args], settings)
    return stdout.trim()
  }
  const read = async expr => JSON.parse(await browser('--json', 'eval', expr)).data.result
  const click = label => browser('find', 'text', label, 'click', '--exact')
  const text = value => {
    if (value instanceof RegExp) return browser('wait', '--fn', `${value}.test(document.body.innerText)`)
    return browser('wait', '--fn', `document.body.innerText.includes(${JSON.stringify(value)})`)
  }
  const menu = label => browser('click', `button[aria-label="${label}"]`)
  async function marker() {
    await click('Local map')
    await browser('wait', '.chart b')
    const left = await read(`parseFloat(document.querySelector('.chart b').style.left)`)
    assert.ok(Number.isFinite(left), 'Local map must show the player position')
    return left
  }
  async function shot(state) {
    const file = `${name}-${state}.png`
    await browser('screenshot', resolve(dir, file))
    evidence.screens.push(file)
  }
  async function listen(selector, key, label = key) {
    const path = speech[key]
    assert.match(path, /^speech\/.+\.mp3$/, `Missing indexed MP3 for ${key}`)
    const url = new URL(path, origin).href
    // Replaying a cached clip can reuse the first resource entry. Observe each play separately.
    await browser('eval', `(() => {
      window.playedClip = null
      Audio.prototype.play = function () {
        delete Audio.prototype.play
        this.addEventListener('playing', () => { window.playedClip = this.currentSrc }, { once: true })
        return this.play()
      }
    })()`)
    if (typeof selector === 'function') await selector()
    else await browser('click', selector)
    const request = `performance.getEntriesByName(${JSON.stringify(url)}, 'resource').find(r =>
      r.responseStatus >= 200 && r.responseStatus < 300 && r.responseEnd > 0)`
    await browser('wait', '--fn', `window.playedClip === ${JSON.stringify(url)} && Boolean(${request})`)
    const { name, responseStatus } = await read(`(${request}).toJSON()`)
    const clip = new URL(name).pathname
    evidence.audio ??= {}
    evidence.audio[label] = { clip, responseStatus }
    return clip
  }
  async function word(scope, label, answer) {
    const selector = `${scope} .kreol-word[aria-label="Listen to ${label}"]`
    const progress = `(({questSteps,practice}) => ({questSteps,practice}))(${save})`
    await browser('wait', answer)
    const before = await read(progress)
    await listen(selector, label.toLowerCase())
    await browser('wait', `${selector}.is-idle`)
    await browser('wait', `${answer}:enabled`)
    assert.deepEqual(await read(progress), before, `Listening to ${label} must not grade or advance`)
  }
  const tap = (point, moved) => touch(browser, origin, point, moved)
  const ui = { browser, read, click, text, shot, listen, word, tap }
  try {
    await browser('set', 'viewport', String(width), String(height))
    await browser('open', origin)
    await browser('wait', '.interact[aria-label="Lina"][data-ready="true"]')
    await browser('wait', '--fn', `(() => {
      const c = document.querySelector('canvas')
      if (!c || !c.width || document.fonts.status !== 'loaded') return false
      const pixels = c.getContext('2d').getImageData(0,0,c.width,c.height).data
      // The loading frame already contains terrain. Look for the gold quest bubble too.
      const colors = new Set(new Uint32Array(pixels.buffer))
      return colors.size > 40 && colors.has(0xff4ed3ff)
    })()`)
    assert.deepEqual(await read('[innerWidth,innerHeight]'), [width, height])
    await shot('world')
    const profile = `localStorage.getItem('creoland:current')`
    evidence.profileId = await read(profile)
    const displayName = mobile ? 'Anika' : 'Ravi'
    assert.notEqual(evidence.profileId, displayName)
    const lina = 'dialog[open][aria-label="Lina"]'
    const story = `${lina} .exchange > .story-line`
    async function togglePhrase(line, kreol, english) {
      const phrase = `${line} .bilingual-phrase`
      const visible = () => read(`document.querySelector('${phrase} [lang]').innerText`)
      assert.equal(await visible(), kreol)
      await browser('click', phrase)
      assert.equal(await visible(), english)
      await browser('click', phrase)
      assert.equal(await visible(), kreol)
    }
    async function accepted(answer) {
      const player = `${lina} .success .player-line`
      await browser('wait', `${player} [aria-label="Correct"]`)
      assert.equal(await read(`document.querySelector('${player} strong').textContent`), 'You:')
      assert.equal(await read(`document.querySelector('${player} .kreol-text').textContent.trim()`), answer)
      assert.ok(await read(`document.querySelector('${lina} .success .story-line')?.innerText.trim()`), 'Lina must respond')
    }
    await menu('Lina')
    const hello = `${lina} .reply-choose[aria-label="Choose Bonzour!"]`
    await browser('wait', hello)
    await shot('dialogue')
    if (mobile) {
      const greeting = `${story} .bilingual`
      await togglePhrase(greeting, 'Bonzour! Bienveni!', 'Hello! Welcome!')
      await browser('click', `${greeting} .bilingual-words`)
      await word(`${greeting}[data-mode="words"]`, 'Bienveni', hello)
      await word(`${lina} .reply-choice`, 'Bonzour', hello)
      const tooltip = '#word-meaning[role="tooltip"][lang="en"]'
      await browser('wait', tooltip)
      evidence.meaning = await read(`document.querySelector('${tooltip}').innerText.trim()`)
      assert.match(evidence.meaning, /\bhello\b/i)
      await shot('dialogue-words')
      await browser('click', hello)
    } else {
      await browser('focus', hello)
      assert.ok(await read(`document.activeElement.matches('${hello}')`))
      await browser('press', 'Enter')
    }
    await accepted('Bonzour!')
    await shot('feedback')
    await click('Continue')
    const nameField = `${lina} input[aria-label="Your name"]`
    await browser('wait', nameField)
    assert.equal(await read(`document.querySelector('${lina} #name-prefix').textContent`), 'Mo apel')
    await browser('fill', nameField, displayName)
    await shot('opening-name')
    if (mobile) {
      const kreol = 'Mo apel Lina. Kouma ou apele?'
      const english = 'My name is Lina. What’s your name?'
      const line = `${lina} .bilingual`
      const phrase = `${line} .bilingual-phrase`
      const words = `${line} .bilingual-words`
      async function introduction(mode) {
        await browser('wait', `${line}[data-mode="${mode}"]`)
        const [visible, hidden] = mode === 'english' ? [english, kreol] : [kreol, english]
        const lines = await read(`document.querySelector('${lina}').innerText.replace(/\\s+/g, ' ')`)
        assert.equal(lines.split(visible).length, 2, `Expected exactly one visible ${visible}`)
        assert.ok(!lines.includes(hidden), `Unexpected translation: ${hidden}`)
        assert.equal(await browser('get', 'value', nameField), displayName)
      }
      await introduction('kreol')
      await browser('click', phrase)
      await introduction('english')
      await shot('translation')
      await browser('click', phrase)
      await introduction('kreol')
      await browser('click', words)
      await word(`${line}[data-mode="words"]`, 'Kouma', nameField)
      await introduction('words')
      await browser('click', words)
      await introduction('kreol')
    }
    await click('Introduce myself')
    const reply = `${lina} input[aria-label="Reply in Kreol"]`
    await browser('wait', reply)
    const welcome = `${story} .bilingual:has(bdi)`
    assert.equal(await read(`document.querySelector('${welcome} .bilingual-phrase [lang="mfe"]').innerText`), `Enn plezir, ${displayName}!`)
    assert.match(await read(`document.querySelector('${story}').innerText`), /\bnotebook\b/i)
    await text('Say yes to helping Lina with her radio show.')
    await browser('fill', reply, 'Wi!')
    if (mobile) {
      await togglePhrase(welcome, `Enn plezir, ${displayName}!`, `Nice to meet you, ${displayName}!`)
      assert.equal(await browser('get', 'value', reply), 'Wi!')
    }
    await click('Check')
    await accepted('Wi!')
    await click('Continue')
    await text('Thank Lina for the notebook.')
    await browser('wait', `${lina} [aria-label="Your reply"] button`)
    if (mobile) {
      await browser('fill', reply, 'Orevwar')
      await click('Check')
      await browser('wait', `${lina} .retry[role="status"]`)
      assert.ok(await read(`document.querySelector('${lina} .retry').innerText.trim()`), 'An incorrect reply must show a hint')
      await shot('retry')
      await click('Try again')
    }
    await browser('fill', reply, 'Mersi')
    if (mobile) {
      await togglePhrase(`${story} .bilingual`, 'Sa kaye-la pou ou.', 'This notebook is for you.')
      assert.equal(await browser('get', 'value', reply), 'Mersi')
      await click('Check')
    } else await browser('press', 'Enter')
    await accepted('Mersi')
    await shot('mersi-feedback')
    await click('Continue')
    const field = `${lina} input[aria-label="Your reply to Lina"]`
    await browser('wait', field)
    const question = `${lina} .scroll > .bilingual[data-mode="kreol"] .bilingual-phrase [lang="mfe"]`
    assert.equal(await read(`document.querySelector('${question}').innerText`), 'Kot ou sorti?')
    const example = `${lina} [aria-label="Example replies"] .reply-choose[aria-label="Choose Rodrig"]`
    await browser('wait', example)
    const personal = mobile ? 'Mo sorti Flak.' : 'Rodrig'
    if (mobile) {
      await shot('personal')
      await browser('fill', field, personal)
      await click('Reply')
    } else await browser('click', example)
    const sent = `${lina} .player-line ${mobile ? 'bdi[lang="mfe"]' : '.kreol-text'}`
    await browser('wait', sent)
    assert.equal(await read(`document.querySelector('${sent}').innerText`), personal)
    assert.equal(await read(`document.querySelector('${lina} .bilingual-inline .bilingual-phrase [lang="mfe"]').innerText`), 'A, bienveni kot nou!')
    await click('Continue')
    await browser('wait', '.hud .objective')
    const objective = 'Meet Mira and ask about boats'
    assert.equal(await read(`document.querySelector('.hud .objective').innerText.trim()`), objective)
    if (mobile) {
      await menu('Lina')
      await text('Optional practice chat with Lina · Introducing yourself')
      await browser('click', `${lina} button.practice-chat`)
      const header = `${lina} .study .study-chat-header`
      await browser('wait', `${header} h2`)
      assert.equal(await read(`document.querySelector('${header} h2').innerText.trim()`), 'Introducing yourself')
      assert.equal(await read(`document.querySelector('${header} button:enabled').innerText.trim()`), '‹ Back')
      assert.equal(await read(`document.querySelector('${header} > span').innerText.trim()`), 'L1 · 1/5')
      await browser('wait', 'dialog[aria-label="Lina"] .portrait')
      // Lina is sprite 5. The first 48px row belongs to the player.
      assert.equal(await read(`getComputedStyle(document.querySelector('.portrait')).backgroundPositionY`), '-288px')
      await shot('chat')
      await menu('Close')
    }
    for (const [panel, expected] of [['Map', 'You are here'], ['Bag', 'Bicycle']]) {
      await menu(panel)
      await text(expected)
      await shot(panel.toLowerCase())
      if (panel === 'Map') evidence.startPercent = await marker()
      await menu('Close')
    }
    if (mobile) {
      await menu('Journal')
      await browser('wait', '.quest-art')
      await text(objective)
      await browser('wait', '--fn', `performance.getEntriesByType('resource').some(r => r.name.endsWith('/assets/art/key-art.png') && r.responseEnd > 0)`)
      await shot('journal')
      evidence.referenceClip = await study(ui)
      evidence.cues = await sega(ui)
      await menu('Close')
    }
    const moved = () => browser('wait', '--fn', `${save}.player.position?.facing === 'left'`)
    if (mobile) {
      const pad = await read(`document.querySelector('[aria-label="Move left"]').getBoundingClientRect().toJSON()`)
      await tap({ x: pad.x + pad.width / 2, y: pad.y + pad.height / 2 }, moved)
    } else {
      await browser('keydown', 'ArrowLeft')
      try { await moved() } finally { await browser('keyup', 'ArrowLeft') }
    }
    await shot('walk')
    const progress = `(({seed,player,questSteps,practice,spoken,activities}) => ({seed,player,questSteps,practice,spoken,activities}))(${save})`
    evidence.before = await read(progress)
    assert.equal(evidence.before.questSteps.invitation, 2)
    assert.equal(evidence.before.player.name, evidence.profileId)
    assert.equal(evidence.before.player.displayName, displayName)
    await browser('wait', '--fn', `${save}.campaign.activeMs > 0`)
    evidence.activeMs = await read(`${save}.campaign.activeMs`)
    await browser('reload')
    await text(objective)
    await browser('wait', `button[aria-label="Profiles · ${displayName}"]`)
    assert.equal(await read(profile), evidence.profileId)
    evidence.after = await read(progress)
    assert.deepEqual(evidence.after, evidence.before)
    assert.ok(await read(`${save}.campaign.activeMs`) >= evidence.activeMs)
    await menu('Map')
    evidence.resumedPercent = await marker()
    assert.ok(evidence.resumedPercent < evidence.startPercent, 'Player marker must move left')
    await menu('Close')
    if (!mobile) {
      // Headless Chromium exercises held movement, not the native macOS accent picker.
      const x = `${save}.player.position.x`
      const startX = await read(x)
      evidence.heldD = { startX }
      try {
        await browser('keydown', 'd')
        await browser('wait', '--fn', `${x} >= ${startX + 3}`)
      } finally {
        await browser('keyup', 'd')
      }
      // Allow the stop frame to save, then observe beyond the 550 ms moving-save interval.
      const endX = await read(`new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(${x}))))`)
      evidence.heldD.endX = endX
      assert.ok(endX >= startX + 3, 'Holding D must move right by at least three tiles')
      const releasedAt = await read('performance.now()')
      await browser('wait', '--fn', `performance.now() - ${releasedAt} >= 750`)
      evidence.heldD.afterReleaseX = await read(x)
      assert.equal(evidence.heldD.afterReleaseX, endX, 'Releasing D must stop movement')
    }
    await menu('Journal')
    await click('Progress')
    if (mobile) {
      await text(/\b1 activity rounds? · 1 spoken rehearsals?\b/)
      await click('Study topics · 1')
      await text('1/1 right · 1 in a row')
    }
    await shot('resume')
    if (mobile) {
      await click('Study')
      await text('0/144 topics complete')
      const current = await read(`document.querySelector('.study-topic.featured').innerText`)
      assert.match(current, /(?:CONTINUE|Continue)[\s\S]*Holding a conversation[\s\S]*1\/5 done · 1\/1 right/)
      await shot('study-resume')
      await click('Holding a conversation')
      await text('Listen and give a positive answer to the question.')
    }
  } catch (error) {
    evidence.failure = error.message
    await shot('failure').catch(console.error)
    throw error
  } finally {
    await Promise.all([browser('close'), writeFile(resolve(dir, `${name}.json`), JSON.stringify(evidence, null, 2))])
  }
}

await access('dist/index.html')
const server = await preview({ configFile: false, preview: { host: '127.0.0.1', port: 0, strictPort: true, open: false } })
try {
  const origin = `http://127.0.0.1:${server.httpServer.address().port}/`
  for (const [name, width, height] of [['mobile', 390, 844], ['desktop', 1365, 850]]) {
    if (process.argv.includes('--mobile-only') && name !== 'mobile') continue
    try { await play(origin, name, width, height) }
    catch (error) { console.error(name, error); process.exitCode = 1 }
  }
} finally {
  await server.close()
}

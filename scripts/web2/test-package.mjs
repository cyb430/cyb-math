import fs from 'node:fs'
import http from 'node:http'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { entries } from './catalog.mjs'
const { sites } = JSON.parse(fs.readFileSync('release/release.json'))
const live = process.argv.includes('--live')
const selected = process.argv.slice(2).filter((s) => !s.startsWith('--'))
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const passes = [],
  errors = []
const dir = 'test-results/web2/'
fs.mkdirSync(dir, { recursive: true })
const read = (f) => fs.readFileSync(f, 'utf8')
const result = () =>
  fs.writeFileSync(
    dir + (live ? 'live' : 'package') + '.json',
    JSON.stringify({ passes, errors }, null, 2),
  )
async function local(root) {
  const headers = Object.fromEntries(
    read(root + '_headers')
      .split('\n')
      .filter((l) => l.startsWith('  ') && l.includes(': '))
      .map((l) =>
        l
          .trim()
          .split(/: (.*)/)
          .slice(0, 2),
      ),
  )
  const server = http.createServer((req, res) => {
    const file = new URL(req.url, 'http://localhost').pathname.slice(1) || 'index.html'
    if (
      !/^[a-z0-9.-]+$/i.test(file) ||
      !fs.existsSync(root + file) ||
      !fs.statSync(root + file).isFile()
    ) {
      res.writeHead(404)
      res.end()
      return
    }
    const type =
      {
        html: 'text/html; charset=utf-8',
        js: 'text/javascript',
        json: 'application/json',
        svg: 'image/svg+xml',
        webmanifest: 'application/manifest+json',
      }[file.split('.').pop()] || 'text/plain'
    res.writeHead(200, { ...headers, 'Content-Type': type })
    fs.createReadStream(root + file).pipe(res)
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  return server
}
for (const { directory, domain } of sites) {
  const id = directory.replace(/^math-/, ''),
    root = 'outputs/pages/' + directory + '/'
  if (selected.length && !selected.includes(id)) continue
  const server = live ? null : await local(root)
  const base = live ? 'https://' + domain + '/' : 'http://127.0.0.1:' + server.address().port + '/'
  const context = await browser.newContext({ locale: 'zh-CN', viewport: { width: 1280, height: 820 } })
  const page = await context.newPage()
  page.setDefaultTimeout(20000)
  const lab = page.locator('#v-studio')
  const fail = (e) => {
    const msg = String(e.message || e).slice(0, 350)
    console.error('FAIL', id, msg)
    errors.push([id, msg])
  }
  const pass = (s) => {
    passes.push([id, s])
    console.log('PASS', id, s)
  }
  page.on('pageerror', fail)
  page.on('console', (m) => {
    if (m.type() === 'error' && !/favicon|404/.test(m.text())) console.log(id, m.text().slice(0, 200))
  })
  const ready = async () => {
    if (id === 'cyb-math') return assert.ok((await lab.locator('.item').count()) >= 120)
    await lab.locator('main pre,main .docPart,main .bad').first().waitFor({ state: 'attached' })
    assert.deepEqual(await lab.locator('main .bad').allTextContents(), [])
  }
  const open = async () => {
    await page.locator('#v-launch').click()
    await ready()
  }
  try {
    const response = await page.goto(base + '?lang=zh-Hans', {
      waitUntil: 'domcontentloaded',
      timeout: 45000,
    })
    assert.equal(response.status(), 200)
    const html = await response.text(),
      expected = read(root + 'index.html')
    assert.doesNotMatch(html, /data-fqcc-volunteer|加入志愿计算|href=["'][^"']*volunteer/i)
    assert.ok(html.includes('data-Web2="' + id + '"'))
    for (const f of expected.match(/(?:python|engine)-[0-9a-f]{12}\.(?:json|js)\b/g) || [])
      assert.ok(html.includes(f), f)
    await page.locator('#v-launch').waitFor()
    if (!live) await page.evaluate(() => navigator.serviceWorker.register('./sw.js').then(() => true))
    await page.evaluate(() =>
      Promise.race([
        navigator.serviceWorker.ready.then(() => true),
        new Promise((_, reject) =>
          setTimeout(() => reject(Error('Service Worker did not install')), 25000),
        ),
      ]),
    )
    await open()
    pass('first render + cache')
    await lab.locator('header button').first().click()
    if (id === 'tools-pro') {
      const python = async () => {
        await page.evaluate(() => {
          App.show('python')
        })
        const input = page.locator('.term-in input')
        await input.fill('sum(range(1,101))')
        await input.press('Enter')
        await page.waitForFunction(
          () => document.querySelector('.term-out')?.innerText.includes('5050'),
          null,
          { timeout: live ? 180000 : 45000 },
        )
      }
      await python()
      pass('Python 5050')
    }
    if (id === 'geometry') {
      await open()
      await lab.getByRole('button', { name: '添加至画板' }).click()
      await lab.waitFor({ state: 'hidden' })
      await open()
      await lab.getByRole('button', { name: '读取画板点' }).click()
      assert.ok((await lab.locator('#input').inputValue()).includes('\n'))
      pass('board round trip')
    }
    if (id === 'equation') {
      await page.locator('#btn-ang').click()
      await open()
      await lab.locator('#input').fill('x^2=25')
      await page.waitForFunction(
        () => !document.querySelector('#v-studio').shadowRoot.querySelector('.stale'),
      )
      await lab.locator('aside details summary').last().click()
      await lab.getByRole('button', { name: '加入项目', exact: true }).click()
      assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('studio2:book')).length), 1)
      const q = { ...entries(id)[0], t: 'x^2=4' }
      await page.goto(base + '?lang=en#studio=' + encodeURIComponent(JSON.stringify(q)))
      await ready()
      assert.equal(await lab.locator('#input').inputValue(), q.t)
      assert.equal(
        await page.evaluate(() => JSON.parse(localStorage.getItem('studio2:equation')).t),
        'x^2=25',
      )
      assert.match(await lab.locator('main pre').first().innerText(), /≈ 2/)
      pass('share link preserves draft')
      await lab.locator('header button').nth(2).click()
      await lab.locator('.library button').nth(2).click()
      assert.equal(await lab.locator('.library .item code').innerText(), 'x^2=25')
      pass('notebook persists')
    }
    if (id === 'plotter' && (await page.locator('#v-panel-toggle').count())) {
      await page.locator('#v-panel-toggle').click()
      assert.ok(await page.locator('#panel').isHidden())
      await page.locator('#v-panel-toggle').click()
      assert.ok(await page.locator('#panel').isVisible())
      pass('toggle')
    }
    await context.setOffline(true)
    const offline = await page.goto(base + '?lang=zh-Hant', { waitUntil: 'domcontentloaded' })
    assert.ok(offline.fromServiceWorker())
    await open()
    pass('offline calculation')
    if (id === 'tools-pro') {
      await lab.locator('header button').first().click()
      await page.evaluate(() => {
        App.show('python')
      })
      const input = page.locator('.term-in input')
      await input.fill('12**3')
      await input.press('Enter')
      await page.waitForFunction(
        () => document.querySelector('.term-out')?.innerText.includes('1728'),
        null,
        { timeout: live ? 180000 : 45000 },
      )
      pass('offline Python 1728')
    }
  } catch (e) {
    fail(e)
    console.log(
      (
        await page
          .locator('.term-out')
          .allTextContents()
          .catch(() => [])
      )
        .join(' ')
        .slice(-300),
    )
  } finally {
    await context.close()
    server?.close()
    result()
  }
}
await browser.close()
console.log(passes.length, 'checks,', errors.length, 'errors')
if (errors.length) process.exitCode = 1

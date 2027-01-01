import { chromium } from 'playwright'
import { sites, entries } from './catalog.mjs'
import { PNG } from 'pngjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { startServer } from '../ux/serve.mjs'
const server = await startServer(),
  base = 'http://127.0.0.1:' + server.address().port
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const folder = 'test-results/web2/'
fs.mkdirSync(folder, { recursive: true })
let count = 0,
  passes = [],
  errors = []
const quick = process.argv.includes('--quick')
const filter = process.argv.slice(2).filter((x) => !x.startsWith('--'))
const sizes = [
  [1366, 900],
  [390, 844],
  [320, 640],
  [768, 1024],
  [1024, 768],
  [1920, 1080],
]
const langs = ['zh-Hans', 'zh-Hant', 'en']
try {
  for (const site of ['cyb-math', ...Object.keys(sites)]) {
    if (filter.length && !filter.includes(site)) continue
    const dir = site === 'cyb-math' ? site : 'math-' + site
    const page = await browser.newPage({ viewport: { width: 1366, height: 900 }, locale: 'zh-CN' })
    page.setDefaultTimeout(15000)
    const problem = (e) => {
      errors.push([site, e.message?.slice(0, 330)])
      console.log('FAIL', site, e.message?.slice(0, 180))
    }
    page.on('pageerror', problem)
    page.on('console', (m) => {
      if (m.type() === 'error') console.log('console', site, m.text().slice(0, 160))
    })
    const shot = (label) => page.screenshot({ path: folder + site + '-' + label + '.png' })
    try {
      for (const lang of quick ? langs.slice(0, 1) : langs) {
        await page.goto(base + '/' + dir + '/?lang=' + lang, { timeout: 45000 })
        await page.waitForSelector('#v-launch')
        const lab = page.locator('#v-studio'),
          output = lab.locator('main pre').first()
        for (const [width, height] of sizes.slice(0, quick ? 2 : 6)) {
          await page.setViewportSize({ width, height })
          const bounds = await page.evaluate(() => {
            let r = document.querySelector('#v-launch').getBoundingClientRect()
            return [r.left, r.right, document.documentElement.scrollWidth]
          })
          assert.ok(
            bounds[0] >= 0 && bounds[1] <= width + 2 && bounds[2] <= width + 2,
            'viewport ' + width + ' ' + bounds,
          )
          if (lang === 'zh-Hans' && width < 1400 && width !== 1024 && width !== 768)
            await shot('base' + width)
          await page.locator('#v-launch').click()
          await lab.waitFor({ state: 'visible' })
          if (site === 'cyb-math') {
            assert.ok((await lab.locator('.item').count()) >= 120)
            await lab.locator('input[type=search]').fill('RREF')
            assert.ok(await lab.locator('.item').count())
          } else {
            await page.waitForFunction(
              () => {
                let r = document.querySelector('#v-studio').shadowRoot
                return r.querySelector('main pre,main .docPart,main .bad')
              },
              {},
              { timeout: 20000 },
            )
            const err = await lab.locator('main .bad').allTextContents()
            assert.equal(err.length, 0, err.join(' '))
            const overflow = await lab
              .locator('header,aside,main,.shell')
              .evaluateAll((els) =>
                els
                  .filter((e) => e.scrollWidth > e.clientWidth + 3)
                  .map((e) => [e.tagName, e.scrollWidth, e.clientWidth]),
              )
            assert.deepEqual(overflow, [], 'overflow ' + width + ' ' + JSON.stringify(overflow))
            if (lang === 'zh-Hans' && [390, 1366].includes(width) && site === '3d') {
              const graph = lab.locator('canvas').first()
              await graph.scrollIntoViewIfNeeded()
              const before = PNG.sync.read(await graph.screenshot()),
                set = new Set()
              for (let i = 0; i < before.data.length; i += 100) set.add(before.data.readUInt32BE(i))
              assert.ok(set.size > 16, '3D blank')
              const box = await graph.boundingBox()
              await page.mouse.move(box.x + box.width * 0.4, box.y + 100)
              await page.mouse.down()
              await page.mouse.move(box.x + box.width * 0.65, box.y + 120, { steps: 5 })
              await page.mouse.up()
              const after = PNG.sync.read(await graph.screenshot())
              assert.ok(!before.data.equals(after.data), 'static canvas')
            }
          }
          if (lang === 'zh-Hans' && [390, 1366, 320].includes(width)) await shot('lab' + width)
          await lab.locator('header button').first().click()
          await lab.waitFor({ state: 'hidden' })
          passes.push([site, lang, width, 'open + inspect + return'])
        }
        if (site !== 'cyb-math' && !quick) {
          await page.locator('#v-launch').click()
          for (const mode of sites[site][3]) {
            await lab.locator('#mode').selectOption(mode[0])
            await page.waitForFunction(() => {
              const root = document.querySelector('#v-studio').shadowRoot
              return !root.querySelector('button.main')?.disabled && !root.querySelector('.stale')
            })
            assert.equal(
              await lab.locator('main .bad').count(),
              0,
              mode[0] + ' ' + (await lab.locator('main').innerText()).slice(0, 150),
            )
            if (site !== 'latex') assert.ok(await output.count(), mode[0])
            passes.push([site, lang, mode[0], 'calculate'])
          }
          await lab.locator('#input').fill(site === 'latex' ? '$$x^3$$' : '??')
          await page.waitForTimeout(600)
          if (site !== 'latex') await lab.locator('main .bad').waitFor()
          await lab.locator('#input').fill(entries(site).at(-1).t)
          await page.waitForTimeout(800)
          assert.equal(await lab.locator('main .bad').count(), 0)
          passes.push([site, lang, 'error recovery'])
        }
      }
    } catch (e) {
      problem(e)
      await shot('error').catch(() => {})
    }
    await page.close()
    console.log('Checked', site, passes.length)
  }
} finally {
  await browser.close()
  server.close()
}
console.log('Passed', passes.length, 'failures', errors.length)
fs.writeFileSync(
  folder + (quick ? 'smoke' : 'journeys') + '.json',
  JSON.stringify({ passes, errors }, null, 2),
)
if (errors.length) process.exitCode = 1

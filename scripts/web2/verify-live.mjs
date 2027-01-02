import fs from 'node:fs'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
const { sites, artifacts } = JSON.parse(fs.readFileSync('release/release.json'))
const full = process.argv.includes('--files')
const selected = process.argv.slice(2).filter((x) => !x.startsWith('--'))
const result = { ok: [], failed: [] }
async function check(label, fn) {
  let error
  for (let i = 0; i < 3; i++) {
    try {
      const info = await fn()
      result.ok.push({ label, info })
      console.log('PASS', label, info)
      return
    } catch (e) {
      error = e
      if (i < 2) await new Promise((resolve) => setTimeout(resolve, 1500 * (i + 1)))
    }
  }
  result.failed.push([label, error.message.slice(0, 200)])
  console.log('FAIL', label, error.message.slice(0, 200))
  process.exitCode = 1
}
const get = (url, opt = {}) =>
  fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(90000), ...opt })
async function read(url) {
  const response = await get(url)
  assert.equal(response.status, 200, url + ' ' + response.status)
  return await response.text()
}
const sha = (t) => createHash('sha256').update(t).digest('hex')
const clean = (t) => t.replaceAll('\r\n', '\n')
const closed = (html) =>
  assert.ok(!/data-fqcc-volunteer|加入志愿计算|href=["'][^"']*volunteer/i.test(html), 'volunteer link')
for (const { project, domain, directory } of sites) {
  if (selected.length && !selected.includes(project)) continue
  await check(domain, async () => {
    const base = 'https://' + domain + '/',
      local = 'outputs/pages/' + directory + '/'
    const html = await read(base)
    closed(html)
    const original = fs.readFileSync(local + 'index.html', 'utf8')
    if (original.includes('cybcyb666@qq.com')) {
      assert.ok(html.includes('cybcyb666@qq.com') && !html.includes('__cf_email__'), 'contact')
    }
    const extract = (t) => t.match(/<script data-Web2="[^"]+">([\s\S]*?)<\/script>/)?.[1]
    assert.ok(extract(html), 'missing workbench')
    assert.equal(sha(clean(extract(html))), sha(clean(extract(original))))
    const files = [
      'sw.js',
      ...new Set(original.match(/(?:engine|python)-[a-f0-9]{12}\.(?:json|js)\b/g) || []),
    ]
    for (const name of files) {
      const body = await read(base + name)
      assert.equal(sha(body), sha(fs.readFileSync(local + name)), name)
    }
    const legacy = await get('https://' + project + '.pages.dev/?lang=en')
    assert.ok([301, 302, 307, 308].includes(legacy.status), 'legacy ' + legacy.status)
    assert.equal(legacy.headers.get('location'), base + '?lang=en')
    const normalized = (text) => clean(text).replace(/<!--\/?email_off-->/g, '')
    assert.equal(sha(normalized(html)), sha(normalized(original)), 'HTML mismatch')
    return (
      'HTML verified' +
      ', ' +
      files.join(' + ') +
      ', redirect ' +
      legacy.status
    )
  })
}
if (!selected.length || selected.includes('aux')) {
  for (const host of ['home', 'about', 'download']) {
    await check(host, async () => {
      for (const lang of ['zh-Hans', 'zh-Hant', 'en']) {
        const html = await read('https://' + host + '.cyb-math.cn/?lang=' + lang)
        closed(html)
        if (host === 'download') {
          const status = { 'zh-Hans': '尚未开放安装', 'zh-Hant': '尚未開放安裝', en: 'Not yet installable' }[lang]
          assert.ok(html.includes('data-cyb-harmony-progress') && html.includes(status), 'Harmony status ' + lang)
          assert.ok(html.includes('github.com/cyb430/cyb-math/tree/main/work/cyb-math-harmony'))
          assert.ok(!html.includes('href="/files/CYB-Math-Harmony'), 'Unsigned download')
          for (const artifact of artifacts) {
            assert.ok(html.includes('href="/files/' + artifact.fileName + '"'), artifact.id + ' link')
            assert.ok(html.includes(artifact.sha256), artifact.id + ' digest')
          }
        }
      }
      return '3 languages'
    })
  }
  await check('volunteer', async () => {
    const base = 'https://cyb-math.cn/volunteer/'
    const r = await get(base)
    assert.equal(r.status, 410)
    assert.ok((await r.text()).includes('项目已结束'))
    assert.equal((await (await get(base + 'api/availability')).json()).applications_open, false)
    assert.equal((await get(base + 'api/apply')).status, 410)
    return '410, closed'
  })
  for (const a of artifacts)
    await check(a.id, async () => {
      const url = 'https://download.cyb-math.cn/files/' + a.fileName
      const head = await get(url, { method: 'HEAD' })
      assert.equal(head.status, 200)
      assert.equal(Number(head.headers.get('content-length')), a.bytes)
      const range = await get(url, { headers: { Range: 'bytes=0-15' } })
      assert.equal(range.status, 206)
      assert.equal((await range.arrayBuffer()).byteLength, 16)
      if (!full) return 'HEAD + range'
      const hash = createHash('sha256')
      const size = 4 * 1024 * 1024
      async function part(start) {
        const end = Math.min(start + size, a.bytes) - 1
        for (let retry = 0; ; retry++) {
          try {
            const r = await get(url, { headers: { Range: 'bytes=' + start + '-' + end } })
            assert.equal(r.status, 206)
            assert.equal(r.headers.get('content-range'), 'bytes ' + start + '-' + end + '/' + a.bytes)
            const data = Buffer.from(await r.arrayBuffer())
            assert.equal(data.length, end - start + 1)
            return data
          } catch (e) {
            if (retry >= 2) throw e
          }
        }
      }
      for (let i = 0; i < a.bytes; i += 4 * size) {
        const batch = []
        for (let j = i; j < a.bytes && j < i + 4 * size; j += size) batch.push(part(j))
        for (const data of await Promise.all(batch)) hash.update(data)
        console.log(a.id, Math.min(i + 4 * size, a.bytes), '/', a.bytes)
      }
      const digest = hash.digest('hex')
      assert.equal(digest, a.sha256.toLowerCase())
      return digest
    })
}
fs.mkdirSync('test-results/web2', { recursive: true })
fs.writeFileSync(
  'test-results/web2/verify-' + (selected.join('_') || 'all') + '.json',
  JSON.stringify(result, null, 2),
)
console.log(result.ok.length, 'passed,', result.failed.length, 'failed')

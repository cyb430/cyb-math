import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const { sites } = require('../../release/release.json')
const retirement = process.argv.includes('--retirement')
const cli =
  process.env.CYB_WRANGLER ||
  path.resolve('work/cyb-math-download/node_modules/wrangler/wrangler-dist/cli.js')
const args = process.argv.slice(2).filter((s) => !s.startsWith('--'))
const sha = spawnSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).stdout.trim()
if (!/^[a-f0-9]{40}$/.test(sha)) throw Error('Check Git HEAD')
fs.mkdirSync('test-results/web2', { recursive: true })
const file = 'test-results/web2/' + sha + '.json'
let log = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : {}
for (const { project, directory, domain } of [
  ...(retirement ? sites : [...sites.slice(1), sites[0]]),
  ...(retirement ? [{ project: 'cyb-math-download' }, { project: 'cyb-personal-home' }] : []),
]) {
  if (args.length && !args.includes(project)) continue
  if (log[project]?.ok && !process.argv.includes('--repeat')) continue
  const folder = (retirement ? 'outputs/retirement/' : 'outputs/pages/') + directory
  const html = fs.readFileSync(
    directory
      ? folder + '/index.html'
      : project === 'cyb-personal-home'
        ? 'work/cyb-personal-home/public/index.html'
        : 'work/cyb-math-download/src/index.ts',
    'utf8',
  )
  if (/data-fqcc-volunteer|加入志愿计算/.test(html) || (!retirement && !html.includes('CYB_WEB2_START')))
    throw Error(project + ' unexpected build')
  const options = directory
    ? [
        'pages',
        'deploy',
        folder,
        '--project-name',
        project,
        '--branch',
        'main',
        '--commit-hash',
        sha,
        '--commit-dirty=true',
      ]
    : ['deploy', '--config', 'work/' + project + '/wrangler.jsonc']
  console.log('Deploy', project)
  const result = spawnSync(process.execPath, [cli, ...options], {
    env: {
      ...process.env,
      CI: 'true',
      WRANGLER_SEND_METRICS: 'false',
      WRANGLER_LOG_PATH: path.resolve('.wrangler/logs'),
    },
    encoding: 'utf8',
    timeout: 145000,
    windowsHide: true,
  })
  const output = result.stdout + result.stderr
  const link = output.match(
    /https:\/\/[a-f0-9]+\.[a-z0-9-]+\.pages\.dev|Current Version ID: [a-f0-9-]+/,
  )?.[0]
  const ok = !!link && (result.status === 0 || result.error?.code === 'ETIMEDOUT')
  log[project] = { ok, link, domain, sha }
  fs.writeFileSync(file, JSON.stringify(log, null, 2))
  console.log(project, ok, link || output.slice(-900))
  if (!ok) process.exitCode = 1
}

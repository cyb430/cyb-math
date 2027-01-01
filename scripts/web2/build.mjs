import fs from 'node:fs'
import { buildSync } from 'esbuild'
import { Converter } from 'opencc-js'
import { createHash } from 'node:crypto'
const root = 'scripts/web2/'
const read = (f) => fs.readFileSync(f, 'utf8')
const write = (f, s) => fs.writeFileSync(f, s)
const tc = Converter({ from: 'cn', to: 'tw' })
const { sites } = JSON.parse(read('release/release.json'))
const inline = (s) => s.replace(/<\/script/gi, '<\\/script')
const bundle = (entry, define = {}) =>
  buildSync({
    entryPoints: [root + entry],
    define,
    bundle: true,
    minify: true,
    format: 'iife',
    write: false,
    legalComments: 'inline',
    target: 'chrome100',
    supported: { 'template-literal': false },
  }).outputFiles[0].text
const engine = inline(bundle('worker.mjs'))
const cube = inline(bundle('cube.mjs'))
const appSrc = ['app.mjs', 'catalog.mjs', 'visual.mjs', 'document.mjs']
  .map((f) => read(root + f))
  .join('\n')
const zh = [...new Set(appSrc.match(/[\u3400-\u9fff]+/g))]
const dict = Object.fromEntries(zh.map((s) => [s, tc(s)]))
const app = inline(
  bundle('app.mjs', {
    TRAD: JSON.stringify(dict),
    UI_CSS: JSON.stringify(read(root + 'studio.css')),
    DOMAINS: JSON.stringify(
      Object.fromEntries(sites.map((s) => [s.directory.replace(/^math-/, ''), s.domain])),
    ),
  }),
)
const styles = read(root + 'base.css')
const out = 'outputs/pages'
const digest = (s) => createHash('sha256').update(s).digest('hex').slice(0, 12)
const notices = fs
  .readdirSync('node_modules')
  .filter((d) =>
    [
      'mathjs',
      'nerdamer',
      'fraction.js',
      'ml-matrix',
      'katex',
      'three',
      'lucide',
      'opencc-js',
      'complex.js',
      'decimal.js',
      'typed-function',
      'javascript-natural-sort',
      'escape-latex',
      'tiny-emitter',
      'seedrandom',
      'fraction.js',
      'is-any-array',
      'ml-array-rescale',
      'ml-array-min',
      'ml-array-max',
    ].includes(d),
  )
  .map((d) => {
    const f = fs.readdirSync('node_modules/' + d).find((f) => /^license(\.|$)/i.test(f))
    return (
      d +
      '\n' +
      (f
        ? read('node_modules/' + d + '/' + f)
        : JSON.parse(read('node_modules/' + d + '/package.json')).license)
    )
  })
  .join('\n\n')
write('docs/WEB2_NOTICES.txt', notices)
for (const { directory: d } of sites) {
  const id = d.replace(/^math-/, ''),
    dir = 'sites/' + d,
    dst = out + '/' + d
  let html = read(dir + '/index.html').replace(
    /\n?<!-- CYB_WEB2_START -->[\s\S]*?<!-- CYB_WEB2_END -->\n?/,
    '',
  )
  html = html.replace(
    /(<meta http-equiv="Content-Security-Policy" content=")([^"]+)"/i,
    (_, start, csp) =>
      start +
      csp
        .replace(/worker-src[^;]*;?\s*/g, '')
        .replace('connect-src blob:', "connect-src 'self' blob:")
        .replace(/;?\s*$/, "; worker-src 'self' blob:;") +
      '"',
  )
  if (id === 'geometry' && !html.includes('clicked?.cybFixed'))
    html = html
      .replace(
        'isDragging = true; dragStart = pos;',
        'if (clicked?.cybFixed) return;\n      isDragging = true; dragStart = pos;',
      )
      .replaceAll('dragTargets.forEach(', 'dragTargets.filter(p=>!p.cybFixed).forEach(')
  if (!html.includes('window.cybStudioHash='))
    html = html.replace(
      '</head>',
      "<script>if(location.hash.startsWith('#studio=')){window.cybStudioHash=location.hash;history.replaceState(null,'',location.pathname+location.search)}</script></head>",
    )
  if (id === 'equation')
    html = html.replaceAll(
      "document.querySelectorAll('nav button')",
      "document.querySelectorAll('nav button[data-p]')",
    )
  if (id === 'plotter' && !html.includes('if (f.cybLock) return;'))
    html = html.replace('  f.color = curColor;', '  if (f.cybLock) return;\n  f.color = curColor;')
  if (id === 'plotter' && !html.includes('vLayerMenu')) {
    html = html
      .replaceAll(
        'for (const f of App.functions) {',
        'for (const f of App.functions) {\n    if(f.cybOff)continue;',
      )
      .replaceAll(
        'App.functions.filter(f => { try',
        'App.functions.filter(f => { if(f.cybOff)return false; try',
      )
      .replace(
        'computeSnapPoints(App.functions,',
        'computeSnapPoints(App.functions.filter(f=>!f.cybOff),',
      )
      .replace(
        'raw: f.raw, color: f.color',
        'raw: f.raw, cybOff:!!f.cybOff, cybLock:!!f.cybLock, color: f.color',
      )
      .replace(
        'raw: f.raw, color: safeColor',
        'raw: f.raw, cybOff:!!f.cybOff, cybLock:!!f.cybLock, color: safeColor',
      )
      .replace(
        'ul.appendChild(li);\n  });\n  updateIntSelectors();',
        'ul.appendChild(li);\n    window.vLayerMenu?.(li,f,i,App,renderList,redraw);\n  });\n  updateIntSelectors();',
      )
      .replace(
        'App.functions.splice(App.selectedIndex, 1);',
        'if (App.functions[App.selectedIndex]?.cybLock) return;\n  App.functions.splice(App.selectedIndex, 1);',
      )
      .replace('App.functions = [];', 'App.functions = App.functions.filter(f=>f.cybLock);')
  }
  if (id === 'latex')
    html = html
      .replace('>XeLaTeX</option>', '>KaTeX · Unicode</option>')
      .replace('>pdfLaTeX</option>', '>KaTeX · ASCII</option>')
      .replace('默认 XeLaTeX · 本地运行', 'KaTeX · 本地运行')
      .replace('>编译器</label>', '>KaTeX</label>')
  const three = id === 'linear' ? '<script>' + cube + '</script>' : ''
  const pack = !['cyb-math', 'latex'].includes(id)
  const block = (online) =>
    '<!-- CYB_WEB2_START --><style>' +
    styles +
    '</style>' +
    three +
    (pack
      ? '<script id="web2engine" type="text/plain" ' +
        (online ? 'data-file="engine-' + digest(engine) + '.js"' : '') +
        '>' +
        (online ? '' : engine) +
        '</script>'
      : '') +
    '<script data-Web2="' +
    id +
    '">' +
    app +
    '</script><!-- CYB_WEB2_END -->'
  function inject(online) {
    const idx = html.lastIndexOf('</body>')
    if (idx < 0) throw Error(d)
    return html.slice(0, idx) + block(online) + html.slice(idx)
  }
  const offline = inject(false)
  write(dir + '/index.html', offline)
  write('work/cyb-math-exe-offline/sites/' + d + '/index.html', offline)
  fs.mkdirSync(dst, { recursive: true })
  for (const f of fs.readdirSync(dir, { withFileTypes: true }))
    if (f.isFile() && f.name !== 'index.html') fs.copyFileSync(dir + '/' + f.name, dst + '/' + f.name)
  // The standalone pages do not allow Cloudflare's email decoder to run.
  // Keep only the public support address readable, including from the offline cache.
  let web = inject(true).replace(
    /<a href="mailto:cybcyb666@qq\.com">cybcyb666@qq\.com<\/a>|cybcyb666@qq\.com/g,
    '<!--email_off-->$&<!--/email_off-->',
  )
  if (pack) write(dst + '/engine-' + digest(engine) + '.js', engine)
  if (id === 'tools-pro') {
    const payload = {}
    for (const [key, part] of Object.entries({
      loaderJs: 'loader-js',
      asmJs: 'asm-js',
      wasmB64: 'wasm-b64',
      stdlibB64: 'stdlib-b64',
      lockB64: 'lock-b64',
    })) {
      web = web.replace(
        new RegExp('(<script type="text/plain" id="pyodide-' + part + '">)([\\s\\S]*?)(</script>)'),
        (_, head, body, end) => {
          payload[key] = body
          return head + end
        },
      )
      if (!payload[key]) throw Error(key)
    }
    web = web
      .replaceAll('运行时已内嵌于本文件，离线可用', '首次加载需联网，缓存后可离线使用')
      .replaceAll('运行时已内嵌，离线可用', '首次加载需联网，缓存后可离线使用')
      .replaceAll(
        'The runtime is embedded and works offline.',
        'The first load needs a connection. Cached files work offline.',
      )
      .replaceAll(
        'Embedded runtime works offline.',
        'The first load needs a connection. Cached files work offline.',
      )
      .replaceAll('執行時已內嵌於本檔案，離線可用', '首次載入需連網，快取後可離線使用')
      .replaceAll('執行時已內嵌，離線可用', '首次載入需連網，快取後可離線使用')
      .replaceAll('· Works offline ·', '· First load needs a connection ·')
      .replaceAll('· 離線可用 ·', '· 首次使用需連網 ·')
      .replaceAll('正在初始化内嵌 Python', '正在加载 Python')
      .replaceAll('· 离线可用 ·', '· 首次使用需联网 ·')
    const data = JSON.stringify(payload),
      name = 'python-' + digest(data) + '.json'
    write(dst + '/' + name, data)
    web = web
      .replace(
        'w.postMessage(msg);',
        'fetch("./' +
          name +
          '").then(r=>{if(!r.ok)throw Error();return r.json()}).then(pkg=>{if(PY.worker===w)w.postMessage(Object.assign(msg,pkg))}).catch(()=>{if(PY.worker===w){teardownWorker();setStatus("Python · offline / retry","err");print("Python 资源未缓存，请联网重试 / Reconnect and retry.","err")}});',
      )
      .replaceAll('运行时已内嵌在本文件中，', '运行环境按需下载，')
      .replaceAll('The runtime is embedded in this file;', 'The runtime downloads on demand.')
      .replaceAll('執行時已內嵌在本檔案中，', '執行環境按需下載，')
      .replaceAll('无需联网', '首次需联网')
      .replaceAll('no internet connection is required', 'a connection is needed on first use')
      .replaceAll('無需聯網', '首次需連網')
  }
  for (const f of fs.readdirSync(dst))
    if (/^(?:engine|python)-[0-9a-f]{12}\.(?:js|json)$/.test(f) && !web.includes(f))
      fs.unlinkSync(dst + '/' + f)
  write(dst + '/index.html', web)
  write(dst + '/licenses.txt', notices)
  write(dst + '/sw.js', read(root + 'sw.js').replaceAll('BUILD_ID', digest(web + read(root + 'sw.js'))))
  console.log(d, Buffer.byteLength(web), 'bytes')
}

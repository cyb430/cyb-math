import { sites, entries } from './catalog.mjs'
import { chart, threePanel } from './visual.mjs'
import { docActions, renderMath, preview } from './document.mjs'
import { PanelLeft } from 'lucide'
import {
  createElement,
  FlaskConical,
  BookOpen,
  FolderOpen,
  X,
  Copy,
  Download,
  Maximize,
  Play,
  Square,
  Save,
  Share2,
  Upload,
  Undo2,
  Redo2,
  Sun,
  HelpCircle,
  Keyboard,
  Plus,
  Table2,
  ClipboardPaste,
  Lock,
  LockOpen,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
} from 'lucide'
const id = document.currentScript.getAttribute('data-Web2'),
  home = id === 'cyb-math'
const $ = (q) => document.querySelector(q)
const src = $('#web2engine')
const trad = TRAD
const urls = DOMAINS
const tr = (s) => {
  let [zh, en] = String(s).split('|')
  const lang = $('#cyb-language-switcher select')?.value || document.documentElement.lang
  return lang === 'en'
    ? en || zh
    : lang === 'zh-Hant'
      ? zh.replace(/[\u3400-\u9fff]+/g, (t) => trad[t] || t)
      : zh
}
function el(tag, cls = '', text = '') {
  const e = document.createElement(tag)
  e.className = cls
  e.textContent = tr(text)
  return e
}
const icon = (i) =>
  createElement(i, { width: 18, height: 18, 'stroke-width': 1.8, 'aria-hidden': 'true' })
function button(label, action, i, cls = '') {
  const b = el('button', cls)
  b.type = 'button'
  b.title = b.ariaLabel = tr(label)
  if (i) b.append(icon(i))
  if (cls !== 'icon') b.append(el('span', 'caption', label))
  b.onclick = action
  return b
}
function row(...children) {
  const r = el('div', 'row')
  r.append(...children)
  return r
}
function addLabel(node, label, target) {
  const e = el('label', '', label)
  e.htmlFor = target.id
  node.append(e, target)
  return e
}
function download(name, content, type = 'text/plain') {
  const a = el('a')
  a.href = URL.createObjectURL(new Blob([content], { type }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 3000)
}
function keyset(area, host, values) {
  const keys = el('div', 'keys')
  for (const token of values.split(' ')) {
    const b = button(token, () => insert(area, token))
    b.onpointerdown = (e) => e.preventDefault()
    keys.append(b)
  }
  host.append(keys)
  return keys
}
function insert(area, value) {
  let i = area.selectionStart ?? area.value.length,
    j = area.selectionEnd ?? i
  const t = area.value.slice(i, j),
    q = value.replace('()', '(' + t + ')').replace('{}', '{' + t + '}')
  area.focus()
  area.setRangeText(q, i, j, 'end')
  if (!t && /[({][)}]/.test(q))
    area.setSelectionRange(i + q.search(/[({][)}]/) + 1, i + q.search(/[({][)}]/) + 1)
  area.dispatchEvent(new Event('input', { bubbles: true, composed: true }))
}
const symbols = 'π √() ^2 ^() / × ( ) sin() cos() tan() log() abs() exp() ≤ ≥ ∑ ∫ ∞ θ α β'
const texKeys =
  '\\frac{}{} \\sqrt{} ^{} _{} \\pi \\int \\sum \\infty \\alpha \\beta \\theta \\le \\ge \\cdot'
const labelFor = (s) => sites[s]?.[0] || 'CYB Math'
const modeFor = (q) => sites[q.site]?.[3].find((v) => v[0] === q.mode)
const nativeMobile = () => !!(window.CYBNative || window.CYBHarmony || window.CYBApp || window.Capacitor?.isNativePlatform?.())
const base = (site) => {
  if (nativeMobile()) {
    const file = site === 'cyb-math' ? 'index' : site === 'geometry' ? 'math-geometry-theorems' : 'math-' + site
    return new URL(file + '.html', location.href)
  }
  if (location.protocol === 'cyb-math:') {
    const host = site === 'cyb-math' ? 'main' : site === 'tools-pro' ? 'tools' : site
    return new URL('cyb-math://' + host + '/')
  }
  if (location.protocol === 'file:' && location.pathname.endsWith('/index.html') && !window.CYBNative)
    return new URL('../' + (site === 'cyb-math' ? site : 'math-' + site) + '/index.html', location.href)
  if (window.CYBNative || /\/(?:harmony|android)\//.test(location.pathname))
    return new URL((site === 'cyb-math' ? 'index' : 'math-' + site) + '.html', location.href)
  if (['localhost', '127.0.0.1'].includes(location.hostname) && location.pathname.split('/').length > 2)
    return new URL('/' + (site === 'cyb-math' ? site : 'math-' + site) + '/', location.origin)
  return new URL('https://' + urls[site] + '/')
}
function valid(q) {
  return (
    q &&
    typeof q.site === 'string' &&
    Object.hasOwn(sites, q.site) &&
    modeFor(q) &&
    typeof q.t === 'string' &&
    q.t.length <= 80000 &&
    typeof q.p === 'string' &&
    q.p.length <= 4000 &&
    Number.isFinite(q.k) &&
    (!q.note || (typeof q.note === 'string' && q.note.length < 10001))
  )
}
function route(q, shared = false) {
  const u = shared ? new URL('https://' + urls[q.site] + '/') : base(q.site)
  u.searchParams.set('lang', $('#cyb-language-switcher select')?.value || 'zh-Hans')
  u.hash = 'studio=' + encodeURIComponent(JSON.stringify(q))
  return u.toString()
}
const read = (k, fallback) => {
  try {
    return JSON.parse(localStorage.getItem('studio2:' + k)) ?? fallback
  } catch {
    return fallback
  }
}
const store = (k, x) => {
  try {
    localStorage.setItem('studio2:' + k, JSON.stringify(x))
    return true
  } catch {
    return false
  }
}
function shadow(name) {
  const root = el('div')
  root.id = name
  root.dataset.cybI18nIgnore = ''
  root.hidden = true
  document.body.append(root)
  const shadow = root.attachShadow({ mode: 'open' })
  shadow.append(el('style'))
  shadow.querySelector('style').textContent = UI_CSS
  return shadow
}
const studio = shadow('v-studio'),
  root = studio.host
const toast = el('div', 'toast')
toast.role = 'status'
toast.hidden = true
let msgTimer
function say(t) {
  toast.textContent = tr(t)
  toast.hidden = false
  clearTimeout(msgTimer)
  msgTimer = setTimeout(() => (toast.hidden = true), 3200)
}
const copy = async (value) => {
  try {
    if (!value) throw Error()
    await navigator.clipboard.writeText(value)
    say('已复制|Copied')
  } catch {
    const f = el('textarea')
    f.value = value || ''
    toast.replaceChildren(f)
    toast.hidden = false
    f.select()
    f.onblur = () => (toast.hidden = true)
  }
}
const cfg = sites[id],
  isDoc = id === 'latex'
const area = el('textarea'),
  p = el('input'),
  k = el('input'),
  knob = el('input'),
  note = el('textarea'),
  mode = el('select'),
  run = button('计算|Calculate', () => calculate(), Play, 'main'),
  out = el('div'),
  actions = el('div', 'actions'),
  visual = el('div', 'canvasArea'),
  editor = el('aside'),
  resultPanel = el('main'),
  resultHeader = el('div', 'strip'),
  previewEl = el('div', 'math'),
  status = el('div', 'hint'),
  doc = el('div', 'doc')
const shell = el('div', 'shell'),
  layout = el('div', 'layout'),
  library = el('div', 'libwrap'),
  modal = el('div', 'library')
let charts = [],
  worker,
  workerUrl,
  pending = 0,
  current = null,
  timer,
  timeout,
  previous,
  undo = [],
  redo = [],
  tables = [],
  kind = 'line',
  ortho = false,
  book = [],
  transient = false,
  playTimer
const persisted = read('book', [])
if (Array.isArray(persisted) && persisted.every(valid)) book = persisted
function keepBook() {
  if (!store('book', book)) say('本机空间不足，请导出项目|Storage is full. Export your notebook.')
}
function addPage() {
  if (book.length >= 100) return say('每个项目最多 100 页|Up to 100 pages')
  book.push(data())
  say('已加入当前项目|Added to notebook')
  keepBook()
}
const data = () => ({
  site: id,
  mode: mode.value,
  t: area.value,
  p: p.value,
  k: Number(k.value),
  note: note.value,
})
const draft = () => read(id, null)
function saveDraft() {
  if (!home && !transient && !store(id, data()))
    say('草稿未保存，请导出项目|Export project to keep changes')
}
function clearVisual() {
  charts.forEach((c) => c?.destroy?.())
  charts = []
  tables = []
  resultPanel.querySelector('[data-brief]')?.remove()
  visual.replaceChildren()
  actions.replaceChildren()
  out.replaceChildren()
  doc.replaceChildren()
}
function cancel() {
  ++pending
  clearTimeout(timeout)
  clearTimeout(timer)
  worker?.terminate()
  worker = null
  run.disabled = false
  stop.hidden = true
}
const stop = button(
  '取消|Cancel',
  () => {
    cancel()
    status.textContent = tr('已取消|Cancelled')
  },
  Square,
)
function close() {
  clearInterval(playTimer)
  cancel()
  clearVisual()
  root.hidden = true
  root.classList.remove('wide')
  window.dispatchEvent(new Event('cyb-studio-state'))
  library.hidden = true
  for (const e of document.querySelectorAll('[data-v-inert]')) {
    e.inert = false
    delete e.dataset.vInert
  }
  if (location.hash.startsWith('#studio='))
    window.history.replaceState(null, '', location.pathname + location.search)
  launch.focus({ preventScroll: true })
  window.dispatchEvent(new Event('resize'))
}
function activate() {
  root.hidden = false
  window.dispatchEvent(new Event('cyb-studio-state'))
  library.hidden = true
  for (const e of document.body.children)
    if (e !== root && !e.inert && !['STYLE', 'SCRIPT'].includes(e.tagName)) {
      e.inert = true
      e.dataset.vInert = ''
    }
  $('#v-keys')?.setAttribute('hidden', '')
}
function load(q, save = true) {
  if (!valid(q)) return say('项目格式有误|Invalid project')
  if (q.site !== id) {
    const url = route(q)
    if (url.length > 45000) return say('内容较大，请导出项目|Export this large project')
    location.href = url
    return
  }
  activate()
  transient = !save
  mode.value = q.mode
  area.value = q.t
  p.value = q.p
  k.value = q.k
  note.value = q.note || ''
  config()
  if (save) saveDraft()
  previous = data()
  calculate()
  editor.scrollTop = resultPanel.scrollTop = 0
}
function config() {
  const m = mode.value,
    def = modeFor(data()),
    whole = ['fit', 'weight', 'formula', 'web', 'monte'].includes(m) || id === 'fourier'
  p.hidden = paramLabel.hidden = !def[3]
  paramLabel.textContent = tr(
    {
      system: '初值 x, y [, z]|Initial x, y [, z]',
      ode: '起止 x、初值 y、v|Start, end, initial y, v',
      unit: '目标单位|Target unit',
      web: '递推函数 f(x)|Iteration f(x)',
      synthetic: '除式 x − a 中的 a|Divisor x − a',
      taylor: '展开点 x, y|Center x, y',
      piece: '左端、右端、分段点|Left, right, split',
      manual: cfg[1],
    }[m] || cfg[1],
  )
  k.type = 'number'
  k.step = knob.step = whole ? '1' : '0.05'
  knob.min = whole ? (m === 'monte' ? 50 : 1) : m === 'locus' ? 0 : -5
  knob.max = ['fit', 'weight'].includes(m)
    ? 6
    : m === 'monte'
      ? 10000
      : whole
        ? m === 'web'
          ? 150
          : 128
        : 5
  knob.value = k.value
  kWrap.hidden =
    !whole && !['plotter', 'complex', '3d', 'equation'].includes(id) && !['locus', 'calc'].includes(m)
  kLabel.textContent = tr(
    ['fit', 'weight'].includes(m)
      ? '次数|Degree'
      : whole
        ? '项数 / 采样数|Terms / samples'
        : m === 'contour'
          ? '截面 z|Level z'
          : 'a',
  )
  editTable.hidden = !(id === 'linear' || id === 'geometry' || ['scatter', 'fit'].includes(m))
  grid.replaceChildren()
  grid.hidden = true
  sourceLabel.textContent = tr(
    {
      linear: '矩阵或数据 · 每行一组|Matrix or data · one row per line',
      geometry: '点坐标 · 每行 x y|Points · x y per row',
      latex: '文档源码|Document source',
      sequence: '数值或通项|Values or formula',
      theory: '整数|Integers',
      fourier: '信号|Signal',
      'tools-pro': '表达式或数据|Expression or data',
      '3d': '曲面或向量表达式|Surface or vector expression',
    }[id] || '表达式|Expression',
  )
  if (m === 'system') sourceLabel.textContent = tr('每行一个方程|One equation per row')
  if (m === 'slope') paramLabel.textContent = tr('起止 x、初值 y|Start x, end x, initial y')
  if (m === 'manual')
    p.title = tr('例 2 1 -3 即 R₂ − 3R₁，同一行表示缩放|2 1 -3 adds −3R₁ to R₂. Equal indices scale.')
}
const stopTimer = () => {
  clearTimeout(timer)
  clearTimeout(timeout)
}
function changed() {
  current = null
  if (previous && JSON.stringify(previous) !== JSON.stringify(data())) {
    undo.push(previous)
    if (undo.length > 50) undo.shift()
    redo = []
  }
  previous = data()
  if (!transient) saveDraft()
  pending++
  stopTimer()
  run.disabled = false
  stop.hidden = true
  status.textContent = tr('输入已更改|Input changed')
  actions.hidden = true
  out.inert = true
  resultPanel.classList.add('stale')
  timer = setTimeout(calculate, isDoc ? 100 : 410)
}
function historyMove(from, to) {
  if (!from.length) return
  to.push(data())
  load(from.pop(), !transient)
}
const paramLabel = el('label'),
  sourceLabel = el('label'),
  kLabel = el('label'),
  kWrap = el('div'),
  grid = el('div', 'table edit'),
  editTable = button('表格输入|Grid', toggleGrid, Table2)
function toggleGrid() {
  if (!grid.hidden) {
    grid.hidden = true
    return
  }
  grid.hidden = false
  grid.replaceChildren()
  let a = area.value
    .trim()
    .split(/[;\n]/)
    .map((s) => s.trim().split(/[,\s]+/))
  if (a.length > 100 || a.some((v) => v.length > 15)) {
    say('表格编辑最多 100 行 15 列|Grid editor supports 100 × 15')
    return
  }
  const render = () => {
    grid.replaceChildren()
    const table = el('table'),
      cols = Math.max(...a.map((v) => v.length))
    a.forEach((r, i) => {
      const tr = table.insertRow()
      for (let j = 0; j < cols; j++) {
        const c = el('input')
        c.value = r[j] || ''
        c.ariaLabel = i + 1 + ', ' + (j + 1)
        c.oninput = () => {
          r[j] = c.value
          update()
        }
        c.onpaste = (e) => {
          const s = e.clipboardData.getData('text')
          if (!/[\t\n]/.test(s)) return
          e.preventDefault()
          const b = s
            .trim()
            .split(/\r?\n/)
            .map((x) => x.split('\t'))
          if (i + b.length > 100 || b.some((x) => x.length + j > 15)) return
          b.forEach((v, u) => v.forEach((x, l) => ((a[i + u] ??= [])[l + j] = x)))
          update()
          render()
        }
        tr.insertCell().append(c)
      }
    })
    grid.append(
      table,
      row(
        button(
          '添行|Row',
          () => {
            if (a.length < 100) {
              a.push(Array(cols).fill('0'))
              update()
              render()
            }
          },
          Plus,
        ),
        button(
          '添列|Column',
          () => {
            if (cols < 15) {
              a.forEach((r) => (r[cols] = '0'))
              update()
              render()
            }
          },
          Plus,
        ),
      ),
    )
  }
  const update = () => {
    area.value = a.map((r) => r.join('\t')).join('\n')
    changed()
  }
  render()
}
function openFile(accept, callback) {
  const input = el('input')
  input.type = 'file'
  input.accept = accept
  input.onchange = async () => {
    const f = input.files[0]
    if (!f) return
    try {
      if (f.size > 12 * 1024 * 1024) throw Error()
      await callback(await f.text())
    } catch {
      say('文件无效或过大|Invalid or oversized file')
    }
  }
  input.click()
}
function bookFile() {
  const pages = [...book]
  if (!home && !pages.some((q) => JSON.stringify(q) === JSON.stringify(data()))) pages.push(data())
  if (pages.length > 100) return say('每个项目最多 100 页|Up to 100 pages')
  if (!pages.length) return say('请先加入页面|Add a page first')
  download(
    'CYB-Math.cybmath.json',
    JSON.stringify({ format: 'CYB-Math-Project', version: 2, pages }),
    'application/json',
  )
}
function restoreFile() {
  if (nativeMobile()) return (window.CYBApp || window.CYBHarmony).openProject()
  openFile('.json', (raw) => {
    const obj = JSON.parse(raw)
    if (obj.version === 1 && window.CYBSession) {
      window.CYBSession.stage(raw)
      return
    }
    if (
      obj.format !== 'CYB-Math-Project' ||
      obj.version !== 2 ||
      !Array.isArray(obj.pages) ||
      !obj.pages.length ||
      obj.pages.length > 100 ||
      !obj.pages.every(valid)
    )
      throw Error()
    const additions = obj.pages.filter((q) => !book.some((b) => JSON.stringify(q) === JSON.stringify(b)))
    if (book.length + additions.length > 100)
      return say('合并后超过 100 页，请先整理项目|Merge would exceed 100 pages')
    book.push(...additions)
    keepBook()
    collection('book')
  })
}
async function snapshots(add) {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('cyb-studio-v2', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('versions', { autoIncrement: true })
    req.onerror = () => reject(req.error)
    req.onsuccess = () => {
      const db = req.result,
        tx = db.transaction('versions', add ? 'readwrite' : 'readonly'),
        s = tx.objectStore('versions')
      if (add) s.add({ ...add, saved: Date.now() })
      const a = s.getAll()
      tx.oncomplete = () => {
        db.close()
        resolve(a.result.filter(valid).reverse())
      }
      tx.onerror = () => reject(tx.error)
    }
  })
}
function item(q, title) {
  const b = button(
    '',
    () => {
      if (mode.value && id === q.site) undo.push(data())
      load(q)
    },
    null,
    'item',
  )
  b.replaceChildren(el('strong', '', title || labelFor(q.site)), el('code'))
  b.lastChild.textContent = q.t
  b.title = q.t
  b.ariaLabel = b.textContent
  return b
}
async function collection(which = 'cases', query = '') {
  activate()
  library.hidden = false
  modal.replaceChildren()
  const search = el('input')
  search.type = 'search'
  search.value = query
  search.placeholder = tr('搜索功能、案例或公式|Find a tool, example or formula')
  const nav = row(
    button('案例库|Examples', () => collection()),
    button('项目版本|Versions', () => collection('saved')),
    button('项目页|Notebook', () => collection('book')),
    button('导入项目|Import', restoreFile, Upload),
    button('导出项目|Export', bookFile, Download),
    button(
      '返回|Back',
      () => {
        if (home || !mode.value) close()
        else library.hidden = true
      },
      X,
    ),
  )
  const list = el('div')
  modal.append(nav, search, list)
  if (which !== 'cases') {
    try {
      const a = which === 'book' ? book : await snapshots()
      if (!a.length) list.append(el('p', 'hint', '暂无项目|No saved projects'))
      function filterSaved() {
        list.replaceChildren()
        const query = search.value.trim().toLowerCase()
        for (const q of a) {
          const name =
            tr(labelFor(q.site)) +
            ' ' +
            (q.saved ? new Date(q.saved).toLocaleString() : tr(modeFor(q)[1]))
          if (!(name + ' ' + q.t + ' ' + (q.note || '')).toLowerCase().includes(query)) continue
          const b = item(q, name)
          if (which === 'book') {
            const remove = button(
              '移出|Remove',
              () => {
                const i = book.indexOf(q)
                if (i < 0) return
                book.splice(i, 1)
                keepBook()
                wrap.replaceChildren(
                  button('撤销移出|Undo removal', () => {
                    if (book.length < 100) {
                      book.splice(i, 0, q)
                      keepBook()
                      filterSaved()
                    }
                  }),
                )
              },
              X,
              'icon',
            )
            const wrap = row(b, remove)
            wrap.classList.add('bookRow')
            list.append(wrap)
          } else list.append(b)
        }
        if (!list.childElementCount) list.append(el('p', 'hint', '暂无项目|No saved projects'))
      }
      search.oninput = filterSaved
      filterSaved()
    } catch {
      say('浏览器存储不可用|Storage unavailable')
    }
    return
  }
  function filter() {
    list.replaceChildren()
    const q = search.value.trim().toLowerCase()
    for (const site of [...new Set([...(home ? [] : [id]), ...Object.keys(sites)])]) {
      const arr = entries(site).filter((o) =>
        (
          tr(labelFor(site)) +
          ' ' +
          labelFor(site) +
          ' ' +
          tr(modeFor(o)[1]) +
          ' ' +
          modeFor(o)[1] +
          ' ' +
          o.mode +
          ' ' +
          o.t
        )
          .toLowerCase()
          .includes(q),
      )
      if (arr.length)
        list.append(el('h3', '', labelFor(site)), ...arr.map((o) => item(o, modeFor(o)[1])))
    }
  }
  search.oninput = filter
  filter()
}
const colors = ['#127d72', '#ce6636', '#4677d2', '#9262b0', '#c34c68']
function draw(v) {
  charts.forEach((q) => q.destroy?.())
  charts = []
  visual.replaceChildren()
  const make = (s, opt = {}) =>
    charts.push(chart(visual, s, { kind, field: v.mode === 'slope', ...opt }))
  if (v.original) make(v.original, { equal: true, click: ({ i, j }) => charts[1]?.mark(v.series[i][j]) })
  if (v.grid || v.path || v.cube) {
    const cell = el('div')
    visual.append(cell)
    try {
      charts.push(threePanel(cell, v, ortho))
    } catch {
      cell.textContent = tr('WebGL 不可用|WebGL unavailable')
    }
  }
  if (v.series?.length)
    make(v.series, {
      equal:
        id === 'complex' ||
        id === 'geometry' ||
        v.mode === 'contour' ||
        ['polar', 'param'].includes(v.mode),
      box: v.box,
      fill: v.fill,
      scatter: v.scatter,
      click: ({ pt, i, j }) => {
        const n = charts.length - 1
        if (v.original) charts[0].mark(v.original[i][j])
        if (tables.length) {
          const r = tables.reduce((a, b) => (Math.abs(b.x - pt[0]) < Math.abs(a.x - pt[0]) ? b : a))
          tables.forEach((t) => t.el.classList.toggle('sel', r === t))
          r.el.parentElement.parentElement.scrollTop = r.el.offsetTop - 80
        }
        if (id === 'plotter' && ['inspect', 'tangent'].includes(v.mode)) {
          const a = p.value.split(/[ ,]+/)
          a[2] = String(+pt[0].toPrecision(8))
          p.value = a.join(' ')
          changed()
        }
      },
    })
}
const hint = {
  range: '请检查上下界与范围|Check interval bounds',
  domain: '此处无定义、不可导或超出数值范围|Undefined, not differentiable or out of range',
  table: '请检查列数、数字和权重|Check column count, numbers and weights',
  rank: '数据秩不足，无法确定唯一结果|Rank deficient data',
  positive: '需要对称正定矩阵|Expected a positive definite symmetric matrix',
  square: '请检查方阵的维数|Check square matrix dimensions',
  limit: '请检查项数、尺寸或输入长度|Check size, terms or input length',
  variable: '变量与当前模式不匹配|Variable not supported in this mode',
  function: '此函数暂不支持|Unsupported function',
  input: '输入格式有误，请核对表达式和示例|Check expression syntax and sample format',
  converge: '未找到可靠结果，请调整数据或初值|No reliable solution. Check input or initial values.',
}
function transfers(v, q) {
  const controls = row(),
    add = (site, mode, t, label) => {
      if (!t || t.length > 7000) return
      const target = { ...entries(site).find((x) => x.mode === mode), t }
      if (!valid(target)) return
      if (
        ['equation', 'plotter', 'algebra'].includes(site) &&
        Number.isFinite(q.k) &&
        !['fit', 'weight'].includes(q.mode)
      )
        target.k = q.k
      const a = el('a', '', label || labelFor(site))
      a.href = route(target)
      a.target = nativeMobile() || location.protocol === 'cyb-math:' ? '_self' : '_blank'
      a.rel = 'noopener noreferrer'
      controls.append(a)
    }
  let expr = id === 'algebra' && v.guards?.length && q.mode !== 'taylor' ? q.t : v.transfer
  if (id === 'sequence' || q.mode === 'scatter' || q.mode === 'box') {
    add('linear', 'fit', expr)
    add('plotter', 'fit', expr)
    if (id === 'sequence') add('tools-pro', 'box', v.table.map((r) => r[1]).join(' '))
  } else if (
    (id !== 'linear' || ['fit', 'weight'].includes(q.mode)) &&
    !(q.mode === 'derivative' && v.guards?.length) &&
    !['slope', 'ode', 'system'].includes(q.mode)
  ) {
    if (!expr && ['plotter', 'equation', 'algebra'].includes(id) && !/[;=]/.test(q.t)) expr = q.t
    if (expr && !/[;=\n]/.test(expr) && !/\by\b/.test(expr)) {
      if (id !== 'plotter') add('plotter', 'inspect', expr)
      if (id !== 'equation') add('equation', 'scan', expr)
      if (id !== 'algebra' && !/\ba\b/.test(expr)) add('algebra', 'simplify', expr)
    }
  }
  if (!isDoc) add('latex', 'doc', v.tex ? '$$' + v.tex + '$$\n' + v.text : v.text, 'LaTeX')
  return controls
}
function renderTable(a, head) {
  tables = []
  const container = el('div', 'table'),
    tab = el('table')
  const h = tab.insertRow()
  const N = Math.max(...a.map((r) => r.length))
  for (let i = 0; i < N; i++) h.append(el('th', '', head[i] || 'C' + (i + 1)))
  for (const row of a.slice(0, 500)) {
    const r = tab.insertRow()
    for (const v of row)
      r.insertCell().textContent =
        v == null ? '—' : Number.isFinite(v) ? String(+v.toPrecision(12)) : String(v)
    r.onclick = () => {
      tables.forEach((t) => t.el.classList.toggle('sel', r === t))
      charts.at(-1)?.mark(row.length === 3 && mode.value === 'param' ? row.slice(1) : row.slice(0, 2))
    }
    tables.push({ el: r, x: row[0] })
  }
  container.append(tab)
  if (a.length > 500)
    container.append(
      el('div', 'hint', '仅预览前 500 行，CSV 导出全部|Preview of 500 rows. CSV contains all rows.'),
    )
  out.append(container)
}
function report(v) {
  const q = data()
  current = v
  v.mode = q.mode
  clearVisual()
  actions.hidden = false
  resultPanel.classList.remove('stale')
  out.inert = false
  status.textContent = ''
  if (v.error) {
    status.className = 'bad'
    status.textContent = tr(hint[v.error] || hint.input) + (v.hint ? '   #' + v.hint : '')
    return
  }
  status.className = 'hint'
  if (isDoc) {
    renderMath(doc, q.t, area)
    return
  }
  const text = el('pre')
  text.textContent = v.text
  out.append(text)
  if (v.series?.length || v.cube) {
    const summary = el('div', 'summary')
    const brief = () => {
      summary.textContent = v.text
        .split('\n')
        .slice(0, v.roots ? 3 : 1)
        .join('\n')
    }
    brief()
    const jump = button('详情|Details', () => text.scrollIntoView({ block: 'center' }))
    const compact = row(summary, jump)
    compact.classList.add('compact')
    visual.before(compact)
    compact.dataset.brief = ''
  }
  if (v.tex) preview(previewEl, v.tex)
  actions.append(
    button('复制结果|Copy result', () => copy(v.text), Copy, 'icon'),
    button('导出文本|Export text', () => download('CYB-Math.txt', v.text), Download, 'icon'),
  )
  if (v.table?.length)
    actions.append(
      button('CSV', () =>
        download('CYB-Math.csv', v.table.map((r) => r.join(',')).join('\r\n'), 'text/csv'),
      ),
    )
  if (v.mode === 'manual')
    actions.append(
      button('继续变换|Next operation', () => {
        area.value = v.transfer
        changed()
      }),
    )
  if (v.steps?.length) {
    const details = el('details'),
      steps = el('pre'),
      slider = el('input')
    details.open = read('study', false)
    slider.type = 'range'
    slider.ariaLabel = tr('步骤|Step')
    slider.min = 1
    slider.max = v.steps.length
    slider.value = 1
    slider.oninput = () => {
      steps.textContent = slider.value + ' / ' + slider.max + '\n' + v.steps[slider.value - 1]
    }
    slider.oninput()
    details.append(el('summary', '', '逐步查看|Steps'), slider, steps)
    out.append(details)
  }
  if (v.series?.length || v.cube) {
    draw(v)
    const labels =
      {
        fit: ['观测值|Samples', '拟合|Fit', '残差|Residual'],
        weight: ['观测值|Samples', '拟合|Fit', '残差|Residual'],
        tangent: ['f(x)', '切线|Tangent', '法线|Normal'],
        ode: ['y(x)', 'v(x)', '(y, v)'],
        sum: ['a(n)', 'Σ', '比值|Ratio'],
        compare: ['a(n)', 'b(n)', 'a − b'],
      }[q.mode] || (id === 'fourier' ? ['信号|Signal', '重构|Reconstruction', '误差|Error'] : [])
    const legend = el('div', 'legend')
    labels.forEach((l, i) => {
      const name = el('span', '', l)
      name.style.setProperty('--c', colors[i])
      legend.append(name)
    })
    out.prepend(legend)
    if (v.grid || v.cube || v.path)
      actions.append(
        button('切换投影|Projection', () => {
          ortho = !ortho
          draw(v)
        }),
      )
    if (v.grid || v.cube || v.path)
      actions.append(
        button('OBJ', () => {
          const a = v.grid?.flat() || v.cube || v.path,
            n = v.grid?.length,
            lines = a.map(([x, y, z]) => 'v ' + [x, y, z ?? 0].join(' '))
          if (n)
            for (let i = 1; i < n; i++)
              for (let j = 1; j < n; j++) {
                const u = i * n + j + 1,
                  ix = [u - n - 1, u - n, u, u - 1]
                if (ix.every((l) => a[l - 1][2] != null)) lines.push('f ' + ix.join(' '))
              }
          else if (v.path) lines.push('l ' + a.map((_, i) => i + 1).join(' '))
          else
            a.forEach((_, i) => {
              for (const b of [1, 2, 4]) if (!(i & b)) lines.push('l ' + (i + 1) + ' ' + (i + b + 1))
            })
          download('CYB-Math.obj', lines.join('\n'))
        }),
      )
    actions.append(
      button('PNG', () => {
        const list = charts.map((c) => c.canvas).filter(Boolean)
        if (!list.length) return
        const c = el('canvas')
        c.width = list.reduce((n, v) => n + v.width, 0)
        c.height = Math.max(...list.map((v) => v.height))
        const g = c.getContext('2d')
        let x = 0
        for (const v of list) {
          g.drawImage(v, x, 0)
          x += v.width
        }
        c.toBlob((b) => {
          if (b) download('CYB-Math.png', b, 'image/png')
        })
      }),
    )
    if (id === 'sequence' || id === 'plotter') {
      for (const [l, t] of [
        ['折线|Line', 'line'],
        ['散点|Dots', 'dots'],
        ['柱形|Bars', 'bar'],
      ])
        actions.append(
          button(l, () => {
            kind = t
            draw(v)
          }),
        )
    }
    if (v.pairs) {
      const s = el('select')
      v.pairs.forEach((a, i) => s.add(new Option(a.title, i)))
      s.onchange = () => {
        v.series = [v.pairs[s.value].xy]
        draw(v)
      }
      out.append(s)
    }
    if (id === 'fourier') {
      const s = el('select'),
        amp = el('input'),
        phase = el('input')
      const [lo, hi, offset = 0] = q.p
        .trim()
        .split(/[\s,;，]+/)
        .map(Number)
      const bins = v.table.filter(([i]) => i <= q.k && i >= lo && i <= hi).sort((a, b) => b[1] - a[1])
      bins.forEach(([i]) => s.add(new Option('n = ' + i, i)))
      if (bins.length) {
        amp.type = phase.type = 'range'
        amp.step = 0.01
        phase.step = 0.01
        amp.min = 0
        phase.min = -Math.PI
        phase.max = Math.PI
        const update = () => {
          const [, r, a] = v.table[s.value]
          amp.max = Math.max(2, r * 2)
          amp.value = r
          phase.value = a
        }
        s.onchange = update
        update()
        amp.ariaLabel = tr('振幅|Amplitude')
        phase.ariaLabel = tr('相位|Phase')
        amp.oninput = phase.oninput = () => {
          const a = v.table[s.value]
          a[1] = +amp.value
          a[2] = +phase.value
          const used = v.table.filter(([i]) => i <= q.k && i >= lo && i <= hi)
          let e = 0
          for (let j = 0; j < v.signal.length; j++) {
            const t = v.series[0][j][0],
              z = used.reduce((u, [i, r, p]) => u + r * Math.cos(i * t + p + offset), 0),
              d = v.signal[j] - z
            v.series[1][j][1] = z
            v.series[2][j][1] = d
            e += d * d
          }
          v.text = text.textContent = 'RMSE ≈ ' + Math.sqrt(e / v.signal.length).toPrecision(7)
          resultPanel.querySelector('.summary').textContent = v.text
          draw(v)
          out.querySelector('.table')?.remove()
          renderTable(v.table, ['n', 'A', 'φ'])
          const links = out.querySelector('.links')
          if (links) links.remove()
        }
        out.append(s, el('label', '', '振幅|Amplitude'), amp, el('label', '', '相位|Phase'), phase)
      }
    }
    if (v.original || id === 'sequence' || ['param', 'polar', 'locus'].includes(q.mode)) {
      let playing = false,
        i = 0
      const play = button(
        '轨迹|Trace',
        () => {
          playing = !playing
          play.setAttribute('aria-pressed', playing)
          const loop = () => {
            if (!playing || current !== v || root.hidden) return
            const j = i % v.series[0].length
            charts.at(-1)?.mark(v.series[0][j])
            if (v.original) charts[0].mark(v.original[0][j])
            i++
            setTimeout(loop, Math.min(300, Math.max(24, 4000 / v.series[0].length)))
          }
          if (playing) loop()
        },
        Play,
      )
      actions.append(play)
    }
  }
  const links = transfers(v, q)
  links.classList.add('links')
  out.append(links)
  if (v.table?.length) {
    const head =
      {
        sequence: ['n', 'a(n)', 'Σ', 'r', 'Δ', 'Δ²', 'Δ³'],
        complex: ['Re z', 'Im z', 'Re w', 'Im w'],
        fourier: ['n', 'A', 'φ'],
        geometry: ['x', 'y'],
        equation:
          q.mode === 'ode'
            ? ['x', 'y', 'v']
            : q.mode === 'system'
              ? ['n', 'x', 'y', ...(v.table[0].length > 4 ? ['z'] : []), '‖F‖']
              : ['n', 'x', 'f(x)'],
        plotter: ['polar', 'param'].includes(v.mode) ? ['t', 'x', 'y'] : ['x', 'y'],
      }[id] || []
    renderTable(
      v.table,
      q.mode === 'slope'
        ? ['x', 'y']
        : ['fit', 'weight'].includes(q.mode)
          ? ['x', 'y', 'ŷ', 'y − ŷ']
          : head,
    )
  }
  if (read('study', false)) out.prepend(el('p', 'hint', cfg[2]))
}
function calculate() {
  stopTimer()
  const token = ++pending,
    q = data()
  actions.hidden = true
  out.inert = true
  current = null
  resultPanel.classList.add('stale')
  if (!valid(q) || !q.t.trim() || !k.value) {
    report({ error: 'input' })
    return
  }
  if (isDoc) {
    report({ text: q.t })
    return
  }
  stop.hidden = false
  run.disabled = true
  status.className = 'hint'
  status.textContent = tr('计算中…|Computing…')
  if (!worker) {
    if (!workerUrl)
      workerUrl =
        src.dataset.file || URL.createObjectURL(new Blob([src.textContent], { type: 'text/javascript' }))
    worker = new Worker(workerUrl)
  }
  const w = worker
  w.onmessage = (e) => {
    if (token !== pending || w !== worker || e.data.token !== token) return
    if (e.data.preview) {
      preview(previewEl, e.data.tex)
      return
    }
    clearTimeout(timeout)
    run.disabled = false
    stop.hidden = true
    report(e.data)
  }
  w.onerror = (e) => {
    e.preventDefault()
    cancel()
    report({ error: 'input' })
    status.textContent = tr('计算模块加载失败，请重试|Engine unavailable. Try again.')
  }
  timeout = setTimeout(() => {
    cancel()
    report({ error: 'limit' })
  }, 15000)
  previewEl.replaceChildren()
  if (
    q.t.length < 240 &&
    !/[\n;]/.test(q.t) &&
    ['equation', 'algebra', 'plotter', 'complex', '3d', 'tools-pro'].includes(id)
  )
    w.postMessage({ ...q, preview: true, token })
  w.postMessage({ ...q, token })
}
const nativeInputs = {
  plotter: '#exprInput',
  algebra: '#exprInput',
  equation: '#r-f',
  complex: '#expr',
  linear: '#matrixA',
  latex: '#editor',
  sequence: '.f-input',
  theory: '#g-a',
}
function launchCurrent() {
  if (home) return collection()
  const q = draft()
  const state = valid(q) ? q : entries(id)[0]
  load(state)
}
const launch = button(
  home ? '数学案例库|Examples' : labelFor(id),
  launchCurrent,
  home ? BookOpen : FlaskConical,
  'v-launch',
)
launch.id = 'v-launch'
launch.dataset.cybI18nIgnore = ''
function resize(handle, callback) {
  handle.tabIndex = 0
  handle.role = 'separator'
  handle.ariaLabel = tr('调整布局|Resize panels')
  handle.onpointerdown = (e) => handle.setPointerCapture(e.pointerId)
  handle.onpointermove = (e) => {
    if (handle.hasPointerCapture(e.pointerId)) callback(e.clientX, e.clientY)
  }
  handle.onkeydown = (e) => {
    if (e.key.startsWith('Arrow')) {
      e.preventDefault()
      const r = handle.getBoundingClientRect(),
        d = /Right|Down/.test(e.key) ? 20 : -20
      callback(r.x + d, r.y + d)
    }
  }
}
function mainSetup() {
  const span = el('div')
  span.id = 'v-home'
  span.dataset.cybI18nIgnore = ''
  const search = $('#tool-search')
  $('.search-area').after(span)
  span.append(launch, button('打开项目|Open project', restoreFile, FolderOpen, 'v-launch'))
  const buttonArea = el('div')
  buttonArea.style.display = 'contents'
  span.append(buttonArea)
  const tasks = [
    ['plotter', 'polar', '极坐标|Polar'],
    ['linear', 'rref', '分数消元|RREF'],
    ['equation', 'system', '非线性方程组|Nonlinear systems'],
    ['3d', 'slice', '曲面截面|Slices'],
  ]
  function update() {
    const text = search.value.trim(),
      q = text.toLowerCase()
    buttonArea.replaceChildren()
    const options = q
      ? Object.keys(sites)
          .flatMap((site) =>
            sites[site][3]
              .filter((v) => (v[1] + ' ' + tr(v[1]) + ' ' + v[0]).toLowerCase().includes(q))
              .map((v) => [site, v[0], v[1]]),
          )
          .slice(0, 4)
      : tasks
    for (const [site, mode, l] of options) {
      const a = el('a', 'v-task', l)
      a.href = route(entries(site).find((v) => v.mode === mode))
      buttonArea.append(a)
    }
    const expression = /[+\-*/^=²√()\\]|^[xyz]\d*$/.test(text)
    if (expression) {
      const site = text.includes('\\')
        ? 'latex'
        : text.includes('=')
          ? 'equation'
          : text.includes('z')
            ? 'complex'
            : text.includes('x')
              ? 'plotter'
              : 'tools-pro'
      const a = el('a', 'v-launch', labelFor(site))
      a.href = route({ ...entries(site)[0], t: text })
      buttonArea.prepend(a)
    }
  }
  search.addEventListener('input', update)
  search.addEventListener(
    'keydown',
    (e) => {
      if (
        e.key === 'Enter' &&
        buttonArea.firstChild &&
        search.value.trim() &&
        !search.value.includes('行列式') &&
        !/determinant/i.test(search.value)
      ) {
        e.stopImmediatePropagation()
        e.preventDefault()
        buttonArea.firstChild.click()
      }
    },
    true,
  )
  update()
}
function baseSetup() {
  if (home) {
    mainSetup()
    return
  }
  if (id === 'plotter') {
    window.vLayerMenu = (li, f, i, app, refresh, draw) => {
      const make = (label, action, svg) =>
        button(
          label,
          (e) => {
            e.stopPropagation()
            action()
            refresh()
            draw()
          },
          svg,
          'v-layer',
        )
      const move = (j) => {
        const a = app.functions
        if (j < 0 || j >= a.length || f.cybLock || a[j].cybLock) return
        ;[a[i], a[j]] = [a[j], a[i]]
        app.selectedIndex = j
      }
      li.append(
        make(
          f.cybOff ? '显示|Show' : '隐藏|Hide',
          () => (f.cybOff = !f.cybOff),
          f.cybOff ? EyeOff : Eye,
        ),
        make(
          f.cybLock ? '解锁|Unlock' : '锁定|Lock',
          () => (f.cybLock = !f.cybLock),
          f.cybLock ? Lock : LockOpen,
        ),
        make('上移|Up', () => move(i - 1), ArrowUp),
        make('下移|Down', () => move(i + 1), ArrowDown),
      )
    }
    if (typeof renderList === 'function') renderList()
  }
  const bar = $('#cyb-suite-bar') || $('.topbar .top-actions')
  const theme = bar.querySelector('#cyb-suite-theme,#themeBtn,#theme,button')
  if (theme) theme.before(launch)
  else bar.prepend(launch)
  for (const [selector, name] of [
    ['#cyb-suite-theme', Sun],
    ['#cyb-suite-help-button', HelpCircle],
    ['#cyb-suite-share', Share2],
  ]) {
    const b = $(selector)
    if (b) b.replaceChildren(icon(name))
  }
  if (id === 'equation' && $('#btn-ang')) $('nav:not(#cyb-suite-bar)').append($('#btn-ang'))
  if (id === 'latex') {
    const e = $('.engine-field')
    if (e?.firstChild.nodeType === 3) e.firstChild.textContent = 'KaTeX '
  }
  const stage = $('#stage'),
    panel = $('#panel')
  if (stage && panel && $('#app')) {
    const split = el('div')
    split.id = 'v-split'
    panel.after(split)
    const portrait = () => matchMedia('(orientation: portrait),(max-width:650px)').matches
    const update = (x, y) => {
      if (portrait()) {
        $('#app').style.setProperty(
          '--v-height',
          Math.min(innerHeight * 0.73, Math.max(150, y - stage.getBoundingClientRect().top)) + 'px',
        )
        store(id + '-h', y / innerHeight)
      } else {
        const w = Math.min(innerWidth * 0.65, Math.max(258, x))
        panel.style.setProperty('--panel-w', w + 'px')
        store(id + '-w', w)
      }
      window.dispatchEvent(new Event('resize'))
    }
    resize(split, update)
    const toggle = button(
      '收起面板|Toggle panel',
      () => {
        panel.hidden = !panel.hidden
        panel.style.display = panel.hidden ? 'none' : ''
        split.hidden = panel.hidden
        stage.style.setProperty('flex', panel.hidden ? '1 1 auto' : '')
        stage.style.setProperty('height', panel.hidden ? 'auto' : '')
        window.dispatchEvent(new Event('resize'))
      },
      PanelLeft,
      'icon',
    )
    toggle.id = 'v-panel-toggle'
    if (id !== 'tools-pro') $('#toolbar')?.prepend(toggle)
    if (read(id + '-w', 0) || read(id + '-h', 0))
      update(read(id + '-w', 345), innerHeight * read(id + '-h', 0.5))
    function tools() {
      const f = stage.querySelector('#canvasWrap .fab-row')
      if (!f) return
      if (id === 'tools-pro') return
      stage.append(f)
      for (const b of f.querySelectorAll('button')) {
        const label = b.textContent.replace(/^[^A-Za-z\u3400-\u9fff]+/, '')
        b.replaceChildren(icon(b.id === 'fabShare' ? Share2 : Download), document.createTextNode(label))
      }
      const expand = button(
        '全屏|Fullscreen',
        () => {
          if (document.fullscreenElement) document.exitFullscreen()
          else stage.requestFullscreen?.()
        },
        Maximize,
        'icon',
      )
      expand.classList.add('fab')
      f.append(expand)
    }
    tools()
  }
  if (id === 'tools-pro') {
    const tools = $('#toolbar')
    new MutationObserver(() => {
      const input = $('.term-in input')
      if (!input || $('#v-python')) return
      const snippet = el('select')
      snippet.id = 'v-python'
      snippet.ariaLabel = tr('代码片段|Snippets')
      for (const [label, value] of [
        ['代码片段|Snippets', ''],
        [
          '变量|Variables',
          '{k:type(v).__name__ for k,v in globals().copy().items() if not k.startswith("_")}',
        ],
        ['求和|Sum', 'sum(i*i for i in range(1,101))'],
        ['均值|Mean', 'import statistics; statistics.mean([1,2,3,4])'],
      ])
        snippet.add(new Option(tr(label), value))
      snippet.onchange = () => {
        input.value = snippet.value
        input.focus()
      }
      tools.append(
        snippet,
        button('导出|Export', () => download('console.txt', $('.term-out').innerText), Download, 'icon'),
      )
    }).observe($('#stage'), { childList: true, subtree: true })
  }
  const keys = shadow('v-keys')
  document.addEventListener('focusin', (e) => {
    if (
      !root.hidden ||
      !e.target.matches('input[type=text],input:not([type]),textarea') ||
      e.target.readOnly ||
      e.target.closest('.term-in') ||
      innerWidth > 820 ||
      nativeMobile()
    )
      return
    const area = e.target
    keys.querySelector('.keys')?.remove()
    const bar = keyset(area, keys, id === 'latex' ? texKeys : symbols)
    bar.classList.add('floating')
    keys.host.hidden = false
    const place = () => {
      const v = window.visualViewport
      const bottom = v ? v.offsetTop + v.height : innerHeight
      keys.host.style.bottom = Math.max(0, innerHeight - bottom) + 'px'
      if (area.getBoundingClientRect().bottom > bottom - 58) area.scrollIntoView({ block: 'center' })
    }
    place()
    visualViewport?.addEventListener('resize', place)
    area.addEventListener(
      'blur',
      () => {
        keys.host.hidden = true
        visualViewport?.removeEventListener('resize', place)
      },
      { once: true },
    )
  })
}
function geometryControls() {
  const list = el('div'),
    box = el('details')
  box.open = true
  const slide = el('input')
  slide.type = 'range'
  slide.min = 0
  slide.ariaLabel = tr('构造顺序|Construction sequence')
  function refresh() {
    list.replaceChildren()
    slide.max = objects.length
    slide.value = objects.length
    for (const o of objects) {
      const deps = refsOf(o)
        .map((id) => byId(id)?.label || id)
        .join(', ')
      const title = el('span')
      title.textContent = (o.label || o.type + ' ' + o.id) + (deps ? ' ← ' + deps : '')
      list.append(
        row(
          title,
          button(o.hidden ? '显示|Show' : '隐藏|Hide', () => {
            saveUndoState()
            o.hidden = !o.hidden
            render()
            refresh()
          }),
          button(o.cybFixed ? '解锁|Unlock' : '锁定|Lock', () => {
            saveUndoState()
            o.cybFixed = !o.cybFixed
            refresh()
          }),
        ),
      )
    }
  }
  const replay = () => {
    const cloned = objects.map((o) => [o, o.hidden])
    const limit = Number(slide.value)
    objects.forEach((o, i) => {
      if (i >= limit) o.hidden = true
    })
    render()
    const canvas = $('#canvasContainer svg,#canvasContainer canvas')
    if (canvas?.tagName.toLowerCase() === 'svg') {
      const image = canvas.cloneNode(true)
      for (const e of image.querySelectorAll('script,foreignObject')) e.remove()
      for (const node of image.querySelectorAll('*'))
        for (const a of [...node.attributes]) if (/^on|href/i.test(a.name)) node.removeAttribute(a.name)
      image.style.width = '100%'
      image.style.height = '240px'
      image.setAttribute('viewBox', '0 0 ' + canvas.clientWidth + ' ' + canvas.clientHeight)
      shot.replaceChildren(image)
    } else if (canvas) {
      const image = el('img')
      image.src = canvas.toDataURL()
      image.style.width = '100%'
      shot.replaceChildren(image)
    }
    cloned.forEach(([o, h]) => (o.hidden = h))
    render()
  }
  const shot = el('div')
  slide.oninput = replay
  const animate = button(
    '回放构造|Replay',
    () => {
      clearInterval(playTimer)
      slide.value = 0
      replay()
      playTimer = setInterval(() => {
        if (root.hidden || Number(slide.value) >= objects.length) {
          clearInterval(playTimer)
          return
        }
        slide.stepUp()
        replay()
      }, 600)
    },
    Play,
  )
  slide.addEventListener('pointerdown', () => clearInterval(playTimer))
  box.append(
    el('summary', '', '画板对象与构造顺序|Board objects & order'),
    slide,
    shot,
    list,
    button('读取画板点|Read board points', () => {
      const a = objects
        .filter((o) => o.type === 'point' && !o.hidden)
        .map((o) => [o.x / unitScale(), o.y / unitScale()])
      if (a.length < 2) return say('至少需要两个点|At least two points')
      area.value = a.map((r) => r.join(' ')).join('\n')
      changed()
    }),
  )
  box.append(
    animate,
    button('添加至画板|Add to board', () => {
      if (!current?.table || current.error || current.table.length > 60 || out.inert) return
      saveUndoState()
      const pts = current.table.map(([x, y]) => addPoint(x * unitScale(), y * unitScale()))
      for (let j = 1; j < pts.length; j++) addLineLike('segment', pts[j - 1], pts[j])
      if (pts.length === 3) addLineLike('segment', pts[2], pts[0])
      recompute()
      render()
      close()
    }),
  )
  editor.append(box)
  launch.addEventListener('click', () => {
    refresh()
    if (objects.length) replay()
  })
}
function init() {
  const header = el('header'),
    title = el('h2', '', labelFor(id))
  title.append(el('b', '', 'CYB Math 2.0'))
  const back = button('返回工具|Back', close, X, 'icon')
  const save = button(
    '保存此版本|Save version',
    async () => {
      try {
        await snapshots(data())
        transient = false
        saveDraft()
        say('已保存到本机|Saved on device')
      } catch {
        say('请导出项目|Export a copy')
      }
    },
    Save,
    'icon',
  )
  const share = button(
    '分享链接|Share',
    () => {
      const u = route(data(), true)
      if (u.length > 32000) return say('链接过长，请导出文件|Export large projects')
      if (nativeMobile() && navigator.share) return navigator.share({title:'CYB Math', url:u}).catch(() => {})
      copy(u)
    },
    Share2,
    'icon',
  )
  const expand = button(
    '展开结果|Expand results',
    () => {
      const wide = root.classList.toggle('wide')
      expand.setAttribute('aria-pressed', wide)
    },
    Maximize,
    'icon',
  )
  header.append(
    back,
    title,
    button('案例库|Examples', () => collection(), BookOpen, 'icon'),
    button('项目|Projects', () => collection('saved'), FolderOpen, 'icon'),
  )
  if (!home) header.append(save, share, expand)
  const split = el('div', 'split')
  layout.append(editor, split, resultPanel)
  library.append(modal)
  library.hidden = true
  shell.append(header, layout, library, toast)
  studio.append(shell)
  root.role = 'dialog'
  root.ariaLabel = tr(labelFor(id))
  root.addEventListener('keydown', (e) => {
    e.stopPropagation()
    if (e.key === 'Escape') {
      if (!library.hidden && !home) library.hidden = true
      else close()
    }
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) calculate()
  })
  shell.addEventListener('pointerdown', (e) => e.stopPropagation())
  if (home) return
  const position = (x, y) => {
    if (innerWidth > 760) {
      const w = Math.min(innerWidth * 0.63, Math.max(280, x))
      layout.style.setProperty('--width', w + 'px')
      store('left', w)
    } else {
      const h = Math.max(20, Math.min(79, ((y - header.offsetHeight) * 100) / layout.clientHeight))
      layout.style.setProperty('--height', h + '%')
      store('top', h)
    }
  }
  resize(split, position)
  layout.style.setProperty('--width', 'min(60vw,' + read('left', 365) + 'px)')
  layout.style.setProperty('--height', read('top', 45) + '%')
  mode.id = 'mode'
  mode.ariaLabel = tr('功能|Mode')
  for (const [key, l] of cfg[3]) mode.add(new Option(tr(l), key))
  mode.onchange = () => {
    if (previous) undo.push(previous)
    const m = mode.value
    load(entries(id).find((v) => v.mode === m))
  }
  area.id = 'input'
  area.spellcheck = false
  area.rows = isDoc ? 10 : id === 'linear' || id === 'geometry' ? 4 : 3
  area.maxLength = 80000
  area.oninput = () => {
    grid.hidden = true
    changed()
  }
  p.id = 'param'
  p.oninput = changed
  for (const [e, l] of [
    [area, sourceLabel],
    [p, paramLabel],
    [k, kLabel],
  ])
    l.htmlFor = e.id
  k.id = 'value'
  kLabel.htmlFor = k.id
  k.className = 'small'
  knob.type = 'range'
  knob.ariaLabel = 'a'
  knob.oninput = () => {
    k.value = knob.value
    changed()
  }
  k.oninput = () => {
    knob.value = k.value
    changed()
  }
  kWrap.append(row(kLabel, k), knob)
  const inputs = row(
    button('撤销|Undo', () => historyMove(undo, redo), Undo2, 'icon'),
    button('重做|Redo', () => historyMove(redo, undo), Redo2, 'icon'),
    button(
      '导入数据|Import data',
      () =>
        openFile('.csv,.txt,.tex', (t) => {
          if (t.length > 80000) throw Error()
          area.value = t
          changed()
        }),
      Upload,
      'icon',
    ),
    editTable,
  )
  const readIn = button(
    '带入当前输入|Use current input',
    () => {
      const t = $(nativeInputs[id])?.value?.trim()
      if (t) {
        area.value = t.replace(/^y\s*=/, '')
        changed()
      } else say('暂无输入|No input')
    },
    ClipboardPaste,
  )
  if (nativeInputs[id]) inputs.append(readIn)
  editor.append(mode, sourceLabel, area, previewEl, inputs, grid)
  const keybar = keyset(area, editor, isDoc ? texKeys : symbols)
  const keys = button(
    '数学键盘|Math keys',
    () => {
      keybar.hidden = !keybar.hidden
      store('keys', !keybar.hidden)
    },
    Keyboard,
    'icon',
  )
  keybar.hidden = nativeMobile() || !read('keys', innerWidth < 760)
  inputs.prepend(keys)
  editor.append(paramLabel, p, kWrap)
  const study = button('学习模式|Study', () => {
    store('study', !read('study', false))
    study.setAttribute('aria-pressed', read('study', false))
    calculate()
  })
  study.setAttribute('aria-pressed', read('study', false))
  stop.hidden = true
  if (!isDoc) editor.append(row(run, stop, study))
  if (isDoc) docActions({ area, holder: editor, button, tr, insert, download, copy, results: doc })
  else editor.append(el('p', 'hint', cfg[2]))
  if (id === 'geometry') geometryControls()
  const options = el('details')
  options.append(el('summary', '', '笔记与项目|Notes & projects'))
  note.rows = 3
  note.maxLength = 10000
  note.ariaLabel = note.placeholder = tr('笔记|Notes')
  note.oninput = () => {
    previous = data()
    saveDraft()
  }
  options.append(
    note,
    row(
      button('加入项目|Add page', addPage, Plus),
      button('导出项目|Export', bookFile, Download),
      button('打开|Open', restoreFile, FolderOpen),
    ),
  )
  editor.append(options)
  status.role = 'status'
  resultHeader.append(el('h3', '', isDoc ? '文档预览|Preview' : '计算结果|Result'))
  if (nativeInputs[id])
    resultHeader.append(
      button('送回工具|Send to tool', () => {
        const target = $(nativeInputs[id])
        if (!target) return
        const v = mode.value === 'manual' ? current?.transfer : area.value
        if (!v || (!target.matches('textarea') && /[;\n]/.test(v)))
          return say('当前格式无法直接带入|Incompatible input')
        target.value = id === 'linear' ? v.replaceAll(';', '\n') : v
        target.dispatchEvent(new Event('input', { bubbles: true }))
        close()
        target.focus()
      }),
    )
  resultPanel.append(resultHeader, status, visual, doc, actions, out)
  if (isDoc) actions.hidden = true
}
const hash = window.cybStudioHash || location.hash
function projectState() {
  if (root.hidden || home && !book.length) return null
  const activePage = home ? null : data()
  const pages = [...book]
  let active = activePage ? pages.findIndex(q => JSON.stringify(q) === JSON.stringify(activePage)) : 0
  if (active < 0) { active = pages.length; pages.push(activePage) }
  if (pages.length > 100 || !pages.every(valid)) throw Error('Invalid notebook or too many pages')
  return { format:'CYB-Math-Project', version:2, active, pages, site:'math-'+pages[active].site }
}
function restoreStudio(project) {
  const q = project.pages[project.active ?? 0]
  if (!valid(q) || q.site !== id || !project.pages.every(valid)) throw Error('Invalid project destination')
  book = project.pages.slice()
  keepBook()
  undo = []; redo = []
  load(q, false)
}
function studioBack() {
  if (root.hidden) return false
  if (!library.hidden && !home) library.hidden = true
  else close()
  return true
}
function boot() {
  init()
  baseSetup()
  window.CYBStudio = Object.freeze({
    active: () => !root.hidden, valid, snapshot: projectState, restore: restoreStudio,
    toggle: () => { if (root.hidden) launch.click(); else studioBack() },
    cases: () => { if (root.hidden && !home) launch.click(); collection() },
    back: studioBack, link: () => !root.hidden && !home ? route(data(), true) : '',
    calculate: () => { if (!home && !root.hidden && library.hidden) calculate() },
  })
  if (nativeMobile()) {
    root.classList.add('native')
    area.addEventListener('focus', () => {
      setTimeout(() => { if (studio.activeElement === area) area.scrollIntoView({ block:'nearest' }) }, 250)
    })
  }
  if (hash.startsWith('#studio=')) {
    try {
      const q = JSON.parse(decodeURIComponent(hash.slice(8)))
      if (valid(q) && q.site === id) load(q, false)
    } catch {}
  }
  if ('serviceWorker' in navigator && location.protocol === 'https:' && location.hostname === urls[id])
    navigator.serviceWorker.register('/sw.js').catch(() => {})
}
if (document.readyState === 'loading')
  document.addEventListener('DOMContentLoaded', boot, { once: true })
else boot()

import katex from 'katex'
export function renderMath(root, source, editor) {
  root.replaceChildren()
  let n = 0,
    labels = new Map()
  for (const m of source.matchAll(/\$\$([\s\S]*?)\$\$|\\\[([\s\S]*?)\\\]/g)) {
    const block = m[1] ?? m[2]
    n++
    const id = block.match(/\\label\{([^}]+)\}/)?.[1]
    if (id) labels.set(id, n)
  }
  n = 0
  let at = 0
  function piece(text, start, end, formula, display) {
    const e = document.createElement(formula && display ? 'div' : 'span')
    e.className = 'docPart'
    e.dataset.pos = start
    e.tabIndex = 0
    e.onclick = () => {
      editor.focus()
      editor.setSelectionRange(start, end)
    }
    e.onkeydown = (ev) => {
      if (ev.key === 'Enter') e.click()
    }
    text = text.replace(/\\(?:eq)?ref\{([^}]+)\}/g, (_, k) => '(' + (labels.get(k) || '?') + ')')
    if (!formula) e.textContent = text
    else {
      try {
        katex.render(text.replace(/\\label\{([^}]+)\}/g, ''), e, {
          displayMode: display,
          throwOnError: true,
          strict: 'ignore',
          trust: false,
          maxSize: 16,
          maxExpand: 500,
          output: 'mathml',
        })
      } catch (err) {
        e.className += ' bad'
        e.textContent = err.message
        const index = start + (display ? 2 : 1) + (err.position || 0)
        e.onclick = () => {
          editor.focus()
          editor.setSelectionRange(index, index + 1)
        }
      }
      if (display) {
        const tag = document.createElement('small')
        tag.textContent = '(' + ++n + ')'
        e.append(tag)
      }
    }
    root.append(e)
  }
  for (const m of source.matchAll(
    /\$\$([\s\S]*?)\$\$|\$([^$\n]+)\$|\\\[([\s\S]*?)\\\]|\\\((.*?)\\\)/g,
  )) {
    if (m.index > at) piece(source.slice(at, m.index), at, m.index)
    at = m.index + m[0].length
    piece(m[1] ?? m[2] ?? m[3] ?? m[4], m.index, at, true, m[1] != null || m[3] != null)
  }
  if (at < source.length)
    piece(
      source.slice(at),
      at,
      source.length,
      at === 0 && /\\[a-z]+|\^|_/.test(source) && !source.includes('$'),
      true,
    )
}
export function preview(target, tex) {
  target.replaceChildren()
  if (!tex) return
  try {
    katex.render(tex, target, {
      strict: 'ignore',
      maxSize: 12,
      maxExpand: 400,
      trust: false,
      output: 'mathml',
    })
  } catch {}
}
export function docActions({ area, holder, button, tr, insert, download, copy, results }) {
  const commands = [
    'frac{}{}',
    'sqrt{}',
    'int_{}^{}',
    'sum_{}^{}',
    'lim_{x\\to0}',
    'infty',
    'partial',
    'alpha',
    'beta',
    'theta',
    'pi',
    'sigma',
    'sin',
    'cos',
    'log',
    'label{}',
    'eqref{}',
    'begin{aligned}a&=b\\\\c&=d\\end{aligned}',
    'begin{cases}x&x>0\\\\0&x\\le0\\end{cases}',
  ]
  const list = document.createElement('select')
  list.ariaLabel = tr('公式命令|Commands')
  for (const s of commands) list.add(new Option('\\' + s, '\\' + s))
  holder.append(
    list,
    button('插入|Insert', () => insert(area, list.value)),
    button('矩阵|Matrix', () => {
      const n = Number(r.value),
        m = Number(c.value)
      if (Number.isInteger(n) && Number.isInteger(m) && n >= 1 && m >= 1 && n <= 12 && m <= 12)
        insert(
          area,
          '\\begin{bmatrix}' +
            Array.from({ length: n }, () => Array.from({ length: m }, () => 0).join('&')).join('\\\\') +
            '\\end{bmatrix}',
        )
    }),
  )
  const dimension = () => {
    const e = document.createElement('input')
    e.type = 'number'
    e.min = 1
    e.max = 12
    e.value = 2
    e.className = 'small'
    return e
  }
  const r = dimension(),
    c = dimension()
  r.ariaLabel = tr('行|Rows')
  c.ariaLabel = tr('列|Columns')
  holder.append(r, ' × ', c)
  const panels = document.createElement('details'),
    summary = document.createElement('summary')
  summary.textContent = tr('公式构建器|Build a formula')
  const type = document.createElement('select')
  type.ariaLabel = summary.textContent
  const first = document.createElement('input'),
    second = document.createElement('input'),
    sample = document.createElement('div')
  sample.className = 'math'
  const forms = [
    ['分数|Fraction', '分子|Numerator', '分母|Denominator', (a, b) => '\\frac{' + a + '}{' + b + '}'],
    ['根式|Radical', '被开方数|Radicand', '次数|Index', (a, b) => '\\sqrt[' + b + ']{' + a + '}'],
    ['乘方|Power', '底数|Base', '指数|Exponent', (a, b) => '{' + a + '}^{' + b + '}'],
    ['极限|Limit', '表达式|Expression', '趋向|Approaches', (a, b) => '\\lim_{x\\to ' + b + '} ' + a],
  ]
  forms.forEach(([s], i) => type.add(new Option(tr(s), i)))
  const make = () => forms[type.value][3](first.value || 'x', second.value || '2')
  const render = () => {
    first.ariaLabel = first.placeholder = tr(forms[type.value][1]) + ' (x)'
    second.ariaLabel = second.placeholder = tr(forms[type.value][2]) + ' (2)'
    preview(sample, make())
  }
  type.onchange = first.oninput = second.oninput = render
  render()
  panels.append(
    summary,
    type,
    first,
    second,
    sample,
    button('插入公式|Insert formula', () => insert(area, make())),
    button('另起一行|Display block', () => insert(area, '\n$$' + make() + '$$\n')),
  )
  holder.append(panels)
  area.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return
    const i = area.selectionStart,
      j = area.selectionEnd,
      t = area.value
    const close = { '(': ')', '[': ']', '{': '}' }[e.key]
    if (close && t[i - 1] !== '\\') {
      e.preventDefault()
      area.setRangeText(e.key + t.slice(i, j) + close, i, j)
      area.setSelectionRange(i + 1, j + 1)
      area.dispatchEvent(new Event('input'))
    } else if (i === j && [')', ']', '}'].includes(e.key) && t[i] === e.key) {
      e.preventDefault()
      area.setSelectionRange(i + 1, i + 1)
    } else if (i === j && e.key === 'Backspace' && ['()', '[]', '{}'].includes(t.slice(i - 1, i + 1))) {
      e.preventDefault()
      area.setRangeText('', i - 1, i + 1, 'end')
      area.dispatchEvent(new Event('input'))
    }
  })
  holder.append(
    button('导出 TeX|Export TeX', () =>
      download(
        'CYB-Math.tex',
        area.value.includes('\\begin{document}')
          ? area.value
          : '\\documentclass{article}\n\\usepackage{amsmath,amssymb}\n\\begin{document}\n' +
              area.value +
              '\n\\end{document}',
      ),
    ),
    button('打印 / PDF|Print / PDF', () => window.print()),
    button('复制 MathML|Copy MathML', () =>
      copy([...results.querySelectorAll('math')].map((e) => e.outerHTML).join('\n')),
    ),
  )
  const suggestions = document.createElement('div')
  suggestions.className = 'row'
  const bracket = document.createElement('div')
  bracket.className = 'hint'
  holder.append(suggestions, bracket)
  area.addEventListener('input', () => {
    const q = area.value.slice(0, area.selectionStart).match(/\\[A-Za-z]+$/)?.[0]
    suggestions.replaceChildren()
    if (q)
      for (const v of commands.filter((c) => ('\\' + c).startsWith(q)).slice(0, 4))
        suggestions.append(button('\\' + v, () => insert(area, ('\\' + v).slice(q.length))))
    bracket.textContent = ''
    const stack = []
    for (const ch of area.value) {
      if ('([{'.includes(ch)) stack.push(ch)
      else if (')]}'.includes(ch) && stack.pop() !== '([{'[')]}'.indexOf(ch)]) {
        stack.push('?')
        break
      }
    }
    if (stack.length) bracket.textContent = tr('括号不匹配|Unmatched brackets')
  })
  area.addEventListener('select', () => {
    for (const e of results.querySelectorAll('.docPart'))
      e.classList.toggle(
        'highlight',
        +e.dataset.pos <= area.selectionStart &&
          (!e.nextElementSibling || +e.nextElementSibling.dataset.pos > area.selectionStart),
      )
  })
}

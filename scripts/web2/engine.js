import { parse, complex, unit, format, mean, std, quantileSeq, combinations, erf } from 'mathjs'
import nerdamer from 'nerdamer/all.js'
import {
  Matrix,
  LuDecomposition,
  QrDecomposition,
  SingularValueDecomposition,
  CholeskyDecomposition,
  EigenvalueDecomposition,
  pseudoInverse,
} from 'ml-matrix'
import Fraction from 'fraction.js'

const fail = (why = 'input') => {
  throw new Error(why)
}
export function normalize(raw) {
  let t = raw
    .trim()
    .replace(/[−–]/g, '-')
    .replace(/×|·/g, '*')
    .replace(/÷/g, '/')
    .replace(/π|\\pi\b/g, ' pi ')
    .replace(/√|\\sqrt/g, 'sqrt')
    .replace(/[（]/g, '(')
    .replace(/[）]/g, ')')
    .replace(/([a-z]+)²\s*([a-z])\b/g, '($1($2))^2')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/\\(sin|cos|tan|ln|exp)/g, '$1')
    .replace(/\bln\b/g, 'log')
    .replace(/\\(left|right)/g, '')
    .replace(/\\cdot/g, '*')
  for (let i = 0; i < 6; i++) t = t.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '(($1)/($2))')
  return t
    .replace(/\{/g, '(')
    .replace(/\}/g, ')')
    .replace(/\b(sqrt|sin|cos|tan)\s*([xzt])\b/g, '$1($2)')
    .trim()
}
const functions = new Set(
  'abs sqrt cbrt sin cos tan asin acos atan sinh cosh tanh exp log log10 floor ceil round min max sign re im arg conj'.split(
    ' ',
  ),
)
function tree(str, vars = 'x') {
  const expr = normalize(str)
  if (!expr || expr.length > 450) fail()
  const ast = parse(expr)
  let count = 0
  ast.traverse((n) => {
    if (++count > 130) fail('limit')
    if (n.isFunctionNode) {
      if (!n.fn.isSymbolNode || !functions.has(n.name)) fail('function')
    } else if (n.isOperatorNode) {
      if (!['+', '-', '*', '/', '^', '%'].includes(n.op)) fail()
    } else if (n.isSymbolNode) {
      if (!(vars.split('').includes(n.name) || ['pi', 'e'].includes(n.name) || functions.has(n.name)))
        fail('variable')
    } else if (!n.isParenthesisNode && !n.isConstantNode) fail()
    else if (n.isConstantNode && typeof n.value !== 'number') fail()
  })
  return ast
}
const finite = (x) => {
  if (!Number.isFinite(x)) fail('domain')
  return x
}
const num = (x) => (String(x).trim() === '' ? fail() : finite(Number(x)))
const fmt = (x) => (typeof x === 'number' ? format(finite(x), { precision: 12 }) : String(x))
const line = (a) => a.map(fmt).join('   ')
const mat = (a) => a.map(line).join('\n')
const val = (ast, vars) => {
  try {
    const v = ast.evaluate(vars)
    return Number.isFinite(v) ? v : null
  } catch {
    return null
  }
}
export function fn(s, vars = 'x') {
  const c = tree(s, vars).compile()
  return (...args) => val(c, Object.fromEntries(vars.split('').map((v, j) => [v, args[j]])))
}
const req = (v) => (v == null ? fail('domain') : finite(v))
function rows(t) {
  const a = t
    .trim()
    .split(/\r?\n|;/)
    .map((s) =>
      s
        .trim()
        .split(/[\s,，]+/)
        .map((x) => (x.includes('/') ? new Fraction(x).valueOf() : num(x))),
    )
  if (
    !a.length ||
    a.length > 3000 ||
    a.some((row) => row.length !== a[0].length || row.some((x) => !Number.isFinite(x)))
  )
    fail('table')
  return a
}
const list = (t) =>
  t
    .trim()
    .split(/[\s,;，]+/)
    .map(num)
const ints = (s, min, max) => {
  const n = num(s)
  return Number.isSafeInteger(n) && n >= min && n <= max ? n : fail('limit')
}
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i))
const sample = (f, l, r, n = 480) =>
  range(n + 1, (i) => {
    const x = l + ((r - l) * i) / n
    return [x, f(x)]
  })
const result = (text, series = [], extra = {}) => ({ text, series, ...extra })
const poly = (a, x) => a.reduceRight((v, k) => v * x + k, 0)
const expression = (a) => a.map((c, i) => '(' + fmt(c) + ')' + (i ? '*x^' + i : '')).join('+')
function points(t) {
  const a = rows(t)
  if (a[0].length !== 2 || a.length < 2) fail('table')
  return a
}
function fit(t, n = 1, w = false) {
  const a = rows(t)
  if (a.length < n + 1 || a[0].length !== (w ? 3 : 2) || (w && a.some((row) => row[2] <= 0)))
    fail('table')
  const A = new Matrix(a.map(([x, y, q = 1]) => range(n + 1, (i) => Math.sqrt(q) * x ** i)))
  const svd = new SingularValueDecomposition(A)
  if (svd.rank < n + 1) fail('rank')
  const c = svd.solve(Matrix.columnVector(a.map(([x, y, q = 1]) => y * Math.sqrt(q)))).to1DArray()
  const xs = a.map((p) => p[0]),
    res = a.map(([x, y]) => [x, y, poly(c, x), y - poly(c, x)])
  return result(
    'y = ' +
      expression(c) +
      '\nRMSE = ' +
      fmt(Math.sqrt(mean(res.map((r) => r[3] ** 2)))) +
      '\nκ = ' +
      fmt(svd.condition),
    [
      a.map((r) => r.slice(0, 2)),
      sample((x) => poly(c, x), Math.min(...xs), Math.max(...xs)),
      res.map((r) => [r[0], r[3]]),
    ],
    { table: res, transfer: expression(c), scatter: true, coeff: c },
  )
}
function curve(m, t, p, k) {
  if (m === 'fit') return fit(t, ints(k, 1, 6))
  const [l, r, at = 0] = list(p)
  if (!(l < r)) fail('range')
  if (m === 'param' || m === 'polar') {
    const a = t.split(';').map((s) => fn(s, 'ta'))
    if (a.length !== (m === 'polar' ? 1 : 2)) fail()
    const data = sample(
      (u) => {
        const v = a[0](u, k)
        return m === 'polar'
          ? [v == null ? null : v * Math.cos(u), v == null ? null : v * Math.sin(u)]
          : [v, a[1]?.(u, k) ?? null]
      },
      l,
      r,
      900,
    )
    return result(m === 'polar' ? 'r(t) = ' + normalize(t) : '(x(t), y(t))', [data.map((a) => a[1])], {
      table: data.map(([u, xy]) => [u, ...xy]),
    })
  }
  const parts = t.split(';'),
    f = fn(parts[0].replace(/^y\s*=/, ''), 'xa'),
    g = parts[1] ? fn(parts[1], 'xa') : null
  if (parts.length !== (m === 'piece' ? 2 : 1) || (m === 'piece' && !g)) fail()
  const F = (x) => (m === 'piece' && x >= at ? (g ? g(x, k) : fail()) : f(x, k))
  const S = sample(F, l, r, 800),
    lines = [S]
  let text = 'f(' + fmt(at) + ') = ' + (F(at) == null ? '∄' : fmt(F(at))),
    tangent
  if (m === 'inspect') {
    let last = 0,
      start = l,
      signs = [],
      ext = [],
      infl = [],
      bend = 0,
      regular = true
    for (let i = 1; i < S.length - 1; i++) {
      const [x, y] = S[i],
        a = S[i - 1][1],
        b = S[i + 1][1]
      if ([a, y, b].includes(null)) {
        last = bend = 0
        start = x
        regular = false
        continue
      }
      const d = Math.sign(b - a),
        b2 = Math.sign(a + b - 2 * y)
      if (d && last && d !== last) {
        const j = last * y >= last * a ? i : i - 1
        const [u, v] = S[j],
          p = S[j - 1][1],
          q = S[j + 1][1]
        const delta = p === null || q === null ? 0 : (p - q) / (2 * (p - 2 * v + q))
        const peak = u + (Number.isFinite(delta) && Math.abs(delta) <= 1 ? (delta * (r - l)) / 800 : 0)
        ext.push(fmt(peak))
        signs.push([start, peak, last])
        start = peak
      }
      if (b2 && bend && bend !== b2) infl.push(fmt((S[i - 1][0] + x) / 2))
      last = d || last
      bend = b2 || bend
    }
    signs.push([start, r, last])
    text +=
      '\n' +
      signs
        .slice(0, 14)
        .map(([a, b, q]) => fmt(a) + ' … ' + fmt(b) + ' ' + (q > 0 ? '↗' : q < 0 ? '↘' : '→'))
        .join('    ') +
      '\nf′ ≈ 0: ' +
      (ext.slice(0, 15).join(', ') || '—') +
      '\nf″ ≈ 0: ' +
      (infl.slice(0, 15).join(', ') || '—')
    const eq = (x, y) => x !== null && y !== null && Math.abs(x - y) < 1e-8 * (1 + Math.abs(y))
    const probe = range(61, (i) => (Math.min(Math.abs(r - l) / 2, 4) * (i + 0.25)) / 61)
    if (regular)
      text +=
        '\n' +
        (probe.every((x) => eq(F(x), F(-x)))
          ? 'f(−x) ≈ f(x)'
          : probe.every((x) => F(-x) != null && eq(F(x), -F(-x)))
            ? 'f(−x) ≈ −f(x)'
            : '') +
        [Math.PI, 2 * Math.PI, 1, 2]
          .filter((T) => probe.every((x) => eq(F(x + T), F(x))))
          .map((T) => '   T ≈ ' + fmt(T))
          .join('')
  }
  if (m === 'tangent') {
    const y = req(F(at)),
      h = 1e-4 * Math.max(1, Math.abs(at)),
      a = req(F(at - h)),
      b = req(F(at + h)),
      d = (b - a) / (2 * h),
      dd = (b - 2 * y + a) / h ** 2
    if (Math.abs((b - y) / h - (y - a) / h) > 0.01 * (1 + Math.abs(d))) fail('domain')
    tangent = fmt(y) + '+(' + fmt(d) + ')*(x-(' + fmt(at) + '))'
    lines.push(
      sample((x) => y + d * (x - at), l, r),
      Math.abs(d) < 1e-10
        ? [
            [at, y - 3],
            [at, y + 3],
          ]
        : sample((x) => y - (x - at) / d, l, r),
    )
    text += '\nf′ ≈ ' + fmt(d) + '    κ ≈ ' + fmt(Math.abs(dd) / (1 + d * d) ** 1.5) + '\ny ≈ ' + tangent
  }
  if (!S.some((v) => v[1] != null)) fail('domain')
  return result(text, lines, { table: sample(F, l, r, 80), transfer: tangent || t })
}
function equation(s, vars) {
  const [lhs, rhs, ...rest] = s.split('=')
  if (rest.length) fail()
  const a = fn(lhs, vars),
    b = rhs == null ? () => 0 : fn(rhs, vars)
  return (...x) => {
    const y = a(...x),
      z = b(...x)
    return y == null || z == null || !Number.isFinite(y - z) ? null : y - z
  }
}
function solve(m, t, p, k) {
  if (m === 'slope') {
    const [l, r, y0 = 1] = list(p)
    if (!(l < r)) fail('range')
    const f = fn(t, 'xya'),
      h = (r - l) / 400,
      curve = [[l, y0]]
    let y = y0
    for (let i = 0; i < 400; i++) {
      const x = l + i * h,
        u = req(f(x, y, k)),
        v = req(f(x + h / 2, y + (h * u) / 2, k)),
        w = req(f(x + h / 2, y + (h * v) / 2, k)),
        z = req(f(x + h, y + h * w, k))
      y = finite(y + (h * (u + 2 * v + 2 * w + z)) / 6)
      curve.push([l + h * (i + 1), y])
    }
    const ys = curve.map((a) => a[1]),
      low = Math.min(...ys) - 0.5,
      high = Math.max(...ys) + 0.5
    const dx = (r - l) / 17,
      dy = (high - low) / 12,
      lines = [curve]
    for (let i = 0; i <= 17; i++)
      for (let j = 0; j <= 12; j++) {
        const x = l + i * dx,
          y = low + j * dy,
          q = f(x, y, k)
        if (q === null) continue
        const s = 0.32 / Math.hypot(1 / dx, q / dy)
        lines.push([
          [x - s, y - s * q],
          [x + s, y + s * q],
        ])
      }
    return result('RK4   y(' + fmt(r) + ') ≈ ' + fmt(y), lines, { table: curve })
  }
  if (m === 'ode') {
    const [l, r, y0 = 1, v0 = 0] = list(p)
    if (!(r > l)) fail('range')
    const f = fn(t, 'xyva'),
      h = (r - l) / 500,
      ys = [[l, y0]],
      vs = [[l, v0]],
      phase = [[y0, v0]]
    let x = l,
      y = y0,
      v = v0
    for (let i = 1; i <= 500; i++) {
      const a = req(f(x, y, v, k)),
        b = req(f(x + h / 2, y + (h * v) / 2, v + (h * a) / 2, k)),
        c = req(f(x + h / 2, y + (h * (v + (h * a) / 2)) / 2, v + (h * b) / 2, k)),
        d = req(f(x + h, y + h * (v + (h * b) / 2), v + h * c, k))
      y += (h * (v + 2 * (v + (h * a) / 2) + 2 * (v + (h * b) / 2) + v + h * c)) / 6
      v += (h * (a + 2 * b + 2 * c + d)) / 6
      x = l + h * i
      ys.push([x, finite(y)])
      vs.push([x, finite(v)])
      phase.push([y, v])
    }
    return result('RK4   y ≈ ' + fmt(y) + '   v ≈ ' + fmt(v), [ys, vs, phase], {
      table: ys.map(([a, b], i) => [a, b, vs[i][1]]),
    })
  }
  if (m === 'system') {
    const parts = t.trim().split(/[;\n]/),
      a = list(p),
      n = parts.length
    if (n < 2 || n > 3 || a.length !== n) fail()
    const fs = parts.map((s) => equation(s, n === 2 ? 'xya' : 'xyza'))
    const F = (x) => fs.map((f) => req(f(...x, k)))
    let table = []
    for (let i = 0; i < 60; i++) {
      let b = F(a),
        e = Math.hypot(...b)
      table.push([i, ...a, e])
      if (e < 1e-10)
        return result(line(a) + '\n‖F‖ ≈ ' + fmt(e), [table.map((r) => [r[0], r.at(-1)])], { table })
      const D = new Matrix(
        a.map((v, j) => {
          let h = Math.max(Math.abs(v), 1) * 1e-5,
            x = a.slice()
          x[j] += h
          let u = F(x)
          x[j] -= 2 * h
          let w = F(x)
          return u.map((q, r) => (q - w[r]) / (2 * h))
        }),
      ).transpose()
      const d = pseudoInverse(D).mmul(Matrix.columnVector(b)).to1DArray()
      a.forEach((v, j) => (a[j] = v - d[j]))
    }
    fail('converge')
  }
  const [l, r, x0 = (l + r) / 2] = list(p),
    f = equation(t, 'xa'),
    F = (x) => f(x, k)
  if (!(l < r)) fail('range')
  const trace = [],
    roots = [],
    series = [sample(F, l, r)]
  const add = (x, how) => {
    if (x < l || x > r) return
    const y = F(x),
      h = 1e-5 * (1 + Math.abs(x))
    if (y === null) return
    const scale = Math.max(Math.abs(F(x + h) ?? 0), Math.abs(F(x - h) ?? 0))
    if (y !== 0 && (!scale || Math.abs(y) > Math.min(1e-9, scale * 1e-6))) return
    const other = roots.find((a) => Math.abs(x - a[0]) < 1e-7 * (1 + Math.abs(x)))
    if (!other) roots.push([x, y, how])
    else if (Math.abs(y) < Math.abs(other[1])) other.splice(0, 3, x, y, how)
  }
  if (m === 'verify') {
    const v = req(F(x0))
    return result(
      'x = ' + fmt(x0) + '    L − R = ' + fmt(v) + '    ' + (Math.abs(v) < 1e-9 ? '≈ 0' : '≠ 0'),
      series,
      { residual: v },
    )
  }
  let x = x0
  for (let i = 0; i < 70; i++) {
    const y = F(x),
      h = 1e-6 * (1 + Math.abs(x)),
      a = F(x - h),
      b = F(x + h)
    if (y == null || a == null || b == null) break
    trace.push([i, x, y])
    if ((Math.abs(y) < 1e-13 && Math.abs((y / (b - a)) * 2 * h) < 1e-9) || y === 0) {
      add(x, 'Newton')
      break
    }
    if (a === b) break
    x -= (2 * h * y) / (b - a)
    if (x < l || x > r) break
  }
  const scan = sample(F, l, r, 800)
  if (scan.every(([, y]) => y === 0))
    return result('f(xᵢ) = 0   (i = 0…800)', series, { table: trace, roots: [] })
  for (let i = 1; i < scan.length; i++) {
    let [a, u] = scan[i - 1],
      [b, v] = scan[i]
    if (u === null || v === null) continue
    if (u === 0) add(a, 'f = 0')
    if (v === 0) add(b, 'f = 0')
    if (u && v && Math.sign(u) !== Math.sign(v)) {
      for (let j = 0; j < 65; j++) {
        const c = (a + b) / 2,
          w = F(c)
        if (w == null) break
        if (w === 0) {
          a = b = c
          break
        }
        if (Math.sign(w) === Math.sign(u)) {
          a = c
          u = w
        } else b = c
      }
      add((a + b) / 2, '[a,b]')
    }
    if (
      i > 1 &&
      scan[i - 2][1] != null &&
      Math.abs(scan[i - 1][1]) < Math.min(Math.abs(scan[i - 2][1]), Math.abs(v))
    ) {
      let lo = scan[i - 2][0],
        hi = scan[i][0]
      for (let j = 0; j < 64; j++) {
        const d = (hi - lo) / 3
        if (Math.abs(F(lo + d) ?? Infinity) < Math.abs(F(hi - d) ?? Infinity)) hi -= d
        else lo += d
      }
      add((lo + hi) / 2, 'min |f|')
    }
  }
  return result(
    roots
      .slice(0, 40)
      .map(([x, y, h]) => h + '   x ≈ ' + fmt(x) + '   Δ = ' + fmt(y))
      .join('\n') || '∅  [' + l + ', ' + r + ']',
    series,
    {
      table: trace,
      roots,
      transfer: t.includes('=') ? '(' + t.split('=')[0] + ')-(' + t.split('=')[1] + ')' : t,
    },
  )
}
export function eliminate(data) {
  const A = data.map((row) => row.map((x) => new Fraction(x))),
    pivots = [],
    steps = [],
    n = A.length
  if (n > 15 || !n || A.some((row) => row.length !== A[0].length) || A[0].length > 16) fail('table')
  const snapshot = (s) => steps.push(s + '\n' + mat(A.map((row) => row.map((x) => x.toFraction()))))
  let i = 0
  for (let c = 0; c < A[0].length && i < n; c++) {
    let j = A.findIndex((row, j) => j >= i && row[c].n !== 0n)
    if (j < 0) continue
    if (i !== j) {
      ;[A[i], A[j]] = [A[j], A[i]]
      snapshot('R' + (i + 1) + ' ↔ R' + (j + 1))
    }
    let d = A[i][c]
    if (!d.equals(1)) {
      A[i] = A[i].map((x) => x.div(d))
      snapshot('R' + (i + 1) + ' ÷ (' + d.toFraction() + ')')
    }
    for (j = 0; j < n; j++)
      if (i !== j && A[j][c].n !== 0n) {
        const f = A[j][c]
        A[j] = A[j].map((x, k) => x.sub(f.mul(A[i][k])))
        snapshot('R' + (j + 1) + ' − (' + f.toFraction() + ') R' + (i + 1))
      }
    pivots.push(c)
    i++
  }
  return { A, pivots, steps }
}
function linear(m, t, p, k) {
  if (m === 'fit' || m === 'weight') return fit(t, ints(k, 1, 6), m === 'weight')
  if (m === 'rref' || m === 'spaces' || m === 'manual') {
    const a = t
      .trim()
      .split(/[;\n]/)
      .map((r) => r.trim().split(/[\s,]+/))
    if (a.some((r) => r.some((x) => !/^[-+]?(?:\d{1,35}(?:\/\d{1,35}|\.\d{1,20})?|\.\d+)$/.test(x))))
      fail()
    if (m === 'manual') {
      const [i, j, q] = p.trim().split(/\s+/),
        u = ints(i, 1, a.length) - 1,
        v = ints(j, 1, a.length) - 1
      if (a.length > 15 || a.some((r) => r.length !== a[0].length) || !q || q.length > 40) fail()
      if (q === 'swap') [a[u], a[v]] = [a[v], a[u]]
      else if (u === v) {
        const f = new Fraction(q)
        if (f.equals(0)) fail()
        a[u] = a[u].map((x) => new Fraction(x).mul(f).toFraction())
      } else a[u] = a[u].map((x, l) => new Fraction(x).add(new Fraction(a[v][l]).mul(q)).toFraction())
      return result(mat(a), [], { transfer: mat(a), table: a })
    }
    const { A, pivots, steps } = eliminate(a),
      tab = A.map((r) => r.map((x) => x.toFraction()))
    const free = range(a[0].length, (i) => i).filter((i) => !pivots.includes(i))
    const basis = free.map((j) =>
      range(a[0].length, (i) =>
        i === j ? '1' : pivots.includes(i) ? A[pivots.indexOf(i)][j].neg().toFraction() : '0',
      ),
    )
    const col = pivots.map((i) => a.map((r) => r[i]))
    return result(
      'RREF\n' +
        mat(tab) +
        '\nrank = ' +
        pivots.length +
        (m === 'spaces'
          ? '\nker A\n' +
            (mat(basis) || '{0}') +
            '\ncol A\n' +
            (mat(col) || '{0}') +
            '\nrow A\n' +
            (mat(tab.slice(0, pivots.length)) || '{0}')
          : ''),
      [],
      { table: tab, steps, transfer: mat(tab), rank: pivots.length },
    )
  }
  const a = rows(t)
  if (a.length > 14 || a[0].length > 14) fail('limit')
  const A = new Matrix(a),
    sv = new SingularValueDecomposition(A, { autoTranspose: true }),
    cond = sv.rank < Math.min(A.rows, A.columns) ? '∞' : fmt(sv.condition)
  const show = (s, M) => s + ' =\n' + mat(M.to2DArray())
  let text = '',
    extra = {},
    series = []
  if (['lu', 'chol', 'eigen'].includes(m) && !A.isSquare()) fail('square')
  if (m === 'lu') {
    const d = new LuDecomposition(A)
    text =
      'P A = L U    P = ' +
      line(d.pivotPermutationVector.map((i) => i + 1)) +
      '\n' +
      show('L', d.lowerTriangularMatrix) +
      '\n' +
      show('U', d.upperTriangularMatrix)
  } else if (m === 'qr' || m === 'gram') {
    if (A.rows < A.columns || sv.rank < A.columns) fail('rank')
    const d = new QrDecomposition(A),
      Q = d.orthogonalMatrix,
      R = d.upperTriangularMatrix
    text = show('Q', Q) + '\n' + show('R', R) + '\n' + show('Qᵀ Q', Q.transpose().mmul(Q))
    extra.steps = range(
      Q.columns,
      (j) =>
        'q' +
        (j + 1) +
        ' = (' +
        line(A.getColumn(j)) +
        ' − ' +
        line(A.getColumn(j).map((v, i) => v - Q.get(i, j) * R.get(j, j))) +
        ') / ' +
        fmt(R.get(j, j)) +
        '\n= ' +
        line(Q.getColumn(j)),
    )
  } else if (m === 'svd') {
    text =
      show('U', sv.leftSingularVectors) +
      '\nσ = ' +
      line(sv.diagonal) +
      '\n' +
      show('Vᵀ', sv.rightSingularVectors.transpose())
  } else if (m === 'chol') {
    if (!A.isSymmetric()) fail('positive')
    const d = new CholeskyDecomposition(A)
    if (!d.isPositiveDefinite()) fail('positive')
    text = 'A = L Lᵀ\n' + show('L', d.lowerTriangularMatrix)
  } else if (m === 'eigen') {
    const d = new EigenvalueDecomposition(A)
    text =
      'λ = ' +
      d.realEigenvalues
        .map((x, i) => fmt(x) + ' + (' + fmt(d.imaginaryEigenvalues[i]) + ') i')
        .join(', ') +
      '\nA V = V D\n' +
      show('V', d.eigenvectorMatrix) +
      '\n' +
      show('D', d.diagonalMatrix)
  } else if (m === 'transform') {
    if (A.rows !== 3 || A.columns !== 3) fail('square')
    extra.cube = range(8, (i) => [i & 1, (i >> 1) & 1, (i >> 2) & 1]).map((v) =>
      A.mmul(Matrix.columnVector(v)).to1DArray(),
    )
    text = mat(extra.cube)
  }
  return result(text + '\nrank = ' + sv.rank + '    κ₂ ≈ ' + cond, series, extra)
}
function sequence(m, t, p, k) {
  const fn0 = m === 'formula' ? fn(t, 'n') : null
  const a = fn0 ? range(ints(k, 2, 500), (i) => req(fn0(i + 1))) : list(t)
  if (!fn0 && a.some((v) => Number.isInteger(v) && !Number.isSafeInteger(v))) fail('limit')
  if ((m !== 'web' && a.length < 2) || a.length > 2000) fail('limit')
  if (m === 'web') {
    const F = fn(p),
      xs = [a[0]],
      web = [[a[0], 0]]
    for (let i = 0; i < ints(k, 1, 150); i++) {
      const x = xs.at(-1),
        y = req(F(x))
      web.push([x, y], [y, y])
      xs.push(y)
    }
    const l = Math.min(...xs) - 0.1,
      r = Math.max(...xs) + 0.1
    return result(
      'x ≈ ' + fmt(xs.at(-1)),
      [
        sample(F, l, r),
        [
          [l, l],
          [r, r],
        ],
        web,
      ],
      { table: xs.map((x, i) => [i, x]) },
    )
  }
  const sums = [],
    ratios = [],
    D = [a]
  for (let j = 1; j < Math.min(9, a.length); j++)
    D.push(D[j - 1].slice(1).map((x, i) => finite(x - D[j - 1][i])))
  a.forEach((x, i) => {
    sums.push(finite((sums.at(-1) || 0) + x))
    ratios.push(i && a[i - 1] !== 0 ? finite(x / a[i - 1]) : null)
  })
  let series = [a],
    text = 'Σ = ' + fmt(sums.at(-1)),
    transfer = a.map((x, i) => i + 1 + ' ' + x).join('\n')
  if (m === 'diff') series.push(...D.slice(1, 4))
  if (m === 'sum') series.push(sums, ratios)
  if (m === 'compare') {
    const b = list(p)
    if (b.length !== a.length) fail('table')
    series.push(
      b,
      a.map((v, i) => v - b[i]),
    )
  }
  if (m === 'guess') {
    const i = D.findIndex(
      (r) => r.length >= 2 && r.every((v) => Math.abs(v - r[0]) <= 1e-9 * Math.max(1, Math.abs(v))),
    )
    if (i >= 0)
      text =
        'a(n) ≈ ' +
        D.slice(0, i + 1)
          .map((r, j) => fmt(r[0]) + (j ? ' C(n−1,' + j + ')' : ''))
          .join(' + ')
    else if (
      ratios[1] != null &&
      ratios.slice(1).every((v) => v != null && Math.abs(v - ratios[1]) < 1e-9)
    )
      text = 'a(n) ≈ ' + fmt(a[0]) + ' · (' + fmt(ratios[1]) + ')^(n−1)'
    else fail('converge')
  }
  return result(
    text,
    series.map((v) => v.map((x, i) => [i + 1, x])),
    {
      transfer,
      table: a.map((x, i) => [i + 1, x, sums[i], ratios[i], ...D.slice(1).map((d) => d[i] ?? null)]),
    },
  )
}
function integers(m, t, p, k) {
  if (m === 'pascal') {
    const n = ints(t, 1, 35),
      a = range(n + 1, (i) => range(i + 1, (j) => combinations(i, j)))
    return result(mat(a), [a[n].map((y, i) => [i, y])], { table: a })
  }
  if (m === 'triples' || m === 'lattice') {
    const n = ints(t, 2, 300),
      tab = []
    for (let i = 0; i <= n; i++)
      for (let j = m === 'triples' ? i : 0; j <= n; j++) {
        const c = Math.hypot(i, j)
        const z = Math.round(c)
        if (m === 'triples' ? i && z <= n && i * i + j * j === z * z : i * i + j * j === n * n)
          tab.push([i, j, z])
      }
    return result('x² + y² = z²    ' + tab.length, [tab.map((r) => r.slice(0, 2))], {
      table: tab,
      scatter: true,
    })
  }
  if (m === 'divides') {
    const n = ints(t, 1, 180),
      a = range(n, (i) => i + 1).filter((i) => n % i === 0),
      table = a.map((x) => [x, ...a.filter((y) => y > x && y % x === 0)])
    return result(
      line(a),
      table.flatMap(([x, ...b]) =>
        b.map((y) => [
          [x, 0],
          [y, 1],
        ]),
      ),
      { table },
    )
  }
  let [a, b] = list(t)
  if (![a, b].every((x) => Number.isInteger(x) && x >= 1 && x <= 1e6)) fail('limit')
  if (m === 'decimal') {
    const seen = new Map(),
      digits = []
    let r = a % b
    while (r && !seen.has(r)) {
      if (digits.length > 9999) fail('limit')
      seen.set(r, digits.length)
      digits.push(Math.floor((r * 10) / b))
      r = (r * 10) % b
    }
    const i = seen.get(r) ?? digits.length
    return result(
      Math.floor(a / b) +
        (digits.length ? '.' : '') +
        digits.slice(0, i).join('') +
        (r ? '(' + digits.slice(i).join('') + ')' : '') +
        '\nT = ' +
        (digits.length - i),
    )
  }
  const steps = [],
    table = [],
    cf = []
  let u = 1,
    v = 0,
    w = 0,
    z = 1
  while (b) {
    const q = Math.floor(a / b)
    steps.push(a + ' = ' + q + ' × ' + b + ' + ' + (a % b))
    cf.push(q)
    ;[u, v] = [q * u + v, u]
    ;[w, z] = [q * w + z, w]
    table.push([q, u, w, u / w])
    ;[a, b] = [b, a % b]
  }
  return result(
    'gcd = ' + a + '\n[' + cf.join(', ') + ']\n' + steps.join('\n'),
    [table.map((r, i) => [i, r[3]])],
    { table, steps },
  )
}
function mapping(m, t, p, k) {
  const c = tree(t.split(';')[0], 'zia').compile(),
    [r, x = 0, y = 0] = list(p)
  if (!(r > 0)) fail('range')
  const F = ([u, v]) => {
    try {
      const w = c.evaluate({ z: complex(u, v), i: complex(0, 1), a: k })
      return typeof w === 'number' ? [finite(w), 0] : [finite(w.re), finite(w.im)]
    } catch {
      return [null, null]
    }
  }
  const fx = m === 'path' ? fn(t.split(';')[1], 't') : null,
    fy = m === 'path' ? fn(t.split(';')[2], 't') : null
  const paths =
    m === 'grid'
      ? range(18, (j) =>
          sample((v) => 0, -r, r, 90).map(([v]) =>
            j < 9 ? [x + (r * (j - 4)) / 4, y + v] : [x + v, y + (r * (j - 13)) / 4],
          ),
        )
      : [
          range(721, (j) => {
            const a = (j * 2 * Math.PI) / 720
            if (m === 'line') return [x - r + (2 * r * j) / 720, y]
            if (m === 'path') return [req(fx(a)), req(fy(a))]
            if (m === 'rect') {
              const l = r / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)))
              return [x + l * Math.cos(a), y + l * Math.sin(a)]
            }
            return [x + r * Math.cos(a), y + r * Math.sin(a)]
          }),
        ]
  const image = paths.map((a) => a.map(F))
  if (!image.flat().some((pt) => pt[0] != null)) fail('domain')
  const a = F([x + 1e-5, y]),
    b = F([x - 1e-5, y]),
    h = F([x, y + 1e-5]),
    g = F([x, y - 1e-5])
  let text = 'z₀ = ' + line([x, y])
  if ([...F([x, y]), ...a, ...b, ...h, ...g].every(Number.isFinite)) {
    const u = (a[0] - b[0]) / 2e-5,
      v = (a[1] - b[1]) / 2e-5
    if (Math.hypot(u - (h[1] - g[1]) / 2e-5, v + (h[0] - g[0]) / 2e-5) < 1e-5 * (1 + Math.hypot(u, v)))
      text += '\nf′(z₀) ≈ ' + fmt(u) + ' + (' + fmt(v) + ') i    |f′| ≈ ' + fmt(Math.hypot(u, v))
  }
  let integral
  if (paths.length === 1 && image[0].every((pt) => pt.every(Number.isFinite))) {
    let re = 0,
      im = 0
    for (let j = 1; j < paths[0].length; j++) {
      const [dx, dy] = paths[0][j].map((x, i) => x - paths[0][j - 1][i]),
        [u, v] = image[0][j].map((x, i) => (x + image[0][j - 1][i]) / 2)
      re += u * dx - v * dy
      im += u * dy + v * dx
    }
    text += '\n∫ f(z) dz ≈ ' + fmt(re) + ' + (' + fmt(im) + ') i'
    integral = [re, im]
  }
  return result(text, image, {
    original: paths,
    integral,
    table: paths[0].map((pt, j) => [...pt, ...image[0][j]]),
  })
}
function spectrum(m, t, p, k) {
  const f = m === 'samples' ? null : fn(t, 't'),
    a = f ? range(256, (j) => req(f((j * 2 * Math.PI) / 256))) : list(t)
  const n = a.length
  if (n < 4 || n > 1024) fail('limit')
  const [lo, hi, phase = 0] = list(p)
  if (!(lo >= 0 && hi >= lo)) fail('range')
  const b = range(Math.floor(n / 2) + 1, (i) => {
    let u = 0,
      v = 0
    for (let j = 0; j < n; j++) {
      const q = (2 * Math.PI * i * j) / n
      u += a[j] * Math.cos(q)
      v -= a[j] * Math.sin(q)
    }
    return [i, (Math.hypot(u, v) * (i === 0 || 2 * i === n ? 1 : 2)) / n, Math.atan2(v, u)]
  })
  if (!Number.isInteger(k) || k < 0) fail('range')
  const use = b.filter(([j]) => j <= k && j >= lo && j <= hi)
  if (!use.length) fail('range')
  const z = range(n, (j) =>
      use.reduce((s, [i, r, q]) => s + r * Math.cos((i * 2 * Math.PI * j) / n + q + phase), 0),
    ),
    d = a.map((x, i) => x - z[i]),
    rmse = Math.sqrt(mean(d.map((x) => x * x)))
  return result(
    'N = ' + n + '    RMSE = ' + fmt(rmse),
    [a, z, d].map((v) => v.map((x, j) => [(2 * Math.PI * j) / n, x])),
    {
      table: b,
      signal: a,
      rmse,
      transfer:
        use
          .slice(0, 16)
          .map(([i, r, q]) => '(' + fmt(r) + ')*cos(' + i + '*x+(' + fmt(q + phase) + '))')
          .join('+') || '0',
    },
  )
}
function geom(m, t, p, k) {
  const a = points(t)
  if (a.length > 60) fail('limit')
  const [A, B, C, D] = a,
    [x, y] = A,
    u = B[0] - x,
    v = B[1] - y
  const cross = (a, b, c, d) => a * d - b * c
  if (!Math.hypot(u, v)) fail('domain')
  let text =
      'AB ≈ ' +
      fmt(Math.hypot(u, v)) +
      '\n' +
      fmt(v) +
      ' x − (' +
      fmt(u) +
      ') y = ' +
      fmt(v * x - u * y),
    paths = [a],
    transfer = u !== 0 ? '(' + fmt(v / u) + ')*(x-(' + fmt(x) + '))+(' + fmt(y) + ')' : ''
  const steps = [text]
  if (C) {
    const [b, c] = [C[0] - x, C[1] - y],
      det = cross(u, v, b, c)
    const scale = Math.hypot(u, v) * Math.hypot(b, c)
    if (!scale) fail('domain')
    const s =
      'S ≈ ' +
      fmt(Math.abs(det) / 2) +
      '    AB × AC = ' +
      fmt(det) +
      '   AB · AC = ' +
      fmt(u * b + v * c)
    text += '\n' + s
    steps.push(s)
    if (Math.abs(det) > scale * 1e-10) {
      const l = (u * u + v * v) / 2,
        n = (b * b + c * c) / 2,
        X = x + (l * c - n * v) / det,
        Y = y + (n * u - l * b) / det,
        r = Math.hypot(x - X, y - Y)
      const msg =
        'O ≈ (' +
        fmt(X) +
        ', ' +
        fmt(Y) +
        ')   r ≈ ' +
        fmt(r) +
        (D ? '\nOD − r ≈ ' + fmt(Math.hypot(D[0] - X, D[1] - Y) - r) : '')
      text += '\n' + msg
      steps.push(msg)
      paths.push(
        range(241, (i) => [
          X + r * Math.cos((Math.PI * i) / 120),
          Y + r * Math.sin((Math.PI * i) / 120),
        ]),
        [A, C],
      )
    } else text += '\nA, B, C ≈ collinear'
    if (D) {
      const dx = D[0] - C[0],
        dy = D[1] - C[1]
      if (dx === 0 && dy === 0) fail('domain')
      const h = cross(u, v, dx, dy),
        q = u * dx + v * dy,
        eps = 1e-10 * Math.hypot(u, v) * Math.hypot(dx, dy)
      text +=
        '\nAB × CD = ' +
        fmt(h) +
        '   AB · CD = ' +
        fmt(q) +
        (Math.abs(h) < eps ? '   AB ∥ CD' : '') +
        (Math.abs(q) < eps ? '   AB ⊥ CD' : '')
    }
  }
  if (m === 'locus') {
    const r = Math.hypot(u, v),
      locus = range(361, (i) => [
        x + r * Math.cos((i * Math.PI) / 180) * k,
        y + r * Math.sin((i * Math.PI) / 180) * k,
      ])
    paths.push(locus)
    text += '\nr′ = ' + fmt(r * k)
  }
  return result(text, paths, { table: a, steps, transfer })
}
function space(m, t, p, k) {
  const [r, x = 0, y = 0] = list(p)
  if (!(r > 0 && r <= 1e4)) fail('range')
  if (m === 'path3') {
    const F = t.split(';').map((s) => fn(s, 't'))
    if (F.length !== 3) fail()
    const P = (u) => F.map((f) => req(f(u))),
      a = P(k - 0.001),
      b = P(k),
      c = P(k + 0.001),
      v = c.map((x, j) => (x - a[j]) * 500),
      w = c.map((x, j) => (x - 2 * b[j] + a[j]) * 1e6)
    const cross = range(3, (i) => v[(i + 1) % 3] * w[(i + 2) % 3] - v[(i + 2) % 3] * w[(i + 1) % 3])
    const path = range(301, (i) => P((i / 150 - 1) * r))
    return result(
      'v ≈ ' + line(v) + '    κ ≈ ' + fmt(Math.hypot(...cross) / Math.hypot(...v) ** 3),
      [path.map((v) => v.slice(0, 2))],
      { table: path, path, vector: [b, v] },
    )
  }
  if (m === 'field') {
    const F = t.split(';').map((s) => fn(s, 'xyz'))
    if (F.length !== 3) fail()
    const V = (a) => F.map((f) => req(f(...a))),
      arrows = []
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++)
        for (let h = -2; h <= 2; h++) {
          let a = [(i * r) / 2, (j * r) / 2, (h * r) / 2]
          arrows.push([a, V(a)])
        }
    const path = [[x, y, k]]
    for (let i = 0; i < 450; i++) {
      const a = path.at(-1),
        v = V(a),
        step = (0.02 * r) / (Math.hypot(...v) || 1),
        u = V(a.map((q, l) => q + (step * v[l]) / 2)),
        b = a.map((q, l) => q + step * u[l])
      if (Math.hypot(...b) > 3 * r) break
      path.push(b)
    }
    return result('F ≈ ' + line(V(path[0])), [path.map((v) => v.slice(0, 2))], {
      table: path,
      path,
      arrows,
    })
  }
  const f = fn(t, 'xy'),
    z = req(f(x, y)),
    h = 0.00001,
    u = (req(f(x + h, y)) - req(f(x - h, y))) / (2 * h),
    v = (req(f(x, y + h)) - req(f(x, y - h))) / (2 * h)
  const n = 44,
    grid = range(n + 1, (i) =>
      range(n + 1, (j) => {
        const a = r * ((2 * i) / n - 1),
          b = r * ((2 * j) / n - 1)
        return [a, b, f(a, b)]
      }),
    )
  let lines = [],
    transfer = ''
  if (m === 'contour') {
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const c = [grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]],
          a = []
        c.forEach(([x, y, z], l) => {
          const [X, Y, Z] = c[(l + 1) % 4]
          if (z !== null && Z !== null && z >= k !== Z >= k)
            a.push([x + ((X - x) * (k - z)) / (Z - z), y + ((Y - y) * (k - z)) / (Z - z)])
        })
        if (a.length >= 2) lines.push(a.slice(0, 2))
        if (a.length === 4) lines.push(a.slice(2))
      }
  } else {
    lines = [sample((a) => f(a, k), -r, r)]
    transfer = normalize(t).replace(/\by\b/g, '(' + k + ')')
  }
  const tangent =
    m === 'plane'
      ? [
          [x, y, z],
          [-u, -v, 1],
        ]
      : null
  return result(
    'f ≈ ' +
      fmt(z) +
      '    ∇f ≈ (' +
      fmt(u) +
      ', ' +
      fmt(v) +
      ')\nz ≈ ' +
      fmt(z) +
      ' + (' +
      fmt(u) +
      ')(x−' +
      x +
      ') + (' +
      fmt(v) +
      ')(y−' +
      y +
      ')',
    lines,
    { grid, tangent, level: k, table: lines.flat(), transfer },
  )
}
function algebra(m, t, p, k) {
  const [s, b, ...rest] = t.split(';').map(normalize)
  if (rest.length || (b !== undefined && !['division', 'equivalent'].includes(m))) fail()
  const ast = tree(s, 'xy'),
    guards = [],
    nodes = []
  ast.traverse((n, path, parent) => {
    if (n.isOperatorNode && n.op === '/') guards.push(n.args[1].toString() + ' ≠ 0')
    if (n.isOperatorNode && n.op === '^' && n.args[1].toString().startsWith('-'))
      guards.push(n.args[0].toString() + ' ≠ 0')
    if (n.isFunctionNode && ['sqrt', 'log'].includes(n.name))
      guards.push(n.args[0].toString() + (n.name === 'sqrt' ? ' ≥ 0' : ' > 0'))
    if (!n.isSymbolNode || !parent?.isFunctionNode)
      nodes.push((parent ? parent.toString() + ' → ' : '') + n.toString())
  })
  if (b)
    tree(b, 'xy').traverse((n) => {
      if (n.op === '/') guards.push(n.args[1].toString() + ' ≠ 0')
    })
  if ([s, b].some((v) => v && (v.length > 160 || /[0-9]{5}|\^\s*(?:\d\d\d|\()/.test(v)))) fail('limit')
  const input = ast.toString({ implicit: 'show' }),
    N = (q) => nerdamer(q).toString(),
    expr = nerdamer(input),
    steps = [input],
    domain = guards.length ? '\n' + [...new Set(guards)].join('   ∧   ') : ''
  let answer = '',
    transfer = '',
    table
  if (m === 'tree') answer = nodes.join('\n')
  if (m === 'derivative') {
    tree(s, 'x')
    const derive = (node) => {
      if (node.isParenthesisNode) return derive(node.content)
      const str = node.toString({ implicit: 'show' })
      if (node.isConstantNode || node.isSymbolNode) return node.name === 'x' ? '1' : '0'
      const v = node.args.map((a) => '(' + a.toString({ implicit: 'show' }) + ')')
      const d = node.args.map((a) => '(' + derive(a) + ')')
      const [u, w] = v,
        [du, dw] = d
      const rule =
        node.isFunctionNode && v.length === 1
          ? 'f′(' + u + ')·' + du
          : {
              '+': d.join(' + '),
              '-': d.length === 1 ? '-' + du : d.join(' − '),
              '*': du + '·' + w + ' + ' + u + '·' + dw,
              '/': '(' + du + '·' + w + ' − ' + u + '·' + dw + ')/' + w + '²',
              '^': dw === '(0)' ? w + '·' + u + '^(' + w + '−1)·' + du : '',
            }[node.op]
      const derivative = nerdamer.diff(nerdamer(str), 'x').toString()
      steps.push('d/dx (' + str + ')' + (rule ? '\n= ' + rule : '') + '\n= ' + derivative)
      return derivative
    }
    transfer = derive(ast)
    answer = 'f′(x) = ' + transfer
  }
  if (m === 'simplify') {
    steps.push(N('factor(' + input + ')'))
    answer = N('simplify(' + input + ')')
  }
  if (m === 'part') {
    answer = N('partfrac(' + input + ',x)')
  }
  if (m === 'division') {
    if (!b) fail()
    const a = N('div(' + input + ',' + b + ')')
    answer = '[Q, R] = ' + a
    steps.push('P = Q · (' + b + ') + R')
  }
  if (m === 'square' || m === 'synthetic') {
    if (/[^\dx+\-*^/().\s]/.test(input)) fail()
    const str = N('coeffs(' + input + ',x)')
    if (!/^\[[-\d,/]+\]$/.test(str)) fail()
    const c = str
      .slice(1, -1)
      .split(',')
      .map((x) => new Fraction(x))
    if (m === 'square') {
      if (c.length !== 3 || c[2].equals(0)) fail()
      const [C, B, A] = c,
        h = B.div(A).div(2),
        q = C.sub(A.mul(h.mul(h)))
      steps.push('a = ' + A.toFraction() + ', b/(2a) = ' + h.toFraction())
      answer = '(' + A.toFraction() + ')*(x+(' + h.toFraction() + '))^2+(' + q.toFraction() + ')'
    } else {
      let sum = new Fraction(0),
        x = new Fraction(p)
      table = c.reverse().map((co) => {
        const u = sum.mul(x)
        sum = u.add(co)
        return [co.toFraction(), u.toFraction(), sum.toFraction()]
      })
      steps.push(...table.map((r) => r[0] + ' + (' + r[1] + ') = ' + r[2]))
      answer = 'R = P(' + p + ') = ' + sum.toFraction()
    }
  }
  if (m === 'equivalent') {
    if (!b) fail()
    const delta = N('simplify(expand((' + input + ')-(' + b + ')))')
    steps.push('A − B = ' + delta)
    answer = delta === '0' ? 'A − B → 0' : 'A − B → ' + delta
  }
  if (m === 'gradient' || m === 'taylor') {
    const dx = nerdamer.diff(expr, 'x'),
      dy = nerdamer.diff(expr, 'y')
    steps.push('∂x = ' + dx + '\n∂y = ' + dy)
    answer = '∇f = (' + dx + ', ' + dy + ')'
    if (m === 'taylor') {
      const [u, v] = list(p),
        E = (e) => e.evaluate({ x: u, y: v }).toString(),
        a = '(x-(' + u + '))',
        b = '(y-(' + v + '))'
      if (![u, v].every(Number.isFinite)) fail()
      req(fn(s, 'xy')(u, v))
      const H = [nerdamer.diff(dx, 'x'), nerdamer.diff(dx, 'y'), nerdamer.diff(dy, 'y')].map(E)
      steps.push('[fxx, fxy, fyy] = ' + H.join(', '))
      answer =
        E(expr) +
        '+(' +
        E(dx) +
        ')*' +
        a +
        '+(' +
        E(dy) +
        ')*' +
        b +
        '+((' +
        H[0] +
        ')*' +
        a +
        '^2+2*(' +
        H[1] +
        ')*' +
        a +
        '*' +
        b +
        '+(' +
        H[2] +
        ')*' +
        b +
        '^2)/2'
    }
  }
  if (!answer || /undefined|NaN|Infinity/.test(answer)) fail('domain')
  steps.push(answer)
  if (['simplify', 'square', 'part', 'taylor'].includes(m)) transfer = answer
  return result(answer + domain, [], {
    steps,
    transfer,
    guards,
    table,
    tex: transfer ? nerdamer(transfer).toTeX() : ast.toTex(),
  })
}
function stats(m, t, p, k) {
  if (m === 'unit') {
    if (!/^[\dA-Za-z°. /\-^+*]+$/.test(t + p) || t.length + p.length > 100) fail()
    const v = unit(t).to(p)
    return result(v.toString())
  }
  if (m === 'calc') {
    const a = tree(t, 'a'),
      v = a.compile().evaluate({ a: k })
    if (typeof v === 'number') finite(v)
    else if (!Number.isFinite(v?.re) || !Number.isFinite(v?.im)) fail()
    return result(a.toString() + ' ≈ ' + fmt(v), [], { value: v, tex: a.toTex() })
  }
  if (m === 'normal') {
    const [u, s] = list(t),
      [a, b] = list(p)
    if (!(s > 0 && a < b)) fail('range')
    const prob = (erf((b - u) / Math.SQRT2 / s) - erf((a - u) / Math.SQRT2 / s)) / 2
    const f = (x) => Math.exp(-0.5 * ((x - u) / s) ** 2) / (s * Math.sqrt(2 * Math.PI))
    return result('P ≈ ' + fmt(prob), [sample(f, u - 4 * s, u + 4 * s), sample(f, a, b)], {
      fill: true,
      prob,
    })
  }
  if (m === 'monte') {
    const F = fn(t),
      [l, r] = list(p)
    if (!(r > l)) fail('range')
    let a = 0,
      b = 0,
      series = [],
      n = ints(k, 50, 60000)
    for (let i = 1; i <= n; i++) {
      const y = req(F(l + Math.random() * (r - l))) * (r - l)
      a += y
      b += y * y
      if (i % Math.ceil(n / 300) === 0) series.push([i, a / i])
    }
    return result(
      '∫ ≈ ' + fmt(a / n) + '    SE ≈ ' + fmt(Math.sqrt(Math.max(0, b - (a * a) / n) / (n - 1) / n)),
      [series],
      { table: series },
    )
  }
  if (m === 'scatter') {
    const data = rows(t),
      n = data[0].length
    if (n < 2 || n > 6) fail('table')
    const pairs = []
    for (let i = 0; i < n; i++)
      for (let j = 0; j < i; j++)
        pairs.push({ title: 'X' + (j + 1) + ' × X' + (i + 1), xy: data.map((row) => [row[j], row[i]]) })
    return result('n = ' + data.length, [pairs[0].xy], {
      pairs,
      table: data,
      scatter: true,
      transfer: mat(pairs[0].xy),
    })
  }
  const a = list(t)
  if (a.length < 2 || a.length > 5000) fail('table')
  const q = [Math.min(...a), ...quantileSeq(a, [0.25, 0.5, 0.75]), Math.max(...a)],
    u = mean(a),
    s = std(a),
    d = (1.96 * s) / Math.sqrt(a.length)
  return result(
    'n = ' +
      a.length +
      '    μ̂ ≈ ' +
      fmt(u) +
      '    s ≈ ' +
      fmt(s) +
      '\n95% CI (z) ≈ [' +
      fmt(u - d) +
      ', ' +
      fmt(u + d) +
      ']\nQ = ' +
      line(q),
    [a.map((x, i) => [i + 1, x])],
    { table: a.map((x, i) => [i + 1, x]), box: q, transfer: mat(a.map((x, i) => [i + 1, x])) },
  )
}
const engines = {
  plotter: curve,
  equation: solve,
  linear,
  algebra,
  sequence,
  theory: integers,
  complex: mapping,
  '3d': space,
  geometry: geom,
  fourier: spectrum,
  'tools-pro': stats,
}
export function compute({ site, mode, t, p = '', k = 1 }) {
  if (!t?.trim() || t.length > 80000 || p.length > 4000) fail('limit')
  const v = engines[site](mode, t.trim(), p.trim(), num(k))
  if (!v?.text) fail()
  return v
}

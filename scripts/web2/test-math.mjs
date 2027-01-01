import { compute, normalize, fn } from './engine.js'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { sites, entries } from './catalog.mjs'
import katex from 'katex'
let tests = [],
  bad = []
function check(name, fn) {
  try {
    fn()
    tests.push(name)
  } catch (e) {
    bad.push([name, e.message.slice(0, 140)])
    console.log('FAIL', ...bad.at(-1))
  }
}
function near(x, y, tol = 1e-9) {
  assert.ok(Number.isFinite(x) && Math.abs(x - y) <= tol * Math.max(1, Math.abs(y)), x + ' ≠ ' + y)
}
const calc = (site, mode, t, p = '', k = 1) => compute({ site, mode, t, p, k })
for (const site of Object.keys(sites))
  for (const q of entries(site))
    check(site + ' ' + q.mode + ' ' + q.t, () => {
      if (site === 'latex')
        return katex.renderToString(q.t.slice(2, -2), { throwOnError: true, trust: false })
      let r = compute(q)
      assert.ok(r.text && !/NaN|Infinity|undefined/.test(r.text))
      for (let s of r.series)
        for (let p of s) assert.ok(p.length >= 2 && p.every((x) => x === null || Number.isFinite(x)))
    })
for (let n = 1; n <= 26; n++) {
  check('exact fractions ' + n, () => {
    const x = n + 1,
      y = 3 - n,
      a = n + 3,
      b = 2 * n + 1
    const r = calc('linear', 'rref', a + ' 1 ' + (a * x + y) + ';1 ' + b + ' ' + (x + b * y))
    assert.deepEqual(r.table, [
      ['1', '0', String(x)],
      ['0', '1', String(y)],
    ])
  })
  check('rank ' + n, () => assert.equal(calc('linear', 'spaces', '1 ' + n + ';3 ' + 3 * n).rank, 1))
  check('quadratic fit ' + n, () => {
    const r = calc(
      'linear',
      'fit',
      [-3, -1, 0, 2, 4].map((x) => x + ' ' + (n * x * x + 2 * x - n)).join(';'),
      '',
      2,
    )
    r.coeff.forEach((x, i) => near(x, [-n, 2, n][i]))
  })
  check('roots ' + n, () => {
    const roots = calc('equation', 'scan', 'x^2=' + n, '-7 7 0').roots
    assert.equal(roots.length, 2)
    for (let [x] of roots) near(Math.abs(x), Math.sqrt(n))
  })
  check('even root ' + n, () => {
    const a = n / 7
    const roots = calc('equation', 'scan', '(x-' + a + ')^2=0', '-1 6 0').roots
    assert.equal(roots.length, 1)
    near(roots[0][0], a, 1e-7)
  })
  check('two equations ' + n, () => {
    let [i, x, y] = calc('equation', 'system', 'x+y=' + n + ';x-y=1', '0 0').table.at(-1)
    near(x, (n + 1) / 2)
    near(y, (n - 1) / 2)
  })
  check('sampled sine ' + n, () => {
    const t = calc('fourier', 'wave', 'sin(' + n + '*t)', '0 128 0', n)
    near(t.table[n][1], 1)
    near(t.table[n][2], -Math.PI / 2)
    near(t.rmse, 0)
  })
  check('Fourier reject ' + n, () =>
    near(calc('fourier', 'low', 'cos(' + n + '*t)', '0 0 0', 128).rmse, Math.SQRT1_2),
  )
  check('sum ' + n, () =>
    near(
      calc('sequence', 'formula', 'n^2', '', n + 1).table.at(-1)[2],
      ((n + 1) * (n + 2) * (2 * n + 3)) / 6,
    ),
  )
  check('difference ' + n, () =>
    near(calc('sequence', 'diff', [0, n, n * 4, n * 9].join(' ')).table[0][5], 2 * n),
  )
  check('triangle ' + n, () => {
    const r = calc('geometry', 'points', '0 0;' + n + ' 0;0 ' + 2 * n)
    for (let [x, y] of r.series[1]) near((x - n / 2) ** 2 + (y - n) ** 2, n * n * 1.25)
  })
  check('surface slice ' + n, () => {
    let a = calc('3d', 'slice', 'x^2-y^2', '4 1 1', n / 10)
    for (let [x, y] of a.table) near(y, x * x - (n * n) / 100)
  })
  check('complex integral ' + n, () => {
    const v = calc('complex', 'circle', '1/z', String(n)).integral
    near(v[0], 0)
    near(v[1], 2 * Math.PI, 2e-5)
  })
  check('combinations ' + n, () => {
    const q = calc('theory', 'pascal', String(n)).table[n]
    assert.equal(
      q.reduce((s, v) => s + v, 0),
      2 ** n,
    )
  })
  check('unit conversion ' + n, () =>
    near(parseFloat(calc('tools-pro', 'unit', n + ' km/h', 'm/s').text), n / 3.6),
  )
  check('complete square ' + n, () => {
    let v = calc('algebra', 'square', n + '*x^2-2*x+1'),
      g = fn(v.transfer)
    for (let x of [-2, 0, 1, 3.5]) near(g(x), n * x * x - 2 * x + 1)
  })
  check('polar radius ' + n, () => {
    const v = calc('plotter', 'polar', String(n), '0 6.283185307')
    for (let [x, y] of v.series[0]) near(Math.hypot(x, y), n)
  })
}
for (const [site, mode, t, p] of [
  ['linear', 'chol', '1 4;4 2'],
  ['linear', 'fit', '1 1;1 2'],
  ['linear', 'rref', '1 2;3'],
  ['linear', 'rref', '1/0 2'],
  ['linear', 'eigen', '1 2'],
  ['linear', 'weight', '1 1 -1;2 2 1'],
  ['linear', 'manual', '1 0;0 1', '1 1 0'],
  ['linear', 'svd', 'NaN'],
  ['3d', 'slice', 'sqrt(-1)', '2 1 1'],
  ['equation', 'verify', '1/x', '-1 1 0'],
  ['equation', 'scan', 'x', '3 1 0'],
  ['plotter', 'inspect', '1/x', '2 0 1'],
  ['plotter', 'tangent', 'abs(x)', '-1 1 0'],
  ['tools-pro', 'normal', '2 0', '1 2'],
  ['tools-pro', 'unit', '1 kg', 'm'],
  ['tools-pro', 'calc', 'x = 6'],
  ['tools-pro', 'calc', '1/0'],
  ['theory', 'decimal', '3 0'],
  ['sequence', 'formula', '1/(n-1)'],
  ['complex', 'circle', 'foo(z)', '1'],
  ['fourier', 'samples', '1 2', '0 4'],
  ['geometry', 'points', '0 0;0 0'],
])
  check('invalid ' + site + ' ' + mode + ' ' + t, () => assert.throws(() => calc(site, mode, t, p)))
check('positive minimum', () =>
  assert.equal(calc('equation', 'scan', 'x^2+1e-12', '-1 1 0').roots.length, 0),
)
check('tiny function', () =>
  assert.equal(calc('equation', 'scan', '1e-14*(x^2+1)', '-1 1 0').roots.length, 0),
)
check('even root', () => near(calc('equation', 'scan', '(x-.314)^2', '-1 1 0').roots[0][0], 0.314))
check('unexpected variable', () => assert.throws(() => calc('equation', 'system', 'x+z;y-1', '1 1')))
check('unsafe sequence input', () =>
  assert.throws(() => calc('sequence', 'guess', '1 9007199254740993')),
)
check('incomplete pair', () => assert.throws(() => calc('plotter', 'param', 't', '-1 1')))
check('asymptote is not a root', () =>
  assert.equal(calc('equation', 'scan', '1/(x-.314)', '-4 4 0').roots.length, 0),
)
check('lattice includes both axes', () => assert.equal(calc('theory', 'lattice', '5').table.length, 4))
check('slope field initial value', () =>
  near(calc('equation', 'slope', 'x-y', '0 3 1').table.at(-1)[1], 2 + 2 * Math.exp(-3)),
)
check('chain and product rules', () => {
  const g = fn(calc('algebra', 'derivative', 'sin(x^2)*exp(x)').transfer)
  for (const x of [-1, 0, 0.7, 1, 2])
    near(g(x), Math.exp(x) * (Math.sin(x * x) + 2 * x * Math.cos(x * x)))
})
check('natural input', () => near(fn('2x+sin²x+√(4)+π')(Math.PI), 3 * Math.PI + 2))
check('latex input', () => near(fn('\\frac{1}{x}')(4), 0.25))
check('preserve excluded x', () =>
  assert.match(calc('algebra', 'simplify', '(x^2-1)/(x-1)').text, /≠ 0/),
)
check('ODE harmonic oscillator', () =>
  near(calc('equation', 'ode', '-y', '0 6.283185307179586 1 0').table.at(-1)[1], 1, 1e-8),
)
check('standard normal probability', () =>
  near(calc('tools-pro', 'normal', '0 1', '-1 1').prob, 0.682689492137086),
)
check('largest repeating part', () => assert.match(calc('theory', 'decimal', '5 12').text, /0.41\(6\)/))
console.log('cases', tests.length, 'errors', bad.length)
fs.mkdirSync('test-results/web2', { recursive: true })
fs.writeFileSync('test-results/web2/math.json', JSON.stringify({ tests, bad }, null, 2))
if (bad.length) process.exitCode = 1

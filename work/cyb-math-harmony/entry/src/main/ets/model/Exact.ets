// All operations are exact. The size limits also bound the cost on the UI thread.
const ZERO: bigint = BigInt(0)
const ONE: bigint = BigInt(1)
function abs(n: bigint): bigint { return n < ZERO ? -n : n }
class Fraction {
  n: bigint
  d: bigint
  constructor(n: bigint, d: bigint = ONE) {
    if (d === ZERO) throw new Error('zero')
    if (d < ZERO) { n = -n; d = -d }
    let a = abs(n)
    let b = d
    while (b !== ZERO) { const r = a % b; a = b; b = r }
    this.n = n / a
    this.d = d / a
    if (this.n.toString().length > 256 || this.d.toString().length > 256) throw new Error('limit')
  }
  plus(b: Fraction): Fraction { return new Fraction(this.n*b.d + b.n*this.d, this.d*b.d) }
  neg(): Fraction { return new Fraction(-this.n, this.d) }
  times(b: Fraction): Fraction { return new Fraction(this.n*b.n, this.d*b.d) }
  div(b: Fraction): Fraction { return new Fraction(this.n*b.d, this.d*b.n) }
  pow(p: Fraction): Fraction {
    if (p.d !== ONE || abs(p.n) > BigInt(64)) throw new Error('limit')
    if (this.n === ZERO && p.n === ZERO) throw new Error('syntax')
    let value = new Fraction(ONE)
    for (let i = 0; i < Number(abs(p.n)); i++) value = value.times(this)
    return p.n < ZERO ? new Fraction(value.d, value.n) : value
  }
  compare(b: Fraction): number {
    const diff = this.n*b.d - b.n*this.d
    return diff < ZERO ? -1 : diff > ZERO ? 1 : 0
  }
  text(): string { return this.n.toString() + (this.d === ONE ? '' : '/' + this.d.toString()) }
}
class Reader {
  src: string
  pos: number = 0
  constructor(text: string) { this.src = text }
  eat(ch: string): boolean {
    while (/\s/.test(this.src.charAt(this.pos))) this.pos++
    if (this.src.charAt(this.pos) !== ch) return false
    this.pos++
    return true
  }
  atom(depth: number): Fraction {
    let value: Fraction
    if (this.eat('(')) {
      value = this.sum(depth+1)
      if (!this.eat(')')) throw new Error('syntax')
    } else {
      const start = this.pos
      while (/[0-9]/.test(this.src.charAt(this.pos))) this.pos++
      const whole = this.src.slice(start, this.pos)
      let decimals = ''
      if (this.src.charAt(this.pos) === '.') {
        this.pos++
        const dot = this.pos
        while (/[0-9]/.test(this.src.charAt(this.pos))) this.pos++
        decimals = this.src.slice(dot, this.pos)
      }
      if (!(whole + decimals)) throw new Error('syntax')
      value = new Fraction(BigInt(whole + decimals), BigInt('1' + '0'.repeat(decimals.length)))
    }
    if (this.eat('%')) value = value.div(new Fraction(BigInt(100)))
    return this.eat('^') ? value.pow(this.unary(depth+1)) : value
  }
  unary(depth: number): Fraction {
    if (depth > 32) throw new Error('limit')
    if (this.eat('-')) return this.unary(depth+1).neg()
    if (this.eat('+')) return this.unary(depth+1)
    return this.atom(depth)
  }
  product(depth: number): Fraction {
    let a = this.unary(depth)
    while (true) {
      if (this.eat('*')) a = a.times(this.unary(depth))
      else if (this.eat('/')) a = a.div(this.unary(depth))
      else return a
    }
  }
  sum(depth: number): Fraction {
    let a = this.product(depth)
    while (true) {
      if (this.eat('+')) a = a.plus(this.product(depth))
      else if (this.eat('-')) a = a.plus(this.product(depth).neg())
      else return a
    }
  }
  parse(): Fraction {
    const a = this.sum(0)
    if (this.pos !== this.src.length) throw new Error('syntax')
    return a
  }
}
export function compute(input: string): string {
  if (input.length > 1024) throw new Error('limit')
  const terms = input.trim().replace(/[×·]/g,'*').replace(/÷/g,'/').replace(/−/g,'-').split(/[,，;；\n]/)
  if (terms.length > 128) throw new Error('limit')
  const values = terms.map((s: string): Fraction => new Reader(s).parse())
  const n = values.length
  if (n === 1) return values[0].text()
  values.sort((a: Fraction,b: Fraction): number => a.compare(b))
  let sum = new Fraction(ZERO)
  for (let i = 0; i < n; i++) sum = sum.plus(values[i])
  const mid = Math.floor(n/2)
  const median = n%2 ? values[mid] : values[mid-1].plus(values[mid]).div(new Fraction(BigInt(2)))
  return 'n = ' + n + '    Σ = ' + sum.text() + '\nx̄ = ' + sum.div(new Fraction(BigInt(n))).text() +
    '    Med = ' + median.text() + '\nmin = ' + values[0].text() + '    max = ' + values[n-1].text()
}

import { compute, normalize } from './engine.js'
import { parse } from 'mathjs'
self.onmessage = ({ data }) => {
  try {
    if (data.preview) {
      const tex = normalize(data.t)
        .split(/[=;]/)
        .map((s) => parse(s).toTex())
        .join(' = ')
      self.postMessage({ tex, preview: true, token: data.token })
      return
    }
    self.postMessage({ ...compute(data), token: data.token })
  } catch (e) {
    const known = [
      'input',
      'range',
      'square',
      'function',
      'variable',
      'table',
      'domain',
      'limit',
      'positive',
      'rank',
      'converge',
    ]
    if (!data.preview)
      self.postMessage({
        error: known.includes(e.message) ? e.message : 'input',
        hint: e.char || e.position || 0,
        token: data.token,
      })
  }
}

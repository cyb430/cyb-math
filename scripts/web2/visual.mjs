const palette = ['#127d72', '#ce6636', '#4677d2', '#9262b0', '#c34c68']
export function chart(
  parent,
  series,
  {
    click,
    scatter = false,
    fill = false,
    kind = 'line',
    equal = false,
    box,
    marker,
    field = false,
    labels = [],
  } = {},
) {
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-label', labels.join(' · ') || 'x, y')
  canvas.className = 'graph'
  parent.append(canvas)
  const ctx = canvas.getContext('2d'),
    pointer = new Map()
  let left = Infinity,
    right = -Infinity,
    low = Infinity,
    high = -Infinity
  const valid = (pt) => pt?.every(Number.isFinite)
  for (const s of series)
    for (const pt of s)
      if (valid(pt)) {
        left = Math.min(left, pt[0])
        right = Math.max(right, pt[0])
        low = Math.min(low, pt[1])
        high = Math.max(high, pt[1])
      }
  if (!isFinite(left)) return {}
  if (kind === 'bar' || fill) {
    low = Math.min(low, 0)
    high = Math.max(high, 0)
  }
  const mx = (left + right) / 2,
    my = (low + high) / 2
  let cx = mx,
    cy = my,
    zoom = 1,
    hover = null,
    sx,
    sy,
    W,
    H,
    ox,
    oy
  const X = (x) => ox + (x - cx) * sx,
    Y = (y) => oy - (y - cy) * sy
  const inv = (x, y) => [(x - ox) / sx + cx, (oy - y) / sy + cy]
  function draw() {
    const rect = canvas.getBoundingClientRect(),
      scale = Math.min(devicePixelRatio, 2)
    W = rect.width
    H = rect.height
    if (W < 80 || !H) return
    canvas.width = W * scale
    canvas.height = H * scale
    ctx.scale(scale, scale)
    const style = getComputedStyle(canvas)
    ctx.fillStyle = style.backgroundColor
    ctx.fillRect(0, 0, W, H)
    sx = (zoom * (W - 78)) / (right - left || 2)
    sy = (zoom * (H - 60)) / (high - low || 2)
    if (equal) sx = sy = Math.min(sx, sy)
    ox = W / 2 + 18
    oy = H / 2 - 5
    ctx.font = '11px system-ui'
    ctx.lineWidth = 1
    const ticks = (x, span, stepper, fn) => {
      const delta = 10 ** Math.floor(Math.log10(stepper)),
        step = delta * ([1, 2, 5, 10].find((v) => v * delta >= stepper) || 10)
      if (!Number.isFinite(step) || !step) return
      const begin = Math.floor((x - span) / step)
      for (let j = 0; j < 45; j++) {
        let v = (begin + j) * step
        if (v > x + span) break
        fn(v, Number(v.toPrecision(4)).toString())
      }
    }
    const line = (x, y, u, v) => {
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(u, v)
      ctx.stroke()
    }
    ctx.textAlign = 'center'
    ctx.fillStyle = style.color
    ticks(cx, W / 2 / sx, 62 / sx, (n, t) => {
      const x = X(n)
      if (x < 50 || x > W - 18) return
      ctx.strokeStyle = n ? style.borderColor : style.color
      line(x, 13, x, H - 28)
      ctx.fillText(t, x, H - 9, 55)
    })
    ctx.textAlign = 'right'
    ticks(cy, H / 2 / sy, 45 / sy, (n, t) => {
      const y = Y(n)
      if (y < 14 || y > H - 26) return
      ctx.strokeStyle = n ? style.borderColor : style.color
      line(49, y, W - 12, y)
      ctx.fillText(t, 42, y + 3, 40)
    })
    ctx.save()
    ctx.beginPath()
    ctx.rect(48, 8, W - 55, H - 32)
    ctx.clip()
    series.forEach((s, i) => {
      const color = palette[i % palette.length],
        dots = kind === 'dots' || (scatter && i === 0)
      ctx.beginPath()
      ctx.strokeStyle = ctx.fillStyle = color
      ctx.lineWidth = 2
      if (field && i) {
        ctx.strokeStyle = style.color
        ctx.globalAlpha = 0.52
        ctx.lineWidth = 1.25
      }
      let prev = null
      for (const pt of s) {
        if (!valid(pt)) {
          prev = null
          continue
        }
        const u = X(pt[0]),
          v = Y(pt[1])
        if (dots) {
          ctx.moveTo(u + 3, v)
          ctx.arc(u, v, 3, 0, Math.PI * 2)
        } else if (kind === 'bar') {
          ctx.globalAlpha = 0.75
          ctx.fillRect(u - 3, Y(0), Math.min(10, sx * 0.65), v - Y(0))
        } else if (!prev || Math.abs(v - prev[1]) > H * 1.8) {
          ctx.moveTo(u, v)
        } else ctx.lineTo(u, v)
        prev = [u, v]
      }
      if (dots) ctx.fill()
      else if (fill && i === 1 && prev) {
        ctx.lineTo(prev[0], Y(0))
        ctx.lineTo(X(s[0][0]), Y(0))
        ctx.closePath()
        ctx.globalAlpha = 0.24
        ctx.fill()
      } else ctx.stroke()
      ctx.globalAlpha = 1
    })
    if (box) {
      const [a, b, c, d, e] = box.map(Y),
        x = W * 0.82
      ctx.strokeStyle = palette[1]
      ctx.lineWidth = 2
      line(x, a, x, e)
      ctx.fillStyle = '#dff4ee'
      ctx.fillRect(x - 20, d, 40, b - d)
      ctx.strokeRect(x - 20, d, 40, b - d)
      for (const y of [a, c, e]) line(x - 20, y, x + 20, y)
    }
    const mark = hover || marker
    if (valid(mark)) {
      ctx.fillStyle = style.color
      ctx.beginPath()
      ctx.arc(X(mark[0]), Y(mark[1]), 5, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
    if (valid(mark)) {
      ctx.fillStyle = style.color
      ctx.textAlign = 'right'
      ctx.fillText(mark.map((x) => +x.toPrecision(6)).join(' , '), W - 14, 15, W - 60)
    }
  }
  let start, dist, moved
  const pos = (e) => {
    let b = canvas.getBoundingClientRect()
    return [e.clientX - b.left, e.clientY - b.top]
  }
  const distance = () => {
    const [a, b] = Array.from(pointer.values())
    return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1
  }
  function near(e) {
    let [a, b] = pos(e),
      best = Infinity,
      q
    series.forEach((s, i) =>
      s.forEach((pt, j) => {
        if (!valid(pt)) return
        const d = (X(pt[0]) - a) ** 2 + (Y(pt[1]) - b) ** 2
        if (d < best) {
          best = d
          q = { pt, j, i }
        }
      }),
    )
    return q
  }
  canvas.onpointerdown = (e) => {
    start = pos(e)
    pointer.set(e.pointerId, start)
    canvas.setPointerCapture(e.pointerId)
    moved = false
    if (pointer.size === 2) dist = distance()
  }
  canvas.onpointermove = (e) => {
    if (pointer.has(e.pointerId)) {
      const p = pos(e)
      pointer.set(e.pointerId, p)
      if (pointer.size === 2) {
        const d = distance()
        zoom = Math.min(100, Math.max(0.1, (zoom * d) / dist))
        dist = d
        moved = true
      } else if (Math.hypot(start[0] - p[0], start[1] - p[1]) > 2) {
        cx -= (p[0] - start[0]) / sx
        cy += (p[1] - start[1]) / sy
        start = p
        moved = true
      }
    } else hover = near(e)?.pt
    draw()
  }
  canvas.onpointerup = (e) => {
    pointer.delete(e.pointerId)
    start = pointer.values().next().value
    if (!moved) {
      const point = near(e)
      hover = point?.pt
      if (point) click?.(point)
    }
    draw()
  }
  canvas.onpointercancel = (e) => pointer.delete(e.pointerId)
  canvas.onwheel = (e) => {
    e.preventDefault()
    let a = inv(...pos(e))
    zoom = Math.min(100, Math.max(0.12, zoom * Math.exp(-e.deltaY * 0.001)))
    draw()
    let b = inv(...pos(e))
    cx += a[0] - b[0]
    cy += a[1] - b[1]
    draw()
  }
  canvas.ondblclick = () => {
    zoom = 1
    cx = mx
    cy = my
    hover = null
    draw()
  }
  const ro = new ResizeObserver(draw)
  ro.observe(canvas)
  draw()
  return {
    canvas,
    mark(pt) {
      hover = pt
      draw()
    },
    destroy: () => ro.disconnect(),
  }
}
export function threePanel(el, r, ortho = false) {
  const T = window.CYBThree || window.THREE
  const scene = new T.Scene(),
    cam = ortho
      ? new T.OrthographicCamera(-3, 3, 3, -3, 0.01, 250)
      : new T.PerspectiveCamera(43, 1, 0.01, 250)
  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.domElement.className = 'graph'
  el.append(renderer.domElement)
  const controls = new T.OrbitControls(cam, renderer.domElement)
  const group = new T.Group()
  scene.add(group)
  const point = (p) => new T.Vector3(p[0], p[2], -p[1])
  function path(pts, color = 0x19559d) {
    const geo = new T.BufferGeometry().setFromPoints(pts.map(point))
    group.add(new T.Line(geo, new T.LineBasicMaterial({ color })))
  }
  function arrow([p, v], color, len) {
    const vec = point(v)
    if (vec.length() > 1e-12) group.add(new T.ArrowHelper(vec.normalize(), point(p), len, color))
  }
  if (r.cube)
    for (const [v, color] of [
      [r.cube, 0x11877e],
      [r.cube.map((_, i) => [i & 1, (i >> 1) & 1, (i >> 2) & 1]), 0xcb7840],
    ])
      v.forEach((p, i) => {
        for (const a of [1, 2, 4]) if (!(i & a)) path([p, v[i + a]], color)
      })
  if (r.grid) {
    const grid = r.grid,
      geo = new T.BufferGeometry(),
      verts = [],
      colors = [],
      idx = [],
      n = grid.length
    const max = Math.max(...grid.flat().map((p) => Math.abs(p[2]) || 0), 0.001)
    grid.forEach((row, i) =>
      row.forEach((p, j) => {
        const v = point(p)
        verts.push(v.x, v.y || 0, v.z)
        colors.push(...new T.Color().setHSL(0.48 - 0.33 * (p[2] / max), 0.61, 0.51).toArray())
        const a = i * n + j
        if (
          i &&
          j &&
          [p, grid[i - 1][j], grid[i][j - 1], grid[i - 1][j - 1]].every((q) => q[2] !== null)
        )
          idx.push(a, a - n, a - 1, a - 1, a - n, a - n - 1)
      }),
    )
    geo.setIndex(idx)
    geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geo.computeVertexNormals()
    group.add(
      new T.Mesh(
        geo,
        new T.MeshPhongMaterial({
          vertexColors: true,
          side: T.DoubleSide,
          transparent: true,
          opacity: 0.78,
        }),
      ),
    )
    if (r.tangent) {
      const plane = new T.Mesh(
        new T.PlaneGeometry(grid[0][0][0] * -1.1, grid[0][0][0] * -1.1),
        new T.MeshBasicMaterial({
          side: T.DoubleSide,
          transparent: true,
          opacity: 0.45,
          color: 0x814dca,
        }),
      )
      plane.position.copy(point(r.tangent[0]))
      plane.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), point(r.tangent[1]).normalize())
      group.add(plane)
      arrow(r.tangent, 0xc03b25, 1.5)
    } else
      for (const line of r.series) {
        let chunk = []
        for (const [x, y] of line) {
          if (y == null) {
            if (chunk.length > 1) path(chunk, 0x9d3026)
            chunk = []
          } else chunk.push(r.mode === 'contour' ? [x, y, r.level] : [x, r.level, y])
        }
        if (chunk.length > 1) path(chunk, 0x9d3026)
      }
  }
  if (r.path) path(r.path, 0xd66523)
  if (r.arrows) r.arrows.forEach((v) => arrow(v, 0x168777, 0.36))
  if (r.vector) arrow(r.vector, 0x2074c1, 1)
  const box = new T.Box3().setFromObject(group),
    size = Math.max(box.getSize(new T.Vector3()).length(), 0.01)
  group.position.copy(box.getCenter(new T.Vector3())).multiplyScalar(-1)
  group.scale.setScalar(4 / size)
  group.position.multiplyScalar(4 / size)
  group.add(new T.AxesHelper(size * 0.5))
  cam.position.set(4, 3, 5)
  const sun = new T.DirectionalLight(0xffffff, 1.8)
  sun.position.set(3, 7, 5)
  scene.add(sun, new T.AmbientLight(0xffffff, 0.85))
  const draw = () => {
    const b = renderer.domElement.getBoundingClientRect()
    if (!b.width || !b.height) return
    cam.aspect = b.width / b.height
    if (ortho) {
      cam.left = -2.5 * cam.aspect
      cam.right = -cam.left
    }
    cam.updateProjectionMatrix()
    renderer.setSize(b.width, b.height, false)
    renderer.render(scene, cam)
  }
  controls.update()
  controls.addEventListener('change', draw)
  const ro = new ResizeObserver(draw)
  ro.observe(el)
  draw()
  return {
    canvas: renderer.domElement,
    destroy() {
      ro.disconnect()
      controls.dispose()
      scene.traverse((o) => {
        o.geometry?.dispose()
        o.material?.dispose()
      })
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}

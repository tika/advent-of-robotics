// Deterministic Day 1 hinge physics shared with the remote MCP server.
// Matches src/physics.ts and src/lib/validationSeeds.ts.
export const DT = 1 / 120
export const TARGETS = [Math.PI / 6, Math.PI / 2, Math.PI / 4]
const VALIDATION_SEEDS = [1, 2, 3, 4, 5]

function createWorld(part = 1, seed = 1) {
  return {
    frame: { t: 0, q: 0, dq: 0, target: TARGETS[0], torque: 0, effort: 0, hits: 0, stage: 0 },
    history: [{ q: 0, dq: 0 }],
    part,
    seed,
    stable: [0, 0, 0],
    settled: [3, 3, 3],
    chatter: 0,
    previous: 0,
  }
}

function observation(w) {
  const f = w.frame
  const delayed = w.history[Math.max(0, w.history.length - (w.part === 2 ? 3 : 1))]
  return { angle: delayed.q, velocity: delayed.dq, target: f.target, time: f.t }
}

function advance(w, input) {
  if (!Number.isFinite(input)) throw new Error('Torque must be finite.')
  const f = w.frame
  const u = Math.max(-6, Math.min(6, input))
  const bias = w.part === 2 ? (0.8 + 0.12 * (w.seed % 5)) * Math.cos(f.q) : 0
  const friction = w.part === 2 ? 0.17 + 0.025 * (w.seed % 4) : 0
  const drive = u - bias - 0.12 * f.dq
  const stuck = Math.abs(f.dq) < 0.008 && Math.abs(drive) < friction * 1.4
  if (stuck) f.dq = 0
  const net = stuck ? 0 : drive - friction * Math.sign(Math.abs(f.dq) > 0.008 ? f.dq : drive)
  f.dq += (net / 0.16) * DT
  f.q += f.dq * DT
  if (f.q < -0.12 || f.q > 1.95) {
    f.q = Math.max(-0.12, Math.min(1.95, f.q))
    f.dq = 0
    f.hits++
  }
  f.t += DT
  f.torque = u
  f.effort += u * u * DT
  w.chatter += Math.abs(u - w.previous)
  w.previous = u
  const stage = Math.min(2, Math.floor((f.t + 1e-8) / 3))
  if (Math.abs(f.q - f.target) < (w.part === 2 ? 0.25 : 1) * Math.PI / 180 && Math.abs(f.dq) < 0.07) {
    w.stable[f.stage] += DT
    if (w.stable[f.stage] >= 0.25) w.settled[f.stage] = Math.min(w.settled[f.stage], f.t - f.stage * 3 - 0.25)
  } else {
    w.stable[f.stage] = 0
    w.settled[f.stage] = 3
  }
  if (stage !== f.stage) {
    f.stage = stage
    f.target = TARGETS[stage]
  }
  w.history.push({ q: f.q, dq: f.dq })
  if (w.history.length > 5) w.history.shift()
}

function summarize(w) {
  const passed = w.settled.every(t => t < 1.5) && w.stable[2] >= 0.25 && w.frame.hits === 0
  const score = Math.max(0, Math.round(1000 - w.settled.reduce((a, b) => a + b, 0) * 90 - w.frame.effort * 3 - w.chatter * 0.12 - w.frame.hits * 100))
  return { passed, score, settled: w.settled.map(t => Number(t.toFixed(3))), effort: Number(w.frame.effort.toFixed(2)), chatter: Number(w.chatter.toFixed(2)), hits: w.frame.hits }
}

export function normalizeParams(input = {}) {
  const num = (v, def, min, max) => {
    const n = v === undefined || v === null ? def : Number(v)
    if (!Number.isFinite(n)) throw new Error('Controller parameters must be finite numbers.')
    return Math.max(min, Math.min(max, n))
  }
  return {
    kp: num(input.kp, 0, -500, 500),
    kd: num(input.kd, 0, -200, 200),
    ki: num(input.ki, 0, -500, 500),
    gravity_comp: num(input.gravity_comp, 0, -6, 6),
    integrator_limit: num(input.integrator_limit, 2, 0, 20),
    reset_on_target: input.reset_on_target !== false,
  }
}

function runSeed(part, seed, p) {
  const w = createWorld(part, seed)
  let integral = 0
  let lastTarget = -1
  let maxOvershootDeg = 0
  while (w.frame.t < 9 - DT / 2) {
    const o = observation(w)
    if (p.reset_on_target && o.target !== lastTarget) {
      integral = 0
      lastTarget = o.target
    }
    const err = o.target - o.angle
    const u = p.kp * err - p.kd * o.velocity + p.ki * integral + p.gravity_comp * Math.cos(o.angle)
    if (Math.abs(u) < 6) {
      integral = Math.max(-p.integrator_limit, Math.min(p.integrator_limit, integral + err * DT))
    }
    advance(w, u)
    const overDeg = ((w.frame.q - o.target) * 180) / Math.PI
    if (Math.abs(overDeg) > maxOvershootDeg && w.frame.t - w.frame.stage * 3 > 0.4) {
      maxOvershootDeg = Math.max(maxOvershootDeg, Math.abs(overDeg))
    }
  }
  return { seed, ...summarize(w) }
}

export function simulateDay1(part, rawParams) {
  if (part !== 1 && part !== 2) throw new Error('part must be 1 or 2.')
  const params = normalizeParams(rawParams)
  const seeds = part === 2 ? VALIDATION_SEEDS : [1]
  const runs = seeds.map(seed => runSeed(part, seed, params))
  const passed = runs.every(r => r.passed)
  const score = Math.min(...runs.map(r => r.score))
  return { part, params, passed, score, runs }
}

export function generatePython(p) {
  const lines = [
    '# Return torque, clipped to [-6, 6] N·m.',
    '# Angles in radians. dt in seconds.',
  ]
  if (p.gravity_comp !== 0) lines.push('import math')
  lines.push(
    `KP = ${p.kp}`,
    `KD = ${p.kd}`,
    `KI = ${p.ki}`,
  )
  if (p.gravity_comp !== 0) lines.push(`GRAVITY_COMP = ${p.gravity_comp}`)
  if (p.ki !== 0) lines.push(`I_LIMIT = ${p.integrator_limit}`, 'integral = 0.0', 'last_target = None')
  lines.push('', 'def step(obs, dt):')
  if (p.ki !== 0) {
    lines.push('    global integral, last_target')
    if (p.reset_on_target) {
      lines.push('    if obs["target"] != last_target:')
      lines.push('        integral = 0.0')
      lines.push('        last_target = obs["target"]')
    }
  }
  lines.push('    err = obs["target"] - obs["angle"]')
  let expr = 'KP * err - KD * obs["velocity"]'
  if (p.ki !== 0) expr += ' + KI * integral'
  if (p.gravity_comp !== 0) expr += ' + GRAVITY_COMP * math.cos(obs["angle"])'
  lines.push(`    u = ${expr}`)
  if (p.ki !== 0) {
    lines.push('    if abs(u) < 6.0:')
    lines.push('        integral = max(-I_LIMIT, min(I_LIMIT, integral + err * dt))')
  }
  lines.push('    return u', '')
  return lines.join('\n')
}

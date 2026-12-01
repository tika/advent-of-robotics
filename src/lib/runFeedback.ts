import { TARGETS, type Frame } from '../physics'

type Outcome = { passed: boolean; hits: number; settled: number[] }
export function runFeedback(frames: Frame[], outcome: Outcome, part: number): string {
  if (outcome.passed) return part === 1
    ? 'Three deliveries sorted. Clean-world star earned. Now try the heavy parcel in Part 2.'
    : 'Three deliveries sorted, despite the heavy parcel. Try another seed or use less motor effort.'
  if (outcome.hits) return `The gate hit a hard stop ${outcome.hits} time${outcome.hits === 1 ? '' : 's'}. Check the trace before and after the first overshoot.`
  let crossings = 0
  for (let stage = 0; stage < 3; stage++) {
    let previous = 0
    for (const frame of frames.filter(f => f.t >= stage * 3 && f.t < (stage + 1) * 3)) {
      const error = TARGETS[stage] - frame.q
      if (Math.abs(error) < Math.PI / 180) continue
      const sign = Math.sign(error)
      if (previous && sign !== previous) crossings++
      previous = sign
    }
  }
  if (crossings >= 4) return 'The gate keeps crossing the target. Compare how much it overshoots with how quickly it first arrives.'
  const tail = frames.filter(f => f.t > 8.7)
  if (tail.length) {
    const error = tail.reduce((sum, f) => sum + (TARGETS[2] - f.q), 0) / tail.length
    const speed = tail.reduce((sum, f) => sum + Math.abs(f.dq), 0) / tail.length
    if (Math.abs(error) > Math.PI / 180 && speed < 0.07) return `Motion dies away, but the last delivery is still ${Math.abs(error * 180 / Math.PI).toFixed(1)}° off target. Watch the final error, not just the overshoot.`
  }
  const late = outcome.settled.findIndex(time => time >= 1.5)
  if (late >= 0) return `The ${Math.round(TARGETS[late] * 180 / Math.PI)}° delivery missed its 1.5s settling window. Inspect that turn: slow arrival, or motion after arrival?`
  return 'The gate entered each target window but did not hold the final delivery. Inspect the last part of the trace.'
}

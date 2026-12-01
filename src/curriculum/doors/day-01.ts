import type { Day } from '../types'
const day:Day={
  "n": 1,
  "title": "The Gift-Chute Gate",
  "era": "1961",
  "robot": "Gift gate",
  "concept": "Feedback control",
  "time": "30–45 min",
  "act": 1,
  "brief": "It's 1 December. Presents slide down the gift chute, and a hinged gate at the bottom swings each one toward its bin. An elf used to push the gate by hand. This year it has a motor, and nobody has told the motor what to do yet. Your step() sets its torque 120 times a second.",
  "clean": "Track 30°, 90°, then 45°. Settle inside ±1° in 1.5 seconds and hold until the next target, and never hit a stop.",
  "wrench": "A heavy parcel is coming down the chute. The gate now fights gravity, sticky bearings and a sensor that reports a little late, and your controller won't know how heavy the parcel is.",
  "carry": "This hinge becomes one joint in tomorrow’s arm.",
  "source": "https://modernrobotics.northwestern.edu/nu-gm-book-resource/8-2-dynamics-of-a-single-rigid-body-part-1-of-2/",
  "sourceName": "Modern Robotics · single-joint dynamics",
  "live": true,
  "release": "2026-12-01"
}
export default day

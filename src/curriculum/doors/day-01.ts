import type { Day } from '../types'
const day:Day={
  "n": 1,
  "title": "The Gift-Chute Gate",
  "era": "1961",
  "robot": "Gift gate",
  "concept": "Feedback control",
  "time": "30–45 min",
  "act": 1,
  "brief": "It's the first of December and the workshop is wide awake! Presents are whooshing down the gift chute, and at the bottom a little gate swings each one into the right bin. Last year an elf pushed the gate by hand. This year it has a shiny new motor, but nobody has told the motor what to do!\n\nThat's your job. 120 times every second, your step() tells the motor how hard to push.",
  "clean": "Track 30°, 90°, then 45°. Settle inside ±1° in 1.5 seconds and hold until the next target, and never hit a stop.",
  "wrench": "Uh oh, here comes a heavy parcel! Now the gate has to fight gravity, sticky bearings and a sensor that's always a tiny bit late. And nobody will tell you how heavy the parcel is.",
  "carry": "This hinge becomes one joint in tomorrow’s arm.",
  "source": "https://modernrobotics.northwestern.edu/nu-gm-book-resource/8-2-dynamics-of-a-single-rigid-body-part-1-of-2/",
  "sourceName": "Modern Robotics · single-joint dynamics",
  "live": true,
  "release": "2026-12-01"
}
export default day

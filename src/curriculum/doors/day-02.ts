import type { Day } from '../types'
const day:Day={
  "n": 2,
  "title": "The Candy-Cane Reach",
  "era": "1968",
  "robot": "Elf arm",
  "concept": "Inverse kinematics",
  "time": "45–60 min",
  "act": 1,
  "brief": "A candy-cane arm must reach three ornaments without tying itself in a knot.",
  "clean": "Solve the planar two-link arm and touch each ornament. A forward-kinematics helper handles the geometry.",
  "wrench": "One ornament approaches a singularity. Use damping and joint limits rather than unbounded motion.",
  "carry": "Day 1 joint feedback becomes the low-level arm controller.",
  "source": "https://modernrobotics.northwestern.edu/nu-gm-book-resource/6-2-numerical-inverse-kinematics-part-1-of-2/",
  "sourceName": "Modern Robotics · numerical IK",
  "live": false,
  "release": "2026-12-02"
}
export default day

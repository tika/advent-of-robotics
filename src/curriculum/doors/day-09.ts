import type { Day } from '../types'
const day:Day={
  "n": 9,
  "title": "Seeing the Presents",
  "era": "2006",
  "robot": "Camera-equipped elf arm",
  "concept": "Visual servoing",
  "time": "60–90 min",
  "act": 2,
  "brief": "Back at the bench, the camera can see the gift. The arm still has to reach it.",
  "clean": "Use deterministic pinhole projections and tag corners to close the visual loop.",
  "wrench": "Depth becomes noisy and a tag disappears briefly. Keep motion bounded.",
  "carry": "Connect image error to the arm Jacobian from Day 2.",
  "source": "https://faculty.cc.gatech.edu/~seth/ResPages/pdfs/ChaHut06.pdf",
  "sourceName": "Chaumette & Hutchinson · visual servo control",
  "live": false,
  "release": "2026-12-09"
}
export default day

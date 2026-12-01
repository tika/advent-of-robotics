import type { Day } from '../types'
const day:Day={
  "n": 11,
  "title": "Mapping the Ice Caves",
  "era": "2002",
  "robot": "Ackermann rover",
  "concept": "Landmark SLAM",
  "time": "90 min",
  "act": 2,
  "brief": "The cave is unknown, but its crystal beacons have distinctive signatures.",
  "clean": "Localize with a supplied particle-filter scaffold and known beacons.",
  "wrench": "Estimate a small unknown beacon map with feature-based SLAM; no full occupancy-grid stack.",
  "carry": "Extend Day 7 uncertainty to the map itself.",
  "source": "https://www.probabilistic-robotics.org/",
  "sourceName": "Thrun et al. · Probabilistic Robotics",
  "live": false,
  "release": "2026-12-11"
}
export default day

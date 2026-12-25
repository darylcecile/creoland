// Shared motion for every scene. Each helper adds tweens to a scene timeline at an absolute time `t`.
// Things land with overshoot and leave fast. They switch on and off in one frame, so nothing looks like a ghost.
window.Kit = {
  // District centres from src/ui/Map.tsx (percent of island.png), placed on island-wide.png at 6×.
  PINS: [[24, 73], [39, 79], [60, 75], [67, 55], [52, 39], [38, 47], [29, 30]]
    .map(([x, y]) => [144 + 17.28 * x, 11.52 * y]),

  show(tl, target, t) {
    tl.fromTo(target, { opacity: 0 }, { opacity: 1, duration: 0.001 }, t)
  },

  // Springs open: the width leads and the height follows, which reads as squash and stretch.
  pop(tl, target, t, { scale = 0.4, rotation = -5, y = 0, duration = 0.4 } = {}) {
    this.show(tl, target, t)
    tl.fromTo(target, { scaleX: scale, rotation, y }, { scaleX: 1, rotation: 0, y: 0, duration, ease: 'back.out(2.4)' }, t)
    tl.fromTo(target, { scaleY: scale * 0.6 }, { scaleY: 1, duration: duration * 1.15, ease: 'back.out(3.4)' }, t)
  },

  out(tl, target, t, { duration = 0.13, y = -24 } = {}) {
    tl.to(target, { scaleX: 0.3, scaleY: 0.1, y, duration, ease: 'power2.in' }, t)
    tl.set(target, { opacity: 0 }, t + duration)
  },

  // A caption pops in, its icon hops a moment later, and it leaves at `end` (if there is one).
  caption(tl, id, t, end) {
    this.pop(tl, `${id} .lift`, t, { y: -40 })
    tl.fromTo(`${id} img`, { y: 0, rotation: 0 }, { y: -20, rotation: -14, duration: 0.1, ease: 'power2.out' }, t + 0.2)
    tl.to(`${id} img`, { y: 0, rotation: 0, duration: 0.3, ease: 'back.out(4)' }, t + 0.3)
    if (end) this.out(tl, `${id} .lift`, end)
  },

  // Lands from large, squashes on impact and settles. For chips and cards.
  slam(tl, target, t, { scale = 1.7, duration = 0.1, rotation = 0 } = {}) {
    this.show(tl, target, t)
    tl.fromTo(target, { scaleX: scale, scaleY: scale, rotation: rotation * 3 }, { scaleX: 1, scaleY: 1, rotation, duration, ease: 'power3.in' }, t)
    tl.to(target, { scaleX: 1.08, scaleY: 0.88, duration: 0.05, ease: 'power1.out' }, t + duration)
    tl.to(target, { scaleX: 1, scaleY: 1, duration: 0.24, ease: 'back.out(3.5)' }, t + duration + 0.05)
  },

  // Springs up from the ground: stretch on the way up, squash on landing. The origin is at the feet.
  rise(tl, target, t, { from = 220 } = {}) {
    this.show(tl, target, t)
    tl.fromTo(target, { y: from, scaleX: 0.8, scaleY: 1.3 }, { y: -40, scaleX: 0.9, scaleY: 1.14, duration: 0.17, ease: 'power2.out' }, t)
    tl.to(target, { y: 0, scaleX: 1, scaleY: 1, duration: 0.1, ease: 'power2.in' }, t + 0.17)
    this.land(tl, target, t + 0.27)
  },

  // A hop with anticipation, stretch and a landing squash. It lands 0.31 s after `t`.
  hop(tl, target, t, { height = 56, x } = {}) {
    tl.to(target, { scaleX: 1.14, scaleY: 0.84, duration: 0.05, ease: 'power1.out' }, t)
    if (x !== undefined) tl.to(target, { x, duration: 0.26, ease: 'none' }, t + 0.05)
    tl.to(target, { y: -height, scaleX: 0.92, scaleY: 1.12, duration: 0.14, ease: 'power2.out' }, t + 0.05)
    tl.to(target, { y: 0, scaleX: 1, scaleY: 1, duration: 0.12, ease: 'power2.in' }, t + 0.19)
    this.land(tl, target, t + 0.31)
  },

  land(tl, target, t) {
    tl.to(target, { scaleX: 1.18, scaleY: 0.8, duration: 0.04, ease: 'power1.out' }, t)
    tl.to(target, { scaleX: 1, scaleY: 1, duration: 0.16, ease: 'back.out(3)' }, t + 0.04)
  },

  // Plays the 4-frame burst sprite (120 px per frame). The ring opens 0.1 s after `t`.
  burst(tl, target, t) {
    [0, 3, 5, 8].forEach((frame, i) => tl.set(target, { backgroundPositionX: `${-120 * i}px` }, t + frame / 30))
  },

  // Seeded random numbers (mulberry32), so every render is identical.
  rng(seed) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0
      let n = Math.imul(seed ^ (seed >>> 15), 1 | seed)
      n = (n + Math.imul(n ^ (n >>> 7), 61 | n)) ^ n
      return ((n ^ (n >>> 14)) >>> 0) / 4294967296
    }
  },
}

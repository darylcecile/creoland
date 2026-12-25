import type { CreateWorld, Point, Position } from '../game/types'
import { buildLayout, distance, joFollows, type Site } from './layout'
import { nearest, reach, route, startTrail } from './navigation'
import { createRenderer } from './renderer'

export { buildLayout } from './layout'
export { npcRow } from './assets'

const keys: Record<string,Point> = {
  arrowup:{x:0,y:-1}, w:{x:0,y:-1}, arrowdown:{x:0,y:1}, s:{x:0,y:1},
  arrowleft:{x:-1,y:0}, a:{x:-1,y:0}, arrowright:{x:1,y:0}, d:{x:1,y:0},
}
const still = { x:0,y:0 }

function movementKey(event: KeyboardEvent) {
  // Composition can change `key` to Process or Unidentified during a hold.
  const physical = event.code?.replace(/^Key/, '').toLowerCase()
  if (physical && Object.hasOwn(keys,physical)) return physical
  const key = event.key.toLowerCase()
  return Object.hasOwn(keys,key) ? key : undefined
}

export function isPlayTarget(target: EventTarget | null, canvas: HTMLCanvasElement | null) {
  if (!(target instanceof HTMLElement) || target.isContentEditable) return false
  return target === canvas || target === document.body || target.matches('.hud button')
}

export const createWorld: CreateWorld = (canvas,content,initial,callbacks) => {
  let state = initial
  let map = buildLayout(content,state.save.player.districtId,state.save.seed,joFollows(state.save))
  function restore(): Position {
    const p = state.save.player.position
    if (p && map.walkable(p.x,p.y)) return { ...p }
    return { ...map.spawn }
  }
  let player = restore()
  let follow = startTrail(map,player)
  let paused = !!state.dialogue
  let nearby: Site | null | undefined
  let destination: Site | undefined
  let path: Point[] = []
  let stick = still
  let dirty = false
  let lastSave = 0
  let lastFrame = performance.now()
  let clock = 0
  let steps = 0
  const pressed = new Set<string>()
  const render = createRenderer(canvas)
  const controller = new AbortController()
  const { signal } = controller

  function report() {
    const site = nearest(map,player)
    if (nearby === site) return
    nearby = site
    callbacks.onNearby(site?.target ?? null)
  }
  function save() {
    if (!dirty) return
    dirty = false
    lastSave = clock
    callbacks.onPosition({ ...player })
  }
  function cancelPath() {
    destination = undefined
    path = []
  }
  function stop() {
    pressed.clear()
    stick = still
    cancelPath()
    save()
  }
  function interact(site = nearest(map,player)) {
    if (!site || paused || distance(site,player)>reach) return
    stop()
    callbacks.onInteract(site.target)
  }
  function keyboard(event: KeyboardEvent) {
    const movement = movementKey(event)
    const release = event.type === 'keyup'
    // Release even if a modifier was pressed or focus changed during the hold.
    if (release && movement) pressed.delete(movement)
    if (paused || event.altKey || event.metaKey || event.ctrlKey || !isPlayTarget(event.target,canvas)) return
    if (movement) {
      event.preventDefault()
      event.stopPropagation()
      if (release || event.repeat) return
      if (event.target === document.body) canvas.focus({preventScroll:true})
      cancelPath()
      pressed.add(movement)
      return
    }
    if (release || event.isComposing) return
    const key = event.key.toLowerCase()
    if (key===' ' || key==='e') {
      if (key===' ' && event.target instanceof HTMLButtonElement) return
      event.preventDefault()
      if (!event.repeat) interact()
    }
  }
  function tap(event: PointerEvent) {
    if (paused || event.button!==0 || !event.isPrimary) return
    canvas.focus({preventScroll:true})
    const hit = render.pick(event.clientX,event.clientY,map)
    stop()
    if (hit.site && distance(hit.site,player)<=reach) return interact(hit.site)
    destination = hit.site
    path = route(map,player,hit.site ?? hit.point)
  }
  function advance(delta: number) {
    if (destination && distance(player,destination)<1.48) {
      interact(destination)
      return false
    }
    let {x,y} = stick
    for (const key of pressed) { x += keys[key].x; y += keys[key].y }
    while (path.length && distance(player,path[0])<.015) path.shift()
    if (path.length) { x = path[0].x-player.x; y = path[0].y-player.y }
    const length = Math.hypot(x,y)
    if (!length) return false
    const { riding,boostUntil } = state.save.player
    const speed = (riding ? 7.8 : 4.15) * (boostUntil>Date.now() ? 1.35 : 1)
    const stride = Math.min(delta*speed,path.length ? length : Infinity)
    const dx = x/length*stride, dy = y/length*stride
    const prev = { ...player }
    if (Math.abs(x)>Math.abs(y)) player.facing = x<0 ? 'left' : 'right'
    else player.facing = y<0 ? 'up' : 'down'
    if (map.walkable(player.x+dx,player.y)) player.x += dx
    if (map.walkable(player.x,player.y+dy)) player.y += dy
    const moved = distance(prev,player)
    dirty ||= moved>0 || prev.facing!==player.facing
    if (!moved) { cancelPath(); return false }
    steps += moved
    follow?.(moved)
    report()
    callbacks.onActivity()
    return true
  }
  function frame(now: number) {
    const delta = Math.min(.045,(now-lastFrame)/1000)
    lastFrame = now
    if (!paused && !document.hidden && document.hasFocus()) {
      clock += delta
      const moving = advance(delta)
      if (!moving || clock-lastSave>.55) save()
      render.draw(map,state,player,clock,moving ? steps : 0,path.at(-1))
    } else if (render.needsPaint()) render.draw(map,state,player,clock,0)
    if (!signal.aborted) request = requestAnimationFrame(frame)
  }
  window.addEventListener('keydown',keyboard,{signal,capture:true})
  window.addEventListener('keyup',keyboard,{signal,capture:true})
  document.addEventListener('focusout',() => pressed.clear(),{signal})
  window.addEventListener('blur',stop,{signal})
  window.addEventListener('pagehide',stop,{signal})
  document.addEventListener('visibilitychange',stop,{signal})
  canvas.addEventListener('pointerdown',tap,{signal})
  report()
  let request = requestAnimationFrame(frame)
  return {
    update(next,blocked) {
      state = next
      paused = blocked || !!next.dialogue
      const travelling = map.district.id !== next.save.player.districtId
      const following = joFollows(next.save)
      if (travelling || following !== !!map.companion) {
        if (travelling) dirty = false
        stop()
        map = buildLayout(content,next.save.player.districtId,next.save.seed,following)
        if (travelling) player = restore()
        follow = startTrail(map,player)
        render.invalidate()
        report()
      } else if (paused) stop()
    },
    move(vector) {
      if (paused) return
      if (vector.x || vector.y) cancelPath()
      stick = { ...vector }
    },
    interact() { interact() },
    destroy() {
      controller.abort()
      cancelAnimationFrame(request)
      render.destroy()
      stop()
    },
  }
}

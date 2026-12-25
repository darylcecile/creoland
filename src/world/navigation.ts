import type { GameState, Point, Target } from '../game/types'
import { distance, type Layout, type Site } from './layout'

export const reach = 1.85

export function startTrail(map: Layout, player: Point) {
  const jo = map.companion
  if (!jo) return
  const gap = 1.35
  if (distance(jo,player)>reach || distance(jo,player)<.7) {
    // A resumed save has no trail. Prefer a free spot beside the player.
    const spots = [[-1,0],[1,0],[0,1],[0,-1]].map(([dx,dy]) => ({x:player.x+dx*gap,y:player.y+dy*gap}))
    const safe = spots.filter(p => map.walkable(p.x,p.y))
    const free = safe.find(p => map.targets.every(s => distance(p,s)>1))
    const spot = free ?? safe[0] ?? player
    jo.x = spot.x
    jo.y = spot.y
  }
  const trail = [{x:player.x,y:player.y}]
  let length = distance(jo,player)
  return function follow(moved: number) {
    const last = trail.at(-1)!
    const stride = distance(last,player)
    // Sample by distance so slow movement cannot grow the queue indefinitely.
    if (stride>=.06) {
      trail.push({x:player.x,y:player.y})
      length += stride
    }
    let travel = Math.min(length-gap,moved*1.5)
    while (travel>0 && trail.length) {
      const next = trail[0]
      const d = distance(jo,next)
      if (!d) { trail.shift(); continue }
      const dx = next.x-jo.x, dy = next.y-jo.y
      const step = Math.min(travel,d)
      jo.x += dx*step/d
      jo.y += dy*step/d
      jo.steps += step
      if (Math.abs(dx)>Math.abs(dy)) jo.facing = dx<0 ? 'left' : 'right'
      else jo.facing = dy<0 ? 'up' : 'down'
      travel -= step
      length -= step
      if (step===d) trail.shift()
    }
  }
}

export function objective(map: Layout, state: GameState) {
  const step = state.objective
  if (!step) return
  let goal: Target = step.target
  if (step.districtId !== map.district.id) {
    goal = { kind:'bus' }
    if (map.district.neighbours.includes(step.districtId)) goal = { kind:'exit',id:step.districtId }
  }
  return map.targets.find(({target}) => target.kind === goal.kind &&
    (goal.kind === 'bus' || (target.kind !== 'bus' && target.id === goal.id)))
}

export function nearest(map: Layout, player: Point) {
  let best: Site | null = null
  let min = reach
  for (const site of map.targets) {
    const d = distance(player,site)
    if (map.companion && d<=reach && site.target.kind==='npc' && site.target.id==='lina') return site
    if (d <= min) { best = site; min = d }
  }
  return best
}

// Resolve a blocked tap to the nearest shore or doorstep, then use A* with
// diagonal costs. The layout only exposes ground connected to the spawn.
export function route(map: Layout, player: Point, goal: Point) {
  const start = { x:Math.round(player.x),y:Math.round(player.y) }
  let end = { x:Math.round(goal.x), y:Math.round(goal.y) }
  if (!map.walkable(end.x,end.y)) {
    end = start
    for (let x=0;x<map.width;x++) for (let y=0;y<map.height;y++) {
      if (map.walkable(x,y) && distance({x,y},goal)<distance(end,goal)) end={x,y}
    }
    goal = end
  }
  type Step = Point & { cost:number; score:number; prev?:Step }
  const open: Step[] = [{...start,cost:0,score:0}]
  const costs = new Float64Array(map.width*map.height).fill(Infinity)
  costs[start.y*map.width+start.x] = 0
  while (open.length) {
    let best = 0
    for (let j=1;j<open.length;j++) if (open[j].score<open[best].score) best=j
    const [p] = open.splice(best,1)
    if (p.x===end.x && p.y===end.y) {
      const path = [goal]
      for (let step=p.prev; step?.prev; step=step.prev) path.unshift({x:step.x,y:step.y})
      return path
    }
    for (let dy=-1;dy<=1;dy++) for (let dx=-1;dx<=1;dx++) {
      const next = { x:p.x+dx,y:p.y+dy }
      const cost = p.cost+(dx && dy ? Math.SQRT2 : 1)
      const index = next.y*map.width+next.x
      if (!map.walkable(next.x,next.y) || costs[index]<=cost) continue
      if (!map.walkable(next.x,p.y) || !map.walkable(p.x,next.y)) continue
      costs[index] = cost
      open.push({...next,cost,score:cost+distance(next,end),prev:p})
    }
  }
  return []
}

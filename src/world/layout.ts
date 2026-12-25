import type { Content, District, Point, Position, Save, Target } from '../game/types'

export const tile = 16
export const width = 56
export const height = 44
export type Site = Point & { target: Target; sprite: number; name: string }
export type Prop = Point & { art: string; variant: number }
export type Road = { points: Point[]; radius: number }
export type Layout = ReturnType<typeof buildLayout>
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

export function randomSource(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let n = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    n ^= n + Math.imul(n ^ (n >>> 7), 61 | n)
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296
  }
}

// Signed distance from the bank, positive inland. The creek has two crossings.
export function shoreline(biome: District['biome'], phase: number, x: number, y: number) {
  const wave = Math.sin(x * .49 + phase) * .61 + Math.cos(x * .93) * .22
  switch (biome) {
    case 'coast': return 25.5 - y + wave + Math.sin(x * .52)*.48 + Math.cos(x*.95)*.31 - .72*Math.exp(-((x-29)**2)/8)
    case 'harbour': return 26 - y
    case 'river': return Math.abs(x - 33 - Math.sin(y * .38 + phase) * 1.2) - 2.2
    case 'forest': return Math.hypot(x - 22, (y - 28) * 1.5) - 3 + wave
    case 'hills': return 38 - y + wave * 2
    case 'farm': return Math.abs(y - 31) - 1.3 + wave * .5
    case 'market': return 39 - y
  }
}

export function boardwalk(biome: District['biome'], x: number, y: number) {
  if (biome === 'river') return x >= 29 && x <= 37 && (Math.abs(y - 21) < 1.5 || Math.abs(y - 11) < 1.5)
  if (biome === 'farm') return y >= 28 && y <= 34 && Math.abs(x - 28) < 1.5
  if (biome === 'coast') return Math.abs(x - 24) < 1.25 && y >= 23.6 && y < 29.5
  return biome === 'harbour' && y >= 25 && y < 34.5 && [13, 28, 42].some(p => Math.abs(p - x) < 2.5)
}

const plans = {
  coast: [[-3,-3],[9,-4],[-12,-5],[1,-12],[16,-12],[-18,-13]],
  farm: [[5,-4],[-9,-6],[15,3],[-14,6],[8,-12]],
  river: [[-4,-4],[12,-3],[-13,4],[15,9],[-14,-12]],
  forest: [[-6,-5],[7,4],[3,-11],[-15,5]],
  hills: [[3,-5],[-10,4],[14,-8],[-14,-12],[7,10]],
  market: [[-3,-2],[4,-3],[-7,-3],[8,-3],[-9,6],[9,6],[-16,-12],[15,-12]],
  harbour: [[-9,-3],[-3,-3],[5,-3],[11,-3],[-16,-4],[6,-12],[-6,-12]],
}

// Local meeting places, relative to spawn: waterfronts, shop fronts, fields and gardens.
const meetingPlaces = {
  coast: [[-4,4.6],[4.6,1],[-17,-1],[-20,-6],[-13,-10],[-9,-13],[1,-9],[11,-10],[16,-8],[18,-2],[-15,2],[12,3]],
  harbour: [[-4,0],[0,5],[-15,9],[14,7],[-17,-2],[-20,-8],[-11,-10],[2,-10],[11,-9],[19,-4],[-9,4],[18,3]],
  market: [[-4,-1],[5,1],[-16,-2],[14,-1],[-12,-10],[4,-10],[16,-9],[-10,8],[9,8],[-16,6],[-5,10],[0,15]],
  farm: [[-4,1],[5,-1],[-16,-1],[-10,-4],[-13,8],[-6,9],[0,12],[6,7],[14,5],[17,-2],[10,-10],[-15,-10]],
  hills: [[-4,1],[4,-2],[-16,-1],[-10,6],[-6,10],[0,13],[7,12],[9,5],[15,-6],[17,-1],[3,-10],[-14,-10]],
  river: [[-4,-1],[-1,5],[-17,-2],[-12,6],[-7,10],[0,13],[12,5],[16,11],[15,-1],[11,-10],[1,-10],[-13,-10]],
  forest: [[-4,1],[4,-1],[-17,-1],[-15,7],[-9,9],[-4,11],[0,15],[8,6],[15,1],[17,-7],[4,-9],[-11,-10]],
}

function clearOfScenery(p: Point, props: Prop[]) {
  return props.every(prop => {
    const dx = Math.abs(prop.x-p.x), dy = prop.y-p.y
    if (dx>2.6 || dy< -1.4 || dy>4.5) return true
    switch (prop.art) {
      case 'house': case 'stall': return dx>2.5
      case 'tree': case 'mangrove': case 'banyan': case 'filao': case 'rock_garden':
      case 'palm': case 'palm_lean_left': case 'banana': case 'banana_b':
      case 'flamboyant': case 'coconut_palm': case 'mango_tree': case 'forest_tree': return dx>2
      case 'lamp': case 'flag': return dx>1 || dy>2.5
      case 'bench': case 'picnic': case 'boat': return dx>1.9 || dy>1.6
      case 'post': return dx>.8 || dy>1
      default: return dx>1.3 || dy>1.5
    }
  })
}

function clearOfSite(p: Point, site: Site) {
  if (distance(p,site)<2.6) return false
  const {target} = site
  if (target.kind==='npc' || target.kind==='exit') return true
  const height = target.kind==='discovery' && target.id==='hall' ? 5.5 : 3.5
  return Math.abs(p.x-site.x)>2.7 || site.y-p.y>height || p.y-site.y>1.5
}

export function joFollows(save: Save) {
  return save.player.districtId === 'cove' && save.questSteps.invitation === 4
}

export function buildLayout(content: Content, districtId: string, seed: number, following = false) {
  const district = content.districts.find(d => d.id === districtId)
  if (!district) throw new Error(`Unknown district: ${districtId}`)
  for (const letter of districtId) seed = Math.imul(seed ^ letter.charCodeAt(0), 16777619)
  const random = randomSource(seed)
  const roll = (max: number) => Math.floor(random() * max)
  const phase = random() * Math.PI * 2
  const { biome } = district
  const bank = (x: number, y: number) => shoreline(biome, phase, x, y)
  const deck = (x: number, y: number) => boardwalk(biome, x, y)
  const spawn: Position = { x: 28, y: 21, facing: 'down' }
  const point = (dx: number, dy: number) => ({ x: spawn.x + dx, y: spawn.y + dy })
  const targets: Site[] = []
  const props: Prop[] = []
  const roads: Road[] = []
  const cells = new Uint8Array(width * height)
  const inside = (x: number,y: number) => x >= 2 && y >= 2 && x < width - 2 && y < height - 2
  const walkable = (x: number, y: number) => {
    x = Math.round(x); y = Math.round(y)
    return inside(x,y) && cells[y * width + x] === 1
  }
  const road = (radius: number, ...points: Point[]) => roads.push({ points, radius })
  const bend = roll(3) - 1
  road(1.17, point(-28,-1), point(-16,-1), point(-10,1), point(-5,1), point(-1,0), point(5,0), point(8,.6), point(12,bend), point(17,-1), point(28,-1))
  road(1.08, point(0,0), point(1,-3), point(1,-7), point(-2,-10), point(-2,-21))
  road(.98, point(-20,-1), point(-20,-8), point(-11,-10), point(16,-10), point(19,-6), point(19,-1))
  const coastal = biome === 'coast' || biome === 'harbour'
  if (biome === 'coast') road(.77, point(-4,0), point(-4,4))
  if (!coastal) {
    road(1.1, point(0,0), point(-1,4), point(0,9), point(0,21))
    road(.92, point(-18,0), point(-16,8), point(-8,10), point(0,9))
  }
  if (biome === 'harbour') for (const x of [-15,0,14]) road(1.22,point(x,0),point(x,4))

  for (let y = 2; y < height-2; y++) for (let x = 2; x < width-2; x++) {
    if (deck(x,y) || bank(x,y) > .25) cells[y * width + x] = 1
  }
  const reserve = (x: number, y: number, w: number, h: number) => {
    for (let row = y-h+1; row <= y; row++) for (let col = x-w; col <= x+w; col++) {
      if (inside(col,row)) cells[row * width + col] = 0
    }
  }
  function place(art: string, p: Point, variant = roll(8)) {
    props.push({ ...p, art, variant })
  }
  plans[biome].forEach(([dx,dy], i) => {
    const stall = biome === 'market' && i < 4
    const p = point(dx,dy + (i === 0 || biome==='harbour' || stall ? 0 : roll(2)))
    const art = stall ? 'stall' : 'house'
    const radioHouse = biome==='coast' && i===0
    const fixed = coastal || biome==='market'
    const building = fixed ? i : i + roll(3) * 2
    place(art,p,building)
    reserve(p.x,p.y,stall ? 1 : 2,stall ? 2 : 3)
    if (radioHouse) {
      place('flag',point(-.94,-2.68))
      place('flowerbed',point(-4.42,-1.85),0)
      place('flowerbed',point(-1.58,-1.85),1)
    } else if (biome==='coast' && i<=2) {
      place('bush_bougainvillea',{ x:p.x-1.55,y:p.y+.55 },0)
      place('basalt',{ x:p.x-1.55,y:p.y+.8 },0)
      place('flowerbed',{ x:p.x+1.5,y:p.y+.8 },i)
    } else if (stall) {
      place('basket',{x:p.x-1.25,y:p.y+.45})
      place('basket',{x:p.x+1.25,y:p.y+.45})
    } else {
      place('flowers',{ x:p.x-1.8,y:p.y+.48 })
      place('basket',{ x:p.x+1.73,y:p.y+.38 })
    }
    const street = dy < -8 ? -10 : 0
    road(.66,p,point(dx,street))
  })
  const npcSpots = [point(1.55,-.35),point(-8,1),point(10,0),point(-4,-9),
    ...meetingPlaces[biome].map(([x,y]) => point(x,y))]
  const findSpots = [point(0,8),point(14,-6),point(-17,-8),point(0,-15)]
  if (biome === 'coast') findSpots.splice(0,3,point(6,3),point(-4,8),point(-17,-8))
  if (biome === 'harbour') findSpots[0] = point(0,9)
  if (biome === 'river') findSpots.splice(0,3,point(5,0),point(-4,4),point(5,-10))
  if (biome === 'farm') findSpots.splice(1,2,point(-4,-1.4),point(3.6,4))
  if (biome === 'hills') findSpots[2] = point(-3,-1.5)
  if (biome === 'forest') findSpots[2] = point(-3,-1.6)
  if (biome === 'market') findSpots[2] = point(4,4)
  for (let i=1;i<4;i++) {
    npcSpots[i].x += roll(3)-1
    npcSpots[i].y += roll(2)-1
  }
  const locals = content.npcs.filter(n => n.districtId === districtId)
  locals.sort((a,b) => Number(b.name === 'Lina') - Number(a.name === 'Lina'))
  function add(p: Point, target: Target, name: string, sprite = 0) {
    targets.push({ ...p, target, name, sprite })
  }
  locals.forEach((npc,i) => add(npcSpots[i],{ kind:'npc',id:npc.id },npc.name,npc.sprite))
  content.discoveries.filter(d => d.districtId === districtId).forEach((d,i) => {
    add(findSpots[i] ?? point(-i,-1),{ kind:'discovery',id:d.id },d.name,i)
  })
  add(point(-12,-1),{ kind:'bus' },'Bus')
  const exits = [point(22,-1),point(-22,-1),point(-2,-17),point(18,-6),point(-19,-6),point(8,-10)]
  district.neighbours.forEach((id,i) => {
    const name = content.districts.find(d => d.id === id)?.name ?? id
    add(exits[i],{ kind:'exit',id },name,i)
  })
  if (biome === 'farm' || biome === 'hills') {
    const crop = biome === 'farm' ? 'sugar_cane' : 'tea_rows'
    for (const [dx,dy] of [[-6,-6],[5,4],[-13,4],[10,-8],[6,-16],[-20,-16]]) {
      for (let row=0;row<3;row++) for (let col=0;col<5;col++) {
        const p = point(dx+col,dy+row)
        if (!walkable(p.x,p.y) || targets.some(t => distance(t,p)<1.5)) continue
        if (roads.some(r => pathDistance(p,r)<r.radius+.4)) continue
        place(crop,p,0)
        if (biome==='farm' && row===2) place('fence_h',point(dx+col,dy+row+.6),0)
        if (biome==='hills' && row!==0) place('basalt',point(dx+col,dy+row+.46),0)
        reserve(p.x,p.y,0,1)
      }
    }
  }
  if (biome==='hills') {
    place('vacoas',point(-5.75,-1.55))
    place('rock_garden',point(2.75,5))
    place('bench',point(-4.5,3.7))
    place('bush_tea',point(-6,3.75))
    place('bush_tea',point(-3,3.75))
  }
  if (biome==='forest') {
    for (const x of [-4.45,-3.45,-2.45]) place('fence_h',point(x,-2.1))
    place('bike_right',point(-4.12,-2.9))
    place('flowerbed',point(-1.35,-1.65))
    place('stone_flowers',point(5,-1.85))
  }
  if (biome==='river') {
    for (const y of [-10,0]) for (const side of [-1.4,1.4]) {
      for (const x of [3,4,6,7]) place('bridge_rail',point(x,y+side))
      for (const x of [2.5,4.5,5.5,7.5]) place('post',point(x,y+side))
    }
    for (const y of [-2.45,5.45]) {
      const centre = 5 + Math.sin((spawn.y+y-.5)*.38+phase)*1.2
      place('boat',point(centre,y),Number(y>0))
      place('post',point(centre-1.65,y))
      place('post',point(centre+1.65,y))
    }
    place('barrel',point(-5.6,4))
    place('crate',point(-2.65,4))
    for (const y of [-4.6,3.55,7.6]) {
      const centre = 5 + Math.sin((spawn.y+y)*.38+phase)*1.2
      for (const x of [centre-2.3,centre+2.3]) {
        place('mangrove',point(x,y))
        reserve(spawn.x+Math.round(x),spawn.y+Math.round(y),0,1)
      }
    }
  }
  if (coastal) {
    place('boat',point(-20,8+roll(3)))
    if (biome==='coast') {
      place('boat',point(-8,8+roll(3)),1)
      const shore = Math.max(...[.1,.8,1.45,2.1,2.8].map(x => bank(spawn.x+x,spawn.y)))
      place('boat',point(1.45,shore+1.65),0)
    }
    const east = biome==='coast' ? 18 : 18.5
    for (const dx of [10,east]) place('boat',point(dx,8+roll(3)))
    const rocks = biome==='coast' ? [-16,14,22] : [-10,-6,6,22]
    for (const dx of rocks) place('sea_rock',point(dx,8.8+roll(3)))
    const piers = biome==='coast' ? [-4] : [-15,0,14]
    const rail = biome==='coast' ? 1.18 : 2.4
    for (const pier of piers) for (const side of [-rail,rail]) {
      const ends = biome==='coast' ? [3.1,5.8,8.45] : [4,7,10,13]
      for (const y of ends) place('post',point(pier+side,y))
    }
  }
  const wildlife = biome==='coast' ? point(3.55,6) : point(-7.2,2.5)
  place('wildlife',wildlife)
  // Keep foreground canopies away from the opening conversation and paths.
  const clear = (p: Point) => distance(p,spawn) > 3 && targets.every(t => distance(t,p) > 2.2 && !(Math.abs(t.x-p.x)<=2 && p.y>t.y && p.y-t.y<=4))
  const trees: Point[] = []
  function tree(p: Point, art: string) {
    if (inside(p.x,p.y) && !walkable(p.x,p.y)) return
    if (bank(p.x,p.y) < .8 || deck(p.x,p.y) || !clear(p)) return
    if (trees.some(t => distance(t,p) < 1.68)) return
    if (props.some(t => (t.art === 'house' || t.art === 'stall') && Math.abs(t.x-p.x)<3.2 && Math.abs(t.y-p.y)<3.5)) return
    trees.push(p)
    place(art,p)
    reserve(p.x,p.y,0,1)
  }
  if (biome === 'coast') {
    tree(point(-8,-3),'flamboyant'); tree(point(-9,-5),'tree')
    tree(point(3,-4),'flamboyant'); tree(point(5,-5),'coconut_palm')
    tree(point(3,-7),'tree'); tree(point(-7,-7),'forest_tree')
    tree(point(-2,-7),'mango_tree'); tree(point(-5,-7),'forest_tree')
    place('palm_lean_left',point(-5.86,-3.7))
    place('hibiscus_banana',point(6.2,-3.55))
    place('stone_flowers',point(-6.35,-1.85))
    reserve(spawn.x-6,spawn.y-2,1,1)
    for (const x of [3,4,5]) {
      place('fence_h',point(x,-3.25))
      place('vegetables',point(x,-1.78),x)
      reserve(spawn.x+x,spawn.y-2,0,2)
    }
    place('flowers',point(6.1,-1.92)); place('picnic',point(-1.38,3.15))
    place('flowerbed',point(.78,2.58),2)
    place('bush_hibiscus',point(-6.18,3.38)); place('banana_b',point(-7,3.6))
    place('basalt',point(-6.18,3.6),0)
    place('blossoms',point(-7.52,3.64),1)
    for (const x of [-15,9,17]) {
      const y = Math.min(4,bank(spawn.x+x,spawn.y)-.6,bank(spawn.x+x+.8,spawn.y)-.4)
      if (y<2.8) continue
      place('bush_hibiscus',point(x,y),0)
      place('blossoms',point(x+.8,y),1)
    }
    place('sea_rock',point(-1.48,7.4))
  }
  if (biome==='forest') {
    for (const [x,y] of [[-2,-7],[-2,-5],[-1,-3],[4,-4],[6,-3],[8,-5],[8,-3]]) {
      const species = x===6 ? 'banyan' : 'forest_tree'
      tree(point(x,y),species)
    }
  }
  if (biome==='river') {
    for (const [x,y] of [[-8,-3],[-2,-8],[0,-5],[10,6]]) tree(point(x,y),'mangrove')
  }
  if (biome==='harbour') {
    for (const side of [-1,1]) {
      place('boat',point(side*4.4,6.55),Number(side>0))
      place('crate',point(side*5.8,4.5))
      for (const x of [3.2,4.8]) place('post',point(side*x,4.85))
    }
  }
  if (biome==='market' || biome==='harbour') {
    const lamps = biome==='harbour' ? [-6,3,9,15] : [-9,-5.2,6,10]
    for (const x of lamps) place('lamp',point(x,-1.67))
    const benches = biome==='harbour' ? [-10,-5,5,10,19] : [-13,-4,15]
    for (const x of benches) {
      place('bench',point(x,3.25))
      place('bush_bougainvillea',point(x-1.65,3.25))
    }
  }
  for (let i = 0; i < 650; i++) {
    const p = { x:roll(width), y:roll(height) }
    const outer = !inside(p.x,p.y)
    if (Math.abs(p.x-spawn.x)<7 && Math.abs(p.y-spawn.y)<6) continue
    if (biome==='hills' && Math.abs(p.x-spawn.x-3)<3 && p.y>=spawn.y+6 && p.y<=spawn.y+8) continue
    if (!outer && roads.some(r => pathDistance(p,r) < r.radius + .95)) continue
    if (!outer && biome !== 'forest' && random() < .55) continue
    const art = coastal && random() < .66 ? 'palm' : 'tree'
    tree(p,art)
  }
  for (let y=-9;y<height+12;y+=2) for (let x=-10;x<width+12;x+=2) {
    if (inside(x,y) || bank(x,y)<.4) continue
    place('tree',{x:x+random()*.8,y:y+random()*.72})
  }
  for (let i = 0; i < 420; i++) {
    const p = { x:roll(width),y:roll(height) }
    if (Math.abs(p.x-spawn.x)<7 && Math.abs(p.y-spawn.y)<6) continue
    if (!walkable(p.x,p.y) || !clear(p) || deck(p.x,p.y)) continue
    if (roads.some(r => pathDistance(p,r) < r.radius+.24)) continue
    if (props.some(other => distance(other,p)<.9)) continue
    const art = ['blossoms','bush','rock','bush','flowers'][roll(5)]
    place(art,p)
  }
  // Retain only the connected landmass. Move a blocked anchor to its closest
  // free approach, so a new building or irregular bank cannot strand a quest.
  const queue = [{ x:spawn.x,y:spawn.y }]
  cells[spawn.y * width + spawn.x] = 2
  for (let i=0; i<queue.length; i++) {
    const {x,y} = queue[i]
    for (const p of [{x:x+1,y},{x:x-1,y},{x,y:y+1},{x,y:y-1}]) {
      if (!walkable(p.x,p.y)) continue
      cells[p.y*width+p.x] = 2
      queue.push(p)
    }
  }
  for (let i=0; i<cells.length; i++) cells[i] = Number(cells[i] === 2)
  // Resolve the opening conversation and fixed landmarks first. Keep content order
  // in targets so that moving a resident never changes their identity or sprite.
  const residents = targets.filter(t => t.target.kind==='npc')
  const landmarks = targets.filter(t => t.target.kind!=='npc')
  const placed: Site[] = []
  for (const site of [...residents.slice(0,1),...landmarks,...residents.slice(1)]) {
    const resident = site.target.kind==='npc' && site!==residents[0]
    const available = (p: Point) => {
      if (!resident) return placed.every(other => distance(p,other)>2)
      if (biome==='coast' && Math.abs(p.x-wildlife.x)<2 && bank(p.x,p.y)<1.9) return false
      if (distance(p,spawn)<4 || (!deck(p.x,p.y) && bank(p.x,p.y)<.5)) return false
      if (!placed.every(other => clearOfSite(p,other)) || !clearOfScenery(p,props)) return false
      return walkable(p.x,p.y+1) || walkable(p.x-1,p.y) || walkable(p.x+1,p.y)
    }
    if (!walkable(site.x,site.y) || !available(site)) {
      let closest: Point | undefined
      let best = Infinity
      for (const p of queue) {
        const d = distance(p,site)
        if (d>=best || !available(p)) continue
        closest = p
        best = d
      }
      if (!closest) throw new Error(`No open approach for ${site.name} in ${districtId}`)
      Object.assign(site,closest)
    }
    placed.push(site)
  }
  // Keep seeded placement identical when Jo leaves his usual spot.
  const jo = following ? targets.findIndex(s => s.target.kind==='npc' && s.target.id==='jo') : -1
  const companion = jo < 0 ? undefined : { ...targets.splice(jo,1)[0], facing:'down' as Position['facing'], steps:0 }
  return { width,height,seed,district,spawn,targets,companion,props,roads,walkable,bank,deck }
}

export function pathDistance(p: Point, road: Road) {
  let closest = Infinity
  for (let i=1; i<road.points.length; i++) {
    const a = road.points[i-1], b = road.points[i]
    const dx = b.x-a.x, dy = b.y-a.y
    const fraction = ((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy || 1)
    const t = Math.max(0,Math.min(1,fraction))
    const x = a.x+t*dx-p.x, y = a.y+t*dy-p.y
    closest = Math.min(closest,x*x+y*y)
  }
  return Math.sqrt(closest)
}

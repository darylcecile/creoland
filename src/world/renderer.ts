import type { District, GameState, Point, Position, Season } from '../game/types'
import { createAtlas } from './assets'
import { distance, randomSource, tile, type Layout, type Prop, type Site } from './layout'
import { nearest, objective } from './navigation'
import { margin, paintTerrain } from './terrain'

const ink = '#1b2340'
const cream = '#fff6dc'
const yellow = '#ffd34e'
const clamp = (n:number,lo:number,hi:number) => Math.min(hi,Math.max(lo,n))
const round = Math.round

function bubble(ctx: CanvasRenderingContext2D,x:number,y:number,quest:boolean) {
  ctx.fillStyle = ink
  ctx.fillRect(x-7,y-15,14,11); ctx.fillRect(x-5,y-17,10,15)
  ctx.fillRect(x-3,y-3,6,2); ctx.fillRect(x-1,y-1,2,2)
  ctx.fillStyle = quest ? yellow : cream
  ctx.fillRect(x-6,y-14,12,9); ctx.fillRect(x-4,y-16,8,13)
  ctx.fillRect(x-2,y-3,4,1); ctx.fillRect(x-1,y-2,2,1)
  ctx.fillStyle = cream; ctx.fillRect(x-4,y-16,8,1)
  ctx.fillStyle = ink
  if (quest) {
    ctx.fillRect(x-1,y-14,2,6); ctx.fillRect(x-1,y-7,2,2)
  } else for (const dx of [-4,-1,2]) ctx.fillRect(x+dx,y-10,2,2)
}

function sparkle(ctx:CanvasRenderingContext2D,x:number,y:number,size:number) {
  ctx.fillStyle='#fead20'
  ctx.fillRect(x-2,y-2,5,5)
  ctx.fillStyle=cream
  ctx.fillRect(x-size,y,2*size+1,1); ctx.fillRect(x,y-size,1,2*size+1)
}

function shadow(ctx:CanvasRenderingContext2D,x:number,y:number) {
  ctx.fillStyle='#452b474d'
  ctx.fillRect(x-7,y-2,14,3); ctx.fillRect(x-5,y+1,10,1)
}

function raindrop(ctx:CanvasRenderingContext2D,x:number,y:number,phase:number) {
  if (phase<6) {
    const rise = 6-phase
    x+=rise*2; y-=rise*6
    ctx.fillStyle='#efffff70'; ctx.fillRect(x+1,y-4,1,3)
    ctx.fillStyle='#f5ffffbc'; ctx.fillRect(x,y-1,1,3)
  } else if (phase===6) {
    ctx.fillStyle='#f5ffffdb'
    ctx.fillRect(x-1,y,3,1); ctx.fillRect(x-2,y-2,1,1); ctx.fillRect(x+2,y-2,1,1)
  } else if (phase<10) {
    const r = phase-5
    ctx.fillStyle=phase===9 ? '#d3faff55' : '#e6ffffa8'
    ctx.fillRect(x-r,y,1,1); ctx.fillRect(x+r,y,1,1)
    ctx.fillRect(x-r+1,y-1,2*r-1,1); ctx.fillRect(x-r+1,y+1,2*r-1,1)
  }
}

// Visible half-width and height above the prop's ground anchor, excluding sheet padding.
type Bounds = readonly [number,number]
const propBounds: Record<string,Bounds> = {
  flowerbed:[10,13], vegetables:[8,18], basalt:[10,5], blossoms:[8,8], basket:[6,11],
  post:[3,10], fence_h:[8,11], sugar_cane:[8,8], tea_rows:[8,8], rock:[7,11],
  sea_rock:[14,24], bench:[15,11], lamp:[5,29], picnic:[20,29], flag:[16,39],
  stone_flowers:[21,24], hibiscus_banana:[18,35], coconut_palm:[21,55],
  palm_lean_left:[16,36], flamboyant:[28,47], mango_tree:[16,30], forest_tree:[14,30],
  banana_b:[14,30],
}
// Variant order follows objectName in assets.ts.
const forestTrees: Bounds[] = [propBounds.forest_tree,[28,53],[15,45],[15,30]]
const otherTrees: Bounds[] = [propBounds.mango_tree,propBounds.flamboyant,[14,30],propBounds.forest_tree,[15,30],[15,45]]

function boundsFor(prop:Prop,biome:District['biome']): Bounds {
  const {art,variant} = prop
  if (art==='house') {
    if (biome==='coast' && variant===0) return [30,64]
    if (biome==='coast' && (variant===1 || variant===2)) return [34,60]
    return [32,62]
  }
  if (art==='stall') return variant%2===0 ? [24,42] : [16,28]
  if (art==='palm') return variant%3===0 ? propBounds.coconut_palm : [16,36]
  if (art==='tree') {
    if (biome==='river') return [16,30]
    if (biome==='hills' && variant===6) return [24,45]
    const trees = biome==='forest' ? forestTrees : otherTrees
    return trees[variant%trees.length]
  }
  return propBounds[art] ?? [8,14]
}

function markerHeight(site:Site) {
  const { target } = site
  if (target.kind==='bus') return 32
  if (target.kind==='npc') return 25
  if (target.id==='palm' || target.id==='shed') return 50
  if (target.id==='hall') return 81
  if (target.id==='griddle' || target.id==='mill') return 45
  if (target.id==='stage' || target.id==='scales') return 29
  if (['prices','jetty','bridge','walk','lookout','console'].includes(target.id)) return 19
  return 33
}

function arrow(ctx:CanvasRenderingContext2D,p:Point,angle:number) {
  ctx.save()
  ctx.translate(p.x,p.y)
  ctx.rotate(round(angle*4/Math.PI)*Math.PI/4)
  ctx.fillStyle=ink
  ctx.fillRect(-9,-6,18,12); ctx.fillRect(-6,-9,12,18)
  ctx.fillRect(-8,-8,16,16)
  ctx.fillStyle=yellow
  ctx.fillRect(-5,-2,9,4)
  for (let i=0;i<6;i++) ctx.fillRect(i,-5+i,1,11-i*2)
  ctx.restore()
}

export function createRenderer(canvas:HTMLCanvasElement) {
  const ctx = canvas.getContext('2d',{alpha:false})!
  let invalid = true
  const invalidate = () => { invalid = true }
  const atlas = createAtlas(ctx,invalidate)
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const observer = new ResizeObserver(resize)
  let scale=1,w=0,h=0,left=0,top=0
  let pointer: (Point & {site:Site}) | undefined
  let landscape: ReturnType<typeof paintTerrain>
  let district: Layout | undefined
  let season: Season | undefined
  let painted = -1
  let lastSteps = 0
  let layers: (Site | Prop)[] = []
  let lastState: GameState | undefined
  function resize() {
    const bounds = canvas.getBoundingClientRect()
    canvas.width = Math.max(1,round(bounds.width))
    canvas.height = Math.max(1,round(bounds.height))
    let preferred = Math.min(canvas.width,canvas.height)<610 || canvas.width<900 ? 2 : 3
    if (canvas.width>=1200 && canvas.height>=900) preferred = 4
    scale = Math.max(preferred,Math.ceil(canvas.width/1100),Math.ceil(canvas.height/940))
    w = Math.ceil(canvas.width/scale); h = Math.ceil(canvas.height/scale)
    ctx.imageSmoothingEnabled = false
    ctx.setTransform(scale,0,0,scale,0,0)
    invalidate()
  }
  resize()
  observer.observe(canvas)

  function pick(clientX:number,clientY:number,map:Layout) {
    const bounds = canvas.getBoundingClientRect()
    const x = (clientX-bounds.left)/scale,y = (clientY-bounds.top)/scale
    const point = { x:(x+left)/tile,y:(y+top)/tile }
    if (pointer && distance(pointer,{x,y})<14) return { point,site:pointer.site }
    const site = map.targets.find(s => {
      const dx = Math.abs(s.x-point.x)*tile,dy=(s.y-point.y)*tile
      const width = s.target.kind==='bus' ? 32 : 11
      return dx<=width && dy>=-5 && dy<=markerHeight(s)+17
    })
    return { point,site }
  }
  function water(time:number) {
    ctx.fillStyle='#fcfff4'
    for (const p of landscape.foam) {
      const x=p.x-left,y=p.y-top
      if (x<0 || x>w || y<0 || y>h) continue
      const crest = Math.sin(time*2+p.x*.08+p.y*.04)
      ctx.fillRect(x,y+round(crest*2),3,1)
    }
    for (const p of landscape.waves) {
      const x=p.x-left,y=p.y-top
      if (x<0 || x>w || y<0 || y>h) continue
      const phase = time*2+p.x+p.y
      const size = round(3+Math.sin(phase)*2)
      ctx.fillStyle='#b0f7ec99'; ctx.fillRect(x-size,y,size*2,1)
      if (size>3) ctx.fillRect(x-2,y-1,3,1)
      if (Math.cos(phase)>.978) { ctx.fillStyle=cream; ctx.fillRect(x,y-2,1,5) }
    }
  }
  function shower(seed:number,time:number) {
    ctx.fillStyle='#0068992b'
    ctx.fillRect(0,0,w,h)
    // Anchor each shower cell to the world so scrolling never reshuffles the drops.
    const cell = 28, frame = round(time*12)
    for (let row=Math.floor((top-4)/cell);row*cell<top+h+42;row++) {
      for (let col=Math.floor((left-14)/cell);col*cell<left+w+4;col++) {
        const random = randomSource(seed+row*4096+col)
        const tick = frame+Math.floor(random()*20)
        const phase = tick%20
        if (phase>=10) continue
        const cycle = Math.floor(tick/20)
        const x = col*cell-left+Math.floor((random()*cell+cycle*11)%cell)
        const y = row*cell-top+Math.floor((random()*cell+cycle*17)%cell)
        raindrop(ctx,x,y,phase)
      }
    }
  }
  function markers(map:Layout,state:GameState,player:Position,time:number,quest:Site | undefined) {
    const close = nearest(map,player)
    const bob = round(Math.sin(time*3)*1.5)
    pointer = undefined
    for (const site of map.targets) {
      const x=round(site.x*tile)-left, y=round(site.y*tile)-top
      if (site===quest) {
        const padding = Math.min(Math.max(128/scale,markerHeight(site)+18),h*.32)
        const dx=x-w/2,dy=y-h/2
        const factor = Math.min((w/2-16)/Math.abs(dx),(h/2-padding)/Math.abs(dy))
        if (factor<1) {
          pointer={ x:round(w/2+dx*factor),y:round(h/2+dy*factor),site }
          arrow(ctx,pointer,Math.atan2(dy,dx))
        } else bubble(ctx,x,y-markerHeight(site)+bob,true)
      } else if (site===close && site.target.kind==='npc') bubble(ctx,x,y-25+bob,false)
      else if (site.target.kind==='discovery' && !state.save.discovered.includes(site.target.id)) {
        sparkle(ctx,x,y-markerHeight(site)+bob,4+bob)
      }
    }
  }
  function draw(map:Layout,state:GameState,player:Position,clock:number,steps:number,destination?:Point) {
    const time = motion.matches ? 0 : Math.floor(clock*12)/12
    const newLeft = clamp(round(player.x*tile-w/2),-margin*tile,(map.width+margin)*tile-w)
    const newTop = clamp(round(player.y*tile-h*.52),-margin*tile,(map.height+margin)*tile-h)
    if (!invalid && painted===time && lastState===state && lastSteps===steps && left===newLeft && top===newTop) return
    left = newLeft; top = newTop; painted = time; lastSteps = steps; lastState = state
    invalid = false
    const art = atlas.select(map.district.biome,state.save.season)
    if (district!==map || season!==state.save.season) {
      district=map; season=state.save.season
      landscape=paintTerrain(map,season)
      layers=[...map.props,...map.targets].sort((a,b)=>a.y-b.y)
      if (map.companion) layers.push(map.companion)
    }
    if (map.companion) layers.sort((a,b)=>a.y-b.y)
    ctx.drawImage(landscape.surface,left+margin*tile,top+margin*tile,w,h,0,0,w,h)
    if (!art.ready || art.failed) {
      ctx.fillStyle=ink
      ctx.textAlign='center'
      ctx.font='bold 9px monospace'
      const message = art.failed ? 'Art unavailable. Reload to retry.' : 'Loading…'
      ctx.fillText(message,w/2,h/2)
      return
    }
    water(time)
    if (season==='wet') shower(map.seed,time)
    if (destination) {
      const x = round(destination.x*tile)-left,y = round(destination.y*tile)-top
      ctx.fillStyle=cream
      ctx.fillRect(x-5,y-3,10,1); ctx.fillRect(x-5,y+2,10,1)
      ctx.fillRect(x-6,y-2,1,4); ctx.fillRect(x+5,y-2,1,4)
    }
    const px=round(player.x*tile)-left,py=round(player.y*tile)-top
    function hero() {
      if (state.save.player.riding) {
        const side = player.facing==='left' || player.facing==='right'
        const half = side ? 11 : 5
        ctx.fillStyle='#452b474d'
        ctx.fillRect(px-half,py-2,half*2,3)
        ctx.fillRect(px-half+2,py-3,half*2-4,1)
      } else shadow(ctx,px,py)
      atlas.actor(px,py,player.facing,steps,state.save.player.riding)
    }
    const quest = objective(map,state)
    let rendered = false
    for (const entry of layers) {
      const x=round(entry.x*tile)-left,y=round(entry.y*tile)-top
      if (y>h+100) break
      if (x< -64 || x>w+64 || y< -8) continue
      if (!rendered && entry.y>player.y) { hero(); rendered=true }
      if ('art' in entry) {
        const bob = round(Math.sin(time*2+entry.variant))
        if (entry.art==='wildlife') {
          const dx = round(Math.sin(time*.64)*15)
          const bank = map.bank(entry.x+dx/tile,entry.y)
          const lift = map.district.biome==='coast' ? round(Math.max(0,.15-bank)*tile) : 0
          atlas.prop(entry,x+dx,y-lift,time)
        }
        else if (entry.art==='boat') atlas.prop(entry,x,y+bob,time)
        else {
          if (rendered) {
            const [halfWidth,height] = boundsFor(entry,map.district.biome)
            // The player is already behind this prop. Ignore overlap with just the feet.
            if (y-height<py-4 && Math.abs(px-x)<halfWidth+5) ctx.globalAlpha=.52
          }
          atlas.prop(entry,x,y,time+entry.variant)
          ctx.globalAlpha=1
        }
      } else {
        const span = entry.target.kind==='npc' ? 13 : 32
        if (rendered && y-py<markerHeight(entry) && Math.abs(x-px)<span) ctx.globalAlpha=.5
        if (entry===map.companion) {
          shadow(ctx,x,y)
          atlas.actor(x,y,map.companion.facing,steps && map.companion.steps,false,entry.sprite)
        } else if (entry.target.kind==='npc') {
          shadow(ctx,x,y)
          const phase = (time+entry.sprite*3.7)%9
          const glance = entry!==quest && time>0 && phase>=8
          const side = entry.sprite%2===0 ? 'left' : 'right'
          const facing = glance ? side : 'down'
          atlas.actor(x,y,facing,0,false,entry.sprite)
        } else atlas.site(entry,x,y,time)
        ctx.globalAlpha=1
      }
    }
    if (!rendered) hero()
    markers(map,state,player,time,quest)
  }
  return { draw,pick,invalidate,needsPaint:()=>invalid,destroy:()=>observer.disconnect() }
}

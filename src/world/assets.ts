import type { Direction, District, Season } from '../game/types'
import type { Prop, Site } from './layout'

type Pair = [number,number]
type Sprite = { frames: Pair[]; fps?: number; w:number; h:number; anchor:Pair }
type Manifest = {
  sheets: Record<string,{path:string}>
  tiles: Record<string,Pick<Sprite,'frames'|'fps'>>
  objects: Record<string,Sprite>
  characters: {
    frameW:number; frameH:number; anchor:Pair; directions:Direction[]; framesPerDirection:number
    walkCycle:number[]; rows:Record<string,number>; npcs:{row:number}[]
  }
}

/** NPC indices are global. The shipped sheet reserves its first row for the player. */
export function npcRow(sprite:number, rows?:{row:number}[]) {
  return rows?.[sprite]?.row ?? sprite+1
}

async function image(path: string) {
  const img = new Image()
  img.src = path
  await img.decode()
  return img
}

async function manifest(): Promise<Manifest> {
  const res = await fetch('/assets/manifest.json')
  if (!res.ok) throw new Error(`Cannot load art manifest: ${res.status}`)
  return res.json()
}

function objectName(prop: Prop, biome: District['biome']) {
  const { art,variant } = prop
  const choice = (...names:string[]) => names[variant%names.length]
  switch (art) {
    case 'house':
      if (biome==='coast') return choice('radio_house','veranda_blue','veranda_red','house_teal','house_pink','boutik')
      if (biome==='harbour') return choice('town_bus_office','town_cafe','clock_studio','town_fishmonger','shop_city','town_house_violet','boutik')
      if (biome==='market') return choice('town_pharmacy','town_cafe','town_house_violet','shop_town')
      return choice('veranda_red','house_teal','house_pink','veranda_blue','house_red','boutik')
    case 'tree':
      if (biome==='forest') return choice('forest_tree','banyan','filao','litchi_tree')
      if (biome==='river') return choice('mangrove','banana_b','mangrove','forest_tree')
      if (biome==='hills' && variant===6) return 'rock_garden'
      return choice('mango_tree','flamboyant','banana','forest_tree','litchi_tree','filao')
    case 'palm': return choice('coconut_palm','palm_lean','palm_lean_left')
    case 'flowers': return choice('bush_hibiscus','bush_bougainvillea','flower_pot')
    case 'stall': return choice('fruit_bazar','dholl_puri','stall_fish','fruit_bazar')
    case 'boat': return choice('blue_pirogue','red_pirogue')
    case 'wildlife': return biome==='coast' ? 'crab' : 'fody'
    default: return art
  }
}

// island.png uses 64 px cells, anchored at the bottom centre.
const islandCells = new Map([
  ['radio_house',0], ['blue_pirogue',1], ['picnic',2], ['flag',3],
  ['dholl_puri',4], ['fruit_bazar',5], ['tea_scales',6], ['cane_press',7],
  ['vacoas',8], ['clock_studio',9], ['red_pirogue',10], ['painted_bus',11],
])

const botanicalCells = new Map([
  ['flamboyant',0], ['coconut_palm',1], ['banyan',2],
  ['veranda_red',3], ['veranda_blue',4], ['chapel',5],
  ['stone_flowers',6], ['hibiscus_banana',7], ['rock_garden',8],
])

const sites: Record<string,string> = {
  palm:'palm_lean', jetty:'barrel', shed:'tin_hut', prices:'sign', mill:'cane_press', griddle:'dholl_puri',
  bridge:'sign', landing:'stall_fish', walk:'fody', lookout:'bench', nursery:'banana', rack:'bike_left',
  gauge:'lamp', hall:'chapel', scales:'tea_scales', clock:'lamp', bay:'bus_stop', ice:'stall_fruit',
  stage:'picnic', spices:'vacoas', console:'crate',
}
function landmark(site: Site) {
  const { target } = site
  if (target.kind==='bus') return 'painted_bus'
  if (target.kind==='exit') return 'sign'
  return sites[target.id] ?? 'sign'
}

function fruitBasket(ctx:CanvasRenderingContext2D,x:number,y:number) {
  ctx.fillStyle='#75432c'; ctx.fillRect(x-5,y-7,10,7); ctx.fillRect(x-6,y-9,12,4)
  ctx.fillStyle='#e79b47'; ctx.fillRect(x-4,y-5,8,4)
  ctx.fillStyle='#ffe18a'; ctx.fillRect(x-5,y-7,10,1); ctx.fillRect(x-4,y-3,8,1)
  ctx.fillStyle='#478c36'; ctx.fillRect(x-3,y-11,5,4); ctx.fillRect(x+2,y-10,3,3)
  ctx.fillStyle='#ff7047'; ctx.fillRect(x-5,y-10,3,3); ctx.fillRect(x,y-9,3,3)
  ctx.fillStyle='#ffe274'; ctx.fillRect(x-2,y-9,2,2); ctx.fillRect(x+2,y-11,2,2)
}

function basaltBorder(ctx:CanvasRenderingContext2D,x:number,y:number) {
  ctx.fillStyle='#26313a'; ctx.fillRect(x-10,y-5,20,6)
  ctx.fillStyle='#34462b'; ctx.fillRect(x-9,y+1,18,1)
  for (let i=0;i<4;i++) {
    const u = x-10+i*5
    ctx.fillStyle=i%2 ? '#626373' : '#505562'
    ctx.fillRect(u,y-5,4,3); ctx.fillRect(u+2,y-2,3,2)
    ctx.fillStyle=i%2 ? '#b4b099' : '#94958b'
    ctx.fillRect(u+1,y-5,3,1)
  }
}

function gardenBed(ctx:CanvasRenderingContext2D,p:Prop,x:number,y:number) {
  const flowers = p.art==='flowerbed'
  const width = flowers ? 20 : 16
  const height = flowers ? 7 : 18
  const left = x-width/2
  ctx.fillStyle='#548833'; ctx.fillRect(left,y-2,width,3)
  ctx.fillStyle='#875335'; ctx.fillRect(left,y-height,width,height-1)
  ctx.fillStyle='#c4854c'; ctx.fillRect(left,y-height,width,height-3)
  const count = flowers ? 4 : 2
  const rows = flowers ? 1 : 2
  for (let row=0;row<rows;row++) {
    const base = flowers ? y-6 : y-4-(rows-1-row)*8
    ctx.fillStyle='#965232'; ctx.fillRect(left,base-1,width,2)
    for (let i=0;i<count;i++) {
      const u = left+Math.floor((i+.5)*width/count)
      ctx.fillStyle='#246539'; ctx.fillRect(u-3,base-2,6,3); ctx.fillRect(u-2,base+1,4,1)
      ctx.fillStyle='#42ad38'; ctx.fillRect(u-3,base-3,2,3); ctx.fillRect(u,base-4,3,3)
      ctx.fillStyle='#9ded43'; ctx.fillRect(u-3,base-3,2,1); ctx.fillRect(u+1,base-4,2,1)
      if (flowers) {
        ctx.fillStyle=['#ff5747','#ffad24','#fff6d9','#fa5476'][(p.variant+i)%4]
        ctx.fillRect(u-2,base-6,5,3); ctx.fillRect(u-1,base-7,3,5)
        ctx.fillStyle='#ffba27'; ctx.fillRect(u-1,base-5,2,1)
      } else if ((p.variant+i+row)%3===0) {
        ctx.fillStyle='#ff8037'; ctx.fillRect(u-2,base-2,4,3)
        ctx.fillStyle='#ffe073'; ctx.fillRect(u-2,base-2,2,1)
      }
    }
  }
  if (flowers) basaltBorder(ctx,x,y)
}

export function createAtlas(ctx:CanvasRenderingContext2D, invalidate:()=>void) {
  let data:Promise<Manifest>
  let loaded: Awaited<ReturnType<typeof load>> | undefined
  let current = ''
  let failed = false
  async function load(biome:District['biome'],season:Season) {
    const m = await (data ??= manifest())
    const key = season==='dry' ? 'winter' : 'summer'
    const sheet = (name:string) => image(m.sheets[name].path.replace('{biome}',biome).replace('{season}',key))
    const [objects,terrain,people,island,botanical] = await Promise.all([
      sheet('objects'),sheet('terrain'),sheet('characters'),image('/heritage/island.png'),
      image('/heritage/botanical.png'),
    ])
    return {m,people,objects,terrain,island,botanical,biome}
  }
  function select(biome:District['biome'],season:Season) {
    const id = biome+season
    if (current!==id) {
      current = id
      failed = false
      load(biome,season).then(result => {
        if (current!==id) return
        loaded = result
        invalidate()
      }).catch(error => {
        if (current!==id) return
        failed = true
        console.error(error)
        invalidate()
      })
    }
    return { ready:!!loaded,failed }
  }
  function object(name:string,x:number,y:number,time:number) {
    if (!loaded) return
    const { m,objects,terrain,island,botanical } = loaded
    const index = botanicalCells.get(name)
    if (index!==undefined) {
      ctx.drawImage(botanical,index%3*96,Math.floor(index/3)*96,96,96,x-48,y-94,96,96)
      return
    }
    const cell = islandCells.get(name)
    if (cell!==undefined) {
      ctx.drawImage(island,cell%4*64,Math.floor(cell/4)*64,64,64,x-32,y-64,64,64)
      return
    }
    const sprite = m.objects[name]
    const frame = sprite ?? m.tiles[name]
    if (!frame) return
    const [u,v] = frame.frames[Math.floor(time*(frame.fps ?? 1))%frame.frames.length]
    if (sprite) {
      ctx.drawImage(objects,u,v,sprite.w,sprite.h,x-sprite.anchor[0],y-sprite.anchor[1],sprite.w,sprite.h)
    } else ctx.drawImage(terrain,u,v,16,16,x-8,y-8,16,16)
  }
  function actor(x:number,y:number,facing:Direction,steps:number,riding:boolean,npc?:number) {
    if (!loaded) return
    const {m,people} = loaded
    const c = m.characters
    const {frameW:w,frameH:h,anchor,walkCycle} = c
    let row = riding ? c.rows.player_bike : c.rows.player
    const bikeOverlay = riding && row===undefined
    if (bikeOverlay) {
      row = c.rows.player
      if (facing!=='down') object(`bike_${facing}`,x,y,0)
      y -= 5
    }
    if (npc!==undefined) row = npcRow(npc,c.npcs)
    const frame = steps ? walkCycle[Math.floor(steps*2)%walkCycle.length] : 0
    const col = c.directions.indexOf(facing)*c.framesPerDirection+frame
    ctx.drawImage(people,col*w,row*h,w,h,x-anchor[0],y-anchor[1],w,h)
    if (bikeOverlay && facing==='down') {
      const bike = m.objects.bike_down
      const [u,v] = bike.frames[0]
      const left = x-bike.anchor[0], top = y+5-bike.anchor[1]
      // Move the bar to hand height and shorten the stem, keeping the tyre grounded.
      ctx.drawImage(loaded.objects,u,v+12,bike.w,3,left,top+17,bike.w,3)
      ctx.drawImage(loaded.objects,u,v+18,bike.w,4,left,top+20,bike.w,4)
      ctx.drawImage(loaded.objects,u,v+24,bike.w,bike.h-24,left,top+24,bike.w,bike.h-24)
    }
  }
  return {
    select,actor,object,
    prop(p:Prop,x:number,y:number,time:number) {
      if (p.art==='basalt') return basaltBorder(ctx,x,y)
      if (p.art==='flowerbed' || p.art==='vegetables') return gardenBed(ctx,p,x,y)
      if (p.art==='house' || p.art==='picnic') {
        const half = p.art==='house' ? 30 : 19
        ctx.fillStyle='#36562745'
        ctx.fillRect(x-half,y-4,half*2,5); ctx.fillRect(x-half+3,y+1,half*2-6,2)
      }
      if (p.art==='basket') return fruitBasket(ctx,x,y)
      if (p.art==='bridge_rail') {
        ctx.fillStyle='#512b2c66'; ctx.fillRect(x-8,y-1,16,3)
        ctx.fillStyle='#742d28'; ctx.fillRect(x-8,y-7,16,4)
        ctx.fillStyle='#d44b32'; ctx.fillRect(x-8,y-7,16,2)
        ctx.fillStyle='#ff975a'; ctx.fillRect(x-8,y-7,16,1)
        return
      }
      if (p.art==='post') {
        ctx.fillStyle='#673c33'; ctx.fillRect(x-3,y-10,6,11)
        ctx.fillStyle='#bf7949'; ctx.fillRect(x-2,y-9,3,9)
        ctx.fillStyle='#ffe0a0'; ctx.fillRect(x-2,y-10,4,2)
        ctx.fillStyle='#fff1cc'; ctx.fillRect(x-3,y-6,6,2)
        return
      }
      if (p.art==='blossoms') {
        for (let i=0;i<3;i++) {
          const dx=x+i*5-5,dy=y-(i+p.variant)%3*3
          ctx.fillStyle='#3c8735'; ctx.fillRect(dx-1,dy,2,5); ctx.fillRect(dx-3,dy+2,6,2)
          ctx.fillStyle='#63bb44'; ctx.fillRect(dx-3,dy+1,2,2); ctx.fillRect(dx+1,dy+1,2,2)
          ctx.fillStyle=(p.variant+i)%3===0 ? '#fff8ce' : '#ff7b9c'
          ctx.fillRect(dx-1,dy-2,3,5); ctx.fillRect(dx-2,dy-1,5,3)
          ctx.fillStyle='#ffca38'; ctx.fillRect(dx,dy,1,1)
        }
        return
      }
      if (loaded) object(objectName(p,loaded.biome),x,y,time)
    },
    site(s:Site,x:number,y:number,time:number) {
      object(landmark(s),x,y,time)
      const {target} = s
      if (target.kind==='exit') {
        const direction = s.x<28 ? -1 : 1
        ctx.fillStyle='#fff0bc'; ctx.fillRect(x-4,y-9,8,1)
        for (let i=0;i<3;i++) ctx.fillRect(x+direction*(4-i),y-9-i,1,1+2*i)
      } else if (target.kind==='discovery') {
        if (target.id==='clock') {
          ctx.fillStyle='#34344b'; ctx.fillRect(x-6,y-29,13,13)
          ctx.fillStyle='#fff4c9'; ctx.fillRect(x-5,y-28,11,11)
          ctx.fillStyle='#34344b'; ctx.fillRect(x,y-27,1,5); ctx.fillRect(x-3,y-22,4,1)
        }
        if (target.id==='console') {
          ctx.fillStyle='#253958'; ctx.fillRect(x-8,y-15,16,10)
          for (let i=0;i<6;i++) {
            ctx.fillStyle='#84b5b4'; ctx.fillRect(x-6+i*2,y-14,1,7)
            ctx.fillStyle='#ff9e66'; ctx.fillRect(x-6+i*2,y-13+i%4,2,2)
          }
        }
      }
    },
  }
}

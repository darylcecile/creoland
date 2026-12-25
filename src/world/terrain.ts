import type { Season } from '../game/types'
import { pathDistance, randomSource, tile, type Layout } from './layout'

// Cache the landscape at native pixel resolution. Screen-space animation only
// needs to redraw the visible strip of shore and occasional wave crests.
export const margin = 10

// Small staggered blocks, with a lit shoulder and cool recessed mortar.
function stone(x:number,y:number) {
  const row=Math.floor(y/6)
  const col=Math.floor((x+(row%2)*4)/9)
  const dx=(x+(row%2)*4)%9, dy=y%6
  const cut = Math.min(dx,8-dx)+Math.min(dy,5-dy)
  if (cut<2 || dy===5 || dx===8) return 0xabbdc6
  if (dy===0 || dx===0 || (dx+dy===2)) return 0xdee6eb
  return [0xc8d4dd,0xc1cfd8,0xc8d4dd,0xcedae1][(col*7+row*5)%4]
}

export function paintTerrain(map: Layout, season: Season) {
  const surface = document.createElement('canvas')
  const w = surface.width = (map.width+margin*2)*tile
  const h = surface.height = (map.height+margin*2)*tile
  const ctx = surface.getContext('2d')!
  const image = ctx.createImageData(w,h)
  const pixels = new Uint32Array(image.data.buffer)
  const random = randomSource(map.seed)
  const { biome } = map.district
  const dry = season === 'dry'
  const wild = biome === 'forest' || biome === 'river'
  const paved = biome === 'market' || biome === 'harbour'
  const coast = biome === 'coast'
  let grass = dry ? [0xbce854,0xb2de50,0xc3eb5f,0x82ba43,0xdbfa85] : [0xadf34b,0x9fec49,0xb5f954,0x71bf3f,0xd0fb7e]
  if (coast) grass = [0xb1f94b,0xa5f349,0xb6fb51,0x80bf3e,0xd0fb7e]
  if (paved) grass = [0x71cd5d,0x68c659,0x7bd563,0x439950,0xb2e987]
  if (wild) grass = dry ? [0x85ae46,0x789f42,0x8cb24c,0x497439,0xb8d871] :
    [0x58a951,0x4b9d49,0x63b45a,0x217033,0x98d77b]
  const sea = [0xe8ffff,0x9ff6e9,0x54dfdf,0x2dbfdc,0x249fdb,0x2490d3,0x208bcf,0x1a76cf]
  const lagoon = [0xe3fff6,0xacf8e9,0x75f3e7,0x37e7e3,0x11d4df,0x09bfdc,0x0badd9,0x0999d8,0x1284d1,0x196fca]
  const foam: { x:number; y:number }[] = []
  const waves: { x:number; y:number }[] = []
  const grain = new Float32Array(256 * 256).map(() => random())
  function noise(x: number,y: number,scale: number) {
    const a = Math.floor(x/scale), b = Math.floor(y/scale)
    const fx = x/scale-a, fy = y/scale-b
    const i = b*256+a
    const top = grain[i & 65535]*(1-fx)+grain[(i+1)&65535]*fx
    const bottom = grain[(i+256)&65535]*(1-fx)+grain[(i+257)&65535]*fx
    return top*(1-fy)+bottom*fy
  }
  function pixel(x: number,y: number,rgb: number) {
    pixels[y*w+x] = 0xff000000 | (rgb&255)<<16 | (rgb&0xff00) | rgb>>16
  }
  function tuft(x:number,y:number,tall:boolean) {
    const tip = tall ? 4 : 2
    pixel(x-2,y-1,grass[3]); pixel(x-1,y,grass[3]); pixel(x+1,y,grass[3])
    pixel(x+2,y-1,grass[3]); pixel(x+3,y-2,grass[4])
    for (let i=1;i<tip;i++) pixel(x,y-i,grass[3])
    pixel(x,y-tip,grass[4])
    if (tall) {
      pixel(x-3,y-2,grass[3]); pixel(x-3,y-3,grass[4]); pixel(x+2,y-2,grass[3])
    }
  }
  function pebbles(x:number,y:number,stone:boolean) {
    const shade = stone ? 0xb69c76 : 0xf8cc69
    const light = stone ? 0xe6d8aa : 0xfbd570
    pixel(x-2,y,shade); pixel(x-1,y,shade); pixel(x,y,shade)
    pixel(x-2,y-1,light); pixel(x-1,y-1,light)
    pixel(x-4,y-1,0xfbd570); pixel(x-5,y-2,0xfbd570)
  }
  function lagoonColor(x:number,y:number,depth:number,swell:number,patch:number,detail:number) {
    const water = lagoon[Math.min(9,Math.floor(Math.sqrt(depth)*3.1))]
    const reef = swell + patch*.46 + detail*.34 + Math.min(0,depth-1.65)*.4
    if (reef<.22) return water
    if (reef<.29) return 0x058bb0
    if (reef<.35) return 0x096497
    const coral = noise(x,y,8)
    if (coral<.29) return detail>.14 ? 0xe59ba4 : 0x9978ae
    if (coral>.7) return detail>.1 ? 0xb8d680 : 0x69bc9d
    return detail>.09 ? 0x58d6c7 : 0x1b9fa9
  }
  // Rasterise each road in a narrow band around its centre line.
  const roads = new Float32Array(w*h).fill(99)
  for (const road of map.roads) {
    for (let k=1;k<road.points.length;k++) {
      const a=road.points[k-1],b=road.points[k]
      const edge = road.radius + 1
      const left = Math.floor((Math.min(a.x,b.x)+margin-edge)*tile)
      const top = Math.floor((Math.min(a.y,b.y)+margin-edge)*tile)
      const segment = { ...road,points:[a,b] }
      for (let y=top;y<(Math.max(a.y,b.y)+margin+edge)*tile;y++) {
        for (let x=left;x<(Math.max(a.x,b.x)+margin+edge)*tile;x++) {
          const d = pathDistance({x:x/tile-margin,y:y/tile-margin},segment)-road.radius
          if (d<roads[y*w+x]) roads[y*w+x]=d
        }
      }
    }
  }
  const shore = Float32Array.from({length:w},(_,x)=>map.bank(x/tile-margin,0))
  for (let y=0;y<h;y++) for (let x=0;x<w;x++) {
    const u=x/tile-margin,v=y/tile-margin
    const detail = noise(x,y,4)-.5
    const patch = noise(x,y,25)-.5
    const fleck = random()
    const bank = (coast ? shore[x]-v : map.bank(u,v)) + detail*.12
    const scallop = (noise(x,y,2)-.5)*.2 + (fleck-.5)*.045
    const i = y*w+x
    let road = roads[i]
    // Blend the distance field around junctions to round the inside corners.
    if (!paved && Math.abs(road)<.55) {
      road = (roads[i-7]+roads[i+7]+roads[i-7*w]+roads[i+7*w])/4
    }
    road += detail*.1 + patch*.25 + scallop
    const verge = bank - .77 - patch*.75 - scallop
    if (map.deck(u,v)) {
      const across = biome === 'river'
      const length = across ? x : y
      const span = across ? y : x
      const seam = length%6
      const pin = span%tile===8 && seam===3
      let wood = (Math.floor(length/6)%3===0) ? 0xbd8346 : 0xcb9653
      if (seam===0 || pin) wood=0x76482e
      if (seam===1) wood=0xefbc73
      if (seam===5 || fleck<.047) wood=0xb17840
      if (coast && Math.abs(u-24)>1.06) wood=0x775033
      if (coast && v>29.35) wood=0x5a3627
      pixel(x,y,wood)
    } else if (bank<0) {
      const ripple = noise(x,y*3,12)-.5
      const swell = noise(x,y*2,38)-.5
      const depth = Math.max(0,-bank + ripple*.45 + swell*Math.min(1.9,-bank))
      let color = coast ? lagoonColor(x,y,depth,swell,patch,detail) : sea[Math.min(7,Math.floor(Math.sqrt(depth)*3.8))]
      if (ripple>.29 && depth>.65) color=depth>3 ? 0x36b6de : 0x69efe8
      if (depth<.64 && ripple>.17) color=0xaffff3
      if (bank>-.09 || (depth<.29 && detail>.1) || (Math.abs(depth-.42)<.05 && detail<-.08)) color=0xfffef3
      if (bank>-.38 && fleck<.075) foam.push({x:x-margin*tile,y:y-margin*tile})
      if (depth>.4 && fleck<.0024 && ripple>-.22) waves.push({x:x-margin*tile,y:y-margin*tile})
      if (coast && v<29.87 && Math.abs(u-24)<1.35) color=0x14588d
      pixel(x,y,color)
    } else if (coast && verge<0 && road>0) {
      const high = noise(x,0,47)+patch*.65>.56
      let sand = bank < .2+detail*.16 ? 0xf6c77b : 0xffe6a0
      if (high) {
        const face = noise(x*2,y,6)+detail*.4
        sand = face>.55 ? 0x777880 : 0x4a4d62
        if (face>.77) sand=0xacaa9e
        if (face<.28 || verge>-.17) sand=0x323548
        if (bank<.09+detail*.17) sand=0xfff7d1
      } else if (verge>-.14 || detail>.27) sand=0xfbd570
      pixel(x,y,sand)
      if (!high && bank>.33 && verge<-.16 && x>5 && fleck<.009) pebbles(x,y,detail>.08)
    } else if (biome==='harbour' && bank<.48) {
      const joint = x%12===0
      let basalt = x%24<12 ? 0x53566b : 0x626373
      if (bank>.32) basalt=0x98989b
      if (joint || bank<.1) basalt=0x323548
      pixel(x,y,basalt)
    } else if (bank<.38 && biome!=='coast') {
      const rock = bank < .13 ? 0x755441 : 0xae7d54
      pixel(x,y,rock)
    } else if (road<0) {
      if (paved) {
        pixel(x,y,stone(x,y))
        continue
      }
      let color = 0xfbe47a
      if (detail+patch*.32>.31) color=0xfbd570
      if (detail+patch*.32<-.36) color=0xffe987
      const shadow = roads[i-w-1]>roads[i]
      if (shadow && road>-.24) color=0xf9d16a
      if (shadow && road>-.12) color=0xeab35b
      if (road>-.055) color=shadow ? 0xcd904e : 0xb7a748
      pixel(x,y,color)
      if (fleck<.002 && road<-.33 && x>5 && y>2) pebbles(x,y,patch>.11)
    } else {
      const value = patch+detail*.32+(noise(x,y,59)-.5)*.45
      let color = grass[0]
      if (value<-.14) color=grass[1]
      if (value>.21) color=grass[2]
      const edge = coast ? Math.min(road,verge) : road
      if (edge<.19) color=grass[1]
      if (edge<.085) color=grass[3]
      if (coast && verge<.48 && road>.3 && detail+patch<.03) {
        color=verge<.12 ? 0x398b39 : 0x79cf36
        if (detail<-.22) color=0x49ab39
      }
      pixel(x,y,color)
      if (x<15 || y<9) continue
      if (edge<.14 && fleck<.065) tuft(x-3,y,false)
      if (edge>.44 && fleck<.00135) {
        const cluster = patch<-.1 && edge>.95
        tuft(x-3,y,cluster || detail>.12)
        if (cluster) tuft(x-10,y-3,false)
      }
    }
  }
  ctx.putImageData(image,0,0)
  return { surface,foam,waves }
}

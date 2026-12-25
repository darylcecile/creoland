const palette: Record<string, string> = {
  x: '#202b42', r: '#ee5741', R: '#ac3040', y: '#ffce46', o: '#e48a30',
  w: '#fffbe1', s: '#aec5ce', b: '#3770af', g: '#86c953', G: '#208465',
  c: '#b86738', C: '#793f33', t: '#f4ba76', p: '#ff9387',
}

const sprites = {
  mang: [
    '.....xx.....','....xCxxxx..','...xxCxggGx.','..xrrrxxGGx.',
    '.xrwryyoxx..','.xryyyyox...','.xyyyyoox...','.xyyyooGx...',
    '..xyooGx....','..xooGx.....','...xxx......',
  ],
  banann: [
    '........xx..','.......xCx..','.......xyx..','.......xyox.',
    '......xyyox.','.....xyyyox.','....xywyyox.','.xxxywyyoox.',
    '.xCyyyyoox..','..xooooxx...','...xxxx.....',
  ],
  limon: [
    '.......xxxx.','....xxxggGx.','...xgGxxxx..','..xgggggGx..',
    '.xgwggggGGx.','.xgwggggGGx.','.xgggggGGGx.','..xgggGGGx..',
    '...xGGGGx...','....xxxx....',
  ],
  pomdamour: [
    '.....xx.....','..xx.xGx.xx.','..xGxggxxGx.','..xxgGGGxx..',
    '.xrrrGrrrRx.','xrwrrrrrrrRx','xrwrprrrrrRx','xrrrrrrrrRRx',
    '.xrrrrrrRRx.','..xRRRRRRx..','...xxxxxx...',
  ],
  anana: [
    '..xx.xx.xx..','..xgxggxGx..','...xgGgGx...','....xGGx....',
    '...xxxxxx...','..xyyoyyox..','..xyoyoyox..','..xoyyyocx..',
    '..xyoyoyox..','..xoyyoocx..','...xxxxxx...',
  ],
  koko: [
    '....xxxx....','..xxccccxx..','.xcctctcccx.','.xctccccCCx.',
    '.xccccxxxxxx','.xCCxxwwwwwx','..xxwwsssswx','..xCwwwwwwCx',
    '...xccccCCx.','....xCCCCx..','.....xxxx...',
  ],
  ravann: [
    '....xxxx....','..xxccccxx..','.xcttttttcx.','.xtwwwwttcx.',
    'xtwwwwwwttcx','xtwwwwwtttcx','xtwwwwttttCx','xctwtttttcCx',
    '.xctttttcCx.','..xccccCCx..','...xCCCCx...','....xxxx....',
  ],
  maravann: [
    '............','..xxxxxxxxxx','.xttttttttcx','xxxxxxxxxxCx',
    'xccccccccxCx','xtycycyctxCx','xtycycyctxCx','xtycycyctxCx',
    'xccccccccxx.','xxxxxxxxxx..',
  ],
  triyang: [
    '.....xx.....','....xwwx....','....xsxx....','...xwxxwx...',
    '...xsxxsx...','..xwx..xwx.x','..xsx..xsxxs','.xwx....xswx',
    '.xsx...xwxx.','xwxxxxxsxx..','xswwwwwwssx.','xxxxxxxxxxx.',
  ],
  dizef: [
    '............','....xxxx....','..xxwwwwx...','.xwwwwwwwxx.',
    '.xwwwyywwwx.','xwwwyyyywwwx','xwwwyyyowwwx','xswwwoowwwsx',
    '.xsswwwwssx.','..xxxxxxxx..',
  ],
  diri: [
    '.....xxx....','...xxwwwx...','..xwwswwwx..','.xwswwwswwx.',
    'xxxxxxxxxxxx','xwsssssssswx','.xbwwwwwwbx.','.xbbbbbbbbx.',
    '..xssssssx..','...xxxxxx...','...xbbbbx...','...xxxxxx...',
  ],
  karot: [
    '........xx..','......xxgx.x','......xggxxG','....xxxGGGxx',
    '...xoyoxxx..','...xyooocx..','..xyoocox...','..xocooox...',
    '.xyoooxx....','.xooxx......','..xx........',
  ],
  poul: [
    '......xxxx..','.....xottcx.','....xoyyotcx','...xoyoooocx',
    '...xoooocccx','...xoccccxx.','...xCCCxx...','..xsxxx.....',
    '.xwwx.......','xwwsx.......','xwsx........','.xx.........',
  ],
  pwason: [
    '............','.....xxx....','....xbbsx...','xx.xxxxxxx..',
    'xwxsbbssssx.','.xbssssswswx','.xssssssxswx','xbxwwwwwwwx.',
    'xx.xxxxxxx..','.....xbx....','......x.....',
  ],
  lamp: [
    '......x.....','.....xyx....','....xyyx....','....xwyox...',
    '....xwox....','.....xx.....','xxxxxxxxxxxx','xoyyyyyyyyox',
    '.xrrprrrrRx.','..xRrrrrRx..','...xxxxxx...',
  ],
  lanvlop: [
    '..xxxxxxxx..','..xrrrrrRx..','..xRrrrRRx..','..xrRRRRrx..',
    '..xrryyrrx..','..xryyoyrx..','..xrryorRx..','..xrrrrrRx..',
    '..xrrrrrRx..','..xRRRRRRx..','..xxxxxxxx..',
  ],
  drapo: [
    'xx..........','xxxxxxxxxxxx','xsrrrrrrrrrx','xsrrrrrrrrrx',
    'xsbbbbbbbbbx','xsbbbbbbbbbx','xsyyyyyyyyyx','xsyyyyyyyyyx',
    'xsGGGGGGGGGx','xsGGGGGGGGGx','xxxxxxxxxxxx','xx..........',
  ],
  kado: [
    '...xx..xx...','..xyoxxyox..','..xoyyyox...','xxxxxxxxxxxx',
    'xggggyygggGx','xxxxxxxxxxxx','.xrrryyrrRx.','.xrrryyrrRx.',
    '.xrrryyrrRx.','.xRRRooRRRx.','.xxxxxxxxxx.',
  ],
}

export type Icon = keyof typeof sprites

// Merge pixels of the same colour into one SVG path per sprite layer.
function layers(rows: string[]) {
  const paths: Record<string, string> = {}
  rows.forEach((row, y) => [...row].forEach((colour, x) => {
    if (colour !== '.') paths[colour] = (paths[colour] ?? '') + `M${x} ${y}h1v1h-1z`
  }))
  return Object.entries(paths).map(([key, d]) => <path key={key} fill={palette[key]} d={d} />)
}

const art = new Map(Object.entries(sprites).map(([name, rows]) => [name, layers(rows)]))

export function Sprite({ name, size = 36 }: { name: Icon; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 12 12" shapeRendering="crispEdges">{art.get(name)}</svg>
}

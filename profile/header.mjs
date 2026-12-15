import sharp from 'sharp';
import {anim, group, grid, square} from './svg.mjs';

// Each number encodes one 5-pixel row of a 5x7 glyph.
const letters = {
  A:[14,17,17,31,17,17,17], B:[30,17,17,30,17,17,30], C:[15,16,16,16,16,16,15],
  D:[30,17,17,17,17,17,30], E:[31,16,16,30,16,16,31], F:[31,16,16,30,16,16,16],
  G:[15,16,16,23,17,17,15], H:[17,17,17,31,17,17,17], I:[31,4,4,4,4,4,31],
  J:[7,2,2,2,2,18,12], K:[17,18,20,24,20,18,17], L:[16,16,16,16,16,16,31],
  M:[17,27,21,21,17,17,17], N:[17,25,25,21,19,19,17], O:[14,17,17,17,17,17,14],
  P:[30,17,17,30,16,16,16], Q:[14,17,17,17,21,18,13], R:[30,17,17,30,20,18,17],
  S:[15,16,16,14,1,1,30], T:[31,4,4,4,4,4,4], U:[17,17,17,17,17,17,14],
  V:[17,17,17,17,17,10,4], W:[17,17,17,21,21,21,10], X:[17,17,10,4,10,17,17],
  Y:[17,17,10,4,4,4,4], Z:[31,1,2,4,8,16,31], ' ':[0,0,0,0,0,0,0],
  0:[14,17,19,21,25,17,14], 1:[4,12,4,4,4,4,14], 2:[14,17,1,2,4,8,31],
  3:[30,1,1,14,1,1,30], 4:[2,6,10,18,31,2,2], 5:[31,16,16,30,1,1,30],
  6:[14,16,16,30,17,17,14], 7:[31,1,2,4,8,8,8], 8:[14,17,17,14,17,17,14],
  9:[14,17,17,15,1,1,14], '-':[0,0,0,31,0,0,0], '_':[0,0,0,0,0,0,31]
};

export async function portrait(config) {
  const img = sharp(new URL(config.avatar, import.meta.url).pathname).rotate();
  if (config.crop) img.extract(config.crop);
  const pixels = await img.resize(40,40).removeAlpha().raw().toBuffer();
  const luma = Array.from({length:1600}, (_,i) => {
    const [r,g,b] = pixels.subarray(3*i,3*i+3);
    return .299*r + .587*g + .114*b;
  });
  // Remove sky connected to the frame, retaining highlights in the hair and glasses.
  const outside = new Set();
  function flood(i) {
    if (i < 0 || i >= 1600 || outside.has(i)) return;
    const [r,g,b] = pixels.subarray(3*i,3*i+3);
    if (!(b > r + 10 && b > 123 && g > 105 || r > 235 && g > 235 && b > 235)) return;
    outside.add(i);
    if (i%40) flood(i-1);
    if (i%40<39) flood(i+1);
    flood(i-40);
    flood(i+40);
  }
  for (let i=0; i<40; i++) [i,40*i,40*i+39,1560+i].forEach(flood);
  return luma.map((v,i) => {
    if (outside.has(i)) return -1;
    const around = [i-1,i+1,i+40,i-40].filter(j => j>=0 && j<1600 && !outside.has(j));
    const mean = around.length ? around.reduce((sum,j) => sum+luma[j],0)/around.length : v;
    const shade = v + 1.15*(v-mean);
    return [34,62,86,106,127,154].filter(cut => shade > cut).length;
  });
}

function matrix(id, step, width, height, t) {
  const cell = step - 1.4;
  return `<defs><pattern id="${id}" width="${step}" height="${step}" patternUnits="userSpaceOnUse">${square(0,0,cell,t.grid[0],1.8)}</pattern></defs><rect width="${width}" height="${height}" fill="url(#${id})"/>`;
}

export function header({text}, t, cfg, pixels) {
  const face = matrix('portrait',9,360,360,t) + pixels.map((level,i) => {
    if (level<0) return '';
    const x=i%40, y=Math.floor(i/40);
    return square(9*x,9*y,7.6,t.face[level],1.8,anim('pop',x*11+y*17));
  }).join('');

  const name = cfg.name.toUpperCase();
  if ([...name].some(c=>!letters[c])) throw new Error('Use A-Z, digits, spaces, - and _ for the pixel name');
  const columns = 6*name.length+5;
  const step = Math.floor(780 / columns);
  const rows = Math.max(9,2*Math.floor(106/step)+1);
  const x0 = 838 - columns*step/2, y0 = 143 - rows*step/2;
  const cells = grid(columns, x => grid(rows,y => {
    const col = x-3, row = y-(rows-7)/2;
    const bit = letters[name[Math.floor(col/6)]]?.[row] & (16 >> (col%6));
    const delay = 150 + 1250*x/columns;
    if (col>=0 && col%6<5 && bit)
      return square(x*step,y*step,step-1.4,'#E1141A',2,anim('sweep',delay));
    // Seed the opening graph by position to keep repeat renders byte-identical.
    const seed = ((x*431 + 531*y + 17*x*y)**2 % 541);
    if (seed>158) return '';
    return square(x*step,y*step,step-1.4,t.grid[1+seed%3],2,' opacity="0"'+anim('noise',delay));
  }));
  return `<g transform="translate(42 30)">${face}</g>
<g transform="translate(${x0} ${y0})">${matrix('name',step,step*columns,step*rows,t)}${cells}</g>`
    + group(text(450,310,cfg.role,32),750)
    + group(square(451,342,12,t.accent) + text(477,355,cfg.affiliation,22,t.muted),960);
}

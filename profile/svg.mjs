import {readFile} from 'node:fs/promises';
import subsetFont from 'subset-font';
import * as icons from 'simple-icons';

export const themes = {
  dark: {
    bg:'#140A0B', border:'#2E1A1C', fg:'#FBF3EC', muted:'#A98F8B', tile:'#201011',
    accent:'#FF5156', grid:['#24100F','#5A0D12','#9A1218','#E1141A','#FF5A5E'],
    face:['#610C10','#931116','#C51218','#EF242A','#FF5156','#FF8580','#FFD0BB'],
    chart:['#FF5156','#FF9782','#BF202D','#FFCFB2','#813142','#705657']
  },
  light: {
    bg:'#FBF3EC', border:'#EAD3CC', fg:'#1E0B0C', muted:'#7A5E5A', tile:'#F7E8E1',
    accent:'#CB1119', grid:['#F1E2DD','#F7C6BF','#F08A80','#E1141A','#9A0B10'],
    face:['#660910','#950D15','#BB1016','#E1141A','#ED5750','#F58E83','#FDB7A7'],
    chart:['#D11019','#F38170','#861122','#FFB397','#9E4D50','#B48F89']
  }
};

export const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;')
  .replaceAll('>','&gt;').replaceAll('"','&quot;');
const font = await readFile(new URL('../node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-600-normal.woff2', import.meta.url));
const fonts = new Map();
const css = `
text{font-family:JetBrains,monospace;font-weight:600;font-variant-ligatures:none}
@media (prefers-reduced-motion:no-preference){
 .pop,.flip,.drop,.rise,.draw,.sweep,.noise,.streak{
  transform-box:fill-box;transform-origin:center;animation:pop 12s ease-out infinite both}
 .flip{animation-name:flip}.drop{animation-name:drop}.rise{animation-name:rise}
 .draw{animation-name:draw;transform-origin:top}.sweep{animation-name:sweep}
 .noise{animation-name:noise}.streak{animation-name:streak}
}
@keyframes pop{0%,100%{opacity:0;transform:scale(.25)}2%{opacity:1;transform:scale(1.08)}3%,97%{opacity:1;transform:scale(1)}}
@keyframes rise{0%,100%{opacity:0;transform:translateY(6px)}3%,97%{opacity:1;transform:translateY(0)}}
@keyframes flip{0%,100%{opacity:0;transform:scaleX(0)}3%{opacity:1;transform:scaleX(1.04)}4%,97%{opacity:1;transform:scaleX(1)}}
@keyframes drop{0%,100%{opacity:0;transform:translateY(-20px)}2.5%,97%{opacity:1;transform:translateY(0)}}
@keyframes draw{0%,100%{transform:scaleY(0)}10%,97%{transform:scaleY(1)}}
@keyframes sweep{0%,100%{opacity:0;transform:scale(.25)}2%,14%,24%,97%{opacity:1;transform:scale(1);fill:#E1141A}18%{opacity:1;fill:var(--shine);transform:scale(1.08)}}
@keyframes noise{0%,99%,100%{opacity:.76}4%,94%{opacity:0}}
@keyframes streak{0%,100%{opacity:0;transform:scale(.5)}3%{opacity:1;transform:scale(1.22)}5%,97%{opacity:1;transform:scale(1)}}`;

export const rect = (x,y,w,h,fill,r=2,attrs='') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"${attrs}/>`;
export const square = (x,y,w,fill,r=2,attrs='') => rect(x,y,w,w,fill,r,attrs);
export const anim = (type, ms) => ` class="${type}" style="animation-delay:${Math.round(ms)}ms"`;
export const group = (content, ms, type='rise') => `<g${anim(type,ms)}>${content}</g>`;
export const grid = (n, fn) => Array.from({length:n}, (_,i) => fn(i)).join('');
export const arrow = (x,y,color) => `<path d="M${x} ${y+16}l16-16m-14 0h14v14" stroke="${color}" fill="none" stroke-linecap="round" stroke-width="3"/>`;

export function logo(key, x, y, size, theme, monochrome=false) {
  const icon = icons['si' + key];
  const scale = size/24;
  const start = `<g transform="translate(${x} ${y}) scale(${scale})">`;
  if (!icon) return start + `<path stroke="${theme.fg}" fill="none" stroke-width="2" d="M7 6l-6 6 6 6M17 6l6 6-6 6M14 2l-4 20"/></g>`;
  const dark = theme === themes.dark;
  const contrast = dark
    ? {Cplusplus:'#479FE8',Django:'#44B78B',Python:'#499CDB',Typescript:'#418BDF',Nextdotjs:theme.fg,Github:theme.fg}
    : {C:'#58788C',React:'#03819E',Linux:'#BC7100',Scikitlearn:'#B46000',Javascript:'#BD8400'};
  const fill = monochrome ? theme.fg : (contrast[key] || '#' + icon.hex);
  return start + `<path fill="${fill}" d="${icon.path}"/></g>`;
}

export function canvas(t, width, height, title) {
  const chars = new Set(' ');
  const text = (x,y,value,size=20,fill=t.fg,anchor='start') => {
    for (const c of String(value)) chars.add(c);
    return `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="${anchor}">${esc(value)}</text>`;
  };
  function heading(label, command='') {
    return square(39,31,13,t.accent,2) + text(63,44,label,22) +
      text(80 + label.length * 13.2,44,command,17,t.muted);
  }
  async function finish(body) {
    const alphabet = [...chars].sort().join('');
    if (!fonts.has(alphabet)) {
      const woff = await subsetFont(font, alphabet, {targetFormat:'woff2'});
      fonts.set(alphabet, woff.toString('base64'));
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}">
<title>${esc(title)}</title>
<style>
@font-face{font-family:JetBrains;font-weight:600;src:url(data:font/woff2;base64,${fonts.get(alphabet)}) format("woff2")}
svg{--shine:${t.face[5]}}${css}
</style>
${rect(1,1,width-2,height-2,t.bg,18,' stroke="'+t.border+'" stroke-width="2"')}
${body}
</svg>\n`;
  }
  return {text, heading, finish};
}

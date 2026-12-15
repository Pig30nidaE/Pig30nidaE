import {createHash} from 'node:crypto';
import {anim, arrow, grid, group, logo, rect, square} from './svg.mjs';
import {languageShares, streaks} from './metrics.mjs';

const format = n => n.toLocaleString('en-US');
const month = date => new Date(date).toLocaleString('en-US',{month:'short', timeZone:'UTC'});
const short = date => month(date)+' '+Number(date.slice(-2));
const dates = list => {
  if (!list.length) return '';
  const from = list[0].date, to = list.at(-1).date;
  if (from === to) return short(to)+', '+to.slice(0,4);
  return short(from) + (from.slice(0,4)!==to.slice(0,4) ? ' '+from.slice(0,4):'') + ' - ' + short(to) + ', ' + to.slice(0,4);
};

export function about({heading,text},t,entries) {
  const log = entries.map(({message,date},i) => {
    const y=99+46*i;
    const hash=createHash('sha1').update(message).digest('hex').slice(0,7);
    const head = i === 0 ? text(179,y+7,'(HEAD -> main)',19,t.accent) : '';
    const x=i===0 ? 352 : 179;
    const size=Math.min(20,(1110-x)/(.6*message.length));
    const node = square(48,y-7,14,i===0?t.bg:t.accent,2,' stroke="'+t.accent+'" stroke-width="3"');
    return group(node+text(90,y+7,hash,18,t.muted)+head+text(x,y+7,message,size)
      +text(1233,y+7,date,17,t.muted,'end'),i*196);
  }).join('');
  return heading('about','git log --graph')+
    rect(53.5,86,3,13+46*(entries.length-1),t.accent,1,anim('draw',0))+log;
}

export function stack({heading,text}, t, tools) {
  return heading('stack','ls ~/stack | wc -l   '+ tools.length) + tools.map(([name,icon],i) => {
    const x=46+150*(i%8), y=77+150*Math.floor(i/8);
    const tile = square(x,y,137,t.tile,14,' stroke="'+t.border+'" stroke-width="1.5"');
    return group(tile+logo(icon,x+44.5,y+27,48,t)
      +text(x+68.5,y+111,name,Math.min(17,190/name.length),t.fg,'middle'),i*76,'flip');
  }).join('');
}

export function stats({heading,text},t,data) {
  const values = [data.commits,data.prs,data.issues,data.stars,data.repos];
  const labels = ['commits','PRs','issues','stars','repos'];
  const max = Math.log1p(Math.max(...values,1));
  const towers=values.map((value,i)=>{
    const x=82+116*i;
    const n = Math.ceil(11*Math.log1p(value)/max);
    let blocks='';
    for (let j=0;j<n;j++) {
      blocks+=grid(4,k=>square(x-31+16*k,267-j*16,14,t.grid[2+Math.floor(j*2.9/n)],2,
        anim('drop',i*135+j*86+k*16)));
    }
    return rect(x-41,286,82,2,t.border)+blocks+group(text(x,266-n*16,format(value),23,t.fg,'middle'),i*135+n*86)
      +text(x,315,labels[i],18,t.fg,'middle');
  }).join('');
  return heading('stats','github') + towers + rect(40,342,316,2,t.border)+rect(388,342,201,2,t.border)
    +text(198,370,'past year',16,t.muted,'middle')+text(488,370,'all time',16,t.muted,'middle');
}

export function languages({heading,text},t,data) {
  const shares = languageShares(data.languages);
  const cells = shares.flatMap(({count},i)=>Array(count).fill(t.chart[i]));
  const legend = shares.map(({name,count},i)=>{
    const y=111+43*i;
    return group(square(321,y-14,15,t.chart[i],3)+text(350,y,name,18)
      +text(590,y,count+'%',19,t.fg,'end'),i*190);
  }).join('');
  const chart = grid(100,i=>square(40+i%10*25,87+Math.floor(i/10)*25,22,cells[i] || t.grid[0],3,anim('pop',i*15)));
  return heading('languages','by code size')+chart+(legend||text(324,193,'No public code',19,t.muted))+
    text(40,370,'1 square = 1%  /  forks excluded',16,t.muted);
}

const levels = ['NONE','FIRST_QUARTILE','SECOND_QUARTILE','THIRD_QUARTILE','FOURTH_QUARTILE'];
export function contributions({heading,text},t,data) {
  const {current,longest}=streaks(data.days);
  const first = new Date(data.days[0].date).getUTCDay();
  const weeks = Math.ceil((first+data.days.length)/7);
  const step = Math.min(16,Math.floor(850/weeks));
  const boardX=88, boardY=125;
  const hot = new Map(longest.map(({date},i)=>[date,i]));
  let labels='', graph='', previous=-4;
  for(const [i,day] of data.days.entries()) {
    const col=Math.floor((i+first)/7), row=(i+first)%7;
    const x=boardX+col*step, y=boardY+row*step;
    if ((day.date.endsWith('-01') || !i) && col-previous>=2 && weeks-col>=2) {
      labels+=text(x,107,month(day.date),15,t.muted);
      previous=col;
    }
    const level=levels.indexOf(day.contributionLevel);
    graph+=square(x,y,step-2,t.grid[level] || t.grid[0],2.4,anim('pop',col*20+row*14));
    if (hot.has(day.date)) {
      const phase = hot.get(day.date) / longest.length;
      graph+=square(x+1,y+1,step-4,t.grid[3],2,' stroke="'+t.fg+'" stroke-width="1.5"'+anim('streak',1450+phase*1250));
    }
  }
  const weekdays=['Mon','Wed','Fri'].map((name,i)=>text(39,boardY+step*(1+2*i)+12,name,15,t.muted)).join('');
  const legend = square(41,277,13,t.grid[3],2,' stroke="'+t.fg+'" stroke-width="1.5"')+
    text(65,289,'longest streak',16,t.muted)+text(721,289,'less',16,t.muted)+
    grid(5,i=>square(772+18*i,276,14,t.grid[i]))+text(871,289,'more',16,t.muted);
  function metric(y, title, value, detail) {
    return group(text(989,y,title,18,t.muted)+text(1238,y,format(value),24,t.fg,'end')
      +text(989,y+29,detail,16,t.muted),y*4);
  }
  return heading('streak','contributions / past year')+labels+weekdays+graph+legend+
    rect(959,48,2,252,t.border)+metric(77,'contributions',data.total,dates(data.days))+
    metric(166,'current streak',current.length,dates(current)||'No active streak')+
    metric(255,'longest streak',longest.length,dates(longest)||'No active streak');
}

function wrap(sentence, max) {
  const lines=[''];
  for (const word of sentence.split(' ')) {
    const next=(lines.at(-1)+' '+word).trim();
    if (next.length>max) lines.push(word);
    else lines[lines.length-1]=next;
  }
  return lines;
}

export function project({text},t,p) {
  const dots={C:'#8D969F','C++':'#F34B7D',TypeScript:'#3178C6',Python:'#468CCE'};
  const book='<path d="M55 35H37a5 5 0 0 0-5 5v24a5 5 0 0 1 5-5h18V35ZM32 64a5 5 0 0 0 5 5h18V59M40 41v11" fill="none" stroke="'+t.accent+'" stroke-width="3" stroke-linejoin="round"/>';
  const title = group(book+text(76,61,p.name,27)+arrow(577,41,t.muted),80);
  const lines = wrap(p.description,45);
  const description=lines.map((line,i)=>group(text(33,108+30*i,line,20),260+126*i)).join('');
  const y=200;
  let x=74+p.language.length*11.5;
  const tags=p.tags.map((tag,i)=>{
    const w=24+tag.length*10.2;
    const badge=group(rect(x,y-23,w,34,t.tile,7,' stroke="'+t.border+'"')+text(x+12,y,tag,17,t.muted),680+115*i,'flip');
    x+=w+12;
    return badge;
  }).join('');
  return title+description+group(`<circle cx="41" cy="${y-6}" r="8" fill="${dots[p.language]||t.accent}"/>`+
    text(59,y,p.language,18),530)+tags;
}

export function link({text},t,l) {
  return group(logo(l.icon,51,26,36,t,true)+text(106,53,l.label,24)+arrow(228,35,t.accent),170,'flip');
}

export function footer({text},t) {
  return group(text(40,57,'$',22,t.accent)+text(69,57,'git push origin main',20),0)
    +grid(33,i=>square(348+i*18,42,15,t.grid[0])+square(348+i*18,42,15,t.grid[3],2,anim('pop',220+i*50)))
    +group(text(1240,57,'Everything up-to-date',20,t.fg,'end'),1940);
}

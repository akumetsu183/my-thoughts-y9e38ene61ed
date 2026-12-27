// Shared by the 3D page and by make.js: woods, symbol placement, cut and engraving files.
if(typeof module!=='undefined')Object.assign(globalThis,require('./design.js'));
const WOODS=['cherry','oak','walnut','maple'];
const H=2/3; // level height in cell units (12 mm / 18 mm)
const tierOf=z=>Math.floor(z/2),halfW=t=>7-t;
const CAP={half:2,z:12,h:10/3}; // capstone: 72 mm base, 60 mm tall

// wood per part: neighbours get different woods where possible
const TONE=(()=>{const owner=new Map();PARTS.forEach((p,i)=>p[2].forEach(c=>owner.set(c.join(),i)));
 const tone=[];PARTS.forEach((p,i)=>{if(p[0]==='key'){tone[i]=3;return}
  if(p[0]==='base'){tone[i]=0;return}
  const used=new Set();for(const c of p[2])for(const d of[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){const j=owner.get([c[0]+d[0],c[1]+d[1],c[2]+d[2]].join());if(j!==undefined&&j!==i)used.add(tone[j])}
  tone[i]=[0,1,2].find(t=>!used.has(t))??[0,1,0,2][i%4]});
 return tone})();

// outer tier faces. u runs left to right as seen from outside.
const SIDES={1:{name:'east',on:(c,w)=>c[0]===w-1,u:c=>c[1],at:(u,w)=>[w,u]},
 2:{name:'west',on:(c,w)=>c[0]===-w,u:c=>-c[1]-1,at:(u,w)=>[-w,-u]},
 3:{name:'north',on:(c,w)=>c[1]===w-1,u:c=>-c[0]-1,at:(u,w)=>[-u,w]},
 4:{name:'south',on:(c,w)=>c[1]===-w,u:c=>c[0],at:(u,w)=>[u,-w]}};

// every symbol lies wholly on one part's face: none is ever cut by a joint, notch or corner
function faces(i){const[kind,,cells]=PARTS[i];if(kind==='key')return[];
 const out=[];
 for(const di of[1,2,3,4]){const s=SIDES[di],tiers=new Map();
  for(const c of cells){const t=tierOf(c[2]);if(t>5||!s.on(c,halfW(t)))continue;
   if(!tiers.has(t))tiers.set(t,new Map());const cols=tiers.get(t),u=s.u(c);cols.set(u,(cols.get(u)||0)|(1<<(c[2]-2*t)))}
  for(const[t,cols]of tiers){const glyphs=[],us=[...cols.keys()].sort((a,b)=>a-b);
   for(let a=0;a<us.length;){let b=a;while(b+1<us.length&&us[b+1]===us[b]+1&&cols.get(us[b+1])===cols.get(us[a]))b++;
    const mask=cols.get(us[a]),len=us[b]-us[a]+1,tall=mask===3,size=tall?.86:.56,pitch=tall?1.25:1;
    const n=Math.max(1,Math.floor(len/pitch)),mid=us[a]+len/2;
    const z=(2*t+(tall?1:mask===1?.5:1.5))*H-(mask&2?.04:0);
    for(let k=0;k<n;k++)glyphs.push({u:mid+(k-(n-1)/2)*(len/n),z,s:size,g:(i*5+t*3+di*7+a+k*5)%12});
    a=b+1}
   out.push({di,tier:t,cols,glyphs})}}
 return out}

/* ---------- manufacturing ---------- */
// boundary loops of a set of grid squares; material on the left, diagonal touches split
function loops(cells){const has=new Set(cells.map(c=>c[0]+','+c[1])),edges=new Map();
 const push=(x,y,dx,dy)=>{const k=x+','+y;if(!edges.has(k))edges.set(k,[]);edges.get(k).push([dx,dy])};
 for(const k of has){const[x,y]=k.split(',').map(Number);
  if(!has.has(x+','+(y-1)))push(x,y,1,0);if(!has.has((x+1)+','+y))push(x+1,y,0,1);
  if(!has.has(x+','+(y+1)))push(x+1,y+1,-1,0);if(!has.has((x-1)+','+y))push(x,y+1,0,-1)}
 const res=[];
 while(edges.size){const start=edges.keys().next().value;let[x,y]=start.split(',').map(Number),dir=null;const pts=[];
  do{const k=x+','+y,list=edges.get(k);let j=0;
   if(dir&&list.length>1){const want=[-dir[1],dir[0]];j=Math.max(0,list.findIndex(d=>d[0]===want[0]&&d[1]===want[1]))}
   const d=list.splice(j,1)[0];if(!list.length)edges.delete(k);
   if(!dir||d[0]!==dir[0]||d[1]!==dir[1])pts.push({x,y,d});dir=d;x+=d[0];y+=d[1];
  }while(x+','+y!==start||(edges.has(start)&&!(dir&&pts.length>3)));
  // drop a start point that sits in the middle of a straight edge
  if(pts.length>1&&pts[0].d[0]===dir[0]&&pts[0].d[1]===dir[1])pts.shift();
  res.push(pts.map((p,i)=>({x:p.x,y:p.y,before:pts[(i+pts.length-1)%pts.length].d,after:p.d})))}
 return res}
// path in mm, each edge moved outward by off
function path(ls,C,off,ox,oy){return ls.map(l=>l.map((p,i)=>{
  const nx=p.before[1]+p.after[1],ny=-p.before[0]-p.after[0];
  return(i?'L':'M')+(ox+p.x*C+nx*off).toFixed(2)+' '+(oy-p.y*C-ny*off).toFixed(2)}).join('')+'Z').join('')}
function islands(cells){const left=new Map(cells.map(c=>[c[0]+','+c[1],c])),res=[];
 while(left.size){const q=[left.values().next().value];left.delete(q[0][0]+','+q[0][1]);
  for(let i=0;i<q.length;i++)for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const k=(q[i][0]+dx)+','+(q[i][1]+dy);if(left.has(k)){q.push(left.get(k));left.delete(k)}}
  res.push(q)}return res}

// every flat shape to cut: {wood,label,w,h,draw(x,y)} ; (x,y) is the top left corner
function cutList(T,kerf,gap){
 const C=3*T,off=kerf/2-gap,out=[],label=i=>'P'+String(i+1).padStart(2,'0');
 const rect=(wood,lab,w,h,extra='')=>out.push({wood,label:lab,w,h,draw:(x,y)=>
  `<rect x="${(x-off).toFixed(2)}" y="${(y-off).toFixed(2)}" width="${(w+2*off).toFixed(2)}" height="${(h+2*off).toFixed(2)}"/>`+(extra?extra(x,y):'')});
 PARTS.forEach(([kind,,cells],i)=>{
  if(kind==='key'){for(const s of'ab')rect(TONE[i],label(i)+' key '+s,2.3*C,C);return}
  const levels=[...new Set(cells.map(c=>c[2]))].sort((a,b)=>a-b),at=z=>cells.filter(c=>c[2]===z);
  for(const z of levels){const above=new Set(at(z+1).map(c=>c[0]+','+c[1]));
   islands(at(z)).forEach((isl,n)=>{const xs=isl.map(c=>c[0]),ys=isl.map(c=>c[1]),x0=Math.min(...xs),y1=Math.max(...ys)+1;
    const w=(Math.max(...xs)+1-x0)*C,h=(y1-Math.min(...ys))*C,ls=loops(isl),over=isl.filter(c=>above.has(c[0]+','+c[1]));
    for(const s of'ab'){const lab=label(i)+' L'+(z+1)+(n?'.'+(n+1):'')+s;
     out.push({wood:TONE[i],label:lab,w,h,draw:(x,y)=>`<path d="${path(ls,C,off,x-x0*C,y+y1*C)}"/>`+
      (s==='b'&&over.length?`<path class="guide" d="${path(loops(over),C,-.5,x-x0*C,y+y1*C)}"/>`:'')})}})}});
 const cap=label(PARTS.length);
 for(let i=0;i<10;i++){const side=4*C*(1-i/10);
  rect(2,cap+' cap '+(i+1),side,side,i<2?(x,y)=>`<rect x="${x+side/2-C+off}" y="${y+side/2-C+off}" width="${2*C-2*off}" height="${2*C-2*off}"/>`:'')}
 return out}

function nest(list,W,Hs,sp=3){const sheets=[];
 for(let wood=0;wood<4;wood++){let sh=null,x=0,y=0,row=0;
  for(const p of list.filter(p=>p.wood===wood).sort((a,b)=>b.h-a.h||b.w-a.w)){
   if(p.w+2*sp>W||p.h+2*sp>Hs)throw Error(p.label+' does not fit on the sheet');
   if(sh&&x+p.w+sp>W){x=sp;y+=row+sp;row=0}
   if(!sh||y+p.h+sp>Hs){sh={wood,parts:[]};sheets.push(sh);x=y=sp;row=0}
   sh.parts.push({p,x,y});x+=p.w+sp;row=Math.max(row,p.h)}}
 return sheets}
function cutSVG(T,kerf,gap,W=600,Hs=300){
 const sheets=nest(cutList(T,kerf,gap),W,Hs),total=sheets.length*(Hs+20);
 let s=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${total}mm" viewBox="0 0 ${W} ${total}">
<style>rect,path{fill:none;stroke:#f00;stroke-width:.1}.guide{stroke:#0a0}.sheet{stroke:#999;stroke-width:.5}text{font:5px sans-serif;fill:#00f}</style>\n`;
 sheets.forEach((sh,n)=>{const top=n*(Hs+20);
  s+=`<g id="sheet-${n+1}-${WOODS[sh.wood]}" transform="translate(0 ${top})"><text x="0" y="${Hs+9}">Sheet ${n+1}: ${WOODS[sh.wood]}, ${T} mm, ${W} x ${Hs}</text><rect class="sheet" width="${W}" height="${Hs}"/>\n`;
  for(const{p,x,y}of sh.parts)s+=p.draw(x,y)+`<text x="${(x+1.5).toFixed(1)}" y="${(y+6).toFixed(1)}">${p.label}</text>\n`;
  s+='</g>\n'});
 return{svg:s+'</svg>\n',sheets,count:sheets.reduce((n,sh)=>n+sh.parts.length,0)}}

// one template per flat face: engrave after the part's layers are glued
function engraveSVG(T){const C=3*T,lv=2*T,W=600;let x=5,y=5,row=0,body='';
 PARTS.forEach((_,i)=>{for(const f of faces(i)){
  const us=[...f.cols.keys()],u0=Math.min(...us),w=(Math.max(...us)+1-u0)*C,h=2*lv;
  const bw=Math.max(w,62)+8,bh=h+14;if(x+bw>W){x=5;y+=row;row=0}
  let g=`<g transform="translate(${x} ${y})"><text y="4">P${String(i+1).padStart(2,'0')} · ${SIDES[f.di].name} · tier ${f.tier+1}</text><g transform="translate(0 6)">`;
  for(const[u,m]of f.cols)for(const l of[0,1])if(m&(1<<l))g+=`<rect x="${(u-u0)*C}" y="${(1-l)*lv}" width="${C}" height="${lv}"/>`;
  for(const q of f.glyphs){const k=q.s*C/232,cx=(q.u-u0)*C,cy=((2*f.tier+2)*H-q.z)*C;
   g+=`<g class="burn" transform="translate(${cx.toFixed(2)} ${cy.toFixed(2)}) scale(${k.toFixed(4)}) translate(-128 -128)">`+GLYPHS[q.g].map(([d,lw])=>`<path d="${d}" stroke-width="${lw}"/>`).join('')+'</g>'}
  body+=g+'</g></g>\n';x+=bw;row=Math.max(row,bh)}});
 const total=y+row+5;
 return`<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${total}mm" viewBox="0 0 ${W} ${total}">
<style>rect{fill:none;stroke:#00f;stroke-width:.15}.burn path{fill:none;stroke:#000;stroke-linecap:round;stroke-linejoin:round}text{font:4px sans-serif;fill:#00f}</style>\n${body}</svg>\n`}
if(typeof module!=='undefined')module.exports={cutList,cutSVG,engraveSVG,faces,loops,islands,TONE};

// node make.js [thickness_mm] [kerf_mm] [gap_mm]  -> cut and engraving files
const fs=require('fs'),path=require('path'),F=require('./common.js');
const[T=6,kerf=.15,gap=.15]=process.argv.slice(2).map(Number),r=F.cutSVG(T,kerf,gap);
fs.writeFileSync(path.join(__dirname,`cut-${T}mm.svg`),r.svg);
fs.writeFileSync(path.join(__dirname,`engrave-${T}mm.svg`),F.engraveSVG(T));
console.log(r.count+' flat pieces on '+r.sheets.length+' sheets: '+['cherry','oak','walnut','maple'].map((w,i)=>w+' '+r.sheets.filter(s=>s.wood===i).length).join(', '));

// Dibujo animado del carné: puerto de montaña, letreros con las rutas del socio, tipo de moto y piloto.
// Todo es SVG propio. Las motos están en moto-z125.mjs y motos-reales.mjs.
import {z125,Z_DEFS} from "./moto-z125.mjs";
import {realBike} from "./motos-reales.mjs";
const K="#14181a";
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

export const KINDS={naked:"Naked",deportiva:"Deportiva",trail:"Trail",custom:"Custom",scooter:"Scooter",clasica:"Clásica"};
export const LOOKS={chico:"Chico",chica:"Chica"};
const GUESS=[["scooter",/scooter|pcx|nmax|x-?max|\bsh ?125|vespa|burgman|forza|agility|downtown|people|medley|liberty|cityline|symphony/i],["deportiva",/ninja|cbr|yzf|\br-?125|\brs ?-?125|\brs4|gsx-?r|\brc ?125|\bgpr/i],["trail",/varadero|adventure|\btrk|\btrx|v-?strom|versys|\bcrf|\bwr ?125|\bxt ?125|enduro|\bexc|trail|terra|\bdr ?125|\btt ?125|\bdt ?125/i],["custom",/custom|shadow|virago|marauder|rebel|eliminator|intruder|vulcan|drag ?star|daystar/i],["clasica",/cl[aá]sic|caf[eé]|scrambler|\bsr ?125|\bcg ?125|\bcb ?125 ?f|mash|heritage|svartpilen|imperiale|bluroc|brixton|hanway|\bw ?125/i]];
export const guessKind=bike=>(GUESS.find(([,re])=>re.test(bike))||["naked"])[0];
const COLORS=[[/kawa/i,"#5cc22c"],[/yamaha|suzuki/i,"#2467d6"],[/ktm/i,"#f47b20"],[/husqvarna/i,"#e9edf0"]];
export const bikeColor=bike=>(COLORS.find(([re])=>re.test(bike))||[0,"#e0303a"])[1];

// Colores para elegir. Sin elegir ninguno, se usa el habitual de la marca.
export const PALETTE=[["Negro","#2a2e32"],["Gris","#7d868c"],["Plata","#b9c1c6"],["Blanco","#f1f3f4"],["Rojo","#e0303a"],["Granate","#7d1524"],["Naranja","#f47b20"],["Amarillo","#f5c518"],["Dorado","#b98a2e"],["Beige","#d8c49a"],["Marrón","#7a4a2a"],["Verde","#5cc22c"],["Verde oscuro","#1f6b3a"],["Verde militar","#6b7045"],["Turquesa","#17a7a0"],["Azul claro","#5ab4e8"],["Azul","#2467d6"],["Azul marino","#1c2f5e"],["Violeta","#7b3fb5"],["Rosa","#ea5fa0"]];
const LIGHT='<linearGradient id="sc-light"><stop offset="0" stop-color="#fff3b0"/><stop offset="1" stop-color="#fff3b0" stop-opacity="0"/></linearGradient>';
// La Z125 tiene su propio dibujo; el resto usa el de su tipo.
const bike=(kind,look,model)=>kind==="naked"&&/\bz ?-?125/i.test(model)?z125(look):realBike(kind,look);
// Miniatura para elegir moto o piloto.
export const bikeThumb=(kind,look="",color="#e0303a",model="")=>`<svg viewBox="-108 ${look?-362:-290} 474 ${look?368:296}" aria-hidden="true" style="--bike:${color}"><defs>${Z_DEFS}</defs>${bike(kind,look,model).replace(/<path class="sc-beam"[^>]*>/g,"")}</svg>`;

const pine=(x,s)=>`<g transform="translate(${x} 266) scale(${s})"><path d="M-3 0V-14H3V0Z" fill="#5b4433"/><path d="M0-84 20-46H11L27-12H-27L-11-46H-20Z" fill="#2f6b46"/><path d="M0-84 20-46H11L27-12H0Z" fill="#275a3b"/></g>`;
const near=pine(40,.9)+pine(84,.62)+pine(236,.75)+pine(520,1)+pine(566,.66)+`<path d="M0 254H600" stroke="#e4e9eb" stroke-width="8"/><path d="M0 257H600" stroke="#98a3a8" stroke-width="2"/><path d="${[30,130,230,330,430,530].map(x=>"M"+x+" 252V270").join("")}" stroke="#7b868b" stroke-width="5"/>`;
const hill='<path d="M0 214C70 170 120 176 180 200S290 150 360 168 480 226 600 214V280H0Z" fill="#7fae74"/><path d="M300 280C250 262 372 250 344 234S270 224 312 210 372 200 352 186 326 178 340 168" fill="none" stroke="#d3dcc4" stroke-width="5" stroke-linecap="round"/><path d="M0 236C90 214 150 232 230 240S420 212 600 236V280H0Z" fill="#5f9660"/>';
const twice=(c,h)=>`<g class="${c}">${h}<g transform="translate(600 0)">${h}</g></g>`;
function wrap(text,max=22){
 const out=[""];for(const word of String(text).split(/\s+/)){const last=out.at(-1);if(!last)out[out.length-1]=word;else if((last+" "+word).length<=max)out[out.length-1]=last+" "+word;else out.push(word)}
 if(out.length>2)out.splice(1,out.length-1,out.slice(1).join(" "));return out.map(x=>x.length>max+2?x.slice(0,max).trimEnd()+"…":x);
}
function sign(s,x){
 const rows=[...wrap(s.title).map(t=>[t,16]),...(s.date?[[s.date,14]]:[])],h=rows.length*19+14,w=Math.max(130,...rows.map(([t,z])=>t.length*z*.56+26)),top=208-h;
 return `<g class="sc-sign" transform="translate(${x} 0)"><path d="M${-w/2+16} 266V${top+6}M${w/2-16} 266V${top+6}" stroke="#7b868b" stroke-width="5"/><rect x="${-w/2}" y="${top}" width="${w}" height="${h}" rx="6" fill="#fff" stroke="${K}" stroke-width="3"/><rect x="${-w/2+4}" y="${top+4}" width="${w-8}" height="${h-8}" rx="4" fill="none" stroke="#d81f2a" stroke-width="2"/>${rows.map(([t,z],i)=>`<text y="${top+23+i*19}" text-anchor="middle" font-size="${z}" font-weight="${s.date&&i===rows.length-1?500:700}" fill="${K}">${esc(t)}</text>`).join("")}</g>`;
}
// Los letreros pasan uno a uno y vuelven a empezar. Cada uno ocupa un tramo de 600.
export function cardScene({kind,look,signs=[],model=""}){
 const list=signs.length?signs.slice(-40):[{title:"Tu primera ruta te espera"}],n=list.length;
 return `<svg class="mc-scene" viewBox="0 0 600 340" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="sc-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfeaf5"/><stop offset=".7" stop-color="#fff3d9"/></linearGradient>${LIGHT}${Z_DEFS}</defs><rect x="-600" width="1800" height="340" fill="url(#sc-sky)"/><circle cx="196" cy="150" r="30" fill="#ffd560"/><g fill="#fff"><path class="sc-cloud" d="M60 128a15 15 0 0 1 28-9 20 20 0 0 1 36 5 12 12 0 0 1 2 24H66a11 11 0 0 1-6-20Z"/><path class="sc-cloud two" d="M430 142a12 12 0 0 1 22-7 16 16 0 0 1 29 4 10 10 0 0 1 2 19H435a9 9 0 0 1-5-16Z"/></g><path d="M-600 240-420 150-300 205-160 128-40 206 60 158 150 210 290 122 400 196 490 138 620 214 760 140 900 210 1040 150 1200 240Z" fill="#8fb0bd"/><path d="M290 122 262 140 278 146 290 139 304 148 320 142ZM490 138 466 154 482 156 494 151 508 158 516 153ZM-160 128-188 144-170 150-156 142-140 150-134 145ZM760 140 736 154 752 158 766 152 784 154Z" fill="#fff"/>${twice("sc-hills",hill)}<path d="M-600 266H1200V340H-600Z" fill="#4b5458"/><path d="M-600 266H1200V271H-600Z" fill="#eef1f2"/>${twice("sc-near",near)}<g class="sc-signs" style="--run:${-600*n}px;--time:${9*n}s">${[...list,list[0]].map((s,i)=>sign(s,400+i*600)).join("")}</g><path class="sc-line" d="M-600 322H1200" stroke="#fff" stroke-width="6" stroke-dasharray="46 34"/><g transform="translate(300 312) scale(.8)"><g class="sc-ride"><ellipse cy="1" rx="118" ry="7" fill="#0004"/><g transform="translate(-97 0) scale(.65)">${bike(kind,look,model)}</g><g class="sc-puff" fill="#fff"><circle cx="-108" cy="-26" r="7"/><circle cx="-108" cy="-26" r="7"/></g></g></g></svg>`;
}

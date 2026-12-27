// Z125 con proporciones reales: 1 unidad = 4,43 mm. Eje trasero en (0,-68) y delantero en (300,-67).
// El color va en --bike; las luces y sombras son capas encima, así sirve para cualquier color.
const S="#0c0e0f",B="var(--bike)";
const grad=(id,stops,v="x1='0' y1='0' x2='0' y2='1'")=>`<linearGradient id="${id}" ${v.replaceAll("'",'"')}>${stops.map(([o,c,a])=>`<stop offset="${o}" stop-color="${c}"${a===undefined?"":` stop-opacity="${a}"`}/>`).join("")}</linearGradient>`;
export const Z_DEFS=grad("z-sh",[[0,"#fff",.55],[.3,"#fff",.08],[.55,"#000",0],[1,"#000",.5]])
 +grad("z-shx",[[0,"#000",.4],[.5,"#fff",.12],[1,"#fff",.3]],"x1='0' y1='1' x2='1' y2='0'")
 +grad("z-blk",[[0,"#5b6368"],[.35,"#2b3033"],[1,"#101214"]])+grad("z-met",[[0,"#f4f7f8"],[.4,"#aab3b7"],[.75,"#6b757a"],[1,"#3e4649"]])
 +grad("z-tube",[[0,"#4a5054"],[.45,"#e9eef0"],[1,"#5a6367"]],"x1='0' y1='0' x2='1' y2='0'")+grad("z-eng",[[0,"#6d767b"],[.5,"#3b4246"],[1,"#191c1e"]])
 +grad("z-tank",[[0,"#6b757a"],[.22,"#262b2e"],[.6,"#0f1213"],[1,"#2b3134"]])+grad("z-seat",[[0,"#454b4f"],[.25,"#1f2325"],[1,"#0f1112"]])+grad("z-vis",[[0,"#0e1a24"],[.5,"#28485c"],[.62,"#8fc3da"],[1,"#12222d"]],"x1='0' y1='0' x2='1' y2='1'")
 +grad("z-lens",[[0,"#ffffff"],[1,"#ffe9a0"]])+grad("z-jean",[[0,"#5b7394"],[1,"#27364a"]])
 +`<radialGradient id="z-tyre" cx=".42" cy=".3" r=".75"><stop offset="0" stop-color="#4a5054"/><stop offset=".55" stop-color="#202426"/><stop offset="1" stop-color="#0b0c0d"/></radialGradient><radialGradient id="z-hel" cx=".38" cy=".28" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#dfe5e8"/><stop offset="1" stop-color="#8b979d"/></radialGradient><radialGradient id="z-case" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#8b959a"/><stop offset=".6" stop-color="#474f53"/><stop offset="1" stop-color="#1c2022"/></radialGradient>`;
const f=(d,c,w=1.6,s=S)=>`<path d="${d}" fill="${c}" stroke="${s}" stroke-width="${w}"/>`;
const l=(d,c,w,o=1)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"${o<1?` opacity="${o}"`:""}/>`;
const paint=(d,sh="z-sh")=>f(d,B)+f(d,`url(#${sh})`,0,"none");
const pol=(r,a)=>{const t=a*Math.PI/180;return `${(Math.cos(t)*r).toFixed(1)} ${(-Math.sin(t)*r).toFixed(1)}`};

function wheel(x,y,r,disc,rear){
 const rim=r-15,arm=a=>`M${pol(8,a-26)}L${pol(rim*.5,a-7)}L${pol(rim,a-19)}L${pol(rim,a-12)}L${pol(rim*.62,a)}L${pol(rim,a+12)}L${pol(rim,a+19)}L${pol(rim*.5,a+7)}L${pol(8,a+26)}Z`;
 const petals=Array.from({length:48},(_,i)=>(i?"L":"M")+pol(disc-(i%4<2?0:2.4),i*7.5)).join("")+"Z",dots=(n,q,s)=>Array.from({length:n},(_,i)=>{const [a,b]=pol(q,i*360/n).split(" ");return `<circle cx="${a}" cy="${b}" r="${s}"/>`}).join("");
 return `<g transform="translate(${x} ${y})"><circle r="${rim}" fill="#0b0d0e" fill-opacity=".3"/><circle r="${r-7.5}" fill="none" stroke="#191c1e" stroke-width="15"/><circle r="${r-2.5}" fill="none" stroke="#33393c" stroke-width="4"/><circle r="${r-10}" fill="none" stroke="#000" stroke-opacity=".6" stroke-width="1"/><path d="M${pol(r-6,155)}A${r-6} ${r-6} 0 0 1 ${pol(r-6,60)}" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="4"/>
<g class="sc-wheel"><circle r="${rim}" fill="none" stroke="#0c0e0f" stroke-width="6"/><circle r="${rim+1.5}" fill="none" stroke="${B}" stroke-width="1.8"/><path d="${[0,1,2,3,4].map(i=>arm(i*72+18)).join("")}" fill="#1d2123" stroke="#4d565a" stroke-width=".7"/><path d="${petals}M${pol(disc-9,0)}A${disc-9} ${disc-9} 0 1 0 ${pol(disc-9,180)}A${disc-9} ${disc-9} 0 1 0 ${pol(disc-9,0)}Z" fill="url(#z-met)" fill-rule="evenodd" stroke="#59646a" stroke-width=".6"/><g fill="#2b3134">${dots(20,disc-5.5,1.1)}</g><g fill="#8d989d">${dots(5,disc-12,1.8)}</g></g>
<circle r="${rear?9:7}" fill="url(#z-met)" stroke="${S}" stroke-width="1"/><circle r="3.4" fill="#1c2022"/></g>`;
}
const tube=(d,w=5)=>l(d,S,w+1.6)+l(d,B,w)+l(d,"#000",w*.35,.18)+l(d,"#fff",w*.22,.6);
function machine(z){
 return [
 // portamatrículas
 f("M12-186-8-189-62-184-68-178-62-173-46-172-10-176 14-176Z","url(#z-blk)",.8),f("M-48-173-42-171-72-121-78-124Z","#dfe5e7",.8),f("M-60-174-52-173-54-162-64-164Z","#ff9a2e",.8),
 wheel(0,-65,65,27,true),wheel(300,-65,65,31,false),
 // basculante y pinza trasera
 f("M-10-58-8-72 60-90 112-100 118-84 66-74 6-55Z","url(#z-blk)",.8),l("M-2-68 62-86 108-95","#aab3b7",1.3,.5),f("M14-88 28-92 33-79 20-73Z","url(#z-blk)",.8),
 // amortiguador
 l("M92-98 112-152","#0c0e0f",10),l("M93-101 111-150","#d8dee0",6.5),l("M90-108 101-112M92-116 104-120M95-124 107-128M98-132 110-136M101-140 113-144","#23282a",2),
 // guardabarros interior y caja del filtro
 f("M52-156 122-152 132-128 112-100 92-112 74-134Z","#14181a",.8),
 // motor
 f("M106-122 126-134 164-134 194-124 200-92 190-62 150-52 116-58 104-84Z","url(#z-eng)",.9),
 f("M156-126 162-160 196-154 194-116Z","url(#z-eng)",.9),l("M160-122 197-116M161-128 198-122M162-134 199-128M163-140 200-134M164-146 200-140M165-152 200-146","#87939a",1.5,.85),
 `<circle cx="147" cy="-94" r="23" fill="url(#z-case)" stroke="${S}"/><circle cx="147" cy="-94" r="16" fill="none" stroke="#c3cbcf" stroke-opacity=".4"/><circle cx="147" cy="-94" r="8" fill="#23282a" stroke="#79858b" stroke-width=".8"/><circle cx="181" cy="-88" r="11" fill="url(#z-case)" stroke="${S}"/><g fill="#b9c2c6">${[10,60,110,160,210,260,310].map(a=>{const [x,y]=pol(20,a).split(" ");return `<circle cx="${(147+ +x).toFixed(1)}" cy="${(-94+ +y).toFixed(1)}" r="1.2"/>`}).join("")}</g>`,
 l("M112-116 126-126M118-68 142-60M172-66 188-70","#a5b0b5",1.6,.5),
 // chasis multitubular
 tube("M44-160 88-138 128-122",4.5),tube("M222-164 184-148 128-122",6),tube("M216-150 186-124 176-112",5),tube("M184-148 172-122M152-133 166-154 184-148M166-154 128-146",4),tube("M222-164 166-158 118-150",5.5),
 // colector, quilla y escape
 l("M192-122Q214-112 204-78 198-54 172-50L122-54","#0c0e0f",10),l("M192-122Q214-112 204-78 198-54 172-50L122-54","#8b969b",7),l("M194-121Q212-110 202-78","#fff",1.4,.6),
 f("M112-62 144-60 176-70 199-98 204-42 144-42 122-50Z","url(#z-blk)",.9),paint("M150-55 180-66 196-86 199-72 184-56Z"),l("M200-94 203-45","#fff",1,.35),
 f("M56-92 82-86 108-60 134-54 136-46 118-46 74-58 50-74Z","url(#z-met)",.9),f("M-14-148 70-94 52-70-32-128Z","url(#z-blk)",.9),l("M-8-142 66-94","#fff",1.8,.35),l("M-22-126 50-76","#000",3,.4),f("M-14-150-34-128-26-122-4-143Z","url(#z-met)",.9),f("M-17-148-34-129-31-126-14-145Z","#050607",.5),l("M40-96 34-84","#aab3b7",1.4,.7),
 // estribera
 f("M78-120 92-124 118-86 114-72 98-72 92-92Z","url(#z-met)",.9),l("M104-80H126","#0c0e0f",5),l("M106-76 142-66","#8d989d",3),`<circle cx="100" cy="-90" r="4" fill="#23282a"/>`,
 // colín y laterales
 f("M-30-217 30-211 52-184 118-172 132-142 84-146 50-152 20-182-22-194Z","#14181a",.9),
 paint("M-10-200 24-192 54-160 88-152 124-148 118-166 60-174 28-204-16-213Z"),l("M-8-207 26-198 58-170 114-161","#fff",1.4,.55),
 f("M-31-217-22-216-14-198-22-195Z","#ff2433",.8),l("M-26-213-19-199","#ffb3b8",1.2,.9),
 f("M-22-219-6-224 30-216 38-207 50-187 34-199-14-212Z","url(#z-seat)",.8),f("M40-196Q56-172 90-172 108-172 118-184L122-166Q100-156 70-162 50-168 40-196Z","url(#z-seat)",.8),l("M-10-219 28-212M46-186Q62-168 92-168","#fff",1.2,.3),l("M43-182Q58-162 90-160 108-160 120-167",B,1.6),
 // horquilla
 l("M300-65 262-139","#0c0e0f",11),l("M298-67 262-138","#565f64",3,.7),l("M262-139 238-190","#8f9aa0",8),l("M261-140 237-190","#fff",2,.7),f("M226-181 244-190 249-181 231-172Z","url(#z-blk)",.8),f("M286-80 298-92 310-82 304-68 290-68Z","url(#z-blk)",.8),l("M292-88Q256-130 246-170","#0c0e0f",2),
 f("M230-86Q242-122 268-134 304-142 338-117L326-121Q296-128 272-114 250-104 238-84Z",B,.9),f("M230-86Q242-122 268-134 304-142 338-117L326-121Q296-128 272-114 250-104 238-84Z","url(#z-sh)",0,"none"),f("M262-128 280-134 288-112 270-107Z","#14181a",.7),
 // depósito
 f("M112-176Q124-206 154-215 192-220 218-200L230-182 214-164 150-158 118-162Z","url(#z-tank)",.9),l("M126-192Q142-208 166-210 190-210 206-201","#fff",3,.5),f("M156-216Q166-221 178-217L176-213 158-212Z","url(#z-met)",.6),f("M122-166 172-172 208-164 150-154Z",B,.6),f("M122-166 172-172 208-164 150-154Z","url(#z-sh)",0,"none"),
 // aletas laterales
 f("M130-152 196-176 222-164 208-122 196-138 176-146Z","#14181a",.8),
 paint("M150-158 218-184 264-176 244-154 222-136 206-106 208-136 192-150Z"),l("M156-158 219-181 258-174","#fff",1.5,.7),f("M228-164 256-172 243-157 226-146Z","#14181a",0),l("M212-134 207-112","#000",1.2,.4),
 z?`<text x="180" y="-155" font-size="12" font-weight="800" font-style="italic" font-family="system-ui,sans-serif" fill="#111415" transform="rotate(-12 180 -155)">Z125</text>`:"",
 // cúpula y faro
 f("M236-196 244-214 258-222 270-206 262-190Z","url(#z-blk)",.8),l("M248-213 257-218 266-205","#fff",1.2,.45),
 paint("M242-198 262-208 280-192 298-158 286-154 262-160 246-178Z"),l("M263-204 278-190 293-161","#fff",1.4,.7),f("M262-178 284-176 294-159 272-161Z","#101314",.8),f("M266-175 282-173 290-162 273-164Z","url(#z-lens)",.6),l("M271-169 286-167","#c9b45c",.8),f("M252-158 264-156 262-148 250-150Z","#ff9a2e",.7),
 // manillar, maneta y retrovisor
 l("M234-188 230-206 214-210","#0c0e0f",5),l("M224-209 204-206","#0c0e0f",8),l("M228-202 206-197","#aab3b7",1.8),f("M224-214 238-212 238-202 226-202Z","url(#z-blk)",.7),l("M234-210 238-228","#0c0e0f",2.4),f("M226-246 238-243 249-230 238-225 230-228Z","url(#z-blk)",.8),l("M230-242 239-239","#fff",1.2,.4)
 ].join("");
}
function rider(look){
 const g=look==="chica",main=g?"#167b83":"#30373b",dark=g?"#0e5359":"#16191b",acc=g?"#ffd84d":"#d81f2a",sk="#0a0c0d",o=.9;
 const body=g?"M66-172Q66-214 94-252 108-270 130-268 148-262 148-244L126-194 116-168Q90-156 66-172Z":"M62-172Q60-216 90-256 106-274 132-270 152-262 150-242L128-192 118-166Q88-154 62-172Z",up="M104-254Q118-268 132-256L170-216Q176-202 164-198 154-196 146-204L108-236Q98-246 104-254Z",low="M150-214Q162-222 172-212L206-212 206-199 164-192Q146-196 150-214Z",sleeve=d=>f(d,main,o)+f(d,"url(#z-sh)",0,"none");
 return [
 f("M70-178Q92-194 116-180L176-170Q190-164 184-150 176-142 164-142L90-146Q64-154 70-178Z","url(#z-jean)",o),f("M160-160Q178-170 187-158L178-136 136-86 112-94 134-128Z","url(#z-jean)",o),l("M94-180Q134-172 172-164M152-146Q162-150 172-146M152-124 128-92M140-156 156-152","#d7e2ee",1.2,.35),l("M148-143 166-150 176-160","#16202c",1.6,.5),
 f("M110-100 138-92 132-80 156-74Q164-70 162-62H106L103-76Z",g?"#4b2a20":"#1c1f21",o),l("M112-93 134-86M110-69H158","#fff",1.1,.25),f("M104-65H163V-60H105Z","#0b0c0d",0),
 f(body,main,o)+f(body,"url(#z-sh)",0,"none"),f("M64-190Q92-178 124-188L117-168Q90-156 65-172Z",dark,.7),l("M76-212Q100-200 132-206",acc,4),l("M92-250Q78-226 73-198M126-248Q114-222 108-194M86-204Q98-198 110-200","#fff",1,.22),l("M112-266Q122-260 138-264",dark,6),
 g?`<g class="sc-hair"><path d="M126-292Q96-294 76-274 58-256 30-258 50-246 70-248 54-238 40-240 74-226 100-250 118-262 134-278Z" fill="#6b3f26" stroke="${sk}"/><path d="M118-286Q92-282 74-262M122-278Q100-268 82-252" fill="none" stroke="#b27a4f" stroke-width="1.6" opacity=".7"/></g>`:"",
 `<g transform="translate(0 46)">`,f("M124-348Q124-380 156-382 184-380 188-352L187-334Q183-318 168-316L144-314Q124-322 124-348Z","url(#z-hel)",o),f("M156-358Q174-362 188-352L186-337 160-341Q152-348 156-358Z","url(#z-vis)",o),l("M128-358Q136-376 162-379",acc,5),l("M126-342Q136-333 150-325",acc,3),f("M171-330 185-333 181-321 171-320Z","#1c2022",.7),l("M161-337 173-319","#7a868c",1),`<circle cx="153" cy="-347" r="3.4" fill="#59636a"/>`,l("M136-368Q144-376 156-377","#fff",2.4,.8),"</g>",
 sleeve(up),sleeve(low),l("M118-250 156-212",acc,2.4),f("M200-215Q214-217 219-208L216-198Q206-194 199-199Z","#121516",.8),l("M207-212 214-205M203-210 211-202","#6b757a",1)
 ].join("");
}
export const z125=(look,badge=true)=>`<g class="sc-bike" stroke-linejoin="round" stroke-linecap="round"><path class="sc-beam" d="M288-170l210-40v130l-206-80Z" fill="url(#sc-light)"/>${machine(badge)}${look?rider(look):""}</g>`;
export {S,B,f,l,pol};

// Insignias y rangos del carné. Los rangos son solo un reconocimiento: no dan permisos.
export const RANKS=[[1,"Recién llegado","Recién llegada"],[5,"Rodador","Rodadora"],[12,"Habitual","Habitual"],[25,"Veterano","Veterana"],[50,"Leyenda","Leyenda"]];
export function rankOf(n,look){const i=RANKS.findLastIndex(r=>n>=r[0]),name=r=>r?r[look==="chica"?2:1]:"",next=RANKS[i+1];return {level:i+1,name:name(RANKS[i]),next:name(next),left:next?next[0]-n:0,from:i<0?0:RANKS[i][0],to:next?next[0]:n};}
// auto: se gana sola. Las demás las da la administración desde la ficha del socio.
export const BADGES=[
 {id:"cafe",name:"Cafetero",how:"Ven a una quedada de café",color:"#8a5a2b",icon:"M18 26h24v12a10 10 0 0 1-10 10h-4a10 10 0 0 1-10-10ZM42 29h4a5 5 0 0 1 0 10h-4M25 14v6M31 12v8M37 14v6"},
 {id:"cable",name:"Echa un cable",how:"Ayuda a un compañero cuando lo necesita",color:"#1d6b3a",icon:"M44 16a10 10 0 0 0-13 13L16 44l5 5 15-15a10 10 0 0 0 13-13l-6 6-5-5Z"},
 {id:"cierre",name:"Nadie se queda atrás",how:"Cierra el grupo en una ruta",color:"#a9141e",icon:"M32 13 51 47H13ZM32 26v10M32 41v1"},
 {id:"guia",name:"Abre camino",how:"Guía al grupo en una ruta",color:"#1f5f8b",icon:"M32 13a19 19 0 1 0 0 38 19 19 0 0 0 0-38ZM40 24l-5 11-11 5 5-11Z"},
 {id:"anfitrion",name:"Buen anfitrión",how:"Acoge a alguien en su primera salida",color:"#b5621b",icon:"M24 30a6 6 0 1 0 0-12 6 6 0 0 0 0 12ZM42 32a5 5 0 1 0 0-10 5 5 0 0 0 0 10ZM13 47c0-14 22-14 22 0M38 38c8-2 13 2 13 9"},
 {id:"amigo",name:"Trae amigos",how:"Trae a alguien nuevo a la comunidad",color:"#6a3d8f",icon:"M26 31a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM13 48c0-15 26-15 26 0M46 22v12M40 28h12"},
 {id:"idea",name:"Buena idea",how:"Propón una idea que se lleve a cabo",color:"#80610a",icon:"M25 41c-9-7-6-27 7-27s16 20 7 27ZM26 46h12M28 51h8"},
 {id:"altavoz",name:"Altavoz",how:"Ayuda a dar a conocer el grupo",color:"#b0286a",icon:"M15 27v10h7l17 10V17L22 27ZM45 26c4 3 4 9 0 12"},
 {id:"tester",name:"Tester",how:"Prueba las novedades antes que nadie",color:"#0f766e",icon:"M27 13v12L15 46c-1 3 0 4 3 4h28c3 0 4-1 3-4L37 25V13M24 13h16M21 38h22"},
 {id:"pionero",name:"De los primeros",how:"Estuvo desde el principio",color:"#3d4a52",icon:"M32 12l6 13 14 2-10 10 2 14-12-7-12 7 2-14-10-10 14-2Z"},
 {id:"foto",auto:true,name:"Fotógrafo",how:"Comparte una foto de una ruta y que se publique",color:"#2b5fa8",icon:"M13 22h9l4-6h12l4 6h9v26H13ZM32 27a8 8 0 1 0 0 16 8 8 0 0 0 0-16Z"},
 {id:"opinion",auto:true,name:"Tu opinión cuenta",how:"Valora 3 rutas en tu carné",color:"#c2410c",icon:"M13 16h38v26H31L21 51v-9h-8ZM23 29h.1M32 29h.1M41 29h.1"},
 {id:"aniversario",auto:true,name:"Un año juntos",how:"Cumple un año en MAD125NORTE",color:"#9d174d",icon:"M15 35h34v14H15ZM12 49h40M23 35v-9M32 35v-9M41 35v-9M23 20v-1M32 20v-1M41 20v-1M15 41c6 5 11-5 17 0s11 0 17 0"}
];
export const MANUAL=BADGES.filter(b=>!b.auto);
const esc=s=>String(s).replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
export const medal=b=>'<svg class="bd-art" viewBox="0 0 64 64" aria-hidden="true"><path d="M32 2 58 17v30L32 62 6 47V17Z" fill="'+b.color+'" stroke="#f3c74f" stroke-width="3" stroke-linejoin="round"/><path transform="translate(6.4 6.4) scale(.8)" d="'+b.icon+'" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
// Dibujo de la ruta según su nombre: antena, embalse, granito o puerto.
const SCENES={
 antena:'<rect width="64" height="64" fill="#e0683c"/><path d="M0 42 14 30l12 10 14-12 24 16v20H0Z" fill="#7b3a45"/><path d="M29 38h6l4 16H25Z" fill="#d6cdb8"/><path d="M13 32C18 48 40 44 48 18Z" fill="#fff7e8"/><path d="M13 32 48 18" stroke="#c9bfa8" stroke-width="3"/><path d="M30 25 24 14" stroke="#4b4438" stroke-width="2"/><circle cx="24" cy="14" r="3" fill="#d81f2a"/>',
 embalse:'<rect width="64" height="64" fill="#9fd3ea"/><circle cx="48" cy="15" r="6" fill="#ffe08a"/><path d="M0 36 16 18l12 14 12-10 24 16v6H0Z" fill="#4d7f55"/><path d="M0 38h64v26H0Z" fill="#2477a8"/><path d="M6 46q5-4 10 0t10 0 10 0 10 0 10 0M10 54q5-4 10 0t10 0 10 0 10 0" fill="none" stroke="#bfe6f7" stroke-width="2.5"/>',
 granito:'<rect width="64" height="64" fill="#f0b46a"/><path d="M0 46 10 30q4-8 10-4l6-10q6-8 12 0l5 11q8-4 12 5l9 14v18H0Z" fill="#8f8377"/><path d="M20 26l5 14M38 16l-2 18M43 27l5 12" stroke="#6d6258" stroke-width="2.5"/><path d="M0 50q32-9 64 0v14H0Z" fill="#3f6b45"/>',
 puerto:'<rect width="64" height="64" fill="#8cc8e6"/><path d="M-2 50 20 14l12 18 8-11 26 31v14H-2Z" fill="#3f6b45"/><path d="M20 14l7 11-6-2-5 4-3-2Z" fill="#fff"/><path d="M26 64c-2-10 20-8 14-16s-14-4-10-12" fill="none" stroke="#2b3236" stroke-width="7"/><path d="M26 64c-2-10 20-8 14-16s-14-4-10-12" fill="none" stroke="#fff" stroke-width="1.4" stroke-dasharray="4 4"/>'
};
const TYPE={antena:"Antenas",embalse:"Embalse",granito:"Granito",puerto:"Puerto"};
export function routeType(t){t=String(t).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();return /robledo|nasa|antena|ruta oeste/.test(t)?"antena":/pedriza|cabrera|manzanares/.test(t)?"granito":/atazar|embalse|presa|pontón|ponton|valmayor|san juan/.test(t)?"embalse":"puerto";}
let clip=0;
export const patch=r=>{const id="bd"+(++clip%1e6);return '<svg class="bd-art" viewBox="0 0 64 64" aria-hidden="true"><clipPath id="'+id+'"><circle cx="32" cy="32" r="27"/></clipPath><g clip-path="url(#'+id+')">'+SCENES[routeType(r.title)]+'</g><circle cx="32" cy="32" r="28" fill="none" stroke="#f6f7f5" stroke-width="5"/><circle cx="32" cy="32" r="30.5" fill="none" stroke="#d81f2a" stroke-width="2.5"/></svg>'};
const day=d=>new Date(d+"T12:00:00Z").toLocaleDateString("es-ES",{timeZone:"UTC",day:"numeric",month:"short",year:"numeric"});
const item=(art,name,note,on,id)=>'<li'+(id?' id="bd-'+id+'"':'')+' class="bd'+(on?"":" off")+'">'+art+'<strong>'+esc(name)+'</strong><span>'+(on?"":'<b>Por conseguir.</b> ')+esc(note)+'</span></li>';
export function earned(p){const given=new Map((p.badges||[]).map(b=>[b.badge,b.given_at])),auto={foto:p.photosApproved>0,opinion:p.routes.filter(r=>r.score).length>=3,aniversario:!!p.member.anniversary};return BADGES.map(b=>({...b,on:b.auto?!!auto[b.id]:given.has(b.id),at:given.get(b.id)||""}));}
export const rankChip=p=>{const r=rankOf(p.routes.length,p.style.look);return r.level?'<a class="mc-rank r'+r.level+'" href="#insignias">'+r.name+'</a>':"";};
export function badgesHTML(p,all,today){
 const n=p.routes.length,r=rankOf(n,p.style.look),mine=new Set(p.routes.map(x=>x.date)),list=earned(p),got=list.filter(b=>b.on),rest=list.filter(b=>!b.on),missed=all.filter(x=>x.date<=today&&!mine.has(x.date)).sort((a,b)=>a.date<b.date?1:-1);
 const route=x=>item(patch(x),x.title,day(x.date),mine.has(x.date)),pct=r.next?Math.round((n-r.from)/(r.to-r.from)*100):100,SHOW=6,late=p.routes.slice(SHOW);
 return '<section id="insignias"><div class="mc-head"><h2>Mis insignias</h2><p>Tienes <strong>'+(n+got.length)+'</strong></p></div>'
 +'<div class="bd-rank r'+r.level+'"><div><small>Tu rango</small><strong>'+(r.name||"Sin estrenar")+'</strong></div><div class="bd-progress"><p>'+(r.next?(r.left===1?"Te falta <b>1 ruta</b>":"Te faltan <b>"+r.left+" rutas</b>")+" para ser <b>"+r.next+"</b>":"Has llegado al rango más alto")+'</p><div class="bd-bar" role="progressbar" aria-label="Progreso hasta el siguiente rango" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+pct+'"><i style="width:'+pct+'%"></i></div><ol>'+RANKS.map((k,i)=>'<li'+(i<r.level?' class="on"':'')+'><b>'+k[0]+'</b> '+k[p.style.look==="chica"?2:1]+'</li>').join("")+'</ol></div></div>'
 +'<h3>Por tus rutas</h3>'+(n?'<ul class="bd-list">'+p.routes.slice(0,SHOW).map(route).join("")+'</ul>':'<p class="mc-empty">Ganas una con cada ruta a la que vienes.</p>')
 +(late.length||missed.length?'<details class="bd-more"><summary>Ver todas las rutas</summary><ul class="bd-list">'+late.map(route).join("")+missed.map(route).join("")+'</ul></details>':'')
 +'<h3>Por hacer grupo</h3>'+(got.length?'<ul class="bd-list">'+got.map(b=>item(medal(b),b.name,b.at?"Conseguida el "+day(b.at):b.how,true,b.id)).join("")+'</ul>':'<p class="mc-empty">Todavía no tienes ninguna. Mira cómo conseguirlas.</p>')
 +(rest.length?'<details class="bd-more"'+(got.length?'':' open')+'><summary>Las que puedes conseguir ('+rest.length+')</summary><ul class="bd-list">'+rest.map(b=>item(medal(b),b.name,b.how,false)).join("")+'</ul></details>':'')
 +'<p class="mc-help">El rango es un reconocimiento por venir. Cuentan las rutas, nunca la velocidad ni los kilómetros.</p></section>';
}

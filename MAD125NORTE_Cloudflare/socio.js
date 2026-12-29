"use strict";
// Moto realista del carné: si no puede cargarse, se queda el dibujo.
const cardMain=document.querySelector("[data-real]");
if(cardMain)import("/carne-3d.mjs").then(m=>m.montar(cardMain,JSON.parse(cardMain.dataset.real))).catch(()=>{});
// Cromo de cada ruta y regalos al entrar en el carné.
const boxes=[...document.querySelectorAll(".cromo-box")];
const openCromo=date=>{const box=document.getElementById("cromo-"+date);if(!box)return;for(const b of boxes)if(b.open)b.close();box.showModal();};
boxes.forEach((box,i)=>{
 box.querySelector(".cromo-shut").onclick=()=>box.close();
 box.addEventListener("click",e=>{if(e.target===box)box.close();});
 for(const b of box.querySelectorAll("[data-step]")){const to=boxes[i+Number(b.dataset.step)];b.disabled=!to;b.onclick=()=>{box.close();to.showModal();};}
 for(const b of box.querySelectorAll("[data-face]"))b.onclick=()=>{for(const x of box.querySelectorAll("[data-face]"))x.setAttribute("aria-pressed",String(x===b));for(const s of box.querySelectorAll("[data-side]"))s.hidden=s.dataset.side!==b.dataset.face;};
});
for(const b of document.querySelectorAll(".cromo-open"))b.onclick=()=>openCromo(b.dataset.cromo);
// Calendario: un mes a la vista y una sola ruta debajo.
const grids=[...document.querySelectorAll(".mc-days")],arrows=[...document.querySelectorAll("[data-month]")];let month=grids.findIndex(g=>!g.hidden);
const showMonth=i=>{if(!grids[i])return;month=i;grids.forEach((g,k)=>g.hidden=k!==i);document.querySelector(".mc-cal-top strong").textContent=grids[i].dataset.name;for(const b of arrows)b.disabled=!grids[i+Number(b.dataset.month)];};
const pickDay=date=>{const card=document.getElementById("route-"+date);if(!card)return;for(const c of document.querySelectorAll(".mc-route"))c.hidden=c!==card;for(const b of document.querySelectorAll("[data-day]")){const on=b.dataset.day===date;b.setAttribute("aria-pressed",String(on));if(on)showMonth(grids.indexOf(b.closest(".mc-days")));}};
for(const b of arrows)b.onclick=()=>showMonth(month+Number(b.dataset.month));
for(const b of document.querySelectorAll("[data-day]"))b.onclick=()=>pickDay(b.dataset.day);
const fromHash=()=>{if(location.hash.startsWith("#route-")){pickDay(location.hash.slice(7));document.querySelector(".mc-route:not([hidden])")?.scrollIntoView();}};
if(grids.length)showMonth(month);fromHash();addEventListener("hashchange",fromHash);
const gifts=[...document.querySelectorAll(".gift")],more=document.getElementById("gift-more"),total=gifts.length;
const showMore=()=>{more.hidden=!gifts.length;more.textContent=gifts.length===1?"Te queda 1 por ver":"Te quedan "+gifts.length+" por ver";};
const seen=box=>{if(box.dataset.done)return;box.dataset.done="1";gifts.splice(gifts.indexOf(box),1);fetch("/socios/visto",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({ids:box.dataset.ids}),keepalive:true}).catch(()=>{});};
const showGift=()=>{const box=gifts[0];if(!box)return;more.hidden=true;box.querySelector(".gift-count").textContent=total>1?(total-gifts.length+1)+" de "+total:"";box.querySelector("[data-next]").textContent=gifts.length>1?"Siguiente":"Cerrar";box.showModal();};
for(const box of [...gifts]){
 const leave=()=>{seen(box);box.close();};
 box.querySelector("[data-next]").onclick=()=>{leave();if(gifts.length)showGift();else showMore();};
 box.querySelector("[data-go]")?.addEventListener("click",()=>{leave();showMore();});
 box.querySelector("[data-cromo]")?.addEventListener("click",e=>{const d=e.currentTarget.dataset.cromo;leave();showMore();openCromo(d);});
 box.addEventListener("cancel",()=>{seen(box);showMore();});
}
if(more){more.onclick=showGift;setTimeout(showGift,600);}

"use strict";
document.querySelectorAll(".cromo-flippable").forEach(card=>{
 const button=card.querySelector(".cromo-flip-button");
 const front=card.querySelector(".cromo-front");
 const reverse=card.querySelector(".cromo-reverse");
 const label=button.querySelector(".cromo-flip-label");
 const flip=()=>{
  const back=card.classList.toggle("is-flipped");
  button.setAttribute("aria-pressed",String(back));
  front.setAttribute("aria-hidden",String(back));
  reverse.setAttribute("aria-hidden",String(!back));
  label.textContent=back?"Ver anverso":"Ver reverso";
 };
 card.addEventListener("click",event=>{if(!event.target.closest(".cromo-flip-button")&&event.target.closest(".cromo-turn"))flip();});
 button.addEventListener("click",flip);
});
// Efecto 3D: el cromo se inclina hacia el puntero. Se desactiva si el dispositivo pide menos movimiento.
const calm=matchMedia("(prefers-reduced-motion:reduce)");
const onScreen="IntersectionObserver" in window?new IntersectionObserver(list=>list.forEach(x=>x.target.classList.toggle("is-offscreen",!x.isIntersecting))):null;
document.querySelectorAll(".cromo-flippable").forEach(card=>{
 onScreen?.observe(card);
 const tilt=card.querySelector(".cromo-tilt"),set=(k,v)=>tilt.style.setProperty(k,v);
 const reset=()=>{tilt.classList.remove("is-tilting");set("--rx","0deg");set("--ry","0deg");set("--glare","0");};
 const box=()=>{const a=card.getBoundingClientRect();return {left:a.left,top:a.top,width:a.width,height:tilt.offsetHeight};};
 tilt.addEventListener("pointermove",e=>{
  if(calm.matches)return;
  const a=box(),x=Math.min(1,Math.max(0,(e.clientX-a.left)/a.width)),y=Math.min(1,Math.max(0,(e.clientY-a.top)/a.height));
  tilt.classList.add("is-tilting");
  set("--ry",((x-.5)*32).toFixed(1)+"deg");set("--rx",((.5-y)*24).toFixed(1)+"deg");
  set("--gx",(card.classList.contains("is-flipped")?1-x:x)*100+"%");set("--gy",y*100+"%");set("--glare","1");
 });
 for(const n of ["pointerleave","pointercancel"])tilt.addEventListener(n,reset);
 tilt.addEventListener("pointerup",e=>{if(e.pointerType!=="mouse")reset();});
});

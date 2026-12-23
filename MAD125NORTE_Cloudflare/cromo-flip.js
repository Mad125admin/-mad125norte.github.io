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

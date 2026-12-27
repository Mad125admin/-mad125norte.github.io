'use strict';
// Botones para copiar los mensajes de la guía.
for(const b of document.querySelectorAll('[data-copy]'))b.addEventListener('click',async()=>{const box=document.getElementById(b.dataset.copy);try{await navigator.clipboard.writeText(box.textContent);b.textContent='Copiado'}catch{const r=document.createRange();r.selectNodeContents(box);getSelection().removeAllRanges();getSelection().addRange(r);b.textContent='Selecciona y copia'}setTimeout(()=>{b.textContent='Copiar'},2500)});

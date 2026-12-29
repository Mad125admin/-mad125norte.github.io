// Flecha para volver arriba, como el intermitente de una moto. Sale al llegar al final de la página.
(()=>{const b=document.createElement('button');b.type='button';b.className='to-top';b.hidden=true;b.setAttribute('aria-label','Subir arriba del todo');b.innerHTML='<svg viewBox="0 0 64 64" aria-hidden="true"><path class="tt-arrow" d="M32 7 57 34H42V56H22V34H7Z"/></svg>';
let sound;const tick=high=>{try{sound||=new AudioContext();const t=sound.currentTime,o=sound.createOscillator(),g=sound.createGain();o.type='square';o.frequency.value=high?1500:1050;g.gain.setValueAtTime(.05,t);g.gain.exponentialRampToValueAtTime(.0001,t+.03);o.connect(g).connect(sound.destination);o.start(t);o.stop(t+.035)}catch{}};
const look=()=>{if(!b.classList.contains('go'))b.hidden=scrollY<400||document.documentElement.scrollHeight-innerHeight-scrollY>innerHeight*.9};
b.addEventListener('click',()=>{if(b.classList.contains('go'))return;const from=scrollY,start=performance.now(),BEAT=550,RISE=Math.min(700+from/7,1900),FLIPS=from>2500?4:2;let n=0,up=false;b.classList.add('go');
 const top=()=>{if(up)return;up=true;scrollTo({top:0,behavior:'instant'});document.querySelector('header .brand')?.focus({preventScroll:true})},end=()=>{b.classList.remove('go','lit');look()};
 if(matchMedia('(prefers-reduced-motion:reduce)').matches){b.classList.add('lit');top();setTimeout(end,BEAT);return}
 const flip=()=>{if(n===FLIPS)return end();const on=n++%2===0;b.classList.toggle('lit',on);tick(on);setTimeout(flip,BEAT)};flip();
 const step=now=>{if(up)return;const p=Math.min((now-start)/RISE,1);if(p===1)return top();const e=p<.5?4*p**3:1-(-2*p+2)**3/2;scrollTo({top:from*(1-e),behavior:'instant'});requestAnimationFrame(step)};requestAnimationFrame(step);setTimeout(top,RISE+200)});
document.body.append(b);addEventListener('scroll',look,{passive:true});addEventListener('resize',look,{passive:true});look()})();

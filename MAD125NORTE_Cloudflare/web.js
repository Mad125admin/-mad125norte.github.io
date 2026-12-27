const button = document.querySelector('.menu-toggle');
const menu = document.getElementById('menu');
button.addEventListener('click', () => {
  const open = menu.classList.toggle('open');
  button.setAttribute('aria-expanded', String(open));
});
menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
  menu.classList.remove('open');
  button.setAttribute('aria-expanded', 'false');
}));
// Fecha de Madrid: no anunciamos como próximo un evento cuya fecha ya pasó.
const today = new Intl.DateTimeFormat('sv-SE', {timeZone:'Europe/Madrid',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
// Tema de Navidad: desde ahora hasta el 6 de enero de 2027, incluido. Después la web vuelve a su aspecto normal.
if(today<='2027-01-06'){
  document.documentElement.classList.add('navidad');
  const luces=document.createElement('div');luces.className='luces';luces.setAttribute('aria-hidden','true');document.querySelector('.header')?.append(luces);
  const copos=document.createElement('div');copos.className='copos';copos.setAttribute('aria-hidden','true');
  for(let n=0;n<60;n++){const c=document.createElement('i'),d=9+Math.random()*10;c.style.cssText='--x:'+Math.random()*100+'%;--t:'+(4+Math.random()*6).toFixed(1)+'px;--d:'+d.toFixed(1)+'s;--r:-'+(Math.random()*d).toFixed(1)+'s;--v:'+Math.round(Math.random()*90-45)+'px';copos.append(c)}
  document.querySelector('.hero')?.append(copos);
}
const events = [...document.querySelectorAll('.event[data-date]')];
events.forEach(event => {
  event.hidden = event.dataset.date < today;
});
const empty = document.querySelector('.event-empty');
if (empty) empty.hidden = events.some(event => !event.hidden);

// La solicitud se compone en el dispositivo: no se almacena ni se transmite.
const admissionForm = document.getElementById('admission-form');
if (admissionForm) {
  const message = document.getElementById('ad-message');
  const result = document.getElementById('admission-result');
  const status = document.getElementById('ad-status');
  const copy = document.getElementById('ad-copy');
  admissionForm.querySelector('button[type="submit"]').disabled = false;
  const questions = [
    ['ad-name','Nombre'], ['ad-age','Edad'], ['ad-zone','Zona'],
    ['ad-bike','Moto actual (marca, modelo y cilindrada)'],
    ['ad-time','Tiempo conduciendo'], ['ad-group','Experiencia en rutas en grupo'],
    ['ad-goal','Qué busco en la comunidad']
  ];
  admissionForm.addEventListener('submit', event => {
    event.preventDefault();
    for (const [id] of questions) {
      const field = document.getElementById(id);
      if (!field.value.trim()) { field.focus(); return; }
    }
    const answers = questions.map(([id,label]) => label + ': ' + document.getElementById(id).value.trim());
    message.value = ['¡Buenas! 🏍️✌️ Quiero unirme a MAD125NORTE. Os dejo mis respuestas:', '', ...answers, '', '¡Muchas gracias!'].join('\n');
    result.hidden = false;
    status.textContent = 'En el perfil @mad125norte, pulsa Mensaje, pega tu solicitud y envíala.';
    result.scrollIntoView({block:'nearest'});
    copy.focus({preventScroll:true});
  });
  admissionForm.addEventListener('input', () => { result.hidden = true; message.value=''; });
  copy.addEventListener('click', async () => {
    try {
      if (!navigator.clipboard) throw new Error('Portapapeles no disponible');
      await navigator.clipboard.writeText(message.value);
      status.textContent = 'Mensaje copiado. Abriendo el perfil de MAD125NORTE…';
      window.location.assign('https://www.tiktok.com/@mad125norte');
    } catch (error) {
      message.focus();
      message.select();
      status.textContent = 'No se pudo copiar automáticamente. Selecciona y copia el mensaje y pulsa Abrir perfil de TikTok.';
    }
  });
}


// Contenido editable desde el panel de administración.
(async()=>{
 const text=(tag,content='',cls='')=>{let e=document.createElement(tag);e.className=cls;e.textContent=content;return e};
 let data={};try{const r=await fetch('/api/gallery',{cache:'no-store'});if(r.ok)data=await r.json()}catch(e){console.warn('Actualizaciones no disponibles temporalmente');}
 const root=document.querySelector('#rutas .route-list');
 if(root&&Array.isArray(data.routes)){
 const cards=new Map([...root.querySelectorAll('[data-route-date]')].map(e=>[e.dataset.routeDate,e]));
 const years=new Map();for(const h of root.querySelectorAll('.route-year')){if(h.nextElementSibling?.classList.contains('history-grid'))years.set(h.textContent.trim(),h.nextElementSibling);}
 const archived=new Set(data.routes.filter(r=>r.hidden).map(r=>r.date));
 for(const r of data.routes){if(r.date>today||r.hidden){if(r.hidden){cards.get(r.date)?.remove();cards.delete(r.date)}continue;}let card=cards.get(r.date),body;
 if(!card){const year=r.date.slice(0,4);let grid=years.get(year);if(!grid){const h=text('h3',year,'route-year');grid=text('div','','route-grid history-grid');const insert=[...root.querySelectorAll('.route-year')].find(x=>x.textContent.trim()<year);root.insertBefore(h,insert||null);root.insertBefore(grid,insert||null);years.set(year,grid);}
 card=text('article','','route-card history-card');card.dataset.routeDate=r.date;body=text('div','','route-body');let time=text('time',new Date(r.date+'T12:00:00').toLocaleDateString('es-ES',{day:'numeric',month:'short',year:'numeric'}),'route-meta');time.dateTime=r.date;body.append(time,text('h3',r.title),text('p',r.summary,'route-itinerary'));card.append(body);const insertion=[...grid.querySelectorAll('[data-route-date]')].find(e=>e.dataset.routeDate<r.date);grid.insertBefore(card,insertion||null);cards.set(r.date,card);
 }else if(r.published){body=card.querySelector('.route-body');body.querySelector('h3').textContent=r.title;body.querySelector('.route-itinerary').textContent=r.summary;}
 }
 function imageLink(url,alt,caption){const a=text('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';const img=text('img');img.src=url;img.alt=alt||'Foto de la ruta aportada por la comunidad';img.loading='lazy';img.decoding='async';a.append(img);if(caption)a.append(text('span',caption,'photo-caption'));return a;}
 const editedGalleries=new Set();
 for(const p of data.legacy||[]){const old=[...root.querySelectorAll('.route-gallery a')].find(a=>new URL(a.href).pathname===p.path);if(old){editedGalleries.add(old.parentElement);old.remove()}if(p.hidden||archived.has(p.route_date))continue;const card=cards.get(p.route_date);if(!card)continue;const body=card.querySelector('.route-body');let gallery=body.querySelector('.route-gallery');if(!gallery){gallery=text('div','','route-gallery');gallery.setAttribute('aria-label','Fotografías de la ruta');body.append(gallery,text('p','','gallery-caption'))}gallery.append(imageLink(p.path+(p.replaced?'?edit=1':''),p.alt,p.caption));editedGalleries.add(gallery)}
 for(const g of editedGalleries){const next=g.nextElementSibling;if(!g.children.length){g.remove();if(next?.classList.contains('gallery-caption'))next.remove();continue;}if(next?.classList.contains('gallery-caption'))next.textContent=g.children.length+' fotografías · Pulsa para ampliarlas.';}
 const groups=new Map();for(const p of data.photos||[]){if(!groups.has(p.route_date))groups.set(p.route_date,[]);groups.get(p.route_date).push(p);}
 for(const [date,photos] of groups){const card=cards.get(date);if(!card)continue;const body=card.querySelector('.route-body'),gallery=text('div','','route-gallery');gallery.setAttribute('aria-label','Fotografías aportadas por los miembros');for(const p of photos){if(!/^[a-f0-9]{32}$/.test(p.id))continue;gallery.append(imageLink('/api/photo/'+p.id,p.alt,p.caption))}body.append(gallery,text('p',photos.length+' fotos aportadas por la comunidad · Pulsa para ampliar.','gallery-caption'))}
 for(const [year,grid] of years)if(!grid.querySelector('[data-route-date]')){grid.previousElementSibling?.remove();grid.remove()}
 }
 function routeMap(r){const q=[...r.stops,r.finish].map(x=>x+', España');return q[0]===q[1]&&q.length===2?'https://www.google.com/maps/search/?'+new URLSearchParams({api:'1',query:q[0]}):'https://www.google.com/maps/dir/?'+new URLSearchParams({api:'1',origin:q[0],destination:q.at(-1),...(q.length>2?{waypoints:q.slice(1,-1).join('|')}:{}),travelmode:'driving'})}
 const levels={facil:'Fácil',medio:'Media',experiencia:'Con experiencia'};
 const duration=m=>{const h=Math.floor(m/60),r=m%60;return (h?h+' h':'')+(h&&r?' ':'')+(r?r+' min':'')};
 function routeDetails(r){const box=text('div','','ride');const facts=text('ul','','ride-facts');for(const [k,v] of [['Distancia',r.km+' km aprox.'],['Duración',duration(r.minutes)+' aprox.'],['Dificultad',levels[r.level]||r.level]]){const li=text('li');li.append(text('span',k),text('strong',v));facts.append(li)}
 const stops=text('ol','','ride-stops');for(const s of r.stops)stops.append(text('li',s));const last=text('li','','ride-finish');last.append(text('span','Final: '),text('strong',r.finish));stops.append(last);
 const mapLink=text('a','Ver recorrido en el mapa ↗','text-link');mapLink.href=routeMap(r);mapLink.target='_blank';mapLink.rel='noopener noreferrer';
 const note=text('p','La hora y el punto de salida se dan en el grupo de WhatsApp. ','ride-note'),join=text('a','¿Aún no estás? Únete');join.href='#unete';note.append(join);
 box.append(facts,text('h4','Recorrido y puntos de interés'),stops,mapLink,note);return box}
 // Carteles de las próximas salidas: fecha → imagen y descripción.
 const posters={'2027-01-16':['/assets/salidas/2027-01-16.webp','Cartel de la Ruta Oeste, sábado 16 de enero: motos por la sierra junto a una gran antena. 112 km y 4 h 50 con paradas.']};
 const poster=date=>{const p=posters[date];if(!p)return [];const img=text('img','','event-poster');img.src=p[0];img.alt=p[1];img.width=1600;img.height=1000;return [img]};
 const eventRoot=document.getElementById('eventos');
 if(eventRoot&&Array.isArray(data.events)){for(const e of data.events){if(e.date<today)continue;eventRoot.querySelector('.event[data-fija][data-date="'+e.date+'"]')?.remove();const article=text('article','','event');article.dataset.date=e.date;const d=new Date(e.date+'T12:00:00'),date=text('div','','date');date.append(text('span',d.toLocaleDateString('es-ES',{month:'short'}).toUpperCase()),text('strong',String(d.getDate())),text('span',String(d.getFullYear())));const body=text('div');body.append(text('p',e.route?'PRÓXIMA RUTA':'PRÓXIMO EVENTO','eyebrow'),text('h3',e.title),text('p',e.details));if(e.route){article.classList.add('event-ride');body.append(...poster(e.date),routeDetails(e.route));article.append(date,body);eventRoot.insertBefore(article,empty);continue}const link=text('a','Consultar información y confirmar asistencia ↗','text-link');link.href='https://www.tiktok.com/@mad125norte';link.target='_blank';link.rel='noopener noreferrer';body.append(link);article.append(date,body);eventRoot.insertBefore(article,empty)}}
 const holidayNotice=document.getElementById('holiday-notice'),holidayBanner=document.getElementById('holiday-banner');
 const n=data.notice||{enabled:1,start:'2026-12-18',end:'2027-01-15',updated:'holiday-2026'};
 const inRange=n.enabled&&today>=n.start&&today<=n.end;
 if(empty){empty.hidden=[...document.querySelectorAll('.event[data-date]')].some(e=>!e.hidden);if(!empty.hidden&&inRange){if(!data.notice)empty.textContent='Actividad en pausa por Navidad hasta el 15 de enero de 2027. ¡Felices fiestas!';else empty.textContent=n.title+' · Consulta el comunicado en el banner.';}}
 if(holidayNotice&&holidayBanner&&inRange&&typeof holidayNotice.showModal==='function'){
 if(data.notice){holidayBanner.querySelector('.holiday-banner-label').textContent=n.banner;document.getElementById('holiday-title').textContent=n.title;const dates=holidayNotice.querySelectorAll('.holiday-dates time');for(const [i,d] of [n.start,n.end].entries()){dates[i].dateTime=d;dates[i].textContent=new Date(d+'T12:00:00').toLocaleDateString('es-ES',{day:'numeric',month:'long',year:'numeric'})}const body=document.getElementById('holiday-text');body.replaceChildren(...n.body.split(/\n+/).filter(Boolean).map(p=>text('p',p)))}
 const key='mad125norte-notice-'+n.updated;let dismissed=false;try{dismissed=sessionStorage.getItem(key)==='1'||(!data.notice&&sessionStorage.getItem('mad125norte-holiday-2026-dismissed')==='1')}catch(e){}
 holidayNotice.querySelectorAll('[data-holiday-close]').forEach(c=>c.addEventListener('click',()=>holidayNotice.close()));holidayNotice.addEventListener('close',()=>{try{sessionStorage.setItem(key,'1')}catch(e){}});
 holidayBanner.hidden=false;document.documentElement.classList.add('holiday-active');holidayBanner.addEventListener('click',()=>{if(!holidayNotice.open)holidayNotice.showModal()});if(!dismissed)holidayNotice.showModal();
 }
 for(const e of document.querySelectorAll('.event[data-date]')){if(e.hidden)continue;const d=Math.round((Date.parse(e.dataset.date)-Date.parse(today))/864e5),box=e.querySelector('.eyebrow');if(box&&!box.querySelector('.days-left'))box.append(text('span',d===0?'¡Es hoy!':d===1?'¡Es mañana!':'Faltan '+d+' días','days-left'))}
 // La próxima salida, lo primero de la portada. Sin salidas, la portada no cambia.
 const nextEvent=[...document.querySelectorAll('.event[data-date]')].filter(e=>!e.hidden).sort((a,b)=>a.dataset.date.localeCompare(b.dataset.date))[0],heroInner=document.querySelector('.hero-inner');
 if(nextEvent&&heroInner){const a=text('a','','hero-next'),info=text('div','','hero-next-info'),label=nextEvent.querySelector('.eyebrow').cloneNode(true),day=new Date(nextEvent.dataset.date+'T12:00:00').toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'});a.href='#eventos';label.className='hero-next-label';info.append(label,text('strong',nextEvent.querySelector('h3').textContent),text('span',day[0].toUpperCase()+day.slice(1)),text('span','Ver la salida ↓','hero-next-go'));const pic=poster(nextEvent.dataset.date);for(const i of pic)i.alt='';a.append(...pic,info);heroInner.prepend(a);heroInner.classList.add('has-next')}
 document.dispatchEvent(new Event('rutas-listas'));
})();

// Mapa de rutas. Los puntos salen del texto de cada ruta: si nombra un lugar de esta lista, aparece en el mapa.
(()=>{
 const box=document.getElementById('mapa'),list=document.querySelector('#rutas .route-list');if(!box||!list)return;
 // nombre visible, texto que se busca, latitud, longitud, lado de la etiqueta y ajuste vertical
 const PLACES=[['El Atazar','atazar',40.909,-3.472,'l',-6],['Pontón de la Oliva','ponton de la oliva',40.883,-3.441,'l',24],['Canencia','canencia',40.872,-3.764,'l',-4],['Miraflores','miraflores',40.811,-3.769,'r',8],['La Morcuera','morcuera',40.828,-3.833,'l',0],['Rascafría','rascafria',40.904,-3.879,'l',0],['Pto. de Navacerrada','puerto de navacerrada',40.785,-4.005,'l',0],['Navacerrada','navacerrada',40.72,-4.01,'l',0],['La Pedriza','pedriza',40.745,-3.88,'r',6],['Manzanares el Real','manzanares el real',40.727,-3.861,'r',20],['Cotos','cotos',40.823,-3.961,'l',0],['Cercedilla','cercedilla',40.741,-4.056,'l',0],['Guadarrama','guadarrama',40.672,-4.09,'l',0],['El Escorial','escorial',40.583,-4.129,'l',0],['Cruz Verde','cruz verde',40.561,-4.199,'r',16],['Robledo de Chavela','robledo de chavela',40.5,-4.238,'r',34],['Zarzalejo','zarzalejo',40.545,-4.181,'r',10],['Valdemorillo','valdemorillo',40.503,-4.067,'r',16],['Valmayor','valmayor',40.53,-4.05,'r',0],['Galapagar','galapagar',40.578,-4.003,'l',-14],['Torrelodones','torrelodones',40.577,-3.929,'r',8],['Hoyo de Manzanares','hoyo de manzanares',40.619,-3.906,'r',0],['Buitrago','buitrago',40.998,-3.635,'l',0],['Lozoya','lozoya',40.95,-3.791,'l',0],['Patones','patones',40.87,-3.486,'l',8],['Torrelaguna','torrelaguna',40.828,-3.538,'l',10],['La Cabrera','la cabrera',40.866,-3.616,'l',0],['Soto del Real','soto del real',40.753,-3.784,'r',0]];
 const NS='http://www.w3.org/2000/svg',s=(t,a={},...k)=>{const e=document.createElementNS(NS,t);for(const n in a)e.setAttribute(n,a[n]);e.append(...k);return e};
 const X=lon=>Math.round((lon+4.32)/.94*700),Y=lat=>Math.round((41.03-lat)/.63*619),plain=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 function find(text){let t=plain(text);const hits=[];for(const p of [...PLACES].sort((a,b)=>b[1].length-a[1].length)){const i=t.indexOf(p[1]);if(i<0)continue;hits.push([i,p]);t=t.replaceAll(p[1],'·'.repeat(p[1].length))}return hits.sort((a,b)=>a[0]-b[0]).map(h=>h[1])}
 const cards=()=>[...list.querySelectorAll('[data-route-date]')];
 const stops=c=>{const a=find(c.querySelector('.route-itinerary')?.textContent||'');return a.length?a:find(c.querySelector('h3').textContent)};
 const ridge='M20 520C110 430 150 330 215 275S300 170 330 130 420 60 520-20';
 const svg=s('svg',{viewBox:'0 0 700 619',role:'group','aria-label':'Mapa de los lugares de nuestras rutas'},s('rect',{width:700,height:619,class:'map-land'}),...[210,150,95,45].map((w,i)=>s('path',{d:ridge,class:'map-hill h'+(i+1),'stroke-width':w})),...[[633,108,34,9,-28],[352,312,22,8,10],[208,486,13,7,-50],[238,309,9,6,0]].map(([x,y,a,b,r])=>s('ellipse',{cx:x,cy:y,rx:a,ry:b,transform:`rotate(${r} ${x} ${y})`,class:'map-water'})),s('text',{x:530,y:590,class:'map-region'},'Madrid ↓'),s('text',{x:92,y:236,class:'map-region',transform:'rotate(-48 92 236)'},'Sierra de Guadarrama'));
 const line=s('path',{class:'map-line',pathLength:100}),pins=s('g');svg.append(line,pins);box.querySelector('.map-canvas').append(svg);
 let active=null,byPlace=new Map();
 function show(card){if(!card||card===active)return;active?.classList.remove('is-active');active=card;card.classList.add('is-active');const p=stops(card),xy=p.map(q=>[X(q[3]),Y(q[2])]);
  let d='';xy.forEach(([x,y],i)=>{if(!i){d='M'+x+' '+y;return}const [a,b]=xy[i-1],k=i%2?.14:-.14;d+=`Q${Math.round((a+x)/2+(y-b)*k)} ${Math.round((b+y)/2-(x-a)*k)} ${x} ${y}`});line.setAttribute('d',d);line.style.animation='none';line.getBoundingClientRect();line.style.animation='';
  for(const g of pins.children)g.classList.toggle('on',p.some(q=>q[0]===g.dataset.place));
  document.getElementById('mapa-ruta').textContent=card.querySelector('h3').textContent+(p.length?'':' · sin puntos en el mapa')}
 const go=card=>{card.scrollIntoView({block:'start'});show(card)};
 function draw(){byPlace=new Map();for(const c of cards())for(const p of stops(c)){if(!byPlace.has(p))byPlace.set(p,[]);byPlace.get(p).push(c)}pins.replaceChildren();
  for(const [p,cs] of byPlace){const x=X(p[3]),y=Y(p[2]),left=p[4]==='l',label=p[0]+', '+cs.length+(cs.length===1?' ruta':' rutas'),g=s('g',{class:'map-pin',tabindex:0,role:'button','aria-label':label});g.dataset.place=p[0];g.append(s('title',{},label),s('circle',{cx:x,cy:y,r:26,class:'map-hit'}),s('circle',{cx:x,cy:y,r:9,class:'map-dot'}),s('text',{x:x+(left?-17:17),y:y+5+p[5],'text-anchor':left?'end':'start'},p[0]));
   const next=()=>{const i=cs.indexOf(active);go(cs[(i+1)%cs.length])};g.addEventListener('click',next);g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();next()}});pins.append(g)}
  stats([[cards().length,'salidas'],[byPlace.size,'lugares'],[list.querySelectorAll('.route-gallery:not(.route-poster) img').length,'fotos']]);box.hidden=!byPlace.size;active?.classList.remove('is-active');active=null;show(cards()[0])}
 // Cifras sacadas de las propias rutas; suben al aparecer en pantalla.
 let numbers=[],counted=false;const holder=document.getElementById('route-stats'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
 function stats(all){numbers=all.filter(x=>x[0]);holder.replaceChildren(...numbers.map(([n,t])=>{const li=document.createElement('li'),b=document.createElement('strong');b.textContent=n;li.append(b,t);return li}));holder.hidden=!numbers.length}
 if(!calm)new IntersectionObserver((seen,o)=>{if(!seen.some(x=>x.isIntersecting)||counted)return;counted=true;o.disconnect();const t0=performance.now();(function step(t){const k=Math.min(1,Math.max(0,(t-t0)/900));[...holder.children].forEach((li,i)=>{li.firstChild.textContent=Math.round(numbers[i][0]*(1-(1-k)**3))});if(k<1)requestAnimationFrame(step)})(t0)}).observe(holder);
 draw();document.addEventListener('rutas-listas',draw);
 let queued=false;addEventListener('scroll',()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;const r=list.getBoundingClientRect(),y=innerHeight*.4;if(r.top>innerHeight||r.bottom<0)return;const c=cards();show(c.findLast(x=>x.getBoundingClientRect().top<=y)||c[0])})},{passive:true});
})();

// La solicitud, pregunta a pregunta. Sin JavaScript se ve el formulario entero.
(()=>{
 const form=document.getElementById('admission-form');if(!form)return;
 const fields=[...form.querySelectorAll('.admission-fields label')],submit=form.querySelector('[type=submit]'),make=(t,c,x='')=>{const e=document.createElement(t);e.className=c;e.textContent=x;return e};
 const top=make('div','quiz-top'),count=make('p','quiz-count'),bar=make('div','quiz-bar'),fill=make('span',''),nav=make('div','quiz-nav'),back=make('button','button secondary','Atrás'),next=make('button','button','Siguiente');back.type=next.type='button';bar.setAttribute('aria-hidden','true');count.setAttribute('aria-live','polite');bar.append(fill);top.append(count,bar);nav.append(back,next,submit);form.prepend(top);form.append(nav);form.classList.add('quiz');
 let at=0;const field=i=>fields[i].querySelector('input,select,textarea');
 function go(i,focus=true){at=i;fields.forEach((f,n)=>f.hidden=n!==i);count.textContent='Pregunta '+(i+1)+' de '+fields.length;fill.style.width=(i+1)/fields.length*100+'%';back.hidden=!i;next.hidden=i===fields.length-1;submit.hidden=!next.hidden;if(focus)field(i).focus({preventScroll:true})}
 function forward(){const f=field(at);if(f.tagName!=='SELECT'&&!f.value.trim())f.value='';if(f.reportValidity()&&at<fields.length-1)go(at+1)}
 next.addEventListener('click',forward);back.addEventListener('click',()=>go(at-1));
 form.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('input,select')){e.preventDefault();forward()}});go(0,false);
})();
// Cómo es una salida: la moto avanza al bajar por la página y enciende cada número.
// Sin JavaScript o con «reducir movimiento», se ve la lista normal con los cinco pasos.
(()=>{
 const section=document.getElementById('salida'),steps=section?.querySelector('.ride-steps');if(!steps||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
 const NS='http://www.w3.org/2000/svg',s=(t,a={},...k)=>{const e=document.createElementNS(NS,t);for(const n in a)e.setAttribute(n,a[n]);e.append(...k);return e},div=c=>{const e=document.createElement('div');e.className=c;return e};
 const items=[...steps.children],last=items.length-1,track=div('ride-track'),stage=div('ride-stage'),scene=div('ride-scene'),small=matchMedia('(max-width:800px)');
 section.querySelector('.wrap').prepend(track);track.append(stage);stage.append(section.querySelector('.section-heading'),scene,steps);section.classList.add('ride-live');
 let START=.07,END=.93;const at=i=>START+(END-START)*i/last;let road,done,bike,wheels,signs,len=0,pos=0,shown=-1,frame=0;
 function moto(){const wheel=x=>s('g',{class:'wheel',transform:'translate('+x+' -15)'},s('g',{},s('circle',{r:13,class:'tyre'}),s('path',{d:'M-10 0H10M0-10V10M-7-7 7 7M-7 7 7-7',class:'spokes'})));const a=wheel(-31),b=wheel(31);wheels=[a.firstChild,b.firstChild];
  return s('g',{class:'moto'},a,b,s('path',{d:'M-31-15-8-19 6-17M31-15 20-46M-31-15-20-32',class:'frame'}),s('path',{d:'M-14-12H8L14-30H-12Z',class:'engine'}),s('path',{d:'M-40-39-14-37-2-32 20-34 22-46 6-50-6-41-24-43-41-46Z',class:'bodywork'}),s('path',{d:'M20-46 16-55 9-57',class:'frame'}),s('circle',{cx:25,cy:-43,r:4.5,class:'lamp'}),s('path',{d:'M-14-42-18-66-6-74 4-66 11-55M-14-42 2-37-4-20',class:'rider'}),s('circle',{cx:-1,cy:-83,r:10.5,class:'helmet'}),s('path',{d:'M2-87H10V-81H3Z',class:'visor'}))}
 function build(){const m=small.matches;START=m?.15:.07;END=m?.84:.93;const W=m?360:1120,H=m?250:330,d=m?'M-30 205C40 205 60 150 120 160S190 215 245 185 310 130 400 150':'M-60 270C90 270 150 190 290 205S480 285 620 255 800 165 930 190 1080 250 1200 235';
  road=s('path',{d,class:'road-base'});done=s('path',{d,class:'road-done'});bike=moto();const hills=s('path',{d:m?'M-300 150-200 90-90 160 0 170 50 120 95 145 160 80 225 135 280 95 360 150 460 90 660 160V250H-300Z':'M-1200 200-960 90-760 180-560 80-330 190-160 120 0 200 120 130 230 175 390 60 540 160 660 95 800 165 930 75 1120 190 1300 100 1500 185 1720 85 2000 190 2400 110V330H-1200Z',class:'road-hills'});
  const svg=s('svg',{viewBox:'0 0 '+W+' '+H,'aria-hidden':'true'},hills,s('path',{d:m?'M-300 205H-30M400 150H700':'M-1200 270H-60M1200 235C1320 220 1500 235 2400 235',class:'road-base'}),road,s('path',{d,class:'road-line'}),done);len=road.getTotalLength();done.style.strokeDasharray=len;
  signs=items.map((li,i)=>{const p=road.getPointAtLength(len*at(i)),g=s('g',{class:'sign',transform:'translate('+p.x+' '+p.y+')'},s('g',{},s('path',{d:'M0-4V'+(m?-92:-118),class:'pole'}),s('circle',{cy:m?-108:-140,r:m?18:25}),s('text',{y:m?-101:-130,'text-anchor':'middle'},String(i+1))));g.addEventListener('click',()=>{const r=track.getBoundingClientRect();scrollTo({top:scrollY+r.top-top()+(r.height-stage.offsetHeight)*i/last,behavior:'smooth'})});return g});
  const holder=s('g');holder.append(bike);svg.append(...signs,holder);bike=holder;scene.replaceChildren(svg);shown=-1;place()}
 const top=()=>parseFloat(getComputedStyle(stage).top)||0;
 const target=()=>{const r=track.getBoundingClientRect(),room=r.height-stage.offsetHeight;return room>0?Math.min(1,Math.max(0,(top()-r.top)/room)):0};
 function place(){const l=len*(START+(END-START)*pos),p=road.getPointAtLength(l),q=road.getPointAtLength(l+3),k=small.matches?.72:1.15;bike.setAttribute('transform','translate('+p.x+' '+p.y+') rotate('+Math.atan2(q.y-p.y,q.x-p.x)*180/Math.PI+') scale('+k+')');done.style.strokeDashoffset=len-l;for(const w of wheels)w.setAttribute('transform','rotate('+l*2.6+')');
  const now=Math.min(last,Math.floor(pos*last+.1));if(now!==shown){shown=now;signs.forEach((g,i)=>{g.classList.toggle('lit',i<=now);g.classList.toggle('now',i===now)});items.forEach((li,i)=>{li.classList.toggle('now',i===now);li.classList.toggle('past',i<now)})}}
 function tick(){const d=target()-pos;if(Math.abs(d)<.0008){pos+=d;place();frame=0;scene.classList.remove('moving');return}pos+=d*.14;place();frame=requestAnimationFrame(tick)}
 function wake(){if(frame)return;scene.classList.add('moving');frame=requestAnimationFrame(tick)}
 build();pos=target();place();addEventListener('scroll',wake,{passive:true});addEventListener('resize',wake);small.addEventListener('change',build);
})();

// Visor de fotos: se pasa de una a otra sin salir de la página. Sin JavaScript, cada foto abre en una pestaña.
(()=>{
 const root=document.getElementById('rutas');if(!root||!('showModal' in HTMLDialogElement.prototype))return;
 const make=(t,x='',label='')=>{const e=document.createElement(t);e.textContent=x;if(label)e.setAttribute('aria-label',label);if(t==='button')e.type='button';return e};
 const box=make('dialog','','Fotos de la ruta'),img=make('img'),bar=make('div'),prev=make('button','←','Foto anterior'),note=make('p'),next=make('button','→','Foto siguiente'),close=make('button','×','Cerrar');box.className='photo-view';bar.className='photo-view-bar';note.setAttribute('aria-live','polite');bar.append(prev,note,next,close);box.append(img,bar);document.body.append(box);
 let all=[],at=0,from=null,x0=null;
 function show(i){at=(i+all.length)%all.length;const a=all[at],pic=a.querySelector('img');img.src=a.href;img.alt=pic.alt;note.textContent=(at+1)+' de '+all.length+' · '+(a.querySelector('.photo-caption')?.textContent||pic.alt);prev.hidden=next.hidden=all.length<2}
 root.addEventListener('click',e=>{const a=e.target.closest('.route-gallery a');if(!a||e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();from=a;all=[...a.parentElement.querySelectorAll('a')];show(all.indexOf(a));box.showModal();close.focus()});
 prev.onclick=()=>show(at-1);next.onclick=()=>show(at+1);close.onclick=()=>box.close();box.addEventListener('click',e=>{if(e.target===box)box.close()});box.addEventListener('close',()=>{img.removeAttribute('src');from?.focus({preventScroll:true})});
 box.addEventListener('keydown',e=>{if(all.length<2)return;if(e.key==='ArrowLeft')show(at-1);if(e.key==='ArrowRight')show(at+1)});
 img.addEventListener('touchstart',e=>{x0=e.touches.length===1?e.touches[0].clientX:null},{passive:true});img.addEventListener('touchend',e=>{if(x0===null||all.length<2)return;const d=e.changedTouches[0].clientX-x0;if(Math.abs(d)>50)show(at+(d<0?1:-1));x0=null});
})();

// Pruébate el carné: usa el mismo dibujo que el carné de verdad y todo ocurre en este dispositivo.
(()=>{
 const section=document.getElementById('tu-carne'),stage=document.getElementById('try-stage'),name=document.getElementById('try-name');if(!section)return;section.hidden=false;
 const make=(t,c='',x='')=>{const e=document.createElement(t);e.className=c;e.textContent=x;return e};
 const state={kind:'z125',color:'#5cc22c',look:'chico'},sets={kind:[['z125','Z125'],['naked','Naked'],['deportiva','Deportiva'],['trail','Trail'],['custom','Custom'],['scooter','Scooter'],['clasica','Clásica']],color:[['#5cc22c','Verde'],['#2467d6','Azul'],['#e0303a','Rojo'],['#f47b20','Naranja'],['#e9edf0','Blanco']],look:[['chico','Chico'],['chica','Chica']]};
 let draw=null,main,who,title,bikeName,tier,plate;
 for(const box of section.querySelectorAll('[data-chips]')){const key=box.dataset.chips;for(const [value,label] of sets[key]){const l=make('label'),i=make('input'),t=make('span');i.type='radio';i.name='try-'+key;i.value=value;i.checked=state[key]===value;if(key==='color'){const dot=make('i');dot.style.background=value;t.append(dot)}t.append(label);l.append(i,t);i.addEventListener('change',()=>{state[key]=value;paint(key!=='color')});box.append(l)}}
 function build(){const card=make('div','mc-card fee-ok'),top=make('div','mc-card-top'),logo=make('img'),brand=make('span','','MAD125NORTE'),fee=make('p','mc-fee ok');logo.src='assets/logo.webp';logo.alt='';tier=make('strong','mc-tier');top.append(logo,brand,tier);main=make('div','mc-card-main');who=make('div','mc-who');title=make('h3');bikeName=make('p');who.append(title,bikeName);const box=make('div','mc-plate');plate=make('small');box.append(plate,make('strong','','125'));main.append(who,box);fee.append(make('strong','','Carné de ejemplo'));card.append(top,main,fee);stage.append(card)}
 function paint(scene=true){if(!draw)return;const chica=state.look==='chica';title.textContent=name.value.trim()||'Tu nombre';who.classList.toggle('long',title.textContent.length>13);bikeName.textContent=sets.kind.find(x=>x[0]===state.kind)[1];tier.textContent=chica?'Socia':'Socio';plate.textContent=(chica?'Socia':'Socio')+' nº';main.style.setProperty('--bike',state.color);
  if(scene){main.querySelector('svg')?.remove();const z=state.kind==='z125';main.insertAdjacentHTML('afterbegin',draw({kind:z?'naked':state.kind,model:z?'Z125':'',look:state.look,signs:routes()}))}}
 // Las tres últimas rutas de la página, de la más antigua a la más nueva.
 const routes=()=>[...document.querySelectorAll('#rutas [data-route-date]')].slice(0,3).reverse().map(c=>({title:c.querySelector('h3').textContent,date:new Date(c.dataset.routeDate+'T12:00:00').toLocaleDateString('es-ES',{day:'numeric',month:'short',year:'numeric'})}));
 name.addEventListener('input',()=>paint(false));document.getElementById('try-form').addEventListener('submit',e=>e.preventDefault());
 new IntersectionObserver((seen,o)=>{if(!seen.some(x=>x.isIntersecting))return;o.disconnect();import('/carne-dibujo.mjs').then(m=>{draw=m.cardScene;build();paint()}).catch(()=>{section.hidden=true})},{rootMargin:'500px'}).observe(section);
})();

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
 const root=document.querySelector('#rutas .wrap');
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
 const eventRoot=document.getElementById('eventos');
 if(eventRoot&&Array.isArray(data.events)){for(const e of data.events){if(e.date<today)continue;const article=text('article','','event');article.dataset.date=e.date;const d=new Date(e.date+'T12:00:00'),date=text('div','','date');date.append(text('span',d.toLocaleDateString('es-ES',{month:'short'}).toUpperCase()),text('strong',String(d.getDate())),text('span',String(d.getFullYear())));const body=text('div');body.append(text('p',e.route?'PRÓXIMA RUTA':'PRÓXIMO EVENTO','eyebrow'),text('h3',e.title),text('p',e.details));if(e.route){article.classList.add('event-ride');body.append(routeDetails(e.route));article.append(date,body);eventRoot.insertBefore(article,empty);continue}const link=text('a','Consultar información y confirmar asistencia ↗','text-link');link.href='https://www.tiktok.com/@mad125norte';link.target='_blank';link.rel='noopener noreferrer';body.append(link);article.append(date,body);eventRoot.insertBefore(article,empty)}}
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
})();
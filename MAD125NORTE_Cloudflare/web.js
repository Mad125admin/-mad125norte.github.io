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

// Comunicado de Navidad: fechas inclusivas según la zona horaria de Madrid.
const holidayNotice = document.getElementById('holiday-notice');
if (holidayNotice && today >= '2026-12-18' && today <= '2027-01-15') {
  if (empty && !events.some(event => !event.hidden)) {
    empty.textContent = 'Actividad en pausa por Navidad hasta el 15 de enero de 2027. ¡Felices fiestas!';
  }
  const key = 'mad125norte-holiday-2026-dismissed';
  let dismissed = false;
  try { dismissed = sessionStorage.getItem(key) === '1'; } catch (error) {}
  holidayNotice.querySelectorAll('[data-holiday-close]').forEach(control => {
    control.addEventListener('click', () => holidayNotice.close());
  });
  holidayNotice.addEventListener('close', () => {
    try { sessionStorage.setItem(key, '1'); } catch (error) {}
  });
  const holidayBanner = document.getElementById('holiday-banner');
  if (holidayBanner && typeof holidayNotice.showModal === 'function') {
    holidayBanner.hidden = false;
    document.documentElement.classList.add('holiday-active');
    holidayBanner.addEventListener('click', () => {
      if (!holidayNotice.open) holidayNotice.showModal();
    });
  }
  if (!dismissed && typeof holidayNotice.showModal === 'function') holidayNotice.showModal();
}


// Fotografías aportadas por miembros: solo devuelve datos públicos y fotos aprobadas.
(async()=>{
 const root=document.querySelector('#rutas .wrap');if(!root)return;
 try{const response=await fetch('/api/gallery');if(!response.ok)return;const data=await response.json();
 const cards=new Map([...root.querySelectorAll('[data-route-date]')].map(e=>[e.dataset.routeDate,e]));
 const years=new Map();for(const h of root.querySelectorAll('.route-year')){if(h.nextElementSibling?.classList.contains('history-grid'))years.set(h.textContent.trim(),h.nextElementSibling);}
 const text=(tag,content,cls)=>{let e=document.createElement(tag);e.className=cls||'';e.textContent=content;return e;};
 for(const r of data.routes){if(r.date>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Madrid',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()))continue;
 let card=cards.get(r.date),body;
 if(!card){const year=r.date.slice(0,4);let grid=years.get(year);if(!grid){const h=text('h3',year,'route-year');grid=text('div','','route-grid history-grid');const insert=[...root.querySelectorAll('.route-year')].find(x=>x.textContent.trim()<year);root.insertBefore(h,insert||null);root.insertBefore(grid,insert||null);years.set(year,grid);}
 card=text('article','','route-card history-card');card.dataset.routeDate=r.date;body=text('div','','route-body');let time=text('time',new Date(r.date+'T12:00:00').toLocaleDateString('es-ES',{day:'numeric',month:'short',year:'numeric'}),'route-meta');time.dateTime=r.date;body.append(time,text('h3',r.title),text('p',r.summary,'route-itinerary'));card.append(body);
 const insertion=[...grid.querySelectorAll('[data-route-date]')].find(e=>e.dataset.routeDate<r.date);grid.insertBefore(card,insertion||null);cards.set(r.date,card);
 }else if(r.published){body=card.querySelector('.route-body');body.querySelector('h3').textContent=r.title;if(r.summary)body.querySelector('.route-itinerary').textContent=r.summary;}
 }
 const groups=new Map();for(const photo of data.photos){if(!groups.has(photo.route_date))groups.set(photo.route_date,[]);groups.get(photo.route_date).push(photo);}
 for(const [date,photos] of groups){const card=cards.get(date);if(!card)continue;const body=card.querySelector('.route-body');const gallery=text('div','','route-gallery');gallery.setAttribute('aria-label','Fotografías aportadas por los miembros');
 for(const photo of photos){if(!/^[a-f0-9]{32}$/.test(photo.id))continue;const a=document.createElement('a');a.href='/api/photo/'+photo.id;a.target='_blank';a.rel='noopener noreferrer';const img=document.createElement('img');img.src=a.href;img.alt='Foto de la ruta aportada por la comunidad';img.loading='lazy';img.decoding='async';a.append(img);gallery.append(a);}
 body.append(gallery,text('p',photos.length+' fotos aportadas por la comunidad · Pulsa para ampliar.','gallery-caption'));
 }
 }catch(e){console.warn('Galerías de miembros no disponibles temporalmente');}
})();

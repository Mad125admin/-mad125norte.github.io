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

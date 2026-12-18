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
const event = document.querySelector('.event[data-date]');
if (event && event.dataset.date < today) {
  event.hidden = true;
  event.style.display='none';
  document.querySelector('.event-empty').hidden = false;
}

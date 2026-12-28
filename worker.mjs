import {KINDS,LOOKS,guessKind,bikeColor,bikeThumb,cardScene} from "./MAD125NORTE_Cloudflare/carne-dibujo.mjs";
const MAX_BYTES=600000,MAX_TOTAL=500,MAX_ROUTE=80;
const encoder=new TextEncoder();
const LEGACY_ROUTES=[{"date":"2026-08-23","title":"El Atazar, Canencia y Miraflores","summary":"Presa de El Atazar · Puerto de Canencia · Aperitivo en Miraflores de la Sierra."},{"date":"2026-08-09","title":"La Morcuera, Navacerrada y La Pedriza","summary":"Puerto de la Morcuera · Presa de Navacerrada · Final previsto en Torreznos La Pedriza."},{"date":"2026-07-18","title":"Cruz Verde y mirador de Ángel Nieto","summary":"Cruz Verde · Mirador de Ángel Nieto."},{"date":"2026-06-21","title":"La Morcuera y Rascafría","summary":"Puerto de la Morcuera → Rascafría."},{"date":"2026-05-23","title":"El Atazar y Pontón de la Oliva","summary":"Presa de El Atazar → Pontón de la Oliva. Salida de tarde."},{"date":"2026-05-17","title":"Robledo de Chavela","summary":"Robledo de Chavela."},{"date":"2026-05-01","title":"Cruz Verde","summary":"Itinerario previsto (76 km aprox.): Puente del Grajal → Hoyo de Manzanares → Presa de Valmayor → Valdemorillo."},{"date":"2026-04-26","title":"Puerto de la Morcuera","summary":"Salida al Puerto de la Morcuera. Compartimos una jornada de montaña, motos y compañía, con paradas para disfrutar de las vistas y recordar la ruta."}];
const LEGACY_PHOTOS=[{"id":"old-01","date":"2026-08-23","path":"/assets/rutas/fecha-pendiente/foto-01.webp","alt":"Motos aparcadas en la carretera de montaña"},{"id":"old-02","date":"2026-08-23","path":"/assets/rutas/fecha-pendiente/foto-02.webp","alt":"Detalle de una moto de la comunidad"},{"id":"old-03","date":"2026-08-23","path":"/assets/rutas/fecha-pendiente/foto-03.webp","alt":"Motos en el mirador con vistas al paisaje"},{"id":"old-04","date":"2026-08-23","path":"/assets/rutas/fecha-pendiente/foto-04.webp","alt":"Vista del embalse desde la carretera"},{"id":"old-05","date":"2026-08-23","path":"/assets/rutas/fecha-pendiente/foto-05.webp","alt":"Panorámica del embalse y las montañas"},{"id":"old-06","date":"2026-08-09","path":"/assets/rutas/fecha-pendiente/foto-06.webp","alt":"Motos y participantes en una parada de montaña"},{"id":"old-07","date":"2026-08-09","path":"/assets/rutas/fecha-pendiente/foto-07.webp","alt":"Motos aparcadas frente a las montañas"},{"id":"old-08","date":"2026-08-09","path":"/assets/rutas/fecha-pendiente/foto-08.webp","alt":"Vista de las motos durante la parada"},{"id":"old-09","date":"2026-05-17","path":"/assets/rutas/fecha-pendiente/foto-09.webp","alt":"Motos y visitantes junto a una antena parabólica"},{"id":"old-10","date":"2026-05-17","path":"/assets/rutas/fecha-pendiente/foto-10.webp","alt":"Una moto y el grupo junto a la antena parabólica"},{"id":"old-11","date":"2026-05-01","path":"/assets/rutas/2026-05-01/cartel-ruta.webp","alt":"Cartel MAD125NORTE del 1 de mayo de 2026, con motos y el itinerario previsto de 76 kilómetros"},{"id":"old-12","date":"2026-04-26","path":"/assets/rutas/2026-04-26/morcuera-01.webp","alt":"Motos aparcadas en el Puerto de la Morcuera con vistas a la sierra"},{"id":"old-13","date":"2026-04-26","path":"/assets/rutas/2026-04-26/morcuera-02.webp","alt":"Motos y participantes durante una parada de la ruta"},{"id":"old-14","date":"2026-04-26","path":"/assets/rutas/2026-04-26/morcuera-03.webp","alt":"Motos reunidas en el aparcamiento del puerto bajo un cielo despejado"},{"id":"old-15","date":"2026-04-26","path":"/assets/rutas/2026-04-26/morcuera-04.webp","alt":"Motos de la comunidad durante la parada en la Morcuera"}];

const schema=[
"CREATE TABLE IF NOT EXISTS routes (date TEXT PRIMARY KEY, title TEXT NOT NULL, summary TEXT NOT NULL, code TEXT NOT NULL UNIQUE, expires INTEGER NOT NULL, published INTEGER NOT NULL DEFAULT 0)",
"CREATE TABLE IF NOT EXISTS photos (id TEXT PRIMARY KEY, route_date TEXT NOT NULL REFERENCES routes(date), author TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('pending','approved')), data BLOB NOT NULL, created INTEGER NOT NULL)",
"CREATE INDEX IF NOT EXISTS route_photo_status ON photos(route_date,status,created)",
"CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, expires INTEGER NOT NULL)",
"CREATE TABLE IF NOT EXISTS limits (id TEXT PRIMARY KEY, hits INTEGER NOT NULL, expires INTEGER NOT NULL)",
"CREATE TRIGGER IF NOT EXISTS photo_quota BEFORE INSERT ON photos WHEN (SELECT count(*) FROM photos)>=500 OR (SELECT count(*) FROM photos WHERE route_date=NEW.route_date)>=80 BEGIN SELECT RAISE(ABORT,'photo quota'); END"
];
schema.push(
"CREATE TABLE IF NOT EXISTS photo_details (id TEXT PRIMARY KEY REFERENCES photos(id) ON DELETE CASCADE, caption TEXT NOT NULL DEFAULT '', alt TEXT NOT NULL DEFAULT '', trashed INTEGER NOT NULL DEFAULT 0)",
"CREATE TABLE IF NOT EXISTS legacy_edits (id TEXT PRIMARY KEY, route_date TEXT NOT NULL, caption TEXT NOT NULL DEFAULT '', alt TEXT NOT NULL DEFAULT '', hidden INTEGER NOT NULL DEFAULT 0, replacement BLOB)",
"CREATE TABLE IF NOT EXISTS route_visibility (date TEXT PRIMARY KEY, hidden INTEGER NOT NULL DEFAULT 0)",
"CREATE TABLE IF NOT EXISTS site_events (id TEXT PRIMARY KEY, date TEXT NOT NULL, title TEXT NOT NULL, details TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1)",
"CREATE TABLE IF NOT EXISTS site_notice (id INTEGER PRIMARY KEY CHECK(id=1), enabled INTEGER NOT NULL, start TEXT NOT NULL, end TEXT NOT NULL, banner TEXT NOT NULL, title TEXT NOT NULL, body TEXT NOT NULL, updated INTEGER NOT NULL)",
"CREATE TRIGGER IF NOT EXISTS photo_move_quota BEFORE UPDATE OF route_date ON photos WHEN OLD.route_date<>NEW.route_date AND (SELECT count(*) FROM photos WHERE route_date=NEW.route_date)>=80 BEGIN SELECT RAISE(ABORT,'photo quota'); END"
);
schema.push(
"CREATE TABLE IF NOT EXISTS member_profiles (id TEXT PRIMARY KEY, number TEXT NOT NULL UNIQUE, name TEXT NOT NULL, bike TEXT NOT NULL, zone TEXT NOT NULL DEFAULT '', premium INTEGER NOT NULL DEFAULT 0, anniversary INTEGER NOT NULL DEFAULT 0, demo INTEGER NOT NULL DEFAULT 1, active INTEGER NOT NULL DEFAULT 1, card TEXT NOT NULL UNIQUE, key_hash TEXT)",
"CREATE TABLE IF NOT EXISTS member_attendance (member_id TEXT NOT NULL REFERENCES member_profiles(id) ON DELETE CASCADE, route_date TEXT NOT NULL REFERENCES routes(date), PRIMARY KEY(member_id,route_date))",
"CREATE TABLE IF NOT EXISTS member_sessions (token_hash TEXT PRIMARY KEY, member_id TEXT NOT NULL REFERENCES member_profiles(id) ON DELETE CASCADE, expires INTEGER NOT NULL)"
);
schema.push(
"CREATE TABLE IF NOT EXISTS member_nfc_sessions (token_hash TEXT PRIMARY KEY, member_id TEXT NOT NULL REFERENCES member_profiles(id) ON DELETE CASCADE, card TEXT NOT NULL, expires INTEGER NOT NULL)",
"CREATE TABLE IF NOT EXISTS member_route_ratings (member_id TEXT NOT NULL, route_date TEXT NOT NULL, score INTEGER NOT NULL CHECK(score BETWEEN 1 AND 5), comment TEXT NOT NULL DEFAULT '', updated INTEGER NOT NULL, PRIMARY KEY(member_id,route_date), FOREIGN KEY(member_id,route_date) REFERENCES member_attendance(member_id,route_date) ON DELETE CASCADE)"
);
schema.push(
"CREATE TABLE IF NOT EXISTS member_fees (member_id TEXT NOT NULL REFERENCES member_profiles(id) ON DELETE CASCADE, season TEXT NOT NULL, paid_at INTEGER NOT NULL, PRIMARY KEY(member_id,season))"
);
schema.push(
"CREATE TABLE IF NOT EXISTS event_routes (event_id TEXT PRIMARY KEY REFERENCES site_events(id) ON DELETE CASCADE, stops TEXT NOT NULL, finish TEXT NOT NULL, km INTEGER NOT NULL, minutes INTEGER NOT NULL, level TEXT NOT NULL CHECK(level IN ('facil','medio','experiencia')))"
);
schema.push(
"CREATE TABLE IF NOT EXISTS member_details (member_id TEXT PRIMARY KEY REFERENCES member_profiles(id) ON DELETE CASCADE, experience TEXT NOT NULL DEFAULT '', grouped TEXT NOT NULL DEFAULT '', level TEXT NOT NULL DEFAULT '', notes TEXT NOT NULL DEFAULT '', size TEXT NOT NULL DEFAULT '', print TEXT NOT NULL DEFAULT '', pack_at TEXT NOT NULL DEFAULT '', keychain_at TEXT NOT NULL DEFAULT '', hoodie_at TEXT NOT NULL DEFAULT '')",
"CREATE TABLE IF NOT EXISTS member_emergency (member_id TEXT PRIMARY KEY REFERENCES member_profiles(id) ON DELETE CASCADE, name TEXT NOT NULL, relation TEXT NOT NULL DEFAULT '', phone TEXT NOT NULL, consent_at INTEGER NOT NULL)"
);
schema.push(
"CREATE TABLE IF NOT EXISTS partners (id TEXT PRIMARY KEY, name TEXT NOT NULL, offer TEXT NOT NULL, how TEXT NOT NULL DEFAULT '', url TEXT NOT NULL DEFAULT '', until TEXT NOT NULL DEFAULT '', plus INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1)"
);
schema.push(
"CREATE TABLE IF NOT EXISTS member_minors (member_id TEXT PRIMARY KEY REFERENCES member_profiles(id) ON DELETE CASCADE, auth_at TEXT NOT NULL DEFAULT '')"
);
schema.push(
"CREATE TABLE IF NOT EXISTS member_style (member_id TEXT PRIMARY KEY REFERENCES member_profiles(id) ON DELETE CASCADE, look TEXT NOT NULL DEFAULT 'chico', kind TEXT NOT NULL DEFAULT '')"
);
let initialized;
async function setup(env){if(!initialized)initialized=env.DB.batch(schema.map(sql=>env.DB.prepare(sql))).catch(e=>{initialized=undefined;throw e;});return initialized;}
const headers={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff","X-Frame-Options":"DENY","Referrer-Policy":"same-origin","X-Robots-Tag":"noindex, nofollow"};
const json=(v,s=200)=>new Response(JSON.stringify(v),{status:s,headers:{...headers,"Content-Type":"application/json; charset=utf-8"}});
const page=(html,s=200)=>new Response(html,{status:s,headers:{...headers,"Content-Type":"text/html; charset=utf-8","Content-Security-Policy":"default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'; img-src 'self' blob: data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"}});
const redirect=(path,cookie)=>new Response(null,{status:303,headers:{...headers,Location:path,...(cookie?{"Set-Cookie":cookie}:{})}});
const error=(msg,status=400)=>json({error:msg},status);
const now=()=>Date.now();
const rand=(n=32)=>Array.from(crypto.getRandomValues(new Uint8Array(n)),x=>x.toString(16).padStart(2,'0')).join('');
const hash=async s=>new Uint8Array(await crypto.subtle.digest("SHA-256",encoder.encode(s)));
const hex=x=>Array.from(x,b=>b.toString(16).padStart(2,"0")).join("");
async function equals(a,b){const x=await hash(a),y=await hash(b);let d=0;for(let i=0;i<x.length;i++)d|=x[i]^y[i];return d===0;}
const trim=(v,n)=>typeof v==="string"?v.trim().slice(0,n):"";
const dateOK=d=>typeof d==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&!isNaN(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
const cookie=req=>(req.headers.get("Cookie")||"").match(/(?:^|;\s*)__Host-madadmin=([a-f0-9]{64})(?:;|$)/)?.[1];
const sessionCookie=(t,maxAge)=>"__Host-madadmin="+t+"; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age="+maxAge;
const configured=env=>typeof env.ADMIN_PASSWORD==="string"&&env.ADMIN_PASSWORD.length>=20&&!!env.DB;
async function auth(req,env){const t=cookie(req);if(!configured(env)||!t)return false;return !!(await env.DB.prepare("SELECT token_hash FROM sessions WHERE token_hash=? AND expires>?").bind(hex(await hash(t)),now()).first());}
async function limit(req,env,scope,max){const bucket=Math.floor(now()/900000),id=hex(await hash(scope+"|"+(req.headers.get("CF-Connecting-IP")||"unknown")+"|"+bucket));const row=await env.DB.prepare("INSERT INTO limits(id,hits,expires) VALUES(?,1,?) ON CONFLICT(id) DO UPDATE SET hits=hits+1 RETURNING hits").bind(id,(bucket+1)*900000).first();return row.hits<=max;}
const sameOrigin=(req,url)=>{
 const origin=req.headers.get("Origin");
 if(origin===url.origin)return true;
 // El navegador puede omitir Origin o enviarlo como null en formularios propios.
 // Solo admitimos entonces el metadato de navegación inequívocamente same-origin.
 return (!origin||origin==="null")&&req.headers.get("Sec-Fetch-Site")==="same-origin";
};
const shell=(title,body,script="")=>'<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>'+title+' · MAD125NORTE</title><link rel="icon" href="/assets/logo.webp"><link rel="stylesheet" href="/carne.css"><link rel="stylesheet" href="/panel.css"><header class="top"><a href="/" class="brand"><img src="/assets/logo.webp" alt=""> MAD<span>125</span>NORTE</a><a href="/">Web pública ↗</a></header><main class="wrap">'+body+'</main>'+(script?'<script defer src="'+script+'"></script>':'')+'</html>';
const login=(msg="",status=200)=>page(shell("Acceso privado",'<section class="login panel"><img class="emblem" src="/assets/logo.webp" alt="MAD125NORTE"><p class="eyebrow">ADMINISTRACIÓN</p><h1>Acceso privado</h1><p class="muted">Solo para la administración de MAD125NORTE.</p>'+(msg?'<p role="status" class="notice">'+msg+'</p>':'')+'<form action="/admin/login" method="post"><label>Contraseña de administración<input type="password" name="password" autocomplete="current-password" maxlength="256" required></label><button type="submit">Entrar al panel</button></form></section>'),status);
// Guía de uso del panel. Solo se sirve con la sesión de administración iniciada.
const adminGuide=()=>shell("Guía del administrador","<div class=\"pagehead\"><div><h1>Guía del administrador</h1><p class=\"muted\">Qué pulsar para cada cosa.</p></div><div class=\"row\"><a class=\"button-link\" href=\"/admin/ofrecer-socio\">Cómo ofrecer el plan de socio</a><a class=\"button-link\" href=\"/admin\">Volver al panel</a></div></div><nav class=\"guide-nav\" aria-label=\"Apartados de la guía\"><a href=\"#semana\">Lo de siempre, en orden</a><a href=\"#salida\">Publicar la próxima salida</a><a href=\"#despues\">Después de la ruta</a><a href=\"#fotos\">Revisar fotos</a><a href=\"#alta\">Dar de alta a un socio</a><a href=\"#cuotas\">Cuotas y packs</a><a href=\"#nfc\">PIN y tarjeta NFC</a><a href=\"#baja\">Dar de baja a un socio</a><a href=\"#emergencia\">Si pasa algo en una ruta</a><a href=\"#descuentos\">Descuentos y avisos</a><a href=\"#seguridad\">Seguridad</a></nav><section class=\"panel guide\" id=\"semana\"><h2>Lo de siempre, en orden</h2><p>En <strong>Inicio</strong> tienes las tareas más usadas y una lista de lo que está pendiente. Pulsa cualquiera y te lleva al sitio.</p><ul><li><strong>Antes de una ruta:</strong> publica la próxima salida.</li><li><strong>Después de una ruta:</strong> crea su ficha, apunta quién vino y comparte el código para las fotos.</li><li><strong>Cada semana:</strong> revisa las fotos pendientes.</li><li><strong>Al empezar cada estación:</strong> marca las cuotas pagadas.</li><li><strong>Cada dos semanas:</strong> vacía la papelera de fotos y borra las fichas de quien se dio de baja y las solicitudes de TikTok ya contestadas. En privacidad prometemos 30 días como máximo.</li></ul></section><section class=\"panel guide\" id=\"salida\"><h2>Publicar la próxima salida</h2><ol><li>Entra en <strong>Próxima salida</strong>.</li><li>En <strong>Tipo</strong>, elige <strong>Ruta</strong>. Usa <strong>Otro evento</strong> para quedadas o papanoeladas.</li><li>Pon la fecha, el nombre y una descripción corta.</li><li>Escribe los puntos de interés, uno por línea, y el final.</li><li>Rellena kilómetros, horas y dificultad.</li><li>Pulsa <strong>Probar el mapa</strong>. Si Google no encuentra un sitio, añade el pueblo.</li><li>Deja marcado <strong>Publicar en la web</strong> y pulsa <strong>Guardar</strong>.</li></ol><p class=\"notice\">La hora y el punto de salida van solo en el grupo de WhatsApp. Si los escribes aquí, el panel te avisa.</p><p>La salida desaparece sola de la web cuando pasa su fecha.</p><figure><img src=\"/assets/guia/panel-eventos.jpg\" alt=\"Formulario de próximas rutas y eventos del panel\" loading=\"lazy\"></figure></section><section class=\"panel guide\" id=\"despues\"><h2>Después de la ruta</h2><p>La próxima salida no pasa sola a «Por dónde hemos rodado». Créala así:</p><ol><li>Entra en <strong>Inicio</strong>. Si la ruta ya pasó, sale en <strong>Pendiente</strong>: púlsala y los datos se rellenan solos. Si no, entra en <strong>Rutas hechas</strong> y deja <strong>Nueva ruta</strong>.</li><li>Revisa la fecha, el nombre y el recorrido.</li><li>Elige cuánto dura el código y pulsa <strong>Guardar y generar código</strong>.</li><li>Busca la ruta en la lista, pulsa <strong>Copiar invitación</strong> y pégala en WhatsApp.</li></ol><p class=\"notice\">Para que salga en el mapa, nombra los lugares en el recorrido: por ejemplo, El Atazar, Canencia, La Morcuera, Rascafría, La Pedriza, Navacerrada, Cruz Verde, Robledo de Chavela o Patones.</p><p><strong>Apuntar quién vino:</strong> en <strong>Rutas hechas</strong>, elige la ruta en <strong>¿Quién vino?</strong> y marca a los socios. Así la ve cada uno en color en su carné y puede valorarla y subir fotos. Si no la marcas, le sale en gris como «No fuiste».</p><p><strong>Quitar una ruta de la web:</strong> pulsa <strong>Archivar ruta</strong>. Puedes restaurarla después.</p></section><section class=\"panel guide\" id=\"fotos\"><h2>Revisar fotos</h2><ol><li>Entra en <strong>Fotos</strong> y abre <strong>Pendientes</strong>.</li><li>Mira si se reconoce a alguien o si hay una matrícula. Si dudas del permiso, no la publiques.</li><li>Pulsa <strong>Aprobar</strong> para publicarla o <strong>Papelera</strong> para rechazarla.</li></ol><p><strong>Alguien pide quitar una foto:</strong> búscala en <strong>Publicadas</strong>, pásala a <strong>Papelera</strong> y allí pulsa <strong>Eliminar definitivamente</strong>. Eso no se puede deshacer.</p><p>Las de <strong>Álbum original</strong> solo se pueden ocultar desde aquí.</p></section><section class=\"panel guide\" id=\"alta\"><h2>Dar de alta a un socio</h2><ol><li>Entra en <strong>Socios</strong> y pulsa <strong>Nuevo socio</strong>.</li><li>Escribe número, nombre y moto, y elige Socio o Socio Plus.</li><li>Deja sin marcar <strong>Es una ficha de prueba</strong>. Es solo para hacer pruebas.</li><li>Pulsa <strong>Guardar ficha</strong>. Debajo aparecen las demás opciones.</li><li>Si tiene 16 o 17 años, marca <strong>Es menor de 18 años</strong> y, cuando tengas el permiso, <strong>Autorización recibida</strong>.</li><li>Elige el <strong>Formato del carné</strong> (chico o chica) y, si quieres, el <strong>Tipo de moto del dibujo</strong>. Cada socio también puede cambiarlo en sus datos.</li><li>Marca la estación que ha pagado.</li><li>Pulsa <strong>Generar PIN de 6 cifras</strong>, cópialo y envíaselo en privado. Solo se ve una vez.</li><li>Pásale la <a href=\"/guia-socio.html\">guía del socio</a>.</li></ol><figure><img src=\"/assets/guia/panel-socios.jpg\" alt=\"Ficha de un socio en el panel, con datos inventados\" loading=\"lazy\"></figure></section><section class=\"panel guide\" id=\"cuotas\"><h2>Cuotas y packs</h2><p>La web no cobra: solo apunta lo que ya te han pagado.</p><ol><li>Abre la ficha del socio.</li><li>En <strong>Cuotas</strong>, marca la que ha pagado. Se guarda al instante.</li><li>Cuando le des el pack, el llavero o la sudadera, márcalo en <strong>Entregado</strong> y pulsa <strong>Guardar datos</strong>.</li></ol><p>Con <strong>Mostrar</strong>, encima de la lista, ves de un vistazo quién está caducado, quién caduca pronto y qué packs faltan por entregar.</p></section><section class=\"panel guide\" id=\"nfc\"><h2>PIN y tarjeta NFC</h2><p>Está en la ficha del socio, en <strong>PIN y tarjeta NFC</strong>.</p><ul><li><strong>Ha olvidado el PIN:</strong> genera otro. El anterior deja de servir.</li><li><strong>Quieres darle una tarjeta:</strong> pulsa <strong>Copiar enlace NFC</strong> y grábalo en la tarjeta con una aplicación para etiquetas NFC. Quien tenga ese enlace entra sin PIN.</li><li><strong>Ha perdido la tarjeta:</strong> pulsa <strong>Renovar enlace NFC</strong>. La antigua deja de funcionar y hay que grabar una nueva.</li><li><strong>Quieres cortarle el acceso:</strong> pulsa <strong>Revocar PIN</strong> y también <strong>Renovar enlace NFC</strong>.</li></ul></section><section class=\"panel guide\" id=\"baja\"><h2>Dar de baja a un socio</h2><p><strong>Si deja de venir un tiempo,</strong> desmarca <strong>Socio activo</strong> y guarda. No se pierde nada.</p><p><strong>Si se da de baja del todo:</strong></p><ol><li>Abre su ficha y baja hasta <strong>Borrar socio</strong>.</li><li>Escribe su número para confirmar.</li><li>Pulsa <strong>Borrar definitivamente</strong>. No se puede recuperar.</li></ol><p>Sus fotos no se borran con la ficha: revísalas en <strong>Fotos</strong>.</p></section><section class=\"panel guide\" id=\"emergencia\"><h2>Si pasa algo en una ruta</h2><ol><li>Llama primero al <strong>112</strong>.</li><li>Abre la ficha del socio y busca <strong>Contacto de emergencia</strong>.</li><li>Pulsa <strong>Mostrar o editar</strong> y llama a esa persona.</li></ol><p>Puede que no haya ninguno: es voluntario. Úsalo solo para esto.</p></section><section class=\"panel guide\" id=\"descuentos\"><h2>Descuentos y avisos</h2><p><strong>Añadir un descuento:</strong> en <strong>Descuentos</strong>, escribe el negocio, qué ofrece y cómo se usa. Marca <strong>Solo para Socio Plus</strong> si toca. Al llegar la fecha límite, deja de mostrarse.</p><p><strong>Poner un aviso en la web:</strong> en <strong>Avisos</strong>, escribe el texto, elige las fechas y marca <strong>Mostrar aviso</strong>. Se abre al entrar en la web.</p></section><section class=\"panel guide\" id=\"seguridad\"><h2>Seguridad</h2><ul><li>No compartas la contraseña del panel. Quien la tenga ve los datos de todos.</li><li>Pulsa <strong>Cerrar sesión</strong> si no es tu dispositivo.</li><li>Si cambias la contraseña en Cloudflare, todos los PIN dejan de servir y tendrás que generar otros.</li><li>Si crees que alguien ha entrado, cambia la contraseña cuanto antes. Si hay riesgo para las personas, tienes 72 horas para avisar a la Agencia de Protección de Datos.</li></ul></section>");
// Guía para ofrecer el plan de socio. Solo se sirve con la sesión de administración iniciada.
const adminSales=origin=>{
 const say=(id,title,text)=>'<div class="say-block"><h3>'+title+'</h3><p class="say" id="'+id+'">'+text+'</p><button type="button" class="secondary" data-copy="'+id+'">Copiar</button></div>',card=origin+'/#tu-carne',plans=origin+'/#socios';
 return shell("Cómo ofrecer el plan de socio",`<div class="pagehead"><div><h1>Cómo ofrecer el plan de socio</h1><p class="muted">Qué decir, a quién, cuándo y qué mensajes puedes copiar.</p></div><a class="button-link" href="/admin">Volver al panel</a></div>
<nav class="guide-nav" aria-label="Apartados de la guía"><a href="#idea">La idea</a><a href="#antes">Antes de ofrecerlo</a><a href="#quien">A quién y cuándo</a><a href="#pasos">Cómo decirlo</a><a href="#mensajes">Mensajes para copiar</a><a href="#dudas">Si te dicen…</a><a href="#plus">Socio o Plus</a><a href="#limites">Lo que no hay que hacer</a><a href="#despues">Cuando dice que sí</a><a href="#medir">Saber si funciona</a></nav>
<section class="panel guide" id="idea"><h2>La idea en una frase</h2><p><strong>«Venir a las rutas es gratis. Hacerte socio es guardar cada una y llevarte algo del grupo.»</strong></p><p>Nadie paga por poder rodar. Se hace socio quien ya lo pasa bien y quiere más: su carné animado, sus rutas guardadas, los cromos, el pack y los descuentos. Si empiezas por ahí, no suena a venta.</p></section>
<section class="panel guide" id="antes"><h2>Antes de ofrecerlo</h2><p>Ten esto cerrado. Si alguien pregunta y no lo sabes, se enfría.</p><ul><li><strong>Precio</strong> de Socio y de Socio Plus por estación. <em>Pendiente de decidir.</em></li><li><strong>Qué trae cada pack</strong> y cuándo lo entregas. Lo mejor: tener uno en la mano para enseñarlo. <em>Pendiente de decidir.</em></li><li><strong>Cómo se paga</strong> y qué pasa si alguien se arrepiente. <em>Pendiente del abogado.</em></li><li><strong>Descuentos reales.</strong> Habla solo de los que ya tengas en marcha. Si todavía no hay ninguno, no los menciones.</li><li><strong>Tu propio carné</strong> con rutas marcadas, para enseñarlo en el móvil.</li></ul><p class="notice">No cobres a nadie hasta tener claras las condiciones con el abogado. Mientras tanto, puedes apuntar a los interesados.</p></section>
<section class="panel guide" id="quien"><h2>A quién y cuándo</h2><table><thead><tr><th>Quién</th><th>Mejor momento</th><th>Qué le interesa</th></tr></thead><tbody>
<tr><td>Ha venido a dos o tres rutas</td><td>Al terminar la última, en el aperitivo</td><td>Tener esas rutas guardadas en su carné</td></tr>
<tr><td>El que siempre hace fotos</td><td>Cuando comparte las suyas</td><td>Los cromos y el álbum</td></tr>
<tr><td>El que lleva pegatinas y ropa del grupo</td><td>Cuando le enseñas el pack</td><td>El llavero y, en Plus, la sudadera con su nombre</td></tr>
<tr><td>El que cuida mucho su moto</td><td>Cuando haya un descuento de taller o tienda</td><td>Los descuentos</td></tr>
<tr><td>Acaba de llegar</td><td>Todavía no. Que venga primero y lo pase bien</td><td>Sentirse parte del grupo</td></tr>
<tr><td>Tiene 16 o 17 años</td><td>Hablando también con sus padres o tutores</td><td>Lo mismo, con su autorización</td></tr>
</tbody></table><p>El mejor momento es justo después de una buena ruta. El peor, por mensaje a alguien que lleva meses sin venir.</p></section>
<section class="panel guide" id="pasos"><h2>Cómo decirlo, en cinco pasos</h2><ol><li><strong>Pregunta por la ruta.</strong> «¿Qué tal hoy? ¿Con qué te quedas?» Escucha: te dirá qué le gusta.</li><li><strong>Enseña, no expliques.</strong> Saca tu carné en el móvil y deja que vea pasar los letreros con tus rutas.</li><li><strong>Que se vea dentro.</strong> Abre «Pruébate el carné» en la web, que ponga su nombre y su moto.</li><li><strong>Di el precio sin rodeos,</strong> con lo que incluye y cuánto dura. «Son [precio] por estación y te llevas esto.»</li><li><strong>Deja la puerta abierta.</strong> «Piénsatelo. Y si no, nos vemos igual en la próxima.»</li></ol></section>
<section class="panel guide" id="mensajes"><h2>Mensajes para copiar</h2><p>Cambia lo que va entre corchetes antes de enviarlos.</p>`
 +say("m-ruta","Después de una ruta, en privado","¡Buenas, [nombre]! Qué bien lo de hoy en [ruta] 🏍️\nYa llevas [número] rutas con nosotros. Si quieres tenerlas guardadas en tu carné, con tu moto y los cromos, puedes hacerte socio.\nPruébalo con tu nombre aquí: "+card+"\nSin compromiso: a las rutas puedes venir igual.")
 +say("m-grupo","En el grupo, una vez por estación","¡Familia! Ya podéis haceros socios para [estación].\nIncluye carné digital con tus rutas, álbum de cromos, pack de bienvenida y llavero. En Socio Plus, además, sudadera con tu nombre.\nSocio: [precio]. Socio Plus: [precio]. Duran hasta el [fecha].\nAquí podéis comparar: "+plans+"\nLas rutas siguen siendo gratis para todos. Si os interesa, escribidme por privado.")
 +say("m-info","Cuando alguien pregunta «¿qué es eso de ser socio?»","Es para quien quiere algo más que venir a las rutas.\nTienes tu carné animado con tu moto, las rutas que has hecho, un cromo de cada una, el pack de bienvenida y el llavero.\nSe paga por estación y no se cobra nada automáticamente.\n¿Qué moto llevas? Te enseño cómo quedaría tu carné: "+card)
 +say("m-renovar","Cuando se le acaba la cuota","¡Hola, [nombre]! Tu cuota de socio termina el [fecha].\nEsta temporada has hecho [número] rutas 👏\n¿Te apetece seguir en [estación]? Son [precio]. Si esta vez no te viene bien, no pasa nada: tus rutas se quedan guardadas.")
 +say("m-no","Cuando dice que no","Sin problema, [nombre]. Gracias por decírmelo 🙂\nNos vemos en la próxima ruta igual que siempre.")
 +`</section>
<section class="panel guide" id="dudas"><h2>Si te dicen…</h2><dl><dt>«Pero si ya puedo ir gratis»</dt><dd>«Claro, y así va a seguir. Ser socio es para quien quiere guardar sus rutas, el pack y los descuentos.»</dd><dt>«Es caro»</dt><dd>«Te entiendo. Mira lo que incluye y cuánto dura, y decide tú. Puedes empezar con Socio y dejar Plus para más adelante.» No bajes el precio sobre la marcha: los que ya han pagado se enterarían.</dd><dt>«No sé si podré ir mucho»</dt><dd>«Entonces espera. Cuando vengas más a menudo lo vas a aprovechar mejor.» Ser sincero aquí hace que confíen en ti después.</dd><dt>«Me lo pienso»</dt><dd>«Perfecto.» Pregúntale una sola vez más, después de la siguiente ruta.</dd><dt>«¿Y si luego no me gusta?»</dt><dd>«Pagas solo esta estación y no se te cobra nada automáticamente.» Sobre devoluciones, responde solo cuando tengas las condiciones cerradas.</dd><dt>«¿Qué hacéis con el dinero?»</dt><dd>Contesta con lo que sea verdad: packs, llaveros, sudaderas, la web. Si puedes, enséñalo una vez al año en el grupo.</dd></dl></section>
<section class="panel guide" id="plus"><h2>¿Socio o Socio Plus?</h2><p>Haz una sola pregunta: <strong>«¿Quieres la sudadera con tu nombre?»</strong></p><ul><li><strong>Sí:</strong> Socio Plus. Añade la sudadera, el descuento en artículos del grupo, el distintivo Plus y los diseños de temporada.</li><li><strong>No:</strong> Socio. Tiene el carné, el historial, los cromos, el pack, el llavero y los descuentos.</li></ul><p>Enseña los dos, pero recomienda el que de verdad le encaje. Quien acierta, renueva.</p></section>
<section class="panel guide" id="limites"><h2>Lo que no hay que hacer</h2><ul><li>No digas que quedan pocas plazas o pocos días si no es cierto.</li><li>No des un trato peor a quien no es socio, ni en la ruta ni en el grupo.</li><li>No prometas descuentos, fechas ni regalos que no tengas seguros.</li><li>No insistas más de dos veces a la misma persona.</li><li>No cobres a un menor sin hablar antes con sus padres o tutores.</li><li>No enseñes la ficha ni el carné de otro socio para convencer. Usa el tuyo.</li></ul></section>
<section class="panel guide" id="despues"><h2>Cuando dice que sí</h2><ol><li>Dale el alta esa misma tarde. Los pasos están en la <a href="/admin/guia#alta">guía del panel</a>.</li><li>Marca las rutas a las que ya vino. Así su carné no empieza vacío.</li><li>Envíale el PIN en privado con la <a href="/guia-socio.html">guía del socio</a>.</li><li>Entrégale el pack en la siguiente ruta, delante del grupo si le apetece. Es lo que más anima a los demás.</li><li>A las dos semanas, pregúntale si ha entrado y qué le falta.</li></ol></section>
<section class="panel guide" id="medir"><h2>Saber si funciona</h2><p>Apunta tres cosas al acabar cada estación:</p><ul><li>A cuántos se lo has ofrecido y cuántos han dicho que sí.</li><li>El motivo de los que han dicho que no, con sus palabras.</li><li>Cuántos han renovado.</li></ul><p>Si muchos dicen lo mismo, cambia eso antes de cambiar el precio. Si la gente entra pero no renueva, pregunta qué esperaba y no encontró.</p></section>`,"/guia.js");
};
const adminHTML=()=>shell("Panel privado","<div class=\"pagehead\"><div><h1>Panel de administración</h1></div><form action=\"/admin/logout\" method=\"post\"><button class=\"secondary\">Cerrar sesión</button></form></div>\n<nav class=\"admin-nav\" aria-label=\"Apartados del panel\"><button type=\"button\" class=\"nav-home\" data-view=\"home\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M3 11 12 4l9 7v9h-6v-6H9v6H3Z\"/></svg><span>Inicio</span></button><button type=\"button\" class=\"nav-content\" data-view=\"content\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M5 4h14v16H5ZM5 9h14M9 2v4M15 2v4\"/></svg><span>Próxima salida</span></button><button type=\"button\" class=\"nav-routes\" data-view=\"routes\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M6 20c-3-4-3-6 0-6s8 2 11-1-2-5-4-5-3-1-1-4\"/><circle cx=\"12\" cy=\"4\" r=\"1.6\"/><circle cx=\"6\" cy=\"20\" r=\"1.6\"/></svg><span>Rutas hechas</span></button><button type=\"button\" class=\"nav-photos\" data-view=\"photos\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M3 6h18v14H3ZM7 16l4-5 3 3 2-2 3 4\"/><circle cx=\"8\" cy=\"10\" r=\"1.3\"/></svg><span>Fotos</span><b id=\"pending-count\" hidden></b></button><button type=\"button\" class=\"nav-members\" data-view=\"members\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><circle cx=\"12\" cy=\"8\" r=\"4\"/><path d=\"M4 21c1-5 4-7 8-7s7 2 8 7\"/></svg><span>Socios</span></button><button type=\"button\" class=\"nav-partners\" data-view=\"partners\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M3 3h9l9 9-9 9-9-9Z\"/><circle cx=\"8\" cy=\"8\" r=\"1.5\"/></svg><span>Descuentos</span></button><button type=\"button\" class=\"nav-notice\" data-view=\"notice\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M4 9v6h4l8 5V4L8 9ZM19 9c1 2 1 4 0 6\"/></svg><span>Avisos</span></button></nav>\n<div id=\"status\" role=\"status\" class=\"toast\" hidden></div>\n<section id=\"view-home\"><h2>¿Qué quieres hacer?</h2><div class=\"tiles\"><button type=\"button\" class=\"tile\" data-go=\"event\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M5 4h14v16H5ZM5 9h14M9 2v4M15 2v4\"/></svg><span><strong>Publicar la próxima salida</strong>Recorrido, kilómetros y mapa</span></button><button type=\"button\" class=\"tile\" data-go=\"attendance\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M6 20c-3-4-3-6 0-6s8 2 11-1-2-5-4-5-3-1-1-4\"/><circle cx=\"12\" cy=\"4\" r=\"1.6\"/><circle cx=\"6\" cy=\"20\" r=\"1.6\"/></svg><span><strong>Apuntar quién vino</strong>Marca a los socios de una ruta</span></button><button type=\"button\" class=\"tile\" data-go=\"photos\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M3 6h18v14H3ZM7 16l4-5 3 3 2-2 3 4\"/><circle cx=\"8\" cy=\"10\" r=\"1.3\"/></svg><span><strong>Revisar fotos</strong>Aprueba o descarta las nuevas</span></button><button type=\"button\" class=\"tile\" data-go=\"member\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><circle cx=\"12\" cy=\"8\" r=\"4\"/><path d=\"M4 21c1-5 4-7 8-7s7 2 8 7\"/></svg><span><strong>Dar de alta a un socio</strong>Ficha, cuota y PIN</span></button><button type=\"button\" class=\"tile\" data-go=\"fees\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><circle cx=\"12\" cy=\"8\" r=\"4\"/><path d=\"M4 21c1-5 4-7 8-7s7 2 8 7\"/></svg><span><strong>Apuntar una cuota</strong>Busca al socio y marca la estación</span></button><button type=\"button\" class=\"tile\" data-go=\"notice\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M4 9v6h4l8 5V4L8 9ZM19 9c1 2 1 4 0 6\"/></svg><span><strong>Poner un aviso</strong>Comunicado al entrar en la web</span></button></div><h2>Pendiente</h2><ul id=\"todo\" class=\"todo\"><li class=\"muted\">Cargando…</li></ul><h2>Ayuda</h2><div class=\"row\"><a class=\"button-link\" href=\"/admin/guia\">Guía del panel</a><a class=\"button-link\" href=\"/admin/ofrecer-socio\">Cómo ofrecer el plan de socio</a><a class=\"button-link\" href=\"/admin/cromos\">Álbum de cromos</a><button type=\"button\" class=\"secondary\" data-go=\"partners\">Descuentos</button></div><p class=\"muted small counts\"><span id=\"routes-count\">—</span> rutas y <span id=\"approved-count\">—</span> fotos en la web.</p></section>\n<section id=\"view-photos\" class=\"panel\" hidden><div class=\"pagehead\"><div><h2>Fotos</h2><p class=\"muted small\">Las nuevas esperan en Pendientes hasta que las apruebes.</p></div><div class=\"row\"><button id=\"add-photo\">+ Añadir foto</button><button id=\"refresh\" class=\"secondary\">Actualizar</button></div></div><label>Filtrar por ruta<select id=\"filter\"><option value=\"\">Todas las rutas</option></select></label><div class=\"tabs\"><button class=\"secondary active\" data-photo-tab=\"pending\">Pendientes</button><button class=\"secondary\" data-photo-tab=\"approved\">Publicadas</button><button class=\"secondary\" data-photo-tab=\"legacy\">Álbum original</button><button class=\"secondary\" data-photo-tab=\"trash\">Papelera</button></div><div id=\"photos\" class=\"photos\"></div><div class=\"pagination\"><button id=\"prev\" class=\"secondary\">← Anterior</button><span id=\"pagenum\"></span><button id=\"next\" class=\"secondary\">Siguiente →</button></div></section>\n<section id=\"view-routes\" hidden><section class=\"panel\" id=\"attendance\"><h2>¿Quién vino?</h2><p class=\"muted small\">Elige la ruta y marca a los socios. Se guarda al instante y la ven en color en su carné.</p><label>Ruta<select id=\"attendance-route\"></select></label><p id=\"attendance-count\" class=\"muted small\" role=\"status\"></p><div id=\"attendance-list\" class=\"checks\"></div></section><div class=\"grid\"><section class=\"panel\"><h2>Crear o editar ruta</h2><form id=\"route-form\"><label>Elegir ruta<select id=\"known\"><option value=\"\">Nueva ruta</option></select></label><label>Fecha<input id=\"date\" type=\"date\" required></label><label>Nombre<input id=\"title\" maxlength=\"100\" required></label><label>Recorrido y descripción<textarea id=\"summary\" maxlength=\"500\" rows=\"4\"></textarea></label><label class=\"check\"><input id=\"published\" type=\"checkbox\" checked> Publicar ficha (para rutas sin fotos)</label><label>Duración del nuevo código<select id=\"days\"><option value=\"1\">24 horas</option><option value=\"3\">3 días</option><option value=\"7\">7 días</option></select></label><div class=\"row\"><button type=\"submit\" value=\"save\">Guardar ruta</button><button type=\"submit\" value=\"code\" class=\"secondary\">Guardar y generar código</button></div></form><p class=\"muted small\">Guardar una ruta no cambia su código. Generar otro código invalida el anterior. Archivar oculta la ruta y sus fotos de la web.</p></section><section class=\"panel\"><h2>Rutas y código para las fotos</h2><div id=\"route-list\" class=\"list\"></div></section></div></section>\n<section id=\"view-content\" hidden><section class=\"panel\"><h2>Próxima salida</h2><form id=\"event-form\"><input type=\"hidden\" id=\"event-id\"><label>Tipo<select id=\"event-kind\"><option value=\"route\">Ruta</option><option value=\"event\">Otro evento</option></select></label><label>Fecha<input type=\"date\" id=\"event-date\" required></label><label>Nombre<input id=\"event-title\" maxlength=\"100\" required></label><label>Descripción<textarea id=\"event-details\" rows=\"4\" maxlength=\"600\" required></textarea></label><fieldset id=\"event-route\" class=\"route-fields\"><legend>Datos de la ruta</legend><p class=\"muted small\">No pongas la hora ni el punto de salida: eso va en el grupo de WhatsApp.</p><label>Puntos de interés, en orden (uno por línea, máximo 8)<textarea id=\"event-stops\" rows=\"4\" required></textarea></label><label>Final de la ruta<input id=\"event-finish\" maxlength=\"80\" required></label><label>Kilómetros aproximados<input type=\"number\" id=\"event-km\" min=\"1\" max=\"999\" step=\"1\" required></label><label>Duración aproximada en horas<input type=\"number\" id=\"event-hours\" min=\"0.5\" max=\"24\" step=\"0.5\" required></label><label>Dificultad<select id=\"event-level\"><option value=\"facil\">Fácil</option><option value=\"medio\">Media</option><option value=\"experiencia\">Con experiencia</option></select></label><button type=\"button\" class=\"secondary\" id=\"event-map\">Probar el mapa ↗</button><p class=\"muted small\">El mapa empieza en el primer punto de interés y termina en el final. Si Google no encuentra un sitio, añade el pueblo.</p></fieldset><label class=\"check\"><input type=\"checkbox\" id=\"event-active\" checked> Publicar en la web</label><div class=\"row\"><button>Guardar</button><button id=\"new-event\" type=\"button\" class=\"secondary\">Nuevo</button></div></form><h2 class=\"sub\">Ya guardadas</h2><div id=\"event-list\" class=\"list content-list\"></div></section></section>\n<section id=\"view-notice\" hidden><section class=\"panel\"><h2>Aviso en la web</h2><form id=\"notice-form\"><label class=\"check\"><input type=\"checkbox\" id=\"notice-enabled\"> Mostrar aviso durante las fechas elegidas</label><label>Desde<input type=\"date\" id=\"notice-start\" required></label><label>Hasta (inclusive)<input type=\"date\" id=\"notice-end\" required></label><label>Texto del banner<input id=\"notice-banner\" maxlength=\"65\" required></label><label>Título del comunicado<input id=\"notice-title\" maxlength=\"100\" required></label><label>Mensaje<textarea id=\"notice-body\" rows=\"8\" maxlength=\"1200\" required></textarea></label><button>Guardar aviso</button></form><p class=\"muted small\">El aviso se abre al entrar en la web y se puede volver a abrir desde el banner.</p></section></section>\n<section id=\"view-members\" hidden><div class=\"grid\"><section class=\"panel\"><div class=\"pagehead\"><h2>Socios</h2><button type=\"button\" id=\"member-new\">+ Nuevo socio</button></div><div id=\"member-check-result\" role=\"status\" class=\"notice\" hidden></div><label>Buscar<input type=\"search\" id=\"member-search\" placeholder=\"Nombre, número o moto\" autocomplete=\"off\"></label><label>Mostrar<select id=\"fee-filter\"><option value=\"\">Todos los socios</option><option value=\"expired\">Caducados</option><option value=\"soon\">Caducan pronto</option><option value=\"pending\">Cuota pendiente</option><option value=\"ok\">Al día</option><option value=\"pack\">Con pack por entregar</option><option value=\"minor\">Menores sin autorización</option></select></label><p id=\"fee-summary\" class=\"muted small\"></p><div id=\"members-list\" class=\"list\"></div></section><section class=\"panel\"><p id=\"member-empty\" class=\"muted\">Elige un socio de la lista o pulsa «Nuevo socio».</p><div id=\"member-sheet\" hidden><h2 id=\"member-heading\">Socio nuevo</h2><form id=\"member-form\"><input type=\"hidden\" id=\"member-id\" value=\"new\"><label>Número de socio<input id=\"member-number\" maxlength=\"20\" required></label><label>Nombre<input id=\"member-name\" maxlength=\"100\" required></label><label>Moto<input id=\"member-bike\" maxlength=\"100\" required></label><label>Localidad (opcional)<input id=\"member-zone\" maxlength=\"80\"></label><label>Modalidad<select id=\"member-premium\"><option value=\"0\">Socio</option><option value=\"1\">Socio Plus</option></select></label><label class=\"check\"><input type=\"checkbox\" id=\"member-anniversary\"> Insignia de un año</label><label class=\"check\"><input type=\"checkbox\" id=\"member-demo\"> Es una ficha de prueba</label><label class=\"check\"><input type=\"checkbox\" id=\"member-active\" checked> Socio activo</label><div class=\"row\"><button>Guardar ficha</button></div></form><div id=\"member-actions\" hidden><button type=\"button\" id=\"member-preview\">Ver su carné</button><details class=\"fold\" id=\"fold-fees\" open><summary>Cuotas</summary><div><p id=\"member-fee-status\" class=\"fee-badge\" role=\"status\"></p><p class=\"muted small\">Marca una estación cuando la haya pagado. Se guarda al instante. La web no cobra nada.</p><div id=\"member-fees\" class=\"list\"></div></div></details><details class=\"fold\" id=\"fold-access\"><summary>PIN y tarjeta NFC</summary><div><p id=\"member-key-output\" class=\"notice\" hidden></p><div class=\"row\"><button id=\"member-key\" class=\"secondary\">Generar PIN de 6 cifras</button><button id=\"member-revoke\" class=\"danger\">Revocar PIN</button><button id=\"member-card-copy\" class=\"secondary\">Copiar enlace NFC</button><button id=\"member-card-reset\" class=\"secondary\">Renovar enlace NFC</button></div></div></details><details class=\"fold\" id=\"fold-details\"><summary>Experiencia, pack y dibujo del carné</summary><div><form id=\"details-form\"><label>Tiempo conduciendo<input id=\"details-experience\" maxlength=\"80\" placeholder=\"Ej. 6 meses\"></label><label>¿Ha salido en grupo?<select id=\"details-grouped\"><option value=\"\">Sin indicar</option><option value=\"si\">Sí</option><option value=\"no\">No</option></select></label><label>Rutas recomendadas<select id=\"details-level\"><option value=\"\">Sin valorar</option><option value=\"facil\">Fáciles</option><option value=\"medio\">Hasta dificultad media</option><option value=\"experiencia\">Todas</option></select></label><label>Notas privadas (el socio no las ve)<textarea id=\"details-notes\" rows=\"3\" maxlength=\"1000\"></textarea></label><p class=\"muted small\">Escribe solo lo necesario para las rutas. Evita datos de salud.</p><label>Formato del carné<select id=\"details-look\"><option value=\"chico\">Chico</option><option value=\"chica\">Chica</option></select></label><label>Tipo de moto del dibujo<select id=\"details-kind\"><option value=\"\">Automático, según el modelo</option><option value=\"naked\">Naked</option><option value=\"deportiva\">Deportiva</option><option value=\"trail\">Trail</option><option value=\"custom\">Custom</option><option value=\"scooter\">Scooter</option><option value=\"clasica\">Clásica</option></select></label><div id=\"hoodie-fields\"><label>Talla de la sudadera<select id=\"details-size\"><option value=\"\">Sin indicar</option><option>XS</option><option>S</option><option>M</option><option>L</option><option>XL</option><option>XXL</option><option>3XL</option></select></label><label>Nombre en la sudadera<input id=\"details-print\" maxlength=\"20\"></label></div><p><strong>Entregado</strong></p><label class=\"check\"><input type=\"checkbox\" id=\"details-pack\"> <span>Pack de bienvenida</span></label><label class=\"check\"><input type=\"checkbox\" id=\"details-keychain\"> <span>Llavero</span></label><label class=\"check\" id=\"hoodie-check\"><input type=\"checkbox\" id=\"details-hoodie\"> <span>Sudadera personalizada</span></label><button>Guardar datos</button></form></div></details><details class=\"fold\" id=\"fold-attendance\"><summary>Rutas a las que ha venido</summary><div><p class=\"muted small\">Marca una ruta para registrar la asistencia de este socio. Se guarda al instante.</p><div id=\"member-attendance\" class=\"list\"></div></div></details><details class=\"fold\" id=\"fold-emergency\"><summary>Contacto de emergencia</summary><div><p id=\"emergency-info\" class=\"muted small\"></p><button type=\"button\" class=\"secondary\" id=\"emergency-show\">Mostrar o editar</button><form id=\"emergency-form\" hidden><label>Nombre<input id=\"emergency-name\" maxlength=\"80\" required autocomplete=\"off\"></label><label>Relación (opcional)<input id=\"emergency-relation\" maxlength=\"40\" placeholder=\"Ej. hermana\" autocomplete=\"off\"></label><label>Teléfono<input id=\"emergency-phone\" type=\"tel\" maxlength=\"20\" required autocomplete=\"off\"></label><label class=\"check\"><input type=\"checkbox\" id=\"emergency-consent\" required> <span>El socio me ha dado permiso y su contacto lo sabe</span></label><div class=\"row\"><button>Guardar contacto</button><button type=\"button\" class=\"secondary\" id=\"emergency-hide\">Ocultar</button><button type=\"button\" class=\"danger\" id=\"emergency-remove\">Borrar contacto</button></div></form></div></details><details class=\"fold\" id=\"fold-minor\"><summary>Menor de edad</summary><div><p id=\"minor-warning\" class=\"notice error\" role=\"status\" hidden>Falta la autorización de su padre, madre o tutor legal.</p><label class=\"check\"><input type=\"checkbox\" id=\"minor-on\"> <span>Es menor de 18 años</span></label><label class=\"check\" id=\"minor-auth-field\" hidden><input type=\"checkbox\" id=\"minor-auth\"> <span>Autorización recibida</span></label><p class=\"muted small\">Se guarda al instante. Edad mínima: 16 años. Aquí solo se apunta que tienes la autorización; no se guarda el documento. Quita la marca cuando cumpla 18.</p></div></details><details class=\"fold\" id=\"fold-delete\"><summary>Borrar socio</summary><div><p class=\"muted small\">Borra su ficha, cuotas, historial, valoraciones, pack, notas, contacto y accesos. No se puede recuperar. Si solo deja de venir un tiempo, desmarca Socio activo.</p><button type=\"button\" class=\"danger\" id=\"delete-open\">Borrar socio</button><form id=\"delete-form\" hidden><p id=\"delete-photos\" class=\"notice\"></p><label>Escribe el número de socio para confirmar<input id=\"delete-number\" maxlength=\"20\" required autocomplete=\"off\"></label><div class=\"row\"><button class=\"danger\">Borrar definitivamente</button><button type=\"button\" class=\"secondary\" id=\"delete-cancel\">Cancelar</button></div></form></div></details></div></div></section></div><details class=\"panel fold\"><summary>Valoraciones de las rutas</summary><div><label>Filtrar por ruta<select id=\"rating-filter\"><option value=\"\">Todas las rutas</option></select></label><label class=\"check\"><input type=\"checkbox\" id=\"rating-demo\"> Incluir valoraciones de demostración</label><p id=\"rating-summary\" class=\"muted\"></p><div id=\"rating-list\" class=\"list\"></div></div></details><p><button class=\"secondary\" type=\"button\" id=\"member-check\">Comprobar que el acceso de socios funciona</button></p></section><section id=\"view-partners\" hidden><div class=\"grid\"><section class=\"panel\"><h2>Colaborador y descuento</h2><form id=\"partner-form\"><input type=\"hidden\" id=\"partner-id\"><label>Colaborador<input id=\"partner-name\" maxlength=\"80\" required></label><label>Descuento<input id=\"partner-offer\" maxlength=\"120\" required placeholder=\"Ej. 10 % en aceite y filtros\"></label><label>Cómo usarlo (solo con la cuota al día)<textarea id=\"partner-how\" rows=\"3\" maxlength=\"300\" placeholder=\"Ej. Enseña tu carné antes de pagar\"></textarea></label><label>Web (opcional)<input type=\"url\" id=\"partner-url\" maxlength=\"300\" placeholder=\"https://\"></label><label>Válido hasta (opcional)<input type=\"date\" id=\"partner-until\"></label><label class=\"check\"><input type=\"checkbox\" id=\"partner-plus\"> Solo para Socio Plus</label><label class=\"check\"><input type=\"checkbox\" id=\"partner-active\" checked> Mostrar a los socios</label><div class=\"row\"><button>Guardar</button><button type=\"button\" class=\"secondary\" id=\"partner-new\">Nuevo</button></div></form></section><section class=\"panel\"><h2>Colaboradores</h2><p class=\"muted small\">Solo se ven en el área privada de los socios.</p><div id=\"partner-list\" class=\"list\"></div></section></div></section><dialog id=\"photo-editor\" class=\"editor\"><form id=\"photo-form\"><div class=\"pagehead\"><h2 id=\"editor-title\">Editar fotografía</h2><button type=\"button\" class=\"secondary\" id=\"editor-close\" aria-label=\"Cerrar\">×</button></div><div class=\"editor-preview\"><img id=\"editor-image\" alt=\"Vista previa\"></div><div class=\"row rotate\"><button type=\"button\" class=\"secondary\" id=\"rotate-left\">↶ Girar</button><button type=\"button\" class=\"secondary\" id=\"rotate-right\">Girar ↷</button></div><label>Imagen nueva (opcional al editar)<input type=\"file\" id=\"photo-file\" accept=\"image/*\"></label><label>Ruta<select id=\"photo-date\" required></select></label><label>Pie de foto<textarea id=\"photo-caption\" maxlength=\"300\" rows=\"2\"></textarea></label><label>Texto alternativo (describe la imagen)<input id=\"photo-alt\" maxlength=\"180\"></label><p class=\"muted small\" id=\"editor-help\">Al sustituir o girar una imagen se optimiza para la web.</p><p id=\"editor-status\" role=\"status\" class=\"notice\" hidden></p><div class=\"row\"><button id=\"photo-submit\">Guardar cambios</button><button type=\"button\" id=\"photo-cancel\" class=\"secondary\">Cancelar</button></div></form></dialog>",'/admin-panel.js');
async function bytes(req,max){const len=Number(req.headers.get("content-length"));if(len>max)throw new Error("too large");const reader=req.body?.getReader();if(!reader)return new Uint8Array();let chunks=[],size=0;try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>max){await reader.cancel();throw new Error("too large");}chunks.push(value);}}finally{reader.releaseLock();}const result=new Uint8Array(size);let offset=0;for(const c of chunks){result.set(c,offset);offset+=c.length;}return result;}
async function smallJSON(req){return JSON.parse(new TextDecoder().decode(await bytes(req,8192)));}
function codeFrom(v){return typeof v==='string'?v.toUpperCase().replace(/[\s-]/g,'').slice(0,64):'';}
async function activeRoute(env,v){const code=codeFrom(v);if(!/^[A-F0-9]{16}$/.test(code))return null;return env.DB.prepare("SELECT r.date,r.title FROM routes r LEFT JOIN route_visibility v ON r.date=v.date WHERE r.code=? AND r.expires>? AND COALESCE(v.hidden,0)=0").bind(code,now()).first();}
function imageResponse(row){return new Response(new Uint8Array(row.data),{headers:{...headers,"Content-Type":"image/jpeg","Content-Disposition":"inline"}});}

async function allRoutes(env){
 const stored=(await env.DB.prepare("SELECT r.date,r.title,r.summary,r.code,r.expires,r.published,COALESCE(v.hidden,0) AS hidden,(SELECT count(*) FROM photos p LEFT JOIN photo_details d ON p.id=d.id WHERE p.route_date=r.date AND p.status='pending' AND COALESCE(d.trashed,0)=0) AS pending,(SELECT count(*) FROM photos p LEFT JOIN photo_details d ON p.id=d.id WHERE p.route_date=r.date AND p.status='approved' AND COALESCE(d.trashed,0)=0) AS approved FROM routes r LEFT JOIN route_visibility v ON v.date=r.date ORDER BY r.date DESC").all()).results;
 const byDate=new Map(LEGACY_ROUTES.map(r=>[r.date,{...r,code:"",expires:0,published:0,pending:0,approved:0,hidden:0,legacy:true}]));
 for(const r of stored){const old=byDate.get(r.date);byDate.set(r.date,{...old,...r,summary:r.summary??old?.summary??"",legacy:!!old});}
 return [...byDate.values()].sort((a,b)=>b.date.localeCompare(a.date));
}
async function ensureRoute(env,date){
 const existing=await env.DB.prepare("SELECT date FROM routes WHERE date=?").bind(date).first();
 if(existing)return true;
 const r=LEGACY_ROUTES.find(x=>x.date===date);
 if(!r)return false;
 await env.DB.prepare("INSERT OR IGNORE INTO routes(date,title,summary,code,expires,published) VALUES(?,?,?,?,0,0)").bind(date,r.title,r.summary,rand(8).toUpperCase()).run();return true;
}
async function routeHidden(env,date){return (await env.DB.prepare("SELECT hidden FROM route_visibility WHERE date=?").bind(date).first())?.hidden===1;}
async function legacyList(env){
 const edits=(await env.DB.prepare("SELECT id,route_date,caption,alt,hidden,replacement IS NOT NULL AS replaced FROM legacy_edits").all()).results;
 const map=new Map(edits.map(e=>[e.id,e]));
 return LEGACY_PHOTOS.map(p=>{const e=map.get(p.id);return {...p,route_date:e?.route_date||p.date,caption:e?.caption||"",alt:e?.alt||p.alt,hidden:e?.hidden||0,replaced:e?.replaced||0};});
}
async function adminImageJSON(req){
 const o=JSON.parse(new TextDecoder().decode(await bytes(req,900000)));
 let b=null;
 if(o.image!=null){
   if(typeof o.image!=="string"||o.image.length>800000)throw Error("bad image");
   b=Uint8Array.from(atob(o.image),c=>c.charCodeAt(0));
   if(b.length>MAX_BYTES||b.length<32||b[0]!==255||b[1]!==216||b[2]!==255||b[b.length-2]!==255||b[b.length-1]!==217)throw Error("bad image");
 }
 return {o,b};
}
async function adminSavePhoto(req,env){
 let o,b;try{({o,b}=await adminImageJSON(req));}catch{return error("Imagen o datos no válidos.",400);}
 const date=o.route_date,caption=trim(o.caption,300),alt=trim(o.alt,180);
 if(!dateOK(date)||!await ensureRoute(env,date))return error("Selecciona una ruta existente.");
 if(o.id==="new"){
   if(!b)return error("Selecciona una fotografía.");
   const id=rand(16);
   try{await env.DB.batch([env.DB.prepare("INSERT INTO photos VALUES(?,?,?,'pending',?,?)").bind(id,date,"Administración",b.buffer,now()),env.DB.prepare("INSERT INTO photo_details(id,caption,alt) VALUES(?,?,?)").bind(id,caption,alt)]);}catch(e){if(String(e).includes("photo quota"))return error("Álbum o almacenamiento lleno.",409);throw e;}
   return json({ok:true,id});
 }
 if(/^old-\d{2}$/.test(o.id||"")){
   const p=LEGACY_PHOTOS.find(x=>x.id===o.id);if(!p)return error("Fotografía no encontrada.",404);
   await env.DB.prepare("INSERT INTO legacy_edits(id,route_date,caption,alt,hidden,replacement) VALUES(?,?,?,?,0,?) ON CONFLICT(id) DO UPDATE SET route_date=excluded.route_date,caption=excluded.caption,alt=excluded.alt,replacement=COALESCE(excluded.replacement,legacy_edits.replacement)").bind(p.id,date,caption,alt,b?b.buffer:null).run();
   return json({ok:true});
 }
 if(!/^[a-f0-9]{32}$/.test(o.id||""))return error("Fotografía no encontrada.",404);
 const p=await env.DB.prepare("SELECT id FROM photos WHERE id=?").bind(o.id).first();if(!p)return error("Fotografía no encontrada.",404);
 try{await env.DB.batch([env.DB.prepare("UPDATE photos SET route_date=?,data=COALESCE(?,data) WHERE id=?").bind(date,b?b.buffer:null,o.id),env.DB.prepare("INSERT INTO photo_details(id,caption,alt) VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET caption=excluded.caption,alt=excluded.alt").bind(o.id,caption,alt)]);}catch(e){if(String(e).includes("photo quota"))return error("La ruta de destino está llena.",409);throw e;}
 return json({ok:true});
}
// Próximas rutas: nunca se guarda ni se publica la hora ni el punto de salida.
const EVENT_SQL="SELECT e.id,e.date,e.title,e.details,e.active,x.stops,x.finish,x.km,x.minutes,x.level FROM site_events e LEFT JOIN event_routes x ON x.event_id=e.id ";
const eventRow=({stops,finish,km,minutes,level,...e})=>({...e,route:stops?{stops:JSON.parse(stops),finish,km,minutes,level}:null});
function routeInput(r){
 if(!r||typeof r!=="object"||!Array.isArray(r.stops))return null;
 const stops=r.stops.map(s=>trim(s,80)).filter(Boolean),finish=trim(r.finish,80);
 if(!stops.length||stops.length>8||!finish||!Number.isInteger(r.km)||r.km<1||r.km>999||!Number.isInteger(r.minutes)||r.minutes<15||r.minutes>1440||!["facil","medio","experiencia"].includes(r.level))return null;
 return {stops,finish,km:r.km,minutes:r.minutes,level:r.level};
}
async function adminExtra(req,env,u,p,m){
 if(m==="POST"&&p==="/api/admin/route-save"){
   const o=await smallJSON(req),date=o.date,title=trim(o.title,100),summary=trim(o.summary,500);
   if(!dateOK(date)||!title)return error("Introduce fecha y nombre válidos.");
   await env.DB.prepare("INSERT INTO routes(date,title,summary,code,expires,published) VALUES(?,?,?,?,0,?) ON CONFLICT(date) DO UPDATE SET title=excluded.title,summary=excluded.summary,published=excluded.published").bind(date,title,summary,rand(8).toUpperCase(),o.published===true?1:0).run();
   return json({ok:true});
 }
 if(m==="POST"&&p==="/api/admin/route-visibility"){
   const o=await smallJSON(req);if(!dateOK(o.date)||!await ensureRoute(env,o.date))return error("Ruta no encontrada.");
   const hidden=o.hidden===true?1:0;
   await env.DB.batch([env.DB.prepare("INSERT INTO route_visibility(date,hidden) VALUES(?,?) ON CONFLICT(date) DO UPDATE SET hidden=excluded.hidden").bind(o.date,hidden),env.DB.prepare("UPDATE routes SET expires=CASE WHEN ?=1 THEN 0 ELSE expires END WHERE date=?").bind(hidden,o.date)]);
   return json({ok:true});
 }
 if(m==="GET"&&p==="/api/admin/legacy")return json({photos:await legacyList(env)});
 if(m==="GET"&&p.startsWith("/api/admin/legacy-photo/")){
   const id=p.split("/").pop(),old=LEGACY_PHOTOS.find(x=>x.id===id);if(!old)return error("Foto no encontrada.",404);
   const row=await env.DB.prepare("SELECT replacement AS data FROM legacy_edits WHERE id=? AND replacement IS NOT NULL").bind(id).first();
   if(row)return imageResponse(row);
   const url=new URL(old.path,u.origin);const asset=await env.ASSETS.fetch(new Request(url,req));return new Response(asset.body,{status:asset.status,headers:{...headers,"Content-Type":asset.headers.get("Content-Type")||"image/webp"}});
 }
 if(m==="POST"&&p==="/api/admin/legacy-visibility"){
   const o=await smallJSON(req),old=LEGACY_PHOTOS.find(x=>x.id===o.id);if(!old)return error("Foto no encontrada.",404);
   await env.DB.prepare("INSERT INTO legacy_edits(id,route_date,alt,hidden) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET hidden=excluded.hidden").bind(old.id,old.date,old.alt,o.hidden===true?1:0).run();return json({ok:true});
 }
 if(m==="POST"&&p==="/api/admin/photo-save")return adminSavePhoto(req,env);
 if(m==="GET"&&p==="/api/admin/content"){
   const events=(await env.DB.prepare(EVENT_SQL+"ORDER BY e.date DESC").all()).results.map(eventRow);
   const notice=await env.DB.prepare("SELECT * FROM site_notice WHERE id=1").first();
   return json({events,notice});
 }
 if(m==="POST"&&p==="/api/admin/event-save"){
   const o=await smallJSON(req),title=trim(o.title,100),date=o.date,details=trim(o.details,600);if(!title||!dateOK(date)||!details)return error("Introduce el nombre, fecha y detalles.");
   const route=o.route==null?null:routeInput(o.route);if(o.route!=null&&!route)return error("Revisa la ruta: de 1 a 8 puntos de interés, final, kilómetros, duración y nivel.");
   const id=/^[a-f0-9]{32}$/.test(o.id||"")?o.id:rand(16);
   await env.DB.batch([env.DB.prepare("INSERT INTO site_events(id,date,title,details,active) VALUES(?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET date=excluded.date,title=excluded.title,details=excluded.details,active=excluded.active").bind(id,date,title,details,o.active===true?1:0),
    route?env.DB.prepare("INSERT INTO event_routes(event_id,stops,finish,km,minutes,level) VALUES(?,?,?,?,?,?) ON CONFLICT(event_id) DO UPDATE SET stops=excluded.stops,finish=excluded.finish,km=excluded.km,minutes=excluded.minutes,level=excluded.level").bind(id,JSON.stringify(route.stops),route.finish,route.km,route.minutes,route.level):env.DB.prepare("DELETE FROM event_routes WHERE event_id=?").bind(id)]);
   return json({ok:true,id});
 }
 if(m==="POST"&&p==="/api/admin/event-visibility"){
   const o=await smallJSON(req);if(!/^[a-f0-9]{32}$/.test(o.id||""))return error("Evento no válido.");
   await env.DB.prepare("UPDATE site_events SET active=? WHERE id=?").bind(o.active===true?1:0,o.id).run();return json({ok:true});
 }
 if(m==="POST"&&p==="/api/admin/notice-save"){
   const o=await smallJSON(req),start=o.start,end=o.end,banner=trim(o.banner,65),title=trim(o.title,100),body=trim(o.body,1200);
   if(!dateOK(start)||!dateOK(end)||start>end||!banner||!title||!body)return error("Revisa las fechas y el texto del aviso.");
   await env.DB.prepare("INSERT INTO site_notice VALUES(1,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET enabled=excluded.enabled,start=excluded.start,end=excluded.end,banner=excluded.banner,title=excluded.title,body=excluded.body,updated=excluded.updated").bind(o.enabled===true?1:0,start,end,banner,title,body,now()).run();return json({ok:true});
 }
 return null;
}
async function publicGallery(env){
 const routes=(await env.DB.prepare("SELECT r.date,r.title,r.summary,r.published,COALESCE(v.hidden,0) AS hidden FROM routes r LEFT JOIN route_visibility v ON r.date=v.date WHERE r.published=1 OR COALESCE(v.hidden,0)=1 OR EXISTS(SELECT 1 FROM route_visibility v2 WHERE v2.date=r.date AND v2.hidden=0 AND r.published=1) OR EXISTS(SELECT 1 FROM photos p LEFT JOIN photo_details d ON p.id=d.id WHERE p.route_date=r.date AND p.status='approved' AND COALESCE(d.trashed,0)=0) OR EXISTS(SELECT 1 FROM legacy_edits e WHERE e.route_date=r.date AND e.hidden=0) ORDER BY r.date DESC").all()).results;
 const photos=(await env.DB.prepare("SELECT p.id,p.route_date,COALESCE(d.caption,'') AS caption,COALESCE(d.alt,'') AS alt FROM photos p LEFT JOIN photo_details d ON p.id=d.id LEFT JOIN route_visibility v ON p.route_date=v.date WHERE p.status='approved' AND COALESCE(d.trashed,0)=0 AND COALESCE(v.hidden,0)=0 ORDER BY p.created DESC").all()).results;
 const edits=(await env.DB.prepare("SELECT id,route_date,caption,alt,hidden,replacement IS NOT NULL AS replaced FROM legacy_edits").all()).results;
 const legacy=edits.flatMap(e=>{const p=LEGACY_PHOTOS.find(x=>x.id===e.id);return p?[{...p,...e,alt:e.alt||p.alt}]:[];});
 const events=(await env.DB.prepare(EVENT_SQL+"WHERE e.active=1 ORDER BY e.date ASC").all()).results.map(eventRow).map(({active,...e})=>e);
 const notice=await env.DB.prepare("SELECT enabled,start,end,banner,title,body,updated FROM site_notice WHERE id=1").first();
 return json({routes,photos,legacy,events,notice});
}
async function publicLegacy(req,env,u,p){
 let decoded;try{decoded=decodeURIComponent(p);}catch{return error("Foto no encontrada.",404);}
 const old=LEGACY_PHOTOS.find(x=>x.path===decoded);
 if(!old)return env.ASSETS.fetch(req);
 await setup(env);
 const edit=await env.DB.prepare("SELECT route_date,hidden,replacement AS data FROM legacy_edits WHERE id=?").bind(old.id).first();
 if(edit?.hidden||await routeHidden(env,edit?.route_date||old.date))return error("Foto no disponible.",404);
 if(edit?.data)return imageResponse(edit);
 return env.ASSETS.fetch(req);
}

const htmlEscape=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const memberIdOK=v=>typeof v==="string"&&/^[a-f0-9]{32}$/.test(v);
const memberCookie=req=>{for(const part of (req.headers.get("Cookie")||"").split(";")){const match=part.trim().match(/^__Host-madmember=([a-f0-9]{64})$/);if(match)return match[1];}return undefined;};
const memberCookieHeader=(t,age)=>"__Host-madmember="+t+"; Path=/; Max-Age="+age+"; Secure; HttpOnly; SameSite=Strict";
// Cuotas por estación. Para cambiar cuándo empieza cada una, edita solo estas fechas (mes-día).
const SEASONS=[["Primavera","03-21"],["Verano","06-21"],["Otoño","09-21"],["Invierno","12-21"]];
const FEE_WARNING_DAYS=14;
const madridDay=()=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Madrid",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(now()));
const seasonStart=n=>Math.floor(n/4)+"-"+SEASONS[n%4][1];
const seasonId=n=>Math.floor(n/4)+"-"+(n%4+1);
const seasonNumber=id=>{const x=/^(\d{4})-([1-4])$/.exec(id||"");return x?Number(x[1])*4+Number(x[2])-1:null;};
function seasonAt(day){const y=Number(day.slice(0,4)),i=SEASONS.findLastIndex(s=>s[1]<=day.slice(5));return i<0?y*4-1:y*4+i;}
function seasonInfo(n){const y=Math.floor(n/4),end=new Date(Date.parse(seasonStart(n+1))-86400000).toISOString().slice(0,10);return {id:seasonId(n),label:SEASONS[n%4][0]+" "+y+(n%4===3?"-"+String(y+1).slice(2):""),start:seasonStart(n),end};}
function feeStatus(ids,day=madridDay()){
 const paid=new Set(ids.map(seasonNumber)),current=seasonAt(day);
 if(paid.has(current)){let last=current;while(paid.has(last+1))last++;const until=seasonInfo(last).end,days=Math.round((Date.parse(until)-Date.parse(day))/86400000);return {state:days<=FEE_WARNING_DAYS?"soon":"ok",label:days<=FEE_WARNING_DAYS?"Caduca pronto":"Al día",until,days};}
 const past=[...paid].filter(n=>n<current);
 return past.length?{state:"expired",label:"Caducado",until:seasonInfo(Math.max(...past)).end,days:0}:{state:"pending",label:"Cuota pendiente",until:null,days:0};
}
async function memberFees(env,id){return (await env.DB.prepare("SELECT season FROM member_fees WHERE member_id=? ORDER BY season").bind(id).all()).results.map(r=>r.season);}
function feeSeasons(ids){const current=seasonAt(madridDay()),wanted=new Set([-1,0,1,2,3].map(d=>current+d));for(const id of ids)wanted.add(seasonNumber(id));return [...wanted].sort((x,y)=>x-y).map(n=>({...seasonInfo(n),paid:ids.includes(seasonId(n)),current:n===current}));}
const SIZES=["","XS","S","M","L","XL","XXL","3XL"];
// Solo estos campos del pack llegan al socio. Experiencia, nivel y notas son internos.
// Dibujo del carné. Con el tipo vacío, se deduce del modelo de moto.
async function memberStyle(env,id){return (await env.DB.prepare("SELECT look,kind FROM member_style WHERE member_id=?").bind(id).first())||{look:"chico",kind:""};}
const styleOK=o=>Object.hasOwn(LOOKS,o.look)&&(o.kind===""||Object.hasOwn(KINDS,o.kind));
const saveStyle=(env,id,o)=>env.DB.prepare("INSERT INTO member_style(member_id,look,kind) VALUES(?,?,?) ON CONFLICT(member_id) DO UPDATE SET look=excluded.look,kind=excluded.kind").bind(id,o.look,o.kind);
async function memberPack(env,id){return (await env.DB.prepare("SELECT size,print,pack_at,keychain_at,hoodie_at FROM member_details WHERE member_id=?").bind(id).first())||{size:"",print:"",pack_at:"",keychain_at:"",hoodie_at:""};}
const packItems=(pack,plus)=>[["Pack de bienvenida",pack.pack_at],["Llavero",pack.keychain_at],...(plus?[["Sudadera personalizada",pack.hoodie_at]]:[])];
async function memberInternal(env,id){return (await env.DB.prepare("SELECT experience,grouped,level,notes FROM member_details WHERE member_id=?").bind(id).first())||{experience:"",grouped:"",level:"",notes:""};}
async function memberEmergency(env,id){return env.DB.prepare("SELECT name,relation,phone FROM member_emergency WHERE member_id=?").bind(id).first();}
const photoAuthor=m=>trim(m.name,50)+(m.demo?" (prueba)":"");
// Las fotos solo llevan el nombre de quien las envió: el recuento es por nombre y sirve para revisarlas a mano.
async function memberPhotos(env,m){const r=await env.DB.prepare("SELECT COALESCE(SUM(p.status='approved' AND COALESCE(d.trashed,0)=0),0) AS approved,COALESCE(SUM(p.status='pending' AND COALESCE(d.trashed,0)=0),0) AS pending,COALESCE(SUM(COALESCE(d.trashed,0)=1),0) AS trash FROM photos p LEFT JOIN photo_details d ON p.id=d.id WHERE p.author=?").bind(photoAuthor(m)).first();return {author:photoAuthor(m),approved:r.approved,pending:r.pending,trash:r.trash};}
// Menores de 18: hay fila solo si lo es. auth_at es el día en que se recibió la autorización.
async function memberMinor(env,id){const r=await env.DB.prepare("SELECT auth_at FROM member_minors WHERE member_id=?").bind(id).first();return {minor:!!r,auth_at:r?.auth_at||""};}
const emergencyInput=o=>{const name=trim(o.name,80),relation=trim(o.relation,40),phone=trim(o.phone,20);return !name||!/^\+?[0-9 ]{9,20}$/.test(phone)||phone.replace(/\D/g,"").length<9?null:{name,relation,phone};};
const saveEmergency=(env,id,e)=>env.DB.prepare("INSERT INTO member_emergency(member_id,name,relation,phone,consent_at) VALUES(?,?,?,?,?) ON CONFLICT(member_id) DO UPDATE SET name=excluded.name,relation=excluded.relation,phone=excluded.phone,consent_at=excluded.consent_at").bind(id,e.name,e.relation,e.phone,now()).run();
const dropEmergency=(env,id)=>env.DB.prepare("DELETE FROM member_emergency WHERE member_id=?").bind(id).run();
// Sin cuota vigente se ven los colaboradores, pero no cómo usar el descuento.
async function memberPartners(env,plus,valid){return (await env.DB.prepare("SELECT name,offer,how,url,until,plus FROM partners WHERE active=1 AND (until='' OR until>=?) AND (plus=0 OR ?=1) ORDER BY name COLLATE NOCASE").bind(madridDay(),plus?1:0).all()).results.map(x=>valid?x:{...x,how:"",url:""});}
const memberCols="id,number,name,bike,zone,premium,anniversary,demo,active,card,key_hash IS NOT NULL AS enabled";
async function getMember(env,id){return env.DB.prepare("SELECT "+memberCols+" FROM member_profiles WHERE id=?").bind(id).first();}
async function memberProfile(env,id){const member=await getMember(env,id);if(!member)return null;const routes=(await env.DB.prepare("SELECT r.date,r.title,r.summary,v.score,v.comment FROM member_attendance a JOIN routes r ON a.route_date=r.date LEFT JOIN member_route_ratings v ON v.route_date=a.route_date AND v.member_id=a.member_id WHERE a.member_id=? ORDER BY r.date DESC").bind(id).all()).results;const fees=await memberFees(env,id),pack=await memberPack(env,id),fee=feeStatus(fees),valid=fee.state==="ok"||fee.state==="soon";return {member,style:await memberStyle(env,id),routes,pack,partners:await memberPartners(env,member.premium,valid),fee,seasons:feeSeasons(fees)};}
async function memberAuth(req,env){return (await memberSession(req,env))?.id||null;}
async function memberSession(req,env){const t=memberCookie(req);if(!t)return null;const token=hex(await hash(t)),stamp=now();const row=await env.DB.prepare("SELECT p.id,'pin' AS via FROM member_sessions s JOIN member_profiles p ON p.id=s.member_id WHERE s.token_hash=? AND s.expires>? AND p.active=1 AND p.key_hash IS NOT NULL UNION ALL SELECT p.id,'nfc' AS via FROM member_nfc_sessions s JOIN member_profiles p ON p.id=s.member_id AND p.card=s.card WHERE s.token_hash=? AND s.expires>? AND p.active=1 LIMIT 1").bind(token,stamp,token,stamp).first();return row||null;}
function pinGenerate(){let n;const a=new Uint32Array(1),span=900000,cap=Math.floor(4294967296/span)*span;do{crypto.getRandomValues(a);n=a[0]}while(n>=cap);return String(100000+n%span)}
async function pinHash(env,id,pin){const k=await crypto.subtle.importKey("raw",encoder.encode("MAD125NORTE PIN v1|"+env.ADMIN_PASSWORD),{name:"HMAC",hash:"SHA-256"},false,["sign"]);return "pin:v1:"+hex(new Uint8Array(await crypto.subtle.sign("HMAC",k,encoder.encode(id+"|"+pin))))}
async function accountLimit(env,number){const slot=Math.floor(now()/3600000),id=hex(await hash("member-pin-account|"+number+"|"+slot));const row=await env.DB.prepare("INSERT INTO limits(id,hits,expires) VALUES(?,1,?) ON CONFLICT(id) DO UPDATE SET hits=hits+1 RETURNING hits").bind(id,(slot+1)*3600000).first();return {id,allowed:row.hits<=6};}
const memberLogin=(msg="",status=200,card="")=>page(shell("Área privada de socios",'<section class="login panel"><img class="emblem" src="/assets/logo.webp" alt="MAD125NORTE"><p class="eyebrow">ÁREA PRIVADA DE SOCIOS</p><h1>Tu cuenta MAD125NORTE</h1><p class="muted">Consulta tu carné y tu historial de rutas. Solo tú puedes acceder a tu ficha.</p>'+(msg?'<p class="notice" role="status">'+htmlEscape(msg)+'</p>':'')+'<form method="post" action="/socios/login"><input type="hidden" name="card" value="'+htmlEscape(card)+'"><label>Número de socio<input name="number" autocomplete="username" required maxlength="20"></label><label for="member-login-pin">PIN personal</label><div class="pin-field"><input id="member-login-pin" type="password" name="key" autocomplete="current-password" inputmode="numeric" maxlength="80" required placeholder="6 cifras"><button type="button" class="secondary" id="toggle-pin" aria-controls="member-login-pin" aria-pressed="false">Mostrar</button></div><p class="muted small">Introduce el PIN de 6 cifras que te ha facilitado el STAFF.</p><button type="submit">Entrar</button></form><p class="muted small">Solicita tu PIN personal al STAFF. Si tienes un carné NFC, también puedes acceder con su enlace privado.</p><p class="small"><a class="inline" href="/guia-socio.html">Guía del socio</a> · <a class="inline" href="/privacidad.html">Privacidad</a></p></section>',"/member-login.js"),status);
const showDate=d=>new Date(d+"T12:00:00Z").toLocaleDateString("es-ES",{timeZone:"Europe/Madrid",day:"numeric",month:"long",year:"numeric"});
function routeReview(r,admin){
 const score=Number(r.score)||0;
 if(admin)return score?'<p class="review-summary">★ '+score+'/5'+(r.comment?' · '+htmlEscape(r.comment):'')+'</p>':'<p class="muted small">Sin valoración</p>';
 const choices=[1,2,3,4,5].map(x=>'<label class="rating-option"><input type="radio" name="score" value="'+x+'" '+(score===x?'checked ':'')+'required><span>'+x+' ★</span></label>').join("");
 return '<details class="route-review"><summary>'+(score?'Mi valoración: '+score+'/5 ★ · Editar':'Valorar ruta (opcional)')+'</summary><form action="/socios/rating" method="post"><input type="hidden" name="date" value="'+htmlEscape(r.date)+'"><fieldset><legend>¿Cómo fue la ruta?</legend><div class="rating-options">'+choices+'</div></fieldset><label>Comentario opcional<textarea name="comment" rows="2" maxlength="500" placeholder="Organización, ambiente o sugerencias">'+htmlEscape(r.comment||"")+'</textarea></label><div class="row"><button type="submit">Guardar valoración</button>'+(score?'<button type="submit" class="secondary" name="action" value="remove" formnovalidate>Retirar valoración</button>':'')+'</div><p class="muted small">Solo administración puede ver tu valoración.</p></form></details>';
}
function memberUploadPage(r){return page(shell("Comparte tus fotos",'<main class="upload"><div class="pagehead"><div><p class="eyebrow">ÁREA PRIVADA · FOTOS</p><h1>Comparte tus fotos</h1></div><a class="button-link" href="/socios">Volver a mi carné</a></div><section class="panel"><h2>'+htmlEscape(r.title)+'</h2><p class="muted">'+htmlEscape(showDate(r.date))+'</p><form id="member-upload-form" data-date="'+htmlEscape(r.date)+'"><label>Fotos (máximo 10 por envío)<input id="files" type="file" accept="image/jpeg,image/png,image/webp" multiple required></label><div id="preview" class="file-preview"></div><label class="check"><input id="consent" type="checkbox" required> Confirmo que puedo compartir estas fotos y autorizo a MAD125NORTE a publicarlas en la galería. Tengo permiso de las personas a las que se reconoce. Si alguna es menor de 18 años, también tengo el de su padre, madre o tutor legal.</label><p class="muted small">Las imágenes se optimizan en tu dispositivo y quedan pendientes de aprobación. Tu nombre solo se muestra al STAFF. <a class="inline" href="/privacidad.html">Política de privacidad</a>.</p><button>Enviar para revisión</button></form></section><p id="status" role="status" class="notice" hidden></p></main>',"/member-upload.js"));}
async function memberAttended(env,id,date){return dateOK(date)&&await env.DB.prepare("SELECT r.date,r.title FROM member_attendance a JOIN routes r ON r.date=a.route_date WHERE a.member_id=? AND a.route_date=?").bind(id,date).first();}

const CARD_COVERS={"2026-04-26":"old-13","2026-05-01":"old-11","2026-05-17":"old-09","2026-08-09":"old-06","2026-08-23":"old-03"};
const CARD_AI_ART={"2026-04-26":"Grupo de motos trail, naked, deportivas y clásicas ante un mirador inspirado en el puerto de la Morcuera","2026-05-01":"Motos deportivas, naked, clásica y scooter en un mirador de la sierra inspirado en Cruz Verde","2026-05-17":"Grupo de motos de distintos estilos ante una gran antena parabólica, inspirado en Robledo de Chavela","2026-05-23":"Trail, scooter, custom y naked en un paisaje de embalse inspirado en El Atazar y Pontón de la Oliva","2026-06-21":"Grupo de motos deportivas, trail, naked y clásicas ante un valle inspirado en Morcuera y Rascafría","2026-07-18":"Motos de distintos estilos reunidas en un mirador de montaña al atardecer, inspirado en Cruz Verde","2026-08-09":"Motos trail, custom, deportivas y scooter frente a un paisaje de agua y granito inspirado en Navacerrada y La Pedriza","2026-08-23":"Motos de varios estilos reunidas junto a una carretera de montaña y un embalse, inspiradas en El Atazar, Canencia y Miraflores"};
const CARD_INTERRUPTED=new Set(["2026-05-01","2026-08-09"]);
async function sharedCardRoutes(env){
 const [routes,legacy,approved,hidden]=await Promise.all([allRoutes(env),legacyList(env),env.DB.prepare("SELECT p.id,p.route_date,COALESCE(d.alt,'') AS alt FROM photos p LEFT JOIN photo_details d ON p.id=d.id LEFT JOIN route_visibility v ON v.date=p.route_date WHERE p.status='approved' AND COALESCE(d.trashed,0)=0 AND COALESCE(v.hidden,0)=0 ORDER BY p.created ASC,p.id").all(),env.DB.prepare("SELECT date FROM route_visibility WHERE hidden=1").all()]);
 const archived=new Set(hidden.results.map(x=>x.date));
 return routes.filter(r=>!r.hidden&&!archived.has(r.date)&&(r.legacy||r.published||legacy.some(p=>!p.hidden&&p.route_date===r.date)||approved.results.some(p=>p.route_date===r.date))).map(r=>{
  const originals=legacy.filter(p=>!p.hidden&&p.route_date===r.date);
  const old=originals.find(p=>p.id===CARD_COVERS[r.date])||originals[0],fresh=approved.results.find(p=>p.route_date===r.date);
  const cover=old?{url:old.path,alt:old.alt||"Fotografía de la ruta"}:fresh?{url:"/api/photo/"+fresh.id,alt:fresh.alt||"Fotografía de la ruta"}:null;
  const otherOld=originals.find(p=>p.id!==old?.id),otherFresh=approved.results.find(p=>p.route_date===r.date&&p.id!==fresh?.id);
  const second=otherOld?{url:otherOld.path,alt:otherOld.alt||"Otra fotografía de la ruta"}:otherFresh?{url:"/api/photo/"+otherFresh.id,alt:otherFresh.alt||"Otra fotografía de la ruta"}:old&&fresh?{url:"/api/photo/"+fresh.id,alt:fresh.alt||"Otra fotografía de la ruta"}:null;
  return {date:r.date,title:r.title,summary:r.summary,cover,second,interrupted:CARD_INTERRUPTED.has(r.date)};
 });
}
// Indicadores orientativos de la colección, no mediciones meteorológicas ni una evaluación oficial de seguridad.
const CARD_SCORES={
 "2026-04-26":[3,3,3],"2026-05-01":[2,2,2],"2026-05-17":[3,2,3],"2026-05-23":[3,2,3],
 "2026-06-21":[3,3,3],"2026-07-18":[3,4,3],"2026-08-09":[4,4,3],"2026-08-23":[4,4,4]
};
function cardMeter(label,value){
 const valid=Number.isInteger(value)&&value>=1&&value<=5;
 return '<div class="cromo-meter"><div class="cromo-meter-label"><span>'+label+'</span><strong>'+(valid?value+' / 5':'Por valorar')+'</strong></div><div class="cromo-meter-bar" aria-hidden="true">'+Array.from({length:5},(_,i)=>'<span class="'+(valid&&i<value?'filled':'')+'"></span>').join("")+'</div></div>';
}

function routeCollectible(r,imageMode="ia"){
 const t=htmlEscape(r.title),year=r.date.slice(0,4),stamp=r.date.slice(8,10)+"."+r.date.slice(5,7)+"."+year;
 const ai=imageMode==="ia"&&CARD_AI_ART[r.date],cover=ai?{url:"/assets/cromos/ia-grupo-"+r.date+".webp",alt:"Ilustración generada por IA: "+ai}:r.cover;
 const art=cover?'<img loading="lazy" decoding="async" src="'+htmlEscape(cover.url)+'" alt="'+htmlEscape(cover.alt)+'">':'<div class="cromo-placeholder"><img src="/assets/logo.webp" alt=""><span>Foto pendiente</span></div>';
 const source=ai?"ILUSTRACIÓN IA":cover?"FOTO DE RUTA":"MADRID NORTE";
 const scores=CARD_SCORES[r.date]||[];
 const front='<div class="cromo-face"><div class="cromo-head"><img src="/assets/logo.webp" alt="MAD125NORTE"><span>COLECCIÓN DE RUTAS<strong>EDICIÓN 2K'+year.slice(-2)+'</strong></span><b>'+r.date.slice(8,10)+'<small>/'+r.date.slice(5,7)+'</small></b></div><div class="cromo-visual">'+art+'<span class="cromo-edition">'+source+'</span></div><div class="cromo-title"><span>125 CC · SIERRA NORTE</span><h3>'+t+'</h3><time datetime="'+r.date+'">'+htmlEscape(showDate(r.date))+'</time></div><div class="cromo-bottom"><span>'+ (r.interrupted?'RUTA INTERRUMPIDA':'RECUERDO DE RUTA')+'</span><strong>R · '+stamp+'</strong></div></div>';
 const reverse='<div class="cromo-face cromo-back"><div class="cromo-back-brand"><img src="/assets/logo.webp" alt="MAD125NORTE"><span>COLECCIÓN DE RUTAS<strong>EDICIÓN 2K'+year.slice(-2)+'</strong></span></div><div class="cromo-back-title"><span>FICHA DE RUTA · R '+stamp+'</span><h3>'+t+'</h3></div><div class="cromo-meters">'+cardMeter("Dificultad",scores[0])+cardMeter("Clima",scores[1])+cardMeter("Nivel de técnica",scores[2])+'</div><p class="cromo-score-note">Valoraciones orientativas · 1 bajo / 5 alto.<br>Clima: exigencia estacional estimada, no meteorología registrada.</p><div class="cromo-back-slogan"><strong>MAD<span>125</span>NORTE</strong><span>Más que una comunidad, una familia.</span></div></div>';
 return '<article class="cromo cromo-deportivo cromo-flippable" aria-label="Cromo de '+t+'"><div class="cromo-tilt"><div class="cromo-turn"><div class="cromo-side cromo-front">'+front+'</div><div class="cromo-side cromo-reverse" aria-hidden="true">'+reverse+'</div></div></div><button type="button" class="cromo-flip-button" aria-pressed="false"><span aria-hidden="true">↻</span> <span class="cromo-flip-label">Ver reverso</span></button></article>';
}
function albumPage(routes,profile,admin=false,imageMode="ia"){
 imageMode=imageMode==="real"?"real":"ia";
 const base=admin?"/admin/cromos":"/socios/cromos",back=admin?"/admin":"/socios";
 const attends=new Set((profile?.routes||[]).map(r=>r.date));
 const count=routes.filter(r=>attends.has(r.date)).length;
 const imageNav='<nav class="cromo-image-tabs" aria-label="Tipo de imagen"><span>Portada del cromo</span><a href="'+base+'?imagen=ia" '+(imageMode==="ia"?'aria-current="page"':'')+'>Ilustraciones IA</a><a href="'+base+'?imagen=real" '+(imageMode==="real"?'aria-current="page"':'')+'>Fotos reales</a></nav>';
 const grid=routes.length?'<div class="cromo-grid">'+routes.map(r=>'<div class="cromo-item'+(profile&&!attends.has(r.date)?' is-missed':'')+'">'+routeCollectible(r,imageMode)+(profile?'<div class="cromo-attendance '+(attends.has(r.date)?'is-attended':'')+'">'+(attends.has(r.date)?(profile.member.demo?'✓ Asistencia de ejemplo':'✓ Fuiste a esta ruta'):r.date>madridDay()?'Próximamente':'No fuiste a esta ruta')+'</div>':'')+(r.summary?'<details class="cromo-info"><summary>Información de la ruta</summary><p>'+htmlEscape(r.summary)+'</p></details>':'')+'</div>').join("")+'</div>':'<p class="muted">Todavía no hay rutas publicadas.</p>';
 return page(shell("Álbum de cromos",'<div class="pagehead"><div><p class="eyebrow">'+(admin?"VISTA PREVIA · ADMINISTRACIÓN":"ÁREA PRIVADA DE SOCIOS")+'</p><h1>Álbum de cromos</h1><p class="muted">Un recuerdo por cada ruta.'+(profile?' En color, las rutas a las que fuiste. En gris, las demás.':' El mismo cromo para toda la comunidad.')+'</p></div><a class="button-link" href="'+back+'">'+(admin?"Volver a administración":"Volver a mi carné")+'</a></div>'+imageNav+'<section class="panel cromo-section"><div class="pagehead"><div><h2>Colección MAD125NORTE</h2><p class="muted small">'+routes.length+' cromos'+(profile?' · '+count+' '+(count===1?'asistencia':'asistencias')+(profile.member.demo?' de ejemplo':count===1?' registrada':' registradas'):'')+'</p></div></div>'+grid+'</section><p class="muted small">Las ilustraciones IA son recreaciones artísticas inspiradas en las rutas, no fotografías ni representaciones exactas de los lugares. Puedes cambiar a las fotos reales de la galería. Las rutas futuras sin ilustración mostrarán su foto o el emblema oficial. La asistencia individual se indica fuera del cromo. Mueve el ratón o el dedo sobre un cromo para inclinarlo y púlsalo para ver sus dos caras.</p>',"/cromo-flip.js"));
}

// Próxima ruta publicada. Nunca incluye hora ni punto de salida: eso va en WhatsApp.
async function nextRoute(env){const e=await env.DB.prepare(EVENT_SQL+"WHERE e.active=1 AND x.stops IS NOT NULL AND e.date>=? ORDER BY e.date ASC LIMIT 1").bind(madridDay()).first();return e?eventRow(e):null;}
const memberExtra=async env=>{const [routes,next]=await Promise.all([sharedCardRoutes(env),nextRoute(env)]);return {routes,next};};
function routeMapURL(r){const q=[...r.stops,r.finish].map(x=>x+", España");return q.length===2&&q[0]===q[1]?"https://www.google.com/maps/search/?"+new URLSearchParams({api:"1",query:q[0]}):"https://www.google.com/maps/dir/?"+new URLSearchParams({api:"1",origin:q[0],destination:q.at(-1),...(q.length>2?{waypoints:q.slice(1,-1).join("|")}:{}),travelmode:"driving"});}
function nextRouteHTML(e){
 if(!e)return '<section class="mc-next is-empty" id="proxima"><h2>Próxima ruta</h2><p>Todavía no hay fecha. Cuando se publique, la verás aquí.</p></section>';
 const d=new Date(e.date+"T12:00:00Z"),part=o=>d.toLocaleDateString("es-ES",{timeZone:"UTC",...o}).replace(".",""),left=Math.round((Date.parse(e.date)-Date.parse(madridDay()))/86400000),r=e.route,h=Math.floor(r.minutes/60),min=r.minutes%60;
 return '<section class="mc-next" id="proxima"><div class="mc-next-head"><h2>Próxima ruta</h2><strong class="mc-left">'+(left===0?"Es hoy":left===1?"Es mañana":"Faltan "+left+" días")+'</strong></div><div class="mc-next-title"><time datetime="'+e.date+'"><span>'+part({weekday:"short"})+'</span><strong>'+d.getUTCDate()+'</strong><span>'+part({month:"short"})+'</span></time><h3>'+htmlEscape(e.title)+'</h3></div><p>'+htmlEscape(e.details)+'</p><ol class="mc-stops">'+r.stops.map(s=>'<li>'+htmlEscape(s)+'</li>').join("")+'<li class="end">Final: '+htmlEscape(r.finish)+'</li></ol><ul class="mc-facts"><li><strong>'+r.km+' km</strong> aprox.</li><li><strong>'+[h?h+" h":"",min?min+" min":""].filter(Boolean).join(" ")+'</strong> aprox.</li><li>Dificultad: <strong>'+({facil:"fácil",medio:"media",experiencia:"con experiencia"}[r.level]||htmlEscape(r.level))+'</strong></li></ul><p class="mc-note">La hora y el punto de salida se dan en el grupo de WhatsApp.</p><a class="mc-button" href="'+htmlEscape(routeMapURL(r))+'" target="_blank" rel="noopener noreferrer">Ver recorrido en Google Maps</a></section>';
}
// Todas las rutas ya hechas: en color las del socio y en gris las demás.
function memberRoutesHTML(profile,all,admin){
 const mine=new Map(profile.routes.map(r=>[r.date,r])),today=madridDay(),known=new Set(all.map(r=>r.date));
 const list=[...all.filter(r=>r.date<=today||mine.has(r.date)),...profile.routes.filter(r=>!known.has(r.date))].sort((a,b)=>a.date<b.date?1:-1);
 const done=list.filter(r=>mine.has(r.date)).length;
 const cards=list.map(r=>{const own=mine.get(r.date),art=r.cover?r.cover.url:CARD_AI_ART[r.date]?"/assets/cromos/ia-grupo-"+r.date+".webp":"";
  return '<article class="mc-route '+(own?"went":"missed")+'" id="route-'+htmlEscape(r.date)+'"><div class="mc-photo'+(art?"":" no-photo")+'"><img loading="lazy" src="'+htmlEscape(art||"/assets/logo.webp")+'" alt=""><span>'+(own?"✓ Fuiste":"No fuiste")+'</span>'+(!r.cover&&art?'<small>Ilustración IA</small>':'')+'</div><div class="mc-route-body"><time datetime="'+htmlEscape(r.date)+'">'+htmlEscape(showDate(r.date))+'</time><h3>'+htmlEscape(r.title)+'</h3>'+(own?routeReview(own,admin)+(admin?"":'<a class="mc-link" href="/socios/fotos?date='+htmlEscape(r.date)+'">Subir fotos de esta ruta</a>'):"")+'</div></article>';}).join("");
 return '<section id="rutas"><div class="mc-head"><h2>Mis rutas</h2><p>Has venido a <strong>'+done+' de '+list.length+'</strong></p></div>'+(list.length?'<div class="mc-road" aria-hidden="true">'+[...list].reverse().map((r,i)=>'<i'+(mine.has(r.date)?' class="on"':'')+' style="--i:'+i+'"></i>').join("")+'</div><div class="mc-routes">'+cards+'</div>'+(admin?"":'<p class="mc-help">¿Fuiste a una que sale en gris? Pide a la administración que apunte tu asistencia.</p>'):'<p>Todavía no hay rutas.</p>')+'</section>';
}

const NAV_ICONS={"Carné":"M3 6h18v12H3zM7 10h5M7 14h3M15 10h3v4h-3z","Rutas":"M12 21c-5-6-7-8-7-12a7 7 0 1 1 14 0c0 4-2 6-7 12zM12 11.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z","Cromos":"M8 3h11v14H8zM5 7v14h10","Descuentos":"M3 12V4h8l10 10-8 8zM7.5 8.5h.01","Mis datos":"M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-5 16-5 16 0"};
function memberView(profile,admin=false,emergency={open:false},extra={routes:[],next:null}){const {member:m,style,fee,pack,partners}=profile,who=style.look==="chica"?"Socia":"Socio",valid=fee.state==="ok"||fee.state==="soon";
 const partnersHTML='<section id="descuentos"><div class="mc-head"><h2>Descuentos</h2></div>'+(partners.length&&!valid?'<p class="notice">Para usar los descuentos necesitas tener la cuota al día. Contacta con el STAFF.</p>':'')+(partners.length?'<div class="partner-list">'+partners.map(x=>'<article class="partner"><h3>'+htmlEscape(x.name)+(x.plus?' <span class="partner-plus">Solo Plus</span>':'')+'</h3><p class="partner-offer">'+htmlEscape(x.offer)+'</p>'+(x.how?'<p class="muted">'+htmlEscape(x.how)+'</p>':'')+(x.until?'<p class="muted small">Hasta el '+htmlEscape(showDate(x.until))+'</p>':'')+(x.url?'<a href="'+htmlEscape(x.url)+'" target="_blank" rel="noopener noreferrer">Ver web del colaborador ↗</a>':'')+'</article>').join("")+'</div>'+(valid?'<p class="muted small">Enseña tu carné digital en el establecimiento.</p>':''):'<p class="mc-empty">Todavía no hay descuentos activos.</p>')+'</section>';
 const packHTML='<section class="mc-box"><h3>Mi pack</h3><ul class="pack-list">'+packItems(pack,m.premium).map(([name,at])=>'<li><span>'+name+'</span><strong class="'+(at?"done":"")+'">'+(at?"Entregado el "+showDate(at):"Pendiente de entrega")+'</strong></li>').join("")+'</ul>'+(m.premium?'<p class="muted small">Talla: '+htmlEscape(pack.size||"sin indicar")+' · Nombre en la sudadera: '+htmlEscape(pack.print||"sin indicar")+'</p>':'')+'</section>';
 const c=emergency.contact,emergencyHTML='<section class="mc-box"><h3>Contacto de emergencia</h3>'+(admin?'<p class="muted">El socio solo lo ve si entra con su PIN. Consúltalo desde su ficha.</p>':!emergency.open?'<p class="muted">Por seguridad, solo se muestra si entras con tu PIN. Cierra la sesión y entra con tu número de socio y tu PIN.</p>':c?'<p><strong>'+htmlEscape(c.name)+'</strong>'+(c.relation?' · '+htmlEscape(c.relation):'')+'<br>'+htmlEscape(c.phone)+'</p><p class="muted small">Solo lo ves tú y la administración. Puedes cambiarlo o borrarlo en Editar mis datos.</p>':'<p class="muted">No has indicado ninguno. Es voluntario: puedes añadirlo en Editar mis datos.</p>')+'</section>';
 const tier=m.premium?who+" Plus":who,feeText=fee.state==="expired"?"Caducó el "+showDate(fee.until):fee.until?"Válida hasta el "+showDate(fee.until):"Contacta con el STAFF";
 const feeNotice=fee.state==="expired"?'<p class="notice fee-notice expired" role="status"><strong>Tu cuota está caducada desde el '+htmlEscape(showDate(fee.until))+'.</strong> Conservas tu carné, tus cromos y tu historial, pero el carné no es válido para descuentos hasta que renueves. Contacta con el STAFF.</p>':fee.state==="soon"?'<p class="notice fee-notice soon" role="status"><strong>Tu cuota caduca el '+htmlEscape(showDate(fee.until))+'.</strong> Contacta con el STAFF para renovar la siguiente estación.</p>':"";
 const data=!admin&&emergency.open?"/socios/datos":"#mis-datos",nav=[["#carne","Carné"],["#rutas","Rutas"],[admin?"/admin/cromos":"/socios/cromos","Cromos"],["#descuentos","Descuentos"],["#mis-datos","Mis datos"]];
 const card='<section class="mc-card fee-'+fee.state+'" id="carne"><div class="mc-card-top"><img src="/assets/logo.webp" alt=""><span>MAD<b>125</b>NORTE<small>Comunidad motera · Madrid Norte</small></span><strong class="mc-tier'+(m.premium?" plus":"")+'">'+(m.premium?"★ ":"")+tier+'</strong></div><div class="mc-card-main" style="--bike:'+bikeColor(m.bike)+'">'+cardScene({kind:style.kind||guessKind(m.bike),look:style.look,model:m.bike,signs:[...profile.routes].reverse().map(r=>({title:r.title,date:new Date(r.date+"T12:00:00Z").toLocaleDateString("es-ES",{timeZone:"UTC",day:"numeric",month:"short",year:"numeric"})}))})+'<div class="mc-who'+(m.name.length>17?' long':'')+'"><h2>'+htmlEscape(m.name)+'</h2><p>'+htmlEscape(m.bike)+(m.zone?' · '+htmlEscape(m.zone):'')+'</p>'+(m.anniversary?'<p class="mc-year">Un año con MAD125NORTE</p>':'')+'</div><div class="mc-plate"><small>'+who+' nº</small><strong>'+htmlEscape(m.number)+'</strong></div></div><p class="mc-fee '+fee.state+'"><strong>'+htmlEscape(fee.label)+'</strong><span>'+htmlEscape(feeText)+(m.active?"":" · cuenta inactiva")+'</span></p></section>';
 const dataHTML='<section id="mis-datos"><div class="mc-head"><h2>Mis datos</h2>'+(admin?'':emergency.open?'<a class="mc-button" href="'+data+'">Editar mis datos</a>':'')+'</div>'+(admin||emergency.open?'':'<p class="mc-help">Para editar tus datos, cierra la sesión y entra con tu PIN.</p>')+'<div class="mc-two">'+packHTML+emergencyHTML+'</div></section>';
 return page(shell("Mi carné privado",'<div class="mc"><div class="mc-title"><h1>Mi carné digital</h1>'+(admin?'<a class="button-link" href="/admin">Volver a administración</a>':'<form action="/socios/logout" method="post"><button class="secondary">Cerrar sesión</button></form>')+'</div><nav class="mc-nav" aria-label="Mi área privada">'+nav.map(([h,t])=>'<a href="'+h+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+NAV_ICONS[t]+'"/></svg>'+t+'</a>').join("")+'</nav>'+(m.demo?'<p class="notice">Perfil de demostración: los datos y las asistencias son de ejemplo.</p>':'')+feeNotice+'<div class="mc-first">'+card+nextRouteHTML(extra.next)+'</div>'+memberRoutesHTML(profile,extra.routes,admin)+'<a class="mc-album" href="'+(admin?'/admin/cromos':'/socios/cromos')+'"><img src="/assets/logo.webp" alt=""><span><strong>Mi álbum de cromos</strong>Un cromo en 3D por cada ruta. Los de las rutas a las que no fuiste salen en gris.</span><b>Ver mis cromos</b></a>'+partnersHTML+dataHTML+'<p class="mc-help"><a class="inline" href="/guia-socio.html">Guía del socio</a> · <a class="inline" href="/privacidad.html">Privacidad</a></p></div>'));}
async function memberEditPage(env,id,msg="",status=200,draft={}){
 const m=await getMember(env,id),pack=await memberPack(env,id),c=await memberEmergency(env,id),style=await memberStyle(env,id),v=(k,saved)=>htmlEscape(draft[k]??saved??"");
 const color=bikeColor(m.bike),auto=guessKind(m.bike),pick=(name,value,label,art)=>'<label class="pick"><input type="radio" name="'+name+'" value="'+value+'"'+(style[name]===value?' checked':'')+'>'+art+'<span>'+label+'</span></label>';
 const art='<fieldset class="picks"><legend>Formato del carné</legend><div>'+Object.entries(LOOKS).map(([k,t])=>pick("look",k,t,bikeThumb(style.kind||auto,k,color,m.bike))).join("")+'</div></fieldset><fieldset class="picks"><legend>Tipo de moto del dibujo</legend><div>'+pick("kind","","Automático ("+KINDS[auto].toLowerCase()+")",bikeThumb(auto,"",color,m.bike))+Object.entries(KINDS).map(([k,t])=>pick("kind",k,t,bikeThumb(k,"",color,m.bike))).join("")+'</div></fieldset>';
 const hoodie=!m.premium?'':pack.hoodie_at?'<p class="muted small">La sudadera ya está entregada: talla '+htmlEscape(pack.size||"sin indicar")+', nombre '+htmlEscape(pack.print||"sin indicar")+'.</p>':'<label>Talla de la sudadera<select name="size">'+SIZES.map(s=>'<option value="'+s+'"'+((draft.size??pack.size)===s?' selected':'')+'>'+(s||"Sin indicar")+'</option>').join("")+'</select></label><label>Nombre en la sudadera<input name="print" maxlength="20" value="'+v("print",pack.print)+'"></label>';
 return page(shell("Mis datos",'<div class="pagehead"><div><p class="eyebrow">ÁREA PRIVADA DE SOCIOS</p><h1>Mis datos</h1></div><a class="button-link" href="/socios">Volver a mi carné</a></div>'+(msg?'<p class="notice'+(status===200?'':' error')+'" role="status">'+htmlEscape(msg)+'</p>':'')+'<section class="panel"><h2>Moto, localidad y dibujo del carné</h2><form method="post" action="/socios/datos"><label>Moto<input name="bike" maxlength="100" required value="'+v("bike",m.bike)+'"></label><label>Localidad (opcional)<input name="zone" maxlength="80" value="'+v("zone",m.zone)+'"></label>'+art+hoodie+'<button>Guardar mis datos</button></form><p class="muted small">Para cambiar tu nombre o tu número de socio, contacta con el STAFF.</p></section><section class="panel"><h2>Contacto de emergencia</h2><p class="muted small">Es voluntario. Solo lo ves tú y la administración, y se usa únicamente si te pasa algo en una ruta. Avisa a esa persona antes de añadirla. <a class="inline" href="/privacidad.html">Política de privacidad</a>.</p><form method="post" action="/socios/emergencia"><label>Nombre<input name="name" maxlength="80" required autocomplete="off" value="'+v("name",c?.name)+'"></label><label>Relación (opcional)<input name="relation" maxlength="40" autocomplete="off" value="'+v("relation",c?.relation)+'"></label><label>Teléfono<input name="phone" type="tel" maxlength="20" required autocomplete="off" value="'+v("phone",c?.phone)+'"></label><label class="check"><input type="checkbox" name="consent" value="yes" required> <span>Acepto que se guarde este contacto y la persona lo sabe</span></label><button>Guardar contacto</button></form>'+(c?'<form method="post" action="/socios/emergencia"><button class="danger" name="action" value="remove">Borrar contacto</button></form>':'')+'</section>'),status);
}
async function memberPages(req,env,u,p,m){
 if(p==="/socios/datos"||p==="/socios/emergencia"){
   if(m!=="POST"&&!(m==="GET"&&p==="/socios/datos"))return error("Método no permitido.",405);
   const session=await memberSession(req,env);
   if(session?.via!=="pin")return memberLogin(session?"Para ver o editar tus datos, entra con tu número de socio y tu PIN.":"Inicia sesión para continuar.",session?403:401);
   const id=session.id,saved={datos:"Tus datos se han guardado.",contacto:"Contacto de emergencia guardado.",borrado:"Contacto de emergencia borrado."};
   if(m==="GET")return memberEditPage(env,id,saved[u.searchParams.get("ok")]||"");
   if(!await limit(req,env,"member-edit",30))return memberEditPage(env,id,"Demasiados cambios seguidos. Espera 15 minutos.",429);
   let o;try{o=Object.fromEntries(new URLSearchParams(new TextDecoder().decode(await bytes(req,4096))));}catch{return memberEditPage(env,id,"Petición inválida.",400);}
   if(p==="/socios/emergencia"){
     if(o.action==="remove"){await dropEmergency(env,id);return redirect("/socios/datos?ok=borrado");}
     const contact=emergencyInput(o),draft={name:o.name,relation:o.relation,phone:o.phone};
     if(!contact)return memberEditPage(env,id,"Introduce el nombre y un teléfono válido.",400,draft);
     if(o.consent!=="yes")return memberEditPage(env,id,"Marca la casilla para aceptar que se guarde el contacto.",400,draft);
     await saveEmergency(env,id,contact);return redirect("/socios/datos?ok=contacto");
   }
   const bike=trim(o.bike,100),zone=trim(o.zone,80);if(!bike)return memberEditPage(env,id,"Indica tu moto.",400,{zone:o.zone});
   const member=await getMember(env,id),pack=await memberPack(env,id),stmts=[env.DB.prepare("UPDATE member_profiles SET bike=?,zone=? WHERE id=?").bind(bike,zone,id)];
   if(member.premium&&!pack.hoodie_at){if(!SIZES.includes(o.size))return memberEditPage(env,id,"Elige una talla de la lista.",400);stmts.push(env.DB.prepare("INSERT INTO member_details(member_id,size,print) VALUES(?,?,?) ON CONFLICT(member_id) DO UPDATE SET size=excluded.size,print=excluded.print").bind(id,o.size,trim(o.print,20)));}
   if(o.look!==undefined){if(!styleOK(o))return memberEditPage(env,id,"Elige un dibujo de la lista.",400);stmts.push(saveStyle(env,id,o));}
   await env.DB.batch(stmts);return redirect("/socios/datos?ok=datos");
 }
 if(p==="/socios/cromos"&&m==="GET"){const id=await memberAuth(req,env);if(!id)return memberLogin("Inicia sesión para ver el álbum.",401);const profile=await memberProfile(env,id);return albumPage(await sharedCardRoutes(env),profile,false,u.searchParams.get("imagen"));}
 if(p==="/socios"||p==="/socios/"){
   if(m!=="GET")return error("Método no permitido.",405);
   const session=await memberSession(req,env),id=session?.id||null,card=u.searchParams.get("c")||"";
   if(card){
     if(!await limit(req,env,"nfc-link",40))return memberLogin("Demasiados intentos. Espera 15 minutos.",429);
     const valid=memberIdOK(card)&&await env.DB.prepare("SELECT id,card FROM member_profiles WHERE card=? AND active=1").bind(card).first();
     if(!valid)return memberLogin("Este enlace NFC ya no está activo. Puedes acceder con tu número y PIN.",200);
     if(id===valid.id)return redirect("/socios");
     const token=rand(),prev=memberCookie(req);const stmts=[env.DB.prepare("DELETE FROM member_nfc_sessions WHERE expires<?").bind(now()),env.DB.prepare("INSERT INTO member_nfc_sessions(token_hash,member_id,card,expires) VALUES(?,?,?,?)").bind(hex(await hash(token)),valid.id,valid.card,now()+8*3600000)];
     if(prev)stmts.push(env.DB.prepare("DELETE FROM member_nfc_sessions WHERE token_hash=?").bind(hex(await hash(prev))));
     await env.DB.batch(stmts);const resp=redirect("/socios",memberCookieHeader(token,28800).replace("SameSite=Strict","SameSite=Lax"));resp.headers.set("Referrer-Policy","no-referrer");return resp;
   }
   if(id){const profile=await memberProfile(env,id);if(profile)return memberView(profile,false,session.via==="pin"?{open:true,contact:await memberEmergency(env,id)}:{open:false},await memberExtra(env));}
   return memberLogin();
 }
 if(p==="/socios/login"&&m==="POST"){
   if(!await limit(req,env,"member-login-pin-v2",12))return memberLogin("Demasiados intentos. Espera 15 minutos.",429);
   let o;try{o=new URLSearchParams(new TextDecoder().decode(await bytes(req,2048)));}catch{return memberLogin("Petición inválida.",400);}
   const number=trim(o.get("number"),20).toUpperCase(),key=trim(o.get("key"),80).replace(/[ -]/g,"").toLowerCase();
   if(!/^[a-z0-9-]{1,20}$/i.test(number)||!(/^[0-9]{6}$/.test(key)||memberIdOK(key)))return memberLogin("Revisa el número de socio y el PIN de 6 cifras.",401);
   const cap=await accountLimit(env,number);if(!cap.allowed)return memberLogin("Demasiados intentos en esta cuenta. Espera hasta la próxima hora o contacta con el STAFF.",429);
   const row=await env.DB.prepare("SELECT id,key_hash FROM member_profiles WHERE number=? AND active=1 AND key_hash IS NOT NULL").bind(number).first();
   const digest=row?.key_hash?.startsWith("pin:v1:")?await pinHash(env,row.id,key):hex(await hash(key));
   if(!row||!await equals(row.key_hash,digest))return memberLogin("Número o PIN incorrectos. Si has olvidado tu PIN, solicita uno nuevo al STAFF.",401);
   await env.DB.prepare("DELETE FROM limits WHERE id=?").bind(cap.id).run();
   const token=rand();await env.DB.batch([env.DB.prepare("DELETE FROM member_sessions WHERE expires<?").bind(now()),env.DB.prepare("INSERT INTO member_sessions(token_hash,member_id,expires) VALUES(?,?,?)").bind(hex(await hash(token)),row.id,now()+8*3600000)]);
   return redirect("/socios",memberCookieHeader(token,28800));
 }
 if(p==="/socios/rating"&&m==="POST"){
   const id=await memberAuth(req,env);if(!id)return memberLogin("Inicia sesión para continuar.",401);
   let o;try{o=new URLSearchParams(new TextDecoder().decode(await bytes(req,4096)));}catch{return error("Valoración inválida.");}
   const date=o.get("date"),score=Number(o.get("score")),comment=trim(o.get("comment"),500);
   if(!await memberAttended(env,id,date))return error("Solo puedes valorar las rutas registradas en tu historial.",403);
   if(o.get("action")==="remove")await env.DB.prepare("DELETE FROM member_route_ratings WHERE member_id=? AND route_date=?").bind(id,date).run();
   else {if(!Number.isInteger(score)||score<1||score>5)return error("Selecciona una valoración de 1 a 5.");await env.DB.prepare("INSERT INTO member_route_ratings(member_id,route_date,score,comment,updated) VALUES(?,?,?,?,?) ON CONFLICT(member_id,route_date) DO UPDATE SET score=excluded.score,comment=excluded.comment,updated=excluded.updated").bind(id,date,score,comment,now()).run();}
   return redirect("/socios#route-"+date);
 }
 if(p==="/socios/fotos"&&m==="GET"){
   const id=await memberAuth(req,env);if(!id)return memberLogin("Inicia sesión para continuar.",401);
   const date=u.searchParams.get("date"),r=await memberAttended(env,id,date);
   if(!r||await routeHidden(env,date))return error("Esta ruta no está disponible para subir fotos.",403);
   return memberUploadPage(r);
 }
 if(p==="/socios/upload"&&m==="POST"){
   const id=await memberAuth(req,env);if(!id)return error("Inicia sesión para continuar.",401);
   if(!await limit(req,env,"member-upload",40))return error("Límite de envíos alcanzado. Vuelve en 15 minutos.",429);
   const date=req.headers.get("X-Route-Date");if(!await memberAttended(env,id,date)||await routeHidden(env,date))return error("Solo puedes subir fotos de tus rutas registradas.",403);
   if(req.headers.get("X-Photo-Consent")!=="yes")return error("La autorización es obligatoria.");
   if(req.headers.get("content-type")!=="image/jpeg")return error("Solo se admite JPEG optimizado.",415);
   let b;try{b=await bytes(req,MAX_BYTES);}catch{return error("La foto es demasiado grande.",413);}
   if(b.length<32||b[0]!==255||b[1]!==216||b[2]!==255||b[b.length-2]!==255||b[b.length-1]!==217)return error("Imagen JPEG inválida.",415);
   const member=await getMember(env,id),author=photoAuthor(member);const photo=rand(16);
   try{await env.DB.prepare("INSERT INTO photos VALUES(?,?,?,'pending',?,?)").bind(photo,date,author,b.buffer,now()).run();}catch(e){if(String(e).includes("photo quota"))return error("El álbum o almacenamiento está lleno. Contacta con el STAFF.",409);throw e;}return json({ok:true,id:photo},201);
 }
 if(p==="/socios/logout"&&m==="POST"){const t=memberCookie(req);if(t){const token=hex(await hash(t));await env.DB.batch([env.DB.prepare("DELETE FROM member_sessions WHERE token_hash=?").bind(token),env.DB.prepare("DELETE FROM member_nfc_sessions WHERE token_hash=?").bind(token)]);}return redirect("/socios",memberCookieHeader("",0));}
 return error("No encontrado.",404);
}
async function liveMemberCheck(req,env,u){
 if(!await limit(req,env,"admin-member-check",3))return error("Has realizado varias pruebas. Espera 15 minutos.",429);
 const id=rand(16),number="TEST-"+rand(5).toUpperCase(),key=pinGenerate(),card=rand(16),tag="internal-test-"+rand(8);
 let phase="crear perfil temporal";
 try{
   await env.DB.prepare("INSERT INTO member_profiles(id,number,name,bike,premium,anniversary,demo,active,card,key_hash) VALUES(?,?,?,?,0,0,1,1,?,?)").bind(id,number,"Prueba técnica temporal","Moto de prueba",card,await pinHash(env,id,key)).run();
   phase="validar PIN y crear sesión";
   const response=await handle(new Request(u.origin+"/socios/login",{method:"POST",headers:{"Origin":u.origin,"Content-Type":"application/x-www-form-urlencoded","CF-Connecting-IP":tag},body:new URLSearchParams({number,key}).toString()}),env);
   const cookieHeader=response.headers.get("Set-Cookie")?.split(";")[0];if(response.status!==303||!cookieHeader)throw Error("login "+response.status);
   phase="abrir perfil con la cookie";
   const combinedCookie="__Host-madadmin="+rand()+"; "+cookieHeader;
   const profile=await handle(new Request(u.origin+"/socios",{headers:{Cookie:combinedCookie}}),env);
   const html=await profile.text();if(profile.status!==200||!html.includes("Prueba técnica temporal")||!html.includes("Mi carné digital"))throw Error("perfil "+profile.status);
   phase="cerrar sesión";
   const logout=await handle(new Request(u.origin+"/socios/logout",{method:"POST",headers:{"Origin":u.origin,Cookie:combinedCookie}}),env);
   if(logout.status!==303)throw Error("logout "+logout.status);
   const after=await handle(new Request(u.origin+"/socios",{headers:{Cookie:combinedCookie}}),env);
   if(!(await after.text()).includes("Tu cuenta MAD125NORTE"))throw Error("sesión sin cerrar");
   phase="abrir carné mediante NFC sin PIN";
   const nfc=await handle(new Request(u.origin+"/socios?c="+card,{headers:{"CF-Connecting-IP":tag}}),env);
   const nfcCookie=nfc.headers.get("Set-Cookie")?.split(";")[0];if(nfc.status!==303||!nfcCookie||nfc.headers.get("Location")!=="/socios")throw Error("NFC "+nfc.status);
   const cardPage=await handle(new Request(u.origin+"/socios",{headers:{Cookie:"__Host-madadmin="+rand()+"; "+nfcCookie}}),env);
   if(!(await cardPage.text()).includes("Prueba técnica temporal"))throw Error("perfil NFC "+cardPage.status);
   await env.DB.prepare("UPDATE member_profiles SET card=? WHERE id=?").bind(rand(16),id).run();
   const oldCard=await handle(new Request(u.origin+"/socios",{headers:{Cookie:nfcCookie}}),env);
   if(!(await oldCard.text()).includes("Tu cuenta MAD125NORTE"))throw Error("revocación NFC");
   return json({ok:true,message:"Prueba superada en Cloudflare: PIN, sesión privada, acceso NFC sin PIN y revocación del enlace. El perfil temporal se elimina."});
 }catch(e){return error("La prueba de acceso ha fallado en: "+phase+". "+String(e.message).slice(0,80),500);}
 finally{await env.DB.batch([env.DB.prepare("DELETE FROM member_sessions WHERE member_id=?").bind(id),env.DB.prepare("DELETE FROM member_nfc_sessions WHERE member_id=?").bind(id),env.DB.prepare("DELETE FROM member_profiles WHERE id=?").bind(id),env.DB.prepare("DELETE FROM limits WHERE id=?").bind(hex(await hash("nfc-link|"+tag+"|"+Math.floor(now()/900000)))),env.DB.prepare("DELETE FROM limits WHERE id=?").bind(hex(await hash("member-login-pin-v2|"+tag+"|"+Math.floor(now()/900000)))),env.DB.prepare("DELETE FROM limits WHERE id=?").bind(hex(await hash("member-pin-account|"+number+"|"+Math.floor(now()/3600000))))]);}
}

async function memberAdmin(req,env,u,p,m){
 if(m==="GET"&&p==="/api/admin/partners")return json({partners:(await env.DB.prepare("SELECT * FROM partners ORDER BY name COLLATE NOCASE").all()).results,today:madridDay()});
 if(m==="POST"&&p==="/api/admin/partner-save"){
   const o=await smallJSON(req),name=trim(o.name,80),offer=trim(o.offer,120),how=trim(o.how,300),until=o.until||"";let url=trim(o.url,300);
   if(!name||!offer)return error("Introduce el colaborador y el descuento.");
   if(until&&!dateOK(until))return error("Fecha inválida.");
   if(url){try{const x=new URL(url);if(x.protocol!=="https:")throw Error();url=x.href;}catch{return error("La web debe empezar por https://");}}
   const id=memberIdOK(o.id)?o.id:rand(16);
   await env.DB.prepare("INSERT INTO partners(id,name,offer,how,url,until,plus,active) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,offer=excluded.offer,how=excluded.how,url=excluded.url,until=excluded.until,plus=excluded.plus,active=excluded.active").bind(id,name,offer,how,url,until,o.plus===true?1:0,o.active===true?1:0).run();return json({ok:true,id});
 }
 if(m==="POST"&&p==="/api/admin/partner-delete"){const o=await smallJSON(req);if(!memberIdOK(o.id))return error("Colaborador no válido.");await env.DB.prepare("DELETE FROM partners WHERE id=?").bind(o.id).run();return json({ok:true});}
 if(m==='POST'&&p==='/api/admin/member-check')return liveMemberCheck(req,env,u);
 if(m==="GET"&&p==="/api/admin/ratings"){
   const date=u.searchParams.get("date")||"",demo=u.searchParams.get("demo")==="1"?1:0;if(date&&!dateOK(date))return error("Fecha inválida.");
   const where=" FROM member_route_ratings v JOIN member_profiles p ON v.member_id=p.id JOIN routes r ON v.route_date=r.date WHERE (?='' OR v.route_date=?) AND (?=1 OR p.demo=0)";
   const stats=await env.DB.prepare("SELECT count(*) AS total,AVG(v.score) AS average"+where).bind(date,date,demo).first();
   const ratings=(await env.DB.prepare("SELECT v.route_date,v.score,v.comment,v.updated,p.name,p.demo,r.title"+where+" ORDER BY v.updated DESC LIMIT 100").bind(date,date,demo).all()).results;return json({stats,ratings});
 }
 if(m==="GET"&&p==="/api/admin/members"){const members=(await env.DB.prepare("SELECT "+memberCols+" FROM member_profiles ORDER BY number").all()).results,fees=new Map();for(const f of (await env.DB.prepare("SELECT member_id,season FROM member_fees").all()).results)fees.set(f.member_id,[...(fees.get(f.member_id)||[]),f.season]);const packs=new Map((await env.DB.prepare("SELECT member_id,pack_at,keychain_at,hoodie_at FROM member_details").all()).results.map(x=>[x.member_id,x])),minors=new Map((await env.DB.prepare("SELECT member_id,auth_at FROM member_minors").all()).results.map(x=>[x.member_id,x.auth_at]));
   // El pack solo cuenta como pendiente si el socio está activo y ha pagado alguna cuota.
   return json({members:members.map(x=>{const fee=feeStatus(fees.get(x.id)||[]);return {...x,fee,minor:minors.has(x.id),authPending:!!x.active&&minors.get(x.id)==="",packPending:x.active&&fee.state!=="pending"?packItems(packs.get(x.id)||{},x.premium).filter(i=>!i[1]).map(i=>i[0]):[]};})});}
 if(m==="POST"&&p==="/api/admin/member-fee"){
   const o=await smallJSON(req),n=seasonNumber(o.season),current=seasonAt(madridDay());if(!memberIdOK(o.id)||!await getMember(env,o.id))return error("Socio no encontrado.",404);
   if(n===null||typeof o.paid!=="boolean"||(o.paid&&(n<current-1||n>current+3)))return error("Estación no válida.");
   if(o.paid)await env.DB.prepare("INSERT OR IGNORE INTO member_fees(member_id,season,paid_at) VALUES(?,?,?)").bind(o.id,o.season,now()).run();
   else await env.DB.prepare("DELETE FROM member_fees WHERE member_id=? AND season=?").bind(o.id,o.season).run();
   const fees=await memberFees(env,o.id);return json({fee:feeStatus(fees),seasons:feeSeasons(fees)});
 }
 if(m==="GET"&&p==="/api/admin/member-history"){const id=u.searchParams.get("id");if(!memberIdOK(id))return error("Socio no válido.");const profile=await memberProfile(env,id);return profile?json({...profile,internal:await memberInternal(env,id),minor:await memberMinor(env,id),photos:await memberPhotos(env,profile.member),hasEmergency:!!await memberEmergency(env,id)}):error("Socio no encontrado.",404);}
 if(m==="POST"&&p==="/api/admin/member-delete"){
   const o=await smallJSON(req),member=memberIdOK(o.id)&&await getMember(env,o.id);if(!member)return error("Socio no encontrado.",404);
   if(trim(o.number,20).toUpperCase()!==member.number)return error("El número escrito no coincide con el de este socio. No se ha borrado nada.");
   const photos=await memberPhotos(env,member),del=(table,col="member_id")=>env.DB.prepare("DELETE FROM "+table+" WHERE "+col+"=?").bind(o.id);
   await env.DB.batch([...["member_route_ratings","member_attendance","member_sessions","member_nfc_sessions","member_fees","member_details","member_emergency","member_minors","member_style"].map(t=>del(t)),del("member_profiles","id"),env.DB.prepare("DELETE FROM limits WHERE id=?").bind(hex(await hash("member-pin-account|"+member.number+"|"+Math.floor(now()/3600000))))]);
   return json({ok:true,photos});
 }
 if(m==="POST"&&p==="/api/admin/member-minor"){
   const o=await smallJSON(req);if(!memberIdOK(o.id)||!await getMember(env,o.id))return error("Socio no encontrado.",404);
   if(typeof o.minor!=="boolean"||typeof o.authorized!=="boolean"||(o.authorized&&!o.minor))return error("Revisa los datos del menor.");
   if(!o.minor)await env.DB.prepare("DELETE FROM member_minors WHERE member_id=?").bind(o.id).run();
   else {const old=await memberMinor(env,o.id);await env.DB.prepare("INSERT INTO member_minors(member_id,auth_at) VALUES(?,?) ON CONFLICT(member_id) DO UPDATE SET auth_at=excluded.auth_at").bind(o.id,o.authorized?(old.auth_at||madridDay()):"").run();}
   return json(await memberMinor(env,o.id));
 }
 if(m==="POST"&&p==="/api/admin/member-details"){
   const o=await smallJSON(req);if(!memberIdOK(o.id)||!await getMember(env,o.id))return error("Socio no encontrado.",404);
   if(!SIZES.includes(o.size)||!["","si","no"].includes(o.grouped)||!["","facil","medio","experiencia"].includes(o.level))return error("Revisa la talla, el nivel y la experiencia en grupo.");
   if(o.look!==undefined){if(!styleOK(o))return error("Revisa el dibujo del carné.");await saveStyle(env,o.id,o).run();}
   const old=await memberPack(env,o.id),today=madridDay(),at=(on,prev)=>on===true?(prev||today):"";
   await env.DB.prepare("INSERT INTO member_details(member_id,experience,grouped,level,notes,size,print,pack_at,keychain_at,hoodie_at) VALUES(?,?,?,?,?,?,?,?,?,?) ON CONFLICT(member_id) DO UPDATE SET experience=excluded.experience,grouped=excluded.grouped,level=excluded.level,notes=excluded.notes,size=excluded.size,print=excluded.print,pack_at=excluded.pack_at,keychain_at=excluded.keychain_at,hoodie_at=excluded.hoodie_at").bind(o.id,trim(o.experience,80),o.grouped,o.level,trim(o.notes,1000),o.size,trim(o.print,20),at(o.pack,old.pack_at),at(o.keychain,old.keychain_at),at(o.hoodie,old.hoodie_at)).run();
   return json({ok:true});
 }
 if(m==="GET"&&p==="/api/admin/member-emergency"){const id=u.searchParams.get("id");if(!memberIdOK(id)||!await getMember(env,id))return error("Socio no encontrado.",404);return json({contact:await memberEmergency(env,id)});}
 if(m==="POST"&&p==="/api/admin/member-emergency"){
   const o=await smallJSON(req);if(!memberIdOK(o.id)||!await getMember(env,o.id))return error("Socio no encontrado.",404);
   if(o.remove===true){await dropEmergency(env,o.id);return json({ok:true});}
   const contact=emergencyInput(o);if(!contact)return error("Introduce el nombre y un teléfono válido.");
   if(o.consent!==true)return error("Confirma que tienes permiso para guardar este contacto.");
   await saveEmergency(env,o.id,contact);return json({ok:true});
 }
 if(m==="POST"&&p==="/api/admin/member-save"){
   const o=await smallJSON(req),name=trim(o.name,100),bike=trim(o.bike,100),number=trim(o.number,20).toUpperCase(),zone=trim(o.zone,80),id=o.id==="new"?rand(16):o.id;
   if(!memberIdOK(id)||!name||!bike||!/^[a-z0-9-]{1,20}$/i.test(number))return error("Revisa número, nombre y moto.");
   try{if(o.id==="new"){await env.DB.prepare("INSERT INTO member_profiles(id,number,name,bike,zone,premium,anniversary,demo,active,card) VALUES(?,?,?,?,?,?,?,?,?,?)").bind(id,number,name,bike,zone,o.premium?1:0,o.anniversary?1:0,o.demo?1:0,o.active?1:0,rand(16)).run();}
   else {if(!await getMember(env,id))return error("Socio no encontrado.",404);await env.DB.batch([env.DB.prepare("UPDATE member_profiles SET number=?,name=?,bike=?,zone=?,premium=?,anniversary=?,demo=?,active=? WHERE id=?").bind(number,name,bike,zone,o.premium?1:0,o.anniversary?1:0,o.demo?1:0,o.active?1:0,id),env.DB.prepare("DELETE FROM member_sessions WHERE member_id=? AND ?=0").bind(id,o.active?1:0),env.DB.prepare("DELETE FROM member_nfc_sessions WHERE member_id=? AND ?=0").bind(id,o.active?1:0)]);}
   }catch(e){if(String(e).includes("UNIQUE"))return error("Ese número de socio ya existe.",409);throw e;}return json({id});
 }
 if(m==="GET"&&p==="/api/admin/route-attendance"){
   const date=u.searchParams.get("date");if(!dateOK(date))return error("Fecha inválida.");
   return json({ids:(await env.DB.prepare("SELECT member_id FROM member_attendance WHERE route_date=?").bind(date).all()).results.map(x=>x.member_id)});
 }
 if(m==="POST"&&p==="/api/admin/member-attendance"){
   const o=await smallJSON(req);if(!memberIdOK(o.id)||!await getMember(env,o.id)||!dateOK(o.date)||!await ensureRoute(env,o.date))return error("Socio o ruta no válidos.");
   if(o.attended===true)await env.DB.prepare("INSERT OR IGNORE INTO member_attendance(member_id,route_date) VALUES(?,?)").bind(o.id,o.date).run();
   else await env.DB.prepare("DELETE FROM member_attendance WHERE member_id=? AND route_date=?").bind(o.id,o.date).run();return json({ok:true});
 }
 if(m==="POST"&&p==="/api/admin/member-key"){
   const o=await smallJSON(req),member=memberIdOK(o.id)&&await getMember(env,o.id);if(!member)return error("Socio no encontrado.",404);
   const key=o.revoke?null:pinGenerate();await env.DB.batch([env.DB.prepare("UPDATE member_profiles SET key_hash=? WHERE id=?").bind(key?await pinHash(env,o.id,key):null,o.id),env.DB.prepare("DELETE FROM member_sessions WHERE member_id=?").bind(o.id),env.DB.prepare("DELETE FROM limits WHERE id=?").bind(hex(await hash("member-pin-account|"+member.number+"|"+Math.floor(now()/3600000))))]);return json({key});
 }
 if(m==="POST"&&p==="/api/admin/member-card"){
   const o=await smallJSON(req);if(!memberIdOK(o.id)||!await getMember(env,o.id))return error("Socio no encontrado.",404);
   const card=rand(16);await env.DB.batch([env.DB.prepare("UPDATE member_profiles SET card=? WHERE id=?").bind(card,o.id),env.DB.prepare("DELETE FROM member_nfc_sessions WHERE member_id=?").bind(o.id)]);return json({card});
 }
 return null;
}

// Vídeos por trozos (Range): sin esto, los iPhone no los reproducen.
async function video(req,env){
 const full=await env.ASSETS.fetch(new Request(req.url,{method:"GET"}));if(!full.ok)return full;
 const h=new Headers(full.headers);h.set("Accept-Ranges","bytes");h.set("Content-Type","video/mp4");h.set("Cache-Control","public, max-age=3600");
 const data=await full.arrayBuffer(),size=data.byteLength,r=/^bytes=(\d*)-(\d*)$/.exec(req.headers.get("Range")||""),out=(b,status)=>{h.set("Content-Length",String(b.byteLength));return new Response(req.method==="HEAD"?null:b,{status,headers:h})};
 if(!r||(!r[1]&&!r[2]))return out(data,200);
 const from=r[1]?+r[1]:Math.max(0,size-+r[2]),to=r[1]&&r[2]?Math.min(size-1,+r[2]):size-1;
 if(from>to||from>=size){h.set("Content-Range","bytes */"+size);h.set("Content-Length","0");return new Response(null,{status:416,headers:h})}
 h.set("Content-Range","bytes "+from+"-"+to+"/"+size);return out(data.slice(from,to+1),206);
}

async function handle(req,env){
 const u=new URL(req.url),p=u.pathname,m=req.method;
 if(p.startsWith("/assets/rutas/"))return publicLegacy(req,env,u,p);
 if(p.startsWith("/assets/video/")&&p.endsWith(".mp4")&&(m==="GET"||m==="HEAD"))return video(req,env);
 if(!p.startsWith("/api/")&&!p.startsWith("/admin")&&!p.startsWith("/socios")&&p!=="/admin-panel.js")return env.ASSETS.fetch(req);
 if(p==="/admin-panel.js")return env.ASSETS.fetch(req);
 if(!env.DB)return p.startsWith("/admin")?page(shell("En configuración",'<section class="panel"><h1>Panel en configuración</h1><p>El almacenamiento todavía no está conectado.</p></section>'),503):error("Servicio todavía no disponible.",503);
 if(p.startsWith("/admin")&&!configured(env))return page(shell("En configuración",'<section class="login panel"><img class="emblem" src="/assets/logo.webp" alt="MAD125NORTE"><h1>Panel cerrado</h1><p>La contraseña privada todavía no se ha configurado. No hay acceso ni datos de administración disponibles.</p></section>'),503);
 if(m!=="GET"&&m!=="HEAD"&&!sameOrigin(req,u))return p==="/admin/login"?login("No se pudo validar el origen de la petición. Abre de nuevo /admin e inténtalo otra vez.",403):p==="/socios/login"?memberLogin("No se pudo validar la petición. Abre Área privada desde el menú de la web e inténtalo de nuevo.",403):error("Petición no autorizada.",403);
 await setup(env);
 if(p.startsWith('/socios'))return memberPages(req,env,u,p,m);
 if(p==='/admin/cromos'&&m==='GET'){if(!await auth(req,env))return login();return albumPage(await sharedCardRoutes(env),null,true,u.searchParams.get('imagen'));}
 if(p.startsWith('/admin/member-preview/')&&m==='GET'){if(!await auth(req,env))return login();const id=p.split('/').pop();const profile=memberIdOK(id)&&await memberProfile(env,id);return profile?memberView(profile,true,{open:false},await memberExtra(env)):error('Socio no encontrado.',404);}
 if(p==="/admin"||p==="/admin/"){if(m!=="GET")return error("Método no permitido.",405);return await auth(req,env)?page(adminHTML()):login();}
 if(p==="/admin/guia"&&m==="GET")return await auth(req,env)?page(adminGuide()):login();
 if(p==="/admin/ofrecer-socio"&&m==="GET")return await auth(req,env)?page(adminSales(u.origin)):login();
 if(p==="/admin/login"&&m==="POST"){
   if(!await limit(req,env,"login",5))return login("Demasiados intentos. Espera 15 minutos.",429);
   let pass;try{pass=new URLSearchParams(new TextDecoder().decode(await bytes(req,2048))).get("password")||"";}catch{return login("Petición inválida.",400);}
   if(!await equals(pass,env.ADMIN_PASSWORD))return login("Contraseña incorrecta.",401);
   const token=rand();await env.DB.batch([env.DB.prepare("DELETE FROM sessions WHERE expires<?").bind(now()),env.DB.prepare("DELETE FROM limits WHERE expires<?").bind(now()),env.DB.prepare("INSERT INTO sessions VALUES (?,?)").bind(hex(await hash(token)),now()+8*3600000)]);
   return redirect("/admin",sessionCookie(token,28800));
 }
 if(p==="/admin/logout"&&m==="POST"){const t=cookie(req);if(t)await env.DB.prepare("DELETE FROM sessions WHERE token_hash=?").bind(hex(await hash(t))).run();return redirect("/admin",sessionCookie("",0));}
 if(p==="/api/gallery"&&m==="GET")return publicGallery(env);
 if(p.startsWith("/api/photo/")&&m==="GET"){const id=p.split("/").pop();if(!/^[a-f0-9]{32}$/.test(id))return error("Foto no encontrada.",404);const row=await env.DB.prepare("SELECT p.data FROM photos p LEFT JOIN photo_details d ON p.id=d.id LEFT JOIN route_visibility v ON p.route_date=v.date WHERE p.id=? AND p.status='approved' AND COALESCE(d.trashed,0)=0 AND COALESCE(v.hidden,0)=0").bind(id).first();return row?imageResponse(row):error("Foto no encontrada.",404);}
 if(p==="/api/route"&&m==="POST"){
   if(!configured(env))return error("El envío aún no está activo.",503);
   if(!await limit(req,env,"code",30))return error("Demasiados intentos. Vuelve en 15 minutos.",429);
   const o=await smallJSON(req),r=await activeRoute(env,o.code);return r?json(r):error("Código no válido o caducado.",404);
 }
 if(p==="/api/upload"&&m==="POST"){
   if(!configured(env))return error("El envío aún no está activo.",503);
   if(!await limit(req,env,"upload",40))return error("Límite de envíos alcanzado. Vuelve en 15 minutos.",429);
   const r=await activeRoute(env,req.headers.get("X-Route-Code"));if(!r)return error("Código no válido o caducado.",403);
   let author;try{author=trim(decodeURIComponent(req.headers.get("X-Photo-Alias")||""),60);}catch{return error("Nombre no válido.");}
   if(!author||req.headers.get("X-Photo-Consent")!=="yes")return error("Nombre y autorización obligatorios.");
   if(req.headers.get("content-type")!=="image/jpeg")return error("Solo se admite JPEG optimizado.",415);
   let b;try{b=await bytes(req,MAX_BYTES);}catch{return error("La foto es demasiado grande.",413);}
   if(b.length<32||b[0]!==255||b[1]!==216||b[2]!==255||b[b.length-2]!==255||b[b.length-1]!==217)return error("Imagen JPEG inválida.",415);
   const id=rand(16);
   try{await env.DB.prepare("INSERT INTO photos VALUES(?,?,?,'pending',?,?)").bind(id,r.date,author,b.buffer,now()).run();}catch(e){if(String(e).includes("photo quota"))return error("El álbum o el almacenamiento está lleno. Contacta con la administración.",409);throw e;}
   return json({ok:true,id},201);
 }
 if(p.startsWith("/api/admin/")){
   if(!await auth(req,env))return error("Inicia sesión para continuar.",401);
   const mextra=await memberAdmin(req,env,u,p,m);if(mextra)return mextra;const extra=await adminExtra(req,env,u,p,m);if(extra)return extra;
   if(m==="GET"&&p==="/api/admin/routes")return json({routes:await allRoutes(env)});
   if(m==="POST"&&p==="/api/admin/routes"){
     const o=await smallJSON(req),date=o.date,title=trim(o.title,100),summary=trim(o.summary,500),days=Number(o.days);
     if(!dateOK(date)||!title||![1,3,7].includes(days))return error("Introduce fecha, nombre y duración válidos.");
     if(await routeHidden(env,date))return error("Restaura la ruta antes de generar un código.");
     const code=rand(8).toUpperCase(),expires=now()+days*86400000;
     await env.DB.prepare("INSERT INTO routes(date,title,summary,code,expires,published) VALUES(?,?,?,?,?,?) ON CONFLICT(date) DO UPDATE SET title=excluded.title,summary=excluded.summary,code=excluded.code,expires=excluded.expires,published=excluded.published").bind(date,title,summary,code,expires,o.published===true?1:0).run();
     return json({code,expires});
   }
   if(m==="POST"&&p==="/api/admin/revoke"){const o=await smallJSON(req);if(!dateOK(o.date))return error("Fecha inválida.");await env.DB.prepare("UPDATE routes SET expires=0 WHERE date=?").bind(o.date).run();return json({ok:true});}
   if(m==="GET"&&p==="/api/admin/photos"){
     const requested=u.searchParams.get("status"),status=requested==="approved"?"approved":"pending",trash=requested==="trash"?1:0,date=u.searchParams.get("date")||"",offset=Math.max(0,Math.min(500,Number(u.searchParams.get("offset"))||0));
     if(date&&!dateOK(date))return error("Fecha inválida.");
     const photos=(await env.DB.prepare("SELECT p.id,p.route_date,p.author,p.status,p.created,COALESCE(d.caption,'') AS caption,COALESCE(d.alt,'') AS alt FROM photos p LEFT JOIN photo_details d ON p.id=d.id WHERE COALESCE(d.trashed,0)=? AND (p.status=? OR ?=1) AND (?='' OR p.route_date=?) ORDER BY p.created DESC LIMIT 25 OFFSET ?").bind(trash,status,trash,date,date,offset).all()).results;
     return json({photos:photos.slice(0,24),more:photos.length>24});
   }
   if(m==="GET"&&p.startsWith("/api/admin/photo/")){const id=p.split("/").pop();if(!/^[a-f0-9]{32}$/.test(id))return error("Foto no encontrada.",404);const row=await env.DB.prepare("SELECT data FROM photos WHERE id=?").bind(id).first();return row?imageResponse(row):error("Foto no encontrada.",404);}
   if(m==="POST"&&p==="/api/admin/moderate"){
     const o=await smallJSON(req);if(!/^[a-f0-9]{32}$/.test(o.id||"")||!["approve","delete","unpublish","restore","purge"].includes(o.action))return error("Acción inválida.");
     if(o.action==="approve")await env.DB.prepare("UPDATE photos SET status='approved' WHERE id=? AND NOT EXISTS(SELECT 1 FROM photo_details d WHERE d.id=photos.id AND d.trashed=1)").bind(o.id).run();
     if(o.action==="unpublish")await env.DB.prepare("UPDATE photos SET status='pending' WHERE id=?").bind(o.id).run();
     if(o.action==="delete")await env.DB.prepare("INSERT INTO photo_details(id,trashed) VALUES(?,1) ON CONFLICT(id) DO UPDATE SET trashed=1").bind(o.id).run();
     if(o.action==="restore")await env.DB.batch([env.DB.prepare("UPDATE photos SET status='pending' WHERE id=?").bind(o.id),env.DB.prepare("UPDATE photo_details SET trashed=0 WHERE id=?").bind(o.id)]);
     if(o.action==="purge")await env.DB.prepare("DELETE FROM photos WHERE id=? AND EXISTS(SELECT 1 FROM photo_details d WHERE d.id=photos.id AND d.trashed=1)").bind(o.id).run();
     return json({ok:true});
   }
 }
 return error("No encontrado.",404);
}
export default {async fetch(req,env){try{return await handle(req,env);}catch(e){console.error("MAD125NORTE:",String(e).slice(0,160));return error("Error temporal. Inténtalo de nuevo más tarde.",500);}}};
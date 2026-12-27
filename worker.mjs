const MAX_BYTES=600000,MAX_TOTAL=500,MAX_ROUTE=80;
const encoder=new TextEncoder();
const LEGACY_ROUTES=[{"date":"2026-08-23","title":"El Atazar, Canencia y Miraflores","summary":"Presa de El Atazar · Puerto de Canencia · Aperitivo en Miraflores de la Sierra."},{"date":"2026-08-09","title":"La Morcuera, Navacerrada y La Pedriza","summary":"Puerto de la Morcuera · Presa de Navacerrada · Final previsto en Torreznos La Pedriza."},{"date":"2026-07-18","title":"Cruz Verde y mirador de Ángel Nieto","summary":"Cruz Verde · Mirador de Ángel Nieto."},{"date":"2026-06-21","title":"La Morcuera y Rascafría","summary":"Puerto de la Morcuera → Rascafría."},{"date":"2026-05-23","title":"El Atazar y Pontón de la Oliva","summary":"Colmenar Viejo → Presa de El Atazar → Pontón de la Oliva. Salida de tarde."},{"date":"2026-05-17","title":"Robledo de Chavela","summary":"Colmenar Viejo → Robledo de Chavela."},{"date":"2026-05-01","title":"Cruz Verde","summary":"Itinerario previsto en el cartel (76 km aprox.): Colmenar Viejo → Puente del Grajal → Hoyo de Manzanares → Torrelodones → Galapagar → Presa de Valmayor → Valdemorillo."},{"date":"2026-04-26","title":"Puerto de la Morcuera","summary":"Salida al Puerto de la Morcuera. Compartimos una jornada de montaña, motos y compañía, con paradas para disfrutar de las vistas y recordar la ruta."}];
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
const shell=(title,body,script="")=>'<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>'+title+' · MAD125NORTE</title><link rel="icon" href="/assets/logo.webp"><link rel="stylesheet" href="/panel.css"><header class="top"><a href="/" class="brand"><img src="/assets/logo.webp" alt=""> MAD<span>125</span>NORTE</a><a href="/">Web pública ↗</a></header><main class="wrap">'+body+'</main>'+(script?'<script defer src="'+script+'"></script>':'')+'</html>';
const login=(msg="",status=200)=>page(shell("Acceso privado",'<section class="login panel"><img class="emblem" src="/assets/logo.webp" alt="MAD125NORTE"><p class="eyebrow">ADMINISTRACIÓN</p><h1>Acceso privado</h1><p class="muted">Solo para la administración de MAD125NORTE.</p>'+(msg?'<p role="status" class="notice">'+msg+'</p>':'')+'<form action="/admin/login" method="post"><label>Contraseña de administración<input type="password" name="password" autocomplete="current-password" maxlength="256" required></label><button type="submit">Entrar al panel</button></form></section>'),status);
const adminHTML=()=>shell("Panel privado","<div class=\"pagehead\"><div><p class=\"eyebrow\">MAD125NORTE · ADMINISTRACIÓN PRIVADA</p><h1>Panel de administración</h1><p class=\"muted\">Gestiona el contenido de tu comunidad desde un solo lugar.</p><a class=\"button-link\" href=\"/admin/cromos\">Ver álbum de cromos →</a></div><form action=\"/admin/logout\" method=\"post\"><button class=\"secondary\">Cerrar sesión</button></form></div>\n<div class=\"stats\"><div><span>Rutas</span><strong id=\"routes-count\">—</strong></div><div><span>Fotos pendientes</span><strong id=\"pending-count\">—</strong></div><div><span>Fotos publicadas</span><strong id=\"approved-count\">—</strong></div></div>\n<nav class=\"tabs admin-nav\" aria-label=\"Administración\"><button class=\"secondary active\" data-view=\"photos\">Fotografías</button><button class=\"secondary\" data-view=\"routes\">Rutas y códigos</button><button class=\"secondary\" data-view=\"content\">Eventos y avisos</button><button class=\"secondary\" data-view=\"members\">Socios</button><button class=\"secondary\" data-view=\"partners\">Descuentos</button></nav>\n<p id=\"status\" role=\"status\" class=\"notice\" hidden></p>\n<section id=\"view-photos\" class=\"panel\"><div class=\"pagehead\"><div><h2>Galería de fotografías</h2><p class=\"muted small\">Edita las imágenes publicadas o revisa nuevas aportaciones.</p></div><div class=\"row\"><button id=\"add-photo\">+ Añadir foto</button><button id=\"refresh\" class=\"secondary\">Actualizar</button></div></div><label>Filtrar por ruta<select id=\"filter\"><option value=\"\">Todas las rutas</option></select></label><div class=\"tabs\"><button class=\"secondary active\" data-photo-tab=\"approved\">Publicadas</button><button class=\"secondary\" data-photo-tab=\"pending\">Pendientes</button><button class=\"secondary\" data-photo-tab=\"legacy\">Álbum original</button><button class=\"secondary\" data-photo-tab=\"trash\">Papelera</button></div><div id=\"photos\" class=\"photos\"></div><div class=\"pagination\"><button id=\"prev\" class=\"secondary\">← Anterior</button><span id=\"pagenum\"></span><button id=\"next\" class=\"secondary\">Siguiente →</button></div></section>\n<section id=\"view-routes\" hidden><div class=\"grid\"><section class=\"panel\"><h2>Crear o editar ruta</h2><form id=\"route-form\"><label>Elegir ruta<select id=\"known\"><option value=\"\">Nueva ruta</option></select></label><label>Fecha<input id=\"date\" type=\"date\" required></label><label>Nombre<input id=\"title\" maxlength=\"100\" required></label><label>Recorrido y descripción<textarea id=\"summary\" maxlength=\"500\" rows=\"4\"></textarea></label><label class=\"check\"><input id=\"published\" type=\"checkbox\" checked> Publicar ficha (para rutas sin fotos)</label><label>Duración del nuevo código<select id=\"days\"><option value=\"1\">24 horas</option><option value=\"3\">3 días</option><option value=\"7\">7 días</option></select></label><div class=\"row\"><button type=\"submit\" value=\"save\">Guardar ruta</button><button type=\"submit\" value=\"code\" class=\"secondary\">Guardar y generar código</button></div></form><p class=\"muted small\">Guardar una ruta no cambia su código. Generar otro código invalida el anterior. Archivar oculta la ruta y sus fotos de la web.</p></section><section class=\"panel\"><h2>Rutas y acceso de miembros</h2><div id=\"route-list\" class=\"list\"></div></section></div></section>\n<section id=\"view-content\" hidden><div class=\"grid\"><section class=\"panel\"><h2>Próximas rutas y eventos</h2><form id=\"event-form\"><input type=\"hidden\" id=\"event-id\"><label>Tipo<select id=\"event-kind\"><option value=\"route\">Ruta</option><option value=\"event\">Otro evento</option></select></label><label>Fecha<input type=\"date\" id=\"event-date\" required></label><label>Nombre<input id=\"event-title\" maxlength=\"100\" required></label><label>Descripción<textarea id=\"event-details\" rows=\"4\" maxlength=\"600\" required></textarea></label><fieldset id=\"event-route\" class=\"route-fields\"><legend>Datos de la ruta</legend><p class=\"muted small\">No pongas la hora ni el punto de salida: eso va en el grupo de WhatsApp.</p><label>Puntos de interés, en orden (uno por línea, máximo 8)<textarea id=\"event-stops\" rows=\"4\" required></textarea></label><label>Final de la ruta<input id=\"event-finish\" maxlength=\"80\" required></label><label>Kilómetros aproximados<input type=\"number\" id=\"event-km\" min=\"1\" max=\"999\" step=\"1\" required></label><label>Duración aproximada en horas<input type=\"number\" id=\"event-hours\" min=\"0.5\" max=\"24\" step=\"0.5\" required></label><label>Dificultad<select id=\"event-level\"><option value=\"facil\">Fácil</option><option value=\"medio\">Media</option><option value=\"experiencia\">Con experiencia</option></select></label><button type=\"button\" class=\"secondary\" id=\"event-map\">Probar el mapa ↗</button><p class=\"muted small\">El mapa empieza en el primer punto de interés y termina en el final. Si Google no encuentra un sitio, añade el pueblo.</p></fieldset><label class=\"check\"><input type=\"checkbox\" id=\"event-active\" checked> Publicar en la web</label><div class=\"row\"><button>Guardar</button><button id=\"new-event\" type=\"button\" class=\"secondary\">Nuevo</button></div></form><div id=\"event-list\" class=\"list content-list\"></div></section><section class=\"panel\"><h2>Comunicado emergente y banner</h2><form id=\"notice-form\"><label class=\"check\"><input type=\"checkbox\" id=\"notice-enabled\"> Mostrar aviso durante las fechas elegidas</label><label>Desde<input type=\"date\" id=\"notice-start\" required></label><label>Hasta (inclusive)<input type=\"date\" id=\"notice-end\" required></label><label>Texto del banner<input id=\"notice-banner\" maxlength=\"65\" required></label><label>Título del comunicado<input id=\"notice-title\" maxlength=\"100\" required></label><label>Mensaje<textarea id=\"notice-body\" rows=\"8\" maxlength=\"1200\" required></textarea></label><button>Guardar aviso</button></form><p class=\"muted small\">El aviso se abre al entrar en la web y se puede volver a abrir desde el banner.</p></section></div></section>\n<section id=\"view-members\" hidden><div class=\"grid\"><section class=\"panel\"><h2>Ficha del socio</h2><p class=\"muted small\">Prueba privada. Los perfiles de demostración no representan asistencias reales.</p><form id=\"member-form\"><input type=\"hidden\" id=\"member-id\" value=\"new\"><label>Número de socio<input id=\"member-number\" maxlength=\"20\" required></label><label>Nombre<input id=\"member-name\" maxlength=\"100\" required></label><label>Moto<input id=\"member-bike\" maxlength=\"100\" required></label><label>Localidad (opcional)<input id=\"member-zone\" maxlength=\"80\"></label><label>Modalidad<select id=\"member-premium\"><option value=\"0\">Socio</option><option value=\"1\">Socio Plus</option></select></label><label class=\"check\"><input type=\"checkbox\" id=\"member-anniversary\"> Insignia de un año</label><label class=\"check\"><input type=\"checkbox\" id=\"member-demo\" checked> Perfil de demostración</label><label class=\"check\"><input type=\"checkbox\" id=\"member-active\" checked> Socio activo</label><div class=\"row\"><button>Guardar ficha</button><button type=\"button\" class=\"secondary\" id=\"member-new\">Nuevo</button></div></form><div id=\"member-actions\" hidden><p id=\"member-key-output\" class=\"notice\" hidden></p><div class=\"row\"><button id=\"member-preview\">Ver carné privado</button><button id=\"member-key\" class=\"secondary\">Generar PIN de 6 cifras</button><button id=\"member-revoke\" class=\"danger\">Revocar PIN</button><button id=\"member-card-copy\" class=\"secondary\">Copiar enlace NFC</button><button id=\"member-card-reset\" class=\"secondary\">Renovar enlace NFC</button></div><h3>Menor de edad</h3><p id=\"minor-warning\" class=\"notice error\" role=\"status\" hidden>Falta la autorización de su padre, madre o tutor legal.</p><label class=\"check\"><input type=\"checkbox\" id=\"minor-on\"> <span>Es menor de 18 años</span></label><label class=\"check\" id=\"minor-auth-field\" hidden><input type=\"checkbox\" id=\"minor-auth\"> <span>Autorización recibida</span></label><p class=\"muted small\">Se guarda al instante. Edad mínima: 16 años. Aquí solo se apunta que tienes la autorización; no se guarda el documento. Quita la marca cuando cumpla 18.</p><h3>Cuotas por estación</h3><p id=\"member-fee-status\" class=\"fee-badge\" role=\"status\"></p><p class=\"muted small\">Marca una estación cuando la haya pagado. Se guarda al instante. La web no cobra nada.</p><div id=\"member-fees\" class=\"list\"></div><h3>Experiencia, notas y pack</h3><form id=\"details-form\"><label>Tiempo conduciendo<input id=\"details-experience\" maxlength=\"80\" placeholder=\"Ej. 6 meses\"></label><label>¿Ha salido en grupo?<select id=\"details-grouped\"><option value=\"\">Sin indicar</option><option value=\"si\">Sí</option><option value=\"no\">No</option></select></label><label>Rutas recomendadas<select id=\"details-level\"><option value=\"\">Sin valorar</option><option value=\"facil\">Fáciles</option><option value=\"medio\">Hasta dificultad media</option><option value=\"experiencia\">Todas</option></select></label><label>Notas privadas (el socio no las ve)<textarea id=\"details-notes\" rows=\"3\" maxlength=\"1000\"></textarea></label><p class=\"muted small\">Escribe solo lo necesario para las rutas. Evita datos de salud.</p><div id=\"hoodie-fields\"><label>Talla de la sudadera<select id=\"details-size\"><option value=\"\">Sin indicar</option><option>XS</option><option>S</option><option>M</option><option>L</option><option>XL</option><option>XXL</option><option>3XL</option></select></label><label>Nombre en la sudadera<input id=\"details-print\" maxlength=\"20\"></label></div><p><strong>Entregado</strong></p><label class=\"check\"><input type=\"checkbox\" id=\"details-pack\"> <span>Pack de bienvenida</span></label><label class=\"check\"><input type=\"checkbox\" id=\"details-keychain\"> <span>Llavero</span></label><label class=\"check\" id=\"hoodie-check\"><input type=\"checkbox\" id=\"details-hoodie\"> <span>Sudadera personalizada</span></label><button>Guardar datos</button></form><h3>Contacto de emergencia</h3><p id=\"emergency-info\" class=\"muted small\"></p><button type=\"button\" class=\"secondary\" id=\"emergency-show\">Mostrar o editar</button><form id=\"emergency-form\" hidden><label>Nombre<input id=\"emergency-name\" maxlength=\"80\" required autocomplete=\"off\"></label><label>Relación (opcional)<input id=\"emergency-relation\" maxlength=\"40\" placeholder=\"Ej. hermana\" autocomplete=\"off\"></label><label>Teléfono<input id=\"emergency-phone\" type=\"tel\" maxlength=\"20\" required autocomplete=\"off\"></label><label class=\"check\"><input type=\"checkbox\" id=\"emergency-consent\" required> <span>El socio me ha dado permiso y su contacto lo sabe</span></label><div class=\"row\"><button>Guardar contacto</button><button type=\"button\" class=\"secondary\" id=\"emergency-hide\">Ocultar</button><button type=\"button\" class=\"danger\" id=\"emergency-remove\">Borrar contacto</button></div></form><h3>Asistencia por ruta</h3><p class=\"muted small\">Marca una ruta para registrar la asistencia de este socio. Se guarda al instante.</p><div id=\"member-attendance\" class=\"list\"></div><h3>Borrar socio</h3><p class=\"muted small\">Borra su ficha, cuotas, historial, valoraciones, pack, notas, contacto y accesos. No se puede recuperar. Si solo deja de venir un tiempo, desmarca Socio activo.</p><button type=\"button\" class=\"danger\" id=\"delete-open\">Borrar socio</button><form id=\"delete-form\" hidden><p id=\"delete-photos\" class=\"notice\"></p><label>Escribe el número de socio para confirmar<input id=\"delete-number\" maxlength=\"20\" required autocomplete=\"off\"></label><div class=\"row\"><button class=\"danger\">Borrar definitivamente</button><button type=\"button\" class=\"secondary\" id=\"delete-cancel\">Cancelar</button></div></form></div></section><section class=\"panel\"><div class=\"pagehead\"><h2>Socios</h2><button class=\"secondary\" type=\"button\" id=\"member-check\">Comprobar acceso</button></div><div id=\"member-check-result\" role=\"status\" class=\"notice\" hidden></div><label>Filtrar socios<select id=\"fee-filter\"><option value=\"\">Todos los socios</option><option value=\"expired\">Caducados</option><option value=\"soon\">Caducan pronto</option><option value=\"pending\">Cuota pendiente</option><option value=\"ok\">Al día</option><option value=\"pack\">Con pack por entregar</option><option value=\"minor\">Menores sin autorización</option></select></label><p id=\"fee-summary\" class=\"muted small\"></p><div id=\"members-list\" class=\"list\"></div><hr class=\"member-divider\"><h2>Valoraciones de rutas</h2><label>Filtrar por ruta<select id=\"rating-filter\"><option value=\"\">Todas las rutas</option></select></label><label class=\"check\"><input type=\"checkbox\" id=\"rating-demo\"> Incluir valoraciones de demostración</label><p id=\"rating-summary\" class=\"muted\"></p><div id=\"rating-list\" class=\"list\"></div></section></div></section><section id=\"view-partners\" hidden><div class=\"grid\"><section class=\"panel\"><h2>Colaborador y descuento</h2><form id=\"partner-form\"><input type=\"hidden\" id=\"partner-id\"><label>Colaborador<input id=\"partner-name\" maxlength=\"80\" required></label><label>Descuento<input id=\"partner-offer\" maxlength=\"120\" required placeholder=\"Ej. 10 % en aceite y filtros\"></label><label>Cómo usarlo (solo con la cuota al día)<textarea id=\"partner-how\" rows=\"3\" maxlength=\"300\" placeholder=\"Ej. Enseña tu carné antes de pagar\"></textarea></label><label>Web (opcional)<input type=\"url\" id=\"partner-url\" maxlength=\"300\" placeholder=\"https://\"></label><label>Válido hasta (opcional)<input type=\"date\" id=\"partner-until\"></label><label class=\"check\"><input type=\"checkbox\" id=\"partner-plus\"> Solo para Socio Plus</label><label class=\"check\"><input type=\"checkbox\" id=\"partner-active\" checked> Mostrar a los socios</label><div class=\"row\"><button>Guardar</button><button type=\"button\" class=\"secondary\" id=\"partner-new\">Nuevo</button></div></form></section><section class=\"panel\"><h2>Colaboradores</h2><p class=\"muted small\">Solo se ven en el área privada de los socios.</p><div id=\"partner-list\" class=\"list\"></div></section></div></section><dialog id=\"photo-editor\" class=\"editor\"><form id=\"photo-form\"><div class=\"pagehead\"><h2 id=\"editor-title\">Editar fotografía</h2><button type=\"button\" class=\"secondary\" id=\"editor-close\" aria-label=\"Cerrar\">×</button></div><div class=\"editor-preview\"><img id=\"editor-image\" alt=\"Vista previa\"></div><div class=\"row rotate\"><button type=\"button\" class=\"secondary\" id=\"rotate-left\">↶ Girar</button><button type=\"button\" class=\"secondary\" id=\"rotate-right\">Girar ↷</button></div><label>Imagen nueva (opcional al editar)<input type=\"file\" id=\"photo-file\" accept=\"image/*\"></label><label>Ruta<select id=\"photo-date\" required></select></label><label>Pie de foto<textarea id=\"photo-caption\" maxlength=\"300\" rows=\"2\"></textarea></label><label>Texto alternativo (describe la imagen)<input id=\"photo-alt\" maxlength=\"180\"></label><p class=\"muted small\" id=\"editor-help\">Al sustituir o girar una imagen se optimiza para la web.</p><p id=\"editor-status\" role=\"status\" class=\"notice\" hidden></p><div class=\"row\"><button id=\"photo-submit\">Guardar cambios</button><button type=\"button\" id=\"photo-cancel\" class=\"secondary\">Cancelar</button></div></form></dialog>",'/admin-panel.js');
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
async function memberProfile(env,id){const member=await getMember(env,id);if(!member)return null;const routes=(await env.DB.prepare("SELECT r.date,r.title,r.summary,v.score,v.comment FROM member_attendance a JOIN routes r ON a.route_date=r.date LEFT JOIN member_route_ratings v ON v.route_date=a.route_date AND v.member_id=a.member_id WHERE a.member_id=? ORDER BY r.date DESC").bind(id).all()).results;const fees=await memberFees(env,id),pack=await memberPack(env,id),fee=feeStatus(fees),valid=fee.state==="ok"||fee.state==="soon";return {member,routes,pack,partners:await memberPartners(env,member.premium,valid),fee,seasons:feeSeasons(fees)};}
async function memberAuth(req,env){return (await memberSession(req,env))?.id||null;}
async function memberSession(req,env){const t=memberCookie(req);if(!t)return null;const token=hex(await hash(t)),stamp=now();const row=await env.DB.prepare("SELECT p.id,'pin' AS via FROM member_sessions s JOIN member_profiles p ON p.id=s.member_id WHERE s.token_hash=? AND s.expires>? AND p.active=1 AND p.key_hash IS NOT NULL UNION ALL SELECT p.id,'nfc' AS via FROM member_nfc_sessions s JOIN member_profiles p ON p.id=s.member_id AND p.card=s.card WHERE s.token_hash=? AND s.expires>? AND p.active=1 LIMIT 1").bind(token,stamp,token,stamp).first();return row||null;}
function pinGenerate(){let n;const a=new Uint32Array(1),span=900000,cap=Math.floor(4294967296/span)*span;do{crypto.getRandomValues(a);n=a[0]}while(n>=cap);return String(100000+n%span)}
async function pinHash(env,id,pin){const k=await crypto.subtle.importKey("raw",encoder.encode("MAD125NORTE PIN v1|"+env.ADMIN_PASSWORD),{name:"HMAC",hash:"SHA-256"},false,["sign"]);return "pin:v1:"+hex(new Uint8Array(await crypto.subtle.sign("HMAC",k,encoder.encode(id+"|"+pin))))}
async function accountLimit(env,number){const slot=Math.floor(now()/3600000),id=hex(await hash("member-pin-account|"+number+"|"+slot));const row=await env.DB.prepare("INSERT INTO limits(id,hits,expires) VALUES(?,1,?) ON CONFLICT(id) DO UPDATE SET hits=hits+1 RETURNING hits").bind(id,(slot+1)*3600000).first();return {id,allowed:row.hits<=6};}
const memberLogin=(msg="",status=200,card="")=>page(shell("Área privada de socios",'<section class="login panel"><img class="emblem" src="/assets/logo.webp" alt="MAD125NORTE"><p class="eyebrow">ÁREA PRIVADA DE SOCIOS</p><h1>Tu cuenta MAD125NORTE</h1><p class="muted">Consulta tu carné y tu historial de rutas. Solo tú puedes acceder a tu ficha.</p>'+(msg?'<p class="notice" role="status">'+htmlEscape(msg)+'</p>':'')+'<form method="post" action="/socios/login"><input type="hidden" name="card" value="'+htmlEscape(card)+'"><label>Número de socio<input name="number" autocomplete="username" required maxlength="20"></label><label for="member-login-pin">PIN personal</label><div class="pin-field"><input id="member-login-pin" type="password" name="key" autocomplete="current-password" inputmode="numeric" maxlength="80" required placeholder="6 cifras"><button type="button" class="secondary" id="toggle-pin" aria-controls="member-login-pin" aria-pressed="false">Mostrar</button></div><p class="muted small">Introduce el PIN de 6 cifras que te ha facilitado el STAFF.</p><button type="submit">Entrar</button></form><p class="muted small">Solicita tu PIN personal al STAFF. Si tienes un carné NFC, también puedes acceder con su enlace privado.</p><p class="small"><a class="inline" href="/privacidad.html">Privacidad</a></p></section>',"/member-login.js"),status);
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
 const grid=routes.length?'<div class="cromo-grid">'+routes.map(r=>'<div class="cromo-item">'+routeCollectible(r,imageMode)+(profile?'<div class="cromo-attendance '+(attends.has(r.date)?'is-attended':'')+'">'+(attends.has(r.date)?(profile.member.demo?'✓ Asistencia de ejemplo':'✓ Asistencia registrada'):'Sin asistencia registrada')+'</div>':'')+(r.summary?'<details class="cromo-info"><summary>Información de la ruta</summary><p>'+htmlEscape(r.summary)+'</p></details>':'')+'</div>').join("")+'</div>':'<p class="muted">Todavía no hay rutas publicadas.</p>';
 return page(shell("Álbum de cromos",'<div class="pagehead"><div><p class="eyebrow">'+(admin?"VISTA PREVIA · ADMINISTRACIÓN":"ÁREA PRIVADA DE SOCIOS")+'</p><h1>Álbum de cromos</h1><p class="muted">Un recuerdo por cada ruta. El mismo cromo para toda la comunidad.</p></div><a class="button-link" href="'+back+'">'+(admin?"Volver a administración":"Volver a mi carné")+'</a></div>'+imageNav+'<section class="panel cromo-section"><div class="pagehead"><div><h2>Colección MAD125NORTE</h2><p class="muted small">'+routes.length+' cromos'+(profile?' · '+count+' '+(count===1?'asistencia':'asistencias')+(profile.member.demo?' de ejemplo':count===1?' registrada':' registradas'):'')+'</p></div></div>'+grid+'</section><p class="muted small">Las ilustraciones IA son recreaciones artísticas inspiradas en las rutas, no fotografías ni representaciones exactas de los lugares. Puedes cambiar a las fotos reales de la galería. Las rutas futuras sin ilustración mostrarán su foto o el emblema oficial. La asistencia individual se indica fuera del cromo. Mueve el ratón o el dedo sobre un cromo para inclinarlo y púlsalo para ver sus dos caras.</p>',"/cromo-flip.js"));
}

function memberView(profile,admin=false,emergency={open:false}){const {member:m,routes,fee,pack,partners}=profile,valid=fee.state==="ok"||fee.state==="soon";
 const partnersHTML='<section class="panel" id="descuentos"><h2>Descuentos para socios</h2>'+(partners.length&&!valid?'<p class="notice">Para usar los descuentos necesitas tener la cuota al día. Contacta con el STAFF.</p>':'')+(partners.length?'<div class="partner-list">'+partners.map(x=>'<article class="partner"><h3>'+htmlEscape(x.name)+(x.plus?' <span class="partner-plus">Solo Plus</span>':'')+'</h3><p class="partner-offer">'+htmlEscape(x.offer)+'</p>'+(x.how?'<p class="muted">'+htmlEscape(x.how)+'</p>':'')+(x.until?'<p class="muted small">Hasta el '+htmlEscape(showDate(x.until))+'</p>':'')+(x.url?'<a href="'+htmlEscape(x.url)+'" target="_blank" rel="noopener noreferrer">Ver web del colaborador ↗</a>':'')+'</article>').join("")+'</div>'+(valid?'<p class="muted small">Enseña tu carné digital en el establecimiento.</p>':''):'<p class="muted">Todavía no hay descuentos activos.</p>')+'</section>';
 const packHTML='<section class="panel"><h2>Mi pack</h2><ul class="pack-list">'+packItems(pack,m.premium).map(([name,at])=>'<li><span>'+name+'</span><strong class="'+(at?"done":"")+'">'+(at?"Entregado el "+showDate(at):"Pendiente de entrega")+'</strong></li>').join("")+'</ul>'+(m.premium?'<p class="muted small">Talla: '+htmlEscape(pack.size||"sin indicar")+' · Nombre en la sudadera: '+htmlEscape(pack.print||"sin indicar")+'</p>':'')+'</section>';
 const c=emergency.contact,emergencyHTML='<section class="panel"><h2>Contacto de emergencia</h2>'+(admin?'<p class="muted">El socio solo lo ve si entra con su PIN. Consúltalo desde su ficha.</p>':!emergency.open?'<p class="muted">Por seguridad, solo se muestra si entras con tu PIN. Cierra la sesión y entra con tu número de socio y tu PIN.</p>':c?'<p><strong>'+htmlEscape(c.name)+'</strong>'+(c.relation?' · '+htmlEscape(c.relation):'')+'<br>'+htmlEscape(c.phone)+'</p><p class="muted small">Solo lo ves tú y la administración. Puedes cambiarlo o borrarlo en Editar mis datos.</p>':'<p class="muted">No has indicado ninguno. Es voluntario: puedes añadirlo en Editar mis datos.</p>')+'</section>';
 const tier=m.premium?"Socio Plus":"Socio",feeText=fee.state==="expired"?"Caducó el "+showDate(fee.until):fee.until?"Válida hasta el "+showDate(fee.until):"Contacta con el STAFF";
 const feeNotice=fee.state==="expired"?'<p class="notice fee-notice expired" role="status"><strong>Tu cuota está caducada desde el '+htmlEscape(showDate(fee.until))+'.</strong> Conservas tu carné, tus cromos y tu historial, pero el carné no es válido para descuentos hasta que renueves. Contacta con el STAFF.</p>':fee.state==="soon"?'<p class="notice fee-notice soon" role="status"><strong>Tu cuota caduca el '+htmlEscape(showDate(fee.until))+'.</strong> Contacta con el STAFF para renovar la siguiente estación.</p>':"";
 return page(shell("Mi carné privado",'<div class="pagehead"><div><p class="eyebrow">'+(admin?"VISTA PREVIA · ADMINISTRACIÓN":"ÁREA PRIVADA DE SOCIOS")+'</p><h1>Mi carné digital</h1></div>'+(admin?'<a class="button-link" href="/admin">Volver a administración</a>':'<form action="/socios/logout" method="post"><button class="secondary">Cerrar sesión</button></form>')+'</div>'+(m.demo?'<p class="notice">Perfil de demostración · datos y asistencias de ejemplo. No cuentan como registros reales.</p>':'')+feeNotice+'<section class="member-card fee-'+fee.state+'"><div class="member-card-logo"><img src="/assets/logo.webp" alt="MAD125NORTE"><span>COMUNIDAD MOTERA · MADRID NORTE</span></div><div><p class="eyebrow">SOCIO Nº '+htmlEscape(m.number)+'</p><h2>'+htmlEscape(m.name)+'</h2><p class="member-bike">'+htmlEscape(m.bike)+'</p>'+(m.zone?'<p class="muted">'+htmlEscape(m.zone)+'</p>':'')+'<p class="fee-badge '+fee.state+'"><strong>'+htmlEscape(fee.label)+'</strong> · '+htmlEscape(feeText)+'</p><div class="member-badges">'+(m.premium?'<div class="premium-medal"><span aria-hidden="true">★</span><strong>PLUS</strong><small>Socio Plus</small></div>':'')+(m.anniversary?'<div class="anniversary-medal"><span aria-hidden="true">1</span><strong>AÑO</strong><small>Con MAD125NORTE</small></div>':'')+'</div></div></section><div class="stats member-stats"><div><span>Rutas realizadas</span><strong>'+routes.length+'</strong></div><div><span>Kilómetros registrados</span><strong>—</strong><p class="small muted">Pendiente de registrar</p></div><div><span>Modalidad</span><strong class="member-state">'+tier+'</strong><p class="small muted">'+htmlEscape(fee.label)+(m.active?"":" · cuenta inactiva")+'</p></div></div><section class="panel cromo-entry"><div class="cromo-entry-title"><img src="/assets/logo.webp" alt=""><div><h2>Mi álbum de cromos</h2><p class="muted small">Coleccionables de las rutas · ilustraciones IA y fotos originales.</p></div></div><a class="button-link" href="'+(admin?'/admin/cromos':'/socios/cromos')+'">Ver colección →</a></section>'+(admin?'':emergency.open?'<p><a class="button-link" href="/socios/datos">Editar mis datos</a></p>':'<p class="muted small">Para editar tus datos, cierra la sesión y entra con tu PIN.</p>')+partnersHTML+packHTML+emergencyHTML+'<section class="panel"><h2>Mi historial de rutas</h2><div class="member-history">'+(routes.length?routes.map(r=>'<article class="member-route" id="route-'+htmlEscape(r.date)+'"><div class="member-route-info"><time>'+htmlEscape(showDate(r.date))+'</time><h3>'+htmlEscape(r.title)+'</h3><p class="muted">'+htmlEscape(r.summary)+'</p>'+routeReview(r,admin)+(admin?'':'<a class="button-link member-upload-link" href="/socios/fotos?date='+htmlEscape(r.date)+'">+ Subir fotos de esta ruta</a>')+'</div><span class="attendance-check">✓ '+(m.demo?"Ejemplo":"Asistencia")+'</span></article>').join(""):'<p class="muted">Todavía no hay rutas registradas.</p>')+'</div></section><p class="small"><a class="inline" href="/privacidad.html">Privacidad</a></p>'));}
async function memberEditPage(env,id,msg="",status=200,draft={}){
 const m=await getMember(env,id),pack=await memberPack(env,id),c=await memberEmergency(env,id),v=(k,saved)=>htmlEscape(draft[k]??saved??"");
 const hoodie=!m.premium?'':pack.hoodie_at?'<p class="muted small">La sudadera ya está entregada: talla '+htmlEscape(pack.size||"sin indicar")+', nombre '+htmlEscape(pack.print||"sin indicar")+'.</p>':'<label>Talla de la sudadera<select name="size">'+SIZES.map(s=>'<option value="'+s+'"'+((draft.size??pack.size)===s?' selected':'')+'>'+(s||"Sin indicar")+'</option>').join("")+'</select></label><label>Nombre en la sudadera<input name="print" maxlength="20" value="'+v("print",pack.print)+'"></label>';
 return page(shell("Mis datos",'<div class="pagehead"><div><p class="eyebrow">ÁREA PRIVADA DE SOCIOS</p><h1>Mis datos</h1></div><a class="button-link" href="/socios">Volver a mi carné</a></div>'+(msg?'<p class="notice'+(status===200?'':' error')+'" role="status">'+htmlEscape(msg)+'</p>':'')+'<section class="panel"><h2>Moto y localidad</h2><form method="post" action="/socios/datos"><label>Moto<input name="bike" maxlength="100" required value="'+v("bike",m.bike)+'"></label><label>Localidad (opcional)<input name="zone" maxlength="80" value="'+v("zone",m.zone)+'"></label>'+hoodie+'<button>Guardar mis datos</button></form><p class="muted small">Para cambiar tu nombre o tu número de socio, contacta con el STAFF.</p></section><section class="panel"><h2>Contacto de emergencia</h2><p class="muted small">Es voluntario. Solo lo ves tú y la administración, y se usa únicamente si te pasa algo en una ruta. Avisa a esa persona antes de añadirla. <a class="inline" href="/privacidad.html">Política de privacidad</a>.</p><form method="post" action="/socios/emergencia"><label>Nombre<input name="name" maxlength="80" required autocomplete="off" value="'+v("name",c?.name)+'"></label><label>Relación (opcional)<input name="relation" maxlength="40" autocomplete="off" value="'+v("relation",c?.relation)+'"></label><label>Teléfono<input name="phone" type="tel" maxlength="20" required autocomplete="off" value="'+v("phone",c?.phone)+'"></label><label class="check"><input type="checkbox" name="consent" value="yes" required> <span>Acepto que se guarde este contacto y la persona lo sabe</span></label><button>Guardar contacto</button></form>'+(c?'<form method="post" action="/socios/emergencia"><button class="danger" name="action" value="remove">Borrar contacto</button></form>':'')+'</section>'),status);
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
   if(id){const profile=await memberProfile(env,id);if(profile)return memberView(profile,false,session.via==="pin"?{open:true,contact:await memberEmergency(env,id)}:{open:false});}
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
   await env.DB.batch([...["member_route_ratings","member_attendance","member_sessions","member_nfc_sessions","member_fees","member_details","member_emergency","member_minors"].map(t=>del(t)),del("member_profiles","id"),env.DB.prepare("DELETE FROM limits WHERE id=?").bind(hex(await hash("member-pin-account|"+member.number+"|"+Math.floor(now()/3600000))))]);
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

async function handle(req,env){
 const u=new URL(req.url),p=u.pathname,m=req.method;
 if(p.startsWith("/assets/rutas/"))return publicLegacy(req,env,u,p);
 if(!p.startsWith("/api/")&&!p.startsWith("/admin")&&!p.startsWith("/socios")&&p!=="/admin-panel.js")return env.ASSETS.fetch(req);
 if(p==="/admin-panel.js")return env.ASSETS.fetch(req);
 if(!env.DB)return p.startsWith("/admin")?page(shell("En configuración",'<section class="panel"><h1>Panel en configuración</h1><p>El almacenamiento todavía no está conectado.</p></section>'),503):error("Servicio todavía no disponible.",503);
 if(p.startsWith("/admin")&&!configured(env))return page(shell("En configuración",'<section class="login panel"><img class="emblem" src="/assets/logo.webp" alt="MAD125NORTE"><h1>Panel cerrado</h1><p>La contraseña privada todavía no se ha configurado. No hay acceso ni datos de administración disponibles.</p></section>'),503);
 if(m!=="GET"&&m!=="HEAD"&&!sameOrigin(req,u))return p==="/admin/login"?login("No se pudo validar el origen de la petición. Abre de nuevo /admin e inténtalo otra vez.",403):p==="/socios/login"?memberLogin("No se pudo validar la petición. Abre Área privada desde el menú de la web e inténtalo de nuevo.",403):error("Petición no autorizada.",403);
 await setup(env);
 if(p.startsWith('/socios'))return memberPages(req,env,u,p,m);
 if(p==='/admin/cromos'&&m==='GET'){if(!await auth(req,env))return login();return albumPage(await sharedCardRoutes(env),null,true,u.searchParams.get('imagen'));}
 if(p.startsWith('/admin/member-preview/')&&m==='GET'){if(!await auth(req,env))return login();const id=p.split('/').pop();const profile=memberIdOK(id)&&await memberProfile(env,id);return profile?memberView(profile,true):error('Socio no encontrado.',404);}
 if(p==="/admin"||p==="/admin/"){if(m!=="GET")return error("Método no permitido.",405);return await auth(req,env)?page(adminHTML()):login();}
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
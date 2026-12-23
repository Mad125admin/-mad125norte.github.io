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
const adminHTML=()=>shell("Panel privado","<div class=\"pagehead\"><div><p class=\"eyebrow\">MAD125NORTE · ADMINISTRACIÓN PRIVADA</p><h1>Panel de administración</h1><p class=\"muted\">Gestiona el contenido de tu comunidad desde un solo lugar.</p><a class=\"button-link\" href=\"/admin/cromos?modelo=comparar\">Comparar modelos de cromos →</a></div><form action=\"/admin/logout\" method=\"post\"><button class=\"secondary\">Cerrar sesión</button></form></div>\n<div class=\"stats\"><div><span>Rutas</span><strong id=\"routes-count\">—</strong></div><div><span>Fotos pendientes</span><strong id=\"pending-count\">—</strong></div><div><span>Fotos publicadas</span><strong id=\"approved-count\">—</strong></div></div>\n<nav class=\"tabs admin-nav\" aria-label=\"Administración\"><button class=\"secondary active\" data-view=\"photos\">Fotografías</button><button class=\"secondary\" data-view=\"routes\">Rutas y códigos</button><button class=\"secondary\" data-view=\"content\">Eventos y avisos</button><button class=\"secondary\" data-view=\"members\">Socios</button></nav>\n<p id=\"status\" role=\"status\" class=\"notice\" hidden></p>\n<section id=\"view-photos\" class=\"panel\"><div class=\"pagehead\"><div><h2>Galería de fotografías</h2><p class=\"muted small\">Edita las imágenes publicadas o revisa nuevas aportaciones.</p></div><div class=\"row\"><button id=\"add-photo\">+ Añadir foto</button><button id=\"refresh\" class=\"secondary\">Actualizar</button></div></div><label>Filtrar por ruta<select id=\"filter\"><option value=\"\">Todas las rutas</option></select></label><div class=\"tabs\"><button class=\"secondary active\" data-photo-tab=\"approved\">Publicadas</button><button class=\"secondary\" data-photo-tab=\"pending\">Pendientes</button><button class=\"secondary\" data-photo-tab=\"legacy\">Álbum original</button><button class=\"secondary\" data-photo-tab=\"trash\">Papelera</button></div><div id=\"photos\" class=\"photos\"></div><div class=\"pagination\"><button id=\"prev\" class=\"secondary\">← Anterior</button><span id=\"pagenum\"></span><button id=\"next\" class=\"secondary\">Siguiente →</button></div></section>\n<section id=\"view-routes\" hidden><div class=\"grid\"><section class=\"panel\"><h2>Crear o editar ruta</h2><form id=\"route-form\"><label>Elegir ruta<select id=\"known\"><option value=\"\">Nueva ruta</option></select></label><label>Fecha<input id=\"date\" type=\"date\" required></label><label>Nombre<input id=\"title\" maxlength=\"100\" required></label><label>Recorrido y descripción<textarea id=\"summary\" maxlength=\"500\" rows=\"4\"></textarea></label><label class=\"check\"><input id=\"published\" type=\"checkbox\" checked> Publicar ficha (para rutas sin fotos)</label><label>Duración del nuevo código<select id=\"days\"><option value=\"1\">24 horas</option><option value=\"3\">3 días</option><option value=\"7\">7 días</option></select></label><div class=\"row\"><button type=\"submit\" value=\"save\">Guardar ruta</button><button type=\"submit\" value=\"code\" class=\"secondary\">Guardar y generar código</button></div></form><p class=\"muted small\">Guardar una ruta no cambia su código. Generar otro código invalida el anterior. Archivar oculta la ruta y sus fotos de la web.</p></section><section class=\"panel\"><h2>Rutas y acceso de miembros</h2><div id=\"route-list\" class=\"list\"></div></section></div></section>\n<section id=\"view-content\" hidden><div class=\"grid\"><section class=\"panel\"><h2>Próximos eventos</h2><form id=\"event-form\"><input type=\"hidden\" id=\"event-id\"><label>Fecha<input type=\"date\" id=\"event-date\" required></label><label>Nombre del evento<input id=\"event-title\" maxlength=\"100\" required></label><label>Información<textarea id=\"event-details\" rows=\"4\" maxlength=\"600\" required></textarea></label><label class=\"check\"><input type=\"checkbox\" id=\"event-active\" checked> Publicar evento</label><div class=\"row\"><button>Guardar evento</button><button id=\"new-event\" type=\"button\" class=\"secondary\">Nuevo</button></div></form><div id=\"event-list\" class=\"list content-list\"></div></section><section class=\"panel\"><h2>Comunicado emergente y banner</h2><form id=\"notice-form\"><label class=\"check\"><input type=\"checkbox\" id=\"notice-enabled\"> Mostrar aviso durante las fechas elegidas</label><label>Desde<input type=\"date\" id=\"notice-start\" required></label><label>Hasta (inclusive)<input type=\"date\" id=\"notice-end\" required></label><label>Texto del banner<input id=\"notice-banner\" maxlength=\"65\" required></label><label>Título del comunicado<input id=\"notice-title\" maxlength=\"100\" required></label><label>Mensaje<textarea id=\"notice-body\" rows=\"8\" maxlength=\"1200\" required></textarea></label><button>Guardar aviso</button></form><p class=\"muted small\">El aviso se abre al entrar en la web y se puede volver a abrir desde el banner.</p></section></div></section>\n<section id=\"view-members\" hidden><div class=\"grid\"><section class=\"panel\"><h2>Ficha del socio</h2><p class=\"muted small\">Prueba privada. Los perfiles de demostración no representan asistencias reales.</p><form id=\"member-form\"><input type=\"hidden\" id=\"member-id\" value=\"new\"><label>Número de socio<input id=\"member-number\" maxlength=\"20\" required></label><label>Nombre<input id=\"member-name\" maxlength=\"100\" required></label><label>Moto<input id=\"member-bike\" maxlength=\"100\" required></label><label>Localidad (opcional)<input id=\"member-zone\" maxlength=\"80\"></label><label class=\"check\"><input type=\"checkbox\" id=\"member-premium\"> Miembro Plus</label><label class=\"check\"><input type=\"checkbox\" id=\"member-anniversary\"> Insignia de un año</label><label class=\"check\"><input type=\"checkbox\" id=\"member-demo\" checked> Perfil de demostración</label><label class=\"check\"><input type=\"checkbox\" id=\"member-active\" checked> Socio activo</label><div class=\"row\"><button>Guardar ficha</button><button type=\"button\" class=\"secondary\" id=\"member-new\">Nuevo</button></div></form><div id=\"member-actions\" hidden><p id=\"member-key-output\" class=\"notice\" hidden></p><div class=\"row\"><button id=\"member-preview\">Ver carné privado</button><button id=\"member-key\" class=\"secondary\">Generar PIN de 6 cifras</button><button id=\"member-revoke\" class=\"danger\">Revocar PIN</button><button id=\"member-card-copy\" class=\"secondary\">Copiar enlace NFC</button><button id=\"member-card-reset\" class=\"secondary\">Renovar enlace NFC</button></div><h3>Asistencia por ruta</h3><p class=\"muted small\">Marca una ruta para registrar la asistencia de este socio. Se guarda al instante.</p><div id=\"member-attendance\" class=\"list\"></div></div></section><section class=\"panel\"><div class=\"pagehead\"><h2>Socios</h2><button class=\"secondary\" type=\"button\" id=\"member-check\">Comprobar acceso</button></div><div id=\"member-check-result\" role=\"status\" class=\"notice\" hidden></div><div id=\"members-list\" class=\"list\"></div><hr class=\"member-divider\"><h2>Valoraciones de rutas</h2><label>Filtrar por ruta<select id=\"rating-filter\"><option value=\"\">Todas las rutas</option></select></label><label class=\"check\"><input type=\"checkbox\" id=\"rating-demo\"> Incluir valoraciones de demostración</label><p id=\"rating-summary\" class=\"muted\"></p><div id=\"rating-list\" class=\"list\"></div></section></div></section><dialog id=\"photo-editor\" class=\"editor\"><form id=\"photo-form\"><div class=\"pagehead\"><h2 id=\"editor-title\">Editar fotografía</h2><button type=\"button\" class=\"secondary\" id=\"editor-close\" aria-label=\"Cerrar\">×</button></div><div class=\"editor-preview\"><img id=\"editor-image\" alt=\"Vista previa\"></div><div class=\"row rotate\"><button type=\"button\" class=\"secondary\" id=\"rotate-left\">↶ Girar</button><button type=\"button\" class=\"secondary\" id=\"rotate-right\">Girar ↷</button></div><label>Imagen nueva (opcional al editar)<input type=\"file\" id=\"photo-file\" accept=\"image/*\"></label><label>Ruta<select id=\"photo-date\" required></select></label><label>Pie de foto<textarea id=\"photo-caption\" maxlength=\"300\" rows=\"2\"></textarea></label><label>Texto alternativo (describe la imagen)<input id=\"photo-alt\" maxlength=\"180\"></label><p class=\"muted small\" id=\"editor-help\">Al sustituir o girar una imagen se optimiza para la web.</p><p id=\"editor-status\" role=\"status\" class=\"notice\" hidden></p><div class=\"row\"><button id=\"photo-submit\">Guardar cambios</button><button type=\"button\" id=\"photo-cancel\" class=\"secondary\">Cancelar</button></div></form></dialog>",'/admin-panel.js');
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
   const events=(await env.DB.prepare("SELECT * FROM site_events ORDER BY date DESC").all()).results;
   const notice=await env.DB.prepare("SELECT * FROM site_notice WHERE id=1").first();
   return json({events,notice});
 }
 if(m==="POST"&&p==="/api/admin/event-save"){
   const o=await smallJSON(req),title=trim(o.title,100),date=o.date,details=trim(o.details,600);if(!title||!dateOK(date)||!details)return error("Introduce el nombre, fecha y detalles.");
   const id=/^[a-f0-9]{32}$/.test(o.id||"")?o.id:rand(16);
   await env.DB.prepare("INSERT INTO site_events(id,date,title,details,active) VALUES(?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET date=excluded.date,title=excluded.title,details=excluded.details,active=excluded.active").bind(id,date,title,details,o.active===true?1:0).run();
   return json({ok:true});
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
 const events=(await env.DB.prepare("SELECT id,date,title,details FROM site_events WHERE active=1 ORDER BY date ASC").all()).results;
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
const memberCols="id,number,name,bike,zone,premium,anniversary,demo,active,card,key_hash IS NOT NULL AS enabled";
async function getMember(env,id){return env.DB.prepare("SELECT "+memberCols+" FROM member_profiles WHERE id=?").bind(id).first();}
async function memberProfile(env,id){const member=await getMember(env,id);if(!member)return null;const routes=(await env.DB.prepare("SELECT r.date,r.title,r.summary,v.score,v.comment FROM member_attendance a JOIN routes r ON a.route_date=r.date LEFT JOIN member_route_ratings v ON v.route_date=a.route_date AND v.member_id=a.member_id WHERE a.member_id=? ORDER BY r.date DESC").bind(id).all()).results;return {member,routes};}
async function memberAuth(req,env){const t=memberCookie(req);if(!t)return null;const token=hex(await hash(t)),stamp=now();const row=await env.DB.prepare("SELECT p.id FROM member_sessions s JOIN member_profiles p ON p.id=s.member_id WHERE s.token_hash=? AND s.expires>? AND p.active=1 AND p.key_hash IS NOT NULL UNION ALL SELECT p.id FROM member_nfc_sessions s JOIN member_profiles p ON p.id=s.member_id AND p.card=s.card WHERE s.token_hash=? AND s.expires>? AND p.active=1 LIMIT 1").bind(token,stamp,token,stamp).first();return row?.id||null;}
function pinGenerate(){let n;const a=new Uint32Array(1),span=900000,cap=Math.floor(4294967296/span)*span;do{crypto.getRandomValues(a);n=a[0]}while(n>=cap);return String(100000+n%span)}
async function pinHash(env,id,pin){const k=await crypto.subtle.importKey("raw",encoder.encode("MAD125NORTE PIN v1|"+env.ADMIN_PASSWORD),{name:"HMAC",hash:"SHA-256"},false,["sign"]);return "pin:v1:"+hex(new Uint8Array(await crypto.subtle.sign("HMAC",k,encoder.encode(id+"|"+pin))))}
async function accountLimit(env,number){const slot=Math.floor(now()/3600000),id=hex(await hash("member-pin-account|"+number+"|"+slot));const row=await env.DB.prepare("INSERT INTO limits(id,hits,expires) VALUES(?,1,?) ON CONFLICT(id) DO UPDATE SET hits=hits+1 RETURNING hits").bind(id,(slot+1)*3600000).first();return {id,allowed:row.hits<=6};}
const memberLogin=(msg="",status=200,card="")=>page(shell("Área privada de socios",'<section class="login panel"><img class="emblem" src="/assets/logo.webp" alt="MAD125NORTE"><p class="eyebrow">ÁREA PRIVADA DE SOCIOS</p><h1>Tu cuenta MAD125NORTE</h1><p class="muted">Consulta tu carné y tu historial de rutas. Solo tú puedes acceder a tu ficha.</p>'+(msg?'<p class="notice" role="status">'+htmlEscape(msg)+'</p>':'')+'<form method="post" action="/socios/login"><input type="hidden" name="card" value="'+htmlEscape(card)+'"><label>Número de socio<input name="number" autocomplete="username" required maxlength="20"></label><label for="member-login-pin">PIN personal</label><div class="pin-field"><input id="member-login-pin" type="password" name="key" autocomplete="current-password" inputmode="numeric" maxlength="80" required placeholder="6 cifras"><button type="button" class="secondary" id="toggle-pin" aria-controls="member-login-pin" aria-pressed="false">Mostrar</button></div><p class="muted small">Introduce el PIN de 6 cifras que te ha facilitado el STAFF.</p><button type="submit">Entrar</button></form><p class="muted small">Solicita tu PIN personal al STAFF. Si tienes un carné NFC, también puedes acceder con su enlace privado.</p></section>',"/member-login.js"),status);
const showDate=d=>new Date(d+"T12:00:00Z").toLocaleDateString("es-ES",{timeZone:"Europe/Madrid",day:"numeric",month:"long",year:"numeric"});
function routeReview(r,admin){
 const score=Number(r.score)||0;
 if(admin)return score?'<p class="review-summary">★ '+score+'/5'+(r.comment?' · '+htmlEscape(r.comment):'')+'</p>':'<p class="muted small">Sin valoración</p>';
 const choices=[1,2,3,4,5].map(x=>'<label class="rating-option"><input type="radio" name="score" value="'+x+'" '+(score===x?'checked ':'')+'required><span>'+x+' ★</span></label>').join("");
 return '<details class="route-review"><summary>'+(score?'Mi valoración: '+score+'/5 ★ · Editar':'Valorar ruta (opcional)')+'</summary><form action="/socios/rating" method="post"><input type="hidden" name="date" value="'+htmlEscape(r.date)+'"><fieldset><legend>¿Cómo fue la ruta?</legend><div class="rating-options">'+choices+'</div></fieldset><label>Comentario opcional<textarea name="comment" rows="2" maxlength="500" placeholder="Organización, ambiente o sugerencias">'+htmlEscape(r.comment||"")+'</textarea></label><div class="row"><button type="submit">Guardar valoración</button>'+(score?'<button type="submit" class="secondary" name="action" value="remove" formnovalidate>Retirar valoración</button>':'')+'</div><p class="muted small">Solo administración puede ver tu valoración.</p></form></details>';
}
function memberUploadPage(r){return page(shell("Comparte tus fotos",'<main class="upload"><div class="pagehead"><div><p class="eyebrow">ÁREA PRIVADA · FOTOS</p><h1>Comparte tus fotos</h1></div><a class="button-link" href="/socios">Volver a mi carné</a></div><section class="panel"><h2>'+htmlEscape(r.title)+'</h2><p class="muted">'+htmlEscape(showDate(r.date))+'</p><form id="member-upload-form" data-date="'+htmlEscape(r.date)+'"><label>Fotos (máximo 10 por envío)<input id="files" type="file" accept="image/jpeg,image/png,image/webp" multiple required></label><div id="preview" class="file-preview"></div><label class="check"><input id="consent" type="checkbox" required> Confirmo que puedo compartir estas fotos y autorizo su publicación en la galería. Si aparecen personas identificables, cuento con su permiso.</label><p class="muted small">Las imágenes se optimizan en tu dispositivo y quedan pendientes de aprobación. Tu nombre solo se muestra al STAFF.</p><button>Enviar para revisión</button></form></section><p id="status" role="status" class="notice" hidden></p></main>',"/member-upload.js"));}
async function memberAttended(env,id,date){return dateOK(date)&&await env.DB.prepare("SELECT r.date,r.title FROM member_attendance a JOIN routes r ON r.date=a.route_date WHERE a.member_id=? AND a.route_date=?").bind(id,date).first();}

const CARD_MODELS=[{id:"metal",label:"Metal",desc:"Marco cromado, ficha motera, imágenes y reverso de colección."},{id:"deportivo",label:"Sport",desc:"Negro y rojo, con paisaje motero protagonista."},{id:"premium",label:"Premium",desc:"Acabado dorado y detalles metalizados."},{id:"clasico",label:"Vintage",desc:"Papel crema, estilo de álbum clásico."}];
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

const CARD_ROUTE_DETAILS={
 "2026-04-26":{zone:"Puerto de la Morcuera",points:"Mirador y puerto de montaña"},
 "2026-05-01":{zone:"Cruz Verde",points:"Colmenar Viejo · Valmayor · Valdemorillo (previsto)",distance:"76 km aprox. (previstos)"},
 "2026-05-17":{zone:"Robledo de Chavela",points:"Colmenar Viejo · Robledo de Chavela"},
 "2026-05-23":{zone:"El Atazar",points:"Presa de El Atazar · Pontón de la Oliva"},
 "2026-06-21":{zone:"Sierra de Guadarrama",points:"Puerto de la Morcuera · Rascafría"},
 "2026-07-18":{zone:"Puerto de Cruz Verde",points:"Cruz Verde · Mirador de Ángel Nieto"},
 "2026-08-09":{zone:"Sierra de Guadarrama",points:"Morcuera · Navacerrada · La Pedriza (prevista)"},
 "2026-08-23":{zone:"Sierra Norte",points:"El Atazar · Canencia · Miraflores"}
};
const CARD_MONTHS=["ENERO","FEBRERO","MARZO","ABRIL","MAYO","JUNIO","JULIO","AGOSTO","SEPTIEMBRE","OCTUBRE","NOVIEMBRE","DICIEMBRE"];
function metalRating(label,score){
 const valid=Number.isInteger(score)&&score>=1&&score<=5;
 return '<div class="metal-rating"><span>'+label+'</span><span class="metal-stars" aria-hidden="true">'+Array.from({length:5},(_,i)=>'<span class="'+(valid&&i<score?'on':'off')+'">'+(valid&&i<score?'★':'☆')+'</span>').join("")+'</span><strong>'+(valid?score+'/5':'—')+'</strong></div>';
}
function metalCollectible(r,imageMode){
 const t=htmlEscape(r.title),year=r.date.slice(0,4),day=r.date.slice(8,10),month=CARD_MONTHS[Number(r.date.slice(5,7))-1]||"",stamp=day+"."+r.date.slice(5,7)+"."+year;
 const ai=imageMode==="ia"&&CARD_AI_ART[r.date],cover=ai?{url:"/assets/cromos/ia-grupo-"+r.date+".webp",alt:"Ilustración generada por IA: "+ai}:r.cover;
 const photo=(p,source)=>'<div class="metal-photo">'+(p?'<img loading="lazy" decoding="async" src="'+htmlEscape(p.url)+'" alt="'+htmlEscape(p.alt||r.title)+'">':'<div class="metal-placeholder"><img src="/assets/logo.webp" alt=""><span>Imagen pendiente</span></div>')+'<span class="metal-photo-label">'+source+'</span></div>';
 const second=imageMode==="real"&&r.second&&cover&&r.second.url!==cover.url?r.second:null;
 const details=CARD_ROUTE_DETAILS[r.date]||{},scores=CARD_SCORES[r.date]||[];
 const row=(name,value)=>'<div class="metal-row"><span>'+name+'</span><strong>'+htmlEscape(value)+'</strong></div>';
 const front='<div class="cromo-face metal-front"><div class="metal-top"><img src="/assets/logo.webp" alt="MAD125NORTE"><div class="metal-wordmark"><span>125 CC · EDICIÓN 2K'+year.slice(-2)+'</span><strong>MAD<span>125</span>NORTE</strong></div><div class="metal-date"><b>'+day+'</b><span>'+month+'</span><small>'+year+'</small></div></div><div class="metal-route-name"><h3>'+t+'</h3></div><div class="metal-images'+(second?' metal-images-two':'')+'">'+photo(cover,ai?"Ilustración IA":cover?"Foto original":"MAD125NORTE")+(second?photo(second,"Foto original"):"")+'</div><div class="metal-details">'+row("Distancia",details.distance||"Sin registrar")+row("Zona destacada",details.zone||r.title)+row("Itinerario",details.points||r.title)+row("Estado",r.interrupted?"Ruta no completada":"Ruta del álbum")+'</div><div class="metal-skill-heading">Valoraciones de ruta</div><div class="metal-ratings">'+metalRating("Dificultad",scores[0])+metalRating("Clima",scores[1])+metalRating("Técnica",scores[2])+'</div><p class="metal-note">Estimaciones orientativas · clima: exigencia estacional, no registro meteorológico.</p><div class="metal-footer"><span>Más que una comunidad, una familia.</span><b>R · '+stamp+'</b></div></div>';
 const reverse='<div class="cromo-face metal-back"><div class="metal-back-top"><span>COLECCIÓN DE RUTAS</span><i></i></div><div class="metal-back-main"><img src="/assets/logo.webp" alt="MAD125NORTE · Comunidad motera de Madrid Norte"><p>Más que una comunidad,<br><strong>una familia.</strong></p></div><div class="metal-back-bottom"><span>EDICIÓN 2K'+year.slice(-2)+'</span><b>R · '+stamp+'</b></div></div>';
 return '<article class="cromo cromo-metal cromo-flippable" aria-label="Cromo de '+t+'"><div class="cromo-turn"><div class="cromo-side cromo-front">'+front+'</div><div class="cromo-side cromo-reverse" aria-hidden="true">'+reverse+'</div></div><button type="button" class="cromo-flip-button" aria-pressed="false"><span aria-hidden="true">↻</span> <span class="cromo-flip-label">Ver reverso</span></button></article>';
}

function routeCollectible(r,style,imageMode="ia"){
 if(style==="metal")return metalCollectible(r,imageMode);
 const t=htmlEscape(r.title),year=r.date.slice(0,4),stamp=r.date.slice(8,10)+"."+r.date.slice(5,7)+"."+year;
 const ai=imageMode==="ia"&&CARD_AI_ART[r.date],cover=ai?{url:"/assets/cromos/ia-grupo-"+r.date+".webp",alt:"Ilustración generada por IA: "+ai}:r.cover;
 const art=cover?'<img loading="lazy" decoding="async" src="'+htmlEscape(cover.url)+'" alt="'+htmlEscape(cover.alt)+'">':'<div class="cromo-placeholder"><img src="/assets/logo.webp" alt=""><span>Foto pendiente</span></div>';
 const source=ai?"ILUSTRACIÓN IA":cover?"FOTO DE RUTA":"MADRID NORTE";
 const scores=CARD_SCORES[r.date]||[];
 const front='<div class="cromo-face"><div class="cromo-head"><img src="/assets/logo.webp" alt="MAD125NORTE"><span>COLECCIÓN DE RUTAS<strong>EDICIÓN 2K'+year.slice(-2)+'</strong></span><b>'+r.date.slice(8,10)+'<small>/'+r.date.slice(5,7)+'</small></b></div><div class="cromo-visual">'+art+'<span class="cromo-edition">'+source+'</span></div><div class="cromo-title"><span>125 CC · SIERRA NORTE</span><h3>'+t+'</h3><time datetime="'+r.date+'">'+htmlEscape(showDate(r.date))+'</time></div><div class="cromo-bottom"><span>'+ (r.interrupted?'RUTA INTERRUMPIDA':'RECUERDO DE RUTA')+'</span><strong>R · '+stamp+'</strong></div></div>';
 const reverse='<div class="cromo-face cromo-back"><div class="cromo-back-brand"><img src="/assets/logo.webp" alt="MAD125NORTE"><span>COLECCIÓN DE RUTAS<strong>EDICIÓN 2K'+year.slice(-2)+'</strong></span></div><div class="cromo-back-title"><span>FICHA DE RUTA · R '+stamp+'</span><h3>'+t+'</h3></div><div class="cromo-meters">'+cardMeter("Dificultad",scores[0])+cardMeter("Clima",scores[1])+cardMeter("Nivel de técnica",scores[2])+'</div><p class="cromo-score-note">Valoraciones orientativas · 1 bajo / 5 alto.<br>Clima: exigencia estacional estimada, no meteorología registrada.</p><div class="cromo-back-slogan"><strong>MAD<span>125</span>NORTE</strong><span>Más que una comunidad, una familia.</span></div></div>';
 return '<article class="cromo cromo-'+style+' cromo-flippable" aria-label="Cromo de '+t+'"><div class="cromo-turn"><div class="cromo-side cromo-front">'+front+'</div><div class="cromo-side cromo-reverse" aria-hidden="true">'+reverse+'</div></div><button type="button" class="cromo-flip-button" aria-pressed="false"><span aria-hidden="true">↻</span> <span class="cromo-flip-label">Ver reverso</span></button></article>';
}
function albumPage(routes,profile,style,admin=false,imageMode="ia"){
 imageMode=imageMode==="real"?"real":"ia";
 const active=CARD_MODELS.find(s=>s.id===style)?.id||"metal",isCompare=style==="comparar",base=admin?"/admin/cromos":"/socios/cromos",back=admin?"/admin":"/socios";
 const attends=new Set((profile?.routes||[]).map(r=>r.date));
 const count=routes.filter(r=>attends.has(r.date)).length;
 const example=routes.find(r=>r.date==="2026-08-23"&&(r.cover||CARD_AI_ART[r.date]))||routes.find(r=>imageMode==="ia"&&CARD_AI_ART[r.date]||r.cover)||routes[0];
 const suffix="&amp;imagen="+imageMode,model=isCompare?"comparar":active;
 const imageNav='<nav class="cromo-image-tabs" aria-label="Tipo de imagen"><span>Portada del cromo</span><a href="'+base+'?modelo='+model+'&amp;imagen=ia" '+(imageMode==="ia"?'aria-current="page"':'')+'>Ilustraciones IA</a><a href="'+base+'?modelo='+model+'&amp;imagen=real" '+(imageMode==="real"?'aria-current="page"':'')+'>Fotos reales</a></nav>';
 const modelNav='<nav class="cromo-tabs" aria-label="Modelos de cromo">'+CARD_MODELS.map(x=>'<a href="'+base+'?modelo='+x.id+suffix+'" '+(!isCompare&&active===x.id?'aria-current="page"':'')+'>'+x.label+'</a>').join("")+'<a href="'+base+'?modelo=comparar'+suffix+'" '+(isCompare?'aria-current="page"':'')+'>Comparar modelos</a></nav>';
 const comparison=isCompare&&example?'<section class="panel cromo-section"><div class="pagehead"><div><h2>Cuatro estilos, una misma ruta</h2><p class="muted small">Elige el diseño que prefieras. Todos comparten la ruta; el modelo Metal integra la ficha y las valoraciones en la portada.</p></div></div><div class="cromo-grid cromo-compare">'+CARD_MODELS.map(x=>'<div class="cromo-option"><h3>'+x.label+'</h3><p class="muted small">'+x.desc+'</p>'+routeCollectible(example,x.id,imageMode)+'<a class="button-link cromo-select" href="'+base+'?modelo='+x.id+suffix+'">Ver colección en '+x.label+'</a></div>').join("")+'</div></section>':"";
 const grid=routes.length?'<div class="cromo-grid">'+routes.map(r=>'<div class="cromo-item">'+routeCollectible(r,active,imageMode)+(profile?'<div class="cromo-attendance '+(attends.has(r.date)?'is-attended':'')+'">'+(attends.has(r.date)?(profile.member.demo?'✓ Asistencia de ejemplo':'✓ Asistencia registrada'):'Sin asistencia registrada')+'</div>':'')+(r.summary?'<details class="cromo-info"><summary>Información de la ruta</summary><p>'+htmlEscape(r.summary)+'</p></details>':'')+'</div>').join("")+'</div>':'<p class="muted">Todavía no hay rutas publicadas.</p>';
 return page(shell("Álbum de cromos",'<div class="pagehead"><div><p class="eyebrow">'+(admin?"VISTA PREVIA · ADMINISTRACIÓN":"ÁREA PRIVADA DE SOCIOS")+'</p><h1>Álbum de cromos</h1><p class="muted">Un recuerdo por cada ruta. El mismo cromo para toda la comunidad.</p></div><a class="button-link" href="'+back+'">'+(admin?"Volver a administración":"Volver a mi carné")+'</a></div>'+modelNav+imageNav+comparison+'<section class="panel cromo-section"><div class="pagehead"><div><h2>Colección MAD125NORTE</h2><p class="muted small">'+routes.length+' cromos'+(profile?' · '+count+' '+(profile.member.demo?'asistencias de ejemplo':'asistencias registradas'):'')+' · Modelo '+CARD_MODELS.find(x=>x.id===active).label+'</p></div></div>'+grid+'</section><p class="muted small">Las ilustraciones IA son recreaciones artísticas inspiradas en las rutas, no fotografías ni representaciones exactas de los lugares. Puedes cambiar a las fotos reales de la galería. Las rutas futuras sin ilustración mostrarán su foto o el emblema oficial. La asistencia individual se indica fuera del cromo. Pulsa cualquier cromo para ver sus dos caras.</p>',"/cromo-flip.js"));
}

function memberView(profile,admin=false){const {member:m,routes}=profile;return page(shell("Mi carné privado",'<div class="pagehead"><div><p class="eyebrow">'+(admin?"VISTA PREVIA · ADMINISTRACIÓN":"ÁREA PRIVADA DE SOCIOS")+'</p><h1>Mi carné digital</h1></div>'+(admin?'<a class="button-link" href="/admin">Volver a administración</a>':'<form action="/socios/logout" method="post"><button class="secondary">Cerrar sesión</button></form>')+'</div>'+(m.demo?'<p class="notice">Perfil de demostración · datos y asistencias de ejemplo. No cuentan como registros reales.</p>':'')+'<section class="member-card"><div class="member-card-logo"><img src="/assets/logo.webp" alt="MAD125NORTE"><span>COMUNIDAD MOTERA · MADRID NORTE</span></div><div><p class="eyebrow">SOCIO Nº '+htmlEscape(m.number)+'</p><h2>'+htmlEscape(m.name)+'</h2><p class="member-bike">'+htmlEscape(m.bike)+'</p>'+(m.zone?'<p class="muted">'+htmlEscape(m.zone)+'</p>':'')+'<div class="member-badges">'+(m.premium?'<div class="premium-medal"><span aria-hidden="true">★</span><strong>PLUS</strong><small>Miembro Plus</small></div>':'')+(m.anniversary?'<div class="anniversary-medal"><span aria-hidden="true">1</span><strong>AÑO</strong><small>Con MAD125NORTE</small></div>':'')+'</div></div></section><div class="stats member-stats"><div><span>Rutas realizadas</span><strong>'+routes.length+'</strong></div><div><span>Kilómetros registrados</span><strong>—</strong><p class="small muted">Pendiente de registrar</p></div><div><span>Estado</span><strong class="member-state">'+(m.active?"Activo":"Inactivo")+'</strong></div></div><section class="panel cromo-entry"><div class="cromo-entry-title"><img src="/assets/logo.webp" alt=""><div><h2>Mi álbum de cromos</h2><p class="muted small">Coleccionables de las rutas · ilustraciones IA y fotos originales.</p></div></div><a class="button-link" href="'+(admin?'/admin/cromos?modelo=comparar':'/socios/cromos')+'">Ver colección →</a></section><section class="panel"><h2>Mi historial de rutas</h2><div class="member-history">'+(routes.length?routes.map(r=>'<article class="member-route" id="route-'+htmlEscape(r.date)+'"><div class="member-route-info"><time>'+htmlEscape(showDate(r.date))+'</time><h3>'+htmlEscape(r.title)+'</h3><p class="muted">'+htmlEscape(r.summary)+'</p>'+routeReview(r,admin)+(admin?'':'<a class="button-link member-upload-link" href="/socios/fotos?date='+htmlEscape(r.date)+'">+ Subir fotos de esta ruta</a>')+'</div><span class="attendance-check">✓ '+(m.demo?"Ejemplo":"Asistencia")+'</span></article>').join(""):'<p class="muted">Todavía no hay rutas registradas.</p>')+'</div></section>'));}
async function memberPages(req,env,u,p,m){
 if(p==="/socios/cromos"&&m==="GET"){const id=await memberAuth(req,env);if(!id)return memberLogin("Inicia sesión para ver el álbum.",401);const profile=await memberProfile(env,id);return albumPage(await sharedCardRoutes(env),profile,u.searchParams.get("modelo"),false,u.searchParams.get("imagen"));}
 if(p==="/socios"||p==="/socios/"){
   if(m!=="GET")return error("Método no permitido.",405);
   const id=await memberAuth(req,env),card=u.searchParams.get("c")||"";
   if(card){
     if(!await limit(req,env,"nfc-link",40))return memberLogin("Demasiados intentos. Espera 15 minutos.",429);
     const valid=memberIdOK(card)&&await env.DB.prepare("SELECT id,card FROM member_profiles WHERE card=? AND active=1").bind(card).first();
     if(!valid)return memberLogin("Este enlace NFC ya no está activo. Puedes acceder con tu número y PIN.",200);
     if(id===valid.id)return redirect("/socios");
     const token=rand(),prev=memberCookie(req);const stmts=[env.DB.prepare("DELETE FROM member_nfc_sessions WHERE expires<?").bind(now()),env.DB.prepare("INSERT INTO member_nfc_sessions(token_hash,member_id,card,expires) VALUES(?,?,?,?)").bind(hex(await hash(token)),valid.id,valid.card,now()+8*3600000)];
     if(prev)stmts.push(env.DB.prepare("DELETE FROM member_nfc_sessions WHERE token_hash=?").bind(hex(await hash(prev))));
     await env.DB.batch(stmts);const resp=redirect("/socios",memberCookieHeader(token,28800).replace("SameSite=Strict","SameSite=Lax"));resp.headers.set("Referrer-Policy","no-referrer");return resp;
   }
   if(id){const profile=await memberProfile(env,id);if(profile)return memberView(profile);}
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
   const member=await getMember(env,id),author=trim(member.name,50)+(member.demo?" (prueba)":"");const photo=rand(16);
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
 if(m==='POST'&&p==='/api/admin/member-check')return liveMemberCheck(req,env,u);
 if(m==="GET"&&p==="/api/admin/ratings"){
   const date=u.searchParams.get("date")||"",demo=u.searchParams.get("demo")==="1"?1:0;if(date&&!dateOK(date))return error("Fecha inválida.");
   const where=" FROM member_route_ratings v JOIN member_profiles p ON v.member_id=p.id JOIN routes r ON v.route_date=r.date WHERE (?='' OR v.route_date=?) AND (?=1 OR p.demo=0)";
   const stats=await env.DB.prepare("SELECT count(*) AS total,AVG(v.score) AS average"+where).bind(date,date,demo).first();
   const ratings=(await env.DB.prepare("SELECT v.route_date,v.score,v.comment,v.updated,p.name,p.demo,r.title"+where+" ORDER BY v.updated DESC LIMIT 100").bind(date,date,demo).all()).results;return json({stats,ratings});
 }
 if(m==="GET"&&p==="/api/admin/members"){const members=(await env.DB.prepare("SELECT "+memberCols+" FROM member_profiles ORDER BY number").all()).results;return json({members});}
 if(m==="GET"&&p==="/api/admin/member-history"){const id=u.searchParams.get("id");if(!memberIdOK(id))return error("Socio no válido.");const profile=await memberProfile(env,id);return profile?json(profile):error("Socio no encontrado.",404);}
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
 if(p==='/admin/cromos'&&m==='GET'){if(!await auth(req,env))return login();return albumPage(await sharedCardRoutes(env),null,u.searchParams.get('modelo')||'comparar',true,u.searchParams.get('imagen'));}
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
const MAX_BYTES=600000,MAX_TOTAL=500,MAX_ROUTE=80;
const encoder=new TextEncoder();
const schema=[
"CREATE TABLE IF NOT EXISTS routes (date TEXT PRIMARY KEY, title TEXT NOT NULL, summary TEXT NOT NULL, code TEXT NOT NULL UNIQUE, expires INTEGER NOT NULL, published INTEGER NOT NULL DEFAULT 0)",
"CREATE TABLE IF NOT EXISTS photos (id TEXT PRIMARY KEY, route_date TEXT NOT NULL REFERENCES routes(date), author TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('pending','approved')), data BLOB NOT NULL, created INTEGER NOT NULL)",
"CREATE INDEX IF NOT EXISTS route_photo_status ON photos(route_date,status,created)",
"CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, expires INTEGER NOT NULL)",
"CREATE TABLE IF NOT EXISTS limits (id TEXT PRIMARY KEY, hits INTEGER NOT NULL, expires INTEGER NOT NULL)",
"CREATE TRIGGER IF NOT EXISTS photo_quota BEFORE INSERT ON photos WHEN (SELECT count(*) FROM photos)>=500 OR (SELECT count(*) FROM photos WHERE route_date=NEW.route_date)>=80 BEGIN SELECT RAISE(ABORT,'photo quota'); END"
];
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
const adminHTML=()=>shell("Panel privado",'<div class="pagehead"><div><p class="eyebrow">GESTIÓN DE LA COMUNIDAD</p><h1>Panel de administración</h1><p class="muted">Gestiona las rutas y decide qué fotos aparecen en la web.</p></div><form action="/admin/logout" method="post"><button class="secondary">Cerrar sesión</button></form></div><div class="stats"><div><span>Rutas con álbum</span><strong id="routes-count">—</strong></div><div><span>Por revisar</span><strong id="pending-count">—</strong></div><div><span>Publicadas</span><strong id="approved-count">—</strong></div></div><p id="status" role="status" class="notice" hidden></p><div class="grid"><section class="panel"><h2>Crear o seleccionar ruta</h2><form id="route-form"><label>Elegir ruta anterior<select id="known"><option value="">Nueva ruta / elegir fecha</option></select></label><label>Fecha<input id="date" type="date" required></label><label>Nombre de la ruta<input id="title" maxlength="100" required placeholder="Puerto de la Morcuera"></label><label>Descripción / recorrido<textarea id="summary" maxlength="500" rows="3" placeholder="Paradas y breve información"></textarea></label><label>Duración del código<select id="days"><option value="1">24 horas</option><option value="3">3 días</option><option value="7">7 días</option></select></label><label class="check"><input id="published" type="checkbox"> Publicar ficha de ruta (las fotos siempre requieren revisión)</label><button>Guardar ruta y generar código</button></form><p class="muted small">Al generar un código nuevo se desactiva el anterior de la misma fecha.</p></section><section class="panel"><h2>Códigos de acceso</h2><div id="route-list" class="list"><p class="muted">Cargando rutas…</p></div></section></div><section class="panel"><div class="pagehead"><div><h2>Moderación de fotografías</h2><p class="muted small">Las pendientes solo son visibles desde este panel.</p></div><button id="refresh" class="secondary" type="button">Actualizar</button></div><label>Filtrar por fecha<select id="filter"><option value="">Todas las rutas</option></select></label><div class="tabs"><button class="secondary active" id="pending-tab">Pendientes</button><button class="secondary" id="approved-tab">Publicadas</button></div><div id="photos" class="photos"></div><div class="pagination"><button id="prev" class="secondary">← Anterior</button><span id="pagenum"></span><button id="next" class="secondary">Siguiente →</button></div></section>','/admin-panel.js');
async function bytes(req,max){const len=Number(req.headers.get("content-length"));if(len>max)throw new Error("too large");const reader=req.body?.getReader();if(!reader)return new Uint8Array();let chunks=[],size=0;try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>max){await reader.cancel();throw new Error("too large");}chunks.push(value);}}finally{reader.releaseLock();}const result=new Uint8Array(size);let offset=0;for(const c of chunks){result.set(c,offset);offset+=c.length;}return result;}
async function smallJSON(req){return JSON.parse(new TextDecoder().decode(await bytes(req,8192)));}
function codeFrom(v){return typeof v==='string'?v.toUpperCase().replace(/[\s-]/g,'').slice(0,64):'';}
async function activeRoute(env,v){const code=codeFrom(v);if(!/^[A-F0-9]{16}$/.test(code))return null;return env.DB.prepare("SELECT date,title FROM routes WHERE code=? AND expires>?").bind(code,now()).first();}
function imageResponse(row){return new Response(new Uint8Array(row.data),{headers:{...headers,"Content-Type":"image/jpeg","Content-Disposition":"inline"}});}
async function handle(req,env){
 const u=new URL(req.url),p=u.pathname,m=req.method;
 if(!p.startsWith("/api/")&&!p.startsWith("/admin")&&p!=="/admin-panel.js")return env.ASSETS.fetch(req);
 if(p==="/admin-panel.js")return env.ASSETS.fetch(req);
 if(!env.DB)return p.startsWith("/admin")?page(shell("En configuración",'<section class="panel"><h1>Panel en configuración</h1><p>El almacenamiento todavía no está conectado.</p></section>'),503):error("Servicio todavía no disponible.",503);
 if(p.startsWith("/admin")&&!configured(env))return page(shell("En configuración",'<section class="login panel"><img class="emblem" src="/assets/logo.webp" alt="MAD125NORTE"><h1>Panel cerrado</h1><p>La contraseña privada todavía no se ha configurado. No hay acceso ni datos de administración disponibles.</p></section>'),503);
 if(m!=="GET"&&m!=="HEAD"&&!sameOrigin(req,u))return p==="/admin/login"?login("No se pudo validar el origen de la petición. Abre de nuevo /admin e inténtalo otra vez.",403):error("Petición no autorizada.",403);
 await setup(env);
 if(p==="/admin"||p==="/admin/"){if(m!=="GET")return error("Método no permitido.",405);return await auth(req,env)?page(adminHTML()):login();}
 if(p==="/admin/login"&&m==="POST"){
   if(!await limit(req,env,"login",5))return login("Demasiados intentos. Espera 15 minutos.",429);
   let pass;try{pass=new URLSearchParams(new TextDecoder().decode(await bytes(req,2048))).get("password")||"";}catch{return login("Petición inválida.",400);}
   if(!await equals(pass,env.ADMIN_PASSWORD))return login("Contraseña incorrecta.",401);
   const token=rand();await env.DB.batch([env.DB.prepare("DELETE FROM sessions WHERE expires<?").bind(now()),env.DB.prepare("DELETE FROM limits WHERE expires<?").bind(now()),env.DB.prepare("INSERT INTO sessions VALUES (?,?)").bind(hex(await hash(token)),now()+8*3600000)]);
   return redirect("/admin",sessionCookie(token,28800));
 }
 if(p==="/admin/logout"&&m==="POST"){const t=cookie(req);if(t)await env.DB.prepare("DELETE FROM sessions WHERE token_hash=?").bind(hex(await hash(t))).run();return redirect("/admin",sessionCookie("",0));}
 if(p==="/api/gallery"&&m==="GET"){
   const routes=(await env.DB.prepare("SELECT date,title,summary,published FROM routes WHERE published=1 OR EXISTS(SELECT 1 FROM photos WHERE photos.route_date=routes.date AND status='approved') ORDER BY date DESC").all()).results;
   const photos=(await env.DB.prepare("SELECT id,route_date FROM photos WHERE status='approved' ORDER BY created DESC").all()).results;
   return json({routes,photos});
 }
 if(p.startsWith("/api/photo/")&&m==="GET"){const id=p.split("/").pop();if(!/^[a-f0-9]{32}$/.test(id))return error("Foto no encontrada.",404);const row=await env.DB.prepare("SELECT data FROM photos WHERE id=? AND status='approved'").bind(id).first();return row?imageResponse(row):error("Foto no encontrada.",404);}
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
   if(m==="GET"&&p==="/api/admin/routes"){const routes=(await env.DB.prepare("SELECT date,title,summary,code,expires,published,(SELECT count(*) FROM photos WHERE route_date=routes.date AND status='pending') AS pending,(SELECT count(*) FROM photos WHERE route_date=routes.date AND status='approved') AS approved FROM routes ORDER BY date DESC").all()).results;return json({routes});}
   if(m==="POST"&&p==="/api/admin/routes"){
     const o=await smallJSON(req),date=o.date,title=trim(o.title,100),summary=trim(o.summary,500),days=Number(o.days);
     if(!dateOK(date)||!title||![1,3,7].includes(days))return error("Introduce fecha, nombre y duración válidos.");
     const code=rand(8).toUpperCase(),expires=now()+days*86400000;
     await env.DB.prepare("INSERT INTO routes(date,title,summary,code,expires,published) VALUES(?,?,?,?,?,?) ON CONFLICT(date) DO UPDATE SET title=excluded.title,summary=excluded.summary,code=excluded.code,expires=excluded.expires,published=excluded.published").bind(date,title,summary,code,expires,o.published===true?1:0).run();
     return json({code,expires});
   }
   if(m==="POST"&&p==="/api/admin/revoke"){const o=await smallJSON(req);if(!dateOK(o.date))return error("Fecha inválida.");await env.DB.prepare("UPDATE routes SET expires=0 WHERE date=?").bind(o.date).run();return json({ok:true});}
   if(m==="GET"&&p==="/api/admin/photos"){
     const status=u.searchParams.get("status")==="approved"?"approved":"pending",date=u.searchParams.get("date")||"",offset=Math.max(0,Math.min(500,Number(u.searchParams.get("offset"))||0));
     if(date&&!dateOK(date))return error("Fecha inválida.");
     const photos=(await env.DB.prepare("SELECT id,route_date,author,status,created FROM photos WHERE status=? AND (?='' OR route_date=?) ORDER BY created DESC LIMIT 25 OFFSET ?").bind(status,date,date,offset).all()).results;
     return json({photos:photos.slice(0,24),more:photos.length>24});
   }
   if(m==="GET"&&p.startsWith("/api/admin/photo/")){const id=p.split("/").pop();if(!/^[a-f0-9]{32}$/.test(id))return error("Foto no encontrada.",404);const row=await env.DB.prepare("SELECT data FROM photos WHERE id=?").bind(id).first();return row?imageResponse(row):error("Foto no encontrada.",404);}
   if(m==="POST"&&p==="/api/admin/moderate"){
     const o=await smallJSON(req);if(!/^[a-f0-9]{32}$/.test(o.id||"")||!["approve","delete","unpublish"].includes(o.action))return error("Acción inválida.");
     if(o.action==="approve")await env.DB.prepare("UPDATE photos SET status='approved' WHERE id=?").bind(o.id).run();
     if(o.action==="unpublish")await env.DB.prepare("UPDATE photos SET status='pending' WHERE id=?").bind(o.id).run();
     if(o.action==="delete")await env.DB.prepare("DELETE FROM photos WHERE id=?").bind(o.id).run();
     return json({ok:true});
   }
 }
 return error("No encontrado.",404);
}
export default {async fetch(req,env){try{return await handle(req,env);}catch(e){console.error("MAD125NORTE:",String(e).slice(0,160));return error("Error temporal. Inténtalo de nuevo más tarde.",500);}}};
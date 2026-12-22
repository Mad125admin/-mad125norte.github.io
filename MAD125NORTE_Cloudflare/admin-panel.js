const $=id=>document.getElementById(id);
const known=[
["2026-04-26","Puerto de la Morcuera"],["2026-05-01","Cruz Verde"],["2026-05-17","Robledo de Chavela"],["2026-05-23","El Atazar y Pontón de la Oliva"],["2026-06-21","La Morcuera y Rascafría"],["2026-07-18","Cruz Verde y mirador de Ángel Nieto"],["2026-08-09","La Morcuera, Navacerrada y La Pedriza"],["2026-08-23","El Atazar, Canencia y Miraflores"]];
let routes=[],mode="pending",offset=0;
const option=(value,label)=>Object.assign(document.createElement("option"),{value,textContent:label});
const el=(tag,text,cls)=>{const a=document.createElement(tag);if(text!=null)a.textContent=text;if(cls)a.className=cls;return a;};
const btn=(label,fn,cls="secondary")=>{const a=el("button",label,cls);a.type="button";a.addEventListener("click",async()=>{a.disabled=true;try{await fn();}catch(e){tell(e.message);}finally{a.disabled=false;}});return a;};
const tell=m=>{$("status").textContent=m;$("status").hidden=!m;};
const fmtDate=d=>new Date(d+"T12:00:00").toLocaleDateString("es-ES");
const fmtTime=d=>new Date(d).toLocaleString("es-ES",{timeZone:"Europe/Madrid"});
const groupCode=c=>c.match(/.{1,4}/g).join("-");
async function api(url,body){const r=await fetch(url,body===undefined?{}:{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});if(r.status===401){location.href="/admin";throw Error("Sesión caducada.");}const j=await r.json();if(!r.ok)throw Error(j.error||"Error inesperado");return j;}
function selectRoute(date){const r=routes.find(x=>x.date===date);const k=known.find(x=>x[0]===date);$("date").value=date;$("title").value=r?.title||k?.[1]||"";$("summary").value=r?.summary||"";$("published").checked=!!r?.published;}
function renderRoutes(){
 $("routes-count").textContent=routes.length;
 $("pending-count").textContent=routes.reduce((a,r)=>a+r.pending,0);
 $("approved-count").textContent=routes.reduce((a,r)=>a+r.approved,0);
 const prev=$("filter").value;const selected=$("known").value;
 $("known").replaceChildren(option("","Nueva ruta / elegir fecha"));
 const map=new Map(known);routes.forEach(r=>map.set(r.date,r.title));
 [...map].sort((a,b)=>b[0].localeCompare(a[0])).forEach(([d,t])=>$("known").append(option(d,fmtDate(d)+" · "+t)));
 $("known").value=selected;
 $("filter").replaceChildren(option("","Todas las rutas"),...routes.map(r=>option(r.date,fmtDate(r.date)+" · "+r.title)));
 $("filter").value=prev;
 const out=$("route-list");out.replaceChildren();
 if(!routes.length)out.append(el("p","Aún no has generado ningún código. Selecciona una ruta o crea un álbum.","muted"));
 for(const r of routes){const open=r.expires>Date.now(),box=el("article",null,"route");
 box.append(el("h3",fmtDate(r.date)+" · "+r.title),el("p",(open?"Activo hasta "+fmtTime(r.expires):"Código cerrado")+" · "+r.pending+" pendientes · "+r.approved+" publicadas","muted small"));
 if(open)box.append(el("div",groupCode(r.code),"code"));
 const row=el("div",null,"row");
 if(open)row.append(btn("Copiar WhatsApp",async()=>{const text="🏍️ MAD125NORTE | Fotos de la ruta\n"+r.title+" · "+fmtDate(r.date)+"\n\nComparte tus fotos en "+location.origin+"/subir-fotos.html\nCódigo: "+groupCode(r.code)+"\nDisponible hasta "+fmtTime(r.expires)+". Las fotos se publican tras la revisión de administración.";await navigator.clipboard.writeText(text);tell("Mensaje de WhatsApp copiado.");},""),btn("Cerrar código",async()=>{await api("/api/admin/revoke",{date:r.date});await refresh();tell("Código cerrado.");}));
 row.append(btn("Editar / renovar",()=>{selectRoute(r.date);$("known").value=r.date;$("route-form").scrollIntoView({behavior:"smooth"});}),btn("Ver fotos",async()=>{$("filter").value=r.date;offset=0;await renderPhotos();$("photos").scrollIntoView({behavior:"smooth"});}));
 box.append(row);out.append(box);}
}
async function renderPhotos(){
 const q=new URLSearchParams({status:mode,date:$("filter").value,offset:String(offset)});const {photos,more}=await api("/api/admin/photos?"+q);const out=$("photos");out.replaceChildren();
 if(!photos.length)out.append(el("p",mode==="pending"?"No hay fotos pendientes de revisión.":"No hay fotos publicadas para este filtro.","muted"));
 for(const p of photos){const card=el("article",null,"photo"),a=el("a");a.href="/api/admin/photo/"+p.id;a.target="_blank";a.rel="noopener noreferrer";const img=el("img");img.loading="lazy";img.alt="Fotografía de "+p.author;img.src=a.href;a.append(img);
 const body=el("div",null,"body");body.append(el("p",p.author),el("p",fmtDate(p.route_date)+" · "+fmtTime(p.created),"muted small"));
 const row=el("div",null,"row");
 if(mode==="pending")row.append(btn("Aprobar",()=>moderate(p.id,"approve"),""));
 else row.append(btn("Retirar",()=>moderate(p.id,"unpublish"),"secondary"));
 row.append(btn(mode==="pending"?"Rechazar":"Eliminar",async()=>{if(confirm("¿Eliminar definitivamente esta fotografía de la base de datos?"))await moderate(p.id,"delete");},"danger"));
 body.append(row);card.append(a,body);out.append(card);}
 $("prev").disabled=offset===0;$("next").disabled=!more;$("pagenum").textContent="Página "+(Math.floor(offset/24)+1);
}
async function moderate(id,action){await api("/api/admin/moderate",{id,action});await refresh();tell(action==="approve"?"Foto aprobada y visible en la ruta correspondiente.":action==="unpublish"?"Foto retirada de la web. Sigue en pendientes.":"Foto eliminada.");}
async function refresh(){routes=(await api("/api/admin/routes")).routes;renderRoutes();await renderPhotos();}
$("known").addEventListener("change",()=>{if($("known").value)selectRoute($("known").value);});
$("route-form").addEventListener("submit",async e=>{e.preventDefault();const button=e.submitter;button.disabled=true;try{const {code}=await api("/api/admin/routes",{date:$("date").value,title:$("title").value,summary:$("summary").value,days:Number($("days").value),published:$("published").checked});await refresh();tell("Código generado: "+groupCode(code)+". Usa Copiar WhatsApp para compartirlo.");}catch(e){tell(e.message);}finally{button.disabled=false;}});
$("filter").addEventListener("change",()=>{offset=0;renderPhotos().catch(e=>tell(e.message));});
function tab(s){mode=s;offset=0;$("pending-tab").classList.toggle("active",s==="pending");$("approved-tab").classList.toggle("active",s==="approved");renderPhotos().catch(e=>tell(e.message));}
$("pending-tab").onclick=()=>tab("pending");$("approved-tab").onclick=()=>tab("approved");
$("prev").onclick=()=>{offset=Math.max(0,offset-24);renderPhotos().catch(e=>tell(e.message));};$("next").onclick=()=>{offset+=24;renderPhotos().catch(e=>tell(e.message));};
$("refresh").onclick=()=>refresh().catch(e=>tell(e.message));
refresh().catch(e=>tell(e.message));
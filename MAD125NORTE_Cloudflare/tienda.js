// Tienda de ejemplo: la cesta vive solo en esta página. No guarda, no cobra y no envía nada.
const TALLAS=['XS','S','M','L','XL','XXL','3XL'],ROPA=[['Negra','negra','#151517'],['Blanca','blanca','#fff']];
const PRODUCTOS=[
 {id:'sudadera',name:'Sudadera',text:'Logo delante. Detrás, los destinos de nuestras rutas.',colors:ROPA,sizes:TALLAS,back:true},
 {id:'camiseta',name:'Camiseta',text:'El mismo dibujo que la sudadera, para el verano.',colors:ROPA,sizes:TALLAS,back:true},
 {id:'gorro',name:'Gorro',text:'Con el nombre bordado o con el parche del casco.',colors:[['Negro','negro','#151517'],['Blanco','blanco','#fff'],['Negro con parche','negro-parche','linear-gradient(135deg,#151517 50%,#d81f2a 50%)'],['Blanco con parche','blanco-parche','linear-gradient(135deg,#fff 50%,#d81f2a 50%)']]},
 {id:'pegatinas',name:'Pegatinas',text:'Cinco diseños para la moto, el casco o donde quieras.'},
 {id:'llavero',name:'Llavero',text:'Redondo, con el escudo del grupo.'},
 {id:'bolsa-casco',name:'Bolsa para el casco',text:'Para guardarlo y que no se raye.'},
 {id:'mochila',name:'Mochila de cuerdas',text:'De tela fina, para eventos o el gimnasio.',colors:[['Negra','negra','#151517'],['Blanca','blanca','#fff'],['Roja','roja','#d81f2a']]}
];
const $=id=>document.getElementById(id),el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e},cart=new Map();
const units=()=>[...cart.values()].reduce((a,b)=>a+b.n,0);
function draw(){const n=units(),list=$('cart-list');list.replaceChildren(...[...cart].map(([key,x])=>{const li=el('li'),img=el('img');img.src=x.img;img.alt='';img.width=64;img.height=64;
  const step=(sign,label,d)=>{const b=el('button','',sign);b.type='button';b.setAttribute('aria-label',label+' '+x.label);b.addEventListener('click',()=>{x.n+=d;if(x.n<1)cart.delete(key);$('cart-status').textContent='';draw();const next=[...list.querySelectorAll('button')].find(q=>q.getAttribute('aria-label')===b.getAttribute('aria-label'));(next||$('cesta')).focus({preventScroll:true})});return b};
  const box=el('div','shop-steps');box.append(step('−','Quitar',-1),el('span','',String(x.n)),step('+','Añadir',1));li.append(img,el('strong','',x.label),box);return li}));
 $('cart-empty').hidden=n>0;$('cart-end').hidden=!n;const f=$('cart-float');f.hidden=!n||f.dataset.near==='1';f.textContent='Ver cesta ('+n+')'}
function add(label,img,button){const x=cart.get(label)||{label,img,n:0};x.n++;cart.set(label,x);$('cart-status').textContent='';draw();const old=button.dataset.text||(button.dataset.text=button.textContent);button.textContent='Añadido ✓';clearTimeout(button.t);button.t=setTimeout(()=>button.textContent=old,1400)}
// Con patrocinador y web, cada producto se compra allí. La cesta no se puede pasar a otra tienda, así que se quita.
const buyLink=(shop,id,name)=>{const a=el('a','button','Comprar ↗');a.href=shop.links[id]||shop.url;a.target='_blank';a.rel='noopener sponsored';a.setAttribute('aria-label','Comprar '+name.toLowerCase()+' en la web de '+shop.name);return a};
function build(shop){const sells=!!shop?.url;
if(shop){const s=el('p','shop-sponsor','Patrocinado por ');if(sells){const a=el('a','',shop.name+' ↗');a.href=shop.url;a.target='_blank';a.rel='noopener sponsored';s.append(a)}else s.append(el('strong','',shop.name));document.querySelector('.shop h1').after(s)}
if(sells){const d=document.querySelector('.shop-demo');d.replaceChildren(el('strong','','Se compra en la web de '+shop.name+'.'),' Allí eliges color y talla, y pagas.');const pack=document.querySelector('[data-id=pack]');pack.querySelector('.shop-price').textContent='Precio en su web';pack.querySelector('[data-add]').replaceWith(buyLink(shop,'pack','Welcome pack'));$('cesta').hidden=true}
else document.querySelector('[data-id=pack] [data-add]').addEventListener('click',e=>add('Welcome pack','/assets/tienda/mochila-negra.webp',e.currentTarget));
$('shop-grid').append(...PRODUCTOS.map(p=>{const li=el('li','shop-item'),pic=el('div','shop-pic'),img=el('img'),body=el('div','shop-body');let color=p.colors?.[0],back=false,size='';
 const file=(b=back)=>'/assets/tienda/'+p.id+(color?'-'+color[1]:'')+(b?'-detras':'')+'.webp';
 const show=()=>{img.src=file();img.alt=p.name+(color?', '+color[0].toLowerCase():'')+(p.back?back?', por detrás':', por delante':'')};img.width=img.height=720;img.loading='lazy';show();pic.append(img);
 if(p.back){const t=el('button','shop-turn','Ver detrás');t.type='button';t.addEventListener('click',()=>{back=!back;t.textContent=back?'Ver delante':'Ver detrás';show()});pic.append(t)}
 body.append(el('h3','',p.name),el('p','',p.text));
 const group=(title,items,paint)=>{const fs=el('fieldset','shop-options');fs.append(el('legend','',title));items.forEach((it,i)=>{const l=el('label'),r=el('input');r.type='radio';r.name=p.id+'-'+title;r.addEventListener('change',()=>paint.pick(it));if(paint.first&&!i)r.checked=true;l.append(r);if(paint.dot){const d=el('i');d.style.background=it[2];l.append(d,el('span','comparison-sr',it[0]));l.title=it[0]}else l.append(el('span','',it));fs.append(l)});body.append(fs);return fs};
 if(p.colors)group('Color',p.colors,{first:true,dot:true,pick:c=>{color=c;show()}});
 const warn=el('p','shop-warn');warn.setAttribute('role','status');let sizes;
 if(p.sizes&&!sells)sizes=group('Talla',p.sizes,{pick:s=>{size=s;warn.textContent=''}});
 const b=el('button','button','Añadir');b.type='button';b.setAttribute('aria-label','Añadir '+p.name.toLowerCase());
 b.addEventListener('click',()=>{if(p.sizes&&!size){warn.textContent='Elige una talla.';sizes.querySelector('input').focus();return}add(p.name+(color?' · '+color[0].toLowerCase():'')+(size?' · talla '+size:''),file(false),b)});
 const end=el('div','shop-end');end.append(el('p','shop-price',sells?'Precio en su web':'Precio por decidir'),sells?buyLink(shop,p.id,p.name):b);body.append(warn,end);li.append(pic,body);return li}))}
// «?borrador=1» enseña lo guardado sin activar; solo responde con la sesión del panel abierta.
const draft=new URLSearchParams(location.search).has('borrador');
fetch(draft?'/api/admin/shop':'/api/tienda',{signal:AbortSignal.timeout(4000)}).then(r=>r.ok?r.json():null).then(r=>r?.shop?.name?r.shop:null).catch(()=>null).then(shop=>{build(shop);if(draft)document.querySelector('.shop-demo').prepend(el('strong','','Borrador: esto solo lo ves tú. '))});
$('cart-end').addEventListener('click',()=>{cart.clear();draw();$('cart-status').textContent='¡Hasta aquí llega el ejemplo! No se ha pedido, cobrado ni guardado nada. Cuéntanos qué te ha parecido.';$('cesta').focus({preventScroll:true})});
new IntersectionObserver(([x])=>{$('cart-float').dataset.near=x.isIntersecting?'1':'';$('cart-float').hidden=x.isIntersecting||!units()}).observe($('cesta'));

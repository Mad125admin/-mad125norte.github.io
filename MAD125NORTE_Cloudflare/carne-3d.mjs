// Puerto de montaña en tiempo real (WebGL2): moto en tres cuartos, reflejos, desenfoque y color de cine.
const V3='#version 300 es\nprecision highp float;precision highp int;\n';
const RUIDO=`float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
float ss(float a,float b,float x){return smoothstep(a,b,x);}
const vec3 SOL=normalize(vec3(.62,.62,.52));const vec3 CSOL=vec3(5.2,4.35,3.3);
`;
// Cielo, nubes, picos con nieve, laderas y pinar: sirve de fondo y de reflejo
const CIELO=`vec3 cielo(vec3 d){float y=max(d.y,0.);vec3 c=mix(vec3(.74,.84,.96),vec3(.10,.27,.62),pow(y,.60));float s=max(dot(d,SOL),0.);c+=vec3(1.,.72,.42)*(.28*pow(s,6.)+.35*pow(s,60.));
 vec2 q=d.xz/(d.y+.16)*1.15;float n=fb(q*1.1+vec2(3.,1.)),m=ss(.58,.84,n)*ss(.14,.48,d.y);float l=fb(q*1.1+SOL.xz*.25+vec2(3.,1.));c=mix(c,mix(vec3(.72,.75,.82),vec3(1.35,1.28,1.18),clamp(.6+(n-l)*4.,0.,1.)),m*.9);return c;}
float cresta(float a,float f,float s){vec2 p=vec2(cos(a),sin(a))*f+s;float r=0.,w=.5;for(int i=0;i<5;i++){r+=w*(1.-abs(2.*vn(p)-1.));p=p*2.03+1.7;w*=.5;}return r;}
vec3 lejos(vec3 d){vec3 c=cielo(d);float a=atan(d.x,d.z),e=d.y/length(d.xz);
 {float h=(.05+.34*pow(cresta(a,2.3,5.),1.7))*(1.+.45*ss(.2,1.,-d.z));float k=ss(h+.002,h-.002,e);float n=fb(vec2(a*34.,e*44.)),l=.55+(fb(vec2(a*22.+e*26.,e*30.-a*18.))-.5)*1.7+.75*(cresta(a+.02,2.3,5.)-cresta(a-.03,2.3,5.))*4.;vec3 r=mix(vec3(.085,.11,.17),vec3(.36,.35,.36),clamp(l*.6+n*.4,0.,1.));float nv=ss(.17,.27,e+.13*(fb(vec2(a*70.,e*40.))-.5))*ss(.25,.8,l+.5*n);r=mix(r,vec3(.80,.86,.96)*(.45+.6*clamp(l,0.,1.)),nv*.75);r=mix(r,vec3(.42,.54,.76),.27);c=mix(c,r,k);}
 {float h=-.03+.12*cresta(a,3.7,11.);float k=ss(h+.002,h-.002,e);float n=fb(vec2(a*60.,e*150.));vec3 r=mix(vec3(.045,.085,.045),vec3(.17,.20,.10),n);r*=.55+.9*clamp(.5+(cresta(a+.03,3.7,11.)-cresta(a-.03,3.7,11.))*2.5+(fb(vec2(a*30.+e*30.,e*50.))-.5)*1.3,0.,1.);r=mix(r,vec3(.45,.58,.76),.17);c=mix(c,r,k);}
 return c;}
`;
const LLENO=V3+`out vec2 u;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);u=p;gl_Position=vec4(p*2.-1.,0,1);}`;
const FENV=V3+RUIDO+CIELO+`in vec2 u;out vec4 o;void main(){float a=(u.x-.5)*6.28318,t=(u.y-.5)*3.14159;vec3 d=vec3(sin(a)*cos(t),sin(t),cos(a)*cos(t));vec3 c=lejos(d);
 float e=d.y/length(d.xz);// arcén, quitamiedos y calzada en los reflejos
 float tie=ss(.004,-.02,e);vec3 g=mix(vec3(.17,.175,.18),vec3(.20,.21,.13),ss(.45,.9,abs(d.x)/length(d.xz))*ss(-.9,-.1,e));g*=.75+.5*fb(d.xz/(abs(d.y)+.05)*3.);c=mix(c,g,tie);
 c+=CSOL*14.*ss(.9994,.9998,dot(d,SOL));o=vec4(c,1);}`;
// Asfalto viejo: árido, parches, grietas selladas, rodadas y línea gastada. rgb=color, a=altura
const FASF=V3+RUIDO+`in vec2 u;out vec4 o;float vor(vec2 p,out float b){vec2 g=floor(p),f=fract(p);float m=9.;vec2 mr,mg;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 q=vec2(i,j),r=q+h22(mod(g+q,vec2(5.,10.)))-f;float d=dot(r,r);if(d<m){m=d;mr=r;mg=q;}}b=9.;for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){vec2 q=mg+vec2(i,j),r=q+h22(mod(g+q,vec2(5.,10.)))-f;if(dot(mr-r,mr-r)>1e-4)b=min(b,dot(.5*(mr+r),normalize(r-mr)));}return m;}
 float pn(vec2 p,vec2 k){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(mod(i,k)),h1(mod(i+vec2(1,0),k)),f.x),mix(h1(mod(i+vec2(0,1),k)),h1(mod(i+vec2(1,1),k)),f.x),f.y);}
 float pf(vec2 p,vec2 k){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*pn(p,k);p*=2.;k*=2.;a*=.5;}return s;}
 void main(){vec2 P=u*vec2(8.,16.);float x=P.x-4.;// metros
 float gr=pf(u*vec2(8.,16.)*1.,vec2(8.,16.)),fi=pn(u*vec2(1000.,2000.),vec2(1000.,2000.)),me=pn(u*vec2(420.,840.),vec2(420.,840.));
 vec3 c=mix(vec3(.088,.090,.095),vec3(.165,.162,.158),gr*.9);float al=me*.55+fi*.45;c*=.70+.62*al;c=mix(c,vec3(.34,.33,.31),step(.86,fi)*.55*step(.4,me));
 float rod=exp(-pow((abs(x+.0)-1.75+.0)/.42,2.));rod=max(exp(-pow((x-1.0)/.30,2.)),max(exp(-pow((x-2.7)/.30,2.)),max(exp(-pow((x+1.0)/.30,2.)),exp(-pow((x+2.7)/.30,2.)))));c*=1.-.16*rod;
 // parche de asfalto nuevo
 vec2 q=P-vec2(5.6,4.5);float pa=ss(.03,-.03,max(abs(q.x+.08*pf(u*vec2(16.,32.),vec2(16.,32.)))-.95,abs(q.y)-1.6));c=mix(c,vec3(.058,.059,.063)*(.6+.8*al),pa*.85);float bp=ss(.05,.0,abs(max(abs(q.x)-.95,abs(q.y)-1.6)));c=mix(c,vec3(.03),bp*.6);
 // grietas en red, más donde está más castigado, y selladas con betún
 vec2 w=u*vec2(5.,10.)+.35*vec2(pf(u*vec2(12.,24.),vec2(12.,24.)),pf(u*vec2(12.,24.)+5.,vec2(12.,24.)))-.2;float b;vor(w,b);float z=ss(.44,.62,pf(u*vec2(3.,6.)+1.5,vec2(3.,6.)));float g1=ss(.012,.002,b)*z;float b2;vor(u*vec2(20.,40.)*.5+.25*vec2(pf(u*vec2(40.,80.),vec2(40.,80.))),b2);float g2=ss(.030,.006,b2)*ss(.55,.70,pf(u*vec2(4.,8.)+2.7,vec2(4.,8.)));
 float be=ss(.034,.024,abs(P.x-3.05+.35*sin(u.y*6.2831)+.20*sin(u.y*18.85)+.08*(pf(u*vec2(16.,64.),vec2(16.,64.))-.5)));c=mix(c,vec3(.022,.022,.024),be*.92);
 c*=1.-.85*max(g1,g2);float h=al*.5+.3-.9*max(g1,g2)+be*.18;
 // eje discontinuo y bordes, gastados
 float des=ss(.30,.62,pf(u*vec2(24.,48.),vec2(24.,48.))*.6+al*.55);float lin=ss(.062,.05,abs(x))*step(fract(u.y*2.),.45);lin=max(lin,ss(.065,.052,abs(abs(x)-3.35)));lin*=des*(1.-.9*max(g1,g2));c=mix(c,vec3(.62,.61,.57)*(.75+.35*al),lin*.86);
 float rug=.86-.18*rod-.35*be-.10*pa-.12*lin;o=vec4(sqrt(c),h*.5+floor(rug*7.)/7.*0.);o.a=h;}`;
const FORMA=`uniform float s;const float L=240.;
float cx(float z){return 5.*sin(z*6.28318/L)+1.6*sin(z*18.8495/L+1.);}
vec2 eje(float z){float k=(cx(s+.5)-cx(s-.5));return vec2(cx(z+s)-cx(s)-k*z,-.0016*z*z*step(z,0.)/(1.+.010*abs(z)));}
float nz_(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 float a=fract(sin(dot(vec2(i.x,mod(i.y,60.)),vec2(12.99,78.23)))*4375.5),b=fract(sin(dot(vec2(i.x+1.,mod(i.y,60.)),vec2(12.99,78.23)))*4375.5),c=fract(sin(dot(vec2(i.x,mod(i.y+1.,60.)),vec2(12.99,78.23)))*4375.5),d=fract(sin(dot(vec2(i.x+1.,mod(i.y+1.,60.)),vec2(12.99,78.23)))*4375.5);return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
float alt(float d,float z){float w=z+s,a=abs(d);if(a<4.)return 0.;float n=nz_(vec2(d*.25,w*.25)),q=a-4.6;if(d<0.)return smoothstep(0.,3.,q)*(q*.62*(.55+.9*nz_(vec2(d*.07+9.,w*.125)))+(n-.5)*1.5);return -smoothstep(.8,14.,q)*(q*.52)-(n-.5)*.7*smoothstep(0.,2.,q);}
vec3 suelo(float d,float z){vec2 e=eje(z);return vec3(d+e.x+1.75,e.y+alt(d,z),z);}
`;
const VSUE=V3+FORMA+`layout(location=0)in vec2 p;uniform mat4 VP,SM;out vec3 w,N;out vec2 dz;void main(){float d=p.x,z=p.y;w=suelo(d,z);vec3 a=suelo(d+.4,z)-suelo(d-.4,z),b=suelo(d,z+.4)-suelo(d,z-.4);N=normalize(cross(b,a));dz=vec2(d,z+s);gl_Position=VP*vec4(w,1);}`;
const LUZ=`uniform sampler2D env;uniform highp sampler2DShadow som;uniform mat4 SM;uniform vec3 ojo;uniform float LODM;
vec3 E(vec3 d,float l){return textureLod(env,vec2(atan(d.x,d.z)/6.28318+.5,asin(clamp(d.y,-1.,1.))/3.14159+.5),l*LODM).rgb;}
vec3 difusa(vec3 n){return (E(normalize(n+vec3(0,.35,0)),.82)*.75+E(n,.95)*.25)*mix(.55,1.,n.y*.5+.5);}
float sombra(vec3 w,vec3 n){vec4 q=SM*vec4(w+n*.012,1);vec3 c=q.xyz*.5+.5;if(c.x<0.||c.y<0.||c.x>1.||c.y>1.)return 1.;float r=0.;float a=6.28*fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5);mat2 m=mat2(cos(a),sin(a),-sin(a),cos(a));for(int i=0;i<12;i++){float f=sqrt((float(i)+.5)/12.),t=float(i)*2.4;r+=texture(som,vec3(c.xy+m*vec2(cos(t),sin(t))*f*.0032,c.z-.0012));}return r/12.;}
float ggx(float nh,float r){float a=r*r;a*=a;float d=nh*nh*(a-1.)+1.;return a/(3.1416*d*d);}
vec3 niebla(vec3 c,vec3 w){float d=length(w-ojo);return mix(c,vec3(.60,.70,.84),(1.-exp(-d*.0042))*.85);}
`;
const FSUE=V3+RUIDO+LUZ+`in vec3 w,N;in vec2 dz;uniform sampler2D asf;uniform vec2 ej;uniform float faro;layout(location=0)out vec4 o;
void main(){vec3 n=normalize(N),v=normalize(ojo-w);vec3 c;float r=.8,f0=.035,d=dz.x;float borde=3.62+.16*(vn(dz*vec2(1.,2.2))-.5)+.10*(vn(dz*9.)-.5);
 float ca=ss(borde+.02,borde-.02,abs(d));
 {vec2 u=vec2(d/8.+.5,dz.y/16.);vec4 t=texture(asf,u);c=t.rgb*t.rgb;float e=1./2048.;float hx=texture(asf,u+vec2(e,0)).a-t.a,hz=texture(asf,u+vec2(0,e)).a-t.a;float k=.55/(1.+.10*dot(w-ojo,w-ojo));n=normalize(n+vec3(-hx,0,-hz)*k*ca*2.2);r=mix(.78,.50,ss(.10,.02,c.g))-.10*t.a;}
 vec3 tie=mix(vec3(.23,.19,.13),vec3(.36,.31,.22),fb(dz*3.))*(.6+.7*vn(dz*40.)),hie=mix(vec3(.075,.090,.040),vec3(.24,.205,.105),ss(.35,.7,fb(dz*.35)))*(.45+.9*vn(dz*vec2(26.,14.)));float gh=ss(4.1,5.6,abs(d)+1.6*(fb(dz*.9)-.5));vec3 ce=mix(tie,hie,gh);float ro=ss(.80,.62,N.y)*step(d,0.);ce=mix(ce,vec3(.33,.31,.29)*(.5+.9*fb(dz*2.2)),ro);c=mix(ce,c,ca);r=mix(.95,r,ca);
 // sombras de los pinos sobre la calzada
 float sp=ss(.52,.66,fb(vec2(dz.x*.22+dz.y*.10,dz.y*.16)+7.));sp*=ss(6.,-3.,d);float s=sombra(w,vec3(0,1,0))*(1.-.80*sp);
 // contacto bajo la moto
 float oc=1.-.62*exp(-pow(length(vec2(w.x/.30,(abs(w.z)-.0)/.95)),2.)*1.1);float rd=min(length(vec2(w.x/.075,(w.z-(ej.x>.1?ej.x:.665))/.16)),length(vec2(w.x/.09,(w.z+(ej.y>.1?ej.y:.665))/.17)));oc*=1.-.75*exp(-rd*rd*.9);
 vec3 h=normalize(v+SOL);float nl=max(dot(n,SOL),0.),nv=max(dot(n,v),.02),fr=f0+(1.-f0)*pow(1.-nv,5.)*(1.-r*.75);vec3 L=c*(CSOL*nl*s*.62+difusa(n)*oc*1.15);L+=CSOL*nl*s*ggx(max(dot(n,h),0.),r)*fr*.25+E(reflect(-v,n),r)*fr*oc*.8*ca;
 L+=c*vec3(1.,.95,.85)*faro*1.1*exp(-pow((w.z-2.3)/1.5,2.)-pow(w.x/.8,2.))*ca;
 o=vec4(niebla(L,w),dot(w-ojo,w-ojo));o.a=length(w-ojo);}`;
const VMOT=V3+`layout(location=0)in vec3 p;layout(location=1)in vec2 am;layout(location=2)in vec3 n;uniform mat4 VP,M;out vec3 w,N,l;flat out int m;out float ao;void main(){vec4 q=M*vec4(p*2.047969,1);w=q.xyz;l=p*2.047969;N=mat3(M)*n;ao=am.x;m=int(am.y*255.+.5);gl_Position=VP*q;}`;
const FMOT=V3+RUIDO+LUZ+`in vec3 w,N,l;flat in int m;in float ao;uniform vec3 color,ropa;uniform float s,luz,dy;uniform sampler2D arb;layout(location=0)out vec4 o;
// reflejo: puerto lejano más el pinar y el quitamiedos cercanos, que van pasando
vec3 R(vec3 d,float r){vec3 c=E(d,r);if(abs(d.x)>.02){float t=(d.x<0.?-7.5:6.)/d.x-w.x/d.x;vec3 q=w+d*t;float y=q.y-(d.x<0.?.8:-1.);if(t>0.&&abs(d.x)>.12){float z=(q.z+s)/(d.x<0.?7.:9.);float a=textureLod(arb,vec2(z,clamp(y/(d.x<0.?8.5:6.),0.,1.)),1.+r*6.).a;float f=ss(.12,.3,abs(d.x))*step(0.,y);c=mix(c,vec3(.045,.065,.04)+.10*c,clamp(a,0.,1.)*f*.85*(1.-r*.5));}}return c;}
vec3 bulto(vec3 n,vec3 p,float h){vec3 a=dFdx(p),b=dFdy(p),x=cross(b,n),y=cross(n,a);float d=dot(a,x);vec3 q=sign(d)*(dFdx(h)*x+dFdy(h)*y);return normalize(abs(d)*n-q);}
float tela(vec2 p,float e){return abs(sin(p.x*e))*abs(sin(p.y*e));}
void main(){vec3 n=normalize(N),v=normalize(ojo-w);if(dot(n,v)<0.)n=-n;vec3 c=vec3(.02);float r=.5,me=0.,ca=0.;vec3 em=vec3(0);float fl=1.;
 if(m==0){c=color;r=.36;me=.82;ca=1.;vec2 q=l.zy*900.+l.x*700.;vec2 g=h22(floor(q));n=normalize(n+vec3(g-.5,g.x-g.y)*.10*exp(-dot(w-ojo,w-ojo)*.02));}
 else if(m==1){c=vec3(.020);r=.52+.1*vn(l.zy*700.+l.x*300.);}
 else if(m==2){c=vec3(.028);r=.36;ca=.35;}
 else if(m==3){c=vec3(.80,.81,.83);r=.13;me=1.;}
 else if(m==4){c=vec3(.016);r=.80;float a=atan(l.y,l.z),ra=length(l.yz);if(ra>.235){float d=abs(l.x)*30.+a*0.;float g=ss(.10,.02,abs(fract(a*7.64+sign(l.x)*abs(l.x)*7.)-.5)-.06)*ss(.262,.275,ra);c*=1.-.8*g;float ce=ss(.0032,.0015,abs(l.x));c*=1.-.6*ce;c+=.02*ss(.285,.296,ra);}}
 else if(m==5){c=vec3(.9);r=.2;ca=1.;em=vec3(1.,.97,.92)*luz*5.5;}
 else if(m==6){c=vec3(.42,.006,.008);r=.15;ca=1.;em=vec3(1.,.03,.02)*.9;}
 else if(m==7){c=vec3(.75,.20,.01);r=.15;ca=1.;em=vec3(1.,.36,.03)*.55;}
 else if(m==8){vec3 l=vec3(l.x,l.y+dy,l.z);c=ropa;float t=tela(l.xy+l.z,1500.);r=.78;float f=fb(vec2(l.x*9.+l.z*5.,l.y*15.))+.5*fb(l.yz*28.);float pl=fb(vec2(l.y*17.+abs(l.x)*13.,l.z*9.+abs(l.x)*5.))*.022+vn(vec2(l.y*46.+l.z*9.,abs(l.x)*22.))*.004;n=bulto(n,w,pl);c*=.8+.4*t;float bd=ss(.014,.012,abs(l.y-1.205-abs(l.x)*.12))*ss(.215,.205,abs(l.x));c=mix(c,color*.8,bd);float co=ss(.0022,.0008,abs(abs(l.y-1.205-abs(l.x)*.12)-.020))*ss(.215,.205,abs(l.x));c*=1.-.6*co;c=mix(c,ropa*.45,ss(1.255,1.258,l.y-abs(l.x)*.05)*.8);}
 else if(m==9){r=.88;float f=fb(l.xy*vec2(60.,8.)+l.z*30.);c=mix(vec3(.035,.055,.10),vec3(.12,.17,.26),f*.8);n=bulto(n,w,fb(vec2(l.y*9.+l.z*8.,abs(l.x)*9.+l.z*5.))*.020);c*=.75+.5*tela(l.xy+l.z,1300.);}
 else if(m==10){c=vec3(.80,.80,.79);r=.30;ca=1.;}
 else if(m==11){c=vec3(.012,.014,.02);r=.05;ca=1.;fl=1.6;}
 else if(m==12){c=vec3(.022);r=.56;n=normalize(n+(vec3(vn(l.xz*900.),0.,vn(l.xz*900.+5.))-.5)*.10);}
 else if(m==14){c=vec3(.56,.56,.57);float a=atan(l.y,l.z),ra=length(l.yz);float ho=ss(.0042,.0036,length(vec2((fract(a*4.77+floor(ra*62.)*.37)-.5)*ra*1.317,(fract(ra*62.)-.5)/62.)));c*=1.-.93*ho;r=.24+.08*sin(ra*2600.);me=1.-ho;}
 else if(m==15){c=vec3(.10,.102,.11);r=.42+.08*vn(l.zy*300.);me=.75;}
 else if(m==16){c=vec3(.010);r=.04;ca=1.;}
 else if(m==17){c=vec3(.030);r=.34;me=.2;ca=.6;}
 else if(m==18){c=vec3(.46,.455,.45);r=.27+.08*vn(l.zy*260.+l.x*100.);me=1.;}
 else if(m==19){c=vec3(.9);r=.02;me=1.;}
 else if(m==20){c=vec3(.7);r=.4;}
 else if(m==22){c=vec3(.19,.075,.030)*(.75+.5*fb(l.xz*vec2(40.,22.)));r=.50;ca=.25;n=normalize(n+(vec3(vn(l.xz*700.),0.,vn(l.xz*700.+5.))-.5)*.12);}
 else if(m==21){c=vec3(.13,.062,.030)*(.6+.8*vn(l.xy*vec2(260.,12.)));r=.45;}
 float sh=sombra(w,n)*ss(.05,.45,ao);vec3 h=normalize(v+SOL);float nl=max(dot(n,SOL),0.),nv=max(dot(n,v),.02),nh=max(dot(n,h),0.),vh=max(dot(v,h),0.);vec3 f0=mix(vec3(.04),c,me),F=f0+(max(vec3(1.-r),f0)-f0)*pow(1.-nv,5.);
 float oc=mix(ao,1.,.05),so=clamp(pow(nv+oc,exp2(-16.*r-1.))-1.+oc,0.,1.);
 vec3 L=c*(1.-me)*(CSOL*nl*sh*.55+difusa(n)*oc);L+=c*me*difusa(n)*oc*.30;L+=CSOL*nl*sh*ggx(nh,r)*F*.25/max(.25,mix(1.,nv,.6));L+=R(reflect(-v,n),r)*F*so*fl;
 // barniz: segunda capa lisa por encima del metalizado
 if(ca>0.){vec3 nb=normalize(N);if(dot(nb,v)<0.)nb=-nb;float b=max(dot(nb,v),.02),fc=(.04+.96*pow(1.-b,5.))*ca;L=L*(1.-fc)+R(reflect(-v,nb),.0)*fc*so*1.25+CSOL*sh*max(dot(nb,SOL),0.)*ggx(max(dot(nb,h),0.),.09)*.05*ca*.25;}
 L=min(L,vec3(2.2));L+=em;o=vec4(niebla(L,w),length(w-ojo));}`;
const VARB=V3+FORMA+`layout(location=0)in vec2 p;layout(location=1)in vec4 i;uniform mat4 VP;uniform vec3 ojo;out vec2 u;out vec3 w;out float t;void main(){float z=mod(i.y-s+190.,L)-190.;vec3 b=suelo(i.x,z);vec3 x=normalize(cross(vec3(0,1,0),ojo-b));w=b+x*p.x*i.z*.42+vec3(0,p.y*i.z-.25,0);u=vec2((p.x*.5+.5+floor(i.w*2.))*.5,p.y);t=i.w;gl_Position=VP*vec4(w,1);}`;
const FARB=V3+RUIDO+LUZ+`in vec2 u;in vec3 w;in float t;uniform sampler2D arb;layout(location=0)out vec4 o;void main(){vec4 a=texture(arb,u);if(a.a<.45)discard;vec3 c=a.rgb*a.rgb*(.75+.5*fract(t*7.));vec3 L=c*(CSOL*.30+vec3(.50,.62,.80)*.65);o=vec4(niebla(L,w),length(w-ojo));}`;
const VCAR=V3+FORMA+`layout(location=0)in vec4 p;uniform mat4 VP;uniform float cual,cuantos;out vec2 u;out vec3 w;flat out float pa;void main(){float z=mod(cual*L/cuantos+95.-s+225.,L)-225.;vec3 b=suelo(-5.1,z);b.y=eje(z).y;w=b+vec3(p.x*1.25,p.y*1.1-.35,-p.x*.75+p.z);u=vec2(p.x/2.3+.5,1.-(p.y-1.25)/1.15);pa=p.w;gl_Position=VP*vec4(w,1);}`;
const FCAR=V3+RUIDO+LUZ+`in vec2 u;in vec3 w;flat in float pa;uniform sampler2D asf;uniform float cual,foco;layout(location=0)out vec4 o;void main(){vec3 c=pa>.5?vec3(.40,.42,.44):pow(texture(asf,vec2(u.x,(u.y+cual)/3.)).rgb,vec3(2.2))*.86;o=vec4(niebla(c*(CSOL*.17+.32),w),min(length(w-ojo),foco*1.42));}`;
const VVAL=V3+FORMA+`layout(location=0)in vec4 p;layout(location=1)in vec3 n;uniform mat4 VP;out vec3 w,N;void main(){float z=p.z;if(p.w>.5)z=p.z+p.x*0.-mod(s,4.);vec2 e=eje(z);w=vec3(6.+p.x+e.x,e.y+p.y,z);N=n;gl_Position=VP*vec4(w,1);}`;
const FVAL=V3+RUIDO+LUZ+`in vec3 w,N;layout(location=0)out vec4 o;void main(){vec3 n=normalize(N),v=normalize(ojo-w);if(dot(n,v)<0.)n=-n;float r=.42;vec3 c=vec3(.52,.54,.56)*(.8+.3*fb(w.zy*vec2(2.,9.)));vec3 L=c*(CSOL*max(dot(n,SOL),0.)*.35+difusa(n)*.55)+E(reflect(-v,n),r)*c*.55;o=vec4(niebla(L,w),length(w-ojo));}`;
const FCIE=V3+RUIDO+`in vec2 u;uniform sampler2D env;uniform mat3 CB;uniform vec2 tf;layout(location=0)out vec4 o;void main(){vec2 q=(u*2.-1.)*tf;vec3 d=normalize(CB*vec3(q,-1));o=vec4(min(textureLod(env,vec2(atan(d.x,d.z)/6.28318+.5,asin(max(d.y,.006))/3.14159+.5),0.).rgb,vec3(6.)),900.);if(d.y<.004){float q=max(-d.y,.0015);vec2 p=d.xz/q*2.2;float n=fb(p*.55),m=fb(p*3.1);vec3 v=mix(vec3(.030,.058,.026),vec3(.10,.135,.050),m);v=mix(v,vec3(.27,.25,.12)*(.7+.5*m),ss(.56,.66,n));v=mix(v,vec3(.42,.55,.74),exp(-q*13.)*.72);o.rgb=mix(o.rgb,v,ss(.004,-.004,d.y));}}`;
const FSOM=V3+`void main(){}`;
// Desenfoque por distancia y halo de las luces
const FDOF=V3+`in vec2 u;uniform sampler2D t;uniform vec2 px;uniform float foco,ab;out vec4 o;float coc(float d){float x=1.-foco/d;return clamp(ab*sign(x)*max(abs(x)-.24,0.)*1.3,-1.,1.);}
void main(){vec4 c=texture(t,u);float k=coc(c.a);vec3 s=c.rgb;float w=1.;float R=max(abs(k),.0);float lo=max(0.,log2(R*34.*.22+.001)+.6);for(int i=0;i<40;i++){float f=sqrt((float(i)+.5)/40.),a=float(i)*2.39996;vec2 q=vec2(cos(a),sin(a))*f;vec4 e=textureLod(t,u+q*px*ab*(.25+.75*max(R/ab,.25)),lo);float ke=coc(e.a);float m=e.a>c.a-.15?min(abs(ke),abs(k)):abs(ke);float g=smoothstep(f-.10,f+.02,m*1.02/ab);vec3 l=min(e.rgb,vec3(7.));g*=1.+1.4*smoothstep(1.2,4.,max(l.r,max(l.g,l.b)));s+=l*g;w+=g;}o=vec4(s/w,1);}`;
const FFIN=V3+RUIDO+`in vec2 u;uniform sampler2D t,cru;uniform vec2 px;uniform float seg;out vec4 o;vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec3 c=texture(t,u).rgb,b=vec3(0);for(int l=2;l<7;l++){vec2 e=exp2(float(l))/vec2(textureSize(cru,0))*.5;for(int k=0;k<4;k++){vec3 q=textureLod(cru,u+e*vec2(k<2?-1.:1.,k%2==0?-1.:1.),float(l)).rgb;b+=max(q-1.15,0.)*(l<4?.10:.16);}}c+=b*vec3(1.,.97,.94)*.55;
 c*=.80;vec2 q=u-.5;c*=1.-.62*dot(q,q)*1.15;c=aces(c);float l=dot(c,vec3(.25,.65,.1));// sombras hacia el azul verdoso y luces cálidas
 c=mix(c,c*vec3(.86,1.0,1.10)+vec3(-.004,.004,.012),1.-smoothstep(0.,.45,l));c=mix(c,c*vec3(1.05,1.0,.92),smoothstep(.35,.95,l));c=mix(vec3(l),c,1.14);c=pow(c,vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.50);c+=(h1(gl_FragCoord.xy+fract(seg)*91.)-.5)*.022;o=vec4(c,1);}`;
const sub=(a,b)=>a.map((x,i)=>x-b[i]),cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dt=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],nz=a=>{const l=Math.hypot(...a);return a.map(x=>x/l)};
const mul=(a,b)=>{const o=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++)o[i*4+j]+=a[k*4+j]*b[i*4+k];return o};
const mira=(e,c,rol=0)=>{const z=nz(sub(e,c)),x0=nz(cr([Math.sin(rol),Math.cos(rol),0],z)),y=cr(z,x0);return{V:[x0[0],y[0],z[0],0,x0[1],y[1],z[1],0,x0[2],y[2],z[2],0,-dt(x0,e),-dt(y,e),-dt(z,e),1],B:[...x0,...y,...z]}};
const hex=h=>[1,3,5].map(i=>Math.pow(parseInt(h.slice(i,i+2),16)/255,2.2));
// eje delantero, eje trasero (el alto es el radio) y altura de hombros de cada moto
export const MEDIDAS={naked:{FA:[.665,.296],RA:[-.665,.302],sy:1.335},deportiva:{FA:[.665,.296],RA:[-.655,.302],sy:1.262},trail:{FA:[.695,.325],RA:[-.665,.312],sy:1.402},custom:{FA:[.790,.316],RA:[-.655,.306],sy:1.250},scooter:{FA:[.700,.284],RA:[-.640,.284],sy:1.322},clasica:{FA:[.670,.314],RA:[-.650,.314],sy:1.345}};
async function abre(url){const r=await fetch(url);if(!r.ok)throw Error('falta '+url);const b=new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()),h=new DataView(b.buffer),N=h.getUint32(0,true),ni=h.getUint32(4,true),B=new ArrayBuffer(8+N*12+ni*4),o=new DataView(B),un=z=>(z>>>1)^-(z&1);o.setUint32(0,N,true);o.setUint32(4,ni,true);let q=8;for(let c=0;c<3;c++){let p=0;for(let k=0;k<N;k++){p=(p+un(b[q+k]|b[q+N+k]<<8))<<16>>16;o.setInt16(8+k*12+c*2,p,true)}q+=2*N}for(let c=0;c<3;c++){let p=0;for(let k=0;k<N;k++){p+=un(b[q++]);o.setInt8(8+k*12+8+c,Math.max(-127,Math.min(127,p*3)))}}for(let c=0;c<2;c++){let p=0;for(let k=0;k<N;k++){p=(p+b[q++])&255;o.setUint8(8+k*12+6+c,p)}}let m=0;for(let i=0;i<ni;i++){const v=m-(b[q+i]|b[q+ni+i]<<8|b[q+2*ni+i]<<16);if(v===m)m++;o.setUint32(8+N*12+i*4,v,true)}return B}
export async function crear(cv,{base='/assets/carne3d/'}={}){const g=cv.getContext('webgl2',{antialias:false,alpha:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});if(!g||!g.getExtension('EXT_color_buffer_float')&&!g.getExtension('EXT_color_buffer_half_float'))throw Error('sin 3D');g.getExtension('OES_texture_float_linear');const an=g.getExtension('EXT_texture_filter_anisotropic');
 const prog=(v,f)=>{const p=g.createProgram();for(const[t,s]of[[g.VERTEX_SHADER,v],[g.FRAGMENT_SHADER,f]]){const h=g.createShader(t);g.shaderSource(h,s);g.compileShader(h);if(!g.getShaderParameter(h,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(h)+s.split('\n').slice(0,3).join('|').slice(0,200));g.attachShader(p,h)}g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));const U={},n=g.getProgramParameter(p,g.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=g.getActiveUniform(p,i);U[a.name]=[g.getUniformLocation(p,a.name),a.type]}return{p,U}};
 const TX={env:0,som:1,asf:2,arb:3,t:4,cru:5};const usa=(q,o)=>{g.useProgram(q.p);for(const k in q.U){const[l,t]=q.U[k];if(k in TX){g.uniform1i(l,TX[k]);continue}const v=o[k];if(v===undefined)continue;t===g.FLOAT_MAT4?g.uniformMatrix4fv(l,false,v):t===g.FLOAT_MAT3?g.uniformMatrix3fv(l,false,v):t===g.FLOAT_VEC3?g.uniform3fv(l,v):t===g.FLOAT_VEC2?g.uniform2fv(l,v):g.uniform1f(l,v)}};
 const tex=(w,h,F,f,t,mi,mg,wr=g.CLAMP_TO_EDGE,lv=1)=>{const x=g.createTexture();g.bindTexture(g.TEXTURE_2D,x);g.texStorage2D(g.TEXTURE_2D,lv,F,w,h);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,mi);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,mg);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,wr);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,wr);return x},fbo=(x,d)=>{const f=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,f);g.framebufferTexture2D(g.FRAMEBUFFER,d?g.DEPTH_ATTACHMENT:g.COLOR_ATTACHMENT0,g.TEXTURE_2D,x,0);return f},pon=(u,x)=>{g.activeTexture(g.TEXTURE0+u);g.bindTexture(g.TEXTURE_2D,x)};
 const nada=g.createVertexArray(),pinta=()=>{g.bindVertexArray(nada);g.drawArrays(g.TRIANGLES,0,3)};
 const buf0=d=>{const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,d,g.STATIC_DRAW)};
 // texturas fijas: entorno, asfalto y pinos
 g.activeTexture(g.TEXTURE0);const EW=2048,env=tex(EW,EW/2,g.RGBA16F,0,0,g.LINEAR_MIPMAP_LINEAR,g.LINEAR,g.CLAMP_TO_EDGE,12);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.REPEAT);fbo(env);g.viewport(0,0,EW,EW/2);usa(prog(LLENO,FENV),{});pinta();g.bindFramebuffer(g.FRAMEBUFFER,null);g.generateMipmap(g.TEXTURE_2D);
 g.activeTexture(g.TEXTURE2);const asf=tex(2048,4096,g.RGBA8,0,0,g.LINEAR_MIPMAP_LINEAR,g.LINEAR,g.REPEAT,12);if(an)g.texParameterf(g.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,8);fbo(asf);g.viewport(0,0,2048,4096);usa(prog(LLENO,FASF),{});pinta();g.bindFramebuffer(g.FRAMEBUFFER,null);g.activeTexture(g.TEXTURE2);g.generateMipmap(g.TEXTURE_2D);
 {const c=document.createElement('canvas');c.width=1024;c.height=1024;const x=c.getContext('2d');let q=7;const rn=()=>{q=(q*16807)%2147483647;return q/2147483647};for(const k of[0,1]){const X=256+k*512;const gr=x.createLinearGradient(0,1024,0,120);gr.addColorStop(0,'#4a3a30');gr.addColorStop(.45,'#6e4c36');gr.addColorStop(1,'#94623f');x.strokeStyle=gr;x.lineCap='round';const tr=y=>X+Math.sin(y*.006+k*2)*16;for(let y=1024;y>90;y-=8){x.lineWidth=8+20*(y/1024);x.beginPath();x.moveTo(tr(y),y);x.lineTo(tr(y-8),y-8);x.stroke()}
   const N=k?26:34;for(let i=0;i<N;i++){const f=i/N,y=(k?600:760)-f*(k?520:690),an=(1-f)*(k?190:150)*(.55+.6*rn())+38,sd=i%2?1:-1,ex=tr(y)+sd*an*(.35+.6*rn()),ey=y-20-rn()*50;x.lineWidth=5*(1-f)+2;x.beginPath();x.moveTo(tr(y),y);x.quadraticCurveTo((tr(y)+ex)/2,y,ex,ey);x.stroke();const rr=an*.52+18;for(let j=0;j<150;j++){const a=rn()*6.283,d=Math.sqrt(rn()),px=ex+Math.cos(a)*rr*d*1.15,py=ey+Math.sin(a)*rr*d*.52,l=.5-.5*Math.sin(a)*d+.25*(px-ex)/rr;x.strokeStyle=`rgb(${46+l*50+rn()*18|0},${58+l*48+rn()*18|0},${42+l*24|0})`;x.lineWidth=2;x.beginPath();for(let m=0;m<4;m++){const b=rn()*6.283;x.moveTo(px,py);x.lineTo(px+Math.cos(b)*9,py+Math.sin(b)*7)}x.stroke()}}}
  g.activeTexture(g.TEXTURE3);const a=g.createTexture();g.bindTexture(g.TEXTURE_2D,a);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,true);g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,g.RGBA,g.UNSIGNED_BYTE,c);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE)}
 let car,carT=null,carN=0;{const v=[],q=(a,b,c,d,z,k)=>{for(const[x,y]of[[a,c],[b,c],[a,d],[b,c],[b,d],[a,d]])v.push(x,y,z,k)};q(-1.15,1.15,1.25,2.4,0,0);for(const x of[-.8,.8])q(x-.04,x+.04,-1,2.3,-.05,1);const a=g.createVertexArray();g.bindVertexArray(a);buf0(new Float32Array(v));g.enableVertexAttribArray(0);g.vertexAttribPointer(0,4,g.FLOAT,false,0,0);car={a,n:v.length/4}}
 const SN=2048;g.activeTexture(g.TEXTURE1);const som=tex(SN,SN,g.DEPTH_COMPONENT24,0,0,g.LINEAR,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_COMPARE_MODE,g.COMPARE_REF_TO_TEXTURE);const fs=fbo(som,1);g.drawBuffers([g.NONE]);
 const SOL=nz([.62,.62,.52]);
 // mallas
 const buf=(t,d)=>{const b=g.createBuffer();g.bindBuffer(t,b);g.bufferData(t,d,g.STATIC_DRAW);return b};
 const carga=async n=>{const B=await abre(base+n+'.m3'),[nv,ni]=new Uint32Array(B,0,2),a=g.createVertexArray();g.bindVertexArray(a);buf(g.ARRAY_BUFFER,new Uint8Array(B,8,nv*12));g.enableVertexAttribArray(0);g.vertexAttribPointer(0,3,g.SHORT,true,12,0);g.enableVertexAttribArray(1);g.vertexAttribPointer(1,2,g.UNSIGNED_BYTE,true,12,6);g.enableVertexAttribArray(2);g.vertexAttribPointer(2,3,g.BYTE,true,12,8);buf(g.ELEMENT_ARRAY_BUFFER,new Uint32Array(B,8+nv*12,ni));g.bindVertexArray(null);return{a,n:ni}};
 let sue;{const D=[];for(const s of[-1,1])for(const x of[4,4.3,4.8,5.4,6.2,7.2,8.5,10,12,15,19,24,31,40,54,74,100])D.push(s*x);for(let x=-3.8;x<=3.81;x+=.4)D.push(x);D.sort((a,b)=>a-b);const Z=[];for(let z=8;z>-14;z-=.5)Z.push(z);for(let z=-14;z>-190;z-=2)Z.push(z);const v=[],i=[],n=D.length;for(const z of Z)for(const d of D)v.push(d,z);for(let r=0;r<Z.length-1;r++)for(let c=0;c<n-1;c++){const k=r*n+c;i.push(k,k+1,k+n,k+1,k+n+1,k+n)}const a=g.createVertexArray();g.bindVertexArray(a);buf(g.ARRAY_BUFFER,new Float32Array(v));g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);buf(g.ELEMENT_ARRAY_BUFFER,new Uint32Array(i));sue={a,n:i.length}}
 let arb;{let q=11;const rn=()=>{q=(q*16807)%2147483647;return q/2147483647},I=[];for(let k=0;k<330;k++){const iz=rn()<.66,d=iz?-(10+Math.pow(rn(),1.3)*55):34+Math.pow(rn(),.9)*62;I.push(d,rn()*240,6.5+rn()*6,rn())}const a=g.createVertexArray();g.bindVertexArray(a);buf(g.ARRAY_BUFFER,new Float32Array([-1,0,1,0,-1,1,1,1]));g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);buf(g.ARRAY_BUFFER,new Float32Array(I));g.enableVertexAttribArray(1);g.vertexAttribPointer(1,4,g.FLOAT,false,0,0);g.vertexAttribDivisor(1,1);arb={a,n:I.length/4}}
 let val;{const v=[],pf=[[0,.50],[-.045,.53],[-.045,.58],[.0,.61],[.0,.64],[-.045,.67],[-.045,.72],[0,.75]],q=(a,b,c,d,n,f)=>{for(const p of[a,b,c,b,d,c])v.push(...p,f,...n)};for(let z=8;z>-150;z-=2)for(let k=0;k<7;k++){const[x0,y0]=pf[k],[x1,y1]=pf[k+1],n=nz([-(y1-y0),x1-x0,0]);q([x0,y0,z],[x1,y1,z],[x0,y0,z-2],[x1,y1,z-2],n,0)}for(let z=8;z>-120;z-=4){for(const[a,b,n]of[[[.02,z+.05],[.02,z-.05],[-1,0,0]],[[.02,z+.05],[.12,z+.05],[0,0,1]]])q([a[0],-.6,a[1]],[a[0],.70,a[1]],[b[0],-.6,b[1]],[b[0],.70,b[1]],n,1)}const a=g.createVertexArray();g.bindVertexArray(a);buf(g.ARRAY_BUFFER,new Float32Array(v));g.enableVertexAttribArray(0);g.vertexAttribPointer(0,4,g.FLOAT,false,28,0);g.enableVertexAttribArray(1);g.vertexAttribPointer(1,3,g.FLOAT,false,28,16);val={a,n:v.length/7}}
 const pR=prog(VCAR,FCAR),pS=prog(VSUE,FSUE),pM=prog(VMOT,FMOT),pA=prog(VARB,FARB),pV=prog(VVAL,FVAL),pC=prog(LLENO,FCIE),pZ=prog(VMOT,FSOM),pD=prog(LLENO,FDOF),pF=prog(LLENO,FFIN);
 let W=0,H=0,ms,cr1,tA,tB,fA,fB;const talla=()=>{if(W===cv.width&&H===cv.height)return;W=cv.width;H=cv.height;for(const x of[tA,tB])x&&g.deleteTexture(x);ms=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,ms);const n=Math.min(4,g.getInternalformatParameter(g.RENDERBUFFER,g.RGBA16F,g.SAMPLES)?.[0]||0);for(const[F,at]of[[g.RGBA16F,g.COLOR_ATTACHMENT0],[g.DEPTH_COMPONENT24,g.DEPTH_ATTACHMENT]]){const r=g.createRenderbuffer();g.bindRenderbuffer(g.RENDERBUFFER,r);g.renderbufferStorageMultisample(g.RENDERBUFFER,n,F,W,H);g.framebufferRenderbuffer(g.FRAMEBUFFER,at,g.RENDERBUFFER,r)}g.activeTexture(g.TEXTURE4);tA=tex(W,H,g.RGBA16F,0,0,g.LINEAR_MIPMAP_LINEAR,g.LINEAR,g.CLAMP_TO_EDGE,Math.floor(Math.log2(Math.max(W,H)))+1);fA=fbo(tA);tB=tex(W,H,g.RGBA16F,0,0,g.LINEAR,g.LINEAR);fB=fbo(tB)};
 const piezas={};const pieza=async n=>piezas[n]??=await carga(n);
 return{g,carteles(l){carN=Math.min(3,l.length);if(!carN)return;const c=document.createElement('canvas');c.width=1024;c.height=1536;const x=c.getContext('2d');l.slice(0,3).forEach((r,i)=>{const y=i*512;x.fillStyle='#fff';x.fillRect(0,y,1024,512);x.strokeStyle='#c8202b';x.lineWidth=26;x.strokeRect(30,y+30,964,452);x.fillStyle='#14181a';x.textAlign='center';let L=[''],f=104;const parte=()=>{x.font='700 '+f+'px system-ui,Segoe UI,Roboto,sans-serif';L=[''];for(const p of String(r.title).split(' ')){const t=(L.at(-1)+' '+p).trim();if(x.measureText(t).width<880)L[L.length-1]=t;else L.push(p)}};do parte();while((L.length>2||L.some(t=>x.measureText(t).width>890))&&(f-=6)>44);L.slice(0,3).forEach((t,k)=>x.fillText(t,512,y+(L.length>1?175:225)+k*f*1.08));x.font='600 72px system-ui,Segoe UI,Roboto,sans-serif';x.fillStyle='#3b4448';x.fillText(r.date||'',512,y+430)});carT&&g.deleteTexture(carT);g.activeTexture(g.TEXTURE2);carT=g.createTexture();g.bindTexture(g.TEXTURE_2D,carT);g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,g.RGBA,g.UNSIGNED_BYTE,c);g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE)},async moto(k,look){this.k=k;this.d=MEDIDAS[k];this.L=await Promise.all([k,k+'-'+look,k+'-del',k+'-tras'].map(pieza))},
  // t en segundos; cam={ojo,a,fov,foco}
  pinta({t=0,v=6,color='#5cc22c',ropa='#1b1f22',cam,ab=1,lean=0}={}){const{FA,RA,sy}=this.d;talla();const s=(t*v)%240,O=cam.ojo,cam_=mira(O,cam.a,cam.rol||0),tf=Math.tan(cam.fov*Math.PI/360),as=W/H,n=.2,f=700,P=[1/(tf*as),0,0,0,0,1/tf,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0],VP=mul(P,cam_.V);
   const LV=mira(SOL.map((x,i)=>x*6+[0,.7,0][i]),[0,.7,0]).V,q=1.55,LP=[1/q,0,0,0,0,1/q,0,0,0,0,-1/6,0,0,0,-1,1],SM=mul(LP,LV);
   const bo=Math.sin(t*5.1)*.0022+Math.sin(t*8.3)*.0014,cl=Math.cos(lean),sl=Math.sin(lean),MB=[cl,sl,0,0,-sl,cl,0,0,0,0,1,0,0,bo,0,1],MR=(A,r)=>{const a=s/r*0+t*v/r,c=Math.cos(a),k=Math.sin(a);return mul([cl,sl,0,0,-sl,cl,0,0,0,0,1,0,0,0,0,1],[1,0,0,0,0,c,k,0,0,-k,c,0,0,A[1],A[0],1])};const Ms=[MB,MB,MR(FA,FA[1]),MR(RA,RA[1])];
   const U={VP,SM,ojo:O,s,LODM:Math.log2(EW)-2.6,color:hex(color),ropa:hex(ropa),luz:1,faro:.35,dy:1.335-sy,ej:[FA[0],-RA[0]],CB:cam_.B,tf:[tf*as,tf],px:[34*(H/680)/W,34*(H/680)/H],foco:cam.foco,ab,seg:t};
   g.enable(g.DEPTH_TEST);g.bindFramebuffer(g.FRAMEBUFFER,fs);g.viewport(0,0,SN,SN);g.clear(g.DEPTH_BUFFER_BIT);pon(1,null);this.L.forEach((m,i)=>{usa(pZ,{VP:SM,M:Ms[i]});g.bindVertexArray(m.a);g.drawElements(g.TRIANGLES,m.n,g.UNSIGNED_INT,0)});
   pon(0,env);pon(1,som);pon(2,asf);g.bindFramebuffer(g.FRAMEBUFFER,ms);g.viewport(0,0,W,H);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);g.depthMask(false);g.disable(g.DEPTH_TEST);usa(pC,U);pinta();g.depthMask(true);g.enable(g.DEPTH_TEST);
   this.L.forEach((m,i)=>{usa(pM,{...U,M:Ms[i]});g.bindVertexArray(m.a);g.drawElements(g.TRIANGLES,m.n,g.UNSIGNED_INT,0)});usa(pS,U);g.bindVertexArray(sue.a);g.drawElements(g.TRIANGLES,sue.n,g.UNSIGNED_INT,0);usa(pV,U);g.bindVertexArray(val.a);g.drawArrays(g.TRIANGLES,0,val.n);if(carN){pon(2,carT);g.bindVertexArray(car.a);for(let i=0;i<carN;i++){usa(pR,{...U,cual:i,cuantos:carN});g.drawArrays(g.TRIANGLES,0,car.n)}pon(2,asf)}usa(pA,U);g.bindVertexArray(arb.a);g.drawArraysInstanced(g.TRIANGLE_STRIP,0,4,arb.n);
   g.bindFramebuffer(g.READ_FRAMEBUFFER,ms);g.bindFramebuffer(g.DRAW_FRAMEBUFFER,fA);g.blitFramebuffer(0,0,W,H,0,0,W,H,g.COLOR_BUFFER_BIT,g.NEAREST);g.disable(g.DEPTH_TEST);g.bindFramebuffer(g.FRAMEBUFFER,fB);pon(4,tA);g.generateMipmap(g.TEXTURE_2D);usa(pD,U);pinta();g.bindFramebuffer(g.FRAMEBUFFER,null);pon(4,tB);pon(5,tA);usa(pF,{...U,px:[1/W*(H/680),1/680]});pinta();return g.getError()}}}

// --- El carné: un solo lienzo que se coloca encima del dibujo cuando ya está listo
export const HECHAS={naked:1,deportiva:1,trail:1,custom:1,scooter:1,clasica:1};
const lerp=(a,b,t)=>a+(b-a)*t;
// La moto sube el puerto y se acerca; la cámara va baja, despacio y sin saltos.
export function camara(t,as){const q=.5-.5*Math.cos(t*Math.PI*2/14),D=lerp(6.4,4.15,q),a=.47+.10*Math.sin(t*Math.PI*2/19),est=as<1.35,fov=est?lerp(40,37,q):28,x=Math.sin(a)*D,z=Math.cos(a)*D,dx=est?-.21:lerp(-.42,-.25,q);return{ojo:[x+dx,.46+.10*(1-q),z],a:[dx*1.6,est?1.03:lerp(.98,.90,q),0],fov,foco:D*.985,rol:-.045}}
let motor=null,lienzo=null,vista=null,cuadro=0,escala=1,lentos=0;
const quieto=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
function dibuja(ms){cuadro=0;if(!vista||!lienzo.isConnected){vista=null;return}const v=vista,r=lienzo.getBoundingClientRect();if(!r.width)return;const f=Math.min(devicePixelRatio||1,1.75)*escala,w=Math.round(r.width*f),h=Math.round(r.height*f);if(lienzo.width!==w||lienzo.height!==h){lienzo.width=w;lienzo.height=h}
 const t=(globalThis.__t3d??(v.parado?4:(ms-v.t0)/1000));motor.pinta({t,cam:camara(t,w/h),color:v.color,ab:.6});if(!v.lista){v.lista=true;lienzo.style.opacity=1}
 if(v.ms){const d=ms-v.ms;lentos=d>42?lentos+1:Math.max(0,lentos-1);if(lentos>25&&escala>.5){escala*=.8;lentos=0}}v.ms=ms;if(!v.parado&&v.visible)cuadro=requestAnimationFrame(dibuja)}
const sigue=()=>{if(vista&&!cuadro)cuadro=requestAnimationFrame(dibuja)};
const ojos=globalThis.IntersectionObserver&&new IntersectionObserver(l=>{const x=l.at(-1);if(vista){vista.visible=x.isIntersecting;vista.ms=0;if(x.isIntersecting)sigue()}});
const talla=globalThis.ResizeObserver&&new ResizeObserver(()=>vista?.parado&&sigue());
// Devuelve true si ese modelo ya existe en realista; si no, se queda el dibujo.
export async function montar(main,{kind='naked',look='chico',color='#5cc22c',signs=[],parado=false}={}){montar.color=color;if(!HECHAS[kind]){quitar();return false}
 try{if(!motor){lienzo=document.createElement('canvas');lienzo.className='mc-3d';lienzo.setAttribute('aria-hidden','true');lienzo.width=lienzo.height=8;motor=await crear(lienzo);lienzo.addEventListener('webglcontextlost',()=>{quitar();motor=null})}
  const yo=montar.turno=(montar.turno||0)+1;await motor.moto(kind,look);motor.carteles(signs);if(yo!==montar.turno)return true;if(lienzo.parentElement!==main){lienzo.style.opacity=0;const d=main.querySelector('.mc-scene');d?d.after(lienzo):main.prepend(lienzo);ojos?.disconnect();ojos?.observe(lienzo);talla?.disconnect();talla?.observe(lienzo)}main.classList.add('con-3d');vista={t0:vista?.t0??performance.now(),color:montar.color,visible:true,parado:parado||quieto(),lista:false,ms:0};sigue();return true}catch(e){console.info('Carné sin 3D:',e.message);quitar();return false}}
export function quitar(){montar.turno=(montar.turno||0)+1;vista=null;if(lienzo){lienzo.parentElement?.classList.remove('con-3d');lienzo.remove()}}
export function pinta(color){montar.color=color;if(vista){vista.color=color;sigue()}}

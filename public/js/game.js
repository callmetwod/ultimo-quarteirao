'use strict';
const $=id=>document.getElementById(id);
const rnd=(a,b)=>a+Math.random()*(b-a), pick=a=>a[Math.random()*a.length|0], clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

/* ITENS: s = tamanho (1 cabe no bolso jeans ... 5 só nas mãos), kg, h = mãos */
const D={
 agua:{n:'Garrafa d\'água',s:2,kg:.6,drink:35,c:0x6fb7e0},
 refri:{n:'Lata de refri',s:1,kg:.35,drink:18,c:0xc0392b},
 feijao:{n:'Lata de feijão',s:2,kg:.45,food:30,c:0x9a9a9a},
 barra:{n:'Barra de cereal',s:1,kg:.05,food:12,c:0xd9a441},
 maca:{n:'Maçã',s:1,kg:.18,food:10,drink:4,c:0x9bbf3a},
 marmita:{n:'Marmita',s:3,kg:.7,food:50,c:0xd8d0b8},
 atadura:{n:'Atadura',s:1,kg:.05,heal:25,c:0xf1ede2},
 kit:{n:'Kit médico',s:3,kg:.9,heal:70,c:0xd64b42},
 faca:{n:'Faca de cozinha',s:2,kg:.2,dmg:22,reach:1.3,cd:.45,noise:2,c:0xcfd4d8},
 martelo:{n:'Martelo',s:2,kg:.8,dmg:24,reach:1.4,cd:.7,noise:5,c:0x6d5138},
 taco:{n:'Taco de beisebol',s:5,kg:1.1,h:2,dmg:34,reach:1.9,cd:.85,noise:6,kb:.7,c:0xb98a52},
 pedecabra:{n:'Pé de cabra',s:4,kg:2.2,dmg:36,reach:1.6,cd:.9,noise:6,kb:.4,c:0x8c2f2f},
 machado:{n:'Machado',s:5,kg:2.8,h:2,dmg:70,reach:1.8,cd:1.25,noise:7,kb:.5,c:0xa23b2e},
 pregos:{n:'Caixa de pregos',s:1,kg:.3,c:0x70757a,uses:12},
 tabua:{n:'Tábua',s:6,kg:4,h:2,c:0x9c7546},
 cargo:{n:'Calça cargo',s:3,kg:.7,wear:'legs',cap:8,max:2,c:0x4d5238},
 jeans:{n:'Calça jeans',s:3,kg:.7,wear:'legs',cap:4,max:1,c:0x303b52},
 jaqueta:{n:'Jaqueta de couro',s:4,kg:1.4,wear:'torso',cap:3,max:1,prot:.3,c:0x3b2a20},
 moletom:{n:'Moletom',s:3,kg:.6,wear:'torso',cap:2,max:1,prot:.12,c:0x555a63},
 luvas:{n:'Luvas de couro',s:1,kg:.2,wear:'hands',prot:.12,c:0x6e4a2a},
 escolar:{n:'Mochila escolar',s:4,kg:.6,wear:'back',cap:10,max:3,c:0x2f5d7c},
 trilha:{n:'Mochila de trilha',s:5,kg:1.5,wear:'back',cap:22,max:5,c:0x4a5a32}
};
const mk=id=>{const it={id};if(D[id].uses)it.uses=D[id].uses;if(D[id].cap)it.inv=[];return it};

/* CENA */
const R=new THREE.WebGLRenderer({antialias:true});
R.setPixelRatio(Math.min(devicePixelRatio,1.6));R.shadowMap.enabled=true;document.body.prepend(R.domElement);
const S=new THREE.Scene(),C=new THREE.PerspectiveCamera(55,1,.1,90);
S.background=new THREE.Color(0x5a626a);S.fog=new THREE.Fog(0x5a626a,12,34);
const hemi=new THREE.HemisphereLight(0xcfd8e0,0x3a3f2e,.6);S.add(hemi);
const sun=new THREE.DirectionalLight(0xffd2a0,.8);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
Object.assign(sun.shadow.camera,{left:-18,right:18,top:18,bottom:-18});S.add(sun,sun.target);
function resize(){R.setSize(innerWidth,innerHeight);C.aspect=innerWidth/innerHeight;C.fov=C.aspect<1?64:52;C.updateProjectionMatrix()}
addEventListener('resize',resize);resize();
const MC={};const mat=c=>MC[c]||(MC[c]=new THREE.MeshStandardMaterial({color:c,flatShading:true,roughness:.95}));
function box(w,h,d,c,x,y,z,p){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;(p||S).add(m);return m}
function cyl(rt,rb,h,c,x,y,z,p,n){const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,n||7),mat(c));m.position.set(x,y,z);m.castShadow=true;(p||S).add(m);return m}

/* MUNDO: grade de 1 m */
const N=22;
let solids=[],conts=[],doors=[],drops=[],zombies=[];
function solid(o){solids.push(o);return o}
const aabb=(x,z,w,d,extra)=>solid(Object.assign({x,z,hw:w/2,hd:d/2},extra));

function wall(x,z,col){const m=box(1,2.2,1,col,x,1.1,z);m.scale.set(1,1,1);m.material=m.material.clone();m.material.transparent=true;aabb(x,z,1,1,{mesh:m,wall:true})}
function opening(x,z,horiz,type){
 const g=new THREE.Group();g.position.set(x,0,z);if(!horiz)g.rotation.y=Math.PI/2;S.add(g);
 const o={x,z,hw:.5,hd:.5,type,g,planks:0,open:false,broken:false,hp:type=='door'?90:35,sight:type=='window'};
 if(type=='door'){o.leaf=new THREE.Group();o.leaf.position.x=-.48;g.add(o.leaf);box(.96,2,.12,0x5d3f29,.48,1,0,o.leaf);box(.08,.08,.2,0xc9b26a,.82,1,0,o.leaf)}
 else{box(1,.9,.5,0x6f675a,0,.45,0,g);o.glass=box(1,.9,.06,0x9fc4d4,0,1.35,0,g);o.glass.material=new THREE.MeshStandardMaterial({color:0x9fc4d4,transparent:true,opacity:.35});box(1,.4,.5,0x6f675a,0,2,0,g)}
 solid(o);doors.push(o)}

function house(x0,z0,w,d,col,doorAt,windows){
 box(w-1,.04,d-1,0x5a4634,x0+(w-1)/2,.03,z0+(d-1)/2);
 for(let i=0;i<w;i++)for(let j=0;j<d;j++){
  if(!(i==0||j==0||i==w-1||j==d-1))continue;
  const k=i+','+j, x=x0+i,z=z0+j, horiz=(j==0||j==d-1);
  if(doorAt.includes(k))opening(x,z,horiz,'door');
  else if(windows.includes(k))opening(x,z,horiz,'window');
  else wall(x,z,col)}
}

/* móveis: face = direção da porta (rotação em y) */
const KIND={
 geladeira:{n:'Geladeira',w:.85,h:1.8,c:0xaab1b4,cap:24,empty:.6,loot:['agua','refri','maca','marmita']},
 cozinha:{n:'Armário da cozinha',w:.9,h:1.3,c:0x6e4a2c,cap:20,empty:.5,loot:['feijao','barra','faca','agua']},
 roupa:{n:'Guarda-roupa',w:.9,h:1.9,c:0x523826,cap:30,empty:.45,loot:['jaqueta','moletom','cargo','luvas','taco','jeans','trilha']},
 banheiro:{n:'Armário do banheiro',w:.8,h:1.1,c:0xb9b4a6,cap:8,empty:.55,loot:['atadura','atadura','kit']},
 ferramentas:{n:'Armário de ferramentas',w:.9,h:1.5,c:0x6b3430,cap:30,empty:.4,loot:['pregos','pedecabra','luvas','machado','faca','taco']},
 comoda:{n:'Cômoda',w:.9,h:.9,c:0x7a5a3a,cap:14,move:true,empty:.65,loot:['barra','luvas','atadura','refri','pregos']},
 sofa:{n:'Sofá',w:.95,h:.7,c:0x5e3434,cap:0,move:true,loot:[]},
 estante:{n:'Estante',w:.95,h:1.7,c:0x4f3a28,cap:18,move:true,empty:.65,loot:['barra','agua','faca','feijao']}
};
function furniture(kind,x,z,face,must){
 const k=KIND[kind],g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=face;S.add(g);
 const o={x,z,hw:k.w/2,hd:k.w/2,kind,k,g,items:[],open:false,hp:80,sight:k.h<1.3};
 if(kind=='sofa'){box(.98,.35,.8,k.c,0,.22,0,g);box(.98,.5,.2,k.c,0,.6,-.3,g)}
 else{
  const t=.07,w=k.w,h=k.h,dp=.6;
  box(w,h,t,k.c,0,h/2,-dp/2,g);box(t,h,dp,k.c,-w/2,h/2,0,g);box(t,h,dp,k.c,w/2,h/2,0,g);box(w,t,dp,k.c,0,h,0,g);box(w,t,dp,k.c,0,.05,0,g);
  o.shelves=h>1.6?[.12,.62,1.12]:h>1?[.12,.62]:[.12,.45];
  o.shelves.slice(1).forEach(y=>box(w-.1,.04,dp-.1,0x8a8172,0,y,0,g));
  o.door=new THREE.Group();o.door.position.set(-w/2,0,dp/2+.03);g.add(o.door);
  box(w,h,.06,k.c,w/2,h/2,0,o.door);box(.05,.35,.06,0x17181a,w-.12,h*.6,.05,o.door);
  o.stock=new THREE.Group();g.add(o.stock);
 }
 solid(o);conts.push(o);
 if(k.cap){const roll=Math.random(),n=Math.random()<k.empty?0:roll<.75?1:roll<.95?2:3;for(let i=0;i<n;i++)add2(o,mk(pick(k.loot)));(must||[]).forEach(id=>{o.items=o.items.filter(i=>i.id!=id);o.items.unshift(mk(id))})}
 return o}
function add2(o,it){if(used(o.items)+D[it.id].s<=o.k.cap){o.items.push(it);return true}return false}

function itemMesh(id){
 const d=D[id],g=new THREE.Group();
 if(['agua','refri','feijao'].includes(id)){const h=id=='agua'?.32:.16;cyl(.075,.075,h,d.c,0,h/2,0,g);if(id=='agua')cyl(.03,.03,.06,0x2a5f8a,0,h+.03,0,g)}
 else if(id=='maca'){const m=new THREE.Mesh(new THREE.IcosahedronGeometry(.08,0),mat(d.c));m.position.y=.08;g.add(m)}
 else if(d.dmg){const long=d.s>=4?.62:.34;box(long,.05,.05,d.c,0,.04,0,g);
  if(id=='machado')box(.12,.05,.2,0xb8bec4,long/2,.04,.06,g);if(id=='martelo')box(.08,.07,.18,0x777d82,long/2,.05,0,g);if(id=='faca')box(.12,.04,.07,0x2a2a2a,-long/2,.04,0,g)}
 else if(id=='tabua')box(1.1,.08,.22,d.c,0,.05,0,g);
 else if(d.wear=='back'){box(.26,.3,.16,d.c,0,.16,0,g);box(.18,.12,.05,0x22262a,0,.12,.1,g)}
 else if(d.wear)box(.26,.09,.24,d.c,0,.05,0,g);
 else{const s=d.s>2?.22:.12;box(s,s*.6,s*.8,d.c,0,s*.3,0,g);if(d.heal&&id=='kit')box(.1,.02,.03,0xffffff,0,s*.62,0,g)}
 return g}
function restock(o){
 if(!o.stock)return;while(o.stock.children.length)o.stock.remove(o.stock.children[0]);
 o.items.forEach((it,i)=>{const m=itemMesh(it.id),n=o.shelves.length;m.position.set(((i/n|0)%3-1)*.25,o.shelves[i%n]+.03,i>=n*3?-.14:.05);
  if(D[it.id].s>=4){m.scale.setScalar(.55)}m.scale.multiplyScalar(1.3);m.userData.i=i;o.stock.add(m)})}

function dropItem(it,x,z){const m=itemMesh(it.id);x+=rnd(-.25,.25);z+=rnd(-.25,.25);m.position.set(x,.05,z);m.rotation.y=rnd(0,6);
 box(.34,.01,.34,0xc9a45c,0,-.02,0,m).material=new THREE.MeshBasicMaterial({color:0xc9a45c,transparent:true,opacity:.25});S.add(m);drops.push({it,x,z,m})}
function unDrop(d){S.remove(d.m);drops.splice(drops.indexOf(d),1)}

function build(){
 box(2*N+14,.2,2*N+14,0x3f4a30,0,-.11,0);box(4,.02,2*N,0x2e3033,0,.005,0);box(2*N,.02,3,0x2e3033,0,.008,2);
 for(let i=-N;i<=N;i++)for(const [x,z] of [[i,-N],[i,N],[-N,i],[N,i]]){box(.2,1.8,.2,0x4a4238,x,.9,z);box(Math.abs(z)==N?1:.08,.12,Math.abs(z)==N?.08:1,0x5c5044,x,1.4,z);aabb(x,z,1,1,{sight:true})}
 /* casa 1 (abrigo) */
 house(-12,-11,9,7,0x8a8172,['4,6'],['2,6','6,6','0,3','8,3','4,0']);
 furniture('geladeira',-11,-10,0,['agua']);furniture('cozinha',-10,-10,0);
 furniture('roupa',-5,-10,0,['escolar']);furniture('sofa',-8,-7,Math.PI);furniture('comoda',-11,-6,Math.PI/2);furniture('estante',-4,-7,-Math.PI/2);
 /* casa 2 */
 house(5,-12,8,8,0x7a6f66,['0,4'],['0,2','3,7','5,7','7,4','3,0']);
 furniture('geladeira',6,-11,0);furniture('cozinha',7,-11,0);furniture('banheiro',11,-11,0);furniture('roupa',11,-6,Math.PI);furniture('comoda',8,-7,0);
 /* casa 3 */
 house(6,7,9,8,0x6f7268,['3,0'],['1,0','6,0','0,4','8,4','4,7']);
 furniture('roupa',7,13,Math.PI);furniture('cozinha',13,13,Math.PI);furniture('banheiro',13,8,-Math.PI/2);furniture('estante',10,13,Math.PI);furniture('sofa',9,10,0);
 /* galpão */
 house(-13,8,6,6,0x5c5348,['3,0'],['5,3']);
 furniture('ferramentas',-12,12,Math.PI/2,['martelo','pregos']);furniture('ferramentas',-9,12,Math.PI);
 for(let i=0;i<5;i++)dropItem(mk('tabua'),-11,10);
 for(let i=0;i<3;i++)dropItem(mk('tabua'),-9,-2);
 dropItem(mk('pedecabra'),-5,6);
 /* carros e árvores */
 [[3,9,0x5a2f2a],[-3,-15,0x39455a],[13,3,0x4a4632]].forEach(([x,z,c])=>{box(1.6,.6,3,c,x,.6,z);box(1.5,.55,1.5,c,x,1.15,z+.2);for(const a of[-.8,.8])for(const b of[-1,1])cyl(.33,.33,.22,0x17181a,x+a,.33,z+b,0,8).rotation.z=Math.PI/2;aabb(x,z,2,3,{sight:true})});
 [[-17,-16],[-18,2],[-16,17],[-4,15],[3,18],[17,17],[18,-4],[16,-17],[2,-7],[-5,0],[17,8]].forEach(([x,z])=>{cyl(.18,.25,1.4,0x4f3a28,x,.7,z);cyl(0,1.1,2.6,0x27382a,x,2.6,z);aabb(x,z,.6,.6,{sight:true})});
}

/* PERSONAGENS */
function person(skin,shirt,pants,zomb){
 const g=new THREE.Group(),body=new THREE.Group();g.add(body);
 const limb=(x,y,w,h,c)=>{const p=new THREE.Group();p.position.set(x,y,0);body.add(p);const m=box(w,h,w,c,0,-h/2,0,p);return{p,m}};
 const legs=[limb(-.14,.75,.2,.75,pants),limb(.14,.75,.2,.75,pants)];
 const torso=box(.5,.68,.28,shirt,0,1.09,0,body);
 box(.32,.32,.3,skin,0,1.6,zomb?.07:0,body);box(.34,.1,.32,zomb?0x2b2d24:0x2a1d14,0,1.79,zomb?.07:0,body);
 const arms=[limb(-.34,1.38,.13,.62,zomb?skin:shirt),limb(.34,1.38,.13,.62,zomb?skin:shirt)];
 if(zomb){arms.forEach(a=>a.p.rotation.x=-1.35);torso.rotation.x=.15}
 S.add(g);return{g,body,torso,legs,arms}}

const P={x:-8,z:-3,yaw:0,hp:100,food:80,water:80,hands:[null,null],wear:{legs:mk('jeans'),torso:null,hands:null,back:null,sling:null},cd:0,swing:0,run:false,sneak:false,drag:null,kills:0,st:100,inf:0,bleed:false};
let pm,grab=null,openedAt=0,held=[],packMesh=null;
function refreshLook(){
 const t=P.wear.torso,l=P.wear.legs,b=P.wear.back;
 pm.torso.material=mat(t?D[t.id].c:0x6d7269);pm.arms.forEach(a=>a.m.material=mat(t?D[t.id].c:0xb08468));
 pm.legs.forEach(a=>a.m.material=mat(l?D[l.id].c:0xb08468));
 if(packMesh){pm.body.remove(packMesh);packMesh=null}
 if(b){packMesh=new THREE.Group();const big=b.id=='trilha';box(big?.48:.4,big?.66:.46,big?.28:.2,D[b.id].c,0,big?1.15:1.1,big?-.3:-.25,packMesh);pm.body.add(packMesh)}
 held.forEach(m=>m.parent.remove(m));held=[];
 if(P.wear.sling){const m=itemMesh(P.wear.sling.id);m.rotation.set(0,Math.PI/2,0);const g=new THREE.Group();g.add(m);g.position.set(0,1.15,-.42);g.rotation.z=.9;m.rotation.set(0,0,0);pm.body.add(g);held.push(g)}
 P.hands.forEach((it,i)=>{if(!it)return;const m=itemMesh(it.id);m.position.set(0,-.62,.1);
  if(it.id=='tabua'){m.position.set(0,1.0,.4);pm.body.add(m)}else{m.rotation.y=-Math.PI/2;pm.arms[D[it.id].h==2?0:i==0?0:1].p.add(m)}held.push(m)})}

/* INVENTÁRIO  (índice 0 das mãos = direita; o boneco olha pra +z, então a direita dele é x negativo) */
const used=l=>l.reduce((a,i)=>a+D[i.id].s,0);
const weightOf=it=>!it?0:D[it.id].kg+(it.inv?it.inv.reduce((a,i)=>a+weightOf(i),0):0);
const load=()=>[...P.hands,...Object.values(P.wear)].reduce((a,i)=>a+weightOf(i),0);
const pockets=()=>[['legs','Bolsos da calça'],['torso','Bolsos do agasalho'],['back','Mochila']].filter(([k])=>P.wear[k]).map(([k,n])=>({it:P.wear[k],n,d:D[P.wear[k].id]}));
const carried=()=>[...P.hands.filter(Boolean),...pockets().flatMap(p=>p.it.inv)];
function stash(it){const s=D[it.id].s;if(it.inv&&it.inv.length)return false;
 for(const p of pockets())if(p.it!==it&&s<=p.d.max&&used(p.it.inv)+s<=p.d.cap){p.it.inv.push(it);return true}return false}
function toHands(it){const two=D[it.id].h==2;
 if(two){if(P.hands[0]||P.hands[1])return false;P.hands[0]=it;return true}
 if(P.hands[0]&&D[P.hands[0].id].h==2)return false;
 const i=P.hands.indexOf(null);if(i<0)return false;P.hands[i]=it;return true}
function take(it){return stash(it)||toHands(it)}
function removeFromMe(it){const h=P.hands.indexOf(it);if(h>=0){P.hands[h]=null;return}
 for(const p of pockets()){const i=p.it.inv.indexOf(it);if(i>=0){p.it.inv.splice(i,1);return}}}

/* SOM */
let AC;function snd(f,d,type,v){if(!AC)return;const o=AC.createOscillator(),g=AC.createGain();o.type=type||'square';o.frequency.value=f;g.gain.value=v||.05;g.gain.exponentialRampToValueAtTime(.001,AC.currentTime+d);o.frequency.exponentialRampToValueAtTime(f*.6,AC.currentTime+d);o.connect(g);g.connect(AC.destination);o.start();o.stop(AC.currentTime+d)}
let msgT=0;function say(t){$('msg').textContent=t;msgT=3}

/* CAMINHO (A*) */
const G=2*N+1,cell=v=>clamp(Math.round(v),-N,N)+N;
let grid=[];
function makeGrid(){grid=new Array(G*G).fill(null);for(const o of solids){if(passable(o))continue;
 for(let x=cell(o.x-o.hw+.2);x<=cell(o.x+o.hw-.2);x++)for(let z=cell(o.z-o.hd+.2);z<=cell(o.z+o.hd-.2);z++)grid[z*G+x]=o}}
const passable=o=>o.type&&(o.broken||(o.open&&!o.planks));
const breakable=o=>o&&(o.type||o.kind);
function path(ax,az,bx,bz){
 const s=cell(az)*G+cell(ax),t=cell(bz)*G+cell(bx),cost=new Map([[s,0]]),from=new Map(),open=[[0,s]];let it=0;
 while(open.length&&it++<1600){let m=0;for(let i=1;i<open.length;i++)if(open[i][0]<open[m][0])m=i;const c=open.splice(m,1)[0][1];if(c==t)break;
  const cx=c%G,cz=c/G|0;for(const[dx,dz]of[[1,0],[-1,0],[0,1],[0,-1]]){const x=cx+dx,z=cz+dz;if(x<0||z<0||x>=G||z>=G)continue;const n=z*G+x,o=grid[n];
   if(o&&!breakable(o)&&n!=t)continue;const g=cost.get(c)+1+(o?14+(o.planks||0)*8:0);
   if(!cost.has(n)||g<cost.get(n)){cost.set(n,g);from.set(n,c);open.push([g+Math.abs(x-t%G)+Math.abs(z-(t/G|0)),n])}}}
 if(!from.has(t))return[];const out=[];for(let c=t;c!=s;c=from.get(c))out.unshift([c%G-N,(c/G|0)-N]);return out}
function sees(a,b){const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);for(let t=.5;t<d;t+=.4){const x=a.x+dx*t/d,z=a.z+dz*t/d;const o=grid[cell(z)*G+cell(x)];if(o&&!o.sight&&!o.glass)return false}return true}

function collide(o,r,dx,dz){
 for(const axis of[0,1]){const nx=o.x+(axis?0:dx),nz=o.z+(axis?dz:0);let hit=false;
  for(const s of solids){if(passable(s)||s===P.drag)continue;if(Math.abs(nx-s.x)<s.hw+r&&Math.abs(nz-s.z)<s.hd+r){
    /* se já está dentro (móvel solto em cima), deixa sair */
    if(Math.abs(o.x-s.x)<s.hw+r&&Math.abs(o.z-s.z)<s.hd+r)continue;hit=true;break}}
  if(!hit){o.x=nx;o.z=nz}}}

/* ZUMBIS */
function spawnZ(chase){
 let x,z,t=0;do{x=Math.round(rnd(-N+2,N-2));z=Math.round(rnd(-N+2,N-2));t++}while(t<60&&(Math.hypot(x-P.x,z-P.z)<14||grid[cell(z)*G+cell(x)]||indoor(x,z)));
 const m=person(0x7c8a6c,pick([0x4c4650,0x5c4c3c,0x39453f,0x6a3a34]),pick([0x2b2f38,0x3a3428]),true);
 zombies.push({x,z,hp:100,m,path:[],think:rnd(0,1),goal:chase?{x:P.x,z:P.z}:null,cd:0,stun:0,down:0,dead:0,ph:rnd(0,6),aware:false})}
const indoor=(x,z)=>(x>=-12&&x<=-4&&z>=-11&&z<=-5)||(x>=5&&x<=12&&z>=-12&&z<=-5)||(x>=6&&x<=14&&z>=7&&z<=14)||(x>=-13&&x<=-8&&z>=8&&z<=13);
function noise(r,x,z){for(const q of zombies)if(!q.dead&&Math.hypot(q.x-(x??P.x),q.z-(z??P.z))<r){q.goal={x:x??P.x,z:z??P.z};q.think=Math.min(q.think,.2)}}
function breakHit(o,dmg){
 o.hp-=dmg;snd(90,.15,'sawtooth',Math.max(.01,.09-Math.hypot(o.x-P.x,o.z-P.z)*.005));
 if(o.hp>0)return;
 if(o.type){if(o.planks){o.planks--;o.g.remove(o.plankM.pop());o.hp=o.planks?60:(o.type=='door'?40:20);say('Uma tábua quebrou!')}
  else{o.broken=true;if(o.glass)o.glass.visible=false;if(o.leaf){o.leaf.rotation.y=-2;} if(o.type=='window')o.g.scale.y=.5;say(o.type=='door'?'Arrombaram uma porta!':'Quebraram uma janela!')}}
 else{o.items.forEach(i=>dropItem(i,o.x,o.z));S.remove(o.g);solids.splice(solids.indexOf(o),1);conts.splice(conts.indexOf(o),1);say(o.k.n+' foi destruído')}
 makeGrid()}
function updateZ(dt,night){
 for(let i=zombies.length-1;i>=0;i--){const q=zombies[i],g=q.m.g;
  if(q.dead){q.dead+=dt;q.m.body.rotation.x=-Math.min(1.55,q.dead*5);q.m.body.position.y=.12*Math.min(1,q.dead*3);if(q.dead>25){S.remove(g);zombies.splice(i,1)}continue}
  if(q.down>0){q.down-=dt;const up=q.down<.5?Math.max(0,q.down/.5):1;q.m.body.rotation.x=-1.5*up;q.m.body.position.y=.14*up;continue}
  q.m.body.rotation.x=0;q.m.body.position.y=0;
  if(grab&&grab.list.includes(q)){g.rotation.y=Math.atan2(P.x-q.x,P.z-q.z);q.m.body.rotation.x=.25+Math.sin(performance.now()/60)*.08;continue}
  const d=Math.hypot(P.x-q.x,P.z-q.z);q.cd-=dt;q.stun-=dt;q.think-=dt;
  const view=(night?8:13)*(P.sneak?.5:1),front=((P.x-q.x)*Math.sin(g.rotation.y)+(P.z-q.z)*Math.cos(g.rotation.y))/(d||1);
  if(q.think<=0){q.think=rnd(.5,.9);
   if((d<1.8&&sees(q,P))||(d<view&&(front>.2||q.aware)&&sees(q,P))){if(!q.aware){snd(70+rnd(0,30),.6,'sawtooth',.06)}q.aware=true;q.goal={x:P.x,z:P.z}}
   else q.aware=false;
   if(!q.goal&&Math.random()<.15)q.goal={x:clamp(q.x+rnd(-5,5),1-N,N-1),z:clamp(q.z+rnd(-5,5),1-N,N-1)};
   q.path=q.goal&&d<60?path(q.x,q.z,q.goal.x,q.goal.z):[];if(q.goal&&!q.path.length&&Math.hypot(q.goal.x-q.x,q.goal.z-q.z)<1)q.goal=null}
  let tx=null,tz=null,sp=q.aware?2.05:.65;if(night)sp*=1.2;
  if(d<1&&sees(q,P)){g.rotation.y=Math.atan2(P.x-q.x,P.z-q.z);
   if(q.cd<=0&&q.stun<=0)grabBy(q)}
  else if(q.aware&&d<3&&sees(q,P)&&!grid[cell(q.z)*G+cell(q.x)]){tx=P.x;tz=P.z}
  else if(q.path.length){[tx,tz]=q.path[0];const o=grid[cell(tz)*G+cell(tx)];
   if(o&&breakable(o)&&Math.hypot(tx-q.x,tz-q.z)<1.3){g.rotation.y=Math.atan2(tx-q.x,tz-q.z);tx=null;if(q.cd<=0&&q.goal){q.cd=1.2;breakHit(o,11);q.path=path(q.x,q.z,q.goal.x,q.goal.z)}}
   else if(Math.hypot(tx-q.x,tz-q.z)<.15){q.path.shift();tx=null}}
  else q.goal=null;
  if(tx!==null&&q.stun<=0){const a=Math.atan2(tx-q.x,tz-q.z);g.rotation.y=a;collide(q,.22,Math.sin(a)*sp*dt,Math.cos(a)*sp*dt);q.ph+=dt*sp*5}
  q.m.legs[0].p.rotation.x=Math.sin(q.ph)*.45;q.m.legs[1].p.rotation.x=-Math.sin(q.ph)*.45;q.m.body.rotation.z=Math.sin(q.ph*.5)*.08;
  g.position.set(q.x,0,q.z)}}

/* AÇÕES */
function grabBy(q){
 if(P.grace>0)return;
 if(grab){if(grab.list.length<3){grab.list.push(q);grab.need+=35;grab.t=Math.min(grab.t,1.6);say('Mais um te agarrou!')}return}
 closePanel();
 if(P.drag){P.drag=null;makeGrid()}
 if(P.hands[0]&&P.hands[0].id=='tabua'){dropItem(P.hands[0],P.x,P.z);P.hands[0]=null;refreshLook()}
 let a=Math.atan2(q.x-P.x,q.z-P.z)-P.yaw;const back=Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))>1.9;
 const max=back?2.3:3.1;
 grab={list:[q],t:max,max,p:0,need:100};
 camYaw=P.yaw=Math.atan2(q.x-P.x,q.z-P.z);
 const knife=P.hands.find(i=>i&&i.id=='faca');
 $('gbtn').textContent=knife?'ESFAQUEIE!':'SE SOLTE!';
 $('gtxt').textContent=back?'Pegou você por trás! Toque rápido':'Toque rápido no botão';
 $('grab').style.display='flex';$('gp').style.width='0%';snd(130,.5,'sawtooth',.14);if(navigator.vibrate)navigator.vibrate(200)}
function struggle(){
 if(!grab)return;const knife=P.hands.some(i=>i&&i.id=='faca');
 grab.p+=(knife?13:9)*(.55+.45*P.st/100);P.st=Math.max(0,P.st-2);snd(200,.05,'square',.04);
 if(grab.p>=grab.need)escape()}
function endGrab(){grab=null;$('grab').style.display='none';P.grace=2.5;
 zombies.forEach(q=>{const dist=Math.hypot(q.x-P.x,q.z-P.z);if(!q.dead&&dist<1.7){const a=Math.atan2(q.x-P.x,q.z-P.z);for(let i=0;i<3;i++)collide(q,.22,Math.sin(a)*.3,Math.cos(a)*.3);q.stun=Math.max(q.stun,1.2)}})}
function escape(){
 const late=grab.t<grab.max*.22,knife=P.hands.some(i=>i&&i.id=='faca');
 grab.list.forEach((q,i)=>{const a=Math.atan2(q.x-P.x,q.z-P.z);collide(q,.22,Math.sin(a)*.9,Math.cos(a)*.9);q.stun=1.2;q.cd=2;
  if(knife&&i==0){q.hp-=60;if(q.hp<=0)kill(q)}else if(Math.random()<.35)q.down=2.5});
 endGrab();
 if(late&&!P.bleed){P.bleed=true;say('Se soltou, mas está sangrando. Use uma atadura')}else say('Você se soltou!')}
function bite(){
 let prot=0;for(const w of Object.values(P.wear))if(w&&D[w.id].prot)prot+=D[w.id].prot;
 if(!grab.blocked&&Math.random()<prot){grab.blocked=true;grab.t=1.3;say('A roupa segurou a mordida!');snd(90,.2,'sawtooth',.1);return}
 grab.list.forEach(q=>{q.cd=3.5;q.stun=1.5;const a=Math.atan2(q.x-P.x,q.z-P.z);collide(q,.22,Math.sin(a)*.8,Math.cos(a)*.8)});
 endGrab();snd(60,.9,'sawtooth',.2);if(navigator.vibrate)navigator.vibrate([200,80,400]);
 if(!P.inf){P.inf=75;P.bleed=true;say('VOCÊ FOI MORDIDO. Não tem cura.')}else say('Outra mordida. Você já está infectado')}
function kill(q){if(!q.dead){q.dead=.001;q.down=0;P.kills++}}
function front(range,arc){return zombies.filter(q=>{if(q.dead)return false;const dist=Math.hypot(q.x-P.x,q.z-P.z);let a=Math.atan2(q.x-P.x,q.z-P.z)-P.yaw;a=Math.atan2(Math.sin(a),Math.cos(a));
  return dist<range&&(Math.abs(a)<arc||dist<.7)&&sees(P,q)}).sort((a,b)=>Math.hypot(a.x-P.x,a.z-P.z)-Math.hypot(b.x-P.x,b.z-P.z))}
function push(){
 if(grab||P.cd>0||P.drag)return;if(P.st<15){say('Sem fôlego');return}
 P.cd=.8;P.shove=.3;P.st-=18;snd(120,.1,'triangle',.08);
 front(1.7,1.1).slice(0,2).forEach(q=>{const a=Math.atan2(q.x-P.x,q.z-P.z);for(let i=0;i<4;i++)collide(q,.22,Math.sin(a)*.3,Math.cos(a)*.3);
  q.stun=1.3;q.cd=Math.max(q.cd,1.3);q.aware=true;if(q.down<=0&&Math.random()<.4)q.down=3});
 noise(2.5)}
function attack(){
 if(grab){struggle();return}
 if(P.cd>0||P.drag)return;
 if(P.hands[0]&&P.hands[0].id=='tabua')drop();
 const w=P.hands.find(i=>i&&D[i.id].dmg),d=w?D[w.id]:{dmg:7,reach:1.2,cd:.7,noise:2,kb:.2},tired=P.st<15;
 P.cd=d.cd*(tired?1.8:1);P.swing=.3;P.st=Math.max(0,P.st-4-(w?D[w.id].kg*3:0));snd(220,.08,'triangle',.04);
 const best=front(d.reach+.2,1)[0];
 if(best){const down=best.down>0;best.hp-=d.dmg*rnd(.8,1.2)*(tired?.5:1)*(down?2.5:1);best.stun=.35+(d.kb||0)*.6;best.aware=true;
  if(!down){collide(best,.22,Math.sin(P.yaw)*(d.kb||.1),Math.cos(P.yaw)*(d.kb||.1));if(Math.random()<(d.kb||0)*.5)best.down=2.5}
  snd(110,.12,'square',.09);if(best.hp<=0)kill(best)}
 noise(d.noise||2)}
const longW=it=>D[it.id].dmg&&D[it.id].s>=4;
const stats=d=>'dano '+d.dmg+' · '+(d.cd<.6?'rápida':d.cd<.9?'média':'lenta')+(d.h==2?' · 2 mãos':'');
function equip(it){
 const fromSling=P.wear.sling===it;if(fromSling)P.wear.sling=null;else removeFromMe(it);
 const two=D[it.id].h==2;
 for(let i=0;i<2;i++){const o=P.hands[i];if(!o||!(two||i==0||D[o.id].h==2))continue;P.hands[i]=null;
  if(longW(o)&&!P.wear.sling)P.wear.sling=o;else if(!stash(o)){const j=i==0&&!two?1:-1;if(j>0&&!P.hands[j])P.hands[j]=o;else dropItem(o,P.x,P.z)}}
 P.hands[0]=it;say('Arma: '+D[it.id].n)}
function drop(){
 if(grab)return;const i=P.hands[0]?0:1,it=P.hands[i];if(!it)return;
 P.hands[i]=null;dropItem(it,P.x+Math.sin(P.yaw)*.5,P.z+Math.cos(P.yaw)*.5);say('Largou: '+D[it.id].n);refreshLook()}

function nearest(list,max,fx){let b=null,bd=max;for(const o of list){const p=fx?fx(o):o;let dist=Math.hypot(p.x-P.x,p.z-P.z);
  let a=Math.atan2(p.x-P.x,p.z-P.z)-P.yaw;dist+=Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))*.25;if(dist<bd){bd=dist;b=o}}return b&&[b,bd]}
function target(){
 const c=[];let r;
 if((r=nearest(drops,1.5)))c.push([r[1],'drop',r[0]]);
 if((r=nearest(conts.filter(o=>o.k.cap),1.9)))c.push([r[1],'cont',r[0]]);
 if((r=nearest(doors.filter(o=>!o.broken),1.9)))c.push([r[1],'door',r[0]]);
 c.sort((a,b)=>a[0]-b[0]);
 const board=P.hands[0]&&P.hands[0].id=='tabua';
 if(board){const d=c.find(x=>x[1]=='door');if(d)return d}
 return c[0]}
function label(t){if(!t)return'Usar';const[,k,o]=t;
 if(k=='drop')return'Pegar '+D[o.it.id].n;if(k=='cont')return'Abrir '+o.k.n.split(' ')[0];
 if(P.hands[0]&&P.hands[0].id=='tabua'&&o.planks<3)return'Pregar tábua';
 return o.type=='door'?(o.open?'Fechar porta':'Abrir porta'):'Janela'}
function use(){
 if(grab)return;
 const t=target();if(!t)return;const[,k,o]=t;
 if(k=='drop'){if(take(o.it)){unDrop(o);say('Pegou: '+D[o.it.id].n)}else say(D[o.it.id].h==2?'Precisa das duas mãos livres':'Não cabe. Libere as mãos ou o bolso');refreshLook()}
 else if(k=='cont'){openCont=o;o.open=true;openedAt=performance.now();restock(o);show()}
 else if(P.hands[0]&&P.hands[0].id=='tabua'){
  const have=carried(),ham=have.find(i=>i.id=='martelo'),nail=have.find(i=>i.id=='pregos');
  if(!ham||!nail){say('Falta '+(!ham?'o martelo':'pregos')+' com você');return}
  if(o.planks>=3){say('Já está no máximo');return}
  nail.uses-=2;if(nail.uses<=0)removeFromMe(nail);P.hands[0]=null;o.planks++;o.hp=60;o.open=false;if(o.leaf)o.leaf.rotation.y=0;
  const side=(o.g.rotation.y?(P.x-o.x):(P.z-o.z))>0?1:-1;o.plankM=o.plankM||[];
  const p=box(1.15,.18,.08,0x9c7546,0,.55+o.planks*.38,side*(o.type=='window'?.3:.14),o.g);p.rotation.z=rnd(-.12,.12);o.plankM.push(p);
  [0,1,2].forEach(i=>setTimeout(()=>snd(300,.08,'square',.1),i*220));noise(13);refreshLook();makeGrid();say('Tábua pregada ('+o.planks+'/3)')}
 else if(o.type=='door'){if(o.planks){say('A porta está pregada');return}o.open=!o.open;o.leaf.rotation.y=o.open?-1.7:0;snd(140,.1,'triangle',.05);makeGrid()}
 else say(o.planks?'Janela reforçada':'Traga uma tábua pra reforçar')}
function toggleDrag(){
 if(grab)return;
 if(P.drag){const o=P.drag,hit=solids.some(b=>b!==o&&!passable(b)&&Math.abs(o.x-b.x)<o.hw+b.hw-.12&&Math.abs(o.z-b.z)<o.hd+b.hd-.12);
  if(hit){say('Não dá pra soltar aqui');return}
  P.drag=null;makeGrid();noise(7);snd(70,.2,'sawtooth',.07)}
 else{if(P.hands[0]||P.hands[1]){say('Precisa das duas mãos livres');return}
  const r=nearest(conts.filter(o=>o.k.move),1.7);if(!r){say('Chegue perto de um sofá, cômoda ou estante');return}P.drag=r[0];makeGrid();grid.forEach((v,i)=>{if(v===P.drag)grid[i]=null});say('Arrastando '+P.drag.k.n)}}

/* PAINEL */
let openCont=null,bagOpen=false;
function offsetView(){const w=innerWidth,h=innerHeight;if(w>h)C.setViewOffset(w,h,w*.25,0,w,h);else C.setViewOffset(w,h,0,h*.28,w,h)}
function closePanel(){if(openCont)openCont.open=false;openCont=null;bagOpen=false;$('panel').style.display='none';C.clearViewOffset()}
function show(){
 const p=$('panel');p.style.display='block';p.innerHTML='';
 const el=(t,txt,par)=>{const e=document.createElement(t);if(txt!=null)e.textContent=txt;(par||p).appendChild(e);return e};
 const btn=(txt,fn,par)=>{const b=el('button',txt,par);b.onclick=()=>{if(performance.now()-openedAt<400)return;fn();refreshLook();if(openCont)restock(openCont);if(bagOpen||openCont)show()};return b};
 const slots=(u,c)=>{const d=el('div');d.className='slots';d.setAttribute('aria-label',u+' de '+c+' espaços');for(let i=0;i<c;i++){const b=el('b',null,d);if(i<u)b.className='f'}};
 const row=(it,sub)=>{const r=el('div');r.className='it';const s=el('span',D[it.id].n+(it.uses?' ('+it.uses+')':''),r),d=D[it.id];
  el('small',sub||((d.dmg?stats(d)+' · ':'')+'espaço '+(d.s>5?'mãos':d.s)+' · '+weightOf(it).toFixed(1)+' kg'+(d.h==2&&!d.dmg?' · 2 mãos':'')),s);return r};
 const head=el('h2',openCont?openCont.k.n:'Inventário · '+load().toFixed(1)+' kg');btn('Fechar',closePanel,head);
 if(openCont){
  const o=openCont;slots(used(o.items),o.k.cap);
  if(!o.items.length)el('h3','Vazio');
  o.items.forEach(it=>{const r=row(it);btn('Pegar',()=>{if(take(it))o.items.splice(o.items.indexOf(it),1);else say(D[it.id].h==2?'Precisa das duas mãos livres':'Não cabe em você agora')},r)});
  el('h3','Com você (toque em Guardar pra deixar aqui)');
  carried().forEach(it=>{const r=row(it);btn('Guardar',()=>{if(add2(o,it))removeFromMe(it);else say('Sem espaço aqui')},r)});
  Object.entries(P.wear).forEach(([k,it])=>{if(it&&k=='back'){const r=row(it,'vestindo');btn('Guardar',()=>{if(add2(o,it))P.wear[k]=null;else say('Sem espaço aqui')},r)}});
  return}
 const acts=(it,r,inHand)=>{const d=D[it.id];
  if(d.food||d.drink)btn(d.food?'Comer':'Beber',()=>{P.food=Math.min(100,P.food+(d.food||0));P.water=Math.min(100,P.water+(d.drink||0));removeFromMe(it);snd(400,.1,'sine',.05)},r);
  if(d.heal)btn('Usar',()=>{P.bleed=false;P.hp=Math.min(100,P.hp+d.heal);removeFromMe(it)},r);
  if(d.dmg&&P.hands[0]!==it)btn('Equipar',()=>equip(it),r);
  if(inHand&&longW(it)&&!P.wear.sling)btn('Nas costas',()=>{P.hands[P.hands.indexOf(it)]=null;P.wear.sling=it},r);
  if(d.wear)btn('Vestir',()=>{const old=P.wear[d.wear];removeFromMe(it);P.wear[d.wear]=it;
    if(old){if(old.inv){while(old.inv.length){const x=old.inv[0],s=D[x.id].s;if(it.inv&&s<=d.max&&used(it.inv)+s<=d.cap)it.inv.push(x);else dropItem(x,P.x,P.z);old.inv.shift()}}if(!toHands(old)&&!stash(old))dropItem(old,P.x,P.z)}},r);
  if(inHand){btn('Guardar',()=>{const i=P.hands.indexOf(it);P.hands[i]=null;if(!stash(it)){P.hands[i]=it;say('Não cabe nos bolsos nem na mochila')}},r)}
  else if(!d.dmg)btn('Segurar',()=>{removeFromMe(it);if(!toHands(it)){stash(it);say('Mãos ocupadas')}},r);
  btn('Largar',()=>{removeFromMe(it);dropItem(it,P.x,P.z)},r)};
 el('h3','Mãos');
 if(!P.hands[0]&&!P.hands[1])el('small','Vazias');
 P.hands.forEach((it,i)=>{if(it)acts(it,row(it,D[it.id].h==2?'nas duas mãos':i?'mão esquerda':'mão direita'),true)});
 for(const pk of pockets()){el('h3',pk.n+' · '+used(pk.it.inv)+'/'+pk.d.cap+' · item até tamanho '+pk.d.max);slots(used(pk.it.inv),pk.d.cap);pk.it.inv.forEach(it=>acts(it,row(it),false))}
 if(P.wear.sling){const it=P.wear.sling;el('h3','Nas costas');const r=row(it);btn('Equipar',()=>equip(it),r);btn('Largar',()=>{P.wear.sling=null;dropItem(it,P.x,P.z)},r)}
 el('h3','Vestindo');
 Object.entries(P.wear).forEach(([k,it])=>{if(!it||k=='sling')return;const r=row(it,D[it.id].prot?'proteção '+Math.round(D[it.id].prot*100)+'%':D[it.id].cap?D[it.id].cap+' espaços':'');
  btn('Tirar',()=>{if(it.inv){it.inv.forEach(x=>dropItem(x,P.x,P.z));it.inv=[]}P.wear[k]=null;if(!toHands(it))dropItem(it,P.x,P.z)},r)});
}

/* TOQUE */
let joy={x:0,y:0},joyId=null,look=null,camYaw=0,camPitch=.36;const keys={};
const st=$('stick');
function joyMove(e){const r=st.getBoundingClientRect();let x=(e.clientX-r.x-r.width/2)/45,y=(e.clientY-r.y-r.height/2)/45;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}joy={x,y};$('knob').style.transform=`translate(${x*38}px,${y*38}px)`}
st.onpointerdown=e=>{joyId=e.pointerId;st.setPointerCapture(joyId);joyMove(e)};
st.onpointermove=e=>{if(e.pointerId==joyId)joyMove(e)};
st.onpointerup=st.onpointercancel=()=>{joyId=null;joy={x:0,y:0};$('knob').style.transform=''};
const cv=R.domElement,ray=new THREE.Raycaster();
cv.onpointercancel=()=>look=null;
cv.onpointerdown=e=>{look={id:e.pointerId,x:e.clientX,y:e.clientY,moved:0};cv.setPointerCapture(e.pointerId)};
cv.onpointermove=e=>{if(!look||e.pointerId!=look.id)return;const dx=e.clientX-look.x;camYaw-=dx*.008;camPitch=clamp(camPitch+(e.clientY-look.y)*.004,.05,.85);look.moved+=Math.abs(dx)+Math.abs(e.clientY-look.y);look.x=e.clientX;look.y=e.clientY};
cv.onpointerup=e=>{if(look&&look.moved<8&&openCont&&openCont.stock){
  ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:-(e.clientY/innerHeight)*2+1},C);
  const hit=ray.intersectObjects(openCont.stock.children,true)[0];
  if(hit){let m=hit.object;while(m.parent!==openCont.stock)m=m.parent;const it=openCont.items[m.userData.i];
   if(it&&take(it)){openCont.items.splice(m.userData.i,1);say('Pegou: '+D[it.id].n);restock(openCont);refreshLook();show()}else say('Não cabe em você agora')}}look=null};
const press=(id,fn)=>$(id).onpointerdown=e=>{e.preventDefault();fn()};
press('bHit',attack);press('bPush',push);press('bUse',use);press('bDrag',toggleDrag);press('bDrop',drop);press('gbtn',struggle);
press('bBag',()=>{if(grab)return;if(bagOpen)closePanel();else{closePanel();bagOpen=true;openedAt=performance.now();show()}});
press('bRun',()=>{P.run=!P.run;if(P.run)P.sneak=false;marks()});press('bSneak',()=>{P.sneak=!P.sneak;if(P.sneak)P.run=false;marks()});
function marks(){$('bRun').classList.toggle('on',P.run);$('bSneak').classList.toggle('on',P.sneak)}
addEventListener('keydown',e=>{keys[e.code]=1;if(e.code=='KeyE')use();if(e.code=='Space')attack();if(e.code=='KeyF')push();if(e.code=='KeyG')drop()});
addEventListener('keyup',e=>keys[e.code]=0);

/* LOOP */
let running=false,time=.3,day=1,spawnT=30,last=0,stepT=0,walk=0;
const camPos=new THREE.Vector3(),camAt=new THREE.Vector3();
function update(dt){
 time+=dt/420;if(time>=1){time-=1;day++;say('Dia '+day+'. Você sobreviveu à noite.')}
 const night=time>.78||time<.22;
 const light=clamp(Math.sin((time-.2)*Math.PI/.62)*1.6,0,1);
 hemi.intensity=.3+.35*light;sun.intensity=.12+.7*light;
 S.background.setHSL(.58,.09,.08+.33*light);S.fog.color.copy(S.background);
 spawnT-=dt;if(spawnT<=0){spawnT=night?9:28;const alive=zombies.filter(q=>!q.dead).length;if(alive<Math.min(34,10+day*4+(night?6:0)))spawnZ(night&&Math.random()<.6)}
 P.food=Math.max(0,P.food-dt*.13);P.water=Math.max(0,P.water-dt*.19);
 if(P.food<=0||P.water<=0)P.hp-=dt*.8;else if(P.food>50&&P.water>50)P.hp=Math.min(100,P.hp+dt*.25);
 P.cd-=dt;P.swing-=dt;P.grace-=dt;P.shove-=dt;
 if(P.bleed)P.hp-=dt*.6;
 if(P.inf){const before=P.inf;P.inf-=dt;if(before>45&&P.inf<=45)say('Febre. As mãos estão tremendo');if(before>20&&P.inf<=20)say('Está difícil enxergar...');
  if(P.inf<=0){die(true);return}
  const k=1-P.inf/75;R.domElement.style.filter=`sepia(${k*.7}) hue-rotate(${k*55}deg) blur(${P.inf<20?(20-P.inf)*.12:0}px)`}
 if(grab){grab.t-=dt;grab.p=Math.max(0,grab.p-dt*10);$('gt').style.width=clamp(grab.t/grab.max*100,0,100)+'%';$('gp').style.width=clamp(grab.p/grab.need*100,0,100)+'%';if(grab.t<=0)bite()}
 /* movimento */
 let ix=joy.x+(keys.KeyD?1:0)-(keys.KeyA?1:0),iy=joy.y+(keys.KeyS?1:0)-(keys.KeyW?1:0);
 if(keys.ArrowLeft)camYaw+=dt*2;if(keys.ArrowRight)camYaw-=dt*2;
 const mag=Math.min(1,Math.hypot(ix,iy));
 if(mag>.12&&!openCont&&!grab){
  const w=load(),running_=P.run&&iy<-.3&&P.st>5&&!(P.inf&&P.inf<30)&&w<18&&!P.drag&&!(P.hands[0]&&P.hands[0].id=='tabua');
  let sp=running_?4.2:P.sneak?1.4:2.5;sp*=clamp(1-(w-8)*.025,.45,1);if(P.drag)sp=1.1;
  if(iy>.3)sp*=.65;if(running_)P.st=Math.max(0,P.st-dt*14);
  const a=camYaw+Math.atan2(-ix,-iy);
  collide(P,.28,Math.sin(a)*sp*mag*dt,Math.cos(a)*sp*mag*dt);walk+=dt*sp*3.4;
  stepT-=dt;if(stepT<=0){stepT=running_?.3:.55;noise(running_?9:P.sneak?1:P.drag?7:3.5);if(!P.sneak)snd(60,.05,'triangle',running_?.05:.025)}
 }else walk=0;
 P.st=Math.min(100,P.st+dt*(mag>.12?6:13)*(P.water>25&&P.food>25?1:.4));
 if(!openCont&&!grab)P.yaw=camYaw;
 if(P.drag){const o=P.drag;o.x=P.x+Math.sin(P.yaw)*.85;o.z=P.z+Math.cos(P.yaw)*.85;o.g.position.set(o.x,0,o.z)}
 updateZ(dt,night);
 for(const o of conts)if(o.door)o.door.rotation.y+=((o.open?-1.9:0)-o.door.rotation.y)*Math.min(1,dt*9);
 if(P.hp<=0)die();
}
const blocked=(x,z)=>solids.some(o=>(o.wall||(o.type&&!passable(o)))&&Math.abs(x-o.x)<o.hw+.12&&Math.abs(z-o.z)<o.hd+.12);
function shoulder(){
 if(grab){const mx=P.x+Math.sin(camYaw)*.4,mz=P.z+Math.cos(camYaw)*.4,y=camYaw+Math.PI+1.1;let d=0;while(d<2.5&&!blocked(mx+Math.sin(y)*(d+.1),mz+Math.cos(y)*(d+.1)))d+=.1;
  camPos.set(mx+Math.sin(y)*d,2.3+(2.5-d)*.5,mz+Math.cos(y)*d);camAt.set(mx,1.05,mz);return}
 const fx=Math.sin(camYaw),fz=Math.cos(camYaw);let side=.6;
 while(side>0&&blocked(P.x-fz*side,P.z+fx*side))side-=.1;
 const px=P.x-fz*side,pz=P.z+fx*side,py=P.sneak?1.65:1.95,len=3.3,full=len*Math.cos(camPitch);let d=0;
 while(d<full&&!blocked(px-fx*(d+.1),pz-fz*(d+.1)))d+=.1;
 camPos.set(px-fx*d,py+len*Math.sin(camPitch)+(full-d)*.35,pz-fz*d);
 camAt.set(px+fx*3,py-Math.tan(camPitch)*3,pz+fz*3)}
function draw(dt){
 const g=pm.g;g.position.set(P.x,0,P.z);g.rotation.y=P.yaw;
 const s=Math.sin(walk)*.6;if(P.shove>0){}pm.legs[0].p.rotation.x=s;pm.legs[1].p.rotation.x=-s;
 const carry=P.hands[0]&&P.hands[0].id=='tabua'||P.drag;
 pm.arms.forEach((a,i)=>a.p.rotation.x=carry||P.shove>0||grab?-1.45:P.swing>0&&(i==0||P.hands[0]&&D[P.hands[0].id].h==2)?-2.2*(P.swing/.3):(i?s:-s)*.5-(P.hands[i]?.35:0));
 pm.body.position.y=P.sneak?-.22:0;pm.body.rotation.x=P.sneak?.18:0;
 /* câmera */
 if(openCont){const o=openCont,f=o.g.rotation.y;camPos.set(o.x+Math.sin(f)*3.1,2.7,o.z+Math.cos(f)*3.1);camAt.set(o.x,.95,o.z);
  offsetView()}
 else{shoulder();
  if(bagOpen)offsetView()}
 C.position.lerp(camPos,Math.min(1,dt*14));C.lookAt(camAt);
 pm.g.visible=!openCont;
 sun.position.set(P.x+8,9,P.z+5);sun.target.position.set(P.x,0,P.z);
 $('hp').style.width=clamp(P.hp,0,100)+'%';$('en').style.width=P.st+'%';$('fo').style.width=P.food+'%';$('wa').style.width=P.water+'%';
 const h=(time*24)|0,m=((time*24%1)*6|0)*10;
 $('info').textContent='Dia '+day+' · '+String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')+' · '+P.kills+' mortos';
 const t=target();$('uTxt').textContent=label(t);$('bUse').classList.toggle('off',!t);
 const held=P.hands[0]||P.hands[1];$('bDrop').style.display=held?'':'none';if(held)$('dTxt').textContent=held.id=='tabua'?'Largar tábua':'Largar';
 const wp=P.hands.find(i=>i&&D[i.id].dmg);$('aTxt').textContent=wp?D[wp.id].n.split(' ')[0]:'Socar';
 $('bDrag').style.display=P.drag||(!held&&nearest(conts.filter(o=>o.k.move),1.7))?'':'none';
 $('state').textContent=[P.inf?'INFECTADO '+Math.ceil(P.inf)+'s':'',P.bleed?'Sangrando':''].filter(Boolean).join(' · ');
 $('gTxt').textContent=P.drag?'Soltar móvel':'Arrastar';
 R.render(S,C)}
function die(turned){running=false;endGrab();closePanel();
 let b=0;try{b=+localStorage.getItem('uq_best')||0;localStorage.setItem('uq_best',Math.max(b,day))}catch(e){}
 const sc=$('screen');sc.style.display='flex';sc.querySelector('h1').textContent=turned?'Você virou um deles':'Você morreu';sc.querySelector('p').textContent='Sobreviveu até o dia '+day+' e derrubou '+P.kills+' zumbis.';
 sc.querySelector('ul').style.display='none';$('best').textContent='Recorde anterior: '+(b?'dia '+b:'nenhum');$('go').textContent='Jogar de novo';$('go').onclick=restart}
function loop(t){const dt=Math.min(.05,(t-last)/1000||0);last=t;
 if(running){update(dt);if(msgT>0&&(msgT-=dt)<=0)$('msg').textContent=''}
 draw(dt);requestAnimationFrame(loop)}
function reset(){
 while(S.children.length)S.remove(S.children[0]);S.add(hemi,sun,sun.target);
 solids=[];conts=[];doors=[];drops=[];zombies=[];held=[];packMesh=null;closePanel();
 Object.assign(P,{x:-8,z:-2,yaw:Math.PI,hp:100,food:80,water:80,hands:[null,null],wear:{legs:mk('jeans'),torso:null,hands:null,back:null,sling:null},cd:0,swing:0,run:false,sneak:false,drag:null,kills:0,st:100,inf:0,bleed:false,grace:0});grab=null;$('grab').style.display='none';camPitch=.36;R.domElement.style.filter='';
 $('bRun').classList.remove('on');$('bSneak').classList.remove('on');
 time=.3;day=1;spawnT=30;camYaw=Math.PI;
 build();pm=person(0xb08468,0x6d7269,0x303b52,false);makeGrid();refreshLook();
 for(let i=0;i<14;i++)spawnZ(false);
 pm.g.position.set(P.x,0,P.z);C.position.set(P.x,4.6,P.z+4.4)}
function restart(){reset();start()}
const installable=/\.(workers|pages)\.dev$/.test(location.hostname);
function start(){
 if(installable&&matchMedia('(pointer:coarse)').matches)document.documentElement.requestFullscreen?.().catch(()=>{});
try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();AC.resume()}catch(e){}$('screen').style.display='none';running=true;say('Ache o galpão: lá tem martelo e pregos.')}
try{const b=+localStorage.getItem('uq_best');if(b)$('best').textContent='Seu recorde: dia '+b}catch(e){}
$('go').onclick=start;
reset();requestAnimationFrame(loop);

if(installable&&'serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});

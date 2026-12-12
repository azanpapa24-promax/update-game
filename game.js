(()=>{
'use strict';
const $=i=>document.getElementById(i),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rnd=(a,b)=>a+Math.random()*(b-a),TOTAL=5;
const S={mode:'waves',total:5,time:0,left:60,inf:false,tod:'day',state:'menu',quality:'high',sens:1,diff:1,vol:.5,score:0,kills:0,wave:0,between:false,next:0,prev:'mainMenu'};
try{const o=JSON.parse(localStorage.getItem('nsfps')||'{}');['quality','sens','diff','vol','tod'].forEach(k=>{if(o[k]!==undefined)S[k]=o[k]})}catch(e){}
const saveSet=()=>{try{localStorage.setItem('nsfps',JSON.stringify({quality:S.quality,sens:S.sens,diff:S.diff,vol:S.vol,tod:S.tod}))}catch(e){}};

/* ---------- renderer / scene ---------- */
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(75,innerWidth/innerHeight,.05,500);
camera.rotation.order='YXZ';scene.add(camera);const torch=new THREE.PointLight(0xffffff,0,28);camera.add(torch);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.type=THREE.PCFSoftShadowMap;document.body.prepend(renderer.domElement);
scene.fog=new THREE.Fog(0xbcd8f0,40,200);
const hemi=new THREE.HemisphereLight(0xbfd8ff,0x40502a,.65);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff1d0,1.1);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-75,right:75,top:75,bottom:-75,near:1,far:260});sun.shadow.bias=-.0004;scene.add(sun,sun.target);
const Q={low:{pr:.75,sh:false,map:512,fog:100},med:{pr:1,sh:true,map:1024,fog:150},high:{pr:Math.min(devicePixelRatio,1.5),sh:true,map:2048,fog:210}};
function applyQuality(){const q=Q[S.quality];renderer.setPixelRatio(q.pr);renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=q.sh;
 sun.shadow.mapSize.set(q.map,q.map);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}scene.fog.far=q.fog;scene.traverse(o=>{if(o.material)o.material.needsUpdate=true})}

/* ---------- procedural textures ---------- */
function tex(w,h,fn,rx,ry){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx||1,ry||1);t.anisotropy=4;return t}
const grassT=tex(256,256,(g,w,h)=>{g.fillStyle='#3f6e30';g.fillRect(0,0,w,h);for(let i=0;i<4000;i++){g.fillStyle=`hsl(${85+Math.random()*35},45%,${18+Math.random()*22}%)`;g.fillRect(Math.random()*w,Math.random()*h,2,3)}},60,60);
const roadT=tex(128,256,(g,w,h)=>{g.fillStyle='#34373d';g.fillRect(0,0,w,h);for(let i=0;i<1500;i++){g.fillStyle=`rgba(${Math.random()*90|0},${Math.random()*90|0},${Math.random()*90|0},.35)`;g.fillRect(Math.random()*w,Math.random()*h,2,2)}
 g.fillStyle='#e8d34a';g.fillRect(w/2-3,10,6,110);g.fillStyle='#ddd';g.fillRect(4,0,3,h);g.fillRect(w-7,0,3,h)},1,25);
const winT=tex(128,128,(g,w,h)=>{g.fillStyle='#d4d4d4';g.fillRect(0,0,w,h);for(let y=0;y<4;y++)for(let x=0;x<4;x++){g.fillStyle=Math.random()<.25?'#ffe9a0':'#2c4a6e';g.fillRect(x*32+6,y*32+7,20,18)}});
const concT=tex(128,128,(g,w,h)=>{g.fillStyle='#9a9a9a';g.fillRect(0,0,w,h);for(let i=0;i<1200;i++){g.fillStyle=`rgba(0,0,0,${Math.random()*.15})`;g.fillRect(Math.random()*w,Math.random()*h,3,3)}});
const crateT=tex(128,128,(g,w,h)=>{g.fillStyle='#8a5a2b';g.fillRect(0,0,w,h);g.strokeStyle='#4a2f14';g.lineWidth=8;g.strokeRect(4,4,w-8,h-8);g.beginPath();g.moveTo(4,4);g.lineTo(w-4,h-4);g.moveTo(w-4,4);g.lineTo(4,h-4);g.stroke()});

/* ---------- sky ---------- */
const sky=new THREE.Mesh(new THREE.SphereGeometry(400,24,16),new THREE.MeshBasicMaterial({fog:false,side:THREE.BackSide,map:tex(512,256,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#1f5fc4');gr.addColorStop(.5,'#6fb0ee');gr.addColorStop(1,'#d5ebff');g.fillStyle=gr;g.fillRect(0,0,w,h);
 g.fillStyle='rgba(255,255,255,.35)';for(let i=0;i<40;i++){g.beginPath();g.ellipse(Math.random()*w,rnd(20,110),rnd(20,50),rnd(5,12),0,0,7);g.fill()}})}));scene.add(sky);
const sunDisc=new THREE.Mesh(new THREE.SphereGeometry(14,12,12),new THREE.MeshBasicMaterial({color:0xfff2b0,fog:false}));sunDisc.position.set(220,200,120);sky.add(sunDisc);

/* ---------- world ---------- */
const gBox=new THREE.BoxGeometry(1,1,1),colliders=[],solid=[],shootables=[];
const ground=new THREE.Mesh(new THREE.PlaneGeometry(240,240),new THREE.MeshStandardMaterial({map:grassT,roughness:1}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);shootables.push(ground);
for(let r=0;r<2;r++){const rd=new THREE.Mesh(new THREE.PlaneGeometry(12,200),new THREE.MeshStandardMaterial({map:roadT,roughness:.9}));rd.rotation.x=-Math.PI/2;rd.rotation.z=r?Math.PI/2:0;rd.position.y=.02+r*.01;rd.receiveShadow=true;scene.add(rd)}
function addBox(x,z,w,d,h,mats,y0){const m=new THREE.Mesh(gBox,mats);m.scale.set(w,h,d);m.position.set(x,(y0||0)+h/2,z);m.castShadow=m.receiveShadow=true;scene.add(m);
 colliders.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,h:h+(y0||0)});solid.push(m);shootables.push(m);return m}
[[-30,-30,16,14,14,0x8a8f98],[-32,28,14,18,10,0xc9936a],[32,-28,18,14,18,0x7d8ca0],[34,30,14,14,12,0xb5a88a],[-65,-20,14,22,9,0x8fa07e],[65,25,16,16,16,0xa08aa4],[-20,-70,24,12,8,0xb0a58e],[25,70,22,12,11,0x8aa5ab],[-70,60,14,14,20,0xa0a0a0],[70,-65,14,14,7,0xc09c78]].forEach(([x,z,w,d,h,c])=>{
 const mk=(rep)=>{const t=winT.clone();t.needsUpdate=true;t.repeat.set(rep/8,h/6);return new THREE.MeshStandardMaterial({map:t,color:c,roughness:.8})};
 addBox(x,z,w,d,h,[mk(d),mk(d),new THREE.MeshStandardMaterial({color:0x555a60}),new THREE.MeshStandardMaterial({color:0x555a60}),mk(w),mk(w)])});
const concM=new THREE.MeshStandardMaterial({map:concT,roughness:1}),crateM=new THREE.MeshStandardMaterial({map:crateT,roughness:.9});
[[12,14,5,.8],[-14,-12,5,.8],[14,-40,.8,6],[-12,45,.8,6],[45,10,6,.8],[-48,-8,6,.8],[20,-20,4,.8],[-24,10,.8,5]].forEach(([x,z,w,d])=>addBox(x,z,w,d,1.2,concM));
[[8,26],[-9,-26],[40,-12],[-45,30],[0,-34],[-6,60],[55,50]].forEach(([x,z])=>addBox(x,z,2,2,1.2,crateM));
[[0,-100,200,2],[0,100,200,2],[-100,0,2,200],[100,0,2,200]].forEach(([x,z,w,d])=>addBox(x,z,w,d,8,concM));
const trunkG=new THREE.CylinderGeometry(.25,.35,3.4,6),leafG=[new THREE.ConeGeometry(2.3,4.5,7),new THREE.ConeGeometry(1.6,3.5,7)],
 trunkM=new THREE.MeshStandardMaterial({color:0x5b3a1e}),leafM=[0x2d6a2f,0x1f5a2a,0x3b7a35].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:.9}));
const hit=(x,z,r,y)=>{for(const c of colliders)if(c.h>y+.01&&x>c.x0-r&&x<c.x1+r&&z>c.z0-r&&z<c.z1+r)return true;return false};
for(let n=0,t=0;n<75&&t<500;t++){const x=rnd(-92,92),z=rnd(-92,92);if(Math.abs(x)<9||Math.abs(z)<9||hit(x,z,3,0))continue;n++;
 const tr=new THREE.Mesh(trunkG,trunkM);tr.position.set(x,1.7,z);tr.castShadow=true;scene.add(tr);shootables.push(tr);
 const lm=leafM[n%3],s=rnd(.8,1.3);[[0,4.8,0],[1,7.3,1]].forEach(([k,y])=>{const l=new THREE.Mesh(leafG[k],lm);l.position.set(x,y*s,z);l.scale.setScalar(s);l.castShadow=true;scene.add(l)});
 colliders.push({x0:x-.45,x1:x+.45,z0:z-.45,z1:z+.45,h:12})}
const groundAt=(x,z)=>{let g=0;for(const c of colliders)if(c.h<=1.5&&x>c.x0-.25&&x<c.x1+.25&&z>c.z0-.25&&z<c.z1+.25)g=Math.max(g,c.h);return g};
function moveEnt(p,dx,dz,r,y){let m=false;if(!hit(p.x+dx,p.z,r,y)){p.x+=dx;m=true}if(!hit(p.x,p.z+dz,r,y)){p.z+=dz;m=true}p.x=clamp(p.x,-96,96);p.z=clamp(p.z,-96,96);return m}
const randPoint=()=>{for(let i=0;i<12;i++){const x=rnd(-85,85),z=rnd(-85,85);if(!hit(x,z,1.5,0))return{x,z}}return{x:0,z:0}};

/* ---------- audio ---------- */
let ac,nb;
function initAudio(){if(ac)return;try{ac=new(window.AudioContext||window.webkitAudioContext)();nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}catch(e){}}
function tone(f,f2,dur,type,vol){if(!ac||S.vol<=0)return;const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),t+dur);g.gain.setValueAtTime(Math.max(.0001,vol*S.vol),t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+dur)}
function noise(dur,fq,vol){if(!ac||S.vol<=0)return;const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),t=ac.currentTime;s.buffer=nb;f.type='lowpass';f.frequency.value=fq;g.gain.setValueAtTime(Math.max(.0001,vol*S.vol),t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(f);f.connect(g);g.connect(ac.destination);s.start(t);s.stop(t+dur)}
const SFX={shot:w=>{noise(w.td*1.2,w.nf,.4+Math.min(.5,w.dmg*w.pel/250));tone(w.tf,w.tf*.3,w.td,w.tt,.4)},
 reload:()=>{tone(800,600,.05,'square',.2);setTimeout(()=>tone(500,400,.07,'square',.25),500)},click:()=>tone(300,200,.04,'square',.2),hit:h=>tone(h?1500:900,h?1200:700,.06,'square',.25),
 hurt:()=>tone(160,60,.25,'sawtooth',.5),kill:()=>{tone(300,60,.3,'sawtooth',.4);noise(.25,1200,.4)},bolt:()=>tone(700,200,.15,'sawtooth',.15),pick:()=>tone(500,1000,.2,'sine',.4),wave:()=>{tone(400,800,.4,'triangle',.4)}};

/* ---------- weapons ---------- */
const PR={credits:500,xp:0,matches:0,owned:WEAPONS.filter(w=>w.rarity===0).map(w=>w.id),loadout:[0,30,60],done:[],trophies:[]};
try{Object.assign(PR,JSON.parse(localStorage.getItem('nsprof')||'{}'))}catch(e){}
const saveProf=()=>{try{localStorage.setItem('nsprof',JSON.stringify(PR))}catch(e){}},lvl=()=>1+Math.floor(Math.sqrt(PR.xp/100)),updProf=()=>{$('prof').textContent='Level '+lvl()+'  |  Credits '+PR.credits+'  |  Matches '+PR.matches};
const W=[{},{},{}];
function loadWeapons(){PR.loadout.forEach((id,i)=>{const w=WEAPONS[id];Object.assign(W[i],w,{ammo:w.mag,reserve:w.res,n:w.name.toUpperCase()})})}loadWeapons();
const RC=['#9aa','#4c4','#4af','#c5f','#fa3'],RN=['COMMON','UNCOMMON','RARE','EPIC','LEGENDARY'];let wcat=0,wsel=0;
const CD={AR:'Balanced automatic rifle for any range.',SMG:'Fast-firing close-quarters spray weapon.',SNP:'Slow, heavy single shots with deep zoom.',SHG:'Devastating at point-blank range.',LMG:'Huge magazine for sustained suppression.',DMR:'Accurate semi-auto for medium to long range.',PST:'Light sidearm, quick to reload.',REV:'Slow but hard-hitting handgun.',SPC:'Unusual weapon with its own firing style.',FUT:'Experimental energy weapon.'};
const FB='data:image/svg+xml;utf8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="220" height="110"><rect width="220" height="110" fill="#0c1f30"/><text x="110" y="60" fill="#4df" font-size="16" text-anchor="middle">NO PREVIEW</text></svg>');
const DEF=[0,30,60],SL=['PRIMARY','SECONDARY','SIDEARM'];let pend=-1;
function wMenu(){const mk=mkEl,q=$('wSearch').value.trim().toLowerCase(),img=(w,c)=>{const im=new Image();im.onerror=()=>{im.src=FB};im.src=weaponPic(w);im.style.cssText='width:100%;display:block;background:#0c1f30';c.prepend(im)};
 $('wInfo').textContent='CREDITS: '+PR.credits+'   |   PLAYER LEVEL '+lvl();
 const E=$('wEq');E.innerHTML='';
 SL.forEach((n,i)=>{const w=WEAPONS[PR.loadout[i]],c=mk(n+' [key '+(i+1)+']\n'+w.name,'div','wc',()=>{$('wSearch').value='';wsel=w.id;wcat=WEAPON_CATS.findIndex(k=>k.k===w.cat);wMenu()},'border-color:'+RC[w.rarity]+';width:170px');img(w,c);E.appendChild(c)});
 E.appendChild(mk('SPECIAL SLOT\nnot supported yet','div','wc',null,'width:170px;opacity:.4;display:flex;align-items:center;justify-content:center'));
 const T=$('wTabs'),Ls=$('wList'),D=$('wDet');T.innerHTML=Ls.innerHTML=D.innerHTML='';
 WEAPON_CATS.forEach((c,i)=>{const b=mk(c.n,'button','',()=>{$('wSearch').value='';wcat=i;wsel=WEAPONS.findIndex(w=>w.cat===c.k);wMenu()});if(i===wcat&&!q){b.style.background='#4df';b.style.color='#012'}T.appendChild(b)});
 const cat=WEAPON_CATS[wcat].k,list=q?WEAPONS.filter(w=>w.name.toLowerCase().includes(q)):WEAPONS.filter(w=>w.cat===cat);
 if(!list.length){D.appendChild(mk('No weapons match your search'));return}
 if(!list.some(w=>w.id===wsel))wsel=list[0].id;
 list.forEach(w=>{const own=PR.owned.includes(w.id),c=mk(w.name+'\n'+RN[w.rarity]+' | '+(own?'OWNED':w.cost+' cr')+(PR.loadout.includes(w.id)?' | EQUIPPED':''),'div','wc',()=>{wsel=w.id;wMenu()},'border-color:'+RC[w.rarity]+(own?'':';opacity:.65')+(w.id===wsel?';background:#16405f':''));img(w,c);Ls.appendChild(c)});
 const w=WEAPONS[wsel],own=PR.owned.includes(w.id);pvShow(w);D.appendChild(pv.r.domElement);
 D.appendChild(mk(w.name+'  ['+WEAPON_CATS.find(k=>k.k===w.cat).n+' | '+RN[w.rarity]+']  '+(own?'OWNED':'LOCKED - '+w.cost+' cr'),'div','',null,'font-size:20px;color:'+RC[w.rarity]));
 D.appendChild(mk('Damage '+w.dmg+(w.pel>1?' x'+w.pel:'')+'   Fire rate '+Math.round(60/w.rate)+' RPM   Ammo '+w.mag+' / '+w.res+'   Reload '+w.rl+'s   Accuracy '+Math.max(5,Math.round(100-w.sp*800))+'%   DPS ~'+Math.round(w.dmg*w.pel/Math.max(w.rate,.05))+(w.auto?'   AUTO':'   SEMI')));
 D.appendChild(mk(CD[w.cat]+'  (drag the preview to rotate)','div','',null,'color:#9bd'));
 const row=mk('','div','',null,'display:flex;gap:8px;flex-wrap:wrap;justify-content:center');
 if(own)[0,1,2].forEach(s=>{const eq=PR.loadout[s]===w.id;if(eq&&w.id===DEF[s])return;row.appendChild(mk(eq?'UNEQUIP '+SL[s]:'EQUIP AS '+SL[s],'button','',()=>{PR.loadout[s]=eq?DEF[s]:w.id;saveProf();wMenu()}))});
 else if(pend===w.id){row.appendChild(mk('CONFIRM PURCHASE ('+w.cost+' cr)','button','',()=>{pend=-1;if(PR.credits>=w.cost){PR.credits-=w.cost;PR.owned.push(w.id);saveProf()}wMenu()}));row.appendChild(mk('CANCEL','button','',()=>{pend=-1;wMenu()}))}
 else row.appendChild(mk('BUY  ('+w.cost+' credits)','button','',()=>{if(PR.credits>=w.cost){pend=w.id;wMenu()}},PR.credits>=w.cost?'':'opacity:.4'));
 D.appendChild(row)}
let cur=0,reloadT=0,cd=0,swapT=0,kick=0,flashT=0,ab=0,justPressed=false;
const gunG=new THREE.Group(),mzl=new THREE.Object3D(),gm=new THREE.MeshStandardMaterial({color:0x2b2f36,metalness:.8,roughness:.35}),ga=new THREE.MeshStandardMaterial({color:0x00c8ff,emissive:0x0088aa,metalness:.5,roughness:.3}),
 flash=new THREE.Mesh(new THREE.PlaneGeometry(.3,.3),new THREE.MeshBasicMaterial({color:0xffcc66,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));
camera.add(gunG);
function makeGun(w,g){const L=w.len,T=w.th,c1=new THREE.Color('#'+w.col),c2=c1.clone().offsetHSL(.45,.2,.05),
 body=new THREE.MeshStandardMaterial({color:c1,metalness:.7,roughness:.4}),acc=new THREE.MeshStandardMaterial({color:c2,emissive:c2,emissiveIntensity:.4,metalness:.5,roughness:.4}),
 add=(a,b,c,x,y,z,m)=>{const o=new THREE.Mesh(gBox,m||gm);o.scale.set(a,b,c);o.position.set(x,y,z);g.add(o);return o};
 add(T,T*1.1,L*.9,0,0,-L*.2,body);add(T*.35,T*.35,L*.6,0,T*.2,-L*.85,gm);add(T*.7,T*1.8,T*.8,0,-T*1.3,L*.1);
 if(w.var===0)add(T*.5,T*1.6,T*.7,0,-T*1.1,-L*.25,acc);
 if(w.var===1||w.cat==='SNP'||w.cat==='DMR')add(T*.6,T*.6,L*.3,0,T*.9,-L*.2,acc);
 if(w.var===2)add(T*.9,T*1.1,L*.35,0,-T*.2,L*.3,gm);
 if(w.cat==='LMG')add(T*1.6,T*1.6,T*1.6,0,-T*1.2,-L*.2,acc);
 if(w.cat==='SHG')add(T*1.1,T*.8,L*.35,0,-T*.6,-L*.55,body);
 if(w.cat==='FUT'||w.cat==='SPC')add(T*1.2,T*.2,L*.5,0,T*.6,-L*.3,acc);
 const nm=w.name,wd=new THREE.MeshStandardMaterial({color:0x8a5a2b,roughness:.8});
 if(nm==='AK-47'||nm==='MP5'){const m=add(T*.5,T*1.9,T*.7,0,-T*1.35,-L*.2,gm);m.rotation.x=.5;if(nm==='AK-47')add(T*1.05,T*.9,L*.3,0,-T*.1,-L*.6,wd)}
 if(nm==='M4'||nm==='SCAR-L'||nm==='AUG')add(T*.5,T*.5,L*.5,0,T*.9,-L*.15,gm);
 if(nm==='P90')add(T*.8,T*.35,L*.6,0,T*.8,-L*.1,acc);
 if(nm==='AWM'||nm==='M24'){add(T*.8,T*.8,L*.55,0,T,-L*.25,gm);add(T*.2,T*.9,T*.2,T*.8,-T,-L*.9,gm)}
 if(nm==='Desert Eagle')add(T*1.5,T*1.3,L*.95,0,T*.1,-L*.2,body);
 return -L*1.15}
function buildGun(i){while(gunG.children.length)gunG.remove(gunG.children[0]);const w=W[i],z=makeGun(w,gunG);mzl.position.set(0,w.th*.2,z);gunG.add(mzl);flash.position.copy(mzl.position);flash.visible=false;gunG.add(flash)}
buildGun(0);

const mkEl=(t,tag,cls,fn,st)=>{const e=document.createElement(tag||'div');e.textContent=t;if(cls)e.className=cls;if(fn)e.onclick=fn;if(st)e.style.cssText=st;return e};
const pv={r:null,run:false,drag:false,cache:{}};
function pvInit(){if(pv.r)return;pv.r=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});pv.s=new THREE.Scene();pv.c=new THREE.PerspectiveCamera(30,2,.1,20);pv.g=new THREE.Group();
 const dl=new THREE.DirectionalLight(0xffffff,1.3);dl.position.set(2,3,3);pv.s.add(pv.g,new THREE.HemisphereLight(0xffffff,0x445566,1.2),dl);
 pv.r.domElement.style.cssText='border:2px solid #4df;background:#0c1f30;cursor:grab;width:360px;height:180px';
 pv.r.domElement.addEventListener('pointerdown',()=>pv.drag=true);addEventListener('pointerup',()=>pv.drag=false);addEventListener('pointermove',e=>{if(pv.drag)pv.g.rotation.y+=e.movementX*.012})}
function pvSet(w){pvInit();while(pv.g.children.length)pv.g.remove(pv.g.children[0]);const h=new THREE.Group();makeGun(w,h);const bb=new THREE.Box3().setFromObject(h);h.position.sub(bb.getCenter(new THREE.Vector3()));pv.g.add(h);pv.c.position.set(0,0,Math.max(.7,bb.getSize(new THREE.Vector3()).z*1.45+.2))}
function weaponPic(w){if(pv.cache[w.id])return pv.cache[w.id];pvSet(w);pv.g.rotation.y=-1.1;pv.r.setSize(220,110,false);pv.r.render(pv.s,pv.c);try{return pv.cache[w.id]=pv.r.domElement.toDataURL('image/png')}catch(e){return FB}}
function pvLoop(){if(!$('wpnMenu').classList.contains('on')){pv.run=false;return}if(!pv.drag)pv.g.rotation.y+=.012;pv.r.render(pv.s,pv.c);requestAnimationFrame(pvLoop)}
function pvShow(w){pvSet(w);pv.r.setSize(360,180,false);pv.g.rotation.y=-1.3;if(!pv.run){pv.run=true;pvLoop()}}
let lvGrp=0;const nextLevel=()=>{for(let n=1;n<=100;n++)if(!PR.done.includes(n))return n;return 100};
function lvMenu(){const T=$('lvTabs'),G=$('lvGrid'),cur=nextLevel();T.innerHTML=G.innerHTML='';
 for(let g=0;g<10;g++){const b=mkEl((g*10+1)+'-'+(g*10+10),'button','',()=>{lvGrp=g;lvMenu()});if(g===lvGrp){b.style.background='#4df';b.style.color='#012'}T.appendChild(b)}
 for(let n=lvGrp*10+1;n<=lvGrp*10+10;n++){const done=PR.done.includes(n),ok=n===1||PR.done.includes(n-1),boss=n%3===0||n===100,B=boss?bossDef(n===100?33:n/3-1):null;
  G.appendChild(mkEl('LEVEL '+n+'\n'+(boss?'BOSS: '+B.name+'\n'+B.rk:levelDef(n).obj.toUpperCase())+'\n'+(done?'COMPLETED':ok?(n===cur?'>> CURRENT <<':'UNLOCKED'):'LOCKED'),'div','lc',ok?()=>startLevel(n):null,'border-color:'+(boss?'#f44;background:#3a0d14':'#4df')+(ok?'':';opacity:.4')+(n===cur?';box-shadow:0 0 14px #4df':'')))}}
function startLevel(n){S.lvl=n;startGame('campaign')}
/* ---------- effects ---------- */
const pool=[],pg=new THREE.BoxGeometry(.07,.07,.07);let pIdx=0;
for(let i=0;i<100;i++){const m=new THREE.Mesh(pg,new THREE.MeshBasicMaterial({color:0xffaa33}));m.visible=false;m.userData={v:new THREE.Vector3(),l:0};scene.add(m);pool.push(m)}
function burst(p,n,col,spd,sz){for(let i=0;i<n;i++){const m=pool[pIdx=(pIdx+1)%pool.length];m.visible=true;m.position.copy(p);m.material.color.setHex(col);m.scale.setScalar(sz||1);m.userData.v.set(rnd(-1,1),rnd(0,1.2),rnd(-1,1)).multiplyScalar(spd);m.userData.l=rnd(.3,.7)}}
const tracers=[],trM=new THREE.LineBasicMaterial({color:0xffe9a0,transparent:true,opacity:.8});
const bolts=[],bg=new THREE.SphereGeometry(.14,8,8),bm=new THREE.MeshBasicMaterial({color:0xff5522});

/* ---------- player ---------- */
const P={x:0,y:0,z:8,vx:0,vz:0,vy:0,yaw:0,pitch:0,hp:100,ground:true,bob:0};
const keys={};let lastStep=0,ambT=3,firing=false,aiming=false,locked=false,interact=false,msgT=0,hmT=0,hudT=0;
const el={};['cr','bl','bb','bn','bh','bp','wv','sc','en','tm','hpf','hpt','am','rs','wn','msg','pr','vig','hm','xh'].forEach(k=>el[k]=$(k));
function say(t,s){el.msg.textContent=t;msgT=s}
function hurt(d){if(S.mode==='training'||S.mode==='free')return;P.hp-=d;el.vig.style.opacity=1;SFX.hurt();if(P.hp<=0&&S.state==='playing'){P.hp=0;finish(false)}}

/* ---------- enemies ---------- */
const TYPES={grunt:{hp:60,sp:3.2,dmg:8,col:0x3a7bd5,s:1,rate:1.4,ranged:1,keep:10,detect:50,pts:100},
 runner:{hp:35,sp:6,dmg:10,col:0xe6a21a,s:.85,rate:.8,ranged:0,keep:1.2,detect:60,pts:150},
 tank:{hp:220,sp:1.9,dmg:16,col:0xc0392b,s:1.4,rate:2,ranged:1,keep:14,detect:60,pts:400},target:{hp:30,sp:0,dmg:0,col:0xff4444,s:1,rate:99,ranged:0,keep:999,detect:0,pts:50}};
const enemies=[];let queue=[],spawnT=0;const YAX=new THREE.Vector3(0,1,0),BG=new THREE.PlaneGeometry(1,.09),BM=new THREE.MeshBasicMaterial({color:0x33ff66,transparent:true,depthWrite:false}),BB=new THREE.MeshBasicMaterial({color:0x111111,transparent:true,opacity:.8,depthWrite:false});
function posBar(e){if(!e.bar||e.boss)return;const s=e.T.s,p=e.g.position,w=1.1*s,r=Math.max(.001,e.hp/e.maxhp);for(const b of[e.bar,e.bar2]){b.position.set(p.x,p.y+2.3*s+.3,p.z);b.quaternion.copy(camera.quaternion)}e.bar.scale.x=r*w;e.bar2.scale.x=w+.06}
function part(g,w,h,d,mat,x,y,z){const m=new THREE.Mesh(gBox,mat);m.scale.set(w,h,d);m.position.set(x,y,z);m.castShadow=true;g.add(m);return m}
function spawnEnemy(type){const T0=TYPES[type],LV=S.mode==='campaign'&&S.L&&type!=='boss'?S.L:null,T=LV?Object.assign({},T0,{sp:T0.sp*LV.spm,dmg:T0.dmg*LV.dmm,rate:T0.rate/LV.rm,hm:LV.hpm,smart:LV.n>30}):T0,s=T.s,g=new THREE.Group();
 const mat=new THREE.MeshStandardMaterial({color:T.col,metalness:.5,roughness:.45}),dark=new THREE.MeshStandardMaterial({color:0x222831,metalness:.7,roughness:.5}),eye=new THREE.MeshBasicMaterial({color:0xff2244});
 const e={g,T,type,hp:T.hp*(S.diff>1?1.3:S.diff<1?.8:1)*(T.hm||1),cd:1+Math.random(),t:Math.random()*9,alert:false,los:false,losT:0,wp:null,str:Math.random()<.5?1:-1,fl:0,mat};
 e.body=part(g,.8*s,.9*s,.5*s,mat,0,1.15*s,0);e.head=part(g,.5*s,.4*s,.45*s,dark,0,1.85*s,0);e.head.userData.head=true;part(g,.36*s,.1*s,.05*s,eye,0,1.87*s,.23*s);
 part(g,.18*s,.7*s,.18*s,dark,-.55*s,1.2*s,0);part(g,.18*s,.7*s,.18*s,dark,.55*s,1.2*s,0);
 e.lL=part(g,.25*s,.7*s,.25*s,dark,-.22*s,.35*s,0);e.lR=part(g,.25*s,.7*s,.25*s,dark,.22*s,.35*s,0);
 e.parts=g.children.slice();e.parts.forEach(m=>m.userData.enemy=e);
 if(type!=='boss'){e.maxhp=e.hp;e.bar=new THREE.Mesh(BG,BM);e.bar2=new THREE.Mesh(BG,BB);e.bar.renderOrder=3;e.bar2.renderOrder=2;scene.add(e.bar,e.bar2)}
 let p,tries=0;do{p=randPoint();tries++}while(tries<30&&Math.hypot(p.x-P.x,p.z-P.z)<(type==='target'?10:35));
 g.position.set(p.x,0,p.z);scene.add(g);enemies.push(e);posBar(e);return e}
function hasLOS(e){const a=new THREE.Vector3(e.g.position.x,1.6*e.T.s,e.g.position.z),b=new THREE.Vector3(P.x,P.y+1.5,P.z),d=b.clone().sub(a),L=d.length();
 const rc=new THREE.Raycaster(a,d.normalize(),0,L);return rc.intersectObjects(solid,false).length===0}
function updEnemy(e,dt){const T=e.T,pos=e.g.position,dx=P.x-pos.x,dz=P.z-pos.z,d=Math.hypot(dx,dz)||.01;e.t+=dt;e.cd-=dt;e.losT-=dt;posBar(e);
 if(e.losT<=0){e.losT=.3;e.los=hasLOS(e);if(e.los&&d<T.detect)e.alert=true}
 let mx=0,mz=0,face=null;
 if(e.alert){face=Math.atan2(dx,dz);const nx=dx/d,nz=dz/d,f=d>T.keep?1:d<T.keep*.6?-.5:0,sd=T.ranged?.6:.2;mx=nx*f-nz*e.str*sd;mz=nz*f+nx*e.str*sd}
 else{if(!e.wp||Math.hypot(e.wp.x-pos.x,e.wp.z-pos.z)<2)e.wp=randPoint();mx=e.wp.x-pos.x;mz=e.wp.z-pos.z;face=Math.atan2(mx,mz)}
 const l=Math.hypot(mx,mz);let moving=false;
 if(l>.01){const k=T.sp*(e.alert?1:.5)*dt/l;moving=moveEnt(pos,mx*k,mz*k,.5*T.s,0);if(!moving){e.str*=-1;if(!e.alert)e.wp=null}}
 if(face!==null){let df=face-e.g.rotation.y;df=Math.atan2(Math.sin(df),Math.cos(df));e.g.rotation.y+=df*Math.min(1,dt*8)}
 const sw=moving?Math.sin(e.t*T.sp*2.2)*.3*T.s:0;e.lL.position.z=sw;e.lR.position.z=-sw;
 if(e.fl>0){e.fl-=dt;e.mat.emissive.setHex(e.fl>0?0x777777:0)}
 if(e.boss)bossAI(e,dt,d);if(e.alert&&e.cd<=0&&S.mode!=='training'){if(T.ranged){if(e.los&&d<38){shootBolt(e);e.cd=T.rate*rnd(.8,1.4)}}else if(d<1.8&&Math.abs(P.y-pos.y)<1.5){hurt(T.dmg*S.diff);e.cd=T.rate}}}
function shootBolt(e,o){const m=new THREE.Mesh(bg,bm);m.position.set(e.g.position.x,1.4*e.T.s,e.g.position.z);
 const t=new THREE.Vector3(P.x+rnd(-.6,.6)+(e.T.smart?P.vx*.5:0),P.y+1.2+rnd(-.3,.3),P.z+rnd(-.6,.6)+(e.T.smart?P.vz*.5:0));m.userData={v:t.sub(m.position).normalize().applyAxisAngle(YAX,o||0).multiplyScalar(24),l:3,d:e.T.dmg*S.diff};scene.add(m);bolts.push(m);SFX.bolt()}
function damageEnemy(e,d,head){if(e.boss&&e.boss.shield>0)d*=.15;e.hp-=d*(head?2:1);if(e.T.sp)e.alert=true;e.fl=.08;hmT=.15;el.hm.style.color=e.hp<=0?'#f33':'#fff';SFX.hit(head);
 if(e.hp<=0){S.score+=e.T.pts+(head?50:0);S.kills++;burst(new THREE.Vector3(e.g.position.x,1.2*e.T.s,e.g.position.z),24,e.T.col,6,1.6);SFX.kill();scene.remove(e.g);if(e.bar)scene.remove(e.bar,e.bar2);if(e.boss){say('BOSS DEFEATED!',3);for(let i=0;i<5;i++)burst(new THREE.Vector3(e.g.position.x+rnd(-2,2),rnd(.5,3),e.g.position.z+rnd(-2,2)),20,e.T.col,9,2)}enemies.splice(enemies.indexOf(e),1)}}

const BN=['Shadow Titan','Iron Destroyer','Cyber Beast','Dark Commander','Nuclear Guardian','Phantom King','Storm Monster','Steel Colossus','Inferno Beast','Frost Warden','Venom Queen','Gravity Golem','Chrome Reaper','Magma Behemoth','Void Stalker','Thunder Warlord','Rust Emperor','Crimson Hydra','Glacier Tyrant','Plasma Wraith','Obsidian Knight','Sand Leviathan','Neon Assassin','Bone Crusher','Eclipse Dragon','Toxic Overmind','Quantum Specter','Omega Sentinel','Blood Moon Hunter','Cosmic Juggernaut','Abyss Devourer','Solar Tyrant','Doom Architect','The Final Overlord'];
const RK=['DANGEROUS','ULTRA DANGEROUS','RARE DANGEROUS','EXTREME DANGEROUS','NIGHTMARE','LEGENDARY','MYTHICAL','APOCALYPSE','ULTIMATE','FINAL LEGENDARY'],AB=['volley','charge','summon','slam','teleport'];
function bossDef(i){const f=i===33,rank=f?9:i<4?i:Math.min(8,4+((i-4)/6|0)),ab=[AB[i%5],AB[(i*2+1)%5],AB[(i*3+2)%5],AB[(i+3)%5]].filter((a,k,r)=>r.indexOf(a)===k);
 return{idx:i,name:BN[i],rank,rk:RK[rank],hue:(i*47)%360,s:1.9+((i*5)%7)*.18+(f?1.2:0),hp:900+i*260+(f?6000:0),sp:Math.min(4.6,2.4+i*.06+(i<4?i*.2:0)),dmg:10+i*.7,var:i%4,ex:(i>>2)%3,ab:f?AB.slice():ab,ph:f?4:3}}
function levelDef(n){const boss=n%3===0||n===100,L={n,boss,idx:n===100?33:n/3-1,hpm:1+n*.035,dmm:1+n*.012,spm:1+n*.004,rm:1+n*.01,count:Math.min(28,4+(n*.3|0)),types:['grunt'],obj:'kill',time:0};
 if(n>=4)L.types.push('runner');if(n>=10)L.types.push('tank');
 if(!boss){if(n%7===0||n%11===5){L.obj='survive';L.time=30+Math.min(60,n*.6|0)}else if(n%5===2){L.obj='timed';L.time=60+L.count*6}}return L}
function spawnBoss(i){const d=bossDef(i),col=new THREE.Color().setHSL(d.hue/360,.7,.45);
 TYPES.boss={hp:d.hp,sp:d.sp,dmg:d.dmg,col:col.getHex(),s:d.s,rate:Math.max(.5,1.6-i*.03),ranged:1,keep:14,detect:300,pts:1000+i*100};
 const e=spawnEnemy('boss'),g=e.g,s=d.s,em=new THREE.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:.8});
 part(g,.3*s,.3*s,.1*s,em,0,1.2*s,.26*s);
 if(d.var===0){part(g,.12*s,.5*s,.12*s,em,-.2*s,2.2*s,0);part(g,.12*s,.5*s,.12*s,em,.2*s,2.2*s,0)}
 if(d.var===1){part(g,.5*s,.3*s,.6*s,em,-.6*s,1.75*s,0);part(g,.5*s,.3*s,.6*s,em,.6*s,1.75*s,0)}
 if(d.var===2){part(g,.7*s,.1*s,.7*s,em,0,2.15*s,0);part(g,.1*s,.3*s,.1*s,em,0,2.3*s,0)}
 if(d.var===3)part(g,.3*s,.3*s,.9*s,em,0,1.9*s,-.3*s);
 if(d.ex===1){part(g,.18*s,.7*s,.18*s,em,-.95*s,1.2*s,0);part(g,.18*s,.7*s,.18*s,em,.95*s,1.2*s,0)}
 if(d.ex===2)part(g,.05*s,1*s,.05*s,em,.3*s,2.5*s,-.1*s);
 e.parts=g.children.slice();e.parts.forEach(m=>m.userData.enemy=e);
 e.boss={d,phase:0,abT:3,chg:0,slam:0,cx:0,cz:0,chit:true};e.maxhp=e.hp;e.alert=true;
 return e}
function bossAI(e,dt,d){const B=e.boss,df=B.d,pos=e.g.position,hp=e.hp/e.maxhp,ph=df.ph===4?(hp<.25?3:hp<.5?2:hp<.75?1:0):(hp<.33?2:hp<.66?1:0);
 if(ph>B.phase){B.phase=ph;say('PHASE '+(ph+1)+'!',2);burst(new THREE.Vector3(pos.x,2,pos.z),40,0xffffff,8,1.5);e.T.rate*=.8;e.T.sp*=1.15;SFX.wave()}
 if(B.shield>0){B.shield-=dt;if(B.shield<=0&&e.sh)e.sh.visible=false}
 if(!B.rage&&hp<.25){B.rage=true;e.T.sp*=1.4;e.T.rate*=.6;e.mat.color.setHex(0xff2200);say('RAGE MODE!',2);tone(100,400,.6,'sawtooth',.5);burst(new THREE.Vector3(pos.x,2,pos.z),30,0xff3300,8,1.5)}
 if(df.var>=2)pos.y=.4+Math.sin(e.t*2.2)*.25;
 if(B.slam>0){B.slam-=dt;e.mat.emissive.setHex(Math.floor(B.slam*10)%2?0xff3300:0);if(B.slam<=0){e.mat.emissive.setHex(0);if(d<10&&P.y<.8)hurt(df.dmg*1.6*S.diff);for(let i=0;i<24;i++){const a=i/24*6.283;burst(new THREE.Vector3(pos.x+Math.cos(a)*5,.3,pos.z+Math.sin(a)*5),1,0xff8844,3)}SFX.kill()}}
 if(B.chg>0){B.chg-=dt;moveEnt(pos,B.cx*dt,B.cz*dt,e.T.s*.6,0);if(d<2.6&&!B.chit){B.chit=true;hurt(df.dmg*1.4*S.diff)}}
 if((B.abT-=dt)<=0){const act=df.ab.slice(0,Math.min(df.ab.length,2+ph));let a=act[Math.random()*act.length|0];if(ph>=1&&df.idx>=1&&Math.random()<.22)a='shield';B.abT=Math.max(1.6,4.5-df.idx*.05-ph*.7);
  if(a==='volley'){tone(500,150,.25,'sawtooth',.3);const n=3+Math.min(6,df.idx/5|0)+ph;for(let i=0;i<n;i++)shootBolt(e,(i-(n-1)/2)*.16)}
  else if(a==='charge'){tone(120,300,.4,'square',.4);B.cx=(P.x-pos.x)/d*20;B.cz=(P.z-pos.z)/d*20;B.chg=.7;B.chit=false}
  else if(a==='summon'){tone(200,500,.3,'triangle',.4);for(let i=0;i<2+ph;i++){const m=spawnEnemy(i%2?'runner':'grunt');m.g.position.set(pos.x+rnd(-4,4),0,pos.z+rnd(-4,4));m.alert=true}say('REINFORCEMENTS!',1.5)}
  else if(a==='slam'){B.slam=.9;tone(80,40,.9,'sine',.5)}
  else if(a==='shield'){B.shield=3+Math.min(3,df.idx/8);if(!e.sh){e.sh=new THREE.Mesh(new THREE.SphereGeometry(1,16,12),new THREE.MeshBasicMaterial({color:0x66ccff,transparent:true,opacity:.28,depthWrite:false}));e.g.add(e.sh)}e.sh.scale.setScalar(df.s*1.5);e.sh.position.y=1.2*df.s;e.sh.visible=true;say('ENERGY SHIELD!',1.2);tone(300,900,.4,'sine',.4)}
  else{tone(900,200,.2,'sine',.3);burst(new THREE.Vector3(pos.x,1.5,pos.z),20,0xaa44ff,6,1.2);pos.x=clamp(P.x+rnd(-18,18),-90,90);pos.z=clamp(P.z+rnd(-18,18),-90,90);if(hit(pos.x,pos.z,1.5,0)){pos.x=0;pos.z=-30}}}
}
function setupLevel(n){const L=levelDef(n);S.L=L;S.intro=0;S.vt=0;S.bossE=null;queue=[];S.left=L.time;spawnT=1;
 for(let i=0;i<(L.boss?Math.min(8,2+(n/10|0)):L.count);i++)queue.push(L.types[(i*7+n)%L.types.length]);
 if(L.boss){const e=spawnBoss(L.idx);S.bossE=e;S.intro=3.5;say(e.boss.d.name.toUpperCase()+'  -  '+e.boss.d.rk+' BOSS',3.4);SFX.wave()}else say('LEVEL '+n+(L.obj==='kill'?'':'  -  '+L.obj.toUpperCase()),2.5)}
function campTick(dt){const L=S.L;
 if(S.intro>0){S.intro-=dt;const b=S.bossE.g.position,df=Math.atan2(-(b.x-P.x),-(b.z-P.z))-P.yaw;P.yaw+=Math.atan2(Math.sin(df),Math.cos(df))*Math.min(1,dt*3);P.pitch*=.95;return}
 if(L.boss){if(!enemies.includes(S.bossE)){if(S.vt===0){S.vt=2.2;clearEnemies()}S.vt-=dt;if(S.vt<=0)finish(true)}return}
 const alive=enemies.length+queue.length;
 if(L.obj==='survive'){S.left-=dt;if(queue.length<2&&enemies.length<10)queue.push(L.types[Math.random()*L.types.length|0]);if(S.left<=0){clearEnemies();finish(true)}}
 else if(L.obj==='timed'){S.left-=dt;if(alive===0)finish(true);else if(S.left<=0)finish(false)}
 else if(alive===0)finish(true)}
const campLabel=()=>{const L=S.L,o=L.obj==='survive'?'SURVIVE '+Math.ceil(Math.max(0,S.left))+'s':L.obj==='timed'?'ELIMINATE ALL  '+Math.ceil(Math.max(0,S.left))+'s':'ELIMINATE ALL';return'LEVEL '+S.lvl+(L.boss?'  BOSS':'')+'  |  '+o};
function bossHud(){el.cr.textContent='CREDITS '+PR.credits;const b=S.mode==='campaign'&&S.bossE&&enemies.includes(S.bossE)?S.bossE:null;el.bb.style.display=b?'block':'none';if(b){const p=Math.max(0,b.hp/b.maxhp),d=b.boss.d;el.bn.textContent='BOSS: '+d.name.toUpperCase()+'  -  '+d.rk+' BOSS';el.bh.style.width=p*100+'%';el.bl.style.width=p*100+'%';el.bp.textContent='HP: '+Math.ceil(b.hp)+' / '+Math.ceil(b.maxhp)+'  ('+Math.ceil(p*100)+'%)   |   PHASE '+(b.boss.phase+1)+' / '+d.ph}}
function levelRewards(){const n=S.lvl,L=S.L,b=L.boss;let t='';if(!PR.done.includes(n))PR.done.push(n);
 const c=b?500+n*20:100+n*8;PR.credits+=c;PR.xp+=b?300+n*10:50+n*3;t+='\nLevel reward: +'+c+' credits and XP';
 const wid=b?(L.idx*3+7)%100:n%5===0?(n*7+3)%100:-1;if(wid>=0&&!PR.owned.includes(wid)){PR.owned.push(wid);t+='\nWEAPON UNLOCKED: '+WEAPONS[wid].name+' ('+RN[WEAPONS[wid].rarity]+')'}
 if(b){const d=bossDef(L.idx);if(!PR.trophies.includes(d.name)){PR.trophies.push(d.name);t+='\nBOSS TROPHY: '+d.name+' ('+PR.trophies.length+'/34)'}}return t}
/* ---------- waves / pickups ---------- */
function composeWave(n){if(S.mode==='training')return Array(6).fill('grunt');const q=[],c=3+n*2;for(let i=0;i<c;i++){let t='grunt';if(n>=2&&i%3==1)t='runner';if(n>=3&&i%5==4)t='tank';q.push(t)}if(n==5)q.push('tank','tank');return q}
function startWave(n){S.wave=n;queue=composeWave(n);spawnT=1;say('WAVE '+n,2.5);SFX.wave()}
const pk=[];[[10,10,'h'],[-10,-10,'a'],[50,-5,'a'],[-50,6,'h'],[5,-50,'h'],[-5,50,'a'],[28,0,'a'],[-28,0,'h']].forEach(([x,z,t])=>{
 const m=new THREE.Mesh(gBox,new THREE.MeshStandardMaterial({color:t=='h'?0x22dd66:0xffcc22,emissive:t=='h'?0x108030:0x886600}));m.scale.setScalar(.7);m.position.set(x,.8,z);scene.add(m);pk.push({m,t,r:0})});

/* ---------- shooting ---------- */
const rc=new THREE.Raycaster();rc.far=150;
function shoot(){const w=W[cur],o=camera.position.clone(),mp=new THREE.Vector3(),d=new THREE.Vector3();w.ammo--;cd=w.rate;kick=w.kick;flashT=.05;SFX.shot(w);
 camera.updateMatrixWorld(true);mzl.getWorldPosition(mp);
 const sp=w.sp*(aiming?.35:1)*(Math.hypot(P.vx,P.vz)>1.5?1.6:1)*(P.ground?1:2),tg=[];enemies.forEach(e=>tg.push(...e.parts));tg.push(...shootables);
 for(let i=0;i<w.pel;i++){d.set(rnd(-sp,sp),rnd(-sp,sp),-1).applyQuaternion(camera.quaternion).normalize();rc.set(o,d);const h=rc.intersectObjects(tg,false)[0];
  const end=h?h.point:o.clone().addScaledVector(d,80);
  if(h){const e=h.object.userData.enemy;if(e){damageEnemy(e,w.dmg*(w.pel>1?clamp(1-h.distance/45,.25,1):1),h.object.userData.head);burst(h.point,4,0x66ccff,4)}else burst(h.point,5,0xffcc55,3)}
  const ln=new THREE.Line(new THREE.BufferGeometry().setFromPoints([mp,end]),trM);scene.add(ln);tracers.push({ln,l:.06})}
 if(w.ammo<=0)reload()}
function reload(){const w=W[cur];if(S.inf)w.reserve=w.res;if(reloadT>0||w.ammo>=w.mag||w.reserve<=0)return;reloadT=w.rl;SFX.reload()}
function switchW(i){if(i===cur||S.state!=='playing')return;cur=i;reloadT=0;swapT=.3;buildGun(i);SFX.click()}

const fmt=t=>(t/60|0)+':'+String(t%60|0).padStart(2,'0');
function modeTick(dt){const m=S.mode;S.time+=dt;if(m==='campaign')return campTick(dt);if(m==='free')return;
 if(m==='target'){S.left-=dt;while(enemies.length<8)spawnEnemy('target');if(S.left<=0)finish(true);return}
 if(enemies.length+queue.length===0&&!S.between){if(S.wave>=S.total)finish(true);else{S.between=true;S.next=6;P.hp=Math.min(100,P.hp+25);W.forEach(x=>x.reserve=Math.min(x.res*2,x.reserve+x.mag));say('WAVE CLEARED  +25 HP  AMMO RESUPPLIED',3)}}
 if(S.between&&(S.next-=dt)<=0){S.between=false;startWave(S.wave+1)}}
/* ---------- main update ---------- */
function update(dt){const w=W[cur];
 let ix=(keys.KeyD?1:0)-(keys.KeyA?1:0),iz=(keys.KeyS?1:0)-(keys.KeyW?1:0);const l=Math.hypot(ix,iz);if(l){ix/=l;iz/=l}
 const spr=(keys.ShiftLeft||keys.ShiftRight)&&iz<0&&!aiming,sp=spr?10:aiming?3.2:6,sy=Math.sin(P.yaw),cy=Math.cos(P.yaw);
 const tx=(cy*ix+sy*iz)*sp,tz=(-sy*ix+cy*iz)*sp,k=Math.min(1,dt*(P.ground?12:3));P.vx+=(tx-P.vx)*k;P.vz+=(tz-P.vz)*k;
 moveEnt(P,P.vx*dt,P.vz*dt,.4,P.y);
 P.vy-=25*dt;if(keys.Space&&P.ground){P.vy=8.2;P.ground=false;tone(250,500,.15,'sine',.2)}P.y+=P.vy*dt;const gh=groundAt(P.x,P.z);
 if(P.y<=gh){P.y=gh;P.vy=0;P.ground=true}else if(P.y>gh+.02)P.ground=false;
 const spd=Math.hypot(P.vx,P.vz);if(P.ground&&spd>.5)P.bob+=dt*spd*1.3;const st=Math.floor(P.bob/Math.PI);if(st!==lastStep){lastStep=st;if(P.ground&&spd>1)noise(.05,spr?700:450,.18)}if((ambT-=dt)<=0){ambT=rnd(3,7);if(S.tod==='night')tone(rnd(4200,4600),rnd(4200,4600),.1,'square',.015);else tone(rnd(1800,2600),rnd(2800,3600),.12,'sine',.05)}
 camera.position.set(P.x,P.y+1.7+Math.sin(P.bob)*.035*Math.min(1,spd/6),P.z);camera.rotation.set(P.pitch,P.yaw,0);
 camera.fov+=((aiming?w.fov:spr?82:75)-camera.fov)*Math.min(1,dt*10);camera.updateProjectionMatrix();
 // weapon
 cd-=dt;if(swapT>0)swapT-=dt;
 if(reloadT>0){reloadT-=dt;if(reloadT<=0){const t=Math.min(w.mag-w.ammo,w.reserve);w.ammo+=t;w.reserve-=t;reloadT=0}}
 const want=w.auto?firing:justPressed;justPressed=false;
 if(want&&cd<=0&&reloadT<=0&&swapT<=0){if(w.ammo>0)shoot();else{if(w.reserve>0)reload();else{SFX.click();cd=.3}}}
 ab=clamp(ab+(aiming?1:-1)*dt*8,0,1);kick*=Math.pow(.002,dt);
 const rp=reloadT>0?Math.sin((1-reloadT/w.rl)*Math.PI):0;
 gunG.position.set(.2*(1-ab)+Math.sin(P.bob*.5)*.006,-.2+.06*ab-rp*.12-swapT*.8+Math.abs(Math.sin(P.bob))*.008,-.25+kick*3);
 gunG.rotation.set(kick*5-rp*.9,0,rp*.3);
 flash.visible=flashT>0;if(flashT>0){flashT-=dt;flash.rotation.z=Math.random()*6;flash.scale.setScalar(rnd(.6,1.2))}
 // world
 sun.position.set(P.x+60,90,P.z+35);sun.target.position.set(P.x,0,P.z);
 let near=null;pk.forEach(p=>{if(p.r>0){p.r-=dt;p.m.visible=p.r<=0}if(p.m.visible){p.m.rotation.y+=dt*2;p.m.position.y=.8+Math.sin(performance.now()/300)*.1;if(Math.hypot(P.x-p.m.position.x,P.z-p.m.position.z)<2.5)near=p}});
 el.pr.textContent=near?(near.t=='h'?(P.hp<100?'[E] Repair Kit':'Health full'):'[E] Ammo Crate'):'';
 if(interact&&near){if(near.t=='h'){if(P.hp<100){P.hp=Math.min(100,P.hp+40);near.m.visible=false;near.r=25;SFX.pick()}}else{W.forEach(x=>x.reserve=Math.min(x.res*2,x.reserve+x.mag*2));near.m.visible=false;near.r=25;SFX.pick()}}interact=false;
 // enemies / bolts
 if(queue.length&&(spawnT-=dt)<=0){spawnEnemy(queue.shift());spawnT=.7}
 if(!(S.intro>0))for(let i=enemies.length-1;i>=0;i--)if(enemies[i])updEnemy(enemies[i],dt);
 for(let i=bolts.length-1;i>=0;i--){const b=bolts[i],u=b.userData;b.position.addScaledVector(u.v,dt);u.l-=dt;let rm=u.l<=0||b.position.y<0||hit(b.position.x,b.position.z,.1,b.position.y);
  if(!rm&&Math.hypot(b.position.x-P.x,b.position.z-P.z)<.6&&b.position.y>P.y&&b.position.y<P.y+1.9){hurt(u.d);rm=true}
  if(rm){scene.remove(b);bolts.splice(i,1)}}
 if(S.state==='playing')modeTick(dt);
 // fx
 pool.forEach(m=>{if(m.visible){const u=m.userData;u.l-=dt;u.v.y-=12*dt;m.position.addScaledVector(u.v,dt);if(u.l<=0)m.visible=false}});
 for(let i=tracers.length-1;i>=0;i--){const t=tracers[i];if((t.l-=dt)<=0){scene.remove(t.ln);t.ln.geometry.dispose();tracers.splice(i,1)}}
 // hud
 if(msgT>0&&(msgT-=dt)<=0)el.msg.textContent='';
 el.vig.style.opacity=Math.max(0,parseFloat(el.vig.style.opacity||0)-dt*1.5);
 if(hmT>0){hmT-=dt;el.hm.style.opacity=hmT>0?1:0}
 el.xh.style.transform='scale('+(1+(spd>1.5?.5:0)+(P.ground?0:.6)-(aiming?.4:0))+')';
 if((hudT-=dt)<=0){hudT=.1;updHUD()}}
function updHUD(){const w=W[cur];el.wv.textContent={training:'TRAINING',free:'FREE EXPLORATION',target:'TARGET PRACTICE',survival:'SURVIVAL  WAVE '+S.wave,waves:'WAVE '+S.wave+' / '+S.total,campaign:S.L?campLabel():''}[S.mode];el.tm.textContent=S.mode==='target'?'TIME '+Math.max(0,Math.ceil(S.left)):fmt(S.time);el.sc.textContent='SCORE '+S.score;el.en.textContent='ENEMIES '+(enemies.length+queue.length);
 el.hpf.style.width=P.hp+'%';el.hpf.style.background=P.hp<30?'#f33':'#3f8';el.hpt.textContent=Math.ceil(P.hp);
 el.am.textContent=reloadT>0?'--':w.ammo;el.rs.textContent='/ '+w.reserve;el.wn.textContent=(cur+1)+'  '+w.n+(reloadT>0?'  RELOADING':'');bossHud();drawMap()}

const mg=$('mm').getContext('2d');
function drawMap(){mg.clearRect(0,0,160,160);const s=.8,c=80;mg.fillStyle='#2a2d33';mg.fillRect(c-5,0,10,160);mg.fillRect(0,c-5,160,10);mg.fillStyle='#8a929c';
 colliders.forEach(k=>{if(Math.abs(k.x0+k.x1)<190&&Math.abs(k.z0+k.z1)<190&&(k.x1-k.x0>1.5||k.z1-k.z0>1.5))mg.fillRect(c+k.x0*s,c+k.z0*s,(k.x1-k.x0)*s,(k.z1-k.z0)*s)});
 pk.forEach(p=>{if(p.m.visible){mg.fillStyle=p.t=='h'?'#2e6':'#fc2';mg.fillRect(c+p.m.position.x*s-2,c+p.m.position.z*s-2,4,4)}});
 mg.fillStyle='#f33';enemies.forEach(e=>mg.fillRect(c+e.g.position.x*s-2,c+e.g.position.z*s-2,4,4));
 const px=c+P.x*s,pz=c+P.z*s;mg.strokeStyle='#4df';mg.lineWidth=2;mg.beginPath();mg.moveTo(px,pz);mg.lineTo(px-Math.sin(P.yaw)*10,pz-Math.cos(P.yaw)*10);mg.stroke();mg.fillStyle='#4df';mg.beginPath();mg.arc(px,pz,3.5,0,7);mg.fill()}
/* ---------- game flow / UI ---------- */
const show=id=>document.querySelectorAll('.scr').forEach(s=>s.classList.toggle('on',s.id===id));
function clearEnemies(){enemies.forEach(e=>{scene.remove(e.g);if(e.bar)scene.remove(e.bar,e.bar2)});enemies.length=0;queue=[];bolts.forEach(b=>scene.remove(b));bolts.length=0}
function resetGame(){clearEnemies();Object.assign(P,{x:0,y:0,z:8,vx:0,vz:0,vy:0,yaw:0,pitch:0,hp:100,ground:true});loadWeapons();cur=0;reloadT=0;buildGun(0);
 pk.forEach(p=>{p.r=0;p.m.visible=true});Object.assign(S,{score:0,kills:0,between:false,time:0,left:60,wave:0,total:S.mode==='training'?1:S.mode==='survival'?Infinity:5,inf:['training','free','target'].includes(S.mode)});if(['training','waves','survival'].includes(S.mode))startWave(1);if(S.mode==='campaign')setupLevel(S.lvl)}
function startGame(m){if(m)S.mode=m;initAudio();resetGame();S.state='playing';show(null);$('hud').classList.add('on');renderer.domElement.requestPointerLock()}
function pause(){if(S.state!=='playing')return;S.state='paused';firing=aiming=false;show('pauseMenu')}
function resume(){S.state='playing';show(null);renderer.domElement.requestPointerLock()}
function toMenu(){updProf();S.state='menu';clearEnemies();$('hud').classList.remove('on');show('mainMenu')}
function finish(win){S.state='end';const cr=Math.round(S.score/4)+(win&&S.mode!=='free'&&S.mode!=='campaign'?150:0);PR.credits+=cr;PR.xp+=Math.round(S.score/3)+S.kills*5;PR.matches++;const ex=S.mode==='campaign'&&win?levelRewards():'';saveProf();firing=aiming=false;document.exitPointerLock();$('endT').textContent=S.mode==='campaign'?(win?'LEVEL '+S.lvl+' COMPLETE!':'LEVEL '+S.lvl+' FAILED'):win?(S.mode==='target'?'TIME UP!':'VICTORY!'):'GAME OVER';$('endT').style.color=win?'#4f8':'#f44';
 $('endS').textContent='Score '+S.score+'  |  Kills '+S.kills+'  |  Time '+fmt(S.time)+'  |  +'+cr+' credits'+ex;$('bNext').style.display=S.mode==='campaign'&&win&&S.lvl<100?'':'none';$('bLvls').style.display=S.mode==='campaign'?'':'none';$('bAgain').textContent=S.mode==='campaign'?(win?'REPLAY LEVEL':'RETRY LEVEL'):'PLAY AGAIN';updProf();show('endMenu')}
const openSet=from=>{S.prev=from;show('settings')};
$('bStart').onclick=()=>show('modeMenu');$('bRst').onclick=()=>startGame();$('bAgain').onclick=()=>startGame();$('bRes').onclick=resume;
$('bSet').onclick=()=>openSet('mainMenu');$('bSet2').onclick=()=>openSet('pauseMenu');$('bBack').onclick=()=>show(S.prev);
$('bMenu').onclick=toMenu;$('bMenu2').onclick=toMenu;
updProf();$('bWpn').onclick=()=>{show('wpnMenu');wMenu()};$('bWBack').onclick=()=>{updProf();show('mainMenu')};$('sT').value=S.tod;$('sT').onchange=e=>{S.tod=e.target.value;applyTime();saveSet()};document.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>b.dataset.m==='campaign'?(lvGrp=Math.floor((nextLevel()-1)/10),lvMenu(),show('lvMenu')):startGame(b.dataset.m));$('wSearch').oninput=()=>wMenu();$('bLvBack').onclick=()=>show('modeMenu');$('bNext').onclick=()=>startLevel(S.lvl+1);$('bLvls').onclick=()=>{lvGrp=Math.floor((S.lvl-1)/10);lvMenu();show('lvMenu')};$('bMBack').onclick=()=>show('mainMenu');document.addEventListener('click',e=>{initAudio();if(e.target.tagName==='BUTTON')tone(600,900,.06,'sine',.25)});$('sQ').value=S.quality;$('sD').value=S.diff;$('sS').value=S.sens;$('sV').value=S.vol;
$('sQ').onchange=e=>{S.quality=e.target.value;applyQuality();saveSet()};$('sD').onchange=e=>{S.diff=+e.target.value;saveSet()};
$('sS').oninput=e=>{S.sens=+e.target.value;saveSet()};$('sV').oninput=e=>{S.vol=+e.target.value;saveSet()};

/* ---------- input (keyboard + mouse tracked independently) ---------- */
document.addEventListener('keydown',e=>{keys[e.code]=true;if(['Space','ShiftLeft','Tab'].includes(e.code))e.preventDefault();if(S.state!=='playing'||e.repeat)return;
 if(e.code==='KeyR')reload();else if(e.code==='KeyE')interact=true;else if(/^(Digit|Numpad)[123]$/.test(e.code))switchW(+e.code.slice(-1)-1)});
document.addEventListener('keyup',e=>{keys[e.code]=false});
document.addEventListener('mousemove',e=>{if(!locked||S.state!=='playing')return;const mx=e.movementX,my=e.movementY;if(Math.abs(mx)>250||Math.abs(my)>250)return;
 const k=.0022*S.sens*(aiming?.55:1);P.yaw-=mx*k;P.pitch=clamp(P.pitch-my*k,-1.5,1.5)});
document.addEventListener('mousedown',e=>{if(!locked||S.state!=='playing')return;if(e.button===0){firing=true;justPressed=true}if(e.button===2)aiming=true});
document.addEventListener('mouseup',e=>{if(e.button===0)firing=false;if(e.button===2)aiming=false});
document.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('pointerlockchange',()=>{locked=document.pointerLockElement===renderer.domElement;if(!locked){firing=aiming=false;pause()}});
document.addEventListener('pointerlockerror',pause);
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;pause()});
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});

/* ---------- loop ---------- */
function applyTime(){const n=S.tod==='night';sky.material.color.setHex(n?0x1a2440:0xffffff);sunDisc.visible=!n;sun.intensity=n?.15:1.1;sun.color.setHex(n?0x7090ff:0xfff1d0);hemi.intensity=n?.22:.65;scene.fog.color.setHex(n?0x0a1020:0xbcd8f0);torch.intensity=n?1.2:0}
const clock=new THREE.Clock();let tm=0;applyTime();applyQuality();
(function loop(){requestAnimationFrame(loop);const dt=Math.min(clock.getDelta(),.05);tm+=dt;
 if(S.state==='playing')update(dt);
 else if(S.state!=='paused'){camera.position.set(Math.sin(tm*.1)*85,28,Math.cos(tm*.1)*85);camera.lookAt(0,3,0);sun.position.set(60,90,35);sun.target.position.set(0,0,0);
  pool.forEach(m=>m.visible=false)}
 gunG.visible=S.state==='playing'||S.state==='paused';sky.position.copy(camera.position);renderer.render(scene,camera)})();
})();

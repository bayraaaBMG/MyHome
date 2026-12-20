import {project,catalog,assets} from './data.js';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const svgNS='http://www.w3.org/2000/svg';
const state={floor:0,room:'entry',mode:'overview',ready:false,wants3D:true};
const floor=()=>project.floors[state.floor], spaces=()=>floor().spaces, room=()=>spaces().find(r=>r.id===state.room)||spaces()[0];
const area=n=>Number(n.toFixed(2)).toLocaleString('mn-MN')+' м²';
const refs={child1:[0,0],child2:[1,0],child3:[2,0],child4:[3,0],closet1:[0,1],closet2:[0,1],closet3:[0,1],closet4:[0,1],mastercloset:[0,1],kidsbath:[1,1],laundry:[2,1],garage:[3,1],cinema:[0,2],tech:[1,2],link:[3,2],gym:[0,3],sauna:[1,3],shower:[2,3],changing:[3,3]};
const kids=r=>spaces().filter(s=>s.parent===r.id);
const root=r=>r.parent?spaces().find(s=>s.id===r.parent)||r:r;
const box=r=>[Math.min(...r.pts.map(p=>p[0])),Math.min(...r.pts.map(p=>p[1])),Math.max(...r.pts.map(p=>p[0])),Math.max(...r.pts.map(p=>p[1]))];
function inside(x,z,points){let c=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const [a,b]=points[i],[d,e]=points[j];if((b>z)!==(e>z)&&x<(d-a)*(z-b)/(e-b)+a)c=!c}return c}
function roomAnchor(r){const [a,b,c,d]=box(r),cx=(a+c)/2,cz=(b+d)/2;let best=[cx,cz],score=-1e9;
 const furnishings=floor().furniture.filter(f=>inside(f.position.x/100,f.position.y/100,r.pts));
 for(let x=a+.38;x<c-.25;x+=.35)for(let z=b+.38;z<d-.25;z+=.35){if(!inside(x,z,r.pts))continue;
 let sc=-Math.hypot(cx-x,cz-z)*.4;
 for(let i=0;i<r.pts.length;i++){const p=r.pts[i],q=r.pts[(i+1)%r.pts.length];sc+=Math.min(.75,pointSeg(x,z,p[0],p[1],q[0],q[1]))}
 for(const f of furnishings){const def=catalog[f.catalogId]||{w:60,d:60};if(f.catalogId==='rug')continue;const s=Math.hypot((f.width||def.w),(f.depth||def.d))/200+.25;if(Math.hypot(x-f.position.x/100,z-f.position.y/100)<s)sc-=8}
 if(sc>score){score=sc;best=[x,z]}}
 return best}
function pointSeg(x,z,ax,az,bx,bz){const dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-ax-t*dx,z-az-t*dz)}
function btn(label,cb,cls){let b=document.createElement('button');b.type='button';b.textContent=label;b.className=cls||'';b.onclick=cb;return b}
function div(txt,cls){let d=document.createElement('div');d.className=cls||'';d.textContent=txt;return d}
function choose(id,go=false){let r=spaces().find(r=>r.id===id);if(!r)return;state.room=id;renderUI();if(engine&&state.ready){engine.highlight(id);if(go||state.mode==='walk')engine.walkTo(r);else if(state.mode==='overview')engine.focus(r)}}
function changeFloor(f){if(f===state.floor)return;state.floor=f;state.room=f?'master':'entry';renderUI();if(engine&&state.ready)engine.displayFloor()}
function setMode(m){if(!state.ready&&m!=='plan'){state.wants3D=true;$('#state').textContent='3D хөдөлгүүрийг ачаалах оролдлого…';if(!engine)init();return}state.mode=m;state.wants3D=m!=='plan';renderUI();if(engine)engine.modeChanged()}
function renderTree(){const tree=$('#roomTree');tree.replaceChildren();const list=spaces().filter(r=>!r.parent);let ordered=state.floor?[['Гэр бүлийн хувийн хэсэг',list.filter(r=>['master','child1','child2','child3','child4','office'].includes(r.id))],['Бусад орон зай',list.filter(r=>!['master','child1','child2','child3','child4','office'].includes(r.id))]]:[['Үндсэн хаус',list.filter(r=>!['garage','winghall','cinema','tech','link','sport'].includes(r.id))],['Гарааш, кино, инженерийн хэсэг',list.filter(r=>['garage','winghall','cinema','tech'].includes(r.id))],['Спорт цогцолбор',list.filter(r=>['link','sport'].includes(r.id))]];
 for(const [title,rs] of ordered){tree.append(div(title,'group-label'));for(let r of rs){let b=btn(r.name,()=>choose(r.id),((root(room()).id===r.id?'selected ':'')+(kids(r).length?'parent':'')));b.setAttribute('aria-current',root(room()).id===r.id?'true':'false');tree.append(b);if(root(room()).id===r.id&&kids(r).length){let inner=div('','nested');for(let c of kids(r))inner.append(btn(c.name,()=>choose(c.id),state.room===c.id?'selected':''));tree.append(inner)}}}}
function detailLink(label,secondary,cb){const b=btn('',cb,'detail-link');b.append(document.createTextNode(label));let s=document.createElement('span');s.textContent=secondary;b.append(s);return b}
function renderDetails(){const d=$('#roomDetails'),r=room(),p=root(r),sub=kids(p);d.replaceChildren();d.append(div((state.floor===0?'I давхар':'II давхар')+(r.parent?' / '+p.name:''),'loc'));let h=document.createElement('h3');h.textContent=r.name;d.append(h);let ar=div(area(r.parent?r.area:r.area+kids(r).reduce((a,c)=>a+c.area,0)),'area');let small=document.createElement('small');small.textContent=r.parent?'Дотор хэсгийн жишиг талбай':kids(r).length?'Дотор хэсгүүдийг багтаасан жишиг талбай':'Жишиг талбай';ar.prepend(small);d.append(ar);if(r.desc){let p=document.createElement('p');p.textContent=r.desc;d.append(p)}
 if(false && refs[r.id]){let [x,y]=refs[r.id];let im=div('','ref-photo');im.style.backgroundPosition=(x*100/3)+'% '+(y*100/3)+'%';im.setAttribute('role','img');im.setAttribute('aria-label',r.name+' — жишиг интерьер');d.append(im,div('Интерьерийн жишиг зураг','ref-small'))}
 d.append(btn('Энэ өрөөнд орох',()=>{setMode('walk');choose(r.id,true)},'primary enter'));
 if(sub.length){d.append(div('Доторх орон зай','section-label'));for(const c of [p,...sub])d.append(detailLink(c.id===p.id&&p.id!=='sport'&&p.id!=='office'?'Унтлагын хэсэг':c.name,area(c.area),()=>choose(c.id)))}
 const connected=floor().connections.filter(a=>a.a===r.id||a.b===r.id).map(a=>a.a===r.id?a.b:a.a).filter(Boolean).map(id=>spaces().find(r=>r.id===id)).filter(Boolean).filter(s=>s.parent!==r.id&&s.id!==r.parent);
 if(connected.length){d.append(div('Хаалгаар холбогдох','section-label'));for(let n of connected)d.append(detailLink(n.name,'↗',()=>choose(n.id)))}
 if(r.id==='stair1'||r.id==='stair2')d.append(detailLink(state.floor?'I давхар руу буух':'II давхарт гарах','↕',()=>changeFloor(state.floor?0:1)));
}
function svg(tag,a={}){let e=document.createElementNS(svgNS,tag);Object.entries(a).forEach(([k,v])=>e.setAttribute(k,v));return e}
function renderPlan(){let s=$('#planSvg');s.replaceChildren();s.setAttribute('viewBox',state.floor?'13 -1 22 16':'-1 -1 63 23');const colors={family:'#deeadb',private:'#eaddca',utility:'#d8e1e3',circulation:'#f1f1e7'};
 for(let r of spaces()){const [a,b,c,d]=box(r);let e=svg('polygon',{points:r.pts.map(p=>p.join(',')).join(' '),fill:colors[r.kind],class:'space'+(r.id===state.room?' selected':''),tabindex:0,role:'button','aria-label':r.name+' '+area(r.area)});e.onclick=()=>choose(r.id);e.onkeydown=ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();choose(r.id)}};const t=svg('title');t.textContent=r.name+' — '+area(r.area);e.append(t);s.append(e);let tx=svg('text',{x:(a+c)/2,y:(b+d)/2,'font-size':Math.min(.46,(c-a)/8)});tx.textContent=r.short;s.append(tx)}
 for(let d of floor().connections){let l=svg('line',{x1:d.x-(d.dir==='h'?.45:0),y1:d.y-(d.dir==='v'?.45:0),x2:d.x+(d.dir==='h'?.45:0),y2:d.y+(d.dir==='v'?.45:0),stroke:'#fff','stroke-width':.12});l.style.pointerEvents='none';s.append(l)}}
function renderUI(){$$('[data-floor]').forEach(b=>b.classList.toggle('active',+b.dataset.floor===state.floor));$$('[data-mode]').forEach(b=>{b.classList.toggle('active',b.dataset.mode===state.mode);b.setAttribute('aria-pressed',b.dataset.mode===state.mode)});$('#planViewport').classList.toggle('hidden',state.mode!=='plan');$('#canvas3d').classList.toggle('hidden',state.mode==='plan');$('#walkKeys').classList.toggle('hidden',state.mode!=='walk');$('#controlHint').textContent=state.mode==='walk'?'Чирж эргэнэ · WASD эсвэл сумтай товчоор алхана':state.mode==='plan'?'Өрөөг дарж сонгоно':'Чирж эргүүлнэ · Хоёр хуруугаар томруулна';$('#roomCount').textContent=spaces().length+' орон зай';renderTree();renderDetails();renderPlan()}
$$('[data-floor]').forEach(b=>b.onclick=()=>changeFloor(+b.dataset.floor));$$('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));$('#resetTour').onclick=()=>{state.floor=0;state.room='entry';state.mode=state.ready?'overview':'plan';renderUI();engine?.displayFloor()};$('#fit').onclick=()=>{if(state.mode==='walk'){choose(state.room,true)}else if(state.mode==='plan'){renderPlan()}else engine?.fit()};
let engine=null,initializing=false;renderUI();
async function init(){if(initializing||engine)return;initializing=true;try{const [THREE,{OrbitControls},{GLTFLoader}]=await Promise.all([import('three'),import('three/addons/controls/OrbitControls.js'),import('three/addons/loaders/GLTFLoader.js')]);engine=createEngine(THREE,OrbitControls,GLTFLoader);state.ready=true;state.mode=state.wants3D?'overview':'plan';renderUI();engine.displayFloor();$('#state').textContent='3D загвар · концепц';setTimeout(()=>{if(state.ready)$('#state').textContent='Өрөөг сонгоод дотор нь орно'},1400)}catch(e){console.warn('3D unavailable:',e);state.mode='plan';state.wants3D=false;renderUI();$('#state').textContent='3D ачаалагдаагүй байна. Та 2D планаар бүх өрөөг үзэх боломжтой.'}finally{initializing=false}}
function createEngine(T,OrbitControls,GLTFLoader){
 const host=$('#canvas3d'),scene=new T.Scene();scene.background=new T.Color('#d8e1d8');scene.fog=new T.Fog('#d8e1d8',75,155);
 const renderer=new T.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(1.8,window.devicePixelRatio));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;host.replaceChildren(renderer.domElement);
 const camera=new T.PerspectiveCamera(50,1,.08,240);camera.position.set(40,35,44);const orbit=new OrbitControls(camera,renderer.domElement);orbit.enableDamping=true;orbit.dampingFactor=.1;orbit.maxPolarAngle=Math.PI/2-.06;orbit.minDistance=1.5;orbit.maxDistance=120;orbit.target.set(30,1,10);orbit.enablePan=true;
 scene.add(new T.HemisphereLight(0xfff4e4,0x6f8676,2.6));const sun=new T.DirectionalLight(0xffe9cd,2.55);sun.position.set(-16,38,24);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-48;sun.shadow.camera.right=48;sun.shadow.camera.top=40;sun.shadow.camera.bottom=-40;sun.shadow.normalBias=.045;scene.add(sun);scene.add(sun.target);sun.target.position.set(30,0,8);
 const groups=new Map(),loader=new GLTFLoader(),cache=new Map();let view=null,walls=[],roomMesh=new Map();let yaw=0,pitch=0,drag=null,clock=performance.now(),keys=new Set();
 const mat=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.82,...extra});
 const wood=mat('#ad906e'), wallMat=mat('#e3ddce'),edgeMat=mat('#8f8270'), stone=mat('#bdb7ae'),dark=mat('#394341'),glass=mat('#a6c9cd',{transparent:true,opacity:.34,roughness:.2,metalness:.07,depthWrite:false});
 function meshBox(w,h,d,m,x,y,z,parent){if(w<=.0001||h<=.0001||d<=.0001)return null;let q=new T.Mesh(new T.BoxGeometry(w,h,d),m);q.position.set(x,y,z);q.castShadow=true;q.receiveShadow=true;parent.add(q);return q}
 function poly(r,c,parent,y=0){const sh=new T.Shape();r.pts.forEach(([x,z],i)=>i?sh.lineTo(x,-z):sh.moveTo(x,-z));sh.closePath();const m=mat(c);let p=new T.Mesh(new T.ShapeGeometry(sh),m);p.rotation.x=-Math.PI/2;p.position.y=y;p.receiveShadow=true;parent.add(p);return p}
 const colors={family:'#c7b492',private:'#cfbba0',utility:'#bfc9c5',circulation:'#d7d2bf'};
 function ground(parent){meshBox(74,.24,46,mat('#7e967d'),30,-.19,9,parent);meshBox(67,.08,4.5,mat('#9ca39d'),30,-.04,23,parent);meshBox(66,.07,2.3,mat('#c1b9a8'),30,-.035,19.4,parent)}
 const wallGroups=(f,root,cut)=>{let g=new T.Group(),collision=[];for(let w of f.walls){const x1=w.start.x/100,z1=w.start.y/100,x2=w.end.x/100,z2=w.end.y/100;const dx=x2-x1,dz=z2-z1,len=Math.hypot(dx,dz),height=cut?Math.min(.82,w.height/100):w.height/100,t=w.thickness/100;const openings=[...f.doors.map(q=>({...q,kind:'door'})),...f.windows.map(q=>({...q,kind:'window'}))].filter(q=>q.wallId===w.id).map(q=>({a:Math.max(0,q.position*len-q.width/200),b:Math.min(len,q.position*len+q.width/200),base:q.kind==='window'?(q.sillHeight||0)/100:0,top:q.kind==='window'?((q.sillHeight||0)+q.height)/100:q.height/100,kind:q.kind})).sort((a,b)=>a.a-b.a);
 let wg=new T.Group();wg.position.set(x1,0,z1);wg.rotation.y=-Math.atan2(dz,dx);g.add(wg);
 function seg(a,b,bottom,top,material=wallMat){if(top>bottom&&b>a)meshBox(b-a,top-bottom,t,material,(a+b)/2,(top+bottom)/2,0,wg)}
 function wallCollision(a,b){if(!cut&&b>a)collision.push([x1+dx*a/len,z1+dz*a/len,x1+dx*b/len,z1+dz*b/len,t/2+.22])}
 let cursor=0;for(let o of openings){seg(cursor,o.a,0,height);wallCollision(cursor,o.a);seg(o.a,o.b,0,Math.min(height,o.base));seg(o.a,o.b,Math.min(height,o.top),height);if(o.kind==='window'){wallCollision(o.a,o.b);if(!cut){let base=Math.min(height,o.base),top=Math.min(height,o.top);if(top>base){meshBox(o.b-o.a,top-base,.035,glass,(o.a+o.b)/2,(base+top)/2,0,wg);for(let z of [o.a+.025,o.b-.025])meshBox(.05,top-base,.085,dark,z,(base+top)/2,0,wg);meshBox(o.b-o.a,.055,.085,dark,(o.a+o.b)/2,base+.03,0,wg);meshBox(o.b-o.a,.055,.085,dark,(o.a+o.b)/2,top-.03,0,wg)}}}else if(!cut){meshBox(.06,Math.min(height,o.top),t+.035,edgeMat,o.a+.03,Math.min(height,o.top)/2,0,wg);meshBox(.06,Math.min(height,o.top),t+.035,edgeMat,o.b-.03,Math.min(height,o.top)/2,0,wg)}cursor=Math.max(cursor,o.b)}
 seg(cursor,len,0,height);wallCollision(cursor,len);if(cut)meshBox(len,.035,t+.025,edgeMat,len/2,height+.017,0,wg);
 }root.add(g);return {g,collision}}
 function fallbackFurniture(f,w,h,d,grp){const c=mat(f.color||'#aca99f');const id=f.catalogId;
 if(id==='bed_queen'||id==='bed_twin'){meshBox(w,.25,d,wood,0,.125,0,grp);meshBox(w*.96,h*.64,d*.94,c,0,.25+h*.32,0,grp);meshBox(w,.74,.14,wood,0,.37,-d/2+.07,grp);meshBox(w*.35,.13,.42,mat('#eae3d5'),-w*.22,h-.03,-d*.28,grp);meshBox(w*.35,.13,.42,mat('#eae3d5'),w*.22,h-.03,-d*.28,grp)}
 else if(['sofa','chair','loveseat'].includes(id)){meshBox(w,.34,d,c,0,.28,0,grp);meshBox(w,.55,.19,c,0,.55,-d/2+.09,grp);meshBox(.16,.48,d,c,-w/2+.08,.43,0,grp);meshBox(.16,.48,d,c,w/2-.08,.43,0,grp)}
 else if(['desk','dining_table','coffee_table','table','nightstand'].includes(id)){meshBox(w,.09,d,c,0,h-.045,0,grp);for(let x of [-w*.4,w*.4])for(let z of [-d*.37,d*.37])meshBox(.07,h-.08,.07,wood,x,(h-.08)/2,z,grp)}
 else if(id==='tree_pine'){const trunk=new T.Mesh(new T.CylinderGeometry(.13,.2,h*.6,8),wood);trunk.position.y=h*.3;grp.add(trunk);for(let i=0;i<3;i++){const cone=new T.Mesh(new T.ConeGeometry(w*.47*(1-i*.22),h*.48,9),mat('#53765a'));cone.position.y=h*(.42+i*.2);grp.add(cone)}}
 else if(id==='car_sedan'||id==='car_suv'){meshBox(w,h*.54,d,c,0,h*.42,0,grp);meshBox(w*.88,h*.36,d*.56,dark,0,h*.83,-d*.04,grp);for(let x of [-w*.49,w*.49])for(let z of [-d*.32,d*.32]){const q=new T.Mesh(new T.CylinderGeometry(.34,.34,.23,16),dark);q.rotation.z=Math.PI/2;q.position.set(x,.33,z);grp.add(q)}}
 else if(id==='rug'){meshBox(w,.018,d,c,0,.012,0,grp)}
 else meshBox(w,h,d,c,0,h/2,0,grp);
 }
 function model(url){if(!cache.has(url))cache.set(url,new Promise((resolve,reject)=>loader.load(url,g=>resolve(g.scene),undefined,reject)));return cache.get(url)}
 function furniture(f,parent){const def=catalog[f.catalogId]||{w:50,d:50,h:50,color:'#bcb4a6'},w=(f.width||def.w)/100,d=(f.depth||def.d)/100,h=(f.height||def.h)/100;let g=new T.Group();g.position.set(f.position.x/100,(f.elevation||0)/100+.025,f.position.y/100);g.rotation.y=-(f.rotation||0)*Math.PI/180;parent.add(g);fallbackFurniture(f,w,h,d,g);if(assets[f.catalogId])model(assets[f.catalogId]).then(template=>{const m=template.clone(true),bounds=new T.Box3().setFromObject(m),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());if(size.x<.0001||size.y<.0001||size.z<.0001)return;const outer=new T.Group();outer.scale.set(w/size.x,h/size.y,d/size.z);m.position.sub(new T.Vector3(center.x,bounds.min.y,center.z));outer.add(m);outer.traverse(q=>{if(q.isMesh){q.castShadow=true;q.receiveShadow=true}});g.clear();g.add(outer)}).catch(()=>{/* original geometric furniture remains visible */});}
 function makeFloor(i){const f=project.floors[i],g=new T.Group(),rmap=new Map();ground(g);for(let r of f.spaces){let q=poly(r,colors[r.kind],g,.028);q.userData.roomId=r.id;rmap.set(r.id,q)} 
 const full=wallGroups(f,g,false),cut=wallGroups(f,g,true);
 for(const f2 of f.furniture)furniture(f2,g);
 // Main stair rises toward second-floor landing; no duplicate stairs upstairs.
 if(i===0)for(let j=0;j<20;j++)meshBox(1.4,(j+1)*.18,.225,wood,30,(j+1)*.09,9+j*.23,g);
 // court markings and baskets inside the sports space
 if(i===0){let c=mat('#f4f1e4');for(let [x,z,w,d] of [[51,1,18,.045],[51,14,18,.045],[42,7.5,.045,13],[60,7.5,.045,13],[51,7.5,.045,13]])meshBox(w,.014,d,c,x,.045,z,g);
 const ring=new T.Mesh(new T.RingGeometry(1.5,1.55,64),c);ring.rotation.x=-Math.PI/2;ring.position.set(51,.054,7.5);g.add(ring);
 for(let x of [41.65,60.35]){meshBox(.10,3.4,.10,dark,x,1.7,7.5,g);const hoop=new T.Mesh(new T.TorusGeometry(.23,.022,8,24),mat('#b17044'));hoop.rotation.x=Math.PI/2;hoop.position.set(x+(x<50?.45:-.45),3.05,7.5);g.add(hoop);}}
 g.visible=false;scene.add(g);return {g,full:full.g,cut:cut.g,collision:full.collision,rmap}}
 function makeExterior(){const g=new T.Group();ground(g);const roof=mat('#535d58'),solar=mat('#203c58',{roughness:.25,metalness:.28}),timber=mat('#ae8258');
 const building=(x,z,w,d,h,solarRows,solarCols,base=0)=>{meshBox(w,h,d,stone,x,base+h/2,z,g);meshBox(w+.25,.22,d+.25,roof,x,base+h+.11,z,g);
 for(let i=0;i<Math.floor(w/.6);i++)meshBox(.045,h*.78,.035,timber,x-w/2+(i+.5)*.6,base+h*.55,z+d/2+.025,g);
 if(solarRows&&solarCols){for(let r=0;r<solarRows;r++)for(let c=0;c<solarCols;c++){let p=meshBox(1.6,.055,.9,solar,x+(c-(solarCols-1)/2)*1.72,base+h+.27,z+(r-(solarRows-1)/2)*1.02,g);p.rotation.x=-.12}}
 };
 building(7,7,14,14,3.3,0,0);building(24,7,20,14,3.4,0,0);building(24,7,20,14,3.1,3,8,3.6);building(36.5,7,5,2,3.3,0,0);building(50,10,22,20,6.5,7,10);
 for(let x of [3,9])meshBox(5,2.4,.09,dark,x,1.2,14.085,g);
 for(let [x,y,w,h] of [[17.4,1.8,4.4,2.75],[24,1.8,3.4,2.75],[30,1.8,4.4,2.75],[17.5,5.2,3.8,2.35],[24,5.2,5.2,2.35],[30.5,5.2,3.8,2.35]]){meshBox(w,h,.1,dark,x,y,14.1,g);meshBox(w-.12,h-.12,.05,glass,x,y,14.17,g)}
 meshBox(18,4.9,.10,dark,50,3.05,20.09,g);for(let i=0;i<9;i++)meshBox(1.88,4.72,.045,glass,41.95+i*2.0,3.04,20.17,g);
 for(let x of [1,8,16,25,34,43,53,60])furniture({catalogId:'tree_pine',position:{x:x*100,y:-350},width:220,depth:220,height:560,rotation:0},g);
 g.visible=false;scene.add(g);return {g,full:null,cut:null,collision:[],rmap:new Map()}}
 const exterior=makeExterior();groups.set(0,makeFloor(0));groups.set(1,makeFloor(1));
 function highlight(id){for(let [k,m] of roomMesh)m.material.color.set(k===id?'#8eaf8a':colors[spaces().find(r=>r.id===k)?.kind||'family'])}
 function fit(){const upper=state.floor===1&&state.mode!=='exterior',r=upper?[14,0,34,14]:[0,0,61,20];const x=(r[0]+r[2])/2,z=(r[1]+r[3])/2,scale=upper?1:2;orbit.target.set(x,0,z);camera.position.set(x+17*scale,22*scale,z+23*scale);orbit.update()}
 function focus(r){if(state.mode!=='overview')return;const [x,z]=roomAnchor(r),[a,b,c,d]=box(r),span=Math.max(c-a,d-b,5);orbit.target.set(x,.5,z);const offset=span*1.6;camera.position.set(x+offset,offset*1.2,z+offset);orbit.update()}
 function walkTo(r){if(state.mode!=='walk')return;const [x,z]=roomAnchor(r);camera.position.set(x,1.65,z);const [a,b,c,d]=box(r);yaw=Math.atan2((a+c)/2-x,-((b+d)/2-z)||1);pitch=0;camera.rotation.order='YXZ';camera.rotation.set(pitch,-yaw,0)}
 function modeChanged(){for(let o of [exterior,...groups.values()])o.g.visible=false;if(state.mode==='plan')return;view=state.mode==='exterior'?exterior:groups.get(state.floor);view.g.visible=true;const walk=state.mode==='walk';if(view.full){view.full.visible=walk;view.cut.visible=!walk}roomMesh=view.rmap;walls=view.collision;highlight(state.room);orbit.enabled=!walk;camera.fov=walk?72:50;camera.updateProjectionMatrix();if(walk)walkTo(room());else fit();resize()}
 function displayFloor(){modeChanged()}
 function resize(){const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
 new ResizeObserver(resize).observe(host);resize();
 renderer.domElement.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY};if(state.mode==='walk')renderer.domElement.setPointerCapture(e.pointerId)});
 renderer.domElement.addEventListener('pointermove',e=>{if(!drag||state.mode!=='walk')return;yaw+=(e.clientX-drag.lastX)*.005;pitch=Math.max(-1.1,Math.min(1.1,pitch-(e.clientY-drag.lastY)*.005));drag.lastX=e.clientX;drag.lastY=e.clientY;camera.rotation.set(pitch,-yaw,0,'YXZ')});
 const ray=new T.Raycaster();renderer.domElement.addEventListener('pointerup',e=>{if(drag&&state.mode==='overview'&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5){const r=renderer.domElement.getBoundingClientRect();ray.setFromCamera(new T.Vector2(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height),camera);let hits=ray.intersectObjects([...roomMesh.values()]);if(hits.length)choose(hits[0].object.userData.roomId)}drag=null});renderer.domElement.addEventListener('pointercancel',()=>drag=null);
 const keyMap={arrowup:'w',arrowdown:'s',arrowleft:'a',arrowright:'d'};window.addEventListener('keydown',e=>{if(state.mode==='walk'){const k=keyMap[e.key.toLowerCase()]||e.key.toLowerCase();if('wasd'.includes(k)&&k.length===1&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName)){keys.add(k);e.preventDefault()}}});window.addEventListener('keyup',e=>keys.delete(keyMap[e.key.toLowerCase()]||e.key.toLowerCase()));window.addEventListener('blur',()=>keys.clear());
 $$('[data-move]').forEach(b=>{let k=b.dataset.move;b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(k)});for(let evt of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(evt,()=>keys.delete(k))});
 function allowed(x,z){if(!spaces().some(r=>inside(x,z,r.pts)))return false;return !walls.some(([a,b,c,d,width])=>pointSeg(x,z,a,b,c,d)<width)}
 let positionRoom=0;
 function loop(now){requestAnimationFrame(loop);let dt=Math.min(.05,(now-clock)/1000);clock=now;if(state.mode==='plan')return;
 if(state.mode==='walk'&&keys.size){let f=(keys.has('w')?1:0)-(keys.has('s')?1:0),side=(keys.has('d')?1:0)-(keys.has('a')?1:0);if(f||side){let l=Math.hypot(f,side);f/=l;side/=l;const dx=(Math.sin(yaw)*f+Math.cos(yaw)*side)*dt*2.5,dz=(-Math.cos(yaw)*f+Math.sin(yaw)*side)*dt*2.5;const x=camera.position.x,z=camera.position.z;if(allowed(x+dx,z))camera.position.x+=dx;if(allowed(camera.position.x,z+dz))camera.position.z+=dz;
 if(now-positionRoom>280){positionRoom=now;const r=spaces().find(r=>inside(camera.position.x,camera.position.z,r.pts));if(r&&r.id!==state.room){state.room=r.id;renderTree();renderDetails();renderPlan();highlight(r.id)}}}}
 else orbit.update();renderer.render(scene,camera)}
 requestAnimationFrame(loop);return {highlight,fit,focus,walkTo,displayFloor,modeChanged};
}
init();

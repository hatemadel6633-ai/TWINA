(()=>{
const lg=document.getElementById('lg');
const face=lg.querySelector('.face'),co=lg.querySelector('.co');
if(!window.firebase){if(!me())lg.innerHTML='<p style="padding:24px;text-align:center">محتاج إنترنت لتسجيل الدخول</p>';return}
firebase.initializeApp({apiKey:"AIzaSyAGunK_qaKBvScxxIJxvIq1QmHTzKf75rk",authDomain:"twina-restaurant.firebaseapp.com",projectId:"twina-restaurant",appId:"1:996828034960:web:d87b72d3b92a8d9a51a515"});
const auth=firebase.auth(),db=firebase.firestore();
db.enablePersistence({synchronizeTabs:true}).catch(()=>{});
const clean=o=>JSON.parse(JSON.stringify(o));
const fail=e=>alert('تعذر الحفظ على السحابة: '+(e.code||e.message));
const newest=(a,b)=>String(b.id).localeCompare(String(a.id));
const stores=[
 {col:'bookings',get:()=>data,set:a=>data=a.sort(newest),name:'persist'},
 {col:'feedback',kind:'c',get:()=>fx.c,set:a=>fx.c=a.sort(newest),name:'fxPersist'},
 {col:'feedback',kind:'q',get:()=>fx.q,set:a=>fx.q=a.sort(newest),name:'fxPersist'},
 {col:'calls',get:()=>rc,set:a=>rc=a.sort((x,y)=>x.ts-y.ts),name:'rSave'}
];
const localSave={persist,fxPersist,rSave};
const saveLocal=s=>localSave[s.name](s.kind);
const ref=(s,id)=>db.collection(s.col).doc(String(id));
const doc=(s,x)=>clean(s.kind?{...x,kind:s.kind}:x);
function push(s){
 if(!s.known)return;
 const now=new Map(s.get().map(x=>[String(x.id),JSON.stringify(doc(s,x))]));
 now.forEach((j,id)=>{if(s.known.get(id)!==j)ref(s,id).set(JSON.parse(j)).catch(fail)});
 s.known.forEach((j,id)=>{if(!now.has(id))ref(s,id).set({deleted:true,deletedBy:me()},{merge:true}).catch(fail)});
 s.known=now;
}
window.persist=()=>{localSave.persist();push(stores[0])};
window.fxPersist=t=>{localSave.fxPersist(t);push(stores[t==='c'?1:2])};
window.rSave=()=>{const ok=localSave.rSave();push(stores[3]);return ok};
let subs=[];
function listen(){
 subs=stores.map(s=>{
  let q=db.collection(s.col);if(s.kind)q=q.where('kind','==',s.kind);
  return q.onSnapshot({includeMetadataChanges:true},snap=>{
   if(!s.known&&snap.metadata.fromCache)return;
   const all=new Map(snap.docs.map(d=>[d.id,d.data()]));
   const live=new Map([...all].filter(([,v])=>!v.deleted));
   let upload=[];
   if(!s.known){ /* first sync: move this device's old records to the cloud */
    upload=s.get().filter(x=>{const r=all.get(String(x.id));return !r||(!r.deleted&&String(x.updated||'')>String(r.updated||''))});
    upload.forEach(x=>live.set(String(x.id),doc(s,x)));
   }
   s.known=new Map([...live].map(([id,v])=>[id,JSON.stringify(v)]));
   upload.forEach(x=>ref(s,x.id).set(doc(s,x)).catch(fail));
   s.set([...live.values()].map(v=>({...v})));
   if(s.col==='bookings')data.forEach(x=>{const m=String(x.bookingNo||'').match(/^TW-(\d+)$/i);if(m)seq=Math.max(seq,+m[1]+1)});
   saveLocal(s);render();
  },e=>alert('تعذر قراءة البيانات: '+e.code));
 });
}
function form(msg){
 lg.classList.remove('hidden');
 lg.innerHTML='<div class="lbox"><form id="cf" style="display:grid;gap:10px"><input id="ce" type="email" placeholder="الإيميل" autocomplete="username" required><input id="cp" type="password" placeholder="كلمة السر" autocomplete="current-password" required><button class="le">تسجيل الدخول</button><div id="cm" style="color:#b00;text-align:center"></div></form></div>';
 const card=lg.firstChild;if(face)card.prepend(face);if(co)card.append(co);
 document.getElementById('cm').textContent=msg||'';
 document.getElementById('cf').onsubmit=e=>{e.preventDefault();auth.signInWithEmailAndPassword(document.getElementById('ce').value.trim(),document.getElementById('cp').value).catch(()=>form('الإيميل أو كلمة السر غلط، أو مفيش إنترنت'))};
}
const mb=document.createElement('button');
mb.textContent='👥 الموظفين';
mb.style.cssText='position:fixed;left:12px;bottom:calc(84px + env(safe-area-inset-bottom,0px));z-index:50;padding:10px 16px;border:0;border-radius:99px;background:#0b6b73;color:#fff;font:inherit;display:none';
const box=document.createElement('div');
box.style.cssText='position:fixed;inset:0;z-index:60;overflow:auto;background:#fff;color:#123;padding:24px;display:none';
box.innerHTML='<button id="sx">✕ إغلاق</button><form id="sf" style="display:grid;gap:10px;margin:16px 0"><b>إضافة موظف</b><input id="sn" placeholder="اسم الموظف" required><input id="se" type="email" placeholder="الإيميل" autocomplete="off" required><input id="sp" type="text" placeholder="كلمة السر (6 حروف على الأقل)" minlength="6" autocomplete="off" required><button id="sb">إضافة</button></form><div id="sl"></div>';
document.body.append(mb,box);
const $id=i=>box.querySelector('#'+i);
async function list(){
 const el=$id('sl');el.textContent='جاري التحميل…';
 try{
  const snap=await db.collection('staff').get();el.textContent='';
  snap.docs.forEach(d=>{const p=d.data(),row=document.createElement('p');row.textContent=p.name+(p.role==='manager'?' (مدير) ':' ');
   if(p.role!=='manager'){const b=document.createElement('button');b.textContent='إيقاف';b.onclick=()=>{if(confirm('إيقاف دخول '+p.name+'؟'))d.ref.delete().then(list).catch(fail)};row.append(b)}
   el.append(row)});
 }catch(e){el.textContent='تعذر عرض الموظفين: '+e.code}
}
mb.onclick=()=>{box.style.display='block';list()};
$id('sx').onclick=()=>box.style.display='none';
$id('sf').onsubmit=async e=>{
 e.preventDefault();$id('sb').disabled=true;
 /* second app instance, so the manager stays signed in */
 const other=firebase.apps.find(a=>a.name==='add')||firebase.initializeApp(firebase.app().options,'add');
 let u;
 try{
  await other.auth().setPersistence('none');
  u=(await other.auth().createUserWithEmailAndPassword($id('se').value.trim(),$id('sp').value)).user;
  await db.collection('staff').doc(u.uid).set({name:$id('sn').value.trim(),role:'employee'});
  alert('تم إضافة الموظف');e.target.reset();list();
 }catch(err){
  if(u)await u.delete().catch(()=>{});
  alert(err.code==='auth/email-already-in-use'?'الإيميل ده مستخدم قبل كده':'تعذرت الإضافة: '+err.code);
 }
 await other.auth().signOut().catch(()=>{});$id('sb').disabled=false;
};
const cb=document.createElement('button');
cb.textContent='💬';cb.title='الشات';cb.setAttribute('aria-label','الشات');
cb.style.cssText='position:fixed;left:20px;bottom:calc(136px + env(safe-area-inset-bottom,0px));z-index:50;width:56px;height:56px;flex:none;padding:0;border:2px solid #0b6b73;border-radius:50%;background:#fff;font-size:28px;line-height:1;cursor:pointer;display:none';
const chat=document.createElement('div');
chat.style.cssText='position:fixed;inset:0;z-index:60;background:#fff;color:#123;display:none;flex-direction:column;padding:12px';
chat.innerHTML='<button id="cx">✕ إغلاق</button><div id="cl" style="flex:1;overflow:auto;margin:10px 0"></div><div id="em" style="display:flex;flex-wrap:wrap;gap:4px"></div><form id="cs" style="display:flex;gap:6px;margin-top:6px"><label style="font-size:26px">📷<input id="ci" type="file" accept="image/*" hidden></label><input id="ct" placeholder="اكتب رسالة" maxlength="500" autocomplete="off" style="flex:1;min-width:0"><button>إرسال</button></form>';
document.body.append(cb,chat);
const ch=i=>chat.querySelector('#'+i);
['😀','😂','😍','👍','🙏','❤️','🔥','✅','🎉','😢'].forEach(x=>{const b=document.createElement('button');b.type='button';b.textContent=x;b.onclick=()=>ch('ct').value+=x;ch('em').append(b)});
let stop=null,myName='';
function closeChat(){if(stop)stop();stop=null;chat.style.display='none'}
const send=m=>db.collection('messages').add({uid:auth.currentUser.uid,name:myName,ts:Date.now(),...m}).catch(fail);
cb.onclick=()=>{
 cb.textContent='💬';
 chat.style.display='flex';const el=ch('cl');el.textContent='';
 stop=db.collection('messages').orderBy('ts','desc').limit(50).onSnapshot(q=>{
  el.textContent='';
  q.docs.slice().reverse().forEach(d=>{const m=d.data(),p=document.createElement('div'),h=document.createElement('small'),t=document.createElement('div');
   p.style.margin='10px 0';
   h.textContent=m.name+' · '+new Date(m.ts).toLocaleString('ar-EG',{hour:'numeric',minute:'2-digit',day:'numeric',month:'numeric'});
   t.textContent=m.text||'';p.append(h,t);
   if(String(m.img||'').startsWith('data:image/')){const i=new Image();i.src=m.img;i.style.cssText='max-width:80%;border-radius:10px';i.onload=()=>el.scrollTop=el.scrollHeight;p.append(i)}
   el.append(p)});
  el.scrollTop=el.scrollHeight;
 },e=>el.textContent='تعذر فتح الشات: '+e.code);
};
ch('cx').onclick=closeChat;
ch('cs').onsubmit=e=>{e.preventDefault();const text=ch('ct').value.trim();if(!text)return;ch('ct').value='';send({text})};
/* photos are shrunk and stored inside the message, so no paid Storage is needed */
ch('ci').onchange=e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return;
 const i=new Image(),url=URL.createObjectURL(f);
 i.onload=()=>{const k=Math.min(1,800/Math.max(i.width,i.height)),v=document.createElement('canvas');v.width=i.width*k;v.height=i.height*k;
  v.getContext('2d').drawImage(i,0,0,v.width,v.height);URL.revokeObjectURL(url);
  const img=v.toDataURL('image/jpeg',.6);
  if(img.length>700000)return alert('الصورة كبيرة جداً');send({img})};
 i.onerror=()=>alert('تعذر قراءة الصورة');i.src=url;
};
let ac,alerts=[];
/* browsers allow sound and permission prompts only after a tap */
document.addEventListener('click',()=>{
 const A=window.AudioContext||window.webkitAudioContext;
 if(A){ac=ac||new A();ac.resume()}
 if(window.Notification&&Notification.permission==='default')Notification.requestPermission();
});
/* the app's bell list was per device, so remote events are added to it here */
function bell(title,body,extra){
 notifs.unshift({id:'r'+Date.now()+Math.random().toString(36).slice(2,6),ts:Date.now(),title,body,read:false,...extra});
 nPersist();updBadge();renderNotif();
 const t=document.createElement('div');t.textContent=title+' — '+body;
 t.style.cssText='position:fixed;top:calc(12px + env(safe-area-inset-top,0px));left:12px;right:12px;z-index:99;padding:14px;border-radius:12px;background:#0b6b73;color:#fff;text-align:center';
 document.body.append(t);setTimeout(()=>t.remove(),6000);
 notify(title,body);
}
function notify(title,body){
 if(ac){const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=880;g.gain.value=.25;o.connect(g);g.connect(ac.destination);o.start();o.stop(ac.currentTime+.35)}
 if(navigator.vibrate)navigator.vibrate(200);
 if(!window.Notification||Notification.permission!=='granted')return;
 const opt={body,icon:'icon-192.png'};
 if(navigator.serviceWorker&&navigator.serviceWorker.controller)navigator.serviceWorker.ready.then(r=>r.showNotification(title,opt)).catch(()=>{});
 else try{new Notification(title,opt)}catch(e){}
}
function watch(q,time,show){
 const since=Date.now()-600000,seen=new Set();let first=true;
 return q.onSnapshot(s=>{
  s.docChanges().forEach(x=>{const d=x.doc,fresh=x.type==='added'&&!seen.has(d.id);seen.add(d.id);
   if(first||d.metadata.hasPendingWrites)return;
   if(fresh&&time(d)>since)show(d.data(),'new');
   else if(x.type==='modified'&&show.length>1)show(d.data(),'edit');
  });
  first=false;
 },()=>{});
}
function startAlerts(){
 alerts=[
  watch(db.collection('messages').orderBy('ts','desc').limit(5),d=>d.data().ts,m=>{if(m.uid===auth.currentUser.uid)return;if(chat.style.display==='none'){cb.textContent='🔴';bell('رسالة من '+m.name,m.text||'📷 صورة')}}),
  watch(db.collection('bookings'),d=>Number(d.id),(b,act)=>{const n=nText(b,b.deleted?'del':act);bell(n.title,n.body,{cls:n.cls,bid:b.id})})
 ];
}
let denied='';
auth.onAuthStateChanged(async u=>{
 mb.style.display=box.style.display='none';closeChat();cb.style.display='none';alerts.forEach(f=>f());alerts=[];subs.forEach(f=>f());subs=[];stores.forEach(s=>s.known=null);
 if(!u){sessionStorage.removeItem('twina_auth');form(denied);denied='';return}
 try{
  const p=(await db.collection('staff').doc(u.uid).get()).data();
  if(!p){denied='الحساب ده مش مضاف في الموظفين';return auth.signOut()}
  if(p.role!=='manager'&&!EMPLOYEES.includes(p.name))EMPLOYEES.push(p.name);
  enter(p.role==='manager'?MANAGER:p.name);listen();myName=p.name;cb.style.display='block';startAlerts();
  const f=document.getElementById('fabs');if(f&&!f.classList.contains('hidden')){cb.style.position='static';f.prepend(cb)}
  if(p.role==='manager'){mb.style.display='block';db.collection('staff').get().then(q=>{q.forEach(d=>{const x=d.data();if(x.role!=='manager'&&!EMPLOYEES.includes(x.name))EMPLOYEES.push(x.name)});render()}).catch(()=>{})}
 }catch(e){form('تعذر التحقق من الحساب: '+e.code)}
});
window.logout=()=>auth.signOut().then(()=>{sessionStorage.removeItem('twina_auth');location.reload()});
if(!me())form();
})();

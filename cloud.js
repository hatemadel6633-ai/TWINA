(()=>{
const lg=document.getElementById('lg');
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
 lg.innerHTML='<form id="cf" style="display:grid;gap:10px;width:min(320px,90%);margin:auto;padding:24px;background:#fff;color:#123;border-radius:16px"><b style="text-align:center">تسجيل الدخول</b><input id="ce" type="email" placeholder="الإيميل" autocomplete="username" required><input id="cp" type="password" placeholder="كلمة السر" autocomplete="current-password" required><button class="btn">دخول</button><div id="cm" style="color:#b00;text-align:center"></div></form>';
 document.getElementById('cm').textContent=msg||'';
 document.getElementById('cf').onsubmit=e=>{e.preventDefault();auth.signInWithEmailAndPassword(document.getElementById('ce').value.trim(),document.getElementById('cp').value).catch(()=>form('الإيميل أو كلمة السر غلط، أو مفيش إنترنت'))};
}
let denied='';
auth.onAuthStateChanged(async u=>{
 subs.forEach(f=>f());subs=[];stores.forEach(s=>s.known=null);
 if(!u){sessionStorage.removeItem('twina_auth');form(denied);denied='';return}
 try{
  const p=(await db.collection('staff').doc(u.uid).get()).data();
  if(!p){denied='الحساب ده مش مضاف في الموظفين';return auth.signOut()}
  enter(p.role==='manager'?MANAGER:p.name);listen();
 }catch(e){form('تعذر التحقق من الحساب: '+e.code)}
});
window.logout=()=>auth.signOut().then(()=>{sessionStorage.removeItem('twina_auth');location.reload()});
if(!me())form();
})();

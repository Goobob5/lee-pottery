/* Stands in for Claude's storage when the sketchbook runs on leepottery.com.au.
   Same three services the page already uses (db, assets, downloads), backed by /api/admin/sketchbook. */
(()=>{
const API='/api/admin/sketchbook',subs={},last={};let writes=0,moved=0,bar;
const say=t=>{if(!t){if(bar)bar.remove();bar=null;return}if(!bar){bar=document.createElement('a');bar.href='/admin/login';bar.style.cssText='position:fixed;left:0;right:0;top:0;z-index:99;background:#ffb9a6;color:#1c1c28;padding:10px 16px;text-align:center;font:600 15px system-ui';document.body.append(bar)}bar.textContent=t};
async function call(url,o){const r=await fetch(url,{credentials:'same-origin',redirect:'error',...o});if(r.status===401)say('You’re logged out. Work is saved on this device only. Tap to log in.');else if(r.ok)say('');if(!r.ok)throw Error('storage '+r.status);return r}
const list=async c=>(await call(API+'?c='+c)).json().then(j=>j.docs);
const doc=(id,t)=>({id,exists:t!=null,data:()=>t==null?undefined:JSON.parse(t)});
const write=async(path,o)=>{writes++;try{await call(API+'?path='+encodeURIComponent(path),o)}finally{writes--;moved++}};
// A read that overlapped a save could be older than what is on screen, so it is thrown away and taken again.
async function look(c){if(!subs[c])return;const m=moved;if(writes)return setTimeout(look,500,c);let d;try{d=await list(c)}catch(e){return}if(writes||moved!==m)return setTimeout(look,500,c);const s=JSON.stringify(d);if(last[c]===s)return;last[c]=s;subs[c].forEach(f=>f({metadata:{fromCache:false},docs:d.map(x=>doc(x.id,x.data))}))}
const lookAll=()=>{if(!document.hidden)Object.keys(subs).forEach(look)};
setInterval(lookAll,20000);addEventListener('online',lookAll);addEventListener('focus',lookAll);document.addEventListener('visibilitychange',lookAll);
const db={collection:c=>({get:async()=>({docs:(await list(c)).map(x=>doc(x.id,x.data))}),onSnapshot:f=>{(subs[c]??=[]).push(f);look(c)}}),
  doc:p=>({get:async()=>{const j=await(await call(API+'?path='+encodeURIComponent(p))).json();return doc(p.split('/')[1],j.data)},set:v=>write(p,{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify(v)}),delete:()=>write(p,{method:'DELETE'})})};
const assets={upload:async(b,o={})=>(await call(API+'/photo/new',{method:'POST',headers:{'content-type':o.type||b.type||'image/jpeg'},body:b})).json()};
const downloads={save:async({filename,data})=>{const u=URL.createObjectURL(data instanceof Blob?data:new Blob([data])),a=document.createElement('a');a.href=u;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),20000);return{status:'saved'}}};
window.LOOKBOOK='/pot-lookbook/';window.AUTOBACKUP=true;
window.claude={use:async n=>({db,assets,downloads})[n]??null};
if(navigator.serviceWorker)navigator.serviceWorker.register('/admin/sketchbook/sw.js',{scope:'/admin/sketchbook'}).catch(()=>{});
})();

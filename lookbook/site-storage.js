/* Stands in for Claude's storage when the lookbook runs on leepottery.com.au.
   Same two services the page already uses (db, downloads). Picks and collections share the sketchbook's API and table. */
(()=>{
const API='/api/admin/sketchbook',NAME={picks:'lookpicks',sets:'looksets'};
let bar;const say=t=>{if(!t){bar?.remove();bar=null;return}if(!bar){bar=document.createElement('a');bar.href='/admin/login';bar.style.cssText='position:fixed;left:0;right:0;top:0;z-index:99;background:#ffb9a6;color:#1c1c28;padding:10px 16px;text-align:center;font:600 15px system-ui';document.body.append(bar)}bar.textContent=t};
async function call(url,o){const r=await fetch(url,{credentials:'same-origin',redirect:'error',...o});if(r.status===401)say('You’re logged out. Tap to log in and save picks.');else if(r.ok)say('');if(!r.ok)throw Error('storage '+r.status);return r}
const subs={},last={};let writes=0,moved=0;
// A read that overlapped a save could be older than the screen, so it is taken again.
async function look(c){const m=moved;if(writes)return setTimeout(look,500,c);let d;try{d=(await(await call(API+'?c='+NAME[c])).json()).docs}catch{return}if(writes||moved!==m)return setTimeout(look,500,c);const s=JSON.stringify(d);if(last[c]===s)return;last[c]=s;const docs=d.map(x=>({id:x.id,data:()=>JSON.parse(x.data)}));subs[c].forEach(f=>f({metadata:{fromCache:false},docs}))}
const all=()=>{if(!document.hidden)Object.keys(subs).forEach(look)};setInterval(all,30000);addEventListener('focus',all);
const write=async(p,o)=>{const[c,id]=p.split('/');writes++;try{await call(API+'?path='+encodeURIComponent(NAME[c]+'/'+id),o)}finally{writes--;moved++}};
const db={collection:c=>({onSnapshot:f=>{(subs[c]??=[]).push(f);look(c)}}),doc:p=>({set:v=>write(p,{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify(v)}),delete:()=>write(p,{method:'DELETE'})})};
const downloads={save:async({filename,data})=>{const u=URL.createObjectURL(data),a=document.createElement('a');a.href=u;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),20000)}};
window.SKETCHES=async()=>{const get=async c=>(await(await call(API+'?c='+c)).json()).docs.map(x=>{try{return{...JSON.parse(x.data),id:x.id}}catch{return null}}).filter(Boolean);const[ideas,designs]=await Promise.all([get('ideas'),get('designs')]);return{ideas,designs}};
window.claude={use:async n=>({db,downloads})[n]??null};
})();

window.__mockInit = () => {
  let cache=null;const subs=[];
  const ready=(async()=>{cache=await window.__dbGet();})();
  const snapDoc=path=>{const v=cache[path];return {id:path.split('/').pop(),exists:v!==undefined,data:()=>v===undefined?undefined:JSON.parse(JSON.stringify(v))}};
  const snapCol=(name,o)=>{let ds=Object.keys(cache).filter(p=>p.split('/').length===2&&p.startsWith(name+'/')).map(snapDoc);
    if(o.ob){const [f,dir]=o.ob;ds.sort((a,b)=>{const x=a.data()[f]??0,y=b.data()[f]??0;return dir==='desc'?y-x:x-y})}
    if(o.lim)ds=ds.slice(0,o.lim);return {docs:ds}};
  const fire=w=>setTimeout(()=>subs.forEach(s=>s.kind==='doc'?(s.path===w&&s.f(snapDoc(s.path))):(w.startsWith(s.path+'/')&&s.f(snapCol(s.path,s.o)))),5);
  const doc=path=>({onSnapshot:(f)=>{const s={kind:'doc',path,f};subs.push(s);setTimeout(()=>f(snapDoc(path)),5);return()=>{}},
    set:async v=>{cache[path]=JSON.parse(JSON.stringify(v));await window.__dbPut(path,cache[path]);fire(path)},
    delete:async()=>{delete cache[path];await window.__dbPut(path,null);fire(path)}});
  const col=name=>{const o={};const q={orderBy:(f,dir)=>(o.ob=[f,dir],q),limit:n=>(o.lim=n,q),onSnapshot:(f)=>{const s={kind:'col',path:name,f,o};subs.push(s);setTimeout(()=>f(snapCol(name,o)),5);return()=>{}},doc:id=>doc(name+'/'+id),add:async v=>{const id='x'+Math.random().toString(36).slice(2,9);await doc(name+'/'+id).set(v);return {id}}};return q};
  let n=0;
  window.claude={use:async k=>{await ready;const who=cache.__who||{admin:false,uid:'visitor1'};
    return k==='db'?{doc,collection:col}:k==='user'?{id:async()=>who.uid,canEdit:async()=>who.admin,isOwner:async()=>!!who.owner}:k==='assets'?{upload:async b=>{const i=++n;return {id:'a'+i,url:'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="30" data-n="'+i+'"><rect width="40" height="30" fill="#8a6"/></svg>')}}}:null}};
};

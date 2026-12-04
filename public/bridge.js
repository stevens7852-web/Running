/* Compatibility layer replacing Claude Artifact APIs with this hosted app's own backend. */
(function(){
  const api = async (url, options={}) => {
    const res = await fetch(url, { credentials:'same-origin', ...options, headers:{'content-type':'application/json', ...(options.headers||{})} });
    const data = await res.json().catch(()=>({}));
    if(!res.ok){const err=new Error(data?.error?.message || data?.error || data?.message || `Request failed (${res.status})`);err.code=data?.error?.code || (res.status===401?'needs_reauth':'tool_error');err.status=res.status;throw err;}
    return data;
  };
  const docSnap = (id, value) => ({id, exists:value!==null && value!==undefined, data:()=>value});
  function dbDoc(path){
    const parts=String(path).split('/');const collection=parts.shift();const id=parts.join('/');
    return {
      async set(value){return api('/api/store',{method:'POST',body:JSON.stringify({collection,doc:id,payload:value})});},
      async get(){const r=await api(`/api/store?collection=${encodeURIComponent(collection)}&doc=${encodeURIComponent(id)}`);return docSnap(id,r.exists?r.data:null);},
      onSnapshot(next,error){let active=true,last='';const poll=async()=>{try{const s=await this.get();const stamp=JSON.stringify(s.exists?s.data():null);if(stamp!==last){last=stamp;if(active)next(s);}}catch(e){if(active&&error)error(e);}};poll();const timer=setInterval(poll,5000);return ()=>{active=false;clearInterval(timer);};}
    };
  }
  function dbCollection(name){
    return {
      doc(id){return dbDoc(`${name}/${id}`);},
      onSnapshot(next,error){let active=true,last='';const poll=async()=>{try{const r=await api(`/api/store?collection=${encodeURIComponent(name)}`);const stamp=JSON.stringify(r.docs||[]);if(stamp!==last){last=stamp;const docs=(r.docs||[]).map(x=>({id:x.id,data:()=>x.data}));if(active)next({docs});}}catch(e){if(active&&error)error(e);}};poll();const timer=setInterval(poll,7000);return ()=>{active=false;clearInterval(timer);};}
    };
  }
  const db={doc:dbDoc,collection:dbCollection};
  const mcp={async callTool(server,tool,input){
    const data=await api(`/api/integrations/${encodeURIComponent(server)}/${encodeURIComponent(tool)}`,{method:'POST',body:JSON.stringify(input||{})});
    return {payload:data.payload,ok:true,server:data.server};
  }};
  async function coach(prompt,opts={}){
    const data=await api('/api/coach',{method:'POST',signal:opts.signal,body:JSON.stringify({prompt})});
    if(typeof opts.onText==='function')opts.onText({text:data.text});
    return {text:data.text,truncated:!!data.truncated};
  }
  window.claude={async use(name){if(name==='mcp')return mcp;if(name==='db')return db;if(name==='sample')return coach;if(name==='permissions')return {request:async()=>true};if(name==='downloads')return null;return null;}};
})();

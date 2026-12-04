'use client';
import { useEffect, useState } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';

export default function Home() {
  const [client,setClient]=useState<SupabaseClient|null>(null); const [email,setEmail]=useState(''); const [busy,setBusy]=useState(false); const [message,setMessage]=useState(''); const [signed,setSigned]=useState(false);
  useEffect(()=>{ const c=createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!); setClient(c); c.auth.getSession().then(({data})=>setSigned(!!data.session)); const {data:{subscription}}=c.auth.onAuthStateChange((_e,s)=>setSigned(!!s)); return ()=>subscription.unsubscribe(); },[]);
  async function signIn(e:React.FormEvent){e.preventDefault();if(!client)return;setBusy(true);setMessage('');const {error}=await client.auth.signInWithOtp({email,options:{emailRedirectTo:location.origin}});setMessage(error?error.message:'Check your email for your secure sign-in link.');setBusy(false);}
  async function signOut(){await client?.auth.signOut();setSigned(false)}
  return <main style={{minHeight:'100vh',padding:24,boxSizing:'border-box',display:'grid',placeItems:'center'}}>
    <section style={{width:'min(100%,760px)',background:'#151e29',border:'1px solid #2b3949',borderRadius:20,padding:24,boxSizing:'border-box'}}>
      <div style={{fontSize:12,letterSpacing:2,color:'#91a5ba',fontWeight:700}}>YOUR RUNNING DASHBOARD</div><h1 style={{fontSize:32,margin:'8px 0'}}>Half Marathon Build</h1>
      {!signed ? <><p style={{color:'#b8c6d4',lineHeight:1.6}}>Sign in with your email to open your private training dashboard. Your data is stored in your own account.</p><form onSubmit={signIn} style={{display:'flex',gap:10,flexWrap:'wrap'}}><input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email address" style={{flex:'1 1 240px',padding:13,borderRadius:10,border:'1px solid #46576a',background:'#0d141d',color:'white'}}/><button disabled={busy} style={{padding:'13px 18px',border:0,borderRadius:10,background:'#b4e2cf',color:'#102018',fontWeight:700}}>{busy?'Sending…':'Send sign-in link'}</button></form>{message&&<p style={{color:'#b4e2cf'}}>{message}</p>}</> : <><p style={{color:'#b8c6d4'}}>You’re signed in. Open your dashboard below.</p><div style={{display:'flex',gap:12,flexWrap:'wrap'}}><a href="/app.html" style={{padding:'13px 18px',borderRadius:10,background:'#b4e2cf',color:'#102018',fontWeight:700,textDecoration:'none'}}>Open training dashboard</a><a href="/settings" style={{padding:'13px 18px',borderRadius:10,border:'1px solid #46576a',color:'#eef3f8',textDecoration:'none'}}>Connections & settings</a><button onClick={signOut} style={{padding:'13px 18px',borderRadius:10,border:'1px solid #46576a',background:'transparent',color:'#eef3f8'}}>Sign out</button></div></>}
      <p style={{fontSize:12,color:'#8294a6',marginTop:24}}>Private beta · Connectors require your own API authorisation. Garmin integration is pending eligible API access.</p>
    </section>
  </main>;
}

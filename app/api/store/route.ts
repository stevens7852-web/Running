import { currentUser, supabaseAdmin } from '@/lib/supabase-server';
import { NextResponse } from 'next/server';
export const runtime='nodejs';
export async function GET(req:Request){
 const {supabase,user}=await currentUser(); if(!user)return NextResponse.json({error:'Sign in required'},{status:401});
 const u=new URL(req.url),collection=u.searchParams.get('collection'),doc=u.searchParams.get('doc');
 if(collection==='__connection_status'){const admin=supabaseAdmin();const {data}=await admin.from('user_integrations').select('provider').eq('user_id',user.id);return NextResponse.json({strava:(data||[]).some(x=>x.provider==='strava')});}
 if(!collection)return NextResponse.json({error:'collection required'},{status:400});
 if(doc){const {data,error}=await supabase.from('app_documents').select('payload').eq('user_id',user.id).eq('collection',collection).eq('doc_id',doc).maybeSingle();if(error)return NextResponse.json({error:error.message},{status:500});return NextResponse.json({exists:!!data,data:data?.payload??null});}
 const {data,error}=await supabase.from('app_documents').select('doc_id,payload').eq('user_id',user.id).eq('collection',collection);if(error)return NextResponse.json({error:error.message},{status:500});return NextResponse.json({docs:(data||[]).map(x=>({id:x.doc_id,data:x.payload}))});
}
export async function POST(req:Request){
 const {supabase,user}=await currentUser();if(!user)return NextResponse.json({error:'Sign in required'},{status:401});
 const b=await req.json().catch(()=>({}));if(!b.collection||!b.doc||b.payload===undefined)return NextResponse.json({error:'collection, doc and payload required'},{status:400});
 const {error}=await supabase.from('app_documents').upsert({user_id:user.id,collection:b.collection,doc_id:b.doc,payload:b.payload,updated_at:new Date().toISOString()},{onConflict:'user_id,collection,doc_id'});
 if(error)return NextResponse.json({error:error.message},{status:500});return NextResponse.json({ok:true});
}

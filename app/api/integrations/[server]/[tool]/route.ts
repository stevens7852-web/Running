import { stravaFetch, normaliseActivity } from '@/lib/strava';
import { currentUser } from '@/lib/supabase-server';
import { NextResponse } from 'next/server';
export const runtime='nodejs';
export async function POST(req:Request,{params}:{params:Promise<{server:string;tool:string}>}){
 const {user}=await currentUser();if(!user)return NextResponse.json({error:{code:'server_not_connected',message:'Sign in required.'},server:'Strava'},{status:401});
 const {server,tool}=await params;const input=await req.json().catch(()=>({}));
 if(server.toLowerCase()==='garmin')return NextResponse.json({error:{code:'server_not_connected',message:'Garmin developer API access has not been configured for this deployment.'},server:'Garmin'},{status:503});
 if(server.toLowerCase()!=='strava')return NextResponse.json({error:{code:'server_not_found',message:'Unknown integration.'},server},{status:404});
 try{
  let payload:any;
  if(tool==='list_activities'){
   const after=input.range_start?Math.floor(new Date(input.range_start).getTime()/1000):undefined;const before=input.range_end?Math.floor(new Date(input.range_end).getTime()/1000):undefined;
   const raw=await stravaFetch('/athlete/activities',{after,before,per_page:Math.min(Number(input.first)||100,200),page:1});payload={activities:raw.map(normaliseActivity),page_info:{has_next_page:false}};
  } else if(tool==='get_activity'){
   const raw=await stravaFetch(`/activities/${encodeURIComponent(input.activity_id)}`);payload=normaliseActivity(raw);
  } else if(tool==='get_activity_performance'){
   const id=encodeURIComponent(input.activity_id);const [a,laps]=await Promise.all([stravaFetch(`/activities/${id}`),stravaFetch(`/activities/${id}/laps`)]);
   payload={...normaliseActivity(a),average_heartrate:a.average_heartrate,max_heartrate:a.max_heartrate,laps:(laps||[]).map((l:any)=>({distance:l.distance,moving_time:l.moving_time,avg_speed:l.average_speed,avg_hr:l.average_heartrate,avg_cadence:l.average_cadence}))};
  } else if(tool==='get_gear'){
   const athlete=await stravaFetch('/athlete');const gear=await Promise.all((athlete.shoes||[]).map(async(g:any)=>{try{const d=await stravaFetch(`/gear/${encodeURIComponent(g.id)}`);return {gear_id:{id:d.id},brand:d.brand_name,model_name:d.model_name,total_distance:d.distance,retired:d.retired,name:d.name};}catch{return null;}}));payload={gear:gear.filter(Boolean)};
  } else if(tool==='get_athlete_best_efforts'){
   payload={efforts:[]};
  } else {
   return NextResponse.json({error:{code:'tool_error',message:`Strava action ${tool} is not implemented in this web build yet.`},server:'Strava'},{status:501});
  }
  return NextResponse.json({payload,ok:true,server:'Strava'});
 }catch(e:any){const status=e?.status||502;const code=status===401?'needs_reauth':status===429?'rate_limited':'tool_error';return NextResponse.json({error:{code,message:e?.message||'Strava request failed'},server:'Strava'},{status});}
}

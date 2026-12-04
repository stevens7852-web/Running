import { currentUser, supabaseAdmin } from './supabase-server';

export async function stravaToken() {
  const { user } = await currentUser();
  if (!user) throw Object.assign(new Error('Sign in is required.'), { status: 401 });
  const admin = supabaseAdmin();
  const { data, error } = await admin.from('user_integrations').select('access_token,refresh_token,expires_at').eq('user_id', user.id).eq('provider','strava').maybeSingle();
  if (error || !data) throw Object.assign(new Error('Strava is not connected. Connect it in Settings.'), { status: 409 });
  if (Number(data.expires_at) * 1000 < Date.now() + 60_000) {
    const body = new URLSearchParams({ client_id: process.env.STRAVA_CLIENT_ID!, client_secret: process.env.STRAVA_CLIENT_SECRET!, grant_type: 'refresh_token', refresh_token: data.refresh_token });
    const refreshed = await fetch('https://www.strava.com/oauth/token', { method:'POST', headers:{'content-type':'application/x-www-form-urlencoded'}, body });
    if (!refreshed.ok) throw Object.assign(new Error('Strava authorisation expired. Disconnect and reconnect Strava.'), { status: 401 });
    const tokens = await refreshed.json();
    await admin.from('user_integrations').update({ access_token:tokens.access_token, refresh_token:tokens.refresh_token, expires_at:tokens.expires_at, updated_at:new Date().toISOString() }).eq('user_id',user.id).eq('provider','strava');
    return tokens.access_token as string;
  }
  return data.access_token as string;
}

export async function stravaFetch(path: string, params: Record<string,string|number|undefined> = {}) {
  const token = await stravaToken();
  const url = new URL(`https://www.strava.com/api/v3${path}`);
  Object.entries(params).forEach(([k,v]) => { if (v !== undefined && v !== '') url.searchParams.set(k,String(v)); });
  const response = await fetch(url, { headers:{ Authorization:`Bearer ${token}` }, cache:'no-store' });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(data.message || `Strava API returned ${response.status}`), { status:response.status, data });
  return data;
}

export function normaliseActivity(a: any) {
  const sport = a.sport_type || a.type || 'Run';
  const sportMap: Record<string,string> = { Run:'Run', TrailRun:'TrailRun', VirtualRun:'VirtualRun', WeightTraining:'WeightTraining', Workout:'Workout', Crossfit:'Crossfit', HIIT:'HighIntensityIntervalTraining' };
  return {
    id:a.id, name:a.name, start_local:a.start_date_local || a.start_date, sport_type:sportMap[sport] || sport,
    description:a.description || '', gear_id:a.gear_id || null,
    summary:{ distance:(a.distance||0)/1000, moving_time:a.moving_time||0, avg_pace:a.average_speed?1000/a.average_speed:null,
      elevation_gain:a.total_elevation_gain||0, relative_effort:a.relative_effort??null, avg_cadence:a.average_cadence??null,
      average_heartrate:a.average_heartrate??null, max_heartrate:a.max_heartrate??null }
  };
}

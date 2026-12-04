import OpenAI from 'openai';
import { currentUser } from '@/lib/supabase-server';
import { NextResponse } from 'next/server';
export const runtime = 'nodejs';
export async function POST(req: Request) {
  const { user } = await currentUser();
  if (!user) return NextResponse.json({error:'Sign in required.'},{status:401});
  if (!process.env.OPENAI_API_KEY) return NextResponse.json({error:'AI coach is not configured. Add OPENAI_API_KEY on the hosting platform.'},{status:503});
  const body = await req.json().catch(()=>({}));
  const prompt = typeof body.prompt === 'string' ? body.prompt.slice(0,50000) : '';
  if (!prompt) return NextResponse.json({error:'Prompt is required.'},{status:400});
  try {
    const client = new OpenAI({apiKey:process.env.OPENAI_API_KEY});
    const response = await client.responses.create({model:process.env.OPENAI_MODEL || 'gpt-6.2-astra',input:prompt});
    return NextResponse.json({text:response.output_text || 'The coach did not return a text response.',truncated:false});
  } catch (e:any) { return NextResponse.json({error:e?.message || 'AI coach request failed.'},{status:502}); }
}

import { NextRequest, NextResponse } from 'next/server';
import { getPool } from '@/lib/trusted-results/db';
import { hashReporterPassword, normalizeReporterEmail, validateReporterEmail, validateReporterPassword } from '@/lib/trusted-results/reporter-auth';
import { setSessionCookie } from '@/lib/trusted-results/session';
import { NIGERIAN_STATES } from '@/data/locations';

export async function POST(req: NextRequest) {
  let b: Record<string, unknown>; try { b = await req.json(); } catch { return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 }); }
  const email=normalizeReporterEmail(b.email), password=b.password, displayName=typeof b.displayName === 'string' ? b.displayName.trim() : '';
  const state=typeof b.state === 'string' ? b.state.trim().slice(0,100) : '';
  if (!validateReporterEmail(email) || !validateReporterPassword(password) || displayName.length < 2 || displayName.length > 120 || !NIGERIAN_STATES.includes(state)) return NextResponse.json({ error: 'Valid email, 12 character password, displayName and a Nigerian state are required' }, { status:400 });
  try {
    const r=await getPool().query(`INSERT INTO tr_users(email,display_name,password_hash,role,status,state,lga,ward)
      VALUES($1,$2,$3,'subscriber','approved',$4,$5,$6) RETURNING id,display_name`, [email,displayName,hashReporterPassword(password),state, typeof b.lga === 'string' ? b.lga.trim().slice(0,100) || null : null, typeof b.ward === 'string' ? b.ward.trim().slice(0,100) || null : null]);
    const user=r.rows[0], payload={userId:String(user.id),role:'subscriber' as const,displayName:String(user.display_name),issuedAt:Math.floor(Date.now()/1000)};
    const res=NextResponse.json({ userId:payload.userId,role:payload.role,displayName:payload.displayName,messagingAccess:'pending-geography-verification' },{status:201}); setSessionCookie(res,payload); return res;
  } catch (e: unknown) { if ((e as {code?:string}).code === '23505') return NextResponse.json({error:'Email is already registered'},{status:409}); return NextResponse.json({error:'Registration unavailable'},{status:503}); }
}
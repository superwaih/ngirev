import { NextRequest, NextResponse } from 'next/server';
import { getPool } from '@/lib/trusted-results/db';
import { normalizeReporterEmail, validateReporterPassword, verifyReporterPassword } from '@/lib/trusted-results/reporter-auth';
import { setSessionCookie } from '@/lib/trusted-results/session';
export async function POST(req: NextRequest) {
 let b:Record<string,unknown>; try {b=await req.json();} catch{return NextResponse.json({error:'Invalid JSON body'},{status:400});}
 const email=normalizeReporterEmail(b.email), password=b.password;
 if(!validateReporterPassword(password)) return NextResponse.json({error:'Invalid credentials'},{status:401});
 try { const r=await getPool().query(`SELECT id,display_name,password_hash,role FROM tr_users WHERE lower(email)=$1 AND status='approved' AND role='subscriber' LIMIT 1`,[email]); const u=r.rows[0];
 if(!u || !u.password_hash || !verifyReporterPassword(password,String(u.password_hash))) return NextResponse.json({error:'Invalid credentials'},{status:401});
 const p={userId:String(u.id),role:'subscriber' as const,displayName:String(u.display_name),issuedAt:Math.floor(Date.now()/1000)}; const res=NextResponse.json({userId:p.userId,role:p.role,displayName:p.displayName});setSessionCookie(res,p);return res;
 } catch {return NextResponse.json({error:'Sign-in unavailable'},{status:503});}
}
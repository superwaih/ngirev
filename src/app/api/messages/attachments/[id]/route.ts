import { NextRequest, NextResponse } from 'next/server';
import { requireLiveMessagingSession } from '@/lib/messaging/auth'; import { canAccess, pool } from '@/lib/messaging/service';
export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
 const { id }=await context.params; const a=await requireLiveMessagingSession(req); if(!a.ok)return a.response; const db=pool();
 const r=await db.query(`SELECT a.*,m.conversation_id FROM tr_message_attachments a JOIN tr_messages m ON m.id=a.message_id WHERE a.id=$1`,[id]);
 if(!r.rowCount||!await canAccess(db,r.rows[0].conversation_id,a.session))return NextResponse.json({error:'Not found'},{status:404});
 const x=r.rows[0]; return new NextResponse(x.data,{headers:{'Content-Type':x.mime_type,'Content-Length':String(x.file_size_bytes),'Content-Disposition':`attachment; filename="${String(x.filename).replaceAll('"','')}"`}});
}
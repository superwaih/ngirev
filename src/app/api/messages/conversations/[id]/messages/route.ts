import { randomUUID } from 'node:crypto';import { NextRequest,NextResponse } from 'next/server';
import { requireLiveMessagingSession } from '@/lib/messaging/auth';
import { canAccess,messageJson,pool } from '@/lib/messaging/service';
import { withTx } from '@/lib/trusted-results/db';
export async function GET(req:NextRequest,context:{params:Promise<{id:string}>}){const params=await context.params;const a=await requireLiveMessagingSession(req);if(!a.ok)return a.response;try{const db=pool();if(!await canAccess(db,params.id,a.session))return NextResponse.json({error:'Forbidden'},{status:403});const r=await db.query(`SELECT m.*,u.display_name,u.role,'[]'::json reactions,'[]'::json receipts,NULL::json attachment FROM tr_messages m JOIN tr_users u ON u.id=m.sender_id WHERE m.conversation_id=$1 ORDER BY m.created_at DESC LIMIT 100`,[params.id]);return NextResponse.json({messages:r.rows.reverse().map(messageJson)})}catch{return NextResponse.json({error:'Messaging unavailable'},{status:503})}}
export async function POST(req:NextRequest,context:{params:Promise<{id:string}>}){
  const params=await context.params;
  const a=await requireLiveMessagingSession(req);
  if(!a.ok)return a.response;
  let b:Record<string,unknown>;
  try{b=await req.json()}catch{return NextResponse.json({error:'Invalid JSON body'},{status:400})}
  const body=typeof b.body==='string'?b.body.trim():'';
  const clientId=typeof b.clientId==='string'?b.clientId.slice(0,128):randomUUID();
  const replyValue=b.replyToId??b.replyTo;
  const replyToId=typeof replyValue==='string'?replyValue:null;
  if(!body||body.length>4000)return NextResponse.json({error:'body is required and must not exceed 4000 characters'},{status:400});
  if(replyToId&&!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(replyToId))return NextResponse.json({error:'Invalid reply message'},{status:400});
  try{
    const result=await withTx(async db=>{
      if(!await canAccess(db,params.id,a.session))return {kind:'forbidden'} as const;
      const inserted=await db.query(
        `INSERT INTO tr_messages(conversation_id,sender_id,body,client_id,reply_to_id)
         SELECT $1,$2,$3,$4,$5::uuid
          WHERE $5::uuid IS NULL OR EXISTS(
            SELECT 1 FROM tr_messages reply
             WHERE reply.id=$5::uuid AND reply.conversation_id=$1
          )
         ON CONFLICT(sender_id,client_id) WHERE client_id IS NOT NULL DO NOTHING
         RETURNING *`,
        [params.id,a.session.userId,body,clientId,replyToId],
      );
      if(inserted.rows[0]){
        await db.query(`SELECT pg_notify('tr_message_created',$1)`,[
          JSON.stringify({messageId:inserted.rows[0].id,conversationId:params.id}),
        ]);
        return {kind:'ok',row:inserted.rows[0],created:true} as const;
      }
      const identity=await db.query(
        `SELECT id,conversation_id FROM tr_messages
          WHERE sender_id=$1 AND client_id=$2`,
        [a.session.userId,clientId],
      );
      if(identity.rows[0]?.conversation_id&&String(identity.rows[0].conversation_id)!==params.id){
        return {kind:'conflict'} as const;
      }
      if(identity.rows[0]){
        const existing=await db.query(
          `SELECT * FROM tr_messages
            WHERE id=$1 AND sender_id=$2 AND client_id=$3 AND conversation_id=$4`,
          [identity.rows[0].id,a.session.userId,clientId,params.id],
        );
        if(existing.rows[0])return {kind:'ok',row:existing.rows[0],created:false} as const;
      }
      return {kind:'invalid-reply'} as const;
    });
    if(result.kind==='forbidden')return NextResponse.json({error:'Forbidden'},{status:403});
    if(result.kind==='conflict')return NextResponse.json({error:'clientId was already used for another conversation'},{status:409});
    if(result.kind==='invalid-reply')return NextResponse.json({error:'Reply message does not belong to this conversation'},{status:400});
    const x=result.row;
    return NextResponse.json(messageJson({...x,display_name:a.session.displayName,role:a.session.role,reactions:[],receipts:[],attachment:null}),{status:result.created?201:200});
  }catch{return NextResponse.json({error:'Unable to send message'},{status:503})}
}
import { NextRequest, NextResponse } from 'next/server';
import { requireLiveMessagingSession } from '@/lib/messaging/auth';
import { activeScope, pool, scopesOverlap, userScopes } from '@/lib/messaging/service';
import { withTx } from '@/lib/trusted-results/db';
const uuid=/^[0-9a-f]{8}-[0-9a-f-]{27}$/i;
export async function GET(req:NextRequest){ return (await import('../bootstrap/route')).GET(req); }
export async function POST(req:NextRequest) {
 const a=await requireLiveMessagingSession(req);if(!a.ok)return a.response; let b:Record<string,unknown>;try{b=await req.json()}catch{return NextResponse.json({error:'Invalid JSON body'},{status:400})}
 const type=typeof b.type==='string'?b.type:(b.kind==='group'?'group':b.kind==='direct'?'direct':''); const title=typeof b.title==='string'?b.title.trim():'';
 const ids=Array.isArray(b.memberIds)?b.memberIds.filter(x=>typeof x==='string'&&uuid.test(x)).slice(0,99):[];
 if(!['direct','group','channel'].includes(type)||title.length>160||(type!=='direct'&&title.length<1)|| (type==='direct'&&ids.length!==1) || (type==='group'&&ids.length<1))return NextResponse.json({error:'Invalid conversation fields or member count'},{status:400});
 try {const result=await withTx(async db=>{const scope=await activeScope(db,a.session); const all=[...new Set([a.session.userId,...ids])];
 const users=await db.query(`SELECT id FROM tr_users WHERE id=ANY($1::uuid[]) AND status='approved'`,[all]);if(users.rowCount!==all.length)throw new Error('member');
 const creatorScopes=await userScopes(db,a.session.userId);if(!creatorScopes.length)throw new Error('scope');for(const id of ids){const candidate=await userScopes(db,id);if(!candidate.some(x=>creatorScopes.some(y=>scopesOverlap(x,y))))throw new Error('scope');}
 const electionId=typeof b.electionId==='string'?b.electionId.slice(0,100):null;if(electionId&&a.session.role==='eyewitness'){const valid=await db.query('SELECT 1 FROM tr_reporter_assignments WHERE user_id=$1 AND election_id=$2 AND active',[a.session.userId,electionId]);if(!valid.rowCount)throw new Error('election');}
 const c=await db.query(`INSERT INTO tr_conversations(type,title,description,state,lga,ward,election_id,created_by) VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,[type,title||null,typeof b.description==='string'?b.description.slice(0,1000)||null:null,scope.state,scope.lga,scope.ward,electionId,a.session.userId]);
 for(const id of all)await db.query(`INSERT INTO tr_conversation_members(conversation_id,user_id,member_role) VALUES($1,$2,$3)`,[c.rows[0].id,id,id===a.session.userId?'owner':'member']);return c.rows[0]});return NextResponse.json({id:result.id,type:result.type,title:result.title,description:result.description,status:result.status,state:result.state,lga:result.lga,ward:result.ward,electionId:result.election_id,members:[],lastMessage:null,unreadCount:0,updatedAt:result.updated_at,canManage:true},{status:201});
 }catch{return NextResponse.json({error:'Unable to create conversation'},{status:403})}
}
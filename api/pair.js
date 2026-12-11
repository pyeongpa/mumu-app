const { Pool } = require('@neondatabase/serverless');
const crypto = require('node:crypto');
const COOKIE='mumu_device_v141';
const MAX_AGE=60*60*24*180;
const hash=t=>crypto.createHash('sha256').update(t).digest('hex');
const json=(res,status,obj)=>{res.status(status).setHeader('Cache-Control','no-store').json(obj)};
const cookieOf=req=>{const str=req.headers.cookie||'';return str.split(';').map(x=>x.trim()).find(x=>x.startsWith(COOKIE+'='))?.slice(COOKIE.length+1)||''};
const authCookie=(res,t)=>res.setHeader('Set-Cookie',`${COOKIE}=${t}; HttpOnly; Secure; SameSite=Lax; Path=/api; Max-Age=${MAX_AGE}`);
const error=(msg,status=400)=>{const e=new Error(msg);e.status=status;throw e};
module.exports=async function(req,res){
 if(!['GET','POST'].includes(req.method))return json(res,405,{error:'지원하지 않는 요청이에요.'});
 if(!process.env.DATABASE_URL)return json(res,503,{error:'데이터베이스 연결이 준비되지 않았어요.'});
 const pool=new Pool({connectionString:process.env.DATABASE_URL,max:1});let db;
 try{
  db=await pool.connect();await db.query('BEGIN');
  let token=cookieOf(req),user=null;
  if(token&&/^[a-f0-9]{64}$/.test(token)){
   const r=await db.query('SELECT user_id FROM mumu_device_sessions WHERE token_hash=$1',[hash(token)]);
   user=r.rows[0]?.user_id;
  }
  if(!user){
   user=crypto.randomUUID();token=crypto.randomBytes(32).toString('hex');
   await db.query('INSERT INTO mumu_users(id) VALUES($1)',[user]);
   await db.query('INSERT INTO mumu_device_sessions(user_id,token_hash) VALUES($1,$2)',[user,hash(token)]);
   authCookie(res,token);
  }
  const body=typeof req.body==='string'?JSON.parse(req.body||'{}'):(req.body||{});
  const action=req.method==='GET'?'status':body.action;
  const current=async()=>{
   const r=await db.query("SELECT id,user_a_id,user_b_id,connected_at FROM mumu_couples WHERE status='active' AND (user_a_id=$1 OR user_b_id=$1) LIMIT 1",[user]);
   return r.rows[0]||null;
  };
  let result={};
  if(action==='status'){
   const couple=await current();
   const issued=await db.query("SELECT id,connection_code,expires_at,status,requester_id FROM mumu_connection_requests WHERE creator_id=$1 AND status IN ('waiting','pending') AND expires_at>NOW() ORDER BY created_at DESC LIMIT 1",[user]);
   const requested=await db.query("SELECT status,creator_id FROM mumu_connection_requests WHERE requester_id=$1 AND status IN ('pending','approved','rejected','cancelled') ORDER BY created_at DESC LIMIT 1",[user]);
   let myNickname=null,partnerNickname=null;
   if(couple){const names=await db.query('SELECT id,nickname FROM mumu_users WHERE id=ANY($1::uuid[])',[[couple.user_a_id,couple.user_b_id]]);
    for(const item of names.rows){if(item.id===user)myNickname=item.nickname;else partnerNickname=item.nickname;}}
   result={connected:!!couple,coupleId:couple?.id||null,myNickname,partnerNickname,code:issued.rows[0]?.connection_code||null,expiresAt:issued.rows[0]?.expires_at||null,pendingApproval:issued.rows[0]?.status==='pending',requesterId:issued.rows[0]?.requester_id||null,requestStatus:requested.rows[0]?.status||null};
  }else if(action==='love_save'){
   const answers=body.answers;
   if(!Array.isArray(answers)||answers.length!==12||!answers.every(v=>Number.isInteger(v)&&v>=0&&v<=3))error('연애 성향 테스트 응답이 올바르지 않아요.');
   await db.query(`INSERT INTO mumu_love_results(user_id,answers,updated_at) VALUES($1,$2::jsonb,NOW()) ON CONFLICT(user_id) DO UPDATE SET answers=EXCLUDED.answers,updated_at=NOW()`,[user,JSON.stringify(answers)]);
   result={saved:true};
  }else if(action==='love_status'){
   const couple=await current();
   if(!couple){result={connected:false,partnerCompleted:false,partnerAnswers:null};}
   else{
    const other=couple.user_a_id===user?couple.user_b_id:couple.user_a_id;
    const r=await db.query('SELECT answers FROM mumu_love_results WHERE user_id=$1',[other]);
    const answers=r.rows[0]?.answers;
    result={connected:true,partnerCompleted:Array.isArray(answers)&&answers.length===12,partnerAnswers:Array.isArray(answers)&&answers.length===12?answers:null};
   }
  }else if(action==='profile'){
   if(!(await current()))error('커플 연결 후 애칭을 저장할 수 있어요.',409);
   const nickname=String(body.nickname||'').trim();
   if(!nickname||[...nickname].length>10)error('애칭은 1~10자로 입력해 주세요.');
   await db.query('UPDATE mumu_users SET nickname=$1 WHERE id=$2',[nickname,user]);
   const couple=await current();const other=couple.user_a_id===user?couple.user_b_id:couple.user_a_id;
   const p=await db.query('SELECT nickname FROM mumu_users WHERE id=$1',[other]);
   result={saved:true,myNickname:nickname,partnerNickname:p.rows[0]?.nickname||null};
  }else if(action==='create'){
   if(await current())error('이미 커플로 연결되어 있어요.');
   await db.query("UPDATE mumu_connection_requests SET status='cancelled' WHERE creator_id=$1 AND status IN ('waiting','pending')",[user]);
   let code,inserted=false;
   for(let i=0;i<8&&!inserted;i++){
    code=String(crypto.randomInt(0,1000000)).padStart(6,'0');
    const r=await db.query("INSERT INTO mumu_connection_requests(creator_id,connection_code,expires_at) VALUES($1,$2,NOW()+INTERVAL '10 minutes') ON CONFLICT(connection_code) DO NOTHING RETURNING id",[user,code]);
    inserted=!!r.rowCount;
   }
   if(!inserted)error('코드 생성에 실패했어요. 다시 시도해 주세요.',503);
   result={code,expiresMinutes:10};
  }else if(action==='request'){
   if(await current())error('이미 커플로 연결되어 있어요.');
   const code=String(body.code||'').replace(/\D/g,'');
   if(!/^\d{6}$/.test(code))error('6자리 연결 코드를 입력해 주세요.');
   const attempts=await db.query("SELECT COUNT(*)::int AS n FROM mumu_pair_attempts WHERE user_id=$1 AND attempted_at>NOW()-INTERVAL '10 minutes'",[user]);
   if(attempts.rows[0].n>=5)error('요청 횟수가 많아요. 10분 뒤 다시 시도해 주세요.',429);
   await db.query('INSERT INTO mumu_pair_attempts(user_id) VALUES($1)',[user]);
   const r=await db.query("SELECT id,creator_id FROM mumu_connection_requests WHERE connection_code=$1 AND status='waiting' AND expires_at>NOW() FOR UPDATE",[code]);
   if(!r.rowCount)error('유효하지 않거나 만료된 코드예요.',404);
   if(r.rows[0].creator_id===user)error('내 코드는 입력할 수 없어요.');
   const prior=await db.query("SELECT 1 FROM mumu_connection_requests WHERE requester_id=$1 AND status='pending' AND expires_at>NOW() LIMIT 1",[user]);
   if(prior.rowCount)error('이미 기다리고 있는 연결 요청이 있어요.');
   await db.query("UPDATE mumu_connection_requests SET requester_id=$1,status='pending' WHERE id=$2",[user,r.rows[0].id]);
   result={pending:true};
  }else if(action==='approve'){
   await db.query('SELECT pg_advisory_xact_lock(815142)');
   const r=await db.query("SELECT id,requester_id FROM mumu_connection_requests WHERE creator_id=$1 AND status='pending' AND expires_at>NOW() FOR UPDATE",[user]);
   if(!r.rowCount)error('승인할 연결 요청이 없거나 만료되었어요.',404);
   const other=r.rows[0].requester_id;
   const clash=await db.query("SELECT 1 FROM mumu_couples WHERE status='active' AND (user_a_id=ANY($1::uuid[]) OR user_b_id=ANY($1::uuid[])) LIMIT 1",[[user,other]]);
   if(clash.rowCount)error('이미 다른 연결이 존재해요.',409);
   const c=await db.query("INSERT INTO mumu_couples(user_a_id,user_b_id) VALUES($1,$2) RETURNING id",[user,other]);
   await db.query("UPDATE mumu_connection_requests SET status='approved' WHERE id=$1",[r.rows[0].id]);
   result={connected:true,coupleId:c.rows[0].id};
  }else if(action==='reject'){
   await db.query("UPDATE mumu_connection_requests SET status='rejected' WHERE creator_id=$1 AND status='pending'",[user]);result={rejected:true};
  }else if(action==='unlink'){
   await db.query("UPDATE mumu_couples SET status='disconnected',disconnected_at=NOW() WHERE status='active' AND (user_a_id=$1 OR user_b_id=$1)",[user]);result={connected:false};
  }else error('알 수 없는 요청이에요.');
  await db.query('COMMIT');return json(res,200,result);
 }catch(e){if(db)await db.query('ROLLBACK').catch(()=>{});console.error('MUMU pair:',e.message);return json(res,e.status||500,{error:e.status?e.message:'서버 처리 중 오류가 발생했어요.'});}
 finally{db?.release();await pool.end().catch(()=>{});}
};

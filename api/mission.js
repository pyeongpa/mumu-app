const {Pool}=require('@neondatabase/serverless');
const crypto=require('node:crypto');
const COOKIE='mumu_device_v141';
const hash=t=>crypto.createHash('sha256').update(t).digest('hex');
const reply=(res,code,body)=>res.status(code).setHeader('Cache-Control','no-store').json(body);
async function aiCompare(question,a,b){
 if(!process.env.OPENAI_API_KEY)return null;
 try{
  const r=await fetch('https://api.openai.com/v1/responses',{method:'POST',headers:{'Authorization':`Bearer ${process.env.OPENAI_API_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({model:process.env.MUMU_AI_MODEL||'gpt-4.1-mini',max_output_tokens:280,instructions:'너는 연인 커뮤니케이션을 돕는 MUMU 분석가야. 오직 제공된 두 사람의 실제 답변만 근거로 한국어 2~3문장, 160자 이내로 공통점과 차이점, 다정한 대화 제안을 서술해. 답변에 없는 사실이나 감정, 관계 상태를 지어내지 마. 개인 정보를 반복하지 마.',input:JSON.stringify({question,first:a,second:b})})});
  if(!r.ok)return null;const j=await r.json();const txt=(j.output||[]).flatMap(x=>x.content||[]).filter(x=>x.type==='output_text').map(x=>x.text).join('').trim();return txt.slice(0,350)||null;
 }catch(e){console.error('MUMU mission AI:',e.message);return null;}
}
module.exports=async(req,res)=>{
 if(!['GET','POST'].includes(req.method))return reply(res,405,{error:'지원하지 않는 요청입니다.'});
 if(!process.env.DATABASE_URL)return reply(res,503,{error:'데이터베이스 환경변수를 확인해 주세요.'});
 const token=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(COOKIE+'='))?.slice(COOKIE.length+1)||'';
 if(!/^[a-f0-9]{64}$/.test(token))return reply(res,401,{error:'기기 인증이 필요합니다.'});
 const pool=new Pool({connectionString:process.env.DATABASE_URL,max:1});let db;
 try{
  db=await pool.connect();
  const auth=await db.query('SELECT user_id FROM mumu_device_sessions WHERE token_hash=$1',[hash(token)]);
  const user=auth.rows[0]?.user_id;if(!user)return reply(res,401,{error:'기기 인증이 만료되었습니다.'});
  const coupleR=await db.query("SELECT id,user_a_id,user_b_id FROM mumu_couples WHERE status='active' AND (user_a_id=$1 OR user_b_id=$1) LIMIT 1",[user]);
  const couple=coupleR.rows[0];if(!couple)return reply(res,409,{error:'실제 커플 연결이 필요합니다.'});
  const body=typeof req.body==='string'?JSON.parse(req.body||'{}'):(req.body||{});
  const day=Number(req.method==='GET'?req.query.day:body.day);if(!Number.isInteger(day)||day<1||day>100)return reply(res,400,{error:'미션 날짜가 올바르지 않습니다.'});
  const type=day<=20?'objective':day<=40?'subjective':day<=60?'photo':day<=80?'draw':'custom';
  if(req.method==='POST'){
   if(body.action!=='save')return reply(res,400,{error:'잘못된 요청입니다.'});
   let answer;
   if(type==='objective'){
    if(!Number.isInteger(body.answer)||body.answer<0||body.answer>3||!Number.isInteger(body.guess)||body.guess<0||body.guess>3)return reply(res,400,{error:'객관식 답변과 예상을 선택해 주세요.'});
    answer={choice:body.answer,guess:body.guess};
   }else if(type==='subjective'){
    if(typeof body.answer!=='string'||!body.answer.trim()||body.answer.length>300)return reply(res,400,{error:'주관식 답변을 1~300자로 입력해 주세요.'});
    answer={text:body.answer.trim(),question:typeof body.question==='string'?body.question.slice(0,150):''};
   }else if(type==='photo'||type==='draw'){
    if(typeof body.image!=='string'||!/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(body.image)||body.image.length>170000)return reply(res,400,{error:'이미지를 저장할 수 없어요. 이미지를 다시 선택해 주세요.'});
    answer={image:body.image};
   }else{
    if(typeof body.answer!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(body.answer))return reply(res,400,{error:'공연 날짜를 선택해 주세요.'});
    answer={text:body.answer,question:'함께 정한 공연 날짜'};
   }
   await db.query(`INSERT INTO mumu_mission_answers(couple_id,user_id,day,mission_type,answer) VALUES($1,$2,$3,$4,$5::jsonb) ON CONFLICT(couple_id,user_id,day) DO UPDATE SET answer=EXCLUDED.answer,mission_type=EXCLUDED.mission_type,updated_at=NOW()`,[couple.id,user,day,type,JSON.stringify(answer)]);
  }
  const rows=await db.query('SELECT user_id,answer FROM mumu_mission_answers WHERE couple_id=$1 AND day=$2',[couple.id,day]);
  const mine=rows.rows.find(x=>x.user_id===user)?.answer||null;
  const partner=rows.rows.find(x=>x.user_id!==user)?.answer||null;
  if(!mine)return reply(res,200,{mineCompleted:false,partnerCompleted:!!partner,bothCompleted:false});
  if(!partner)return reply(res,200,{mineCompleted:true,partnerCompleted:false,bothCompleted:false});
  let analysis=null;
  if(type==='objective'){
   analysis=mine.guess===partner.choice?'내가 예상한 답과 상대방이 실제 선택한 답이 같아! 서로의 마음을 잘 알아가고 있어 ♡':'내 예상과 상대방의 실제 선택은 달랐어. 어떤 마음으로 골랐는지 함께 이야기해 봐 ♡';
  }else if(type==='subjective'||type==='custom'){
   const question=mine.question||partner.question||'';
   analysis=await aiCompare(question,mine.text,partner.text);
  }else analysis='두 사람이 직접 올린 '+(type==='photo'?'사진':'그림')+'이 모두 도착했어. 각자의 작품을 보며 서로의 생각을 이야기해 봐 ♡';
  return reply(res,200,{mineCompleted:true,partnerCompleted:true,bothCompleted:true,type,mine,partner,analysis,aiGenerated:(type==='subjective'||type==='custom')&&!!process.env.OPENAI_API_KEY&&!!analysis});
 }catch(e){console.error('MUMU mission:',e.message);return reply(res,500,{error:'미션 서버 처리 중 오류가 발생했습니다.'});}
 finally{if(db)db.release();await pool.end();}
};

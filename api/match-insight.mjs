const cors={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'};
const reply=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:cors});
export default async function handler(request){
 if(request.method!=='POST')return reply({error:'method'},405);
 if(!process.env.OPENAI_API_KEY)return reply({error:'ai_unconfigured'},503);
 let data;try{data=await request.json()}catch{return reply({error:'invalid'},400)}
 const {day,answer,other,matched}=data||{};
 if(!Number.isInteger(day)||day<1||day>100||typeof answer!=='string'||typeof other!=='string'||answer.length>180||other.length>180||typeof matched!=='boolean')return reply({error:'invalid'},400);
 const instructions=`너는 연애 초기 커플 앱 '무무'의 한국어 에디터야. 두 선택지를 바탕으로 친근한 반말로 오늘의 추가 미션과 판정 기록을 작성해.
 analysis: 3~5문장, 170~300자. 내가 예상한 답과 상대방이 선택한 답의 일치/차이를 구체적으로 해석하되 성격을 진단하거나 상대방의 속마음을 단정하지 마.
 mission: 1~2문장, 원래 선택지를 그대로 반복하지 말고 실제로 해볼 수 있는 새로운 활동을 추천해. 여행/산책/별/음식 등 장소가 어울리면 대한민국 내 실재하는 공공 관광지 1곳을 추천해. 예: 강릉 안목해변, 여수 해양공원, 서울 낙산공원, 경주 황리단길. 운영시간이나 실시간 상황은 단정하지 마. 답변과 관련 없는 여행 추천은 피하고 활동을 다양화해.
 detail: 1~2문장, 구체적인 실행 팁.
 반드시 JSON object: analysis,mission,detail 각 문자열.`;
 try{
  const res=await fetch('https://api.openai.com/v1/responses',{method:'POST',headers:{Authorization:'Bearer '+process.env.OPENAI_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({model:process.env.MUMU_AI_MODEL||'gpt-4.1-mini',store:false,instructions,input:JSON.stringify({day,expected:answer,partnerSelected:other,matched}),max_output_tokens:700,text:{format:{type:'json_schema',name:'mumu_match_insight',strict:true,schema:{type:'object',properties:{analysis:{type:'string'},mission:{type:'string'},detail:{type:'string'}},required:['analysis','mission','detail'],additionalProperties:false}}}}),signal:AbortSignal.timeout(13000)});
  if(!res.ok)return reply({error:'unavailable'},502);
  const obj=await res.json();
  const raw=obj.output?.flatMap(x=>x.content||[]).find(x=>x.type==='output_text')?.text;
  const v=JSON.parse(raw);
  if(!v||!['analysis','mission','detail'].every(k=>typeof v[k]==='string'&&v[k].length>=12&&v[k].length<=600))return reply({error:'invalid_output'},502);
  return reply(v);
 }catch{return reply({error:'unavailable'},502)}
}

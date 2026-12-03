const reply=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}});
export default async function handler(req){
 if(req.method!=='POST')return reply({error:'method'},405);
 if(!process.env.OPENAI_API_KEY)return reply({error:'not_configured'},503);
 let d;try{d=await req.json()}catch{return reply({error:'invalid_json'},400)}
 if(!d||![d.title,d.era,d.mine,d.partner].every(x=>typeof x==='string'&&x.length<=120)||!Array.isArray(d.chapters)||d.chapters.length!==3||d.chapters.some(x=>typeof x!=='string'||x.length>450))return reply({error:'invalid'},400);
 try{
  const instructions='너는 커플 앱 무무의 전생 이야기 작가야. 전생은 실제 사실이 아닌 재미있는 창작 이야기임을 전제로, 입력의 시대·두 사람의 서로 다른 직업·사건을 유지하고 첫 만남, 운명을 바꾼 사건, 다시 만난 이유를 자연스러운 한국어 반말 동화체로 각각 2~3문장씩 써. 과장된 운명 단정이나 성격 진단은 하지 마. JSON object로 chapters 문자열 배열 정확히 3개만 출력해.';
  const r=await fetch('https://api.openai.com/v1/responses',{method:'POST',headers:{Authorization:'Bearer '+process.env.OPENAI_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({model:process.env.MUMU_AI_MODEL||'gpt-4.1-mini',store:false,instructions,input:JSON.stringify(d),max_output_tokens:650,text:{format:{type:'json_schema',name:'past_life',strict:true,schema:{type:'object',properties:{chapters:{type:'array',items:{type:'string'}}},required:['chapters'],additionalProperties:false}}}}),signal:AbortSignal.timeout(12000)});
  if(!r.ok)return reply({error:'ai_unavailable'},502);
  const obj=await r.json();const t=(obj.output||[]).flatMap(o=>o.content||[]).filter(x=>x.type==='output_text').map(x=>x.text).join('');const parsed=JSON.parse(t);
  if(!Array.isArray(parsed.chapters)||parsed.chapters.length!==3)return reply({error:'invalid_ai'},502);
  return reply({chapters:parsed.chapters});
 }catch(e){return reply({error:'generation_failed'},502)}
}

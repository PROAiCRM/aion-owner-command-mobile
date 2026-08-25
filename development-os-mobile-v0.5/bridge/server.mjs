import http from 'node:http';
import crypto from 'node:crypto';
import {buildDispatchPayload,createSessionToken,parseAllowedOrigins,sha256,timingSafeHexEqual,validateTask,verifySessionToken} from './lib.mjs';

const cfg={
  port:Number(process.env.PORT||8787),
  ownerPassHash:process.env.AION_OWNER_PASSCODE_SHA256||'',
  sessionSecret:process.env.AION_SESSION_SECRET||'',
  allowedOrigins:parseAllowedOrigins(process.env.AION_ALLOWED_ORIGINS||'http://localhost:8000,http://127.0.0.1:8000'),
  allowedRepos:String(process.env.AION_ALLOWED_REPOS||'PROAiCRM/aion-owner-command-mobile').split(',').map(x=>x.trim()).filter(Boolean),
  executionEnabled:String(process.env.AION_EXECUTION_ENABLED||'false').toLowerCase()==='true',
  githubToken:process.env.GITHUB_TOKEN||'',
  githubWorkflow:process.env.AION_GITHUB_WORKFLOW||'aion-codex-executor.yml',
  githubDispatchRef:process.env.AION_GITHUB_DISPATCH_REF||'main',
  openaiKey:process.env.OPENAI_API_KEY||'',
  plannerModel:process.env.AION_PLANNER_MODEL||'gpt-5.6-terra',
};

const audits=[];
function audit(type,detail={}){const item={id:crypto.randomUUID(),ts:new Date().toISOString(),type,...detail};audits.push(item);if(audits.length>500)audits.shift();console.log(JSON.stringify({aionAudit:item}));return item}
function cors(req,res){const origin=req.headers.origin;if(origin&&cfg.allowedOrigins.includes(origin)){res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Vary','Origin');res.setHeader('Access-Control-Allow-Headers','Content-Type, Authorization');res.setHeader('Access-Control-Allow-Methods','GET,POST,OPTIONS')}}
function send(req,res,status,body){cors(req,res);res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(body))}
async function jsonBody(req,limit=128_000){const chunks=[];let n=0;for await(const c of req){n+=c.length;if(n>limit)throw new Error('Body too large');chunks.push(c)}if(!chunks.length)return{};return JSON.parse(Buffer.concat(chunks).toString('utf8'))}
function auth(req){const h=String(req.headers.authorization||'');const token=h.startsWith('Bearer ')?h.slice(7):'';return verifySessionToken(token,{secret:cfg.sessionSecret})}
function requireAuth(req,res){const s=auth(req);if(!s){send(req,res,401,{ok:false,error:'UNAUTHORIZED'});return null}return s}
async function gh(path,{method='GET',body}={}){if(!cfg.githubToken)throw new Error('GITHUB_TOKEN not configured');const r=await fetch(`https://api.github.com${path}`,{method,headers:{Accept:'application/vnd.github+json',Authorization:`Bearer ${cfg.githubToken}`,'X-GitHub-Api-Version':'2022-11-28','User-Agent':'AION-Development-OS-v0.5'},body:body?JSON.stringify(body):undefined});if(!r.ok){const text=await r.text();throw new Error(`GitHub ${r.status}: ${text.slice(0,500)}`)}if(r.status===204)return null;return r.json()}
function outputText(data){if(typeof data.output_text==='string')return data.output_text;for(const item of data.output||[])for(const c of item.content||[])if(c.type==='output_text'&&typeof c.text==='string')return c.text;return ''}
async function planGoal(goal,currentTasks=[]){
  if(!cfg.openaiKey)throw new Error('OPENAI_API_KEY not configured');
  const schema={type:'object',additionalProperties:false,required:['summary','tasks','ownerGateNeeded'],properties:{summary:{type:'string'},ownerGateNeeded:{type:'boolean'},tasks:{type:'array',maxItems:20,items:{type:'object',additionalProperties:false,required:['id','title','why','outcome','risk','executor','deps','accept','allowedPaths'],properties:{id:{type:'string'},title:{type:'string'},why:{type:'string'},outcome:{type:'string'},risk:{type:'string',enum:['LOW','MEDIUM','HIGH']},executor:{type:'string',enum:['GPT Planner','Codex','Owner']},deps:{type:'array',items:{type:'string'}},accept:{type:'array',minItems:1,items:{type:'string'}},allowedPaths:{type:'array',minItems:1,items:{type:'string'}}}}}}};
  const r=await fetch('https://api.openai.com/v1/responses',{method:'POST',headers:{Authorization:`Bearer ${cfg.openaiKey}`,'Content-Type':'application/json'},body:JSON.stringify({model:cfg.plannerModel,reasoning:{effort:'medium'},instructions:'You are the AION Development OS planner. Decompose owner goals into small bounded engineering tasks. Prefer simplicity, one executor per task, explicit dependencies, measurable acceptance criteria, minimal allowed paths, and Owner Gate for architecture/security/data/deployment changes. Never claim implementation.',input:`OWNER GOAL:\n${String(goal).slice(0,12000)}\n\nCURRENT TASKS:\n${JSON.stringify(currentTasks).slice(0,16000)}`,text:{format:{type:'json_schema',name:'aion_dev_plan',strict:true,schema}}})});
  if(!r.ok)throw new Error(`OpenAI ${r.status}: ${(await r.text()).slice(0,500)}`);const data=await r.json(),text=outputText(data);if(!text)throw new Error('Planner returned no structured text');return{plan:JSON.parse(text),responseId:data.id,usage:data.usage||null,model:data.model||cfg.plannerModel};
}
function normalizeRepoForRoute(v){const s=String(v||'').trim();if(!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(s))throw new Error('Invalid repo');return s}
function sanitizeBranch(v){return String(v).replace(/[^A-Za-z0-9._/-]+/g,'-').slice(0,100)}

const server=http.createServer(async(req,res)=>{
  cors(req,res);if(req.method==='OPTIONS'){res.writeHead(204);return res.end()}const u=new URL(req.url,`http://${req.headers.host||'localhost'}`);
  try{
    if(req.method==='GET'&&u.pathname==='/v1/health')return send(req,res,200,{ok:true,version:'0.5.1-bridge',executionEnabled:cfg.executionEnabled,githubConfigured:Boolean(cfg.githubToken),plannerConfigured:Boolean(cfg.openaiKey),allowedRepos:cfg.allowedRepos,authConfigured:Boolean(cfg.ownerPassHash&&cfg.sessionSecret)});
    if(req.method==='POST'&&u.pathname==='/v1/session'){if(!cfg.ownerPassHash||!cfg.sessionSecret)return send(req,res,503,{ok:false,error:'AUTH_NOT_CONFIGURED'});const b=await jsonBody(req,4096),got=sha256(String(b.passcode||''));if(!timingSafeHexEqual(got,cfg.ownerPassHash)){audit('AUTH_FAIL',{ip:req.socket.remoteAddress});return send(req,res,401,{ok:false,error:'BAD_PASSCODE'})}const token=createSessionToken({secret:cfg.sessionSecret,ttlSec:900});audit('AUTH_OK',{ip:req.socket.remoteAddress});return send(req,res,200,{ok:true,token,expiresInSec:900})}
    if(req.method==='POST'&&u.pathname==='/v1/plan'){if(!requireAuth(req,res))return;const b=await jsonBody(req),goal=String(b.goal||'').trim();if(!goal)return send(req,res,400,{ok:false,error:'GOAL_REQUIRED'});const out=await planGoal(goal,Array.isArray(b.currentTasks)?b.currentTasks:[]);audit('PLAN_CREATED',{responseId:out.responseId});return send(req,res,200,{ok:true,...out})}
    if(req.method==='POST'&&u.pathname==='/v1/tasks/dispatch'){if(!requireAuth(req,res))return;const b=await jsonBody(req),task=validateTask(b.task,{allowedRepos:cfg.allowedRepos});const dispatchId=`${Date.now().toString(36)}-${crypto.randomBytes(4).toString('hex')}`,taskB64=buildDispatchPayload(task,dispatchId);const record=audit('DISPATCH_REQUESTED',{dispatchId,taskId:task.id,repo:task.repo,risk:task.risk,executionEnabled:cfg.executionEnabled});if(!cfg.executionEnabled)return send(req,res,409,{ok:false,error:'EXECUTION_DISABLED',dispatchId,auditId:record.id,detail:'Kill switch AION_EXECUTION_ENABLED=false'});if(!cfg.githubToken)return send(req,res,503,{ok:false,error:'GITHUB_NOT_CONFIGURED'});const[owner,repo]=task.repo.split('/');await gh(`/repos/${owner}/${repo}/actions/workflows/${encodeURIComponent(cfg.githubWorkflow)}/dispatches`,{method:'POST',body:{ref:cfg.githubDispatchRef,inputs:{task_id:task.id,dispatch_id:dispatchId,target_ref:task.targetRef,task_b64:taskB64}}});audit('DISPATCH_SENT',{dispatchId,taskId:task.id,repo:task.repo});return send(req,res,202,{ok:true,dispatchId,status:'QUEUED'})}
    if(req.method==='GET'&&u.pathname.startsWith('/v1/tasks/status/')){if(!requireAuth(req,res))return;const dispatchId=decodeURIComponent(u.pathname.split('/').pop()),repo=String(u.searchParams.get('repo')||cfg.allowedRepos[0]||''),nr=normalizeRepoForRoute(repo);if(!cfg.allowedRepos.includes(nr))return send(req,res,403,{ok:false,error:'REPO_NOT_ALLOWED'});const[owner,name]=nr.split('/'),runs=await gh(`/repos/${owner}/${name}/actions/workflows/${encodeURIComponent(cfg.githubWorkflow)}/runs?event=workflow_dispatch&per_page=30`),run=(runs.workflow_runs||[]).find(x=>String(x.display_title||x.name||'').includes(dispatchId));if(!run)return send(req,res,200,{ok:true,dispatchId,status:'NOT_FOUND_YET'});const title=String(run.display_title||run.name||''),m=title.match(/^AION\s+([^\s]+)\s+/i),taskId=m?m[1]:'',branch=taskId?sanitizeBranch(`devos/${taskId.toLowerCase()}-${dispatchId}`):'';let prs=[];if(branch){try{prs=await gh(`/repos/${owner}/${name}/pulls?state=all&head=${encodeURIComponent(owner+':'+branch)}&per_page=5`)}catch{}}let artifacts=[];try{const a=await gh(`/repos/${owner}/${name}/actions/runs/${run.id}/artifacts?per_page=20`);artifacts=(a.artifacts||[]).map(x=>({id:x.id,name:x.name,expired:x.expired,createdAt:x.created_at}))}catch{}return send(req,res,200,{ok:true,dispatchId,taskId,branch,status:run.status,conclusion:run.conclusion,runId:run.id,htmlUrl:run.html_url,createdAt:run.created_at,updatedAt:run.updated_at,prs:(prs||[]).map(p=>({number:p.number,state:p.state,draft:p.draft,htmlUrl:p.html_url,title:p.title,head:p.head?.ref,base:p.base?.ref})),artifacts})}
    if(req.method==='GET'&&u.pathname==='/v1/audit'){if(!requireAuth(req,res))return;return send(req,res,200,{ok:true,items:audits.slice(-100).reverse()})}
    return send(req,res,404,{ok:false,error:'NOT_FOUND'});
  }catch(e){audit('ERROR',{path:u.pathname,message:e.message});return send(req,res,500,{ok:false,error:e.message})}
});
if(process.env.NODE_ENV!=='test')server.listen(cfg.port,()=>console.log(`AION bridge listening on :${cfg.port}; execution=${cfg.executionEnabled}`));
export{server,cfg};

const ORIGIN = 'https://portfolio-maxdizain.ru';
const MAX_BYTES = 131072;
const json = (body, status=200) => new Response(JSON.stringify(body), {status, headers:{'Content-Type':'application/json; charset=utf-8','Access-Control-Allow-Origin':ORIGIN,'Vary':'Origin','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const hash = async text => [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text)))].map(x=>x.toString(16).padStart(2,'0')).join('');
class DeliveryError extends Error { constructor(code, uncertain=false) {super(code); this.code=code; this.uncertain=uncertain;} }
async function api(url, options={}, sending=false, timeoutMs=20000) {
  let response;
  try { response=await fetch(url,{...options,redirect:'manual',signal:AbortSignal.timeout(timeoutMs)}); }
  catch(e) {throw new DeliveryError('network_'+e.name,sending);}
  let body; try{body=await response.json();}catch{throw new DeliveryError('provider_response_'+response.status+'_'+(response.headers.get('Content-Type')||'none').split(';')[0],sending);}
  if(!response.ok) throw new DeliveryError(String(body.error?.error_code||body.code||body.error_code||response.status),sending && response.status>=500);
  return body;
}
const maxBase=env=>env.MAX_API_BASE||'https://platform-api2.max.ru';
async function vk(env, method, params={}, sending=false) {
  const r=await api('https://api.vk.com/method/'+method,{method:'POST',body:new URLSearchParams({...params,v:'5.199',access_token:env.VK_TOKEN})},sending);
  if(r.error) throw new DeliveryError('vk_'+r.error.error_code);
  return r.response;
}
function uploadURL(raw, provider) {
  const u=new URL(raw); const host=u.hostname;
  const suffixes=provider==='max'?['oneme.ru','max.ru','ok.ru']:['vk.com','vk.ru','vkuseraudio.net','vkuser.net','userapi.com'];
  if(u.protocol!=='https:'||!suffixes.some(s=>host===s||host.endsWith('.'+s))) throw new DeliveryError('upload_host');
  return u.href;
}
async function deliver(channel,p,env) {
  const name=`MAXIMUM_brief_${p.type}_${p.id.slice(0,8)}.txt`;
  const document=new Blob(['\uFEFF'+p.text],{type:'text/plain;charset=utf-8'});
  const caption=`Новый бриф с сайта • ${p.type==='interior'?'Дизайн интерьера':'Мебель'}\nНомер: ${p.id.slice(0,8)}\nОтветы клиента — в приложенном файле.`;
  if(channel==='telegram'){
    const form=new FormData();form.append('chat_id',env.TG_ADMIN_ID);form.append('caption',caption);form.append('document',document,name);
    const r=await api(`https://api.telegram.org/bot${env.TG_TOKEN}/sendDocument`,{method:'POST',body:form},true);
    if(!r.ok||!r.result?.message_id)throw new DeliveryError('telegram_response',true);
    return String(r.result.message_id);
  }
  if(channel==='max'){
    const headers={Authorization:env.MAX_TOKEN};
    const u=await api(maxBase(env)+'/uploads?type=file',{method:'POST',headers});
    const form=new FormData();form.append('data',document,name);
    const uploaded=await api(uploadURL(u.url,'max'),{method:'POST',body:form});
    const token=uploaded.token||u.token;
    if(!token) throw new DeliveryError('upload_token');
    for(let i=0;i<4;i++){
      try{
        const r=await api(maxBase(env)+'/messages?user_id='+encodeURIComponent(env.MAX_OWNER_ID),{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify({text:caption,attachments:[{type:'file',payload:{token}}]})},true);
        if(!r.message?.body?.mid)throw new DeliveryError('max_response',true);
        return r.message.body.mid;
      }catch(e){if(e.code!=='attachment.not.ready'||i===3)throw e;await new Promise(r=>setTimeout(r,1500*(i+1)));}
    }
  }
  if(channel==='vk'){
    let uploaded;
    // Retry only pre-delivery uploads. No message is sent until the file is saved.
    for(let attempt=0;attempt<4;attempt++){
      try{
        const u=await vk(env,'docs.getMessagesUploadServer',{type:'doc',peer_id:env.VK_OWNER_ID});
        const form=new FormData();form.append('file',document,name);
        const uploadRequest=new Request(uploadURL(u.upload_url,'vk'),{method:'POST',body:form});
        const uploadBytes=await uploadRequest.arrayBuffer();
        uploaded=await api(uploadRequest.url,{method:'POST',headers:{'Content-Type':uploadRequest.headers.get('Content-Type')},body:uploadBytes},false,12000);
        if(!uploaded.file)throw new DeliveryError('upload_token');
        break;
      }catch(e){if(attempt===3||e.code==='upload_host')throw e;await new Promise(r=>setTimeout(r,500*(attempt+1)));}
    }
    const saved=await vk(env,'docs.save',{file:uploaded.file,title:name}).catch(e=>{e.code='vk_save_'+e.code;throw e;});
    const doc=saved.doc;
    if(!doc?.id||!doc.owner_id)throw new DeliveryError('vk_document');
    const random_id=String(parseInt((await hash(p.id)).slice(0,7),16)||1);
    const id=await vk(env,'messages.send',{peer_id:env.VK_OWNER_ID,random_id,message:caption,attachment:`doc${doc.owner_id}_${doc.id}`},true);
    if(!id)throw new DeliveryError('vk_response',true);
    return String(id);
  }
  throw new DeliveryError('channel');
}
function ready(env,c){return c==='telegram'?!!(env.TG_TOKEN&&env.TG_ADMIN_ID):c==='max'?!!(env.MAX_TOKEN&&env.MAX_OWNER_ID):c==='vk'?!!(env.VK_TOKEN&&env.VK_OWNER_ID):false;}
export function validate(p) {
  return p && /^[a-f0-9-]{36}$/.test(p.id||'') && ['max','telegram','vk'].includes(p.channel) && ['furniture','interior'].includes(p.type) && p.consent===true && !p.website && typeof p.text==='string' && p.text.length>=30 && new TextEncoder().encode(p.text).length<=120000;
}
async function boundedJSON(request){
  if(!request.headers.get('Content-Type')?.startsWith('application/json'))throw new DeliveryError('content_type');
  const reader=request.body?.getReader();if(!reader)throw new DeliveryError('body');
  let n=0,parts=[];while(true){const {value,done}=await reader.read();if(done)break;n+=value.length;if(n>MAX_BYTES){await reader.cancel();throw new DeliveryError('too_large');}parts.push(value);}
  const bytes=new Uint8Array(n);let offset=0;for(const p of parts){bytes.set(p,offset);offset+=p.length;}return JSON.parse(new TextDecoder().decode(bytes));
}
export default {
  async fetch(request,env,ctx){
    const path=new URL(request.url).pathname;
    if(request.headers.get('Origin')!==ORIGIN)return json({ok:false,code:'origin'},403);
    if(request.method==='OPTIONS')return new Response(null,{status:204,headers:{'Access-Control-Allow-Origin':ORIGIN,'Access-Control-Allow-Methods':'POST, GET, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'600','Vary':'Origin'}});
    if(path==='/config'&&request.method==='GET')return json({channels:Object.fromEntries(['max','telegram','vk'].map(c=>[c,ready(env,c)&&env.ENABLED_CHANNELS?.split(',').includes(c)]))});
    if(path!=='/submit'||request.method!=='POST')return json({ok:false,code:'not_found'},404);
    let p;try{p=await boundedJSON(request);}catch{return json({ok:false,code:'invalid'},400);}
    if(!validate(p))return json({ok:false,code:'invalid'},400);
    if(!ready(env,p.channel))return json({ok:false,code:'unavailable'},503);
    if(!env.ENABLED_CHANNELS?.split(',').includes(p.channel))return json({ok:false,code:'unavailable'},503);
    ctx?.waitUntil(env.DB.prepare('DELETE FROM receipts WHERE created<?').bind(Date.now()-90*86400000).run());
    const digest=await hash(p.channel+'\n'+p.type+'\n'+p.text);
    const now=Date.now();
    const ip=await hash(env.RATE_SALT+'\n'+(request.headers.get('CF-Connecting-IP')||'unknown'));
    try{
      const existing=await env.DB.prepare('SELECT digest,status FROM receipts WHERE id=?').bind(p.id).first();
      if(existing){if(existing.digest!==digest)return json({ok:false,code:'id_conflict'},409);return json({ok:existing.status==='sent',code:existing.status,id:p.id},existing.status==='sent'?200:409);}
      const inserted=await env.DB.prepare(`INSERT OR IGNORE INTO receipts(id,digest,ip,created,status) SELECT ?,?,?,?,'sending' WHERE (SELECT COUNT(*) FROM receipts WHERE ip=? AND created>?)<5 AND (SELECT COUNT(*) FROM receipts WHERE created>?)<100`).bind(p.id,digest,ip,now,ip,now-600000,now-86400000).run();
      if(!inserted.meta.changes)return json({ok:false,code:'rate_limit'},429);
      let messageId;
      try{messageId=await deliver(p.channel,p,env);}
      catch(e){const status=e.uncertain?'uncertain':'failed';await env.DB.prepare('UPDATE receipts SET status=?,error=? WHERE id=?').bind(status,String(e.code||'unexpected').slice(0,50),p.id).run();return json({ok:false,code:status,id:p.id},502);}
      // A failure here must not trigger another send; the persisted sending state prevents it.
      await env.DB.prepare("UPDATE receipts SET status='sent',message_id=? WHERE id=?").bind(messageId,p.id).run();
      return json({ok:true,code:'sent',id:p.id});
    }catch{return json({ok:false,code:'unconfirmed',id:p.id},503);}
  },
  async scheduled(event,env){await env.DB.prepare('DELETE FROM receipts WHERE created<?').bind(Date.now()-90*86400000).run();}
};

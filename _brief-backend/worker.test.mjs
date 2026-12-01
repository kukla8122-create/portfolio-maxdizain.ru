import {test} from 'node:test';
import assert from 'node:assert/strict';
import worker,{validate} from './worker.mjs';
const p={id:'12345678-1234-1234-1234-123456789012',type:'furniture',channel:'max',text:'Тестовая анкета для проверки доставки. Имя: Тест.',consent:true};
test('requires consent, supported channel, bounded text and empty honeypot',()=>{
 assert.equal(validate(p),true);
 for(const change of [{consent:false},{channel:'email'},{text:'x'.repeat(120001)},{website:'spam'},{id:'invalid'},{type:'unknown'}])assert.equal(validate({...p,...change}),false);
});
test('rejects untrusted origins before reading or sending data',async()=>{
 const r=await worker.fetch(new Request('https://worker/submit',{method:'POST',headers:{Origin:'https://evil.example','Content-Type':'application/json'},body:JSON.stringify(p)}),{});
 assert.equal(r.status,403);
});
test('CORS only allows portfolio domain',async()=>{
 const r=await worker.fetch(new Request('https://worker/submit',{method:'OPTIONS',headers:{Origin:'https://portfolio-maxdizain.ru'}}),{});
 assert.equal(r.status,204); assert.equal(r.headers.get('Access-Control-Allow-Origin'),'https://portfolio-maxdizain.ru');
});
test('refuses missing or unverified integrations',async()=>{
 const r=await worker.fetch(new Request('https://worker/submit',{method:'POST',headers:{Origin:'https://portfolio-maxdizain.ru','Content-Type':'application/json'},body:JSON.stringify(p)}),{});
 assert.equal(r.status,503);
});
test('rejects oversized streamed bodies',async()=>{
 const r=await worker.fetch(new Request('https://worker/submit',{method:'POST',headers:{Origin:'https://portfolio-maxdizain.ru','Content-Type':'application/json'},body:JSON.stringify({...p,text:'x'.repeat(140000)})}),{});
 assert.equal(r.status,400);
});
function memoryDB(){
 let receipt;
 return {prepare(sql){return {bind(...args){return {
  async first(){return receipt||null;},
  async run(){
   if(sql.startsWith('INSERT')){receipt={id:args[0],digest:args[1],status:'sending'};return {meta:{changes:1}};}
   if(sql.includes("status='sent'"))receipt.status='sent';
   else if(sql.startsWith('UPDATE'))receipt.status=args[0];
   return {meta:{changes:1}};
  }
 };}};}};
}
const testRequest=(channel='vk')=>new Request('https://worker/submit',{method:'POST',headers:{Origin:'https://portfolio-maxdizain.ru','Content-Type':'application/json'},body:JSON.stringify({...p,channel})});
test('VK retries failed uploads before sending exactly one message',async t=>{
 let uploads=0,sends=0;
 t.mock.method(globalThis,'fetch',async(url)=>{
  if(String(url).includes('getMessagesUploadServer'))return Response.json({response:{upload_url:'https://upload.vk.com/test'}});
  if(String(url).includes('upload.vk.com')){uploads++;return uploads<3?new Response('Temporary failure',{status:502}):Response.json({file:'synthetic-upload'});}
  if(String(url).includes('docs.save'))return Response.json({response:{doc:{id:123,owner_id:456}}});
  if(String(url).includes('messages.send')){sends++;return Response.json({response:789});}
  throw new Error('Unexpected request');
 });
 const env={VK_TOKEN:'test-only',VK_OWNER_ID:'456',ENABLED_CHANNELS:'vk',RATE_SALT:'test',DB:memoryDB()};
 const result=await worker.fetch(testRequest(),env);
 assert.equal(result.status,200);assert.equal((await result.json()).ok,true);assert.equal(uploads,3);assert.equal(sends,1);
 const duplicate=await worker.fetch(testRequest(),env);
 assert.equal(duplicate.status,200);assert.equal(sends,1);
});
test('uncertain Telegram outcome reserves the request and never resends',async t=>{
 let sends=0;t.mock.method(globalThis,'fetch',async()=>{sends++;throw new Error('Connection lost after request');});
 const env={TG_TOKEN:'test-only',TG_ADMIN_ID:'123',ENABLED_CHANNELS:'telegram',RATE_SALT:'test',DB:memoryDB()};
 const first=await worker.fetch(testRequest('telegram'),env);
 assert.equal((await first.json()).code,'uncertain');
 const next=await worker.fetch(testRequest('telegram'),env);
 assert.equal(next.status,409);assert.equal(sends,1);
});

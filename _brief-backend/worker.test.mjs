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

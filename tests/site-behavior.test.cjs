const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const test=require('node:test');
const source=fs.readFileSync('attribution.js','utf8');
function campaign(search,storage=new Map(),blocked=false){
 const ctx={window:{},location:{search},URLSearchParams,sessionStorage:{getItem:k=>{if(blocked)throw Error();return storage.get(k);},setItem:(k,v)=>{if(blocked)throw Error();storage.set(k,v);}}};
 vm.runInNewContext(source,ctx);return JSON.parse(JSON.stringify(ctx.window.maximumAttribution.get()));
}
test('Campaign survives internal navigation and new source replaces previous campaign',()=>{
 const storage=new Map();campaign('?utm_source=telegram&utm_campaign=alexey',storage);
 assert.equal(campaign('',storage).utm_source,'telegram');assert.equal(campaign('',storage).utm_campaign,'alexey');
 const next=campaign('?utm_source=vk',storage);assert.equal(next.utm_source,'vk');assert.equal(next.utm_campaign,'');
});
test('Attribution tolerates blocked or corrupt storage and ignores unrelated values',()=>{
 assert.equal(campaign('?utm_source=vk',new Map(),true).utm_source,'vk');
 assert.equal(campaign('',new Map([['maximum-campaign-v1','broken']])).utm_source,'');
 assert.equal(campaign('',new Map([['maximum-campaign-v1','null']])).utm_source,'');
 const values=campaign('?phone=79999999999&name=Test&utm_campaign=%3Cscript%3E');
 assert.equal(values.phone,undefined);assert.equal(values.name,undefined);assert.equal(values.utm_campaign,'script');
});
test('Personal MAX contact and MAX channel count as different actions, only once',()=>{
 let listener;const events=[];const ctx={window:{ym:(id,...args)=>events.push(args)},location:new URL('https://portfolio-maxdizain.ru/'),URL,document:{addEventListener:(_,fn)=>listener=fn}};
 vm.runInNewContext(fs.readFileSync('marketing.js','utf8'),ctx);
 const click=href=>{events.length=0;listener({target:{closest:()=>({getAttribute:()=>href})}});return JSON.parse(JSON.stringify(events));};
 let e=click('https://max.ru/channel_maxmebel_52');assert.equal(e.length,1);assert.equal(e[0][1],'channel_open');
 e=click('https://max.ru/u/known-contact');assert.equal(e.length,1);assert.equal(e[0][1],'contact_click');assert.equal(e[0][2].contact_channel,'max_chat');
 e=click('https://vk.me/maximummebel');assert.equal(e.length,1);assert.equal(e[0][2].contact_channel,'vk_chat');
 e=click('tel:+79159530929');assert.equal(e.length,1);assert.equal(e[0][2].contact_channel,'phone');assert(!JSON.stringify(e).includes('79159530929'));
 assert.equal(click('https://max.ru.example.com/fake').length,0);
 assert.equal(click('/?service=design#contact')[0][1],'contact_section_open');
 assert.equal(click('/projects/alexey-apartment-52m/documents/alexey-complete-project.pdf#page=18')[0][1],'project_pdf_open');
});
test('Calculator validates area, calculates price and keeps selected listing',()=>{
 const elements={};for(const id of ['area','areaRange','sockets','light','water','city','avito','result','totalComment','socketsComment']) elements[id]={value:id==='city'?'nizhniy':'40',checked:false,textContent:'',setAttribute(k,v){this[k]=v;},removeAttribute(k){delete this[k];},addEventListener(name,fn){this[name]=fn;}};
 const script=fs.readFileSync('kalkulyator-dizayn-proekta.html','utf8').match(/<script>\s*\(function\(\)\{[\s\S]*?<\/script>/)[0].replace(/<\/?script>/g,'');
 vm.runInNewContext(fs.readFileSync('brief/rates.js','utf8')+'\n'+script,{document:{getElementById:id=>elements[id]},Intl,URL,URLSearchParams});
 assert.match(elements.result.textContent,/20\s000/);
 elements.area.value='52';elements.area.input();assert.match(elements.result.textContent,/26\s000/);
 elements.area.value='-10';elements.area.input();assert.equal(elements.result.textContent,'—');
 assert.equal(elements.area['aria-invalid'],'true');
 elements.area.value='27,4';elements.area.input();assert.match(elements.result.textContent,/13\s700/);
 assert.equal(elements.area['aria-invalid'],undefined);
 elements.light.checked=elements.sockets.checked=elements.water.checked=true;
 elements.light.change();assert.match(elements.result.textContent,/22\s605/);
 elements.areaRange.value='600';elements.areaRange.input();assert.equal(elements.area.value,'600');assert.equal(elements.areaRange.max,600);
 elements.city.value='kazan';elements.city.change();assert.match(elements.avito.href,/avito.ru\/kazan\//);
});
test('Direct contact only, with no background lead submission or foreign analytics',()=>{
 const read=p=>fs.readFileSync(p,'utf8');
 const home=read('index.html'),brief=read('brief/app.js');
 assert.doesNotMatch(home+read('selection.js')+brief+read('privacy/index.html'),/contactForm|phoneInput|nameInput|website-leads|supabase|workers\.dev|googletagmanager|sendBrief|send-brief/i);
 assert.match(home,/https:\/\/vk.me\/maximummebel/);
 assert.match(home,/https:\/\/max.ru\/u\//);assert.match(home,/href="tel:/);
 assert.match(brief,/id="download"/);assert.match(brief,/id="print"/);
 assert.doesNotMatch(brief,/method:\s*['"]POST/i);
 assert.match(read('brief/index.html'),/form-action 'none'/);
});

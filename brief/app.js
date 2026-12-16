'use strict';
let sending=false;
let data, type=new URLSearchParams(location.search).get('type')==='interior'?'interior':'furniture', step=0, answers={};
const $=s=>document.querySelector(s), esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const key=()=>`maximum_brief_v2_${type}`;
function notify(s){$('#toast').textContent=s;$('#toast').style.display='block';setTimeout(()=>$('#toast').style.display='none',4500)}
const previousPlan='Проект электроточек (розетки и выключатели)';
function load(){
  try{
    const o=JSON.parse(localStorage.getItem(key())||'{}');
    answers=o.answers&&typeof o.answers==='object'?o.answers:{};
    step=Math.max(0,Math.min(5,Number(o.step)||0));
    // Сохраняем прежнюю заявку, не подключая клиенту новые услуги автоматически.
    const selected=Array.isArray(answers.additional_services)?answers.additional_services:[];
    if(selected.includes(previousPlan)||answers.deliver?.includes?.('План розеток и выключателей')){
      answers.previousPlan=previousPlan;
      answers.additional_services=selected.filter(v=>v!==previousPlan);
      if(Array.isArray(answers.deliver))answers.deliver=answers.deliver.filter(v=>v!=='План розеток и выключателей');
    }
  }catch{answers={};step=0}
}
function priceLines(){
  const options=fields().find(f=>f.id==='additional_services').options;
  const chosen=Array.isArray(answers.additional_services)?answers.additional_services:[];
  const has=i=>chosen.includes(options[i]);
  const result=projectRates.quote({design:type==='interior',sockets:has(0),light:has(1),water:has(2),area:answers.pricing_area});
  const lines=result.lines;
  if(type==='furniture')lines.push('Стоимость самого проекта мебели согласуем отдельно.');
  if(has(3)||has(4))lines.push('Подбор мебели и материалов в сумму не включён.');
  if(answers.previousPlan)lines.unshift('В прежнем черновике были розетки и выключатели. Подтвердите нужные планы на шаге 5. Старый выбор в расчёт не входит.');
  return lines;
}
function priceHTML(){
  return '<div class="price-summary"><strong>Предварительный расчёт</strong>'+priceLines().map(t=>'<p>'+esc(t)+'</p>').join('')+'</div>';
}
function pricingField(f){
  const old=answers.previousPlan?'<button type="button" class="secondary" id="confirm-plans">Использовать только текущий выбор</button>':'';
  return '<div class="field"><label for="pricing_area">'+esc(f.label)+'</label><p class="hint" id="pricing-hint">'+esc(f.hint)+'</p><input id="pricing_area" data-field="pricing_area" type="text" inputmode="decimal" maxlength="10" aria-describedby="pricing-hint" placeholder="Например, 27,4" value="'+esc(answer(f))+'"></div><div id="estimate" aria-live="polite">'+priceHTML()+'</div>'+old;
}
function save(){try{localStorage.setItem(key(),JSON.stringify({answers,step,updated:new Date().toISOString()}));$('#save-status').textContent='Черновик сохранён'}catch{$('#save-status').textContent='Черновик не сохраняется';notify('Браузер запретил сохранение. Скачайте ответы перед закрытием страницы.')}}
function answer(f){let a=answers[f.id];
  if(f.id==='additional_services'&&Array.isArray(a)){
    const [sockets,light]=f.options;
    if(a.includes(sockets)&&a.includes(light))return ['Розетки и освещение вместе — 250 ₽/м²',...a.filter(x=>x!==sockets&&x!==light)].join(', ');
  }
return Array.isArray(a)?a.join(', '):(typeof a==='string'?a:'')}
function fields(){return data.briefs[type].sections.flatMap(s=>s.fields)}
function fieldHTML(f){if(f.id==="pricing_area")return pricingField(f);let hint=f.hint?`<p class="hint" id="hint-${f.id}">${esc(f.hint)}</p>`:'';let name=esc(f.label)+(f.required?' <span class="required" aria-label="обязательное поле">*</span>':'');if(f.options)return `<fieldset class="field"><legend>${name}</legend>${hint}<div class="choices">${f.options.map(v=>`<label class="choice"><input type="checkbox" data-field="${f.id}" value="${esc(v)}" ${Array.isArray(answers[f.id])&&answers[f.id].includes(v)?'checked':''}><span>${esc(v)}</span></label>`).join('')}</div></fieldset>`;let attr=`id="${f.id}" data-field="${f.id}" ${f.hint?`aria-describedby="hint-${f.id}"`:''} ${f.required?'required':''} maxlength="12000"`;return `<div class="field"><label for="${f.id}">${name}</label>${hint}${f.kind==='text'?`<input type="text" ${attr} value="${esc(answer(f))}" placeholder="Ваш ответ">`:`<textarea ${attr} rows="3" placeholder="Ваш ответ или «обсудить»">${esc(answer(f))}</textarea>`}</div>`}
function termsHTML(){return '<div class="terms"><h3>Как работаем с правками</h3>'+data.terms.map(t=>`<p>${esc(t)}</p>`).join('')+'</div>'}
function reviewHTML(){let c=data.briefs[type];return `<div class="review"><div class="print-title"><h2>${esc(c.title)}</h2><p>МАКСимум мебель · Дизайнер Катерина</p></div>${priceHTML()}<h3>Ваши ответы</h3>${c.sections.map(s=>`<details open><summary>${esc(s.title)}</summary><dl>${s.fields.map(f=>`<dt>${esc(f.label)}</dt><dd>${esc(answer(f)||'Не указано — обсудим')}</dd>`).join('')}</dl></details>`).join('')}<details open><summary>Порядок работы</summary>${c.payments.map(p=>`<p>${esc(p)}</p>`).join('')}${data.terms.map(p=>`<p>${esc(p)}</p>`).join('')}</details></div>`}
function render(){let c=data.briefs[type],s=c.sections[step];document.title=c.title+' — МАКСимум';$('#steps').innerHTML=c.sections.map((x,i)=>`<button type="button" data-step="${i}" class="${i===step?'active':''}" ${i===step?'aria-current="step"':''}>${esc(x.title)}</button>`).join('');document.querySelectorAll('[data-type]').forEach(b=>{b.classList.toggle('active',b.dataset.type===type);b.setAttribute('aria-pressed',String(b.dataset.type===type))});$('#step-label').textContent=`Шаг ${step+1} из 6`;let all=fields();$('#count').textContent=`Заполнено ${all.filter(f=>answer(f).trim()).length} из ${all.length}`;$('#progress').style.width=(step+1)/6*100+'%';let before='';if(step===3)before=`<div class="diagram-grid"><button type="button" class="diagram-button" data-image="assets/measure-room.svg"><img src="assets/measure-room.svg" alt="Помещение с окном, радиатором, котлом, трубами и вентиляцией">Общий вид · увеличить</button><button type="button" class="diagram-button" data-image="assets/measure-details.svg"><img src="assets/measure-details.svg" alt="Размерные стрелки на стене и плане, привязка коммуникаций">Размерные линии · увеличить</button></div><div class="note">Запишите длину стен внизу, посередине и вверху, высоту в нескольких точках и обе диагонали. Отметьте проёмы и открывание, подоконники, балки, ниши, трубы, радиаторы, котёл и выводы. Для оборудования нужны ширина, высота, глубина и привязки. Для труб — диаметр и выступ от стены. Неизвестные размеры отметьте для проверки. Перед заказом мебели и монтажом сверяем размеры по чистовой отделке или согласованным отметкам.</div>`;if(step===5)before=termsHTML();let after='';if(step===4)after=`<div class="payments"><h3>Порядок оплаты</h3>${c.payments.map(p=>`<p>${esc(p)}</p>`).join('')}<p><strong>5 раундов правок на весь проект включены.</strong></p></div>`;if(step===5)after=`<div id="review">${reviewHTML()}</div><section class="delivery" aria-labelledby="delivery-title"><h3 id="delivery-title">Отправить бриф Катерине</h3><p>Выберите, в какой мессенджер Катерине придут ваши ответы. Файл сформируется и отправится автоматически.</p><label for="delivery-channel">Мессенджер получателя</label><select id="delivery-channel"><option value="max">MAX</option><option value="telegram">Telegram</option><option value="vk">ВКонтакте</option></select><label class="delivery-consent"><input type="checkbox" id="delivery-consent"><span>Согласен передать ответы и контактные данные Катерине Беляковой через выбранный мессенджер для обсуждения проекта.</span></label><div class="delivery-trap" aria-hidden="true"><label>Сайт<input id="delivery-website" type="text" tabindex="-1" autocomplete="off"></label></div><button class="primary" type="button" id="send-brief">Отправить бриф</button><p id="delivery-status" role="status" aria-live="polite"></p><p class="hint">Отправляются ответы из этой анкеты. План, фото и видео можно передать Катерине отдельно в чате.</p></section><details class="manual-delivery"><summary>Сохранить копию или передать другим способом</summary><div class="actions"><button class="secondary" type="button" id="download">Скачать ответы</button><button class="secondary" type="button" id="share">Поделиться файлом</button><button class="secondary" type="button" id="copy">Скопировать ответы</button><button class="secondary" type="button" id="print">Печать / PDF</button></div><div class="send-links"><a href="${esc(data.contacts[2][1])}" target="_blank" rel="noopener">Открыть чат в MAX</a><a href="https://vk.me/maximummebel" target="_blank" rel="noopener">Открыть чат ВКонтакте</a></div><p class="hint">При передаче через эти ссылки файл прикрепляется вручную.</p></details>`;$('#current').innerHTML=`<h2 tabindex="-1">${esc(s.title)}</h2><p class="intro">${esc(s.intro)}</p>${before}${s.fields.map(fieldHTML).join('')}${after}`;$('#back').disabled=step===0;$('#next').hidden=step===5;$('#next').textContent=step===4?'Проверить ответы':'Продолжить';$('#social').innerHTML=data.contacts.slice(2).map(([t,u])=>`<a target="_blank" rel="noopener" href="${esc(u)}">${esc(t)}</a>`).join('')}
function textResult(){const c=data.briefs[type];return c.title+'\nМАКСимум мебель · Дизайнер Катерина\nДата заполнения: '+new Intl.DateTimeFormat('ru-RU',{timeZone:'Europe/Moscow'}).format(new Date())+'\n\n'+c.sections.map(s=>s.title.toUpperCase()+'\n'+s.fields.map(f=>f.label+'\n'+(answer(f)||'Не указано — обсудим')).join('\n\n')).join('\n\n--------------------\n\n')+'\n\nПРЕДВАРИТЕЛЬНЫЙ РАСЧЁТ\n'+priceLines().join('\n')+'\n\nПОРЯДОК ОПЛАТЫ\n'+c.payments.join('\n')+'\n\nСОГЛАСОВАНИЕ И ПРАВКИ\n'+data.terms.join('\n\n')+'\n\nСостав, стоимость, сроки и порядок оплаты фиксируем в договоре или приложении до начала работ.\n\nИсходные файлы: приложите план, фотографии и видео отдельно.\nКонтакты: +7 915 953-09-29; +7 910 799-64-71\nhttps://portfolio-maxdizain.ru/\n'}
function file(){return new File(['\uFEFF'+textResult()],`MAXIMUM_brief_${type}_${new Date().toISOString().slice(0,10)}.txt`,{type:'text/plain;charset=utf-8'})}
function valid(){let missing=fields().filter(f=>f.required&&!answer(f).trim());if(missing.length){step=0;save();render();$('#'+missing[0].id).focus();notify('Укажите имя и удобный контакт, чтобы Катерина могла ответить.');return false}return true}
function download(){if(!valid())return;let a=document.createElement('a'),u=URL.createObjectURL(file());a.href=u;a.download=file().name;a.click();setTimeout(()=>URL.revokeObjectURL(u),15000);notify('Файл подготовлен. Прикрепите его в чате с Катериной.')}
function navigate(n){step=n;save();render();$('#current h2').focus({preventScroll:true});window.scrollTo({top:0,behavior:'smooth'})}
document.addEventListener('input',e=>{let id=e.target.dataset.field;if(!id)return;if(e.target.type==='checkbox'){answers[id]=[...document.querySelectorAll(`input[data-field="${id}"]:checked`)].map(x=>x.value)}else answers[id]=e.target.value;
if(id==='additional_services'||id==='pricing_area')$('#estimate').innerHTML=priceHTML();
save();let all=fields();$('#count').textContent=`Заполнено ${all.filter(f=>answer(f).trim()).length} из ${all.length}`;if(step===5)$('#review').innerHTML=reviewHTML()});
document.addEventListener('click',async e=>{let b=e.target.closest('button');if(!b||sending)return;if(b.id==='confirm-plans'){delete answers.previousPlan;save();render();return}if(b.id==='send-brief'){await sendBrief();return}if(b.dataset.type){save();type=b.dataset.type;load();history.replaceState(null,'','?type='+type);render();window.scrollTo({top:0,behavior:'smooth'});return}if(b.dataset.step!==undefined){navigate(+b.dataset.step);return}if(b.dataset.image){$('#large-image').src=b.dataset.image;$('#image-modal').showModal();return}if(b.id==='close-image')$('#image-modal').close();if(b.id==='next')navigate(Math.min(5,step+1));if(b.id==='back')navigate(Math.max(0,step-1));if(b.id==='clear'&&confirm('Удалить все ответы в этом брифе из браузера?')){answers={};step=0;try{localStorage.removeItem(key())}catch{}render();notify('Черновик удалён.');$('#save-status').textContent='Черновик пуст'}if(b.id==='download')download();if(b.id==='share'){if(!valid())return;let f=file();if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],title:data.briefs[type].title})}catch(e){if(e.name!=='AbortError')notify('Не удалось открыть отправку. Скачайте файл и отправьте в мессенджере.')}}else{download();notify('Скачайте файл и прикрепите в MAX или ВК.')}}if(b.id==='copy'){if(!valid())return;try{await navigator.clipboard.writeText(textResult());notify('Ответы скопированы. Вставьте их в сообщение Катерине.')}catch{notify('Не удалось скопировать. Используйте «Скачать ответы».')}}if(b.id==='print'){if(!valid())return;document.querySelectorAll('.review details').forEach(d=>d.open=true);window.print()}});
$('#brief').addEventListener('submit',e=>e.preventDefault());
fetch('data.json?v=20261216-rates-1',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(v=>{data=v;load();render()}).catch(()=>{$('#current').innerHTML='<h2>Не удалось загрузить бриф</h2><p>Обновите страницу или свяжитесь с Катериной: <a href="tel:+79159530929">+7 915 953-09-29</a>.</p>';$('#next').disabled=true});

const DELIVERY_URL='https://maximum-brief-delivery.kukla-8122.workers.dev';
async function sendBrief(){
  if(sending||!valid())return;
  const status=$('#delivery-status'),button=$('#send-brief');
  if(!$('#delivery-consent').checked){status.textContent='Подтвердите согласие на передачу ответов.';$('#delivery-consent').focus();return;}
  const channel=$('#delivery-channel').value,text=textResult(),briefType=type;
  if(new TextEncoder().encode(text).length>120000){status.textContent='Ответы слишком объёмные для автоматической отправки. Скачайте файл и передайте его в чате.';return;}
  sending=true;
  const digest=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(channel+'\n'+briefType+'\n'+text)))].map(x=>x.toString(16).padStart(2,'0')).join('');
  let records={};try{records=JSON.parse(localStorage.getItem('maximum_delivery_v1')||'{}')}catch{}
  if(records[digest]?.sent){status.textContent='Этот бриф уже отправлен Катерине. Повторно отправлять его не нужно.';sending=false;return;}
  const id=records[digest]?.id||crypto.randomUUID();
  records[digest]={id,sent:false};
  try{localStorage.setItem('maximum_delivery_v1',JSON.stringify(Object.fromEntries(Object.entries(records).slice(-30))))}catch{status.textContent='Браузер запретил сохранение номера отправки. Скачайте ответы и передайте их в чате.';sending=false;return;}
  sending=true;
  const controls=[...document.querySelectorAll('button,input,textarea,select')].filter(el=>!el.disabled);controls.forEach(el=>el.disabled=true);
  button.textContent='Отправляем…';status.textContent='Дождитесь подтверждения. Не закрывайте страницу.';
  try{
    const response=await fetch(DELIVERY_URL+'/submit',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,channel,type:briefType,text,consent:true,website:$('#delivery-website').value}),signal:AbortSignal.timeout(90000)});
    const result=await response.json();
    if(response.ok&&result.ok&&result.code==='sent'){
      records[digest]={id,sent:true};
      try{localStorage.setItem('maximum_delivery_v1',JSON.stringify(Object.fromEntries(Object.entries(records).slice(-30))))}catch{}
      status.textContent='Бриф отправлен Катерине '+({max:'в MAX',telegram:'в Telegram',vk:'во ВКонтакте'}[channel])+'. Номер: '+id.slice(0,8)+'.';status.className='delivery-success';
    }else{
      const messages={unavailable:'Этот мессенджер временно недоступен. Выберите другой или сохраните файл.',rate_limit:'Слишком много попыток. Попробуйте через 10 минут или передайте файл в чате.',failed:'Мессенджер не принял бриф. Попробуйте позже или выберите другой мессенджер.',sending:'Предыдущая отправка ещё не подтверждена. Сохраните копию и уточните получение у Катерины.',uncertain:'Подтверждение доставки не получено. Чтобы не отправить дубликат, уточните получение у Катерины.',unconfirmed:'Не удалось подтвердить доставку. Повторная проверка не создаст дубликат.'};
      status.textContent=messages[result.code]||'Не удалось отправить бриф. Сохраните ответы и передайте файл в чате.';status.className='delivery-error';
      if(['failed','unavailable','rate_limit','invalid'].includes(result.code)){delete records[digest];try{localStorage.setItem('maximum_delivery_v1',JSON.stringify(records))}catch{}}
    }
  }catch{status.textContent='Нет подтверждения доставки. Проверьте соединение и нажмите ещё раз — номер отправки сохранён. Либо скачайте ответы и уточните получение в чате.';status.className='delivery-error';}
  finally{sending=false;controls.forEach(el=>el.disabled=false);button.textContent='Отправить бриф';}
}

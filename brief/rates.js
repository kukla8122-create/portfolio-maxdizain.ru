'use strict';
// Суммы за квадратный метр. За розетки и свет вместе действует единый тариф.
const projectRates = (() => {
  const prices = Object.freeze({design:500, sockets:150, light:150, combined:250, water:75});
  const money = value => value.toLocaleString('ru-RU',{maximumFractionDigits:2})+' ₽';
  function quote({design,sockets,light,water,area}) {
    const items=[];
    const add = (label,price) => items.push({label,price});
    if(design) add('Дизайн интерьера',prices.design);
    if(sockets && light) add('Розетки и освещение вместе',prices.combined);
    else if(sockets) add('Розетки и выводы под технику',prices.sockets);
    else if(light) add('Освещение и выключатели',prices.light);
    if(water) add('Сантехнические выводы',prices.water);
    const rate=items.reduce((n,item)=>n+item.price,0);
    const value=String(area??'').trim().replace(',','.');
    const size=/^\d{1,7}(\.\d{1,2})?$/.test(value)&&Number(value)>0 ? Number(value) : null;
    const lines=items.map(({label,price})=>label+' — '+money(price)+'/м²');
    if(rate) {
      lines.push('Итого по выбранным тарифам — '+money(rate)+'/м²');
      if(size) lines.push(size.toLocaleString('ru-RU')+' м² × '+money(rate)+'/м² = '+money(Math.round(size*100)*rate/100));
      else if(value) lines.push('Проверьте площадь. Введите положительное число, например 27,4.');
    }
    return {lines,rate,size,total:size ? Math.round(size*100)*rate/100 : null};
  }
  return {prices,quote,money};
})();

const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const read = path => fs.readFileSync(path, 'utf8');
const pages = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)]
  .map(m => new URL(m[1]).pathname.replace(/\/$/, '/index.html').slice(1));
const main = read('index.html');
test('Both phone links and direct designer contact on every public page', () => {
  assert.equal(pages.length,16, '29 original URLs minus 13 moves');
  assert.ok(pages.includes('shop/articles/compare-kitchen-quotes/index.html'));
  const direct = main.match(/href="https:\/\/max\.ru\/u\/[^"]+"/)[0];
  for (const page of pages) {
    const doc = read(page);
    const phones = new Set([...doc.matchAll(/href="tel:(\+7\d{10})"/g)].map(x => x[1]));
    assert.equal(phones.size,2,page);
    assert.ok(doc.includes(direct),page);
    assert.doesNotMatch(doc,/href="https?:\/\/[^"]*facebook\.com/i,page);
    assert.equal((doc.match(/<h1[\s>]/gi) || []).length,1,page);
  }
});
test('Both channel directories are consistent and the brands remain distinct', () => {
  const groups = doc => doc.split('<div class="directory">').slice(1).map(g =>
    [...g.split('</div>')[0].matchAll(/href="([^"]+)"/g)].map(m=>m[1]));
  const channels = groups(main);
  assert.equal(channels.length,2);
  assert.deepEqual(channels,groups(read('links/index.html')));
  for (const host of ['www.threads.com','www.instagram.com','ru.pinterest.com','t.me','max.ru']) {
    const paths = channels.map(group=>group.filter(u=>new URL(u).hostname===host));
    paths.forEach(p=>assert.equal(p.length,1));
    assert.notEqual(paths[0][0],paths[1][0]);
  }
});
test('Gallery entries and previews resolve, categories and original images remain available', () => {
  let records;
  const scope = {window:{studioGallery:items=>{records=items;}},document:{getElementById:()=>({addEventListener(){}})},location:{href:'https://example.org/'},URL};
  vm.runInNewContext(read('atelier/works.js'),scope,{timeout:1500});
  assert.ok(records.length>=134);
  assert.equal(new Set(records.map(i=>i.src)).size,records.length);
  for(const item of records){
    assert.ok(item.alt || item.title);
    assert.ok(main.includes('data-filter="'+item.category+'"'));
    for(const file of [item.src,item.preview].filter(Boolean)) assert.ok(fs.existsSync(file.replace(/^\//,'')),file);
  }
});
test('Sketch still and contact safeguards are present',()=>{
  assert.match(main,/class="sketch"/);
  assert.doesNotMatch(main,/<form|id="(?:websiteHoneypot|privacyConsent|contactForm)"/);
  assert.match(main,/href="\/privacy\/"/);
  assert.match(main,/href="\/brief\/"/);
  assert.match(read('atelier/studio.js'),/prefers-reduced-motion/);
  for (const p of ['kitchen','kitchen-small']) assert.ok(fs.statSync('atelier/'+p+'.webp').size < 180000);
});

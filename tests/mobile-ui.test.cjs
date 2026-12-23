const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const read = file => fs.readFileSync(file,'utf8');
const home = read('index.html');
const pages = Array.from(read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g),
  m => new URL(m[1]).pathname.slice(1).replace(/(^|\/)$/,'$1index.html'));

test('Vector controls and portfolio anchors on indexed pages',()=>{
  assert.equal(new Set(pages).size,16, '29 original URLs minus 13 moves');
  assert.equal(new Set(pages).size,pages.length);
  for(const page of pages){
    const html = read(page);
    assert.doesNotMatch(html,/↗|↘|⤢|<a href="\/">Портфолио<\/a>/,page);
    if(html.includes('md-glyph')) assert.match(html,/\/atelier\/controls\.css/,page);
  }
  assert.match(home,/id="portfolio"/);
  assert.match(read('atelier/controls.css'),/-webkit-mask:var\(--glyph\)/);
  assert.match(read('selection.js'),/data-icon="heart"/);
});
test('Portrait top, floor labels and image controls stay in place',()=>{
  assert.match(read('atelier/atelier.css'),/\.designer img\{[^}]+object-position:center top/);
  assert.equal((home.match(/data-room="[13]" style="left:\d+%;top:62%"/g)||[]).length,2);
  assert.match(home,/id="scalePhoto"/);
  assert.match(home,/class="photo-view"/);
  assert.doesNotMatch(read('viral-kitchen/index.html'),/<button class="primary floating"/);
});

test('Location labels and action links have separate subgrid rows',()=>{
  const housing = home.split('id="housing"')[1].split('</section>')[0];
  const cards = [...housing.matchAll(/<a class="offer"[^>]*>(.*?)<\/a>/gs)];
  assert.equal(cards.length,4);
  for(const [,markup] of cards) assert.match(markup,/^<small>.*<\/small><h3>.*<\/h3><p>.*<\/p><span>/s);
  assert.match(read('atelier/atelier.css'),/\.triptych\.housing-list \.offer\{grid-row:span 4\}/);
});
test('Business details appear exactly once in every footer',()=>{
  const urls = [...pages,'brief/index.html',...fs.readdirSync('viral-kitchen/result').map(k=>'viral-kitchen/result/'+k+'/index.html')];
  const name = home.match(/class="md-owner">([^<]+)</)[1];
  assert.match(name,/^ИП [А-ЯЁ][а-яё]+ [А-ЯЁ][а-яё]+ [А-ЯЁ][а-яё]+$/u);
  for(const page of urls){
    const footer=read(page).match(/<footer\b[^>]*>[\s\S]*?<\/footer>/)[0];
    assert.equal(footer.split(name).length,2,page);
  }
});

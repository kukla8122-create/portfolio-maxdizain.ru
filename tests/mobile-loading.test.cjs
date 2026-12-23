const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const file = name => path.join(__dirname, '..', name);
const read = name => fs.readFileSync(file(name), 'utf8').replace(/\r\n/g,'\n');
const home = read('index.html');
const contacts = read('links/index.html');
const loader = html => html.match(/<script id="counter-loader">([\s\S]*?)<\/script>/)[1];

test('first render uses the exact studio stylesheet, without an extra round trip', () => {
  const inline = home.match(/<style id="studio-layout">([\s\S]*?)<\/style>/)[1];
  assert.equal(inline.trim() === read('atelier/atelier.css').trim(), true, 'refresh inline studio-layout');
  assert.match(home, /rel="preload" href="\/atelier\/kitchen-small.webp" media="\(max-width: 480px\)"/);
  assert.ok(fs.statSync(file('atelier/kitchen-small.webp')).size < 65000);
});
test('each narrow screen preview weighs less than its corresponding full image', () => {
  const pictures = [...home.matchAll(/<picture\b[^>]*>([\s\S]*?)<\/picture>/g)];
  assert.ok(pictures.length >= 7);
  for (const [,body] of pictures) {
    const small = body.match(/<source [^>]*srcset="([^"]+)"/)[1];
    const full = body.match(/<img [^>]*\bsrc="([^"]+)"/)[1];
    assert.match(body, /media="\(max-width: 480px\)"/);
    assert.ok(fs.statSync(file(small)).size < fs.statSync(file(full)).size, small);
  }
});
test('page metadata and social previews agree and there is one page heading', () => {
  for (const page of [home, contacts]) {
    const title = page.match(/<title>(.+?)<\/title>/)[1];
    const meta = name => [...page.matchAll(/<meta\b[^>]*>/g)].find(([tag])=>tag.includes('"'+name+'"'))[0].match(/content="([^"]+)"/)[1];
    assert.equal((page.match(/<h1\b/g)||[]).length,1);
    for (const prefix of ['og:', 'twitter:']) {
      assert.equal(meta(prefix+'title'),title);
      assert.equal(meta(prefix+'description'),meta('description'));
    }
  }
  assert.match(contacts, /<h1>Контакты дизайнера<\/h1>/);
});
for(const event of ['load','pointerdown','keydown','timeout']) {
  test('counters queue before loading and start once on '+event, () => {
    assert.equal(loader(home),loader(contacts));
    const callbacks={}, scripts=[];
    const listen=(key,cb)=>(callbacks[key]??=[]).push(cb);
    const events={addEventListener:listen,removeEventListener(){}};
    const window={...events,clearTimeout(){},setTimeout:cb=>listen('timeout',cb)};
    const document={...events,readyState:'loading',createElement:()=>({}),head:{appendChild:tag=>scripts.push(tag.src)}};
    const context=vm.createContext({window,document});
    vm.runInContext(loader(home),context);
    vm.runInContext(read('metrika.js'),context);
    window.ym(1,'reachGoal','test');
    assert.equal(window.ym.a.length,2);
    assert.equal(scripts.length,0);
    callbacks[event].forEach(cb=>cb());
    assert.equal(new Set(scripts).size,1);
    Object.values(callbacks).flat().forEach(cb=>cb());
    assert.deepEqual(scripts,['https://mc.yandex.ru/metrika/tag.js']);
  });
}
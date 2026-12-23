const fs = require('node:fs');
const assert = require('node:assert/strict');
const test = require('node:test');
const vm = require('node:vm');
const moves = {
  "/kuhni-na-zakaz/": "https://maxmebel-52.ru/",
  "/shkafy-na-zakaz/": "https://maxmebel-52.ru/shkafy",
  "/garderobnye-na-zakaz/": "https://maxmebel-52.ru/garderobnye",
  "/mebel-v-novostroyku/": "https://maxmebel-52.ru/novostroyka",
  "/mebel-dlya-chastnogo-doma/": "https://maxmebel-52.ru/chastnyy-dom",
  "/shop/": "https://idei-v-dele.ru/interior/",
  "/shop/free/": "https://idei-v-dele.ru/buy/kitchen-free/",
  "/shop/kitchen-workbook/": "https://idei-v-dele.ru/buy/kitchen-workbook/",
  "/shop/kitchen-budget/": "https://idei-v-dele.ru/buy/kitchen-budget/",
  "/shop/renovation-planner/": "https://idei-v-dele.ru/buy/repair-planner/",
  "/shop/complete-set/": "https://idei-v-dele.ru/buy/kitchen-bundle/",
  "/shop/conditions/": "https://idei-v-dele.ru/terms/",
  "/shop/privacy/": "https://portfolio-maxdizain.ru/privacy/"
};
const sitemap = fs.readFileSync('sitemap.xml','utf8');
for (const [old,target] of Object.entries(moves)) {
  test('Moved page '+old+' leads only to its published target',()=>{
    const page=fs.readFileSync('.'+old+'index.html','utf8');
    assert.ok(!sitemap.includes('<loc>https://portfolio-maxdizain.ru'+old+'</loc>'));
    assert.ok(page.includes('rel="canonical" href="'+target+'"'));
    assert.ok(page.includes('content="0;url='+target+'"'));
    assert.ok(page.includes('href="'+target+'">Перейти'));
    assert.ok(!page.includes('application/ld+json'));
    let out;
    const location={search:'?utm_source=vk&email=private&utm_content=79150000000&next=https://example.com',replace:url=>{out=url}};
    vm.runInNewContext(page.match(/<script>([\s\S]+?)<\/script>/)[1],{document:{querySelector:()=>({href:target})},location,URL,URLSearchParams});
    assert.equal(out,target+'?utm_source=vk');
  });
}

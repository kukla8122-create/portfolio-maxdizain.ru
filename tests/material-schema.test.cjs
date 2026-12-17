const fs = require('node:fs');
const assert = require('node:assert/strict');
const test = require('node:test');

for (const name of ['complete-set','kitchen-workbook','kitchen-budget','renovation-planner']) {
  test('Public markup reflects actual sales status of ' + name, () => {
    const html = fs.readFileSync('shop/' + name + '/index.html', 'utf8');
    const data = Array.from(html.matchAll(/<script type="application\/ld\+json">([\s\S]+?)<\/script>/g), match => JSON.parse(match[1]));
    const url = 'https://portfolio-maxdizain.ru/shop/' + name + '/';
    const work = data.find(item => item.url === url && ['CreativeWork','Product'].includes(item['@type']));
    assert.ok(work?.name && work.description && work.image);
    if (html.includes('Продажи ещё не открыты')) {
      assert.equal(work['@type'], 'CreativeWork');
      assert.ok(work.encodingFormat.includes('application/pdf'));
      assert.equal(work.offers, undefined);
      assert.ok(!data.some(item => item['@type'] === 'Product'));
    } else {
      assert.equal(work['@type'], 'Product');
      assert.ok(work.offers?.price > 0 && work.offers.priceCurrency === 'RUB');
    }
  });
}

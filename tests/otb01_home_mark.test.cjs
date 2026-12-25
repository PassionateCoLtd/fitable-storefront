/* 메인 배너·카드 경유 신청 표시(homeMark) — 2026-12-25 */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'otb01_signup_form.js'), 'utf8');
const fn = src.slice(src.indexOf('function homeMark(utm)'), src.indexOf('function getUtm()'));
const run = (utm, raw, pid = '185') => new Function('CFG', 'pno', 'sessionStorage', fn + ';return homeMark')(
  { DEFAULT_SOURCE: 'direct' }, () => pid, { getItem: () => raw })(utm);
const D = { source: 'direct', content: 'none' };
const mark = (o) => JSON.stringify({ slot: 'home_hero', product_no: '185', ts: Date.now(), ...o });
test('같은 상품 30분 안 = onsite', () => assert.deepEqual(run(D, mark()), { source: 'onsite', content: 'home_hero' }));
test('광고 유입은 덮지 않음', () => assert.deepEqual(run({ source: 'meta', content: 'a' }, mark()), { source: 'meta', content: 'a' }));
for (const [n, raw] of [['다른 상품', mark({ product_no: '176' })], ['30분 지남', mark({ ts: Date.now() - 1800001 })],
  ['ts 없음', mark({ ts: undefined })], ['이상한 칸 이름', mark({ slot: '<b>' })], ['깨진 값', '{'], ['없음', null]])
  test(n + ' = 그대로', () => assert.deepEqual(run(D, raw), D));

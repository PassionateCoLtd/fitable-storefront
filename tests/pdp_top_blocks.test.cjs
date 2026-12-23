'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const JS = fs.readFileSync(path.join(__dirname, '..', 'fjp_track_cafe24.js'), 'utf8');

const BLOCK = (id) => `<div class="${id}">
  <!-- FITABLE JP TRUST 20261223 start --><div class="t">4.9</div><!-- FITABLE JP TRUST 20261223 end -->
  <!-- FITABLE JP HEAD 20261223 start --><div class="h">700kg</div><!-- FITABLE JP HEAD 20261223 end -->
  <!-- FITABLE JP INFO 20261223 start --><div class="i"><details><summary>出荷</summary></details><details><summary>送料</summary></details></div><!-- FITABLE JP INFO 20261223 end -->
  <div id="fjc-check"><details><summary>CHECK</summary></details></div></div>`;

function run(html) {
  const dom = new JSDOM(`<!doctype html><body>${html}<div id="prdDetail"></div></body>`, {
    url: 'https://m.fitablejp.com/product/x/186/', runScripts: 'outside-only' });
  const w = dom.window, obs = [];
  w.IntersectionObserver = class { constructor(cb) { this.cb = cb; } observe(el) { obs.push([this, el]); } unobserve() {} disconnect() {} };
  w.requestAnimationFrame = () => 0;
  Object.defineProperty(w.HTMLElement.prototype, 'offsetHeight', { get() { return this.closest('.hidden') ? 0 : 50; } });
  w.eval(JS);
  w.document.dispatchEvent(new w.Event('DOMContentLoaded'));
  const hits = (n) => (w.dataLayer || []).filter((x) => x.event === 'jp01_pdp_' + n).map((x) => x.sec_label);
  return { w, obs, hits };
}

test('보이는 구매 영역 블록만 1회씩 노출로 센다', () => {
  const { obs, hits, w } = run(BLOCK('hidden') + BLOCK('shown') + '<a class="buy_btn">今すぐ購入</a>');
  const mine = obs.filter(([, el]) => el.__fjpTop);
  assert.equal(mine.length, 5);
  assert.ok(mine.every(([, el]) => !el.closest('.hidden')));
  for (let i = 0; i < 2; i++) mine.forEach(([io, el]) => io.cb([{ target: el, isIntersecting: true }]));
  assert.deepEqual([...hits('top_view')].sort(), ['p186|buy_button', 'p186|check', 'p186|info', 'p186|load', 'p186|trust']);
  w.close();
});

test('접는 칸은 열 때만 1회, 닫기·다시 열기는 세지 않는다', () => {
  const { w, hits } = run(BLOCK('shown'));
  const d = w.document.querySelectorAll('details');
  const fire = (el, open) => { el.open = open; el.dispatchEvent(new w.Event('toggle')); };
  fire(d[1], true); fire(d[1], false); fire(d[1], true); fire(d[2], true);
  assert.deepEqual([...new Set(hits('top_open'))].sort(), ['p186|check', 'p186|info_2']);
  assert.equal(hits('top_open').length, 2);
  w.close();
});

test('새 구매 영역이 없는 상품에서는 아무것도 보내지 않는다', () => {
  const { obs, w } = run('<div id="fjc-check"></div><a class="buy_btn">x</a>');
  assert.equal(obs.filter(([, el]) => el.__fjpTop).length, 0);
  w.close();
});

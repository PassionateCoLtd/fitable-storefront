'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const JP_JS = fs.readFileSync(path.join(__dirname, '..', 'fjp_track_cafe24.js'), 'utf8');
const KR_TW_JS = fs.readFileSync(path.join(__dirname, '..', 'pdp_img_track.js'), 'utf8');

function setupIO(win) {
  const observed = [];
  win.IntersectionObserver = class {
    constructor(cb) { this.cb = cb; }
    observe(el) {
      observed.push({ el, cb: this.cb });
    }
    disconnect() {}
  };
  win.MutationObserver = class { observe() {} disconnect() {} };
  win.requestAnimationFrame = (fn) => fn();
  return {
    observed,
    triggerAll() {
      for (const o of observed) {
        o.cb([{ target: o.el, isIntersecting: true }]);
      }
    },
  };
}

test('JP fjp_track_cafe24 observes visible top installcheck images above #prdDetail and skips hidden/small icons', () => {
  const dom = new JSDOM(`<!doctype html><html><body>
    <div class="simple_desc_css" id="top-mobile">
      <div id="fjc-check">
        <img id="top-wood" src="https://fitablekorea.com/web/upload/NNEditor/20261222/fit_wood.jpg" alt="木製のドア枠">
        <img id="top-icon" src="https://fitablekorea.com/web/upload/NNEditor/20261222/ico.png" alt="アイコン">
      </div>
    </div>
    <div class="simple_desc_css" id="top-hidden">
      <img id="top-dup-hidden" src="https://fitablekorea.com/web/upload/NNEditor/20261222/fit_wood.jpg" alt="木製のドア枠">
    </div>
    <div id="prdDetail">
      <img id="body-1" src="https://fitablekorea.com/web/upload/NNEditor/20260901/main.jpg" alt="本体画像">
    </div>
  </body></html>`, { url: 'https://m.fitablejp.com/product/detail.html?product_no=186', runScripts: 'outside-only' });

  const w = dom.window;
  w.dataLayer = [];
  const io = setupIO(w);
  for (const [id, ow] of [['top-wood', 320], ['top-icon', 24], ['top-dup-hidden', 0], ['body-1', 390]]) {
    const el = w.document.getElementById(id);
    Object.defineProperty(el, 'offsetWidth', { value: ow, configurable: true });
    el.getBoundingClientRect = () => ({ top: 10, bottom: ow ? 310 : 10, left: 0, right: ow, width: ow, height: ow ? 300 : 0 });
  }
  try {
    w.eval(JP_JS);
    w.document.dispatchEvent(new w.Event('DOMContentLoaded'));
    io.triggerAll();
    const views = w.dataLayer.filter((e) => e && e.event === 'jp01_pdp_img_view').map((e) => e.img_label);
    assert.deepEqual(views, ['p186|木製のドア枠', 'p186|本体画像']);
  } finally {
    w.close();
  }
});

test('KR pdp_img_track observes top .simple_desc_css images and skips <40px icons', () => {
  const dom = new JSDOM(`<!doctype html><html><body>
    <div class="simple_desc_css">
      <img id="kr-top" src="https://fitablekorea.com/web/upload/NNEditor/20261222/install.jpg">
      <img id="kr-ico" src="https://fitablekorea.com/web/upload/NNEditor/20261222/tiny.png">
    </div>
    <div id="prdDetail">
      <img id="kr-body" src="https://fitablekorea.com/web/upload/NNEditor/20261222/body1.jpg">
    </div>
  </body></html>`, { url: 'https://m.fitablekorea.com/product/detail.html?product_no=126', runScripts: 'outside-only' });

  const w = dom.window;
  const sent = [];
  w.gtag = (cmd, name, params) => { if (cmd === 'event') sent.push([name, params]); };
  const io = setupIO(w);
  const setBox = (id, ww, hh) => {
    w.document.getElementById(id).getBoundingClientRect = () => ({ top: 0, bottom: hh, left: 0, right: ww, width: ww, height: hh });
  };
  setBox('kr-top', 360, 260);
  setBox('kr-ico', 24, 22);
  setBox('kr-body', 360, 400);

  try {
    w.eval(KR_TW_JS);
    w.document.dispatchEvent(new w.Event('DOMContentLoaded'));
    io.triggerAll();
    const views = sent.filter(([n]) => n === 'pdp_img_view').map(([, p]) => p.pdp_img);
    assert.deepEqual(views, ['20261222/install.jpg', '20261222/body1.jpg']);
  } finally {
    w.close();
  }
});

test('TW pdp_img_track observes WooCommerce short-description and simple_desc_css above #prdDetail', () => {
  const dom = new JSDOM(`<!doctype html><html><body class="single-product postid-404">
    <div class="woocommerce-product-details__short-description">
      <img id="tw-top" src="https://fitabletw.com/wp-content/uploads/2026/12/top_install.jpg">
    </div>
    <div id="prdDetail">
      <img id="tw-body" src="https://fitabletw.com/wp-content/uploads/2026/12/detail_1.jpg">
    </div>
  </body></html>`, { url: 'https://fitabletw.com/product/slim-pro-bike/', runScripts: 'outside-only' });

  const w = dom.window;
  const sent = [];
  w.gtag = (cmd, name, params) => { if (cmd === 'event') sent.push([name, params]); };
  const io = setupIO(w);
  for (const id of ['tw-top', 'tw-body']) {
    w.document.getElementById(id).getBoundingClientRect = () => ({ top: 0, bottom: 300, left: 0, right: 360, width: 360, height: 300 });
  }

  try {
    w.eval(KR_TW_JS);
    w.document.dispatchEvent(new w.Event('DOMContentLoaded'));
    io.triggerAll();
    const views = sent.filter(([n]) => n === 'pdp_img_view').map(([, p]) => [p.product_no, p.pdp_img]);
    assert.deepEqual(views, [['404', '12/top_install.jpg'], ['404', '12/detail_1.jpg']]);
  } finally {
    w.close();
  }
});

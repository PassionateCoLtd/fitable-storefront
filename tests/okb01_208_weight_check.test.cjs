// okb01_208_weight_check.test.cjs — 208 전용 CTA 클릭 시 맨 밑 무게·가격 체크 후 모달 열기 검증
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const SRC = fs.readFileSync(path.join(__dirname, '../otb01_signup_form.js'), 'utf8');

function bootDom(pno, withWeightSection = true) {
  const weightHtml = withWeightSection ? `
    <div id="okb208-weight-check">
      <div id="okb208-wguide">안내</div>
      <div id="okb208-wgrid">
        <button type="button" class="okb-wcard" data-okb-w="12lbs" data-okb-wlabel="12 lbs (약 5.4kg) · 47,200원" data-okb-wshort="12 lbs (47,200원)">12</button>
        <button type="button" class="okb-wcard" data-okb-w="18lbs" data-okb-wlabel="18 lbs (약 8.2kg) · 63,200원" data-okb-wshort="18 lbs (63,200원)">18</button>
      </div>
      <div id="okb208-wmsg" style="display:none">선택하세요</div>
      <a id="okb208-wcta" data-otb-cta="36-2" href="#form"><span id="okb208-wcta-txt">12월 오픈 알림 받기</span></a>
    </div>` : '';
  const dom = new JSDOM(`<!doctype html><html><body>
    <a id="top-cta" data-otb-cta="01-2" href="#form">상단 버튼</a>
    <a id="sticky-cta" data-otb-cta="sticky" href="#form">하단바</a>
    ${weightHtml}
  </body></html>`, {
    url: 'https://m.fitablekorea.com/product/detail.html?product_no=' + pno,
    runScripts: 'outside-only',
  });
  const w = dom.window;
  const gtags = [];
  w.gtag = (...a) => gtags.push(a);
  w.dataLayer = [];
  let scrolled = 0;
  const wc = w.document.getElementById('okb208-weight-check');
  let wcVisible = false;
  if (wc) {
    wc.scrollIntoView = () => { scrolled++; };
    wc.getBoundingClientRect = () => (wcVisible ? { top: 100, bottom: 600 } : { top: 2400, bottom: 2900 });
  }
  w.eval(SRC);
  return {
    dom, w, gtags,
    get scrolled() { return scrolled; },
    setVisible(v) { wcVisible = v; },
    close() { w.close(); },
  };
}

test('208: 상단 CTA 클릭 시 모달 대신 맨 밑 무게·가격 영역으로 스크롤', () => {
  const env = bootDom('208');
  try {
    env.w.document.getElementById('top-cta').click();
    assert.equal(env.scrolled, 1);
    assert.equal(env.w.document.getElementById('otb01-modal'), null);
    assert.ok(env.w.document.getElementById('okb208-wguide').classList.contains('is-hi'));
    assert.ok(env.gtags.some((g) => g[1] === 'okb01_pdp_cta_scroll_to_weight' && g[2].from === '01-2'));
  } finally {
    env.close();
  }
});

test('208: 무게 미선택 상태로 맨 밑 버튼(36-2) 누르면 안내 표시, 선택 후 누르면 모달+무게배지 열림', () => {
  const env = bootDom('208');
  try {
    env.setVisible(true);
    const wcta = env.w.document.getElementById('okb208-wcta');
    wcta.click();
    assert.equal(env.w.document.getElementById('otb01-modal'), null);
    assert.equal(env.w.document.getElementById('okb208-wmsg').style.display, 'block');

    const card18 = env.w.document.querySelector('[data-okb-w="18lbs"]');
    card18.click();
    assert.ok(card18.classList.contains('is-on'));
    assert.equal(env.w.document.getElementById('okb208-wmsg').style.display, 'none');
    assert.equal(env.w.document.getElementById('okb208-wcta-txt').textContent, '18 lbs (63,200원) · 오픈 알림 받기');

    wcta.click();
    const modal = env.w.document.getElementById('otb01-modal');
    assert.ok(modal && modal.style.display === 'block');
    const badge = env.w.document.getElementById('otb01-weight-badge');
    assert.equal(badge.style.display, 'block');
    assert.equal(badge.textContent, '선택한 무게 · 18 lbs (약 8.2kg) · 63,200원');
  } finally {
    env.close();
  }
});

test('208: 맨 밑 영역이 보이고 무게 선택 완료 시 하단 고정바(sticky) 클릭도 모달 오픈', () => {
  const env = bootDom('208');
  try {
    env.w.document.querySelector('[data-okb-w="12lbs"]').click();
    env.setVisible(true);
    env.w.document.getElementById('sticky-cta').click();
    const modal = env.w.document.getElementById('otb01-modal');
    assert.ok(modal && modal.style.display === 'block');
    assert.equal(env.w.document.getElementById('otb01-weight-badge').textContent, '선택한 무게 · 12 lbs (약 5.4kg) · 47,200원');
  } finally {
    env.close();
  }
});

test('185 원본 회귀 방지: 상단 CTA 클릭 시 기존대로 즉시 모달 오픈 (무게 배지 미노출)', () => {
  const env = bootDom('185', false);
  try {
    env.w.document.getElementById('top-cta').click();
    const modal = env.w.document.getElementById('otb01-modal');
    assert.ok(modal && modal.style.display === 'block');
    assert.equal(env.w.document.getElementById('otb01-weight-badge').style.display, 'none');
  } finally {
    env.close();
  }
});

// otb01_signup_form.js — 신청 서버가 못 받을 때 비상 접수함(구글 폼) 폴백 시험 (2026-12-12)
// 실행: node --test tests/otb01_signup_fallback.test.cjs
// 가짜 DOM·가짜 fetch 로 돌린다. 실제 신청 서버·구글로는 아무것도 나가지 않는다.
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const SRC = fs.readFileSync(path.join(__dirname, '../otb01_signup_form.js'), 'utf8');
const BASE_SHA = '84db6c4bc1097a9079e652f97404dc176a945dd7';   // 폴백 넣기 직전 운영 판(2026-12-11 태그 src)
let OLD_SRC = null;
try { OLD_SRC = execFileSync('git', ['-C', path.join(__dirname, '..'), 'show', BASE_SHA + ':otb01_signup_form.js']).toString(); } catch (e) { OLD_SRC = null; }

const FORM_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSf4_ZMpV-vI_4J4bZ8-lIOfQ2K4aYTeYApdoXEEmJpa11shUQ/formResponse';
const ENTRY = 'entry.291259896';
const NOW = 1797000000000;
const UA = 'Mozilla/5.0 (TestPhone) FallbackTest/1.0';

function resp(status, body) {
  return Promise.resolve({
    status, ok: status >= 200 && status < 300,
    json: () => (typeof body === 'string' ? Promise.reject(new SyntaxError('Unexpected token <')) : Promise.resolve(body)),
  });
}
const netErr = () => Promise.reject(new TypeError('Failed to fetch'));
const hang = () => new Promise(() => {});

function makeEnv(src, pno) {
  const all = [];
  function el(tag) {
    const e = {
      tagName: tag.toUpperCase(), style: {}, attrs: {}, children: [], listeners: {},
      textContent: '', value: '', checked: false, disabled: false, id: '',
      setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; },
      appendChild(c) { this.children.push(c); c.parentNode = this; return c; },
      addEventListener(t, f) { (this.listeners[t] = this.listeners[t] || []).push(f); },
      setSelectionRange() {}, focus() {},
    };
    all.push(e);
    return e;
  }
  const docListeners = { click: [], keydown: [] };
  const document = {
    cookie: '_fbp=fb.1.123.456', body: el('body'), documentElement: { scrollTop: 0, scrollHeight: 2000 },
    activeElement: null,
    createElement: el,
    getElementById: (id) => all.find((x) => x.id === id) || null,
    addEventListener(t, f) { (docListeners[t] = docListeners[t] || []).push(f); },
  };
  const ss = {};
  const rec = { api: [], form: [], gtag: [], opened: [] };
  class FixedDate extends Date {
    constructor(...a) { if (a.length) super(...a); else super(NOW); }
    static now() { return NOW; }
  }
  const href = 'https://fitablekorea.com/product/detail.html?product_no=' + pno + '&utm_source=meta&utm_content=ad1';
  const ctx = {
    document,
    location: { search: '?product_no=' + pno + '&utm_source=meta&utm_content=ad1', pathname: '/product/detail.html', href },
    navigator: { userAgent: UA },
    sessionStorage: { getItem: (k) => (k in ss ? ss[k] : null), setItem: (k, v) => { ss[k] = String(v); } },
    URLSearchParams, AbortController, Date: FixedDate, console,
    setTimeout: (fn, ms) => setTimeout(fn, Math.ceil((ms || 0) / 100)),   // 재시도 800ms·타임아웃 4000/8000ms 를 1/100 로
    clearTimeout,
    addEventListener() {}, pageYOffset: 0, innerHeight: 800,
    open: (u) => { rec.opened.push(u); return {}; },
    gtag: (...a) => rec.gtag.push(a),
    dataLayer: [],
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  return { ctx, document, docListeners, rec, src };
}

/* 한 번 신청해 보고 결과를 모은다. api(n) = n번째 서버 요청 응답, form() = 폼 POST 응답 */
async function run({ src = SRC, pno = '185', api, form = () => resp(0, {}), during } = {}) {
  const env = makeEnv(src, pno);
  const { ctx, document, docListeners, rec } = env;
  ctx.fetch = (url, opts) => {
    if (url.indexOf('docs.google.com') !== -1) { rec.form.push({ url, opts }); return form(); }
    rec.api.push({ url, opts });
    return api(rec.api.length);
  };
  vm.runInContext(src, ctx);
  for (const f of docListeners.click) {
    f({ target: { closest: () => ({ getAttribute: () => 'sticky' }) }, preventDefault() {} });
  }
  const g = (id) => document.getElementById(id);
  const btn = g('otb01-submit');
  g('otb01-phone').value = '010-1234-5678';
  g('otb01-consent').checked = true;
  btn.onclick();
  assert.equal(btn.disabled, true, '제출 직후 버튼 잠김');
  btn.onclick();   // 연타 — 두 번째는 무시돼야 한다
  if (during) await during(env, btn);
  const t0 = Date.now();
  while (btn.disabled && Date.now() - t0 < 3000) await new Promise((r) => setTimeout(r, 5));
  await new Promise((r) => setTimeout(r, 30));
  const success = g('otb01-success'), err = g('otb01-error'), alt = g('otb01-alt-survey');
  let surveyOpened = null;
  if (success.style.display === 'block') { g('otb01-survey-btn').onclick(); surveyOpened = rec.opened[0]; }
  const ev = rec.gtag.map((a) => [a[1], a[2]]);
  const dl = ctx.dataLayer.map((x) => JSON.parse(JSON.stringify(x)));
  return {
    rec, ev, dl, btnDisabled: btn.disabled, surveyOpened,
    success: success.style.display === 'block',
    error: err.style.display === 'block' ? err.textContent : null,
    alt: alt ? alt.href : null,
    formBody: rec.form[0] ? decodeURIComponent(rec.form[0].opts.body.slice(ENTRY.length + 1)) : null,
    apiBody: rec.api[0] ? JSON.parse(rec.api[0].opts.body) : null,
  };
}

// 모달 열기·설문 버튼 누름(시험이 성공 화면에서 눌러 봄) 이벤트는 빼고 «신청 결과» 이벤트만 본다
const names = (r) => r.ev.map((x) => x[0]).filter((n) => !/_pdp_(modal_open|survey_open)$/.test(n));
const RETRY = '잠시 연결이 원활하지 않습니다. 「사전알림 신청」을 한 번 더 눌러 주세요.';
const VIEW185 = 'https://docs.google.com/forms/d/e/1FAIpQLSeBFESArpU4Bhd1E3B7rKedZX9UCj6KIBJ0qOCO-MKB_mA5zg/viewform';

function assertFallbackSuccess(r) {
  assert.equal(r.rec.api.length, 2, '서버에 2번(원래 재시도 그대로)');
  assert.equal(r.rec.form.length, 1, '폼 POST 1번');
  const o = r.rec.form[0].opts;
  assert.equal(r.rec.form[0].url, FORM_URL);
  assert.equal(o.method, 'POST'); assert.equal(o.mode, 'no-cors'); assert.equal(o.credentials, 'omit');
  assert.equal(o.headers['Content-Type'], 'application/x-www-form-urlencoded');
  assert.ok(o.body.startsWith(ENTRY + '='));
  const fb = JSON.parse(r.formBody);
  for (const k of Object.keys(r.apiBody)) assert.deepEqual(fb[k], r.apiBody[k], '원래 본문 칸 그대로: ' + k);
  assert.equal(fb.k, 'okb01'); assert.equal(fb.ua, UA); assert.equal(fb.ts, NOW);
  assert.ok(fb.page.indexOf('product_no=185') !== -1);
  assert.equal(fb.phone, '01012345678'); assert.equal(fb.consent, true);
  assert.equal(r.success, true, '성공 화면'); assert.equal(r.error, null, '오류 문구 없음');
  assert.equal(r.btnDisabled, false);
  assert.deepEqual(names(r), ['okb01_pdp_signup_submit', 'okb01_pdp_signup_fallback']);
  assert.equal(r.ev.find((x) => x[0] === 'okb01_pdp_signup_submit')[1].fallback, true);
  const sub = r.dl.filter((x) => x.event === 'okb01_pdp_signup_submit');
  assert.equal(sub.length, 1); assert.equal(sub[0].fallback, true); assert.equal(sub[0].dup, false);
  assert.equal(r.dl.filter((x) => x.event === 'okb01_pdp_signup_fail').length, 0);
}

test('① 네트워크 오류(맥 꺼짐·CORS 없는 ngrok 페이지) → 폼 POST 1번 + 성공 화면', async () => {
  const r = await run({ api: netErr });
  assertFallbackSuccess(r);
  // 서버 없이도 설문이 신청과 이어지게 — 확인 코드(신청 본문 code)·번호를 FALLBACK 칸 이름으로 채운다
  assert.equal(r.surveyOpened, VIEW185 + '?usp=pp_url&entry.430973629=' + r.apiBody.code + '&entry.909002126=01012345678');
  assert.ok(r.ev.find((x) => x[0] === 'okb01_pdp_signup_fallback')[1].reason === 'network');
});

test('② 500 save_failed → 폼 POST + 성공 화면(서버가 실어 준 설문 주소·번호 칸은 그대로 씀)', async () => {
  const body = { ok: false, error: 'save_failed', survey_url: VIEW185 + '?usp=pp_url&entry.430973629=X', phone_entry: 'entry.555' };
  const r = await run({ api: () => resp(500, body) });
  assertFallbackSuccess(r);
  assert.equal(r.surveyOpened, VIEW185 + '?usp=pp_url&entry.430973629=X&entry.555=01012345678');
  assert.equal(r.ev.find((x) => x[0] === 'okb01_pdp_signup_fallback')[1].reason, 'http_500_save_failed');
});

test('②-b 502 HTML(JSON 아님) → 폼 POST + 성공 화면', async () => {
  const r = await run({ api: () => resp(502, '<html>ngrok</html>') });
  assertFallbackSuccess(r);
  assert.equal(r.ev.find((x) => x[0] === 'okb01_pdp_signup_fallback')[1].reason, 'bad_json');
});

test('②-c 서버 시간 초과(4초×2) → 폼 POST + 성공 화면', async () => {
  const r = await run({ api: hang });
  assertFallbackSuccess(r);
  assert.equal(r.ev.find((x) => x[0] === 'okb01_pdp_signup_fallback')[1].reason, 'timeout');
});

for (const [st, code] of [[422, 'invalid_phone'], [422, 'consent_required'], [403, 'bad_origin'], [429, 'rate_limit'], [429, 'concurrent']]) {
  test(`③ ${st} ${code} → 폴백 안 함·지금처럼 오류 문구`, async () => {
    const r = await run({ api: () => resp(st, { ok: false, error: code, survey_url: VIEW185, phone_entry: 'entry.555' }) });
    assert.equal(r.rec.form.length, 0, '폼 POST 없음');
    assert.equal(r.success, false); assert.equal(r.error, RETRY);
    assert.ok(r.alt && r.alt.startsWith(VIEW185), '보조 설문 링크 그대로');
    assert.deepEqual(names(r), ['okb01_pdp_signup_fail']);
  });
}

test('④ 200 정상 → 폴백 없이 기존 흐름(이벤트에 fallback 칸 없음)', async () => {
  const r = await run({ api: () => resp(200, { ok: true, survey_url: VIEW185 + '?usp=pp_url&entry.430973629=C', phone_entry: 'entry.555', seq: 7 }) });
  assert.equal(r.rec.api.length, 1); assert.equal(r.rec.form.length, 0);
  assert.equal(r.success, true); assert.equal(r.error, null);
  assert.deepEqual(names(r), ['okb01_pdp_signup_submit']);
  assert.equal('fallback' in r.ev[r.ev.length - 1][1], false);
  assert.equal('fallback' in r.dl.find((x) => x.event === 'okb01_pdp_signup_submit'), false);
  assert.equal(r.surveyOpened, VIEW185 + '?usp=pp_url&entry.430973629=C&entry.555=01012345678');
});

test('⑤ 서버도 폼도 실패 → 지금 오류 문구 + 보조 설문 링크(성공 이벤트 없음)', async () => {
  const r = await run({ api: netErr, form: netErr });
  assert.equal(r.rec.form.length, 1);
  assert.equal(r.success, false); assert.equal(r.error, RETRY);
  assert.equal(r.alt, VIEW185);
  assert.deepEqual(names(r), ['okb01_pdp_signup_fail']);
  assert.equal(r.dl.filter((x) => x.event === 'okb01_pdp_signup_submit').length, 0);
});

test('⑤-b 폼 POST 가 끝나지 않으면 8초(시험 80ms) 뒤 오류 문구 — 그동안 버튼은 잠김·연타 무시', async () => {
  const r = await run({
    api: netErr, form: hang,
    during: async (env, btn) => {
      const t0 = Date.now();
      while (env.rec.form.length === 0 && Date.now() - t0 < 2000) await new Promise((res) => setTimeout(res, 2));
      assert.equal(btn.disabled, true, '폼 보내는 동안 버튼 잠김');
      btn.onclick();
      assert.equal(env.rec.api.length, 2, '잠긴 동안 다시 눌러도 새 요청 없음');
    },
  });
  assert.equal(r.rec.form.length, 1);
  assert.equal(r.success, false); assert.equal(r.error, RETRY);
});

test('⑥ 다른 상품(176 테이블바이크)은 폴백 없음 — 네트워크 오류여도 폼 POST 0', async () => {
  const r = await run({ pno: '176', api: netErr });
  assert.equal(r.rec.api.length, 2); assert.equal(r.rec.form.length, 0);
  assert.equal(r.success, false);
  assert.ok(r.error && r.error.indexOf('사전예약 알림신청') !== -1);
});

/* 폴백을 타지 않는 경우는 옛 판(운영 중 84db6c4)과 결과가 한 글자도 달라지면 안 된다 */
const SAME_CASES = [
  ['176 네트워크 오류', '176', netErr],
  ['176 500', '176', () => resp(500, { ok: false, error: 'save_failed' })],
  ['176 200', '176', () => resp(200, { ok: true, survey_url: 'https://x/viewform?usp=pp_url&entry.2069746961=C', seq: 3 })],
  ['176 422', '176', () => resp(422, { ok: false, error: 'invalid_phone' })],
  ['185 200', '185', () => resp(200, { ok: true, survey_url: VIEW185 + '?usp=pp_url&entry.430973629=C', phone_entry: 'entry.555', seq: 7 })],
  ['185 422', '185', () => resp(422, { ok: false, error: 'invalid_phone', survey_url: VIEW185, phone_entry: 'entry.555' })],
  ['185 429', '185', () => resp(429, { ok: false, error: 'rate_limit', survey_url: VIEW185, phone_entry: 'entry.555' })],
];
for (const [label, pno, api] of SAME_CASES) {
  test(`⑦ 옛 판과 동일: ${label}`, { skip: OLD_SRC ? false : 'git 기록 없음' }, async () => {
    const a = await run({ src: OLD_SRC, pno, api });
    const b = await run({ src: SRC, pno, api });
    // vm 컨텍스트가 달라 객체 원형이 다르다 — JSON 으로 값만 비교
    const pick = (r) => JSON.parse(JSON.stringify({ api: r.rec.api.map((x) => [x.url, x.opts.body]), form: r.rec.form.length,
      ev: r.ev, dl: r.dl, success: r.success, error: r.error, alt: r.alt, survey: r.surveyOpened }));
    assert.deepEqual(pick(b), pick(a));
  });
}

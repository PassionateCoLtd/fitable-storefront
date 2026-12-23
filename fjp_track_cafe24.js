/*FJPTRK-C24*/
/* 핏에이블 일본몰(Cafe24 shop5 · fitablejp.com / m.fitablejp.com) 계측 전용.
   무수술 = 화면 미변경, 리스너만. 전송은 dataLayer.push 단일 경로
   → GTM(GTM-W2H92G8X) 태그가 GA4(G-1SCGQRMJYL / property 511369990)로 중계.
   ⛔ 이 파일은 «이벤트»를 gtag / fbq 로 직접 쏘지 않는다 — 전송 경로는 dataLayer 하나뿐이다.
      (한국몰 add_to_cart 3중 발화 사고의 원인이 «여러 소스가 같은 이벤트를 각자 쏜 것»이었다.)
      유일한 예외는 모듈 D 의 `gtag('set', {user_id})` — 이벤트가 아니라 «값 세팅»이라
      중복 발화를 만들지 않는다. 자세한 사유는 모듈 D 머리말 참조.

   ── 모듈 A : GA4 이커머스 (한국몰 SEO Head 「GA4 dataLayer by YamujinChoa」의 일본판)
      dataLayer 이벤트명·페이로드 모양을 한국몰과 «글자까지 동일»하게 맞춘다.
        view_item2 / add_to_cart2 / view_cart2 / remove_from_cart2 / begin_checkout2 / purchase2
      다른 점은 currency 가 JPY 라는 것 하나뿐.
   ── 모듈 B : jp01_pdp_* 마이크로 퍼널 (Wix 판 fjp_track.js 의 Cafe24 이식)
      이미지·섹션·화면·영상·클릭·이탈. 저장표 pdp_{img,sec,screen,track}_events_daily_jp 가 그대로 받는다.
   ── 모듈 0 : 유입 박제(ft_/lt_)  ── 모듈 D : GA4 user_id

   2026-09-06 코드리뷰 수리: 담기 금액 2배·게스트 병합 위험·게시판 발화·주문 중복 계상 외 6건.

   롤백 = GTM 컨테이너 이전 버전 재게시(또는 로더 태그 일시중지).
   2026-09-06 신규.
*/

/* 이 파일은 «일본몰 전용»이다. GTM 컨테이너·트리거로 이미 막혀 있지만, 사고로 다른 몰에
   실려도 아무 일이 없도록 도메인 가드를 하나 더 둔다(한국몰 회귀 0 보장의 마지막 겹). */
var FJP_C24_OK = (function () {
  try {
    var h = (location.hostname || '').toLowerCase();
    /* 🔴 예전엔 `호스트 || 경로` 라 «아무 호스트나 경로에 /shop5/ 만 있으면» 통과했다.
       마지막 방어선인데 정작 호스트를 안 보는 셈이었다(2026-09-07 코드리뷰).
       → 호스트를 필수로. 다만 카페24가 임시·미리보기 주소로 서비스하는 경우가 있어
         «카페24 계열 호스트 + /shop5/ 경로»는 계속 허용한다(정상 동작을 깨지 않기 위함). */
    if (/(^|\.)fitablejp\.com$/.test(h)) return true;
    if (/(^|\.)cafe24(shop)?\.com$/.test(h) && /\/shop5\//.test(location.pathname)) return true;
    return false;
  } catch (e) { return false; }
})();

/* 🔴 «상품 상세»만 통과시키는 단일 판정. 예전엔 경로에 `/product/` 가 들어가기만 하면 통과라
   `/board/product/list.html?...&product_no=100`(리뷰·문의 게시판)에서도 상세 조회가 잡혔다.
   게시판·목록은 명시적으로 뺀다. (2026-09-06 코드리뷰 수리) */
var FJP_IS_PDP = (function () {
  try {
    var p = location.pathname;
    if (/^\/board\//.test(p)) return false;
    /* detail2.html = 사전예약 랜딩 틀(197 WRISTBELL Makuake 先行案内). 빠져 있어 12월 사전예약 그림 기록이 끊겼다(2026-12-20). */
    return /^\/product\/(detail\d*\.html|[^\/]+\/\d+(\/|$))/.test(p);
  } catch (e) { return false; }
})();

/* 회원인지 아닌지만 판정한다 — ⛔ 식별값은 절대 밖으로 내보내지 않는다(해시 user_id 로만).
   모듈 F(클래리티)가 쓰던 로직을 공용으로 끌어올린 것. */
function FJP_MEMBER() {
  try {
    var v = '';
    try { v = (window.CAFE24 && window.CAFE24.FRONT_EXTERNAL_SCRIPT_VARIABLE_DATA &&
               window.CAFE24.FRONT_EXTERNAL_SCRIPT_VARIABLE_DATA.common_member_id_crypt) || ''; } catch (e) {}
    if (!v) { try { v = (window.EC_FRONT_EXTERNAL_SCRIPT_VARIABLE_DATA &&
                         window.EC_FRONT_EXTERNAL_SCRIPT_VARIABLE_DATA.common_member_id_crypt) || ''; } catch (e) {} }
    var t = String(v || '').trim().toLowerCase();
    return (!t || t === '0' || t === 'guest' || t === 'null' || t === 'undefined') ? 'guest' : 'member';
  } catch (e) { return 'guest'; }
}

/* ══════════════ 개인정보 세정 (2026-09-07 신설) ══════════════
   🔴 클릭 계측이 링크 주소와 버튼 글자를 «원문 그대로» GA4 로 보내고 있었다.
      우리 재입고 알림 버튼이 `mailto:cs@…?subject=…` 라 이 경로가 이미 살아 있었다.
      주소에 email=·tel=·주문번호가 붙어 있으면 그대로 구글로 나간다 — 정책 위반이라
      속성 자체가 위험해진다.
   🔑 «과하게» 지우지 않는다 — 어느 화면에서 눌렸는지(host+path)는 분석에 필요하므로 남긴다.
      지우는 것은 «누구인지 알 수 있는 것»뿐: 쿼리·해시·이메일·전화·긴 숫자열. */
var FJP_PII = (function () {
  var EMAIL = /[\w.+-]+@[\w-]+\.[\w.-]+/g;
  var PHONE = /(?:\+?\d[\d\-\s().]{7,}\d)/g;
  var ORDER = /\d{8}-\d{7}/g;
  var LONGNUM = /\d{7,}/g;
  function text(t) {
    try {
      return String(t || '').replace(EMAIL, '(메일)').replace(ORDER, '(주문번호)')
        .replace(PHONE, '(번호)').replace(LONGNUM, '(숫자)').replace(/\s+/g, ' ').trim().slice(0, 60);
    } catch (e) { return ''; }
  }
  function url(h) {
    try {
      var v = String(h || '');
      if (!v) return '';
      if (/^mailto:/i.test(v)) return 'mailto:(가림)';     /* 주소·제목 전부 제거, «메일 링크였다»만 남긴다 */
      if (/^tel:/i.test(v)) return 'tel:(가림)';
      if (/^javascript:/i.test(v) || v === '#' || v === '#none') return v.slice(0, 20);
      var u = new URL(v, location.href);
      if (!/^https?:$/.test(u.protocol)) return u.protocol;
      return (u.host + u.pathname).slice(0, 80);           /* 쿼리·해시 제거 */
    } catch (e) { return ''; }
  }
  return { text: text, url: url };
})();

/* 앱 안 브라우저 판정(2026-10-25) — 사용자 에이전트 글자만 본다. 낮은 종류 수의 이름만 돌려준다.
   ⚠️ Electron 같은 넓은 말은 쓰지 않는다(LINE·Slack PC 앱이 Electron — 9/6 함정 6b 와 같은 이유). */
function FJP_INAPP() {
  try {
    var ua = String(navigator.userAgent || '');
    if (/ Line\/\d/.test(ua)) return 'line';
    if (/Instagram/.test(ua)) return 'instagram';
    if (/FBAN|FBAV|FB_IAB|FBIOS/.test(ua)) return 'facebook';
    if (/musical_ly|BytedanceWebview|TikTok/i.test(ua)) return 'tiktok';
    if (/YJApp-(IOS|ANDROID)/i.test(ua)) return 'yahoo';
    if (/KAKAOTALK/i.test(ua)) return 'kakaotalk';
    if (/TwitterAndroid|Twitter for/i.test(ua)) return 'twitter';
    if (/ GSA\/\d/.test(ua)) return 'google';
    return '';
  } catch (e) { return ''; }
}

/* ══════════════ 모듈 0 — 유입 박제(퍼스트파티 어트리뷰션) ══════════════
   한국몰 attr_capture.js 의 «유입 박제» 부분만 이식한다.
   최초유입(ft_*)과 최종유입(lt_*)을 브라우저에 저장해 두었다가 결제시작·주문완료 이벤트에
   붙인다 — KOMOJU 결제창을 다녀오는 동안 유입정보가 사라져도 「어느 광고가 팔았나」가 남는다.
   🔴 한국몰의 «서버 비콘»(order_attr_beacon)은 이식하지 않았다 — 그건 네이버페이·카카오페이
      «앱 안 브라우저»가 저장값을 날려버리는 문제를 푸는 장치인데, 일본은 그 상황이 없다
      (KOMOJU 는 보통의 페이지 이동이라 저장값이 살아남는다). 자세한 판단은 보고서 참조. */
(function () {
  try {
    if (!FJP_C24_OK) return;
    var LS; try { LS = window.localStorage; } catch (e) { return; }
    var K = 'fjp_attr';
    function refClass() {
      try {
        var r = document.referrer; if (!r) return { source: '(direct)', medium: '(none)' };
        var h = new URL(r).hostname.replace(/^www\./, '');
        /* 🔴 정확일치로 보면 fitablejp.com → m.fitablejp.com «모바일 자동전환» 한 번에
           우리 도메인이 외부 유입으로 잡혀 광고 귀속이 증발한다(한국몰 attr_capture 와 같은 방식으로 정정). */
        if (h.indexOf('fitablejp') > -1 || h === (location.hostname || '')) return null;
        if (/(^|\.)google\./.test(h)) return { source: 'google', medium: 'organic' };
        if (/(^|\.)yahoo\./.test(h)) return { source: 'yahoo', medium: 'organic' };
        if (/bing\./.test(h)) return { source: 'bing', medium: 'organic' };
        if (/instagram|ig\.me/.test(h)) return { source: 'instagram', medium: 'referral' };
        if (/facebook|(^|\.)fb\.|fb\.me/.test(h)) return { source: 'facebook', medium: 'referral' };
        if (/makuake/.test(h)) return { source: 'makuake', medium: 'referral' };
        if (/camp-?fire\.jp/.test(h)) return { source: 'campfire', medium: 'referral' };
        if (/line\.me|lin\.ee/.test(h)) return { source: 'line', medium: 'referral' };
        if (/t\.co|twitter|x\.com/.test(h)) return { source: 'twitter', medium: 'referral' };
        if (/tiktok/.test(h)) return { source: 'tiktok', medium: 'referral' };
        return { source: h.slice(0, 60), medium: 'referral' };
      } catch (e) { return null; }
    }
    /* ── 2026-10-25 강화 ──
       ① 클릭ID 를 더 알아본다: gclid 외에 gbraid·wbraid(구글 iOS)·yclid(야후 재팬)·ldtag_cl(LINE 광고)
          ·ttclid(틱톡)·msclkid(빙)·twclid(X). 값 자체는 저장·전송하지 않고 «어떤 클릭ID였나»(종류)만 남긴다.
          ⚠️ 카페24는 /product/detail.html?product_no=N 을 SEO 주소로 301 보내며 utm_* 만 남기고
             클릭ID 를 전부 버린다(10/25 curl 실측). 그 경우 이 파일은 클릭ID 를 볼 수 없다 → 광고 도착
             주소를 SEO 주소로 바꾸거나 utm 을 붙이는 쪽이 정답(광고 쪽 제안서 참조).
       ② utm_term·도착 화면(landing — 쿼리 없는 화면 종류만) 저장.
       ③ 리퍼러도 utm 도 클릭ID 도 없는데 «앱 안 브라우저»(LINE·인스타 등)면 (direct) 대신
          <앱>/inapp 으로 적는다. LINE 대화방 링크는 리퍼러가 비어 (direct) 로 둔갑하던 몫이다.
       ④ 최종유입 유효기간 30일 → 90일(최초유입과 같게, GA4 마지막 비직접 클릭 창과 같게).
       ⛔ 고객정보(이름·연락처·메일·주소)는 어떤 칸에도 넣지 않는다 — 검색어는 메일·전화 모양을 지운다. */
    var CLICK_IDS = [            /* 순서 = 우선순위. fbclid → gclid 순서는 예전 동작 그대로 */
      ['fbclid', 'facebook', 'cpc'], ['gclid', 'google', 'cpc'], ['gbraid', 'google', 'cpc'],
      ['wbraid', 'google', 'cpc'], ['yclid', 'yahoo', 'cpc'], ['ldtag_cl', 'line', 'cpc'],
      ['ttclid', 'tiktok', 'cpc'], ['msclkid', 'bing', 'cpc'], ['twclid', 'twitter', 'cpc']
    ];
    function clickId(q) {
      for (var i = 0; i < CLICK_IDS.length; i++) if (q.get(CLICK_IDS[i][0])) return CLICK_IDS[i];
      return null;
    }
    function landingKey() {
      try {
        var p = location.pathname || '/';
        if (p === '/' || /^\/index\.html$/.test(p)) return 'home';
        var pm = location.search.match(/[?&]product_no=(\d+)/) || p.match(/^\/product\/[^\/]+\/(\d+)(?:\/|$)/);
        if (pm && /^\/product\//.test(p) && !/^\/product\/(list\d*|search)\.html/.test(p)) return 'product/' + pm[1];
        var cm = location.search.match(/[?&]cate_no=(\d+)/);
        if (/^\/product\/list\d*\.html$/.test(p)) return 'list/' + (cm ? cm[1] : '');
        var cp = p.match(/^\/category\/[^\/]+\/(\d+)(?:\/|$)/);        /* 일본몰 분류 주소 /category/<이름>/<번호>/ */
        if (cp) return 'list/' + cp[1];
        var d = p; try { d = decodeURIComponent(p); } catch (e) {}
        return FJP_PII.text(d.slice(0, 80));         /* 쿼리·해시는 버리고, 경로도 메일·전화 모양은 지운다 */
      } catch (e) { return ''; }
    }
    /* 캠페인·소재 칸은 광고 ID(긴 숫자)가 정상값이라 숫자는 두고 «메일 주소 모양»만 지운다 */
    function noMail(v) {
      try { return String(v || '').replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '(메일)'); } catch (e) { return ''; }
    }
    function cleanTerm(t) {
      try { return FJP_PII.text(t); } catch (e) { return ''; }
    }
    var CUR_LANDING = landingKey();
    function current() {
      var q = new URLSearchParams(location.search);
      var s = q.get('utm_source'), m = q.get('utm_medium'), c = q.get('utm_campaign'), ct = q.get('utm_content');
      var ck = clickId(q), tm = cleanTerm(q.get('utm_term') || '');
      var extra = { term: tm, click: ck ? ck[0] : '', landing: CUR_LANDING };
      if (s) return Object.assign({ source: noMail(s).slice(0,80), medium: noMail(m).slice(0,80), campaign: noMail(c).slice(0,120), content: noMail(ct).slice(0,120) }, extra);
      if (ck) return Object.assign({ source: ck[1], medium: ck[2], campaign: '', content: '' }, extra);
      var r = refClass();
      if (r && r.source === '(direct)') {
        var app = FJP_INAPP();
        if (app) return Object.assign({ source: app, medium: 'inapp', campaign: '', content: '', weak: 1 }, extra);
      }
      return r ? Object.assign({ source: r.source, medium: r.medium, campaign: '', content: '' }, extra) : null;
    }
    /* 유효기간 — 최초유입 90일 · 최종유입 90일(2026-10-25 30일→90일, 대표 지시).
       없으면 «3개월 전 광고»가 영원히 마지막 유입 자리를 차지한다. */
    var TTL_LT = 90 * 24 * 3600 * 1000, TTL_FT = 90 * 24 * 3600 * 1000, NOW = Date.now();
    var FIELDS = ['source', 'medium', 'campaign', 'content', 'term', 'click', 'landing'];
    /* 기한 지난 유입을 «지우는» 함수 — 저장할 때와 읽을 때 «같은 규칙»을 쓴다.
       (한쪽에만 두면 기한이 지난 값이 저장소에 남아 그대로 실려 나간다) */
    function prune(v, t) {
      v = v || {};
      if (v.lt_source && !v.lt_ts) v.lt_ts = t;        /* 옛 기록엔 시각이 없다 → 지금부터 나이를 센다 */
      if (v.ft_source && !v.ft_ts) v.ft_ts = t;
      if (v.lt_ts && t - v.lt_ts > TTL_LT) {
        FIELDS.forEach(function (f) { delete v['lt_' + f]; }); delete v.lt_ts;
      }
      if (v.ft_ts && t - v.ft_ts > TTL_FT) {
        FIELDS.forEach(function (f) { delete v['ft_' + f]; }); delete v.ft_ts;
      }
      return v;
    }
    var store = {};
    try { store = JSON.parse(LS.getItem(K) || '{}') || {}; } catch (e) { store = {}; }
    var pruned = JSON.stringify(store);
    store = prune(store, NOW);
    if (JSON.stringify(store) !== pruned) { try { LS.setItem(K, JSON.stringify(store)); } catch (e) {} }
    var now = current();
    /* 🔴 몰 안에서 페이지를 옮기면 referrer 가 비어 있는 경우가 있다(주문 흐름은 POST 라 특히).
       그때 (direct) 로 덮으면 «광고로 들어온 사람»이 결제 시점에 직접유입으로 둔갑한다(9/6 실측).
       → «유효기간 안의» 저장값이 있을 때만 덮어쓰기를 막는다(기한이 지나면 정상적으로 갱신). */
    if (now && now.source === '(direct)' && store.lt_source) now = null;
    /* 앱 안 브라우저 추정(<앱>/inapp)은 «약한 신호»다 — 정보가 있는 저장값은 절대 덮지 않는다.
       🔴 인스타 인앱의 판정 이름(instagram)과 메타 광고 저장값(meta·ig)은 이름이 달라서, «같은 출처면 보존»
          식으로 짜면 결제 도중 리퍼러 빈 화면에서 메타 귀속이 지워진다(10/25 리뷰에서 재현). 인앱 저장소는
          앱마다 따로라 다른 출처를 바꿔야 할 일이 거의 없다. 저장값이 (direct) 뿐이면 정보가 없으므로 바꾼다. */
    if (now && now.weak && store.lt_source && store.lt_source !== '(direct)') now = null;
    if (now) {
      /* 모든 칸을 함께 쓴다 — 새 접점에 검색어가 없으면 옛 접점의 검색어가 남아 섞이지 않게 '' 로 덮는다 */
      if (!store.ft_source) {
        FIELDS.forEach(function (f) { store['ft_' + f] = now[f] || ''; }); store.ft_ts = NOW;
      }
      FIELDS.forEach(function (f) { store['lt_' + f] = now[f] || ''; }); store.lt_ts = NOW;
      try { LS.setItem(K, JSON.stringify(store)); } catch (e) {}
    }
    var OUT_KEYS = [];
    ['ft_', 'lt_'].forEach(function (p) { FIELDS.forEach(function (f) { OUT_KEYS.push(p + f); }); });
    var UA_APP = FJP_INAPP();          /* 지금 화면이 어느 앱 안 브라우저인지(저장 안 함, 화면마다 다시 판정) */
    /* ══ 유입정보·회원여부를 «페이지당 한 번» dataLayer 에 깔아 둔다 (2026-09-07 신설) ══
       🔑 GTM 의 데이터영역은 «한 번 넣은 값이 그 페이지 내내 유지»된다. 그래서 여기서 한 번만
          깔아두면 그 뒤에 발생하는 모든 이벤트(스크롤·클릭·상품조회·가입…)의 태그가
          같은 값을 읽는다. 이벤트마다 일일이 붙일 필요가 없고, 빠뜨릴 위험도 없다.
       ⚠️ event 키를 넣지 않는다 — 값만 갱신하고 아무 태그도 발동시키지 않기 위해서다. */
    try {
      var seed = { member: FJP_MEMBER() };
      var a0 = {};
      try { a0 = JSON.parse(LS.getItem(K) || '{}') || {}; } catch (e) {}
      OUT_KEYS.forEach(function (k2) {
        if (a0[k2]) seed[k2] = a0[k2];
      });
      if (UA_APP) seed.ua_app = UA_APP;
      (window.dataLayer = window.dataLayer || []).push(seed);
    } catch (e) {}

    window.__fjpAttr = function () {
      try {
        var v = prune(JSON.parse(LS.getItem(K) || '{}') || {}, Date.now()), out = {};
        OUT_KEYS.forEach(function (k) {
          if (v[k]) out[k] = v[k];       /* 시각 같은 내부 필드는 GA4 로 안 내보낸다 */
        });
        if (UA_APP) out.ua_app = UA_APP;
        return out;
      } catch (e) { return {}; }
    };
  } catch (e) { window.__fjpAttr = function () { return {}; }; }
})();

/* ══════════════ 모듈 F — Clarity 사용자 지정 태그 (2026-09-06) ══════════════
   녹화를 «상품번호·최종유입·회원여부»로 걸러 보기 위한 태그. 값을 붙일 뿐 이벤트를 쏘지 않는다.
   Clarity 가 없으면(차단·미로드) 아무것도 안 한다. 회원 ID 원문은 절대 붙이지 않는다(회원/비회원만). */
(function () {
  try {
    if (!FJP_C24_OK) return;
    if (window.__fjpClarityTagged) return; window.__fjpClarityTagged = 1;
    function tag(k, v) { try { if (v && typeof window.clarity === 'function') window.clarity('set', k, String(v).slice(0, 80)); } catch (e) {} }
    var a = (window.__fjpAttr && window.__fjpAttr()) || {};
    var pm = location.pathname.match(/\/(\d+)\/?$/) || location.search.match(/product_no=(\d+)/);
    if (pm && /\/product\//.test(location.pathname)) tag('product_no', pm[1]);
    if (a.lt_source) tag('lt_source', a.lt_source + ' / ' + (a.lt_medium || ''));
    if (a.lt_campaign) tag('lt_campaign', a.lt_campaign);
    if (a.lt_content) tag('lt_content', a.lt_content);
    tag('member', FJP_MEMBER());
  } catch (e) {}
})();

/* ══════════════ 모듈 A — GA4 이커머스 ══════════════ */
(function () {
  try {
    if (!FJP_C24_OK) return;
    if (window.__fjpEc) return; window.__fjpEc = 1;

    var CUR = 'JPY';

    function dl() { return (window.dataLayer = window.dataLayer || []); }
    /* 한국몰과 동일: ecommerce 를 먼저 null 로 밀어 직전 이벤트의 items 가 안 묻게 한다 */
    function push(eventType, ecommerceObj, extra) {
      try {
        dl().push({ ecommerce: null, event_id: undefined });   /* 2026-11-01: 담기 event_id 가 다음 이벤트에 묻지 않게 */
        var o = { event: eventType, ecommerce: ecommerceObj };
        if (extra) for (var k in extra) if (extra[k] !== undefined && extra[k] !== '') o[k] = extra[k];
        dl().push(o);
      } catch (e) {}
    }
    function attr() { try { return (window.__fjpAttr && window.__fjpAttr()) || {}; } catch (e) { return {}; } }
    /* 🔑 «왜 0 인지» 알 수 있게 하는 진단 신호. 오늘 사고가 정확히 «흔적 없는 실패» 였다.
       화면에는 분명 물건이 있는데 카페24 값이 안 잡힐 때만 보낸다(정상적으로 빈 화면은 안 보냄). */
    function diag(what) {
      try {
        (window.dataLayer = window.dataLayer || []).push(
          { event: 'jp01_pdp_diag', cta_kind: String(what).slice(0, 40) });
      } catch (e) {}
    }

    /* ══ 준비되면 «한 번만» 실행 (2026-09-07 신설) ══
       🔴 카페24의 주문·장바구니 값(aBasketProductData·order_product 등)은 «본문 인라인 스크립트»가
          채운다. 그런데 이 파일은 GTM 이 async 로 넣기 때문에 그보다 «먼저» 실행될 수 있다.
          먼저 실행되면 값이 텅 빈 채로 읽힌다 — 2026-09-07 첫 실주문에서 GA4 구매가 통째로
          빠진 진짜 원인이 이것이었다.
       🔑 한국몰도 같은 이유로 늦게 읽는다: 이커머스 코드는 `window.onload`(load 이벤트) 뒤,
          주문귀속(attr_capture.js)은 거기서 **다시 600ms** 뒤(`setTimeout(orderAttr, 600)`).
       🔑 이 파일 안에서도 회원식별(모듈 D)은 이미 `setTimeout(go, 3000)` 으로 대비해 놓고
          정작 «구매»에는 안 넣었던 것이 사고의 전부다.
       ⛔ «먼저 쏘고 나중에 재시도»는 쓰지 않는다 — 중복 발화·빈 값으로 «보냄» 처리되는 사고가 난다.
       ✅ 준비될 때까지 짧게 기다렸다가 한 번만 보낸다. run() 이 true 를 돌려줘야 «보냈다»로 친다. */
    function whenReady(isReady, run, opts) {
      opts = opts || {};
      var delays = opts.delays || [0, 300, 600, 1200, 2500, 4000];   /* 마지막이 마감시한 */
      var done = false;
      function attempt(force) {
        if (done) return;
        var ok = false;
        try { if (!isReady() && !force) return; } catch (e) { if (!force) return; }
        try { ok = run(force); } catch (e) { ok = false; }
        if (ok) done = true;
      }
      for (var i = 0; i < delays.length; i++) {
        (function (ms, last) {
          setTimeout(function () { attempt(last && opts.forceAtDeadline !== false); }, ms);
        })(delays[i], i === delays.length - 1);
      }
      if (opts.flushOnExit) {
        /* 사용자가 일찍 떠나도 마지막으로 한 번 — 중복은 주문번호로 막힌다 */
        var flush = function () { attempt(true); };
        document.addEventListener('visibilitychange', function () {
          if (document.visibilityState === 'hidden') flush();
        }, true);
        window.addEventListener('pagehide', flush, true);
      }
      return { flush: function () { attempt(true); } };
    }
    function num(v) {
      var n = parseFloat(String(v == null ? '' : v).replace(/[^0-9.\-]/g, ''));
      return isFinite(n) ? n : 0;
    }
    function q(sel, root) { try { return (root || document).querySelector(sel); } catch (e) { return null; } }
    function qa(sel, root) { try { return [].slice.call((root || document).querySelectorAll(sel)); } catch (e) { return []; } }

    /* 상품번호: 쿼리 → SEO 경로(/product/<슬러그>/<no>/) → 카페24 전역 */
    function productNo() {
      var m = location.search.match(/[?&]product_no=(\d+)/) ||
              location.pathname.match(/\/product\/[^\/]+\/(\d+)(?:\/|$)/);
      if (m) return m[1];
      if (typeof window.iProductNo !== 'undefined' && window.iProductNo) return String(window.iProductNo);
      return null;
    }
    function item(id, name, cat, qty, price, variant) {
      return {
        item_id: String(id == null ? '' : id),
        item_name: String(name == null ? '' : name),
        item_category: String(cat == null ? '' : cat),
        quantity: num(qty) || 1,
        price: num(price),
        item_variant: variant == null ? '_' : String(variant)
      };
    }
    /* 🔴 카페24는 «같은 이름의 필드»를 화면마다 다른 뜻으로 준다(2026-09-06 실측):
         · 장바구니 aBasketProductData.product_sum_price = 49,900 → «단가»
         · 주문서   aBasketProductOrderData.product_sum_price = 99,800 → «줄 합계»(수량 2)
       그래서 product_sum_price 를 쓰면 화면에 따라 금액이 2배가 된다.
       두 객체 모두 product_price(단가) + opt_price(옵션 추가금) 는 뜻이 같으므로 이걸 정본으로 쓴다. */
    function unitPrice(o) {
      var base = num(o.product_price);
      if (!base) base = num(o.product_sale_price) || num(o.product_sum_price);
      return base + num(o.opt_price || o.option_price || 0);
    }
    function sum(items) {
      var t = 0; for (var i = 0; i < items.length; i++) t += items[i].price * items[i].quantity;
      return t;
    }
    function stripOpt(s) {
      /* 「[オプション: 화이트]」 / 「[옵션: …]」 양쪽 표기 제거 */
      return String(s || '').replace(/^\s*\[[^:\]]*:\s*/, '').replace(/\]\s*$/, '').trim();
    }
    function qty() {
      var el = q('#option_box1_quantity') || q('#quantity') || q('input[name=quantity]');
      var n = el ? num(el.value) : 1;
      return n > 0 ? n : 1;
    }

    /* ── 담기 «이미 보냄» 상태 (2026-11-01, 대만 v5 tag19 이식) ──
       예전: 같은 내용이면 2초 안에 한 번만(시간창) → 응답이 2초 넘게 늦으면 2번, 2초 안에 진짜로 2번 담으면 1번.
       지금: 담기 시도 1건 = 식별자(id) 1개. 클릭 경로·담기 통신 경로·다음 화면이 같은 목록을 본다.
       id 는 GA4 event_id · 메타 eventID 로 같이 넘긴다(태그 50 이 같은 신호·같은 id 로 보낸다). */
    var PEND = 'fjp_atc_pending', K_ATC = 'fjp_atc_sent', atcMem = {};
    function atcList() { try { return JSON.parse(sessionStorage.getItem(K_ATC) || '[]') || []; } catch (e) { return []; } }
    function atcWasSent(id) { return !!atcMem[id] || atcList().indexOf(id) > -1; }
    function atcMarkSent(id) { atcMem[id] = 1; try { var l = atcList(); l.push(id); sessionStorage.setItem(K_ATC, JSON.stringify(l.slice(-100))); } catch (e) {} }
    function clearPend(id) { try { var r = sessionStorage.getItem(PEND); if (r && (!id || (JSON.parse(r) || {}).id === id)) sessionStorage.removeItem(PEND); } catch (e) { try { sessionStorage.removeItem(PEND); } catch (e2) {} } }
    function newAtcId() { return 'jp_atc_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
    function sendAtc(id, ec) {
      if (!id || !ec || atcWasSent(id)) return false;
      atcMarkSent(id); clearPend(id);
      var ex = {}, at = attr(); for (var k in at) if (Object.prototype.hasOwnProperty.call(at, k)) ex[k] = at[k];
      ex.event_id = id;
      push('add_to_cart2', ec, ex);
      return true;
    }
    /* 직전 페이지에서 «담기»를 눌렀는데 그 화면에서 못 보냈다면 여기서 한 번 보낸다(폼 전송형·화면 이동 대비) */
    try {
      var _pend = sessionStorage.getItem(PEND);
      if (_pend) {
        sessionStorage.removeItem(PEND);
        var _o = JSON.parse(_pend);
        if (_o && _o.ec && Date.now() - (_o.ts || 0) < 60000) sendAtc(_o.id || newAtcId(), _o.ec);   /* id 없는 옛 보류분도 1번 */
      }
    } catch (e) {}

    /* 2회차(11/1) 되돌리기 대비: 버전 50 이 적은 구매 목록(객체만)에 최근 20건 주문번호 문자열을 덧붙여 둔다.
       버전 48 옛 코드(문자열 indexOf)로 되돌려도 이미 보낸 주문을 다시 보내지 않게. 이미 있으면 아무것도 안 한다. */
    try {
      ['fjp_purchase_sent', 'fjp_fb_purchase_sent'].forEach(function (k) {
        var r = localStorage.getItem(k); if (!r || r.indexOf('{') < 0) return;
        var l = JSON.parse(r); if (!l || !l.length) return;
        var ids = [], has = {};
        for (var i = 0; i < l.length; i++) { if (typeof l[i] === 'string') has[l[i]] = 1; else if (l[i] && l[i].id) ids.push(String(l[i].id)); }
        var miss = ids.slice(-20).filter(function (x) { return !has[x]; });
        if (miss.length) localStorage.setItem(k, JSON.stringify(l.concat(miss)));
      });
    } catch (e) {}

    var path = location.pathname;
    var isPdp   = FJP_IS_PDP && !!productNo();
    var isCart  = /\/order\/basket/.test(path);
    var isForm  = /\/order\/orderform/.test(path);
    var isDone  = /\/order\/order_result/.test(path);

    /* ── view_item_list / select_item (2026-10-25 신설) ──────────────
       홈·분류·검색 화면에 보이는 상품 링크를 «목록»으로 본다. 화면당 view_item_list 1회,
       같은 상품 select_item 은 화면당 1회. 상세·장바구니·주문·회원·게시판 화면은 제외
       (상세는 view_item 이 따로 있고, 게시판 링크는 상품 «선택»이 아니다).
       값(가격)은 넣지 않는다 — 목록 금액은 화면마다 표기가 달라 틀린 금액보다 빈 값이 낫다.
       상품명(item_name)도 넣지 않는다(1회차 리뷰) — 목록 링크 글자는 분류·문구·가격이 섞여 view_item 의
       상품명과 달라져 GA4 상품 보고가 갈라지고, 화면 글자를 긁는 것 자체가 개인정보 위험이다. item_id 만으로 충분. */
    var isListish = !FJP_IS_PDP && !isCart && !isForm && !isDone &&
                    !/^\/(order|member|myshop|board|article|exec|api)\//.test(path);
    if (isListish) {
      var LN = (function () {
        if (path === '/' || /^\/index\.html$/.test(path)) return 'home';
        var cm = location.search.match(/[?&]cate_no=(\d+)/);
        if (/^\/product\/list\d*\.html$/.test(path)) return 'category_' + (cm ? cm[1] : '');
        var cp = path.match(/^\/category\/[^\/]+\/(\d+)(?:\/|$)/);   /* 일본몰 메뉴의 분류 주소(1회차 리뷰) */
        if (cp) return 'category_' + cp[1];
        if (/^\/product\/search\.html$/.test(path)) return 'search';
        return 'other';
      })();
      var pnoOf = function (a) {
        var h = (a && a.getAttribute && a.getAttribute('href')) || '';
        /* 상품 상세 주소 두 모양만 상품으로 본다 — 게시판 글(/board/product/read.html?…product_no=) 은 제외 */
        var m = h.match(/^(?:https?:\/\/[^\/]+)?\/product\/detail\.html\?(?:[^#]*&)?product_no=(\d+)/) ||
                h.match(/^(?:https?:\/\/[^\/]+)?\/product\/(?!list\d*\.html|search\.html|detail\.html)[^\/?#]+\/(\d+)(?:[\/?#]|$)/);
        return m ? m[1] : null;
      };
      var listItems = function () {
        var seen = {}, out = [];
        qa('a[href]').forEach(function (a) {
          var no = pnoOf(a); if (!no || seen[no] || out.length >= 20) return;
          seen[no] = 1;
          out.push({ item_id: no, index: out.length, item_list_id: LN, item_list_name: LN });
        });
        return out;
      };
      var listIdx = {};
      whenReady(
        function () { return listItems().length > 0; },
        function () {
          var its = listItems(); if (!its.length) return false;
          its.forEach(function (it) { listIdx[it.item_id] = it; });
          push('view_item_list2', { item_list_id: LN, item_list_name: LN, items: its }, attr());
          return true;
        }, { forceAtDeadline: false });
      var selSent = {};
      document.addEventListener('click', function (e) {
        try {
          if (!e.isTrusted) return;
          if (e.button !== undefined && e.button !== 0) return;
          var a = e.target && e.target.closest && e.target.closest('a[href]'); if (!a) return;
          var no = pnoOf(a); if (!no || selSent[no]) return;
          selSent[no] = 1;
          var it = { item_id: no, item_list_id: LN, item_list_name: LN };
          if (listIdx[no]) it.index = listIdx[no].index;
          push('select_item2', { item_list_id: LN, item_list_name: LN, items: [it] }, attr());
        } catch (err) {}
      }, true);
    }

    /* ── view_item ─────────────────────────────────────────────── */
    if (isPdp) {
      var pno = productNo();
      var vi = [item(pno,
                     (typeof window.product_name !== 'undefined' ? window.product_name : document.title),
                     (typeof window.iCategoryNo !== 'undefined' ? window.iCategoryNo : ''),
                     qty(),
                     (typeof window.product_price !== 'undefined' ? window.product_price : 0),
                     '_')];
      push('view_item2', { value: sum(vi), currency: CUR, items: vi }, attr());

      /* ── add_to_cart : 「カートに入れる」 좌클릭 + 카페24 담기 통신(/exec/front/order/basket/) 훅 ──
         🔴 한국몰 3중 발화 재발 방지 3겹:
            ① 「今すぐ購入」(product_submit(1,…)) 클릭 뒤 1.5초는 담기로 세지 않는다
            ② (2026-11-01) 2초 시간창 대신 «담기 시도 1건 = 식별자 1개» — 클릭이 시도를 열고 그 뒤 첫 담기 통신이
               같은 시도에 붙는다. 통신이 붙으면 통신이 끝날 때 보낸다(응답이 3초 넘게 늦어도 1번),
               통신이 없으면 1.2초 뒤 클릭 쪽이 보낸다. 서로 다른 담기 2번 = 2건.
            ③ XHR·fetch 를 각각 한 번만 감싼다(__fjpAtcHooked) */
      var payFlag = 0;
      document.addEventListener('mousedown', markPay, true);
      document.addEventListener('touchstart', markPay, true);

      /* 🔑 일본몰 「カートに入れる」는 ajax 가 아니라 «폼 전송»이라 페이지가 통째로 넘어간다.
         전송이 잘리는 문제는 «담을 내용을 적어두고 다음 페이지에서 보내는» 방식으로 이미 해결했다
         (아래 startAtc 의 보류분). 그러므로 발화 시점을 mousedown/touchstart 로 당길 이유가 없다 —
         🔴 오히려 화면을 누른 채 스크롤하거나 우클릭·드래그로 빠져나가도 담기로 세는
            «유령 담기»가 생긴다(2026-09-06 코드리뷰). → «진짜 좌클릭»만 인정한다. */
      function yenAmt(sv) {
        var t = String(sv || '');
        var m = t.match(/[¥￥]\s*([0-9][0-9,]*)/)           /* ¥49,900 — 일본몰 현행 표기 */
             || t.match(/([0-9][0-9,]*)\s*(?:円|JPY)/i)      /* 49,900円 / 49,900 JPY */
             || t.match(/([0-9][0-9,]{2,})/);                /* 통화기호가 사라져도 숫자는 잡는다 */
        if (!m) return null;
        var v = parseFloat(m[1].replace(/,/g, ''));
        return v > 0 ? v : null;
      }
      function maybeAtc(e) {
        try {
          if (!e.isTrusted) return;
          if (e.button !== undefined && e.button !== 0) return;   /* 좌클릭만 — 우클릭·가운데클릭 제외 */
          var t = e.target; if (!t || !t.closest) return;
          var el = t.closest('a,button,input'); if (!el) return;
          var oc = (el.getAttribute && el.getAttribute('onclick')) || '';
          var cls = (typeof el.className === 'string') ? el.className : '';
          var tx = (el.innerText || el.value || '');
          if (!(/product_submit\s*\(\s*2\s*,/.test(oc) || /(^|\s)cart_btn(\s|$)/.test(cls) ||
                /カートに入れる|カートに追加/.test(tx))) return;
          /* 옵션이 있는데 안 골랐으면 카페24가 담기를 거부한다 → 발화하지 않는다(태그 50 과 동일).
             🔴 합계칸 표기가 바뀌거나 칸이 사라지면 «주력 상품 담기 계측이 통째로 0» 이 되고
                오류도 안 남는다 → 금액은 3중 정규식으로 읽고, 칸 자체가 없으면 «옵션을 골랐는가»로 판정. */
          var hasOpt = !!q('select[id^=product_option_id], .xans-product-option select');
          if (hasOpt) {
            var tp = q('#totalPrice');
            if (tp) {
              if (!yenAmt(tp.innerText || tp.textContent)) return;
            } else {
              var sel = q('select[id^=product_option_id]');
              if (sel && sel.selectedIndex <= 0) return;
            }
          }
          onCartClick();
        } catch (err) {}
      }
      document.addEventListener('click', maybeAtc, true);
      function markPay(e) {
        try {
          var t = e.target; if (!t || !t.closest) return;
          var el = t.closest('a,button,input'); if (!el) return;
          var oc = (el.getAttribute && el.getAttribute('onclick')) || '';
          var cls = (typeof el.className === 'string') ? el.className : '';
          if (/product_submit\s*\(\s*1\s*,/.test(oc) || /(^|\s)buy_btn(\s|$)/.test(cls) ||
              /npay_btn_item|__checkout_btn_comm/.test(cls)) { payFlag = Date.now(); }
        } catch (err) {}
      }
      /* 🔴 담기를 누르면 «그 자리에서» 페이지가 넘어간다(폼 전송). GA4 는 이벤트를 모아서
         보내기 때문에 그 사이에 전송이 통째로 잘린다(9/6 실측: 같은 조작이 어떤 땐 도착하고
         어떤 땐 사라짐). → 담을 «내용»만 브라우저에 적어두고, «다음 페이지가 열린 뒤»에
         한 번만 보낸다. 페이지가 안 넘어가는 스킨(ajax)이면 1.2초 뒤 그 자리에서 보낸다.
         어느 쪽이든 표식을 지우고 보내므로 두 번 세지 않는다. */
      function atcPayload() {
        var items = [item(pno,
                          (typeof window.product_name !== 'undefined' ? window.product_name : document.title),
                          (typeof window.iCategoryNo !== 'undefined' ? window.iCategoryNo : ''),
                          qty(),
                          (typeof window.product_price !== 'undefined' ? window.product_price : 0),
                          optionVariant())];
        applyOptionRows(items);
        return { value: sum(items), currency: CUR, items: items };
      }
      /* 2회차(11/1): 폴백으로 보낸 시도도 «보냄·요청 대기»로 열어 둔다. 클릭 뒤 15초 안에 처음 시작되는 담기 요청은
         그 시도에 묶이고, 이미 보냈으면 다시 보내지 않는다(요청이 1.2초 넘게 늦게 시작돼도 1건). 새 id 는 새 클릭이나
         클릭 없이 시작된 담기 요청(또는 15초 지난 요청)일 때만 만든다. */
      var openAtc = null, ATC_BIND_MS = 15000, firedAtc = [];   /* firedAtc = 폴백으로 보냈고 아직 요청이 안 붙은 시도(15초) */
      /* 3회차(11/1): 시간만 보고 묶지 않는다. 시도마다 «무슨 상품을 담았나»(상품번호·품목코드·수량)를 적어 두고,
         담기 요청 본문·주소에서 읽은 상품번호(+품목코드)가 같을 때만 그 시도에 묶는다. 다르면 새 시도·새 id.
         카페24 담기 요청 본문(11/1 실측): product_no=186&selected_item[]=1||P00000HE000B&option1=…&quantity=1 (폼 인코딩 문자열).
         요청에서 상품번호를 못 읽으면 2회차처럼 시간만 보고 묶고, 진단 신호 jp01_pdp_diag(cta_kind=atc_nopno_…)를 남긴다. */
      var ITEM_CODE = /^P[0-9A-Z]{11}$/;
      function atcIdent() {                                      /* 클릭 시점 화면: 이 상세의 상품번호 + 고른 품목코드 + 수량 */
        var codes = [], qn = 0;
        qa('tbody.option_products tr.option_product').forEach(function (r) {
          var c = q('input.option_box_id', r) || q('input[name^="item_code"]', r);
          if (c && c.value) codes.push(String(c.value));
          var qv = q('input.quantity_opt', r); if (qv) qn += num(qv.value) || 0;
        });
        if (!codes.length) { var sel = q('select[id^=product_option_id]'); if (sel && sel.selectedIndex > 0 && ITEM_CODE.test(sel.value || '')) codes.push(sel.value); }
        return { pno: pno ? String(pno) : null, codes: codes, qty: qn || qty() };
      }
      function qsPairs(t, out) {
        String(t || '').split('&').forEach(function (kv) {
          if (!kv) return;
          var i = kv.indexOf('='), k = i < 0 ? kv : kv.slice(0, i), v = i < 0 ? '' : kv.slice(i + 1);
          try { k = decodeURIComponent(k.replace(/\+/g, ' ')); v = decodeURIComponent(v.replace(/\+/g, ' ')); } catch (e) {}
          out.push([k, v]);
        });
      }
      function reqIdent(url, body) {                             /* 담기 요청: 주소 뒤 ?… 와 본문(문자열·URLSearchParams·FormData)에서 읽는다 */
        var kv = [], p = null, codes = [], qn = 0, its = [], qf = 0, nm = '';
        try {
          var u = String(url || ''), qi = u.indexOf('?'); if (qi > -1) qsPairs(u.slice(qi + 1).split('#')[0], kv);
          if (typeof body === 'string') qsPairs(body, kv);
          else if (body && typeof body.forEach === 'function' && typeof body.get === 'function') body.forEach(function (v, k) { kv.push([String(k), typeof v === 'string' ? v : '']); });
        } catch (e) {}
        for (var i = 0; i < kv.length; i++) {
          var k = kv[i][0], v = String(kv[i][1] || '');
          if (k === 'product_no' && !p && /^\d+$/.test(v)) p = v;
          else if (/^selected_item\[\d*\]$/.test(k)) { var m = v.split('||'); if (m.length > 1 && m[1]) { codes.push(m[1]); qn += num(m[0]) || 0; its.push({ code: m[1], q: num(m[0]) || 0 }); } }
          else if (k === 'quantity' && !qf) qf = num(v) || 0;
          else if (k === 'product_name' && !nm) nm = v.slice(0, 120);
        }
        if (!codes.length) for (var j = 0; j < kv.length; j++) if (/^option\d+$/.test(kv[j][0]) && ITEM_CODE.test(kv[j][1] || '')) codes.push(kv[j][1]);
        return { pno: p, codes: codes, qty: qn, items: its, qf: qf, name: nm };
      }
      function codeKey(l) {                                     /* 품목코드 집합 정규화: 공백 제거·대문자·중복 제거·정렬 */
        var m = {}, o = [];
        for (var i = 0; i < l.length; i++) { var c = String(l[i] == null ? '' : l[i]).replace(/\s+/g, '').toUpperCase(); if (c && !m[c]) { m[c] = 1; o.push(c); } }
        return o.sort().join(',');
      }
      function codeOne(c) { return String(c == null ? '' : c).replace(/\s+/g, '').toUpperCase(); }
      function sameProd(a, r) {                                  /* r.pno 를 읽었을 때만 부른다 · 품목코드는 양쪽 다 있을 때만 비교(정규화한 전체 집합이 같을 때만 같음 — 리뷰 P1) */
        if (!a.pno) return true;
        if (a.pno !== r.pno) return false;
        if (a.codes && a.codes.length && r.codes.length) return codeKey(a.codes) === codeKey(r.codes);   /* [B,C]≠[B,D] · [B,C]=[C,B] */
        return true;
      }
      function reqPayload(r) {            /* 리뷰 P1: 클릭 없이 요청으로 만든 시도의 이벤트 내용
          · 화면 상품과 같은 상품번호 → 화면 금액(단가) 그대로, 수량은 요청 수량
          · 다른 상품번호 → 요청에서 읽은 상품번호·품목코드·수량만. 금액은 확실히 모르니 value·price 를 넣지 않는다(틀린 금액보다 빈칸) */
        var ps = r.items || [], nm = r.name || '';
        if (pno && String(pno) === r.pno) {
          /* 5회차(리뷰 P1): 요청 수량은 «품목코드»로 화면 품목에 짝짓는다(배열 순서 아님). 1:1 로 확실히 짝지어질 때만 화면 금액을 쓴다 */
          var ec = atcPayload(), its = ec.items, ok = false, rc = [];
          var rows = qa('tbody.option_products tr.option_product');
          rows.forEach(function (rw) { var c = q('input.option_box_id', rw) || q('input[name^="item_code"]', rw); rc.push(c && c.value ? codeOne(c.value) : ''); });
          if (its[0] && its[0].item_name) nm = its[0].item_name;
          if (!ps.length) {                                      /* 품목별 수량이 없는 요청: 화면 품목이 1개일 때만 quantity 칸으로 */
            if (its.length === 1) { if (r.qf > 0) its[0].quantity = r.qf; ok = true; }
          } else {
            var mq = {}, bad = false;
            for (var k = 0; k < ps.length; k++) { var ck = codeOne(ps[k].code); if (!ck || !(ps[k].q > 0) || mq[ck]) { bad = true; break; } mq[ck] = ps[k].q; }
            if (!bad && rows.length && rows.length === its.length && rows.length === ps.length) {   /* 화면 옵션 줄 = 요청 품목, 코드가 서로 1:1 */
              var seen = {}, all = true;
              for (var i = 0; i < rc.length; i++) { if (!rc[i] || seen[rc[i]] || !mq[rc[i]]) { all = false; break; } seen[rc[i]] = 1; }
              if (all) { for (var i2 = 0; i2 < its.length; i2++) its[i2].quantity = mq[rc[i2]]; ok = true; }
            } else if (!bad && !rows.length && its.length === 1 && ps.length === 1) { its[0].quantity = ps[0].q; ok = true; }   /* 옵션 줄 없는 화면 · 요청 품목 1개 */
          }
          if (ok) { ec.value = sum(its); return ec; }
          /* 짝을 확실히 못 맞춤 → 아래(요청 품목·수량만, 금액 빈칸) */
        }
        var out = [];
        for (var j = 0; j < ps.length; j++) out.push({ item_id: r.pno, item_name: nm, quantity: ps[j].q > 0 ? ps[j].q : 1, item_variant: ps[j].code });
        if (!out.length) out.push({ item_id: r.pno, item_name: nm, quantity: r.qf > 0 ? r.qf : 1, item_variant: '_' });
        return { currency: CUR, items: out };
      }
      function startAtc(r) {
        var who = (r && r.pno) ? r : atcIdent();
        var ec = (r && r.pno) ? reqPayload(r) : atcPayload();                 /* 클릭 없이 시작된 요청이면 그 요청의 상품번호로 적는다 */
        var a = { id: newAtcId(), ec: ec, ts: Date.now(), stored: false, claimed: false, pno: who.pno, codes: who.codes || [], qty: who.qty };
        try { sessionStorage.setItem(PEND, JSON.stringify({ id: a.id, ec: a.ec, ts: a.ts })); a.stored = true; } catch (e) {}
        return a;
      }
      function onCartClick() {
        try {
          if (payFlag && Date.now() - payFlag < 1500) return;   /* 즉시구매는 begin_checkout 이 잡는다 */
          var a = startAtc(); openAtc = a;
          setTimeout(function () {                               /* 담기 통신이 안 붙었으면(폼 전송·통신 없는 스킨) 여기서 발사 */
            try { if (!a.claimed) { sendAtc(a.id, a.ec); for (var fk = firedAtc.length - 1; fk >= 0; fk--) if (Date.now() - firedAtc[fk].ts > ATC_BIND_MS) firedAtc.splice(fk, 1); firedAtc.push(a); if (firedAtc.length > 50) firedAtc.shift(); } } catch (e) {}   /* 통신에 붙은 시도는 통신 결과로만(실패면 0건) · 보낸 뒤에도 openAtc 는 비우지 않는다(늦게 시작된 요청을 여기에 묶는다) */
          }, 1200);
        } catch (e) {}
      }
      /* 담기 통신이 시작될 때: 열린 시도(클릭 뒤 15초 안·아직 요청이 안 붙은 것)에 붙인다. 폴백으로 이미 보냈어도 같은 시도 → 다시 안 보냄 */
      function claimAtc(r) {
        var known = !!(r && r.pno), now = Date.now();
        var a = openAtc;
        if (a && (a.claimed || now - a.ts > ATC_BIND_MS)) { openAtc = null; a = null; }
        if (a && known && !sameProd(a, r)) a = null;              /* 3회차: 상품이 다르면 열린 시도는 그대로 두고(제 요청을 기다림) 이 요청은 따로 */
        else if (a) openAtc = null;
        if (!a) {                                                 /* A 클릭→A 폴백→B 클릭·B 요청→늦은 A 요청: A 에 묶는다(3건 방지) · 3회차: 같은 상품일 때만 */
          for (var fi = 0; fi < firedAtc.length; fi++) { var f = firedAtc[fi]; if (!f.claimed && now - f.ts <= ATC_BIND_MS && (!known || sameProd(f, r))) { a = f; break; } }
        }
        if (a) { for (var fj = firedAtc.length - 1; fj >= 0; fj--) if (firedAtc[fj] === a || firedAtc[fj].claimed) firedAtc.splice(fj, 1); }
        if (!known) diag(a ? 'atc_nopno_bound' : 'atc_nopno_new');   /* 상품번호를 못 읽어 시간만 보고 묶은(또는 새로 만든) 횟수 */
        if (!a && !(payFlag && now - payFlag < 1500)) a = startAtc(r);   /* 클릭을 못 잡은 담기(키보드 등) · 다른 상품 요청 */
        if (a) a.claimed = true;
        return a;
      }
      /* 담기 통신이 끝났을 때: 성공이면 보낸다. 0.4초 안에 화면을 떠나면 보내지 않고, 남겨 둔 보류분(같은 id)을 다음 화면이 1번 보낸다 */
      function finishAtc(a, ok) {
        try {
          if (!ok) { clearPend(a.id); return; }
          if (!a.stored) { sendAtc(a.id, a.ec); return; }      /* 보류분을 못 남겼으면(저장소 막힘) 기다리지 않고 지금 보낸다 */
          var leaving = false, onLeave = function () { leaving = true; };
          window.addEventListener('beforeunload', onLeave, true); window.addEventListener('pagehide', onLeave, true);
          setTimeout(function () {
            try { window.removeEventListener('beforeunload', onLeave, true); window.removeEventListener('pagehide', onLeave, true); if (!leaving) sendAtc(a.id, a.ec); } catch (e) {}
          }, 400);
        } catch (e) {}
      }
      function optionVariant() {
        var sel = q('select[id^=product_option_id]');
        if (sel && sel.selectedIndex > 0) return (sel.options[sel.selectedIndex].text || '').trim().slice(0, 80);
        var p = q('tbody.option_products tr.option_product p.product span');
        return p ? (p.textContent || '').trim().slice(0, 80) : '_';
      }
      /* 옵션이 여러 줄이면 줄마다 1 아이템(한국몰 updateOptionFields 와 같은 규칙) */
      /* 🔴 2026-09-06 실측 수리 — 담기 금액이 정확히 2배로 나갔다.
         상세페이지 옵션줄의 `input.option_box_price` 는 «단가»가 아니라 «그 줄의 합계»다
         (수량 2 · 단가 ¥49,900 일 때 값이 99,800). 그걸 단가 자리에 넣고 수량을 또 곱했다.
         → 줄 합계 ÷ 줄 수량으로 단가를 되돌린다. 장바구니·주문서와 같은 금액이 된다. */
      function unitOf(lineTotal, q1, fallback) {
        var n = num(lineTotal), k = num(q1) || 1;
        if (!n) return fallback;
        return k > 0 ? n / k : n;
      }
      function applyOptionRows(items) {
        var rows = qa('tbody.option_products tr.option_product');
        if (!rows.length || !items.length) return;
        var base = items[0], out = [];
        rows.forEach(function (r) {
          var qv = q('input.quantity_opt', r), pv = q('input.option_box_price', r), nv = q('p.product span', r);
          var qn = qv ? (num(qv.value) || base.quantity) : base.quantity;
          out.push(item(base.item_id, base.item_name, base.item_category, qn,
                        pv ? unitOf(pv.value, qn, base.price) : base.price,
                        nv ? (nv.textContent || '').trim() : base.item_variant));
        });
        qa('tbody.add_products tr.add_product').forEach(function (r) {
          var idv = q('input.add_product_id', r), nv = q('p.product', r),
              qv = q('input.quantity_add', r), pv = q('input.add_product_option_box_price', r);
          var qn = qv ? (num(qv.value) || 1) : 1;
          out.push(item(idv ? idv.value : '', nv ? (nv.textContent || '').trim() : '', '',
                        qn, pv ? unitOf(pv.value, qn, 0) : 0,
                        nv ? (nv.textContent || '').trim() : ''));
        });
        items.length = 0; Array.prototype.push.apply(items, out);
      }
      /* 담기 통신 훅 — 보낼 때(send/fetch 호출) 시도에 붙이고, 끝날 때 성공이면 보낸다. XHR·fetch 각각 한 번만 감싼다 */
      try {
        var HIT_ATC = /\/exec\/front\/order\/basket\//;
        if (!XMLHttpRequest.prototype.__fjpAtcHooked) {
          XMLHttpRequest.prototype.__fjpAtcHooked = 1;
          var xopen = XMLHttpRequest.prototype.open, xsend = XMLHttpRequest.prototype.send;
          XMLHttpRequest.prototype.open = function (m, u) { try { this.__fjpUrl = String(u || ''); } catch (e) {} return xopen.apply(this, arguments); };
          XMLHttpRequest.prototype.send = function () {
            try {
              var xhr = this;
              if (HIT_ATC.test(xhr.__fjpUrl || '')) {
                var a = claimAtc(reqIdent(xhr.__fjpUrl, arguments[0]));
                if (a) xhr.addEventListener('loadend', function () { finishAtc(a, xhr.status >= 200 && xhr.status < 400); });
              }
            } catch (e) {}
            return xsend.apply(this, arguments);
          };
        }
        if (window.fetch && !window.fetch.__fjpAtcHooked) {
          var ofetch = window.fetch;
          var nfetch = function (input, init) {
            var a = null;
            try { var u = (typeof input === 'string') ? input : (input && input.url) || ''; if (HIT_ATC.test(u)) a = claimAtc(reqIdent(u, init && init.body)); } catch (e) {}
            var p = ofetch.apply(this, arguments);
            if (a) { try { p.then(function (r) { finishAtc(a, !!(r && r.status >= 200 && r.status < 400)); }, function () { finishAtc(a, false); }); } catch (e) {} }
            return p;
          };
          nfetch.__fjpAtcHooked = 1; window.fetch = nfetch;
        }
      } catch (e) {}
    }

    /* ── view_cart / remove_from_cart ───────────────────────────── */
    if (isCart) {
      /* 삭제 감지 — 🔴 일본몰에서 «삭제»는 통신(ajax)이 아니라 «페이지 새로고침»으로 처리된다
           (2026-09-06 퍼널 실측: 2줄→1줄로 줄었는데 통신 훅이 한 번도 안 걸렸다).
           그래서 ①삭제 버튼을 «누른 사실»을 적어두고 ②다음 장바구니 화면에서 «실제로 사라진 줄»만
           보고한다. 확인창에서 «취소»를 눌렀으면 줄이 그대로라 아무것도 안 나간다.
           통신으로 처리하는 스킨을 위해 통신 훅도 함께 남겨 둔다(둘 다 «사라진 줄»만 본다). */
      var pfx = window.BASKET_CHK_ID_PREFIX || 'basket_chk_';
      var RM_PEND = 'fjp_rm_pending';
      function rowKeys() { return qa('[id^="' + pfx + '"]').map(function (c) { return c.id; }); }
      function snapshot() {
          var B = window.aBasketProductData || [];
          var snap = {};
          var chks = qa('[id^="' + pfx + '"]');
          chks.forEach(function (c, idx) {
            var k = c.id;
            if (B[idx]) {
              snap[k] = { p: B[idx].product_no, n: B[idx].product_name,
                          c: B[idx].main_cate_no, q: B[idx].quantity,
                          u: unitPrice(B[idx]),
                          v: stripOpt(B[idx].option_str && B[idx].option_str[0]) };
            } else {
              /* 🔑 카페24 값이 아직 안 채워졌는데 삭제를 누른 경우 — 최소 정보라도 남긴다.
                 금액은 모르므로 «넣지 않는다»(0 을 지어내지 않는다). */
              var row = c.closest && c.closest('tr,li,div');
              var nm = '';
              try { var e2 = row && row.querySelector('.ec-product-name, p.product, .prdName');
                    nm = e2 ? (e2.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60) : ''; } catch (e) {}
              var qn = 1;
              try { var qe = row && row.querySelector('input.quantity_opt, input[name*=quantity]');
                    qn = qe ? (parseInt(String(qe.value).replace(/[^0-9]/g, ''), 10) || 1) : 1; } catch (e) {}
              if (nm) snap[k] = { p: '', n: nm, c: '', q: qn, u: 0, v: '', partial: 1 };
            }
          });
          return snap;
        }
        function reportGone(snap, nowKeys) {
          var rm = [];
          for (var k in snap) {
            if (nowKeys.indexOf(k) === -1) {
              var r = snap[k];
              rm.push(item(r.p, r.n, r.c, r.q, r.u, r.v));
            }
          }
          if (rm.length) {
            var ecr = { currency: CUR, items: rm };
            var rv = sum(rm);
            if (rv) ecr.value = rv;            /* 금액을 모르면 0 대신 «안 넣는다» */
            push('remove_from_cart2', ecr, attr());
          }
          return rm.length;
        }

        /* ① 지난 화면에서 삭제를 눌렀다면, 지금 화면에서 «정말 사라졌는지» 확인해 보고한다.
           🔑 이 확인은 «장바구니가 비어 있어도» 해야 한다 — 마지막 한 줄을 지운 경우가 정확히
              그 상황이라, 내용 준비를 기다리는 안쪽에 두면 영영 보고되지 않는다. */
        try {
          var pend = sessionStorage.getItem(RM_PEND);
          if (pend) {
            sessionStorage.removeItem(RM_PEND);
            var po = JSON.parse(pend);
            if (po && po.snap && Date.now() - (po.ts || 0) < 120000) reportGone(po.snap, rowKeys());
          }
        } catch (e) {}

        /* ② 삭제 버튼 클릭을 적어둔다(전체비우기·선택삭제·줄삭제 모두) */
        document.addEventListener('click', function (e) {
          try {
            if (!e.isTrusted) return;
            if (e.button !== undefined && e.button !== 0) return;
            var t = e.target; if (!t || !t.closest) return;
            var el = t.closest('a,button,input'); if (!el) return;
            var oc = (el.getAttribute && el.getAttribute('onclick')) || '';
            var tx = (el.innerText || el.value || '');
            if (!(/Basket\.(deleteBasketItem|deleteBasket|emptyBasket)\s*\(/.test(oc) ||
                  /削除|カートを空にする/.test(tx))) return;
            sessionStorage.setItem(RM_PEND, JSON.stringify({ snap: snapshot(), ts: Date.now() }));
          } catch (err) {}
        }, true);

        /* ③ 통신으로 처리하는 스킨 대비 — 화면이 다시 그려진 뒤 사라진 줄이 있으면 보고 */
        var liveSnap = snapshot();
        hookBasketXhr(function () {
          setTimeout(function () {
            try {
              var nowKeys = rowKeys();
              if (reportGone(liveSnap, nowKeys)) {
                try { sessionStorage.removeItem(RM_PEND); } catch (e) {}   /* 두 번 세지 않는다 */
              }
              liveSnap = snapshot();
            } catch (e) {}
          }, 600);
        });

      /* ④ 장바구니 «내용»은 늦게 채워질 수 있다 → 준비되면 한 번만 보낸다.
         마감시한에도 강제로 보내지 않는다 — 정말로 빈 장바구니면 보낼 것이 없다(허수 금지). */
      whenReady(
        function () { var B = window.aBasketProductData; return !!(B && B.length); },
        function () {
          var B = window.aBasketProductData;
          if (!(B && B.length)) return false;
          var vc = [];
          for (var i = 0; i < B.length; i++) {
            vc.push(item(B[i].product_no, B[i].product_name, B[i].main_cate_no,
                         B[i].quantity, unitPrice(B[i]),
                         stripOpt(B[i].option_str && B[i].option_str[0])));
          }
          push('view_cart2', { value: sum(vc), currency: CUR, items: vc }, attr());
          liveSnap = snapshot();          /* 기준 스냅샷도 이때 다시 잡는다 */
          return true;
        }, { forceAtDeadline: false });

      /* 화면에는 장바구니 줄이 있는데 카페24 값이 끝내 안 잡히면 «조용한 실패» — 진단을 남긴다 */
      setTimeout(function () {
        try {
          var B = window.aBasketProductData;
          if ((!B || !B.length) && rowKeys().length > 0) diag('basket_rows_but_no_data');
        } catch (e) {}
      }, 5000);
    }

    /* ── begin_checkout ────────────────────────────────────────── */
    if (isForm) {
      /* 🔑 주문 내용은 아래 whenReady 가 «준비된 뒤» 채운다.
         결제수단 «듣기»는 지금 바로 걸어 둔다 — 고객이 우리보다 먼저 고를 수 있기 때문이다. */
      var bc = [];

      /* add_payment_info — 결제수단을 고른 순간(한국몰 addpayinfo.js 등가). 세션 1회. */
      var apiFired = 0, payTouchAt = 0;
      function isPayEl(el) {
        try {
          if (!el || !el.closest) return false;
          var n = el.closest('select,input,label,li,tr,div');
          for (var i = 0; i < 4 && n; i++, n = n.parentElement) {
            var nm = (n.name || '') + ' ' + (n.id || '') + ' ' +
                     (typeof n.className === 'string' ? n.className : '');
            if (/paymethod|payment|pay_method|settle/i.test(nm)) return true;
          }
        } catch (e) {}
        return false;
      }
      /* 🔴 예전엔 «화면 아무 곳»을 한 번만 건드려도 그 뒤의 모든 변경을 «고객 선택»으로 인정했다.
         그래서 카페24가 스크립트로 되쏘는 기본값(銀行振込) 변경이 먼저 잡혀 자리를 차지하고
         고객의 진짜 선택은 기록되지 않았다(2026-09-06 코드리뷰).
         → «결제수단 칸 근처»를 3초 안에 실제로 건드린 경우만 인정한다. */
      ['pointerdown', 'mousedown', 'touchstart', 'keydown'].forEach(function (t) {
        document.addEventListener(t, function (e) {
          try { if (e.isTrusted && isPayEl(e.target)) payTouchAt = Date.now(); } catch (err) {}
        }, true);
      });
      /* 🔴 주문서가 뜨자마자 결제수단만 고르고 결제해버리면, 그 시점엔 주문상품(bc)이 아직
         안 채워져 있어 조용히 사라졌다(2026-09-07 코드리뷰). → 고른 값을 적어뒀다가
         주문내용이 준비되는 시점에 «한 번» 다시 보낸다. */
      var pendingPay = null;
      function firePayInfo(pt) {
        if (apiFired) return;
        if (!bc.length) { pendingPay = (pt || ''); return; }   /* 아직 이르다 → 적어두고 나중에 */
        apiFired = 1;
        push('add_payment_info2', { value: sum(bc), currency: CUR, items: bc, payment_type: pt || '' }, attr());
      }
      document.addEventListener('change', function (e) {
        try {
          if (!e.isTrusted && !(payTouchAt && Date.now() - payTouchAt < 3000)) return;
          var t = e.target; if (!t) return;
          var isPay = (t.name && /paymethod|payment|pay_method|settle/i.test(t.name)) ||
                      (t.id && /paymethod|payment/i.test(t.id)) ||
                      (t.closest && t.closest('[id*=payment], [class*=payment], .xans-order-paymethod'));
          if (!isPay) return;
          var lab = '';
          try {
            if (t.tagName === 'SELECT' && t.selectedIndex >= 0) lab = (t.options[t.selectedIndex].text || '').trim();
            else { var l = t.closest('li,label,tr'); lab = l ? (l.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 40) : (t.value || ''); }
          } catch (e2) {}
          firePayInfo(lab);
        } catch (err) {}
      }, true);

      /* add_shipping_info — 배송지 칸을 사람이 처음 건드린 순간, 또는 그런 일 없이(저장된 주소 회원)
         결제 버튼을 누른 순간. 주문서 1회. (2026-10-25 신설)
         ⛔ 칸의 «값»은 절대 읽지 않는다 — 이름·주소·전화는 이벤트에 안 들어간다(어느 칸을 건드렸는지도 안 보냄).
         배송지 칸 이름은 카페24 일본몰 주문서 기준: fname·fzipcode·faddress·fphone·f_country·fsameaddr 등
         (국내형 rname·rzipcode·raddr·rphone 도 같이 받는다). */
      var shipFired = 0, pendingShip = false;
      var SHIP_RX = /^(fname2?|fzipcode|faddress2?|fphone|f_country|fsameaddr|no_fzipcode|ju_do|si_gun_dosi|rname|rzipcode|raddr|rphone|sameaddr)/i;
      function fireShipInfo() {
        if (shipFired) return;
        if (!bc.length) { pendingShip = true; return; }       /* 주문상품이 아직이면 적어두고 나중에 */
        shipFired = 1;
        push('add_shipping_info2', { value: sum(bc), currency: CUR, items: bc }, attr());
      }
      ['change', 'input'].forEach(function (tp) {
        document.addEventListener(tp, function (e) {
          try {
            if (!e.isTrusted || shipFired) return;
            var t = e.target; if (!t) return;
            if (SHIP_RX.test(String(t.name || '')) || SHIP_RX.test(String(t.id || ''))) fireShipInfo();
          } catch (err) {}
        }, true);
      });
      document.addEventListener('click', function (e) {
        try {
          if (!e.isTrusted || shipFired) return;
          var b = e.target && e.target.closest && e.target.closest('.btnSubmit, .ftbl-paybtn, [id^="btn_payment"]');
          if (b) fireShipInfo();
        } catch (err) {}
      }, true);

      /* 주문 내용이 채워지면 «한 번만» 보낸다. 마감시한에도 강제 발사하지 않는다
         — 정말로 빈 주문서면 보낼 것이 없다(허수 금지). */
      whenReady(
        function () { var O = window.aBasketProductOrderData; return !!(O && O.length); },
        function () {
          var O = window.aBasketProductOrderData;
          if (!(O && O.length)) return false;
          bc.length = 0;
          for (var j = 0; j < O.length; j++) {
            bc.push(item(O[j].product_no, O[j].product_name, O[j].main_cate_no,
                         O[j].quantity, unitPrice(O[j]),
                         stripOpt(O[j].option_str && O[j].option_str[0])));
          }
          if (!bc.length) return false;
          push('begin_checkout2', { value: sum(bc), currency: CUR, items: bc }, attr());
          if (pendingShip && !shipFired) fireShipInfo();                    /* 미뤄둔 배송지 입력 발사(퍼널 순서: 배송지→결제수단) */
          if (pendingPay !== null && !apiFired) firePayInfo(pendingPay);   /* 미뤄둔 결제수단 선택 발사 */
          return true;
        }, { forceAtDeadline: false });

      /* 주문서인데 주문상품을 끝내 못 읽었으면 «조용한 실패»다 — 결제수단 칸이 보이는데도
         값이 비었을 때만 진단을 남긴다(정말 빈 주문서는 제외). */
      setTimeout(function () {
        try {
          var O = window.aBasketProductOrderData;
          if ((!O || !O.length) && document.querySelector('select[id*=paymethod], input[name*=paymethod]')) {
            diag('orderform_no_data');
          }
        } catch (e) {}
      }, 5000);
    }

    /* ══ 가입·로그인 (2026-09-07 신설) ══
       🔴 가입 태그는 원래 «화면이 열리는 순간»에 걸려 있었다. 그 시점엔 우리 유입정보가 아직
          안 깔려 있어서 «어느 광고로 들어와 가입했는지»가 통째로 비었다(실측: 전부 (not set)).
          → 유입정보를 깐 «뒤»에 우리가 직접 신호를 보내고, 태그는 그 신호를 받게 바꾼다. */
    if (/\/member\/join_result/.test(path)) {
      try {
        (window.dataLayer = window.dataLayer || []).push(
          Object.assign({ event: 'jp_sign_up', method: 'cafe24', member: FJP_MEMBER() }, attr()));
      } catch (e) {}
    }
    /* 로그인 — 카페24는 «로그인 성공» 자체를 알려주는 신호가 없다.
       그래서 «이 방문에서 처음으로 로그인 상태가 확인된 순간»을 로그인으로 본다(방문당 1회). */
    try {
      if (FJP_MEMBER() === 'member' && !sessionStorage.getItem('fjp_login_sent')) {
        sessionStorage.setItem('fjp_login_sent', '1');
        (window.dataLayer = window.dataLayer || []).push(
          Object.assign({ event: 'jp_login', method: 'cafe24', member: 'member' }, attr()));
      }
    } catch (e) {}

    /* ── purchase ──────────────────────────────────────────────── */    if (isDone) {
      /* 🔴 2026-09-07 2차 수정 — 첫 실주문에서 GA4 구매가 빠진 «진짜» 원인은
         「목록이 없었다」가 아니라 **「아직 안 채워졌는데 너무 일찍 읽었다」** 였다.
         주문번호는 주소·본문에도 있어서 찾아졌지만(그래서 메타는 발화) 카페24 전역의
         order_product 만 그 시점에 비어 있었다.
         → 채워질 때까지 짧게 기다렸다가 «한 번만» 보낸다(whenReady 주석 참조). */
      /* 구매 중복 방지 목록: 주문번호당 1회. 2026-11-01: 최근 500건·90일(예전 20건), 옛 문자열 목록 이어받기.
         보내기 직전 «주문번호 잠금»으로 두 탭이 동시에 열려도 한 탭만 보낸다(대만 v6 와 같은 방식).
         www↔m 다른 출처끼리는 GA4 transaction_id 중복 제거에 맡긴다. */
      var K_SENT = 'fjp_purchase_sent', KEEP_N = 500, KEEP_MS = 90 * 864e5;
      /* 2회차(11/1) 되돌리기 호환: 버전 48 옛 코드는 «주문번호 문자열 목록»만 읽는다(indexOf).
         그래서 쓸 때 객체 목록 뒤에 최근 20건 주문번호를 문자열로 한 번 더 적는다(옛 코드가 slice(-20) 해도 남는다).
         읽을 때 객체와 짝인 문자열은 건너뛰고, 짝 없는 문자열(옛 목록·되돌린 기간에 적힌 것)만 이어받는다. */
      var LEGACY_N = 20;
      function sentNormalize(raw, keepN, keepMs) {
        var now = Date.now(), out = [], seen = {};
        for (var i = 0; i < raw.length; i++) { var y = raw[i]; if (y && typeof y === 'object' && y.id) seen[y.id] = 1; }
        for (var j = 0; j < raw.length; j++) {
          var x = raw[j];
          if (typeof x === 'string') { if (seen[x]) continue; seen[x] = 1; x = { id: x, ts: now, st: 'sent' }; }   /* 옛 목록(문자열 20개) 이어받기 */
          if (x && x.id && now - (x.ts || 0) < keepMs) out.push(x);
        }
        return out.slice(-keepN);
      }
      function sentSerialize(l, keepN) {
        var objs = l.slice(-keepN), sh = [];
        for (var i = Math.max(0, objs.length - LEGACY_N); i < objs.length; i++) sh.push(String(objs[i].id));
        return JSON.stringify(objs.concat(sh));
      }
      function readSent() {
        var raw = [];
        try { raw = JSON.parse(localStorage.getItem(K_SENT) || '[]') || []; } catch (e) { raw = []; }
        return sentNormalize(raw, KEEP_N, KEEP_MS);
      }
      function writeSent(l) { try { localStorage.setItem(K_SENT, sentSerialize(l, KEEP_N)); } catch (e) {} }
      function sentHas(l, id) { for (var i = 0; i < l.length; i++) if (l[i].id === id) return true; return false; }
      /* 주문번호 단위 «보내는 중» 잠금. Web Locks(navigator.locks) 가 있으면 그것으로, 없으면 localStorage 짧은 잠금
         (소유자 표 + 3초, 쓰고 나서 다시 읽어 내 것일 때만). 남이 잡고 있으면 3초 뒤 다시 본다(그 사이 보냈으면 목록에서 걸러짐). */
      function orderLock(name, fn) {
        try { if (navigator.locks && navigator.locks.request) { navigator.locks.request(name, function () { try { fn(); } catch (e) {} }); return; } } catch (e) {}
        var K = name, me = Math.random().toString(36).slice(2) + Date.now().toString(36), tries = 0;
        function retry() { if (++tries <= 3) setTimeout(attempt, 3100); }
        function attempt() {
          var cur = null, now = Date.now();
          try { cur = JSON.parse(localStorage.getItem(K) || 'null'); } catch (e) { cur = null; }
          if (cur && cur.o !== me && now - (cur.t || 0) < 3000) { retry(); return; }
          try { localStorage.setItem(K, JSON.stringify({ o: me, t: now })); } catch (e) { try { fn(); } catch (e2) {} return; }   /* 저장소가 막힌 브라우저 = 예전과 같이 진행 */
          setTimeout(function () {
            var c2 = null; try { c2 = JSON.parse(localStorage.getItem(K) || 'null'); } catch (e) {}
            if (!c2 || c2.o !== me) { retry(); return; }
            try { fn(); } catch (e) {}
            try { localStorage.removeItem(K); } catch (e) {}
          }, 60 + Math.floor(Math.random() * 60));
        }
        attempt();
      }

      function orderCtx() {
        var E = (window.CAFE24 && window.CAFE24.FRONT_EXTERNAL_SCRIPT_VARIABLE_DATA) ||
                window.EC_FRONT_EXTERNAL_SCRIPT_VARIABLE_DATA || {};
        /* 주문번호 — 한국몰 attr_capture.js 와 같은 순서로 찾는다 */
        var oid = String(E.order_id || '');
        if (!oid) { var om = location.search.match(/order_id=([0-9A-Za-z\-]+)/); if (om) oid = om[1]; }
        if (!oid) { var ob = (document.body && document.body.innerText || '').match(/\d{8}-\d{7}/); if (ob) oid = ob[0]; }
        return { E: E, op: E.order_product, oid: oid };
      }

      function sendPurchase(force) {
        var ctx = orderCtx();
        /* 주문번호가 없으면 «절대» 보내지 않는다 — 주문 없이 열리는 화면에서 허수가 찍히던
           2026-09-06 사고의 방어선이다. 기다려도 안 나오면 그냥 안 보낸다. */
        if (!ctx.oid) return false;
        var op = ctx.op;
        /* 아직 주문 내용이 안 채워졌으면 더 기다린다. 마감시한(force)에는 있는 것만으로 보낸다
           — 건수·금액이라도 확보하는 쪽이 통째로 놓치는 것보다 낫다(2026-09-07 1차 수정 원칙). */
        if (!(op && op.length) && !force) return false;

        if (sentHas(readSent(), ctx.oid)) return true;     /* 이미 보냈다 → 재시도 중단(잠금 안에서 한 번 더 본다) */

        /* 🔴 옵션 문자열을 «순서»로 갖다 붙이면 옵션 없는 상품이 섞였을 때 한 칸씩 밀린다.
           → 상품 목록과 개수가 «정확히» 같을 때만 쓰고, 아니면 비워 둔다(틀린 옵션보다 빈 값이 낫다). */
        var optTexts = [];
        qa('li[title="옵션"] > p.option, li[title="オプション"] > p.option').forEach(function (pe) {
          var t = (pe.textContent || '').trim();
          if (/^\s*\[/.test(t)) optTexts.push(stripOpt(t));
        });
        var rev = (op && op.length) ? op.slice().reverse() : [];
        var useOpt = (rev.length > 0 && optTexts.length === rev.length);
        var pi = [];
        rev.forEach(function (pp, idx) {
          pi.push(item(pp.product_no, pp.product_name, pp.category_no_3 || pp.category_no_2,
                       pp.quantity, unitPrice(pp), useOpt ? (optTexts[idx] || '') : ''));
        });

        /* 🔴 화면에서 긁은 첫 글자를 그대로 결제수단으로 쓰면 주문번호·주문일 같은 값이 들어간다.
           → 결제수단으로 «보이는 말»일 때만 채운다. */
        function payLabel(sv) {
          var t = String(sv || '').replace(/\s+/g, ' ').trim();
          return /銀行振込|クレジット|カード|コンビニ|Pay-?easy|ペイジー|後払い|代金引換|PayPal|Amazon\s*Pay|楽天/i.test(t)
                 ? t.slice(0, 40) : '';
        }
        var pt = payLabel(ctx.E.payment_method || ctx.E.pay_method || '');
        if (!pt) {
          var cands = qa('.pannelArea .ec-base-table span, .pannelArea .ec-base-table td, [class*=paymethod] span');
          for (var pk = 0; pk < cands.length && !pt; pk++) pt = payLabel(cands[pk].textContent);
        }

        /* ══ 금액 — «고객이 실제로 낸 돈»이 정본 (2026-09-07 3차 수정) ══
           🔴 예전엔 «상품 단가×수량 합계»를 정본으로 쓰고 화면의 결제총액을 폴백으로 뒀다.
              상품 합계에는 **쿠폰·할인이 반영되지 않아 매출과 ROAS 가 부풀어 오른다.**
              실증: 주문 20260907-0000366 — 상품합계 ¥49,900 vs 실결제 ¥49,700(쿠폰 ¥200).
              쿠폰을 크게 걸수록 그만큼 통째로 과대계상된다. → 우선순위를 뒤집는다.
           순서: ①카페24가 내려주는 «결제금액» 필드 ②화면의 「お支払総額/合計」 ③상품합계 ④없으면 생략
           ⚠️ 배송비: value 는 «고객이 낸 총액»이라 배송비가 포함된다(GA4 표준). 배송비를 따로 읽을 수
              있으면 shipping 파라미터로도 넣는다. 현재 일본몰은 送料 ¥0 이라 실질 차이는 없다.
           ⚠️ items 안의 price 는 «상품 단가» 그대로 둔다(GA4 표준). 그래서 items 합계와 value 가
              쿠폰·배송비만큼 어긋날 수 있는데 정상이다 — 할인은 주문 단위로 붙기 때문이다.
           ⚠️ 한국몰은 아직 «상품합계»를 쓴다(같은 결함). 두 나라 정의가 갈리므로 GA4 매출을
              한·일 비교에 쓸 땐 주의. 한국은 누적이 커서 정의 변경에 대표 판단이 필요 — 별건. */
        /* 2026-11-01 수정(대만 v3 와 같은 정책):
           · «값 없음»(undefined·null·빈칸·숫자 아님)과 «0엔»을 가른다. 포인트 전액 결제면 0 을 그대로 보낸다.
           · 하한(상품합계 10% 미만 거부)은 없앴다 — 포인트·쿠폰으로 거의 다 낸 주문이 할인 전 값으로 부풀었다.
             상한(상품합계 3배 초과 = 엉뚱한 필드)만 남긴다.
           · 순서: ①실결제 필드 payed_amount ②화면 실결제총액 「お支払(い)総額·お支払(い)合計·ご請求」
                   ③뜻이 애매한 총액 필드(0 은 안 믿음) ④화면 「合計金額」(0 은 안 믿음) ⑤상품합계
           · ①이 0 인데 화면 결제총액이 0 보다 크면 화면을 따른다(입금 전 주문이 0 으로 오는 경우 대비). */
        function amt(v) {
          if (v === undefined || v === null) return null;
          var s1 = String(v).replace(/[\s,]/g, '').replace(/^[¥￥]/, '').replace(/(?:円|JPY)$/i, '');
          if (s1 === '') return null;
          var n = Number(s1); return (isFinite(n) && n >= 0) ? n : null;
        }
        var itemsTotal = sum(pi);
        var val = null, shipFee = 0;
        function fits(n) { return n !== null && !(itemsTotal > 0 && n > itemsTotal * 3); }
        var bt = (document.body && document.body.innerText) || '';
        var scr = null, vm = bt.match(/お支払い?総額[^0-9]{0,12}([0-9][0-9,]*)/)
                          || bt.match(/お支払い?合計[^0-9]{0,12}([0-9][0-9,]*)/)
                          || bt.match(/ご請求[^0-9]{0,12}([0-9][0-9,]*)/);
        if (vm) { scr = amt(vm[1]); if (!fits(scr)) scr = null; }
        var VERIFIED = ['payed_amount'];
        for (var vk = 0; vk < VERIFIED.length && val === null; vk++) {
          var a1 = null; try { a1 = amt(ctx.E[VERIFIED[vk]]); } catch (e) {}
          if (fits(a1)) val = (a1 === 0 && scr !== null && scr > 0) ? scr : a1;
        }
        if (val === null && scr !== null) val = scr;
        if (val === null) {
          var PAY_KEYS = ['payment_amount', 'total_payment_amount', 'actual_payment_amount',
                          'settle_price', 'order_amount', 'total_price', 'pay_amount',
                          'order_price_amount', 'total_order_amount'];
          for (var ki = 0; ki < PAY_KEYS.length && val === null; ki++) {
            var a2 = null; try { a2 = amt(ctx.E[PAY_KEYS[ki]]); } catch (e) {}
            if (a2 !== null && a2 > 0 && fits(a2)) val = a2;
          }
        }
        if (val === null) { var vm2 = bt.match(/合計金額[^0-9]{0,12}([0-9][0-9,]*)/); if (vm2) { var a3 = amt(vm2[1]); if (a3 !== null && a3 > 0 && fits(a3)) val = a3; } }
        if (val === null && itemsTotal > 0) val = itemsTotal;   /* 할인 전 상품합계 — 없는 것보다는 낫다 */
        /* 배송비(있으면 별도 파라미터로) */
        try {
          for (var si = 0; si < 3 && !shipFee; si++) {
            shipFee = parseFloat(ctx.E[['shipping_fee', 'delivery_fee', 'shipping_charge'][si]]) || 0;
          }
          if (!shipFee) { var sm = bt.match(/(?:送料|配送料)[^0-9]{0,12}([0-9][0-9,]*)/); if (sm) shipFee = parseFloat(sm[1].replace(/,/g, '')) || 0; }
        } catch (e) {}

        var ec = { transaction_id: ctx.oid, currency: CUR, items: pi };
        if (val !== null) ec.value = val;     /* 0 엔도 그대로 보낸다. 아무 값도 못 구하면 키를 안 넣는다 */
        if (shipFee > 0) ec.shipping = shipFee;
        if (pt) ec.payment_type = pt;
        var oid = ctx.oid, ex = attr();
        var sendNow = function (name, fn) { fn(); };            /* 화면이 닫히는 중이면 비동기 잠금이 안 끝날 수 있다 → 바로 */
        var once = false, job = function () {
          if (once) return; once = true;
          var l = readSent();
          if (sentHas(l, oid)) return;                         /* 다른 탭이 먼저 보냈다 */
          l.push({ id: oid, ts: Date.now(), st: 'sending' }); writeSent(l);   /* 보내기 «전에» 표시 */
          push('purchase2', ec, ex);
          try { var l2 = readSent(); for (var i2 = 0; i2 < l2.length; i2++) if (l2[i2].id === oid) l2[i2].st = 'sent'; writeSent(l2); } catch (e) {}
        };
        (document.visibilityState === 'hidden' ? sendNow : orderLock)('fjp_plock_' + oid, job);
        /* 잠금을 기다리는 사이 화면이 닫히면 기다리지 않고 지금 한 번(목록을 다시 보고) */
        if (!once) {
          var onExit = function () { try { if (document.visibilityState === 'hidden') job(); } catch (e) {} };
          window.addEventListener('pagehide', function () { try { job(); } catch (e) {} }, true);
          document.addEventListener('visibilitychange', onExit, true);
        }
        return true;
      }

      whenReady(
        function () { var c = orderCtx(); return !!(c.oid && c.op && c.op.length); },
        sendPurchase,
        { flushOnExit: true }        /* 고객이 일찍 떠나도 마지막에 한 번 — 중복은 주문번호로 막힌다 */
      );
    }

    /* 담기/장바구니 ajax 훅 — XHR·fetch 각각 1회만 감싼다 */
    function hookBasketXhr(cb) {
      var HIT = /\/exec\/front\/order\/basket\//;
      try {
        if (!XMLHttpRequest.prototype.__fjpHooked) {
          XMLHttpRequest.prototype.__fjpHooked = 1;
          var send = XMLHttpRequest.prototype.send;
          XMLHttpRequest.prototype.send = function () {
            try {
              this.addEventListener('load', function () {
                try { if (HIT.test(this.responseURL || '')) fanout(); } catch (e) {}
              });
            } catch (e) {}
            return send.apply(this, arguments);
          };
        }
        if (window.fetch && !window.fetch.__fjpHooked) {
          var of = window.fetch;
          var nf = function (input) {
            var u = (typeof input === 'string') ? input : (input && input.url) || '';
            return of.apply(this, arguments).then(function (r) {
              try { if (HIT.test(u) || HIT.test((r && r.url) || '')) fanout(); } catch (e) {}
              return r;
            });
          };
          nf.__fjpHooked = 1; window.fetch = nf;
        }
      } catch (e) {}
      (window.__fjpBasketCbs = window.__fjpBasketCbs || []).push(cb);
      function fanout() {
        (window.__fjpBasketCbs || []).forEach(function (f) { try { f(); } catch (e) {} });
      }
    }
  } catch (e) {}
})();


/* ══════════════ 모듈 B — jp01_pdp_* 마이크로 퍼널 (상세페이지 한정) ══════════════ */
(function () {
  try {
    if (!FJP_C24_OK) return;
    if (window.__fjptrkC24) return; window.__fjptrkC24 = 1;

    /* 상세페이지에서만 — 여기서 view 가 새면 퍼널 분모가 사이트 전체 PV 로 오염된다 */
    if (!FJP_IS_PDP) return;
    var pm = location.search.match(/[?&]product_no=(\d+)/) ||
             location.pathname.match(/\/product\/[^\/]+\/(\d+)(?:\/|$)/);
    var PNO = pm ? pm[1] : (window.iProductNo ? String(window.iProductNo) : null);
    if (!PNO) return;

    var PFX = 'jp01';
    var TAG = 'p' + PNO + '|';          /* 라벨 앞에 상품번호 — 상품 3개가 같은 표에 섞여도 갈린다 */

    var PARAM_KEYS = ['img_idx', 'img_label', 'sec_idx', 'sec_label', 'pdp_screen',
                      'click_text', 'click_url', 'click_id', 'click_label',
                      'vid_idx', 'vid_label', 'vid_pct',
                      'exit_max_sec', 'exit_max_img', 'exit_max_screen',
                      'exit_scroll_pct', 'exit_dwell_ms', 'exit_reason',
                      'latency_ms', 'cta_kind', 'rage_count', 'product_no'];

    function ev(suffix, params) {
      try {
        var base = {};
        for (var i = 0; i < PARAM_KEYS.length; i++) base[PARAM_KEYS[i]] = undefined;
        base.product_no = PNO;                 /* 모든 이벤트에 상품번호 */
        var out = Object.assign(base, { event: PFX + '_pdp_' + suffix }, params || {});
        /* 🔑 개인정보 세정은 «여기 한 곳»에서만 한다 — 호출부마다 하면 언젠가 빠뜨린다 */
        if (out.click_url) out.click_url = FJP_PII.url(out.click_url);
        if (out.click_text) out.click_text = FJP_PII.text(out.click_text);
        if (out.click_label) out.click_label = FJP_PII.text(out.click_label);
        if (out.click_id) out.click_id = FJP_PII.text(out.click_id);
        if (out.img_label) out.img_label = FJP_PII.text(out.img_label);
        if (out.sec_label) out.sec_label = FJP_PII.text(out.sec_label);
        (window.dataLayer = window.dataLayer || []).push(out);
      } catch (e) {}
    }

    var T0 = Date.now();
    var MX = { pct: 0, screen: 0, img_idx: 0, sec_idx: 0, vid_idx: 0 };

    ev('view');

    function root() { return document.getElementById('prdDetail') || document.getElementById('contents') || document.body; }
    /* 일본 상단 설치·구매 전 안내 영역(simple_description: .simple_desc_css / #fjp6-purchase / #fjc-check)도 함께 관찰(2026-12-22 대표) */
    function topRoots() {
      try {
        var r = root();
        return [].slice.call(document.querySelectorAll('.simple_desc_css, #fjp6-purchase, #fjc-check')).filter(function (el) {
          return !(r && r !== document.body && r.contains(el));
        });
      } catch (e) { return []; }
    }

    /* 라벨: alt(9/6 에 80개 심어둠) → 파일명 → 조상 id */
    function labelOf(el) {
      try {
        var a = (el.getAttribute && (el.getAttribute('alt') || el.getAttribute('aria-label')) || '').trim();
        if (a) return (TAG + a).slice(0, 60);
        var s = el.currentSrc || el.src || (el.getAttribute && (el.getAttribute('data-src') || el.getAttribute('srcset'))) || '';
        if (!s && el.style && el.style.backgroundImage) s = el.style.backgroundImage;
        var m = String(s).match(/\/([^\/?#]+)\.(jpg|jpeg|png|gif|webp|mp4)/i);
        if (m) return (TAG + m[1]).slice(0, 60);
        var c = el.closest && el.closest('[id]');
        if (c && c.id) return (TAG + c.id).slice(0, 60);
      } catch (e) {}
      return null;
    }

    var __uid = 0;
    function uidOf(el) { return el.__fjpUid || (el.__fjpUid = ++__uid); }
    function makeLayer(viewSuffix, dwellSuffix, idxKey, labelKey) {
      if (!('IntersectionObserver' in window)) return { observe: function () {} };
      var seen = {}, dwelled = {}, timer = {}, vis = {}, idxMap = {}, labMap = {}, n = 0;
      var io = new IntersectionObserver(function (es) {
        for (var i = 0; i < es.length; i++) {
          var en = es[i], u = uidOf(en.target), idx = idxMap[u];
          if (!idx) continue;
          var prev = vis[u] || 0;
          var now = Math.max(0, prev + (en.isIntersecting ? 1 : -1));
          vis[u] = now;
          var p = {}; p[idxKey] = idx; p[labelKey] = labMap[u] || (TAG + 'idx_' + idx);
          if (en.isIntersecting && idx > (MX[idxKey] || 0)) MX[idxKey] = idx;
          if (en.isIntersecting && !seen[u]) { seen[u] = 1; ev(viewSuffix, p); if (idxKey === 'img_idx') IMG_SEEN.push(p); }
          if (prev === 0 && now > 0 && !dwelled[u] && !timer[u]) {
            timer[u] = setTimeout((function (k, pp) {
              return function () { if (!dwelled[k]) { dwelled[k] = 1; ev(dwellSuffix, pp); } };
            })(u, p), 3000);
          } else if (prev > 0 && now === 0 && timer[u]) {
            clearTimeout(timer[u]); timer[u] = null;
          }
        }
      }, { threshold: 0.3 });
      return {
        observe: function (el, label) {
          var u = uidOf(el); if (idxMap[u]) return;
          idxMap[u] = ++n; labMap[u] = label;
          try { el['__fjp_' + idxKey] = n; el['__fjp_' + labelKey] = label; } catch (e) {}
          io.observe(el);
        }
      };
    }

    /* 본 그림 → 구매·예약 버튼 연결(2026-12-19 대표 «그림마다 무엇을 보고 눌렀나»).
       버튼을 실제로 누른 순간, 그때까지 본 그림마다 img_buy / img_cta 1회(다시 누르면 그 사이 새로 본 그림만). */
    /* 12/20: 본 그림마다 보내면 gtag 20건 묶음 때문에 결제로 넘어가며 21번째부터 유실 → 가장 아래 본 그림 1건만(img_buy_deep/img_cta_deep), 페이지당 1회. */
    // 본문 노출만 측정. 기존 view/dwell/deep 이벤트와 독립. 시간을 보낼 때마다 구간을 닫는다.
    function growthMeter(send) {
      var visible = [], sent = {}, frame = false, active = !document.hidden;
      function measure(el) {
        var r = el.getBoundingClientRect(), h = window.innerHeight, w = window.innerWidth;
        if (!active || document.hidden || !document.documentElement.contains(el) ||
            r.width < 40 || r.height < 40 || r.right <= 0 || r.left >= w) return 0;
        var pixels = Math.min(h, r.bottom) - Math.max(0, r.top);
        return pixels >= Math.min(r.height, h) / 2 ? pixels * (Math.min(w,r.right)-Math.max(0,r.left)) : 0;
      }
      function check(el) {
        var m = el.__fitMeter, now = performance.now(), area = measure(el);
        if (area && m.start == null) {
          m.start = now;
          if (m.above && !m.back) { m.back = true; send('back', m, 0); }
          m.above = false;
        } else if (!area && m.start != null) {
          var ms = Math.min(300000, Math.round(now - m.start));
          m.start = null;
          if (ms > 0) send('time', m, ms);
        }
        if (active && m.start == null && m.ever && el.getBoundingClientRect().bottom <= 0) m.above = true;
        if (area) m.ever = true;
        return area;
      }
      function refresh() { frame = false; visible.forEach(check); }
      function queue() {
        if (visible.length && !frame) { frame = true; requestAnimationFrame(refresh); }
      }
      var watch = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          var el = entry.target, i = visible.indexOf(el);
          if (entry.isIntersecting && i < 0) visible.push(el);
          if (!entry.isIntersecting && i >= 0) visible.splice(i, 1);
          check(el);
        });
      }, {threshold: [0, 0.5, 1]});
      window.addEventListener('scroll', queue, {passive:true});
      window.addEventListener('resize', queue);
      function change(on) { active = on; refresh(); }
      document.addEventListener('visibilitychange', function () { change(!document.hidden); });
      window.addEventListener('pagehide', function () { change(false); });
      window.addEventListener('pageshow', function () { change(!document.hidden); });
      send('start', null, 0);
      return {
        add: function (el, key, idx) {
          if (el.__fitMeter || !key) return;
          el.__fitMeter = {key:key, idx:idx};
          watch.observe(el);
        },
        click: function (kind) {
          if (sent[kind]) return;
          var best = null, max = 0;
          visible.forEach(function (el) {
            var area = measure(el);
            if (area > max) { best = el.__fitMeter; max = area; }
          });
          sent[kind] = true;
          send(kind + '_here', best, 0);
        }
      };
    }
    var imgMeter = 'IntersectionObserver' in window ? growthMeter(function (type, m, ms) {
      ev('img_' + type, {img_idx:m ? m.idx : 0, img_label:m ? m.key : '~outside~', latency_ms:ms});
    }) : null;
    var IMG_SEEN = [], IMG_SENT = { buy: 0, cta: 0 };
    function imgFlush(kind) {
      if (IMG_SENT[kind] || !IMG_SEEN.length) return;
      var best = IMG_SEEN[0];
      for (var i = 1; i < IMG_SEEN.length; i++) if ((IMG_SEEN[i].img_idx || 0) > (best.img_idx || 0)) best = IMG_SEEN[i];
      ev('img_' + kind + '_deep', best); IMG_SENT[kind] = 1;
    }
    var CTA_TXT = /予約|申し?込|事前|通知を受け|応援購入|LINEで|友だち追加|pre-?order|notify/i;

    var imgLayer = makeLayer('img_view', 'img_dwell', 'img_idx', 'img_label');
    var secLayer = makeLayer('sec_view', 'sec_dwell', 'sec_idx', 'sec_label');
    var vidLayer = makeLayer('vid_view', 'vid_dwell', 'vid_idx', 'vid_label');

    function attachVideo(v) {
      try {
        if (v.__fjpVid) return; v.__fjpVid = 1;
        vidLayer.observe(v, labelOf(v));
        var lab = labelOf(v), ms = { 25: 0, 50: 0, 75: 0, done: 0 }, played = 0;
        function vp(suffix, extra) {
          var p = { vid_idx: v.__fjp_vid_idx || null, vid_label: lab || null };
          if (extra) for (var k in extra) p[k] = extra[k];
          ev(suffix, p);
        }
        v.addEventListener('play', function () { if (played) return; played = 1; vp('vid_play'); }, { passive: true });
        v.addEventListener('timeupdate', function () {
          try {
            var d = v.duration; if (!d || !isFinite(d) || d <= 0) return;
            var pct = v.currentTime / d * 100;
            [25, 50, 75].forEach(function (m) { if (!ms[m] && pct >= m) { ms[m] = 1; vp('vid_progress', { vid_pct: m }); } });
            if (!ms.done && pct >= 95) { ms.done = 1; vp('vid_complete', { vid_pct: 100 }); }
          } catch (e) {}
        }, { passive: true });
        v.addEventListener('ended', function () { if (!ms.done) { ms.done = 1; vp('vid_complete', { vid_pct: 100 }); } }, { passive: true });
      } catch (e) {}
    }

    /* 섹션 = 상세 본문의 «최상위 블록» 중 높이 150px 이상.
       Wix 의 .wixui-section 에 해당하는 카페24 등가물. 셀렉터가 없으므로 높이로 고른다. */
    function sections() {
      var r = root(), out = [];
      try {
        var kids = r.children ? [].slice.call(r.children) : [];
        /* 상세 본문이 래퍼 한 겹에 통째로 들어있는 흔한 모양이면 한 겹 내려간다 */
        if (kids.length === 1 && kids[0].children && kids[0].children.length > 2) kids = [].slice.call(kids[0].children);
        for (var i = 0; i < kids.length; i++) {
          var h = kids[i].offsetHeight || 0;
          if (h >= 150) out.push(kids[i]);
        }
      } catch (e) {}
      return out;
    }

    function scan() {
      try {
        var r = root();
        var scopes = topRoots().concat([r]);
        for (var si = 0; si < scopes.length; si++) {
          var sc = scopes[si];
          if (!sc || !sc.getElementsByTagName) continue;
          var imgs = sc.getElementsByTagName('img');
          for (var i = 0; i < imgs.length; i++) {
            if ((imgs[i].offsetWidth || 0) < 40) continue;      /* 아이콘·숨긴 중복 영역·1px 추적픽셀 제외 */
            imgLayer.observe(imgs[i], labelOf(imgs[i]));
            if (imgMeter) imgMeter.add(imgs[i], imgs[i].__fjp_img_label, imgs[i].__fjp_img_idx);
          }
          var vids = sc.getElementsByTagName('video');
          for (var k = 0; k < vids.length; k++) attachVideo(vids[k]);
        }
        var secs = sections();
        for (var j = 0; j < secs.length; j++) secLayer.observe(secs[j], (TAG + (secs[j].id || ('sec_' + (j + 1)))).slice(0, 60));
      } catch (e) {}
    }

    function start() {
      scan();
      try {
        var mo = new MutationObserver(scan);
        mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['src', 'srcset', 'style'] });
        setTimeout(function () { try { mo.disconnect(); scan(); } catch (e) {} }, 30000);
      } catch (e) {}
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();

    /* 스크롤 깊이 25/50/75/100 — GA4 Data API 가 미등록 param 을 못 읽어 이벤트 «이름»에 인코딩 */
    var hit = {};
    function onScroll() {
      var de = document.documentElement, b = document.body;
      var top = window.pageYOffset || de.scrollTop || (b && b.scrollTop) || 0;
      var max = Math.max(b ? b.scrollHeight : 0, de.scrollHeight) - window.innerHeight;
      if (max <= 0) return;
      var pct = Math.round(top / max * 100);
      if (pct > MX.pct) MX.pct = pct;
      [25, 50, 75, 100].forEach(function (d) { if (!hit[d] && pct >= d) { hit[d] = 1; ev('scroll_' + d); } });
    }

    /* 화면(뷰포트) 단위 깊이 — 이미지 무관 폴백 */
    var scrSeen = {}, scrDwell = {}, scrCur = null, scrTimer = null;
    function scrVH() { return window.innerHeight || document.documentElement.clientHeight || 760; }
    function scrTop() { return window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0; }
    function scrOnChange() {
      var idx = Math.floor(scrTop() / scrVH()) + 1;
      if (idx === scrCur) return;
      scrCur = idx;
      if (idx > MX.screen) MX.screen = idx;
      if (!scrSeen[idx]) { scrSeen[idx] = 1; ev('screen_view', { pdp_screen: idx }); }
      if (scrTimer) { clearTimeout(scrTimer); scrTimer = null; }
      scrTimer = setTimeout(function () {
        if (scrCur === idx && !scrDwell[idx]) { scrDwell[idx] = 1; ev('screen_dwell', { pdp_screen: idx }); }
      }, 3000);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', scrOnChange);
    else scrOnChange();

    var ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return; ticking = true;
      requestAnimationFrame(function () { try { onScroll(); scrOnChange(); } catch (e) {} ticking = false; });
    }, { passive: true });

    /* 클릭 — 모든 클릭 + 핵심 CTA(담기·즉시구매·옵션·탭·리뷰) */
    function txt(el) {
      try {
        var t = (el.getAttribute && el.getAttribute('aria-label')) || el.textContent ||
                (el.getAttribute && el.getAttribute('alt')) || '';
        return (t || '').replace(/\s+/g, ' ').trim().slice(0, 60);
      } catch (e) { return ''; }
    }
    function isOutbound(href) {
      try { var u = new URL(href, location.href); return u.host && u.host !== location.host && /^https?:/.test(u.protocol); }
      catch (e) { return false; }
    }
    function deriveLabel(el, text, href) {
      try {
        if (href) { var u = new URL(href, location.href);
          return (u.host === location.host ? ('nav:' + u.pathname) : ('out:' + u.host)).slice(0, 60); }
      } catch (e) {}
      if (text) return text;
      if (el.id) return (el.tagName.toLowerCase() + '#' + el.id).slice(0, 60);
      return el.tagName ? el.tagName.toLowerCase() : 'el';
    }
    function posCtx(el) {
      var out = { pdp_screen: scrCur || null };
      try {
        var s = null;
        var secs = sections();
        for (var i = secs.length - 1; i >= 0; i--) { if (secs[i].contains && secs[i].contains(el)) { s = secs[i]; break; } }
        if (s && s.__fjp_sec_idx) { out.sec_idx = s.__fjp_sec_idx; out.sec_label = s.__fjp_sec_label || null; }
        var scope = (s && s.querySelectorAll) ? s : root();
        var imgs = scope.querySelectorAll ? scope.querySelectorAll('img') : [];
        for (var qq = imgs.length - 1; qq >= 0; qq--) {
          if (imgs[qq].__fjp_img_idx) { out.img_idx = imgs[qq].__fjp_img_idx; out.img_label = imgs[qq].__fjp_img_label || null; break; }
        }
      } catch (e) {}
      return out;
    }

    var rageBuf = [], rageCool = 0;
    function rageCheck(e, ctx) {
      var now = Date.now(), x = e.clientX || 0, y = e.clientY || 0;
      rageBuf.push({ t: now, x: x, y: y });
      if (rageBuf.length > 12) rageBuf.shift();
      var near = 0;
      for (var i = 0; i < rageBuf.length; i++) {
        var c = rageBuf[i];
        if (now - c.t <= 700 && Math.abs(c.x - x) <= 32 && Math.abs(c.y - y) <= 32) near++;
      }
      if (near >= 3 && now - rageCool > 3000) { rageCool = now; ev('rage_click', Object.assign({ rage_count: near }, ctx || {})); }
    }

    var firedCTA = {};
    function ctaOnce(suffix, p) { if (firedCTA[suffix]) return; firedCTA[suffix] = 1; ev(suffix, p || {}); }

    document.addEventListener('click', function (e) {
      if (!e.isTrusted) return;
      var t = e.target; if (!t || !t.closest) return;
      var el = t.closest('a,button,[role="button"],input[type="submit"],input[type="button"],[onclick],li.tab1,li.tab2,li.tab3,li.tab4');
      if (!el) return;
      var text = txt(el);
      var href = el.tagName === 'A' ? (el.getAttribute('href') || '') : '';
      var id = el.id || '';
      var lab = deriveLabel(el, text, href);
      var ctx = posCtx(el);
      var lat = Date.now() - T0;
      var oc = (el.getAttribute && el.getAttribute('onclick')) || '';
      var cls = (typeof el.className === 'string') ? el.className : '';

      try {
        var kind = '';
        if (/product_submit\s*\(\s*2\s*,/.test(oc) || /(^|\s)cart_btn(\s|$)/.test(cls) || /カートに入れる|カートに追加/.test(text)) {
          kind = 'cart';
          ctaOnce('cta_cart', Object.assign({ click_label: 'cart', latency_ms: lat }, ctx));
        } else if (/product_submit\s*\(\s*1\s*,/.test(oc) || /(^|\s)buy_btn(\s|$)/.test(cls) || /今すぐ購入|購入する/.test(text)) {
          kind = 'buy';
          ctaOnce('cta_buy', Object.assign({ click_label: 'buy', latency_ms: lat }, ctx));
        } else if (href && isOutbound(href)) {
          ev('cta_outbound', Object.assign({ click_url: href, click_label: lab }, ctx));
        }
        var TABLI = { tab1: 'detail', tab2: 'review', tab3: 'qna', tab4: 'guide' };
        for (var tk in TABLI) {
          if (el.classList && el.classList.contains(tk)) { ev('tab_' + TABLI[tk], ctx); break; }
        }
        if (kind) ev('cta_click_all', Object.assign({ cta_kind: kind, click_text: text, latency_ms: lat }, ctx));
        if (kind) { if (imgMeter && e.isTrusted) imgMeter.click(kind); imgFlush('buy'); }
        else if (CTA_TXT.test(text || '') || /line\.me\/|lin\.ee\//i.test(href)) imgFlush('cta');
      } catch (err) {}

      ev('click', Object.assign({ click_text: text, click_url: href, click_id: id, click_label: lab }, ctx));
      try { rageCheck(e, ctx); } catch (e2) {}
    }, true);

    /* 사전예약 메일 신청 제출(2026-12-20 대표 «일본도 한국처럼 사전예약 페이지»).
       197 신청 버튼 «先行案内を受け取る»는 CTA_TXT 에 안 걸렸다. 입력 검사를 통과해 실제 제출된 때만 센다
       (화면만 내려 주는 떠 있는 버튼은 세지 않음). imgFlush 는 페이지당 1회라 클릭과 겹쳐도 중복 없음. */
    document.addEventListener('submit', function (e) {
      try {
        var f = e.target;
        if (e.isTrusted && f && f.querySelector && f.querySelector('input[type="email"]')) imgFlush('cta');
      } catch (err) {}
    }, true);

    /* 옵션 선택 — 사람이 고른 것만(스크립트 자동선택 제외) */
    document.addEventListener('change', function (e) {
      if (!e.isTrusted) return;
      var s = e.target;
      try {
        if (s && s.matches && s.matches('select[id^=product_option_id], select[option_select_element], .xans-product-option select')) {
          ev('option_select', { click_text: txt(s.options ? s.options[s.selectedIndex] : s) });
        }
      } catch (err) {}
    }, true);

    /* 리뷰영역 도달(1회) */
    (function () {
      try {
        if (!('IntersectionObserver' in window)) return;
        var tryBind = function () {
          var rv = document.getElementById('prdReview');
          if (!rv) return false;
          var io = new IntersectionObserver(function (es) {
            for (var i = 0; i < es.length; i++) if (es[i].isIntersecting) { ev('review_view'); io.disconnect(); break; }
          }, { threshold: 0.2 });
          io.observe(rv); return true;
        };
        if (!tryBind()) setTimeout(tryBind, 4000);
      } catch (e) {}
    })();

    /* 리뷰 카드 노출(1회, 2026-10-25 신설) — 10/25 상세에 붙인 카드형 리뷰(.fa-rv-card)가
       실제로 화면에 보였는지. 카드는 리뷰 칸이 보일 때 늦게 그려지므로 생기는 순간을 기다린다.
       카드가 없는 상품(원래 표)에서는 아무것도 안 보낸다. 카드 정렬·더보기 «클릭»은 위 전체 클릭이 이미 잡는다. */
    (function () {
      try {
        if (!('IntersectionObserver' in window) || !window.MutationObserver) return;
        var rv = document.getElementById('prdReview'); if (!rv) return;
        var bound = false;
        var bind = function () {
          if (bound) return true;
          var list = rv.querySelector('.fa-rv-list');
          if (!list || !list.querySelector('.fa-rv-card')) return false;
          bound = true;
          var io = new IntersectionObserver(function (es) {
            for (var i = 0; i < es.length; i++) if (es[i].isIntersecting) {
              ev('review_card_view');
              io.disconnect(); break;
            }
          }, { threshold: 0.2 });
          io.observe(list); return true;
        };
        if (bind()) return;
        var mo = new MutationObserver(function () { if (bind()) mo.disconnect(); });
        mo.observe(rv, { childList: true, subtree: true });
        setTimeout(function () { try { mo.disconnect(); } catch (e) {} }, 600000);   /* 10분 뒤 감시 끝 */
      } catch (e) {}
    })();

    /* 구매 영역(썸네일 아래) 글자 블록 노출·접는 칸 열기 (2026-12-23 대표 «추적장치 새로 달아줘»).
       별점·하중 시험·배송 안내는 그림이 없어 img_view 로 안 잡힌다. 상품 데이터의 주석 «FITABLE JP TRUST|HEAD|INFO … start»
       바로 뒤 요소를 찾고, 화면에 보이는 쪽만 센다(같은 내용이 숨은 채 한 벌 더 있음).
       → jp01_pdp_top_view / jp01_pdp_top_open, sec_label = p<번호>|<블록>. 블록마다 페이지당 1회.
       그림 번호(img_idx)·*_deep 계산에는 손대지 않는다. */
    (function () {
      try {
        var NAMES = { TRUST: 'trust', HEAD: 'load', INFO: 'info' }, bound = {}, seen = {}, opened = {};
        var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
          es.forEach(function (en) {
            var k = en.target.__fjpTop;
            if (!en.isIntersecting || !k || seen[k]) return;
            seen[k] = 1; io.unobserve(en.target);
            ev('top_view', { sec_label: TAG + k });
          });
        }, { threshold: 0.5 }) : null;
        var shown = function (el) { return !!el && (el.offsetHeight || 0) > 0; };
        var add = function (k, el) {
          if (bound[k] || !shown(el)) return;
          bound[k] = el; el.__fjpTop = k; if (io) io.observe(el);
        };
        var bind = function () {
          try {
            var w = document.createTreeWalker(document.body, 128 /* 주석 */), c, m;
            while ((c = w.nextNode())) {
              m = /^\s*FITABLE JP (TRUST|HEAD|INFO)\b.*\bstart\s*$/.exec(c.data);
              if (m) add(NAMES[m[1]], c.nextElementSibling);
            }
            if (!bound.trust && !bound.load && !bound.info) return;      /* 새 구매 영역이 없는 상품은 아무것도 안 보냄 */
            [].forEach.call(document.querySelectorAll('[id="fjc-check"]'), function (el) { add('check', el); });
            [].forEach.call(document.querySelectorAll('.buy_btn'), function (el) { add('buy_button', el); });
          } catch (e) {}
        };
        /* toggle 은 위로 안 퍼져서 캡처로 받는다. 열릴 때만, 칸마다 1회 */
        document.addEventListener('toggle', function (e) {
          try {
            var d = e.target, k = null;
            if (!d || d.tagName !== 'DETAILS' || !d.open) return;
            if (bound.check && bound.check.contains(d)) k = 'check';
            else if (bound.info && bound.info.contains(d)) {
              k = 'info_' + ([].indexOf.call(bound.info.querySelectorAll('details'), d) + 1);
            }
            if (!k || opened[k]) return;
            opened[k] = 1; ev('top_open', { sec_label: TAG + k, click_text: txt(d.querySelector('summary') || d) });
          } catch (err) {}
        }, true);
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind); else bind();
        [1500, 5000].forEach(function (ms) { setTimeout(bind, ms); });
      } catch (e) {}
    })();

    /* 이탈 스냅샷 */
    var exitArmed = 1;
    function exitSnapshot(reason) {
      if (!exitArmed) return; exitArmed = 0;
      ev('exit', {
        exit_reason: reason,
        exit_max_sec: MX.sec_idx || 0,
        exit_max_img: MX.img_idx || 0,
        exit_max_screen: MX.screen || 0,
        exit_scroll_pct: MX.pct || 0,
        exit_dwell_ms: Date.now() - T0
      });
    }
    document.addEventListener('visibilitychange', function () {
      try {
        if (document.visibilityState === 'hidden') exitSnapshot('hidden');
        else if (document.visibilityState === 'visible') exitArmed = 1;
      } catch (e) {}
    }, true);
    window.addEventListener('pagehide', function () { try { exitSnapshot('pagehide'); } catch (e) {} }, true);
  } catch (e) {}
})();


/* ══════════════ 모듈 D — GA4 user_id (한국몰 userid.js 이식) ══════════════
   로그인 회원의 카페24 «암호화된 회원식별값»을 한 번 더 해시해 GA4 user_id 로 세팅.
   기기를 바꿔가며 산 사람이 두 사람으로 세지는 것을 막는다.
   ⛔ 원본 값은 어디에도 남기지 않는다(콘솔·저장소·dataLayer 전부). 이벤트도 쏘지 않는다.
   ⚠️ 이 파일에서 «구글 태그를 직접 부르는 곳»은 여기 한 곳뿐이다(의도된 예외).
      값을 «세팅»만 하고 이벤트를 쏘지 않으므로 중복 발화 위험이 없고, 일본몰에 실린 구글
      목적지는 GA4 하나뿐이다(2026-09-05 한국 GA4·구글광고 제거 완료). 목적지가 늘어나면
      이 방식을 재검토할 것. 한국몰 userid.js 도 같은 방식이다. */
(function () {
  'use strict';
  try {
    if (!FJP_C24_OK) return;
    if (window.__fjpUid1) return; window.__fjpUid1 = 1;
    if (!(window.crypto && window.crypto.subtle)) return;

    function getMemberId() {
      var v = '';
      try {
        v = (window.CAFE24 && window.CAFE24.FRONT_EXTERNAL_SCRIPT_VARIABLE_DATA &&
             window.CAFE24.FRONT_EXTERNAL_SCRIPT_VARIABLE_DATA.common_member_id_crypt) || '';
      } catch (e) {}
      if (!v) { try { v = (window.EC_FRONT_EXTERNAL_SCRIPT_VARIABLE_DATA &&
                           window.EC_FRONT_EXTERNAL_SCRIPT_VARIABLE_DATA.common_member_id_crypt) || ''; } catch (e) {} }
      if (!v) { try { v = (window.FRONT_EXTERNAL_SCRIPT_VARIABLE_DATA &&
                           window.FRONT_EXTERNAL_SCRIPT_VARIABLE_DATA.common_member_id_crypt) || ''; } catch (e) {} }
      return v;
    }

    /* 🔴 치명 방어(한국몰 userid.js:48 과 동일) — 비회원 화면이 내려주는 상수값('0'·'guest' 등)을
       그대로 해시하면 «모든 비회원이 한 사람»으로 합쳐진다. 전부 아무것도 하지 않고 끝낸다. */
    function isValid(v) {
      if (!v) return false;
      var t = String(v).trim().toLowerCase();
      if (!t || t === '0' || t === 'guest' || t === 'null' || t === 'undefined') return false;
      return true;
    }

    function go() {
      if (window.__fjpUidDone) return;
      var raw = getMemberId();
      if (!isValid(raw)) return;
      window.__fjpUidDone = 1;
      /* 한국몰과 «같은 사람»이 같은 값이 되도록 정규화·접두까지 동일하게 맞춘다 */
      var toDigest = 'fitable:' + String(raw).trim().toLowerCase();
      window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(toDigest)).then(function (b) {
        try {
          var h = Array.prototype.map.call(new Uint8Array(b), function (x) {
            return ('0' + x.toString(16)).slice(-2); }).join('');
          if (typeof window.gtag === 'function') window.gtag('set', { 'user_id': h });
        } catch (e) {}
      }).catch(function () {});
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go);
    else go();
    setTimeout(go, 3000);                    /* 카페24 전역이 늦게 채워지는 화면 대비 */
  } catch (e) {}
})();


/* ══════════════ 모듈 H — 홈·인트로·목록·검색·콘텐츠 카드 실제 노출·클릭·홈 경유 표식 (2026-12-22) ══════════════
   1) 홈(/, /index.html): 히어로 배너(home_hero)·메인 상품 칸(main_featured)·하단 추천(home_list) 전체의
      실제 화면 노출(250ms+) → jp01_pdp_home_card_view / 클릭 → jp01_pdp_home_card_click.
      WRISTBELL(197) 클릭 시 기존과 동일하게 sessionStorage('fit_wb197_onsite') + 30분 쿠키 기록(GA4 세션 보호).
   2) 비-홈 탐색 페이지(인트로 /product/intro.html · 카테고리 /product/list*.html /category/* · 검색 · 콘텐츠):
      실제 화면 노출 → jp01_pdp_slot_view / 클릭 → jp01_pdp_slot_click (홈 197 수집기 집계와 분리).
   3) GTM 기존 태그 20(^jp01_pdp_) + 기존 GA4 맞춤 측정기준(product_no·sec_label·click_label·click_url·latency_ms) 재사용. */
(function () {
  'use strict';
  try {
    if (!FJP_C24_OK) return;
    if (window.__fjpHomeCard197) return; window.__fjpHomeCard197 = 1;
    var p = location.pathname || '/';
    if (FJP_IS_PDP) return;
    if (/^\/(order|member|myshop|exec|api)\//i.test(p)) return;

    var isHome = (p === '/' || /^\/index\.html$/i.test(p));
    var isIntro = /^\/product\/intro\.html$/i.test(p);
    var isSearch = /^\/product\/search\.html$/i.test(p);
    var isCat = /^\/product\/list\d*\.html$/i.test(p) || /^\/category\//i.test(p);

    var T0 = Date.now();
    var PARAM_KEYS = ['img_idx', 'img_label', 'sec_idx', 'sec_label', 'pdp_screen',
                      'click_text', 'click_url', 'click_id', 'click_label',
                      'vid_idx', 'vid_label', 'vid_pct',
                      'exit_max_sec', 'exit_max_img', 'exit_max_screen',
                      'exit_scroll_pct', 'exit_dwell_ms', 'exit_reason',
                      'latency_ms', 'cta_kind', 'rage_count', 'product_no'];

    function productOf(href) {
      try {
        if (!href) return '';
        var u = new URL(href, location.href);
        var pno = u.searchParams.get('product_no');
        if (pno && /^\d+$/.test(pno)) return pno;
        var pm = u.pathname.match(/^\/product\/(?!list\d*\.html|search\.html|detail\d*\.html|intro\.html)[^\/?#]+\/(\d+)(?:\/|$)/i);
        if (pm) return pm[1];
        var cate = u.searchParams.get('cate_no');
        if (cate && /^\d+$/.test(cate)) return 'cate_' + cate;
        var cm = u.pathname.match(/^\/category\/[^\/]+\/(\d+)(?:\/|$)/i);
        if (cm) return 'cate_' + cm[1];
      } catch (e) {}
      return '';
    }

    function isProductHref(href) {
      try {
        var u = new URL(href, location.href);
        return /[?&]product_no=\d+/.test(u.search) ||
               /^\/product\/(detail\d*\.html|[^\/]+\/\d+(?:\/|$))/i.test(u.pathname);
      } catch (e) { return false; }
    }

    function inChrome(el) {
      try {
        return !!(el && el.closest && el.closest('header, nav, footer, #header, #footer, .gnb, .top_nav, .m_menu, .xans-layout-category'));
      } catch (e) { return false; }
    }

    function slotOf(a) {
      try {
        if (!a || !a.matches) return null;
        var href = a.getAttribute('href') || '';
        if (!href || href === '#' || href === '#none' || /^javascript:/i.test(href)) return null;
        if (inChrome(a)) return null;
        var prod = productOf(href);
        if (!prod) return null;

        if (isHome) {
          if (a.closest && a.closest('.morenvy-banner.swiper-slide, .main_banner')) {
            return { sec: 'home_hero', label: 'home_hero_' + prod, prod: prod, home: true };
          }
          if (a.matches('a.product-card') || (a.closest && a.closest('.main_featured'))) {
            return { sec: 'main_featured', label: 'home_card_' + prod, prod: prod, home: true };
          }
          if (a.closest && a.closest('.prd_swiper, .brand_txt')) {
            return { sec: 'home_list', label: 'home_list_' + prod, prod: prod, home: true };
          }
          if (prod === '197' && isProductHref(href)) {
            return { sec: 'home_other', label: 'home_link_197', prod: '197', home: true };
          }
          return null;
        }
        if (isIntro) {
          if (a.closest && a.closest('.intro_split')) {
            var cls = (a.className || '').indexOf('intro_objet') >= 0 ? 'intro_objet' : ((a.className || '').indexOf('intro_basic') >= 0 ? 'intro_basic' : 'intro_' + prod);
            return { sec: 'intro_split', label: cls, prod: prod, home: false };
          }
          return null;
        }
        if (isSearch) {
          if (isProductHref(href) && a.closest && a.closest('.prd_thumb, .prd_name, ul.prdList, .xans-search-result')) {
            return { sec: 'search_list', label: 'search_' + prod, prod: prod, home: false };
          }
          return null;
        }
        if (isCat) {
          if (isProductHref(href) && a.closest && a.closest('.prd_thumb, .prd_name, ul.prdList, .xans-product-listnormal, .main_featured, a.product-card')) {
            return { sec: 'cat_list', label: 'cat_' + prod, prod: prod, home: false };
          }
          return null;
        }
        if (isProductHref(href)) {
          return { sec: 'content_card', label: 'content_' + prod, prod: prod, home: false };
        }
      } catch (e) {}
      return null;
    }

    function pushEv(suffix, prod, params) {
      try {
        var base = {};
        for (var i = 0; i < PARAM_KEYS.length; i++) base[PARAM_KEYS[i]] = undefined;
        base.product_no = prod;
        var out = Object.assign(base, { event: 'jp01_pdp_' + suffix }, params || {});
        if (out.click_url) out.click_url = FJP_PII.url(out.click_url);
        if (out.click_text) out.click_text = FJP_PII.text(out.click_text);
        if (out.click_label) out.click_label = FJP_PII.text(out.click_label);
        if (out.sec_label) out.sec_label = FJP_PII.text(out.sec_label);
        (window.dataLayer = window.dataLayer || []).push(out);
      } catch (e) {}
    }

    function setOnsiteMark(sl) {
      try {
        if (sl.home && sl.prod === '197') {
          var payload = JSON.stringify({
            src: 'onsite',
            med: 'home_card',
            cmp: 'jp_home_main_featured',
            cnt: sl.label,
            ts: Date.now()
          });
          try { sessionStorage.setItem('fit_wb197_onsite', payload); } catch (e) {}
          var dom = /(^|\.)fitablejp\.com$/i.test(location.hostname || '') ? '; domain=.fitablejp.com' : '';
          document.cookie = 'fit_wb197_onsite=' + encodeURIComponent(sl.label) + '; path=/; max-age=1800; SameSite=Lax' + dom;
        }
      } catch (e) {}
    }

    function rectOf(el) {
      try {
        var r = el.getBoundingClientRect();
        if (r.height >= 24 && r.width >= 20) return r;
        var img = el.querySelector && el.querySelector('img');
        if (img) {
          var ir = img.getBoundingClientRect();
          if (ir.height >= 24 && ir.width >= 20) return ir;
        }
        return r;
      } catch (e) { return { width: 0, height: 0, left: 0, right: 0 }; }
    }

    function inHorizontalViewport(el) {
      try {
        var r = rectOf(el);
        var vw = window.innerWidth || document.documentElement.clientWidth || 1024;
        if (r.width < 20 || r.height < 16) return false;
        var visW = Math.min(vw, r.right) - Math.max(0, r.left);
        return visW >= Math.min(r.width, vw) * 0.4;
      } catch (e) { return false; }
    }

    var viewed = {}, observed = [];
    var io = ('IntersectionObserver' in window) ? new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        try {
          var target = entry.target;
          var el = target.__fjpLinkEl || target;
          var sl = slotOf(el);
          if (!sl) return;
          var key = sl.sec + ':' + sl.prod;
          if (viewed[key]) return;
          var vh = window.innerHeight || 600;
          var enough = entry.isIntersecting && inHorizontalViewport(el) && (
            entry.intersectionRatio >= 0.35 ||
            (entry.intersectionRect && entry.intersectionRect.height >= Math.min(200, vh * 0.45))
          );
          if (enough) {
            if (!target.__fjpTimer) {
              target.__fjpTimer = setTimeout(function () {
                target.__fjpTimer = 0;
                if (viewed[key]) return;
                if (!inHorizontalViewport(el)) return;
                viewed[key] = 1;
                pushEv(sl.home ? 'home_card_view' : 'slot_view', sl.prod, {
                  sec_label: sl.sec,
                  click_label: sl.label,
                  click_url: el.getAttribute('href') || '',
                  latency_ms: Math.round(Date.now() - T0)
                });
                try { io.unobserve(target); } catch (e) {}
              }, 250);
            }
          } else if (target.__fjpTimer) {
            clearTimeout(target.__fjpTimer);
            target.__fjpTimer = 0;
          }
        } catch (e) {}
      });
    }, { threshold: [0.25, 0.35, 0.5] }) : null;

    var SCAN_SEL = isHome
      ? '.morenvy-banner.swiper-slide a[href], .main_banner a[href], a.product-card[href], .main_featured a[href], .prd_swiper a[href], a.brand_txt[href], a[href*="197"]'
      : (isIntro
          ? '.intro_split a[href]'
          : (isCat || isSearch
              ? '.prd_thumb a[href], .prd_name a[href], ul.prdList a[href], a.product-card[href]'
              : 'a[href*="/product/"]'));

    var mo = null;
    function scan() {
      try {
        var foundPrimary = false;
        var links = document.querySelectorAll(SCAN_SEL);
        for (var i = 0; i < links.length; i++) {
          var a = links[i];
          var sl = slotOf(a);
          if (!sl) continue;
          if (sl.sec === 'main_featured' || sl.sec === 'intro_split' || sl.sec === 'cat_list' || sl.sec === 'search_list') foundPrimary = true;
          var obsEl = a;
          try {
            var r0 = a.getBoundingClientRect();
            if (r0.height < 24) {
              var im = a.querySelector && a.querySelector('img');
              if (im) obsEl = im;
            }
          } catch (e) {}
          if (io && observed.indexOf(obsEl) === -1) {
            obsEl.__fjpLinkEl = a;
            observed.push(obsEl);
            io.observe(obsEl);
          }
        }
        if (foundPrimary && mo) {
          mo.disconnect();
          mo = null;
        }
      } catch (e) {}
    }

    scan();
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', scan);
    if ('MutationObserver' in window) {
      try {
        mo = new MutationObserver(scan);
        mo.observe(document.documentElement || document.body, { childList: true, subtree: true });
        setTimeout(function () { if (mo) { mo.disconnect(); mo = null; } }, 15000);
      } catch (e) {}
    }
    setTimeout(scan, 1200);
    setTimeout(scan, 3500);

    var clicked = {};
    document.addEventListener('click', function (e) {
      try {
        if (!e.isTrusted) return;
        if (e.button !== undefined && e.button !== 0) return;
        var a = e.target && e.target.closest && e.target.closest('a[href]');
        if (!a) return;
        var sl = slotOf(a);
        if (!sl) return;
        setOnsiteMark(sl);
        var key = sl.sec + ':' + sl.prod;
        if (clicked[key]) return;
        clicked[key] = 1;
        pushEv(sl.home ? 'home_card_click' : 'slot_click', sl.prod, {
          sec_label: sl.sec,
          click_label: sl.label,
          click_url: a.getAttribute('href') || '',
          latency_ms: Math.round(Date.now() - T0)
        });
      } catch (err) {}
    }, true);
  } catch (e) {}
})();

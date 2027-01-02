/* otb01_signup_form.js — OTB01(테이블바이크 오브제) 반응테스트 1단계 「연락처 1칸 신청」 인라인 폼.
   대표 설계(2026-09-02): 퍼널 2단 — ①연락처 제출=signup_submit(수요) ②완료화면 30초 설문=survey_complete(이유).
   도메인 이동 없이 상세 안에서 모달로 처리 → 메타 픽셀 컨텍스트 유지.

   대상 상품 가드는 TARGETS(배포 스크립트가 실제 product_no로 치환).
   ⛔ 스킨 커스텀 JS(optimizer_user.php)가 buy_btn/cart_btn 클릭을 캡처리스너로 감시하고
      id/class에 "option" 포함 요소를 MutationObserver로 지운다 — 우리 요소엔 절대 그 토큰들 안 씀.
   ⛔ DOM remove() 금지 — 숨김은 전부 style.display='none'만.
   z-index: 오버레이 1250 / 모달 1300 (스킨 .mo-menu 9999·채널톡·.fit-order-dock 999 와 안 겹치게). */
(function () {
  if (window.__otb01form) return;
  window.__otb01form = true;

  try {
    // ─── 대상 상품 가드 (pdp155_pricehide.js 패턴: 쿼리 + SEO 경로) ───
    /* 상품별 설정 — 2026-09-23 OKB01 오브제 위스트벨(185)을 «새 스크립트태그 없이» 같이 받는다.
       OKB01 은 설문 entry 를 박지 않는다(null): 폼을 다시 세우면 entry 가 전부 바뀐다(실측 2026-09-22).
       확인코드가 채워진 설문 주소와 번호 칸 이름(phone_entry)은 신청 서버가 요청마다 config 에서 읽어 돌려준다. */
    var PRODUCTS = {
      '176': {
        EV: 'otb01',
        ENDPOINT: 'https://fitable-dashboard.ngrok.app/api/otb01/signup',
        VIEWFORM_URL: 'https://docs.google.com/forms/d/e/1FAIpQLSc9UPRzbGt6gG8_wTQqXB75LZMai0jsncnYMw-wKjv13oUtJw/viewform',
        CONFIRM_ENTRY: 'entry.2069746961',
        PHONE_ENTRY: 'entry.1277735863',   // 설문 「휴대폰 번호」 칸 — 신청에서 받은 값을 그대로 채운다
        SESSION_KEY: 'otb01_utm',
        FALLBACK: {   // 비상 접수함 — 185 와 같은 구글 폼, 종류(kind)로 나눈다(2026-12-23)
          kind: 'otb01',
          url: 'https://docs.google.com/forms/d/e/1FAIpQLSf4_ZMpV-vI_4J4bZ8-lIOfQ2K4aYTeYApdoXEEmJpa11shUQ/formResponse',
          entry: 'entry.291259896'
        },
        T: {
          title: '알림 신청',
          sub1: '200대 한정 469,000원!',
          /* [자비스 추가 2027-01-02] 176 신청 창 1월 초→1월 중 3곳(대표 1/2), 이력: 노션 온라인몰 변경 이력 */
          sub2: '1월 중, 구매 링크를 문자로 보내드립니다',
          consent: '[필수] 개인정보 수집·이용 동의 — 항목: 휴대폰 번호 / 목적: 사전예약 오픈 안내·전용 구매 링크 문자 발송·설문 응답 분석 / 보유기간: 수집일로부터 3개월 / 동의하지 않으실 수 있으며, 거부 시 알림 신청이 되지 않습니다.',
          consentTitle: '[필수] 개인정보 수집·이용 동의',
          consentRows: [
            ['항목', '휴대폰 번호'],
            ['목적', '오픈 안내·전용 구매 링크 문자, 설문 응답 분석'],
            ['보유기간', '수집일로부터 3개월']
          ],
          consentNote: '거부할 수 있으며, 거부 시 신청이 되지 않습니다.',
          submit: '알림 신청',
          step: '번호 등록 완료',
          sTitle: '3만 원 싸게 사는 200대,\n남들보다 먼저 구매하세요',
          sCond: '설문하신 분만 1시간 먼저 구매하실 수 있어요',
          sBtn: '4단계 설문하고 먼저 구매하기',
          sNote: '1월 중, 469,000원 구매 링크를 문자로 보내드려요',
          /* [자비스 추가 2026-12-28] 완료 직후 구글폼 대신 같은 시트에서 4단계 원탭 설문(176 전용, 185·208 무영향) */
          inlineSurvey: true,
          /* 완료 화면을 사진 시트로 보여 준다(대표 2026-12-25). 이 칸이 없는 상품(185·208)은 옛 화면 그대로 */
          sheet: { img: 'https://cdn.jsdelivr.net/gh/PassionateCoLtd/fitable-storefront@a295f8c50b94581ad15742a0dc2dfcb9a13bff46/img/otb01_sheet_hero_1225.jpg', deal: '200대 한정', price: '469,000원', after: '이후 499,000원' },
          retry: '잠시 연결이 원활하지 않습니다. 「알림 신청」을 한 번 더 눌러 주세요.'
        }
      },
      '185': {
        EV: 'okb01',
        ENDPOINT: 'https://fitable-dashboard.ngrok.app/api/okb01/signup',
        VIEWFORM_URL: 'https://docs.google.com/forms/d/e/1FAIpQLSeBFESArpU4Bhd1E3B7rKedZX9UCj6KIBJ0qOCO-MKB_mA5zg/viewform',
        CONFIRM_ENTRY: null,
        PHONE_ENTRY: null,
        SESSION_KEY: 'okb01_utm',
        /* 비상 접수함(2026-12-12) — 신청 서버(사무실 맥)가 꺼져 있으면 ngrok 이 CORS 없는 오류 페이지를 줘서
           신청이 통째로 사라졌다(12/12 7시간 0건). 서버가 최종적으로 못 받았을 때만 같은 본문을 구글 폼 1칸에
           JSON 으로 넣는다. 서버가 5분마다 읽어 장부에 넣는다(workspace config/signup_fallback.json). */
        FALLBACK: {
          kind: 'okb01',
          url: 'https://docs.google.com/forms/d/e/1FAIpQLSf4_ZMpV-vI_4J4bZ8-lIOfQ2K4aYTeYApdoXEEmJpa11shUQ/formResponse',
          entry: 'entry.291259896',
          /* 폴백 성공 화면의 설문 버튼 전용 — 서버 응답이 없을 때만 쓴다(평소엔 서버가 준 주소·칸 이름).
             설문 폼을 다시 세우면 바뀐다: workspace config/okb01_test.json form.confirm_code_entry·entries.phone 과 맞출 것.
             틀려도 구글이 모르는 칸을 무시할 뿐 설문은 열린다. */
          code_entry: 'entry.430973629',
          phone_entry: 'entry.909002126'
        },
        T: {
          title: '사전알림 신청',
          sub1: '사전예약이 열리면 가장 먼저 문자로 알려드립니다.',
          sub2: '신청하신 분께 전용 구매 링크를 문자로 보내드립니다.',
          consent: '[필수] 개인정보 수집·이용 동의 — 항목: 휴대폰 번호 / 목적: 출시 알림·전용 구매 링크 문자 발송, ' +
            '설문 응답 연결 / 보유기간: 출시 안내를 마칠 때까지(최대 6개월) / 동의하지 않으실 수 있으며, 이 경우 알림 신청이 되지 않습니다.',
          /* 동의문을 줄 단위로 — 있으면 제목 + 「이름 | 내용」 표로 그린다(없는 상품은 consent 한 줄 그대로) */
          consentTitle: '[필수] 개인정보 수집·이용 동의',
          consentRows: [
            ['항목', '휴대폰 번호'],
            ['목적', '출시 알림·전용 구매 링크 문자, 설문 연결'],
            ['보유기간', '출시 안내를 마칠 때까지(최대 6개월)']
          ],
          consentNote: '거부할 수 있으며, 거부 시 신청이 되지 않습니다.',
          submit: '사전알림 신청',
          step: '2단계 중 2단계',
          sTitle: '번호 확인했습니다\n마지막 1분 남았어요',
          sCond: '신청자 전용 구매 링크를\n문자로 보내드립니다',
          sBtn: '마지막 1분 · 설문 참여하기',
          sNote: '사전예약이 열리면 문자로 가장 먼저 알려드립니다.',
          retry: '잠시 연결이 원활하지 않습니다. 「사전알림 신청」을 한 번 더 눌러 주세요.'
        }
      }
    };
    PRODUCTS['208'] = {
      EV: PRODUCTS['185'].EV,
      ENDPOINT: PRODUCTS['185'].ENDPOINT,
      VIEWFORM_URL: PRODUCTS['185'].VIEWFORM_URL,
      CONFIRM_ENTRY: PRODUCTS['185'].CONFIRM_ENTRY,
      PHONE_ENTRY: PRODUCTS['185'].PHONE_ENTRY,
      SESSION_KEY: PRODUCTS['185'].SESSION_KEY,
      FALLBACK: PRODUCTS['185'].FALLBACK,
      T: PRODUCTS['185'].T,
      WEIGHT_CHECK: true   // 2026-12-23 208 테스트 전용: CTA 클릭 시 맨 밑 무게·가격 체크 후 신청 모달
    };
    function readCookie(k) {
    try {
      var m = document.cookie.match(new RegExp('(?:^|; )' + k + '=([^;]*)'));
      return m ? decodeURIComponent(m[1]) : '';
    } catch (e) { return ''; }
  }

  function pno() {
      var mm = location.search.match(/[?&]product_no=(\d+)/) ||
               location.pathname.match(/\/product\/[^\/]+\/(\d+)(?:\/|$)/);
      return mm ? mm[1] : '';
    }
    var P = PRODUCTS[pno()];
    if (!P) return;

    // ─── 설정 (config/otb01_test.json · okb01_test.json 값 — 브라우저는 서버 config 못 읽음) ───
    var CFG = {
      ENDPOINT: P.ENDPOINT,
      VIEWFORM_URL: P.VIEWFORM_URL,
      CONFIRM_ENTRY: P.CONFIRM_ENTRY,
      PHONE_ENTRY: P.PHONE_ENTRY,
      DEFAULT_SOURCE: 'direct',
      DEFAULT_CONTENT: 'none',
      SESSION_KEY: P.SESSION_KEY,
      TIMEOUT_MS: 4000,
      FALLBACK: P.FALLBACK || null,   // 없는 상품은 폴백 없음 — 옛 동작 그대로
      FALLBACK_TIMEOUT_MS: 8000,
      /* 서버가 JSON 으로 «받을 수 없는 신청»이라고 답한 것 — 다른 통로로 넣으면 안 된다(지금처럼 오류 문구) */
      NO_FALLBACK: ['invalid_phone', 'consent_required', 'bad_origin', 'rate_limit', 'concurrent']
    };
    var T = P.T;
    var EV = P.EV;
    var serverPhoneEntry = null;   // OKB01: 신청 응답의 phone_entry(설문 번호 칸 이름)

    // ─── 유틸 ───
    function sanitizeCode(raw) {
      return String(raw || '').replace(/[^A-Za-z0-9_.\-]/g, '').slice(0, 100);
    }

    /* 확인 코드 + 휴대폰 번호를 미리 채운 설문 주소 — 신청에서 받은 번호를 또 묻지 않는다.
       ⚠️ 구글 로그인 상태로 «작성 중이던 응답»이 남아 있으면 구글이 초안을 복원하며
          주소의 프리필을 통째로 버린다(2026-09-02 실측). 비로그인 사용자에겐 정상 반영. */
    /* fb(선택) = 폴백 성공 때만 넘기는 CFG.FALLBACK — 상품 설정에 칸 이름이 없으면 그 값으로 채운다 */
    function buildSurveyUrl(code, phone, fb) {
      var q = [];
      var c = sanitizeCode(code);
      var ce = CFG.CONFIRM_ENTRY || (fb && fb.code_entry);
      if (c && ce) q.push(ce + '=' + encodeURIComponent(c));
      var p = String(phone || '').replace(/\D/g, '');
      var pe = serverPhoneEntry || CFG.PHONE_ENTRY || (fb && fb.phone_entry);
      if (pe && p.length >= 10 && p.length <= 11) q.push(pe + '=' + encodeURIComponent(p));
      if (!q.length) return CFG.VIEWFORM_URL;
      return CFG.VIEWFORM_URL + '?usp=pp_url&' + q.join('&');
    }

    /* 서버가 준 설문 주소에 휴대폰 번호만 덧붙인다(확인 코드는 서버가 이미 붙여 준다). */
    function withPhone(url, phone) {
      var p = String(phone || '').replace(/\D/g, '');
      var pe = serverPhoneEntry || CFG.PHONE_ENTRY;
      if (!url || !pe || !/^entry\.\d+$/.test(pe) || p.length < 10 || p.length > 11) return url;
      if (url.indexOf(pe + '=') !== -1) return url;
      return url + (url.indexOf('?') === -1 ? '?usp=pp_url&' : '&') +
             pe + '=' + encodeURIComponent(p);
    }

    // KST yymmddHHMM (기기 로컬 타임존과 무관하게 항상 한국시간 기준)
    function kstStamp() {
      try {
        var parts = new Intl.DateTimeFormat('en-US', {
          timeZone: 'Asia/Seoul', hourCycle: 'h23',
          year: '2-digit', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit'
        }).formatToParts(new Date());
        var m = {};
        for (var i = 0; i < parts.length; i++) m[parts[i].type] = parts[i].value;
        return '' + m.year + m.month + m.day + m.hour + m.minute;
      } catch (e) {
        var d = new Date();
        return '' + d.getFullYear() % 100 + ('0' + (d.getMonth() + 1)).slice(-2) +
          ('0' + d.getDate()).slice(-2) + ('0' + d.getHours()).slice(-2) + ('0' + d.getMinutes()).slice(-2);
      }
    }

    /* 우리 몰 메인 배너·상품 카드를 눌러 들어온 신청 표시(2026-12-25 대표 «추적장치 다 달아줘»).
       home_card_track.js 가 누를 때 남긴 fit_home_click 을 읽는다. 광고 등 유입값이 있으면 절대 덮지 않고,
       같은 상품을 30분 안에 눌렀을 때만 onsite / home_hero·home_card·home_list 로 적는다. */
    function homeMark(utm) {
      try {
        if (utm.source !== CFG.DEFAULT_SOURCE) return utm;
        var m = JSON.parse(sessionStorage.getItem('fit_home_click') || 'null');
        var age = m ? Date.now() - m.ts : -1;
        if (m && String(m.product_no) === pno() && /^[a-z_]{3,20}$/.test(m.slot) && age >= 0 && age < 1800000) {
          return { source: 'onsite', content: m.slot };
        }
      } catch (e) {}
      return utm;
    }

    function getUtm() {
      try {
        var stored = sessionStorage.getItem(CFG.SESSION_KEY);
        if (stored) {
          var parsed = JSON.parse(stored);
          if (parsed && parsed.source) return homeMark(parsed);
        }
      } catch (e) {}
      var qp;
      try { qp = new URLSearchParams(location.search); } catch (e) { qp = null; }
      var source = (qp && qp.get('utm_source')) || CFG.DEFAULT_SOURCE;
      var content = (qp && qp.get('utm_content')) || CFG.DEFAULT_CONTENT;
      var utm = { source: source, content: content };
      try { sessionStorage.setItem(CFG.SESSION_KEY, JSON.stringify(utm)); } catch (e) {}
      return homeMark(utm);
    }

    function makeCode(utmSource, utmContent, ctaLocation) {
      return sanitizeCode(utmSource + '-' + utmContent + '-' + ctaLocation + '-' + kstStamp());
    }

    /* 자동완성은 «+82 10-1234-5678»(12자리)로 넣는다. 그대로 11자리에서 자르면 끝 숫자가 사라져
       연락 못 하는 번호가 남는다(2026-12-26, 16건). 자르기 전에 010 번호로 바꾼다. */
    function cleanPhone(v) {
      var d = String(v || '').replace(/\D/g, '');
      if (/^0*82/.test(d)) d = '0' + d.replace(/^0*82/, '');
      d = d.replace(/^00+/, '0');
      if (/^10\d{8}$/.test(d)) d = '0' + d;
      return d.slice(0, 11);
    }

    function formatPhoneDisplay(v) {
      var d = cleanPhone(v);
      if (d.length < 4) return d;
      if (d.length < 8) return d.slice(0, 3) + '-' + d.slice(3);
      return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7, 11);
    }

    function pushDL(event, extra) {
      try {
        window.dataLayer = window.dataLayer || [];
        var payload = { event: event };
        for (var k in extra) if (extra.hasOwnProperty(k)) payload[k] = extra[k];
        window.dataLayer.push(payload);
      } catch (e) {}
    }

    function fireGtag(event, extra) {
      try { if (typeof window.gtag === 'function') window.gtag('event', event, extra || {}); } catch (e) {}
    }

    function fireFbLead(ctaLocation, code) {
      /* 광고 신호(Lead)는 «서버»가 보낸다 — dashboard/routes/otb01.py::_send_capi_lead.
         서버는 «처음 저장된 신청»일 때만 보내므로 같은 사람이 다른 기기에서 다시 넣어도
         한 번만 잡힌다. 브라우저에서 같이 쏘면 그 판단을 우회해 광고 수가 부풀려진다.
         (2026-09-03 코덱스 점검) */
    }

    function postWithTimeout(url, payload, ms) {
      return new Promise(function (resolve) {
        var settled = false;
        var controller = (typeof AbortController !== 'undefined') ? new AbortController() : null;
        var timer = setTimeout(function () {
          if (settled) return;
          settled = true;
          try { if (controller) controller.abort(); } catch (e) {}
          resolve({ ok: false, reason: 'timeout' });
        }, ms);
        var opts = {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          /* 브라우저 기본값은 다른 사이트로 갈 때 주소 뒷부분(utm)을 지워 보낸다 →
             서버의 「광고에서 왔다」 대조가 영영 실패했다(2026-09-03 실측). 통째로 보낸다(주소에 비밀 없음). */
          referrerPolicy: 'unsafe-url'
        };
        if (controller) opts.signal = controller.signal;
        try {
          fetch(url, opts).then(function (resp) {
            if (settled) return;
            resp.json().then(function (data) {
              if (settled) return;
              settled = true;
              clearTimeout(timer);
              resolve({ ok: true, status: resp.status, data: data });
            }).catch(function () {
              if (settled) return;
              settled = true;
              clearTimeout(timer);
              resolve({ ok: false, reason: 'bad_json' });
            });
          }).catch(function (err) {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            resolve({ ok: false, reason: 'network', err: String(err) });
          });
        } catch (e) {
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            resolve({ ok: false, reason: 'exception' });
          }
        }
      });
    }

    /* 폴백 대상 = 네트워크 오류·시간 초과·JSON 아님·HTTP 5xx·error 코드 없음.
       서버가 JSON 으로 준 검증 오류(NO_FALLBACK)는 폴백하지 않는다. */
    function needFallback(result) {
      if (!result || !result.ok) return true;
      if (result.status >= 500) return true;
      var c = result.data && result.data.error;
      return !(c && CFG.NO_FALLBACK.indexOf(String(c)) !== -1);
    }

    /* 비상 접수함(구글 폼)으로 원래 신청 본문 + k·ua·page·ts 를 보낸다.
       no-cors 라 응답은 못 읽는다 — fetch 가 끝나면 true(보냄), 실패·시간 초과면 false(못 보냄). */
    function sendFallback(payload) {
      return new Promise(function (resolve) {
        var settled = false;
        function done(sent) {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          resolve(sent);
        }
        var controller = (typeof AbortController !== 'undefined') ? new AbortController() : null;
        var timer = setTimeout(function () {
          try { if (controller) controller.abort(); } catch (e) {}
          done(false);
        }, CFG.FALLBACK_TIMEOUT_MS);
        try {
          var fb = {};
          for (var k in payload) if (payload.hasOwnProperty(k)) fb[k] = payload[k];
          fb.k = CFG.FALLBACK.kind;
          fb.ua = navigator.userAgent || '';
          fb.page = location.href;
          fb.ts = Date.now();
          var opts = {
            method: 'POST',
            mode: 'no-cors',
            credentials: 'omit',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: CFG.FALLBACK.entry + '=' + encodeURIComponent(JSON.stringify(fb))
          };
          if (controller) opts.signal = controller.signal;
          fetch(CFG.FALLBACK.url, opts).then(function () { done(true); }, function () { done(false); });
        } catch (e) {
          done(false);
        }
      });
    }

    // ─── 모달 DOM (최초 1회 생성 후 재사용, remove() 없이 display 토글만) ───
    var els = null;

    function buildModal() {
      if (els) return els;

      var overlay = document.createElement('div');
      overlay.id = 'otb01-overlay';
      overlay.style.cssText = 'display:none;position:fixed;inset:0;background:rgba(11,11,13,.55);' +
        'z-index:1250;';

      var modal = document.createElement('div');
      modal.id = 'otb01-modal';
      modal.style.cssText = 'display:none;position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);' +
        'z-index:1300;width:min(360px,86vw);max-height:86vh;overflow-y:auto;background:#fff;' +
        'border-radius:16px;box-shadow:0 20px 60px rgba(0,0,0,.25);' +
        "font-family:'Pretendard','Apple SD Gothic Neo','Noto Sans KR',sans-serif;padding:26px 22px 22px;";

      var closeBtn = document.createElement('button');
      closeBtn.id = 'otb01-close';
      closeBtn.type = 'button';
      closeBtn.textContent = '×';
      closeBtn.setAttribute('aria-label', '닫기');
      closeBtn.style.cssText = 'position:absolute;top:10px;right:14px;border:0;background:transparent;' +
        'font-size:22px;line-height:1;color:#9a9ea6;cursor:pointer;padding:6px;';
      closeBtn.onclick = function () { hideModal(); };

      // 1) 신청 폼 패널
      var formPanel = document.createElement('div');
      formPanel.id = 'otb01-form-panel';

      var title = document.createElement('div');
      title.textContent = T.title;
      title.style.cssText = 'font-size:18px;font-weight:700;color:#111114;margin:4px 0 6px;';

      // 번호만 받는 화면이라 «왜 주는지»가 없으면 이탈한다 — 한 줄로 약속을 적는다(대표 지시 2026-09-03).
      var titleSub = document.createElement('div');
      titleSub.textContent = T.sub1;
      titleSub.style.cssText = 'font-size:13px;color:#5b5f68;line-height:1.5;margin:0 0 2px;';

      /* 설문을 «신청 전»에 예고한다 (2026-09-03 실측 대응).
         번호를 낸 7명 중 설문 창을 연 사람이 2명(29%)뿐이었다. 원인은 설문이 길어서가 아니라
         여기서 설문 이야기를 한 글자도 안 해 놓고, 완료화면에서 갑자기 버튼을 내밀기 때문이다.
         미리 말해두면 설문은 «추가 요구»가 아니라 «예고된 과정»이 된다. */
      var titleSub2 = document.createElement('div');
      titleSub2.textContent = T.sub2;
      titleSub2.style.cssText = 'font-size:13px;font-weight:700;color:#111114;line-height:1.5;margin:0 0 14px;';

      var weightBadge = document.createElement('div');
      weightBadge.id = 'otb01-weight-badge';
      weightBadge.style.cssText = 'display:none;padding:9px 12px;margin:0 0 12px;border-radius:8px;' +
        'background:#F3F6FA;border:1px solid #D7E0EC;font-size:12.5px;font-weight:700;color:#121922;line-height:1.4;';

      var phoneInput = document.createElement('input');
      phoneInput.id = 'otb01-phone';
      phoneInput.type = 'tel';
      phoneInput.inputMode = 'numeric';
      phoneInput.placeholder = '휴대폰 번호 (- 없이 입력)';
      phoneInput.autocomplete = 'tel';
      phoneInput.style.cssText = 'width:100%;box-sizing:border-box;padding:13px 14px;font-size:15px;' +
        'border:1px solid #dcdfe4;border-radius:10px;outline:none;margin-bottom:12px;';
      phoneInput.addEventListener('input', function () {
        var caretAtEnd = phoneInput.selectionStart === phoneInput.value.length;
        phoneInput.value = formatPhoneDisplay(phoneInput.value);
        if (caretAtEnd) {
          try { phoneInput.setSelectionRange(phoneInput.value.length, phoneInput.value.length); } catch (e) {}
        }
      });

      var consentLabel = document.createElement('label');
      consentLabel.style.cssText = 'display:flex;align-items:flex-start;gap:8px;font-size:12.5px;' +
        'color:#5b5f68;line-height:1.5;margin-bottom:16px;cursor:pointer;';
      var consentCheck = document.createElement('input');
      consentCheck.id = 'otb01-consent';
      consentCheck.type = 'checkbox';
      consentCheck.style.cssText = 'margin-top:2px;flex:none;width:16px;height:16px;cursor:pointer;';
      var consentText = document.createElement('span');
      if (T.consentRows) {
        consentText.style.cssText = 'flex:1;min-width:0;';
        var cTitle = document.createElement('span');
        cTitle.style.cssText = 'display:block;color:#26221e;font-weight:600;font-size:13.5px;line-height:20px;';
        cTitle.textContent = T.consentTitle;
        consentText.appendChild(cTitle);
        var cGrid = document.createElement('span');
        cGrid.style.cssText = 'display:grid;grid-template-columns:auto 1fr;column-gap:12px;row-gap:2px;margin-top:6px;';
        T.consentRows.forEach(function (r) {
          var k = document.createElement('span');
          k.style.cssText = 'color:#8a8f98;white-space:nowrap;';
          k.textContent = r[0];
          var v = document.createElement('span');
          v.style.cssText = 'word-break:keep-all;';
          v.textContent = r[1];
          cGrid.appendChild(k); cGrid.appendChild(v);
        });
        consentText.appendChild(cGrid);
        var cNote = document.createElement('span');
        cNote.style.cssText = 'display:block;margin-top:6px;color:#8a8f98;word-break:keep-all;';
        cNote.textContent = T.consentNote;
        consentText.appendChild(cNote);
        consentCheck.style.marginTop = '2px';
      } else {
        consentText.textContent = T.consent;
      }
      consentLabel.appendChild(consentCheck);
      consentLabel.appendChild(consentText);

      var errorMsg = document.createElement('div');
      errorMsg.id = 'otb01-error';
      errorMsg.style.cssText = 'display:none;font-size:12.5px;color:#e0463f;margin:-8px 0 12px;';

      var submitBtn = document.createElement('button');
      submitBtn.id = 'otb01-submit';
      submitBtn.type = 'button';
      submitBtn.textContent = T.submit;
      submitBtn.style.cssText = 'width:100%;padding:14px;font-size:15.5px;font-weight:700;color:#fff;' +
        'background:#0B0B0D;border:0;border-radius:10px;cursor:pointer;transition:opacity .15s;';
      // ⛔ 위임 리스너에 의존하지 말 것 — 아래 modal 의 stopPropagation 이 document 까지 못 가게 막는다.
      //    (2026-09-02 실측: 버튼을 눌러도 신청이 통째로 안 나갔다. closeBtn·surveyBtn 처럼 직접 바인딩한다.)
      submitBtn.onclick = function () {
        submitSignup(modal.getAttribute('data-cta-location') || 'top');
      };

      var notice = document.createElement('div');
      notice.style.cssText = 'text-align:center;font-size:11.5px;color:#9a9ea6;margin-top:10px;';

      formPanel.appendChild(title);
      formPanel.appendChild(titleSub);
      formPanel.appendChild(titleSub2);
      formPanel.appendChild(weightBadge);
      formPanel.appendChild(phoneInput);
      formPanel.appendChild(consentLabel);
      formPanel.appendChild(errorMsg);
      formPanel.appendChild(submitBtn);
      formPanel.appendChild(notice);

      // 2) 완료 패널 (신청 성공 시에만 노출 — 실패 시엔 이 패널 안 보여주고 바로 설문으로 리다이렉트)
      var successPanel = document.createElement('div');
      successPanel.id = 'otb01-success';
      successPanel.style.cssText = 'display:none;text-align:center;';
      /* ⛔ 여기서 「완료됐습니다」로 «끝»을 선언하지 않는다 (2026-09-03 실측 대응).
         옛 문구가 끝을 선언해 놓고 버튼을 하나 더 내밀었더니, 번호를 낸 7명 중 5명이
         버튼을 아예 누르지 않았다. 아직 한 걸음 남았다고 «보여주는» 것이 이 화면의 일이다. */
      var stepDots = document.createElement('div');
      stepDots.style.cssText = 'display:flex;align-items:center;justify-content:center;margin:2px 0 6px;';
      function mkDot() {
        var el = document.createElement('span');
        el.style.cssText = 'width:9px;height:9px;border-radius:50%;background:#2563EB;flex:none;';
        return el;
      }
      var stepBar = document.createElement('span');
      stepBar.style.cssText = 'width:46px;height:2px;background:#2563EB;flex:none;';
      stepDots.appendChild(mkDot());
      stepDots.appendChild(stepBar);
      stepDots.appendChild(mkDot());

      var stepText = document.createElement('div');
      stepText.textContent = T.step;
      stepText.style.cssText = 'font-size:11.5px;font-weight:700;color:#2563EB;text-align:center;margin:0 0 12px;';

      var successTitle = document.createElement('div');
      successTitle.textContent = T.sTitle;
      successTitle.style.cssText = 'font-size:18px;font-weight:700;color:#111114;margin:0 0 10px;' +
        'text-align:center;line-height:1.45;white-space:pre-line;';

      /* 쿠폰 «조건»은 버튼 아래 회색 글씨가 아니라 버튼 «위»에 읽히는 크기로 둔다.
         옛 화면은 「설문을 마쳐야 쿠폰이 나간다」를 11.5px 회색으로 버튼 밑에 뒀다 — 아무도 안 읽는다. */
      var successCond = document.createElement('div');
      successCond.textContent = T.sCond;
      successCond.style.cssText = 'font-size:13px;font-weight:700;color:#111114;text-align:center;' +
        'line-height:1.55;margin:0 0 12px;white-space:pre-line;';

      /* ⛔ 「12월」을 다시 말하지 않는다 — 신청을 막 끝낸 사람에게 석 달 뒤 날짜를 들이대면
            그 자리에서 나간다(대표 지시 2026-09-02). 일정은 상단·고정바에서 이미 말하고 있다.
         쿠폰이 «어떻게 생긴 물건인지»(시리얼 번호·등록 방법)는 지금 알 필요가 없다 —
         그건 쿠폰 문자를 보낼 때 그 문자 안에서 말한다(대표 지시 2026-09-03). */
      var successNote = document.createElement('div');
      successNote.textContent = T.sNote;
      successNote.style.cssText = 'font-size:11.5px;color:#9a9ea6;margin:14px 0 0;line-height:1.7;' +
        'text-align:center;white-space:pre-line;';

      var surveyBtn = document.createElement('button');
      surveyBtn.id = 'otb01-survey-btn';
      surveyBtn.type = 'button';
      surveyBtn.textContent = T.sBtn;
      surveyBtn.style.cssText = 'width:100%;padding:14px;font-size:15.5px;font-weight:700;color:#fff;' +
        'background:#2563EB;border:0;border-radius:10px;cursor:pointer;';

      successPanel.appendChild(stepDots);
      successPanel.appendChild(stepText);
      successPanel.appendChild(successTitle);
      successPanel.appendChild(successCond);
      successPanel.appendChild(surveyBtn);
      successPanel.appendChild(successNote);

      modal.appendChild(closeBtn);
      modal.appendChild(formPanel);
      modal.appendChild(successPanel);
      overlay.appendChild(modal);
      // overlay 클릭(바깥 영역)으로 닫기 — 모달 내부 클릭은 버블 차단
      overlay.addEventListener('click', function (e) { if (e.target === overlay) hideModal(); });
      modal.addEventListener('click', function (e) { e.stopPropagation(); });

      document.body.appendChild(overlay);

      els = {
        overlay: overlay, modal: modal, formPanel: formPanel, successPanel: successPanel,
        weightBadge: weightBadge,
        phoneInput: phoneInput, consentCheck: consentCheck, errorMsg: errorMsg,
        submitBtn: submitBtn, surveyBtn: surveyBtn
      };
      return els;
    }

    function showError(msg) {
      if (!els) return;
      els.errorMsg.textContent = msg;
      els.errorMsg.style.display = 'block';
    }

    function clearError() {
      if (!els) return;
      els.errorMsg.style.display = 'none';
      els.errorMsg.textContent = '';
    }

    /* 스크롤 깊이 기록 (2026-09-04 대표 지시).
       왜 «모달을 연 순간»을 따로 잡나 — 세션 최종 스크롤로 보면 오판한다.
       버튼을 누른 뒤 페이지를 더 내려본 사람이 「가격을 보고 신청했다」로 둔갑한다.
       가격 카드는 페이지 89~90% 지점이라, 이 값이 90 미만이면 가격을 안 본 신청이다. */
    var scrollAtOpen = null;
    function scrollPct() {
      try {
        var de = document.documentElement, b = document.body;
        var top = window.pageYOffset || de.scrollTop || b.scrollTop || 0;
        var max = Math.max(b.scrollHeight, de.scrollHeight) - window.innerHeight;
        if (max <= 0) return 0;
        return Math.max(0, Math.min(100, Math.round(top / max * 100)));
      } catch (err) { return null; }
    }
    var scrollMax = 0;
    window.addEventListener('scroll', function () {
      var v = scrollPct(); if (v !== null && v > scrollMax) scrollMax = v;
    }, { passive: true });

    // ─── 208 테스트 전용: 맨 밑 무게·가격 체크 상태 관리 (185/176 미사용) ───
    var selectedWeight = null;
    var guideTimer = null;
    var pulseTimer = null;

    function selectWeightCard(btn) {
      try {
        var all = document.querySelectorAll ? document.querySelectorAll('[data-okb-w]') : [];
        for (var i = 0; i < all.length; i++) {
          if (all[i].classList) all[i].classList.remove('is-on');
          all[i].setAttribute('aria-pressed', 'false');
        }
        if (btn.classList) btn.classList.add('is-on');
        btn.setAttribute('aria-pressed', 'true');
        selectedWeight = {
          key: btn.getAttribute('data-okb-w') || '',
          label: btn.getAttribute('data-okb-wlabel') || btn.getAttribute('data-okb-w') || '',
          shortLabel: btn.getAttribute('data-okb-wshort') || btn.getAttribute('data-okb-w') || ''
        };
        var msg = document.getElementById('okb208-wmsg');
        if (msg) msg.style.display = 'none';
        var ctaTxt = document.getElementById('okb208-wcta-txt');
        if (ctaTxt && selectedWeight.shortLabel) {
          ctaTxt.textContent = selectedWeight.shortLabel + ' · 오픈 알림 받기';
        }
        fireGtag(EV + '_pdp_weight_select', { weight: selectedWeight.key });
      } catch (e) {}
    }

    function isWeightSectionVisible(wc) {
      try {
        if (!wc || typeof wc.getBoundingClientRect !== 'function') return false;
        var r = wc.getBoundingClientRect();
        var vh = window.innerHeight || document.documentElement.clientHeight || 800;
        return r.top < vh * 0.72 && r.bottom > vh * 0.25;
      } catch (e) { return false; }
    }

    function focusWeightSection(wc, showMsg) {
      try {
        if (wc && typeof wc.scrollIntoView === 'function') {
          wc.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        var guide = document.getElementById('okb208-wguide');
        if (guide && guide.classList) {
          guide.classList.add('is-hi');
          clearTimeout(guideTimer);
          guideTimer = setTimeout(function () {
            try { guide.classList.remove('is-hi'); } catch (e) {}
          }, 2200);
        }
        var grid = document.getElementById('okb208-wgrid');
        if (grid && grid.classList) {
          grid.classList.add('is-pulse');
          clearTimeout(pulseTimer);
          pulseTimer = setTimeout(function () {
            try { grid.classList.remove('is-pulse'); } catch (e) {}
          }, 1500);
        }
        var msg = document.getElementById('okb208-wmsg');
        if (msg) msg.style.display = showMsg ? 'block' : 'none';
      } catch (e) {}
    }

    function showModal(ctaLocation) {
      var e = buildModal();
      sheetOff(e);
      if (T.sheet && !sheetImg) { sheetImg = new Image(); sheetImg.src = T.sheet.img; }   // 완료 화면 사진을 미리 받아 둔다
      e.formPanel.style.display = 'block';
      e.successPanel.style.display = 'none';
      if (e.weightBadge) {
        if (P.WEIGHT_CHECK && selectedWeight) {
          e.weightBadge.textContent = '선택한 무게 · ' + selectedWeight.label;
          e.weightBadge.style.display = 'block';
        } else {
          e.weightBadge.style.display = 'none';
        }
      }
      clearError();
      e.overlay.style.display = 'block';
      e.modal.style.display = 'block';
      e.modal.setAttribute('data-cta-location', ctaLocation || '');
      scrollAtOpen = scrollPct();
      /* 모달 열기 — 버튼 클릭(pdp_track.js 의 cta_<위치>)과 1:1 이지만, 스크립트 하나가 빠진 페이지에서
         «버튼은 눌렸는데 모달이 안 떴다»를 가르려면 여는 쪽에서도 따로 센다. 이름이 달라 중복 집계 아님. */
      var openEv = { cta_location: ctaLocation || '' };
      if (P.WEIGHT_CHECK && selectedWeight) openEv.selected_weight = selectedWeight.key;
      fireGtag(EV + '_pdp_modal_open', openEv);
    }

    function hideModal() {
      if (!els) return;
      els.overlay.style.display = 'none';
      els.modal.style.display = 'none';
    }

    /* ─── 완료 화면 사진 시트(T.sheet 가 있는 상품만) — 휴대폰은 아래에서 올라오고 PC 는 가운데 창.
       글자는 전부 T 에서 textContent 로 넣는다. 창을 다시 열면 sheetOff 가 신청창 모양으로 되돌린다. ─── */
    var sheetImg = null, sheetBox = null, sheetSaved = null;
    var SVG = '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="#26282A" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="';
    function mk(tag, css, text) {
      var x = document.createElement(tag); x.style.cssText = css;
      if (text) x.textContent = text;
      return x;
    }
    function svgIn(node, d) { node.innerHTML = SVG + d + '"/></svg>'; return node; }

    function sheetOff(e) {
      if (!sheetSaved) return;
      var x = document.getElementById('otb01-close');
      e.overlay.style.zIndex = sheetSaved.oz;
      e.modal.style.cssText = sheetSaved.modal;
      x.style.cssText = sheetSaved.close; x.textContent = '×';
      for (var i = 0; i < sheetSaved.kids.length; i++) sheetSaved.kids[i].style.display = sheetSaved.disp[i];
      e.surveyBtn.style.cssText = sheetSaved.btn; e.surveyBtn.textContent = T.sBtn;
      e.surveyBtn.removeAttribute('aria-hidden'); e.surveyBtn.tabIndex = 0;
      e.successPanel.insertBefore(e.surveyBtn, sheetSaved.next);
      if (sheetBox) sheetBox.style.display = 'none';
      if (inlBox) inlBox.style.display = 'none';
      sheetSaved = null;
    }

    /* [자비스 추가 2026-12-28] 테이블바이크(176) 완료 직후 인라인 4단계 원탭 설문(구글폼 미이동).
       - 1단계(끌린 점) → 2단계(구매의향) → 3단계(망설임) → 4단계(성별·연령+선택의견) → 완료(1시간 먼저 확정)
       - 1~3단계 탭마다 백그라운드 upsert, 4단계 완료 시 otb01_form_responses 적재 + 비상 폴백 지원.
       - ⛔ id/class 에 "option"/buy_btn/cart_btn 금지, DOM remove() 금지. */
    var inlBox = null;
    var INL_Q1 = [
      ['타면서 일·영상 시청', '운동하면서 업무나 콘텐츠 시청을 할 수 있는 점'],
      ['테이블 안 떼고\n20cm 접힘', '테이블을 뗄 필요 없이 접혀 좁은 틈에 보관되는 점'],
      ['거실에 둬도 되는\n오브제 디자인', '거실에 둬도 되는 오브제 디자인'],
      ['오래 앉아도 편한\n와이드 안장', '오래 앉아도 아프지 않은 와이드 안장'],
      /* [자비스 추가 2026-12-29] 높이 조절·최대하중 → 새 상세 문구 2개로 교체(대표 12/29) */
      ['16단계\n강도 조절', '16단계 강도 조절'],
      ['새벽에도 조용한\n정숙성', '새벽에도 탈 수 있는 정숙성'],
      ['운동 앱 연동', '어플리케이션 연동'],
      ['콘센트 없이\n무선 배치', '콘센트 없이 무선 배치']
    ];
    var INL_Q2 = ['반드시 산다', '살 것 같다', '잘 모르겠다', '안 산다'];
    var INL_Q3 = [
      '생각한 예산보다 높다',
      '다른 실내 자전거보다 비싸다',
      '실물을 못 봐서',
      '자주 쓸지 몰라서',
      '망설여지지 않는다'
    ];
    var INL_GENDER = [
      ['여성', '여성'],
      ['남성', '남성'],
      ['응답 안 함', '응답하지 않음']
    ];
    var INL_AGE = ['20대 이하', '30대', '40대', '50대', '60대 이상'];

    function ensureInlCss() {
      if (document.getElementById('otb01-inl-css')) return;
      var css = document.createElement('style'); css.id = 'otb01-inl-css';
      css.textContent =
        '@keyframes otb01Up{from{transform:translateY(28px);opacity:.4}to{transform:none;opacity:1}}' +
        '#otb01-inl-root{text-align:left;color:#17181A;letter-spacing:-.025em;word-break:keep-all;font-family:Pretendard,"Apple SD Gothic Neo","Noto Sans KR",-apple-system,sans-serif;}' +
        '#otb01-inl-root *{box-sizing:border-box;}' +
        '.otb-ih{position:relative;width:100%;height:118px;background:#EAE4DC center 46%/cover no-repeat;overflow:hidden;}' +
        '.otb-ih.done{height:176px;}' +
        '@media (max-height:660px){.otb-ih{height:92px;}.otb-ih.done{height:138px;}}' +
        '.otb-ib{padding:16px 20px calc(22px + env(safe-area-inset-bottom,0px));}' +
        '.otb-ibadge{position:absolute;right:14px;bottom:12px;display:inline-flex;align-items:center;gap:5px;height:28px;padding:0 11px 0 8px;border-radius:999px;background:rgba(255,255,255,.95);color:#1F1E1C;font-size:12px;font-weight:700;box-shadow:0 2px 8px rgba(0,0,0,.1);}' +
        '.otb-ibadge.dk{background:rgba(31,30,28,.92);color:#FAF8F5;}' +
        '.otb-idot{width:15px;height:15px;border-radius:50%;background:#1F1E1C;color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:9.5px;font-weight:800;}' +
        '.otb-ibadge.dk .otb-idot{background:#C4A98B;color:#1F1E1C;}' +
        '.otb-itop{display:flex;align-items:center;justify-content:space-between;min-height:32px;margin-bottom:12px;padding-right:40px;}' +
        '.otb-ipill{display:inline-flex;align-items:center;gap:5px;height:26px;padding:0 10px 0 7px;border-radius:999px;background:#F5F1EB;color:#5C4F42;font-size:12px;font-weight:700;}' +
        '.otb-ipill .otb-idot{background:#7A6754;width:14px;height:14px;font-size:9px;}' +
        '.otb-iprog{display:flex;align-items:center;gap:10px;margin-bottom:10px;}' +
        '.otb-ibars{flex:1;display:flex;gap:5px;}' +
        '.otb-ibars span{flex:1;height:4px;border-radius:2px;background:#EAE5DE;}' +
        '.otb-ibars span.on{background:#26282A;}' +
        '.otb-inum{font-size:12px;font-weight:700;color:#7A6754;font-variant-numeric:tabular-nums;}' +
        '.otb-iben{font-size:12.5px;font-weight:600;color:#7A6754;margin-bottom:7px;}' +
        '.otb-iq{font-size:20px;font-weight:800;line-height:1.34;color:#17181A;margin:0 0 13px;white-space:pre-line;}' +
        '.otb-isub{font-size:13px;color:#6B6862;margin:-6px 0 14px;}' +
        '.otb-isub b{color:#17181A;font-weight:700;}' +
        '.otb-ig2{display:grid;grid-template-columns:1fr 1fr;gap:8px;}' +
        '.otb-itile{display:flex;align-items:center;justify-content:center;text-align:center;min-height:54px;padding:10px 8px;border-radius:13px;background:#F7F5F2;border:1px solid #EAE4DB;font-family:inherit;font-size:13.5px;font-weight:600;line-height:1.32;color:#1E1D1B;cursor:pointer;white-space:pre-line;transition:background .12s,border-color .12s;}' +
        '.otb-itile:active,.otb-itile.sel{background:#26282A;border-color:#26282A;color:#fff;}' +
        '.otb-ilist{display:flex;flex-direction:column;gap:8px;}' +
        '.otb-irow{display:flex;align-items:center;justify-content:space-between;width:100%;min-height:50px;padding:10px 16px;border-radius:14px;background:#F7F5F2;border:1px solid #EAE4DB;font-family:inherit;font-size:15px;font-weight:600;color:#1E1D1B;cursor:pointer;text-align:left;transition:background .12s,border-color .12s;}' +
        '.otb-irow:active,.otb-irow.sel{background:#26282A;border-color:#26282A;color:#fff;}' +
        '.otb-ichev{color:#A8A29A;font-size:18px;font-weight:400;margin-left:8px;}' +
        '.otb-irow.sel .otb-ichev{color:#fff;}' +
        '.otb-ilbl{font-size:12.5px;font-weight:700;color:#5E5A54;margin:0 0 7px;}' +
        '.otb-ig3{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin-bottom:13px;}' +
        '.otb-ig5{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-bottom:13px;}' +
        '.otb-ichip{height:40px;padding:0 6px;border-radius:11px;background:#F7F5F2;border:1px solid #EAE4DB;font-family:inherit;font-size:13px;font-weight:600;color:#2B2A28;cursor:pointer;display:flex;align-items:center;justify-content:center;white-space:nowrap;}' +
        '.otb-ig5 .otb-ichip{padding:0 3px;font-size:12px;}' +
        '.otb-ichip.sel{background:#26282A;border-color:#26282A;color:#fff;}' +
        '.otb-ita{width:100%;height:58px;padding:10px 12px;border-radius:12px;background:#FAF8F5;border:1px solid #E5DFD6;font-family:inherit;font-size:13.5px;color:#17181A;resize:none;outline:none;margin-bottom:12px;}' +
        '.otb-ita:focus{border-color:#7A6754;background:#fff;}' +
        '.otb-ierr{font-size:12.5px;font-weight:600;color:#C0392B;margin:-4px 0 10px;display:none;}' +
        '.otb-icta{width:100%;height:54px;padding:0 14px 0 20px;border:0;border-radius:14px;background:#26282A;color:#fff;font-family:inherit;font-size:15.5px;font-weight:700;display:flex;align-items:center;justify-content:space-between;cursor:pointer;}' +
        '.otb-icta.ctr{justify-content:center;padding:0 20px;}' +
        '.otb-icta:disabled{opacity:.55;cursor:default;}' +
        '.otb-iarr{width:28px;height:28px;border-radius:50%;background:#fff;color:#26282A;display:flex;align-items:center;justify-content:center;font-size:15px;font-weight:700;flex:none;}' +
        '.otb-ifoot{display:flex;align-items:center;justify-content:space-between;margin-top:14px;}' +
        '.otb-iback{background:none;border:0;padding:4px 0;font-family:inherit;font-size:13px;font-weight:600;color:#847F77;cursor:pointer;}' +
        '.otb-ihint{font-size:12px;color:#9A958D;}' +
        '.otb-ihint-c{text-align:center;font-size:12px;color:#9A958D;margin-top:12px;}' +
        '.otb-idone-box{background:#F7F5F2;border:1px solid #EAE4DB;border-radius:14px;padding:14px 16px;margin:12px 0 16px;}' +
        '.otb-idone-pr{display:flex;align-items:baseline;justify-content:space-between;margin-bottom:6px;font-variant-numeric:tabular-nums;}' +
        '.otb-idone-p{font-size:17px;font-weight:800;color:#17181A;}' +
        '.otb-idone-p small{font-size:12.5px;font-weight:600;color:#7A6754;margin-right:5px;}' +
        '.otb-idone-af{font-size:12.5px;color:#8A857E;}' +
        '.otb-idone-m{font-size:13px;color:#595550;line-height:1.48;}' +
        '@media (max-width:355px){.otb-iq{font-size:18px;}.otb-itile{font-size:12.5px;}.otb-ig5 .otb-ichip{font-size:11px;}}';
      document.head.appendChild(css);
    }

    function inlineSurveyStart(e, ctx) {
      ensureInlCss();
      var m = e.modal, p = e.successPanel, S = T.sheet, x = document.getElementById('otb01-close');
      if (!sheetSaved) {
        var kids = [], disp = [], i;
        for (i = 0; i < p.children.length; i++) {
          if (p.children[i] !== sheetBox && p.children[i] !== inlBox && p.children[i] !== e.surveyBtn) {
            kids.push(p.children[i]); disp.push(p.children[i].style.display);
          }
        }
        sheetSaved = { oz: e.overlay.style.zIndex, modal: m.style.cssText, close: x.style.cssText, btn: e.surveyBtn.style.cssText,
                       next: e.surveyBtn.nextSibling, kids: kids, disp: disp };
        for (i = 0; i < kids.length; i++) kids[i].style.display = 'none';
        /* pdp_track.js 가 otb01-survey-btn.offsetParent 로 form_close_done 을 판별하므로 display:none 대신 시각 숨김 유지 */
        e.surveyBtn.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none;border:0;padding:0;';
        e.surveyBtn.setAttribute('aria-hidden', 'true');
        e.surveyBtn.tabIndex = -1;
      }
      if (sheetBox) sheetBox.style.display = 'none';
      e.overlay.style.zIndex = '2147483646';
      var isMob = window.innerWidth < 600;
      m.style.cssText += ';z-index:2147483647;padding:0;overflow-x:hidden;overflow-y:auto;box-shadow:0 -12px 40px rgba(0,0,0,.28);background:#fff;' + (isMob
        ? 'left:0;right:0;top:auto;bottom:0;width:100%;max-width:none;max-height:92vh;transform:none;border-radius:24px 24px 0 0;animation:otb01Up .38s cubic-bezier(.16,1,.3,1);'
        : 'width:420px;max-width:92vw;max-height:94vh;border-radius:20px;');
      m.scrollTop = 0;
      if (!inlBox) {
        inlBox = document.createElement('div');
        inlBox.id = 'otb01-inl-root';
        p.appendChild(inlBox);
      }
      inlBox.style.display = 'block';

      var step = 1, openedSent = false, sending = false;
      var ans = { q1_appeal: '', q3_intent: '', q2_2_hesitate: '', q10_gender: '', q9_age: '', q8_free: '' };

      function styleClose(overPhoto) {
        svgIn(x, 'M2 2l10 10M12 2L2 12');
        x.style.cssText = 'position:absolute;z-index:3;top:14px;right:14px;width:34px;height:34px;border:0;border-radius:50%;' +
          'background:' + (overPhoto ? 'rgba(255,255,255,.94)' : '#F4F1EC') + ';' +
          'box-shadow:' + (overPhoto ? '0 2px 8px rgba(0,0,0,.12)' : 'none') + ';' +
          'display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;';
      }

      function sendStep(stepNum, isDone, cb) {
        var pl = {
          kind: 'inline_survey',
          phone: ctx.phone,
          code: ctx.code,
          utm_source: ctx.utm.source,
          utm_content: ctx.utm.content,
          cta_location: ctx.ctaLocation,
          fbc: readCookie('_fbc'),
          step: stepNum,
          completed: !!isDone,
          answers: {
            q1_appeal: ans.q1_appeal,
            q3_intent: ans.q3_intent,
            q2_2_hesitate: ans.q2_2_hesitate,
            q10_gender: ans.q10_gender,
            q9_age: ans.q9_age,
            q8_free: ans.q8_free
          }
        };
        var tries = 0;
        function go() {
          tries++;
          postWithTimeout(CFG.ENDPOINT, pl, CFG.TIMEOUT_MS).then(function (r) {
            if (r.ok && r.data && r.data.ok) { if (cb) cb(true); return; }
            /* 185·208 공용 비상 접수함 한도를 쓰지 않는다 — 4xx(422·429·403)는 재시도 없이 중단, 네트워크/5xx 만 1회 재시도 */
            var is4xx = r.status >= 400 && r.status < 500;
            if (isDone && !is4xx && tries < 2) { setTimeout(go, 700); return; }
            if (cb) cb(false);
          });
        }
        go();
      }

      function mkEl(tag, cls, txt) {
        var el = document.createElement(tag);
        if (cls) el.className = cls;
        if (txt) el.textContent = txt;
        return el;
      }

      function mkProg(n) {
        var row = mkEl('div', 'otb-iprog');
        var bars = mkEl('div', 'otb-ibars');
        for (var b = 1; b <= 4; b++) bars.appendChild(mkEl('span', b <= n ? 'on' : ''));
        row.appendChild(bars);
        row.appendChild(mkEl('div', 'otb-inum', n + ' / 4'));
        return row;
      }

      function mkCompactTop() {
        var top = mkEl('div', 'otb-itop');
        var pill = mkEl('div', 'otb-ipill');
        pill.appendChild(mkEl('span', 'otb-idot', '✓'));
        pill.appendChild(document.createTextNode(T.step));
        top.appendChild(pill);
        return top;
      }

      function mkBack(prevStep, rightTxt) {
        var f = mkEl('div', 'otb-ifoot');
        var bk = mkEl('button', 'otb-iback', '← 이전'); bk.type = 'button';
        bk.onclick = function () { step = prevStep; render(); };
        f.appendChild(bk);
        if (rightTxt) f.appendChild(mkEl('div', 'otb-ihint', rightTxt));
        return f;
      }

      function render() {
        inlBox.textContent = '';
        m.scrollTop = 0;

        if (step === 1) {
          styleClose(true);
          var hero = mkEl('div', 'otb-ih');
          hero.style.backgroundImage = 'url("' + S.img + '")';
          var badge = mkEl('div', 'otb-ibadge');
          badge.appendChild(mkEl('span', 'otb-idot', '✓'));
          badge.appendChild(document.createTextNode(T.step));
          hero.appendChild(badge);
          inlBox.appendChild(hero);

          var body = mkEl('div', 'otb-ib');
          body.appendChild(mkProg(1));
          body.appendChild(mkEl('div', 'otb-iben', '4단계만 답하면 구매 링크를 1시간 먼저 보내드려요'));
          body.appendChild(mkEl('div', 'otb-iq', '가장 끌린 점 하나만 골라주세요'));
          var g = mkEl('div', 'otb-ig2');
          for (var i = 0; i < INL_Q1.length; i++) {
            (function (pair) {
              var btn = mkEl('button', 'otb-itile' + (ans.q1_appeal === pair[1] ? ' sel' : ''), pair[0]);
              btn.type = 'button';
              btn.onclick = function () {
                ans.q1_appeal = pair[1];
                if (!openedSent) {
                  openedSent = true;
                  fireGtag(EV + '_pdp_survey_open', { cta_location: ctx.ctaLocation, code: ctx.code, mode: 'inline' });
                  pushDL(EV + '_pdp_survey_open', { cta_location: ctx.ctaLocation, code: ctx.code, mode: 'inline' });
                }
                fireGtag(EV + '_pdp_survey_step1', { cta_location: ctx.ctaLocation, code: ctx.code });
                sendStep(1, false);
                step = 2; render();
              };
              g.appendChild(btn);
            })(INL_Q1[i]);
          }
          body.appendChild(g);
          body.appendChild(mkEl('div', 'otb-ihint-c', '선택하면 바로 다음 질문으로 넘어가요'));
          inlBox.appendChild(body);
          return;
        }

        if (step === 2) {
          styleClose(false);
          var body2 = mkEl('div', 'otb-ib');
          body2.appendChild(mkCompactTop());
          body2.appendChild(mkProg(2));
          body2.appendChild(mkEl('div', 'otb-iq', '출시되면 구매하실 의향이\n있으신가요?'));
          var sub2 = mkEl('div', 'otb-isub');
          sub2.appendChild(document.createTextNode('알림 신청자 ' + S.deal + ' '));
          sub2.appendChild(mkEl('b', '', S.price));
          sub2.appendChild(document.createTextNode(' · ' + S.after));
          body2.appendChild(sub2);
          var l2 = mkEl('div', 'otb-ilist');
          for (var j = 0; j < INL_Q2.length; j++) {
            (function (val) {
              var b = mkEl('button', 'otb-irow' + (ans.q3_intent === val ? ' sel' : ''));
              b.type = 'button';
              b.appendChild(mkEl('span', '', val));
              b.appendChild(mkEl('span', 'otb-ichev', '›'));
              b.onclick = function () {
                ans.q3_intent = val;
                fireGtag(EV + '_pdp_survey_step2', { cta_location: ctx.ctaLocation, code: ctx.code });
                sendStep(2, false);
                step = 3; render();
              };
              l2.appendChild(b);
            })(INL_Q2[j]);
          }
          body2.appendChild(l2);
          body2.appendChild(mkBack(1, '4단계 완료 시 1시간 먼저 구매'));
          inlBox.appendChild(body2);
          return;
        }

        if (step === 3) {
          styleClose(false);
          var body3 = mkEl('div', 'otb-ib');
          body3.appendChild(mkCompactTop());
          body3.appendChild(mkProg(3));
          body3.appendChild(mkEl('div', 'otb-iq', '구매를 망설이게 하는\n가장 큰 이유는 무엇인가요?'));
          var l3 = mkEl('div', 'otb-ilist');
          for (var k = 0; k < INL_Q3.length; k++) {
            (function (val) {
              var b = mkEl('button', 'otb-irow' + (ans.q2_2_hesitate === val ? ' sel' : ''));
              b.type = 'button';
              b.appendChild(mkEl('span', '', val));
              b.appendChild(mkEl('span', 'otb-ichev', '›'));
              b.onclick = function () {
                ans.q2_2_hesitate = val;
                fireGtag(EV + '_pdp_survey_step3', { cta_location: ctx.ctaLocation, code: ctx.code });
                sendStep(3, false);
                step = 4; render();
              };
              l3.appendChild(b);
            })(INL_Q3[k]);
          }
          body3.appendChild(l3);
          body3.appendChild(mkBack(2, '거의 다 왔어요!'));
          inlBox.appendChild(body3);
          return;
        }

        if (step === 4) {
          styleClose(false);
          var body4 = mkEl('div', 'otb-ib');
          body4.appendChild(mkCompactTop());
          body4.appendChild(mkProg(4));
          body4.appendChild(mkEl('div', 'otb-iq', '마지막이에요!\n성별과 연령대를 알려주세요'));

          body4.appendChild(mkEl('div', 'otb-ilbl', '성별'));
          var gRow = mkEl('div', 'otb-ig3');
          var gBtns = [];
          for (var gi = 0; gi < INL_GENDER.length; gi++) {
            (function (pair) {
              var ch = mkEl('button', 'otb-ichip' + (ans.q10_gender === pair[1] ? ' sel' : ''), pair[0]);
              ch.type = 'button';
              ch.onclick = function () {
                ans.q10_gender = pair[1];
                for (var z = 0; z < gBtns.length; z++) gBtns[z].className = 'otb-ichip';
                ch.className = 'otb-ichip sel';
                errEl.style.display = 'none';
              };
              gBtns.push(ch); gRow.appendChild(ch);
            })(INL_GENDER[gi]);
          }
          body4.appendChild(gRow);

          body4.appendChild(mkEl('div', 'otb-ilbl', '연령대'));
          var aRow = mkEl('div', 'otb-ig5');
          var aBtns = [];
          for (var ai = 0; ai < INL_AGE.length; ai++) {
            (function (val) {
              var ch = mkEl('button', 'otb-ichip' + (ans.q9_age === val ? ' sel' : ''), val);
              ch.type = 'button';
              ch.onclick = function () {
                ans.q9_age = val;
                for (var z = 0; z < aBtns.length; z++) aBtns[z].className = 'otb-ichip';
                ch.className = 'otb-ichip sel';
                errEl.style.display = 'none';
              };
              aBtns.push(ch); aRow.appendChild(ch);
            })(INL_AGE[ai]);
          }
          body4.appendChild(aRow);

          var fLbl = mkEl('div', 'otb-ilbl');
          fLbl.appendChild(document.createTextNode('고쳤으면 하는 점 · 궁금한 점 '));
          var optSp = mkEl('span', '', '(선택)'); optSp.style.cssText = 'font-weight:500;color:#9A958D;';
          fLbl.appendChild(optSp);
          body4.appendChild(fLbl);

          var ta = mkEl('textarea', 'otb-ita');
          ta.placeholder = '비워두셔도 바로 완료됩니다';
          ta.maxLength = 500;
          ta.value = ans.q8_free || '';
          ta.oninput = function () { ans.q8_free = ta.value; };
          body4.appendChild(ta);

          var errEl = mkEl('div', 'otb-ierr', '성별과 연령대를 선택해 주세요');
          body4.appendChild(errEl);

          var cta = mkEl('button', 'otb-icta');
          cta.type = 'button';
          cta.appendChild(mkEl('span', '', '완료하고 1시간 먼저 받기'));
          cta.appendChild(mkEl('span', 'otb-iarr', '→'));
          cta.onclick = function () {
            if (sending) return;
            if (!ans.q10_gender || !ans.q9_age) {
              errEl.textContent = '성별과 연령대를 선택해 주세요';
              errEl.style.display = 'block';
              return;
            }
            ans.q8_free = (ta.value || '').trim();
            sending = true; cta.disabled = true;
            try { ta.blur(); } catch (err) {}
            sendStep(4, true, function (ok) {
              sending = false; cta.disabled = false;
              if (!ok) {
                errEl.textContent = '잠시 연결이 원활하지 않습니다. 한 번 더 눌러 주세요.';
                errEl.style.display = 'block';
                return;
              }
              fireGtag(EV + '_pdp_survey_done', { cta_location: ctx.ctaLocation, code: ctx.code });
              pushDL(EV + '_pdp_survey_done', { cta_location: ctx.ctaLocation, code: ctx.code });
              step = 5; render();
            });
          };
          body4.appendChild(cta);
          body4.appendChild(mkBack(3, '성별·연령만 고르면 바로 완료'));
          inlBox.appendChild(body4);
          return;
        }

        // step === 5 (완료 화면)
        styleClose(true);
        var hero5 = mkEl('div', 'otb-ih done');
        hero5.style.backgroundImage = 'url("' + S.img + '")';
        var b5 = mkEl('div', 'otb-ibadge dk');
        b5.appendChild(mkEl('span', 'otb-idot', '✓'));
        b5.appendChild(document.createTextNode('1시간 먼저 구매 확정'));
        hero5.appendChild(b5);
        inlBox.appendChild(hero5);

        var body5 = mkEl('div', 'otb-ib');
        body5.style.paddingTop = '20px';
        body5.appendChild(mkEl('div', 'otb-iq', '감사합니다!\n남들보다 1시간 먼저 보내드릴게요'));
        var box5 = mkEl('div', 'otb-idone-box');
        var pr5 = mkEl('div', 'otb-idone-pr');
        var p5 = mkEl('div', 'otb-idone-p');
        p5.appendChild(mkEl('small', '', S.deal));
        p5.appendChild(document.createTextNode(S.price));
        pr5.appendChild(p5);
        pr5.appendChild(mkEl('div', 'otb-idone-af', S.after));
        box5.appendChild(pr5);
        box5.appendChild(mkEl('div', 'otb-idone-m', '1월 중 사전예약 오픈 1시간 전,\n등록하신 번호로 전용 구매 링크를 문자로 보내드려요.'));
        body5.appendChild(box5);
        var okBtn = mkEl('button', 'otb-icta ctr', '확인');
        okBtn.type = 'button';
        okBtn.onclick = function () { hideModal(); };
        body5.appendChild(okBtn);
        inlBox.appendChild(body5);
      }
      render();
    }

    function sheetLook(e) {
      if (sheetSaved) return;
      var m = e.modal, p = e.successPanel, S = T.sheet, x = document.getElementById('otb01-close');
      var kids = [], disp = [], i;
      for (i = 0; i < p.children.length; i++) if (p.children[i] !== sheetBox && p.children[i] !== e.surveyBtn) { kids.push(p.children[i]); disp.push(p.children[i].style.display); }
      sheetSaved = { oz: e.overlay.style.zIndex, modal: m.style.cssText, close: x.style.cssText, btn: e.surveyBtn.style.cssText,
                     next: e.surveyBtn.nextSibling, kids: kids, disp: disp };
      for (i = 0; i < kids.length; i++) kids[i].style.display = 'none';
      if (!document.getElementById('otb01-sheet-css')) {
        var css = document.createElement('style'); css.id = 'otb01-sheet-css';
        css.textContent = '@keyframes otb01Up{from{transform:translateY(28px);opacity:.4}to{transform:none;opacity:1}}' +
          '#otb01-hero{height:240px}#otb01-sheet-body{padding:26px 22px calc(22px + env(safe-area-inset-bottom,0px))}#otb01-sheet-t{font-size:24px}' +
          '#otb01-sheet-w{margin:10px 0 22px}#otb01-sheet-p{margin-top:20px}' +
          '@media (max-width:374px){#otb01-sheet-t{font-size:21.5px}}' +
          '@media (max-height:660px){#otb01-hero{height:206px}#otb01-sheet-body{padding-top:20px}#otb01-sheet-p{margin-top:14px}#otb01-sheet-w{margin-bottom:16px}}' +
          '@media (max-height:560px){#otb01-hero{height:140px}}@media (max-height:470px){#otb01-hero{height:64px}#otb01-sheet-ok{right:auto!important;left:14px}}' +
          '#otb01-survey-btn:focus-visible,#otb01-close:focus-visible{outline:2px solid #26282A;outline-offset:3px}' +
          '@media (prefers-reduced-motion:reduce){#otb01-modal{animation:none!important}}';
        document.head.appendChild(css);
      }
      /* 상담 버튼(z-index 최상위)이 설문 버튼을 가리지 않게 시트를 맨 위로 */
      e.overlay.style.zIndex = '2147483646';
      var phone = window.innerWidth < 600;
      m.style.cssText += ';z-index:2147483647;padding:0;overflow-x:hidden;overflow-y:auto;box-shadow:none;' + (phone
        ? 'left:0;right:0;top:auto;bottom:0;width:100%;max-width:none;max-height:92vh;transform:none;border-radius:20px 20px 0 0;animation:otb01Up .42s cubic-bezier(.16,1,.3,1);'
        : 'width:400px;max-width:92vw;max-height:94vh;border-radius:16px;');
      m.scrollTop = 0;
      svgIn(x, 'M2 2l10 10M12 2L2 12');
      x.style.cssText = 'position:absolute;z-index:2;top:12px;right:12px;width:40px;height:40px;border:0;border-radius:50%;' +
        'background:rgba(255,255,255,.88);display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;';
      var F = 'letter-spacing:-.02em;word-break:keep-all;';
      if (!sheetBox) {
        sheetBox = mk('div', 'text-align:left;');
        var hero = mk('div', 'position:relative;background:#E9E5DF center 60%/cover no-repeat;'); hero.id = 'otb01-hero';
        hero.style.backgroundImage = 'url("' + S.img + '")';
        var ok = svgIn(mk('span', 'position:absolute;right:14px;bottom:14px;display:inline-flex;align-items:center;gap:6px;height:28px;' +
          'padding:0 11px 0 9px;border-radius:14px;background:rgba(255,255,255,.88);font-size:12.5px;font-weight:600;color:#26282A;' + F), 'M2.5 7.5l3 3 6-7');
        ok.id = 'otb01-sheet-ok'; ok.appendChild(document.createTextNode(T.step)); hero.appendChild(ok);
        var body = mk('div', ''); body.id = 'otb01-sheet-body';
        var t = T.sTitle.split('\n'), h = mk('div', 'line-height:1.36;color:#17181A;' + F); h.id = 'otb01-sheet-t';
        h.appendChild(mk('div', 'font-weight:300;', t[0])); h.appendChild(mk('div', 'font-weight:700;', t[1]));
        var pr = mk('div', 'display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:2px 10px;padding-top:14px;' +
          'border-top:1px solid #E3E4E6;font-variant-numeric:tabular-nums;' + F); pr.id = 'otb01-sheet-p';
        var l = mk('span', 'font-size:14px;color:#17181A;', S.deal + ' ');
        l.appendChild(mk('b', 'font-size:20px;font-weight:700;margin-left:4px;', S.price));
        pr.appendChild(l); pr.appendChild(mk('span', 'font-size:13.5px;color:#6A6D72;', S.after));
        var w = mk('div', 'font-size:14px;line-height:1.55;color:#4A4D52;' + F, T.sCond); w.id = 'otb01-sheet-w';
        var slot = mk('div', ''); slot.id = 'otb01-btn-slot';
        body.appendChild(h); body.appendChild(pr); body.appendChild(w); body.appendChild(slot);
        body.appendChild(mk('div', 'font-size:12.5px;line-height:1.5;color:#6A6D72;margin:14px 0 0;text-align:center;' + F, T.sNote));
        sheetBox.appendChild(hero); sheetBox.appendChild(body); p.appendChild(sheetBox);
      }
      sheetBox.style.display = 'block';
      var bt = e.surveyBtn; bt.textContent = '';
      bt.style.cssText = 'width:100%;min-height:58px;padding:8px 14px 8px 20px;display:flex;align-items:center;justify-content:space-between;gap:10px;' +
        'border:0;border-radius:12px;background:#26282A;color:#fff;font-family:inherit;font-size:16.5px;font-weight:600;text-align:left;cursor:pointer;' + F;
      bt.appendChild(mk('span', '', T.sBtn));
      bt.appendChild(svgIn(mk('span', 'width:30px;height:30px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;flex:none;'), 'M2 7h10M8 3l4 4-4 4'));
      document.getElementById('otb01-btn-slot').appendChild(bt);
    }

    var inFlight = false;   // 엔터 연타·버튼 연타로 같은 신청이 두 번 나가지 않게(코덱스 지적 2026-09-23)
    function submitSignup(ctaLocation) {
      if (inFlight) return;
      var e = buildModal();
      var rawPhone = cleanPhone(e.phoneInput.value);
      if (!/^010\d{8}$/.test(rawPhone)) {
        showError('010으로 시작하는 휴대폰 번호 11자리를 입력해 주세요');
        return;
      }
      if (!e.consentCheck.checked) {
        showError('개인정보 수집·이용에 동의해 주세요');
        return;
      }
      clearError();
      inFlight = true;
      e.submitBtn.disabled = true;
      e.submitBtn.style.opacity = '.6';

      var utm = getUtm();
      var code = makeCode(utm.source, utm.content, ctaLocation);
      var payload = {
        phone: rawPhone,
        consent: true,
        code: code,
        utm_source: utm.source,
        utm_content: utm.content,
        cta_location: ctaLocation,
        scroll_at_open: scrollAtOpen,
        scroll_at_submit: scrollPct(),
        scroll_max: scrollMax,
        ua: navigator.userAgent || '',
        fbc: readCookie('_fbc'),
        fbp: readCookie('_fbp'),
      };
      if (P.WEIGHT_CHECK && selectedWeight) {
        payload.selected_weight = selectedWeight.key;
      }

      /* 서버가 못 받으면 설문으로 «그냥 보내지 않는다». 1단계(연락처) 기록이 없으면 광고 신호도,
         판정 분모도 같이 사라진다 — 조용히 잃는 것이 가장 나쁘다(코덱스 지적 2026-09-03).
         한 번은 자동으로 다시 보내고, 그래도 안 되면 «다시 시도» 안내 + 설문 링크를 보조로 둔다. */
      var attempt = 0;
      function send() {
      attempt++;
      postWithTimeout(CFG.ENDPOINT, payload, CFG.TIMEOUT_MS).then(function (result) {
        if (!(result.ok && result.data && result.data.ok) && attempt < 2) {
          setTimeout(send, 800); return;
        }
        /* 재시도까지 끝나고도 서버가 못 받았으면 비상 접수함으로(폴백 켠 상품만). 보내는 동안 버튼은 잠근 채. */
        if (!(result.ok && result.data && result.data.ok) && CFG.FALLBACK && needFallback(result)) {
          sendFallback(payload).then(function (sent) { finish(result, sent); });
          return;
        }
        finish(result, false);
      });
      }
      function finish(result, viaFallback) {
        inFlight = false;
        e.submitBtn.disabled = false;
        e.submitBtn.style.opacity = '1';

        /* 번호 칸 이름은 실패 응답에도 실려 온다 — 보조 설문 링크에도 번호가 채워지게 먼저 받아 둔다 */
        if (result.data && result.data.phone_entry && /^entry\.\d+$/.test(String(result.data.phone_entry))) {
          serverPhoneEntry = String(result.data.phone_entry);
        }
        if ((result.ok && result.data && result.data.ok) || viaFallback) {
          /* 폴백으로 받았으면 서버 응답이 없을 수 있다 — 설문 주소는 FALLBACK 의 칸 이름으로 확인 코드·번호를 채워 만든다 */
          var surveyUrl = withPhone((result.data && result.data.survey_url) ||
            buildSurveyUrl(code, rawPhone, viaFallback ? CFG.FALLBACK : null), rawPhone);
          /* ⛔ 「N번째로 신청되셨습니다」는 화면에 띄우지 않는다 —
             «순번 예약을 한 것»으로 오해한다(대표 지시 2026-09-03).
             서버 응답의 seq 는 그대로 받고 장부에도 남으니 집계는 영향 없다. */
          fireFbLead(ctaLocation, code);
          var gtagParams = {
            utm_source: utm.source, utm_content: utm.content, cta_location: ctaLocation, code: code
          };
          var dlParams = {
            utm_source: utm.source, utm_content: utm.content, cta_location: ctaLocation, code: code,
            dup: false   /* 서버가 더는 알려주지 않는다(번호 조회 통로 차단) */
          };
          if (P.WEIGHT_CHECK && selectedWeight) {
            gtagParams.selected_weight = selectedWeight.key;
            dlParams.selected_weight = selectedWeight.key;
          }
          if (viaFallback) { gtagParams.fallback = true; dlParams.fallback = true; }
          fireGtag(EV + '_pdp_signup_submit', gtagParams);
          pushDL(EV + '_pdp_signup_submit', dlParams);
          if (viaFallback) {
            fireGtag(EV + '_pdp_signup_fallback', {
              reason: result.reason || ('http_' + (result.status || '')) + ((result.data && result.data.error) ? '_' + String(result.data.error).slice(0, 30) : ''),
              cta_location: ctaLocation, code: code
            });
          }
          e.formPanel.style.display = 'none';
          e.successPanel.style.display = 'block';
          e.surveyBtn.onclick = function () {
            fireGtag(EV + '_pdp_survey_open', { cta_location: ctaLocation, code: code });
            pushDL(EV + '_pdp_survey_open', { cta_location: ctaLocation, code: code });
            /* 인스타·페북 앱 안 브라우저는 새 창을 자주 막는다. 막히면 예외가 아니라
               null 이 돌아와 catch 에 안 걸리고 «눌러도 아무 일이 없는» 상태가 된다.
               설문 응답이 구조적으로 0 이 되므로 같은 창 이동으로 되받는다. (2026-09-02) */
            var w = null;
            try { w = window.open(surveyUrl, '_blank'); } catch (err) { w = null; }
            if (!w) { location.href = surveyUrl; }
          };
          if (T.inlineSurvey && T.sheet) {
            try {
              e.phoneInput.blur();
              inlineSurveyStart(e, { phone: rawPhone, code: code, utm: utm, ctaLocation: ctaLocation });
              return;
            } catch (err) { sheetOff(e); }
          }
          if (T.sheet) { try { e.phoneInput.blur(); sheetLook(e); } catch (err) { sheetOff(e); } }   // blur = 휴대폰 키보드를 내려 버튼을 가리지 않게
        } else {
          /* 이 링크에는 번호를 싣지 않는다(176·185·208 전부) — 링크 주소가 클릭 추적(GA4·메타·틱톡)으로 그대로 나간다(대표 2026-12-23). 번호는 설문에서 직접 적는다. */
          var linkPhone = '';
          var fallbackUrl = withPhone(
            (result.data && result.data.survey_url) || buildSurveyUrl(code, linkPhone), linkPhone);
          fireGtag(EV + '_pdp_signup_fail', { reason: result.reason || 'unknown', cta_location: ctaLocation });
          pushDL(EV + '_pdp_signup_fail', {
            reason: result.reason || 'unknown', utm_source: utm.source,
            utm_content: utm.content, cta_location: ctaLocation, code: code
          });
          showError(T.retry);
          /* 보조 통로 — 서버가 오래 죽어 있어도 고객 손에 설문은 쥐여준다(전화번호는 설문에도 들어간다) */
          try {
            var alt = document.getElementById('otb01-alt-survey');
            if (!alt) {
              alt = document.createElement('a'); alt.id = 'otb01-alt-survey';
              alt.textContent = '계속 안 되면 설문으로 바로 가기';
              alt.style.cssText = 'display:block;text-align:center;font-size:12px;color:#5b5f68;' +
                'text-decoration:underline;margin-top:10px;';
              e.formPanel.appendChild(alt);
            }
            alt.href = fallbackUrl; alt.target = '_blank'; alt.rel = 'noopener';
          } catch (err) {}
        }
      }
      send();
    }

    // ─── CTA 바인딩 (이벤트 위임 — 늦게 삽입되는 sticky CTA 도 잡음) ───
    document.addEventListener('click', function (e) {
      if (P.WEIGHT_CHECK && e.target && e.target.closest) {
        var wBtn = e.target.closest('[data-okb-w]');
        if (wBtn) {
          e.preventDefault();
          selectWeightCard(wBtn);
          return;
        }
      }
      var cta = e.target && e.target.closest ? e.target.closest('a[data-otb-cta]') : null;
      if (!cta) return;
      e.preventDefault();
      var loc = cta.getAttribute('data-otb-cta') || 'top';
      if (P.WEIGHT_CHECK) {
        var wc = document.getElementById('okb208-weight-check');
        if (wc) {
          if (loc === '36-2') {
            if (!selectedWeight) {
              focusWeightSection(wc, true);
              return;
            }
            showModal(loc);
            return;
          }
          if (!selectedWeight || !isWeightSectionVisible(wc)) {
            fireGtag(EV + '_pdp_cta_scroll_to_weight', { from: loc });
            focusWeightSection(wc, false);
            return;
          }
        }
      }
      showModal(loc);
    }, true);

    document.addEventListener('click', function (e) {
      if (!els) return;
      if (e.target === els.submitBtn) submitSignup(els.modal.getAttribute('data-cta-location') || 'top');
    });

    // Enter 키 제출 (전화번호 입력창)
    document.addEventListener('keydown', function (e) {
      if (!els || !els.modal || els.modal.style.display === 'none') return;
      if (e.key === 'Enter' && document.activeElement === els.phoneInput) {
        e.preventDefault();
        submitSignup(els.modal.getAttribute('data-cta-location') || 'top');
      }
    });
  } catch (e) {
    try { console.error('[otb01_signup_form]', e); } catch (e2) {}
  }
})();

/* otb01_pdp.js — 테이블바이크 오브제(OTB01) 사전예약 반응테스트 랜딩 보정.
 * 대상: PRODUCTS 에 적힌 상품만(176 테이블바이크 · 185 오브제 위스트벨). 다른 상품에선 즉시 종료.
 * 하는 일 4가지
 *   ① 구매 맥락 UI 가림 — 이 페이지는 판매가 아니라 «순번 신청»을 받는다.
 *      selling=F 라 서버가 구매/장바구니는 이미 displaynone 으로 내려보내고,
 *      남는 SOLD OUT·가격·Total·무료배송 게이지·옵션칸만 CSS 로 덮는다.
 *   ② 하단 고정 CTA 바(PC·모바일 공통) 주입.
 *   ③ CTA 클릭 시 신청 링크에 «확인 코드»(유입경로+버튼위치+시각)를 붙여 준다.
 *      → 응답 한 줄마다 어느 광고·어느 버튼에서 왔는지가 남는다.
 *   ④ 모바일 자동 변환된 움직이는 이미지가 원본보다 2배 무거워, 원본으로 되돌린다.
 *   ⑤ 스킨 «사전예약» 모듈 가림 — 값이 비어 「개」「%」만 뜨고 버튼은 로그인 벽에 막혀 안 눌린다.
 *      스킨 하단 고정바까지 같이 가려 바를 1개(우리 것)로 만든다.
 *   ⑥ PC 상단 재구성 — 대표이미지가 상세 1번째 이미지와 같은 파일이라 같은 장면이 두 번 나온다.
 *      대표컷·썸네일 줄을 PC에서만 접어 제목 다음에 상세가 바로 오게 한다(모바일은 갤러리라 유지).
 *   ⑦ 스킨의 `#prdDetail .cont > *{display:none}` 때문에 모바일 detail2 에서 상세가
 *      통째로 안 보이던 것을 상품 176 한정으로 되살린다.
 *   ⑧ PC 상단 정보 블록·신청 버튼 — 상품 설정에 pcTop 이 있는 상품만(185). 없는 상품은 즉시 반환.
 * 금지(스킨 충돌): 우리 요소 class/id 에 buy_btn·cart_btn·option·ec-base-layer 금지,
 *   DOM 노드 remove() 금지(스킨 타이머가 null 가드 없이 참조 → 오류 폭주). 숨김은 display:none 만.
 * 롤백 = 이 ScriptTag DELETE 한 줄.
 */
(function () {
  /* 상품별 설정. 2026-09-23: OKB01 오브제 위스트벨(185) 사전알림 랜딩을 «새 스크립트태그 없이» 이 파일로 같이 받는다
     (카페24 스킨·스크립트태그 신규 금지 — 개발사 요청 2026-09-11). 본문 래퍼 id(#otb01-d)·버튼 표식(data-otb-cta)은
     두 상품 공용 계약이다. 설문 entry 는 폼을 다시 세울 때마다 바뀌어 OKB01 은 codeEntry 를 박지 않는다(null)
     — 확인코드·번호 프리필은 신청 서버가 config 에서 읽어 돌려준다(otb01_signup_form.js). */
  var objetTheme = { bar: '#0F1822', title: '#FFFFFF', sub: '#AAB2BC', btn: '#FFFFFF', btnFg: '#0F1822', pcBtn: '#0F1822' };
  var PRODUCTS = {
    '176': {
      key: 'otb01',
      form: 'https://docs.google.com/forms/d/e/1FAIpQLSc9UPRzbGt6gG8_wTQqXB75LZMai0jsncnYMw-wKjv13oUtJw/viewform',
      codeEntry: 'entry.2069746961',
      label: '알림 신청',
      barTitle: '오브제 테이블바이크',
      /* [자비스 추가 2026-12-28] 가격 카드(6-1 아래) 도달 전엔 전용 링크, 도달 시 469,000원 전환 (가설-테스트) */
      barSub: '알림 신청자 전용 구매링크 · 선착순 200대',
      barSubAfter: '알림 신청자 200대 한정 469,000원',
      priceAnchor: 'otb176-price-anchor',
      sessionKey: 'otb01_utm',
      showAfter: 0,            // 0 = 첫 화면부터 바로 노출(대표 지시 2026-09-02 — 한참 내려야 나오던 것)
      hideGallery: true,
      gifFix: { '_1788345209.gif': '/web/upload/NNEditor/20260902/695b19f34ce4fe3a351a9a2bbc9fa6bc.gif',
                '_1788345210.gif': '/web/upload/NNEditor/20260902/fd2623b4cff392b561e76d61080733f9.gif' }
    },
    '185': {
      key: 'okb01',
      form: 'https://docs.google.com/forms/d/e/1FAIpQLSeBFESArpU4Bhd1E3B7rKedZX9UCj6KIBJ0qOCO-MKB_mA5zg/viewform',
      codeEntry: null,
      label: '사전알림 신청',
      barTitle: '오브제 리스트벨',
      barSub: '신청자 전용 구매 링크를 문자로 드려요',   // 가격은 싣지 않는다(대표 결정 2026-09-23)
      sessionKey: 'okb01_utm',
      showAfter: 0,
      theme: objetTheme,
      kakaoAdd: 'https://pf.kakao.com/_xoxjTxlxj/friend',   // 설문 감사 화면의 «카카오톡 채널 추가» 추적 링크(?okb_go=kakao)가 보내는 곳(대표 12/2)
      barAlways: true,         // 대표 지시 2026-09-23 「스티키 CTA 맨위 중간 아래 다」 — 하단 신청 버튼이 보여도 고정바를 숨기지 않는다
      hideGallery: false,      // 대표 지시: 썸네일(대표+추가 12장)을 보여준다 — OTB01 처럼 접지 않는다
      gifFix: {},
      /* PC 상단 정보 블록(2026-09-23 대표 지시 「상단에도 사전등록」·「컴팩트하게」).
         PC 는 갤러리를 켜 둬서 오른쪽이 제목 세 줄 뒤로 텅 비고, 본문 첫 버튼은 1,900px 아래에 있었다.
         오른쪽 칸(.infoArea)의 한 줄 설명 아래에 핵심 세 줄 · 강조 한 줄 · 신청 버튼을 넣는다.
         버튼 위치 이름은 모바일 첫 화면 버튼과 같은 'top' (GA4 okb01_pdp_cta_top 로 같이 센다).
         갤러리 크기·세로 중앙 정렬 CSS 는 상품 본문(description) 안에 있다 — 여기 없음.
         이 키가 없는 상품(176)은 pcTop() 이 첫 줄에서 돌아간다. */
      /* 상세 본문 맨 위 신청 인원 카드(대표 2026-12-24 «1번»). 인원은 신청 서버가 준 값만 쓴다.
         price = 신청자 전용가(상품 206, 12lbs) — 전용가가 바뀌거나 판매를 열면 여기도 고치거나 countCard 를 지운다. */
      countCard: { url: 'https://fitable-dashboard.ngrok.app/api/okb01/signup', price: '47,200' },
      pcTop: {
        lines: ['12 · 18 · 24 lb 세 가지 무게', '무광 연회색 PVC 코팅', '손잡이를 잡거나 팔에 끼우는 두 가지 그립'],
        note: '신청자 전용 구매 링크를 문자로 드려요'
      }
    }
  };
  PRODUCTS['208'] = PRODUCTS['185'];   // 2026-12-23 리스트벨 순서 변경 테스트 페이지(185와 동일 CTA/고정바)
  /* 185 공개 판매판(대표 2026-12-25, 12/29 10시에 이 판으로 바꿈): 185 는 구매 버튼을 숨기지 않고 신청 바·인원 카드도 안 띄운다.
     설문 감사 화면의 «카카오톡 채널 추가» 이동(?okb_go=kakao)만 남긴다. 208(시험)은 옛 신청 화면 그대로. */
  PRODUCTS['185'] = { key: 'okb01', kakaoAdd: PRODUCTS['208'].kakaoAdd, redirectOnly: true };
  var HIDE = [
    '.xans-product-detail .infoArea > .xans-product-action:not(.wish_btn)',
    '.ec-base-button.gColumn', 'a.buy_btn', 'a.cart_btn', 'span.sold', '.sns_pay',
    '#NaverChk_Button', '#appPaymentButtonBox', '.fit-order-dock', '.fit-order-summary',
    '.fit-order-close', '.xans-product-detail .xans-product-detaildesign', '#btn_restock',
    '#totalProducts', '#totalPrice', '.free_delivery', '.price-wr', '.detail_custom_event',
    '.now_buy', '.xans-product-detail .infoArea > .xans-product-action.wish_btn',
    '.xans-product-detail .xans-product-option.option_wrap', '.menu_tab',
    // 스킨이 상세 위에 붙이는 「상세페이지」 머리말만 콕 집어 숨긴다.
    // ⛔ '.prd-detail h2' 처럼 넓게 잡으면 «우리 본문의 큰 제목»까지 전부 사라진다(2026-09-03 사고).
    '#prdDetail > .title', '.xans-product-detail > .prd-detail > .title', '.detail_title',
    /* 스킨 «사전예약» 모듈 — 값이 비어 「개」「%」만 덩그러니 뜨고(한정수량·할인율 미입력),
       버튼은 「로그인해야 한다」만 띄우고 로그인 페이지로 넘어가지도 않는다. 우리 CTA 와 역할도 겹친다.
       카운터(0명 알림 신청)까지 같이 가린다 — 이 버튼을 없앤 이상 영원히 0이라 정보가 아니라 결함이다. */
    '.xans-product-detail .booking_info',
    '.xans-product-detail .booking_btn',
    /* 같은 «값이 안 채워진 사전예약 모듈» 무리. 제목만 있고 내용이 통째로 비어 있다.
       .count_time = 「사전예약 마감까지」 + 빈 date_info·num_wrap (사전예약 기간 미설정)
       .add_info   = 글자 없는 빈 줄
       ⚠️ 나중에 관리자에서 «사전예약 기간»을 실제로 넣으면 카운트다운이 동작하게 되는데
          이 줄이 그것까지 가린다 — 그때는 .count_time 만 빼면 된다. */
    '.xans-product-detail > .count_time',
    '.xans-product-detail > .add_info',
    /* ③ 스킨 하단 고정바(PC z-index:9999 / 모바일 detail2 z-index:2147483000).
       우리 #otb01-bar 와 겹쳐 바가 2개로 보인다. 직계 자식으로 좁혀 다른 .item_info 오용을 피한다. */
    '.xans-product-detail > .item_info'
  ];

  /* ② 상품 갤러리(대표이미지 + 추가이미지) — PC·모바일 «둘 다» 접는다.
     대표이미지는 상세 1번째 이미지와 파일이 같고(md5 c9592e36…, 2026-09-02 실측), 원본 860px 을
     늘려 그려 흐리다. 추가이미지도 상세 본문에 이미 다 들어 있는 구간이라 같은 그림을 두 번 보여준다.

     2026-09-03: 처음엔 «모바일에선 실제 갤러리라 가리면 화면이 빈다»고 보고 PC 에서만 접었는데,
     실측해 보니 모바일도 상세가 바로 시작될 뿐 비지 않는다(우리 상세 첫 구간이 히어로 사진).
     detail.html(스와이프)·detail2.html(격자) 두 템플릿에서 각각 확인하고 모바일까지 확장했다.
     · detail2 는 스와이프 초기화가 실패해 «작은 대표컷 + 가로 3장 격자»로 남는다 — 더 지저분하다.
     ⚠️ 뷰포트 미디어쿼리로 가르지 말 것 — PC/모바일이 «호스트»로 갈리는 사이트다.
     ⚠️ 선택자는 반드시 `.xans-product-detail` 안으로 한정 — 목록·추천 영역에 같은 클래스가 쓰인다. */
  var HIDE_GALLERY = [
    '.xans-product-detail .xans-product-image',
    '.xans-product-detail .detailArea .xans-product-image',
    '.xans-product-detail .xans-product-addimage',
    '.xans-product-detail > .xans-product-addimage.listImg'
  ];

  function pno() {
    var m = location.search.match(/[?&]product_no=(\d+)/) ||
            location.pathname.match(/\/product\/[^\/]+\/(\d+)(?:\/|$)/);
    return m ? m[1] : '';
  }
  var CFG = PRODUCTS[pno()];
  function T(k, d) { return (CFG && CFG.theme && CFG.theme[k]) || d; }   // 상품별 색(없으면 예전 색)
  /* [자비스 추가 2026-12-29] detail2(사전알림용 틀)에는 구매 버튼이 없다. 알림 신청 중으로 등록된 상품만 남기고
     나머지(판매 상품 전부)는 구매 화면(detail)으로 보낸다. 상품마다 따로 넣지 않아도 되게 기본값으로 둔다(대표 12/29 «원천을 막아»). */
  if (!CFG && pno() && /^\/product\/detail2\.html$/.test(location.pathname)) {
    location.replace('/product/detail.html' + location.search + location.hash);
    return;
  }
  if (!CFG) return;
  /* 추적 링크: …detail.html?product_no=185&okb_go=kakao&utm_… 로 들어오면 GA4 에 «채널 추가 누름» 한 줄을 남기고
     카카오톡 채널 추가 화면으로 보낸다(구글 설문 감사 화면에는 추적 코드를 못 심어서 우리 몰을 한 번 거친다).
     GA4 가 늦게 뜨면 최대 2.5초만 기다리고 무조건 보낸다 — 손님을 붙잡아 두지 않는다. */
  try {
    if (CFG.kakaoAdd && /[?&]okb_go=kakao(&|$)/.test(location.search)) {
      var kDone = false, kGo = function () { if (kDone) return; kDone = true; location.replace(CFG.kakaoAdd); };
      var kTry = 0, kTick = setInterval(function () {
        kTry++;
        if (typeof window.gtag === 'function') {
          clearInterval(kTick);
          try { window.gtag('event', CFG.key + '_kakao_add_click', { link_from: 'survey_thanks', event_callback: kGo }); } catch (e) {}
          setTimeout(kGo, 800);
        } else if (kTry >= 20) { clearInterval(kTick); kGo(); }
      }, 100);
      setTimeout(kGo, 2500);
      return;
    }
  } catch (e) {}
  /* [자비스 추가 2026-12-29] 메뉴 «사전예약 알림신청»(분류 167)은 상품을 사전알림용 틀(detail2)로 연다. 그 틀에는 구매 버튼이 없어
     판매 중인 185 는 구매 화면(detail)으로 보낸다. 주소 뒤 꼬리표(utm 등)는 그대로 둔다. */
  if (CFG.redirectOnly && /^\/product\/detail2\.html$/.test(location.pathname)) {
    location.replace('/product/detail.html' + location.search + location.hash);
    return;
  }
  if (CFG.redirectOnly) return;   // 185 판매판: 여기서 끝(구매 버튼 가림·신청 바·인원 카드 없음)
  if (window.__otb01pdp) return; window.__otb01pdp = 1;
  /* 핵심 루틴이 죽으면 «조용히» 죽지 않게 — 광고 켜 놓고 구매버튼이 보이는 걸 모르면 안 된다 */
  function warn(where, e) { try { console.warn('[otb01_pdp] ' + where + ' 실패:', e && e.message ? e.message : e); } catch (x) {} }

  /* ① 가림 — 리페인트 전에 먹도록 즉시 삽입 */
  try {
    var st = document.createElement('style');
    st.id = 'otb01-hide';
    st.textContent = HIDE.join(',') + '{display:none!important;}' +
      (CFG.hideGallery ? HIDE_GALLERY.join(',') + '{display:none!important;}' : '') +
      /* ④ 상세가 통째로 안 보이던 것 되살리기 — 스킨 «모바일» 스타일시트에
         `#prdDetail .cont > * {display:none}` 규칙이 있어서, 상세 HTML 을 <div id="otb01-pdp">
         하나로 감싼 우리 본문이 「.cont 의 직계 자식」으로 그대로 걸린다(모바일 detail2 에서만 발동).
         스킨 전역 CSS 는 손대지 않는다 — 이 스크립트는 상품 176 에서만 도니 영향 범위가 176 뿐이다.
         id 와 div 를 같이 적어 상세 래퍼 id 가 바뀌어도 조용히 다시 깨지지 않게 한다. */
      /* ⛔ 예전엔 `.cont > div` 를 통째로 되살렸다 — 스킨이 그 안에 무엇을 넣든 같이 살아났다.
         우리 본문만 콕 집어 되살리고, :has() 한 줄로 «나중에 감싸는» 경우까지 대비한다.
         :has() 를 못 쓰는 브라우저에선 그 줄만 무효가 된다(다른 줄은 그대로 산다). */
      '#prdDetail .cont > *{display:none!important;}' +
      '#prdDetail .cont > #otb01-d{display:block!important;}' +
      '#prdDetail .cont > *:has(#otb01-d){display:block!important;}' +
      /* 글자가 «가상요소»로 그려지는 경우 — JS 로는 못 지운다. CSS 로만 끌 수 있다. */
      '#prdDetail::before,#prdDetail::after,' +
      '#prdDetail .cont::before,#prdDetail .cont::after{content:none!important;}' +
      'body{-webkit-text-size-adjust:100%;}' +
      '#otb01-bar{position:fixed;left:0;right:0;bottom:0;z-index:1200;background:' + T('bar', '#161310') + ';' +
      'display:none;align-items:center;justify-content:space-between;gap:16px;' +
      'padding:11px 76px 11px 16px;padding-bottom:calc(12px + env(safe-area-inset-bottom));' +
      "font-family:'SUIT','Noto Sans KR','Apple SD Gothic Neo',sans-serif;" +
      'box-shadow:0 -6px 24px rgba(0,0,0,.28);}' +
      '#otb01-bar .otb01-l{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:2px;}' +
      '#otb01-bar .otb01-t{font-size:13px;font-weight:700;color:' + T('title', '#f0ece6') + ';white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:-.01em;}' +
      '#otb01-bar .otb01-s{font-size:11.5px;color:' + T('sub', '#b3aa9f') + ';white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
      'body.otb01-bar-on #otb01-d{padding-bottom:96px;}' +
      '#otb01-d{text-align:left!important;}' +
      '#otb01-d .ctr,#otb01-d .ctr *{text-align:center!important;}' +
      '#otb01-d h2,#otb01-d h3,#otb01-d p,#otb01-d .eb{display:block!important;visibility:visible!important;}' +
      '#otb01-bar .otb01-b{flex:0 0 auto;background:' + T('btn', '#A89887') + ';color:' + T('btnFg', '#fff') + ';border-radius:8px;' +
      'padding:14px 26px;font-size:15px;font-weight:700;text-decoration:none;white-space:nowrap;}' +
      // 모바일 오른쪽 76px 는 비워둔다 — 채널톡 상담 버튼이 그 자리에 떠서 CTA 「…받기」를 가린다(2026-09-02 실측)
      '@media (max-width:520px){#otb01-bar{padding:10px 76px 10px 14px;padding-bottom:calc(10px + env(safe-area-inset-bottom));gap:10px;}' +
      '#otb01-bar .otb01-l{font-size:11.5px;}#otb01-bar .otb01-b{padding:13px 18px;font-size:14px;}}' +
      (CFG.key === 'otb01' ? '@media (max-width:375px){#otb01-bar .otb01-b{padding-inline:10px;}}@media (max-width:350px){#otb01-bar{padding-left:8px;gap:5px;}#otb01-bar .otb01-s{font-size:11px;letter-spacing:-.035em;}}' : '') +
      /* [자비스 추가 2026-12-28] PC(>=768px) 860px 중앙 플로팅 도크 스티키 바 */
      '@media (min-width:768px){' +
      '#otb01-bar{left:50%;right:auto;bottom:20px;transform:translateX(-50%);width:calc(100% - 48px);max-width:860px;box-sizing:border-box;' +
      'border-radius:14px;padding:16px 24px;gap:24px;border:1px solid rgba(255,255,255,0.12);box-shadow:0 12px 36px rgba(0,0,0,0.34);}' +
      '#otb01-bar .otb01-l{gap:4px;}' +
      '#otb01-bar .otb01-t{font-size:17px;letter-spacing:-.02em;}' +
      '#otb01-bar .otb01-s{font-size:14px;}' +
      '#otb01-bar .otb01-b{min-width:210px;padding:15px 36px;font-size:16px;text-align:center;border-radius:10px;transition:filter .15s ease,transform .15s ease;}' +
      '#otb01-bar .otb01-b:hover{filter:brightness(1.07);transform:translateY(-1px);}' +
      'body.otb01-bar-on #otb01-d{padding-bottom:120px;}}' +
      (CFG.pcTop ?
        '#okb01-pctop{margin:0;padding:20px 0 0;border-top:1px solid #E6E0D9;text-align:left;}' +
        '#okb01-pctop .okb01-pt-l{margin:0 0 18px;font-size:13.5px;line-height:1.9;color:#6D615A;letter-spacing:-.01em;word-break:keep-all;}' +
        '#okb01-pctop .okb01-pt-n{margin:0 0 16px;padding:11px 14px;background:#F4EFE8;border-radius:6px;' +
        'font-size:14px;font-weight:600;line-height:1.5;color:#3A322B;word-break:keep-all;}' +
        '#okb01-pctop .okb01-pt-b{display:block;box-sizing:border-box;width:100%;padding:17px 0;border-radius:6px;' +
        'background:' + T('pcBtn', '#262626') + ';color:#fff!important;font-size:16px;font-weight:700;line-height:1.3;text-align:center;text-decoration:none!important;}' +
        '#okb01-pctop .okb01-pt-b:hover{background:#000;}' : '');
    (document.head || document.documentElement).appendChild(st);
  } catch (e) { warn('가림 CSS 주입', e); }

  /* 「상세페이지」 머리말 제거 — «무엇으로 그려졌든»(글자·그림·alt·가상요소) 자리로 자른다.
     세 번 실패한 이유: 전부 «상세페이지»라는 글자를 찾아 숨기려 했는데, 자동조종으로 여섯 번
     열어 본 DOM 에는 그 글자가 아예 없었다(대표 화면에만 있다). 글자를 못 믿으니 위치로 간다.
     ⛔ 우리 본문(#otb01-d)과 그 조상은 절대 건드리지 않는다. 본문을 못 찾으면 즉시 종료한다
        — 앞서 넓은 CSS 로 본문 제목 13개를 통째로 지운 사고가 있었다. 실패하면 «아무것도 안 함». */
  function sealDetail() {
    try {
      var anchor = document.getElementById('otb01-d');
      if (!anchor) return;
      var scope = document.getElementById('prdDetail');
      if (!scope || !scope.contains(anchor)) return;

      /* 조상 사슬이 스킨 규칙에 눌려 있으면 되살린다. none 일 때만 손대서
         원래 flex 인 컨테이너를 block 으로 부수지 않는다. */
      var a = anchor.parentNode;
      while (a && a.nodeType === 1 && a !== document.documentElement) {
        if (getComputedStyle(a).display === 'none') a.style.setProperty('display', 'block', 'important');
        if (a === scope) break;
        a = a.parentNode;
      }

      var all = scope.querySelectorAll('*');
      for (var i = 0; i < all.length; i++) {
        var el = all[i];
        if (el === anchor || anchor.contains(el) || el.contains(anchor)) continue;
        var tn = el.tagName;
        if (tn === 'STYLE' || tn === 'SCRIPT' || tn === 'LINK') continue;
        if (el.__otbSealed) continue;
        el.__otbSealed = 1;
        el.style.setProperty('display', 'none', 'important');
      }
    } catch (e) { warn('sealDetail', e); }
  }

  /* 머리말이 #prdDetail «바깥 바로 위»에 있을 경우의 보조 스윕.
     글자·이미지 alt·가상요소를 한 함수로 읽고, «공백 제거를 먼저» 한다
     (앞 판에서 들여쓰기 공백 때문에 길이 가드에 걸려 통째로 건너뛰었다). */
  var HEAD_WORDS = ['상세페이지', '상품상세페이지', '상세정보', '상품상세정보'];
  function norm(x) { return String(x || '').replace(/[\s\u00a0]+/g, ''); }
  function labelOf(el) {
    var t = norm(el.textContent).slice(0, 40);
    if (!t) { var im = el.querySelector('img[alt]'); if (im) t = norm(im.getAttribute('alt')); }
    if (!t) {
      try {
        var b = getComputedStyle(el, '::before').content, c = getComputedStyle(el, '::after').content;
        t = norm(((b && b !== 'none') ? b : '') + ((c && c !== 'none') ? c : '')).replace(/^["']|["']$/g, '');
      } catch (e) {}
    }
    return t;
  }
  function sweepAbove() {
    try {
      var pd = document.getElementById('prdDetail'); if (!pd) return;
      var anchor = document.getElementById('otb01-d');
      var el = pd.previousElementSibling, hops = 0;
      while (el && hops++ < 6) {
        var r = el.getBoundingClientRect();
        if (r.height > 0 && r.height < 120 && HEAD_WORDS.indexOf(labelOf(el)) >= 0 &&
            !(anchor && el.contains(anchor))) {
          el.style.setProperty('display', 'none', 'important');
        }
        el = el.previousElementSibling;
      }
    } catch (e) {}
  }

  /* 스킨이 나중에 붙이는 요소 대비 — 지우지 않고 숨기기만, 짧게 폴링 */
  var ticks = 0;
  var poll = setInterval(function () {
    try {
      for (var i = 0; i < HIDE.length; i++) {
        var ns = document.querySelectorAll(HIDE[i]);
        for (var j = 0; j < ns.length; j++) {
          if (ns[j].style.display !== 'none') ns[j].style.display = 'none';
        }
      }
      sealDetail(); sweepAbove();
      ['#btn_restock', '.wish_btn a'].forEach(function (s) {
        var n = document.querySelector(s);
        if (n && n.getAttribute('onclick')) n.removeAttribute('onclick');
      });
    } catch (e) {}
    if (++ticks > 40) clearInterval(poll);
  }, 150);

  /* 위 폴링은 6초에서 끝난다. 머리말이 그 뒤에 붙는 화면이 있어(대표 폰) 1분까지 더 지켜본다. */
  var slowTicks = 0;
  var slowPoll = setInterval(function () {
    sealDetail(); sweepAbove();
    if (++slowTicks > 60) clearInterval(slowPoll);
  }, 1000);

  /* 폴링이 끝난 뒤에 스킨·앱이 무언가를 «나중에» 끼워 넣는 경우까지 잡는다. */
  try {
    var mo = new MutationObserver(function () { sealDetail(); sweepAbove(); });
    var start = function () {
      var pd = document.getElementById('prdDetail');
      if (pd) mo.observe(pd.parentNode || pd, { childList: true, subtree: true });
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
    window.addEventListener('load', function () { sealDetail(); sweepAbove(); });
    window.addEventListener('pageshow', function () { sealDetail(); sweepAbove(); });
  } catch (e) {}

  /* 유입경로 보존 — 처음 들어온 값만 남기고 덮어쓰지 않는다 */
  function utm() {
    try {
      var q = new URLSearchParams(location.search);
      var s = q.get('utm_source'), c = q.get('utm_content');
      /* 저장 형식은 신청폼(otb01_signup_form.js)과 «반드시» 같아야 한다 — {source, content}.
         모양이 갈리면 서로의 값을 못 읽어 광고로 들어온 사람이 direct 로 기록된다.
         그 값이 곧 판정 분모라 CPL 이 통째로 틀어진다. (2026-09-02 보안점검) */
      var saved = JSON.parse(sessionStorage.getItem(CFG.sessionKey) || 'null');
      if ((!saved || !saved.source) && (s || c)) {
        saved = { source: s || '', content: c || '' };
        sessionStorage.setItem(CFG.sessionKey, JSON.stringify(saved));
      }
      return saved || { source: '', content: '' };
    } catch (e) { return { source: '', content: '' }; }
  }
  function stamp() {
    var d = new Date(Date.now() + (new Date().getTimezoneOffset() * 60000) + 32400000);
    function p(n) { return (n < 10 ? '0' : '') + n; }
    return String(d.getFullYear()).slice(2) + p(d.getMonth() + 1) + p(d.getDate()) + p(d.getHours()) + p(d.getMinutes());
  }
  function code(loc) {
    var u = utm();
    return [(u.source || 'direct'), (u.content || 'none'), loc, stamp()]
      .join('-').replace(/[^A-Za-z0-9_.\-]/g, '_').slice(0, 90);
  }
  function link(loc) {
    if (!CFG.codeEntry) return CFG.form;
    return CFG.form + '?usp=pp_url&' + CFG.codeEntry + '=' + encodeURIComponent(code(loc));
  }

  /* ② 하단 고정 CTA */
  function bar() {
    if (document.getElementById('otb01-bar')) return;
    var b = document.createElement('div');
    b.id = 'otb01-bar';
    var l = document.createElement('div'); l.className = 'otb01-l';
    var t1 = document.createElement('span'); t1.className = 'otb01-t';
    t1.appendChild(document.createTextNode(CFG.barTitle));
    var t2 = document.createElement('span'); t2.className = 'otb01-s';
    t2.appendChild(document.createTextNode(CFG.barSub));
    l.appendChild(t1); l.appendChild(t2);
    var a = document.createElement('a'); a.className = 'otb01-b';
    a.setAttribute('data-otb-cta', 'sticky');
    a.href = CFG.form; a.target = '_blank'; a.rel = 'noopener';
    a.appendChild(document.createTextNode(CFG.label));
    b.appendChild(l); b.appendChild(a);
    document.body.appendChild(b);

    var bottom = document.querySelector('a[data-otb-cta="bottom"]');
    function onScroll() {
      try {
        var doc = document.documentElement;
        var past = (window.pageYOffset || doc.scrollTop) >= (doc.scrollHeight - window.innerHeight) * CFG.showAfter;
        var atEnd = false;
        if (bottom && !CFG.barAlways) { var r = bottom.getBoundingClientRect(); atEnd = r.top < window.innerHeight && r.bottom > 0; }
        var on = past && !atEnd;
        b.style.display = on ? 'flex' : 'none';
        try { document.body.classList[on ? 'add' : 'remove']('otb01-bar-on'); } catch (e2) {}
        if (CFG.priceAnchor && CFG.barSubAfter) {
          var pa = document.getElementById(CFG.priceAnchor);
          var reached = pa ? (pa.getBoundingClientRect().top <= window.innerHeight * 0.85) : false;
          var want = reached ? CFG.barSubAfter : CFG.barSub;
          if (t2.textContent !== want) t2.textContent = want;
        }
      } catch (e) {}
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();
  }

  /* ③ CTA 클릭 — 링크에 확인 코드 부여 + 신청 의사 기록 */
  document.addEventListener('click', function (e) {
    try {
      if (!e.isTrusted || !e.target || !e.target.closest) return;
      var a = e.target.closest('a[data-otb-cta]');
      if (!a) return;
      var loc = a.getAttribute('data-otb-cta') || 'unknown';
      var cd = code(loc);
      a.href = link(loc);
      a.target = '_blank'; a.rel = 'noopener';
      /* 픽셀 Lead 는 여기서 쏘지 않는다 — 실제 «연락처 제출» 시점에만(otb01_signup_form.js).
         버튼만 눌러도 잡으면 광고 최적화가 «누르기만 하는 사람»을 학습한다. */
      /* GA4 버튼클릭은 pdp_track.js 가 같은 이름으로 이미 보낸다 — 여기서 또 보내면 두 번 세어진다 */
      (window.dataLayer = window.dataLayer || []).push({ event: CFG.key + '_cta_click', cta_location: loc, otb01_code: cd });
    } catch (err) {}
  }, true);

  /* ④ 모바일 자동 변환본이 원본보다 무겁다 — 원본으로 되돌린다 */
  function gifFix() {
    try {
      var imgs = document.querySelectorAll('img[src$=".gif"], img[ec-data-src$=".gif"]');
      for (var i = 0; i < imgs.length; i++) {
        var cur = imgs[i].getAttribute('src') || '';
        for (var k in CFG.gifFix) {
          if (cur.indexOf(k) > -1 && cur.indexOf('/mobile/') > -1) imgs[i].setAttribute('src', CFG.gifFix[k]);
        }
      }
    } catch (e) {}
  }

  /* CTA 라벨 보정 — 본문에 옛 문구가 남아 있으면 현재 문구로 */
  function label() {
    try {
      var as = document.querySelectorAll('a[data-otb-cta]');
      for (var i = 0; i < as.length; i++) {
        if (as[i].getAttribute('aria-label') !== CFG.label) as[i].setAttribute('aria-label', CFG.label);
      }
    } catch (e) {}
  }

  /* ⑧ PC 상단 정보 블록 + 신청 버튼 — CFG.pcTop 이 있는 상품만(현재 185).
     모바일 호스트(m.)는 본문 첫 구간에 상단 버튼이 이미 있어 넣지 않는다(버튼 중복 금지).
     PC/모바일은 «호스트»로 갈리는 사이트라 뷰포트가 아니라 호스트·PC 스킨 구조(.detailArea > .infoArea)로 가른다. */
  function pcTop() {
    try {
      var t = CFG.pcTop;
      if (!t || document.getElementById('okb01-pctop')) return;
      if (/^m\./i.test(location.hostname)) return;
      var ia = document.querySelector('.xans-product-detail > .detailArea > .infoArea');
      if (!ia) return;
      var w = document.createElement('div'); w.id = 'okb01-pctop';
      var ls = document.createElement('div'); ls.className = 'okb01-pt-l';
      for (var i = 0; i < t.lines.length; i++) {
        var ln = document.createElement('div');
        ln.appendChild(document.createTextNode(t.lines[i]));
        ls.appendChild(ln);
      }
      var nt = document.createElement('div'); nt.className = 'okb01-pt-n';
      nt.appendChild(document.createTextNode(t.note));
      var a = document.createElement('a'); a.className = 'okb01-pt-b';
      a.setAttribute('data-otb-cta', 'top');
      a.href = CFG.form; a.target = '_blank'; a.rel = 'noopener';
      a.appendChild(document.createTextNode(CFG.label));
      w.appendChild(ls); w.appendChild(nt); w.appendChild(a);
      var h4 = null;
      for (var k = 0; k < ia.children.length; k++) { if (ia.children[k].tagName === 'H4') { h4 = ia.children[k]; break; } }
      if (h4) ia.insertBefore(w, h4.nextSibling); else ia.appendChild(w);
    } catch (e) { warn('pcTop', e); }
  }

  /* ⑩ 신청 인원 카드 — CFG.countCard 가 있는 상품만. 본문(#otb01-d) 첫 그림 바로 위에 넣는다(PC·모바일 공통).
     누르면 다른 신청 버튼과 똑같이 신청창이 열린다(data-otb-cta=count). 인원을 못 받으면 아무것도 넣지 않는다.
     크기는 본문 폭 390 기준 비율(--u)이라 PC 에서도 그림 속 글자와 같이 커진다. */
  function countCard() {
    try {
      var c = CFG.countCard;
      if (!c || !window.fetch) return;
      var get = function () {
        return fetch(c.url).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) { return d && d.count; });
      };
      var fmt = function (n) { return String(Math.floor(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '명'; };
      get().then(function (n) {
        var body = document.getElementById('otb01-d');
        if (typeof n !== 'number' || !(n > 0) || !body || document.getElementById('okb01-count')) return;
        var im = body.querySelector('img');
        if (!im || !im.parentNode) return;
        var st = document.createElement('style');
        st.textContent = '#okb01-count{background:#EDEEF0;padding:calc(12*var(--u)) calc(11*var(--u)) 0;line-height:1.3;letter-spacing:-.01em;text-align:left;}' +
          '#okb01-count a{display:flex;align-items:center;justify-content:space-between;padding:calc(16*var(--u)) calc(17*var(--u));border-radius:calc(4*var(--u));background:linear-gradient(100deg,#0F1822,#3E464F);color:#FFFFFF;text-decoration:none;}' +
          '#okb01-count .okb01-ct-s{display:block;margin-bottom:calc(4*var(--u));font-size:calc(14*var(--u));color:#D5DBE2;}' +
          '#okb01-count .okb01-ct-s b{color:#FFFFFF;font-weight:700;}' +
          '#okb01-count .okb01-ct-l{display:block;font-size:calc(20*var(--u));font-weight:700;letter-spacing:-.03em;white-space:nowrap;}' +
          "#okb01-count .okb01-ct-l b{font-family:'Space Grotesk','SUIT',sans-serif;font-weight:700;font-size:calc(27*var(--u));}" +
          '#okb01-count svg{flex:none;width:calc(30*var(--u));height:calc(30*var(--u));}';
        var w = document.createElement('div'); w.id = 'okb01-count';
        w.innerHTML = '<a data-otb-cta="count" target="_blank" rel="noopener"><span><span class="okb01-ct-s">지금 <b>' +
          fmt(n) + '</b>이 알림 신청 중</span>' +
          '<span class="okb01-ct-l">신청한 분만 <b>' + c.price + '</b>원부터</span></span>' +
          '<svg viewBox="0 0 30 30" fill="none" aria-hidden="true"><circle cx="15" cy="15" r="15" fill="#FFFFFF"/>' +
          '<path d="M10 15h10M16 11l4 4-4 4" stroke="#0F1822" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></a>';
        w.firstChild.href = CFG.form;
        var fit = function () { w.style.setProperty('--u', (body.clientWidth || 390) / 390 + 'px'); };
        fit(); window.addEventListener('resize', fit);
        w.insertBefore(st, w.firstChild);
        im.parentNode.insertBefore(w, im);
        label();
        /* 열어 둔 화면에서도 숫자가 올라가게(대표 2026-12-24). 카드가 보일 때만 1분마다, 한 화면에서 최대 30번 묻는다.
           늘었을 때만 바꾸고, 실패하면 보이던 숫자를 그대로 둔다. */
        var asked = 0, tick = setInterval(function () {
          var q = w.getBoundingClientRect();
          if (document.hidden || q.bottom < 0 || q.top > window.innerHeight) return;
          if (++asked >= 30) clearInterval(tick);
          get().then(function (m) {
            if (typeof m === 'number' && m > n) { n = m; w.querySelector('.okb01-ct-s b').textContent = fmt(n); }
          }).catch(function () {});
        }, 60000);
      }).catch(function (e) { warn('countCard', e); });
    } catch (e) { warn('countCard', e); }
  }

  /* ⑨ 틱톡 «상품 봄» 되살리기(대표 2026-12-23) — 카페24 틱톡 코드가 가격 자리에 판매가 대체문구(«사전알림 신청 중»)를 따옴표 없이
     넣어 그 블록이 통째로 문법 오류가 난다. 그때만(ViewEvent 가 없을 때만) 가격 없이 대신 보낸다.
     가격이 숫자로 돌아오면 저절로 쉬고, 카페24 자체 «보냄» 표시를 같이 써서 두 번 나가지 않는다. */
  function tiktokView() {
    try {
      var px = window.tiktokChannelPixel, id = pno();
      if (typeof window.ViewEvent === 'function' || !px || !window.ttq || !window.ttq.instance) return;
      var og = document.querySelector('meta[property="og:title"]');
      px.pixelEvent('ViewContent', function (eventId, externalId) {
        window.ttq.identify({ external_id: externalId });
        window.ttq.instance('CKST5EJC77UDLPMMO010').track('ViewContent', {
          contents: [{ content_id: id, content_name: ((og && og.content) || CFG.barTitle).replace(/ - 핏에이블$/, ''), quantity: 1 }],
          content_type: 'product'
        }, { event_id: eventId });
      });
    } catch (e) { warn('tiktokView', e); }
  }
  if (document.readyState === 'complete') tiktokView();
  else window.addEventListener('load', tiktokView);

  function boot() { bar(); pcTop(); countCard(); gifFix(); label(); setTimeout(function () { pcTop(); gifFix(); label(); }, 1200); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

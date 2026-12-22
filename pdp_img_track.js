/*PDPIMG*/
/* 핏에이블 상세페이지 «그림 한 장 단위» 측정 — 모든 상품 공통 · 측정 전용(화면 미변경, 리스너만). (2026-12-19 대표)
   이벤트(GA4, 익명) — 매개변수 product_no(상품번호)·pdp_img(그림 주소 끝 두 칸, 예 ver260529/1-1b.png)
     pdp_img_view  = 그림의 절반(긴 그림은 화면의 절반) 이상이 보임 · 그림당 1회
     pdp_img_dwell = 그 상태로 3초+ · 그림당 1회
     pdp_img_buy_deep = 구매·장바구니 버튼을 누른 순간 가장 아래까지 본 그림 1건(페이지당 1회, 12/20~; 그 전 pdp_img_buy 는 20건 넘으면 유실)
     pdp_img_cta   = 사전예약·알림·신청 버튼(또는 신청 양식 제출)을 누른 순간, 그때까지 본 그림마다 1회
   ⚠ 버튼 누름 기준(옵션 미선택 클릭 포함). 누르자마자 페이지가 넘어가면 일부 유실될 수 있음.
   사이트(도메인)별 GA4 는 SITES 표. 표에 없는 도메인이면 아무 일도 안 한다. 롤백 = ScriptTag DELETE. */
(function () {
  var SITES = {
    'fitablekorea.com': 'G-V7D156FCFX',   // 한국 카페24(shop1) — ScriptTag
    'fitabletw.com': 'G-FSLXLCM0FT'       // 대만 워드프레스(우커머스) — fitable-tw-tracking 플러그인이 상품 페이지에만 불러옴
  };
  var host = location.hostname.replace(/^(www|m)\./, '');
  var GA = SITES[host];
  if (!GA) return;
  // 상품번호: 쿼리(?product_no=) 우선, 없으면 SEO 경로(/product/<슬러그>/<no>/), 없으면 postid-N
  var mm = location.search.match(/[?&]product_no=(\d+)/) ||
           location.pathname.match(/\/product\/[^\/]+\/(\d+)(?:\/|$)/);
  var pno = mm && mm[1];
  // 우커머스(대만)는 주소에 번호가 없다 → 본문 class «postid-N»
  if (!pno) { var pc = (document.body && document.body.className || '').match(/(?:^|\s)postid-(\d+)/); pno = pc && pc[1]; }
  if (!pno) return;
  if (window.__pdpimg === pno) return; window.__pdpimg = pno;
  if (!('IntersectionObserver' in window)) return;

  function ev(name, img) {
    try {
      var p = { send_to: GA, transport_type: 'beacon', product_no: pno, pdp_img: img };
      if (typeof gtag === 'function') gtag('event', name, p);
    } catch (e) {}
  }

  try {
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
    var meter = growthMeter(function (type, m, ms) {
      try {
        if (typeof gtag === 'function') gtag('event', 'pdp_img_' + type, {
          send_to:GA, transport_type:'beacon', product_no:pno, pdp_img:m ? m.key : '~outside~', latency_ms:ms
        });
      } catch (e) {}
    });
    var seen = {}, dw = {}, order = [], sentAt = { buy: 0, cta: 0 }, vis = [], elOf = {};
    var VH = function () { return window.innerHeight || document.documentElement.clientHeight || 760; };
    var keyOf = function (el) {
      var s = (el.getAttribute && el.getAttribute('ec-data-src')) || el.currentSrc || el.src || '';
      if (!s && el.tagName === 'VIDEO') { var so = el.querySelector('source'); s = so ? (so.getAttribute('src') || '') : ''; }
      if (!s || s.indexOf('data:') === 0) return null;
      var k = s.split('?')[0].split('#')[0].split('/').slice(-2).join('/');
      return k ? k.slice(-90) : null;
    };
    var check = function (el) {
      var k = el.__pimKey; if (!k) return;
      var r = el.getBoundingClientRect(), h = r.height || 0, w = r.width || 0, vh = VH();
      var visH = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
      if (h >= 40 && w >= 40 && visH >= 0.5 * Math.min(h, vh)) {
        if (!seen[k]) { seen[k] = 1; order.push(k); elOf[k] = el; ev('pdp_img_view', k); }
        if (!dw[k] && !el.__pimTm) {
          el.__pimTm = setTimeout(function () { el.__pimTm = null; if (!dw[k]) { dw[k] = 1; ev('pdp_img_dwell', k); } }, 3000);
        }
      } else if (el.__pimTm) { clearTimeout(el.__pimTm); el.__pimTm = null; }
    };
    var io = new IntersectionObserver(function (es) {
      for (var i = 0; i < es.length; i++) {
        var el = es[i].target, at = vis.indexOf(el);
        if (es[i].isIntersecting) { if (at < 0) vis.push(el); } else if (at > -1) vis.splice(at, 1);
        check(el);
      }
    }, { threshold: [0, 0.1, 0.25, 0.5, 0.75, 1] });
    var tick = false;
    window.addEventListener('scroll', function () {
      if (tick || !vis.length) return; tick = true;
      requestAnimationFrame(function () { tick = false; for (var i = 0; i < vis.length; i++) check(vis[i]); });
    }, { passive: true });
    // 대상 = 상단 설치·요약 영역(simple_desc_css / short-description) + 상세 본문(#prdDetail). 상단 대표사진·추천상품은 제외(2026-12-22 대표).
    var ROOTS = '.simple_desc_css,#fjp6-purchase,#fjc-check,.woocommerce-product-details__short-description,#prdDetail,#prdDetailContentLazy,.xans-product-detaildesign~.cont,.detailArea .cont';
    var scan = function () {
      var roots = document.querySelectorAll(ROOTS);
      for (var j = 0; j < roots.length; j++) {
        var els = roots[j].querySelectorAll('img,video');
        for (var i = 0; i < els.length; i++) {
          var el = els[i]; if (el.__pimObs) continue;
          var k = keyOf(el); if (!k) continue;
          el.__pimKey = k; el.__pimObs = 1; io.observe(el); meter.add(el,k,0);
        }
      }
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', scan); else scan();
    var mo = new MutationObserver(scan);
    mo.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['src', 'ec-data-src'] });
    setTimeout(function () { try { mo.disconnect(); scan(); } catch (e) {} }, 30000);

    // 전환 행동: 누른 순간 «가장 아래까지 본 그림» 1건만(pdp_img_buy_deep / pdp_img_cta_deep), 페이지당 한 번.
    // 예전엔 본 그림마다 1건씩 보냈는데 gtag 가 20건씩 묶어 보내 결제 화면으로 넘어가면 21번째부터 사라졌다
    // (2026-12-20 대표 «126 구매가 18번까지밖에 없음»). 대시보드는 «이 그림 이상 내려가 본 뒤 누른 사람»으로 누적해 센다.
    var flush = function (kind) {
      if (sentAt[kind] || !order.length) return;
      var best = null, bt = -1, y = window.pageYOffset || 0;
      for (var i = 0; i < order.length; i++) {
        var e = elOf[order[i]]; if (!e) continue;
        var t = e.getBoundingClientRect().top + y;
        if (t > bt) { bt = t; best = order[i]; }
      }
      if (best) { ev('pdp_img_' + kind + '_deep', best); sentAt[kind] = 1; }
    };
    var BUY = '#actionBuy,#actionBuyClone,#actionBuyCloneFixed,#action_buy_btn,.now_buy,a.buy_btn,#actionCart,#actionCartClone,a.cart_btn';
    var CTA_SEL = '[data-cta],[id*="cta"],[class*="cta"],#wpb-submit-btn,[data-okb-kakao]';
    var CTA_TXT = /사전\s*(예약|알림|신청)|알림\s*신청|오픈\s*알림|신청하기|예약하기|予約|申し?込|事前|通知を受け|預購|預約|預訂|搶先|登記|訂閱|pre-?order|notify me|reserve/i;
    document.addEventListener('click', function (e) {
      if (!e.isTrusted) return;
      var t = e.target && e.target.closest ? e.target : null; if (!t) return;
      var purchase = t.closest(BUY + ',.single_add_to_cart_button,.buy_now_button,.buy-now-button,[name="add-to-cart"]');
      if (purchase) {
        var cart = purchase.matches('#actionCart,#actionCartClone,a.cart_btn,.single_add_to_cart_button,[name="add-to-cart"]');
        meter.click(cart ? 'cart' : 'buy');
        flush('buy'); return;
      }
      var b = t.closest('a,button,input[type=submit],[role=button]'); if (!b) return;
      var txt = (b.innerText || b.value || b.getAttribute('aria-label') || '').slice(0, 80);
      if (b.matches(CTA_SEL) || CTA_TXT.test(txt)) flush('cta');
    }, true);
    document.addEventListener('submit', function (e) {
      var f = e.target; if (!f || !f.querySelector) return;
      // 검색창·로그인·장바구니 양식은 빼고, 이름·전화·이메일 칸이 있는 «신청 양식»만
      if (/search|login|basket|order/i.test(f.getAttribute('action') || '') || f.querySelector('input[name=keyword],input[type=search]')) return;
      if (f.querySelector('input[type=tel],input[type=email],input[name*=phone],input[name*=name],input[id*=phone],input[id*=name]')) flush('cta');
    }, true);
  } catch (e) {}
})();
/*ENDPDPIMG*/

/*HOMECARD*/
/* 핏에이블 한국·대만 자사몰 홈(/) 히어로 배너·메인 상품 카드·추천 슬라이더 실제 노출·클릭 측정 (2026-12-22)
   목적: 홈 화면 상품/배너를 실제로 몇 명이 눈으로 봤는지(home_card_view) · 눌렀는지(home_card_click) 측정.
   ★격리(pdp_img_track.js·addpayinfo.js 와 동일):
     - gtag('event', ..., { send_to: GA, transport_type: 'beacon' }) 로 각 나라 GA4 에만 직송.
     - dataLayer.push 표준 이커머스명 금지(메타 픽셀 오발화 방지).
     - 링크 href 에 utm_source 를 붙이지 않음(GA4 기존 광고 세션 보호) — 대신 sessionStorage·30분 쿠키에만 표식.
   매개변수:
     - product_no : 한국=카페24 상품번호(예 126, 194, 185), 대만=우커머스 슬러그(예 stepmate-basic)
     - home_slot  : home_hero(상단 히어로 배너) | home_card(메인 큰 상품 카드) | home_list(하단 상품 슬라이더)
     - click_url  : 쿼리·개인정보 제거한 경로
     - latency_ms : 페이지 진입 후 경과 ms
   롤백: 한국=Cafe24 ScriptTag DELETE / 대만=fitable-tw-tracking.php 백업 복원. */
(function () {
  'use strict';
  try {
    var SITES = {
      'fitablekorea.com': 'G-V7D156FCFX',   // 한국 카페24(shop1)
      'fitabletw.com': 'G-FSLXLCM0FT'       // 대만 우커머스
    };
    var host = (location.hostname || '').toLowerCase().replace(/^(www|m)\./, '');
    var GA = SITES[host];
    if (!GA) return;
    if (window['ga-disable-' + GA]) return;
    var path = location.pathname || '/';
    if (path !== '/' && !/^\/index\.html$/i.test(path)) return;
    if (window.__fitHomeCardTrack) return; window.__fitHomeCardTrack = 1;

    var T0 = Date.now();

    function cleanUrl(href) {
      try {
        var u = new URL(href, location.href);
        if (!/^https?:$/i.test(u.protocol)) return '';
        return (u.host + u.pathname).slice(0, 90);
      } catch (e) { return ''; }
    }

    function productOf(href) {
      try {
        if (!href) return '';
        var u = new URL(href, location.href);
        var pno = u.searchParams.get('product_no');
        if (pno && /^\d+$/.test(pno)) return pno;
        // 한국 카페24 SEO 상품 경로: /product/<슬러그>/<상품번호>/...
        var km = u.pathname.match(/^\/product\/(?!list\d*\.html|search\.html|detail\d*\.html|intro\.html)[^\/?#]+\/(\d+)(?:\/|$)/i);
        if (km) return km[1];
        // 대만 우커머스 상품 경로: /product/<슬러그>/
        var twm = u.pathname.match(/^\/product\/([a-z0-9][a-z0-9\-_]{1,60})\/?$/i);
        if (twm) return twm[1].toLowerCase();
        // 배너가 분류/기획전으로 연결된 경우
        var cate = u.searchParams.get('cate_no');
        if (cate && /^\d+$/.test(cate)) return 'cate_' + cate;
        var slug = u.pathname.replace(/^\/+|\/+$/g, '').replace(/[^a-zA-Z0-9_\-\/]/g, '').slice(0, 50);
        return slug || 'home_link';
      } catch (e) { return ''; }
    }

    function slotOf(a) {
      try {
        if (!a || !a.matches) return '';
        var href = a.getAttribute('href') || '';
        if (!href || href === '#' || href === '#none' || /^javascript:/i.test(href)) return '';
        if (a.classList && a.classList.contains('btn_cart')) return '';
        if (a.closest && a.closest('.morenvy-banner.swiper-slide, .main_banner')) return 'home_hero';
        if (a.matches('a.product-card') || (a.closest && a.closest('.main_featured'))) return 'home_card';
        if (a.closest && a.closest('.prd_swiper')) return 'home_list';
      } catch (e) {}
      return '';
    }

    function sendEv(name, slot, prod, href) {
      try {
        if (typeof window.gtag !== 'function') return;
        window.gtag('event', name, {
          send_to: GA,
          transport_type: 'beacon',
          product_no: prod,
          home_slot: slot,
          click_url: cleanUrl(href),
          latency_ms: Math.round(Date.now() - T0)
        });
      } catch (e) {}
    }

    function setOnsiteMark(slot, prod) {
      try {
        var payload = JSON.stringify({
          site: host,
          slot: slot,
          product_no: prod,
          ts: Date.now()
        });
        try { sessionStorage.setItem('fit_home_click', payload); } catch (e) {}
        var dom = (host === 'fitablekorea.com' || host === 'fitabletw.com') ? '; domain=.' + host : '';
        document.cookie = 'fit_home_click=' + encodeURIComponent(slot + ':' + prod) +
          '; path=/; max-age=1800; SameSite=Lax' + dom;
      } catch (e) {}
    }

    function inHorizontalViewport(el) {
      try {
        var r = el.getBoundingClientRect();
        var vw = window.innerWidth || document.documentElement.clientWidth || 1024;
        if (r.width < 20 || r.height < 16) return false;
        var visW = Math.min(vw, r.right) - Math.max(0, r.left);
        return visW >= Math.min(r.width, vw) * 0.4;
      } catch (e) { return false; }
    }

    var viewed = {}, timers = {}, observed = [];
    var io = ('IntersectionObserver' in window) ? new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        try {
          var el = entry.target;
          var slot = slotOf(el);
          if (!slot) return;
          var href = el.getAttribute('href') || '';
          var prod = productOf(href);
          if (!prod) return;
          var key = slot + ':' + prod;
          if (viewed[key]) return;
          var vh = window.innerHeight || 600;
          var enough = entry.isIntersecting && inHorizontalViewport(el) && (
            entry.intersectionRatio >= 0.35 ||
            (entry.intersectionRect && entry.intersectionRect.height >= Math.min(200, vh * 0.45))
          );
          if (enough) {
            if (!timers[key]) {
              timers[key] = setTimeout(function () {
                delete timers[key];
                if (viewed[key]) return;
                if (!inHorizontalViewport(el)) return;
                viewed[key] = 1;
                sendEv('home_card_view', slot, prod, href);
              }, 250);
            }
          } else if (timers[key]) {
            clearTimeout(timers[key]);
            delete timers[key];
          }
        } catch (e) {}
      });
    }, { threshold: [0.25, 0.35, 0.5] }) : null;

    var mo = null;
    function scan() {
      try {
        var foundCard = false;
        var links = document.querySelectorAll('.morenvy-banner.swiper-slide a[href], .main_banner a[href], a.product-card[href], .main_featured a[href], .prd_swiper a[href]');
        for (var i = 0; i < links.length; i++) {
          var a = links[i];
          var slot = slotOf(a);
          if (!slot) continue;
          if (slot === 'home_card') foundCard = true;
          if (io && observed.indexOf(a) === -1) {
            observed.push(a);
            io.observe(a);
          }
        }
        if (foundCard && mo) {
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
        var slot = slotOf(a);
        if (!slot) return;
        var href = a.getAttribute('href') || '';
        var prod = productOf(href);
        if (!prod) return;
        setOnsiteMark(slot, prod);
        var key = slot + ':' + prod;
        if (clicked[key]) return;
        clicked[key] = 1;
        sendEv('home_card_click', slot, prod, href);
      } catch (err) {}
    }, true);
  } catch (e) {}
})();

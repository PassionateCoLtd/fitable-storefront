/*HOMECARD*/
/* 핏에이블 한국·대만 자사몰 홈(/)·인트로·카테고리·검색·콘텐츠 페이지 카드/배너 실제 노출·클릭 측정 (2026-12-22)
   목적: 상세·장바구니·결제 외 모든 탐색 페이지에서 상품·배너 카드를 실제로 몇 명이 봤는지(home_card_view)·
         눌렀는지(home_card_click) 측정.
   ★격리(pdp_img_track.js·addpayinfo.js 와 동일):
     - gtag('event', ..., { send_to: GA, transport_type: 'beacon' }) 로 각 나라 GA4 에만 직송.
     - dataLayer.push 표준 이커머스명 금지(메타 픽셀 오발화 방지).
     - 링크 href 에 utm_source 를 붙이지 않음(GA4 기존 광고 세션 보호) — 대신 sessionStorage·30분 쿠키에만 표식.
   매개변수:
     - product_no : 한국=카페24 상품번호(예 126, 194, 185)·분류(cate_168), 대만=우커머스 슬러그(예 stepmate-basic)
     - home_slot  : home_hero | home_card | home_list | intro_split | cat_list | search_list | content_card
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
    var search = location.search || '';
    // 상세·장바구니·주문·회원·관리자 페이지는 즉시 제외(기존 PDP/결제 계측과 충돌 0)
    var isPdp = /^\/product\/(detail\d*\.html|[^\/]+\/\d+(?:\/|$))/i.test(path) ||
                (host === 'fitabletw.com' && /^\/product\/[^\/?#]+\/?$/i.test(path));
    if (isPdp) return;
    if (/^\/(order|member|myshop|exec|api|cart|checkout|my-account|wp-admin|wp-login)/i.test(path)) return;
    if (window.__fitHomeCardTrack) return; window.__fitHomeCardTrack = 1;

    var isHome = (path === '/' || /^\/index\.html$/i.test(path)) && !/[?&]s=/.test(search);
    var isIntro = /^\/product\/intro\.html$/i.test(path);
    var isSearch = /^\/product\/search\.html$/i.test(path) || /[?&]s=/.test(search);
    var isCat = /^\/product\/list\d*\.html$/i.test(path) ||
                /^\/(category|product-category|shop)(\/|$)/i.test(path);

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
        // 인트로·배너가 분류로 연결된 경우
        var cate = u.searchParams.get('cate_no');
        if (cate && /^\d+$/.test(cate)) return 'cate_' + cate;
        var twCat = u.pathname.match(/^\/product-category\/(.+?)\/?$/i);
        if (twCat) return 'cat_' + twCat[1].replace(/[^a-zA-Z0-9_\-\/]/g, '').slice(0, 45);
        var slug = u.pathname.replace(/^\/+|\/+$/g, '').replace(/[^a-zA-Z0-9_\-\/]/g, '').slice(0, 50);
        return slug || 'page_link';
      } catch (e) { return ''; }
    }

    function isProductHref(href) {
      try {
        var u = new URL(href, location.href);
        if (/[?&]product_no=\d+/.test(u.search)) return true;
        if (/^\/product\/(detail\d*\.html|[^\/]+\/\d+(?:\/|$))/i.test(u.pathname)) return true;
        if (host === 'fitabletw.com' && /^\/product\/[a-z0-9][a-z0-9\-_]+\/?$/i.test(u.pathname)) return true;
      } catch (e) {}
      return false;
    }

    function inChrome(el) {
      try {
        return !!(el && el.closest && el.closest('header, nav, footer, #header, #footer, .gnb, .top_nav, .m_menu, .site-header, .site-footer, .xans-layout-category'));
      } catch (e) { return false; }
    }

    function slotOf(a) {
      try {
        if (!a || !a.matches) return '';
        var href = a.getAttribute('href') || '';
        if (!href || href === '#' || href === '#none' || /^javascript:/i.test(href)) return '';
        if (a.classList && a.classList.contains('btn_cart')) return '';
        if (inChrome(a)) return '';

        if (isHome) {
          if (a.closest && a.closest('.morenvy-banner.swiper-slide, .main_banner')) return 'home_hero';
          if (a.matches('a.product-card') || (a.closest && a.closest('.main_featured'))) return 'home_card';
          if (a.closest && a.closest('.prd_swiper')) return 'home_list';
          return '';
        }
        if (isIntro) {
          if (a.closest && a.closest('.intro_split')) return 'intro_split';
          if (isProductHref(href)) return 'intro_card';
          return '';
        }
        if (isSearch) {
          if (a.closest && a.closest('.prd_thumb, .prd_name, [data-ftw-item], ul.prdList, .xans-search-result, .products')) {
            return isProductHref(href) ? 'search_list' : '';
          }
          return '';
        }
        if (isCat) {
          if (a.closest && a.closest('.prd_thumb, .prd_name, [data-ftw-item], ul.prdList, .xans-product-listnormal, .products, .main_featured, a.product-card')) {
            return isProductHref(href) ? 'cat_list' : '';
          }
          return '';
        }
        // 매거진·게시판·브랜드 소개 등 기타 콘텐츠 페이지: 본문 내 상품 카드/링크만
        if (isProductHref(href)) return 'content_card';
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
          from_path: path.slice(0, 60),
          ts: Date.now()
        });
        try { sessionStorage.setItem('fit_home_click', payload); } catch (e) {}
        var dom = (host === 'fitablekorea.com' || host === 'fitabletw.com') ? '; domain=.' + host : '';
        document.cookie = 'fit_home_click=' + encodeURIComponent(slot + ':' + prod) +
          '; path=/; max-age=1800; SameSite=Lax' + dom;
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
          var el = target.__fitLinkEl || target;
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
            if (!target.__fitTimer) {
              target.__fitTimer = setTimeout(function () {
                target.__fitTimer = 0;
                if (viewed[key]) return;
                if (!inHorizontalViewport(el)) return;
                viewed[key] = 1;
                sendEv('home_card_view', slot, prod, href);
              }, 250);
            }
          } else if (target.__fitTimer) {
            clearTimeout(target.__fitTimer);
            target.__fitTimer = 0;
          }
        } catch (e) {}
      });
    }, { threshold: [0.25, 0.35, 0.5] }) : null;

    var SCAN_SEL = isHome
      ? '.morenvy-banner.swiper-slide a[href], .main_banner a[href], a.product-card[href], .main_featured a[href], .prd_swiper a[href]'
      : (isIntro
          ? '.intro_split a[href], a[href*="/product/"]'
          : (isCat || isSearch
              ? '.prd_thumb a[href], .prd_name a[href], [data-ftw-item] a[href], ul.prdList a[href], .products a[href], a.product-card[href]'
              : 'a[href*="/product/"]'));

    var mo = null;
    function scan() {
      try {
        var foundPrimary = false;
        var links = document.querySelectorAll(SCAN_SEL);
        for (var i = 0; i < links.length; i++) {
          var a = links[i];
          var slot = slotOf(a);
          if (!slot) continue;
          if (slot === 'home_card' || slot === 'intro_split' || slot === 'cat_list' || slot === 'search_list') foundPrimary = true;
          var obsEl = a;
          try {
            var r0 = a.getBoundingClientRect();
            if (r0.height < 24) {
              var im = a.querySelector && a.querySelector('img');
              if (im) obsEl = im;
            }
          } catch (e) {}
          if (io && observed.indexOf(obsEl) === -1) {
            obsEl.__fitLinkEl = a;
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

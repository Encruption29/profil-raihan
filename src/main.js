/* Entry Vite — menggabungkan:
   1. style.css : Tailwind CSS + design-token Notion (light/dark)
   2. lang.js   : toggle bahasa ID/EN (src/lang.js)
   3. Interaksi : scroll (header, progres baca, ke-atas), menu mobile,
                  nav aktif, reveal, kilau kartu projek
   Semua opsional — halaman tetap berfungsi tanpa JS. */

import "./style.css";
import "./lang.js";

(function () {
  "use strict";

  var d = document;

  /* ---------- Scroll: garis header, progres baca, tombol ke atas ---------- */
  var header = d.getElementById("site-header");
  var progress = d.getElementById("scroll-progress");
  var toTop = d.getElementById("to-top");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function updateProgress() {
    if (!progress) return;
    var max = d.documentElement.scrollHeight - window.innerHeight;
    var ratio = max > 0 ? window.scrollY / max : 0;
    if (ratio < 0) ratio = 0;
    if (ratio > 1) ratio = 1;
    progress.style.transform = "scaleX(" + ratio + ")";
  }

  // Scroll di-throttle ke satu update per frame (hemat kerja main thread)
  var scrollTicking = false;

  function updateScrollUI() {
    scrollTicking = false;
    if (header) header.classList.toggle("scrolled", window.scrollY > 8);
    updateProgress();
    if (toTop) toTop.classList.toggle("show", window.scrollY > 600);
  }

  function onScroll() {
    if (scrollTicking) return;
    scrollTicking = true;
    window.requestAnimationFrame(updateScrollUI);
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", updateProgress, { passive: true });
  onScroll();

  if (toTop) {
    toTop.addEventListener("click", function () {
      window.scrollTo({
        top: 0,
        behavior: reduceMotion.matches ? "auto" : "smooth",
      });
    });
  }

  /* ---------- Menu mobile (pola disclosure, bukan modal) ---------- */
  var toggle = d.getElementById("menu-toggle");
  var nav = d.getElementById("site-nav");

  function isOpen() {
    return toggle && toggle.getAttribute("aria-expanded") === "true";
  }

  function isEnglish() {
    return d.documentElement.lang === "en";
  }

  function menuLabel(open) {
    var en = isEnglish();
    if (open) return en ? "Close navigation menu" : "Tutup menu navigasi";
    return en ? "Open navigation menu" : "Buka menu navigasi";
  }

  function setMenu(open) {
    if (!toggle || !nav) return;
    nav.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", menuLabel(open));
  }

  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      setMenu(!isOpen());
    });

    // Tab dari tombol menu yang terbuka → langsung masuk ke tautan pertama
    toggle.addEventListener("keydown", function (e) {
      if (e.key !== "Tab" || e.shiftKey || !isOpen()) return;
      var first = nav.querySelector("a");
      if (!first) return;
      e.preventDefault();
      first.focus();
    });

    // Klik link di dalam menu → tutup menu
    nav.addEventListener("click", function (e) {
      if (e.target && e.target.closest && e.target.closest("a")) setMenu(false);
    });

    // Fokus keluar dari area menu/tombol → tutup menu
    function closeOnFocusOut(e) {
      if (!isOpen()) return;
      var next = e.relatedTarget;
      if (next && !nav.contains(next) && next !== toggle) setMenu(false);
    }
    nav.addEventListener("focusout", closeOnFocusOut);
    toggle.addEventListener("focusout", closeOnFocusOut);

    // Klik di luar menu → tutup menu
    d.addEventListener("click", function (e) {
      if (!isOpen()) return;
      if (nav.contains(e.target) || toggle.contains(e.target)) return;
      setMenu(false);
    });

    // Escape → tutup menu dan kembalikan fokus ke tombol
    d.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && isOpen()) {
        setMenu(false);
        toggle.focus();
      }
    });

    // Layar melebar kembali → reset menu
    var mq = window.matchMedia("(min-width: 821px)");
    var onChange = function (ev) {
      if (ev.matches) setMenu(false);
    };
    if (mq.addEventListener) mq.addEventListener("change", onChange);
    else if (mq.addListener) mq.addListener(onChange);
  }

  /* ---------- Marquee: tombol jeda/putar (WCAG 2.2.2) ---------- */
  var marquee = d.getElementById("skills-marquee");
  var marqueeBtn = d.getElementById("marquee-toggle");
  var marqueePaused = false;

  function syncMarquee() {
    if (!marquee || !marqueeBtn) return;
    var en = isEnglish();
    marquee.classList.toggle("is-paused", marqueePaused);
    marqueeBtn.classList.toggle("is-paused", marqueePaused);
    marqueeBtn.setAttribute(
      "aria-label",
      marqueePaused
        ? (en ? "Play skills animation" : "Jalankan animasi keahlian")
        : (en ? "Pause skills animation" : "Jeda animasi keahlian")
    );
  }

  if (marquee && marqueeBtn) {
    marqueeBtn.addEventListener("click", function () {
      marqueePaused = !marqueePaused;
      syncMarquee();
    });
    syncMarquee();
  }

  // Label kontrol stateful mengikuti bahasa aktif (dipicu lang.js)
  d.addEventListener("langchange", function () {
    if (toggle) toggle.setAttribute("aria-label", menuLabel(isOpen()));
    syncMarquee();
  });

  /* ---------- Tautan nav aktif mengikuti section di tengah layar ---------- */
  var links = Array.prototype.slice.call(d.querySelectorAll('.nav-list a[href^="#"]'));
  var byId = {};
  links.forEach(function (a) {
    byId[a.getAttribute("href").slice(1)] = a;
  });

  function clearCurrent() {
    links.forEach(function (a) {
      a.removeAttribute("aria-current");
    });
  }

  var sections = Array.prototype.slice.call(d.querySelectorAll("main section[id]"));
  if ("IntersectionObserver" in window && sections.length) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          if (en.target.id === "atas") {
            clearCurrent(); // masih di hero → tidak ada link yang aktif
            return;
          }
          var link = byId[en.target.id];
          if (link) {
            clearCurrent();
            link.setAttribute("aria-current", "location");
          }
        });
      },
      { rootMargin: "-45% 0px -50% 0px", threshold: 0 }
    );
    sections.forEach(function (s) {
      io.observe(s);
    });
  }

  /* ---------- Reveal: elemen muncul halus saat masuk layar ---------- */
  var reveals = Array.prototype.slice.call(d.querySelectorAll("[data-reveal]"));
  reveals.forEach(function (el) {
    el.style.setProperty("--reveal-delay", el.getAttribute("data-reveal-delay") || "0");
  });

  if ("IntersectionObserver" in window) {
    var ro = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add("in");
            ro.unobserve(en.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
    );
    reveals.forEach(function (el) {
      ro.observe(el);
    });
  } else {
    reveals.forEach(function (el) {
      el.classList.add("in");
    });
  }

  /* ---------- Kilau kartu projek mengikuti kursor (perangkat pointer saja) ---------- */
  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    var glowCards = Array.prototype.slice.call(d.querySelectorAll(".project-card"));
    glowCards.forEach(function (card) {
      card.addEventListener("mousemove", function (e) {
        var r = card.getBoundingClientRect();
        if (!r.width || !r.height) return;
        card.style.setProperty("--mx", (((e.clientX - r.left) / r.width) * 100).toFixed(1) + "%");
        card.style.setProperty("--my", (((e.clientY - r.top) / r.height) * 100).toFixed(1) + "%");
      });
    });
  }
})();

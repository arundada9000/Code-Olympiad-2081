/* ===========================================================
   Code Olympiad 2081 - Shared page interactions (iOS HIG)
   Theme switch, scroll progress, reveal, counters, segmented
   control, search, bottom sheet, hover glow, haptics, scroll-top.
   Everything is progressive: pages opt in via data-attributes.
   =========================================================== */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function haptic(pattern) {
    if (navigator.vibrate) {
      try {
        navigator.vibrate(pattern);
      } catch (e) {
        /* ignore */
      }
    }
  }

  /* ---------- Theme ---------- */
  var THEME_KEY = "co-theme";
  var root = document.documentElement;

  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", String(theme === "light"));
      btn.setAttribute(
        "aria-label",
        theme === "light" ? "Switch to dark theme" : "Switch to light theme"
      );
    });
  }

  var stored = null;
  try {
    stored = localStorage.getItem(THEME_KEY);
  } catch (e) {
    /* ignore */
  }
  applyTheme(stored === "light" ? "light" : "dark");

  document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
      applyTheme(next);
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch (e) {
        /* ignore */
      }
      haptic(8);
    });
  });

  /* ---------- Scroll progress + scroll-to-top ---------- */
  var progress = document.querySelector("[data-scroll-progress]");
  var toTop = document.querySelector("[data-to-top]");

  function onScroll() {
    var doc = document.documentElement;
    var max = doc.scrollHeight - doc.clientHeight;
    var ratio = max > 0 ? doc.scrollTop / max : 0;
    if (progress) progress.style.transform = "scaleX(" + ratio + ")";
    if (toTop) toTop.classList.toggle("is-visible", doc.scrollTop > 480);
  }

  var ticking = false;
  window.addEventListener(
    "scroll",
    function () {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(function () {
          onScroll();
          ticking = false;
        });
      }
    },
    { passive: true }
  );
  onScroll();

  if (toTop) {
    toTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
      haptic(8);
    });
  }

  /* ---------- Reveal on scroll ---------- */
  var revealEls = document.querySelectorAll(".reveal");
  if (!reduceMotion && "IntersectionObserver" in window && revealEls.length) {
    var revealObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -60px 0px", threshold: 0.08 }
    );
    revealEls.forEach(function (el) {
      revealObserver.observe(el);
    });
  } else {
    revealEls.forEach(function (el) {
      el.classList.add("is-visible");
    });
  }

  /* ---------- Count up ---------- */
  var counters = document.querySelectorAll("[data-count-to]");
  if (counters.length) {
    var runCount = function (el) {
      var target = parseFloat(el.getAttribute("data-count-to")) || 0;
      var suffix = el.getAttribute("data-count-suffix") || "";
      if (reduceMotion) {
        el.textContent = target + suffix;
        return;
      }
      var start = null;
      var duration = 1100;
      var step = function (ts) {
        if (start === null) start = ts;
        var p = Math.min((ts - start) / duration, 1);
        var eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(target * eased) + suffix;
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };

    if ("IntersectionObserver" in window) {
      var countObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              runCount(entry.target);
              countObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.5 }
      );
      counters.forEach(function (el) {
        countObserver.observe(el);
      });
    } else {
      counters.forEach(runCount);
    }
  }

  /* ---------- Segmented control ---------- */
  document.querySelectorAll("[data-segmented]").forEach(function (group) {
    var thumb = group.querySelector(".segmented__thumb");
    var buttons = Array.prototype.slice.call(
      group.querySelectorAll(".segmented__btn")
    );

    function moveThumb(btn, animate) {
      if (!thumb || !btn) return;
      var prev = thumb.style.transition;
      if (!animate) thumb.style.transition = "none";
      thumb.style.width = btn.offsetWidth + "px";
      thumb.style.transform = "translateX(" + btn.offsetLeft + "px)";
      if (!animate) {
        void thumb.offsetWidth;
        thumb.style.transition = prev;
      }
    }

    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        buttons.forEach(function (b) {
          b.setAttribute("aria-selected", "false");
        });
        btn.setAttribute("aria-selected", "true");
        moveThumb(btn, true);
        haptic(6);
        group.dispatchEvent(
          new CustomEvent("segmentchange", {
            detail: { value: btn.getAttribute("data-value") },
          })
        );
      });
    });

    window.addEventListener("resize", function () {
      var active = group.querySelector('[aria-selected="true"]');
      moveThumb(active, false);
    });

    var initial = group.querySelector('[aria-selected="true"]') || buttons[0];
    requestAnimationFrame(function () {
      moveThumb(initial, false);
    });
  });

  /* ---------- Roster filter + search ---------- */
  var roster = document.querySelector("[data-roster]");
  if (roster) {
    var members = Array.prototype.slice.call(
      roster.querySelectorAll("[data-member]")
    );
    var empty = document.querySelector("[data-roster-empty]");
    var search = document.querySelector("[data-search]");
    var currentSegment = "all";

    function applyFilters() {
      var query = search ? search.value.trim().toLowerCase() : "";
      var visible = 0;

      members.forEach(function (card) {
        var role = card.getAttribute("data-group") || "";
        var haystack = (
          card.getAttribute("data-search-text") || ""
        ).toLowerCase();
        var matchesSegment =
          currentSegment === "all" || role === currentSegment;
        var matchesQuery = !query || haystack.indexOf(query) !== -1;
        var show = matchesSegment && matchesQuery;
        card.classList.toggle("is-hidden", !show);
        if (show) visible++;
      });

      roster.querySelectorAll("[data-tier]").forEach(function (tier) {
        var any = tier.querySelector("[data-member]:not(.is-hidden)");
        tier.classList.toggle("is-hidden", !any);
      });

      var countEl = document.querySelector("[data-roster-count]");
      if (countEl) countEl.textContent = visible + " / " + members.length;

      if (empty) empty.classList.toggle("is-hidden", visible > 0);
    }

    var segmented = document.querySelector("[data-segmented]");
    if (segmented) {
      segmented.addEventListener("segmentchange", function (e) {
        currentSegment = e.detail.value;
        applyFilters();
      });
    }

    if (search) {
      search.addEventListener("input", applyFilters);
    }
  }

  /* ---------- Bottom sheet ---------- */
  var sheet = document.querySelector("[data-sheet]");
  var scrim = document.querySelector("[data-sheet-scrim]");

  function openSheet(buildContent) {
    if (!sheet) return;
    if (typeof buildContent === "function") buildContent();
    sheet.classList.add("is-open");
    if (scrim) scrim.classList.add("is-open");
    document.body.classList.add("no-scroll");
    sheet.setAttribute("aria-hidden", "false");
    var closeBtn = sheet.querySelector("[data-sheet-close]");
    if (closeBtn) closeBtn.focus({ preventScroll: true });
  }

  function closeSheet() {
    if (!sheet) return;
    sheet.classList.remove("is-open");
    if (scrim) scrim.classList.remove("is-open");
    document.body.classList.remove("no-scroll");
    sheet.setAttribute("aria-hidden", "true");
  }

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeSheet();
  });

  if (scrim) scrim.addEventListener("click", closeSheet);
  if (sheet) {
    sheet.querySelectorAll("[data-sheet-close]").forEach(function (btn) {
      btn.addEventListener("click", closeSheet);
    });
  }

  window.__openSheet = openSheet;
  window.__closeSheet = closeSheet;

  /* ---------- Card hover glow (cursor-follow, no tilt) ---------- */
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)")
    .matches;

  if (finePointer && !reduceMotion) {
    document.querySelectorAll("[data-glow]").forEach(function (card) {
      card.addEventListener("pointermove", function (e) {
        var rect = card.getBoundingClientRect();
        card.style.setProperty(
          "--mx",
          (((e.clientX - rect.left) / rect.width) * 100).toFixed(1) + "%"
        );
        card.style.setProperty(
          "--my",
          (((e.clientY - rect.top) / rect.height) * 100).toFixed(1) + "%"
        );
      });
    });
  }
})();

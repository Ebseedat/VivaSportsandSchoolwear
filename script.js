/* ==========================================================================
   Viva Sports & School Wear — Interactive UI & Motion Controller
   ========================================================================== */

(function () {
  "use strict";

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ------------------------------------------------------------------------
     1. Scroll Progress Bar & Sticky Header State
     ------------------------------------------------------------------------ */
  const header = document.querySelector(".site-header");
  const progressBar = document.querySelector(".scroll-progress__bar");

  let scrollTicking = false;
  function onScroll() {
    if (scrollTicking) return;
    scrollTicking = true;
    window.requestAnimationFrame(() => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      if (header) {
        header.classList.toggle("is-scrolled", scrollTop > 18);
      }
      if (progressBar) {
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
        progressBar.style.width = pct.toFixed(2) + "%";
      }
      scrollTicking = false;
    });
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ------------------------------------------------------------------------
     2. Mobile Navigation Drawer
     ------------------------------------------------------------------------ */
  const menuToggle = document.querySelector(".menu-toggle");
  const mobileDrawer = document.querySelector(".mobile-drawer");
  const drawerBackdrop = document.querySelector(".mobile-drawer__backdrop");

  function setDrawerOpen(isOpen) {
    if (!menuToggle || !mobileDrawer) return;
    menuToggle.setAttribute("aria-expanded", String(isOpen));
    mobileDrawer.classList.toggle("is-open", isOpen);
    mobileDrawer.setAttribute("aria-hidden", String(!isOpen));
    document.body.style.overflow = isOpen ? "hidden" : "";
  }

  if (menuToggle && mobileDrawer) {
    menuToggle.addEventListener("click", () => {
      const open = menuToggle.getAttribute("aria-expanded") !== "true";
      setDrawerOpen(open);
    });

    if (drawerBackdrop) {
      drawerBackdrop.addEventListener("click", () => setDrawerOpen(false));
    }

    mobileDrawer.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setDrawerOpen(false));
    });

    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && mobileDrawer.classList.contains("is-open")) {
        setDrawerOpen(false);
        menuToggle.focus();
      }
    });
  }

  /* ------------------------------------------------------------------------
     3. Scroll-Triggered Reveal Animations
     ------------------------------------------------------------------------ */
  const revealEls = document.querySelectorAll("[data-reveal]");

  if (revealEls.length > 0) {
    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
      revealEls.forEach((el) => el.classList.add("is-revealed"));
    } else {
      const revealObserver = new IntersectionObserver(
        (entries, observer) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add("is-revealed");
            observer.unobserve(entry.target);
          });
        },
        {
          rootMargin: "0px 0px -6% 0px",
          threshold: 0.08,
        }
      );

      revealEls.forEach((el) => {
        const delay = el.getAttribute("data-reveal-delay");
        if (delay) {
          el.style.setProperty("--reveal-delay", delay + "ms");
        }
        revealObserver.observe(el);
      });
    }
  }

  /* ------------------------------------------------------------------------
     4. Live South African Trading Hours Status (Africa/Johannesburg)
     ------------------------------------------------------------------------ */
  function getSouthAfricaNow() {
    try {
      const parts = new Intl.DateTimeFormat("en-ZA", {
        timeZone: "Africa/Johannesburg",
        weekday: "long",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).formatToParts(new Date());

      const map = {};
      parts.forEach((p) => {
        map[p.type] = p.value;
      });
      const hour = parseInt(map.hour, 10) % 24;
      const minute = parseInt(map.minute, 10);
      return {
        weekday: map.weekday,
        minutes: hour * 60 + minute,
      };
    } catch {
      const d = new Date();
      const names = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
      return {
        weekday: names[d.getDay()],
        minutes: d.getHours() * 60 + d.getMinutes(),
      };
    }
  }

  function evaluateStoreStatus() {
    const { weekday, minutes } = getSouthAfricaNow();
    const m = minutes;

    if (weekday === "Sunday") {
      return { open: false, text: "Closed today · Opens Mon 9am", weekday };
    }

    if (weekday === "Saturday") {
      if (m >= 540 && m < 780) {
        return { open: true, text: "Open now · Closes 1pm", weekday };
      }
      if (m < 540) {
        return { open: false, text: "Opens today at 9am", weekday };
      }
      return { open: false, text: "Closed · Opens Mon 9am", weekday };
    }

    if (weekday === "Friday") {
      if (m >= 540 && m < 720) {
        return { open: true, text: "Open now · Lunch break 12pm", weekday };
      }
      if (m >= 720 && m < 840) {
        return { open: false, text: "Midday break · Reopens 2pm", weekday };
      }
      if (m >= 840 && m < 960) {
        return { open: true, text: "Open now · Closes 4pm", weekday };
      }
      if (m < 540) {
        return { open: false, text: "Opens today at 9am", weekday };
      }
      return { open: false, text: "Closed · Opens Sat 9am", weekday };
    }

    // Monday - Thursday: 9am - 4pm
    if (m >= 540 && m < 960) {
      return { open: true, text: "Open now · Closes 4pm", weekday };
    }
    if (m < 540) {
      return { open: false, text: "Opens today at 9am", weekday };
    }
    return { open: false, text: "Closed · Opens tomorrow 9am", weekday };
  }

  const statusTargets = document.querySelectorAll("[data-store-status]");
  const hourRows = document.querySelectorAll("[data-day]");

  if (statusTargets.length > 0 || hourRows.length > 0) {
    const status = evaluateStoreStatus();

    statusTargets.forEach((el) => {
      const theme = el.getAttribute("data-status-theme") || "dark";
      el.classList.remove(
        "status-pill--open",
        "status-pill--closed",
        "status-pill--open-light",
        "status-pill--closed-light"
      );
      if (theme === "light") {
        el.classList.add(status.open ? "status-pill--open-light" : "status-pill--closed-light");
      } else {
        el.classList.add(status.open ? "status-pill--open" : "status-pill--closed");
      }
      const label = el.querySelector("[data-status-text]");
      if (label) {
        label.textContent = status.text;
      }
    });

    hourRows.forEach((row) => {
      const day = row.getAttribute("data-day");
      if (day === status.weekday) {
        row.classList.add("is-today");
        const dayEl = row.querySelector(".hours-list__day");
        if (dayEl && !dayEl.querySelector(".hours-list__today-tag")) {
          const badge = document.createElement("span");
          badge.className = "hours-list__today-tag";
          badge.textContent = "Today";
          dayEl.appendChild(badge);
        }
      }
    });
  }

  /* ------------------------------------------------------------------------
     5. Copy-to-Clipboard & Toast Notification
     ------------------------------------------------------------------------ */
  let toastEl = document.querySelector(".toast");
  let toastTimer = null;

  function showToast(message) {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "toast";
      toastEl.setAttribute("role", "status");
      toastEl.setAttribute("aria-live", "polite");
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = message;
    toastEl.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastEl.classList.remove("is-visible");
    }, 2400);
  }

  document.querySelectorAll("[data-copy]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const text = btn.getAttribute("data-copy");
      const label = btn.getAttribute("data-copy-label") || "Copied to clipboard";
      if (!text) return;
      try {
        await navigator.clipboard.writeText(text);
        showToast(label);
      } catch {
        const temp = document.createElement("textarea");
        temp.value = text;
        temp.style.position = "fixed";
        temp.style.opacity = "0";
        document.body.appendChild(temp);
        temp.select();
        document.execCommand("copy");
        document.body.removeChild(temp);
        showToast(label);
      }
    });
  });

  /* ------------------------------------------------------------------------
     6. Filterable Catalogs (Schools, Brands, Gallery)
     ------------------------------------------------------------------------ */
  const filterRoot = document.querySelector("[data-filter-root]");
  if (filterRoot) {
    const items = Array.from(filterRoot.querySelectorAll("[data-filter-item]"));
    const pills = Array.from(filterRoot.querySelectorAll("[data-filter-value]"));
    const searchInput = filterRoot.querySelector("[data-filter-search]");
    const clearBtn = filterRoot.querySelector("[data-filter-clear]");
    const countEl = filterRoot.querySelector("[data-filter-count]");
    const emptyEl = filterRoot.querySelector("[data-filter-empty]");
    const resetBtn = filterRoot.querySelector("[data-filter-reset]");

    let activeFilter = "all";
    let query = "";

    function applyFilter() {
      let visibleCount = 0;
      const q = query.trim().toLowerCase();

      items.forEach((item) => {
        const name = (item.getAttribute("data-name") || "").toLowerCase();
        const group = (item.getAttribute("data-group") || "").toLowerCase();

        const matchesFilter = activeFilter === "all" || group.split(" ").includes(activeFilter);
        const matchesQuery = !q || name.includes(q);
        const show = matchesFilter && matchesQuery;

        item.classList.toggle("is-hidden", !show);
        if (show) {
          visibleCount += 1;
          // Ensure revealed immediately if filtered into view
          item.classList.add("is-revealed");
        }
      });

      if (countEl) {
        const noun = countEl.getAttribute("data-noun") || "items";
        const singular = countEl.getAttribute("data-singular") || "item";
        countEl.textContent = `Showing ${visibleCount} of ${items.length} ${visibleCount === 1 ? singular : noun}`;
      }

      if (emptyEl) {
        emptyEl.classList.toggle("is-visible", visibleCount === 0);
      }

      if (clearBtn) {
        clearBtn.classList.toggle("is-visible", query.length > 0);
      }
    }

    pills.forEach((pill) => {
      pill.addEventListener("click", () => {
        activeFilter = (pill.getAttribute("data-filter-value") || "all").toLowerCase();
        pills.forEach((p) => {
          const isCurrent = p === pill;
          p.classList.toggle("is-active", isCurrent);
          p.setAttribute("aria-pressed", String(isCurrent));
        });
        applyFilter();
      });
    });

    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        query = e.target.value;
        applyFilter();
      });
    }

    if (clearBtn && searchInput) {
      clearBtn.addEventListener("click", () => {
        query = "";
        searchInput.value = "";
        searchInput.focus();
        applyFilter();
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        activeFilter = "all";
        query = "";
        if (searchInput) searchInput.value = "";
        pills.forEach((p) => {
          const isAll = p.getAttribute("data-filter-value") === "all";
          p.classList.toggle("is-active", isAll);
          p.setAttribute("aria-pressed", String(isAll));
        });
        applyFilter();
      });
    }

    applyFilter();
  }

  /* ------------------------------------------------------------------------
     7. Gallery Lightbox
     ------------------------------------------------------------------------ */
  const lightbox = document.querySelector("[data-lightbox]");
  const galleryTriggers = Array.from(document.querySelectorAll("[data-lightbox-trigger]"));

  if (lightbox && galleryTriggers.length > 0) {
    const imgEl = lightbox.querySelector("[data-lightbox-img]");
    const titleEl = lightbox.querySelector("[data-lightbox-title]");
    const counterEl = lightbox.querySelector("[data-lightbox-counter]");
    const prevBtn = lightbox.querySelector("[data-lightbox-prev]");
    const nextBtn = lightbox.querySelector("[data-lightbox-next]");
    const closeBtn = lightbox.querySelector("[data-lightbox-close]");

    let activeIndex = 0;
    let visibleList = [];
    let lastFocused = null;

    function getVisibleTriggers() {
      return galleryTriggers.filter((el) => !el.classList.contains("is-hidden"));
    }

    function renderLightbox() {
      const item = visibleList[activeIndex];
      if (!item) return;
      const src = item.getAttribute("data-src");
      const title = item.getAttribute("data-title") || "";
      if (imgEl && src) {
        imgEl.src = src;
        imgEl.alt = title;
      }
      if (titleEl) titleEl.textContent = title;
      if (counterEl) counterEl.textContent = `${activeIndex + 1} / ${visibleList.length}`;
    }

    function openLightbox(trigger) {
      visibleList = getVisibleTriggers();
      activeIndex = Math.max(0, visibleList.indexOf(trigger));
      lastFocused = document.activeElement;
      renderLightbox();
      lightbox.classList.add("is-open");
      lightbox.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
      if (closeBtn) closeBtn.focus();
    }

    function closeLightbox() {
      lightbox.classList.remove("is-open");
      lightbox.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
      if (lastFocused && typeof lastFocused.focus === "function") {
        lastFocused.focus();
      }
    }

    function step(delta) {
      if (visibleList.length === 0) return;
      activeIndex = (activeIndex + delta + visibleList.length) % visibleList.length;
      renderLightbox();
    }

    galleryTriggers.forEach((trigger) => {
      trigger.addEventListener("click", () => openLightbox(trigger));
    });

    if (prevBtn) prevBtn.addEventListener("click", () => step(-1));
    if (nextBtn) nextBtn.addEventListener("click", () => step(1));
    if (closeBtn) closeBtn.addEventListener("click", closeLightbox);

    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox) closeLightbox();
    });

    window.addEventListener("keydown", (e) => {
      if (!lightbox.classList.contains("is-open")) return;
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") step(-1);
      if (e.key === "ArrowRight") step(1);
    });
  }

  /* ------------------------------------------------------------------------
     8. Dynamic Footer Copyright Year
     ------------------------------------------------------------------------ */
  const yearEls = document.querySelectorAll("[data-current-year]");
  if (yearEls.length > 0) {
    let currentYear = String(new Date().getFullYear());
    try {
      currentYear = new Intl.DateTimeFormat("en-ZA", {
        timeZone: "Africa/Johannesburg",
        year: "numeric",
      }).format(new Date());
    } catch {
      // Fallback to local year
    }
    yearEls.forEach((el) => {
      el.textContent = currentYear;
    });
  }
})();

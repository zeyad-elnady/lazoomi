/* ==========================================================================
   SIRAD AGENCY × LAZOOMI — Kinetic Fixed-Viewport Presentation Engine
   ========================================================================== */

// ============================================================================
// 1. إعدادات التواصل الخاصة بـ Sirad Agency (استبدل الرقم برقم الوكالة الفعلي)
// ============================================================================
const AGENCY_CONTACT = {
  // رقم الواتساب بصيغة دولية بدون علامة + (مثال مصر: "2010XXXXXXXX")
  whatsappNumber: "201000000000",
  // رقم الاتصال الهاتفي المباشر
  phoneNumber: "+201000000000"
};

// ============================================================================
// 2. إعدادات الوسائط وملفات إنستجرام (MEDIA_CONFIG)
// - ضع فيديو ريل لازومي باسم hero-video.mp4 داخل مجلد assets/instagram/
//   ليعمل تلقائياً كخلفية سينمائية مستمرة طوال شرائح العرض التقديمي.
// - أي صور (.jpg / .png / .webp) أو فيديوهات (.mp4 / .mov / .webm) تضعها داخل
//   assets/instagram/ يتم اكتشافها تلقائياً على Live Server وعرضها في شريحة المعرض.
// ============================================================================
const MEDIA_CONFIG = {
  heroVideo: "assets/instagram/hero-video.mp4",
  instagramReelUrl: "https://www.instagram.com/reel/DBELOauMRxh/",
  autoDiscoverFolder: "assets/instagram/",

  // للاستضافات الثابتة (Vercel / GitHub Pages) يمكنك إدراج ملفاتك الإضافية هنا:
  instagramItems: [
    // { src: "assets/instagram/photo-1.jpg", type: "image", category: "brand", title: "فواحة لازومي", caption: "@lazoomi.eg" }
  ],

  showcaseItems: [
    {
      src: "assets/editorial/diffuser-travertine.jpg",
      type: "image",
      category: "brand",
      title: "الفواحات المنزلية والأعواد العطرية",
      caption: "متابعة دقيقة لأرصدة الزجاجات والأعواد ومعدلات السحب لكل رائحة."
    },
    {
      src: "assets/editorial/system-plate-orders.svg",
      type: "image",
      category: "system",
      title: "سجل الطلبات الموحد — الموقع والـ DM",
      caption: "واجهة تشغيل مركزية تجمع طلبات المتجر ورسائل إنستجرام والواتساب."
    },
    {
      src: "assets/editorial/amber-refill-oils.jpg",
      type: "image",
      category: "brand",
      title: "الزيوت العطرية وعبوات الـ Refill",
      caption: "تذكير تلقائي بمواعيد تجديد العبوات للعملاء الأفراد والشركات."
    },
    {
      src: "assets/editorial/system-plate-inventory.svg",
      type: "image",
      category: "system",
      title: "دفتر أرصدة المخزون والتقارير المالية",
      caption: "خصم فوري مع كل طلب، تنبيهات مبكرة قبل النفاد، وسجل نشاط كامل."
    },
    {
      src: "assets/editorial/car-diffuser-sandstone.jpg",
      type: "image",
      category: "brand",
      title: "فواحات السيارة والباقات المجمعة",
      caption: "إدارة مرنة للأحجام المختلفة (100ml / 50ml) والباقات."
    }
  ]
};

(function () {
  "use strict";

  const EASE_CINEMA = "cubic-bezier(0.16, 1, 0.3, 1)";
  const VIDEO_EXT_RE = /\.(mp4|mov|webm)(\?.*)?$/i;
  const IMAGE_EXT_RE = /\.(jpe?g|png|webp|avif)(\?.*)?$/i;
  const prefersReducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // --------------------------------------------------------------------------
  // Helpers: Local Media Probing & assets/instagram/ Auto-Discovery
  // --------------------------------------------------------------------------
  async function checkFileExists(url) {
    if (!url) return false;
    try {
      const res = await fetch(url, { method: "HEAD", cache: "no-cache" });
      if (!res.ok) return false;
      const ct = (res.headers.get("content-type") || "").toLowerCase();
      if (ct.includes("text/html")) return false;
      return true;
    } catch (_) {
      return false;
    }
  }

  async function discoverInstagramFolderFiles() {
    const folder = MEDIA_CONFIG.autoDiscoverFolder || "assets/instagram/";
    const discovered = { videos: [], images: [] };
    try {
      const res = await fetch(folder, { cache: "no-cache" });
      if (!res.ok) return discovered;
      const ct = (res.headers.get("content-type") || "").toLowerCase();
      if (!ct.includes("text/html")) return discovered;

      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, "text/html");
      doc.querySelectorAll("a[href]").forEach((a) => {
        const rawHref = a.getAttribute("href") || "";
        if (!rawHref || rawHref.startsWith("?") || rawHref.startsWith("../") || rawHref === "/") return;
        const cleanHref = decodeURIComponent(rawHref.split("?")[0].split("#")[0]);
        const fileName = cleanHref.split("/").filter(Boolean).pop();
        if (!fileName || fileName.startsWith(".")) return;

        const fullPath = folder.replace(/\/?$/, "/") + fileName;
        if (VIDEO_EXT_RE.test(fileName)) {
          if (!discovered.videos.includes(fullPath)) discovered.videos.push(fullPath);
        } else if (IMAGE_EXT_RE.test(fileName)) {
          if (!discovered.images.includes(fullPath)) discovered.images.push(fullPath);
        }
      });
    } catch (_) {
      // Static host without directory index — falls back to MEDIA_CONFIG
    }
    return discovered;
  }

  // --------------------------------------------------------------------------
  // 1. Persistent Living Background Video & Subtle Pointer Parallax
  // --------------------------------------------------------------------------
  async function initPersistentCanvas(discovered) {
    const videoEl = document.getElementById("heroVideo");
    const controlsBar = document.getElementById("heroVideoControls");
    const playBtn = document.getElementById("heroPlayToggle");
    const playLabel = document.getElementById("heroPlayLabel");
    const muteBtn = document.getElementById("heroMuteToggle");
    const muteLabel = document.getElementById("heroMuteLabel");
    const persistentCanvas = document.getElementById("persistentCanvas");

    // Subtle 3D Mouse Parallax on the persistent canvas container
    if (persistentCanvas && !prefersReducedMotion) {
      let targetX = 0;
      let targetY = 0;
      let currX = 0;
      let currY = 0;
      let rafActive = false;

      function tickParallax() {
        currX += (targetX - currX) * 0.07;
        currY += (targetY - currY) * 0.07;
        persistentCanvas.style.transform = `translate3d(${currX.toFixed(2)}px, ${currY.toFixed(2)}px, 0) scale(1.02)`;
        if (Math.abs(targetX - currX) > 0.05 || Math.abs(targetY - currY) > 0.05) {
          requestAnimationFrame(tickParallax);
        } else {
          rafActive = false;
        }
      }

      window.addEventListener(
        "mousemove",
        (e) => {
          const nx = e.clientX / window.innerWidth - 0.5;
          const ny = e.clientY / window.innerHeight - 0.5;
          targetX = -nx * 14;
          targetY = -ny * 10;
          if (!rafActive) {
            rafActive = true;
            requestAnimationFrame(tickParallax);
          }
        },
        { passive: true }
      );
    }

    if (!videoEl) return;

    let chosenVideo = "";
    if (await checkFileExists(MEDIA_CONFIG.heroVideo)) {
      chosenVideo = MEDIA_CONFIG.heroVideo;
    } else if (discovered.videos.length > 0) {
      chosenVideo = discovered.videos[0];
    } else {
      const configuredVid = (MEDIA_CONFIG.instagramItems || []).find((i) => i.type === "video");
      if (configuredVid && (await checkFileExists(configuredVid.src))) {
        chosenVideo = configuredVid.src;
      }
    }

    if (!chosenVideo) return;

    videoEl.src = chosenVideo;
    videoEl.muted = true;

    videoEl.addEventListener("loadeddata", () => {
      document.body.classList.add("has-hero-video");
      if (controlsBar) controlsBar.removeAttribute("hidden");
      videoEl.play().catch(() => {});
    });

    if (playBtn && playLabel) {
      playBtn.addEventListener("click", () => {
        if (videoEl.paused) {
          videoEl.play();
          playLabel.textContent = "إيقاف";
        } else {
          videoEl.pause();
          playLabel.textContent = "تشغيل";
        }
      });
    }

    if (muteBtn && muteLabel) {
      muteBtn.addEventListener("click", () => {
        videoEl.muted = !videoEl.muted;
        muteLabel.textContent = videoEl.muted ? "الصوت" : "كتم";
      });
    }
  }

  // --------------------------------------------------------------------------
  // 2. Kinetic Fixed-Screen Presentation Deck Engine (index.html)
  // --------------------------------------------------------------------------
  function initPresentationDeck() {
    const viewport = document.getElementById("slidesViewport");
    if (!viewport) return;

    const slides = Array.from(viewport.querySelectorAll(".deck-slide"));
    const total = slides.length;
    if (!total) return;

    const chapterBtns = Array.from(document.querySelectorAll(".chapter-btn[data-goto]"));
    const railDots = Array.from(document.querySelectorAll(".rail-dot[data-goto]"));
    const gotoTriggers = Array.from(document.querySelectorAll("[data-goto]"));
    const prevBtn = document.getElementById("prevSlideBtn");
    const nextBtn = document.getElementById("nextSlideBtn");
    const fractionEl = document.getElementById("hudSlideFraction");
    const progressFill = document.getElementById("deckProgressFill");
    const scrollCueText = document.getElementById("scrollCueText");
    const mobileBtn = document.getElementById("mobileChaptersBtn");
    const mobileDrawer = document.getElementById("mobileChaptersDrawer");

    // Map legacy hash anchors (#vision, #architecture, etc.) to slide index
    const hashMap = {
      "#top": 0,
      "#0": 0,
      "#vision": 1,
      "#1": 1,
      "#architecture": 2,
      "#2": 2,
      "#workflow": 3,
      "#3": 3,
      "#application": 4,
      "#pwa": 4,
      "#4": 4,
      "#world": 5,
      "#gallery": 5,
      "#5": 5,
      "#start": 6,
      "#6": 6
    };

    let currentIndex = 0;
    const initialHash = (window.location.hash || "").toLowerCase();
    if (Object.prototype.hasOwnProperty.call(hashMap, initialHash)) {
      currentIndex = hashMap[initialHash];
    }

    let isTransitioning = false;
    let wheelCooldownUntil = 0;
    let wheelAccum = 0;
    let lastWheelTime = 0;

    function syncHud(idx) {
      document.body.dataset.slide = String(idx);

      if (fractionEl) {
        fractionEl.textContent = `${String(idx).padStart(2, "0")} / ${String(total - 1).padStart(2, "0")}`;
      }

      if (progressFill) {
        const pct = ((idx + 1) / total) * 100;
        progressFill.style.width = `${pct.toFixed(2)}%`;
      }

      chapterBtns.forEach((btn) => {
        btn.classList.toggle("is-active", Number(btn.dataset.goto) === idx);
      });

      railDots.forEach((dot) => {
        dot.classList.toggle("is-active", Number(dot.dataset.goto) === idx);
      });

      if (prevBtn) prevBtn.disabled = idx === 0;
      if (nextBtn) nextBtn.disabled = idx === total - 1;

      if (scrollCueText) {
        const isMobile = window.innerWidth <= 760;
        if (idx === total - 1) {
          scrollCueText.textContent = isMobile
            ? "نهاية العرض — اضغط (هيا بنا)"
            : "نهاية العرض — اضغط (هيا بنا) لبدء التنفيذ";
        } else {
          scrollCueText.textContent = isMobile
            ? "اسحب للتنقل بين الشرائح"
            : "مرّر للأسفل أو استخدم الأسهم للتنقل بين الشرائح";
        }
      }
    }

    // Animate individual slide elements IN with direction-aware kinetic choreography
    function animateSlideIn(slideEl, dir) {
      if (prefersReducedMotion || !slideEl.animate) return;

      const lines = Array.from(slideEl.querySelectorAll('[data-anim="line"]'));
      const masks = Array.from(slideEl.querySelectorAll('[data-anim="mask"]'));
      const panels = Array.from(slideEl.querySelectorAll('[data-anim="panel"]'));

      lines.forEach((line, i) => {
        line.animate(
          [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }],
          { duration: 680, delay: 80 + i * 60, easing: EASE_CINEMA, fill: "both" }
        );
      });

      masks.forEach((el, i) => {
        el.animate(
          [
            { transform: `translate3d(0, ${dir * 95}%, 0)`, opacity: 0 },
            { transform: "translate3d(0, 0%, 0)", opacity: 1 }
          ],
          { duration: 780, delay: 70 + i * 75, easing: EASE_CINEMA, fill: "both" }
        );
      });

      panels.forEach((panel, i) => {
        panel.animate(
          [
            {
              transform: `translate3d(0, ${dir * 34}px, 0)`,
              opacity: 0,
              filter: "blur(7px)"
            },
            {
              transform: "translate3d(0, 0px, 0)",
              opacity: 1,
              filter: "blur(0px)"
            }
          ],
          { duration: 840, delay: 170 + i * 95, easing: EASE_CINEMA, fill: "both" }
        );
      });
    }

    // Animate outgoing slide elements OUT smoothly
    function animateSlideOut(slideEl, dir) {
      if (prefersReducedMotion || !slideEl.animate) {
        return Promise.resolve();
      }

      const targets = Array.from(
        slideEl.querySelectorAll('[data-anim="mask"], [data-anim="panel"]')
      );

      if (!targets.length) {
        return slideEl.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: 320,
          easing: "ease-out"
        }).finished;
      }

      const animations = targets.map((el, i) =>
        el.animate(
          [
            { transform: "translate3d(0, 0px, 0)", opacity: 1, filter: "blur(0px)" },
            {
              transform: `translate3d(0, ${-dir * 32}px, 0)`,
              opacity: 0,
              filter: "blur(5px)"
            }
          ],
          {
            duration: 380,
            delay: Math.min(i * 22, 110),
            easing: "cubic-bezier(0.4, 0, 0.2, 1)",
            fill: "forwards"
          }
        )
      );

      return Promise.all(animations.map((a) => a.finished.catch(() => {})));
    }

    async function goToSlide(targetIdx) {
      const clamped = Math.max(0, Math.min(total - 1, targetIdx));
      if (clamped === currentIndex || isTransitioning) return;

      isTransitioning = true;
      const dir = clamped > currentIndex ? 1 : -1;
      const outgoing = slides[currentIndex];
      const incoming = slides[clamped];

      // Start camera pan immediately on persistent background
      currentIndex = clamped;
      syncHud(currentIndex);

      // Reset any subtle wheel-drag offset on outgoing inner container
      const outInner = outgoing.querySelector(".slide-inner");
      if (outInner) outInner.style.transform = "";

      await animateSlideOut(outgoing, dir);

      outgoing.classList.remove("is-active");
      // Clear finished fill-forwards animations on outgoing children so they reset cleanly
      outgoing
        .querySelectorAll('[data-anim="mask"], [data-anim="panel"], [data-anim="line"]')
        .forEach((el) => {
          if (el.getAnimations) el.getAnimations().forEach((a) => a.cancel());
        });

      incoming.classList.add("is-active");
      const inInner = incoming.querySelector(".slide-inner");
      if (inInner) inInner.scrollTop = 0;

      animateSlideIn(incoming, dir);

      // Unlock transition after incoming choreography settles
      setTimeout(() => {
        isTransitioning = false;
      }, 620);
    }

    // Boot initial slide state & play entrance animation
    slides.forEach((s, idx) => s.classList.toggle("is-active", idx === currentIndex));
    syncHud(currentIndex);
    requestAnimationFrame(() => animateSlideIn(slides[currentIndex], 1));

    // Wire all [data-goto] buttons (Top HUD, Side Rail, Cover CTA, Mobile Drawer)
    gotoTriggers.forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.goto);
        if (!Number.isNaN(idx)) {
          if (mobileDrawer && !mobileDrawer.hasAttribute("hidden")) {
            mobileDrawer.setAttribute("hidden", "");
            if (mobileBtn) mobileBtn.setAttribute("aria-expanded", "false");
          }
          goToSlide(idx);
        }
      });
    });

    if (prevBtn) prevBtn.addEventListener("click", () => goToSlide(currentIndex - 1));
    if (nextBtn) nextBtn.addEventListener("click", () => goToSlide(currentIndex + 1));

    // Mobile Chapters Toggle
    if (mobileBtn && mobileDrawer) {
      mobileBtn.addEventListener("click", () => {
        const open = !mobileDrawer.hasAttribute("hidden");
        if (open) {
          mobileDrawer.setAttribute("hidden", "");
          mobileBtn.setAttribute("aria-expanded", "false");
        } else {
          mobileDrawer.removeAttribute("hidden");
          mobileBtn.setAttribute("aria-expanded", "true");
        }
      });
    }

    // Check if lightbox is open so wheel/keys don't change slides behind it
    function isLightboxOpen() {
      const lb = document.getElementById("editorialLightbox");
      return lb && !lb.hasAttribute("hidden");
    }

    // Check if an inner scrollable container can still scroll in direction
    function canInnerScroll(target, deltaY) {
      const activeInner = slides[currentIndex].querySelector(".slide-inner");
      if (!activeInner) return false;
      if (activeInner.scrollHeight <= activeInner.clientHeight + 2) return false;
      if (!activeInner.contains(target)) return false;

      if (deltaY > 0) {
        return activeInner.scrollTop + activeInner.clientHeight < activeInner.scrollHeight - 2;
      }
      return activeInner.scrollTop > 2;
    }

    // Wheel / MacBook Trackpad Scroll Gesture Engine with Tactile Drag Resistance
    window.addEventListener(
      "wheel",
      (e) => {
        if (isLightboxOpen()) return;
        // Allow horizontal scrolling inside filmstrip without changing vertical slides
        if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
        if (canInnerScroll(e.target, e.deltaY)) return;

        const now = performance.now();
        if (isTransitioning || now < wheelCooldownUntil) {
          wheelAccum = 0;
          return;
        }

        // Reset accumulator if user paused between gestures
        if (now - lastWheelTime > 220) {
          wheelAccum = 0;
        }
        lastWheelTime = now;
        wheelAccum += e.deltaY;

        // Subtle live pre-snap tactile parallax on current slide
        const activeInner = slides[currentIndex].querySelector(".slide-inner");
        if (activeInner && !prefersReducedMotion) {
          const dragOffset = Math.max(-14, Math.min(14, -wheelAccum * 0.22));
          activeInner.style.transition = "transform 0.12s ease-out";
          activeInner.style.transform = `translate3d(0, ${dragOffset.toFixed(1)}px, 0)`;
        }

        const THRESHOLD = 46;
        if (wheelAccum > THRESHOLD) {
          wheelAccum = 0;
          if (currentIndex < total - 1) {
            wheelCooldownUntil = now + 820;
            goToSlide(currentIndex + 1);
          } else if (activeInner) {
            activeInner.style.transform = "";
          }
        } else if (wheelAccum < -THRESHOLD) {
          wheelAccum = 0;
          if (currentIndex > 0) {
            wheelCooldownUntil = now + 820;
            goToSlide(currentIndex - 1);
          } else if (activeInner) {
            activeInner.style.transform = "";
          }
        } else if (activeInner) {
          clearTimeout(activeInner._snapBackTimer);
          activeInner._snapBackTimer = setTimeout(() => {
            activeInner.style.transition = "transform 0.35s ease";
            activeInner.style.transform = "";
          }, 140);
        }
      },
      { passive: true }
    );

    // Touch Swipe Gesture Support (Mobile & Tablet)
    let touchStartY = 0;
    let touchStartX = 0;
    let touchStartedAtTop = true;
    let touchStartedAtBottom = true;
    let touchHasInnerOverflow = false;
    let touchInsideHorizontalStrip = false;

    window.addEventListener(
      "touchstart",
      (e) => {
        if (!e.touches.length || isLightboxOpen()) return;
        touchStartY = e.touches[0].clientY;
        touchStartX = e.touches[0].clientX;
        const tgt = e.target;
        touchInsideHorizontalStrip = Boolean(
          tgt && tgt.closest && tgt.closest(".pillars-selector, .filmstrip-track")
        );

        const activeInner = slides[currentIndex].querySelector(".slide-inner");
        if (activeInner && activeInner.scrollHeight > activeInner.clientHeight + 4) {
          touchHasInnerOverflow = true;
          touchStartedAtTop = activeInner.scrollTop <= 3;
          touchStartedAtBottom =
            activeInner.scrollTop + activeInner.clientHeight >= activeInner.scrollHeight - 4;
        } else {
          touchHasInnerOverflow = false;
          touchStartedAtTop = true;
          touchStartedAtBottom = true;
        }
      },
      { passive: true }
    );

    window.addEventListener(
      "touchend",
      (e) => {
        if (!e.changedTouches.length || isLightboxOpen() || isTransitioning) return;
        const dy = touchStartY - e.changedTouches[0].clientY;
        const dx = touchStartX - e.changedTouches[0].clientX;

        // Ignore horizontal swipes (e.g., filmstrip / pillar tabs)
        if (Math.abs(dx) > Math.abs(dy)) return;
        if (touchInsideHorizontalStrip && Math.abs(dx) > 16) return;
        if (Math.abs(dy) < 48) return;

        if (dy > 0) {
          // Swiping up to go to next slide: only advance if not mid-scroll inside card
          if (touchHasInnerOverflow && !touchStartedAtBottom) return;
          goToSlide(currentIndex + 1);
        } else {
          // Swiping down to go to previous slide: only advance if already at top of card
          if (touchHasInnerOverflow && !touchStartedAtTop) return;
          goToSlide(currentIndex - 1);
        }
      },
      { passive: true }
    );

    // Keyboard Presentation Navigation
    window.addEventListener("keydown", (e) => {
      if (isLightboxOpen()) return;
      const tag = (e.target && e.target.tagName) || "";
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      if (e.key === "ArrowDown" || e.key === "PageDown" || e.key === " ") {
        e.preventDefault();
        goToSlide(currentIndex + 1);
      } else if (e.key === "ArrowUp" || e.key === "PageUp") {
        e.preventDefault();
        goToSlide(currentIndex - 1);
      } else if (e.key === "Home") {
        e.preventDefault();
        goToSlide(0);
      } else if (e.key === "End") {
        e.preventDefault();
        goToSlide(total - 1);
      }
    });
  }

  // --------------------------------------------------------------------------
  // 3. Slide 01 Interaction: Synchronized Pair Highlighting
  // --------------------------------------------------------------------------
  function initVisionPairs() {
    const items = document.querySelectorAll(".vision-list li[data-pair]");
    items.forEach((li) => {
      const pairId = li.dataset.pair;
      li.addEventListener("mouseenter", () => {
        items.forEach((other) => {
          other.classList.toggle("is-highlighted", other.dataset.pair === pairId);
        });
      });
      li.addEventListener("mouseleave", () => {
        items.forEach((other) => other.classList.remove("is-highlighted"));
      });
    });
  }

  // --------------------------------------------------------------------------
  // 4. Slide 02 Interaction: Animated 4-Pillar Architectural Switcher
  // --------------------------------------------------------------------------
  function initPillarsSwitcher() {
    const stage = document.getElementById("pillarDetailStage");
    const enTag = document.getElementById("pdEnTag");
    const titleEl = document.getElementById("pdTitle");
    const descEl = document.getElementById("pdDesc");
    const cardsWrap = document.getElementById("pdCards");
    const counterEl = document.getElementById("pdCounter");
    const prevPillarBtn = document.getElementById("pdPrevBtn");
    const nextPillarBtn = document.getElementById("pdNextBtn");
    const btns = Array.from(document.querySelectorAll(".p-select-btn[data-pillar-idx]"));

    if (!stage || !btns.length) return;

    const PILLARS_DATA = [
      {
        en: "ORDERS, SHIPPING CARRIERS & COD COLLECTION",
        title: "إدارة الطلبات، نوع شركة الشحن، وتحصيل الأموال",
        desc: "توحيد كافة طلبات لازومي من الموقع ورسائل الـ DM والواتساب، مع تحديد نوع شركة الشحن لكل أوردر ومتابعة تحصيل الفلوس (COD) من كل شركة شحن بدقة كاملة حتى الإيداع في خزينة الشركة.",
        cards: [
          { label: "توحيد القنوات والطلبات", text: "تسجيل منظم لطلبات الموقع والـ DM والواتساب في شاشة واحدة بدون ضياع أي عميل." },
          { label: "نوع شركة الشحن لكل طلب", text: "تحديد شركة الشحن أو المندوب لكل أوردر ومعرفة عدد الشحنات وحالتها لدى كل شركة." },
          { label: "متابعة تحصيل الأموال", text: "كشف حساب واضح للمبالغ المحصّلة وقيد التحصيل ورسوم الشحن والمرتجعات لكل شركة." }
        ]
      },
      {
        en: "SMART INVENTORY & REFILL CYCLE",
        title: "المخزون الذكي للفواحات والزيوت وإعادة التعبئة (Refill)",
        desc: "ضبط كامل لأرصدة أجهزة الفواحات، الزيوت العطرية بمختلف الأحجام والروائح، العبوات، وأعواد الفايبر، مع ربط المخزون بدورة إعادة التعبئة لزيادة المبيعات المتكررة.",
        cards: [
          { label: "خصم تلقائي فوري", text: "بمجرد تأكيد الطلب يُخصم الصنف ومكوناته تلقائياً من رصيد المخزن الفعلي." },
          { label: "تنبيهات النفاد المبكرة", text: "إشعارات استباقية قبل وصول أي زيت عطري أو جهاز إلى الحد الأدنى." },
          { label: "تذكير إعادة التعبئة (Refill)", text: "تنبيه فريق المبيعات بمواعيد انتهاء عبوات العملاء لتجديد الطلب." }
        ]
      },
      {
        en: "SALES ANALYTICS, FINANCE & EXCEL EXPORT",
        title: "إحصائيات المبيعات، الحسابات، واستخراج بيانات Excel",
        desc: "لوحة إحصائيات تفصيلية لمبيعات لازومي وأرباحها وأداء القنوات والمنتجات الأكثر طلباً، مع قيد آلي للإيرادات والمصروفات وإمكانية استخراج كافة البيانات على شكل ملفات إكسيل (Excel) بضغطة زر.",
        cards: [
          { label: "إحصائيات المبيعات والأداء", text: "تقارير تحليلية للمبيعات اليومية والشهرية وأكثر الروائح والفواحات طلباً." },
          { label: "استخراج البيانات Excel", text: "تصدير الطلبات، حسابات الشحن، العملاء، والجرد إلى شيتات Excel جاهزة فوراً." },
          { label: "صافي الأرباح والتكاليف", text: "احتساب فوري لصافي الربح بعد خصم تكلفة المنتجات والمصروفات والشحن." }
        ]
      },
      {
        en: "ROLE-BASED ACCESS & ACTIVITY LOG",
        title: "تسجيل دخول مستقل وصلاحيات محكمة لكل موظف",
        desc: "حوكمة داخلية تحمي بيانات لازومي المالية وقاعدة عملائها؛ حيث يعمل كل عضو في الفريق من خلال حسابه المستقل وضمن حدود صلاحياته الوظيفية فقط.",
        cards: [
          { label: "حسابات مستقلة للأقسام", text: "أدوار مخصصة للإدارة، المبيعات، الأوبريشن، المخازن، والحسابات." },
          { label: "حماية وعزل الصلاحيات", text: "كل موظف يرى ويتحكم فقط في القسم المخصص لعمله." },
          { label: "سجل النشاط (Activity Log)", text: "توثيق زمني يوضح كل خطوة تمت داخل النظام ومن قام بها وتوقيتها." }
        ]
      },
      {
        en: "100% BESPOKE CUSTOMIZATION FOR LAZOOMI",
        title: "تخصيص أي مميزات يحتاجها السيستم لأجلكم خصيصاً",
        desc: "المنظومة مبنية من الصفر خصيصاً لشركة لازومي وليست نظاماً جاهزاً مقيداً؛ مما يتيح إضافة وتفصيل أي مميزات أو تقارير أو مسارات عمل خاصة تحتاجونها الآن أو مستقبلاً.",
        cards: [
          { label: "مُصمَّم خصيصاً للازومي", text: "كل شاشة وكل خطوة مصممة لتطابق طريقة شغلكم الفعلية بدون أي تعقيد." },
          { label: "إضافة أي ميزة مخصصة", text: "مرونة كاملة لتطوير وتخصيص أي خاصية إضافية يطلبها فريق الإدارة." },
          { label: "قابلية توسع مستمرة", text: "البنية البرمجية جاهزة لإضافة فروع، خطوط إنتاج، أو تكاملات جديدة في أي وقت." }
        ]
      }
    ];

    let activeIdx = 0;

    async function selectPillar(nextIdx) {
      const wrapped = (nextIdx + PILLARS_DATA.length) % PILLARS_DATA.length;
      if (wrapped === activeIdx || !PILLARS_DATA[wrapped]) return;
      activeIdx = wrapped;

      btns.forEach((b) => {
        const isCurr = Number(b.dataset.pillarIdx) === activeIdx;
        b.classList.toggle("is-active", isCurr);
        b.setAttribute("aria-selected", String(isCurr));
      });

      if (counterEl) {
        counterEl.textContent = `الوحدة ${String(activeIdx + 1).padStart(2, "0")} من ${String(PILLARS_DATA.length).padStart(2, "0")}`;
      }

      if (!prefersReducedMotion && stage.animate) {
        await stage.animate(
          [
            { opacity: 1, transform: "translate3d(0, 0, 0)" },
            { opacity: 0, transform: "translate3d(0, -12px, 0)" }
          ],
          { duration: 180, easing: "ease-in" }
        ).finished;
      }

      const data = PILLARS_DATA[activeIdx];
      enTag.textContent = data.en;
      titleEl.textContent = data.title;
      descEl.textContent = data.desc;
      cardsWrap.innerHTML = data.cards
        .map(
          (c) => `
          <div class="pd-card">
            <span>${c.label}</span>
            <p>${c.text}</p>
          </div>
        `
        )
        .join("");

      if (!prefersReducedMotion && stage.animate) {
        stage.animate(
          [
            { opacity: 0, transform: "translate3d(0, 16px, 0)" },
            { opacity: 1, transform: "translate3d(0, 0, 0)" }
          ],
          { duration: 440, easing: EASE_CINEMA }
        );
      }
    }

    btns.forEach((btn) => {
      btn.addEventListener("click", () => {
        selectPillar(Number(btn.dataset.pillarIdx));
      });
    });

    if (prevPillarBtn) {
      prevPillarBtn.addEventListener("click", () => selectPillar(activeIdx - 1));
    }
    if (nextPillarBtn) {
      nextPillarBtn.addEventListener("click", () => selectPillar(activeIdx + 1));
    }
  }

  // --------------------------------------------------------------------------
  // 5. Slide 03 Interaction: Live Order Flow Cascade Simulation
  // --------------------------------------------------------------------------
  function initOrderFlowCascade() {
    const triggers = Array.from(document.querySelectorAll(".channel-trig[data-channel]"));
    const sourceBlock = document.getElementById("flowSourceBlock");
    const sourceTitle = document.getElementById("flowSourceTitle");
    const hubBlock = document.getElementById("flowHubBlock");
    const readout = document.getElementById("flowStatusReadout");
    const outCells = Array.from(document.querySelectorAll(".flow-out-cell"));

    if (!triggers.length || !sourceBlock || !hubBlock) return;

    let cascadeBusy = false;

    function runCascade(channelName) {
      if (cascadeBusy) return;
      cascadeBusy = true;

      sourceTitle.textContent = channelName;
      if (readout) readout.textContent = `جاري تمرير طلب وارد عبر: ${channelName}...`;

      sourceBlock.classList.add("is-lit");
      hubBlock.classList.remove("is-lit");
      outCells.forEach((c) => c.classList.remove("is-lit"));

      setTimeout(() => {
        hubBlock.classList.add("is-lit");
      }, 280);

      outCells.forEach((cell, i) => {
        setTimeout(() => {
          cell.classList.add("is-lit");
        }, 620 + i * 150);
      });

      setTimeout(() => {
        if (readout) {
          readout.textContent = `اكتمل التوجيه التلقائي لطلب (${channelName}) عبر الأقسام الأربعة ✓`;
        }
        cascadeBusy = false;
      }, 1350);
    }

    triggers.forEach((btn) => {
      btn.addEventListener("click", () => {
        triggers.forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        runCascade(btn.dataset.channel);
      });
    });
  }

  // --------------------------------------------------------------------------
  // 6. Slide 04 Interaction: Native OS Push Notification & Offline Simulator
  // --------------------------------------------------------------------------
  function spawnSystemBanner(app, message) {
    const viewport = document.getElementById("osNotificationViewport");
    if (!viewport) return;

    const banner = document.createElement("div");
    banner.className = "os-banner";
    banner.innerHTML = `
      <div class="os-app-icon" aria-hidden="true">
        <img src="assets/brands/lazoomi-light.png" alt="" />
      </div>
      <div>
        <div class="os-banner-head">
          <span class="os-banner-app"></span>
          <span class="os-banner-time">الآن</span>
        </div>
        <div class="os-banner-msg"></div>
      </div>
      <button type="button" class="os-banner-close" aria-label="إغلاق">✕</button>
    `;

    banner.querySelector(".os-banner-app").textContent = app;
    banner.querySelector(".os-banner-msg").textContent = message;

    const dismiss = () => {
      banner.classList.add("is-leaving");
      setTimeout(() => banner.remove(), 260);
    };

    banner.querySelector(".os-banner-close").addEventListener("click", dismiss);
    viewport.prepend(banner);

    while (viewport.children.length > 3) {
      viewport.lastElementChild.remove();
    }

    setTimeout(() => {
      if (document.body.contains(banner)) dismiss();
    }, 5400);
  }

  function initPwaSimulators() {
    const pushBtn = document.getElementById("previewNotificationBtn");
    const offlineBtn = document.getElementById("simulateOfflineBtn");
    const offlineLabel = document.getElementById("simulateOfflineLabel");

    const samples = [
      {
        app: "منظومة لازومي • طلب جديد",
        msg: "طلب جديد من Instagram DM — فواحة لازومي + زيت عود ملكي 100ml. تم التوجيه للمخزن."
      },
      {
        app: "منظومة لازومي • تنبيه مخزون",
        msg: "رصيد زيت فانيليا وتوباكو وصل إلى 14 عبوة. يوصى بإعادة التجهيز."
      },
      {
        app: "منظومة لازومي • تذكير Refill",
        msg: "موعد إعادة تعبئة لعميل شركات — 8 عبوات لافندر جاهزة للمتابعة."
      }
    ];
    let pushIdx = 0;

    if (pushBtn) {
      pushBtn.addEventListener("click", () => {
        const s = samples[pushIdx % samples.length];
        pushIdx += 1;
        spawnSystemBanner(s.app, s.msg);
      });
    }

    let isOfflineMode = false;
    if (offlineBtn && offlineLabel) {
      offlineBtn.addEventListener("click", () => {
        isOfflineMode = !isOfflineMode;
        if (isOfflineMode) {
          offlineLabel.textContent = "إعادة الاتصال والمزامنة";
          spawnSystemBanner(
            "منظومة لازومي • وضع الأوفلاين نشط",
            "انقطع الاتصال بالشبكة — يستمر النظام في حفظ الطلبات والجرد محلياً دون توقف."
          );
        } else {
          offlineLabel.textContent = "محاكاة وضع الأوفلاين";
          spawnSystemBanner(
            "منظومة لازومي • اكتملت المزامنة",
            "عاد الاتصال بالإنترنت وتمت مزامنة كافة العمليات المحفوظة تلقائياً."
          );
        }
      });
    }
  }

  // --------------------------------------------------------------------------
  // 7. Slide 05 Interaction: Presentation Filmstrip & Full-Screen Lightbox
  // --------------------------------------------------------------------------
  function initFilmstripGallery(discovered) {
    const track = document.getElementById("filmstripTrack");
    if (!track) return;

    const combined = [];
    const seen = new Set();

    function addUnique(item) {
      if (!item || !item.src || seen.has(item.src)) return;
      seen.add(item.src);
      combined.push(item);
    }

    (MEDIA_CONFIG.instagramItems || []).forEach(addUnique);

    discovered.images.forEach((src, i) => {
      addUnique({
        src,
        type: "image",
        category: "brand",
        title: `من عالم لازومي — صورة ${String(i + 1).padStart(2, "0")}`,
        caption: "تصوير منتجات لازومي — @lazoomi.eg"
      });
    });

    discovered.videos.forEach((src, i) => {
      addUnique({
        src,
        type: "video",
        category: "brand",
        title: `عرض فيديو لازومي ${i > 0 ? String(i + 1).padStart(2, "0") : ""}`.trim(),
        caption: "لقطات حية من عالم لازومي العطري"
      });
    });

    (MEDIA_CONFIG.showcaseItems || []).forEach(addUnique);

    let activeFilter = "all";
    let visibleItems = combined.slice();

    function renderCards() {
      visibleItems =
        activeFilter === "all"
          ? combined.slice()
          : combined.filter((item) => item.category === activeFilter);

      track.innerHTML = "";

      visibleItems.forEach((item, idx) => {
        const card = document.createElement("article");
        card.className = "film-card";

        const mediaHtml =
          item.type === "video"
            ? `<video src="${item.src}" muted loop playsinline preload="metadata"></video>`
            : `<img src="${item.src}" alt="${item.title}" loading="lazy" />`;

        card.innerHTML = `
          <div class="film-media-box" data-idx="${idx}" role="button" tabindex="0" aria-label="تكبير: ${item.title}">
            ${mediaHtml}
          </div>
          <div class="film-meta">
            <div>
              <h3></h3>
              <p></p>
            </div>
            <span class="film-num">${String(idx + 1).padStart(2, "0")}</span>
          </div>
        `;

        card.querySelector("h3").textContent = item.title;
        card.querySelector("p").textContent = item.caption || "";

        const vid = card.querySelector("video");
        if (vid) {
          card.addEventListener("mouseenter", () => vid.play().catch(() => {}));
          card.addEventListener("mouseleave", () => vid.pause());
        }

        track.appendChild(card);

        if (!prefersReducedMotion && card.animate) {
          card.animate(
            [
              { opacity: 0, transform: "translate3d(0, 18px, 0)" },
              { opacity: 1, transform: "translate3d(0, 0, 0)" }
            ],
            { duration: 480, delay: idx * 55, easing: EASE_CINEMA, fill: "both" }
          );
        }
      });
    }

    document.querySelectorAll(".g-filter-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".g-filter-btn").forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        activeFilter = btn.dataset.filter || "all";
        renderCards();
      });
    });

    const scrollRightBtn = document.getElementById("filmScrollRight");
    const scrollLeftBtn = document.getElementById("filmScrollLeft");
    if (scrollRightBtn) {
      scrollRightBtn.addEventListener("click", () => {
        track.scrollBy({ left: 340, behavior: "smooth" });
      });
    }
    if (scrollLeftBtn) {
      scrollLeftBtn.addEventListener("click", () => {
        track.scrollBy({ left: -340, behavior: "smooth" });
      });
    }

    renderCards();

    // Full-Screen Lightbox
    const lightbox = document.getElementById("editorialLightbox");
    const lbMediaWrap = document.getElementById("lbMediaWrap");
    const lbTitle = document.getElementById("lbTitle");
    const lbCaption = document.getElementById("lbCaption");
    const lbCounter = document.getElementById("lbCounter");
    const lbCloseBtn = document.getElementById("lbCloseBtn");
    const lbPrevBtn = document.getElementById("lbPrevBtn");
    const lbNextBtn = document.getElementById("lbNextBtn");

    let currentLb = 0;

    function openLb(idx) {
      if (!lightbox || !visibleItems.length) return;
      currentLb = (idx + visibleItems.length) % visibleItems.length;
      const item = visibleItems[currentLb];

      lbMediaWrap.innerHTML =
        item.type === "video"
          ? `<video src="${item.src}" controls autoplay playsinline></video>`
          : `<img src="${item.src}" alt="${item.title}" />`;

      lbTitle.textContent = item.title;
      lbCaption.textContent = item.caption || "";
      lbCounter.textContent = `${String(currentLb + 1).padStart(2, "0")} / ${String(visibleItems.length).padStart(2, "0")}`;
      lightbox.removeAttribute("hidden");
    }

    function closeLb() {
      if (!lightbox) return;
      lightbox.setAttribute("hidden", "");
      lbMediaWrap.innerHTML = "";
    }

    track.addEventListener("click", (e) => {
      const box = e.target.closest(".film-media-box");
      if (!box) return;
      openLb(Number(box.dataset.idx));
    });

    if (lbCloseBtn) lbCloseBtn.addEventListener("click", closeLb);
    if (lbPrevBtn) lbPrevBtn.addEventListener("click", () => openLb(currentLb - 1));
    if (lbNextBtn) lbNextBtn.addEventListener("click", () => openLb(currentLb + 1));

    window.addEventListener("keydown", (e) => {
      if (!lightbox || lightbox.hasAttribute("hidden")) return;
      if (e.key === "Escape") closeLb();
      if (e.key === "ArrowLeft") openLb(currentLb + 1);
      if (e.key === "ArrowRight") openLb(currentLb - 1);
    });
  }

  // --------------------------------------------------------------------------
  // 8. Dedicated Kickoff Page ("هيا بنا" — haya-bina.html)
  // --------------------------------------------------------------------------
  function initKickoffPage() {
    const shell = document.getElementById("kickoffShell");
    const container = document.getElementById("scopeTilesContainer");
    const countEl = document.getElementById("selectedScopeCount");
    const previewEl = document.getElementById("compiledMessagePreview");
    const confirmBtn = document.getElementById("confirmKickoffBtn");
    const callBtn = document.getElementById("directCallBtn");

    if (!container || !previewEl || !confirmBtn) return;

    if (shell && shell.animate && !prefersReducedMotion) {
      shell.animate(
        [
          { opacity: 0, transform: "translate3d(0, 28px, 0)", filter: "blur(6px)" },
          { opacity: 1, transform: "translate3d(0, 0, 0)", filter: "blur(0px)" }
        ],
        { duration: 850, easing: EASE_CINEMA, fill: "both" }
      );
    }

    if (callBtn && AGENCY_CONTACT.phoneNumber) {
      callBtn.href = `tel:${AGENCY_CONTACT.phoneNumber}`;
    }

    const nameInput = document.getElementById("clientNameInput");
    const timeInput = document.getElementById("meetingTimeInput");
    const noteInput = document.getElementById("clientNoteInput");
    const checkboxes = Array.from(container.querySelectorAll('input[name="scope"]'));

    function syncMessage() {
      const chosen = [];
      checkboxes.forEach((cb) => {
        const card = cb.closest(".scope-card");
        if (card) card.classList.toggle("is-selected", cb.checked);
        if (cb.checked) chosen.push(cb.value);
      });

      if (countEl) {
        countEl.textContent =
          chosen.length === 0 ? "لم يتم تحديد وحدات بعد" : `تم اختيار ${chosen.length} أولويات`;
      }

      const lines = [
        "مرحباً فريق Sirad Agency،",
        "اطلعنا على العرض التفاعلي لمنظومة شركة لازومي (Lazoomi)، ونرغب في ترتيب جلسة الانطلاق."
      ];

      if (chosen.length) {
        lines.push("", "الأولويات المختارة للبدء:");
        chosen.forEach((val, idx) => lines.push(`${idx + 1}. ${val}`));
      }

      const cName = nameInput ? nameInput.value.trim() : "";
      const cTime = timeInput ? timeInput.value.trim() : "";
      const cNote = noteInput ? noteInput.value.trim() : "";

      if (cName || cTime || cNote) {
        lines.push("");
        if (cName) lines.push(`الاسم / الجهة: ${cName}`);
        if (cTime) lines.push(`الموعد المناسب للاجتماع: ${cTime}`);
        if (cNote) lines.push(`ملاحظات: ${cNote}`);
      }

      const msg = lines.join("\n");
      previewEl.textContent = msg;

      const digits = String(AGENCY_CONTACT.whatsappNumber || "").replace(/[^\d]/g, "");
      confirmBtn.href = `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`;
    }

    checkboxes.forEach((cb) => cb.addEventListener("change", syncMessage));
    [nameInput, timeInput, noteInput].filter(Boolean).forEach((el) => {
      el.addEventListener("input", syncMessage);
    });

    syncMessage();
  }

  // --------------------------------------------------------------------------
  // Boot
  // --------------------------------------------------------------------------
  document.addEventListener("DOMContentLoaded", async () => {
    initPresentationDeck();
    initVisionPairs();
    initPillarsSwitcher();
    initOrderFlowCascade();
    initPwaSimulators();
    initKickoffPage();

    const discovered = await discoverInstagramFolderFiles();
    await initPersistentCanvas(discovered);
    initFilmstripGallery(discovered);
  });
})();

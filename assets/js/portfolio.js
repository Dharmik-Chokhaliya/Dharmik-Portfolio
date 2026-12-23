/* ============================================================
   Dharmik Chokhaliya - portfolio interactions
   Lenis smooth scroll + GSAP ScrollTrigger + small UI details
   ============================================================ */
(() => {
  "use strict";

  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  const hasGsap = typeof window.gsap !== "undefined";
  const hasScrollTrigger = typeof window.ScrollTrigger !== "undefined";
  const hasLenis = typeof window.Lenis !== "undefined";
  const canAnimate = hasGsap && hasScrollTrigger && !reduceMotion.matches;

  if (hasGsap && hasScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });
  } else {
    root.classList.add("no-gsap");
  }

  /* ----------------------------------------------------------
     Starfield
     ---------------------------------------------------------- */
  let starfield = null;
  const starCanvas = document.getElementById("starfield");
  if (starCanvas && window.Starfield && typeof window.Starfield.create === "function") {
    try {
      starfield = window.Starfield.create(starCanvas, {
        reducedMotion: reduceMotion.matches
      });
    } catch (error) {
      starfield = null;
    }
  }

  /* ----------------------------------------------------------
     Smooth scrolling
     ---------------------------------------------------------- */
  let lenis = null;

  if (hasLenis && !reduceMotion.matches) {
    lenis = new Lenis({
      duration: 1.1,
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 1.35,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t))
    });
    window.__lenis = lenis;

    if (hasGsap && hasScrollTrigger) {
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add((time) => lenis.raf(time * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (time) => {
        lenis.raf(time);
        requestAnimationFrame(raf);
      };
      requestAnimationFrame(raf);
    }

    lenis.on("scroll", ({ velocity }) => {
      if (starfield) starfield.setVelocity(velocity);
    });
  }

  /* ----------------------------------------------------------
     Progress bar + header state (ScrollTrigger, no scroll listener)
     ---------------------------------------------------------- */
  const progressBar = document.getElementById("scroll-progress");
  const header = document.getElementById("site-header");

  if (hasScrollTrigger) {
    ScrollTrigger.create({
      trigger: document.documentElement,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => {
        if (progressBar) {
          progressBar.style.transform = `scaleX(${self.progress})`;
        }
        if (header) {
          header.classList.toggle("is-scrolled", self.scroll() > 40);
        }
      }
    });
  }

  /* ----------------------------------------------------------
     Anchor links
     ---------------------------------------------------------- */
  document.addEventListener("click", (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;

    const hash = link.getAttribute("href");
    if (!hash || hash === "#") return;

    const target = document.querySelector(hash);
    if (!target) return;

    if (lenis && !reduceMotion.matches) {
      event.preventDefault();
      lenis.scrollTo(target, { offset: -74, duration: 1.15 });
    }

    target.setAttribute("tabindex", "-1");
    window.setTimeout(() => target.focus({ preventScroll: true }), lenis ? 900 : 0);
  });

  /* ----------------------------------------------------------
     Hero entrance + parallax
     ---------------------------------------------------------- */
  if (canAnimate) {
    const heroTimeline = gsap.timeline({
      defaults: { ease: "power3.out" },
      delay: 0.08
    });

    heroTimeline
      .from('[data-hero="kicker"]', { y: 14, opacity: 0, duration: 0.6 })
      .from(
        ".hero__title .line > span",
        { yPercent: 115, duration: 1.05, stagger: 0.11, ease: "power4.out" },
        "-=0.25"
      )
      .from('[data-hero="sub"]', { y: 20, opacity: 0, duration: 0.7 }, "-=0.55")
      .from('[data-hero="actions"]', { y: 18, opacity: 0, duration: 0.7 }, "-=0.52")
      .from(
        '[data-hero="visual"]',
        { opacity: 0, scale: 0.92, duration: 1.1, ease: "power2.out" },
        "-=0.85"
      )
      .from(".hero__foot", { opacity: 0, y: 14, duration: 0.6 }, "-=0.65")
      .add(() => root.classList.add("is-ready"));

    gsap.matchMedia().add(
      "(min-width: 901px) and (prefers-reduced-motion: no-preference)",
      () => {
        gsap.to(".hero__copy", {
          y: 70,
          opacity: 0.3,
          ease: "none",
          scrollTrigger: {
            trigger: ".hero",
            start: "top top",
            end: "bottom top",
            scrub: true
          }
        });

        gsap.to(".hero__visual", {
          y: 120,
          ease: "none",
          scrollTrigger: {
            trigger: ".hero",
            start: "top top",
            end: "bottom top",
            scrub: true
          }
        });
      }
    );
  }

  /* ----------------------------------------------------------
     Scroll reveals
     ---------------------------------------------------------- */
  if (canAnimate) {
    const revealItems = gsap.utils.toArray("[data-reveal]");
    revealItems.forEach((item) => {
      gsap.from(item, {
        y: 28,
        opacity: 0,
        duration: 0.85,
        ease: "power3.out",
        scrollTrigger: {
          trigger: item,
          start: "top 88%",
          once: true
        }
      });
    });
  }

  /* ----------------------------------------------------------
     Live project previews
     ---------------------------------------------------------- */
  const livePreviews = Array.from(document.querySelectorAll(".browser__screen--live"));

  if (livePreviews.length) {
    const scalePreview = (screen) => {
      const frame = screen.querySelector("iframe");
      if (!frame) return;
      const scale = screen.clientWidth / 1440;
      if (scale > 0) {
        frame.style.transform = `scale(${scale})`;
      }
    };

    const activatePreview = (screen) => {
      const frame = screen.querySelector("iframe");
      if (!frame || !frame.hasAttribute("data-src")) return;
      const src = frame.getAttribute("data-src");

      frame.addEventListener(
        "load",
        () => {
          screen.classList.add("is-live");
          if (document.activeElement === frame) {
            frame.blur();
            document.body.setAttribute("tabindex", "-1");
            document.body.focus({ preventScroll: true });
          }
        },
        { once: true }
      );

      frame.src = src;
      frame.removeAttribute("data-src");
      scalePreview(screen);
    };

    livePreviews.forEach(scalePreview);

    if (typeof IntersectionObserver === "undefined") {
      livePreviews.forEach(activatePreview);
    } else {
      const previewObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const visibleEnough =
              entry.intersectionRatio >= 0.98 ||
              entry.intersectionRect.height >=
                Math.min(entry.boundingClientRect.height, window.innerHeight) * 0.7;
            if (!visibleEnough) return;
            activatePreview(entry.target);
            previewObserver.unobserve(entry.target);
          });
        },
        { threshold: [0, 0.5, 0.9, 0.98, 1] }
      );

      livePreviews.forEach((screen) => previewObserver.observe(screen));
    }

    if (typeof ResizeObserver !== "undefined") {
      const previewObserver = new ResizeObserver((entries) => {
        entries.forEach((entry) => scalePreview(entry.target));
      });
      livePreviews.forEach((screen) => previewObserver.observe(screen));
    } else {
      window.addEventListener(
        "resize",
        () => livePreviews.forEach(scalePreview),
        { passive: true }
      );
    }
  }

  /* ----------------------------------------------------------
     Timeline progress + active entries
     ---------------------------------------------------------- */
  const timelineFill = document.getElementById("timeline-fill");
  const timelineItems = Array.from(document.querySelectorAll("[data-timeline-item]"));
  const timelineList = document.querySelector(".timeline__list");

  if (canAnimate && timelineFill && timelineList) {
    gsap.to(timelineFill, {
      scaleY: 1,
      ease: "none",
      scrollTrigger: {
        trigger: timelineList,
        start: "top 76%",
        end: "bottom 72%",
        scrub: true
      }
    });

    timelineItems.forEach((item) => {
      gsap.from(item, {
        y: 24,
        opacity: 0,
        duration: 0.8,
        ease: "power3.out",
        scrollTrigger: {
          trigger: item,
          start: "top 86%",
          once: true
        }
      });

      ScrollTrigger.create({
        trigger: item,
        start: "top 68%",
        end: "bottom 48%",
        onToggle: (self) => item.classList.toggle("is-active", self.isActive)
      });
    });
  }

  /* ----------------------------------------------------------
     Active nav
     ---------------------------------------------------------- */
  const navLinks = Array.from(document.querySelectorAll("[data-nav]"));
  const observedSections = ["top", "about", "work", "experience", "contact"]
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  if (navLinks.length && observedSections.length && "IntersectionObserver" in window) {
    const navObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.id;
          navLinks.forEach((link) => {
            link.classList.toggle("is-active", link.dataset.nav === id);
          });
        });
      },
      { rootMargin: "-38% 0px -54% 0px", threshold: 0 }
    );

    observedSections.forEach((section) => navObserver.observe(section));
  }

  /* ----------------------------------------------------------
     Mobile menu
     ---------------------------------------------------------- */
  const menuToggle = document.getElementById("menu-toggle");
  const mobileMenu = document.getElementById("mobile-menu");
  const menuLinks = Array.from(document.querySelectorAll("[data-menu-link]"));
  let menuOpen = false;
  let lastFocused = null;

  function openMenu() {
    if (!menuToggle || !mobileMenu || menuOpen) return;
    menuOpen = true;
    lastFocused = document.activeElement;
    mobileMenu.classList.add("is-open");
    mobileMenu.setAttribute("aria-hidden", "false");
    menuToggle.classList.add("is-open");
    menuToggle.setAttribute("aria-expanded", "true");
    document.body.classList.add("menu-open");
    if (lenis) lenis.stop();
    window.setTimeout(() => {
      const firstLink = mobileMenu.querySelector("a");
      if (firstLink) firstLink.focus();
    }, 80);
  }

  function closeMenu(returnFocus = true) {
    if (!menuToggle || !mobileMenu || !menuOpen) return;
    menuOpen = false;
    mobileMenu.classList.remove("is-open");
    mobileMenu.setAttribute("aria-hidden", "true");
    menuToggle.classList.remove("is-open");
    menuToggle.setAttribute("aria-expanded", "false");
    document.body.classList.remove("menu-open");
    if (lenis) lenis.start();
    if (returnFocus && lastFocused && typeof lastFocused.focus === "function") {
      lastFocused.focus();
    }
  }

  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener("click", () => {
      if (menuOpen) closeMenu();
      else openMenu();
    });

    menuLinks.forEach((link) => {
      link.addEventListener("click", () => closeMenu(false));
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && menuOpen) closeMenu();
    });

    const desktopQuery = window.matchMedia("(min-width: 901px)");
    const handleDesktop = (event) => {
      if (event.matches && menuOpen) closeMenu(false);
    };
    if (desktopQuery.addEventListener) desktopQuery.addEventListener("change", handleDesktop);
    else desktopQuery.addListener(handleDesktop);
  }

  /* ----------------------------------------------------------
     Copy email
     ---------------------------------------------------------- */
  const copyButton = document.getElementById("copy-email");
  const copyStatus = document.getElementById("copy-status");
  let copyTimer = null;

  function fallbackCopy(text) {
    const field = document.createElement("textarea");
    field.value = text;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.opacity = "0";
    document.body.appendChild(field);
    field.select();
    let copied = false;
    try {
      copied = document.execCommand("copy");
    } catch (error) {
      copied = false;
    }
    document.body.removeChild(field);
    return copied;
  }

  if (copyButton) {
    copyButton.addEventListener("click", async () => {
      const email = copyButton.dataset.email || "";
      const label = copyButton.querySelector(".copy-email__label");
      let copied = false;

      try {
        await navigator.clipboard.writeText(email);
        copied = true;
      } catch (error) {
        copied = fallbackCopy(email);
      }

      if (!copied) {
        if (copyStatus) copyStatus.textContent = "Copy failed. Select the email address instead.";
        return;
      }

      copyButton.classList.add("is-copied");
      if (label) label.textContent = "Copied";
      if (copyStatus) copyStatus.textContent = "Email address copied to clipboard.";

      window.clearTimeout(copyTimer);
      copyTimer = window.setTimeout(() => {
        copyButton.classList.remove("is-copied");
        if (label) label.textContent = "Copy";
        if (copyStatus) copyStatus.textContent = "";
      }, 2200);
    });
  }

  /* ----------------------------------------------------------
     Local time
     ---------------------------------------------------------- */
  const timeElement = document.getElementById("local-time");
  if (timeElement) {
    const timeFormat = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false
    });

    const paintTime = () => {
      timeElement.textContent = timeFormat.format(new Date());
    };
    paintTime();
    window.setInterval(paintTime, 1000);
  }

  /* ----------------------------------------------------------
     Magnetic buttons
     ---------------------------------------------------------- */
  if (canAnimate && finePointer) {
    const magnets = document.querySelectorAll(".magnetic");
    magnets.forEach((element) => {
      const moveX = gsap.quickTo(element, "x", { duration: 0.35, ease: "power2.out" });
      const moveY = gsap.quickTo(element, "y", { duration: 0.35, ease: "power2.out" });
      let bounds = null;

      element.addEventListener("pointerenter", () => {
        bounds = element.getBoundingClientRect();
      });

      element.addEventListener("pointermove", (event) => {
        if (!bounds) return;
        const x = event.clientX - bounds.left - bounds.width / 2;
        const y = event.clientY - bounds.top - bounds.height / 2;
        moveX(gsap.utils.clamp(-6, 6, x * 0.18));
        moveY(gsap.utils.clamp(-5, 5, y * 0.22));
      });

      element.addEventListener("pointerleave", () => {
        bounds = null;
        moveX(0);
        moveY(0);
      });
    });
  }

  /* ----------------------------------------------------------
     Refresh after assets
     ---------------------------------------------------------- */
  if (hasScrollTrigger) {
    window.addEventListener(
      "load",
      () => {
        ScrollTrigger.refresh();
      },
      { once: true }
    );

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => ScrollTrigger.refresh());
    }
  }

  root.classList.add("is-ready");
})();

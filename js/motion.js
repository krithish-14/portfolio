(() => {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced || typeof gsap === "undefined") return;

  gsap.registerPlugin(ScrollTrigger);

  let lenis;
  if (typeof Lenis !== "undefined") {
    lenis = new Lenis({
      duration: 1.15,
      smoothWheel: true,
      syncTouch: false,
      prevent: (node) => !!(node && (node.closest(".site-peek-page") || node.closest("iframe"))),
    });
    window.__lenis = lenis;
    lenis.on("scroll", () => {
      ScrollTrigger.update();
      document.getElementById("header")?.classList.toggle("is-scrolled", lenis.scroll > 40);
    });
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);

    document.querySelectorAll('a[href^="#"]').forEach((link) => {
      link.addEventListener("click", (e) => {
        const id = link.getAttribute("href");
        const target = id && id.length > 1 && document.querySelector(id);
        if (!target) return;
        e.preventDefault();
        document.body.classList.remove("nav-open");
        const toggle = document.getElementById("nav-toggle");
        if (toggle) toggle.setAttribute("aria-expanded", "false");
        lenis.scrollTo(target, {
          offset: 0,
          onComplete: () => ScrollTrigger.refresh(),
        });
      });
    });
  }

  let played = false;
  const ready = () => {
    if (played) {
      ScrollTrigger.refresh();
      return;
    }
    played = true;

    const chars = document.querySelectorAll(".hero-name .char");
    if (chars.length) {
      gsap.fromTo(
        chars,
        { yPercent: 120, opacity: 0 },
        {
          yPercent: 0,
          opacity: 1,
          duration: 1.15,
          ease: "power4.out",
          stagger: 0.028,
          delay: 0.05,
        }
      );
    }

    gsap.fromTo(
      ".hero-kicker, .hero-support, .hero-meta, .scroll-hint",
      { y: 18, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 1,
        ease: "power3.out",
        stagger: 0.08,
        delay: 0.2,
      }
    );

    document.querySelectorAll(".about-sub, .contact-title, .work-slide-title, .section-title").forEach((el) => {
      gsap.fromTo(
        el,
        { y: 40, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 1.05,
          ease: "power3.out",
          immediateRender: false,
          scrollTrigger: { trigger: el, start: "top 92%", once: true },
        }
      );
    });

    document.querySelectorAll(".lede, .about-right, .timeline-stage, .work-stage, .portrait").forEach((el, i) => {
      gsap.fromTo(
        el,
        { y: 28, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.9,
          delay: Math.min(i * 0.01, 0.2),
          ease: "power2.out",
          immediateRender: false,
          scrollTrigger: { trigger: el, start: "top 94%", once: true },
        }
      );
    });

    document.querySelectorAll(".work-slide-bg img").forEach((img) => {
      gsap.fromTo(
        img,
        { scale: 1.12 },
        {
          scale: 1.02,
          ease: "none",
          scrollTrigger: {
            trigger: "#work-stage",
            start: "top bottom",
            end: "bottom top",
            scrub: 0.6,
          },
        }
      );
    });

    const line = document.querySelector(".timeline-progress");
    if (line) {
      gsap.fromTo(
        line,
        { scaleY: 0 },
        {
          scaleY: 1,
          ease: "none",
          scrollTrigger: {
            trigger: ".timeline",
            start: "top 80%",
            end: "bottom 20%",
            scrub: true,
          },
        }
      );
    }
  };

  const start = () => {
    const boot = () => {
      ready();
      ScrollTrigger.refresh();
    };
    if (document.body.classList.contains("is-ready")) boot();
    else {
      const wait = setInterval(() => {
        if (document.body.classList.contains("is-ready") || document.querySelector(".preloader.is-done")) {
          clearInterval(wait);
          boot();
        }
      }, 50);
      setTimeout(() => {
        clearInterval(wait);
        boot();
      }, 2200);
    }
  };

  if (document.readyState === "complete") start();
  else window.addEventListener("load", start);
})();

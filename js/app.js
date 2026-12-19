(() => {
  const site = window.SITE || {};
  const profile = site.profile || {};
  const experience = site.experience || [];
  const projects = site.projects || [];
  const skills = site.skills || [];
  const social = site.social || [];

  const isIOS =
    /iP(hone|od|ad)/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isTouch = window.matchMedia("(pointer: coarse)").matches || isIOS;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let hidePeek = () => {};
  if (isIOS) document.documentElement.classList.add("is-ios");
  if (!isTouch) document.body.classList.add("is-desktop");

  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  function setText(id, value) {
    const el = document.getElementById(id);
    if (el && value != null && value !== "") el.textContent = value;
  }

  setText("hero-kicker", profile.heroIntro || profile.title);
  setText("hero-support", profile.heroSupport);
  setText("hero-location", profile.location);
  setText("hero-availability", profile.availability);
  setText("about-sub", profile.aboutSubheading);
  setText("about-lead", profile.aboutLead);
  setText("about-role", profile.currentRole && profile.currentRole.value);
  setText("profile-bio", profile.biography);
  setText("contact-support", profile.contactSupport);

  const heroEmail = document.getElementById("hero-email");
  if (heroEmail && profile.email) {
    heroEmail.href = "mailto:" + profile.email;
    heroEmail.textContent = profile.email;
  }

  const aboutBody = document.getElementById("about-body");
  if (aboutBody && Array.isArray(profile.aboutBody) && profile.aboutBody.length) {
    aboutBody.innerHTML = profile.aboutBody.map((p) => `<p>${p}</p>`).join("");
  }

  if (profile.education) {
    const edu = [profile.education.degree, profile.education.school, profile.education.year]
      .filter(Boolean)
      .join(" — ");
    setText("about-edu", edu);
  }

  const resumeLink = document.getElementById("resume-link");
  if (resumeLink && profile.resume) {
    resumeLink.href = profile.resume;
    resumeLink.setAttribute("download", profile.resume.split("/").pop());
  }

  const portrait = document.getElementById("portrait-img");
  if (portrait && profile.portrait) {
    portrait.src = profile.portrait;
    portrait.alt = "Portrait of " + (profile.shortName || "Krithish B. R.");
  }

  const contactTitle = document.getElementById("contact-title");
  if (contactTitle && Array.isArray(profile.contactHeading) && profile.contactHeading.length) {
    contactTitle.innerHTML = profile.contactHeading.join("<br>");
  }

  const contactEmail = document.getElementById("contact-email");
  if (contactEmail && profile.email) {
    contactEmail.href = "mailto:" + profile.email;
    contactEmail.textContent = profile.email;
  }

  function splitChars(el) {
    if (!el) return;
    const words = el.querySelectorAll(".word");
    words.forEach((word) => {
      const text = word.textContent;
      word.textContent = "";
      [...text].forEach((ch) => {
        const span = document.createElement("span");
        span.className = "char";
        span.textContent = ch === " " ? "\u00a0" : ch;
        word.appendChild(span);
      });
    });
  }
  splitChars(document.getElementById("hero-name"));

  function renderExperience() {
    const root = document.getElementById("experience-root");
    if (!root) return;
    const articles = experience
      .map(
        (item) => `
      <article class="exp">
        <div class="exp-top">
          <h3 class="exp-company">${item.company}${item.tag ? `<span class="exp-tag">${item.tag}</span>` : ""}</h3>
          <p class="exp-period">${item.period}</p>
        </div>
        <p class="exp-role">${item.role}${item.location ? " · " + item.location : ""}</p>
        <p class="exp-summary">${item.summary}</p>
        <ul>${(item.responsibilities || []).map((r) => `<li>${r}</li>`).join("")}</ul>
        <div class="exp-tech">${(item.tech || []).map((t) => `<span class="chip">${t}</span>`).join("")}</div>
      </article>`
      )
      .join("");
    root.innerHTML = `
      <span class="timeline-progress" aria-hidden="true"></span>
      <div class="timeline-stage">
        <div class="journey-ui">
          <button type="button" class="journey-arrow" id="journey-prev" aria-label="Previous role">Prev</button>
          <button type="button" class="journey-arrow" id="journey-next" aria-label="Next role">Next</button>
        </div>
        <div class="timeline-viewport">
          <div class="timeline-items">${articles}</div>
        </div>
      </div>`;
    bindJourney();
  }

  function bindJourney() {
    const viewport = document.querySelector("#experience-root .timeline-viewport");
    const track = document.querySelector("#experience-root .timeline-items");
    const items = [...document.querySelectorAll("#experience-root .exp")];
    const prev = document.getElementById("journey-prev");
    const next = document.getElementById("journey-next");
    if (!viewport || !track || !items.length) return;
    let index = 0;

    const mobile = () => window.matchMedia("(max-width: 1023px)").matches;

    const sync = () => {
      track.style.setProperty("--journey-i", String(index));
      if (prev) prev.hidden = index <= 0;
      if (next) next.hidden = index >= items.length - 1;
      if (mobile()) {
        const current = items[index];
        viewport.style.height = current ? `${current.offsetHeight}px` : "";
      } else {
        viewport.style.height = "";
      }
    };

    prev?.addEventListener("click", () => {
      if (index <= 0) return;
      index -= 1;
      sync();
    });
    next?.addEventListener("click", () => {
      if (index >= items.length - 1) return;
      index += 1;
      sync();
    });
    window.addEventListener("resize", sync, { passive: true });
    sync();
  }

  function hostLabel(url) {
    if (!url) return "";
    try {
      return new URL(url).hostname.replace(/^www\./, "");
    } catch {
      return url;
    }
  }

  function renderProjects() {
    const root = document.getElementById("projects-root");
    if (!root) return;
    root.innerHTML = projects
      .map((project, i) => {
        const num = String(i + 1).padStart(2, "0");
        const host = hostLabel(project.live);
        const previewSrc = project.preview || project.image;
        const frames = `
            <button class="site-frame" type="button" data-preview="${project.id}" aria-label="Preview ${project.title}">
              <span class="site-chrome">
                <span class="site-dots" aria-hidden="true"><i></i><i></i><i></i></span>
                <span class="site-chrome-url">${host || project.title}</span>
              </span>
              <span class="site-shot">
                <img src="${previewSrc}" alt="${project.title} homepage preview" loading="lazy" width="1600" height="1000">
              </span>
            </button>`;
        const live = project.live
          ? `<a class="work-live" href="${project.live}" target="_blank" rel="noopener noreferrer">View website</a>`
          : "";
        const git = project.github
          ? `<a href="${project.github}" target="_blank" rel="noopener noreferrer">GitHub</a>`
          : "";
        return `
        <article class="work-slide" data-project="${project.id}" data-index="${i}">
          <div class="work-slide-bg" aria-hidden="true">
            <img src="${project.image}" alt="" loading="${i === 0 ? "eager" : "lazy"}">
          </div>
          <div class="work-slide-shade" aria-hidden="true"></div>
          <h3 class="work-slide-title">${project.title}</h3>
          <div class="work-previews">${frames}</div>
          <div class="work-slide-bar">
            <p class="project-meta">
              <span>/${num}</span>
              <span>${project.category}</span>
              ${project.year ? `<span>Year ${project.year}</span>` : ""}
              ${(project.stack || []).slice(0, 3).map((s) => `<span>${s}</span>`).join("")}
            </p>
            <div class="project-links">
              ${live}
              ${git}
              <button type="button" data-open="${project.id}">Details</button>
            </div>
          </div>
        </article>`;
      })
      .join("");

    bindWorkCarousel();
    bindSitePeek();
  }

  function bindWorkCarousel() {
    const stage = document.getElementById("work-stage");
    const track = document.getElementById("projects-root");
    const countEl = document.getElementById("work-count");
    const prev = document.getElementById("work-prev");
    const next = document.getElementById("work-next");
    if (!stage || !track || !projects.length) return;

    let index = 0;
    const total = projects.length;
    const slides = () => track.querySelectorAll(".work-slide");

    const syncStageHeight = () => {
      if (window.matchMedia("(min-width: 1024px)").matches) {
        stage.style.height = "";
        return;
      }
      const slide = slides()[index];
      if (!slide) return;
      stage.style.height = `${slide.scrollHeight}px`;
    };

    const go = (nextIndex) => {
      index = (nextIndex + total) % total;
      stage.dataset.index = String(index);
      track.style.transform = `translateX(-${index * 100}%)`;
      if (countEl) countEl.textContent = `${String(index + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;
      hidePeek();
      syncStageHeight();
    };

    go(0);
    track.querySelectorAll("img").forEach((img) => {
      if (!img.complete) img.addEventListener("load", syncStageHeight, { once: true });
    });
    window.addEventListener("resize", syncStageHeight, { passive: true });
    prev?.addEventListener("click", () => go(index - 1));
    next?.addEventListener("click", () => go(index + 1));

    window.addEventListener("keydown", (e) => {
      const rect = stage.getBoundingClientRect();
      const inView = rect.top < window.innerHeight * 0.7 && rect.bottom > window.innerHeight * 0.3;
      if (!inView) return;
      if (e.key === "ArrowRight") go(index + 1);
      if (e.key === "ArrowLeft") go(index - 1);
    });

    let startX = 0;
    let dragging = false;
    stage.addEventListener("pointerdown", (e) => {
      if (e.target.closest("a, button, .site-peek-page, iframe")) return;
      dragging = true;
      startX = e.clientX;
    });
    stage.addEventListener("pointerup", (e) => {
      if (!dragging) return;
      dragging = false;
      const dx = e.clientX - startX;
      if (dx > 50) go(index - 1);
      else if (dx < -50) go(index + 1);
    });
  }

  function bindSitePeek() {
    const stage = document.getElementById("work-stage");
    const peek = document.getElementById("site-peek");
    const page = document.getElementById("site-peek-page");
    const peekImg = document.getElementById("site-peek-img");
    const iframe = document.getElementById("site-peek-iframe");
    if (!stage || !peek || !page || !peekImg || !iframe) return;

    let shownId = "";
    let loadToken = 0;

    const setLenis = (running) => {
      const lenis = window.__lenis;
      if (!lenis) return;
      if (running) lenis.start();
      else lenis.stop();
    };

    const activeIndex = () => Number(stage.dataset.index || 0);

    const currentFrame = (el) => {
      const frame = el && el.closest && el.closest(".site-frame");
      if (!frame) return null;
      const slide = frame.closest(".work-slide");
      if (!slide || Number(slide.dataset.index) !== activeIndex()) return null;
      return frame;
    };

    const overPeekTarget = (x, y) => {
      const el = document.elementFromPoint(x, y);
      if (!el) return false;
      if (el === iframe || el.tagName === "IFRAME") return peek.classList.contains("is-on");
      if (el.closest(".site-peek-page") && peek.classList.contains("is-on")) return true;
      return !!currentFrame(el);
    };

    const hide = () => {
      loadToken += 1;
      shownId = "";
      peek.classList.remove("is-on");
      page.classList.remove("is-live");
      stage.classList.remove("is-peeking");
      peek.hidden = true;
      iframe.hidden = true;
      iframe.onload = null;
      iframe.removeAttribute("src");
      iframe.dataset.url = "";
      setLenis(true);
    };

    const show = (project) => {
      if (!project) return;
      if (shownId === project.id && !peek.hidden && peek.classList.contains("is-on")) return;

      const token = ++loadToken;
      shownId = project.id;
      peekImg.src = project.preview || project.image;
      peekImg.alt = project.title + " website";
      page.classList.remove("is-live");
      iframe.hidden = true;
      iframe.onload = null;
      peek.hidden = false;
      stage.classList.add("is-peeking");
      peek.classList.add("is-on");

      if (project.live && project.embed !== false) {
        iframe.title = project.title + " live website";
        const apply = () => {
          if (token !== loadToken || shownId !== project.id) return;
          iframe.hidden = false;
          page.classList.add("is-live");
          setLenis(false);
        };
        iframe.onload = apply;
        if (iframe.dataset.url === project.live && iframe.getAttribute("src")) apply();
        else {
          iframe.dataset.url = project.live;
          iframe.src = project.live;
        }
      } else {
        iframe.removeAttribute("src");
        iframe.dataset.url = "";
        setLenis(true);
      }
    };

    hidePeek = hide;

    stage.addEventListener("pointerover", (e) => {
      if (isTouch) return;
      if (!currentFrame(e.target)) return;
      show(projects[activeIndex()]);
    });

    document.addEventListener("pointermove", (e) => {
      if (isTouch || peek.hidden || !peek.classList.contains("is-on")) return;
      if (!overPeekTarget(e.clientX, e.clientY)) hide();
    });

    stage.addEventListener("click", (e) => {
      if (!isTouch) return;
      if (e.target.closest(".site-peek-page")) return;
      const frame = currentFrame(e.target);
      if (frame) {
        if (peek.classList.contains("is-on") && shownId === projects[activeIndex()]?.id) hide();
        else show(projects[activeIndex()]);
        return;
      }
      hide();
    });
  }

  const skillIcons = {
    HTML: "assets/icons/html.svg",
    CSS: "assets/icons/css.svg",
    JavaScript: "assets/icons/javascript.svg",
    "Responsive Web Design": "assets/icons/responsive.svg",
    Bootstrap: "assets/icons/bootstrap.svg",
    Python: "assets/icons/python.svg",
    FastAPI: "assets/icons/fastapi.svg",
    Django: "assets/icons/django.svg",
    APIs: "assets/icons/api.svg",
    PostgreSQL: "assets/icons/postgresql.svg",
    "MS SQL": "assets/icons/mssql.svg",
    AWS: "assets/icons/aws.svg",
    Docker: "assets/icons/docker.svg",
    Cloudflare: "assets/icons/cloudflare.svg",
    Deployment: "assets/icons/deploy.svg",
    Infrastructure: "assets/icons/infra.svg",
    Git: "assets/icons/git.svg",
    "Power BI": "assets/icons/powerbi.svg",
    Excel: "assets/icons/excel.svg",
    SQL: "assets/icons/sql.svg",
    "Data Analysis": "assets/icons/analysis.svg",
    Reporting: "assets/icons/reporting.svg",
    "Interface Design": "assets/icons/interface.svg",
    "User Experience": "assets/icons/ux.svg",
    "Responsive Design": "assets/icons/responsive.svg",
  };

  function skillChip(name) {
    const src = skillIcons[name];
    const icon = src
      ? `<img class="chip-icon" src="${src}" alt="" width="72" height="72">`
      : "";
    return `<span class="chip-skill">${icon}<span class="chip-label">${name}</span></span>`;
  }

  function skillDetail(skill) {
    const box = document.getElementById("skill-detail");
    if (!box || !skill) return;
    box.innerHTML = `
      <h3>${skill.title}</h3>
      <p>${skill.summary}</p>
      <div class="skill-stack">${(skill.items || []).map(skillChip).join("")}</div>
    `;
  }

  function renderSkills() {
    const root = document.getElementById("skills-root");
    if (!root) return;
    root.innerHTML = skills
      .map(
        (skill, i) =>
          `<button type="button" data-skill="${skill.id}" class="${i === 0 ? "is-active" : ""}">${skill.title}</button>`
      )
      .join("");
    skillDetail(skills[0]);

    root.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-skill]");
      if (!btn) return;
      root.querySelectorAll("button").forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      skillDetail(skills.find((s) => s.id === btn.dataset.skill));
    });

    if (!isTouch) {
      root.addEventListener("mouseover", (e) => {
        const btn = e.target.closest("[data-skill]");
        if (!btn) return;
        root.querySelectorAll("button").forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        skillDetail(skills.find((s) => s.id === btn.dataset.skill));
      });
    }
  }

  function renderProfile() {
    const rows = document.getElementById("profile-rows");
    if (!rows) return;
    const certs = (profile.certifications || [])
      .map((c) => `${c.name} — ${c.detail} (${c.period})`)
      .join("<br>");
    rows.innerHTML = `
      <div class="profile-row"><strong>Function</strong><p>${profile.title}</p></div>
      <div class="profile-row"><strong>Expertise</strong><p>${(profile.expertise || []).join(" · ")}</p></div>
      <div class="profile-row"><strong>Certifications</strong><p>${certs}</p></div>
      <div class="profile-row"><strong>Interests</strong><p>${(profile.interests || []).join(" · ")}</p></div>
      <div class="profile-row"><strong>Email</strong><p><a href="mailto:${profile.email}">${profile.email}</a></p></div>
    `;
  }

  const socialIcons = {
    github:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2C6.477 2 2 6.477 2 12c0 4.418 2.865 8.166 6.839 9.489.5.092.682-.217.682-.482 0-.237-.009-.866-.013-1.7-2.782.604-3.369-1.342-3.369-1.342-.454-1.157-1.11-1.465-1.11-1.465-.908-.62.069-.608.069-.608 1.004.07 1.532 1.032 1.532 1.032.892 1.53 2.341 1.088 2.91.832.091-.647.35-1.087.636-1.337-2.22-.253-4.555-1.11-4.555-4.943 0-1.091.39-1.984 1.029-2.683-.103-.253-.446-1.27.098-2.647 0 0 .84-.269 2.75 1.025A9.564 9.564 0 0 1 12 6.844c.85.004 1.705.115 2.504.337 1.909-1.294 2.747-1.025 2.747-1.025.546 1.377.203 2.394.1 2.647.64.699 1.028 1.592 1.028 2.683 0 3.842-2.339 4.687-4.566 4.935.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.481C19.138 20.163 22 16.416 22 12c0-5.523-4.477-10-10-10z"/></svg>',
    linkedin:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>',
    whatsapp:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.435 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z"/></svg>',
  };

  function renderSocial() {
    const root = document.getElementById("footer-social");
    if (!root) return;
    const order = ["github", "linkedin", "whatsapp"];
    const byId = Object.fromEntries(social.map((s) => [s.id, s]));
    root.innerHTML = order
      .map((id) => byId[id])
      .filter(Boolean)
      .map((s) => {
        const extra = s.external ? ` target="_blank" rel="noopener noreferrer"` : "";
        const icon = socialIcons[s.id] || "";
        return `<a class="footer-social" href="${s.href}"${extra} aria-label="${s.label}">${icon}<span>${s.label}</span></a>`;
      })
      .join("");
  }

  renderExperience();
  renderProjects();
  renderSkills();
  renderProfile();
  renderSocial();

  /* overlay */
  const overlay = document.getElementById("project-overlay");
  const overlayTitle = document.getElementById("overlay-title");
  const overlayDesc = document.getElementById("overlay-desc");
  const overlayMeta = document.getElementById("overlay-meta");
  const overlayStack = document.getElementById("overlay-stack");
  const overlayLinks = document.getElementById("overlay-links");
  const overlayClose = document.getElementById("overlay-close");

  function openProject(id) {
    const project = projects.find((p) => p.id === id);
    if (!project || !overlay) return;
    overlayTitle.textContent = project.title;
    overlayDesc.textContent = project.description;
    overlayMeta.textContent = [project.category, project.year].filter(Boolean).join(" · ");
    overlayStack.innerHTML = (project.stack || []).map((t) => `<span class="chip">${t}</span>`).join("");
    const links = [];
    if (project.live) links.push(`<a href="${project.live}" target="_blank" rel="noopener noreferrer">View website</a>`);
    if (project.github) links.push(`<a href="${project.github}" target="_blank" rel="noopener noreferrer">GitHub</a>`);
    overlayLinks.innerHTML = links.join("") || "<p class='kicker'>Links can be added in data/projects.js</p>";
    overlay.hidden = false;
    requestAnimationFrame(() => overlay.classList.add("is-open"));
    document.body.style.overflow = "hidden";
    overlayClose?.focus();
  }

  function closeProject() {
    if (!overlay) return;
    overlay.classList.remove("is-open");
    document.body.style.overflow = "";
    if (window.__lenis) window.__lenis.start();
    window.setTimeout(() => {
      if (!overlay.classList.contains("is-open")) overlay.hidden = true;
    }, 400);
  }

  document.addEventListener("click", (e) => {
    const open = e.target.closest("[data-open]");
    if (open) {
      e.preventDefault();
      openProject(open.dataset.open);
      if (window.__lenis) window.__lenis.stop();
    }
    if (e.target === overlay) closeProject();
  });
  overlayClose?.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    closeProject();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && overlay?.classList.contains("is-open")) closeProject();
  });

  /* nav */
  const toggle = document.getElementById("nav-toggle");
  const menu = document.getElementById("menu-overlay");
  function setMenu(open) {
    document.body.classList.toggle("nav-open", open);
    if (toggle) {
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    }
    if (window.__lenis) {
      if (open) window.__lenis.stop();
      else window.__lenis.start();
    }
  }
  toggle?.addEventListener("click", () => setMenu(!document.body.classList.contains("nav-open")));
  menu?.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setMenu(false)));

  const navMap = new Map();
  document.querySelectorAll("[data-nav]").forEach((link) => navMap.set(link.dataset.nav, link));
  const sections = ["intro", "about", "journey", "work", "services", "profile", "contact"]
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = entry.target.id === "profile" ? "services" : entry.target.id;
        navMap.forEach((link, key) => link.classList.toggle("is-active", key === id));
      });
    },
    { rootMargin: "-40% 0px -45% 0px", threshold: 0.1 }
  );
  sections.forEach((section) => observer.observe(section));

  const header = document.getElementById("header");
  const syncHeader = () => {
    const y = window.__lenis ? window.__lenis.scroll : window.scrollY;
    header?.classList.toggle("is-scrolled", y > 40);
  };
  window.addEventListener("scroll", syncHeader, { passive: true });
  syncHeader();

  document.getElementById("to-top")?.addEventListener("click", () => {
    if (window.__lenis && !reduced) window.__lenis.scrollTo(0);
    else window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  });

  /* cursor */
  const cursor = document.getElementById("cursor");
  if (cursor && !isTouch && !reduced) {
    let x = window.innerWidth / 2;
    let y = window.innerHeight / 2;
    let cx = x;
    let cy = y;
    window.addEventListener(
      "pointermove",
      (e) => {
        x = e.clientX;
        y = e.clientY;
        cursor.classList.add("is-on");
      },
      { passive: true }
    );
    const follow = () => {
      cx += (x - cx) * 0.16;
      cy += (y - cy) * 0.16;
      cursor.style.transform = `translate(${cx}px, ${cy}px) translate(-50%, -50%)`;
      requestAnimationFrame(follow);
    };
    requestAnimationFrame(follow);
    document.addEventListener("pointerover", (e) => {
      const hoverable = e.target.closest("a, button, input, textarea, [data-open], [data-preview]");
      cursor.classList.toggle("is-hover", Boolean(hoverable));
    });
    document.addEventListener("mouseleave", () => cursor.classList.add("is-hidden"));
    document.addEventListener("mouseenter", () => cursor.classList.remove("is-hidden"));
  }

  /* website frame tilt */
  if (!isTouch && !reduced) {
    document.querySelectorAll(".site-shot").forEach((shot) => {
      shot.addEventListener("pointermove", (e) => {
        const r = shot.getBoundingClientRect();
        const dy = (e.clientY - r.top) / r.height;
        const img = shot.querySelector("img");
        if (img) img.style.transform = `translateY(${-dy * 22}%) scale(1.04)`;
      });
      shot.addEventListener("pointerleave", () => {
        const img = shot.querySelector("img");
        if (img) img.style.transform = "";
      });
    });
  }

  /* EmailJS — preserved from existing portfolio */
  if (window.emailjs && typeof window.emailjs.init === "function") {
    window.emailjs.init("eSd0_KRYBtgcERP-t");
    const form = document.getElementById("contact-form");
    const statusEl = form?.querySelector(".form-status");
    const submitBtn = form?.querySelector("button[type=submit]");
    form?.addEventListener("submit", (e) => {
      e.preventDefault();
      const emailInput = form.querySelector("#contact-email-input");
      const hiddenFromEmail = form.querySelector("#contact-from-email");
      if (emailInput && hiddenFromEmail) hiddenFromEmail.value = emailInput.value;
      if (submitBtn) submitBtn.disabled = true;
      if (statusEl) statusEl.textContent = "Sending…";
      window.emailjs
        .sendForm("service_gtvxs1k", "template_boofov7", form)
        .then(() => {
          if (statusEl) statusEl.textContent = "Message sent successfully.";
          form.reset();
        })
        .catch(() => {
          if (statusEl) statusEl.textContent = "Failed to send. Email krithish1445@gmail.com instead.";
        })
        .finally(() => {
          if (submitBtn) submitBtn.disabled = false;
        });
    });
  }

  /* preloader */
  const preloader = document.getElementById("preloader");
  const countEl = document.getElementById("preloader-count");
  let n = 0;
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    if (countEl) countEl.textContent = "100";
    document.body.classList.add("is-ready");
    preloader?.classList.add("is-done");
  };
  const tick = () => {
    if (finished) return;
    n = Math.min(100, n + (reduced ? 100 : 5 + Math.random() * 9));
    if (countEl) countEl.textContent = String(Math.floor(n)).padStart(2, "0");
    if (n >= 100) finish();
    else requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  window.addEventListener("load", () => {
    n = Math.max(n, 86);
  });
  setTimeout(finish, 1400);
})();

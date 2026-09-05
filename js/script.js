/* Portfolio interactions (vanilla JS) */

function $(selector, root = document) {
  return root.querySelector(selector);
}

function $all(selector, root = document) {
  return Array.from(root.querySelectorAll(selector));
}

function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

function initTheme() {
  const storageKey = "theme";
  const body = document.body;
  const toggle = document.querySelector("[data-theme-toggle]");

  function applyTheme(isDark) {
    body.classList.toggle("dark-mode", isDark);

    if (toggle) {
      const icon = toggle.querySelector("i");
      if (icon) {
        icon.classList.toggle("fa-moon", !isDark);
        icon.classList.toggle("fa-sun", isDark);
      }
      toggle.setAttribute(
        "aria-label",
        isDark ? "Switch to light mode" : "Switch to dark mode"
      );
    }

    try {
      window.localStorage.setItem(storageKey, isDark ? "dark" : "light");
    } catch {
      // Ignore storage errors
    }
  }

  let stored;
  try {
    stored = window.localStorage.getItem(storageKey);
  } catch {
    stored = null;
  }

  // Default: dark mode (matches current design) unless user chose light
  const isDarkInitial = stored ? stored === "dark" : true;
  applyTheme(isDarkInitial);

  if (toggle) {
    toggle.addEventListener("click", () => {
      const isDarkNow = body.classList.contains("dark-mode");
      applyTheme(!isDarkNow);
    });
  }
}

function initAOS() {
  if (window.AOS) {
    window.AOS.init({
      duration: 750,
      easing: "ease-out-cubic",
      once: true,
      offset: 80,
    });
  }
}

function initYear() {
  const el = $("#year");
  if (el) el.textContent = String(new Date().getFullYear());
}

function initMobileNav() {
  const toggle = $(".nav-toggle");
  const menu = $("#nav-menu");
  if (!toggle || !menu) return;

  function setOpen(isOpen) {
    menu.classList.toggle("is-open", isOpen);
    toggle.setAttribute("aria-expanded", String(isOpen));
    toggle.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
    document.body.style.overflow = isOpen ? "hidden" : "";
  }

  toggle.addEventListener("click", () => {
    const isOpen = menu.classList.contains("is-open");
    setOpen(!isOpen);
  });

  // Close on link click (mobile)
  $all(".nav-link", menu).forEach((link) => {
    link.addEventListener("click", () => setOpen(false));
  });

  // Close on outside click
  document.addEventListener("click", (e) => {
    const target = e.target;
    const isInside = menu.contains(target) || toggle.contains(target);
    if (!isInside && menu.classList.contains("is-open")) setOpen(false);
  });

  // Close on ESC
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menu.classList.contains("is-open")) setOpen(false);
  });
}

function initActiveNav() {
  const links = $all(".nav-link");
  const sections = links
    .map((a) => {
      const id = a.getAttribute("href")?.replace("#", "");
      if (!id) return null;
      const section = document.getElementById(id);
      return section ? { a, section } : null;
    })
    .filter(Boolean);

  if (!sections.length) return;

  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((e) => e.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (!visible) return;

      const id = visible.target.id;
      links.forEach((l) => l.classList.remove("is-active"));
      const active = links.find((l) => l.getAttribute("href") === `#${id}`);
      if (active) active.classList.add("is-active");
    },
    {
      root: null,
      threshold: [0.15, 0.35, 0.55],
      rootMargin: "-20% 0px -60% 0px",
    }
  );

  sections.forEach(({ section }) => observer.observe(section));
}

function initTyping() {
  const el = $("#typingText");
  if (!el) return;

  const roles = [
    "Full Stack .NET Web Developer",
    "DEPI Trainee | Team Leader",
    "C# | ASP.NET Core",
    "PHP & MySQL | NTI Graduate",
    "El Shorouk Academy",
  ];

  const speed = 55;
  const pause = 1000;
  const eraseSpeed = 30;

  let roleIndex = 0;
  let charIndex = 0;
  let isErasing = false;

  function tick() {
    const current = roles[roleIndex];
    if (!isErasing) {
      charIndex = clamp(charIndex + 1, 0, current.length);
      el.textContent = current.slice(0, charIndex);
      if (charIndex >= current.length) {
        isErasing = true;
        window.setTimeout(tick, pause);
        return;
      }
      window.setTimeout(tick, speed);
    } else {
      charIndex = clamp(charIndex - 1, 0, current.length);
      el.textContent = current.slice(0, charIndex);
      if (charIndex <= 0) {
        isErasing = false;
        roleIndex = (roleIndex + 1) % roles.length;
        window.setTimeout(tick, 250);
        return;
      }
      window.setTimeout(tick, eraseSpeed);
    }
  }

  tick();
}

function initBackToTop() {
  const btn = $("[data-back-to-top]");
  if (!btn) return;

  function sync() {
    const y = window.scrollY || document.documentElement.scrollTop;
    btn.classList.toggle("is-visible", y > 650);
  }

  sync();
  window.addEventListener("scroll", sync, { passive: true });

  btn.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}

function initCarousel() {
  const track = $("[data-carousel-track]");
  const items = $all("[data-carousel-item]");
  const dotsWrap = $("[data-carousel-dots]");
  const prev = $("[data-carousel-prev]");
  const next = $("[data-carousel-next]");
  if (!track || !items.length || !dotsWrap) return;

  let index = 0;
  let timer = null;
  let isPointerDown = false;
  let startX = 0;
  let currentX = 0;

  const dots = items.map((_, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "dot-btn";
    b.setAttribute("aria-label", `Go to testimonial ${i + 1}`);
    b.addEventListener("click", () => goTo(i));
    dotsWrap.appendChild(b);
    return b;
  });

  function setActiveDot(i) {
    dots.forEach((d) => d.classList.remove("is-active"));
    if (dots[i]) dots[i].classList.add("is-active");
  }

  function goTo(i) {
    index = (i + items.length) % items.length;
    const left = index * track.clientWidth;
    track.scrollTo({ left, behavior: "smooth" });
    setActiveDot(index);
  }

  function goNext() {
    goTo(index + 1);
  }

  function goPrev() {
    goTo(index - 1);
  }

  function startAuto() {
    stopAuto();
    timer = window.setInterval(goNext, 5200);
  }

  function stopAuto() {
    if (timer) window.clearInterval(timer);
    timer = null;
  }

  // Keep index in sync when user scrolls (mobile swipe)
  track.addEventListener(
    "scroll",
    () => {
      const i = Math.round(track.scrollLeft / track.clientWidth);
      index = clamp(i, 0, items.length - 1);
      setActiveDot(index);
    },
    { passive: true }
  );

  prev?.addEventListener("click", () => {
    stopAuto();
    goPrev();
    startAuto();
  });
  next?.addEventListener("click", () => {
    stopAuto();
    goNext();
    startAuto();
  });

  // Simple pointer swipe (works alongside native scroll)
  track.addEventListener("pointerdown", (e) => {
    isPointerDown = true;
    startX = e.clientX;
    currentX = startX;
    stopAuto();
  });
  track.addEventListener("pointermove", (e) => {
    if (!isPointerDown) return;
    currentX = e.clientX;
  });
  track.addEventListener("pointerup", () => {
    if (!isPointerDown) return;
    const delta = currentX - startX;
    isPointerDown = false;
    if (Math.abs(delta) > 40) {
      if (delta < 0) goNext();
      else goPrev();
    } else {
      goTo(index);
    }
    startAuto();
  });
  track.addEventListener("pointercancel", () => {
    isPointerDown = false;
    startAuto();
  });

  // Resize → keep aligned
  window.addEventListener("resize", () => goTo(index));

  setActiveDot(index);
  startAuto();
}

function initContactForm() {
  const form = $("#contactForm");
  if (!form) return;

  const note = $("#formNote");
  const nameEl = $("#name");
  const emailEl = $("#email");
  const messageEl = $("#message");

  function setError(field, msg) {
    const err = $(`[data-error-for="${field}"]`);
    if (err) err.textContent = msg || "";
  }

  function isEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value).trim());
  }

  function clearAll() {
    setError("name", "");
    setError("email", "");
    setError("message", "");
    if (note) note.textContent = "";
  }

  function validate() {
    clearAll();
    let ok = true;

    const name = nameEl?.value?.trim() ?? "";
    const email = emailEl?.value?.trim() ?? "";
    const message = messageEl?.value?.trim() ?? "";

    if (name.length < 2) {
      setError("name", "Please enter your name (at least 2 characters).");
      ok = false;
    }
    if (!isEmail(email)) {
      setError("email", "Please enter a valid email address.");
      ok = false;
    }
    if (message.length < 10) {
      setError("message", "Please write a message (at least 10 characters).");
      ok = false;
    }
    return ok;
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const ok = validate();
    if (!ok) {
      if (note) note.textContent = "Please fix the highlighted fields.";
      return;
    }

    // Demo behavior (no backend): show success and reset
    if (note) note.textContent = "Message sent! I’ll get back to you soon.";
    form.reset();
  });

  // Live validation after first submit attempt
  ["input", "blur"].forEach((evt) => {
    form.addEventListener(evt, () => {
      if (note?.textContent) validate();
    }, true);
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initTheme();
  initAOS();
  initYear();
  initMobileNav();
  initActiveNav();
  initTyping();
  initCarousel();
  initBackToTop();
  initContactForm();
});


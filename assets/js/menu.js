const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Mobile navigation drawer
const menuButton = document.querySelector(".menu-toggle");
const menu = document.querySelector("#primary-navigation");

if (menuButton && menu) {
  const setMenuOpen = (isOpen) => {
    menuButton.setAttribute("aria-expanded", String(isOpen));
    menuButton.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
    menu.classList.toggle("is-open", isOpen);
  };

  menuButton.addEventListener("click", () => {
    setMenuOpen(menuButton.getAttribute("aria-expanded") !== "true");
  });

  menu.addEventListener("click", (event) => {
    if (event.target.closest("a")) setMenuOpen(false);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menuButton.getAttribute("aria-expanded") === "true") {
      setMenuOpen(false);
      menuButton.focus();
    }
  });
}

// Scroll progress bar & subtle hero artwork parallax
const progressBar = document.querySelector(".scroll-progress");
const heroArtWrap = document.querySelector(".hero-art-wrap");
let ticking = false;

const updateScrollEffects = () => {
  const scrollY = window.scrollY;
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);

  if (progressBar) {
    progressBar.style.transform = `scaleX(${Math.min(1, scrollY / maxScroll)})`;
  }

  if (heroArtWrap && !reducedMotion && scrollY < window.innerHeight * 1.2) {
    const progress = Math.min(1, scrollY / window.innerHeight);
    heroArtWrap.style.transform = `translate3d(0, ${scrollY * 0.14}px, 0) scale(${1 + progress * 0.04})`;
    heroArtWrap.style.opacity = String(Math.max(0.25, 1 - progress * 0.65));
  }

  ticking = false;
};

if (progressBar || heroArtWrap) {
  window.addEventListener("scroll", () => {
    if (!ticking) {
      window.requestAnimationFrame(updateScrollEffects);
      ticking = true;
    }
  }, { passive: true });
  updateScrollEffects();
}

// Reveal animations on scroll
if ("IntersectionObserver" in window && !reducedMotion) {
  document.documentElement.classList.add("js");

  const revealItems = document.querySelectorAll("[data-reveal]");
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });

  revealItems.forEach((item, index) => {
    if (!item.style.getPropertyValue("--delay")) {
      item.style.setProperty("--delay", `${(index % 4) * 65}ms`);
    }
    revealObserver.observe(item);
  });
}

// Animated counters for proof strip
const counterEls = document.querySelectorAll("[data-count-to]");
if (counterEls.length && "IntersectionObserver" in window && !reducedMotion) {
  const counterObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      const target = Number(el.dataset.countTo);
      const prefix = el.dataset.prefix || "";
      const suffix = el.dataset.suffix || "";
      const duration = 1100;
      const start = performance.now();

      const step = (now) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        const current = Math.round(eased * target);
        el.textContent = `${prefix}${current}${suffix}`;
        if (t < 1) requestAnimationFrame(step);
      };

      requestAnimationFrame(step);
      observer.unobserve(el);
    });
  }, { threshold: 0.4 });

  counterEls.forEach((el) => counterObserver.observe(el));
}

// Active nav highlighting for single-page scroll anchors
const sectionLinks = [...document.querySelectorAll('.nav-links a[href^="#"]')];
const sectionRanges = sectionLinks
  .map((link) => {
    const el = document.querySelector(link.hash);
    return el ? { link, id: el.id, el } : null;
  })
  .filter(Boolean);

if (sectionRanges.length) {
  const updateActiveNav = () => {
    const marker = window.scrollY + window.innerHeight * 0.35;
    let activeId = sectionRanges[0].id;

    for (const item of sectionRanges) {
      const top = item.el.getBoundingClientRect().top + window.scrollY;
      if (marker >= top) activeId = item.id;
    }

    sectionRanges.forEach(({ link, id }) => {
      if (id === activeId) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  };

  let navTicking = false;
  window.addEventListener("scroll", () => {
    if (!navTicking) {
      window.requestAnimationFrame(() => {
        updateActiveNav();
        navTicking = false;
      });
      navTicking = true;
    }
  }, { passive: true });
  updateActiveNav();
}

// Lightbox for full-size case study image inspection
const lightbox = document.querySelector(".lightbox");
if (lightbox) {
  const lbImg = lightbox.querySelector(".lightbox-img");
  const lbCaption = lightbox.querySelector(".lightbox-caption");
  const lbClose = lightbox.querySelector(".lightbox-close");
  let lastTrigger = null;

  const closeLightbox = () => {
    lightbox.hidden = true;
    lbImg.removeAttribute("src");
    document.body.style.overflow = "";
    if (lastTrigger) lastTrigger.focus();
  };

  document.querySelectorAll("[data-lightbox]").forEach((trigger) => {
    trigger.addEventListener("click", () => {
      const img = trigger.querySelector("img");
      if (!img) return;
      lastTrigger = trigger;
      lbImg.src = img.currentSrc || img.src;
      lbImg.alt = img.alt;
      lbCaption.textContent = trigger.dataset.caption || img.alt;
      lightbox.hidden = false;
      document.body.style.overflow = "hidden";
      lbClose.focus();
    });
  });

  lbClose.addEventListener("click", closeLightbox);
  lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) closeLightbox();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !lightbox.hidden) closeLightbox();
  });
}

// One-click copy email with toast
const toast = document.querySelector(".toast");
const showToast = (msg) => {
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add("is-open");
  window.setTimeout(() => toast.classList.remove("is-open"), 2400);
};

document.querySelectorAll("[data-copy-email]").forEach((button) => {
  button.addEventListener("click", async () => {
    const email = button.dataset.copyEmail;
    try {
      await navigator.clipboard.writeText(email);
      showToast(`Copied ${email}`);
    } catch {
      showToast(email);
    }
  });
});

// Contact form handler (supports Formspree / Web3Forms endpoint or mailto fallback)
const contactForm = document.querySelector("#contact-form");
if (contactForm) {
  const statusEl = contactForm.querySelector(".form-status");
  const endpoint = contactForm.dataset.formEndpoint?.trim();

  contactForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const formData = new FormData(contactForm);
    const name = String(formData.get("name") || "").trim();
    const email = String(formData.get("email") || "").trim();
    const topic = String(formData.get("topic") || "General inquiry").trim();
    const message = String(formData.get("message") || "").trim();

    if (!name || !email || !message) {
      statusEl.textContent = "Please fill in your name, email, and message.";
      statusEl.className = "form-status is-error";
      return;
    }

    if (endpoint) {
      statusEl.textContent = "Sending your message…";
      statusEl.className = "form-status";
      try {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: { Accept: "application/json" },
          body: formData
        });
        if (!res.ok) throw new Error("Submit failed");
        contactForm.reset();
        statusEl.textContent = "Message sent! Thanks for reaching out — I'll get back to you soon.";
        statusEl.className = "form-status is-success";
      } catch {
        statusEl.textContent = "Something went wrong sending the form. Please email asmita1997.ab@gmail.com directly.";
        statusEl.className = "form-status is-error";
      }
      return;
    }

    // Graceful mailto fallback until Formspree / Web3Forms endpoint is added
    const subject = encodeURIComponent(`[Portfolio · ${topic}] From ${name}`);
    const body = encodeURIComponent(`Hi Asmita,\n\n${message}\n\n— ${name}\n${email}`);
    statusEl.textContent = "Opening your email app with your message pre-filled…";
    statusEl.className = "form-status is-success";
    window.location.href = `mailto:asmita1997.ab@gmail.com?subject=${subject}&body=${body}`;
  });
}

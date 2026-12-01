const root = document.documentElement;
const topbar = document.querySelector(".topbar");
const navToggle = document.querySelector(".nav-toggle");
const mobileNav = document.querySelector("#mobile-nav");
const sectionLinks = document.querySelectorAll("[data-section-nav] a");
const sections = document.querySelectorAll("main section[id]");
const themeToggles = document.querySelectorAll("[data-theme-toggle]");
const toast = document.querySelector("#toast");
const themeStorageKey = "cv-theme-v2";

/* ---------- UI strings for each page language (<html lang="...">) ---------- */
const strings = {
  en: {
    toLight: "Switch to light theme",
    toDark: "Switch to dark theme",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    copied: "Email copied to clipboard",
    copyBlocked: "Copy blocked by the browser. Email: ",
    printBlocked: "The print dialog is blocked here. Open the page in its own tab and press Ctrl+P (Mac: Cmd+P) to save a PDF.",
  },
  vi: {
    toLight: "Chuyển sang giao diện sáng",
    toDark: "Chuyển sang giao diện tối",
    openMenu: "Mở menu",
    closeMenu: "Đóng menu",
    copied: "Đã chép email",
    copyBlocked: "Trình duyệt chặn sao chép. Email: ",
    printBlocked: "Hộp thoại in bị chặn ở đây. Hãy mở trang ở tab riêng rồi nhấn Ctrl+P (Mac: Cmd+P) để lưu PDF.",
  },
};
const t = strings[(root.lang || "en").slice(0, 2)] || strings.en;

/* ---------- Toast ---------- */
let toastTimer;
const showToast = (message) => {
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("show"), 3200);
};

/* ---------- Theme (initial value is set by the inline script in <head>) ---------- */
const getTheme = () => (root.getAttribute("data-theme") === "dark" ? "dark" : "light");

const syncThemeUi = () => {
  const isDark = getTheme() === "dark";
  themeToggles.forEach((button) => button.setAttribute("aria-label", isDark ? t.toLight : t.toDark));
  const themeColor = document.querySelector('meta[name="theme-color"]');
  if (themeColor) themeColor.setAttribute("content", isDark ? "#0c0d10" : "#f6f5f1");
};

themeToggles.forEach((button) => {
  button.addEventListener("click", () => {
    const next = getTheme() === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try {
      localStorage.setItem(themeStorageKey, next);
    } catch (error) {
      /* Storage can be blocked (private mode); the theme still applies for this visit. */
    }
    syncThemeUi();
  });
});

syncThemeUi();

// ?print=1 is set by the Save PDF fallback below (page reopened in its own tab to print there).
const autoPrint = /[?&]print=1(?:&|$)/.test(window.location.search);

// Drop ?theme=... (language switch, already applied in <head>) and ?print=1 so the address stays clean.
if (/[?&](theme|print)=/.test(window.location.search)) {
  try {
    const url = new URL(window.location.href);
    url.searchParams.delete("theme");
    url.searchParams.delete("print");
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
  } catch (error) {
    /* History API blocked in some sandboxed frames: the parameter just stays in the address. */
  }
}

/* ---------- Mobile navigation ---------- */
const setMenuOpen = (open) => {
  if (!navToggle || !mobileNav) return;
  mobileNav.classList.toggle("open", open);
  navToggle.setAttribute("aria-expanded", String(open));
  navToggle.setAttribute("aria-label", open ? t.closeMenu : t.openMenu);
};

if (navToggle && mobileNav) {
  navToggle.addEventListener("click", () => setMenuOpen(!mobileNav.classList.contains("open")));

  mobileNav.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => setMenuOpen(false)));

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && mobileNav.classList.contains("open")) {
      setMenuOpen(false);
      navToggle.focus();
    }
  });

  document.addEventListener("click", (event) => {
    if (!mobileNav.classList.contains("open")) return;
    if (mobileNav.contains(event.target) || navToggle.contains(event.target)) return;
    setMenuOpen(false);
  });
}

/* ---------- Mobile top bar: show name once the profile card is gone, plus reading progress ---------- */
if (topbar) {
  const profileCard = document.querySelector(".sidebar .profile");
  if (profileCard && "IntersectionObserver" in window) {
    new IntersectionObserver(
      ([entry]) => topbar.classList.toggle("is-condensed", !entry.isIntersecting),
      { rootMargin: `-${topbar.offsetHeight || 60}px 0px 0px 0px` }
    ).observe(profileCard);
  }

  const progressBar = topbar.querySelector(".read-progress span");
  let progressFrame = 0;
  const updateProgress = () => {
    progressFrame = 0;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    if (progressBar) progressBar.style.transform = `scaleX(${ratio})`;
  };
  const queueProgress = () => {
    if (!progressFrame) progressFrame = window.requestAnimationFrame(updateProgress);
  };
  window.addEventListener("scroll", queueProgress, { passive: true });
  window.addEventListener("resize", queueProgress);
  updateProgress();
}

/* ---------- Highlight the section in view (sidebar + mobile menu) ----------
   Active = the last section whose top has passed a line just below the top bar, which is where a
   section lands when its link is clicked (scroll-margin-top). Recomputed on every scroll frame, so it
   does not depend on the order of observer events while smooth-scrolling across several sections.
   At the very bottom of the page the last section wins (it is too short to reach the line).
   A clicked link stays active until the visitor scrolls by hand, so a short section such as
   Education is not replaced by the one below it when the page cannot scroll any further. */
const setActiveSection = (id) => {
  sectionLinks.forEach((link) => link.classList.toggle("active", link.getAttribute("href") === `#${id}`));
};

const topbarOffset = () => (topbar ? topbar.getBoundingClientRect().height : 0);

const sectionInView = () => {
  if (!sections.length) return null;
  if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
    return sections[sections.length - 1].id;
  }
  const line = topbarOffset() + 24;
  let current = sections[0];
  sections.forEach((section) => {
    if (section.getBoundingClientRect().top <= line) current = section;
  });
  return current.id;
};

let pinnedSection = null;
let spyFrame = 0;
const updateActiveSection = () => {
  spyFrame = 0;
  setActiveSection(pinnedSection || sectionInView());
};
const queueActiveSection = () => {
  if (!spyFrame) spyFrame = window.requestAnimationFrame(updateActiveSection);
};

sectionLinks.forEach((link) => {
  link.addEventListener("click", () => {
    pinnedSection = link.getAttribute("href").slice(1);
    setActiveSection(pinnedSection);
  });
});

// Any scrolling done by the visitor releases the pinned link (mousedown also covers the scrollbar).
["wheel", "touchstart", "keydown", "mousedown"].forEach((type) =>
  window.addEventListener(
    type,
    (event) => {
      if (event.target.closest && event.target.closest("[data-section-nav] a")) return;
      pinnedSection = null;
    },
    { passive: true }
  )
);

window.addEventListener("scroll", queueActiveSection, { passive: true });
window.addEventListener("resize", queueActiveSection);
window.addEventListener("load", queueActiveSection);
updateActiveSection();

/* ---------- Language switch: keep the same screen position on the other language page ----------
   Both pages share the same section ids but have different text lengths, so the position is saved
   as "section id + how far (0..1) the reading line is inside that section" and mapped back on the
   other page. Above the first section (profile card on phones) the raw offset is kept instead.
   The target URL carries no #hash, so the browser does not jump or smooth-scroll on load. */
const langScrollKey = "cv-lang-scroll";

const readingLine = () => {
  const height = topbar ? topbar.getBoundingClientRect().height : 0;
  return height;
};

const atPageBottom = () =>
  window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;

const captureScrollPosition = () => {
  if (atPageBottom()) return { bottom: true };
  const line = readingLine();
  let anchor = null;
  sections.forEach((section) => {
    if (section.getBoundingClientRect().top <= line + 1) anchor = section;
  });
  if (!anchor) return { raw: window.scrollY };
  const rect = anchor.getBoundingClientRect();
  return { id: anchor.id, progress: (line - rect.top) / rect.height };
};

const restoreScrollPosition = (saved) => {
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  let top;
  if (saved.bottom) {
    top = maxScroll;
  } else if (typeof saved.raw === "number") {
    top = saved.raw;
  } else {
    const section = document.getElementById(saved.id);
    if (!section) return;
    const sectionTop = section.getBoundingClientRect().top + window.scrollY;
    top = sectionTop + saved.progress * section.offsetHeight - readingLine();
  }
  window.scrollTo({ top: Math.max(0, Math.min(top, maxScroll)), behavior: "instant" });
};

document.querySelectorAll("[data-lang-switch]").forEach((link) => {
  link.addEventListener("click", () => {
    // No #hash (avoids a jump on load); carry the theme so it survives even when storage is blocked.
    const base = link.getAttribute("href").split(/[?#]/)[0];
    link.setAttribute("href", `${base}?theme=${getTheme()}`);
    if (window.scrollY < 2) return;
    try {
      sessionStorage.setItem(langScrollKey, JSON.stringify({ ...captureScrollPosition(), time: Date.now() }));
    } catch (error) {
      /* Storage blocked: the other page simply opens at the top. */
    }
  });
});

(() => {
  let saved = null;
  try {
    saved = JSON.parse(sessionStorage.getItem(langScrollKey) || "null");
    sessionStorage.removeItem(langScrollKey);
  } catch (error) {
    saved = null;
  }
  if (!saved || Date.now() - saved.time > 15000) return;

  restoreScrollPosition(saved);

  // Web fonts and images can change the page height after the first paint: re-apply once they are
  // ready, unless the visitor has already started scrolling.
  let userScrolled = false;
  const markUserScroll = () => {
    userScrolled = true;
  };
  ["wheel", "touchmove", "keydown", "mousedown"].forEach((type) =>
    window.addEventListener(type, markUserScroll, { once: true, passive: true })
  );
  const reapply = () => {
    if (!userScrolled) restoreScrollPosition(saved);
  };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(reapply);
  window.addEventListener("load", reapply, { once: true });
})();

/* ---------- Photo popup: click the avatar to see the full photo ---------- */
const photoDialog = document.querySelector("#photo-dialog");
if (photoDialog) {
  const canModal = typeof photoDialog.showModal === "function";
  let photoOpener = null;
  document.querySelectorAll("[data-photo-open]").forEach((button) => {
    button.addEventListener("click", () => {
      if (!canModal) {
        // Very old browsers without <dialog>: just open the image itself.
        window.open(photoDialog.querySelector("img").src, "_blank", "noopener");
        return;
      }
      photoOpener = button;
      photoDialog.showModal();
    });
  });
  // Give keyboard focus back to the avatar right away: the dialog's "close" event is async and can be
  // late (background tabs), which would leave focus on the button of a closed dialog meanwhile.
  const returnFocus = () => {
    if (photoOpener && photoOpener.isConnected) photoOpener.focus({ preventScroll: true });
  };
  const closePhoto = () => {
    if (photoDialog.open) photoDialog.close();
    returnFocus();
  };
  photoDialog.querySelectorAll("[data-photo-close]").forEach((button) => button.addEventListener("click", closePhoto));
  // A click outside the photo lands on the dialog element itself (its backdrop area).
  photoDialog.addEventListener("click", (event) => {
    if (event.target === photoDialog) closePhoto();
  });
  // Esc closes the dialog natively; this covers that path.
  photoDialog.addEventListener("close", returnFocus);
}

/* ---------- Actions ---------- */
/* Save PDF = the browser print dialog (print styles turn the page into an A4 CV).
   A sandboxed preview frame (e.g. a claude.ai artifact) silently ignores print(): no dialog, no error.
   print() is blocking and fires "beforeprint" first, so if that never fired while we are inside a frame,
   reopen the page in its own tab with ?print=1 and print from there. */
const isFramed = (() => {
  try {
    return window.self !== window.top;
  } catch (error) {
    return true;
  }
})();

const printPage = (allowNewTab) => {
  let started = false;
  const markStarted = () => {
    started = true;
  };
  window.addEventListener("beforeprint", markStarted, { once: true });
  try {
    window.print();
  } catch (error) {
    /* Treated like an ignored call below. */
  }
  window.removeEventListener("beforeprint", markStarted);
  // Top-level click: trust the browser (some, e.g. iOS Safari, open the dialog without a synchronous event).
  if (started || (!isFramed && allowNewTab)) return;

  if (allowNewTab) {
    const url = new URL(window.location.href);
    url.hash = "";
    url.searchParams.set("theme", getTheme());
    url.searchParams.set("print", "1");
    let opened = null;
    try {
      opened = window.open(url.toString(), "_blank");
    } catch (error) {
      opened = null;
    }
    if (opened) return;
  }
  showToast(t.printBlocked);
};

document.querySelectorAll("[data-print]").forEach((button) => {
  button.addEventListener("click", () => printPage(true));
});

if (autoPrint) {
  // Wait for fonts and images so the PDF is laid out with the final typography.
  const startPrint = () => window.setTimeout(() => printPage(false), 300);
  const whenFontsReady = () =>
    document.fonts && document.fonts.ready ? document.fonts.ready.then(startPrint) : startPrint();
  if (document.readyState === "complete") whenFontsReady();
  else window.addEventListener("load", whenFontsReady, { once: true });
}

document.querySelectorAll("[data-copy-email]").forEach((button) => {
  button.addEventListener("click", async () => {
    const email = button.dataset.copyEmail;
    try {
      await navigator.clipboard.writeText(email);
      showToast(t.copied);
    } catch (error) {
      showToast(t.copyBlocked + email);
    }
  });
});

document.querySelectorAll("[data-year]").forEach((node) => {
  node.textContent = new Date().getFullYear();
});

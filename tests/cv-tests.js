"use strict";
/* UI tests for the CV pages. Each case loads a page (EN "/" or VI "/vi/") into a same-origin iframe,
   presses buttons with synthetic pointer/mouse/keyboard events and checks the DOM.
   window.print, window.open and the clipboard are replaced by stubs so nothing real opens.
   Case ids match tests/TEST-PLAN.md. */

const ROOT = new URL("../", location.href);
const STORE = "cv-theme-v2";
const LANG_SCROLL = "cv-lang-scroll";
const YEAR = String(new Date().getFullYear());
const EMAIL = "htlxh1@gmail.com";
const DESKTOP = { width: 1280, height: 800 };
const MOBILE = { width: 375, height: 812 };
const SECTIONS = ["summary", "experience", "projects", "skills", "education", "contact"];
const LANGS = ["en", "vi"];

const T = {
  en: {
    path: "",
    other: "vi",
    toLight: "Switch to light theme",
    toDark: "Switch to dark theme",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    copied: "Email copied to clipboard",
    copyBlocked: "Copy blocked by the browser. Email: ",
    printBlocked:
      "The print dialog is blocked here. Open the page in its own tab and press Ctrl+P (Mac: Cmd+P) to save a PDF.",
  },
  vi: {
    path: "vi/",
    other: "en",
    toLight: "Chuyển sang giao diện sáng",
    toDark: "Chuyển sang giao diện tối",
    openMenu: "Mở menu",
    closeMenu: "Đóng menu",
    copied: "Đã chép email",
    copyBlocked: "Trình duyệt chặn sao chép. Email: ",
    printBlocked: "Hộp thoại in bị chặn ở đây. Hãy mở trang ở tab riêng rồi nhấn Ctrl+P (Mac: Cmd+P) để lưu PDF.",
  },
};

/* ---------- small helpers ---------- */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitFor(fn, timeout, label) {
  const end = performance.now() + timeout;
  while (performance.now() < end) {
    try {
      const value = fn();
      if (value) return value;
    } catch (error) {
      /* keep waiting */
    }
    await sleep(40);
  }
  throw new Error(`Hết thời gian chờ (${timeout} ms): ${label}`);
}

const fail = (message) => {
  throw new Error(message);
};
const assert = (condition, message) => {
  if (!condition) fail(message);
};
const eq = (actual, expected, what) => {
  if (actual !== expected) fail(`${what}: mong đợi ${JSON.stringify(expected)}, nhận ${JSON.stringify(actual)}`);
};
const skip = (message) => {
  const error = new Error(message);
  error.skip = true;
  throw error;
};

const setStoredTheme = (value) => {
  if (value) localStorage.setItem(STORE, value);
  else localStorage.removeItem(STORE);
};

/* ---------- page in an iframe ---------- */
const stage = document.getElementById("stage");
let frame = null;

function frameUrl(lang, query = "") {
  return new URL(T[lang].path + query, ROOT).href;
}

// Resolves on the iframe's next load. onLoad runs inside the load event, before page timers fire.
function nextLoad(onLoad) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Trang không tải xong sau 15 giây")), 15000);
    frame.addEventListener(
      "load",
      () => {
        clearTimeout(timer);
        if (onLoad) onLoad(frame.contentWindow);
        resolve();
      },
      { once: true }
    );
  });
}

async function pageReady() {
  const win = frame.contentWindow;
  const doc = win.document;
  await waitFor(() => doc.readyState === "complete", 8000, "trang tải xong");
  // The footer year is filled by the last lines of script.js: proves the script ran to the end.
  await waitFor(
    () => {
      const node = doc.querySelector("[data-year]");
      return node && node.textContent === YEAR;
    },
    4000,
    "script.js chạy tới cuối (năm ở footer)"
  );
  await sleep(150);
  return { win, doc };
}

async function loadPage(lang, { size = DESKTOP, query = "", onLoad } = {}) {
  if (frame) frame.remove();
  frame = document.createElement("iframe");
  frame.title = "CV test frame";
  frame.style.width = `${size.width}px`;
  frame.style.height = `${size.height}px`;
  stage.appendChild(frame);
  const loaded = nextLoad(onLoad);
  frame.src = frameUrl(lang, query);
  await loaded;
  return pageReady();
}

const q = (doc, selector) => {
  const element = doc.querySelector(selector);
  assert(element, `Không tìm thấy ${selector}`);
  return element;
};

const isVisible = (element) => {
  const rect = element.getBoundingClientRect();
  const style = element.ownerDocument.defaultView.getComputedStyle(element);
  return rect.width > 0 && rect.height > 0 && style.visibility !== "hidden" && style.display !== "none";
};

const qv = (doc, selector) => {
  const element = q(doc, selector);
  assert(isVisible(element), `${selector} đang bị ẩn, người dùng không bấm được`);
  return element;
};

// Same event sequence as a real mouse click (the page listens to mousedown to release a pinned menu item).
function press(element) {
  const win = element.ownerDocument.defaultView;
  const init = { bubbles: true, cancelable: true, view: win, button: 0 };
  element.dispatchEvent(new win.PointerEvent("pointerdown", init));
  element.dispatchEvent(new win.MouseEvent("mousedown", init));
  element.dispatchEvent(new win.PointerEvent("pointerup", init));
  element.dispatchEvent(new win.MouseEvent("mouseup", init));
  element.click();
}

function pressKey(doc, key) {
  const win = doc.defaultView;
  (doc.activeElement || doc.body).dispatchEvent(new win.KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
}

// Scrolling done "by hand": a wheel event first (releases a pinned menu item), then an instant jump.
async function scrollByHand(win, top) {
  win.dispatchEvent(new win.WheelEvent("wheel", { bubbles: true, deltaY: 100 }));
  win.scrollTo({ top, behavior: "instant" });
  await sleep(60);
}

const theme = (doc) => doc.documentElement.getAttribute("data-theme");
const maxScroll = (win) => win.document.documentElement.scrollHeight - win.innerHeight;
const toast = (doc) => q(doc, "#toast");
const toastShown = (doc) => toast(doc).classList.contains("show");
const activeIds = (doc, navSelector) =>
  [...doc.querySelectorAll(`${navSelector} a.active`)].map((link) => link.getAttribute("href").slice(1));
const topbarHeight = (doc) => doc.querySelector(".topbar").getBoundingClientRect().height;
const absTop = (win, element) => element.getBoundingClientRect().top + win.scrollY;

function stubPrint(win, { dialogOpens }) {
  const log = { print: 0 };
  win.print = () => {
    log.print += 1;
    if (dialogOpens) win.dispatchEvent(new win.Event("beforeprint"));
  };
  return log;
}

function stubOpen(win, { allowed }) {
  const log = { urls: [] };
  win.open = (url) => {
    log.urls.push(String(url));
    return allowed ? {} : null;
  };
  return log;
}

/* ---------- registry ---------- */
const cases = [];
const tc = (id, lang, title, fn) => cases.push({ id, lang, title, fn });
const ctx = { popup: null };

/* ===== Theme (TH) ===== */
LANGS.forEach((lang) => {
  tc("TH-01", lang, "Chưa lưu theme: theo hệ thống", async () => {
    setStoredTheme(null);
    const { win, doc } = await loadPage(lang);
    const expected = win.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    eq(theme(doc), expected, "Theme khi chưa lưu");
  });

  tc("TH-02", lang, "Theme đã lưu được dùng", async () => {
    for (const saved of ["light", "dark"]) {
      setStoredTheme(saved);
      const { doc } = await loadPage(lang);
      eq(theme(doc), saved, `Theme khi đã lưu "${saved}"`);
    }
  });

  tc("TH-03", lang, "?theme=dark thắng bộ nhớ, được lưu, URL được dọn", async () => {
    setStoredTheme("light");
    const { win, doc } = await loadPage(lang, { query: "?theme=dark" });
    eq(theme(doc), "dark", "Theme");
    eq(localStorage.getItem(STORE), "dark", "Theme đã lưu");
    eq(win.location.search, "", "Phần ?… của URL sau khi tải");
  });

  const toggleCase = (id, title, size, selector) =>
    tc(id, lang, title, async () => {
      setStoredTheme("light");
      const { doc } = await loadPage(lang, { size });
      const button = qv(doc, selector);
      const meta = q(doc, 'meta[name="theme-color"]');
      const allToggles = [...doc.querySelectorAll("[data-theme-toggle]")];
      eq(button.getAttribute("aria-label"), T[lang].toDark, "Nhãn nút lúc đầu");

      press(button);
      eq(theme(doc), "dark", "Theme sau lần bấm 1");
      eq(localStorage.getItem(STORE), "dark", "Theme đã lưu sau lần bấm 1");
      eq(meta.getAttribute("content"), "#0c0d10", "meta theme-color sau lần bấm 1");
      allToggles.forEach((toggle) => eq(toggle.getAttribute("aria-label"), T[lang].toLight, "Nhãn mọi nút theme"));

      press(button);
      eq(theme(doc), "light", "Theme sau lần bấm 2");
      eq(localStorage.getItem(STORE), "light", "Theme đã lưu sau lần bấm 2");
      eq(meta.getAttribute("content"), "#f6f5f1", "meta theme-color sau lần bấm 2");
      eq(button.getAttribute("aria-label"), T[lang].toDark, "Nhãn nút sau lần bấm 2");
    });

  toggleCase("TH-04", "Điện thoại: nút theme ở thanh trên", MOBILE, ".topbar [data-theme-toggle]");
  toggleCase("TH-05", "Máy tính: nút theme ở sidebar", DESKTOP, ".sidebar [data-theme-toggle]");
});

/* ===== Language switch (LG) ===== */
LANGS.forEach((lang) => {
  const other = T[lang].other;
  const expectedBase = lang === "en" ? "vi/" : "../";

  const switchCase = (id, title, size, selector) =>
    tc(id, lang, title, async () => {
      setStoredTheme("light");
      const { doc } = await loadPage(lang, { size });
      press(qv(doc, size === MOBILE ? ".topbar [data-theme-toggle]" : ".sidebar [data-theme-toggle]"));
      eq(theme(doc), "dark", "Theme trước khi đổi ngôn ngữ");
      const link = qv(doc, selector);
      const loaded = nextLoad();
      press(link);
      eq(link.getAttribute("href"), `${expectedBase}?theme=dark`, "href của link lúc bấm");
      await loaded;
      const next = await pageReady();
      eq(next.doc.documentElement.lang, other, "Ngôn ngữ trang mới");
      eq(theme(next.doc), "dark", "Theme trang mới");
      eq(next.win.location.search + next.win.location.hash, "", "Phần ?…#… của URL trang mới");
    });

  switchCase("LG-01", "Máy tính: EN/VI ở sidebar giữ theme, URL sạch", DESKTOP, ".sidebar [data-lang-switch]");
  switchCase("LG-05", "Điện thoại: EN/VI ở thanh trên", MOBILE, ".topbar [data-lang-switch]");

  tc("LG-02", lang, "Bộ nhớ bị xoá trước khi bấm: vẫn giữ theme", async () => {
    setStoredTheme("light");
    const { doc } = await loadPage(lang);
    press(qv(doc, ".sidebar [data-theme-toggle]"));
    setStoredTheme(null);
    const loaded = nextLoad();
    press(qv(doc, ".sidebar [data-lang-switch]"));
    await loaded;
    const next = await pageReady();
    eq(theme(next.doc), "dark", "Theme trang mới khi bộ nhớ trống");
  });

  tc("LG-03", lang, "Đang ở giữa Selected work: sang trang kia vẫn ở đó", async () => {
    const { win, doc } = await loadPage(lang);
    const projects = q(doc, "#projects");
    const target = absTop(win, projects) + projects.offsetHeight * 0.4;
    win.scrollTo({ top: target, behavior: "instant" });
    await sleep(100);
    const before = -projects.getBoundingClientRect().top / projects.offsetHeight;
    const loaded = nextLoad();
    press(qv(doc, ".sidebar [data-lang-switch]"));
    await loaded;
    const next = await pageReady();
    const section = q(next.doc, "#projects");
    const after = await waitFor(
      () => {
        const rect = section.getBoundingClientRect();
        return rect.top <= 1 && rect.bottom > 0 ? -rect.top / section.offsetHeight : 0;
      },
      4000,
      "trang mới cuộn tới Selected work"
    );
    assert(Math.abs(after - before) < 0.05, `Vị trí trong mục: trước ${before.toFixed(2)}, sau ${after.toFixed(2)}`);
  });

  tc("LG-04", lang, "Ở đầu trang: sang trang kia vẫn ở đầu", async () => {
    sessionStorage.removeItem(LANG_SCROLL);
    const { doc } = await loadPage(lang);
    const loaded = nextLoad();
    press(qv(doc, ".sidebar [data-lang-switch]"));
    await loaded;
    const next = await pageReady();
    eq(next.win.scrollY, 0, "scrollY trang mới");
  });
});

/* ===== Mobile menu (MN) ===== */
LANGS.forEach((lang) => {
  const openMenu = (doc) => {
    const toggle = qv(doc, ".nav-toggle");
    const nav = q(doc, "#mobile-nav");
    if (!nav.classList.contains("open")) press(toggle);
    assert(nav.classList.contains("open"), "Menu không mở");
    return { toggle, nav };
  };

  tc("MN-01", lang, "Bấm nút menu: mở", async () => {
    const { doc } = await loadPage(lang, { size: MOBILE });
    const toggle = qv(doc, ".nav-toggle");
    eq(toggle.getAttribute("aria-label"), T[lang].openMenu, "Nhãn lúc đầu");
    press(toggle);
    assert(q(doc, "#mobile-nav").classList.contains("open"), "Menu chưa mở");
    eq(toggle.getAttribute("aria-expanded"), "true", "aria-expanded");
    eq(toggle.getAttribute("aria-label"), T[lang].closeMenu, "Nhãn khi mở");
    assert(isVisible(q(doc, "#mobile-nav a")), "Link trong menu không hiện");
  });

  tc("MN-02", lang, "Bấm nút menu lần nữa: đóng", async () => {
    const { doc } = await loadPage(lang, { size: MOBILE });
    const { toggle, nav } = openMenu(doc);
    press(toggle);
    assert(!nav.classList.contains("open"), "Menu chưa đóng");
    eq(toggle.getAttribute("aria-expanded"), "false", "aria-expanded");
    eq(toggle.getAttribute("aria-label"), T[lang].openMenu, "Nhãn khi đóng");
  });

  tc("MN-03", lang, "Bấm link trong menu: đóng menu, cuộn tới mục", async () => {
    const { win, doc } = await loadPage(lang, { size: MOBILE });
    const { nav } = openMenu(doc);
    const section = q(doc, "#skills");
    const landing = topbarHeight(doc) + 8;
    const target = Math.min(maxScroll(win), absTop(win, section) - landing);
    press(q(nav, 'a[href="#skills"]'));
    assert(!nav.classList.contains("open"), "Menu chưa đóng sau khi bấm link");
    await waitFor(() => Math.abs(win.scrollY - target) <= 3, 8000, "cuộn tới #skills");
    await waitFor(() => activeIds(doc, "#mobile-nav").join() === "skills", 2000, "mục Skills sáng");
  });

  tc("MN-04", lang, "Nhấn Esc: đóng menu, con trỏ về nút menu", async () => {
    const { doc } = await loadPage(lang, { size: MOBILE });
    const { toggle, nav } = openMenu(doc);
    pressKey(doc, "Escape");
    assert(!nav.classList.contains("open"), "Menu chưa đóng");
    assert(doc.activeElement === toggle, "Con trỏ bàn phím không về nút menu");
  });

  tc("MN-05", lang, "Bấm ra ngoài: đóng; bấm trong menu: vẫn mở", async () => {
    const { doc } = await loadPage(lang, { size: MOBILE });
    const { nav } = openMenu(doc);
    press(nav);
    assert(nav.classList.contains("open"), "Menu bị đóng khi bấm vào khoảng trống trong menu");
    press(q(doc, "main"));
    assert(!nav.classList.contains("open"), "Menu chưa đóng khi bấm ra ngoài");
  });
});

/* ===== Scroll-spy (SP) ===== */
async function clickSectionLink(win, doc, navSelector, id, { openMenuFirst = false } = {}) {
  if (openMenuFirst) {
    const nav = q(doc, "#mobile-nav");
    if (!nav.classList.contains("open")) press(qv(doc, ".nav-toggle"));
  }
  const section = q(doc, `#${id}`);
  const landing = topbarHeight(doc) + 8;
  const target = Math.max(0, Math.min(maxScroll(win), absTop(win, section) - landing));
  press(q(doc, `${navSelector} a[href="#${id}"]`));
  await waitFor(() => Math.abs(win.scrollY - target) <= 3, 10000, `cuộn tới #${id}`);
  await sleep(200);
  eq(activeIds(doc, navSelector).join(), id, `Mục sáng sau khi bấm #${id}`);
  eq(activeIds(doc, "[data-section-nav]").filter((x) => x !== id).length, 0, "Không có mục khác cùng sáng");
}

LANGS.forEach((lang) => {
  const orderCase = (id, title, order) =>
    tc(id, lang, title, async () => {
      const { win, doc } = await loadPage(lang);
      for (const section of order) await clickSectionLink(win, doc, ".side-nav", section);
    });

  orderCase("SP-01", "Máy tính: bấm 6 mục theo thứ tự xuôi", SECTIONS);
  orderCase("SP-02", "Máy tính: bấm 6 mục theo thứ tự ngược", [...SECTIONS].reverse());
  orderCase("SP-03", "Máy tính: bấm nhảy cóc", ["contact", "summary", "education", "experience", "skills", "projects"]);

  tc("SP-04", lang, "Cuộn tay: mục ở đầu màn hình sáng", async () => {
    const { win, doc } = await loadPage(lang);
    for (const id of SECTIONS) {
      const top = absTop(win, q(doc, `#${id}`)) - 8;
      const expected = top >= maxScroll(win) - 2 ? "contact" : id;
      await scrollByHand(win, top);
      await waitFor(() => activeIds(doc, ".side-nav").join() === expected, 2000, `#${expected} sáng khi cuộn tới #${id}`);
    }
    await scrollByHand(win, maxScroll(win));
    await waitFor(() => activeIds(doc, ".side-nav").join() === "contact", 2000, "Contact sáng ở đáy trang");
    await scrollByHand(win, 0);
    await waitFor(() => activeIds(doc, ".side-nav").join() === "summary", 2000, "Summary sáng ở đầu trang");
  });

  tc("SP-05", lang, "Bấm Education rồi cuộn tay: mục sáng đi theo", async () => {
    const { win, doc } = await loadPage(lang);
    await clickSectionLink(win, doc, ".side-nav", "education");
    await scrollByHand(win, absTop(win, q(doc, "#projects")) - 8);
    await waitFor(() => activeIds(doc, ".side-nav").join() === "projects", 2000, "Selected work sáng sau khi cuộn tay");
  });

  tc("SP-06", lang, "Điện thoại: bấm 6 mục trong menu", async () => {
    const { win, doc } = await loadPage(lang, { size: MOBILE });
    for (const id of ["education", "summary", "contact", "skills", "experience", "projects"]) {
      await clickSectionLink(win, doc, "#mobile-nav", id, { openMenuFirst: true });
    }
  });
});

/* ===== Mobile top bar (TB) ===== */
LANGS.forEach((lang) => {
  tc("TB-01", lang, "Qua thẻ hồ sơ: hiện ảnh + tên; về đầu: ẩn", async () => {
    const { win, doc } = await loadPage(lang, { size: MOBILE });
    const topbar = q(doc, ".topbar");
    await sleep(200);
    assert(!topbar.classList.contains("is-condensed"), "Đầu trang mà tên đã hiện");
    const profile = q(doc, ".sidebar .profile");
    win.scrollTo({ top: absTop(win, profile) + profile.offsetHeight + 200, behavior: "instant" });
    await waitFor(() => topbar.classList.contains("is-condensed"), 3000, "tên hiện sau khi qua thẻ hồ sơ");
    win.scrollTo({ top: 0, behavior: "instant" });
    await waitFor(() => !topbar.classList.contains("is-condensed"), 3000, "tên ẩn khi về đầu trang");
  });

  tc("TB-02", lang, "Vạch tiến độ: 0 / 0,5 / 1", async () => {
    const { win, doc } = await loadPage(lang, { size: MOBILE });
    const bar = q(doc, ".read-progress span");
    const scale = () => {
      const match = /scaleX\(([\d.]+)\)/.exec(bar.style.transform);
      return match ? Number(match[1]) : NaN;
    };
    for (const [top, expected] of [[maxScroll(win) / 2, 0.5], [maxScroll(win), 1], [0, 0]]) {
      win.scrollTo({ top, behavior: "instant" });
      await waitFor(() => Math.abs(scale() - expected) < 0.02, 2000, `vạch tiến độ ≈ ${expected} (đang ${scale()})`);
    }
  });

  tc("TB-03", lang, "Tên trên thanh: 480 đủ / 375 ngắn / 320 chỉ ảnh", async () => {
    for (const [width, mode] of [[480, "full"], [375, "short"], [320, "none"]]) {
      const { win, doc } = await loadPage(lang, { size: { width, height: 800 } });
      win.scrollTo({ top: 1500, behavior: "instant" });
      await waitFor(() => q(doc, ".topbar").classList.contains("is-condensed"), 3000, "thanh trên hiện tên");
      const name = q(doc, ".brand-name");
      const family = q(doc, ".brand-family");
      const shown = (element) => win.getComputedStyle(element).display !== "none";
      if (mode === "none") {
        assert(!shown(name), `${width}px: tên vẫn hiện`);
        continue;
      }
      assert(shown(name), `${width}px: tên bị ẩn`);
      eq(shown(family), mode === "full", `${width}px: hiện họ`);
      assert(name.scrollWidth <= name.clientWidth + 1, `${width}px: tên bị cắt (${name.scrollWidth} > ${name.clientWidth})`);
    }
  });

  tc("TB-04", lang, "Logo + tên trỏ về đầu trang", async () => {
    const { doc } = await loadPage(lang, { size: MOBILE });
    eq(q(doc, ".topbar .brand").getAttribute("href"), "#summary", "href");
  });
});

/* ===== Photo popup (PH) ===== */
LANGS.forEach((lang) => {
  const openPhoto = async (doc) => {
    const button = qv(doc, "[data-photo-open]");
    press(button);
    const dialog = q(doc, "#photo-dialog");
    assert(dialog.open, "Popup không mở");
    return { button, dialog };
  };

  tc("PH-01", lang, "Bấm avatar: popup mở, ảnh tải được, trang khoá cuộn", async () => {
    const { win, doc } = await loadPage(lang);
    const { dialog } = await openPhoto(doc);
    assert(dialog.matches(":modal"), "Popup không ở dạng modal");
    const image = q(dialog, "img");
    await waitFor(() => image.complete && image.naturalWidth > 0, 5000, "ảnh lớn tải xong");
    eq(win.getComputedStyle(doc.documentElement).overflow, "hidden", "overflow của trang khi popup mở");
    assert(isVisible(q(dialog, "[data-photo-close]")), "Nút × không hiện");
  });

  tc("PH-02", lang, "Nút ×: đóng, con trỏ về avatar", async () => {
    const { win, doc } = await loadPage(lang);
    const { button, dialog } = await openPhoto(doc);
    press(q(dialog, "[data-photo-close]"));
    assert(!dialog.open, "Popup chưa đóng");
    assert(doc.activeElement === button, "Con trỏ bàn phím không về avatar");
    assert(win.getComputedStyle(doc.documentElement).overflow !== "hidden", "Trang vẫn bị khoá cuộn");
  });

  tc("PH-03", lang, "Bấm nền tối: đóng, con trỏ về avatar", async () => {
    const { doc } = await loadPage(lang);
    const { button, dialog } = await openPhoto(doc);
    press(dialog);
    assert(!dialog.open, "Popup chưa đóng");
    assert(doc.activeElement === button, "Con trỏ bàn phím không về avatar");
  });

  tc("PH-04", lang, "Bấm vào ảnh: vẫn mở", async () => {
    const { doc } = await loadPage(lang);
    const { dialog } = await openPhoto(doc);
    press(q(dialog, "img"));
    assert(dialog.open, "Popup bị đóng khi bấm vào ảnh");
    dialog.close();
  });
});

/* ===== Save PDF (PR) ===== */
LANGS.forEach((lang) => {
  tc("PR-01", lang, "Hộp thoại in mở được: không mở tab, không thông báo", async () => {
    const { win, doc } = await loadPage(lang);
    const printLog = stubPrint(win, { dialogOpens: true });
    const openLog = stubOpen(win, { allowed: true });
    press(qv(doc, ".sidebar [data-print]"));
    eq(printLog.print, 1, "Số lần gọi in");
    eq(openLog.urls.length, 0, "Số tab mở");
    assert(!toastShown(doc), "Có thông báo không cần thiết");
  });

  tc("PR-02", lang, "Bị chặn in trong khung: mở tab ?theme&print=1", async () => {
    setStoredTheme("dark");
    const { win, doc } = await loadPage(lang);
    stubPrint(win, { dialogOpens: false });
    const openLog = stubOpen(win, { allowed: true });
    win.history.replaceState(null, "", `${win.location.pathname}#skills`);
    press(qv(doc, ".sidebar [data-print]"));
    eq(openLog.urls.length, 1, "Số tab mở");
    const url = new URL(openLog.urls[0]);
    eq(url.pathname, win.location.pathname, "Đường dẫn tab mới");
    eq(url.searchParams.get("theme"), "dark", "theme trong URL tab mới");
    eq(url.searchParams.get("print"), "1", "print trong URL tab mới");
    eq(url.hash, "", "#… trong URL tab mới");
    assert(!toastShown(doc), "Có thông báo không cần thiết");
  });

  tc("PR-03", lang, "Chặn cả in lẫn mở tab: hiện thông báo", async () => {
    const { win, doc } = await loadPage(lang);
    stubPrint(win, { dialogOpens: false });
    stubOpen(win, { allowed: false });
    press(qv(doc, ".sidebar [data-print]"));
    assert(toastShown(doc), "Không hiện thông báo");
    eq(toast(doc).textContent, T[lang].printBlocked, "Nội dung thông báo");
  });

  tc("PR-05", lang, "Mở với ?print=1, in vẫn bị chặn: tự gọi in + thông báo", async () => {
    let printLog = null;
    const { win, doc } = await loadPage(lang, {
      query: "?theme=dark&print=1",
      onLoad: (w) => {
        printLog = stubPrint(w, { dialogOpens: false });
        stubOpen(w, { allowed: true });
      },
    });
    await waitFor(() => printLog.print === 1, 5000, "tự gọi in sau khi tải");
    assert(toastShown(doc), "Không hiện thông báo");
    eq(toast(doc).textContent, T[lang].printBlocked, "Nội dung thông báo");
    eq(win.location.search, "", "Phần ?… của URL");
    eq(theme(doc), "dark", "Theme");
  });

  tc("PR-06", lang, "Nút Save PDF ở mục Contact", async () => {
    const { win, doc } = await loadPage(lang);
    const printLog = stubPrint(win, { dialogOpens: true });
    const button = q(doc, "#contact [data-print]");
    button.scrollIntoView({ behavior: "instant" });
    assert(isVisible(button), "Nút bị ẩn");
    press(button);
    eq(printLog.print, 1, "Số lần gọi in");
  });
});

tc("PR-04", "en", "Trang không nằm trong khung (như GitHub Pages)", async () => {
  const popup = ctx.popup;
  if (!popup || popup.closed) skip("Trình duyệt chặn cửa sổ popup cần cho case này. Cho phép popup rồi chạy lại.");
  popup.location.href = frameUrl("en", "?pr04=1");
  const doc = await waitFor(
    () => {
      const d = popup.document;
      const year = d.querySelector("[data-year]");
      return popup.location.search === "?pr04=1" && d.readyState === "complete" && year && year.textContent === YEAR ? d : null;
    },
    15000,
    "cửa sổ riêng tải xong"
  );
  assert(popup.self === popup.top, "Cửa sổ test vẫn nằm trong khung");
  const printLog = stubPrint(popup, { dialogOpens: false });
  const openLog = stubOpen(popup, { allowed: true });
  press(doc.querySelector(".sidebar [data-print]"));
  eq(printLog.print, 1, "Số lần gọi in");
  eq(openLog.urls.length, 0, "Số tab mở");
  assert(!doc.querySelector("#toast").classList.contains("show"), "Có thông báo không cần thiết");
});

/* ===== Copy email (CP) ===== */
function stubClipboard(win, { allowed }) {
  const log = { text: null };
  Object.defineProperty(win.navigator, "clipboard", {
    configurable: true,
    value: {
      writeText: (text) => {
        log.text = text;
        return allowed ? Promise.resolve() : Promise.reject(new Error("blocked"));
      },
    },
  });
  return log;
}

LANGS.forEach((lang) => {
  tc("CP-01", lang, "Chép được: clipboard nhận email, thông báo", async () => {
    const { win, doc } = await loadPage(lang);
    const log = stubClipboard(win, { allowed: true });
    press(qv(doc, ".sidebar [data-copy-email]"));
    await waitFor(() => toastShown(doc), 2000, "hiện thông báo");
    eq(log.text, EMAIL, "Nội dung chép");
    eq(toast(doc).textContent, T[lang].copied, "Nội dung thông báo");
  });

  tc("CP-02", lang, "Clipboard bị chặn: thông báo kèm email", async () => {
    const { win, doc } = await loadPage(lang);
    stubClipboard(win, { allowed: false });
    press(qv(doc, ".sidebar [data-copy-email]"));
    await waitFor(() => toastShown(doc), 2000, "hiện thông báo");
    eq(toast(doc).textContent, T[lang].copyBlocked + EMAIL, "Nội dung thông báo");
  });

  tc("CP-03", lang, "Thông báo tự ẩn sau khoảng 3,2 giây", async () => {
    const { win, doc } = await loadPage(lang);
    stubClipboard(win, { allowed: true });
    press(qv(doc, ".sidebar [data-copy-email]"));
    await waitFor(() => toastShown(doc), 2000, "hiện thông báo");
    const shownAt = performance.now();
    await waitFor(() => !toastShown(doc), 5000, "thông báo tự ẩn");
    const elapsed = performance.now() - shownAt;
    assert(elapsed > 2800, `Thông báo ẩn quá sớm (${Math.round(elapsed)} ms)`);
  });
});

/* ===== Other (OT) ===== */
LANGS.forEach((lang) => {
  tc("OT-01", lang, "Năm ở footer, script chạy hết", async () => {
    const { doc } = await loadPage(lang);
    eq(q(doc, "[data-year]").textContent, YEAR, "Năm");
  });

  tc("OT-02", lang, "Link email đúng địa chỉ", async () => {
    const { doc } = await loadPage(lang);
    const links = [...doc.querySelectorAll('a[href^="mailto:"]')];
    assert(links.length >= 2, `Chỉ có ${links.length} link email`);
    links.forEach((link) => eq(link.getAttribute("href"), `mailto:${EMAIL}`, "href email"));
  });

  tc("OT-03", lang, "LinkedIn mở tab mới an toàn", async () => {
    const { doc } = await loadPage(lang);
    const links = [...doc.querySelectorAll('a[href*="linkedin.com"]')];
    assert(links.length >= 1, "Không có link LinkedIn");
    links.forEach((link) => {
      eq(link.getAttribute("target"), "_blank", "target");
      const rel = link.getAttribute("rel") || "";
      assert(rel.includes("noopener") && rel.includes("noreferrer"), `rel thiếu noopener/noreferrer: "${rel}"`);
    });
  });

  tc("OT-04", lang, "Mọi link #… trỏ tới phần tử có thật", async () => {
    const { doc } = await loadPage(lang);
    const broken = [...doc.querySelectorAll('a[href^="#"]')]
      .map((link) => link.getAttribute("href"))
      .filter((href) => href.length > 1 && !doc.getElementById(decodeURIComponent(href.slice(1))));
    eq(broken.join(", "), "", "Link hỏng");
  });
});

tc("OT-05", "en+vi", "EN và VI có cùng bộ nút", async () => {
  const selectors = [
    "[data-theme-toggle]",
    "[data-lang-switch]",
    "[data-section-nav] a",
    "[data-photo-open]",
    "[data-photo-close]",
    "[data-print]",
    "[data-copy-email]",
    "[data-year]",
    ".nav-toggle",
    "#photo-dialog",
    "#toast",
    'a[href^="mailto:"]',
    'a[href*="linkedin.com"]',
  ];
  const count = async (lang) => {
    const { doc } = await loadPage(lang);
    return selectors.map((selector) => doc.querySelectorAll(selector).length);
  };
  const en = await count("en");
  const vi = await count("vi");
  const diff = selectors.filter((selector, i) => en[i] !== vi[i]).map((selector, i) => `${selector}`);
  eq(diff.join(", "), "", "Khác nhau giữa EN và VI");
  assert(en.every((n) => n > 0), "Thiếu nút ở trang EN");
});

/* ---------- runner UI ---------- */
const rows = document.getElementById("rows");
const summary = document.getElementById("summary");
const runButton = document.getElementById("run");

const pageLabel = (lang) => (lang === "en" ? "EN /" : lang === "vi" ? "VI /vi/" : lang);
cases.forEach((entry) => {
  const row = document.createElement("tr");
  row.innerHTML = `<td class="id"></td><td></td><td></td><td class="st">–</td><td class="msg"></td>`;
  row.cells[0].textContent = entry.id;
  row.cells[1].textContent = pageLabel(entry.lang);
  row.cells[2].textContent = entry.title;
  entry.row = row;
  rows.appendChild(row);
});

const setRow = (entry, status, message = "") => {
  entry.row.className = status;
  entry.row.cells[3].textContent = { pass: "PASS", fail: "FAIL", skip: "SKIP", running: "…" }[status] || status;
  entry.row.cells[4].textContent = message;
};

const withTimeout = (promise, ms) =>
  Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error(`Quá ${ms / 1000} giây`)), ms))]);

window.__results = [];

async function runAll() {
  runButton.disabled = true;
  const savedTheme = localStorage.getItem(STORE);
  try {
    ctx.popup = window.open("about:blank", "cv-toplevel-test", "width=900,height=700");
  } catch (error) {
    ctx.popup = null;
  }
  window.focus();
  const results = [];
  window.__results = results;
  window.__done = false;
  const started = performance.now();
  // PR-04 needs the popup; run it last so the popup does not steal focus from the other cases.
  // ?only=PH-02,PR-04 runs just those ids (prefixes work too: ?only=SP).
  const only = (new URLSearchParams(location.search).get("only") || "").split(",").map((s) => s.trim()).filter(Boolean);
  const selected = only.length ? cases.filter((c) => only.some((id) => c.id.startsWith(id))) : cases;
  const ordered = [...selected.filter((c) => c.id !== "PR-04"), ...selected.filter((c) => c.id === "PR-04")];
  for (const entry of ordered) {
    setRow(entry, "running");
    entry.row.scrollIntoView({ block: "nearest" });
    setStoredTheme("light");
    sessionStorage.removeItem(LANG_SCROLL);
    let status = "pass";
    let message = "";
    const t0 = performance.now();
    try {
      await withTimeout(entry.fn(), 60000);
    } catch (error) {
      status = error.skip ? "skip" : "fail";
      message = error.message;
    }
    const ms = Math.round(performance.now() - t0);
    setRow(entry, status, message || `${ms} ms`);
    results.push({ id: entry.id, lang: entry.lang, title: entry.title, status, message, ms });
    const pass = results.filter((r) => r.status === "pass").length;
    const failed = results.filter((r) => r.status === "fail").length;
    const skipped = results.filter((r) => r.status === "skip").length;
    summary.innerHTML = `<span class="p">${pass} PASS</span> · <span class="f">${failed} FAIL</span> · <span class="s">${skipped} SKIP</span> / ${ordered.length}`;
  }
  if (frame) frame.remove();
  frame = null;
  if (ctx.popup && !ctx.popup.closed) ctx.popup.close();
  setStoredTheme(savedTheme);
  sessionStorage.removeItem(LANG_SCROLL);
  summary.insertAdjacentText("beforeend", ` · ${Math.round((performance.now() - started) / 1000)} giây`);
  window.__done = true;
  runButton.disabled = false;
}

runButton.addEventListener("click", runAll);
document.getElementById("show").addEventListener("click", () => stage.classList.toggle("big"));
if (new URLSearchParams(location.search).get("auto") === "1") runAll();

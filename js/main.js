/*
  Online booking link.
  Leave empty ("") if there is no booking page. If you add a link
  (Calendly, Square, Google Calendar...), a "Book online" button
  appears above the repair request form.
*/
const BOOKING_URL = "";

/*
  TODO: towns and neighborhoods we serve. NOT confirmed yet.
  Edit this one list once the client confirms it, e.g.
  ["Atlanta", "Decatur", "Marietta", "Sandy Springs"]
  While it is empty, nothing extra is shown in "Where we work".
*/
const SERVICE_AREAS = [];

const PHONE_E164 = "+14044577290";

(function () {
  "use strict";

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  /* ---------- Year in footer ---------- */
  const year = $("#year");
  if (year) year.textContent = String(new Date().getFullYear());

  /* ---------- Focus trap helper ---------- */
  function trapFocus(container, e) {
    if (e.key !== "Tab") return;
    const items = $$('a[href], button:not([disabled]), input, textarea, [tabindex]:not([tabindex="-1"])', container)
      .filter((el) => el.offsetParent !== null || el === document.activeElement);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  let scrollLocks = 0;
  function lockScroll() { scrollLocks++; document.body.classList.add("no-scroll"); }
  function unlockScroll() { scrollLocks = Math.max(0, scrollLocks - 1); if (!scrollLocks) document.body.classList.remove("no-scroll"); }

  /* ---------- Menu ---------- */
  const menuBtn = $(".menu-toggle");
  const menu = $("#menu-panel");
  const menuClose = $(".menu-close");
  function openMenu() {
    menu.hidden = false;
    menuBtn.setAttribute("aria-expanded", "true");
    lockScroll();
    menuClose.focus();
  }
  function closeMenu(returnFocus) {
    if (menu.hidden) return;
    menu.hidden = true;
    menuBtn.setAttribute("aria-expanded", "false");
    unlockScroll();
    if (returnFocus) menuBtn.focus();
  }
  if (menuBtn && menu) {
    menuBtn.addEventListener("click", openMenu);
    menuClose.addEventListener("click", () => closeMenu(true));
    menu.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeMenu(true);
      trapFocus(menu, e);
    });
    $$("a", menu).forEach((a) => a.addEventListener("click", () => closeMenu(false)));
    window.addEventListener("resize", () => { if (window.innerWidth >= 1180) closeMenu(false); });
  }

  /* ---------- Reviews (only when real ones exist) ---------- */
  const reviews = (typeof REVIEWS !== "undefined" && Array.isArray(REVIEWS)) ? REVIEWS.filter((r) => r && r.text) : [];
  if (reviews.length) {
    const list = $("#reviews-list");
    reviews.forEach((r) => {
      const fig = document.createElement("figure");
      fig.className = "review";
      const q = document.createElement("blockquote");
      const p = document.createElement("p");
      p.textContent = "“" + r.text + "”";
      q.appendChild(p);
      const cap = document.createElement("figcaption");
      const who = document.createElement("strong");
      who.textContent = r.name || "";
      cap.appendChild(who);
      const meta = [r.place, r.source ? "on " + r.source : ""].filter(Boolean).join(", ");
      if (meta) cap.appendChild(document.createTextNode(" · " + meta));
      fig.appendChild(q);
      fig.appendChild(cap);
      list.appendChild(fig);
    });
    $("#reviews").hidden = false;
    $$("[data-reviews-link]").forEach((el) => { el.hidden = false; });
  }

  /* ---------- Service area towns ---------- */
  if (Array.isArray(SERVICE_AREAS) && SERVICE_AREAS.length) {
    const ul = $("#town-list");
    SERVICE_AREAS.forEach((t) => {
      const li = document.createElement("li");
      li.textContent = t;
      ul.appendChild(li);
    });
    ul.hidden = false;
  }

  /* ---------- Booking link ---------- */
  if (BOOKING_URL) {
    $("#booking-link").href = BOOKING_URL;
    $("#booking").hidden = false;
  }

  /* ---------- FAQ accordion ---------- */
  $$(".faq-q").forEach((btn) => {
    btn.addEventListener("click", () => {
      const panel = document.getElementById(btn.getAttribute("aria-controls"));
      const open = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", String(!open));
      panel.hidden = open;
    });
  });

  /* ---------- Repair request form -> pre-filled text message ---------- */
  const form = $("#request-form");
  const formWrap = $("#request-form-wrap");
  const done = $("#request-done");
  const openAgain = $("#open-again");

  function isIOS() {
    const ua = navigator.userAgent || "";
    return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1) || /Macintosh/.test(ua) && "ontouchend" in document;
  }

  function smsLink(body) {
    const sep = isIOS() ? "?&body=" : "?body=";
    return "sms:" + PHONE_E164 + sep + encodeURIComponent(body);
  }

  function setError(id, msg) {
    const err = document.getElementById(id + "-error");
    const input = document.getElementById(id);
    if (msg) {
      err.textContent = msg;
      err.hidden = false;
      if (input) input.setAttribute("aria-invalid", "true");
    } else {
      err.textContent = "";
      err.hidden = true;
      if (input) input.removeAttribute("aria-invalid");
    }
  }

  function validate() {
    const data = new FormData(form);
    const problem = data.get("problem");
    const car = (data.get("car") || "").trim();
    const location = (data.get("location") || "").trim();
    const name = (data.get("name") || "").trim();
    const phone = (data.get("phone") || "").trim();
    const digits = phone.replace(/\D/g, "");
    const errors = [];

    const fsProblem = $("#f-problem");
    if (!problem) {
      setError("problem", "Pick the closest one, or choose “Something else”.");
      fsProblem.classList.add("is-invalid");
      errors.push(fsProblem.querySelector("input"));
    } else {
      setError("problem", "");
      fsProblem.classList.remove("is-invalid");
    }
    if (car.length < 2) { setError("car", "Tell us the year, make and model (a best guess is fine)."); errors.push($("#car")); }
    else setError("car", "");
    if (location.length < 3) { setError("location", "Tell us where the car is: an address, a neighborhood or a zip code."); errors.push($("#location")); }
    else setError("location", "");
    if (name.length < 1) { setError("name", "Tell us what to call you."); errors.push($("#name")); }
    else setError("name", "");
    if (digits.length < 10 || digits.length > 11) { setError("phone", "Enter a phone number we can text, like 404-555-0123."); errors.push($("#phone")); }
    else setError("phone", "");

    return { ok: errors.length === 0, first: errors[0], data: { problem, car, location, when: data.get("when") || "", name, phone, details: (data.get("details") || "").trim() } };
  }

  function buildMessage(d) {
    const lines = [
      "Hi Autorama, I need a mobile mechanic.",
      "",
      "Problem: " + d.problem,
      "Car: " + d.car,
      "Car location: " + d.location
    ];
    if (d.when) lines.push("When: " + d.when);
    lines.push("Name: " + d.name);
    lines.push("Phone: " + d.phone);
    if (d.details) lines.push("Details: " + d.details);
    return lines.join("\n");
  }

  if (form) {
    // Clear an error as soon as the person fixes it.
    ["car", "location", "name", "phone"].forEach((id) => {
      const el = document.getElementById(id);
      el.addEventListener("input", () => { if (el.getAttribute("aria-invalid") === "true") setError(id, ""); });
    });
    $$('input[name="problem"]').forEach((r) => r.addEventListener("change", () => {
      setError("problem", "");
      $("#f-problem").classList.remove("is-invalid");
    }));

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const res = validate();
      if (!res.ok) {
        if (res.first) res.first.focus();
        return;
      }
      const href = smsLink(buildMessage(res.data));
      openAgain.href = href;
      formWrap.hidden = true;
      done.hidden = false;
      done.focus({ preventScroll: true });
      done.scrollIntoView({ block: "center" });
      window.location.href = href;
    });

    $("#edit-request").addEventListener("click", () => {
      done.hidden = true;
      formWrap.hidden = false;
      $("#car").focus();
    });
  }

  /* ---------- Mobile sticky bar ----------
     Hidden while the request form is on screen, and while the big hero
     Call/Text buttons are visible (so the same buttons don't show twice). */
  const bar = $("#action-bar");
  const watched = [$(".hero .btn-row"), $(".request-card")].filter(Boolean);
  if (bar && watched.length && "IntersectionObserver" in window) {
    const visible = new Set();
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) visible.add(en.target); else visible.delete(en.target); });
      bar.classList.toggle("is-hidden", visible.size > 0);
    }, { rootMargin: "0px 0px -15% 0px", threshold: 0 });
    watched.forEach((el) => io.observe(el));
  }

  /* ---------- Lightbox ---------- */
  const lb = $("#lightbox");
  const lbImg = $(".lb-img", lb);
  const lbText = $(".lb-text", lb);
  const lbCount = $(".lb-count", lb);
  const triggers = $$(".g-open");
  const canWebp = (() => {
    try { return document.createElement("canvas").toDataURL("image/webp").indexOf("data:image/webp") === 0; } catch (err) { return false; }
  })();
  const slides = triggers.map((btn) => {
    const img = $("img", btn);
    const cap = btn.closest("figure").querySelector("figcaption");
    return {
      src: canWebp ? img.dataset.full : img.dataset.fullJpg,
      alt: img.alt,
      caption: cap ? cap.textContent : ""
    };
  });
  let current = 0;
  let lastTrigger = null;

  function show(i) {
    current = (i + slides.length) % slides.length;
    const s = slides[current];
    lbImg.src = s.src;
    lbImg.alt = s.alt;
    lbText.textContent = s.caption;
    lbCount.textContent = "(" + (current + 1) + " of " + slides.length + ")";
  }
  function openLb(i, trigger) {
    lastTrigger = trigger;
    show(i);
    lb.hidden = false;
    lockScroll();
    $(".lb-close", lb).focus();
  }
  function closeLb() {
    lb.hidden = true;
    lbImg.removeAttribute("src");
    unlockScroll();
    if (lastTrigger) lastTrigger.focus();
  }
  if (lb && slides.length) {
    triggers.forEach((btn, i) => btn.addEventListener("click", () => openLb(i, btn)));
    $(".lb-close", lb).addEventListener("click", closeLb);
    $(".lb-prev", lb).addEventListener("click", () => show(current - 1));
    $(".lb-next", lb).addEventListener("click", () => show(current + 1));
    lb.addEventListener("click", (e) => { if (e.target === lb || e.target.classList.contains("lightbox-inner")) closeLb(); });
    lb.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { e.preventDefault(); closeLb(); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); show(current - 1); }
      else if (e.key === "ArrowRight") { e.preventDefault(); show(current + 1); }
      else trapFocus(lb, e);
    });
    // Swipe
    let x0 = null, y0 = null;
    lb.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    lb.addEventListener("touchend", (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0;
      const dy = e.changedTouches[0].clientY - y0;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) show(current + (dx < 0 ? 1 : -1));
      x0 = y0 = null;
    }, { passive: true });
  }
})();

const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s) => document.querySelector(s), $$ = (s) => document.querySelectorAll(s);

const y = $("#year"); if (y) y.textContent = new Date().getFullYear();

// Scroll progress + compact navbar
const bar = $("#progress"), nav = $(".site-nav");
const onScroll = () => {
  const max = document.documentElement.scrollHeight - innerHeight;
  if (bar) bar.style.width = (max > 0 ? (scrollY / max) * 100 : 0) + "%";
  nav.classList.toggle("scrolled", scrollY > 40);
};
addEventListener("scroll", onScroll, { passive: true }); onScroll();

// Scroll reveal
const rObs = new IntersectionObserver((list) => list.forEach((i) => {
  if (i.isIntersecting) { i.target.classList.add("in"); rObs.unobserve(i.target); }
}), { threshold: 0.12 });
$$(".reveal").forEach((el, n) => { el.style.transitionDelay = (n % 4) * 80 + "ms"; rObs.observe(el); });

// Typing effect (home)
const typed = $("#typed");
if (typed) {
  const words = ["clean Laravel applications", "database-driven websites", "useful digital experiences"];
  if (reduceMotion) typed.textContent = words[0];
  else { let p = 0, c = 0, del = false;
    (function tick() {
      const w = words[p]; typed.textContent = w.slice(0, c);
      if (!del && c === w.length) { del = true; return setTimeout(tick, 1600); }
      if (del && c === 0) { del = false; p = (p + 1) % words.length; }
      c += del ? -1 : 1; setTimeout(tick, del ? 35 : 70);
    })(); }
}

// Count-up stats (home)
const cObs = new IntersectionObserver((list) => list.forEach((i) => {
  if (!i.isIntersecting) return;
  const el = i.target, end = +el.dataset.count; let n = 0;
  const step = () => { n += Math.max(1, end / 30); el.textContent = Math.min(end, Math.round(n)); if (n < end) requestAnimationFrame(step); };
  reduceMotion ? (el.textContent = end) : step(); cObs.unobserve(el);
}), { threshold: 0.6 });
$$("[data-count]").forEach((el) => cObs.observe(el));

// Copy email (contact)
const cb = $("#copyEmail");
if (cb) cb.addEventListener("click", async () => {
  const l = cb.querySelector("span");
  try { await navigator.clipboard.writeText("huraira2508f@aptechgdn.net"); l.textContent = "Copied!"; }
  catch { l.textContent = "Select the email below and copy"; }
  setTimeout(() => (l.textContent = "Copy email address"), 2000);
});

// 3D tilt on cards
if (!reduceMotion && matchMedia("(hover:hover)").matches) {
  $$(".project-card, .explore-card, .skill-group").forEach((card) => {
    card.addEventListener("mousemove", (e) => {
      const r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, yy = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = `perspective(800px) rotateX(${-yy * 8}deg) rotateY(${x * 10}deg) translateY(-6px)`;
    });
    card.addEventListener("mouseleave", () => (card.style.transform = ""));
  });
}

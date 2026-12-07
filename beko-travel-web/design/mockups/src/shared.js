/* Shared mockup runtime: theme, language, motion, reveals, count-ups, notes drawer. */
(function () {
  const params = new URLSearchParams(location.search);
  const root = document.documentElement;
  const B = (window.BEKO = window.BEKO || {});
  if (params.has("shot")) root.classList.add("shot");

  const prefersReduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  B.state = {
    theme: params.get("theme") || root.dataset.theme || "light",
    lang: params.get("lang") || root.dataset.lang || "sq",
    motion: params.get("motion") || (prefersReduce ? "reduce" : "full"),
  };
  B.reduced = () => B.state.motion === "reduce";
  B.listeners = [];
  B.on = (fn) => B.listeners.push(fn);

  B.t = (key) => {
    const d = (B.dict && B.dict[B.state.lang]) || {};
    const en = (B.dict && (B.dict.en || B.dict.sq)) || {};
    return d[key] ?? en[key] ?? key;
  };
  B.applyText = () => {
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      el.textContent = B.t(el.dataset.i18n);
    });
    document.querySelectorAll("[data-i18n-ph]").forEach((el) => {
      el.placeholder = B.t(el.dataset.i18nPh);
    });
    root.lang = B.state.lang === "sq" ? "sq" : B.state.lang;
  };
  B.apply = () => {
    root.dataset.theme = B.state.theme;
    root.dataset.motion = B.state.motion;
    B.applyText();
    B.listeners.forEach((fn) => fn(B.state));
    document.querySelectorAll("[data-set]").forEach((btn) => {
      const [k, v] = btn.dataset.set.split(":");
      btn.setAttribute("aria-pressed", String(B.state[k] === v));
    });
    const sel = document.querySelector(".mockbar select");
    if (sel) sel.value = B.state.lang;
  };
  B.set = (k, v) => {
    B.state[k] = v;
    B.apply();
  };

  // Locale-aware date/time in Albanian time.
  // Own names so every browser shows the same text (some builds ship without Albanian locale data).
  const N = {
    sq: { d: ["e diel", "e hënë", "e martë", "e mërkurë", "e enjte", "e premte", "e shtunë"], s: ["Die", "Hën", "Mar", "Mër", "Enj", "Pre", "Sht"], m: ["jan", "shk", "mar", "pri", "maj", "qer", "kor", "gsh", "sht", "tet", "nën", "dhj"] },
    it: { d: ["domenica", "lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato"], s: ["dom", "lun", "mar", "mer", "gio", "ven", "sab"], m: ["gen", "feb", "mar", "apr", "mag", "giu", "lug", "ago", "set", "ott", "nov", "dic"] },
    en: { d: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], s: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], m: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] },
    de: { d: ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"], s: ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"], m: ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"] },
    fr: { d: ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"], s: ["dim", "lun", "mar", "mer", "jeu", "ven", "sam"], m: ["janv", "févr", "mars", "avr", "mai", "juin", "juil", "août", "sept", "oct", "nov", "déc"] },
  };
  // Albanian time; the mockup dates are all in winter (UTC+1).
  const local = (d) => new Date(d.getTime() + 60 * 60000);
  const pad = (n) => String(n).padStart(2, "0");
  const names = () => N[B.state.lang] || N.en;
  B.time = (d) => { const l = local(d); return `${pad(l.getUTCHours())}:${pad(l.getUTCMinutes())}`; };
  B.day = (d) => {
    const l = local(d), n = names();
    const sep = B.state.lang === "de" ? ". " : " ";
    return `${n.s[l.getUTCDay()]} ${l.getUTCDate()}${sep}${n.m[l.getUTCMonth()]}`;
  };
  B.weekday = (d) => names().d[local(d).getUTCDay()];

  // Count-up for [data-count].
  B.countUp = (scope = document) => {
    scope.querySelectorAll("[data-count]").forEach((el) => {
      const to = Number(el.dataset.count);
      const prefix = el.dataset.prefix || "";
      const fmt = (n) => prefix + Math.round(n).toLocaleString("en-US").replace(/,/g, " ");
      if (B.reduced()) { el.textContent = fmt(to); return; }
      const start = performance.now();
      const dur = 600;
      const step = (now) => {
        const p = Math.min(1, (now - start) / dur);
        el.textContent = fmt(to * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  };

  // Reveal on scroll (travel direction).
  B.reveal = () => {
    const els = document.querySelectorAll(".rv");
    if (B.reduced() || params.has("shot") || !("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      }),
      { rootMargin: "0px 0px -10% 0px" },
    );
    els.forEach((el) => io.observe(el));
  };

  // Mockup toolbar.
  B.toolbar = (langs) => {
    const bar = document.createElement("div");
    bar.className = "mockbar";
    bar.innerHTML = `
      <button data-set="theme:light">Light</button><button data-set="theme:dark">Dark</button>
      <select aria-label="Language">${langs.map((l) => `<option value="${l}">${l.toUpperCase()}</option>`).join("")}</select>
      <button data-set="motion:full">Motion</button><button data-set="motion:reduce">Reduced</button>
      <button data-notes>Effects notes</button><a href="index.html" style="color:#f2b33d;padding:6px 8px">All mockups</a>`;
    document.body.appendChild(bar);
    bar.addEventListener("click", (e) => {
      const b = e.target.closest("[data-set]");
      if (b) { const [k, v] = b.dataset.set.split(":"); B.set(k, v); }
      if (e.target.closest("[data-notes]")) document.querySelector(".notes")?.classList.add("open");
    });
    bar.querySelector("select").addEventListener("change", (e) => B.set("lang", e.target.value));
    document.querySelector(".notes .close")?.addEventListener("click", () =>
      document.querySelector(".notes").classList.remove("open"));
  };
})();

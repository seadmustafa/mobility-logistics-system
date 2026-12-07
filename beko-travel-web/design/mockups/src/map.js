/* Route map: SVG (website hero, 2D) and canvas (staff live map). Geometry from Natural Earth +
   the real GraphHopper track Shkodër → Milano (public/map.gpx). */
(function () {
  const B = (window.BEKO = window.BEKO || {});
  const G = () => B.GEO;
  const TRANSIT = ["ALB", "MNE", "BIH", "HRV", "SVN", "ITA"];

  /** SVG route map. opts: { animate, onStop(i), compact } */
  B.svgMap = (host, opts = {}) => {
    const g = G();
    const ns = "http://www.w3.org/2000/svg";
    const land = Object.entries(g.countries)
      .map(([k, d]) => `<path class="m-land ${TRANSIT.includes(k) ? "m-transit" : ""}" d="${d}"/>`).join("");
    const stops = g.stops.map((s, i) =>
      `<g class="m-stop" data-i="${i}" transform="translate(${s.x} ${s.y})"><circle r="3.2"/><circle class="m-pulse" r="3.2"/></g>`).join("");
    const labelsFor = ["Durrës", "Shkodër", "Trieste", "Venezia", "Verona", "Milano", "Torino", "Genova", "Ventimiglia"];
    const labels = g.stops.filter((s) => labelsFor.includes(s.name)).map((s) => {
      const left = ["Durrës", "Shkodër"].includes(s.name);
      const below = ["Genova", "Ventimiglia", "Venezia", "Verona"].includes(s.name);
      return `<text class="m-label" x="${s.x + (left ? 9 : 0)}" y="${s.y + (below ? 17 : -9)}" text-anchor="${left ? "start" : "middle"}">${s.name}</text>`;
    }).join("");
    const crossings = g.crossings.map((c) =>
      `<rect class="m-border" x="${c.x - 2.5}" y="${c.y - 2.5}" width="5" height="5" transform="rotate(45 ${c.x} ${c.y})"/>`).join("");
    const vb = opts.viewBox || `0 0 ${g.w} ${g.h}`;
    host.innerHTML = `<svg viewBox="${vb}" role="img" aria-label="${opts.label || "Route map"}" preserveAspectRatio="${opts.fit || "xMidYMid slice"}">
      <rect class="m-sea" x="-500" y="-500" width="${g.w + 1000}" height="${g.h + 1000}"/>
      ${land}<path class="m-borders" d="${g.borders}"/>
      <path class="m-route-base" d="${g.route}"/>
      <path class="m-route" d="${g.route}"/>
      ${crossings}${stops}${labels}
      <g class="m-coach"><circle r="7"/><circle r="3" class="m-coach-core"/></g>
    </svg>`;
    const svg = host.querySelector("svg");
    const route = svg.querySelector(".m-route");
    const len = route.getTotalLength();
    route.style.strokeDasharray = `${len}`;
    const coach = svg.querySelector(".m-coach");
    const stopEls = [...svg.querySelectorAll(".m-stop")];
    const setProgress = (p) => {
      route.style.strokeDashoffset = `${len * (1 - p)}`;
      const pt = route.getPointAtLength(len * p);
      coach.setAttribute("transform", `translate(${pt.x} ${pt.y})`);
      g.stops.forEach((s, i) => stopEls[i].classList.toggle("lit", s.t <= p + 0.001));
    };
    if (!opts.animate || B.reduced()) { setProgress(1); return { setProgress }; }
    setProgress(0);
    const start = performance.now() + 300;
    const dur = 2400;
    const ease = (t) => 1 - Math.pow(1 - t, 3);
    const tick = (now) => {
      const t = Math.max(0, Math.min(1, (now - start) / dur));
      setProgress(ease(t));
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    return { setProgress };
  };

  /** Canvas live map for the staff panel. coaches: [{label, progress 0..1, dir, status}] */
  B.canvasMap = (canvas, coaches, theme) => {
    const g = G();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const cssW = canvas.clientWidth;
    const cssH = canvas.clientHeight;
    canvas.width = cssW * dpr;
    canvas.height = cssH * dpr;
    const ctx = canvas.getContext("2d");
    // Fit the route area (crop to the line's bounding box with margin).
    const xs = g.routePts.map((p) => p[0]);
    const ys = g.routePts.map((p) => p[1]);
    const minX = Math.min(...xs) - 40, maxX = Math.max(...xs) + 40;
    const minY = Math.min(...ys) - 40, maxY = Math.max(...ys) + 40;
    const s = Math.min(cssW / (maxX - minX), cssH / (maxY - minY));
    const ox = (cssW - (maxX - minX) * s) / 2 - minX * s;
    const oy = (cssH - (maxY - minY) * s) / 2 - minY * s;
    const dark = theme === "dark";
    const C = dark
      ? { sea: "#0b1424", land: "#1d2b42", transit: "#22324c", border: "#33445f", route: "#f2b33d", text: "#b7bfcc", stop: "#eef1f6" }
      : { sea: "#e7f0f6", land: "#ffffff", transit: "#fbfcfd", border: "#c9d3df", route: "#d9961f", text: "#5a6578", stop: "#172235" };
    const paths = Object.fromEntries(Object.entries(g.countries).map(([k, d]) => [k, new Path2D(d)]));
    const routePath = new Path2D(g.route);
    // cumulative lengths for positioning
    const pts = g.routePts;
    const cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const total = cum[cum.length - 1];
    const pointAt = (p) => {
      const d = p * total;
      let i = cum.findIndex((c) => c >= d);
      if (i <= 0) return pts[0];
      const f = (d - cum[i - 1]) / (cum[i] - cum[i - 1] || 1);
      return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f];
    };
    const draw = (time) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = C.sea; ctx.fillRect(0, 0, cssW, cssH);
      ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * ox, dpr * oy);
      for (const [k, p] of Object.entries(paths)) {
        ctx.fillStyle = TRANSIT.includes(k) ? C.transit : C.land; ctx.fill(p);
        ctx.strokeStyle = C.border; ctx.lineWidth = 0.8 / s; ctx.stroke(p);
      }
      ctx.strokeStyle = C.route; ctx.lineWidth = 3 / s; ctx.lineJoin = "round"; ctx.stroke(routePath);
      g.stops.forEach((st) => { ctx.beginPath(); ctx.arc(st.x, st.y, 2.6 / s, 0, 7); ctx.fillStyle = C.stop; ctx.fill(); });
      ctx.font = `${600} ${11 / s}px Archivo, system-ui`; ctx.fillStyle = C.text;
      const coachPts = coaches.map((c) => pointAt(c.dir === "out" ? c.progress : 1 - c.progress));
      ["Durrës", "Shkodër", "Trieste", "Milano", "Genova", "Ventimiglia"].forEach((n) => {
        const st = g.stops.find((x) => x.name === n);
        if (coachPts.some(([x, y]) => Math.hypot(x - st.x, y - st.y) < 40)) return; // the coach label wins
        ctx.fillText(n, st.x + 6 / s, st.y - 6 / s);
      });
      coaches.forEach((c) => {
        const [x, y] = pointAt(c.dir === "out" ? c.progress : 1 - c.progress);
        const pulse = B.reduced() ? 0 : (Math.sin(time / 500 + c.progress * 10) + 1) / 2;
        ctx.beginPath(); ctx.arc(x, y, (9 + pulse * 5) / s, 0, 7);
        ctx.fillStyle = c.status === "late" ? "rgba(224,57,63,.22)" : "rgba(242,179,61,.25)"; ctx.fill();
        ctx.beginPath(); ctx.arc(x, y, 6 / s, 0, 7);
        ctx.fillStyle = c.status === "late" ? "#e0393f" : dark ? "#f2b33d" : "#172235"; ctx.fill();
        ctx.lineWidth = 2 / s; ctx.strokeStyle = dark ? "#0b1424" : "#fff"; ctx.stroke();
        ctx.font = `700 ${12 / s}px Archivo, system-ui`; ctx.fillStyle = dark ? "#eef1f6" : "#172235";
        ctx.fillText(c.label, x + 11 / s, y + 4 / s);
      });
      if (!B.reduced()) canvas._raf = requestAnimationFrame(draw);
    };
    cancelAnimationFrame(canvas._raf || 0);
    draw(performance.now());
  };
})();

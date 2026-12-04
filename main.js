/* Red Potion — interacciones de la página (el juego vive en game.js) */
(() => {
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ── Inclinación de la etiqueta siguiendo el puntero ── */
  const card = document.querySelector("[data-tilt]");
  if (card && !reduceMotion && matchMedia("(hover: hover)").matches) {
    const box = card.parentElement;
    box.addEventListener("pointermove", (e) => {
      const r = box.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = `perspective(900px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg) rotate(1deg)`;
    });
    box.addEventListener("pointerleave", () => { card.style.transform = ""; });
  }

  /* ── Galería del juego ── */
  const main = document.getElementById("shot-main");
  document.querySelectorAll(".gallery__thumbs button").forEach((btn, _, all) => {
    btn.addEventListener("click", () => {
      main.src = btn.dataset.src;
      main.alt = btn.dataset.alt;
      all.forEach((b) => { b.classList.toggle("is-active", b === btn); b.setAttribute("aria-pressed", b === btn); });
    });
  });

  /* ── Mini cosecha en el suelo del hero ──
     El campesino camina hacia la derecha recogiendo granos rojos.
     Tocar el suelo lo hace saltar: el grano verde, como en el juego, lo vuelve lento. */
  const ground = document.getElementById("ground");
  const runner = ground && ground.querySelector(".runner");
  if (ground && runner && !reduceMotion) {
    const jumpBtn = document.getElementById("ground-jump");
    const countEl = document.getElementById("bean-count");
    const countBox = countEl.parentElement;
    const hint = document.getElementById("harvest-hint");
    const FRAME = 44, SPEED = 85, GRAVITY = 1500, JUMP_V = 560;
    let x = -60, y = 0, vy = 0, slowUntil = 0, cheerUntil = 0, walkT = 0;
    let beans = [], count = 0, last = 0, running = false, raf = 0;

    function spawnBeans() {
      beans.forEach((b) => b.el.remove());
      beans = [];
      const w = ground.clientWidth;
      const n = Math.max(3, Math.round(w / 220));
      for (let i = 0; i < n; i++) {
        const bx = 160 + (i + Math.random() * 0.5) * ((w - 220) / n);
        const green = i > 0 && Math.random() < 0.3;
        const el = document.createElement("div");
        el.className = "bean" + (green ? " bean--green" : "");
        el.style.left = bx + "px";
        el.style.animationDelay = (-Math.random()).toFixed(2) + "s";
        ground.insertBefore(el, jumpBtn);
        beans.push({ x: bx, green, el, done: false });
      }
    }

    function jump() {
      if (y === 0) vy = JUMP_V;
      if (hint) { hint.remove(); }
    }

    function step(t) {
      const dt = Math.min(0.05, (t - (last || t)) / 1000);
      last = t;
      const now = t;
      const slow = now < slowUntil;
      x += SPEED * (slow ? 0.45 : 1) * dt;
      if (vy || y > 0) {
        vy -= GRAVITY * dt;
        y = Math.max(0, y + vy * dt);
        if (y === 0) vy = 0;
      }
      if (x > ground.clientWidth + 60) { x = -60; spawnBeans(); }

      for (const b of beans) {
        if (b.done || Math.abs(x + 22 - (b.x + 16)) > 22) continue;
        if (y > 36) continue;               // lo saltó por encima
        b.done = true;
        b.el.classList.add("is-taken");
        if (b.green) {
          slowUntil = now + 2200;
        } else {
          count++;
          countEl.textContent = count;
          countBox.classList.remove("is-bump"); void countBox.offsetWidth; countBox.classList.add("is-bump");
          if (beans.every((o) => o.green || o.done)) cheerUntil = now + 700; // ¡todos los rojos!
        }
      }

      walkT += dt * (slow ? 4 : 8);
      let frame = 1 + (Math.floor(walkT) % 3);
      if (y > 0) frame = 4;
      else if (now < cheerUntil) frame = 5;
      runner.style.backgroundPosition = `${-frame * FRAME}px 0`;
      runner.style.transform = `translate(${x}px, ${-y}px) scaleX(-1)`;
      runner.classList.toggle("is-slow", slow);

      raf = requestAnimationFrame(step);
    }

    function start() { if (!running) { running = true; last = 0; raf = requestAnimationFrame(step); } }
    function stop() { running = false; cancelAnimationFrame(raf); }

    spawnBeans();
    jumpBtn.addEventListener("click", jump);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop())).observe(ground);
    } else start();
    let rt;
    addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(spawnBeans, 200); });
  } else if (ground) {
    ground.querySelector(".ground__jump")?.remove();
  }

  /* ── Puntos interactivos sobre la ilustración de la finca ── */
  const spots = [...document.querySelectorAll(".hotspot")];
  function closeSpots(except) {
    spots.forEach((s) => {
      if (s === except) return;
      s.classList.remove("is-open");
      s.querySelector("button").setAttribute("aria-expanded", "false");
    });
  }
  spots.forEach((spot) => {
    const btn = spot.querySelector("button");
    const px = parseFloat(spot.style.getPropertyValue("--x"));
    const py = parseFloat(spot.style.getPropertyValue("--y"));
    if (px > 62) spot.classList.add("hotspot--left");
    else if (px < 30) spot.classList.add("hotspot--right");
    if (py > 60) spot.classList.add("hotspot--up");
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const open = !spot.classList.contains("is-open");
      closeSpots(spot);
      spot.classList.toggle("is-open", open);
      btn.setAttribute("aria-expanded", open);
    });
  });
  document.addEventListener("click", (e) => { if (!e.target.closest(".hotspot")) closeSpots(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeSpots(); });

  /* ── Compra: la ficha del objeto es el formulario ── */
  // Número de WhatsApp de demostración.
  const PRICE = 60000;
  const WHATSAPP = "573001234567";
  const MAX_QTY = 20;

  const GRINDS = {
    Grano:  { img: "assets/grind-grain.png",  title: "Grano entero",   for: "Para moler en casa",            tip: "Muele justo antes de preparar: así se conserva mejor el aroma." },
    Gruesa: { img: "assets/grind-coarse.png", title: "Molienda gruesa", for: "Prensa francesa · cold brew",    tip: "15 g por 250 ml de agua. Deja reposar 4 minutos y presiona despacio." },
    Media:  { img: "assets/grind-medium.png", title: "Molienda media",  for: "Filtro · Chemex · V60 · goteo",  tip: "15 g por 250 ml de agua a 92 °C. Vierte en espiral durante unos 3 minutos." },
    Fina:   { img: "assets/grind-fine.png",   title: "Molienda fina",   for: "Espresso · moka",                tip: "18 g para un doble. Extrae entre 25 y 30 segundos." },
  };

  const form = document.getElementById("buy-form");
  const qtyOut = document.getElementById("qty");
  const priceEl = document.getElementById("price");
  const slots = document.getElementById("bag-slots");
  const info = document.getElementById("grind-info");
  let qty = 1;

  const money = (n) => "$" + Math.round(n).toLocaleString("es-CO");
  const pick = (name) => form.querySelector(`input[name="${name}"]:checked`);
  const currentGrind = () => pick("grind").value;
  const roastBar = document.getElementById("roast-bar");
  let roastLevel = 0;

  // La barra se llena hasta el nivel elegido; los segmentos nuevos entran con animación.
  function renderRoast() {
    const level = Number(pick("roast").dataset.level);
    [...roastBar.children].forEach((li, i) => {
      li.classList.toggle("is-on", i < level);
      li.classList.remove("is-new");
      if (!reduceMotion && i >= roastLevel && i < level) {
        void li.offsetWidth;
        li.style.animationDelay = `${(i - roastLevel) * 0.08}s`;
        li.classList.add("is-new");
      }
    });
    roastLevel = level;
  }

  function renderSlots(prev) {
    const shown = Math.max(qty, 5);
    slots.innerHTML = "";
    for (let i = 0; i < shown; i++) {
      const li = document.createElement("li");
      if (i < qty) {
        li.innerHTML = '<img src="assets/logo-cup.svg" alt="">';
        if (i >= prev) li.classList.add("is-new");
      }
      slots.appendChild(li);
    }
  }

  function render(prev = qty) {
    qtyOut.textContent = qty;
    priceEl.textContent = money(PRICE * qty);
    document.getElementById("sum-qty").textContent = `${qty} bolsa${qty > 1 ? "s" : ""} de 250 g`;
    document.getElementById("sum-detail").textContent =
      `${pick("variety").value} · Tueste ${pick("roast").value.toLowerCase()} · ${pick("process").value} · Molienda ${currentGrind().toLowerCase()}`;
    document.getElementById("qty-minus").disabled = qty <= 1;
    document.getElementById("qty-plus").disabled = qty >= MAX_QTY;
    renderSlots(prev);
  }

  function renderGrind() {
    const g = GRINDS[currentGrind()];
    document.getElementById("grind-info-img").src = g.img;
    document.getElementById("grind-info-title").textContent = g.title;
    document.getElementById("grind-info-for").textContent = g.for;
    document.getElementById("grind-info-tip").textContent = g.tip;
    info.classList.remove("is-swap"); void info.offsetWidth; info.classList.add("is-swap");
    render();
  }

  form.querySelectorAll('input[name="grind"]').forEach((r) => r.addEventListener("change", renderGrind));
  form.querySelectorAll('input[name="roast"]').forEach((r) => r.addEventListener("change", () => { renderRoast(); render(); }));
  form.querySelectorAll('input[name="variety"]').forEach((r) => r.addEventListener("change", () => {
    document.getElementById("variety-name").textContent = r.value;
    render();
  }));
  form.querySelectorAll('input[name="process"]').forEach((r) => r.addEventListener("change", () => render()));
  document.getElementById("qty-minus").addEventListener("click", () => { const p = qty; qty = Math.max(1, qty - 1); render(p); });
  document.getElementById("qty-plus").addEventListener("click", () => { const p = qty; qty = Math.min(MAX_QTY, qty + 1); render(p); });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const lines = [
      "Hola, quiero pedir café Red Potion:",
      `• ${qty} bolsa${qty > 1 ? "s" : ""} de 250 g`,
      `• Variedad: ${pick("variety").value}`,
      `• Tueste: ${pick("roast").value}`,
      `• Proceso: ${pick("process").value}`,
      `• Molienda: ${currentGrind()}`,
      `• Total: ${priceEl.textContent} COP`,
    ];
    window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(lines.join("\n"))}`, "_blank", "noopener");
  });

  renderRoast();
  render();
})();

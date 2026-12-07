(() => {
  const { COLOURS, SIZES, formatBDT, getProduct, itemTitle, cropPos, addToBag, showToast, wipeSprite, flyToBag } = window.SUMU;
  const SHEET_URL = "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261113_115509_577e7e29-0e80-43e6-93ac-e6cf71972818.png&w=3200&q=85";

  const RING_ITEMS = [
    { id: "romper", row: 0 },
    { id: "tee", row: 1 },
    { id: "dungarees", row: 2 },
    { id: "cardigan", row: 3 },
    { id: "hat", row: 1 },
    { id: "cardigan", row: 2 }
  ];

  const CX = 718, CY = 418, R = 411, DROP = 110, S0 = 0.97, TILT = 9, N = 6;
  const STEP = (2 * Math.PI) / N;
  const OMEGA = STEP / 4.2;

  const heroEl = document.getElementById("hero");
  const stageEl = document.getElementById("stage");
  const shadowEl = document.getElementById("shadow");
  const dotsEl = document.getElementById("dots");
  const dotEls = Array.from(dotsEl.querySelectorAll(".dot"));
  const closeBtn = document.getElementById("closeBtn");
  const panelCatEl = document.getElementById("panelCat");
  const panelTitleEl = document.getElementById("panelTitle");
  const panelPriceEl = document.getElementById("panelPrice");
  const panelDescEl = document.getElementById("panelDesc");
  const swatchesEl = document.getElementById("swatches");
  const sizesEl = document.getElementById("heroSizes");
  const addBagBtn = document.getElementById("addBagBtn");
  const viewDetailLink = document.getElementById("viewDetailLink");
  const bagCountEl = document.getElementById("bagCount");
  const indexNumEl = document.getElementById("indexNum");
  const indexPrimaryEl = document.getElementById("indexPrimary");

  const rmQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const portraitPhoneQuery = window.matchMedia("(max-width: 820px) and (min-height: 521px)");

  let base = 0, fling = 0, autoWeight = 1;
  let openIndex = null, lastOpenedIndex = 0;
  let detailProgress = 0, detailTarget = 0;
  let selectedSize = "2–3Y";

  let draggingPointerId = null, startX = 0, lastX = 0, lastMoveTime = 0, totalMove = 0;
  let isDrag = false, suppressClick = false, dragVelocity = 0;

  let currentIndexNum = "01", rollTimer = null, addResetTimer = null;
  let bounceStart = -1, entranceStarted = false, entranceRingStart = -1;
  let entered = rmQuery.matches ? 1 : 0;

  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  function getTargets() {
    if (portraitPhoneQuery.matches) return { x: 716, y: 285, scale: 0.82, extraShadowY: -65 };
    return { x: 470, y: 425, scale: 1.12, extraShadowY: 0 };
  }

  function positionCloseButton() {
    const t = getTargets();
    closeBtn.style.left = `calc(${t.x + 205 * t.scale} * var(--u))`;
    closeBtn.style.top = `calc(${t.y - 200 * t.scale} * var(--u))`;
  }

  const swatchBtns = COLOURS.map((c, r) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "swatch";
    btn.style.backgroundColor = c.hex;
    btn.setAttribute("role", "radio");
    btn.setAttribute("aria-label", c.name);
    btn.setAttribute("aria-checked", "false");
    btn.addEventListener("click", () => selectSwatch(r));
    swatchesEl.appendChild(btn);
    return btn;
  });

  const sizeBtns = SIZES.map((sz) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "size-pill";
    btn.textContent = sz;
    btn.setAttribute("role", "radio");
    btn.setAttribute("aria-checked", String(sz === selectedSize));
    btn.addEventListener("click", () => {
      selectedSize = sz;
      sizeBtns.forEach((b) => b.setAttribute("aria-checked", String(b.textContent === selectedSize)));
    });
    sizesEl.appendChild(btn);
    return btn;
  });

  const itemEls = RING_ITEMS.map((entry, idx) => {
    const prod = getProduct(entry.id);
    const el = document.createElement("div");
    el.className = "item";
    el.setAttribute("role", "button");
    el.setAttribute("tabindex", "0");
    el.setAttribute("aria-label", itemTitle(prod, entry.row));

    const art = document.createElement("div");
    art.className = "art";
    art.style.backgroundPosition = cropPos(prod.col, entry.row);

    const art2 = document.createElement("div");
    art2.className = "art2";

    el.append(art, art2);

    el.addEventListener("pointerenter", () => { if (openIndex === null) setIndex(idx); });
    el.addEventListener("pointerleave", () => { if (openIndex === null) setIndex(0); });
    el.addEventListener("click", (e) => {
      if (suppressClick || openIndex !== null || detailTarget === 1) return;
      e.stopPropagation();
      openPiece(idx);
    });
    el.addEventListener("keydown", (e) => {
      if ((e.key === "Enter" || e.key === " ") && openIndex === null && detailTarget === 0) {
        e.preventDefault();
        openPiece(idx);
      }
    });

    stageEl.insertBefore(el, closeBtn);
    return { el, art, art2 };
  });

  function setIndex(idx) {
    const nextNum = String(idx + 1).padStart(2, "0");
    const prod = getProduct(RING_ITEMS[idx].id);
    indexPrimaryEl.innerHTML = `${prod.label}<br>COLLECTION`;

    if (nextNum === currentIndexNum) return;
    currentIndexNum = nextNum;

    if (rollTimer) { clearTimeout(rollTimer); rollTimer = null; }
    if (rmQuery.matches) {
      indexNumEl.style.transition = "none";
      indexNumEl.style.transform = "translateY(0%)";
      indexNumEl.textContent = nextNum;
      return;
    }

    indexNumEl.style.transition = "transform .7s cubic-bezier(.65, 0, .35, 1)";
    indexNumEl.style.transform = "translateY(-110%)";
    rollTimer = setTimeout(() => {
      rollTimer = null;
      indexNumEl.style.transition = "none";
      indexNumEl.textContent = nextNum;
      indexNumEl.style.transform = "translateY(110%)";
      void indexNumEl.offsetHeight;
      indexNumEl.style.transition = "transform .7s cubic-bezier(.65, 0, .35, 1)";
      indexNumEl.style.transform = "translateY(0%)";
    }, 300);
  }

  function updatePanel(idx) {
    const entry = RING_ITEMS[idx];
    const prod = getProduct(entry.id);
    panelCatEl.textContent = prod.category;
    panelTitleEl.textContent = itemTitle(prod, entry.row);
    panelPriceEl.textContent = formatBDT(prod.price);
    panelDescEl.textContent = prod.description;
    viewDetailLink.href = `product.html?id=${prod.id}&col=${entry.row}`;
    swatchBtns.forEach((btn, r) => btn.setAttribute("aria-checked", String(r === entry.row)));
  }

  function openPiece(idx) {
    openIndex = idx;
    lastOpenedIndex = idx;
    detailTarget = 1;
    fling = 0;

    positionCloseButton();
    updatePanel(idx);
    setIndex(idx);

    itemEls.forEach((obj, i) => {
      obj.el.classList.toggle("is-open", i === idx);
      obj.el.setAttribute("tabindex", i === idx ? "0" : "-1");
      if (i === idx) obj.el.removeAttribute("aria-hidden");
      else obj.el.setAttribute("aria-hidden", "true");
    });

    heroEl.classList.add("detail");
    closeBtn.focus({ preventScroll: true });
  }

  function closePiece() {
    if (openIndex === null) return;
    const prevIdx = openIndex;
    openIndex = null;
    detailTarget = 0;

    itemEls.forEach((obj) => {
      obj.el.classList.remove("is-open");
      obj.el.setAttribute("tabindex", "0");
      obj.el.removeAttribute("aria-hidden");
    });

    heroEl.classList.remove("detail");
    setIndex(0);
    itemEls[prevIdx].el.focus({ preventScroll: true });
  }

  function selectSwatch(row) {
    if (openIndex === null) return;
    const idx = openIndex;
    const entry = RING_ITEMS[idx];
    if (entry.row === row) return;
    const prod = getProduct(entry.id);
    const obj = itemEls[idx];

    entry.row = row;
    obj.el.setAttribute("aria-label", itemTitle(prod, row));
    panelTitleEl.textContent = itemTitle(prod, row);
    viewDetailLink.href = `product.html?id=${prod.id}&col=${row}`;
    swatchBtns.forEach((btn, r) => btn.setAttribute("aria-checked", String(r === row)));

    bounceStart = performance.now();
    wipeSprite(obj.art, obj.art2, prod.col, row);
  }

  addBagBtn.addEventListener("click", () => {
    if (openIndex === null) return;
    const entry = { ...RING_ITEMS[openIndex] };
    const prod = getProduct(entry.id);
    const fromRect = itemEls[openIndex].el.getBoundingClientRect();

    addBagBtn.classList.add("added");
    addBagBtn.innerHTML = `ADDED TO BAG ✓`;
    if (addResetTimer) clearTimeout(addResetTimer);
    addResetTimer = setTimeout(() => {
      addResetTimer = null;
      addBagBtn.classList.remove("added");
      addBagBtn.innerHTML = `ADD TO BAG <span class="arrow">→</span>`;
    }, 1800);

    flyToBag(fromRect, prod.col, entry.row, () => {
      const wasEmpty = !bagCountEl.classList.contains("show");
      addToBag(entry.id, entry.row, selectedSize, 1);
      showToast(`${itemTitle(prod, entry.row)} (${selectedSize}) added to bag`);
      if (!rmQuery.matches) {
        if (wasEmpty) {
          bagCountEl.animate([{ transform: "scale(0)" }, { transform: "scale(1)" }], {
            duration: 450, easing: "cubic-bezier(.34, 1.56, .64, 1)", fill: "forwards"
          });
        } else {
          bagCountEl.animate(
            [{ transform: "scale(1)" }, { transform: "scale(1.45)", offset: 0.5 }, { transform: "scale(1)" }],
            { duration: 420, delay: 60, easing: "ease-out" }
          );
        }
      }
    });
  });

  closeBtn.addEventListener("click", closePiece);
  window.addEventListener("keydown", (e) => { if (e.key === "Escape" && openIndex !== null) closePiece(); });
  window.addEventListener("resize", () => { if (openIndex !== null || detailProgress > 0) positionCloseButton(); });

  stageEl.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || openIndex !== null || detailProgress > 0.01) return;
    draggingPointerId = e.pointerId;
    startX = lastX = e.clientX;
    lastMoveTime = performance.now();
    totalMove = 0;
    isDrag = suppressClick = false;
    dragVelocity = fling = 0;
  });

  window.addEventListener("pointermove", (e) => {
    if (draggingPointerId !== e.pointerId) return;
    const now = performance.now();
    const scaleFactor = (stageEl.getBoundingClientRect().width || 1440) / 1440;
    const dxDesign = (e.clientX - lastX) / scaleFactor;
    lastX = e.clientX;
    totalMove += Math.abs(dxDesign);

    if (!isDrag && (totalMove > 6 || Math.abs(e.clientX - startX) / scaleFactor > 6)) {
      isDrag = suppressClick = true;
      stageEl.classList.add("dragging");
      try { stageEl.setPointerCapture(e.pointerId); } catch (_) {}
    }

    const dTheta = dxDesign / R;
    base += dTheta;
    const dtMs = Math.max(1, now - lastMoveTime);
    lastMoveTime = now;
    dragVelocity = 0.6 * dragVelocity + 0.4 * (dTheta * (16.7 / dtMs));
  });

  function endDrag(e) {
    if (draggingPointerId !== e.pointerId) return;
    const wasDrag = isDrag;
    draggingPointerId = null;
    isDrag = false;
    stageEl.classList.remove("dragging");
    try { if (stageEl.hasPointerCapture(e.pointerId)) stageEl.releasePointerCapture(e.pointerId); } catch (_) {}

    if (wasDrag) {
      fling = clamp(dragVelocity, -0.12, 0.12);
      autoWeight = 0;
      setTimeout(() => { suppressClick = false; }, 0);
    } else {
      suppressClick = false;
    }
  }

  window.addEventListener("pointerup", endDrag);
  window.addEventListener("pointercancel", endDrag);

  const chromeOrder = [
    document.querySelector(".logo"),
    document.querySelector(".tagline"),
    document.querySelector(".nav"),
    document.querySelector(".label-left"),
    document.querySelector(".label-right"),
    document.querySelector(".label-vert"),
    document.querySelector(".ghost"),
    shadowEl,
    dotsEl,
    document.querySelector(".index"),
    document.querySelector(".scroll-hint")
  ];

  function getRestTransform(el) {
    if (el.classList.contains("tagline")) return "translateX(-50%)";
    if (el.classList.contains("label-vert")) return "translateY(-50%) rotate(-90deg)";
    if (el.classList.contains("dots")) return "translate(-50%, -50%)";
    if (el.classList.contains("scroll-hint")) return portraitPhoneQuery.matches ? "none" : "translateX(-50%)";
    return "none";
  }

  if (!rmQuery.matches) chromeOrder.forEach((el) => el && el.classList.add("rv"));

  function startEntrance() {
    if (entranceStarted) return;
    entranceStarted = true;
    if (rmQuery.matches) {
      chromeOrder.forEach((el) => el && el.classList.remove("rv"));
      entered = 1;
      return;
    }

    entranceRingStart = performance.now() + 300;
    chromeOrder.forEach((el, idx) => {
      if (!el) return;
      const isGhost = el.classList.contains("ghost");
      const dy = isGhost ? "40px" : "14px";
      const restT = getRestTransform(el);
      const fromT = restT === "none" ? `translateY(${dy})` : el.classList.contains("label-vert") ? `translateY(${dy}) ${restT}` : `${restT} translateY(${dy})`;
      const toT = restT === "none" ? "translateY(0px)" : restT;

      const anim = el.animate([{ opacity: 0, transform: fromT }, { opacity: 1, transform: toT }], {
        duration: isGhost ? 1400 : 1000,
        delay: isGhost ? 150 : 80 + 60 * idx,
        easing: "cubic-bezier(.22, 1, .36, 1)",
        fill: "both"
      });
      anim.onfinish = () => { el.classList.remove("rv"); anim.cancel(); };
    });
  }

  const preloadImg = new Image();
  const failsafe = setTimeout(startEntrance, 2500);
  preloadImg.onload = preloadImg.onerror = () => { clearTimeout(failsafe); startEntrance(); };
  preloadImg.src = SHEET_URL;

  let lastTime = performance.now(), activeDotIdx = 0;

  function tick(now) {
    if (document.hidden) {
      lastTime = now;
      requestAnimationFrame(tick);
      return;
    }

    const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;

    if (entranceStarted && entered < 1 && entranceRingStart >= 0 && now >= entranceRingStart) {
      entered = Math.min(1, (now - entranceRingStart) / 1600);
    }

    if (draggingPointerId === null && openIndex === null && detailProgress === 0) {
      if (Math.abs(fling) > 0) {
        base += fling * (dt * 60);
        fling *= Math.pow(0.92, dt * 60);
        if (Math.abs(fling) < 0.0005) fling = 0;
      }
      if (!rmQuery.matches) {
        autoWeight = Math.min(1, autoWeight + 0.8 * dt);
        base += OMEGA * dt * autoWeight;
      }
    }

    const blendDuration = rmQuery.matches ? 0.001 : 0.56;
    if (detailProgress !== detailTarget) {
      const step = dt / blendDuration;
      detailProgress = detailTarget === 1 ? Math.min(1, detailProgress + step) : Math.max(0, detailProgress - step);
    }
    const d = easeInOutCubic(detailProgress);

    let bounceScale = 1;
    if (bounceStart >= 0 && !rmQuery.matches) {
      const bt = (now - bounceStart) / 420;
      if (bt >= 1) bounceStart = -1;
      else bounceScale = 1 + 0.035 * Math.sin(Math.PI * bt);
    }

    const poses = [];
    let frontIdx = 0, maxCos = -Infinity;
    for (let i = 0; i < N; i++) {
      const theta = base + i * STEP;
      const c = Math.cos(theta), s = Math.sin(theta), k = (1 + c) / 2;
      if (c > maxCos) { maxCos = c; frontIdx = i; }
      poses.push({ c, s, x: CX + R * s, y: CY + (1 - k) * DROP, scale: S0 * (0.72 + 0.28 * k), z: Math.round(k * 100) + 1, rot: TILT * s });
    }

    const nextDot = frontIdx % 5;
    if (nextDot !== activeDotIdx) {
      dotEls[activeDotIdx].classList.remove("active");
      dotEls[nextDot].classList.add("active");
      activeDotIdx = nextDot;
    }

    const targets = getTargets();
    const chosenIdx = openIndex !== null ? openIndex : lastOpenedIndex;
    const chosenRingX = poses[chosenIdx].x;

    for (let i = 0; i < N; i++) {
      const p = poses[i], obj = itemEls[i];
      let x = p.x, y = p.y, sc = p.scale, rot = p.rot, z = p.z, op = 1;

      if (d > 0) {
        if (i === chosenIdx) {
          x = lerp(p.x, targets.x, d);
          y = lerp(p.y, targets.y, d);
          sc = lerp(p.scale, targets.scale, d) * bounceScale;
          rot = lerp(p.rot, 0, d);
          z = 300;
        } else {
          const dx = p.x - chosenRingX;
          const dir = Math.abs(dx) < 1 ? (i % 2 === 0 ? -1 : 1) : dx > 0 ? 1 : -1;
          x = p.x + dir * 240 * d;
          sc = p.scale * (1 - 0.45 * d);
          op = Math.max(0, 1 - 1.4 * d);
        }
      }

      if (entered < 1) {
        const epRaw = clamp((entered * 1600 - (1 - p.c) * 260) / 1000, 0, 1);
        const ep = 1 - Math.pow(1 - epRaw, 3);
        y += (1 - ep) * 36;
        sc *= 0.95 + 0.05 * ep;
        op *= ep;
      }

      obj.el.style.transform = `translate(calc(${x} * var(--u)), calc(${y} * var(--u))) scale(${sc}) rotate(${rot}deg)`;
      obj.el.style.zIndex = String(z);
      obj.el.style.opacity = String(op);
      obj.el.style.pointerEvents = d > 0.01 && i !== chosenIdx ? "none" : "auto";
    }

    if (!shadowEl.classList.contains("rv")) {
      shadowEl.style.transform = d > 0
        ? `translate(calc(${(targets.x - 718) * 0.82 * d} * var(--u)), calc(${(targets.y - 418 + targets.extraShadowY) * d} * var(--u))) scaleX(${1 - 0.45 * d})`
        : "";
    }
    if (!dotsEl.classList.contains("rv")) dotsEl.style.opacity = String(1 - d);

    requestAnimationFrame(tick);
  }

  positionCloseButton();
  requestAnimationFrame(tick);
})();

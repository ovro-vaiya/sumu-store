window.SUMU = (() => {
  const STORE_KEY = "sumu_store_bd_v3";

  const COLOURS = [
    { name: "Peach", hex: "#FEDBDA" },
    { name: "Pink", hex: "#FCB7CC" },
    { name: "Sage", hex: "#C8C997" },
    { name: "Butter", hex: "#F5B55A" }
  ];

  const SIZES = ["1–2Y", "2–3Y", "3–4Y", "4–5Y", "5–6Y"];
  const FREE_SHIPPING_AT = 3000;

  const DELIVERY_ZONES = [
    { id: "dhaka", label: "Inside Dhaka (24–48 hrs) — ৳70", fee: 70 },
    { id: "sub", label: "Dhaka Sub-area (Gazipur, Savar, Narayanganj) — ৳100", fee: 100 },
    { id: "outside", label: "Outside Dhaka (All 64 Districts · 2–4 days) — ৳130", fee: 130 }
  ];

  const PRODUCTS = [
    {
      id: "romper", col: 1, defaultRow: 0, kind: "Romper", label: "ROMPER",
      category: "Romper · Ages 1–3", price: 1450,
      description: "Soft knit in organic cotton, with wooden shoulder buttons and snaps for easy changes.",
      fabric: "100% GOTS-certified organic combed cotton, 240 gsm interlock knit.",
      care: "Machine wash cold inside out on gentle cycle. Dry flat in shade."
    },
    {
      id: "tee", col: 2, defaultRow: 1, kind: "Tee", label: "TEE",
      category: "Long-sleeve tee · Ages 1–6", price: 1150,
      description: "Heavyweight organic jersey with a little chest pocket and ribbed cuffs.",
      fabric: "100% organic cotton jersey, pre-washed for zero shrinkage.",
      care: "Wash at 30°C with similar colours. Warm iron if needed."
    },
    {
      id: "dungarees", col: 0, defaultRow: 2, kind: "Dungarees", label: "DUNGAREES",
      category: "Dungarees · Ages 1–5", price: 1950,
      description: "Washed cotton twill with a bib pocket, adjustable straps and rolled-up cuffs.",
      fabric: "100% organic peached cotton twill with corozo nut buttons.",
      care: "Machine wash cold. Tumble dry low or line dry."
    },
    {
      id: "cardigan", col: 3, defaultRow: 3, kind: "Cardigan", label: "CARDIGAN",
      category: "Cardigan · Ages 1–6", price: 2150,
      description: "Chunky hand-feel knit with wooden buttons, made for layering on cool mornings.",
      fabric: "100% breathable organic cotton cable knit with sustainably harvested maple buttons.",
      care: "Hand wash or wool/delicate cycle. Reshape while damp."
    },
    {
      id: "hat", col: 4, defaultRow: 1, kind: "Bucket hat", label: "BUCKET HAT",
      category: "Bucket hat · Ages 1–6", price: 890,
      description: "Garment-dyed cotton canvas with a soft brim that folds into any pocket.",
      fabric: "100% organic crisp canvas, UPF 50+ sun protection weave.",
      care: "Spot clean or gentle cold hand wash."
    }
  ];

  const TRACK_STEPS = [
    { key: "placed", title: "Order Placed", desc: "Confirmed in our Dhaka studio" },
    { key: "quality", title: "Quality Check", desc: "Organic stitch & button check" },
    { key: "packed", title: "Wrapped in Linen", desc: "Packed in reusable sumu° pouch" },
    { key: "shipped", title: "Courier Hub", desc: "Picked up by delivery partner" },
    { key: "out", title: "Out for Delivery", desc: "Rider is calling & on the way" },
    { key: "delivered", title: "Delivered in Hand", desc: "Safely arrived at your door" }
  ];

  const defaultState = {
    bag: [],
    wishlist: ["romper-0", "cardigan-3"],
    promo: "",
    giftNote: "",
    deliveryZone: "dhaka",
    user: null,
    users: [
      { name: "Sumu Rahman", phone: "01711000123", email: "sumu@gmail.com", password: "1234", address: "House 14, Road 7, Dhanmondi, Dhaka 1205" }
    ],
    orders: [
      {
        id: "SUMU-4812",
        date: "2 days ago",
        statusIndex: 3,
        customer: { name: "Sumu Rahman", email: "sumu@gmail.com", phone: "01711-000123", address: "House 14, Road 7, Dhanmondi, Dhaka 1205" },
        deliveryMethod: "Inside Dhaka (24–48 hrs)",
        paymentMethod: "Cash on Delivery",
        items: [
          { productId: "romper", row: 0, size: "2–3Y", qty: 1, price: 1450 },
          { productId: "hat", row: 2, size: "2–3Y", qty: 1, price: 890 }
        ],
        subtotal: 2340,
        discount: 0,
        shipping: 70,
        total: 2410
      }
    ]
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return structuredClone(defaultState);
      return { ...structuredClone(defaultState), ...JSON.parse(raw) };
    } catch (_) {
      return structuredClone(defaultState);
    }
  }

  let state = loadState();

  function saveState() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (_) {}
    window.dispatchEvent(new CustomEvent("sumu:update", { detail: state }));
  }

  function formatBDT(amount) {
    return "৳" + Math.round(amount).toLocaleString("en-US");
  }

  function cropPos(col, row) {
    return `${col * 25}% ${row * 33.333}%`;
  }

  function getProduct(id) {
    return PRODUCTS.find((p) => p.id === id) || PRODUCTS[0];
  }

  function itemTitle(product, row) {
    return `${COLOURS[row].name} ${product.kind}`;
  }

  function bagTotalQty() {
    return state.bag.reduce((s, x) => s + x.qty, 0);
  }

  function bagPricing(zoneId = state.deliveryZone) {
    const subtotal = state.bag.reduce((s, x) => s + x.price * x.qty, 0);
    const discount = state.promo.toUpperCase() === "SUMU10" ? Math.round(subtotal * 0.1) : 0;
    const afterDiscount = Math.max(0, subtotal - discount);
    const zone = DELIVERY_ZONES.find((z) => z.id === zoneId) || DELIVERY_ZONES[0];
    const shipping = subtotal === 0 ? 0 : afterDiscount >= FREE_SHIPPING_AT ? 0 : zone.fee;
    return { subtotal, discount, shipping, total: afterDiscount + shipping, zone };
  }

  function addToBag(productId, row, size = "2–3Y", qty = 1) {
    const prod = getProduct(productId);
    const existing = state.bag.find((x) => x.productId === productId && x.row === row && x.size === size);
    if (existing) existing.qty += qty;
    else state.bag.push({ productId, row, size, qty, price: prod.price });
    saveState();
  }

  function updateBagQty(index, delta) {
    if (!state.bag[index]) return;
    state.bag[index].qty += delta;
    if (state.bag[index].qty <= 0) state.bag.splice(index, 1);
    saveState();
  }

  function removeBagItem(index) {
    state.bag.splice(index, 1);
    saveState();
  }

  function toggleWishlist(productId, row) {
    const key = `${productId}-${row}`;
    const idx = state.wishlist.indexOf(key);
    if (idx >= 0) state.wishlist.splice(idx, 1);
    else state.wishlist.unshift(key);
    saveState();
    return idx < 0;
  }

  function isWishlisted(productId, row) {
    return state.wishlist.includes(`${productId}-${row}`);
  }

  function registerUser({ name, phone, email, password, address }) {
    const exists = state.users.find((u) => (email && u.email === email) || (phone && u.phone === phone));
    if (exists) return { ok: false, error: "An account with this phone or email already exists." };
    const newUser = { name, phone, email, password, address: address || "" };
    state.users.push(newUser);
    state.user = { name, phone, email, address: newUser.address };
    saveState();
    return { ok: true, user: state.user };
  }

  function loginUser(identifier, password) {
    const idClean = identifier.trim().toLowerCase();
    const found = state.users.find(
      (u) => (u.email.toLowerCase() === idClean || u.phone === identifier.trim()) && u.password === password
    );
    if (!found) return { ok: false, error: "Wrong phone/email or password." };
    state.user = { name: found.name, phone: found.phone, email: found.email, address: found.address || "" };
    saveState();
    return { ok: true, user: state.user };
  }

  function logoutUser() {
    state.user = null;
    saveState();
  }

  function placeOrder(details) {
    const pricing = bagPricing(details.zoneId);
    const orderId = "SUMU-" + Math.floor(1000 + Math.random() * 9000);
    const order = {
      id: orderId,
      date: "Just now",
      statusIndex: 0,
      customer: details.customer,
      deliveryMethod: pricing.zone.label.split(" — ")[0],
      paymentMethod: details.paymentMethod,
      trxId: details.trxId || "",
      giftNote: state.giftNote,
      items: structuredClone(state.bag),
      subtotal: pricing.subtotal,
      discount: pricing.discount,
      shipping: pricing.shipping,
      total: pricing.total
    };
    state.orders.unshift(order);
    state.bag = [];
    state.promo = "";
    state.giftNote = "";
    saveState();
    return order;
  }

  function copyText(text, label = "Code") {
    const done = () => showToast(`${label} "${text}" copied!`);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text, done));
    } else {
      fallbackCopy(text, done);
    }
  }

  function fallbackCopy(text, cb) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.cssText = "position:fixed;opacity:0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch (_) {}
    ta.remove();
    if (cb) cb();
  }

  function showToast(msg) {
    let el = document.getElementById("sumuToast");
    if (!el) {
      el = document.createElement("div");
      el.id = "sumuToast";
      el.className = "toast";
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove("show"), 2400);
  }

  function wipeSprite(artEl, art2El, col, row, onComplete) {
    const newPos = cropPos(col, row);
    if (artEl._wipeRaf) { cancelAnimationFrame(artEl._wipeRaf); artEl._wipeRaf = null; }

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      artEl.style.backgroundPosition = newPos;
      artEl.style.maskImage = artEl.style.webkitMaskImage = "";
      art2El.style.opacity = "0";
      art2El.style.maskImage = art2El.style.webkitMaskImage = "";
      if (onComplete) onComplete();
      return;
    }

    art2El.style.backgroundPosition = newPos;
    art2El.style.opacity = "1";
    const start = performance.now(), duration = 520;

    function step(now) {
      const t = Math.min(1, (now - start) / duration);
      const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      const r = ease * 150;
      art2El.style.maskImage = art2El.style.webkitMaskImage = `radial-gradient(circle at 14% 14%, #000 ${r}%, transparent ${r + 7}%)`;
      artEl.style.maskImage = artEl.style.webkitMaskImage = `radial-gradient(circle at 14% 14%, transparent ${Math.max(0, r - 1)}%, #000 ${r + 6}%)`;

      if (t < 1) artEl._wipeRaf = requestAnimationFrame(step);
      else {
        artEl._wipeRaf = null;
        artEl.style.backgroundPosition = newPos;
        artEl.style.maskImage = artEl.style.webkitMaskImage = "";
        art2El.style.opacity = "0";
        art2El.style.maskImage = art2El.style.webkitMaskImage = "";
        if (onComplete) onComplete();
      }
    }
    artEl._wipeRaf = requestAnimationFrame(step);
  }

  function flyToBag(fromRect, col, row, onLand) {
    const bagBtn = document.getElementById("bagBtn");
    const bagCountEl = document.getElementById("bagCount");
    const wasEmpty = bagCountEl ? !bagCountEl.classList.contains("show") : true;

    if (!bagBtn || !fromRect || fromRect.width <= 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      if (onLand) onLand();
      return;
    }

    const bagRect = bagBtn.getBoundingClientRect();
    const fly = document.createElement("div");
    fly.className = "fly";
    fly.style.width = `${fromRect.width}px`;
    fly.style.height = `${fromRect.height}px`;
    fly.style.backgroundPosition = cropPos(col, row);
    document.body.appendChild(fly);

    const startX = fromRect.left, startY = fromRect.top;
    const endX = bagRect.left + bagRect.width / 2 - fromRect.width / 2;
    const endY = bagRect.top + bagRect.height / 2 - fromRect.height / 2;
    const ctrlX = startX + 0.55 * (endX - startX);
    const ctrlY = Math.max(12, Math.min(startY, endY) - Math.max(60, 0.22 * fromRect.height));
    const minScale = Math.max(0.08, (bagRect.width * 0.9) / fromRect.width);

    const keyframes = [];
    for (let i = 0; i < 25; i++) {
      const t = i / 24, mt = 1 - t;
      const bx = mt * mt * startX + 2 * mt * t * ctrlX + t * t * endX;
      const by = mt * mt * startY + 2 * mt * t * ctrlY + t * t * endY;
      const sc = t <= 0.14
        ? 1 + 0.08 * Math.sin((t / 0.14) * (Math.PI / 2))
        : 1.08 + (minScale - 1.08) * Math.pow((t - 0.14) / 0.86, 0.58);
      keyframes.push({
        transform: `translate(${bx}px, ${by}px) scale(${sc}) rotate(${-16 * Math.sin(Math.PI * t)}deg)`,
        opacity: t > 0.9 ? 1 - 0.55 * ((t - 0.9) / 0.1) : 1
      });
    }

    const anim = fly.animate(keyframes, { duration: 860, easing: "cubic-bezier(.45, 0, .25, 1)", fill: "forwards" });
    anim.onfinish = () => {
      fly.remove();
      if (onLand) onLand();

      if (bagCountEl) {
        if (wasEmpty) {
          bagCountEl.animate([{ transform: "scale(0)" }, { transform: "scale(1)" }], {
            duration: 420, easing: "cubic-bezier(.34, 1.56, .64, 1)", fill: "forwards"
          });
        } else {
          bagCountEl.animate(
            [{ transform: "scale(1)" }, { transform: "scale(1.45)", offset: 0.5 }, { transform: "scale(1)" }],
            { duration: 380, delay: 40, easing: "ease-out" }
          );
        }
      }

      bagBtn.animate(
        [{ transform: "scale(1) rotate(0deg)" }, { transform: "scale(1.26) rotate(-8deg)", offset: 0.35 }, { transform: "scale(0.94) rotate(4deg)", offset: 0.7 }, { transform: "scale(1) rotate(0deg)" }],
        { duration: 480, easing: "ease-out" }
      );
    };
  }

  function upgradeSelects() {
    document.querySelectorAll("select.select").forEach((sel) => {
      if (sel.dataset.upgraded) return;
      sel.dataset.upgraded = "1";
      sel.classList.add("sr-only-select");

      const wrap = document.createElement("div");
      wrap.className = "cselect";
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cselect-btn";
      const menu = document.createElement("div");
      menu.className = "cselect-menu";
      menu.setAttribute("role", "listbox");

      function rebuild() {
        const selected = sel.options[sel.selectedIndex] || sel.options[0];
        btn.innerHTML = `<span>${selected ? selected.textContent : ""}</span><svg viewBox="0 0 16 16"><path d="M4 6l4 4 4-4"/></svg>`;
        menu.innerHTML = Array.from(sel.options).map((opt, idx) => `
          <button type="button" class="cselect-opt ${idx === sel.selectedIndex ? "active" : ""}" data-idx="${idx}">
            <span>${opt.textContent}</span>${idx === sel.selectedIndex ? "<span>✓</span>" : ""}
          </button>
        `).join("");
        menu.querySelectorAll(".cselect-opt").forEach((o) => o.addEventListener("click", () => {
          sel.selectedIndex = +o.dataset.idx;
          sel.dispatchEvent(new Event("change", { bubbles: true }));
          rebuild();
          wrap.classList.remove("open");
        }));
      }

      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        document.querySelectorAll(".cselect.open").forEach((x) => { if (x !== wrap) x.classList.remove("open"); });
        wrap.classList.toggle("open");
      });

      document.addEventListener("click", () => wrap.classList.remove("open"));
      sel.parentNode.insertBefore(wrap, sel.nextSibling);
      wrap.append(btn, menu);
      rebuild();
    });
  }

  function ensureSvgFilter() {
    if (document.getElementById("clean")) return;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("width", "0");
    svg.setAttribute("height", "0");
    svg.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = `<defs><filter id="clean" color-interpolation-filters="sRGB"><feComponentTransfer><feFuncA type="linear" slope="1.1" intercept="-0.1"/></feComponentTransfer></filter></defs>`;
    document.body.prepend(svg);
  }

  function navigateWithTransition(url) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { location.href = url; return; }
    document.body.classList.add("page-leaving");
    setTimeout(() => { location.href = url; }, 300);
  }

  function buildMenuHTML() {
    const qty = bagTotalQty();
    return `
      <div class="menu-brand-card">
        <div>
          <span class="logo" style="font-size:22px">sumu<sup>°</sup></span>
          <p style="font-size:11.5px;color:var(--muted);margin-top:4px">Organic basics · Ages 1–6</p>
        </div>
        <div class="menu-dots" aria-hidden="true">
          ${COLOURS.map((c) => `<span style="background:${c.hex}"></span>`).join("")}
        </div>
      </div>

      <p class="menu-section-title">Explore Store</p>
      <nav class="menu-nav">
        <a class="menu-card-link" href="index.html">
          <span class="menu-card-left">
            <span class="menu-icon"><svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="5.5"/><path d="M8 2.5v11"/></svg></span>
            <span><span class="menu-title">3D Ring Showcase</span><span class="menu-sub">Interactive garment ring</span></span>
          </span>
          <span>→</span>
        </a>
        <a class="menu-card-link" href="shop.html">
          <span class="menu-card-left">
            <span class="menu-icon"><svg viewBox="0 0 16 16"><rect x="2.5" y="2.5" width="4.5" height="4.5" rx="1"/><rect x="9" y="2.5" width="4.5" height="4.5" rx="1"/><rect x="2.5" y="9" width="4.5" height="4.5" rx="1"/><rect x="9" y="9" width="4.5" height="4.5" rx="1"/></svg></span>
            <span><span class="menu-title">Shop All Basics</span><span class="menu-sub">20 organic colourways</span></span>
          </span>
          <span>→</span>
        </a>
        <a class="menu-card-link" href="lookbook.html">
          <span class="menu-card-left">
            <span class="menu-icon"><svg viewBox="0 0 16 16"><path d="M3 3h10v10H3z"/><path d="M3 10.5l3-3 2.5 2.5 2-2 2.5 2.5"/></svg></span>
            <span><span class="menu-title">Seasonal Lookbook</span><span class="menu-sub">Curated 2-piece outfits</span></span>
          </span>
          <span>→</span>
        </a>
        <a class="menu-card-link" href="size-guide.html">
          <span class="menu-card-left">
            <span class="menu-icon"><svg viewBox="0 0 16 16"><path d="M2 6h12v4H2z"/><path d="M5 6v2M8 6v2.5M11 6v2"/></svg></span>
            <span><span class="menu-title">Size Guide & Fit Finder</span><span class="menu-sub">Calculate by child height</span></span>
          </span>
          <span>→</span>
        </a>
        <a class="menu-card-link" href="story.html">
          <span class="menu-card-left">
            <span class="menu-icon"><svg viewBox="0 0 16 16"><path d="M8 13.5S3 10 3 6.2A3 3 0 0 1 8 4a3 3 0 0 1 5 2.2c0 3.8-5 7.3-5 7.3z"/></svg></span>
            <span><span class="menu-title">Our Organic Story</span><span class="menu-sub">GOTS cotton & wooden buttons</span></span>
          </span>
          <span>→</span>
        </a>
      </nav>

      <p class="menu-section-title">Bag, Orders & Account</p>
      <nav class="menu-nav">
        <a class="menu-card-link" href="bag.html">
          <span class="menu-card-left">
            <span class="menu-icon"><svg viewBox="0 0 16 16"><path d="M3.5 5.5h9l-.7 8h-7.6z"/><path d="M5.8 5.5V4.4a2.2 2.2 0 0 1 4.4 0v1.1"/></svg></span>
            <span><span class="menu-title">Shopping Bag</span><span class="menu-sub">Review items & promo SUMU10</span></span>
          </span>
          <span class="menu-badge">${qty}</span>
        </a>
        <a class="menu-card-link" href="checkout.html">
          <span class="menu-card-left">
            <span class="menu-icon"><svg viewBox="0 0 16 16"><rect x="2" y="4" width="12" height="8" rx="1.5"/><path d="M2 7h12"/></svg></span>
            <span><span class="menu-title">Checkout</span><span class="menu-sub">COD, bKash, Nagad & Card</span></span>
          </span>
          <span>→</span>
        </a>
        <a class="menu-card-link" href="track.html">
          <span class="menu-card-left">
            <span class="menu-icon"><svg viewBox="0 0 16 16"><path d="M2 11V4h8v7H2z"/><path d="M10 6h2.8l1.2 2v3h-4"/><circle cx="4.5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/></svg></span>
            <span><span class="menu-title">Track Order Live</span><span class="menu-sub">6-step parcel tracking</span></span>
          </span>
          <span>→</span>
        </a>
        <a class="menu-card-link" href="account.html">
          <span class="menu-card-left">
            <span class="menu-icon"><svg viewBox="0 0 16 16"><circle cx="8" cy="5.5" r="2.7"/><path d="M2.8 14a5.2 5.2 0 0 1 10.4 0"/></svg></span>
            <span><span class="menu-title">${state.user ? state.user.name.split(" ")[0] + "'s Account" : "Sign In / Register"}</span><span class="menu-sub">${state.user ? "Orders, wishlist & logout" : "Save wishlist & orders"}</span></span>
          </span>
          <span>→</span>
        </a>
        <a class="menu-card-link" href="care.html">
          <span class="menu-card-left">
            <span class="menu-icon"><svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="5.5"/><path d="M6.5 6.5a1.5 1.5 0 1 1 2.2 1.3c-.5.3-.7.6-.7 1.2"/><circle cx="8" cy="11.2" r=".4"/></svg></span>
            <span><span class="menu-title">Care & 30-Day Returns</span><span class="menu-sub">Swaps, FAQ & studio help</span></span>
          </span>
          <span>→</span>
        </a>
      </nav>
    `;
  }

  function renderGlobalBottomBar() {
    const page = document.body.dataset.page || "";
    const showOn = ["shop", "product", "lookbook", "story", "size-guide", "bag", "account", "care"];
    let bar = document.getElementById("globalBagBar");

    if (!showOn.includes(page)) {
      if (bar) bar.classList.add("hidden");
      document.body.classList.remove("has-bottom-bar");
      return;
    }

    if (!bar) {
      bar = document.createElement("div");
      bar.id = "globalBagBar";
      bar.className = "bag-bottom-bar hidden";
      document.body.appendChild(bar);
    }

    const qty = bagTotalQty();
    if (qty === 0) {
      bar.classList.add("hidden");
      document.body.classList.remove("has-bottom-bar");
      return;
    }

    const pricing = bagPricing();
    document.body.classList.add("has-bottom-bar");
    bar.classList.remove("hidden");
    bar.innerHTML = `
      <div>
        <p class="caps-ui" style="font-size:9px;color:var(--muted)">${qty} ${qty === 1 ? "Item" : "Items"} in Bag ${pricing.shipping === 0 ? "· Free Delivery" : "· +Dhaka ৳" + pricing.shipping}</p>
        <p style="font-size:17px;font-weight:600">${formatBDT(pricing.total)}</p>
      </div>
      <div class="bag-bottom-actions">
        ${page !== "bag" ? `<a class="btn-outline" href="bag.html">View Bag</a>` : ""}
        <a class="btn-bag" href="checkout.html">Checkout <span class="arrow">→</span></a>
      </div>
    `;
  }

  function mountChrome() {
    ensureSvgFilter();
    upgradeSelects();

    const headerMount = document.getElementById("siteHeader");
    if (headerMount) {
      const page = document.body.dataset.page || "";
      headerMount.className = "site-header";
      headerMount.innerHTML = `
        <div style="display:flex;align-items:center;gap:12px">
          <button class="icon-btn glass-btn" data-open-menu type="button" aria-label="Open menu">
            <svg viewBox="0 0 16 16"><path d="M2 5h12M2 11h12"/></svg>
          </button>
          <a class="logo" href="index.html">sumu<sup>°</sup></a>
        </div>
        <nav class="site-links" aria-label="Main">
          <a href="shop.html" class="${page === "shop" ? "active" : ""}">Shop</a>
          <a href="lookbook.html" class="${page === "lookbook" ? "active" : ""}">Lookbook</a>
          <a href="story.html" class="${page === "story" ? "active" : ""}">Our Story</a>
          <a href="size-guide.html" class="${page === "size-guide" ? "active" : ""}">Size Guide</a>
          <a href="track.html" class="${page === "track" ? "active" : ""}">Track Order</a>
        </nav>
        <div class="site-actions">
          <a class="icon-btn glass-btn" href="account.html" aria-label="${state.user ? state.user.name : "Account & Sign in"}">
            <svg viewBox="0 0 16 16"><circle cx="8" cy="5.5" r="2.7"/><path d="M2.8 14a5.2 5.2 0 0 1 10.4 0"/></svg>
          </a>
          <button class="bag glass-btn" id="bagBtn" type="button" aria-label="Bag, 0 items">
            <svg viewBox="0 0 16 16"><path d="M3.5 5.5h9l-.7 8h-7.6z"/><path d="M5.8 5.5V4.4a2.2 2.2 0 0 1 4.4 0v1.1"/></svg>
            <span class="bag-count" id="bagCount">0</span>
          </button>
        </div>
      `;
    }

    const footerMount = document.getElementById("siteFooter");
    if (footerMount) {
      footerMount.className = "site-footer";
      footerMount.innerHTML = `
        <div class="footer-inner">
          <div>
            <a class="logo" href="index.html">sumu<sup>°</sup></a>
            <p style="margin-top:14px;font-size:13px;line-height:1.6;color:var(--muted);max-width:30ch">
              Soft, GOTS-certified organic basics crafted for little explorers ages 1–6 across Bangladesh.
            </p>
            <p style="margin-top:10px;font-size:12.5px;color:var(--ink)">info@sumuofficialbd.com</p>
          </div>
          <div class="footer-col">
            <h4>Explore</h4>
            <a href="index.html">3D Ring Showcase</a>
            <a href="shop.html">Shop All Basics</a>
            <a href="lookbook.html">Seasonal Lookbook</a>
            <a href="story.html">Materials & Story</a>
          </div>
          <div class="footer-col">
            <h4>Orders & Fit</h4>
            <a href="size-guide.html">Size Guide & Calculator</a>
            <a href="bag.html">Shopping Bag</a>
            <a href="checkout.html">Checkout (COD / bKash)</a>
            <a href="track.html">Track Your Order</a>
          </div>
          <div class="footer-col">
            <h4>Account & Care</h4>
            <a href="account.html">${state.user ? "My Account (" + state.user.name.split(" ")[0] + ")" : "Sign In / Register"}</a>
            <a href="care.html">Delivery & 30-Day Returns</a>
            <a href="care.html#faq">FAQ & Washing Care</a>
            <a href="mailto:info@sumuofficialbd.com">Email Studio</a>
          </div>
        </div>
      `;
    }

    if (!document.getElementById("sumuBackdrop")) {
      const backdrop = document.createElement("div");
      backdrop.id = "sumuBackdrop";
      backdrop.className = "backdrop";
      document.body.appendChild(backdrop);

      const menuDrawer = document.createElement("aside");
      menuDrawer.id = "menuDrawer";
      menuDrawer.className = "drawer left";
      menuDrawer.setAttribute("aria-label", "Navigation menu");
      menuDrawer.innerHTML = `
        <div class="drawer-head">
          <span class="caps-ui">Menu</span>
          <button class="icon-btn glass-btn" id="closeMenuDrawer" type="button" aria-label="Close menu">✕</button>
        </div>
        <div class="drawer-body" id="menuDrawerBody"></div>
        <div class="drawer-foot">
          <div class="menu-promo-box">
            <strong>SUMU10</strong> for 10% off · Free nationwide delivery over <strong>৳3,000</strong> · <strong>info@sumuofficialbd.com</strong>
          </div>
        </div>
      `;
      document.body.appendChild(menuDrawer);

      const bagDrawer = document.createElement("aside");
      bagDrawer.id = "bagDrawer";
      bagDrawer.className = "drawer";
      bagDrawer.setAttribute("aria-label", "Shopping bag");
      bagDrawer.innerHTML = `
        <div class="drawer-head">
          <span class="caps-ui">Your Bag (<span id="drawerBagQty">0</span>)</span>
          <button class="icon-btn glass-btn" id="closeBagDrawer" type="button" aria-label="Close bag">✕</button>
        </div>
        <div class="drawer-body" id="drawerBagBody"></div>
        <div class="drawer-foot" id="drawerBagFoot"></div>
      `;
      document.body.appendChild(bagDrawer);

      function closeAllDrawers() {
        backdrop.classList.remove("open");
        menuDrawer.classList.remove("open");
        bagDrawer.classList.remove("open");
      }

      backdrop.addEventListener("click", closeAllDrawers);
      document.getElementById("closeMenuDrawer").addEventListener("click", closeAllDrawers);
      document.getElementById("closeBagDrawer").addEventListener("click", closeAllDrawers);

      window.SUMU.openMenu = () => {
        document.getElementById("menuDrawerBody").innerHTML = buildMenuHTML();
        closeAllDrawers();
        backdrop.classList.add("open");
        menuDrawer.classList.add("open");
      };
      window.SUMU.openBagDrawer = () => {
        renderBagDrawer();
        closeAllDrawers();
        backdrop.classList.add("open");
        bagDrawer.classList.add("open");
      };
    }

    document.querySelectorAll("[data-open-menu]").forEach((el) => {
      el.addEventListener("click", (e) => { e.preventDefault(); window.SUMU.openMenu(); });
    });

    document.querySelectorAll("[data-transition]").forEach((el) => {
      el.addEventListener("click", (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        navigateWithTransition(el.getAttribute("href"));
      });
    });

    const bagBtn = document.getElementById("bagBtn");
    if (bagBtn && !bagBtn.dataset.boundDrawer) {
      bagBtn.dataset.boundDrawer = "1";
      bagBtn.addEventListener("click", () => window.SUMU.openBagDrawer());
    }

    syncBagBadges();
    renderBagDrawer();
    renderGlobalBottomBar();
  }

  function syncBagBadges() {
    const qty = bagTotalQty();
    const countEl = document.getElementById("bagCount");
    const bagBtn = document.getElementById("bagBtn");
    if (countEl) {
      countEl.textContent = String(qty);
      countEl.classList.toggle("show", qty > 0);
    }
    if (bagBtn) bagBtn.setAttribute("aria-label", `Bag, ${qty} ${qty === 1 ? "item" : "items"}`);
  }

  function renderBagDrawer() {
    const qtyEl = document.getElementById("drawerBagQty");
    const bodyEl = document.getElementById("drawerBagBody");
    const footEl = document.getElementById("drawerBagFoot");
    if (!bodyEl) return;

    qtyEl.textContent = String(bagTotalQty());
    if (state.bag.length === 0) {
      bodyEl.innerHTML = `
        <div style="padding:48px 10px;text-align:center">
          <p style="font-size:15px;margin-bottom:8px">Your sumu° bag is empty.</p>
          <p style="font-size:13px;color:var(--muted);margin-bottom:22px">Explore soft organic pieces for ages 1–6.</p>
          <a class="btn-bag" href="shop.html">Shop Collection <span class="arrow">→</span></a>
        </div>
      `;
      footEl.innerHTML = "";
      return;
    }

    const pricing = bagPricing();
    const freeRemaining = Math.max(0, FREE_SHIPPING_AT - pricing.subtotal);

    bodyEl.innerHTML = `
      <div style="background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:10px 14px;margin-bottom:14px;font-size:12px">
        ${freeRemaining === 0 ? "✓ Free nationwide delivery unlocked!" : `Add ${formatBDT(freeRemaining)} more for free nationwide delivery.`}
      </div>
      ${state.bag.map((line, idx) => {
        const prod = getProduct(line.productId);
        return `
          <div class="bag-line">
            <a class="bag-thumb" href="product.html?id=${prod.id}&col=${line.row}"><div class="sprite" style="background-position:${cropPos(prod.col, line.row)}"></div></a>
            <div>
              <a href="product.html?id=${prod.id}&col=${line.row}" style="font-size:14px;font-weight:500">${itemTitle(prod, line.row)}</a>
              <p style="font-size:12px;color:var(--muted);margin:3px 0 8px">Size ${line.size} · ${formatBDT(line.price)}</p>
              <div class="qty-ctrl">
                <button type="button" data-qdec="${idx}">−</button><span>${line.qty}</span><button type="button" data-qinc="${idx}">+</button>
              </div>
            </div>
            <div style="text-align:right">
              <div style="font-size:14px;font-weight:500">${formatBDT(line.price * line.qty)}</div>
              <button type="button" data-qrem="${idx}" style="font-size:11px;color:var(--muted);margin-top:8px;text-decoration:underline">Remove</button>
            </div>
          </div>
        `;
      }).join("")}
    `;

    bodyEl.querySelectorAll("[data-qdec]").forEach((b) => b.addEventListener("click", () => updateBagQty(+b.dataset.qdec, -1)));
    bodyEl.querySelectorAll("[data-qinc]").forEach((b) => b.addEventListener("click", () => updateBagQty(+b.dataset.qinc, 1)));
    bodyEl.querySelectorAll("[data-qrem]").forEach((b) => b.addEventListener("click", () => removeBagItem(+b.dataset.qrem)));

    footEl.innerHTML = `
      <div class="summary-line"><span>Subtotal</span><span>${formatBDT(pricing.subtotal)}</span></div>
      ${pricing.discount > 0 ? `<div class="summary-line"><span>Promo (SUMU10)</span><span>−${formatBDT(pricing.discount)}</span></div>` : ""}
      <div class="summary-line total"><span>Estimated Total</span><span>${formatBDT(pricing.total)}</span></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px">
        <a class="btn-outline" href="bag.html">View Bag</a>
        <a class="btn-bag" href="checkout.html">Checkout <span class="arrow">→</span></a>
      </div>
    `;
  }

  window.addEventListener("sumu:update", () => {
    syncBagBadges();
    renderBagDrawer();
    renderGlobalBottomBar();
  });

  document.addEventListener("DOMContentLoaded", mountChrome);

  return {
    COLOURS, SIZES, PRODUCTS, TRACK_STEPS, DELIVERY_ZONES, FREE_SHIPPING_AT,
    get state() { return state; },
    saveState, formatBDT, cropPos, getProduct, itemTitle, bagTotalQty, bagPricing,
    addToBag, updateBagQty, removeBagItem, toggleWishlist, isWishlisted,
    registerUser, loginUser, logoutUser, placeOrder, copyText, showToast,
    syncBagBadges, wipeSprite, flyToBag, upgradeSelects, navigateWithTransition
  };
})();

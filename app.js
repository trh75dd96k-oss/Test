// Roof Component Pricing Tool — Apple-style product configurator
// All prices are illustrative placeholders (USD) — swap in real supplier/labor rates.

const MATERIALS = [
  { id: "shingle-3tab", name: "3-Tab Asphalt Shingles", color: "#9aa0a6", pricePerSquare: 90 },
  { id: "shingle-arch", name: "Architectural Shingles", color: "#4b4f58", pricePerSquare: 130 },
  { id: "metal-standing-seam", name: "Metal — Standing Seam", color: "#8a97a3", pricePerSquare: 350 },
  { id: "wood-shake", name: "Wood Shake Shingles", color: "#8a6a47", pricePerSquare: 400 },
  { id: "clay-tile", name: "Clay Tile", color: "#c1602f", pricePerSquare: 850 },
  { id: "slate-tile", name: "Natural Slate Tile", color: "#39434f", pricePerSquare: 1200 },
];

const UNDERLAYMENT = [
  { id: "felt-15lb", name: "Felt Paper", desc: "15 lb standard felt. Lowest cost.", pricePerSquare: 15 },
  { id: "synthetic", name: "Synthetic", desc: "Tear-resistant, better water holdout.", pricePerSquare: 35 },
  { id: "ice-water-full", name: "Ice & Water Shield", desc: "Full-coverage self-adhered membrane.", pricePerSquare: 90 },
];

const ADDONS = [
  { id: "ridge-vent", name: "Ridge Vent", desc: "Continuous attic ventilation along the ridge.", unit: "linear ft", unitPrice: 8, defaultQty: 40 },
  { id: "drip-edge", name: "Drip Edge", desc: "Metal edging along eaves and rakes.", unit: "linear ft", unitPrice: 3, defaultQty: 180 },
  { id: "step-flashing", name: "Step / Wall Flashing", desc: "Where the roof meets vertical walls.", unit: "linear ft", unitPrice: 12, defaultQty: 0 },
  { id: "chimney-flashing", name: "Chimney Flashing Kit", desc: "Sealed flashing around the chimney.", unit: "unit", unitPrice: 350, defaultQty: 0 },
  { id: "pipe-boot", name: "Pipe / Vent Boot", desc: "Seals plumbing vent penetrations.", unit: "unit", unitPrice: 45, defaultQty: 3 },
  { id: "skylight", name: "Skylight, installed", desc: "Standard fixed skylight, incl. flashing.", unit: "unit", unitPrice: 950, defaultQty: 0 },
  { id: "gutter", name: "Gutters, aluminum", desc: "5\" seamless gutter, installed.", unit: "linear ft", unitPrice: 9, defaultQty: 0 },
  { id: "downspout", name: "Downspouts", desc: "Includes elbows and straps.", unit: "unit", unitPrice: 75, defaultQty: 0 },
  { id: "soffit-fascia", name: "Soffit & Fascia Wrap", desc: "Aluminum-wrapped trim.", unit: "linear ft", unitPrice: 11, defaultQty: 0 },
  { id: "attic-insulation", name: "Attic Insulation Top-up", desc: "Blown-in, R-30 target.", unit: "sq ft", unitPrice: 1.75, defaultQty: 0 },
];

const SERVICES = [
  { id: "tear-off", name: "Tear-off & Disposal", desc: "Remove existing roofing, haul away debris.", unit: "square", unitPrice: 55, tiedToSquares: true },
  { id: "decking-repair", name: "Decking / Sheathing Repair", desc: "Replace damaged plywood sections.", unit: "sheet (4x8)", unitPrice: 85, defaultQty: 0 },
  { id: "permit", name: "Permit Fee", desc: "Local building permit.", unit: "flat", unitPrice: 250, defaultQty: 1, maxQty: 1 },
  { id: "dumpster", name: "Dumpster Rental", desc: "Roll-off container, 1–2 weeks.", unit: "flat", unitPrice: 450, defaultQty: 1, maxQty: 1 },
  { id: "labor-install", name: "Installation Labor", desc: "Crew labor for the new roof install.", unit: "square", unitPrice: 120, tiedToSquares: true },
];

const state = {
  material: "shingle-arch",
  roofArea: 2000,
  wasteFactor: 10,
  underlayment: "synthetic",
  addonQty: {},
  addonEnabled: {},
  serviceQty: {},
  serviceEnabled: {},
  payMode: "full",
};

function initDefaults() {
  ADDONS.forEach((a) => {
    state.addonQty[a.id] = a.defaultQty;
    state.addonEnabled[a.id] = a.defaultQty > 0;
  });
  SERVICES.forEach((s) => {
    state.serviceQty[s.id] = s.tiedToSquares ? null : s.defaultQty;
    state.serviceEnabled[s.id] = s.tiedToSquares ? false : s.defaultQty > 0;
  });
}

function squares() {
  const area = Math.max(0, Number(state.roofArea) || 0);
  const waste = Math.max(0, Number(state.wasteFactor) || 0);
  return (area * (1 + waste / 100)) / 100;
}

function money(n) {
  return n.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

/* ---------- Hero: material swatches + illustration ---------- */
function buildSwatches() {
  const row = document.getElementById("materialSwatches");
  row.innerHTML = "";
  MATERIALS.forEach((m) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "swatch" + (m.id === state.material ? " selected" : "");
    btn.style.setProperty("--swatch-color", m.color);
    btn.setAttribute("aria-label", m.name);
    btn.title = `${m.name} — ${money(m.pricePerSquare)}/sq`;
    btn.addEventListener("click", () => {
      state.material = m.id;
      updateMaterialDisplay();
      updateDerived();
    });
    row.appendChild(btn);
  });
}

function updateMaterialDisplay() {
  const m = MATERIALS.find((x) => x.id === state.material);
  document.getElementById("materialName").textContent = m.name;
  document.getElementById("materialPrice").textContent = `${money(m.pricePerSquare)} per square`;
  document.getElementById("houseSvg").style.setProperty("--roof-color", m.color);
  document.querySelector(".roof-fill").setAttribute("fill", m.color);
  document.querySelectorAll(".swatch").forEach((el, i) => {
    el.classList.toggle("selected", MATERIALS[i].id === state.material);
  });
}

/* ---------- Underlayment tiers ---------- */
function buildUnderlaymentTiers() {
  const grid = document.getElementById("underlaymentTiers");
  grid.innerHTML = "";
  UNDERLAYMENT.forEach((t) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "tier-card" + (t.id === state.underlayment ? " selected" : "");
    card.innerHTML = `
      <div class="check-badge"><svg width="12" height="12" viewBox="0 0 24 24" fill="none"><path d="M4 12L10 18L20 6" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
      <div class="tier-name">${t.name}</div>
      <div class="tier-desc">${t.desc}</div>
      <div class="tier-price">${money(t.pricePerSquare)} <span>/ square</span></div>
    `;
    card.addEventListener("click", () => {
      state.underlayment = t.id;
      buildUnderlaymentTiers();
      updateDerived();
    });
    grid.appendChild(card);
  });
}

/* ---------- Accessory-style grids (add-ons / services) ---------- */
function buildAccessoryGrid(containerId, items, qtyMap, enabledMap, rebuildFn) {
  const grid = document.getElementById(containerId);
  grid.innerHTML = "";
  items.forEach((item) => {
    const tied = !!item.tiedToSquares;
    const enabled = enabledMap[item.id];
    const card = document.createElement("div");
    card.className = "acc-card" + (enabled ? " selected" : "");

    const qtyHtml = tied
      ? `<span class="acc-auto">Scales with roof size</span>`
      : `<span>Qty</span><div class="acc-qty-controls">
           <button type="button" data-action="dec" aria-label="Decrease quantity">−</button>
           <input type="number" min="0" step="1" value="${qtyMap[item.id]}" data-role="qty" ${item.maxQty ? `max="${item.maxQty}"` : ""} />
           <button type="button" data-action="inc" aria-label="Increase quantity">+</button>
         </div>`;

    card.innerHTML = `
      <div class="acc-top" data-role="toggle">
        <div>
          <div class="acc-name">${item.name}</div>
          <div class="acc-desc">${item.desc}</div>
        </div>
        <div class="acc-checkbox">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none"><path d="M4 12L10 18L20 6" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </div>
      </div>
      <div class="acc-price">${money(item.unitPrice)} / ${item.unit}</div>
      <div class="acc-qty">${qtyHtml}</div>
    `;

    card.querySelector('[data-role="toggle"]').addEventListener("click", () => {
      enabledMap[item.id] = !enabledMap[item.id];
      rebuildFn();
      updateDerived();
    });

    if (!tied) {
      const qtyInput = card.querySelector('[data-role="qty"]');
      qtyInput.addEventListener("click", (e) => e.stopPropagation());
      qtyInput.addEventListener("input", (e) => {
        let v = Math.max(0, Number(e.target.value) || 0);
        if (item.maxQty) v = Math.min(v, item.maxQty);
        qtyMap[item.id] = v;
        updateDerived();
      });
      card.querySelector('[data-action="inc"]').addEventListener("click", (e) => {
        e.stopPropagation();
        let v = (qtyMap[item.id] || 0) + 1;
        if (item.maxQty) v = Math.min(v, item.maxQty);
        qtyMap[item.id] = v;
        if (v > 0) enabledMap[item.id] = true;
        rebuildFn();
        updateDerived();
      });
      card.querySelector('[data-action="dec"]').addEventListener("click", (e) => {
        e.stopPropagation();
        const v = Math.max(0, (qtyMap[item.id] || 0) - 1);
        qtyMap[item.id] = v;
        rebuildFn();
        updateDerived();
      });
    }

    grid.appendChild(card);
  });
}

function rebuildAddons() {
  buildAccessoryGrid("addonCards", ADDONS, state.addonQty, state.addonEnabled, rebuildAddons);
}
function rebuildServices() {
  buildAccessoryGrid("serviceCards", SERVICES, state.serviceQty, state.serviceEnabled, rebuildServices);
}

/* ---------- Payment ---------- */
function buildPayGrid() {
  const lines = computeLineItems();
  const total = lines.reduce((s, l) => s + l.amount, 0);
  const monthly = total / 24;

  const grid = document.getElementById("payGrid");
  grid.innerHTML = `
    <button type="button" class="pay-card ${state.payMode === "full" ? "selected" : ""}" data-mode="full">
      <div class="pay-title">Pay in full</div>
      <div class="pay-figure">${money(total)}</div>
      <div class="pay-note">One-time payment</div>
    </button>
    <button type="button" class="pay-card ${state.payMode === "monthly" ? "selected" : ""}" data-mode="monthly">
      <div class="pay-title">Pay monthly</div>
      <div class="pay-figure">${money(monthly)}<small>/mo</small></div>
      <div class="pay-note">Estimated over 24 months</div>
    </button>
  `;
  grid.querySelectorAll(".pay-card").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.payMode = btn.dataset.mode;
      buildPayGrid();
      updateDerived();
    });
  });
}

/* ---------- Totals ---------- */
function computeLineItems() {
  const lines = [];
  const sq = squares();

  const m = MATERIALS.find((x) => x.id === state.material);
  lines.push({
    name: m.name,
    qtyLabel: `${sq.toFixed(1)} sq × ${money(m.pricePerSquare)}`,
    amount: sq * m.pricePerSquare,
  });

  const under = UNDERLAYMENT.find((x) => x.id === state.underlayment);
  lines.push({
    name: under.name,
    qtyLabel: `${sq.toFixed(1)} sq × ${money(under.pricePerSquare)}`,
    amount: sq * under.pricePerSquare,
  });

  ADDONS.forEach((a) => {
    if (!state.addonEnabled[a.id]) return;
    const qty = state.addonQty[a.id] || 0;
    if (qty <= 0) return;
    lines.push({ name: a.name, qtyLabel: `${qty} ${a.unit} × ${money(a.unitPrice)}`, amount: qty * a.unitPrice });
  });

  SERVICES.forEach((s) => {
    if (!state.serviceEnabled[s.id]) return;
    const qty = s.tiedToSquares ? sq : state.serviceQty[s.id] || 0;
    if (qty <= 0) return;
    lines.push({
      name: s.name,
      qtyLabel: s.tiedToSquares ? `${qty.toFixed(1)} sq × ${money(s.unitPrice)}` : `${qty} ${s.unit} × ${money(s.unitPrice)}`,
      amount: qty * s.unitPrice,
    });
  });

  return lines;
}

function updateDerived() {
  document.getElementById("squaresReadout").textContent = `${squares().toFixed(1)} squares`;

  const lines = computeLineItems();
  const total = lines.reduce((s, l) => s + l.amount, 0);
  const monthly = total / 24;

  const reviewEl = document.getElementById("reviewLines");
  reviewEl.innerHTML = lines.length
    ? lines.map((l) => `
        <div class="review-line">
          <span class="rl-name">${l.name}<span class="rl-qty">${l.qtyLabel}</span></span>
          <span class="rl-amt">${money(l.amount)}</span>
        </div>`).join("")
    : `<div class="review-empty">Select components above to see them here.</div>`;

  document.getElementById("reviewTotal").textContent = money(total);
  document.getElementById("reviewMonthly").textContent =
    state.payMode === "monthly" ? `or ${money(monthly)}/mo for 24 months` : "Paying in full";

  const m = MATERIALS.find((x) => x.id === state.material);
  const under = UNDERLAYMENT.find((x) => x.id === state.underlayment);
  const extras = Object.values(state.addonEnabled).filter(Boolean).length + Object.values(state.serviceEnabled).filter(Boolean).length;

  document.getElementById("buySummaryTitle").textContent = m.name;
  document.getElementById("buySummarySub").textContent = `${squares().toFixed(1)} sq · ${under.name}${extras ? ` · ${extras} extra${extras === 1 ? "" : "s"}` : ""}`;
  document.getElementById("buyTotal").textContent = money(total);
  document.getElementById("buyMonthly").textContent = state.payMode === "monthly" ? `${money(monthly)}/mo` : "Paying in full";

  buildPayGrid();
}

/* ---------- Buy bar visibility ---------- */
function attachBuyBarObserver() {
  const bar = document.getElementById("buyBar");
  const hero = document.getElementById("hero");
  const observer = new IntersectionObserver(
    ([entry]) => bar.classList.toggle("visible", !entry.isIntersecting),
    { rootMargin: "-40% 0px 0px 0px" }
  );
  observer.observe(hero);
  document.getElementById("buyBtn").addEventListener("click", () => {
    document.getElementById("review-section").scrollIntoView({ behavior: "smooth", block: "start" });
  });
}

function resetAll() {
  state.material = "shingle-arch";
  state.roofArea = 2000;
  state.wasteFactor = 10;
  state.underlayment = "synthetic";
  state.payMode = "full";
  initDefaults();
  document.getElementById("roofArea").value = state.roofArea;
  document.getElementById("wasteFactor").value = state.wasteFactor;
  buildSwatches();
  updateMaterialDisplay();
  buildUnderlaymentTiers();
  rebuildAddons();
  rebuildServices();
  updateDerived();
  document.getElementById("hero").scrollIntoView({ behavior: "smooth", block: "start" });
}

function attachControls() {
  document.getElementById("roofArea").addEventListener("input", (e) => {
    state.roofArea = Math.max(0, Number(e.target.value) || 0);
    updateDerived();
  });
  document.getElementById("wasteFactor").addEventListener("input", (e) => {
    state.wasteFactor = Math.max(0, Number(e.target.value) || 0);
    updateDerived();
  });
  document.getElementById("restartBtn").addEventListener("click", resetAll);
}

initDefaults();
buildSwatches();
updateMaterialDisplay();
buildUnderlaymentTiers();
rebuildAddons();
rebuildServices();
updateDerived();
attachControls();
attachBuyBarObserver();

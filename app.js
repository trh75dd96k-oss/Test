// Roof Component Pricing Tool
// All prices are illustrative placeholders (USD) — swap in real supplier/labor rates.

const ROOFING_MATERIALS = [
  { id: "shingle-3tab", name: "3-Tab Asphalt Shingles", desc: "Budget-friendly, flat profile", pricePerSquare: 90 },
  { id: "shingle-arch", name: "Architectural Shingles", desc: "Dimensional, most popular choice", pricePerSquare: 130 },
  { id: "metal-standing-seam", name: "Metal — Standing Seam", desc: "Durable, energy efficient", pricePerSquare: 350 },
  { id: "wood-shake", name: "Wood Shake Shingles", desc: "Natural look, higher upkeep", pricePerSquare: 400 },
  { id: "clay-tile", name: "Clay Tile", desc: "Long-lasting, heavier structure", pricePerSquare: 850 },
  { id: "slate-tile", name: "Natural Slate Tile", desc: "Premium, 75+ year lifespan", pricePerSquare: 1200 },
];

const UNDERLAYMENT = [
  { id: "felt-15lb", name: "Felt Paper (15 lb)", desc: "Standard, lowest cost", pricePerSquare: 15 },
  { id: "synthetic", name: "Synthetic Underlayment", desc: "Tear-resistant, better water holdout", pricePerSquare: 35 },
  { id: "ice-water-full", name: "Ice & Water Shield (full coverage)", desc: "Self-adhered membrane, cold-climate", pricePerSquare: 90 },
];

// Add-on components: unitPrice with unit label + qty tied ("area") to roof squares, or fixed default qty.
const ADDONS = [
  { id: "ridge-vent", name: "Ridge Vent", desc: "Continuous attic ventilation along the ridge", unit: "linear ft", unitPrice: 8, defaultQty: 40 },
  { id: "drip-edge", name: "Drip Edge", desc: "Metal edging along eaves and rakes", unit: "linear ft", unitPrice: 3, defaultQty: 180 },
  { id: "step-flashing", name: "Step / Wall Flashing", desc: "Where roof meets vertical walls", unit: "linear ft", unitPrice: 12, defaultQty: 0 },
  { id: "chimney-flashing", name: "Chimney Flashing Kit", desc: "Sealed flashing around chimney", unit: "unit", unitPrice: 350, defaultQty: 0 },
  { id: "pipe-boot", name: "Pipe / Vent Boot", desc: "Seals plumbing vent penetrations", unit: "unit", unitPrice: 45, defaultQty: 3 },
  { id: "skylight", name: "Skylight (installed)", desc: "Standard fixed skylight, incl. flashing", unit: "unit", unitPrice: 950, defaultQty: 0 },
  { id: "gutter", name: "Gutters (aluminum)", desc: "5\" seamless gutter, installed", unit: "linear ft", unitPrice: 9, defaultQty: 0 },
  { id: "downspout", name: "Downspouts", desc: "Includes elbows and straps", unit: "unit", unitPrice: 75, defaultQty: 0 },
  { id: "soffit-fascia", name: "Soffit & Fascia Wrap", desc: "Aluminum-wrapped trim", unit: "linear ft", unitPrice: 11, defaultQty: 0 },
  { id: "attic-insulation", name: "Attic Insulation Top-up", desc: "Blown-in, R-30 target", unit: "sq ft", unitPrice: 1.75, defaultQty: 0 },
];

const SERVICES = [
  { id: "tear-off", name: "Tear-off & Disposal", desc: "Remove existing roofing, haul away debris", unit: "square", unitPrice: 55, tiedToSquares: true },
  { id: "decking-repair", name: "Decking / Sheathing Repair", desc: "Replace damaged plywood sections", unit: "sheet (4x8)", unitPrice: 85, defaultQty: 0 },
  { id: "permit", name: "Permit Fee", desc: "Local building permit", unit: "flat", unitPrice: 250, defaultQty: 1, maxQty: 1 },
  { id: "dumpster", name: "Dumpster Rental", desc: "Roll-off container, 1–2 weeks", unit: "flat", unitPrice: 450, defaultQty: 1, maxQty: 1 },
  { id: "labor-install", name: "Installation Labor", desc: "Crew labor for new roof install", unit: "square", unitPrice: 120, tiedToSquares: true },
];

const state = {
  roofArea: 2000,
  wasteFactor: 10,
  roofing: "shingle-arch",
  underlayment: "synthetic",
  addonQty: {},
  addonEnabled: {},
  serviceQty: {},
  serviceEnabled: {},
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

function renderChoiceGroup(containerId, items, selectedId, groupName, onSelect) {
  const el = document.getElementById(containerId);
  el.innerHTML = "";
  items.forEach((item) => {
    const wrap = document.createElement("label");
    wrap.className = "option" + (item.id === selectedId ? " selected" : "");
    wrap.innerHTML = `
      <input type="radio" name="${groupName}" value="${item.id}" ${item.id === selectedId ? "checked" : ""} />
      <div class="option-body">
        <div class="option-name">${item.name}</div>
        <div class="option-desc">${item.desc}</div>
      </div>
      <div class="price-tag">${money(item.pricePerSquare)}/sq</div>
    `;
    wrap.querySelector("input").addEventListener("change", () => {
      onSelect(item.id);
      render();
    });
    el.appendChild(wrap);
  });
}

function renderQtyGroup(containerId, items, qtyMap, enabledMap) {
  const el = document.getElementById(containerId);
  el.innerHTML = "";
  items.forEach((item) => {
    const tied = !!item.tiedToSquares;
    const enabled = enabledMap[item.id];
    const wrap = document.createElement("div");
    wrap.className = "option" + (enabled ? " selected" : "");

    const qtyControlHtml = tied
      ? `<div class="qty-control"><span class="qty-unit">Auto</span></div>`
      : `<div class="qty-control">
           <button type="button" data-action="dec" aria-label="Decrease quantity">−</button>
           <input type="number" min="0" step="1" value="${qtyMap[item.id]}" data-role="qty" ${item.maxQty ? `max="${item.maxQty}"` : ""} />
           <button type="button" data-action="inc" aria-label="Increase quantity">+</button>
         </div>`;

    wrap.innerHTML = `
      <input type="checkbox" data-role="enable" ${enabled ? "checked" : ""} />
      <label class="option-body">
        <div class="option-name">${item.name}</div>
        <div class="option-desc">${item.desc}${tied ? ' <span class="check">— quantity follows roof squares</span>' : ""}</div>
      </label>
      ${qtyControlHtml}
      <div class="price-tag">${money(item.unitPrice)}/${item.unit}</div>
    `;

    wrap.querySelector('[data-role="enable"]').addEventListener("change", (e) => {
      enabledMap[item.id] = e.target.checked;
      render();
    });

    if (!tied) {
      const qtyInput = wrap.querySelector('[data-role="qty"]');
      qtyInput.addEventListener("input", (e) => {
        let v = Math.max(0, Number(e.target.value) || 0);
        if (item.maxQty) v = Math.min(v, item.maxQty);
        qtyMap[item.id] = v;
        render();
      });
      wrap.querySelector('[data-action="inc"]').addEventListener("click", () => {
        let v = (qtyMap[item.id] || 0) + 1;
        if (item.maxQty) v = Math.min(v, item.maxQty);
        qtyMap[item.id] = v;
        if (v > 0) enabledMap[item.id] = true;
        render();
      });
      wrap.querySelector('[data-action="dec"]').addEventListener("click", () => {
        const v = Math.max(0, (qtyMap[item.id] || 0) - 1);
        qtyMap[item.id] = v;
        render();
      });
    }

    el.appendChild(wrap);
  });
}

function computeLineItems() {
  const lines = [];
  const sq = squares();

  const roofing = ROOFING_MATERIALS.find((m) => m.id === state.roofing);
  if (roofing) {
    lines.push({
      category: "roofing",
      name: roofing.name,
      qtyLabel: `${sq.toFixed(1)} sq × ${money(roofing.pricePerSquare)}`,
      amount: sq * roofing.pricePerSquare,
    });
  }

  const under = UNDERLAYMENT.find((m) => m.id === state.underlayment);
  if (under) {
    lines.push({
      category: "trim",
      name: under.name,
      qtyLabel: `${sq.toFixed(1)} sq × ${money(under.pricePerSquare)}`,
      amount: sq * under.pricePerSquare,
    });
  }

  ADDONS.forEach((a) => {
    if (!state.addonEnabled[a.id]) return;
    const qty = state.addonQty[a.id] || 0;
    if (qty <= 0) return;
    lines.push({
      category: "addons",
      name: a.name,
      qtyLabel: `${qty} ${a.unit} × ${money(a.unitPrice)}`,
      amount: qty * a.unitPrice,
    });
  });

  SERVICES.forEach((s) => {
    if (!state.serviceEnabled[s.id]) return;
    const qty = s.tiedToSquares ? sq : state.serviceQty[s.id] || 0;
    if (qty <= 0) return;
    lines.push({
      category: "services",
      name: s.name,
      qtyLabel: s.tiedToSquares
        ? `${qty.toFixed(1)} sq × ${money(s.unitPrice)}`
        : `${qty} ${s.unit} × ${money(s.unitPrice)}`,
      amount: qty * s.unitPrice,
    });
  });

  return lines;
}

function renderSummary() {
  const lines = computeLineItems();
  const el = document.getElementById("summaryLines");
  el.innerHTML = "";
  if (lines.length === 0) {
    el.innerHTML = `<div class="summary-empty">Select components to see them here.</div>`;
  } else {
    lines.forEach((line) => {
      const row = document.createElement("div");
      row.className = "summary-line";
      row.innerHTML = `
        <span class="dot dot-${line.category}"></span>
        <span class="line-body">
          <span class="name">${line.name}</span>
          <span class="qty">${line.qtyLabel}</span>
        </span>
        <span class="amount">${money(line.amount)}</span>
      `;
      el.appendChild(row);
    });
  }
  const total = lines.reduce((sum, l) => sum + l.amount, 0);
  document.getElementById("summaryTotal").textContent = money(total);
}

function render() {
  document.getElementById("squaresReadout").textContent = squares().toFixed(1);

  renderChoiceGroup("roofingOptions", ROOFING_MATERIALS, state.roofing, "roofing", (id) => (state.roofing = id));
  renderChoiceGroup("underlaymentOptions", UNDERLAYMENT, state.underlayment, "underlayment", (id) => (state.underlayment = id));
  renderQtyGroup("addonOptions", ADDONS, state.addonQty, state.addonEnabled);
  renderQtyGroup("serviceOptions", SERVICES, state.serviceQty, state.serviceEnabled);

  renderSummary();
}

function attachTopFields() {
  const areaInput = document.getElementById("roofArea");
  const wasteInput = document.getElementById("wasteFactor");
  areaInput.addEventListener("input", (e) => {
    state.roofArea = Math.max(0, Number(e.target.value) || 0);
    render();
  });
  wasteInput.addEventListener("input", (e) => {
    state.wasteFactor = Math.max(0, Number(e.target.value) || 0);
    render();
  });

  document.getElementById("resetBtn").addEventListener("click", () => {
    state.roofArea = 2000;
    state.wasteFactor = 10;
    state.roofing = "shingle-arch";
    state.underlayment = "synthetic";
    initDefaults();
    areaInput.value = state.roofArea;
    wasteInput.value = state.wasteFactor;
    render();
  });
}

initDefaults();
attachTopFields();
render();

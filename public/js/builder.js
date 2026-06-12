import {
  renderHeader, renderFooter, getJSON, money, addToCart, toast, minPickupDate,
} from './api.js';

renderHeader('builder');
renderFooter();

const state = {
  occasion: '',
  size: null,
  flavor: null,
  frosting: null,
  decorations: [],
  message: '',
  customDetails: '',
  referenceImage: '',
  quantity: 1,
};

let cfg = null;

const el = (sel) => document.querySelector(sel);

function optionHTML(item, selected, showPrice) {
  const price = showPrice && item.price > 0 ? `<span class="price-tag">+${money(item.price)}</span>` : '';
  const custom = item.custom ? '<span class="price-tag">(quote)</span>' : '';
  return `<div class="option ${selected ? 'selected' : ''}" data-id="${item.id}">${item.label} ${price}${custom}</div>`;
}

function renderOptions() {
  el('[data-occasions]').innerHTML = cfg.occasions
    .map((o) => `<div class="option ${state.occasion === o ? 'selected' : ''}" data-id="${o}">${o}</div>`)
    .join('');
  el('[data-sizes]').innerHTML = cfg.sizes.map((s) => optionHTML(s, state.size === s.id, false)).join('');
  el('[data-flavors]').innerHTML = cfg.flavors.map((f) => optionHTML(f, state.flavor === f.id, true)).join('');
  el('[data-frostings]').innerHTML = cfg.frostings.map((f) => optionHTML(f, state.frosting === f.id, true)).join('');
  el('[data-decorations]').innerHTML = cfg.decorations
    .map((d) => optionHTML(d, state.decorations.includes(d.id), true))
    .join('');
}

function find(list, id) { return list.find((x) => x.id === id); }

function isCustom() {
  const size = find(cfg.sizes, state.size);
  const flavor = find(cfg.flavors, state.flavor);
  return Boolean((size && size.custom) || (flavor && flavor.custom));
}

function computePrice() {
  const lines = [];
  if (isCustom()) return { lines, total: 0, custom: true };
  const size = find(cfg.sizes, state.size);
  const flavor = find(cfg.flavors, state.flavor);
  const frosting = find(cfg.frostings, state.frosting);
  if (size && flavor) {
    lines.push({ label: `${size.label} ${flavor.label}`, price: size.price + flavor.price });
  }
  if (frosting && frosting.price > 0) lines.push({ label: frosting.label, price: frosting.price });
  for (const id of state.decorations) {
    const d = find(cfg.decorations, id);
    if (d && d.id !== 'none' && d.price > 0) lines.push({ label: d.label, price: d.price });
    else if (d && d.id !== 'none') lines.push({ label: d.label, price: 0 });
  }
  const total = lines.reduce((s, l) => s + l.price, 0);
  return { lines, total, custom: false };
}

function renderSummary() {
  const { lines, total, custom } = computePrice();
  const linesEl = el('[data-summary-lines]');
  const totalEl = el('[data-summary-total]');
  const customNote = el('[data-custom-note]');
  const customStep = el('[data-custom-step]');

  customNote.style.display = custom ? 'block' : 'none';
  customStep.style.display = custom ? 'block' : 'none';

  if (custom) {
    linesEl.innerHTML = '<li class="muted"><span>Custom build \u2014 price on confirmation</span></li>';
    totalEl.textContent = 'Quote';
    return;
  }
  if (lines.length === 0) {
    linesEl.innerHTML = '<li class="muted"><span>Select options to see price</span></li>';
    totalEl.textContent = money(0);
    return;
  }
  const qty = state.quantity > 1 ? ` \u00d7 ${state.quantity}` : '';
  linesEl.innerHTML = lines
    .map((l) => `<li><span>${l.label}</span><span>${money(l.price)}</span></li>`)
    .join('');
  totalEl.textContent = money(total * state.quantity) + (qty ? '' : '');
}

function bindOptionGroup(sel, onPick) {
  el(sel).addEventListener('click', (e) => {
    const opt = e.target.closest('.option');
    if (!opt) return;
    onPick(opt.dataset.id);
    renderOptions();
    renderSummary();
  });
}

function init() {
  // occasions
  bindOptionGroup('[data-occasions]', (id) => { state.occasion = id; });
  bindOptionGroup('[data-sizes]', (id) => { state.size = id; });
  bindOptionGroup('[data-flavors]', (id) => { state.flavor = id; });
  bindOptionGroup('[data-frostings]', (id) => { state.frosting = id; });
  bindOptionGroup('[data-decorations]', (id) => {
    if (id === 'none') {
      state.decorations = ['none'];
    } else {
      state.decorations = state.decorations.filter((d) => d !== 'none');
      if (state.decorations.includes(id)) {
        state.decorations = state.decorations.filter((d) => d !== id);
      } else {
        state.decorations.push(id);
      }
    }
  });

  el('#message').addEventListener('input', (e) => { state.message = e.target.value; });
  el('#customDetails').addEventListener('input', (e) => { state.customDetails = e.target.value; });
  el('#quantity').addEventListener('input', (e) => {
    state.quantity = Math.max(1, parseInt(e.target.value, 10) || 1);
    renderSummary();
  });

  // pickup
  const dateInput = el('#pickupDate');
  dateInput.min = minPickupDate();
  const timeSelect = el('#pickupTime');
  timeSelect.innerHTML = '<option value="">Select a time</option>' +
    cfg.pickupTimes.map((t) => `<option value="${t}">${t}</option>`).join('');

  // image upload
  el('#reference').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const form = new FormData();
    form.append('image', file);
    try {
      const res = await fetch('/api/upload', { method: 'POST', body: form });
      const data = await res.json();
      if (res.ok) {
        state.referenceImage = data.url;
        const preview = el('[data-upload-preview]');
        preview.src = data.url;
        preview.style.display = 'block';
        toast('Reference image uploaded');
      } else {
        toast(data.error || 'Upload failed');
      }
    } catch {
      toast('Upload failed');
    }
  });

  // add to cart
  el('[data-add-cart]').addEventListener('click', () => {
    if (!state.size || !state.flavor || !state.frosting) {
      toast('Please choose a size, flavor and frosting');
      return;
    }
    if (isCustom() && !state.customDetails.trim()) {
      toast('Please add details for your custom cake');
      return;
    }
    const pickupDate = el('#pickupDate').value;
    const pickupTime = el('#pickupTime').value;
    addToCart({
      occasion: state.occasion,
      size: state.size,
      flavor: state.flavor,
      frosting: state.frosting,
      decorations: state.decorations.filter((d) => d !== 'none'),
      message: state.message,
      customDetails: state.customDetails,
      referenceImage: state.referenceImage,
      isCustom: isCustom(),
      quantity: state.quantity,
      pickupDate,
      pickupTime,
    });
    toast('Added to cart');
    setTimeout(() => { window.location.href = '/cart.html'; }, 700);
  });

  renderOptions();
  renderSummary();

  // preselect flavor from query (?flavor=red-velvet)
  const params = new URLSearchParams(location.search);
  const flavorParam = params.get('flavor');
  if (flavorParam && find(cfg.flavors, flavorParam)) {
    state.flavor = flavorParam;
    renderOptions();
    renderSummary();
  }
}

(async () => {
  cfg = await getJSON('/api/config');
  init();
})();

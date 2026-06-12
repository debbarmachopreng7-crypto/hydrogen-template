import {
  renderHeader, renderFooter, getJSON, postJSON, money, getCart, removeFromCart,
  setQuantity, clearCart, itemTitle, itemSubtitle, minPickupDate, toast,
} from './api.js';

renderHeader();
renderFooter();

let priced = null;

const el = (s) => document.querySelector(s);

function emptyState() {
  el('[data-cart-items]').innerHTML = `
    <div class="empty-state">
      <div class="ico">&#128722;</div>
      <h3>Your cart is empty</h3>
      <p>Start by designing a cake or picking one from our menu.</p>
      <a class="btn btn--primary" href="/builder.html">Build Your Cake</a>
    </div>`;
  el('[data-checkout-panel]').style.display = 'none';
}

function thumb(item) {
  if (item.referenceImage) return `<img src="${item.referenceImage}" alt="" />`;
  return '\u{1F370}';
}

async function render() {
  const cart = getCart();
  if (cart.length === 0) { emptyState(); return; }

  // Ask the server to price the cart (authoritative).
  const res = await postJSON('/api/price', { items: cart });
  priced = res.data;

  el('[data-cart-items]').innerHTML = cart.map((item, i) => {
    const p = priced.items[i];
    const priceText = p.isCustom ? 'Quote on confirmation' : money(p.lineTotal);
    const msg = item.message ? `<div class="cart-item__meta">Message: \u201c${item.message}\u201d</div>` : '';
    const occ = item.occasion ? `<div class="cart-item__meta">Occasion: ${item.occasion}</div>` : '';
    const custom = p.isCustom && item.customDetails
      ? `<div class="cart-item__meta">Request: ${item.customDetails}</div>` : '';
    return `
      <div class="cart-item">
        <div class="cart-item__thumb">${thumb(item)}</div>
        <div>
          <strong>${itemTitle(p)}</strong>
          <div class="cart-item__meta">${itemSubtitle(p) || ''}</div>
          ${occ}${msg}${custom}
          <div class="qty">
            <button data-dec="${i}">\u2212</button>
            <span>${item.quantity || 1}</span>
            <button data-inc="${i}">+</button>
            <button class="btn btn--sm btn--ghost" data-remove="${i}" style="margin-left:.5rem">Remove</button>
          </div>
        </div>
        <div class="cart-item__price">${priceText}</div>
      </div>`;
  }).join('');

  // order summary
  el('[data-checkout-panel]').style.display = 'block';
  el('[data-order-lines]').innerHTML = priced.items.map((p, i) => {
    const label = `${cart[i].quantity || 1} \u00d7 ${itemTitle(p)}`;
    const val = p.isCustom ? 'Quote' : money(p.lineTotal);
    return `<li><span>${label}</span><span>${val}</span></li>`;
  }).join('');
  el('[data-order-total]').textContent = money(priced.total);
  el('[data-order-custom]').style.display = priced.hasCustom ? 'block' : 'none';

  bindItemEvents();
}

function bindItemEvents() {
  document.querySelectorAll('[data-inc]').forEach((b) =>
    b.addEventListener('click', () => { const i = +b.dataset.inc; setQuantity(i, (getCart()[i].quantity || 1) + 1); render(); }));
  document.querySelectorAll('[data-dec]').forEach((b) =>
    b.addEventListener('click', () => { const i = +b.dataset.dec; setQuantity(i, (getCart()[i].quantity || 1) - 1); render(); }));
  document.querySelectorAll('[data-remove]').forEach((b) =>
    b.addEventListener('click', () => { removeFromCart(+b.dataset.remove); render(); }));
}

function initForm() {
  const dateInput = el('#pickupDate');
  dateInput.min = minPickupDate();
  // Prefill pickup from the first cart item that has one.
  const firstWithPickup = getCart().find((i) => i.pickupDate);
  if (firstWithPickup) dateInput.value = firstWithPickup.pickupDate;

  getJSON('/api/config').then((cfg) => {
    const sel = el('#pickupTime');
    sel.innerHTML = '<option value="">Select a time</option>' +
      cfg.pickupTimes.map((t) => `<option value="${t}">${t}</option>`).join('');
    const pre = getCart().find((i) => i.pickupTime);
    if (pre) sel.value = pre.pickupTime;
  });

  el('[data-checkout-form]').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errBox = el('[data-form-errors]');
    errBox.textContent = '';
    const payload = {
      customer: {
        name: el('#name').value.trim(),
        phone: el('#phone').value.trim(),
        email: el('#email').value.trim(),
      },
      pickupDate: el('#pickupDate').value,
      pickupTime: el('#pickupTime').value,
      notes: el('#notes').value.trim(),
      items: getCart(),
    };
    const res = await postJSON('/api/orders', payload);
    if (!res.ok) {
      errBox.textContent = (res.data.errors || [res.data.error || 'Something went wrong']).join(' ');
      return;
    }
    clearCart();
    window.location.href = `/confirmation.html?id=${res.data.id}`;
  });
}

(async () => {
  await render();
  initForm();
})();

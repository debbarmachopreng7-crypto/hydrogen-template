import {
  renderHeader, renderFooter, getJSON, money, itemTitle, itemSubtitle,
} from './api.js';

renderHeader();
renderFooter();

function fmtDate(d) {
  if (!d) return '';
  const date = new Date(d + 'T00:00:00');
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
}

(async () => {
  const id = new URLSearchParams(location.search).get('id');
  const mount = document.querySelector('[data-confirm]');
  if (!id) { mount.innerHTML = '<h1>Order not found</h1>'; return; }

  try {
    const order = await getJSON(`/api/orders/${id}`);
    const itemsHtml = order.items.map((it) => {
      const price = it.isCustom ? 'Quote on confirmation' : money(it.lineTotal);
      return `<div class="order-item"><strong>${it.quantity} \u00d7 ${itemTitle(it)}</strong> \u2014 ${itemSubtitle(it)}<br><span class="cart-item__meta">${price}</span></div>`;
    }).join('');

    mount.innerHTML = `
      <div class="tick">&#10003;</div>
      <h1>Thank you, ${order.customer.name.split(' ')[0]}!</h1>
      <p>Your pickup order is confirmed. We've saved your request and our team will get baking.</p>
      <p><strong>Order reference: ${order.reference}</strong></p>

      <div class="confirm-detail">
        <h3>Pickup Details</h3>
        <p>&#128205; Akri Bakes, Zion Hospital Road, Purana Bazar, Dimapur, Nagaland</p>
        <p>&#128197; ${fmtDate(order.pickupDate)} at ${order.pickupTime}</p>
        <h3 style="margin-top:1rem">Your Order</h3>
        ${itemsHtml}
        <div class="summary__total" style="margin-top:1rem"><span>Total</span><span>${money(order.total)}</span></div>
        ${order.isCustom ? '<p class="hint" style="margin-top:.5rem">This order includes a custom build. We\u2019ll confirm the final price with you.</p>' : ''}
        <p class="hint" style="margin-top:.75rem">Payment: pay at store on pickup, or arrange advance payment by phone.</p>
      </div>

      <p>Questions? Call us at <a href="tel:8259917757">8259917757</a>.</p>
      <a class="btn btn--primary" href="/index.html">Back to Home</a>
      <a class="btn btn--ghost" href="/builder.html">Build Another Cake</a>`;
  } catch {
    mount.innerHTML = '<h1>Order not found</h1><p>Please check your link or contact us.</p>';
  }
})();

import {
  renderHeader, renderFooter, postJSON, money, itemTitle, itemSubtitle,
} from './api.js';

renderHeader();
renderFooter();

const PASS_KEY = 'akri_admin_pass';
const el = (s) => document.querySelector(s);

let allOrders = [];
let activeTab = 'today';

const TABS = [
  { id: 'today', label: "Today's Orders" },
  { id: 'pending', label: 'Pending Orders' },
  { id: 'ready', label: 'Ready For Pickup' },
  { id: 'completed', label: 'Completed Orders' },
  { id: 'custom', label: 'Custom Cake Requests' },
];

function getPass() { return sessionStorage.getItem(PASS_KEY) || ''; }

async function fetchOrders() {
  const res = await fetch('/api/admin/orders', { headers: { 'x-admin-passcode': getPass() } });
  if (res.status === 401) { logout(); return; }
  const data = await res.json();
  allOrders = data.orders || [];
  renderTabs();
  renderOrders();
}

function isToday(iso) {
  const d = new Date(iso);
  const now = new Date();
  return d.toDateString() === now.toDateString();
}

function filterFor(tab) {
  switch (tab) {
    case 'today': return allOrders.filter((o) => isToday(o.createdAt));
    case 'pending': return allOrders.filter((o) => o.status === 'pending');
    case 'ready': return allOrders.filter((o) => o.status === 'ready');
    case 'completed': return allOrders.filter((o) => o.status === 'completed');
    case 'custom': return allOrders.filter((o) => o.isCustom);
    default: return allOrders;
  }
}

function renderTabs() {
  el('[data-tabs]').innerHTML = TABS.map((t) => {
    const count = filterFor(t.id).length;
    return `<button class="admin-tab ${activeTab === t.id ? 'active' : ''}" data-tab="${t.id}">
      ${t.label}<span class="count">${count}</span></button>`;
  }).join('');
  document.querySelectorAll('[data-tab]').forEach((b) =>
    b.addEventListener('click', () => { activeTab = b.dataset.tab; renderTabs(); renderOrders(); }));
}

function fmtDate(d) {
  if (!d) return '';
  return new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}
function fmtCreated(iso) {
  return new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

function statusPill(o) {
  if (o.isCustom) return `<span class="pill pill--custom">Custom</span> `;
  return '';
}

function orderCard(o) {
  const items = o.items.map((it) => {
    const ref = it.referenceImage ? ` <a href="${it.referenceImage}" target="_blank">[reference image]</a>` : '';
    const msg = it.message ? `<br>Message: \u201c${it.message}\u201d` : '';
    const custom = it.isCustom && it.customDetails ? `<br>Request: ${it.customDetails}` : '';
    const price = it.isCustom ? 'Quote' : money(it.lineTotal);
    return `<div class="order-item">
      <strong>${it.quantity} \u00d7 ${itemTitle(it)}</strong> \u2014 ${price}<br>
      <span class="cart-item__meta">${itemSubtitle(it)}${it.occasion ? ' \u2022 ' + it.occasion : ''}</span>${msg}${custom}${ref}
    </div>`;
  }).join('');

  const actions = [];
  if (o.status !== 'pending') actions.push(`<button class="btn btn--sm btn--ghost" data-status="pending" data-id="${o.id}">Mark Pending</button>`);
  if (o.status !== 'ready') actions.push(`<button class="btn btn--sm btn--primary" data-status="ready" data-id="${o.id}">Mark Ready</button>`);
  if (o.status !== 'completed') actions.push(`<button class="btn btn--sm btn--outline" data-status="completed" data-id="${o.id}">Mark Completed</button>`);

  return `
    <div class="order-card">
      <div class="order-card__head">
        <div>
          <strong>${o.reference}</strong> ${statusPill(o)}<span class="pill pill--${o.status}">${o.status}</span><br>
          <span class="cart-item__meta">Placed ${fmtCreated(o.createdAt)}</span>
        </div>
        <div style="text-align:right">
          <strong>${money(o.total)}</strong><br>
          <span class="cart-item__meta">Pickup: ${fmtDate(o.pickupDate)} @ ${o.pickupTime}</span>
        </div>
      </div>
      <div>
        <strong>${o.customer.name}</strong> \u2014 <a href="tel:${o.customer.phone}">${o.customer.phone}</a>
        ${o.customer.email ? ` \u2022 ${o.customer.email}` : ''}
      </div>
      ${o.notes ? `<p class="cart-item__meta">Notes: ${o.notes}</p>` : ''}
      <div style="margin-top:.75rem">${items}</div>
      <div class="order-actions">${actions.join('')}</div>
    </div>`;
}

function renderOrders() {
  const list = filterFor(activeTab);
  const mount = el('[data-orders]');
  if (list.length === 0) {
    mount.innerHTML = '<div class="empty-state"><div class="ico">&#128203;</div><p>No orders here yet.</p></div>';
    return;
  }
  mount.innerHTML = list.map(orderCard).join('');
  document.querySelectorAll('[data-status]').forEach((b) =>
    b.addEventListener('click', async () => {
      const res = await fetch(`/api/admin/orders/${b.dataset.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'x-admin-passcode': getPass() },
        body: JSON.stringify({ status: b.dataset.status }),
      });
      if (res.ok) fetchOrders();
    }));
}

function showDashboard() {
  el('[data-login]').style.display = 'none';
  el('[data-dashboard]').style.display = 'block';
  fetchOrders();
}

function logout() {
  sessionStorage.removeItem(PASS_KEY);
  el('[data-login]').style.display = 'block';
  el('[data-dashboard]').style.display = 'none';
}

async function login() {
  const pass = el('#passcode').value;
  const res = await postJSON('/api/admin/login', { passcode: pass });
  if (res.ok) {
    sessionStorage.setItem(PASS_KEY, pass);
    showDashboard();
  } else {
    el('[data-login-error]').textContent = 'Invalid passcode. Please try again.';
  }
}

el('[data-login-btn]').addEventListener('click', login);
el('#passcode').addEventListener('keydown', (e) => { if (e.key === 'Enter') login(); });
el('[data-refresh]').addEventListener('click', fetchOrders);
el('[data-logout]').addEventListener('click', logout);

if (getPass()) showDashboard();

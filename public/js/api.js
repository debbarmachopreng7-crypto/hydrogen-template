// Shared helpers: API calls, cart (localStorage), header, formatting, toast.

const CART_KEY = 'akri_cart';

export const money = (n) => `\u20b9${Number(n).toLocaleString('en-IN')}`;

export async function getJSON(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return res.json();
}

export async function postJSON(url, body, headers = {}) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

// ----- Cart -----
export function getCart() {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY)) || [];
  } catch {
    return [];
  }
}

export function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateCartBadge();
}

export function addToCart(item) {
  const cart = getCart();
  cart.push(item);
  saveCart(cart);
}

export function removeFromCart(index) {
  const cart = getCart();
  cart.splice(index, 1);
  saveCart(cart);
}

export function setQuantity(index, qty) {
  const cart = getCart();
  if (cart[index]) {
    cart[index].quantity = Math.max(1, qty);
    saveCart(cart);
  }
}

export function clearCart() {
  localStorage.removeItem(CART_KEY);
  updateCartBadge();
}

export function cartCount() {
  return getCart().reduce((sum, i) => sum + (i.quantity || 1), 0);
}

export function updateCartBadge() {
  const badge = document.querySelector('[data-cart-badge]');
  if (!badge) return;
  const count = cartCount();
  badge.textContent = count;
  badge.style.display = count > 0 ? 'grid' : 'none';
}

// ----- Header -----
export function renderHeader(active = '') {
  const mount = document.querySelector('[data-header]');
  if (!mount) return;
  mount.innerHTML = `
    <header class="site-header">
      <div class="container nav">
        <a class="brand" href="/index.html">
          <span class="brand-logo">A</span>
          <span class="brand-name">Akri Bakes</span>
        </a>
        <button class="nav-toggle" aria-label="Menu" data-nav-toggle>&#9776;</button>
        <ul class="nav-links" data-nav-links>
          <li><a href="/index.html#menu" ${active === 'menu' ? 'class="active"' : ''}>MENU</a></li>
          <li><a href="/index.html#cakes" ${active === 'cakes' ? 'class="active"' : ''}>CAKES</a></li>
          <li><a href="/builder.html" ${active === 'builder' ? 'class="active"' : ''}>BUILD YOUR CAKE</a></li>
          <li><a href="/index.html#celebrations" ${active === 'celebrations' ? 'class="active"' : ''}>CELEBRATIONS</a></li>
          <li><a href="/index.html#about" ${active === 'about' ? 'class="active"' : ''}>ABOUT</a></li>
          <li><a href="/index.html#contact" ${active === 'contact' ? 'class="active"' : ''}>CONTACT</a></li>
          <li><a class="nav-cart" href="/cart.html">&#128722;<span class="badge" data-cart-badge>0</span></a></li>
        </ul>
      </div>
    </header>`;
  const toggle = mount.querySelector('[data-nav-toggle]');
  const links = mount.querySelector('[data-nav-links]');
  toggle?.addEventListener('click', () => links.classList.toggle('open'));
  updateCartBadge();
}

export function renderFooter() {
  const mount = document.querySelector('[data-footer]');
  if (!mount) return;
  mount.innerHTML = `
    <footer class="site-footer">
      <div class="container footer-grid">
        <div>
          <h3>Akri Bakes</h3>
          <p>Premium cakes & patisserie for every celebration in Nagaland.</p>
        </div>
        <div>
          <h3>Visit Us</h3>
          <p>Zion Hospital Road, Purana Bazar<br>Dimapur, Nagaland</p>
          <p>Phone: <a href="tel:8259917757">8259917757</a></p>
        </div>
        <div>
          <h3>Store Hours</h3>
          <p>9:00 AM \u2013 7:00 PM</p>
          <p><a href="/admin.html">Staff Login</a></p>
        </div>
      </div>
    </footer>`;
}

export function toast(message) {
  let el = document.querySelector('.toast');
  if (!el) {
    el = document.createElement('div');
    el.className = 'toast';
    document.body.appendChild(el);
  }
  el.textContent = message;
  requestAnimationFrame(() => el.classList.add('show'));
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('show'), 2600);
}

// Build a short human label for a built cake item.
export function itemTitle(item) {
  if (item.isCustom) return 'Custom Cake';
  return `${item.flavorLabel || 'Custom'} Cake`;
}

export function itemSubtitle(item) {
  const parts = [];
  if (item.sizeLabel) parts.push(item.sizeLabel);
  if (item.frostingLabel) parts.push(item.frostingLabel);
  if (item.decorations?.length) parts.push(item.decorations.map((d) => d.label).join(', '));
  return parts.join(' \u2022 ');
}

// Minimum selectable pickup date = tomorrow.
export function minPickupDate() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().split('T')[0];
}

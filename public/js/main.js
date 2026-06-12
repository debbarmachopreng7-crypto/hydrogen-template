import { renderHeader, renderFooter, getJSON, money } from './api.js';

renderHeader();
renderFooter();

const cakeEmojis = ['\u{1F370}', '\u{1F382}', '\u{1F9C1}'];

function cakeCard(item, idx, withButton) {
  const emoji = cakeEmojis[idx % cakeEmojis.length];
  return `
    <div class="card">
      <div class="card__media">${emoji}</div>
      <div class="card__body">
        <h3 class="card__title">${item.name}</h3>
        <p class="card__desc">${item.description}</p>
        <span class="card__price">from ${money(item.from)}</span>
        ${withButton ? `<a class="btn btn--primary btn--sm" href="/builder.html?flavor=${item.id}">Order this cake</a>` : ''}
      </div>
    </div>`;
}

function celebrationCard(c, idx) {
  const icons = ['\u{1F382}', '\u{1F492}', '\u26EA', '\u{1F393}', '\u{1F384}', '\u{1F46A}'];
  return `
    <div class="card">
      <div class="card__media">${icons[idx % icons.length]}</div>
      <div class="card__body">
        <h3 class="card__title">${c.title}</h3>
        <p class="card__desc">${c.blurb}</p>
        <a class="btn btn--ghost btn--sm" href="/builder.html">Plan a cake</a>
      </div>
    </div>`;
}

(async () => {
  try {
    const cfg = await getJSON('/api/config');
    const menuGrid = document.querySelector('[data-menu-grid]');
    const cakesGrid = document.querySelector('[data-cakes-grid]');
    const celGrid = document.querySelector('[data-celebrations-grid]');

    if (menuGrid) menuGrid.innerHTML = cfg.menu.map((m, i) => cakeCard(m, i, false)).join('');
    if (cakesGrid) cakesGrid.innerHTML = cfg.menu.map((m, i) => cakeCard(m, i, true)).join('');
    if (celGrid) celGrid.innerHTML = cfg.celebrations.map(celebrationCard).join('');
  } catch (e) {
    console.error(e);
  }
})();

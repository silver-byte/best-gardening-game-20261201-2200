// The DOM overlay: season HUD and calendar, inventory and orders, tools and bed forecasts.
import { CROPS, SEASON_DAYS, TOOLS, WEATHER } from './config.js';

const cropMarks = { tomato: '#ff796c', sunflower: '#ffd45b', pumpkin: '#ffa25b', berry: '#d6a1ff' };
const weatherMarks = { sunny: '☀', cloudy: '☁', rainy: '☂' };

export function createUI() {
  const root = document.createElement('div');
  root.id = 'ui';
  root.innerHTML = [
    '<div id="hud">',
    '  <span id="hud-coins">Coins 40</span>',
    '  <span id="hud-score">Score 0</span>',
    '  <span id="hud-day">Day 1</span>',
    '  <span id="hud-weather">Sunny</span>',
    '  <span id="hud-growing">Growing 0</span>',
    '</div>',
    '<section id="calendar" aria-labelledby="calendar-title">',
    '  <div id="calendar-title">Season <span title="New orders posted">⚑ Orders</span></div>',
    '  <ol id="calendar-days"></ol>',
    '</section>',
    '<div id="orders"><div id="orders-title">Orders</div></div>',
    '<section id="inventory" aria-labelledby="inventory-title">',
    '  <h2 id="inventory-title">Inventory</h2>',
    '  <table><thead><tr><th scope="col">Crop</th><th scope="col">Seeds</th><th scope="col">Picked</th><th scope="col">Buy</th></tr></thead><tbody>',
    ...Object.entries(CROPS).map(([id, crop]) => `<tr data-crop="${id}"><th scope="row"><i style="--crop:${cropMarks[id]}"></i>${crop.name}</th><td class="seed-count"></td><td class="produce-count"></td><td><button class="buy-seed" aria-label="Buy ${crop.name} seed for ${crop.seedCost} coins">+${crop.seedCost}</button></td></tr>`),
    '  </tbody></table>',
    '</section>',
    '<div id="hint">Plant seeds (1-4), then keep beds watered. Tools: P W F H X</div>',
    '<button type="button" id="daybutton">End Day</button>',
    '<div id="toolbar">',
    '  <button class="seed" data-crop="tomato"><b>1</b>Tomato</button>',
    '  <button class="seed" data-crop="sunflower"><b>2</b>Sunflower</button>',
    '  <button class="seed" data-crop="pumpkin"><b>3</b>Pumpkin</button>',
    '  <button class="seed" data-crop="berry"><b>4</b>Berry Bush</button>',
    '</div>',
    '<div id="tools"></div>',
    '<div id="bed-tooltip" role="tooltip" hidden></div>',
    '<section id="summary" aria-labelledby="summary-title" hidden>',
    '  <div class="summary-eyebrow">Verdant Vale · Season report</div>',
    '  <h2 id="summary-title">Season complete</h2>',
    '  <div class="summary-stats"><div>Final score <strong id="final-score"></strong></div><div>Coins <strong id="final-coins"></strong></div></div>',
    '  <h3>Harvest totals</h3><dl id="final-produce"></dl>',
    '  <button type="button" id="restart">Play Again</button>',
    '</section>',
  ].join('');

  document.body.appendChild(root);
  const coinsEl = root.querySelector('#hud-coins');
  const scoreEl = root.querySelector('#hud-score');
  const dayEl = root.querySelector('#hud-day');
  const weatherEl = root.querySelector('#hud-weather');
  const growingEl = root.querySelector('#hud-growing');
  const inventoryRows = [...root.querySelectorAll('#inventory tbody tr')].map((row) => ({
    id: row.dataset.crop,
    seeds: row.querySelector('.seed-count'),
    produce: row.querySelector('.produce-count'),
    buy: row.querySelector('.buy-seed'),
  }));
  const ordersEl = root.querySelector('#orders');
  const calendarEl = root.querySelector('#calendar-days');
  const summaryEl = root.querySelector('#summary');
  const restartButtonEl = root.querySelector('#restart');
  const tooltipEl = root.querySelector('#bed-tooltip');
  const dayButtonEl = root.querySelector('#daybutton');
  const toolsEl = root.querySelector('#tools');
  const hintEl = root.querySelector('#hint');

  const toolButtons = [];
  for (const tool of TOOLS) {
    const btn = document.createElement('button');
    btn.className = 'tool';
    btn.dataset.tool = tool.id;
    btn.textContent = tool.letter + ' ' + tool.label;
    toolsEl.appendChild(btn);
    toolButtons.push(btn);
  }
  const seedButtons = Array.from(root.querySelectorAll('.seed'));

  function bindTools(input, garden) {
    for (const btn of toolButtons) btn.addEventListener('click', () => input.pickTool(btn.dataset.tool));
    for (const btn of seedButtons) btn.addEventListener('click', () => {
      input.state.selectedCrop = btn.dataset.crop;
      input.pickTool('plant');
    });
    for (const { id, buy } of inventoryRows) buy.addEventListener('click', () => garden.buySeed(id));
  }

  const cached = {};
  let hovered = null;

  function hidePanel() {
    summaryEl.hidden = true;
    ordersEl.hidden = false;
    dayButtonEl.hidden = false;
  }

  function hoverBed(bed, x, y) {
    hovered = bed ? { bed, x, y } : null;
    if (!hovered) tooltipEl.hidden = true;
  }

  function renderHover(garden) {
    if (!hovered || garden.state.seasonOver) return;
    const { bed, x, y } = hovered;
    const { crop, days, moisture } = garden.forecastBed(bed);
    const title = crop?.name ?? `Empty bed · ${bed.z + 1}.${bed.x + 1}`;
    const maturity = !crop ? '—' : days === 0 ? 'Ready to harvest' : days === null ? 'After season' : `~${days} ${days === 1 ? 'day' : 'days'}`;
    const moistureLabel = moisture === null ? '—' : `${Math.round(moisture * 100)}%`;
    const html = `<strong>${title}</strong><span>Days to maturity <b>${maturity}</b></span><span>Next-day moisture <b>${moistureLabel}</b></span>`;
    if (cached.tooltip !== html) {
      cached.tooltip = html;
      tooltipEl.innerHTML = html;
    }
    tooltipEl.hidden = false;
    tooltipEl.style.left = `${Math.max(8, Math.min(x + 16, window.innerWidth - 230))}px`;
    tooltipEl.style.top = `${y < window.innerHeight - 95 ? y + 14 : y - 92}px`;
  }

  function setHint(visible) {
    hintEl.classList.toggle('hidden', !visible);
  }

  function render(garden, tool, crop) {
    const s = garden.state;
    if (cached.coins !== s.coins) {
      cached.coins = s.coins;
      coinsEl.textContent = 'Coins ' + s.coins;
    }
    if (cached.score !== s.score) {
      cached.score = s.score;
      scoreEl.textContent = 'Score ' + s.score;
    }
    if (cached.day !== s.day) {
      cached.day = s.day;
      dayEl.textContent = 'Day ' + s.day + '/' + SEASON_DAYS;
    }
    if (cached.weather !== s.weather) {
      cached.weather = s.weather;
      weatherEl.textContent = WEATHER[s.weather].name;
      weatherEl.className = 'w' + s.weather;
    }
    if (cached.growing !== s.growing) {
      cached.growing = s.growing;
      growingEl.textContent = 'Growing ' + s.growing;
    }
    if (cached.calendar !== s.calendar || cached.calendarDay !== s.day) {
      cached.calendar = s.calendar;
      cached.calendarDay = s.day;
      calendarEl.innerHTML = s.calendar.map(({ weather, orders }, i) => {
        const day = i + 1;
        const label = `Day ${day} · ${WEATHER[weather].name}${orders ? ` · ${orders} new ${orders === 1 ? 'order' : 'orders'}` : ''}`;
        return `<li title="${label}" aria-label="${label}" ${day === s.day ? 'aria-current="date"' : ''}><b>${day}</b><span class="w${weather}" aria-hidden="true">${weatherMarks[weather]}</span>${orders ? '<span class="calendar-order" aria-hidden="true">⚑</span>' : ''}</li>`;
      }).join('');
    }
    for (const { id, seeds, produce, buy } of inventoryRows) {
      if (seeds.textContent !== String(s.seeds[id])) seeds.textContent = s.seeds[id];
      if (produce.textContent !== String(s.produce[id])) produce.textContent = s.produce[id];
      buy.disabled = s.seasonOver || s.coins < CROPS[id].seedCost;
    }
    // orders panel
    const orderHtml = ['<div id="orders-title">Orders</div>'];
    for (const order of s.orders) {
      const cls = order.done ? 'order done' : 'order';
      orderHtml.push('<div class="' + cls + '">' + order.want + ' (' + order.have + '/' + order.need + ')</div>');
    }
    if (orderHtml.join('') !== cached.orders) {
      cached.orders = orderHtml.join('');
      ordersEl.innerHTML = orderHtml.join('');
    }
    // toolbar selection
    for (const btn of toolButtons) {
      btn.classList.toggle('active', btn.dataset.tool === tool);
    }
    for (const btn of seedButtons) {
      const cropId = btn.dataset.crop;
      const active = tool === 'plant' && crop === cropId;
      btn.classList.toggle('active', active);
      btn.classList.toggle('disabled', s.seeds[cropId] === 0 && s.coins < CROPS[cropId].seedCost);
    }
    renderHover(garden);
  }

  function seasonOver(garden, playable = true) {
    const s = garden.state;
    summaryEl.querySelector('#final-score').textContent = s.score;
    summaryEl.querySelector('#final-coins').textContent = s.coins;
    summaryEl.querySelector('#final-produce').innerHTML = Object.entries(CROPS).map(([id, crop]) => `<div><dt>${crop.name}</dt><dd>${s.produce[id]}</dd></div>`).join('');
    setHint(false);
    hoverBed(null);
    ordersEl.hidden = true;
    dayButtonEl.hidden = true;
    restartButtonEl.hidden = !playable;
    summaryEl.hidden = false;
  }

  return {
    render,
    bindTools,
    hidePanel,
    hoverBed,
    setHint,
    seasonOver,
    dayButtonEl,
    restartButtonEl,
  };
}

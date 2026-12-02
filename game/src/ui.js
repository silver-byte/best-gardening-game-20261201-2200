// The DOM overlay: the top HUD (coins, score, day + weather, plants growing, harvested), the
// bottom toolbar of tools and crop seeds, and the orders panel. All text is rebuilt only when
// its value changes so a frame allocates little.
import { CROPS, SEASON_DAYS, TOOLS, WEATHER } from './config.js';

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
    '  <span id="hud-harvested">Harvested 0</span>',
    '</div>',
    '<div id="orders"><div id="orders-title">Orders</div></div>',
    '<div id="hint">Plant seeds (1-4), then keep beds watered. Tools: P W F H X</div>',
    '<div id="daybutton">End Day</div>',
    '<div id="toolbar">',
    '  <button class="seed" data-crop="tomato"><b>1</b>Tomato</button>',
    '  <button class="seed" data-crop="sunflower"><b>2</b>Sunflower</button>',
    '  <button class="seed" data-crop="pumpkin"><b>3</b>Pumpkin</button>',
    '  <button class="seed" data-crop="berry"><b>4</b>Berry Bush</button>',
    '</div>',
    '<div id="tools"></div>',
    '<div id="overlay" class="hidden"><div id="panel"></div></div>',
    '<div id="tick"></div>',
  ].join('');

  document.body.appendChild(root);
  const coinsEl = root.querySelector('#hud-coins');
  const scoreEl = root.querySelector('#hud-score');
  const dayEl = root.querySelector('#hud-day');
  const weatherEl = root.querySelector('#hud-weather');
  const growingEl = root.querySelector('#hud-growing');
  const harvestedEl = root.querySelector('#hud-harvested');
  const ordersEl = root.querySelector('#orders');
  const overlayEl = root.querySelector('#overlay');
  const panelEl = root.querySelector('#panel');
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

  let cached = {};

  function showPanel(title, lines, prompt) {
    const html = ['<div class="ptitle">' + title + '</div>'];
    for (const line of lines) html.push('<div class="pline">' + line + '</div>');
    html.push('<div class="pprompt">' + prompt + '</div>');
    panelEl.innerHTML = html.join('');
    overlayEl.classList.remove('hidden');
  }

  function hidePanel() {
    overlayEl.classList.add('hidden');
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
    if (cached.harvested !== s.harvested) {
      cached.harvested = s.harvested;
      harvestedEl.textContent = 'Harvested ' + s.harvested;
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
      btn.classList.toggle('disabled', s.coins < CROPS[cropId].seedCost);
    }
    return overlayEl;
  }

  function seasonOver(garden) {
    const s = garden.state;
    const lines = [
      'Season complete on Day ' + (s.day - 1) + '.',
      'Harvested ' + s.harvested + ' crops.',
      'Coins earned: ' + (s.coins - 40) + '.',
    ];
    showPanel('Verdant Vale', lines, 'Press Play Again to grow a new season');
  }

  return {
    render,
    showPanel,
    hidePanel,
    setHint,
    seasonOver,
    coinsEl,
    dayButtonEl,
    overlayEl,
  };
}
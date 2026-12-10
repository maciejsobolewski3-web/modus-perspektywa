const scene = document.querySelector('.particle-scene');
const toggle = document.querySelector('.particle-pause');
const sections = [...document.querySelectorAll('main > section + section')];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const tileHeight = 720;
const rowStep = 2.4;
const gold = ['#9a6544', '#bd8150', '#e3b787', '#f1d0a1'];
const strands = [
  (y) => axis(y) + 0.057 * Math.sin(y / 99 + 0.54 * Math.sin(y / 244)),
  (y) => axis(y) - 0.068 * Math.sin(y / 116 + 0.37 * Math.sin(y / 220) + 0.7),
];

let layout;
const visible = new Set();
let paused = false;
let ambientPhase = 0;
let scrollPhase = 0;
let frame = 0;
let lastDraw = null;

function randomFrom(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let value = Math.imul(seed ^ seed >>> 15, seed | 1);
    value ^= value + Math.imul(value ^ value >>> 7, value | 61);
    return ((value ^ value >>> 14) >>> 0) / 4294967296;
  };
}

// Coordinates are in the document, so neighboring canvases share the same geometry.
function axis(y) {
  return 0.77 + 0.087 * Math.sin(y / 254 + 0.32) + 0.019 * Math.sin(y / 101 + 1.9);
}

function makeBranches(height) {
  const random = randomFrom(2285429994);
  const branches = [];
  for (let start = 156, index = 0; start < height - 90; index++) {
    const length = 185 + random() * 260;
    const direction = index % 3 === 1 ? 1 : -1;
    const reach = direction * (direction > 0 ? 0.14 + random() * 0.085 : 0.22 + random() * 0.14);
    const bow = (random() - 0.5) * 0.11;
    const origin = start;
    const branchPath = (y) => {
      const p = (y - origin) / length;
      return axis(y) + reach * p ** 1.35 + bow * Math.sin(Math.PI * p);
    };
    branches.push({ start: origin, length, path: branchPath, width: 0.028 + random() * 0.018 });
    if (index % 3 === 1) {
      const fork = origin + length * (0.32 + random() * 0.16);
      const forkLength = Math.min(origin + length - fork, 190 + random() * 110);
      branches.push({
        start: fork,
        length: forkLength,
        path: (y) => branchPath(y) + direction * 0.09 * ((y - fork) / forkLength) ** 1.35,
        width: 0.017,
      });
    }
    start += 310 + random() * 270;
  }
  return branches;
}

function ease(value) {
  const clamped = Math.max(0, Math.min(1, value));
  return clamped * clamped * (3 - 2 * clamped);
}

function brightness(y, height, transitions) {
  const distance = Math.min(...transitions.map((section) => Math.abs(section - y)));
  const edges = ease((y - 65) / 135) * ease((height - y) / 145);
  return edges * (0.46 + 0.54 * ease(1 - distance / 190));
}

function branchFade(branch, y) {
  const progress = (y - branch.start) / branch.length;
  return ease(progress * 6) * ease((1 - progress) * 2.1);
}

function paintTile(tile, { width, height: fullHeight, dpr, branches, transitions }) {
  const { top, height, canvas } = tile;
  const base = document.createElement('canvas');
  canvas.width = base.width = Math.round(width * dpr);
  canvas.height = base.height = Math.round(height * dpr);
  const ctx = base.getContext('2d');
  const live = canvas.getContext('2d');
  if (!ctx || !live) return;

  const nearby = branches.filter(({ start, length }) => start < top + height + 24 && start + length > top - 24);
  ctx.scale(dpr, dpr);
  ctx.globalCompositeOperation = 'lighter';
  for (let row = Math.max(0, Math.floor((top - 5) / rowStep)); row * rowStep < Math.min(fullHeight, top + height + 5); row++) {
    const y = row * rowStep;
    const rand = randomFrom(2285429994 ^ Math.imul(row, 2654435761));
    const envelope = brightness(y, fullHeight, transitions);
    function scatter(center, spread, count, strength) {
      for (let i = 0; i < count; i++) {
        const cross = (rand() - rand()) * spread;
        const px = (center + cross) * width;
        const py = y - top + rand() * rowStep;
        const grain = 0.48 + rand() * 0.9;
        ctx.fillStyle = gold[Math.floor(rand() * gold.length)];
        ctx.globalAlpha = strength * envelope * (0.14 + rand() * 0.27);
        ctx.fillRect(px, py, grain, grain);
      }
    }

    scatter(strands[0](y), 0.039, 20, 0.88);
    scatter(strands[1](y), 0.046, 13, 0.63);
    for (const branch of nearby) {
      const p = (y - branch.start) / branch.length;
      if (p <= 0 || p >= 1) continue;
      scatter(branch.path(y), branch.width * (1 - p * 0.85), 11, branchFade(branch, y));
    }
    scatter(axis(y), 0.21, 4, 0.31);
  }

  function drawFlow(path, start, end, time, step, intensity, branch) {
    const first = Math.floor((Math.max(start, top) - time - 30) / step);
    const last = Math.ceil((Math.min(end, top + height) - time + 30) / step);
    for (let index = first; index <= last; index++) {
      const rand = randomFrom(Math.imul(index + 133, 15485863) ^ (branch?.start | 0));
      const head = index * step + time + rand() * 16;
      const length = 8 + rand() * 18;
      const drift = (rand() - 0.5) * 9;
      const flicker = 0.55 + 0.45 * Math.sin(index * 3.04 + time / 245) ** 2;
      for (let i = 0; i < 10; i++) {
        const progress = i / 10;
        const y = head - length * progress;
        if (y < start || y > end || y < top - 2 || y > top + height + 2) continue;
        const fade = branch ? branchFade(branch, y) : 1;
        live.globalAlpha = intensity * flicker * fade * brightness(y, fullHeight, transitions) * (1 - progress) ** 1.45;
        live.fillRect(path(y) * width + drift + Math.sin(i * 2.7 + index), y - top, 1.7 - progress, 1.8);
      }
    }
  }

  tile.render = (time) => {
    live.setTransform(1, 0, 0, 1, 0, 0);
    live.globalCompositeOperation = 'copy';
    live.drawImage(base, 0, 0);
    live.setTransform(dpr, 0, 0, dpr, 0, 0);
    live.globalCompositeOperation = 'lighter';
    live.fillStyle = gold[3];
    drawFlow(strands[0], 0, fullHeight, time, 32, 0.91);
    drawFlow(strands[1], 0, fullHeight, time * 0.69, 47, 0.71);
    for (const branch of nearby) {
      drawFlow(branch.path, branch.start, branch.start + branch.length, time * 1.17, 41, 0.78, branch);
    }
    live.globalAlpha = 1;
  };
}

function draw(now) {
  frame = 0;
  if (paused || document.hidden || !visible.size || reducedMotion.matches) return;
  frame = requestAnimationFrame(draw);
  if (lastDraw !== null && now - lastDraw < 29) return;
  const elapsed = lastDraw === null ? 0 : Math.min(now - lastDraw, 70);
  lastDraw = now;
  ambientPhase += elapsed * 0.099;
  scrollPhase += (scrollY * 0.53 - scrollPhase) * (1 - Math.exp(-elapsed / 115));
  for (const tile of visible) {
    tile.render(ambientPhase + scrollPhase);
  }
}

function syncAnimation() {
  if (paused || document.hidden || reducedMotion.matches || !visible.size) {
    cancelAnimationFrame(frame);
    frame = 0;
    lastDraw = null;
  } else if (!frame) {
    frame = requestAnimationFrame(draw);
  }
}

function measure() {
  const { clientWidth: width, clientHeight: height } = scene;
  const dpr = Math.min(devicePixelRatio || 1, 1.5);
  if (!width || !height || reducedMotion.matches) return;
  if (layout && layout.width === width && layout.height === height && layout.dpr === dpr) return;

  observer.disconnect();
  visible.clear();
  syncAnimation();
  const tiles = new Map();
  const topOfScene = scene.getBoundingClientRect().top;
  const transitions = sections.map((section) => section.getBoundingClientRect().top - topOfScene);
  layout = { width, height, dpr, branches: makeBranches(height), transitions, tiles };
  scene.replaceChildren();
  for (let top = 0; top < height; top += tileHeight) {
    const canvas = document.createElement('canvas');
    const heightOfTile = Math.min(tileHeight, height - top);
    canvas.style.top = `${top}px`;
    canvas.style.height = `${heightOfTile}px`;
    canvas.width = canvas.height = 1;
    tiles.set(canvas, { canvas, top, height: heightOfTile });
    scene.append(canvas);
    observer.observe(canvas);
  }
}

const observer = new IntersectionObserver((entries) => {
  if (!layout || reducedMotion.matches) return;
  for (const entry of entries) {
    const tile = layout.tiles.get(entry.target);
    if (!tile) continue;
    if (entry.isIntersecting && !visible.has(tile)) {
      paintTile(tile, layout);
      if (!tile.render) continue;
      visible.add(tile);
      tile.render(ambientPhase + scrollPhase);
      scene.dataset.ready = 'true';
      toggle.hidden = false;
    } else if (!entry.isIntersecting && visible.delete(tile)) {
      tile.render = undefined;
      tile.canvas.width = tile.canvas.height = 1;
    }
  }
  syncAnimation();
}, { rootMargin: '220px 0px' });

const resize = new ResizeObserver(measure);
resize.observe(scene);
resize.observe(document.body);
toggle.addEventListener('click', () => {
  paused = !paused;
  toggle.toggleAttribute('data-paused', paused);
  const label = paused ? 'Wznów animację' : 'Wstrzymaj animację';
  toggle.setAttribute('aria-label', label);
  toggle.title = label;
  syncAnimation();
});
reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) {
    observer.disconnect();
    visible.clear();
    layout = undefined;
    scene.replaceChildren();
    delete scene.dataset.ready;
    toggle.hidden = true;
  } else {
    measure();
  }
  syncAnimation();
});
window.addEventListener('resize', measure, { passive: true });
document.addEventListener('visibilitychange', syncAnimation);

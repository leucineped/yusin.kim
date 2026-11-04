// A playful field of research topics. Position does not encode a workflow or hierarchy.
export function createKeywordField(root, reducedMotion) {
  const ambientSpeed = 2.5;
  const svg = root.querySelector('.keyword-mesh');
  const words = [...root.querySelectorAll('.keyword')].map((element, index) => ({
    element, index, u: Number(element.dataset.x), v: Number(element.dataset.y),
    x: 0, y: 0, homeX: 0, homeY: 0, vx: 0, vy: 0, halfWidth: 0,
  }));
  const paths = [];
  const pointer = { x: 0, y: 0, active: false };
  let width = 0;
  let height = 0;
  let inView = false;
  let frame = 0;
  let previousTime = 0;
  let phase = 0;
  let ripple = 0;
  let rippleAge = 0;
  let rippleX = .5;
  let rippleY = .5;

  for (let axis = 0; axis < 2; axis += 1) {
    for (let line = 0; line <= 8; line += 1) {
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      svg.append(path);
      paths.push({ path, axis, fraction: line / 8 });
    }
  }

  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  function canAnimate() {
    const scene = root.closest('[data-scene]');
    return inView && width > 0 && height > 0 && root.getClientRects().length > 0
      && !document.hidden && !reducedMotion.matches
      && !document.body.classList.contains('motion-paused')
      && (!scene || scene.classList.contains('is-active'));
  }

  function paintMesh() {
    const px = width ? pointer.x / width : .5;
    const py = height ? pointer.y / height : .5;
    for (const { path, axis, fraction } of paths) {
      const points = [];
      for (let sample = 0; sample <= 16; sample += 1) {
        const u = axis === 0 ? fraction : sample / 16;
        const v = axis === 0 ? sample / 16 : fraction;
        const envelope = Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
        const pointerDistance = Math.hypot(u - px, v - py);
        const rippleDistance = Math.hypot(u - rippleX, v - rippleY);
        const depression = pointer.active ? Math.max(0, 1 - pointerDistance * 2.7) * 22 : 0;
        const wave = ripple * Math.sin(rippleDistance * 16 - rippleAge * .12) * 16;
        const x = 58 + u * 425 + v * 60;
        const y = 112 - u * 57 + v * 255 + envelope * (12 + Math.sin(phase) * 3 + depression + wave);
        points.push(`${sample ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`);
      }
      path.setAttribute('d', points.join(' '));
    }
  }

  function paintWords() {
    words.forEach(word => {
      word.element.style.transform = `translate3d(${word.x.toFixed(2)}px,${word.y.toFixed(2)}px,0) translate(-50%,-50%)`;
    });
  }

  function measure() {
    width = root.clientWidth;
    height = root.clientHeight;
    words.forEach(word => {
      word.halfWidth = word.element.offsetWidth / 2;
      word.homeX = clamp(word.u * width, word.halfWidth + 8, width - word.halfWidth - 8);
      word.homeY = clamp(word.v * height, 18, height - 18);
      word.x = word.homeX;
      word.y = word.homeY;
      word.vx = 0;
      word.vy = 0;
    });
    paintWords();
    paintMesh();
    sync();
  }

  function tick(now) {
    frame = 0;
    if (!canAnimate()) { previousTime = 0; return; }
    const dt = previousTime ? Math.min((now - previousTime) / 16.667, 2) : 1;
    previousTime = now;
    phase += .011 * ambientSpeed * dt;
    rippleAge += dt;
    ripple *= Math.pow(.955, dt);
    words.forEach(word => {
      const targetX = word.homeX + Math.sin(phase + word.index * 1.7) * 3;
      const targetY = word.homeY + Math.cos(phase * .85 + word.index) * 4;
      word.vx += (targetX - word.x) * .035 * dt;
      word.vy += (targetY - word.y) * .035 * dt;
      if (pointer.active) {
        const dx = word.x - pointer.x;
        const dy = word.y - pointer.y;
        const distance = Math.max(1, Math.hypot(dx, dy));
        const push = Math.max(0, 1 - distance / 110) * .7 * dt;
        word.vx += dx / distance * push;
        word.vy += dy / distance * push;
      }
      word.vy += Math.sin(rippleAge * .14 - word.index) * ripple * .65 * dt;
      word.vx *= Math.pow(.85, dt);
      word.vy *= Math.pow(.85, dt);
      word.x = clamp(word.x + word.vx * dt, word.halfWidth + 6, width - word.halfWidth - 6);
      word.y = clamp(word.y + word.vy * dt, 13, height - 13);
    });
    // Keep neighboring words readable while allowing each one to move independently.
    for (let i = 0; i < words.length; i += 1) {
      for (let j = i + 1; j < words.length; j += 1) {
        const a = words[i], b = words[j];
        const xOverlap = a.halfWidth + b.halfWidth + 8 - Math.abs(a.x - b.x);
        const yOverlap = 25 - Math.abs(a.y - b.y);
        if (xOverlap > 0 && yOverlap > 0) {
          const direction = a.y <= b.y ? -1 : 1;
          a.vy += direction * yOverlap * .025 * dt;
          b.vy -= direction * yOverlap * .025 * dt;
        }
      }
    }
    paintWords();
    paintMesh();
    frame = requestAnimationFrame(tick);
  }

  function sync() {
    if (canAnimate()) {
      if (!frame) frame = requestAnimationFrame(tick);
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
      previousTime = 0;
    }
  }

  function locate(event) {
    const bounds = root.getBoundingClientRect();
    pointer.x = event.clientX - bounds.left;
    pointer.y = event.clientY - bounds.top;
    pointer.active = true;
  }

  function pulse() {
    if (!canAnimate()) return;
    ripple = 1;
    rippleAge = 0;
    rippleX = width ? pointer.x / width : .5;
    rippleY = height ? pointer.y / height : .5;
    sync();
  }

  root.addEventListener('pointermove', event => { if (canAnimate()) locate(event); }, { passive: true });
  root.addEventListener('pointerleave', () => { pointer.active = false; });
  root.addEventListener('pointercancel', () => { pointer.active = false; });
  root.addEventListener('pointerdown', event => { locate(event); pulse(); }, { passive: true });
  root.addEventListener('pointerup', event => { if (event.pointerType !== 'mouse') pointer.active = false; }, { passive: true });
  root.addEventListener('keydown', event => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    pointer.x = width / 2;
    pointer.y = height / 2;
    pulse();
  });
  new ResizeObserver(measure).observe(root);
  new IntersectionObserver(entries => { inView = entries[0].isIntersecting; sync(); }).observe(root);
  document.addEventListener('visibilitychange', sync);
  if (document.fonts) document.fonts.ready.then(measure);
  measure();
  return { sync };
}

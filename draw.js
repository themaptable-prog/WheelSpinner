const TAU = Math.PI * 2;
const prefersStill = matchMedia('(prefers-reduced-motion: reduce)');
function contrast(c) {
  const [r, g, b] = c
    .slice(1)
    .match(/../g)
    .map((v) => parseInt(v, 16));
  return r * 0.299 + g * 0.587 + b * 0.114 > 136 ? '#191720' : '#ffffff';
}
function draw(canvas, w, rotation = 0, slots = onWheel(w)) {
  const ctx = canvas.getContext('2d');
  const size = canvas.closest('.cards') ? 900 : 1600;
  canvas.width = canvas.height = size;
  ctx.translate(size / 2, size / 2);
  ctx.scale(size / 800, size / 800);
  const n = slots.length,
    arc = TAU / (n || 1);
  if (!n) {
    ctx.fillStyle = '#262731';
    ctx.fillRect(-400, -400, 800, 800);
    ctx.font = 'bold 36px system-ui';
    ctx.fillStyle = '#dddde6';
    ctx.textAlign = 'center';
    ctx.fillText('No results left', 0, -150);
    return;
  }
  ctx.rotate(-Math.PI / 2 - arc / 2);
  const font = Math.min(31, Math.floor(1080 / n));
  for (let i = 0; i < n; i++) {
    const index = slots[i],
      s = w.items[index];
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 400, 0, arc);
    ctx.closePath();
    ctx.fillStyle = s.used ? '#3a3b47' : colour(w, index);
    ctx.fill();
    if (n > 1 && n <= 120) {
      ctx.lineWidth = Math.min(3, 115 / n);
      ctx.strokeStyle = '#17171f';
      ctx.stroke();
    }
    ctx.save();
    ctx.rotate(arc / 2);
    if (font >= 11) {
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      ctx.fillStyle = s.used ? '#b4b6c2' : contrast(colour(w, index));
      ctx.font = `700 ${font}px "DM Sans", system-ui, sans-serif`;
      const label = Array.from(s.text.slice(0, 100));
      let value = label.join('');
      while (ctx.measureText(value).width > 210 && label.length > 1) {
        label.pop();
        value = label.join('') + '…';
      }
      const left = Math.cos(i * arc - Math.PI / 2 + (rotation * Math.PI) / 180) < -0.001;
      ctx.save();
      ctx.translate(211, 0);
      if (left) ctx.rotate(Math.PI);
      ctx.fillText(value, 0, 1);
      ctx.restore();
      if (s.used) {
        ctx.strokeStyle = ctx.fillStyle;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(200 - ctx.measureText(value).width / 2, 0);
        ctx.lineTo(222 + ctx.measureText(value).width / 2, 0);
        ctx.stroke();
      } else if (s.next) {
        ctx.save();
        ctx.translate(338, 0);
        ctx.rotate(-Math.PI / 4);
        ctx.scale(font / 25, font / 25);
        ctx.strokeStyle = ctx.fillStyle;
        ctx.lineWidth = 2.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-4, 0);
        ctx.lineTo(4, 0);
        ctx.moveTo(-3, -6);
        ctx.lineTo(-7, -6);
        ctx.arc(-7, 0, 6, -Math.PI / 2, Math.PI / 2, true);
        ctx.lineTo(-3, 6);
        ctx.moveTo(3, -6);
        ctx.lineTo(7, -6);
        ctx.arc(7, 0, 6, -Math.PI / 2, Math.PI / 2);
        ctx.lineTo(3, 6);
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
    ctx.rotate(arc);
  }
  const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, 400);
  shade.addColorStop(0, '#0002');
  shade.addColorStop(0.78, '#fff1');
  shade.addColorStop(0.97, '#0000');
  shade.addColorStop(1, '#0002');
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.arc(0, 0, 400, 0, TAU);
  ctx.fill();
}

function face(w) {
  return `<button class="wheel" aria-label="Spin ${esc(w.name)}">
        <span class="rim"><canvas></canvas></span>
        <span class="hub">${icon('rotate')}</span>
        <svg class="pointer" viewBox="0 -3 50 67" aria-hidden="true">
        <path d="M5 28a22 22 0 1 1 40 0L28 59q-3 5-6 0Z" fill="#ffcf51" stroke="#191a21" stroke-width="4"/>
        <circle cx="25" cy="21" r="8.5" fill="#22232a"/><circle cx="25" cy="21" r="4.5" fill="#575760"/></svg>
        </button>`;
}
function mini(w) {
  const slots = onWheel(w);
  if (!slots.length) return '<i class="mini" style="background:#484956"></i>';
  const n = slots.length,
    shown = Math.min(n, 16);
  const stops = Array.from(
    { length: shown },
    (_, i) =>
      (w.items[slots[i]].used ? '#3a3b47' : colour(w, slots[i])) +
      ' ' +
      (i / shown) * 100 +
      '% ' +
      ((i + 1) / shown) * 100 +
      '%',
  );
  return `<i class="mini" style="background:conic-gradient(from -22deg,${stops.join(',')})"></i>`;
}
function celebrate() {
  if (prefersStill.matches) return;
  const c = $('#party'),
    ctx = c.getContext('2d');
  c.width = innerWidth;
  c.height = innerHeight;
  const pieces = Array.from({ length: 120 }, (_, i) => ({
    x: i % 2 ? 0 : innerWidth,
    y: innerHeight * (0.48 + Math.random() * 0.4),
    dx: (i % 2 ? 1 : -1) * (2 + Math.random() * 11),
    dy: -Math.random() * 16 - 4,
    colour: PALETTES.festival[i % 8],
    a: Math.random() * 5,
  }));
  const start = performance.now();
  function frame(time) {
    const t = (time - start) / 16;
    ctx.clearRect(0, 0, c.width, c.height);
    if (t > 130 || !dialog.open || !$('#results')) return;
    for (const p of pieces) {
      ctx.save();
      ctx.translate(p.x + p.dx * t, p.y + p.dy * t + 0.16 * t * t);
      ctx.rotate(p.a + t * 0.12);
      ctx.fillStyle = p.colour;
      ctx.fillRect(-4, -6, 8, 12 * Math.sin(p.a + t * 0.12));
      ctx.restore();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

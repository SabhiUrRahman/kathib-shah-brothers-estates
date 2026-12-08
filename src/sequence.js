// Scroll-scrubbed frame sequence on a canvas (cover-fit, progressive preload).
// Frames are WebP files named prefix_0001.webp ... prefix_NNNN.webp.
export function createSequence(canvas, { base, count, pad = 4, onFirst } = {}) {
  const ctx = canvas.getContext('2d');
  const frames = new Array(count);
  let current = -1, wanted = 0, firstDone = false;
  const url = (i) => `${base}${String(i + 1).padStart(pad, '0')}.webp`;

  function load(i) {
    if (frames[i]) return frames[i];
    const img = new Image();
    img.decoding = 'async';
    img.src = url(i);
    frames[i] = img;
    img.onload = () => {
      if (!firstDone && i === 0) { firstDone = true; onFirst && onFirst(); }
      if (i === wanted) draw(i);
    };
    return img;
  }
  // first frame, then every 8th, then the rest: the scrub works early and sharpens as frames arrive
  load(0);
  const order = [];
  for (let s = 8; s >= 1; s = Math.floor(s / 2)) for (let i = 0; i < count; i += s) order.push(i);
  let qi = 0;
  (function pump() {
    for (let n = 0; n < 6 && qi < order.length; n++, qi++) load(order[qi]);
    if (qi < order.length) setTimeout(pump, 60);
  })();

  function nearestLoaded(i) {
    for (let d = 0; d < count; d++) {
      const a = frames[i - d], b = frames[i + d];
      if (a && a.complete && a.naturalWidth) return i - d;
      if (b && b.complete && b.naturalWidth) return i + d;
    }
    return -1;
  }
  function draw(i) {
    const j = nearestLoaded(i);
    if (j < 0 || j === current) return;
    const img = frames[j];
    const cw = canvas.width, ch = canvas.height, s = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
    const w = img.naturalWidth * s, h = img.naturalHeight * s;
    ctx.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h);
    current = j;
  }
  function resize() {
    const r = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
    current = -1; draw(wanted);
  }
  addEventListener('resize', resize);
  requestAnimationFrame(resize);

  return {
    set(progress) {
      wanted = Math.max(0, Math.min(count - 1, Math.round(progress * (count - 1))));
      load(wanted);
      draw(wanted);
    },
  };
}

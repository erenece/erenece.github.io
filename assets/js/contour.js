/* Açılıştaki kontur çizgileri (yükselti haritası gibi).
   1. Ekran görünmez karelere bölünür, her köşeye bir "yükseklik" verilir.
   2. Aynı yükseklikteki noktalar çizgiyle birleştirilir.
   3. Yükseklikler zamanla değişir, çizgiler akar; fare altındaki yeri yükseltir.
   Telefonda ve "hareketi azalt" ayarında tek kare çizilir, hareket etmez.
   Bu dosya silinirse site aynen çalışır, yalnızca desen kaybolur. */
'use strict';

const canvas = document.querySelector('.contour');
const ctx = canvas?.getContext('2d');

if (ctx) {
  // Görünüm ayarları: denemek için bu sayıları değiştir
  const CELL = 12;            // kare boyutu (px): küçülürse çizgi yumuşar, işlem artar
  const GAP = 0.24;           // iki çizgi arasındaki yükseklik farkı: büyürse çizgi azalır
  const SPEED = 1;            // akış hızı
  const THIN = 0.18;          // ince çizgilerin belirginliği (0-1)
  const BOLD = 0.48;          // her 4 çizgide bir gelen lila çizginin belirginliği
  const HILL = 230;           // farenin etkilediği alan (px)

  const css = getComputedStyle(document.documentElement);
  const thinColor = css.getPropertyValue('--text').trim();
  const boldColor = css.getPropertyValue('--accent').trim();
  const calm = matchMedia('(prefers-reduced-motion: reduce), (max-width: 800px), (hover: none)');

  let width = 0, height = 0, cols = 0, rows = 0, zoom = 1;
  let heights = new Float32Array(0);
  let time = 4, last = 0, frame = 0, visible = true;
  const mouse = { x: 0, y: 0, power: 0, target: 0 };   // power: tepenin yüksekliği, yavaşça artar ve azalır

  // Bir noktanın yüksekliği: üst üste binen yavaş dalgalar + farenin tepesi
  function heightAt(px, py) {
    const x = px / zoom, y = py / zoom;
    let h = Math.sin(x * 0.0095 + time * 0.13 + Math.sin(y * 0.013) * 1.3)
          + Math.sin(y * 0.0145 - time * 0.1 + Math.sin(x * 0.008 + 1) * 1.6)
          + 0.5 * Math.sin((x + y) * 0.016 + time * 0.12);
    if (mouse.power > 0.01) {
      const near = Math.max(0, 1 - Math.hypot(px - mouse.x, py - mouse.y) / HILL);
      h += near * near * (3 - 2 * near) * 0.9 * mouse.power;
    }
    return h;
  }

  function draw() {
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) heights[r * cols + c] = heightAt(c * CELL, r * CELL);

    const thin = new Path2D(), bold = new Path2D();
    for (let r = 0; r < rows - 1; r++) {
      for (let c = 0; c < cols - 1; c++) {
        // Karenin dört köşesi: sol üst, sağ üst, sağ alt, sol alt
        const i = r * cols + c;
        const tl = heights[i], tr = heights[i + 1], br = heights[i + cols + 1], bl = heights[i + cols];
        const x = c * CELL, y = r * CELL;
        const first = Math.ceil(Math.min(tl, tr, br, bl) / GAP);
        const end = Math.floor(Math.max(tl, tr, br, bl) / GAP);

        // Bu kareden geçen her yükseklik için çizginin kenarları kestiği noktalar
        for (let n = first; n <= end; n++) {
          const level = n * GAP, cuts = [];
          if (tl > level !== tr > level) cuts.push(x + CELL * (level - tl) / (tr - tl), y);
          if (tr > level !== br > level) cuts.push(x + CELL, y + CELL * (level - tr) / (br - tr));
          if (bl > level !== br > level) cuts.push(x + CELL * (level - bl) / (br - bl), y + CELL);
          if (tl > level !== bl > level) cuts.push(x, y + CELL * (level - tl) / (bl - tl));
          const path = n % 4 === 0 ? bold : thin;
          for (let k = 0; k + 3 < cuts.length; k += 4) {
            path.moveTo(cuts[k], cuts[k + 1]);
            path.lineTo(cuts[k + 2], cuts[k + 3]);
          }
        }
      }
    }

    ctx.clearRect(0, 0, width, height);
    ctx.lineWidth = 1;
    ctx.globalAlpha = THIN; ctx.strokeStyle = thinColor; ctx.stroke(thin);
    ctx.lineWidth = 1.25;
    ctx.globalAlpha = BOLD; ctx.strokeStyle = boldColor; ctx.stroke(bold);
  }

  function resize() {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    zoom = width > 800 ? 1.6 : 1;
    cols = Math.ceil(width / CELL) + 1;
    rows = Math.ceil(height / CELL) + 1;
    heights = new Float32Array(cols * rows);
    draw();
  }

  // Saniyede en çok 30 kare: hareket yavaş olduğu için yeterli, bilgisayarı yormaz
  function tick(now) {
    frame = requestAnimationFrame(tick);
    const passed = now - last;
    if (passed < 32) return;
    last = now;
    time += Math.min(passed, 100) / 1000 * SPEED;
    mouse.power += (mouse.target - mouse.power) * 0.08;
    draw();
  }

  // Yalnızca ekranda görünürken ve hareket serbestken çalışır
  function update() {
    cancelAnimationFrame(frame);
    if (calm.matches) { mouse.power = mouse.target = 0; draw(); }
    else if (visible) frame = requestAnimationFrame(tick);
  }

  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); }).observe(canvas);
  calm.addEventListener('change', update);

  addEventListener('pointermove', (e) => {
    if (calm.matches || !visible) return;
    const box = canvas.getBoundingClientRect();
    mouse.x = e.clientX - box.left;
    mouse.y = e.clientY - box.top;
    mouse.target = mouse.y < box.height ? 1 : 0;
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { mouse.target = 0; });
}

/* Vitrin: işler arasında sürükleyerek, ok tuşlarıyla ya da düğmelerle gezilir.
   Mantık: "pos" hangi işin ortada olduğunu tutan ondalıklı bir sayıdır (2.5 = 2 ile 3 arası).
   Yay (spring) onu hedefe çeker. Hareket sürerken tutulursa olduğu yerden devam eder. */
(() => {
  const flow = document.querySelector('.flow');
  if (!flow) return;

  const stage = flow.querySelector('.flow__stage');
  const covers = [...stage.querySelectorAll('.cover')];
  const shades = covers.map((c) => c.querySelector('.cover__shade'));
  const now = flow.querySelector('.flow__now');
  const [prev, next] = flow.querySelectorAll('.flow__btn');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const last = covers.length - 1;
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

  // Proje sayfasından geri dönülünce vitrin aynı işte açılır
  const saved = Number(sessionStorage.getItem('vitrin') ?? NaN);
  const back = Number.isInteger(saved) && saved >= 0 && saved <= last;
  let target = back ? saved : Math.floor(last / 2);
  let pos = target;
  let speed = 0;                          // saniyede kaç iş
  let bounce = 1;                         // 1 = taşma yok, 0.8 = hafif taşma
  let spread = back || calm.matches ? 1 : 0;   // 0 = kartlar üst üste, 1 = açılmış
  let spreadSpeed = 0;
  let width = 0;
  let shown = -1;
  let frame = 0;
  let before = 0;

  function draw() {
    covers.forEach((cover, i) => {
      const d = i - pos;
      const near = clamp(d, -1, 1);
      const far = d - near;               // ortadakinin komşusundan sonrası
      const x = (near * 0.74 + far * 0.25) * width * spread;
      const z = -Math.abs(near) * width * 0.42 - Math.abs(far) * width * 0.05;
      cover.style.transform = `translate3d(${x}px,0,${z}px) rotateY(${-near * 56 * spread}deg)`;
      cover.style.zIndex = 100 - Math.round(Math.abs(d) * 10);
      shades[i].style.opacity = Math.min(0.72, Math.abs(near) * 0.34 + Math.abs(far) * 0.14);
    });

    const index = clamp(Math.round(pos), 0, last);
    if (index !== shown) label(index);
  }

  function label(index) {
    const first = shown === -1;
    shown = index;
    prev.disabled = index === 0;
    next.disabled = index === last;
    const write = () => {
      now.innerHTML = covers[shown].querySelector('.cover__text').innerHTML;
      now.classList.remove('is-changing');
    };
    if (first) return write();
    now.classList.add('is-changing');
    clearTimeout(label.timer);
    label.timer = setTimeout(write, 140);
  }

  // Yay adımı: Apple'ın "response" ve "damping" değerleriyle
  function spring(value, velocity, goal, response, damping, dt) {
    const w = (2 * Math.PI) / response;
    velocity += (-w * w * (value - goal) - 2 * damping * w * velocity) * dt;
    return [value + velocity * dt, velocity];
  }

  function tick(time) {
    const elapsed = Math.min(0.032, (time - before) / 1000 || 0.016);
    before = time;
    for (let i = 0; i < 4; i++) {
      if (!drag) [pos, speed] = spring(pos, speed, target, 0.42, bounce, elapsed / 4);
      [spread, spreadSpeed] = spring(spread, spreadSpeed, 1, 0.9, 1, elapsed / 4);
    }
    const done = !drag && Math.abs(pos - target) < 0.0005 && Math.abs(speed) < 0.005 && Math.abs(1 - spread) < 0.0005;
    if (done) { pos = target; speed = 0; spread = 1; }
    draw();
    frame = done ? 0 : requestAnimationFrame(tick);
  }

  function wake() {
    if (!frame) { before = performance.now(); frame = requestAnimationFrame(tick); }
  }

  function go(index, damping = 1) {
    target = clamp(index, 0, last);
    bounce = damping;
    if (calm.matches) { pos = target; speed = 0; draw(); } else wake();
  }

  /* --- Sürükleme --- */
  let drag = null;
  let dragged = false;

  stage.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    dragged = false;
    stage.press = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });

  stage.addEventListener('pointermove', (e) => {
    const press = stage.press;
    if (!press || press.id !== e.pointerId) return;
    if (!drag) {
      if (Math.abs(e.clientX - press.x) < 8) return;       // küçük titremeyi sürükleme sayma
      drag = { x: e.clientX, from: pos, points: [] };
      dragged = true;
      stage.setPointerCapture(e.pointerId);
      stage.classList.add('is-dragging');
      wake();
    }
    let to = drag.from - (e.clientX - drag.x) / (width * 0.6);
    if (to < 0) to = -soft(-to);                            // uçlarda lastik gibi direnç
    if (to > last) to = last + soft(to - last);
    pos = to;
    drag.points.push([e.timeStamp, to]);
    drag.points = drag.points.filter(([t]) => e.timeStamp - t < 100);
  });

  const soft = (over) => (over * 0.55) / (1 + 0.55 * over);

  function release() {
    stage.press = null;
    if (!drag) return;
    const [a, b] = [drag.points[0], drag.points.at(-1)];
    const ms = b && a ? b[0] - a[0] : 0;
    speed = ms > 0 ? ((b[1] - a[1]) / ms) * 1000 : 0;       // parmağın hızı yaya aktarılır
    drag = null;
    stage.classList.remove('is-dragging');
    setTimeout(() => { dragged = false; });                 // sürükleme sonrası gelen tıklama yutulsun, sonrakiler çalışsın
    go(Math.round(pos + speed * 0.2), Math.abs(speed) > 1 ? 0.82 : 1);   // hareketin varacağı yere git
  }
  stage.addEventListener('pointerup', release);
  stage.addEventListener('pointercancel', release);
  addEventListener('pointerup', () => { stage.press = null; });
  stage.addEventListener('dragstart', (e) => e.preventDefault());

  /* --- Dokunma, klavye, düğmeler, dokunmatik yüzey --- */
  covers.forEach((cover, i) => {
    cover.addEventListener('click', (e) => {
      if (dragged) return e.preventDefault();
      if (i !== Math.round(target)) { e.preventDefault(); return go(i); }
      sessionStorage.setItem('vitrin', i);
      cover.querySelector('.cover__img').style.viewTransitionName = 'cover';
    });
    cover.addEventListener('focus', () => { if (cover.matches(':focus-visible')) go(i); });
  });

  flow.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!step) return;
    e.preventDefault();
    go(target + step);
    if (covers.includes(document.activeElement)) covers[target].focus({ preventScroll: true });
  });

  prev.addEventListener('click', () => go(target - 1));
  next.addEventListener('click', () => go(target + 1));

  let wheel = 0;
  let wheelEnd;
  stage.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;   // dikey kaydırmaya karışma
    e.preventDefault();
    wheel += e.deltaX;
    if (Math.abs(wheel) > 60) { go(target + Math.sign(wheel)); wheel = 0; }
    clearTimeout(wheelEnd);
    wheelEnd = setTimeout(() => { wheel = 0; }, 160);
  }, { passive: false });

  /* --- Başlat --- */
  flow.classList.add('is-on');
  new ResizeObserver(() => { width = covers[0].offsetWidth; draw(); }).observe(stage);
  width = covers[0].offsetWidth;
  draw();
  if (spread < 1) wake();

  // Geri dönüşte kapak, vitrindeki yerine küçülerek otursun
  if (back) {
    const img = covers[target].querySelector('.cover__img');
    img.style.viewTransitionName = 'cover';
    setTimeout(() => { img.style.viewTransitionName = ''; }, 900);
    sessionStorage.removeItem('vitrin');
  }
  // Tarayıcı sayfayı bellekten geri getirirse etiketi temizle
  addEventListener('pageshow', (e) => {
    if (e.persisted) setTimeout(() => covers.forEach((c) => { c.querySelector('.cover__img').style.viewTransitionName = ''; }), 900);
  });
})();

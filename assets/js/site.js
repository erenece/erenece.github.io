/* Küçük yardımcılar: öne çıkan işteki telefon ekranı, e-posta kopyalama, menü */
document.documentElement.classList.add('js');

// Ekranın ortasına gelen adım hangisiyse telefonda onun görüntüsü açılır
const steps = [...document.querySelectorAll('.step')];
const screens = [...document.querySelectorAll('.phone img')];
if (steps.length) {
  const show = (n) => [steps, screens].forEach((list) => list.forEach((el, i) => el.classList.toggle('is-on', i === n)));
  show(0);
  const watcher = new IntersectionObserver(
    (entries) => entries.forEach((e) => { if (e.isIntersecting) show(steps.indexOf(e.target)); }),
    { rootMargin: '-50% 0px -50% 0px' },
  );
  steps.forEach((step) => watcher.observe(step));
}

// E-posta kopyalama
document.querySelectorAll('[data-copy]').forEach((button) => {
  const text = button.textContent;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(button.dataset.copy);
      button.textContent = button.dataset.done;
      setTimeout(() => { button.textContent = text; }, 2000);
    } catch {
      location.href = `mailto:${button.dataset.copy}`;
    }
  });
});

// Telefon menüsünde bir bağlantıya dokununca menü kapansın
const menu = document.querySelector('.menu');
menu?.addEventListener('click', (e) => { if (e.target.closest('a')) menu.hidePopover?.(); });

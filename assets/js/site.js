/* Küçük yardımcılar: öne çıkan işteki telefon ekranı, e-posta kopyalama, menü */
document.documentElement.classList.add('js');

// Öne çıkan iş: basılan adımın ekranı telefonda açılır
const steps = [...document.querySelectorAll('.step')];
const screens = [...document.querySelectorAll('.phone img')];
steps.forEach((step, n) => step.addEventListener('click', () => {
  steps.forEach((s, i) => s.setAttribute('aria-pressed', i === n));
  screens.forEach((s, i) => s.classList.toggle('is-on', i === n));
}));

// Hakkımda: telefonda deneyim, araçlar ve sertifikalar kapalı başlar, sayfa uzamaz
const narrow = matchMedia('(max-width: 800px)');
const fold = () => document.querySelectorAll('.fold').forEach((f) => { f.open = !narrow.matches; });
fold();
narrow.addEventListener('change', fold);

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

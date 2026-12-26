/* Küçük yardımcılar: e-posta kopyalama, menü */
document.documentElement.classList.add('js');

// Hakkımda: telefonda eğitim, araçlar ve sertifikalar kapalı başlar, sayfa uzamaz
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

// Впишите два разных ID баннеров, выданных РСЯ для этого сайта.
const bannerIds = {
  left: '',
  right: ''
};

(() => {
  const configured = Object.entries(bannerIds).filter(([, id]) => /^R-A-\d+-\d+$/.test(id));
  if (!configured.length || !/^https?:$/.test(location.protocol)) return;

  window.yaContextCb = window.yaContextCb || [];
  const loader = document.createElement('script');
  loader.src = 'https://yandex.ru/ads/system/context.js';
  loader.async = true;
  document.head.append(loader);

  for (const [position, blockId] of configured) {
    const box = document.getElementById(position);
    const renderTo = 'ad-' + position;
    box.classList.add('configured');
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting) || !box.getClientRects().length) return;
      observer.disconnect();
      window.yaContextCb.push(() => {
        Ya.Context.AdvManager.render({
          blockId, renderTo, darkTheme: true, disableGrab: true,
          onRender() {
            box.classList.add('filled');
          }
        });
      });
    }, {rootMargin:'350px 0px'});
    observer.observe(box);
  }
})();

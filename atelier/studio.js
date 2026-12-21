(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const menu = $('#menuToggle');
  function toggle(open) {
    menu.setAttribute('aria-expanded', String(open));
    menu.textContent = open ? 'Закрыть' : 'Меню';
    $('#mobileMenu').classList.toggle('open', open);
  }
  menu.onclick = () => toggle(menu.getAttribute('aria-expanded') !== 'true');
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) toggle(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      toggle(false);
      menu.focus();
    }
  });
  if (!$('.film')) return;

  // One run per visit. A decoded still is always underneath the animated drawing.
  const film = $('.film');
  const play = $('#play');
  const hero = $('.scene img');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let inView = true, paused = false;
  function sync() {
    film.classList.toggle('paused', paused || document.hidden || !inView || !!$('dialog[open]'));
  }
  function finish() {
    film.classList.remove('playing');
    play.innerHTML = '<span class="md-glyph" data-icon="restart" aria-hidden="true"></span>Повторить эскиз';
  }
  function start() {
    paused = false;
    sync();
    film.classList.add('playing');
    play.innerHTML = '<span class="md-glyph" data-icon="pause" aria-hidden="true"></span>Пауза';
  }
  $('.timeline').addEventListener('animationend', finish);
  play.onclick = () => {
    if (!film.classList.contains('playing')) return start();
    paused = !paused;
    play.innerHTML = paused ? '<span class="md-glyph" data-icon="play" aria-hidden="true"></span>Продолжить' : '<span class="md-glyph" data-icon="pause" aria-hidden="true"></span>Пауза';
    sync();
  };
  document.addEventListener('visibilitychange', sync);
  reduce.addEventListener?.('change', () => { if (reduce.matches) finish(); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      inView = entries[0].isIntersecting;
      sync();
    }).observe(film);
  }
  // Retry the alternate local export once if the selected file cannot be fetched.
  let fallback = false;
  function useAlternate() {
    if (fallback || hero.naturalWidth) return;
    fallback = true;
    const small = hero.currentSrc.includes('kitchen-small');
    hero.parentElement.querySelector('source')?.remove();
    hero.removeAttribute('srcset');
    hero.src = small ? '/atelier/kitchen.webp' : '/atelier/kitchen-small.webp';
  }
  hero.addEventListener('error', useAlternate, {once:true});
  if (hero.complete && !hero.naturalWidth) useAlternate();
  const ready = () => {
    play.hidden = false;
    if (!reduce.matches && !navigator.connection?.saveData && document.visibilityState === 'visible') start();
  };
  if (hero.complete && hero.naturalWidth) ready();
  else hero.addEventListener('load', ready, {once:true});

  const box = $('#lightbox');
  const floor = $('#floor');
  let frames = [], current = 0;
  const viewer = $('.photo-view');
  const scale = $('#scalePhoto');
  const photo = $('#lightboxImg');
  function zoom(on) {
    viewer.classList.toggle('zoomed',on);
    scale.setAttribute('aria-label',on ? 'Уменьшить фото' : 'Увеличить фото');
    scale.firstElementChild.dataset.icon = on ? 'minus' : 'plus';
    if (on && photo.naturalHeight) {
      viewer.style.setProperty('--wide', Math.ceil(viewer.clientHeight * photo.naturalWidth / photo.naturalHeight) + 'px');
      viewer.scrollLeft = (viewer.scrollWidth - viewer.clientWidth) / 2;
      viewer.scrollTop = (viewer.scrollHeight - viewer.clientHeight) / 2;
    }
  }
  scale.onclick = photo.onclick = () => zoom(!viewer.classList.contains('zoomed'));
  function change(delta) {
    zoom(false);
    current = (current + delta + frames.length) % frames.length;
    const item = frames[current];
    $('#lightboxImg').src = item.src;
    $('#lightboxImg').alt = item.alt || item.title;
    $('#lightboxTitle').textContent = (frames.length > 1 ? (current + 1) + ' / ' + frames.length + '   ·   ' : '') + item.title;
    $('#lightboxDesc').textContent = item.desc || '';
    all('.control button').forEach(b => b.hidden = frames.length === 1);
  }
  function show(items, index) {
    frames = items;
    current = index;
    change(0);
    box.showModal();
    sync();
  }
  for (const dlg of [floor, box]) {
    dlg.querySelector('.close').onclick = () => dlg.close();
    dlg.onclick = e => { if (e.target === dlg) dlg.close(); };
    dlg.onclose = sync;
  }
  box.onkeydown = e => {
    if (e.key === 'ArrowLeft') change(-1);
    if (e.key === 'ArrowRight') change(1);
  };
  let x, y;
  box.ontouchstart = e => { y = e.touches[0].clientY;
    x = e.touches.length === 1 && !viewer.classList.contains('zoomed') ? e.touches[0].clientX : null; };
  box.ontouchend = e => {
    if (x == null) return;
    const dx = e.changedTouches[0].clientX - x;
    if (Math.abs(dx) > Math.max(60,Math.abs(e.changedTouches[0].clientY-y))) change(dx > 0 ? -1 : 1);
    x = null;
  };
  all('.control button').forEach((b, i) => b.onclick = () => change(i ? 1 : -1));
  $('.zoom').onclick = () => show([{src:hero.src, alt:hero.alt, title:'Кухня у окна'}], 0);
  $('#tour').onclick = () => { floor.showModal(); sync(); };
  const rooms = all('[data-room]');
  const plan = rooms.map((b,i) => ({
    title:b.textContent,
    src:$('.md-plan img').src.replace('6-thumb.webp', [35,43,52,57][i] + '.webp')
  }));
  rooms.forEach((b,i) => b.onclick = () => show(plan,i));
  const photos = all('.solutions img').map(img => ({src:img.src, title:img.alt}));
  all('.solutions button').forEach((b,i) => b.onclick = () => show(photos,i));

  window.studioGallery = function(items) {
    const grid = $('#portfolioGrid');
    const more = $('#portfolioMore');
    const filters = all('[data-filter]');
    const highlights = ['photo-13.jpg','wardrobes/43.jpg','page-53.webp','photo-24.jpg','photo-38.jpg','photo-03.jpg','photo-29.jpg','page-35.webp'];
    const first = highlights.map(end => items.find(o => o.src.endsWith(end))).filter(Boolean);
    const works = first.concat(items.filter(o => !first.includes(o)));
    let shown = works;
    function append(focus) {
      const from = grid.children.length;
      shown.slice(from, from + 12).forEach((item,i) => {
        const b = document.createElement('button');
        b.className = 'photo';
        const img = new Image();
        img.loading = 'lazy';
        img.alt = item.alt || item.title;
        img.src = item.preview || item.src;
        const badge = document.createElement('span');
        badge.innerHTML = '<span class="md-glyph" data-icon="expand" aria-hidden="true"></span>';
        b.append(img, badge);
        b.setAttribute('aria-label','Увеличить фото · ' + img.alt);
        b.onclick = () => show(shown,from+i);
        grid.append(b);
      });
      if (focus) grid.children[from]?.focus({preventScroll:true});
      $('#portfolioCount').textContent = grid.children.length + ' из ' + shown.length;
      more.hidden = grid.children.length >= shown.length;
    }
    filters.forEach(b => b.onclick = () => {
      filters.forEach(other => other.setAttribute('aria-pressed', String(other === b)));
      const category = b.dataset.filter;
      shown = category === 'all' ? works : works.filter(item => item.category === category);
      grid.replaceChildren();
      append(false);
    });
    more.onclick = () => append(true);
    append(false);
  };
})();

/* Owned portfolio counter, verified in Yandex Metrika on 2026-11-23. */
(function (window, document) {
  'use strict';
  if (window.maximumMetrikaLoaded) return;
  window.maximumMetrikaLoaded = true;
  window.ym = window.ym || function () {
    (window.ym.a = window.ym.a || []).push(arguments);
  };
  window.ym.l = +new Date();
  var script = document.createElement('script');
  script.async = true;
  script.src = 'https://mc.yandex.ru/metrika/tag.js';
  function loadCounter() { document.head.appendChild(script); }
  if (typeof window.maxAfterLoad === 'function') window.maxAfterLoad(loadCounter);
  else loadCounter();
  window.ym(108660885, 'init', {
    clickmap: false,
    trackLinks: false,
    accurateTrackBounce: true,
    webvisor: false,
    triggerEvent: true
  });
} (window, document));

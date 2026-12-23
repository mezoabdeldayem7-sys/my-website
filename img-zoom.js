/* تكبير صور الأسئلة — اضغط على أي صورة سؤال تفتح على الشاشة كلها.
   الإغلاق: اضغط بره الصورة، أو زر الإغلاق، أو Esc. */
(function () {
  if (window.__mzkImgZoom) return;
  window.__mzkImgZoom = true;

  var SKIP = '.topbar, header, footer, nav, .brand, .top-actions, .no-zoom, [data-nozoom]';

  function css() {
    if (document.getElementById('mzkz-css')) return;
    var s = document.createElement('style');
    s.id = 'mzkz-css';
    s.textContent = [
      'img.mzkz-able{cursor:zoom-in}',
      '#mzkZoom{position:fixed;inset:0;z-index:2147483000;background:rgba(6,8,12,.94);',
      'display:none;align-items:center;justify-content:center;padding:14px;',
      'touch-action:pinch-zoom;-webkit-overflow-scrolling:touch}',
      '#mzkZoom.open{display:flex}',
      '#mzkZoom .mzkz-img{max-width:94vw;max-height:86vh;width:auto;height:auto;',
      'background:#fff;border-radius:12px;box-shadow:0 22px 70px rgba(0,0,0,.65);',
      'touch-action:pinch-zoom;user-select:none;-webkit-user-select:none}',
      '#mzkZoom .mzkz-x{position:fixed;top:12px;right:12px;width:46px;height:46px;',
      'border-radius:50%;border:1px solid rgba(255,255,255,.38);background:rgba(18,22,30,.9);',
      'color:#fff;font:26px/1 system-ui,sans-serif;display:flex;align-items:center;',
      'justify-content:center;cursor:pointer;padding:0;z-index:2147483001}',
      '#mzkZoom .mzkz-hint{position:fixed;left:0;right:0;bottom:10px;text-align:center;',
      'color:#cfd6e0;font:13px/1.4 system-ui,-apple-system,sans-serif;opacity:.75;pointer-events:none}',
      'body.mzkz-lock{overflow:hidden}'
    ].join('');
    document.head.appendChild(s);
  }

  var box = null, big = null, lastFocus = null;

  function build() {
    if (box) return box;
    css();
    box = document.createElement('div');
    box.id = 'mzkZoom';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', 'تكبير الصورة');

    big = document.createElement('img');
    big.className = 'mzkz-img';
    big.alt = '';

    var x = document.createElement('button');
    x.type = 'button';
    x.className = 'mzkz-x';
    x.setAttribute('aria-label', 'إغلاق');
    x.innerHTML = '&times;';
    x.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); close(); });

    var hint = document.createElement('div');
    hint.className = 'mzkz-hint';
    hint.textContent = 'اضغط خارج الصورة أو زر × للإغلاق';

    box.appendChild(big);
    box.appendChild(x);
    box.appendChild(hint);
    box.addEventListener('click', function (e) {
      if (e.target === box) { e.preventDefault(); close(); }
    });
    document.body.appendChild(box);
    return box;
  }

  function open(src, alt) {
    build();
    lastFocus = document.activeElement;
    big.src = src;
    big.alt = alt || '';
    box.classList.add('open');
    document.body.classList.add('mzkz-lock');
    var x = box.querySelector('.mzkz-x');
    if (x) x.focus();
  }

  function close() {
    if (!box || !box.classList.contains('open')) return;
    box.classList.remove('open');
    document.body.classList.remove('mzkz-lock');
    big.removeAttribute('src');
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} }
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' || e.keyCode === 27) close();
  });

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || t.tagName !== 'IMG') return;
    if (t.closest && t.closest(SKIP)) return;
    if (t.closest && t.closest('#mzkZoom')) return;
    var w = t.naturalWidth || t.width || 0;
    if (w && w < 160) return;                 // أيقونات صغيرة: متكبرهاش
    var src = t.currentSrc || t.src;
    if (!src) return;
    e.preventDefault();
    e.stopPropagation();
    open(src, t.getAttribute('alt') || '');
  }, true);

  function mark() {
    var imgs = document.querySelectorAll('img');
    for (var i = 0; i < imgs.length; i++) {
      var im = imgs[i];
      if (im.closest && im.closest(SKIP)) continue;
      if (im.closest && im.closest('#mzkZoom')) continue;
      im.classList.add('mzkz-able');
    }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mark);
  } else {
    mark();
  }
  window.addEventListener('load', mark);
  setTimeout(mark, 1200);
})();

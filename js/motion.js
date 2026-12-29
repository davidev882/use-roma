/*!
 * Use Roma — movimento
 *   Entrada "moeda Roma" (1ª visita da sessão, só na home, pulável, máx. 1,5 s)
 *   Revelação por rolagem (IntersectionObserver), parallax leve, inclinação 3D
 *   (ponteiro preciso), frase que acende com a rolagem, moeda 3D que gira,
 *   e a peça que voa até a sacola.
 * Regras: só transform/opacity/clip-path; nada sequestra a rolagem;
 * prefers-reduced-motion desliga tudo; sem JS o CSS mostra o conteúdo sozinho.
 *
 *   Roma.motion.flyToCart(imgOuRect) -> Promise
 *   Roma.motion.reveal(raiz)          observa elementos [data-reveal] novos
 *   Roma.motion.refresh(raiz)         liga revelação, inclinação e parallax em conteúdo novo
 *   Roma.on('intro:exit' | 'intro:done' | 'hero:start')
 */
(function (window, document) {
  'use strict';
  var Roma = window.Roma;
  var root = document.documentElement;
  var reduce = Roma.reducedMotion();
  var motion = (Roma.motion = Roma.motion || {});

  /* ================================================================== */
  /* Entrada da logo                                                     */
  /* 0–200 fundo · 200–1100 moeda (CSS) · 1100–1400 voo até o cabeçalho   */
  /* ================================================================== */
  function runIntro() {
    var intro = document.getElementById('intro');
    if (!intro) return false;
    var enabled = !(Roma.config.motion && Roma.config.motion.intro === false);
    var seen = Roma.store.session.get('intro', false);
    if (!enabled || seen || reduce || document.hidden || root.classList.contains('intro-seen') || root.classList.contains('no-intro')) {
      root.classList.add('intro-seen');
      if (intro.parentNode) intro.parentNode.removeChild(intro);
      return false;
    }

    var maxMs = (Roma.config.motion && Roma.config.motion.introMaxMs) || 1500;
    // Carga lenta: não sobra tempo para a moeda inteira dentro do limite.
    // Melhor não mostrar do que mostrar cortada (não marca como vista).
    if (performance.now() > maxMs - 700) {
      var drop = function () { root.classList.add('intro-seen'); if (intro.parentNode) intro.parentNode.removeChild(intro); };
      if (intro.animate) { var fade = intro.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }); fade.onfinish = drop; setTimeout(drop, 400); }
      else drop();
      return false;
    }
    var coin = intro.querySelector('.intro__coin');
    var stage = intro.querySelector('.intro__stage');
    var bg = intro.querySelector('.intro__bg');
    var skip = intro.querySelector('.intro__skip');
    var exiting = false;

    root.classList.add('intro-running');
    root.classList.add('is-locked');

    function cleanup() {
      root.classList.remove('intro-running');
      root.classList.add('intro-seen');
      if (!Roma.dialog.isOpen()) root.classList.remove('is-locked');
      if (intro.parentNode) intro.parentNode.removeChild(intro);
      document.removeEventListener('keydown', onKey, true);
      window.removeEventListener('wheel', onSkip);
      window.removeEventListener('touchmove', onSkip);
      Roma.emit('intro:done');
    }

    function exit(fast) {
      if (exiting) return;
      exiting = true;
      clearTimeout(failsafe);
      Roma.store.session.set('intro', 1);
      intro.classList.add('is-leaving');
      Roma.emit('intro:exit', { skipped: !!fast });

      var target = document.querySelector('.site-header__logo img');
      var to = target && target.getBoundingClientRect();
      var visible = to && to.width > 0 && to.bottom > 0 && to.top < window.innerHeight;
      if (fast || !visible || !stage || !stage.animate) {
        if (intro.animate) {
          var f = intro.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: 'linear', fill: 'forwards' });
          f.onfinish = cleanup;
          setTimeout(cleanup, 400);
        } else cleanup();
        return;
      }
      // FLIP: a moeda pousa exatamente no logo do cabeçalho
      if (coin) coin.style.animation = 'none';
      var from = stage.getBoundingClientRect();
      var dx = (to.left + to.width / 2) - (from.left + from.width / 2);
      var dy = (to.top + to.height / 2) - (from.top + from.height / 2);
      var s = to.width / from.width;
      // performance.now() conta desde o início da navegação: o total não passa do limite
      var dur = Math.max(200, Math.min(300, maxMs - performance.now()));
      var fly = stage.animate([
        { transform: 'translate3d(0,0,0) scale(1) rotate(0deg)' },
        { transform: 'translate3d(' + dx + 'px,' + dy + 'px,0) scale(' + s + ') rotate(-360deg)' },
      ], { duration: dur, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', fill: 'forwards' });
      if (bg) bg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: dur * 0.9, easing: 'linear', fill: 'forwards' });
      Roma.$$('.intro__ring, .intro__shadow', intro).forEach(function (el) { el.style.opacity = '0'; });
      fly.onfinish = cleanup;
      setTimeout(cleanup, dur + 250);
    }

    function onKey(e) {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
        e.preventDefault();
        exit(true);
      }
    }
    function onSkip() { exit(true); }

    intro.addEventListener('click', function () { exit(true); });
    if (skip) skip.addEventListener('click', function (e) { e.stopPropagation(); exit(true); });
    document.addEventListener('keydown', onKey, true);
    window.addEventListener('wheel', onSkip, { passive: true });
    window.addEventListener('touchmove', onSkip, { passive: true });

    // a moeda termina em ~1100 ms (CSS); o voo cabe no limite de 1,5 s
    if (coin) coin.addEventListener('animationend', function (e) { if (e.animationName === 'ur-coin-enter') exit(false); });
    var failsafe = setTimeout(function () { exit(false); }, Math.max(150, (maxMs - 300) - performance.now()));
    return true;
  }

  /* ================================================================== */
  /* Hero: letras sobem quando a moeda sai (ou logo ao carregar)          */
  /* ================================================================== */
  function startHero() {
    var heroes = Roma.$$('.hero');
    if (!heroes.length) return;
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        heroes.forEach(function (el) { el.classList.add('is-in'); });
        Roma.emit('hero:start');
      });
    });
  }

  /* ================================================================== */
  /* Revelação por rolagem                                               */
  /* ================================================================== */
  var io = null;
  function stagger(scope) {
    Roma.$$('[data-reveal-group]', scope).forEach(function (g) {
      Roma.$$('[data-reveal]', g).forEach(function (el, i) {
        if (!el.style.getPropertyValue('--i')) el.style.setProperty('--i', String(i % 8));
      });
    });
  }
  motion.reveal = function (scope) {
    scope = scope || document;
    stagger(scope);
    var els = Roma.$$('[data-reveal]:not(.is-in)', scope);
    if (scope.matches && scope.matches('[data-reveal]:not(.is-in)')) els.push(scope);
    if (!io) { els.forEach(function (el) { el.classList.add('is-in'); }); return; }
    els.forEach(function (el) {
      // O Chrome aplica o clip-path do próprio alvo no cálculo de interseção:
      // com a máscara fechada (inset 100%) o alvo nunca "aparece". Observa o pai.
      var watch = el.getAttribute('data-reveal') === 'mask' && el.parentElement ? el.parentElement : el;
      watch._revealEls = watch._revealEls || [];
      if (watch._revealEls.indexOf(el) < 0) watch._revealEls.push(el);
      io.observe(watch);
    });
  };
  function initReveal() {
    if (!reduce && 'IntersectionObserver' in window) {
      io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          (en.target._revealEls || [en.target]).forEach(function (el) { el.classList.add('is-in'); });
          en.target._revealEls = null;
          io.unobserve(en.target);
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    }
    motion.reveal(document);
    root.classList.add('motion-ready');
  }

  /* ================================================================== */
  /* Rolagem: um único listener com rAF para parallax, frase e moeda      */
  /* ================================================================== */
  var scrollTasks = [];
  var vh = window.innerHeight;
  var tick = Roma.raf(function () { for (var i = 0; i < scrollTasks.length; i++) scrollTasks[i](); });
  function onScroll(fn) {
    if (!scrollTasks.length) {
      window.addEventListener('scroll', tick, { passive: true });
      window.addEventListener('resize', function () { vh = window.innerHeight; tick(); });
    }
    scrollTasks.push(fn);
    fn();
  }

  // [data-parallax="0.1"] desloca o elemento conforme a posição do contêiner
  var parallaxItems = [];
  function bindParallax(scope) {
    if (reduce) return;
    var fresh = Roma.$$('[data-parallax]', scope).filter(function (el) { return !el._parallax; });
    if (!fresh.length) return;
    fresh.forEach(function (el) { el._parallax = true; parallaxItems.push(el); });
    if (parallaxItems.length === fresh.length) {
      onScroll(function () {
        parallaxItems.forEach(function (el) {
          var box = el.parentElement.getBoundingClientRect();
          if (box.bottom < -200 || box.top > vh + 200) return;
          var speed = parseFloat(el.getAttribute('data-parallax')) || 0.1;
          var offset = (box.top + box.height / 2 - vh / 2) * -speed;
          el.style.transform = 'translate3d(0,' + offset.toFixed(1) + 'px,0)';
        });
      });
    } else tick();
  }

  // [data-marquee="0.4"]: letreiro que corre com a rolagem (não se move sozinho)
  function initMarquee() {
    Roma.$$('[data-marquee]').forEach(function (m) {
      var track = m.querySelector('.marquee__track');
      if (!track) return;
      var speed = parseFloat(m.getAttribute('data-marquee')) || 0.4;
      var groupW = 0;
      var measure = function () { var g = track.firstElementChild; groupW = g ? g.getBoundingClientRect().width : 0; };
      measure();
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { measure(); tick(); });
      window.addEventListener('resize', Roma.raf(measure));
      if (reduce) return;
      onScroll(function () {
        var r = m.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh || !groupW) return;
        var dir = m.getAttribute('data-marquee-dir') === 'right' ? 1 : -1;
        var x = (window.scrollY * speed) % groupW;
        track.style.transform = 'translate3d(' + (dir < 0 ? -x : x - groupW).toFixed(1) + 'px,0,0)';
        m.style.setProperty('--spin', (window.scrollY * 0.35).toFixed(1) + 'deg');
      });
    });
  }

  // [data-statement]: palavras acendem conforme a frase atravessa a tela
  function splitWords(el) {
    if (el._split) return Roma.$$('.statement__word', el);
    el._split = true;
    var text = el.textContent.replace(/\s+/g, ' ').trim();
    var visual = Roma.h('span', { attrs: { 'aria-hidden': 'true' } });
    var walk = function (node, into) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          child.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) into.appendChild(document.createTextNode(' '));
            else into.appendChild(Roma.h('span.statement__word', part));
          });
        } else if (child.nodeType === 1) {
          var copy = child.cloneNode(false);
          into.appendChild(copy);
          walk(child, copy);
        }
      });
    };
    walk(el, visual);
    Roma.clear(el);
    el.appendChild(Roma.h('span.u-sr-only', text));
    el.appendChild(visual);
    return Roma.$$('.statement__word', el);
  }
  function initStatements() {
    Roma.$$('[data-statement]').forEach(function (el) {
      var words = splitWords(el);
      if (reduce || !words.length) return;
      onScroll(function () {
        var r = el.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        var start = vh * 0.88, end = vh * 0.3;
        var p = Roma.clamp((start - r.top) / (r.height + start - end), 0, 1);
        var n = Math.round(p * words.length);
        for (var i = 0; i < words.length; i++) words[i].classList.toggle('is-lit', i < n);
      });
    });
  }

  // [data-coin]: moeda 3D gira com a rolagem e segue o ponteiro
  function initCoins() {
    if (reduce) return;
    Roma.$$('[data-coin]').forEach(function (coin) {
      var body = coin.querySelector('.coin3d__body');
      if (!body) return;
      var px = 0, py = 0;
      var update = function () {
        var r = coin.getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh + 100) return;
        var p = Roma.clamp((vh - r.top) / (vh + r.height), 0, 1);
        body.style.setProperty('--ry', (p * 540 - 90 + px * 24).toFixed(1) + 'deg');
        body.style.setProperty('--rx', (py * -16 + (p - 0.5) * 10).toFixed(1) + 'deg');
      };
      onScroll(update);
      if (Roma.finePointer()) {
        var zone = coin.closest('section') || coin;
        zone.addEventListener('pointermove', function (e) {
          var r = coin.getBoundingClientRect();
          px = Roma.clamp((e.clientX - (r.left + r.width / 2)) / (r.width * 2), -1, 1);
          py = Roma.clamp((e.clientY - (r.top + r.height / 2)) / (r.height * 2), -1, 1);
          tick();
        });
        zone.addEventListener('pointerleave', function () { px = 0; py = 0; tick(); });
      }
    });
  }

  /* ================================================================== */
  /* Inclinação 3D (4–6°, só com mouse/caneta)                            */
  /* ================================================================== */
  function bindTilt(scope) {
    if (reduce || !Roma.finePointer()) return;
    Roma.$$('[data-tilt]', scope).forEach(function (el) {
      if (el._tilt) return;
      el._tilt = true;
      var max = Roma.clamp(parseFloat(el.getAttribute('data-tilt')) || 5, 2, 6);
      var frame = null;
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5;
        var y = (e.clientY - r.top) / r.height - 0.5;
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(function () {
          el.classList.add('is-tilting');
          el.style.transform = 'perspective(1000px) rotateX(' + (-y * max * 2).toFixed(2) + 'deg) rotateY(' + (x * max * 2).toFixed(2) + 'deg)';
          el.style.setProperty('--mx', ((x + 0.5) * 100).toFixed(1) + '%');
          el.style.setProperty('--my', ((y + 0.5) * 100).toFixed(1) + '%');
        });
      });
      el.addEventListener('pointerleave', function () {
        cancelAnimationFrame(frame);
        el.classList.remove('is-tilting');
        el.style.transform = '';
      });
    });
  }

  /* ================================================================== */
  /* A peça voa até a sacola                                             */
  /* ================================================================== */
  motion.flyToCart = function (source) {
    return new Promise(function (resolve) {
      var rect = null, src = null;
      if (source && source.getBoundingClientRect) { rect = source.getBoundingClientRect(); src = source.currentSrc || source.src; }
      else if (source && source.rect) { rect = source.rect; src = source.src; }
      var header = Roma.$('.site-header');
      var hiddenShift = header && header.classList.contains('is-hidden') ? header.offsetHeight : 0;
      if (header) header.classList.remove('is-hidden');
      var target = Roma.$$('.site-header [data-cart-open]').find(function (el) { return el.getBoundingClientRect().width > 0; });
      if (reduce || !target || !rect || !rect.width || !src || !document.body.animate) return resolve();
      var t = target.getBoundingClientRect();
      var tx = t.left + t.width / 2, ty = t.top + t.height / 2 + hiddenShift;
      var w = Math.min(rect.width, 200), hh = w * (rect.height / rect.width);
      var x0 = rect.left + (rect.width - w) / 2, y0 = rect.top + (rect.height - hh) / 2;
      var clone = Roma.h('img.fly-clone', { src: src, alt: '', style: { left: x0 + 'px', top: y0 + 'px', width: w + 'px', height: hh + 'px' } });
      document.body.appendChild(clone);
      var dx = tx - (x0 + w / 2), dy = ty - (y0 + hh / 2);
      var anim = clone.animate([
        { transform: 'translate(0,0) scale(1) rotate(0deg)', opacity: 1, borderRadius: '4px' },
        { transform: 'translate(' + (dx * 0.45).toFixed(1) + 'px,' + (dy * 0.45 - 70).toFixed(1) + 'px) scale(0.5) rotate(-8deg)', opacity: 1, offset: 0.5 },
        { transform: 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px) scale(0.06) rotate(-16deg)', opacity: 0.5, borderRadius: '50%' },
      ], { duration: 620, easing: 'cubic-bezier(0.5, 0, 0.2, 1)', fill: 'forwards' });
      var done = false;
      var finish = function () {
        if (done) return;
        done = true;
        if (clone.parentNode) clone.parentNode.removeChild(clone);
        target.classList.remove('is-catching');
        void target.offsetWidth;
        target.classList.add('is-catching');
        resolve();
      };
      anim.onfinish = finish;
      anim.oncancel = finish;
      setTimeout(finish, 900);
    });
  };

  motion.refresh = function (scope) {
    scope = scope || document;
    motion.reveal(scope);
    bindTilt(scope);
    bindParallax(scope);
  };

  /* ================================================================== */
  /* Início                                                              */
  /* ================================================================== */
  Roma.ready(function () {
    var playing = runIntro();
    if (playing) Roma.on('intro:exit', startHero);
    else startHero();
    initReveal();
    bindParallax(document);
    initMarquee();
    initStatements();
    initCoins();
    bindTilt(document);
  });
})(window, document);

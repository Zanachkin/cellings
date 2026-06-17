/* ============================================================
   RIM·BEL — motion (GSAP/ScrollTrigger) + калькулятор.
   Всё с graceful-фолбэком: без библиотек контент остаётся виден.
   ============================================================ */
(function () {
  'use strict';

  const onReady = (fn) =>
    document.readyState !== 'loading' ? fn() : document.addEventListener('DOMContentLoaded', fn);

  onReady(function () {
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = matchMedia('(pointer: fine)').matches;
    const hasGSAP = !!(window.gsap && window.ScrollTrigger);
    if (hasGSAP) gsap.registerPlugin(ScrollTrigger);

    /* --- Hero: построчный reveal заголовка --- */
    requestAnimationFrame(() => document.body.classList.add('is-ready'));

    /* --- Якорные ссылки (нативный плавный переход) --- */
    document.querySelectorAll('a[href^="#"]').forEach((a) => {
      a.addEventListener('click', (e) => {
        const id = a.getAttribute('href');
        if (id.length < 2) return;
        const el = document.querySelector(id);
        if (!el) return;
        e.preventDefault();
        el.scrollIntoView({ behavior: 'smooth' });
      });
    });

    /* --- Липкая шапка --- */
    const header = document.getElementById('header');
    const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    /* --- Мобильное меню --- */
    const burger = document.getElementById('burger');
    const menu = document.getElementById('navMenu');
    if (burger && menu) {
      burger.addEventListener('click', () => {
        const open = menu.classList.toggle('is-open');
        burger.classList.toggle('is-open', open);
        burger.setAttribute('aria-expanded', String(open));
      });
      menu.querySelectorAll('a').forEach((a) =>
        a.addEventListener('click', () => {
          menu.classList.remove('is-open');
          burger.classList.remove('is-open');
          burger.setAttribute('aria-expanded', 'false');
        })
      );
    }

    /* ============ Split заголовков на слова ============ */
    const splitWords = (el) => {
      const nodes = Array.from(el.childNodes);
      el.innerHTML = '';
      nodes.forEach((node) => {
        if (node.nodeType === 3) {
          const parts = node.textContent.split(/(\s+)/);
          parts.forEach((p) => {
            if (p.trim() === '') { el.appendChild(document.createTextNode(p)); return; }
            const mask = document.createElement('span');
            mask.className = 'w-mask';
            const w = document.createElement('span');
            w.className = 'w';
            w.textContent = p;
            mask.appendChild(w);
            el.appendChild(mask);
          });
        } else {
          el.appendChild(node);
        }
      });
    };
    document.querySelectorAll('.split').forEach(splitWords);

    /* ============ GSAP-анимации ============ */
    if (hasGSAP && !reduceMotion) {
      // reveal слов в заголовках
      document.querySelectorAll('.split').forEach((el) => {
        const words = el.querySelectorAll('.w');
        if (!words.length) return;
        gsap.set(words, { yPercent: 115 });
        gsap.to(words, {
          yPercent: 0, duration: 0.9, ease: 'power3.out', stagger: 0.05,
          scrollTrigger: { trigger: el, start: 'top 88%' },
        });
      });

      // параллакс hero
      const img = document.querySelector('[data-parallax]');
      if (img) gsap.to(img, { yPercent: -10, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
      // римские цифры MMVIII (2008) едут горизонтально, пока скроллишь hero
      const wm = document.querySelector('[data-parallax-slow]');
      if (wm) gsap.fromTo(wm, { xPercent: 6 }, { xPercent: -48, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.6 } });

      // горизонтальная pinned-галерея «Наши работы»
      const works = document.getElementById('works');
      const track = document.getElementById('worksTrack');
      const vp = works && works.querySelector('.works__viewport');
      if (works && track && vp && matchMedia('(min-width:900px)').matches) {
        works.classList.add('is-pinned');
        gsap.to(track, {
          x: () => -(track.scrollWidth - vp.clientWidth),
          ease: 'none',
          scrollTrigger: {
            trigger: works, start: 'top top',
            end: () => '+=' + (track.scrollWidth - vp.clientWidth),
            pin: true, scrub: 0.4, anticipatePin: 1, invalidateOnRefresh: true,
          },
        });
      }

      // пересчёт после загрузки шрифтов/картинок
      window.addEventListener('load', () => ScrollTrigger.refresh());
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
    }

    /* --- Reveal [data-rv] (работает и без GSAP) --- */
    const rv = document.querySelectorAll('[data-rv]');
    if (reduceMotion || !('IntersectionObserver' in window)) {
      rv.forEach((e) => e.classList.add('is-visible'));
    } else {
      const io = new IntersectionObserver(
        (ents, o) => ents.forEach((en) => {
          if (en.isIntersecting) {
            const d = en.target.getAttribute('data-rv-delay');
            if (d) en.target.style.transitionDelay = d + 'ms';
            en.target.classList.add('is-visible');
            o.unobserve(en.target);
          }
        }),
        { threshold: 0.12, rootMargin: '0px 0px -8% 0px' }
      );
      rv.forEach((e) => io.observe(e));
    }

    /* --- Count-up --- */
    const counters = document.querySelectorAll('[data-count]');
    const animateCount = (el) => {
      const target = parseFloat(el.getAttribute('data-count'));
      if (reduceMotion || el.hasAttribute('data-plain')) { el.textContent = target; return; }
      const dur = 1300, start = performance.now();
      const step = (now) => {
        const p = Math.min((now - start) / dur, 1);
        el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    if ('IntersectionObserver' in window) {
      const cio = new IntersectionObserver(
        (ents, o) => ents.forEach((en) => { if (en.isIntersecting) { animateCount(en.target); o.unobserve(en.target); } }),
        { threshold: 0.6 }
      );
      counters.forEach((c) => cio.observe(c));
    } else counters.forEach((c) => (c.textContent = c.getAttribute('data-count')));

    /* ============ Marquee с ускорением от скролла ============ */
    const mq = document.getElementById('marquee');
    if (mq && !reduceMotion) {
      let x = 0, half = mq.scrollWidth / 2, last = performance.now();
      let nativeVel = 0, prevY = window.scrollY;
      window.addEventListener('scroll', () => { const y = window.scrollY; nativeVel = y - prevY; prevY = y; }, { passive: true });
      window.addEventListener('resize', () => { half = mq.scrollWidth / 2; });
      const step = (now) => {
        const dt = Math.min((now - last) / 16.67, 3); last = now;
        const lv = Math.abs(nativeVel);
        const speed = 0.5 + Math.min(lv * 0.12, 7);
        x -= speed * dt;
        if (-x >= half) x += half;
        mq.style.transform = 'translateX(' + x + 'px)';
        nativeVel *= 0.85;
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }

    /* ============ Кастомный курсор + magnetic ============ */
    const cursor = document.getElementById('cursor');
    if (cursor && finePointer && !reduceMotion) {
      let cx = innerWidth / 2, cy = innerHeight / 2, tx = cx, ty = cy;
      window.addEventListener('mousemove', (e) => { tx = e.clientX; ty = e.clientY; cursor.classList.add('is-active'); });
      const loop = () => {
        cx += (tx - cx) * 0.18; cy += (ty - cy) * 0.18;
        cursor.style.transform = 'translate(' + cx + 'px,' + cy + 'px) translate(-50%,-50%)';
        requestAnimationFrame(loop);
      };
      loop();
      document.querySelectorAll('[data-cursor]').forEach((el) => {
        el.addEventListener('mouseenter', () => cursor.classList.add('is-hover'));
        el.addEventListener('mouseleave', () => cursor.classList.remove('is-hover'));
      });
      document.querySelectorAll('[data-magnetic]').forEach((el) => {
        el.addEventListener('mousemove', (e) => {
          const r = el.getBoundingClientRect();
          const mx = e.clientX - (r.left + r.width / 2);
          const my = e.clientY - (r.top + r.height / 2);
          el.style.transform = 'translate(' + mx * 0.25 + 'px,' + my * 0.4 + 'px)';
        });
        el.addEventListener('mouseleave', () => { el.style.transform = ''; });
      });
    }

    /* ============ Модалка ============ */
    const modal = document.getElementById('modal');
    const openModal = () => {
      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
    };
    const closeModal = () => {
      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    };
    document.querySelectorAll('[data-open-modal]').forEach((b) => b.addEventListener('click', openModal));
    document.querySelectorAll('[data-close-modal]').forEach((b) => b.addEventListener('click', closeModal));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && modal.classList.contains('is-open')) closeModal(); });

    /* ============ Маска телефона ============ */
    const formatPhone = (v) => {
      let d = v.replace(/\D/g, '');
      if (d.startsWith('375')) d = d.slice(3);
      d = d.slice(0, 9);
      let out = '+375';
      if (d.length) out += ' (' + d.slice(0, 2);
      if (d.length >= 2) out += ')';
      if (d.length > 2) out += ' ' + d.slice(2, 5);
      if (d.length > 5) out += '-' + d.slice(5, 7);
      if (d.length > 7) out += '-' + d.slice(7, 9);
      return out;
    };
    document.querySelectorAll('input[type="tel"]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const atEnd = inp.selectionStart === inp.value.length;
        inp.value = formatPhone(inp.value);
        if (atEnd) inp.setSelectionRange(inp.value.length, inp.value.length);
      });
    });

    /* ============ Калькулятор ============ */
    const form = document.getElementById('calcForm');
    const LAMP_PRICE = 25, CURTAIN_PRICE = 30; // условно, руб/шт
    const fmt = (n) => new Intl.NumberFormat('ru-RU').format(Math.round(n)) + ' руб';

    const readForm = () => {
      const [fabricName, fabricRate] = (document.getElementById('fabric').value || '|0').split('|');
      const area = parseFloat(document.getElementById('area').value) || 0;
      const lamps = parseInt(document.getElementById('lamps').value, 10) || 0;
      const curtains = parseInt(document.getElementById('curtains').value, 10) || 0;
      const sFabric = area * parseFloat(fabricRate);
      const sLamps = lamps * LAMP_PRICE;
      const sCurtains = curtains * CURTAIN_PRICE;
      return {
        fabricName, fabricRate: parseFloat(fabricRate), area, lamps, curtains,
        sFabric, sLamps, sCurtains, total: sFabric + sLamps + sCurtains,
        name: document.getElementById('cname').value.trim(),
        phone: document.getElementById('cphone').value.trim(),
      };
    };

    const recalc = () => {
      const d = readForm();
      document.getElementById('sumFabric').textContent = d.area ? fmt(d.sFabric) : '—';
      document.getElementById('sumLamps').textContent = d.lamps ? fmt(d.sLamps) : '—';
      document.getElementById('sumCurtains').textContent = d.curtains ? fmt(d.sCurtains) : '—';
      document.getElementById('sumTotal').textContent = d.total ? fmt(d.total) : '— руб';
    };
    form.addEventListener('input', recalc);
    recalc();

    const buildText = (d) => [
      'ЗАЯВКА НА НАТЯЖНОЙ ПОТОЛОК — RIM·BEL',
      '====================================',
      'Дата: ' + new Date().toLocaleString('ru-RU'),
      '',
      'Имя:         ' + (d.name || '—'),
      'Телефон:     ' + (d.phone || '—'),
      '',
      'Площадь:     ' + d.area + ' м²',
      'Полотно:     ' + d.fabricName + ' (' + d.fabricRate + ' руб/м²)',
      'Светильники: ' + d.lamps + ' шт',
      'Карнизы:     ' + d.curtains + ' шт',
      '',
      '--- Предварительный расчёт (условные тарифы) ---',
      'Полотно:     ' + fmt(d.sFabric),
      'Светильники: ' + fmt(d.sLamps),
      'Карнизы:     ' + fmt(d.sCurtains),
      'ИТОГО ≈      ' + fmt(d.total),
      '',
      'Цена предварительная. Точная — после бесплатного замера. Перезвонит Владимир.',
    ].join('\r\n');

    const validate = (d) => {
      if (!d.area) return 'Укажите площадь потолка.';
      if (d.phone.replace(/\D/g, '').length < 11) return 'Укажите корректный телефон.';
      return '';
    };
    const msg = document.getElementById('calcMsg');
    const setMsg = (t, ok) => { msg.textContent = t; msg.className = 'form-msg ' + (ok ? 'is-ok' : 'is-err'); };

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const d = readForm();
      const err = validate(d);
      if (err) return setMsg(err, false);
      const blob = new Blob([buildText(d)], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'Заявка_RIM-BEL_' + new Date().toISOString().slice(0, 10) + '.txt';
      document.body.appendChild(a); a.click(); a.remove();
      URL.revokeObjectURL(url);
      setMsg('Файл заявки сохранён. Отправьте его Владимиру в Viber или на почту.', true);
    });

    document.getElementById('sendMail').addEventListener('click', () => {
      const d = readForm();
      const err = validate(d);
      if (err) return setMsg(err, false);
      const subject = encodeURIComponent('Заявка на натяжной потолок — ' + (d.name || d.phone));
      const body = encodeURIComponent(buildText(d));
      window.location.href = 'mailto:rim.bel.gomel@yandex.ru?subject=' + subject + '&body=' + body;
      setMsg('Открываем почтовый клиент с заполненной заявкой…', true);
    });

    /* --- Модальная форма --- */
    const modalForm = document.getElementById('modalForm');
    if (modalForm) {
      modalForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const phone = document.getElementById('mphone').value.trim();
        const mMsg = document.getElementById('modalMsg');
        if (phone.replace(/\D/g, '').length < 11) {
          mMsg.textContent = 'Укажите корректный телефон.';
          mMsg.className = 'form-msg is-err';
          return;
        }
        mMsg.textContent = 'Спасибо! Перезвоним в рабочее время (8:00–20:00).';
        mMsg.className = 'form-msg is-ok';
        modalForm.reset();
      });
    }
  });
})();

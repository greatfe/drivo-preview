// Drivo(임시) 소개 페이지 미리보기 동작
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- 미리보기 색 바꾸기 ---- */
  const saved = localStorage.getItem('drivo-theme');
  if (saved) document.documentElement.dataset.theme = saved;
  $$('[data-set-theme]').forEach((b) => {
    b.classList.toggle('is-on', b.dataset.setTheme === document.documentElement.dataset.theme);
    b.addEventListener('click', () => {
      document.documentElement.dataset.theme = b.dataset.setTheme;
      localStorage.setItem('drivo-theme', b.dataset.setTheme);
      $$('[data-set-theme]').forEach((x) => x.classList.toggle('is-on', x === b));
    });
  });

  /* ---- 머리 메뉴 ---- */
  const nav = $('.nav');
  const onScrollNav = () => {
    nav.classList.toggle('is-scrolled', scrollY > 8);
    $$('[data-mega].is-open').forEach((i) => { i.classList.remove('is-open'); $('.menu__btn', i).setAttribute('aria-expanded', 'false'); });
  };
  addEventListener('scroll', onScrollNav, { passive: true });
  onScrollNav();

  $$('[data-mega]').forEach((item) => {
    const btn = $('.menu__btn', item);
    let t;
    const open = () => { clearTimeout(t); $$('[data-mega]').forEach((o) => o !== item && close(o)); item.classList.add('is-open'); btn.setAttribute('aria-expanded', 'true'); };
    const close = (el = item) => { el.classList.remove('is-open'); $('.menu__btn', el).setAttribute('aria-expanded', 'false'); };
    item.addEventListener('mouseenter', open);
    item.addEventListener('mouseleave', () => { t = setTimeout(() => close(), 120); });
    btn.addEventListener('click', () => (item.classList.contains('is-open') ? close() : open()));
    $$('a', item).forEach((a) => a.addEventListener('click', () => close()));
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') $$('[data-mega].is-open').forEach((i) => i.classList.remove('is-open')); });

  /* ---- 첫 화면: 지도 위를 달리는 차량 ---- */
  const svgNS = 'http://www.w3.org/2000/svg';
  const vehLayer = $('#vehicles');
  const roads = ['r1', 'r2', 'r3', 'r4'].map((id) => document.getElementById(id));
  const cars = [];
  const fleet = [
    { road: 0, t: 0.05, speed: 0.045 }, { road: 0, t: 0.55, speed: 0.04 },
    { road: 1, t: 0.2, speed: 0.05 }, { road: 1, t: 0.7, speed: 0.035 },
    { road: 2, t: 0.35, speed: 0.04 }, { road: 2, t: 0.8, speed: 0.05 },
    { road: 3, t: 0.1, speed: 0.03 }, { road: 3, t: 0.6, speed: 0.045 },
  ];
  fleet.forEach((f, i) => {
    const g = document.createElementNS(svgNS, 'g');
    const halo = document.createElementNS(svgNS, 'circle');
    halo.setAttribute('r', '18'); halo.setAttribute('class', 'veh-halo');
    const c = document.createElementNS(svgNS, 'circle');
    c.setAttribute('r', '8'); c.setAttribute('class', i % 4 === 3 ? 'veh veh--idle' : 'veh');
    g.append(halo, c); vehLayer.append(g);
    cars.push({ ...f, g, len: roads[f.road].getTotalLength(), idle: i % 4 === 3 });
  });
  const placeCars = (dt) => {
    cars.forEach((car) => {
      if (!car.idle) car.t = (car.t + car.speed * dt) % 1;
      const p = roads[car.road].getPointAtLength(car.t * car.len);
      car.g.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`);
    });
  };
  placeCars(0);
  if (!reduceMotion) {
    let last = performance.now();
    const loop = (now) => { placeCars(Math.min((now - last) / 1000, 0.05)); last = now; requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }

  /* ---- 하루 이야기: 스크롤에 따라 장면 전환 ---- */
  const story = $('#story');
  const steps = $$('.story__step');
  const scenes = $$('.scene');
  const bar = $('#storyBar');
  let current = 0;
  const setScene = (n) => {
    if (n === current) return;
    current = n;
    steps.forEach((s, i) => { s.classList.toggle('is-on', i === n); s.classList.toggle('is-past', i < n); });
    scenes.forEach((s, i) => { s.classList.toggle('is-on', i === n); s.classList.toggle('is-past', i < n); });
  };
  const onStory = () => {
    const r = story.getBoundingClientRect();
    const total = story.offsetHeight - innerHeight;
    if (total <= 0) return;
    const p = Math.min(Math.max(-r.top / total, 0), 0.9999);
    bar.style.width = `${(p * 100).toFixed(1)}%`;
    setScene(Math.floor(p * steps.length));
  };
  addEventListener('scroll', onStory, { passive: true });
  addEventListener('resize', onStory);
  onStory();

  // 장면 1의 경과 시간
  let sec = 12;
  setInterval(() => { sec++; const el = $('.tick'); if (el) el.textContent = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`; }, 1000);

  /* ---- 기능 영상: 화면에 보일 때만 재생, 누르면 멈춤 ---- */
  const videos = $$('[data-video]');
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      e.target.classList.toggle('in-view', e.isIntersecting || e.target.classList.contains('in-view'));
      e.target.classList.toggle('playing', e.isIntersecting && !reduceMotion);
    });
  }, { threshold: 0.35 });
  videos.forEach((v) => {
    io.observe(v);
    const durText = $('.video__time', v).textContent; // 0:07
    const dur = parseInt(durText.split(':')[1], 10) || 6;
    v.style.setProperty('--dur', `${dur}s`);
    v.style.cursor = 'pointer';
    v.title = '눌러서 멈추기/재생';
    v.addEventListener('click', () => {
      v.classList.toggle('is-paused');
      $('.video__state', v).textContent = v.classList.contains('is-paused') ? '일시 정지' : '재생 중';
    });
  });

  // 미분류 km 숫자 줄어들기
  const count = $('.count');
  if (count) {
    const from = +count.dataset.from, to = +count.dataset.to;
    const vid = count.closest('[data-video]');
    let start = null;
    const run = (now) => {
      if (vid.classList.contains('playing') && !vid.classList.contains('is-paused')) {
        if (start === null) start = now;
        const t = ((now - start) / 5000) % 1;
        const k = t < 0.5 ? 0 : Math.min((t - 0.5) / 0.15, 1);
        count.textContent = Math.round(from + (to - from) * k);
      }
      requestAnimationFrame(run);
    };
    requestAnimationFrame(run);
  }

  /* ---- 관리자 화면: 마우스 따라 기울기 ---- */
  const wrap = $('.tilt-wrap');
  const tilt = $('[data-tilt]');
  const floats = $$('.float-card');
  if (wrap && tilt && !reduceMotion) {
    wrap.addEventListener('mousemove', (e) => {
      const r = tilt.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      tilt.style.setProperty('--ry', `${((x - 0.5) * 14).toFixed(2)}deg`);
      tilt.style.setProperty('--rx', `${((0.5 - y) * 10).toFixed(2)}deg`);
      tilt.style.setProperty('--gx', `${(x * 100).toFixed(1)}%`);
      tilt.style.setProperty('--gy', `${(y * 100).toFixed(1)}%`);
      floats.forEach((f) => {
        const d = +f.dataset.depth;
        f.style.transform = `translate(${((x - 0.5) * d).toFixed(1)}px, ${((y - 0.5) * d).toFixed(1)}px)`;
      });
    });
    wrap.addEventListener('mouseleave', () => {
      ['--rx', '--ry', '--gx', '--gy'].forEach((p) => tilt.style.removeProperty(p));
      floats.forEach((f) => (f.style.transform = ''));
    });
  }

  // 고객 유형 카드: 마우스 위치에 은은한 빛
  $$('[data-tilt-soft]').forEach((card) => {
    card.addEventListener('mousemove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--gx', `${e.clientX - r.left}px`);
      card.style.setProperty('--gy', `${e.clientY - r.top}px`);
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = `translateY(-4px) rotateX(${(-y * 4).toFixed(2)}deg) rotateY(${(x * 4).toFixed(2)}deg)`;
    });
    card.addEventListener('mouseleave', () => (card.style.transform = ''));
  });

  /* ---- 상담 신청(미리보기: 전송 안 함) ---- */
  const form = $('#contactForm');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const note = $('#formNote');
    note.textContent = '미리보기라 전송하지 않았습니다. 실제 페이지에서는 여기서 접수됩니다.';
    note.classList.add('is-done');
  });
})();

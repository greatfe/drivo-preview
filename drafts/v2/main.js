// 시안 2 · 관리자용 관제 콘솔 미리보기 동작
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;

  /* ---- 미리보기: 강조색 ---- */
  const saved = localStorage.getItem('drivo-accent-light');
  if (saved) root.dataset.accent = saved;
  $$('[data-set-accent]').forEach((b) => {
    b.classList.toggle('is-on', b.dataset.setAccent === root.dataset.accent);
    b.addEventListener('click', () => {
      root.dataset.accent = b.dataset.setAccent;
      localStorage.setItem('drivo-accent-light', b.dataset.setAccent);
      $$('[data-set-accent]').forEach((x) => x.classList.toggle('is-on', x === b));
    });
  });

  /* ---- 머리 메뉴 ---- */
  const nav = $('.nav');
  const closeMegas = () => $$('[data-mega].is-open').forEach((i) => { i.classList.remove('is-open'); $('.menu__btn', i).setAttribute('aria-expanded', 'false'); });
  $$('[data-mega]').forEach((item) => {
    const btn = $('.menu__btn', item);
    let t;
    const open = () => { clearTimeout(t); closeMegas(); item.classList.add('is-open'); btn.setAttribute('aria-expanded', 'true'); };
    item.addEventListener('mouseenter', open);
    item.addEventListener('mouseleave', () => { t = setTimeout(closeMegas, 120); });
    btn.addEventListener('click', () => (item.classList.contains('is-open') ? closeMegas() : open()));
    $$('a', item).forEach((a) => a.addEventListener('click', closeMegas));
  });
  addEventListener('keydown', (e) => e.key === 'Escape' && closeMegas());

  /* ---- 관제 화면: 시계 ---- */
  const clock = $('#clock');
  const tickClock = () => { const d = new Date(); clock.textContent = d.toTimeString().slice(0, 8); };
  tickClock(); setInterval(tickClock, 1000);

  /* ---- 관제 화면: 야간 지도 위 차량과 빛나는 궤적 ---- */
  const NS = 'http://www.w3.org/2000/svg';
  const roads = ['n1', 'n2', 'n3', 'n4', 'n5'].map((id) => document.getElementById(id));
  const trails = $('#nTrails'), carsG = $('#nCars');
  const cars = [
    { r: 0, t: 0.1, v: 0.05, sel: true }, { r: 1, t: 0.3, v: 0.06 }, { r: 2, t: 0.6, v: 0.045 },
    { r: 3, t: 0.2, v: 0.04, warn: true }, { r: 4, t: 0.5, v: 0.055 },
  ].map((c) => {
    const len = roads[c.r].getTotalLength();
    const trail = document.createElementNS(NS, 'path');
    trail.setAttribute('class', 'n-trail');
    trail.setAttribute('d', roads[c.r].getAttribute('d'));
    trail.style.strokeDasharray = `${len * 0.18} ${len}`;
    if (c.warn) trail.style.stroke = 'var(--warn)';
    trails.append(trail);
    const g = document.createElementNS(NS, 'g');
    const ring = document.createElementNS(NS, 'circle'); ring.setAttribute('r', c.sel ? 11 : 8); ring.setAttribute('class', `n-car${c.warn ? ' n-car--warn' : ''}`);
    const core = document.createElementNS(NS, 'circle'); core.setAttribute('r', 3.5); core.setAttribute('class', 'n-car-core');
    if (c.warn) core.style.fill = 'var(--warn)';
    g.append(ring, core); carsG.append(g);
    return { ...c, len, trail, g };
  });
  const pop = $('#pop'), mapBox = $('.c-map'), mapSvg = $('#nightMap');
  const draw = (dt) => {
    cars.forEach((c) => {
      c.t = (c.t + c.v * dt) % 1;
      const d = c.t * c.len;
      const p = roads[c.r].getPointAtLength(d);
      c.g.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`);
      c.trail.style.strokeDashoffset = `${-(d - c.len * 0.18)}`;
      if (c.sel && pop) {
        const m = mapSvg.getScreenCTM(); const b = mapBox.getBoundingClientRect();
        if (m) {
          const pt = mapSvg.createSVGPoint(); pt.x = p.x; pt.y = p.y; const s = pt.matrixTransform(m);
          pop.style.left = `${Math.min(Math.max(s.x - b.left + 18, 8), b.width - 210)}px`;
          pop.style.top = `${Math.min(Math.max(s.y - b.top - 40, 8), b.height - 130)}px`;
        }
      }
    });
  };
  draw(0);
  if (!reduce) { let last = performance.now(); const loop = (n) => { draw(Math.min((n - last) / 1000, 0.05)); last = n; requestAnimationFrame(loop); }; requestAnimationFrame(loop); }

  // 알림 목록에 새 항목이 들어옴
  const feed = $('#feed');
  const events = [
    ['warn', '78라 4411 근무 시간 외 운행 종료 · 14km'], ['', '12가 3456 고객사 도착'], ['', '21바 9012 주차 · 운행 1건 기록'],
    ['warn', '90마 3030 신호 없음 3시간'], ['', '34나 7788 개인 운행으로 분류됨'], ['', '56다 1020 정비 예약 완료'],
  ];
  let ei = 0;
  if (!reduce) setInterval(() => {
    const [cls, text] = events[ei++ % events.length];
    const li = document.createElement('li'); if (cls) li.className = cls;
    li.innerHTML = `<span class="mono">${new Date().toTimeString().slice(0, 5)}</span>${text}`;
    feed.prepend(li); while (feed.children.length > 5) feed.lastElementChild.remove();
  }, 3200);

  /* ---- 스크롤: 메뉴 테두리, 관제 화면 펴짐, 가로 카드 ---- */
  const consoleEl = $('#console');
  const flow = $('#problems'), track = $('#flowTrack'), fcards = $$('.fcard'), flowBar = $('#flowBar'), flowNum = $('#flowNum');
  const onScroll = () => {
    nav.classList.toggle('is-scrolled', scrollY > 8);
    closeMegas();
    // 관제 화면: 스크롤하면 기울기가 펴짐
    const r = consoleEl.getBoundingClientRect();
    const k = Math.min(Math.max(1 - (r.top - 120) / (innerHeight * 0.6), 0), 1);
    consoleEl.style.setProperty('--tilt', `${(24 * (1 - k)).toFixed(2)}deg`);
    consoleEl.style.setProperty('--sc', (0.94 + 0.06 * k).toFixed(3));
    consoleEl.style.setProperty('--fade', (0.8 * (1 - k)).toFixed(2));
    // 가로 카드
    if (innerWidth > 960) {
      const fr = flow.getBoundingClientRect();
      const total = flow.offsetHeight - innerHeight;
      const p = Math.min(Math.max(-fr.top / total, 0), 1);
      const max = track.scrollWidth - innerWidth;
      track.style.transform = `translateX(${(-max * p).toFixed(1)}px)`;
      flowBar.style.width = `${(p * 100).toFixed(1)}%`;
      const idx = Math.min(Math.floor(p * fcards.length), fcards.length - 1);
      fcards.forEach((c, i) => c.classList.toggle('is-on', i === idx));
      flowNum.textContent = String(idx + 1).padStart(2, '0');
    }
  };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* ---- 벤토: 마우스 따라 테두리 빛 ---- */
  const bento = $('#bentoGrid');
  bento.addEventListener('mousemove', (e) => {
    $$('.tile', bento).forEach((t) => {
      const r = t.getBoundingClientRect();
      t.style.setProperty('--mx', `${e.clientX - r.left}px`);
      t.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });

  // 가동률 격자: 14일 × 4대, 0인 칸은 미운행
  const heat = $('#heat');
  const fillHeat = () => {
    heat.innerHTML = '';
    for (let i = 0; i < 56; i++) {
      const cell = document.createElement('i');
      const row = Math.floor(i / 14);
      const zero = row === 3 && i % 14 > 10; // 맨 아래 차량이 최근 3일 미운행
      if (zero) cell.className = 'zero';
      else cell.style.setProperty('--o', (0.12 + Math.random() * 0.75).toFixed(2));
      heat.append(cell);
    }
  };
  fillHeat();
  if (!reduce) setInterval(() => $$('i:not(.zero)', heat).forEach((c) => c.style.setProperty('--o', (0.12 + Math.random() * 0.75).toFixed(2))), 2200);

  /* ---- 절약 계산기 ---- */
  const iCars = $('#iCars'), iMin = $('#iMin'), iWage = $('#iWage');
  const fmt = (n) => Math.round(n).toLocaleString('ko-KR');
  const calc = () => {
    [iCars, iMin, iWage].forEach((el) => el.style.setProperty('--p', `${((el.value - el.min) / (el.max - el.min)) * 100}%`));
    $('#vCars').textContent = iCars.value;
    $('#vMin').textContent = iMin.value;
    $('#vWage').textContent = fmt(+iWage.value);
    const hours = (iCars.value * iMin.value) / 60;
    $('#oHours').textContent = hours % 1 ? hours.toFixed(1) : hours;
    $('#oYear').textContent = fmt(hours * iWage.value * 12);
  };
  [iCars, iMin, iWage].forEach((el) => el.addEventListener('input', calc));
  calc();

  /* ---- 자주 묻는 질문: 하나만 열기 ---- */
  $$('.faq details').forEach((d) => d.addEventListener('toggle', () => { if (d.open) $$('.faq details').forEach((o) => o !== d && (o.open = false)); }));

  /* ---- 데모 신청(미리보기: 전송 안 함) ---- */
  $('#ctaForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const n = $('#ctaNote');
    n.textContent = '미리보기라 전송하지 않았습니다. 실제 페이지에서는 여기서 접수됩니다.';
    n.classList.add('is-done');
  });
})();

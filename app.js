/* ==========================================================================
   НИКИТА ДАНИЛЕНКО · ЛИЧНАЯ ФОНОТЕКА
   app.js — данные альбомов, 3D-движок фонотеки, Lenis и сценарии страницы.
   ========================================================================== */
(() => {
  'use strict';

  /* ───────────── Утилиты ───────────── */
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const easeOutCubic = t => 1 - Math.pow(1 - t, 3);
  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ───────────── Блокировка прокрутки (несколько причин сразу) ───────────── */
  const lock = (() => {
    const reasons = new Set();
    let lenis = null;
    const apply = () => {
      const locked = reasons.size > 0;
      root.classList.toggle('is-locked', locked);
      if (lenis) { if (locked) lenis.stop(); else lenis.start(); }
    };
    return {
      attach(instance) { lenis = instance; },
      add(reason) { reasons.add(reason); apply(); },
      remove(reason) { reasons.delete(reason); apply(); },
      has(reason) { return reasons.has(reason); }
    };
  })();

  /* ==========================================================================
     ФОНОТЕКА · ДАННЫЕ АЛЬБОМОВ
     Чтобы добавить альбом — допишите объект в массив: кейс, обложка и панель
     с медиа собираются автоматически.
     ========================================================================== */
  const ALBUMS = [
    {
      id: 'stage', code: 'ND–001', no: '001', cat: 'Видео', kind: 'Фрагмент со сцены',
      title: 'Но это не я!',
      short: 'Диалог со сцены, который пошёл не по сценарию.',
      desc: 'Небольшой фрагмент со сцены: я ещё сомневаюсь, а зал уже смеётся. Диалог, который пошёл совсем не по сценарию.',
      cover: 'assets/covers/case-01-stage.webp',
      meta: ['00:27', 'со сцены'],
      media: { type: 'video', src: 'assets/media/stage.mp4', vtt: 'assets/media/stage.vtt', poster: 'assets/media/stage-poster.webp' }
    },
    {
      id: 'guests', code: 'ND–002', no: '002', cat: 'Видео', kind: 'Гости и зал',
      title: 'Весь зал хором',
      short: 'Гости подпевают так, что микрофон уже не нужен.',
      desc: 'Я попросил гостей подпеть — и весь зал оказался в одной песне. Люблю такие секунды: они честнее любого сценария.',
      cover: 'assets/covers/case-02-guests.webp',
      meta: ['00:14', 'гости и зал'],
      media: { type: 'video', src: 'assets/media/guests.mp4', vtt: 'assets/media/guests.vtt', poster: 'assets/media/guests-poster.webp' }
    }
  ];

  const ALBUM_INDEX = Object.fromEntries(ALBUMS.map((a, i) => [a.id, i]));

  /* ==========================================================================
     ФОНОТЕКА · 3D-ДВИЖОК
     Кейсы — обычные DOM-элементы с CSS 3D. Движок считает позы для четырёх
     раскладок, плавно интерполирует их и добавляет наклон от курсора/драга.
     ========================================================================== */
  const gallery = (() => {
    const stageEl = $('#case-stage');
    const worldEl = $('#case-world');
    const fonoEl = $('#fonoteka');
    const viewEl = $('#case-view');
    if (!stageEl || !worldEl || !fonoEl) return null;

    const n = ALBUMS.length;
    const total = String(n).padStart(2, '0');
    const pad = v => String(v).padStart(2, '0');
    const countEl = $('#fono-count');
    if (countEl) {
      const last = n % 10;
      const word = n === 1 ? 'альбом' : (last >= 2 && last <= 4 && (n < 12 || n > 14)) ? 'альбома' : 'альбомов';
      countEl.textContent = `${n} ${word}`;
    }

    worldEl.innerHTML = ALBUMS.map((a, i) => `
      <article class="case" data-id="${a.id}" data-i="${i}" style="z-index:${i + 1}">
        <span class="case-btn" role="button" tabindex="0" aria-label="Открыть альбом ${a.code} — ${a.title}">
          <span class="case-shell">
            <span class="case-tray" aria-hidden="true">
              <span class="tray-recess"></span>
              <span class="tray-notes">CD · ${pad(a.no)} / ${total}<br>stereo · 44.1 kHz</span>
            </span>
            <span class="case-disc" aria-hidden="true">
              <span class="disc-face">
                <span class="disc-label">
                  <span class="disc-label-top">${a.code}</span>
                  <span class="disc-label-title">${a.title}</span>
                  <span class="disc-label-bottom">Фонотека</span>
                </span>
                <span class="disc-hole"></span>
              </span>
            </span>
            <span class="case-front">
              <span class="cover-outer">
                <img src="${a.cover}" alt="" width="900" height="900" loading="lazy" decoding="async" draggable="false">
                <span class="cover-shade"></span>
                <span class="cover-glare"></span>
                <span class="cover-top"><span>${a.code}</span><span>${a.cat}</span></span>
                <span class="cover-bottom">
                  <span class="cover-title">${a.title}</span>
                  <span class="cover-meta"><span>${a.meta[0]}</span><span>${a.meta[1]}</span></span>
                </span>
              </span>
              <span class="cover-inner" aria-hidden="true">
                <span class="inner-head">${a.code} · Личная фонотека</span>
                <span class="inner-title">${a.title}</span>
                <span class="inner-note">${a.short}</span>
                <span class="inner-lines"></span>
              </span>
            </span>
            <span class="case-spine" aria-hidden="true"><span>${a.code} · ${a.title}</span></span>
            <span class="case-right" aria-hidden="true"></span>
          </span>
        </span>
      </article>`).join('');

    const caseEls = $$('.case', worldEl);
    const cur = caseEls.map(() => ({ x: 0, y: 240, z: -900, rx: 0, ry: -70, rz: 0, s: 0.85, o: 0 }));
    const to = caseEls.map(() => ({ x: 0, y: 240, z: -900, rx: 0, ry: -70, rz: 0, s: 0.85, o: 0 }));

    const state = {
      layout: 'cascade', open: -1, enter: 0,
      yaw: 0, pitch: 0, yawV: 0, resetting: false, dragging: false,
      tx: 0, ty: 0, cx: 0, cy: 0,
      env: null, inView: false, dirty: true, inited: false
    };

    function readEnv() {
      const W = stageEl.clientWidth || window.innerWidth;
      const H = stageEl.clientHeight || window.innerHeight;
      const cw = caseEls[0].offsetWidth || 200;
      const narrow = W <= 980;
      return {
        W, H, cw, narrow,
        fit: clamp(W / 1440, 0.64, 1.12),
        fy: clamp(H / 900, 0.74, 1),
        cy: H * (narrow ? (n <= 2 ? 0.075 : 0.055) : 0.072),
        mx: narrow ? clamp((W * 0.5 - cw * 0.62) / (cw * 3), 0.2, 1.05) : 0
      };
    }

    function layoutPose(name, i, E) {
      const { cw, fit, fy, cy, mx, narrow } = E;
      const t = i - (n - 1) / 2;
      const a = t / ((n - 1) / 2);
      /* Два кейса (только видео): раскладки крупнее и симметричнее — без «толпы». */
      if (n <= 2) {
        const l = i ? 1 : -1;
        if (narrow) {
          if (name === 'wave') {
            return { x: l * cw * 0.47, y: cy + l * cw * 0.34, z: (i ? 0.24 : 0.12) * cw, rx: 5 + i * 3, ry: -l * 22, rz: l * 6, s: 1.10, o: 1 };
          }
          if (name === 'shelf') {
            return { x: l * cw * 0.55, y: cy + l * cw * 0.10, z: (i ? -0.08 : 0.08) * cw, rx: 2 + i * 3, ry: -l * 18, rz: l * 3, s: 1.12, o: 1 };
          }
          if (name === 'arc') {
            return { x: l * cw * 0.64, y: cy + cw * 0.08, z: cw * 0.26, rx: 6, ry: -l * 20, rz: -l * 7, s: 1.08, o: 1 };
          }
          return { x: l * cw * 0.51, y: cy + l * cw * 0.31, z: (i ? 0.12 : -0.04) * cw, rx: 3 + i * 2, ry: i ? 12 : -8, rz: i ? 4 : -5, s: 1.10, o: 1 };
        }
        if (name === 'wave') {
          return { x: l * cw * 0.67 * fit, y: cy + l * cw * 0.34 * fy, z: (i ? 0.34 : 0.18) * cw, rx: 5 + i * 3, ry: -l * 22, rz: l * 6, s: 1.40, o: 1 };
        }
        if (name === 'shelf') {
          return { x: l * cw * 0.78 * fit, y: cy + l * cw * 0.10 * fy, z: (i ? -0.12 : 0.08) * cw, rx: 2 + i * 3, ry: -l * 20, rz: l * 2.4, s: 1.42, o: 1 };
        }
        if (name === 'arc') {
          return { x: l * cw * 0.95 * fit, y: cy + cw * 0.22, z: cw * 0.30, rx: 6, ry: -l * 24, rz: -l * 12, s: 1.38, o: 1 };
        }
        return { x: l * cw * 0.75 * fit, y: cy + l * cw * 0.26 * fy, z: (i ? 0.16 : -0.06) * cw, rx: 3 + i * 2.5, ry: i ? 8 : -8, rz: i ? 4 : -4, s: 1.42, o: 1 };
      }
      if (narrow) {
        if (name === 'wave') {
          return {
            x: Math.sin(i * 1.02) * cw * mx * 1.65,
            y: cy + t * cw * 0.62,
            z: Math.cos(i * 1.02) * cw * 0.35,
            rx: 4 + Math.cos(i * 1.02) * 6,
            ry: -Math.sin(i * 1.02) * 32,
            rz: Math.cos(i * 1.02) * 9,
            s: 1, o: 1
          };
        }
        if (name === 'shelf') {
          const row = Math.floor(i / 2), col = i % 2, alone = i === n - 1;
          const rows = Math.ceil(n / 2);
          return {
            x: alone ? 0 : (col === 0 ? -1 : 1) * cw * (0.60 + 0.16 * mx),
            y: cy + (row - (rows - 1) / 2) * cw * 0.78,
            z: col === 0 ? cw * 0.08 : -cw * 0.06,
            rx: 3,
            ry: alone ? 0 : (col === 0 ? 20 : -20),
            rz: alone ? 5 : (col === 0 ? -3 : 3),
            s: 1, o: 1
          };
        }
        if (name === 'arc') {
          /* На телефоне арка — два ряда (4 + 3) с приподнятыми краями:
             так каждая карточка видна целиком и по ней легко попасть. */
          if (i < 4) {
            const edge = i === 0 || i === 3;
            return {
              x: (i - 1.5) * cw * 0.64,
              y: cy - cw * 0.58 + (edge ? cw * 0.16 : 0),
              z: edge ? cw * 0.10 : 0,
              rx: 3,
              ry: i < 2 ? 15 : -15,
              rz: (i - 1.5) * 5,
              s: 1, o: 1
            };
          }
          return {
            x: (i - 5) * cw * 0.64,
            y: cy + cw * 0.56,
            z: cw * 0.06,
            rx: 3,
            ry: (i - 5) * 10,
            rz: (i - 5) * 4,
            s: 1, o: 1
          };
        }
        return {
          x: t * cw * mx + (i % 2 ? cw * 0.045 : -cw * 0.045),
          y: cy + t * cw * 0.62,
          z: (i % 2 ? cw * 0.14 : -cw * 0.08) - cw * 0.04,
          rx: 4 + (i % 3) * 2.5,
          ry: -26 + i * 7,
          rz: -5 + i * 1.7,
          s: 1, o: 1
        };
      }
      if (name === 'wave') {
        return {
          x: t * cw * 0.80 * fit,
          y: cy + Math.sin(i * 1.08) * cw * 0.52 * fy - cw * 0.04,
          z: Math.cos(i * 1.08) * cw * 0.55,
          rx: 5 + Math.sin(i * 1.08) * 9,
          ry: -Math.cos(i * 1.08) * 24,
          rz: Math.sin(i * 1.08) * 7,
          s: 0.9, o: 1
        };
      }
      if (name === 'shelf') {
        const top = i < 4, pos = top ? i - 1.5 : i - 5;
        return {
          x: pos * cw * 1.20 * fit,
          y: cy + (top ? -cw * 0.60 : cw * 0.58) * fy,
          z: (top ? 0 : cw * 0.10) + (i % 2 ? cw * 0.05 : -cw * 0.05),
          rx: 2 + (i % 2) * 3,
          ry: -26 + (i % 2) * 4,
          rz: pos * 2.4,
          s: 1, o: 1
        };
      }
      if (name === 'arc') {
        return {
          x: a * cw * 2.45 * fit,
          y: cy - (1 - a * a) * cw * 0.82 * fy + cw * 0.34,
          z: (1 - Math.abs(a)) * cw * 0.38,
          rx: 4 + (1 - a * a) * 8,
          ry: -a * 30, rz: a * 20,
          s: 0.86, o: 1
        };
      }
      return {
        x: t * cw * 0.93 * fit,
        y: cy + t * cw * 0.17 * fy + (i % 2 ? cw * 0.03 : -cw * 0.03),
        z: (i * 0.06 - 0.2) * cw,
        rx: 3 + (i % 3) * 2.2,
        ry: -4 + i * 3.6,
        rz: -2.5 + i * 0.85,
        s: 1, o: 1
      };
    }

    function openPose(i, E) {
      const { cw, W, H, narrow } = E;
      if (narrow) {
        const sheetH = viewEl ? (viewEl.offsetHeight || H * 0.5) : H * 0.5;
        const top = 92, bottom = H - sheetH - 16;
        const availH = Math.max(92, bottom - top);
        const s = clamp(Math.min((W - 50) / (2.05 * cw), (availH * 0.82) / (cw * 1.16)), 0.72, 1.7);
        const wc = cw * s;
        return { x: 0.60 * wc, y: (top + bottom) * 0.5 - H * 0.5, z: 60, rx: 2, ry: 9, rz: 0, s, o: 1 };
      }
      const gut = Math.max(20, Math.min(64, W * 0.04));
      const rightOff = Math.max(gut, (W - 1560) / 2 + gut);
      const panelW = Math.min(560, W * 0.43);
      const freeW = Math.max(320, W - panelW - rightOff - gut);
      const s = clamp(Math.min(1.85, (freeW - 40) / (2.5 * cw), (H * 0.56) / cw), 0.78, 1.85);
      const wc = cw * s;
      const freeCenter = gut + freeW * 0.5 - W * 0.5 + wc * 0.40;
      const minX = 24 - W * 0.5 + 1.51 * wc;
      return { x: Math.max(freeCenter, minX), y: -H * 0.012, z: 60, rx: 2, ry: 10, rz: 0, s, o: 1 };
    }

    function computeTargets() {
      const E = state.env, open = state.open;
      for (let i = 0; i < n; i++) {
        const base = layoutPose(state.layout, i, E), T = to[i];
        if (open >= 0) {
          if (i === open) {
            Object.assign(T, openPose(i, E));
          } else {
            T.x = base.x * 1.05; T.y = base.y; T.z = base.z - 480;
            T.rx = base.rx; T.ry = base.ry; T.rz = base.rz;
            T.s = base.s * 0.9; T.o = 0;
          }
          continue;
        }
        const e = reduceMotion ? 1 : easeOutCubic(clamp((state.enter - i * 0.055) / 0.66, 0, 1));
        T.x = base.x * (0.5 + 0.5 * e);
        T.y = base.y + (1 - e) * E.H * 0.2;
        T.z = base.z - (1 - e) * 900;
        T.rx = base.rx;
        T.ry = base.ry - (1 - e) * 70;
        T.rz = base.rz;
        T.s = base.s * (0.85 + 0.15 * e);
        T.o = base.o * clamp(e * 1.5, 0, 1);
      }
    }

    let suppressClick = false;

    function tick(t, dt) {
      const vh = window.innerHeight;
      const rect = fonoEl.getBoundingClientRect();
      const inView = rect.top < vh * 1.02 && rect.bottom > -vh * 0.02;
      if (inView) {
        const travel = Math.max(1, rect.height - vh);
        const p = clamp(-rect.top / travel, 0, 1);
        const nextEnter = clamp(state.open >= 0 ? 1 : p / 0.56, 0, 1);
        if (!state.inited || Math.abs(nextEnter - state.enter) > 0.0008) {
          state.enter = nextEnter;
          state.dirty = true;
        }
        state.inited = true;
      }
      state.inView = inView;
      if (!inView && state.open < 0) return;

      if (state.dirty || !state.env) {
        state.env = readEnv();
        computeTargets();
        state.dirty = false;
      }
      const E = state.env;

      /* Инерция драга и плавное возвращение после смены раскладки */
      if (!state.dragging) {
        if (state.resetting) {
          const k = reduceMotion ? 1 : 1 - Math.exp(-dt / 140);
          state.yaw += (0 - state.yaw) * k;
          state.pitch += (0 - state.pitch) * k;
          if (Math.abs(state.yaw) < 0.05 && Math.abs(state.pitch) < 0.05) {
            state.yaw = 0; state.pitch = 0; state.yawV = 0; state.resetting = false;
          }
        } else {
          if (Math.abs(state.yawV) > 0.004) {
            state.yaw += state.yawV;
            state.yawV *= Math.exp(-dt / 240);
          } else {
            state.yawV = 0;
          }
          state.pitch += (0 - state.pitch) * (reduceMotion ? 1 : 1 - Math.exp(-dt / 520));
        }
      }

      /* Наклон сцены за курсором */
      const tk = reduceMotion ? 1 : 1 - Math.exp(-dt / 160);
      state.cx += (state.tx - state.cx) * tk;
      state.cy += (state.ty - state.cy) * tk;
      const tiltOn = state.open < 0 ? 0.62 : 0;
      const wy = state.yaw + clamp(state.cx, -1, 1) * 4.2 * tiltOn;
      const wx = state.pitch - clamp(state.cy, -1, 1) * 3.2 * tiltOn;
      worldEl.style.transform = `rotateX(${wx.toFixed(2)}deg) rotateY(${wy.toFixed(2)}deg)`;

      /* Позы кейсов */
      const k = reduceMotion ? 1 : 1 - Math.exp(-dt / 150);
      const bobOn = !reduceMotion && state.open < 0;
      for (let i = 0; i < n; i++) {
        const c = cur[i], g = to[i];
        c.x += (g.x - c.x) * k; c.y += (g.y - c.y) * k; c.z += (g.z - c.z) * k;
        c.rx += (g.rx - c.rx) * k; c.ry += (g.ry - c.ry) * k; c.rz += (g.rz - c.rz) * k;
        c.s += (g.s - c.s) * k; c.o += (g.o - c.o) * k;
        const bob = bobOn ? Math.sin(t * 0.00105 + i * 1.25) * (E.narrow ? 4 : 7) : 0;
        const bobR = bobOn ? Math.sin(t * 0.00078 + i * 0.9) * 1.7 : 0;
        const el = caseEls[i];
        el.style.transform =
          `translate3d(calc(-50% + ${c.x.toFixed(2)}px), calc(-50% + ${(c.y + bob).toFixed(2)}px), ${c.z.toFixed(1)}px) ` +
          `rotateX(${c.rx.toFixed(2)}deg) rotateY(${c.ry.toFixed(2)}deg) rotateZ(${(c.rz + bobR).toFixed(2)}deg) scale(${c.s.toFixed(3)})`;
        el.style.opacity = c.o < 0.002 ? '0' : c.o.toFixed(3);
      }
    }

    function init(onOpen) {
      caseEls.forEach((el, i) => {
        const hit = $('.case-btn', el);
        hit.addEventListener('click', () => { if (!suppressClick) onOpen(i); });
        hit.addEventListener('keydown', ev => {
          if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); onOpen(i); }
        });
      });

      let drag = null;
      stageEl.addEventListener('pointerdown', ev => {
        if (state.open >= 0 || (ev.pointerType === 'mouse' && ev.button !== 0)) return;
        drag = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, lx: ev.clientX, ly: ev.clientY, lt: performance.now(), moved: false, vx: 0 };
      });
      window.addEventListener('pointermove', ev => {
        if (!drag || ev.pointerId !== drag.id) return;
        const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
        if (!drag.moved && Math.hypot(dx, dy) > 6) {
          drag.moved = true; state.dragging = true; state.resetting = false; state.yawV = 0;
          stageEl.classList.add('is-dragging');
        }
        if (!drag.moved) return;
        const now = performance.now();
        const mx = ev.clientX - drag.lx, my = ev.clientY - drag.ly;
        const dtm = Math.max(8, now - drag.lt);
        state.yaw += mx * 0.3;
        state.pitch = clamp(state.pitch + my * 0.1, -14, 14);
        drag.vx = (mx * 0.3) / dtm * 16.7;
        drag.lx = ev.clientX; drag.ly = ev.clientY; drag.lt = now;
      });
      const endDrag = ev => {
        if (!drag || ev.pointerId !== drag.id) return;
        const d = drag; drag = null;
        if (!d.moved) return;
        state.dragging = false;
        state.yawV = clamp(d.vx, -10, 10);
        stageEl.classList.remove('is-dragging');
        suppressClick = true;
        setTimeout(() => { suppressClick = false; }, 90);
      };
      window.addEventListener('pointerup', endDrag);
      window.addEventListener('pointercancel', endDrag);

      if (!reduceMotion) {
        stageEl.addEventListener('pointermove', ev => {
          if (drag || state.open >= 0 || ev.pointerType !== 'mouse' || (state.env && state.env.narrow)) return;
          const r = stageEl.getBoundingClientRect();
          state.tx = ((ev.clientX - r.left) / r.width) * 2 - 1;
          state.ty = ((ev.clientY - r.top) / r.height) * 2 - 1;
        });
        stageEl.addEventListener('pointerleave', () => { state.tx = 0; state.ty = 0; });
      }
    }

    function setOpen(i) {
      state.open = i;
      state.tx = 0; state.ty = 0; state.yawV = 0; state.dragging = false;
      if (i >= 0) { state.enter = 1; state.inited = true; state.resetting = true; stageEl.setAttribute('inert', ''); }
      else { state.resetting = false; stageEl.removeAttribute('inert'); }
      state.dirty = true;
    }

    function setLayout(name) {
      if (!name || state.layout === name) return;
      state.layout = name;
      state.yawV = 0;
      state.resetting = true;
      state.dirty = true;
    }

    function refresh() { state.dirty = true; }

    return { init, setOpen, setLayout, refresh, tick };
  })();

  /* ==========================================================================
     LENIS · ПЛАВНАЯ ПРОКРУТКА
     ========================================================================== */
  let lenis = null;
  if (!reduceMotion && typeof window.Lenis === 'function') {
    lenis = new window.Lenis({
      duration: 1.05,
      easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 0.92,
      touchMultiplier: 1.45
    });
    lock.attach(lenis);
  }
  const nativeY = () => window.scrollY || window.pageYOffset || 0;
  const getY = () => (lenis ? lenis.scroll : nativeY());

  function scrollToPos(pos, opts = {}) {
    if (lenis) {
      lenis.scrollTo(pos, {
        offset: opts.offset || 0,
        duration: opts.duration ?? 1.3,
        easing: t => 1 - Math.pow(1 - t, 3),
        onComplete: opts.onComplete,
        immediate: !!opts.immediate
      });
      return;
    }
    window.scrollTo({ top: pos + (opts.offset || 0), behavior: reduceMotion ? 'auto' : 'smooth' });
    if (opts.onComplete) setTimeout(opts.onComplete, reduceMotion ? 0 : 680);
  }
  function scrollToEl(target, opts = {}) {
    if (typeof target === 'number') { scrollToPos(target, opts); return; }
    const el = typeof target === 'string' ? $(target) : target;
    if (!el) return;
    scrollToPos(el.getBoundingClientRect().top + nativeY(), opts);
  }

  /* ==========================================================================
     МЕНЮ НА ТЕЛЕФОНЕ
     ========================================================================== */
  const menuBtn = $('#menu-btn'), menuOverlay = $('#menu-overlay');
  let menuOpen = false;
  function setMenu(open) {
    if (!menuBtn || !menuOverlay) return;
    menuOpen = open;
    root.classList.toggle('menu-open', open);
    menuOverlay.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    if (open) { menuOverlay.removeAttribute('inert'); lock.add('menu'); }
    else { menuOverlay.setAttribute('inert', ''); lock.remove('menu'); }
  }
  if (menuBtn) menuBtn.addEventListener('click', () => setMenu(!menuOpen));

  /* ==========================================================================
     ФОНОТЕКА · ПАНЕЛЬ АЛЬБОМА
     ========================================================================== */
  const fonoEl = $('#fonoteka');
  const caseWorld = $('#case-world');
  const viewEl = $('#case-view');
  const backBtn = $('#case-back');
  const fonoStatus = $('#fono-status');
  const viewCat = $('#view-cat'), viewKind = $('#view-kind');
  const viewTitle = $('#view-title'), viewDesc = $('#view-desc'), viewMedia = $('#view-media');
  const layoutTabs = $$('.layout-tab');
  let openIndex = -1;

  function renderView(a, opts = {}) {
    viewCat.textContent = a.cat;
    viewKind.textContent = a.kind;
    viewTitle.textContent = a.title;
    viewDesc.textContent = a.desc;
    const old = $('video', viewMedia);
    if (old) { old.pause(); old.removeAttribute('src'); old.load(); }
    viewMedia.innerHTML = '';

    if (a.media.type === 'video') {
      const v = document.createElement('video');
      v.controls = true;
      v.playsInline = true;
      v.setAttribute('playsinline', '');
      v.preload = 'auto';
      v.poster = a.media.poster || '';
      v.setAttribute('aria-label', `${a.title} — видео`);
      const src = document.createElement('source');
      src.src = a.media.src; src.type = 'video/mp4';
      v.append(src);
      const tr = document.createElement('track');
      tr.kind = 'captions'; tr.srclang = 'ru'; tr.label = 'Русский'; tr.src = a.media.vtt; tr.default = true;
      v.append(tr);
      /* Старт с нужной секунды (например, из кнопки «Смотреть диалог»):
         ждём, пока браузер позволит перемотать, и только потом запускаем. */
      let pendingStart = Number(opts.start) || 0;
      let started = false;
      const tryStart = () => {
        if (started || !v.isConnected) return;
        if (pendingStart > 0) {
          let ok = false;
          try {
            const sk = v.seekable;
            ok = !!sk && sk.length > 0 && sk.end(sk.length - 1) >= pendingStart;
          } catch (err) { ok = false; }
          if (!ok) return;
          try { v.currentTime = pendingStart; } catch (err) { return; }
        }
        started = true;
        if (opts.autoplay) {
          const p = v.play();
          if (p && p.catch) p.catch(() => {});
        }
      };
      ['loadedmetadata', 'loadeddata', 'progress', 'canplay'].forEach(ev => v.addEventListener(ev, tryStart));
      setTimeout(() => {
        if (started || !v.isConnected) return;
        if (pendingStart > 0) { try { v.currentTime = pendingStart; } catch (err) { /* пропускаем */ } }
        started = true;
        if (opts.autoplay) { const p = v.play(); if (p && p.catch) p.catch(() => {}); }
      }, 3500);
      viewMedia.append(v);
      const showTrack = () => { try { if (tr.track) tr.track.mode = 'showing'; } catch (err) { /* нет дорожки */ } };
      showTrack();
      setTimeout(showTrack, 320);
    } else {
      const img = document.createElement('img');
      img.src = a.media.src;
      img.alt = a.media.alt || a.title;
      img.decoding = 'async';
      viewMedia.append(img);
    }
    fonoStatus.textContent = `Открыт альбом ${a.code} — ${a.title}.`;
  }

  function openAlbum(index, opts = {}) {
    if (!fonoEl || !gallery || index < 0 || index >= ALBUMS.length) return;
    openIndex = index;
    if (caseWorld) $$('.case', caseWorld).forEach((el, i) => el.classList.toggle('is-open', i === index));
    fonoEl.classList.add('is-open');
    if (viewEl) viewEl.removeAttribute('inert');
    if (backBtn) backBtn.hidden = false;
    renderView(ALBUMS[index], opts);
    gallery.setOpen(index);
    gallery.refresh();
    lock.add('album');
    if (!opts.keepFocus && backBtn) backBtn.focus({ preventScroll: true });
  }

  function closeAlbum() {
    if (openIndex < 0 || !gallery) return;
    const prev = openIndex;
    openIndex = -1;
    const v = viewMedia ? $('video', viewMedia) : null;
    if (v) { v.pause(); $$('source', v).forEach(s => s.remove()); v.removeAttribute('src'); v.load(); }
    if (caseWorld) $$('.case', caseWorld).forEach(el => el.classList.remove('is-open'));
    if (fonoEl) fonoEl.classList.remove('is-open');
    if (viewEl) viewEl.setAttribute('inert', '');
    if (backBtn) backBtn.hidden = true;
    if (fonoStatus) fonoStatus.textContent = 'Альбом закрыт, фонотека снова перед вами.';
    gallery.setOpen(-1);
    lock.remove('album');
    const btn = caseWorld ? $$('.case', caseWorld)[prev]?.querySelector('.case-btn') : null;
    if (btn) btn.focus({ preventScroll: true });
  }

  function stepAlbum(dir) {
    if (openIndex < 0) return;
    openAlbum((openIndex + dir + ALBUMS.length) % ALBUMS.length, { keepFocus: true });
  }

  if (gallery) gallery.init(i => openAlbum(i));
  if (backBtn) backBtn.addEventListener('click', closeAlbum);
  const viewPrev = $('#view-prev'), viewNext = $('#view-next');
  if (viewPrev) viewPrev.addEventListener('click', () => stepAlbum(-1));
  if (viewNext) viewNext.addEventListener('click', () => stepAlbum(1));

  layoutTabs.forEach(tab => tab.addEventListener('click', () => {
    if (!gallery) return;
    layoutTabs.forEach(t => {
      const on = t === tab;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', String(on));
    });
    gallery.setLayout(tab.dataset.layout);
  }));

  $$('[data-album-open]').forEach(btn => btn.addEventListener('click', () => {
    const i = ALBUM_INDEX[btn.dataset.albumOpen];
    if (i == null || !fonoEl) return;
    const start = Number(btn.dataset.start) || 0;
    scrollToEl(fonoEl, { duration: 0.85, onComplete: () => openAlbum(i, { start, autoplay: true }) });
  }));

  /* ==========================================================================
     ДИАЛОГИ: ПОРТРЕТ И ЗАЯВКА
     ========================================================================== */
  const booking = $('#booking'), brief = $('#brief'), maxPanel = $('#max-panel');
  const fieldsStep = $('#brief-fields'), sendPanel = $('#send-panel'), sendPreview = $('#send-preview');
  const maxMessage = $('#max-message'), maxCopy = $('#max-copy'), maxHint = $('#max-hint');
  const sendCopy = $('#send-copy'), sendStatus = $('#send-status');
  const bookingInner = booking ? $('.booking-inner', booking) : null;
  const maxInstructions = maxHint ? maxHint.textContent : '';
  const messengers = brief ? $$('.choice a', brief) : [];
  const greeting = 'Здравствуйте, Никита! Хочу взять ваши услуги ведущего.';

  $$('a[href^="https://t.me/"], a[href^="https://wa.me/"]').forEach(link => {
    if (link.closest('#booking')) return;
    try { link.search = '?text=' + encodeURIComponent(greeting); } catch (err) { /* внешняя ссылка */ }
  });

  function bookingMessage() {
    const fields = new FormData(brief);
    const get = name => { const v = fields.get(name); return typeof v === 'string' ? v : ''; };
    const coverage = fields.getAll('coverage').map(String);
    const extras = fields.getAll('extras').map(String);
    const dateStr = get('date');
    const when = dateStr
      ? new Date(dateStr + 'T12:00:00').toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })
      : '';
    const list = arr => {
      try { return new Intl.ListFormat('ru').format(arr); } catch (err) { return arr.join(', '); }
    };
    const lines = [greeting, '', 'Анкета:'];
    const occasion = get('occasion');
    if (occasion) lines.push('• Формат — ' + occasion);
    if (when) lines.push('• Дата — ' + when);
    const guests = get('guests').trim();
    if (guests) lines.push('• Гостей — ' + guests);
    if (coverage.length) lines.push('• Съёмка — ' + list(coverage));
    if (extras.length) lines.push('• Дополнительно — ' + list(extras));
    const notes = get('notes').trim().replace(/\s*\n\s*/g, ' ');
    if (notes) lines.push('• Пожелания — ' + notes);
    lines.push('');
    lines.push(when ? 'Подскажите, пожалуйста, свободна ли эта дата.' : 'Когда вам удобно обсудить детали?');
    return lines.join('\n');
  }

  function updateLinks() {
    if (!brief) return;
    const message = bookingMessage();
    const text = encodeURIComponent(message);
    for (const link of messengers) link.search = '?text=' + text;
    if (sendPreview) sendPreview.textContent = message;
  }

  function legacyCopy(text) {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
    document.body.appendChild(area);
    area.select();
    area.setSelectionRange(0, text.length);
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
    area.remove();
    return ok;
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (err) { /* пробуем запасной способ */ }
    return legacyCopy(text);
  }

  function showStep(step) {
    if (!booking || !brief || !maxPanel) return;
    const isMax = step === 'max', isSend = step === 'send', isFields = step === 'fields';
    if (fieldsStep) fieldsStep.hidden = !isFields;
    if (sendPanel) sendPanel.hidden = !isSend;
    maxPanel.hidden = !isMax;
    booking.setAttribute('aria-labelledby', isMax ? 'max-title' : isSend ? 'send-title' : 'booking-title');
    if (bookingInner) bookingInner.scrollTop = 0;
    if (sendStatus) sendStatus.textContent = '';
    if (isMax) {
      maxMessage.value = bookingMessage();
      maxMessage.style.height = 'auto';
      maxMessage.style.height = (maxMessage.scrollHeight + 2) + 'px';
      maxMessage.scrollTop = 0;
      maxHint.textContent = maxInstructions;
      maxCopy.focus({ preventScroll: true });
    } else if (isSend) {
      updateLinks();
      const tg = $('#to-tg');
      if (tg) tg.focus({ preventScroll: true });
    } else if (isFields && booking.open) {
      const first = $('select, input, textarea', fieldsStep || brief);
      if (first) first.focus({ preventScroll: true });
    }
  }

  function requireFields() {
    if (!brief || brief.checkValidity()) return true;
    showStep('fields');
    brief.reportValidity();
    return false;
  }

  if (brief) {
    brief.addEventListener('input', updateLinks);
    brief.addEventListener('change', updateLinks);
    brief.addEventListener('submit', ev => {
      ev.preventDefault();
      if (!brief.checkValidity()) { brief.reportValidity(); return; }
      updateLinks();
      showStep('send');
    });
    for (const link of messengers) {
      link.addEventListener('click', ev => {
        if (!requireFields()) { ev.preventDefault(); return; }
        updateLinks();
      });
    }
    const toMax = $('#to-max');
    if (toMax) toMax.addEventListener('click', () => {
      if (!requireFields()) return;
      updateLinks();
      showStep('max');
    });
    const sendBack = $('#send-back');
    if (sendBack) sendBack.addEventListener('click', () => showStep('fields'));
    const maxBack = $('#max-back');
    if (maxBack) maxBack.addEventListener('click', () => showStep('send'));
    if (sendCopy) sendCopy.addEventListener('click', async () => {
      const text = bookingMessage();
      const ok = await copyText(text);
      if (!sendPanel || sendPanel.hidden || !sendStatus) return;
      sendStatus.textContent = ok
        ? 'Скопировано! Вставьте текст в чат с Никитой в любом мессенджере.'
        : 'Не удалось скопировать автоматически. Выделите текст сообщения выше и скопируйте вручную.';
    });
    if (maxCopy) maxCopy.addEventListener('click', async () => {
      const text = maxMessage.value;
      const ok = await copyText(text);
      if (maxPanel.hidden || maxMessage.value !== text) return;
      if (ok) {
        maxHint.textContent = 'Скопировано! Откройте MAX и вставьте сообщение в чат со мной.';
      } else {
        maxMessage.focus();
        maxMessage.select();
        maxMessage.setSelectionRange(0, text.length);
        maxHint.textContent = 'Текст выделен. Выберите «Копировать», затем откройте MAX и вставьте сообщение.';
      }
    });
  }

  function openBooking() {
    if (!booking || !brief) return;
    if (menuOpen) setMenu(false);
    const today = new Date();
    const min = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    if (brief.elements.date) brief.elements.date.min = min;
    updateLinks();
    showStep('fields');
    if (!booking.open) booking.showModal();
    if (bookingInner) bookingInner.scrollTop = 0;
    lock.add('booking');
    const first = $('select, input, textarea', fieldsStep || brief);
    if (first) first.focus({ preventScroll: true });
  }

  $$('[data-book]').forEach(btn => btn.addEventListener('click', openBooking));
  if (booking) {
    booking.addEventListener('close', () => lock.remove('booking'));
    booking.addEventListener('click', ev => { if (ev.target === booking) booking.close(); });
    $$('.close', booking).forEach(btn => btn.addEventListener('click', () => booking.close()));
  }

  const portrait = $('#portrait');
  const earlyPrint = $('.early-print');
  if (portrait && earlyPrint) {
    earlyPrint.addEventListener('click', () => {
      if (!portrait.open) portrait.showModal();
      lock.add('portrait');
    });
    portrait.addEventListener('click', ev => { if (ev.target === portrait) portrait.close(); });
    $$('.close', portrait).forEach(btn => btn.addEventListener('click', () => portrait.close()));
    portrait.addEventListener('close', () => {
      lock.remove('portrait');
      earlyPrint.focus({ preventScroll: true });
    });
  }

  /* ==========================================================================
     ФОРМАТЫ · БОЛЬШОЙ АККОРДЕОН
     ========================================================================== */
  const formatItems = $$('.format-item');
  const formatImgs = $$('.format-frame img');
  const formatIndexEl = $('#format-index'), formatCaptionEl = $('#format-caption');
  function setFormat(index) {
    formatItems.forEach((item, i) => {
      const on = i === index;
      item.classList.toggle('is-open', on);
      const btn = $('.format-btn', item);
      if (btn) btn.setAttribute('aria-expanded', String(on));
    });
    formatImgs.forEach((img, i) => img.classList.toggle('is-active', i === index));
    if (formatIndexEl) formatIndexEl.textContent = String(index + 1).padStart(2, '0');
    const label = formatItems[index] ? $('.format-btn span:last-child', formatItems[index]) : null;
    if (formatCaptionEl && label) formatCaptionEl.textContent = label.textContent.trim();
  }
  formatItems.forEach((item, i) => {
    const btn = $('.format-btn', item);
    if (btn) btn.addEventListener('click', () => {
      if (!item.classList.contains('is-open')) setFormat(i);
    });
  });

  /* ==========================================================================
     ПОЯВЛЕНИЯ, СЧЁТЧИКИ, ГИГАНТ ПОДВАЛА
     ========================================================================== */
  const revealed = $$('[data-reveal]');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        en.target.classList.add('is-in');
        io.unobserve(en.target);
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });
    revealed.forEach(el => io.observe(el));
  } else {
    revealed.forEach(el => el.classList.add('is-in'));
  }

  const giant = $('#footer-giant');
  function fitGiant() {
    const span = giant ? $('span', giant) : null;
    if (!span) return;
    const cs = getComputedStyle(giant);
    const avail = giant.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    if (avail <= 0) return;
    span.style.fontSize = '100px';
    const w100 = span.getBoundingClientRect().width;
    if (!w100) return;
    const size = clamp((avail / w100) * 100 * 0.995, 26, 286);
    span.style.fontSize = size.toFixed(2) + 'px';
  }
  if (giant) {
    fitGiant();
    window.addEventListener('resize', fitGiant);
    window.addEventListener('load', fitGiant);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitGiant).catch(() => {});
    if ('ResizeObserver' in window && giant.parentElement) new ResizeObserver(fitGiant).observe(giant.parentElement);
  }
  const stats = $$('.stat');
  function countUp(el) {
    const span = $('.stat-num span', el);
    const target = Number(el.dataset.count) || 0;
    if (!span) return;
    if (reduceMotion || target === 0) { span.textContent = String(target); return; }
    const t0 = performance.now(), dur = 1300;
    const step = now => {
      const p = clamp((now - t0) / dur, 0, 1);
      span.textContent = String(Math.round(easeOutCubic(p) * target));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  if ('IntersectionObserver' in window) {
    const io2 = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        if (en.target === giant) giant.classList.add('is-in');
        else countUp(en.target);
        io2.unobserve(en.target);
      });
    }, { threshold: 0.32 });
    if (giant) io2.observe(giant);
    if (!reduceMotion) stats.forEach(s => io2.observe(s));
    else stats.forEach(s => { const sp = $('.stat-num span', s); if (sp) sp.textContent = s.dataset.count; });
  } else {
    if (giant) giant.classList.add('is-in');
    stats.forEach(s => { const sp = $('.stat-num span', s); if (sp) sp.textContent = s.dataset.count; });
  }

  /* ==========================================================================
     БЕГУЩАЯ СТРОКА, ПРОГРЕСС, АКТИВНЫЙ ПУНКТ МЕНЮ, ПАРАЛЛАКС
     ========================================================================== */
  const tickerTrack = $('#ticker-track');
  let tickerHalf = 0;
  function measureTicker() {
    if (!tickerTrack) return;
    const group = $('.ticker-group', tickerTrack);
    tickerHalf = group ? group.getBoundingClientRect().width : 0;
  }

  const progressBar = $('#progress-bar');
  const mast = $('#mast');
  const heroInner = $('.hero-inner');
  const navLinks = $$('.nav a[data-nav]').map(a => {
    const sec = document.getElementById(a.dataset.nav);
    return sec ? { link: a, sec, key: a.dataset.nav } : null;
  }).filter(Boolean);
  const parallaxEls = $$('.shot-img img, .polaroid-card').map(el => ({
    el,
    holder: el.parentElement || el,
    speed: el.classList.contains('polaroid-card') ? 0.045 : (el.closest('.shot-laugh') ? 0.085 : 0.055)
  }));
  let activeNav = null;

  function updateScroll(t) {
    const y = getY(), vh = window.innerHeight;
    const max = Math.max(1, root.scrollHeight - vh);
    if (progressBar) progressBar.style.transform = `scaleX(${clamp(y / max, 0, 1).toFixed(4)})`;
    if (mast) mast.classList.toggle('is-stuck', y > 36);

    if (!reduceMotion) {
      if (y < vh * 1.15 && heroInner) {
        heroInner.style.transform = `translate3d(0, ${(y * 0.18).toFixed(1)}px, 0)`;
        heroInner.style.opacity = clamp(1 - y / (vh * 0.95), 0, 1).toFixed(3);
      }
      const wide = window.innerWidth > 700;
      for (const p of parallaxEls) {
        if (!wide) { p.el.style.removeProperty('--py'); continue; }
        const r = p.holder.getBoundingClientRect();
        if (r.bottom < -80 || r.top > vh + 80) continue;
        const shift = (r.top + r.height * 0.5 - vh * 0.5) * p.speed;
        p.el.style.setProperty('--py', (-shift).toFixed(1) + 'px');
      }
    }

    let curKey = null;
    const line = vh * 0.38;
    for (const n of navLinks) {
      const r = n.sec.getBoundingClientRect();
      if (r.top <= line && r.bottom > line) curKey = n.key;
    }
    if (curKey !== activeNav) {
      activeNav = curKey;
      navLinks.forEach(n => n.link.classList.toggle('is-active', n.key === curKey));
    }

    if (tickerTrack && tickerHalf > 0) {
      const x = (t * 0.024 + y * 0.42) % tickerHalf;
      tickerTrack.style.transform = `translate3d(${(-x).toFixed(2)}px, 0, 0)`;
    }
  }

  /* ==========================================================================
     ЯКОРНЫЕ ССЫЛКИ, КЛАВИАТУРА, RESIZE
     ========================================================================== */
  $$('a[href^="#"]').forEach(link => {
    if (link.closest('.menu-nav')) return;
    link.addEventListener('click', ev => {
      const hash = link.getAttribute('href');
      if (!hash || hash === '#') return;
      ev.preventDefault();
      if (hash === '#top' || hash === '#hero') { scrollToPos(0, { duration: 1.2 }); return; }
      const target = $(hash);
      if (!target) return;
      scrollToEl(target, { offset: hash === '#team' ? -88 : 0, duration: 1.35 });
    });
  });

  $$('.menu-nav a', menuOverlay || document).forEach(a => {
    a.addEventListener('click', ev => {
      ev.preventDefault();
      const hash = a.getAttribute('href');
      setMenu(false);
      const target = hash ? $(hash) : null;
      if (target) scrollToEl(target, { duration: 1.25 });
    });
  });

  window.addEventListener('keydown', ev => {
    if (ev.key !== 'Escape') return;
    if ((booking && booking.open) || (portrait && portrait.open)) return;
    if (menuOpen) { setMenu(false); if (menuBtn) menuBtn.focus({ preventScroll: true }); return; }
    if (openIndex >= 0) closeAlbum();
  });

  window.addEventListener('resize', () => {
    if (menuOpen && window.innerWidth > 980) setMenu(false);
    if (gallery) gallery.refresh();
    measureTicker();
  });

  /* ==========================================================================
     ЕДИНЫЙ КАДР: LENIS + СКРОЛЛ-ЭФФЕКТЫ + 3D-ФОНОТЕКА
     ========================================================================== */
  let lastT = 0;
  function frame(t) {
    const dt = lastT ? Math.min(48, t - lastT) : 16.7;
    lastT = t;
    if (lenis) lenis.raf(t);
    updateScroll(t);
    if (gallery) gallery.tick(t, dt);
    requestAnimationFrame(frame);
  }

  measureTicker();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measureTicker).catch(() => {});
  window.addEventListener('load', measureTicker);
  requestAnimationFrame(frame);
})();

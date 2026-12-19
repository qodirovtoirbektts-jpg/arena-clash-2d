// Bosh menyu, sozlamalar, boshqaruv oynasi va jang natijasi ekrani.
import { uz } from '../i18n/uz.js';
import { HEROES_CONFIG } from '../entities/heroes.config.js';
import { Fighter } from '../entities/Fighter.js';
import { FighterRenderer } from '../render/FighterRenderer.js';
import { audioEngine } from '../core/AudioEngine.js';
import { settingsManager } from '../core/SettingsManager.js';
import { icons, weaponIcon } from './icons.js';
import { ARENAS } from '../render/ArenaRenderer.js';

const HERO_IDS = Object.keys(HEROES_CONFIG);

// Xarakteristikalarni 1–5 shkalaga keltirish (kartochkadagi chiziqlar uchun)
const scale = (v, min, max) => Math.max(1, Math.min(5, Math.round(1 + ((v - min) / (max - min)) * 4)));

export class MenuManager {
  constructor(rootContainer, { onStart, onMenu }) {
    this.container = rootContainer;
    this.onStart = onStart;
    this.onMenu = onMenu;

    this.mode = 'vsBot';
    this.hero = 'blaze_knight';
    this.rival = 'random';
    this.difficulty = settingsManager.get('difficulty') || 'medium';
    this.arena = 'random';

    this.renderer = new FighterRenderer();
    this.portraits = [];
    this.raf = null;

    this.build();
    this.applyAudioSettings();
  }

  // ---------- Bosh menyu ----------
  build() {
    const el = document.createElement('div');
    el.className = 'menu';
    el.innerHTML = `
      <header class="menu-head">
        <div class="logo">
          <h1>Arena Clash</h1>
          <p>${uz.tagline}</p>
        </div>
        <nav class="head-actions">
          <button class="btn ghost" data-open="controls">${icons.keyboard}<span>Boshqaruv</span></button>
          <button class="btn ghost" data-open="settings">${icons.gear}<span>Sozlamalar</span></button>
        </nav>
      </header>

      <section class="menu-body">
        <aside class="modes">
          <button class="mode on" data-mode="vsBot">
            <span class="mode-ic">${icons.dummy}</span>
            <span class="mode-txt"><b>Botga qarshi</b><small>Kompyuter bilan uch raund</small></span>
          </button>
          <div class="difficulty" role="radiogroup" aria-label="Bot qiyinligi">
            ${['easy', 'medium', 'hard'].map((d) => `
              <button class="chip ${d === this.difficulty ? 'on' : ''}" data-diff="${d}" role="radio" aria-checked="${d === this.difficulty}">${uz.difficulty[d]}</button>
            `).join('')}
          </div>
          <button class="mode" data-mode="localP2">
            <span class="mode-ic">${icons.duo}</span>
            <span class="mode-txt"><b>Ikki kishi</b><small>Bitta klaviaturada doʻstingiz bilan</small></span>
          </button>
          <div class="arena-pick">
            <span class="pick-label">Maydon</span>
            <div class="arena-chips">
              <button class="chip on" data-arena="random">Tasodifiy</button>
              ${Object.entries(ARENAS).map(([id, a]) => `<button class="chip" data-arena="${id}">${a.name}</button>`).join('')}
            </div>
          </div>
          <p class="record" id="record"></p>
        </aside>

        <div class="heroes">
          ${HERO_IDS.map((id) => this.heroCard(id)).join('')}
        </div>
      </section>

      <footer class="menu-foot">
        <div class="rival">
          <span class="rival-label" id="rival-label">Raqib:</span>
          <button class="chip on" data-rival="random">Tasodifiy</button>
          ${HERO_IDS.map((id) => `<button class="chip" data-rival="${id}">${uz.heroes[id].short}</button>`).join('')}
        </div>
        <button class="btn primary big" id="start">${icons.swords}<span>Jangga!</span></button>
      </footer>
      <div class="menu-credit">Toxa tomonidan yasalgan · 2026</div>
    `;
    this.el = el;
    this.container.appendChild(el);

    // Har kartochkaga jonli portret
    el.querySelectorAll('.hero-card canvas').forEach((cv) => {
      const id = cv.dataset.hero;
      const f = new Fighter('menu', '', id, 0, 1);
      this.portraits.push({ cv, ctx: cv.getContext('2d'), f });
    });

    this.bind();
    this.updateRecord();
    this.updateRivalLabel();
    this.startPortraits();
  }

  heroCard(id) {
    const h = HEROES_CONFIG[id];
    const t = uz.heroes[id];
    const heavy = h.weapons.reduce((m, w) => Math.max(m, w.heavyDamage), 0);
    const bars = [
      ['Jon', scale(h.maxHp, 85, 130)],
      ['Tezlik', scale(h.speed, 240, 350)],
      ['Kuch', scale(heavy, 18, 36)],
    ];
    return `
      <div class="hero-card ${id} ${id === this.hero ? 'on' : ''}" data-hero="${id}" role="radio" tabindex="0" aria-checked="${id === this.hero}" aria-label="${t.name}">
        <canvas width="320" height="250" data-hero="${id}"></canvas>
        <div class="hero-info">
          <h2>${t.name}</h2>
          <p class="role">${t.role} · <span>${t.level}</span></p>
          <p class="blurb">${t.blurb}</p>
          <dl class="bars">
            ${bars.map(([k, v]) => `<div><dt>${k}</dt><dd>${'<i class="on"></i>'.repeat(v)}${'<i></i>'.repeat(5 - v)}</dd></div>`).join('')}
          </dl>
          <ul class="weapons">
            ${h.weapons.map((w) => `<li title="${w.description}">${weaponIcon[w.id] || ''}<span>${w.name}</span></li>`).join('')}
          </ul>
        </div>
      </div>`;
  }

  bind() {
    const el = this.el;
    el.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => {
      this.mode = b.dataset.mode;
      el.querySelectorAll('[data-mode]').forEach((x) => x.classList.toggle('on', x === b));
      el.querySelector('.difficulty').classList.toggle('off', this.mode !== 'vsBot');
      this.updateRivalLabel();
      audioEngine.playClick();
    }));

    el.querySelectorAll('[data-diff]').forEach((b) => b.addEventListener('click', () => {
      this.difficulty = b.dataset.diff;
      settingsManager.set('difficulty', this.difficulty);
      el.querySelectorAll('[data-diff]').forEach((x) => {
        x.classList.toggle('on', x === b);
        x.setAttribute('aria-checked', String(x === b));
      });
      audioEngine.playClick();
    }));

    el.querySelectorAll('.hero-card').forEach((c) => {
      const pick = () => {
        this.hero = c.dataset.hero;
        el.querySelectorAll('.hero-card').forEach((x) => {
          x.classList.toggle('on', x === c);
          x.setAttribute('aria-checked', String(x === c));
        });
        audioEngine.playClick();
      };
      c.addEventListener('click', pick);
      c.addEventListener('keydown', (e) => {
        if (e.code === 'Space') { e.preventDefault(); pick(); }
      });
    });

    el.querySelectorAll('[data-rival]').forEach((b) => b.addEventListener('click', () => {
      this.rival = b.dataset.rival;
      el.querySelectorAll('[data-rival]').forEach((x) => x.classList.toggle('on', x === b));
      audioEngine.playClick();
    }));

    el.querySelectorAll('[data-arena]').forEach((b) => b.addEventListener('click', () => {
      this.arena = b.dataset.arena;
      el.querySelectorAll('[data-arena]').forEach((x) => x.classList.toggle('on', x === b));
      audioEngine.playClick();
    }));

    el.querySelector('#start').addEventListener('click', () => this.start());
    el.querySelector('[data-open="settings"]').addEventListener('click', () => this.openSettings());
    el.querySelector('[data-open="controls"]').addEventListener('click', () => this.openControls());

    // Enter — jangni boshlash (menyu ochiq va oyna yoʻq paytda)
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Enter' && this.el.style.display !== 'none' && !document.querySelector('.modal')) this.start();
    });
  }

  start() {
    let rival = this.rival;
    if (rival === 'random') {
      // Tasodifiy raqib — imkon qadar oʻyinchi tanlaganidan boshqa qahramon
      const others = HERO_IDS.filter((id) => id !== this.hero);
      rival = others[Math.floor(Math.random() * others.length)];
    }
    audioEngine.playTacticalVoice('engage');
    this.hide();
    const ids = Object.keys(ARENAS);
    const arena = this.arena === 'random' ? ids[Math.floor(Math.random() * ids.length)] : this.arena;
    this.onStart({ mode: this.mode, hero: this.hero, rival, difficulty: this.difficulty, arena });
  }

  updateRivalLabel() {
    this.el.querySelector('#rival-label').textContent = this.mode === 'vsBot' ? 'Bot qahramoni:' : '2-oʻyinchi:';
  }

  updateRecord() {
    const r = settingsManager.get('record') || { wins: 0, losses: 0 };
    const node = this.el.querySelector('#record');
    node.innerHTML = r.wins + r.losses === 0
      ? 'Hali botga qarshi oʻynamadingiz'
      : `${icons.trophy}<span>Botga qarshi: <b>${r.wins}</b> gʻalaba, <b>${r.losses}</b> magʻlubiyat</span>`;
  }

  recordResult(won) {
    const r = { ...(settingsManager.get('record') || { wins: 0, losses: 0 }) };
    if (won) r.wins++;
    else r.losses++;
    settingsManager.set('record', r);
    this.updateRecord();
  }

  startPortraits() {
    if (this.raf) return;
    const tick = () => {
      for (const p of this.portraits) {
        const { cv, ctx, f } = p;
        f.updateCapePhysics(1 / 60);
        ctx.clearRect(0, 0, cv.width, cv.height);
        this.renderer.renderPortrait(ctx, f, cv.width / 2 - 6, cv.height - 22, 1.65);
      }
      this.raf = requestAnimationFrame(tick);
    };
    tick();
  }

  stopPortraits() {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = null;
  }

  show() {
    this.el.style.display = '';
    this.startPortraits();
  }

  hide() {
    this.el.style.display = 'none';
    this.stopPortraits();
  }

  // ---------- Oynalar ----------
  modal(title, body) {
    audioEngine.playModal(true);
    const m = document.createElement('div');
    m.className = 'modal';
    m.innerHTML = `
      <div class="modal-box" role="dialog" aria-modal="true" aria-label="${title}">
        <div class="modal-head">
          <h2>${title}</h2>
          <button class="icon-btn" data-close aria-label="Yopish">${icons.close}</button>
        </div>
        ${body}
      </div>`;
    const close = () => {
      audioEngine.playModal(false);
      m.remove();
      window.removeEventListener('keydown', onKey);
    };
    const onKey = (e) => { if (e.code === 'Escape') close(); };
    m.addEventListener('click', (e) => { if (e.target === m || e.target.closest('[data-close]')) close(); });
    window.addEventListener('keydown', onKey);
    this.container.appendChild(m);
    return m;
  }

  openControls() {
    const table = (rows) => `<table>${rows.map(([k, v]) => `<tr><td><kbd>${k}</kbd></td><td>${v}</td></tr>`).join('')}</table>`;
    this.modal('Boshqaruv', `
      <div class="controls-grid">
        <div><h3>1-oʻyinchi</h3>${table(uz.controls.p1)}</div>
        <div><h3>2-oʻyinchi</h3>${table(uz.controls.p2)}</div>
      </div>
      <p class="hint">Telefonda: chap tomonda yurish uchun dastak, oʻngda zarba tugmalari. Blokni raqib urishidan sal oldin bossangiz, zarbani qaytarasiz va u bir lahza gangib qoladi.</p>
    `);
  }

  openSettings() {
    const s = settingsManager;
    const row = (label, key, opts) => `
      <div class="set-row">
        <span>${label}</span>
        <div class="seg">${opts.map(([v, t]) => `<button class="chip ${s.get(key) === v ? 'on' : ''}" data-key="${key}" data-val='${JSON.stringify(v)}'>${t}</button>`).join('')}</div>
      </div>`;
    const m = this.modal('Sozlamalar', `
      ${row('Musiqa', 'music', [[true, 'Yoqilgan'], [false, 'Oʻchirilgan']])}
      ${row('Ovoz effektlari', 'sfx', [[true, 'Yoqilgan'], [false, 'Oʻchirilgan']])}
      ${row('Ekran silkinishi', 'shake', [[1, 'Toʻliq'], [0.5, 'Yarim'], [0, 'Yoʻq']])}
      <p class="hint">Sozlamalar shu brauzerda saqlanadi.</p>
    `);
    m.querySelectorAll('[data-key]').forEach((b) => b.addEventListener('click', () => {
      const key = b.dataset.key;
      s.set(key, JSON.parse(b.dataset.val));
      m.querySelectorAll(`[data-key="${key}"]`).forEach((x) => x.classList.toggle('on', x === b));
      this.applyAudioSettings();
      audioEngine.playClick();
    }));
  }

  applyAudioSettings() {
    audioEngine.bgmEnabled = settingsManager.get('music') !== false;
    audioEngine.enabled = settingsManager.get('sfx') !== false;
  }

  // ---------- Pauza ----------
  showPause(onResume, onQuit) {
    const m = this.modal('Pauza', `
      <div class="result-actions">
        <button class="btn primary" data-act="resume"><span>Davom etish</span></button>
        <button class="btn ghost" data-act="quit">${icons.home}<span>Menyuga chiqish</span></button>
      </div>
      <p class="hint">Escape — davom etish</p>
    `);
    let done = false;
    const finish = (fn) => {
      if (done) return;
      done = true;
      m.remove();
      observer.disconnect();
      fn();
    };
    // Oyna Escape yoki × bilan yopilsa ham oʻyin davom etadi
    const observer = new MutationObserver(() => { if (!m.isConnected) finish(onResume); });
    observer.observe(this.container, { childList: true });
    m.querySelector('[data-act="resume"]').addEventListener('click', () => finish(onResume));
    m.querySelector('[data-act="quit"]').addEventListener('click', () => finish(onQuit));
  }

  // ---------- Jang natijasi ----------
  showResult({ winner, p1Wins, p2Wins, mode, stats }, onRematch) {
    if (this.resultEl) this.resultEl.remove();
    const youWon = winner.id === 'p1';
    let title;
    if (mode === 'vsBot') title = youWon ? 'Siz yutdingiz!' : 'Bu safar yutqazdingiz';
    else title = `${winner.name} yutdi!`;

    const statRows = mode === 'vsBot' ? `
      <dl class="stats">
        <div><dt>Eng uzun kombo</dt><dd>${stats.maxCombo} zarba</dd></div>
        <div><dt>Qaytarilgan zarbalar</dt><dd>${stats.parryCount}</dd></div>
        <div><dt>Yetkazilgan zarar</dt><dd>${Math.round(stats.totalDamage)}</dd></div>
        <div><dt>Aniqlik</dt><dd>${stats.accuracy === null ? '—' : stats.accuracy + '%'}</dd></div>
      </dl>` : '';

    const el = document.createElement('div');
    el.className = 'modal result';
    el.innerHTML = `
      <div class="modal-box">
        <h2 class="${youWon || mode !== 'vsBot' ? 'win' : 'lose'}">${title}</h2>
        <p class="score">${p1Wins} : ${p2Wins}</p>
        ${statRows}
        ${mode === 'vsBot' && !youWon ? '<p class="hint">Maslahat: raqib urayotganda U tugmasini bosing — zarba qaytadi.</p>' : ''}
        <div class="result-actions">
          <button class="btn primary" data-act="again">${icons.retry}<span>Yana bir jang</span></button>
          <button class="btn ghost" data-act="menu">${icons.home}<span>Menyuga</span></button>
        </div>
      </div>`;
    this.resultEl = el;
    this.container.appendChild(el);
    el.querySelector('[data-act="again"]').addEventListener('click', () => {
      audioEngine.playClick();
      el.remove();
      this.resultEl = null;
      onRematch();
    });
    el.querySelector('[data-act="menu"]').addEventListener('click', () => {
      audioEngine.playClick();
      el.remove();
      this.resultEl = null;
      this.show();
      if (this.onMenu) this.onMenu();
    });
  }
}

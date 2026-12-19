// Jang maydonlari. Har biri qatlamlardan iborat: osmon → uzoq manzara → oʻrta qatlam → zamin.
// Uzoq qatlamlar kamera bilan sekinroq siljiydi (parallaks). Fon qahramonlardan xiraroq chiziladi,
// shunda qalin konturli qahramonlar unda yaxshi ajralib turadi.

const GROUND = 520;
const W = 1280;

export const ARENAS = {
  castle: { name: 'Qalʼa hovlisi' },
  bamboo: { name: 'Bambuk bogʻi' },
  ice: { name: 'Muz choʻqqisi' },
};

// Har safar bir xil chiqadigan "tasodifiy" sonlar (bambuk, archalar joyi uchun)
function seeded(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export class ArenaRenderer {
  constructor() {
    this.arena = 'castle';
    this.t = 0;
    this.decals = [];
    this.ambient = [];
    this.setArena('castle');
  }

  setArena(id) {
    this.arena = ARENAS[id] ? id : 'castle';
    this.decals = [];
    // Havoda suzib yuradigan mayda narsalar: changlar, gulbargilar yoki qor
    const rnd = seeded(7);
    this.ambient = [];
    const count = this.arena === 'ice' ? 70 : this.arena === 'bamboo' ? 26 : 30;
    for (let i = 0; i < count; i++) {
      this.ambient.push({
        x: rnd() * W,
        y: rnd() * GROUND,
        s: 0.6 + rnd() * 1.2,
        ph: rnd() * Math.PI * 2,
        sp: 0.6 + rnd() * 0.8,
      });
    }
    const r2 = seeded(this.arena === 'bamboo' ? 11 : 23);
    this.props = [];
    for (let i = 0; i < 26; i++) this.props.push({ a: r2(), b: r2(), c: r2() });
  }

  addDecal(type, x, y = GROUND, radius = 26) {
    this.decals.push({ type, x, y, radius: radius * (0.8 + Math.random() * 0.4), life: 10, maxLife: 10 });
    if (this.decals.length > 30) this.decals.shift();
  }

  update(dt) {
    this.t += dt;
    for (let i = this.decals.length - 1; i >= 0; i--) {
      this.decals[i].life -= dt;
      if (this.decals[i].life <= 0) this.decals.splice(i, 1);
    }
    for (const a of this.ambient) {
      if (this.arena === 'ice') {
        a.y += 40 * a.sp * dt;
        a.x += Math.sin(this.t * 0.8 + a.ph) * 12 * dt;
      } else if (this.arena === 'bamboo') {
        a.y += 22 * a.sp * dt;
        a.x += (18 + Math.sin(this.t + a.ph) * 20) * dt;
      } else {
        a.y -= 8 * a.sp * dt;
        a.x += Math.sin(this.t * 0.5 + a.ph) * 6 * dt;
      }
      if (a.y > GROUND + 10) a.y = -10;
      if (a.y < -10) a.y = GROUND;
      if (a.x > W + 10) a.x = -10;
    }
  }

  // Parallaks siljishi: depth=0 — osmondagi narsa (kamera bilan birga yuradi), 1 — zamin bilan bir xil
  shift(camera, depth) {
    return { x: (camera.x - 640) * (1 - depth), y: (camera.y - 360) * (1 - depth) * 0.6 };
  }

  render(ctx, camera, arenaObjects) {
    if (this.arena === 'bamboo') this.drawBamboo(ctx, camera);
    else if (this.arena === 'ice') this.drawIce(ctx, camera);
    else this.drawCastle(ctx, camera);

    this.drawDecals(ctx);
    if (arenaObjects) arenaObjects.render(ctx, this.arena);
  }

  // Zamindan pastdagi va oldingi narsalardan oldin chiziladigan havodagi zarralar
  drawAmbient(ctx, color, kind) {
    ctx.save();
    ctx.fillStyle = color;
    for (const a of this.ambient) {
      ctx.globalAlpha = kind === 'dust' ? 0.35 + Math.sin(this.t * 2 + a.ph) * 0.2 : 0.85;
      if (kind === 'petal') {
        ctx.save();
        ctx.translate(a.x, a.y);
        ctx.rotate(this.t * a.sp * 2 + a.ph);
        ctx.beginPath();
        ctx.ellipse(0, 0, 4 * a.s, 2.2 * a.s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(a.x, a.y, (kind === 'snow' ? 2.2 : 1.6) * a.s, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  ink(ctx, fill, stroke, width, build) {
    build();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
  }

  sky(ctx, stops) {
    const g = ctx.createLinearGradient(0, 0, 0, GROUND);
    stops.forEach(([p, c]) => g.addColorStop(p, c));
    ctx.fillStyle = g;
    ctx.fillRect(-200, -200, W + 400, GROUND + 400);
  }

  // Togʻ yoki tepalik chizigʻi
  ridge(ctx, color, baseY, amp, freq, phase, offX, offY) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-250 + offX, GROUND + offY + 40);
    for (let x = -250; x <= W + 250; x += 20) {
      const y = baseY + Math.sin(x * freq + phase) * amp + Math.sin(x * freq * 2.7 + phase * 2) * amp * 0.35;
      ctx.lineTo(x + offX, y + offY);
    }
    ctx.lineTo(W + 250 + offX, GROUND + offY + 40);
    ctx.closePath();
    ctx.fill();
  }

  // ===================== 1. QALʼA HOVLISI =====================
  drawCastle(ctx, camera) {
    const t = this.t;
    this.sky(ctx, [[0, '#4e2f52'], [0.45, '#a8526a'], [0.8, '#e88a5f'], [1, '#f6bf7e']]);

    // Botayotgan quyosh
    let s = this.shift(camera, 0.05);
    ctx.save();
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = '#ffd98f';
    ctx.beginPath();
    ctx.arc(930 + s.x, 330 + s.y, 78, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    s = this.shift(camera, 0.15);
    this.ridge(ctx, '#9a5160', 400, 18, 0.006, 1.2, s.x, s.y);
    s = this.shift(camera, 0.3);
    this.ridge(ctx, '#7c4355', 440, 14, 0.009, 3.1, s.x, s.y);

    // Qalʼa devori va minoralar
    s = this.shift(camera, 0.55);
    ctx.save();
    ctx.translate(s.x, s.y);
    const wallTop = 330;
    const OUT = '#3a2028';
    this.ink(ctx, '#7d4a4a', OUT, 2, () => {
      ctx.beginPath();
      ctx.moveTo(-200, GROUND);
      ctx.lineTo(-200, wallTop);
      for (let x = -200; x < W + 200; x += 44) {
        ctx.lineTo(x, wallTop - 18); ctx.lineTo(x + 24, wallTop - 18); ctx.lineTo(x + 24, wallTop); ctx.lineTo(x + 44, wallTop);
      }
      ctx.lineTo(W + 200, GROUND);
      ctx.closePath();
    });
    // Toshlar choki
    ctx.strokeStyle = 'rgba(58, 32, 40, 0.35)';
    ctx.lineWidth = 2;
    for (let row = 0; row < 5; row++) {
      const y = wallTop + 18 + row * 36;
      ctx.beginPath();
      ctx.moveTo(-200, y); ctx.lineTo(W + 200, y);
      ctx.stroke();
      for (let x = -200 + (row % 2) * 40; x < W + 200; x += 80) {
        ctx.beginPath();
        ctx.moveTo(x, y); ctx.lineTo(x, y + 36);
        ctx.stroke();
      }
    }
    // Ikki minora: konussimon tom va hilpirayotgan bayroq
    for (const tx of [150, 1010]) {
      this.ink(ctx, '#8d5550', OUT, 2.5, () => { ctx.beginPath(); ctx.rect(tx, 210, 120, GROUND - 210); });
      this.ink(ctx, '#b0473a', OUT, 2.5, () => {
        ctx.beginPath(); ctx.moveTo(tx - 14, 212); ctx.lineTo(tx + 60, 120); ctx.lineTo(tx + 134, 212); ctx.closePath();
      });
      this.ink(ctx, '#2c1a1e', null, 0, () => {
        ctx.beginPath(); ctx.moveTo(tx + 48, 300); ctx.lineTo(tx + 48, 270); ctx.arc(tx + 60, 270, 12, Math.PI, 0); ctx.lineTo(tx + 72, 300); ctx.closePath();
      });
      ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(tx + 60, 120); ctx.lineTo(tx + 60, 82); ctx.stroke();
      const wv = Math.sin(t * 4 + tx) * 4;
      this.ink(ctx, '#f0c35a', OUT, 2, () => {
        ctx.beginPath(); ctx.moveTo(tx + 60, 84);
        ctx.quadraticCurveTo(tx + 76, 80 + wv, tx + 94, 88 + wv);
        ctx.quadraticCurveTo(tx + 78, 94 - wv, tx + 60, 100);
        ctx.closePath();
      });
    }
    // Devordagi bayroqlar (qizil, oltin doirali)
    for (const bx of [430, 640, 850]) {
      const sway = Math.sin(t * 1.6 + bx) * 3;
      this.ink(ctx, '#a83a33', OUT, 2, () => {
        ctx.beginPath();
        ctx.moveTo(bx - 28, 350); ctx.lineTo(bx + 28, 350);
        ctx.lineTo(bx + 28 + sway, 440); ctx.lineTo(bx + sway, 424); ctx.lineTo(bx - 28 + sway, 440);
        ctx.closePath();
      });
      this.ink(ctx, '#e8b547', OUT, 2, () => { ctx.beginPath(); ctx.arc(bx + sway * 0.5, 384, 11, 0, Math.PI * 2); });
    }
    // Mashʼalalar: yumshoq nur va lipillayotgan olov
    for (const fx of [330, 535, 745, 950]) {
      const fl = Math.sin(t * 11 + fx) * 0.12 + Math.sin(t * 17 + fx * 2) * 0.08;
      const glow = ctx.createRadialGradient(fx, 380, 2, fx, 380, 70);
      glow.addColorStop(0, 'rgba(255, 190, 90, 0.45)');
      glow.addColorStop(1, 'rgba(255, 150, 60, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(fx - 70, 310, 140, 140);
      this.ink(ctx, '#3a2420', OUT, 2, () => { ctx.beginPath(); ctx.rect(fx - 4, 386, 8, 24); });
      this.ink(ctx, '#ffb347', '#c2512a', 2, () => {
        ctx.beginPath();
        ctx.moveTo(fx - 7, 388);
        ctx.quadraticCurveTo(fx - 8, 374, fx, 362 - fl * 30);
        ctx.quadraticCurveTo(fx + 8, 374, fx + 7, 388);
        ctx.closePath();
      });
    }
    ctx.restore();

    this.drawAmbient(ctx, '#ffe2a8', 'dust');

    // Tosh zamin
    this.floor(ctx, '#a07c62', '#7f6250', '#4a3428', (y, i) => {
      // Plitalar chizigʻi
      ctx.strokeStyle = 'rgba(74, 52, 40, 0.45)';
      ctx.lineWidth = 2;
      for (let x = -40 + (i % 2) * 50; x < W + 40; x += 100) {
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 8 * i, y + 34); ctx.stroke();
      }
    });
  }

  // ===================== 2. BAMBUK BOGʻI =====================
  drawBamboo(ctx, camera) {
    const t = this.t;
    this.sky(ctx, [[0, '#262449'], [0.5, '#4d3f73'], [0.85, '#9a6b93'], [1, '#d898a2']]);

    let s = this.shift(camera, 0.04);
    ctx.save();
    const mg = ctx.createRadialGradient(290 + s.x, 160 + s.y, 40, 290 + s.x, 160 + s.y, 140);
    mg.addColorStop(0, 'rgba(255, 240, 214, 0.35)');
    mg.addColorStop(1, 'rgba(255, 240, 214, 0)');
    ctx.fillStyle = mg;
    ctx.fillRect(140 + s.x, 10 + s.y, 300, 300);
    ctx.fillStyle = '#fff1d6';
    ctx.beginPath();
    ctx.arc(290 + s.x, 160 + s.y, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    s = this.shift(camera, 0.15);
    this.ridge(ctx, '#463a68', 360, 40, 0.005, 0.4, s.x, s.y);
    s = this.shift(camera, 0.3);
    this.ridge(ctx, '#3a3058', 420, 24, 0.008, 2.2, s.x, s.y);

    // Bambuklar: orqa qator xira, oldingisi toʻqroq va konturli
    const drawStalks = (depth, color, node, count, width, outline) => {
      const sh = this.shift(camera, depth);
      ctx.save();
      ctx.translate(sh.x, sh.y);
      for (let i = 0; i < count; i++) {
        const p = this.props[i % this.props.length];
        const x = -150 + (i / count) * (W + 300) + p.a * 50;
        const sway = Math.sin(t * 0.9 + i) * (4 + p.b * 6);
        const top = 40 + p.c * 120;
        ctx.strokeStyle = outline || color;
        ctx.lineCap = 'round';
        if (outline) {
          ctx.lineWidth = width + 4;
          ctx.beginPath(); ctx.moveTo(x, GROUND); ctx.quadraticCurveTo(x, (GROUND + top) / 2, x + sway, top); ctx.stroke();
        }
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.beginPath(); ctx.moveTo(x, GROUND); ctx.quadraticCurveTo(x, (GROUND + top) / 2, x + sway, top); ctx.stroke();
        // Boʻgʻinlar va barglar
        for (let y = GROUND - 50; y > top + 20; y -= 58) {
          const k = (GROUND - y) / (GROUND - top);
          const nx = x + sway * k * k;
          ctx.strokeStyle = node;
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(nx - width / 2, y); ctx.lineTo(nx + width / 2, y); ctx.stroke();
          if ((y + i * 13) % 3 < 1.2) {
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.ellipse(nx + 16, y - 6, 18, 4, -0.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      ctx.restore();
    };
    drawStalks(0.4, '#36585a', '#2c4648', 16, 10, null);
    drawStalks(0.65, '#3e7a5a', '#2c5a42', 11, 14, '#1d2b2a');

    // Osilib turgan qogʻoz chiroqlar
    s = this.shift(camera, 0.7);
    for (const [lx, ly] of [[380, 230], [900, 250]]) {
      const sw = Math.sin(t * 1.3 + lx) * 0.08;
      ctx.save();
      ctx.translate(lx + s.x, s.y);
      ctx.rotate(sw);
      const g = ctx.createRadialGradient(0, ly, 4, 0, ly, 80);
      g.addColorStop(0, 'rgba(255, 170, 90, 0.4)');
      g.addColorStop(1, 'rgba(255, 170, 90, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(-80, ly - 80, 160, 160);
      ctx.strokeStyle = '#1d1a2a';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(0, ly - 22); ctx.stroke();
      this.ink(ctx, '#e8623e', '#1d1a2a', 2.5, () => { ctx.beginPath(); ctx.ellipse(0, ly, 18, 24, 0, 0, Math.PI * 2); });
      this.ink(ctx, '#1d1a2a', null, 0, () => { ctx.beginPath(); ctx.rect(-9, ly - 27, 18, 5); ctx.rect(-9, ly + 22, 18, 5); });
      ctx.restore();
    }

    this.drawAmbient(ctx, '#f4b4c4', 'petal');

    // Yogʻoch supa
    this.floor(ctx, '#9a6644', '#7a4e34', '#3b241a', (y, i) => {
      ctx.strokeStyle = 'rgba(59, 36, 26, 0.5)';
      ctx.lineWidth = 2;
      for (let x = (i * 37) % 160 - 40; x < W + 40; x += 160) {
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 34); ctx.stroke();
      }
    });
  }

  // ===================== 3. MUZ CHOʻQQISI =====================
  drawIce(ctx, camera) {
    this.sky(ctx, [[0, '#7fb3dc'], [0.6, '#b4d6ee'], [1, '#e2f0f8']]);

    // Qorli togʻlar (choʻqqilarida oq qalpoq)
    const peaks = (depth, base, cap, list) => {
      const s = this.shift(camera, depth);
      ctx.save();
      ctx.translate(s.x, s.y);
      for (const [x, h, w] of list) {
        ctx.fillStyle = base;
        ctx.beginPath(); ctx.moveTo(x - w, GROUND); ctx.lineTo(x, GROUND - h); ctx.lineTo(x + w, GROUND); ctx.closePath(); ctx.fill();
        ctx.fillStyle = cap;
        ctx.beginPath();
        ctx.moveTo(x - w * 0.28, GROUND - h * 0.72);
        ctx.lineTo(x, GROUND - h);
        ctx.lineTo(x + w * 0.28, GROUND - h * 0.72);
        ctx.lineTo(x + w * 0.12, GROUND - h * 0.66);
        ctx.lineTo(x, GROUND - h * 0.74);
        ctx.lineTo(x - w * 0.14, GROUND - h * 0.65);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    };
    peaks(0.12, '#9fbfd8', '#f4f9fd', [[120, 330, 300], [520, 380, 320], [980, 350, 330], [1380, 300, 280]]);
    peaks(0.3, '#7fa3c2', '#eef6fc', [[-60, 220, 220], [330, 250, 240], [760, 230, 250], [1150, 260, 240]]);

    // Archalar, uchlarida qor
    const s = this.shift(camera, 0.6);
    ctx.save();
    ctx.translate(s.x, s.y);
    for (let i = 0; i < 14; i++) {
      const p = this.props[i];
      const x = -120 + i * 110 + p.a * 40;
      const h = 90 + p.b * 70;
      const w = h * 0.38;
      for (let k = 0; k < 3; k++) {
        const ty = GROUND - h + k * h * 0.26;
        const tw = w * (0.55 + k * 0.25);
        this.ink(ctx, '#2f5d62', '#1c3a3e', 2, () => {
          ctx.beginPath(); ctx.moveTo(x, ty); ctx.lineTo(x + tw, ty + h * 0.42); ctx.lineTo(x - tw, ty + h * 0.42); ctx.closePath();
        });
        ctx.fillStyle = '#f4f9fd';
        ctx.beginPath(); ctx.moveTo(x, ty + 2); ctx.lineTo(x + tw * 0.4, ty + h * 0.17); ctx.lineTo(x - tw * 0.4, ty + h * 0.17); ctx.closePath(); ctx.fill();
      }
    }
    ctx.restore();

    this.drawAmbient(ctx, '#ffffff', 'snow');

    // Qorli zamin, ustida muz parchalari
    this.floor(ctx, '#eef5fb', '#cfe0ee', '#5a7d99', (y, i) => {
      if (i === 0) {
        ctx.fillStyle = 'rgba(160, 210, 240, 0.6)';
        for (const [x, w] of [[180, 120], [560, 160], [980, 110]]) {
          ctx.beginPath(); ctx.ellipse(x, y + 18, w, 9, 0, 0, Math.PI * 2); ctx.fill();
        }
      }
    });
  }

  // Zamin: yuqori lab (konturli) va pastga qorayib boruvchi qatorlar
  floor(ctx, top, body, ink, rowDetail) {
    ctx.save();
    const g = ctx.createLinearGradient(0, GROUND, 0, 720);
    g.addColorStop(0, body);
    g.addColorStop(1, this.darken(body, 0.45));
    ctx.fillStyle = g;
    ctx.fillRect(-200, GROUND, W + 400, 400);
    for (let i = 0; i < 5; i++) {
      const y = GROUND + 14 + i * 40;
      ctx.strokeStyle = `rgba(0, 0, 0, ${0.12 + i * 0.03})`;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-200, y); ctx.lineTo(W + 200, y); ctx.stroke();
      rowDetail(y, i);
    }
    // Yuqori lab
    ctx.fillStyle = top;
    ctx.fillRect(-200, GROUND - 2, W + 400, 16);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-200, GROUND - 2); ctx.lineTo(W + 200, GROUND - 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-200, GROUND + 14); ctx.lineTo(W + 200, GROUND + 14); ctx.stroke();
    ctx.restore();
  }

  darken(hex, k) {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.round(((n >> 16) & 255) * (1 - k));
    const gg = Math.round(((n >> 8) & 255) * (1 - k));
    const b = Math.round((n & 255) * (1 - k));
    return `rgb(${r}, ${gg}, ${b})`;
  }

  // Zarbadan qolgan izlar: kuyik, qirov yoki soya dogʻi
  drawDecals(ctx) {
    ctx.save();
    for (const d of this.decals) {
      ctx.globalAlpha = Math.min(1, d.life / (d.maxLife * 0.35)) * 0.8;
      ctx.beginPath();
      ctx.ellipse(d.x, d.y + 5, d.radius, d.radius * 0.22, 0, 0, Math.PI * 2);
      if (d.type === 'scorch') ctx.fillStyle = 'rgba(40, 22, 14, 0.55)';
      else if (d.type === 'frost') ctx.fillStyle = 'rgba(200, 235, 255, 0.7)';
      else ctx.fillStyle = 'rgba(70, 50, 110, 0.45)';
      ctx.fill();
    }
    ctx.restore();
  }
}

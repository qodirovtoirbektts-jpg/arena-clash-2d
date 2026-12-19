// Qahramonlarni chizish: rangli multfilm uslubi, qalin kontur, oddiy skelet va holatga qarab pozalar.
// Koordinatalar: (0, 0) — oyoq ostidagi yer nuqtasi, qahramon oʻngga qaraydi (+x), yuqori — manfiy y.
// Burchaklar: 0 — aʼzo pastga osilgan, musbat — oldinga (+x) buriladi.

const INK = '#2a1d14';
const OUT = 3; // kontur qalinligi

const LOOKS = {
  blaze_knight: {
    build: { torso: 34, shoulderW: 17, waistW: 12, upperArm: 18, foreArm: 17, thigh: 21, shin: 21, armW: 11, legW: 12, headR: 17 },
    skin: '#f1c29b', skinShade: '#d9a37a',
    main: '#b9c3cd', mainShade: '#8794a1',
    trim: '#e8b547', cloth: '#c8392b', clothShade: '#9a2a20',
    boots: '#5a4030', hair: '#7a4a2a', eye: '#3b2a1e',
  },
  shadow_ninja: {
    build: { torso: 32, shoulderW: 12, waistW: 9, upperArm: 17, foreArm: 16, thigh: 21, shin: 21, armW: 8, legW: 9, headR: 15 },
    skin: '#e8b48a', skinShade: '#c99068',
    main: '#46407a', mainShade: '#2f2a58',
    trim: '#e9e1cf', cloth: '#e0483e', clothShade: '#b0322a',
    boots: '#2f2a58', hair: '#1f1b3a', eye: '#1f1b3a',
  },
  frost_mage: {
    build: { torso: 32, shoulderW: 13, waistW: 11, upperArm: 17, foreArm: 16, thigh: 20, shin: 20, armW: 9, legW: 9, headR: 16 },
    skin: '#f3cfb0', skinShade: '#dcae8c',
    main: '#4f86c6', mainShade: '#3a6aa3',
    trim: '#f4efe2', cloth: '#2f5a8f', clothShade: '#244a77',
    boots: '#3b3550', hair: '#eef3fa', eye: '#24304a',
  },
};

// Ikki oʻyinchi bir xil qahramonni tanlasa, ikkinchisi boshqa rangdagi kiyimda chiqadi
const ALT = {
  blaze_knight: { cloth: '#3f6fb5', clothShade: '#2f548c', trim: '#d9dde2', hair: '#2e2a26' },
  shadow_ninja: { main: '#2f6b5a', mainShade: '#21503f', cloth: '#f2b33d', clothShade: '#c98d22' },
  frost_mage: { main: '#8a62bf', mainShade: '#6c4a9c', cloth: '#4c3577', clothShade: '#3c2a5e', hair: '#f2d27a' },
};
const lookOf = (id, alt) => {
  const base = LOOKS[id] || LOOKS.blaze_knight;
  return alt ? { ...base, ...ALT[id] } : base;
};

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
const dirOf = (a) => [Math.sin(a), Math.cos(a)];

// Kalit kadrlar orasida silliq oʻtish: frames = [[vaqt, qiymat], ...]
function keys(frames, t) {
  if (t <= frames[0][0]) return frames[0][1];
  for (let i = 1; i < frames.length; i++) {
    if (t <= frames[i][0]) {
      const [t0, v0] = frames[i - 1];
      const [t1, v1] = frames[i];
      return lerp(v0, v1, ease((t - t0) / (t1 - t0)));
    }
  }
  return frames[frames.length - 1][1];
}

export class FighterRenderer {
  render(ctx, fighter, isAnimeKo = false) {
    if (!fighter) return;
    const t = performance.now() / 1000;
    const { x, y, facing, heroConfig, isAwakened, hitFlashTimer, afterimages } = fighter;
    const look = lookOf(heroConfig.id, fighter.altLook);

    // 1. Tez harakatdagi izlar — qahramonning yarim shaffof nusxalari
    if (afterimages && afterimages.length > 0) {
      for (const g of afterimages) {
        ctx.save();
        ctx.translate(g.x, g.y);
        ctx.scale(g.facing, 1);
        ctx.globalAlpha = g.alpha * 0.6;
        this.drawCharacter(ctx, look, g.heroId, this.getPose({ ...fighter, state: g.state }, t), 0, { flat: look.cloth, noInk: true });
        ctx.restore();
      }
    }

    // 2. Yerdagi soya (balandlikka qarab kichrayadi)
    const distFromGround = Math.max(0, 520 - y);
    const shadowScale = Math.max(0.3, 1.0 - distFromGround / 320);
    ctx.save();
    ctx.translate(x, 520);
    ctx.scale(shadowScale, shadowScale * 0.25);
    ctx.fillStyle = `rgba(20, 10, 5, ${Math.max(0.12, 0.4 - distFromGround / 500)})`;
    ctx.beginPath();
    ctx.arc(0, 0, 40, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const pose = this.getPose(fighter, t);
    const weaponIndex = fighter.currentWeaponIndex || 0;

    ctx.save();
    ctx.translate(x, y);

    // 3. Choʻzilish va siqilish (sakrash, yugurish, nafas)
    let sx = 1, sy = 1;
    if (!fighter.isGrounded) {
      if (fighter.vy < -100) { sx = 0.94; sy = 1.06; }
      else if (fighter.vy > 100) { sx = 1.04; sy = 0.97; }
    } else if (fighter.state === 'idle') {
      const b = Math.sin(t * 3.2) * 0.018;
      sy = 1 + b; sx = 1 - b * 0.5;
    }
    ctx.scale(facing * sx, sy);

    // Nokaut paytida sekinlashtirilgan dramatik kadr: faqat siluet
    if (isAnimeKo) {
      this.drawCharacter(ctx, look, heroConfig.id, pose, weaponIndex, { flat: fighter.isDead ? '#1a1210' : '#d8432f', noInk: false, inkColor: '#1a1210' });
      ctx.restore();
      return;
    }

    // 4. Gʻazab holati (jon 20% dan kam): qahramon atrofida rangli kontur
    if (isAwakened && !fighter.isDead) {
      ctx.save();
      ctx.globalAlpha = 0.45 + Math.sin(t * 10) * 0.2;
      this.drawCharacter(ctx, look, heroConfig.id, pose, weaponIndex, { flat: look.cloth, inkColor: look.cloth, extra: 5 });
      ctx.restore();
    }

    const flash = hitFlashTimer > 0;
    this.drawCharacter(ctx, look, heroConfig.id, pose, weaponIndex, flash ? { flat: '#ffffff', inkColor: INK } : {}, fighter);

    ctx.restore();
  }

  // Menyu kartochkasi uchun: qahramon turgan holatda, soyasiz, berilgan nuqtada
  renderPortrait(ctx, fighter, cx, groundY, scale = 1) {
    const t = performance.now() / 1000;
    const look = LOOKS[fighter.heroConfig.id] || LOOKS.blaze_knight;
    ctx.save();
    ctx.translate(cx, groundY);
    ctx.scale(scale, scale);
    ctx.fillStyle = 'rgba(20, 10, 5, 0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 34, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    const b = Math.sin(t * 3.2) * 0.018;
    ctx.scale(1 - b * 0.5, 1 + b);
    this.drawCharacter(ctx, look, fighter.heroConfig.id, this.getPose(fighter, t), fighter.currentWeaponIndex || 0, {}, fighter);
    ctx.restore();
  }

  // ---------- POZALAR ----------
  getPose(f, t) {
    const combat = f.heroConfig.combat;
    const state = f.isDead ? 'ko' : f.state;
    const progress = (duration) => clamp01(1 - (f.stateTimer || 0) / duration);

    // Asosiy turish holati: qurol oldinda, tizzalar biroz bukilgan
    const p = {
      lean: 0.06, roll: 0, lieDown: 0,
      fa: { s: 0.55, e: 1.1, w: 1.35 },
      ba: { s: -0.15, e: 0.9, w: 1.2 },
      fl: { h: 0.28, k: -0.35 },
      bl: { h: -0.22, k: -0.2 },
      headTilt: 0, face: 'normal', swing: null, cast: 0,
    };

    // Nafas olish
    const breath = Math.sin(t * 3.2);
    p.fa.s += breath * 0.03;
    p.ba.s += breath * 0.03;

    const airborne = f.isGrounded === false;

    if (state === 'run' && !airborne) {
      const ph = t * 11;
      p.lean = 0.22;
      p.fl.h = Math.sin(ph) * 0.75;
      p.fl.k = -0.25 - Math.max(0, -Math.cos(ph)) * 1.2;
      p.bl.h = Math.sin(ph + Math.PI) * 0.75;
      p.bl.k = -0.25 - Math.max(0, -Math.cos(ph + Math.PI)) * 1.2;
      p.ba.s = -Math.sin(ph) * 0.7;
      p.ba.e = 1.2;
      p.fa.s = 0.7 + Math.sin(ph) * 0.15;
      p.bob = Math.abs(Math.sin(ph)) * 3;
    }

    if (airborne && !['dodge', 'attack_light', 'attack_heavy', 'skill', 'hitstun', 'ko'].includes(state)) {
      if (f.vy < 0) {
        p.fl = { h: 1.0, k: -1.5 };
        p.bl = { h: 0.15, k: -1.1 };
        p.fa = { s: 1.3, e: 0.7, w: 1.2 };
        p.ba = { s: 1.6, e: 0.6, w: 1 };
        p.lean = 0.12;
      } else {
        p.fl = { h: 0.35, k: -0.5 };
        p.bl = { h: -0.35, k: -0.7 };
        p.fa = { s: 1.7, e: 0.4, w: 1.2 };
        p.ba = { s: 2.0, e: 0.3, w: 1 };
        p.lean = 0.02;
      }
    }

    if (state === 'attack_light') {
      const pr = progress(combat.lightAttack.duration);
      const step = f.comboStep || 1;
      p.face = 'angry';
      if (step === 1) {
        // Yuqoridan oldinga qiya chopish
        p.fa.s = keys([[0, 2.5], [0.25, 2.6], [0.5, 0.6], [1, 0.6]], pr);
        p.fa.e = keys([[0, 0.9], [0.25, 0.8], [0.5, 0.1], [1, 1.0]], pr);
        p.fa.w = keys([[0, 0.9], [0.5, 0.15], [1, 1.3]], pr);
        p.lean = keys([[0, -0.05], [0.5, 0.25], [1, 0.08]], pr);
        p.swing = { from: 2.6, to: 0.6, k: clamp01((pr - 0.25) / 0.25) };
      } else if (step === 2) {
        // Pastdan yuqoriga koʻtarib urish
        p.fa.s = keys([[0, 0.2], [0.25, 0.1], [0.5, 2.5], [1, 0.6]], pr);
        p.fa.e = keys([[0, 0.3], [0.5, 0.2], [1, 1.0]], pr);
        p.fa.w = keys([[0, 0.4], [0.5, 0.5], [1, 1.3]], pr);
        p.lean = keys([[0, 0.25], [0.5, -0.05], [1, 0.08]], pr);
        p.swing = { from: 0.1, to: 2.5, k: clamp01((pr - 0.25) / 0.25) };
      } else {
        // Uchinchi zarba — oldinga hamla bilan sanchish
        p.fa.s = keys([[0, 1.2], [0.3, 1.2], [0.5, 1.6], [1, 0.6]], pr);
        p.fa.e = keys([[0, 1.9], [0.3, 2.0], [0.5, 0.0], [1, 1.0]], pr);
        p.fa.w = keys([[0, 1.4], [0.3, 1.5], [0.5, 0.0], [1, 1.3]], pr);
        p.lean = keys([[0, -0.1], [0.5, 0.38], [1, 0.08]], pr);
        p.fl = { h: keys([[0, 0.3], [0.5, 0.85], [1, 0.3]], pr), k: keys([[0, -0.4], [0.5, -0.6], [1, -0.35]], pr) };
        p.bl = { h: keys([[0, -0.2], [0.5, -0.6], [1, -0.22]], pr), k: -0.15 };
      }
      p.ba.s = keys([[0, 0.4], [0.5, -0.5], [1, -0.15]], pr);
    }

    if (state === 'attack_heavy') {
      const pr = progress(combat.heavyAttack.duration);
      p.face = 'angry';
      // Boshdan oshirib tortib, butun gavda bilan pastga urish
      p.fa.s = keys([[0, 1.5], [0.4, 3.0], [0.6, 0.5], [1, 0.55]], pr);
      p.fa.e = keys([[0, 1.0], [0.4, 0.4], [0.6, 0.0], [1, 1.1]], pr);
      p.fa.w = keys([[0, 1.2], [0.4, 0.6], [0.6, 0.0], [1, 1.35]], pr);
      p.ba.s = keys([[0, 1.0], [0.4, 2.8], [0.6, 0.6], [1, -0.15]], pr);
      p.ba.e = 0.4;
      p.lean = keys([[0, 0], [0.4, -0.3], [0.6, 0.45], [1, 0.06]], pr);
      p.fl = { h: keys([[0, 0.3], [0.6, 0.8], [1, 0.28]], pr), k: keys([[0, -0.35], [0.6, -0.9], [1, -0.35]], pr) };
      p.bl = { h: keys([[0, -0.2], [0.6, -0.55], [1, -0.22]], pr), k: -0.2 };
      p.swing = { from: 3.0, to: 0.5, k: clamp01((pr - 0.4) / 0.2) };
    }

    if (state === 'skill') {
      const pr = progress(combat.skill.duration);
      p.face = 'angry';
      if (f.heroConfig.id === 'frost_mage') {
        // Ikki qoʻlni koʻtarib muz portlashini chaqirish
        p.fa = { s: keys([[0, 1.2], [0.4, 2.9], [1, 2.6]], pr), e: 0.2, w: 0.3 };
        p.ba = { s: keys([[0, 1.2], [0.4, 2.7], [1, 2.4]], pr), e: 0.3, w: 1 };
        p.lean = -0.1;
        p.cast = Math.sin(pr * Math.PI);
      } else if (f.heroConfig.id === 'shadow_ninja') {
        // Choʻkkalab, orqadan kesish
        p.fa = { s: keys([[0, 2.4], [0.5, 0.9], [1, 0.9]], pr), e: 0.1, w: 0.2 };
        p.ba = { s: -0.9, e: 0.3, w: 1 };
        p.lean = 0.55;
        p.fl = { h: 1.1, k: -1.6 };
        p.bl = { h: -0.2, k: -1.4 };
      } else {
        // Ritsar: olov bilan oldinga yugurib hamla qilish, qurol nayzadek oldinda
        p.fa = { s: 1.55, e: 0.05, w: 0.05 };
        p.ba = { s: -0.9, e: 0.6, w: 1 };
        p.lean = 0.45;
        p.fl = { h: 0.95, k: -0.7 };
        p.bl = { h: -0.75, k: -0.2 };
      }
    }

    if (state === 'dodge') {
      // Oldinga dumalab qochish
      const pr = progress(combat.dodge.duration);
      p.roll = pr * Math.PI * 2;
      p.fl = { h: 1.6, k: -2.2 };
      p.bl = { h: 1.3, k: -2.0 };
      p.fa = { s: 1.4, e: 1.6, w: 1.4 };
      p.ba = { s: 1.2, e: 1.6, w: 1 };
      p.lean = 0.9;
    }

    if (state === 'block') {
      p.fa = { s: 1.25, e: 1.45, w: 1.65 };
      p.ba = { s: 1.0, e: 1.7, w: 1.2 };
      p.lean = -0.05;
      p.fl = { h: 0.45, k: -0.75 };
      p.bl = { h: -0.35, k: -0.55 };
      p.face = 'angry';
    }

    if (state === 'hitstun') {
      p.lean = -0.35;
      p.headTilt = -0.3;
      p.fa = { s: 1.0, e: 0.5, w: 0.8 };
      p.ba = { s: 2.0, e: 0.4, w: 1 };
      p.fl = { h: 0.5, k: -0.4 };
      p.bl = { h: -0.1, k: -0.3 };
      p.face = 'hurt';
    }

    if (state === 'taunt') {
      // Qurolni koʻtarib maqtanish, sakrab-sakrab
      p.fa = { s: 2.8 + Math.sin(t * 12) * 0.15, e: 0.2, w: 0.2 };
      p.ba = { s: 0.5, e: 2.2, w: 1 };
      p.lean = -0.08;
      p.bob = Math.abs(Math.sin(t * 8)) * 6;
      p.face = 'happy';
    }

    if (state === 'ko') {
      p.lieDown = 1;
      p.fa = { s: 2.2, e: 0.3, w: 1 };
      p.ba = { s: 2.6, e: 0.2, w: 1 };
      p.fl = { h: 0.2, k: -0.2 };
      p.bl = { h: -0.1, k: -0.4 };
      p.lean = 0;
      p.face = 'ko';
    }

    // Koʻz qisish (har ~3.5 soniyada)
    p.blink = (t % 3.5) < 0.12 && p.face === 'normal';
    return p;
  }

  // ---------- SKELET VA CHIZISH ----------
  drawCharacter(ctx, look, heroId, pose, weaponIndex, mode = {}, fighter = null) {
    const B = look.build;
    const c = (color) => mode.flat || color;
    const ink = mode.inkColor || INK;
    const extra = mode.extra || 0;

    // Oyoq uchlari qayerda boʻlishini hisoblab, son nuqtasini shunday qoʻyamizki, oyoq yerga tegsin
    const legDepth = (l) => B.thigh * Math.cos(l.h) + B.shin * Math.cos(l.h + l.k);
    let hipY = -Math.max(legDepth(pose.fl), legDepth(pose.bl)) - 3 - (pose.bob || 0);

    ctx.save();
    if (pose.lieDown) {
      // Orqaga yiqilib yotgan holat
      ctx.translate(-10, -24);
      ctx.rotate(-Math.PI / 2);
      hipY = -44;
    }
    if (pose.roll) {
      ctx.translate(0, -36);
      ctx.rotate(pose.roll);
      ctx.translate(0, 36);
      hipY = -26;
    }

    const H = { x: 0, y: hipY };
    const up = [Math.sin(pose.lean), -Math.cos(pose.lean)];
    const side = [Math.cos(pose.lean), Math.sin(pose.lean)];
    const S = { x: H.x + up[0] * B.torso, y: H.y + up[1] * B.torso };
    const shoulderF = { x: S.x + side[0] * 4, y: S.y + side[1] * 4 };
    const shoulderB = { x: S.x - side[0] * 5, y: S.y - side[1] * 5 };
    const neck = { x: S.x + up[0] * 4, y: S.y + up[1] * 4 };
    const head = { x: neck.x + up[0] * (B.headR + 2), y: neck.y + up[1] * (B.headR + 2) };

    const limb = (start, a1, l1, a2, l2) => {
      const d1 = dirOf(a1);
      const mid = { x: start.x + d1[0] * l1, y: start.y + d1[1] * l1 };
      const d2 = dirOf(a2);
      const end = { x: mid.x + d2[0] * l2, y: mid.y + d2[1] * l2 };
      return { start, mid, end };
    };

    // Qoʻl burchaklari gavda egilishiga nisbatan
    const armF = limb(shoulderF, pose.fa.s - pose.lean, B.upperArm, pose.fa.s - pose.lean + pose.fa.e, B.foreArm);
    const armB = limb(shoulderB, pose.ba.s - pose.lean, B.upperArm, pose.ba.s - pose.lean + pose.ba.e, B.foreArm);
    const hipF = { x: H.x + 3, y: H.y };
    const hipB = { x: H.x - 4, y: H.y };
    const legF = limb(hipF, pose.fl.h, B.thigh, pose.fl.h + pose.fl.k, B.shin);
    const legB = limb(hipB, pose.bl.h, B.thigh, pose.bl.h + pose.bl.k, B.shin);
    const weaponAngleF = pose.fa.s - pose.lean + pose.fa.e + pose.fa.w;
    const weaponAngleB = pose.ba.s - pose.lean + pose.ba.e + pose.ba.w;

    const P = { ctx, look, c, ink, extra, noInk: mode.noInk };

    // Chizish tartibi: orqadagi narsalar birinchi
    if (fighter && !mode.flat) this.drawCape(P, heroId, fighter, neck, S);
    if (heroId === 'shadow_ninja' && weaponIndex === 1) this.drawWeapon(P, heroId, 1, armB.end, weaponAngleB, true);
    this.drawArm(P, heroId, armB, true);
    this.drawLeg(P, heroId, legB, true);
    this.drawLeg(P, heroId, legF, false);
    this.drawTorso(P, heroId, H, S, pose.lean, fighter);
    this.drawHead(P, heroId, head, pose, neck);
    if (fighter && !mode.flat) this.drawTrail(P, fighter, armF.end, weaponAngleF, this.weaponLength(heroId, weaponIndex));
    this.drawWeapon(P, heroId, weaponIndex, armF.end, weaponAngleF, false, pose);
    this.drawArm(P, heroId, armF, false);

    if (pose.cast > 0 && !mode.flat) {
      // Sehrgar qoʻllari ustidagi muz chaqnashi
      const hx = (armF.end.x + armB.end.x) / 2;
      const hy = Math.min(armF.end.y, armB.end.y) - 10;
      ctx.save();
      ctx.globalAlpha = pose.cast;
      ctx.fillStyle = '#d9f6ff';
      ctx.strokeStyle = '#6fc3df';
      ctx.lineWidth = 3;
      this.star(ctx, hx, hy, 6, 22 * pose.cast + 6, 8 * pose.cast + 3);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  // Konturli "kapsula" aʼzo (yelka→tirsak→qoʻl)
  capsule(P, pts, width, color) {
    const { ctx } = P;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const path = () => {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    };
    if (!P.noInk) {
      path();
      ctx.strokeStyle = P.ink;
      ctx.lineWidth = width + OUT * 2 + P.extra * 2;
      ctx.stroke();
    }
    path();
    ctx.strokeStyle = P.c(color);
    ctx.lineWidth = width;
    ctx.stroke();
  }

  // Toʻldirilgan shakl + kontur
  shape(P, build, color) {
    const { ctx } = P;
    ctx.lineJoin = 'round';
    build();
    if (!P.noInk) {
      ctx.strokeStyle = P.ink;
      ctx.lineWidth = OUT * 2 + P.extra * 2;
      ctx.stroke();
    }
    ctx.fillStyle = P.c(color);
    ctx.fill();
  }

  circle(P, x, y, r, color) {
    this.shape(P, () => { P.ctx.beginPath(); P.ctx.arc(x, y, r, 0, Math.PI * 2); }, color);
  }

  drawArm(P, heroId, arm, isBack) {
    const { look } = P;
    const B = look.build;
    const shade = isBack ? look.mainShade : look.main;
    if (heroId === 'blaze_knight') {
      this.capsule(P, [arm.start, arm.mid, arm.end], B.armW, shade);
      this.circle(P, arm.end.x, arm.end.y, 6.5, isBack ? look.mainShade : '#9aa6b2'); // temir qoʻlqop
      if (!isBack) this.circle(P, arm.start.x, arm.start.y - 1, 10, look.main); // yelka zirhi
    } else if (heroId === 'shadow_ninja') {
      this.capsule(P, [arm.start, arm.mid], B.armW, shade);
      this.capsule(P, [arm.mid, arm.end], B.armW - 1, isBack ? '#cfc6b2' : look.trim); // bint oʻralgan bilak
      this.circle(P, arm.end.x, arm.end.y, 5, isBack ? look.skinShade : look.skin);
    } else {
      // Sehrgar: keng yengli xalat
      this.capsule(P, [arm.start, arm.mid, arm.end], B.armW + 2, shade);
      this.circle(P, arm.end.x, arm.end.y, 5, isBack ? look.skinShade : look.skin);
      if (!isBack) {
        const { ctx } = P;
        ctx.save();
        ctx.strokeStyle = P.c(look.trim);
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        const dx = arm.end.x - arm.mid.x, dy = arm.end.y - arm.mid.y;
        const len = Math.hypot(dx, dy) || 1;
        const cx = arm.end.x - (dx / len) * 6, cy = arm.end.y - (dy / len) * 6;
        ctx.beginPath();
        ctx.moveTo(cx - (dy / len) * 6, cy + (dx / len) * 6);
        ctx.lineTo(cx + (dy / len) * 6, cy - (dx / len) * 6);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  drawLeg(P, heroId, leg, isBack) {
    const { look } = P;
    const B = look.build;
    const shade = isBack ? look.mainShade : look.main;
    if (heroId === 'frost_mage') {
      // Xalat ostidan faqat shim va etik koʻrinadi
      this.capsule(P, [leg.start, leg.mid, leg.end], B.legW, isBack ? '#2a2540' : look.boots);
    } else if (heroId === 'shadow_ninja') {
      this.capsule(P, [leg.start, leg.mid], B.legW + 1, shade);
      this.capsule(P, [leg.mid, leg.end], B.legW, isBack ? '#cfc6b2' : look.trim);
    } else {
      this.capsule(P, [leg.start, leg.mid, leg.end], B.legW, shade);
      this.circle(P, leg.mid.x, leg.mid.y, 5.5, isBack ? look.mainShade : look.trim); // tizza
    }
    // Oyoq kafti — har doim oldinga qaraydi
    const footColor = isBack ? '#3a2a20' : look.boots;
    const fx = leg.end.x, fy = leg.end.y;
    const footLen = heroId === 'blaze_knight' ? 13 : 11;
    this.shape(P, () => {
      const { ctx } = P;
      ctx.beginPath();
      ctx.moveTo(fx - 5, fy - 4);
      ctx.quadraticCurveTo(fx + footLen, fy - 7, fx + footLen + 1, fy + 1);
      ctx.lineTo(fx - 5, fy + 2);
      ctx.closePath();
    }, footColor);
  }

  drawTorso(P, heroId, H, S, lean, fighter) {
    const { ctx, look } = P;
    const B = look.build;
    const side = [Math.cos(lean), Math.sin(lean)];
    const pt = (base, off, upOff = 0) => ({
      x: base.x + side[0] * off + Math.sin(lean) * upOff,
      y: base.y + side[1] * off - Math.cos(lean) * upOff,
    });

    if (heroId === 'frost_mage') {
      // Pastga kengayuvchi uzun xalat, yurganda tebranadi
      const sway = fighter ? Math.max(-6, Math.min(6, -fighter.vx * 0.02)) : 0;
      const sl = pt(S, -B.shoulderW), sr = pt(S, B.shoulderW);
      const hl = pt(H, -B.waistW), hr = pt(H, B.waistW);
      this.shape(P, () => {
        ctx.beginPath();
        ctx.moveTo(sl.x, sl.y);
        ctx.lineTo(sr.x, sr.y);
        ctx.lineTo(hr.x, hr.y);
        ctx.quadraticCurveTo(hr.x + 10, hr.y + 14, hr.x + 12 + sway, hr.y + 28);
        ctx.quadraticCurveTo(H.x + sway, hr.y + 32, hl.x - 12 + sway, hl.y + 28);
        ctx.quadraticCurveTo(hl.x - 10, hl.y + 14, hl.x, hl.y);
        ctx.closePath();
      }, look.main);
      // Oq hoshiya va kamar
      this.shape(P, () => {
        ctx.beginPath();
        const a = pt(S, 2), b = pt(H, 3);
        ctx.moveTo(a.x - 3, a.y);
        ctx.lineTo(a.x + 3, a.y);
        ctx.lineTo(b.x + 3, b.y + 28);
        ctx.lineTo(b.x - 3, b.y + 28);
        ctx.closePath();
      }, look.trim);
      this.capsule(P, [pt(H, -B.waistW, 2), pt(H, B.waistW + 1, 2)], 5, look.cloth);
      return;
    }

    const sl = pt(S, -B.shoulderW), sr = pt(S, B.shoulderW);
    const hl = pt(H, -B.waistW), hr = pt(H, B.waistW);
    this.shape(P, () => {
      ctx.beginPath();
      ctx.moveTo(sl.x, sl.y);
      ctx.quadraticCurveTo((sl.x + sr.x) / 2, sl.y - 4, sr.x, sr.y);
      ctx.lineTo(hr.x, hr.y);
      ctx.lineTo(hl.x, hl.y);
      ctx.closePath();
    }, look.main);

    if (heroId === 'blaze_knight') {
      // Koʻkrak zirhidagi soya va oltin chiziq
      this.shape(P, () => {
        const a = pt(S, -2, -8), b = pt(S, B.shoulderW - 3, -6), d = pt(H, B.waistW - 2, 6), e = pt(H, 0, 6);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(d.x, d.y); ctx.lineTo(e.x, e.y);
        ctx.closePath();
      }, look.mainShade);
      this.capsule(P, [pt(H, -B.waistW - 1, 3), pt(H, B.waistW + 1, 3)], 6, look.trim);
      // Kamar ostidagi qizil etak
      this.shape(P, () => {
        const a = pt(H, -B.waistW), b = pt(H, B.waistW);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
        ctx.lineTo(b.x + 3, b.y + 13); ctx.lineTo(a.x - 3, a.y + 13);
        ctx.closePath();
      }, look.cloth);
    } else {
      // Ninja: koʻkrakni kesib oʻtgan qizil belbogʻ
      this.capsule(P, [pt(S, -B.shoulderW + 2, -3), pt(H, B.waistW - 1, 8)], 5, look.cloth);
      this.capsule(P, [pt(H, -B.waistW - 1, 3), pt(H, B.waistW + 1, 3)], 6, look.cloth);
    }
  }

  drawHead(P, heroId, head, pose, neck) {
    const { ctx, look } = P;
    const R = look.build.headR;
    ctx.save();
    ctx.translate(head.x, head.y);
    ctx.rotate(pose.lean * 0.5 + pose.headTilt);

    // Boʻyin
    this.capsule(P, [{ x: neck.x - head.x, y: neck.y - head.y + 2 }, { x: 0, y: R * 0.6 }], 8, look.skinShade);

    if (heroId === 'blaze_knight') {
      // Qizil pat (shlem tepasida, orqaga qarab)
      this.shape(P, () => {
        ctx.beginPath();
        ctx.moveTo(-2, -R - 2);
        ctx.quadraticCurveTo(-18, -R - 14, -28, -R + 4);
        ctx.quadraticCurveTo(-16, -R + 2, -6, -R + 6);
        ctx.closePath();
      }, look.cloth);
      this.circle(P, 0, 0, R, look.skin);
      // Shlem: tepa qism va yonoq himoyasi, yuz ochiq
      this.shape(P, () => {
        ctx.beginPath();
        ctx.arc(0, 0, R + 1, Math.PI * 1.02, Math.PI * 1.98);
        ctx.lineTo(R + 1, -2);
        ctx.lineTo(4, -4);
        ctx.lineTo(-4, -2);
        ctx.lineTo(-R + 2, 8);
        ctx.lineTo(-R - 1, -2);
        ctx.closePath();
      }, look.main);
      this.capsule(P, [{ x: -R + 2, y: -5 }, { x: R, y: -5 }], 3, look.trim);
      this.drawEyes(P, pose, 7, 1, R);
      // Qalin moʻylov
      this.shape(P, () => {
        ctx.beginPath();
        ctx.moveTo(4, 7);
        ctx.quadraticCurveTo(10, 4, 16, 9);
        ctx.quadraticCurveTo(10, 10, 6, 10);
        ctx.quadraticCurveTo(2, 11, 0, 9);
        ctx.closePath();
      }, look.hair);
      this.drawMouth(P, pose, 10, 13);
    } else if (heroId === 'shadow_ninja') {
      // Peshonaband uchlari orqaga hilpiraydi
      const wave = Math.sin(performance.now() / 120) * 3;
      this.capsule(P, [{ x: -R + 2, y: -6 }, { x: -R - 10, y: -2 + wave }, { x: -R - 20, y: 2 - wave }], 4, look.cloth);
      this.circle(P, 0, 0, R, look.main);
      // Koʻz ochiq yoʻlak
      this.shape(P, () => {
        ctx.beginPath();
        ctx.moveTo(-2, -6);
        ctx.quadraticCurveTo(10, -9, R + 1, -4);
        ctx.lineTo(R + 1, 3);
        ctx.quadraticCurveTo(10, 5, -1, 3);
        ctx.closePath();
      }, look.skin);
      this.capsule(P, [{ x: -R + 1, y: -8 }, { x: R, y: -9 }], 4, look.cloth);
      this.drawEyes(P, pose, 6, -1, R, true);
    } else {
      // Sehrgar: uchli kapyushon, oq soch, katta yumaloq koʻzlar va kichik soqol
      this.shape(P, () => {
        ctx.beginPath();
        ctx.moveTo(-R - 2, 6);
        ctx.quadraticCurveTo(-R - 6, -R, -8, -R - 4);
        ctx.quadraticCurveTo(-22, -R - 14, -30, -R - 6);
        ctx.quadraticCurveTo(-20, -R - 22, 4, -R - 4);
        ctx.quadraticCurveTo(R + 4, -R + 2, R + 2, 2);
        ctx.closePath();
      }, look.cloth);
      this.circle(P, 3, 1, R - 3, look.skin);
      this.shape(P, () => {
        ctx.beginPath();
        ctx.moveTo(-8, -8);
        ctx.quadraticCurveTo(2, -16, 14, -9);
        ctx.quadraticCurveTo(8, -6, 4, -7);
        ctx.quadraticCurveTo(-2, -5, -8, -2);
        ctx.closePath();
      }, look.hair);
      this.shape(P, () => {
        ctx.beginPath();
        ctx.moveTo(4, 9);
        ctx.quadraticCurveTo(10, 22, 14, 10);
        ctx.closePath();
      }, look.hair);
      this.drawEyes(P, pose, 8, 1, R, false, true);
      this.drawMouth(P, pose, 9, 9);
    }
    ctx.restore();
  }

  drawEyes(P, pose, x, y, R, narrow = false, round = false) {
    if (P.c('#000') !== '#000') return; // siluet rejimida yuz chizilmaydi
    const { ctx, look } = P;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = INK;
    ctx.fillStyle = INK;
    if (pose.face === 'ko') {
      ctx.lineWidth = 2.5;
      for (const ex of [x - 1, x + 7]) {
        ctx.beginPath();
        ctx.moveTo(ex - 3, y - 3); ctx.lineTo(ex + 3, y + 3);
        ctx.moveTo(ex + 3, y - 3); ctx.lineTo(ex - 3, y + 3);
        ctx.stroke();
      }
    } else if (pose.face === 'hurt' || pose.blink) {
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x - 4, y - 2); ctx.lineTo(x, y); ctx.lineTo(x - 4, y + 2);
      ctx.moveTo(x + 9, y - 2); ctx.lineTo(x + 5, y); ctx.lineTo(x + 9, y + 2);
      if (pose.blink) {
        ctx.beginPath();
        ctx.moveTo(x - 3, y); ctx.lineTo(x + 1, y);
        ctx.moveTo(x + 5, y); ctx.lineTo(x + 9, y);
      }
      ctx.stroke();
    } else {
      const rw = round ? 3.6 : 3;
      const rh = narrow ? 2.6 : round ? 4.2 : 3.8;
      for (const ex of [x - 1, x + 7]) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(ex, y, rw, rh, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = look.eye;
        ctx.beginPath();
        ctx.arc(ex + 1.2, y + 0.3, round ? 2.1 : 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      // Qoshlar: jahl chiqqanda pastga egiladi, xursandlikda koʻtariladi
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = narrow ? INK : look.hair === '#eef3fa' ? '#a9b8cc' : look.hair;
      const tilt = pose.face === 'angry' ? 2.5 : pose.face === 'happy' ? -1.5 : 0;
      ctx.beginPath();
      ctx.moveTo(x - 4, y - rh - 3 - tilt * 0.3); ctx.lineTo(x + 2, y - rh - 2 + tilt);
      ctx.moveTo(x + 4, y - rh - 2 + tilt); ctx.lineTo(x + 10, y - rh - 3 - tilt * 0.3);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawMouth(P, pose, x, y) {
    if (P.c('#000') !== '#000') return;
    const { ctx } = P;
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.fillStyle = '#7a2a22';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (pose.face === 'angry' || pose.face === 'hurt') {
      ctx.ellipse(x, y, 3.5, pose.face === 'hurt' ? 3.5 : 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (pose.face === 'happy') {
      ctx.arc(x, y - 1, 4, 0.1, Math.PI - 0.1);
      ctx.fill();
      ctx.stroke();
    } else if (pose.face === 'ko') {
      ctx.moveTo(x - 3, y); ctx.quadraticCurveTo(x, y - 2, x + 3, y);
      ctx.stroke();
    } else {
      ctx.moveTo(x - 2.5, y); ctx.quadraticCurveTo(x, y + 1.5, x + 2.5, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Plash (ritsar), sharf (ninja) yoki xalat etagi (sehrgar) — fizik nuqtalar boʻyicha
  drawCape(P, heroId, fighter, neck, S) {
    const pts = fighter.capePoints;
    if (!pts || pts.length < 2) return;
    const { ctx, look } = P;
    const local = pts.map((pt) => ({ x: (pt.x - fighter.x) * fighter.facing, y: pt.y - fighter.y }));
    const root = heroId === 'shadow_ninja' ? neck : { x: S.x - 4, y: S.y + 2 };
    const startW = heroId === 'blaze_knight' ? 12 : heroId === 'shadow_ninja' ? 4 : 8;
    const endW = heroId === 'blaze_knight' ? 18 : heroId === 'shadow_ninja' ? 3 : 10;
    // Fizik nuqtalarni ildizga ulab, chiroyli lenta shaklini yasaymiz
    const chain = [root];
    const scale = heroId === 'blaze_knight' ? 1.25 : heroId === 'shadow_ninja' ? 0.9 : 1.0;
    const flutter = heroId === 'shadow_ninja' ? 2.5 : 0;
    const wave = performance.now() / 130;
    for (let i = 1; i < local.length; i++) {
      chain.push({
        x: root.x + (local[i].x - local[0].x) * scale - flutter * i,
        y: root.y + (local[i].y - local[0].y) * scale * (flutter ? 0.35 : 1) + (flutter ? Math.sin(wave + i) * 2.5 : 0),
      });
    }
    const left = [], right = [];
    for (let i = 0; i < chain.length; i++) {
      const a = chain[Math.max(0, i - 1)], b = chain[Math.min(chain.length - 1, i + 1)];
      let nx = -(b.y - a.y), ny = b.x - a.x;
      const len = Math.hypot(nx, ny) || 1;
      nx /= len; ny /= len;
      const w = lerp(startW, endW, i / (chain.length - 1));
      left.push({ x: chain[i].x + nx * w, y: chain[i].y + ny * w });
      right.push({ x: chain[i].x - nx * w, y: chain[i].y - ny * w });
    }
    this.shape(P, () => {
      ctx.beginPath();
      ctx.moveTo(left[0].x, left[0].y);
      for (let i = 1; i < left.length; i++) ctx.lineTo(left[i].x, left[i].y);
      for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i].x, right[i].y);
      ctx.closePath();
    }, heroId === 'frost_mage' ? look.clothShade : look.clothShade);
  }

  // Zarba izi: qurol uchining oxirgi bir necha kadrdagi yoʻli lenta qilib chiziladi
  drawTrail(P, fighter, hand, angle, len) {
    const attacking = ['attack_light', 'attack_heavy', 'skill'].includes(fighter.state);
    if (!attacking) { fighter._trail = null; return; }
    const d = dirOf(angle);
    const tip = { x: hand.x + d[0] * len, y: hand.y + d[1] * len };
    const mid = { x: hand.x + d[0] * len * 0.45, y: hand.y + d[1] * len * 0.45 };
    const trail = fighter._trail || (fighter._trail = []);
    trail.push({ tip, mid });
    if (trail.length > 7) trail.shift();
    if (trail.length < 3) return;
    // Qurol deyarli qimirlamasa iz chizilmaydi
    const first = trail[0].tip;
    if (Math.hypot(tip.x - first.x, tip.y - first.y) < 18) return;
    const { ctx, look } = P;
    ctx.save();
    ctx.globalAlpha = 0.8;
    ctx.fillStyle = '#fff6df';
    ctx.strokeStyle = look.cloth;
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(trail[0].tip.x, trail[0].tip.y);
    for (let i = 1; i < trail.length; i++) ctx.lineTo(trail[i].tip.x, trail[i].tip.y);
    for (let i = trail.length - 1; i >= 0; i--) ctx.lineTo(trail[i].mid.x, trail[i].mid.y);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(trail[0].tip.x, trail[0].tip.y);
    for (let i = 1; i < trail.length; i++) ctx.lineTo(trail[i].tip.x, trail[i].tip.y);
    ctx.stroke();
    ctx.restore();
  }

  weaponLength(heroId, i) {
    const table = {
      blaze_knight: [58, 50, 78],
      shadow_ninja: [52, 26, 40],
      frost_mage: [62, 58, 70],
    };
    return (table[heroId] || table.blaze_knight)[i % 3];
  }

  // ---------- QUROLLAR ----------
  // Qurol mahalliy koordinatada chiziladi: (0,0) — dasta ushlangan joy, +x — tigʻ yoʻnalishi
  drawWeapon(P, heroId, index, hand, angle, isBack = false, pose = null) {
    const { ctx } = P;
    ctx.save();
    ctx.translate(hand.x, hand.y);
    ctx.rotate(Math.PI / 2 - angle);
    if (isBack) ctx.globalAlpha *= 0.9;
    const i = index % 3;
    const steel = '#dfe6ec', steelShade = '#9fb0bf', wood = '#8a5a33', gold = '#e8b547';

    const poly = (color, pts) => this.shape(P, () => {
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]);
      ctx.closePath();
    }, color);
    const stick = (x0, x1, w, color) => this.capsule(P, [{ x: x0, y: 0 }, { x: x1, y: 0 }], w, color);

    if (heroId === 'blaze_knight') {
      if (i === 0) {
        // Keng tigʻli uzun qilich
        stick(-12, 0, 5, '#7a2a22');
        poly(steel, [[6, -5], [52, -4.5], [60, 0], [52, 4.5], [6, 5]]);
        poly(steelShade, [[6, 0.5], [52, 0.5], [60, 0], [52, 4.5], [6, 5]]);
        poly(gold, [[3, -11], [8, -11], [8, 11], [3, 11]]);
        this.circle(P, -14, 0, 3.5, gold);
      } else if (i === 1) {
        // Ogʻir bolgʻa
        stick(-10, 40, 5, wood);
        poly(steelShade, [[34, -15], [52, -13], [52, 13], [34, 15]]);
        poly(steel, [[34, -15], [52, -13], [52, -2], [34, -2]]);
        poly(gold, [[40, -15], [45, -15], [45, 15], [40, 15]]);
      } else {
        // Halberd: uzun dasta, bolta tigʻi va uchli nayza
        stick(-30, 66, 4.5, wood);
        poly(steel, [[52, -2], [64, -16], [72, -14], [70, -2]]);
        poly(steelShade, [[52, 2], [60, 9], [66, 7], [64, 2]]);
        poly(steel, [[66, -3], [84, 0], [66, 3]]);
        this.circle(P, 50, 0, 3, gold);
      }
    } else if (heroId === 'shadow_ninja') {
      if (i === 0) {
        // Biroz egilgan katana
        stick(-14, 0, 4.5, '#2f2a58');
        this.shape(P, () => {
          ctx.beginPath();
          ctx.moveTo(4, -2.5);
          ctx.quadraticCurveTo(30, -6, 54, -9);
          ctx.quadraticCurveTo(36, -1, 4, 2.5);
          ctx.closePath();
        }, steel);
        this.shape(P, () => { ctx.beginPath(); ctx.ellipse(2, 0, 2.5, 6, 0, 0, Math.PI * 2); }, '#2a1d14');
      } else if (i === 1) {
        // Qisqa xanjar (har qoʻlda bittadan)
        stick(-7, 0, 4, '#e0483e');
        poly(steel, [[3, -3.5], [22, -1], [27, 0], [22, 1.5], [3, 3.5]]);
        poly('#2a1d14', [[1, -6], [4, -6], [4, 6], [1, 6]]);
      } else {
        // Kusarigama: oʻroq va zanjirli tosh
        stick(-6, 22, 4, wood);
        this.shape(P, () => {
          ctx.beginPath();
          ctx.moveTo(20, -2);
          ctx.quadraticCurveTo(34, -4, 38, -20);
          ctx.quadraticCurveTo(30, -10, 22, 3);
          ctx.closePath();
        }, steel);
        const sw = Math.sin(performance.now() / 150) * 8;
        ctx.save();
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = P.c('#6b6f7a');
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-6, 0);
        ctx.quadraticCurveTo(-18, 18 + sw, -4, 30 + sw);
        ctx.stroke();
        ctx.restore();
        this.circle(P, -4, 30 + sw, 4, '#6b6f7a');
      }
    } else {
      if (i === 0) {
        // Yogʻoch hassa, tepasida muz kristali
        stick(-26, 52, 5, wood);
        this.shape(P, () => {
          ctx.beginPath();
          ctx.moveTo(48, 0); ctx.lineTo(58, -7); ctx.lineTo(72, 0); ctx.lineTo(58, 7);
          ctx.closePath();
        }, '#a7ebff');
        if (P.c('#000') === '#000') {
          const g = 0.5 + Math.sin(performance.now() / 300) * 0.25;
          ctx.save();
          ctx.globalAlpha *= g;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(60, -2, 2.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      } else if (i === 1) {
        // Ingichka muz shpaga
        stick(-10, 0, 4, '#2f5a8f');
        poly('#d9f6ff', [[4, -2], [60, 0], [4, 2]]);
        this.shape(P, () => {
          ctx.beginPath();
          ctx.arc(1, 0, 8, -Math.PI / 2, Math.PI / 2);
          ctx.lineTo(1, 5);
          ctx.arc(1, 0, 5, Math.PI / 2, -Math.PI / 2, true);
          ctx.closePath();
        }, '#e8b547');
      } else {
        // Yarimoy muz tigʻli glefa
        stick(-24, 56, 4.5, '#5d6b80');
        this.shape(P, () => {
          ctx.beginPath();
          ctx.moveTo(48, -2);
          ctx.quadraticCurveTo(66, -22, 80, -6);
          ctx.quadraticCurveTo(66, -10, 56, 3);
          ctx.closePath();
        }, '#a7ebff');
      }
    }
    ctx.restore();
  }

  star(ctx, x, y, points, outer, inner) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
      const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }
}

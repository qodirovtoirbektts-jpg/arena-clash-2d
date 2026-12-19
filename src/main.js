// Oʻyinning asosiy fayli: holatlar (menyu, raund, natija), zarbalar va chizish tartibi
import { GameLoop } from './core/GameLoop.js';
import { inputManager } from './core/InputManager.js';
import { settingsManager } from './core/SettingsManager.js';
import { audioEngine } from './core/AudioEngine.js';
import { Camera } from './core/Camera.js';
import { ParticleSystem } from './render/ParticleSystem.js';
import { ArenaRenderer } from './render/ArenaRenderer.js';
import { FighterRenderer } from './render/FighterRenderer.js';
import { Fighter } from './entities/Fighter.js';
import { BotAI } from './entities/BotAI.js';
import { Projectile } from './entities/Projectile.js';
import { ArenaObjects } from './entities/ArenaObjects.js';
import { HUD } from './ui/HUD.js';
import { MenuManager } from './ui/MenuManager.js';
import { TouchControls } from './ui/TouchControls.js';
import { uz } from './i18n/uz.js';

// Canvas va Render o'lchamlari
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const uiRoot = document.getElementById('ui-root');

const VIRTUAL_WIDTH = 1280;
const VIRTUAL_HEIGHT = 720;

// Asosiy tizimlar
const camera = new Camera(VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
const particleSystem = new ParticleSystem(250);
const arenaRenderer = new ArenaRenderer();
const fighterRenderer = new FighterRenderer();
const arenaObjects = new ArenaObjects();
const hud = new HUD();
let botAI = new BotAI('medium');
const attractBot1 = new BotAI('hard');
const attractBot2 = new BotAI('hard');

// O'yin holati
let matchState = 'attract'; // 'attract' | 'round_start' | 'playing' | 'round_end' | 'match_over'
let currentMode = 'vsBot';
let currentDifficulty = 'medium';
let currentArena = 'castle';
let isPaused = false;
let round = 1;
let roundTime = 90;
let roundEndTimer = 0;
let isAnimeKo = false;
let animeKoTimer = 0;

let p1 = new Fighter('p1', '', 'blaze_knight', 380, 1);
let p2 = new Fighter('p2', '', 'shadow_ninja', 900, -1);
let projectiles = [];
projectiles.ProjectileClass = Projectile;

// Jangni boshlash
function startMatch(mode, heroP1, heroP2, difficulty = 'medium', arena = currentArena) {
  currentArena = arena;
  arenaRenderer.setArena(arena);
  arenaObjects.reset();
  currentMode = mode;
  currentDifficulty = difficulty;
  botAI = new BotAI(difficulty);
  isPaused = false;
  round = 1;
  hud.round = 1;
  hud.p1Wins = 0;
  hud.p2Wins = 0;

  const heroName = (id) => (uz.heroes[id] && uz.heroes[id].name) || 'Raqib';
  p1 = new Fighter('p1', mode === 'localP2' ? '1-oʻyinchi' : 'Siz', heroP1, 380, 1);
  p2 = new Fighter('p2', mode === 'localP2' ? '2-oʻyinchi' : heroName(heroP2), heroP2, 900, -1);
  p2.altLook = heroP1 === heroP2;
  projectiles = [];
  projectiles.ProjectileClass = Projectile;

  startRound();
}

function startRound() {
  matchState = 'round_start';
  roundTime = 90;
  isAnimeKo = false;
  animeKoTimer = 0;

  p1.hp = p1.maxHp;
  p1.ghostHp = p1.maxHp;
  p1.stamina = p1.maxStamina;
  p1.x = 380;
  p1.y = 520;
  p1.vx = 0;
  p1.vy = 0;
  p1.facing = 1;
  p1.state = 'idle';

  p2.hp = p2.maxHp;
  p2.ghostHp = p2.maxHp;
  p2.stamina = p2.maxStamina;
  p2.x = 900;
  p2.y = 520;
  p2.vx = 0;
  p2.vy = 0;
  p2.facing = -1;
  p2.state = 'idle';

  projectiles = [];
  projectiles.ProjectileClass = Projectile;

  hud.showBanner(`${round}-raund`, 1.4);

  setTimeout(() => {
    if (matchState === 'round_start') {
      matchState = 'playing';
    }
  }, 1200);
}

function onRoundWon(winner, loser) {
  if (matchState !== 'playing') return;
  matchState = 'round_end';
  roundEndTimer = 2.5;

  if (winner.id === 'p1') hud.p1Wins++;
  else hud.p2Wins++;

  // Dramatik KO
  isAnimeKo = true;
  animeKoTimer = 0.55;
  camera.triggerKo(loser);
  camera.triggerShake(20);
  audioEngine.playKo();
  loop.setTimeScale(0.2, 0.9);

  let victoryText;
  if (currentMode === 'vsBot') victoryText = winner.id === 'p1' ? 'Siz yutdingiz!' : `${winner.name} yutdi`;
  else victoryText = `${winner.name} yutdi!`;
  hud.showBanner(victoryText, 2.2, 'hazard');
}

// Fixed Update sikli (60Hz)
function onUpdate(dt) {
  if (isPaused) return;
  camera.shakeScale = settingsManager.get('shake') ?? 1;
  inputManager.update();
  camera.update(dt, p1, p2);
  particleSystem.update(dt);
  arenaRenderer.update(dt);
  arenaObjects.update(dt, particleSystem);
  landingDust(p1);
  landingDust(p2);
  hud.update(dt, p1, p2);

  if (animeKoTimer > 0) {
    animeKoTimer -= dt;
    if (animeKoTimer <= 0) isAnimeKo = false;
  }

  // 1. Attract Mode (Bosh menyuda 2 ta bot jangi)
  if (matchState === 'attract') {
    const b1Input = attractBot1.update(dt, p1, p2, arenaObjects, projectiles);
    const b2Input = attractBot2.update(dt, p2, p1, arenaObjects, projectiles);

    p1.update(dt, b1Input, arenaObjects, projectiles, audioEngine, particleSystem);
    p2.update(dt, b2Input, arenaObjects, projectiles, audioEngine, particleSystem);
    separateFighters(p1, p2);

    checkCombat(p1, p2);
    checkCombat(p2, p1);
    updateProjectiles(dt);

    if (p1.isDead || p2.isDead) {
      p1.hp = p1.maxHp;
      p2.hp = p2.maxHp;
    }
    return;
  }

  // 2. Raund davomida jang
  if (matchState === 'playing') {
    roundTime -= dt;
    if (roundTime <= 0) {
      const winner = p1.hp >= p2.hp ? p1 : p2;
      const loser = winner === p1 ? p2 : p1;
      onRoundWon(winner, loser);
      return;
    }

    const p1Input = inputManager.getState('p1');
    let p2Input;
    if (currentMode === 'vsBot') {
      p2Input = botAI.update(dt, p2, p1, arenaObjects, projectiles);
    } else {
      p2Input = inputManager.getState('p2');
    }

    p1.update(dt, p1Input, arenaObjects, projectiles, audioEngine, particleSystem);
    p2.update(dt, p2Input, arenaObjects, projectiles, audioEngine, particleSystem);
    separateFighters(p1, p2);

    arenaObjects.checkPowerupPickup(p1, particleSystem);
    arenaObjects.checkPowerupPickup(p2, particleSystem);

    // Hujum to'qnashuvlari
    checkCombat(p1, p2);
    checkCombat(p2, p1);

    updateProjectiles(dt);

    // KO tekshiruvi
    if (p1.isDead) {
      onRoundWon(p2, p1);
    } else if (p2.isDead) {
      onRoundWon(p1, p2);
    }
    return;
  }

  // 3. Raund oxiri
  if (matchState === 'round_end') {
    roundEndTimer -= dt;
    p1.update(dt, null, arenaObjects, projectiles, audioEngine, particleSystem);
    p2.update(dt, null, arenaObjects, projectiles, audioEngine, particleSystem);

    if (roundEndTimer <= 0) {
      if (hud.p1Wins >= 2 || hud.p2Wins >= 2) {
        matchState = 'match_over';
        const matchWinner = hud.p1Wins >= 2 ? p1 : p2;
        if (currentMode === 'vsBot') menuManager.recordResult(matchWinner === p1);
        menuManager.showResult({
          winner: matchWinner,
          p1Wins: hud.p1Wins,
          p2Wins: hud.p2Wins,
          mode: currentMode,
          stats: {
            maxCombo: p1.maxComboInMatch,
            parryCount: p1.parryCount,
            totalDamage: p1.totalDamageDealt,
            accuracy: p1.totalAttacksFired > 0 ? Math.round((p1.hitsLanded / p1.totalAttacksFired) * 100) : null,
          },
        }, () => startMatch(currentMode, p1.heroId, p2.heroId, currentDifficulty));
      } else {
        round++;
        hud.round = round;
        startRound();
      }
    }
  }
}

// Yerga tushganda oyoq ostidan chang koʻtariladi
function landingDust(f) {
  if (f.isGrounded && f._wasAirborne && f._fallSpeed > 300) {
    const dust = currentArena === 'ice' ? '#ffffff' : currentArena === 'bamboo' ? '#d9b99a' : '#e8d2b4';
    particleSystem.emit('dust', f.x - 14, f.y - 4, 3, { color: dust, speed: 60, angle: Math.PI, gravity: 0, size: 5, life: 0.4 });
    particleSystem.emit('dust', f.x + 14, f.y - 4, 3, { color: dust, speed: 60, angle: 0, gravity: 0, size: 5, life: 0.4 });
  }
  f._wasAirborne = !f.isGrounded;
  if (!f.isGrounded) f._fallSpeed = f.vy;
}

// Qahramonlar bir-birining ichiga kirmaydi va turgan joyida raqibga yuzlanadi
function separateFighters(a, b) {
  const dx = b.x - a.x;
  const minDist = 56;
  if (Math.abs(dx) < minDist && Math.abs(a.y - b.y) < 70 && !a.isDead && !b.isDead) {
    const push = (minDist - Math.abs(dx)) / 2;
    const dir = dx === 0 ? (a.facing > 0 ? 1 : -1) : Math.sign(dx);
    // Devorga taqalgan qahramon oʻrniga ikkinchisi koʻproq suriladi
    let pa = push, pb = push;
    if ((a.x - dir * push) < 70 || (a.x - dir * push) > 1210) { pa = 0; pb = push * 2; }
    if ((b.x + dir * push) < 70 || (b.x + dir * push) > 1210) { pb = 0; pa = push * 2; }
    a.x = Math.max(70, Math.min(1210, a.x - dir * pa));
    b.x = Math.max(70, Math.min(1210, b.x + dir * pb));
  }
  for (const [me, other] of [[a, b], [b, a]]) {
    if (me.isGrounded && (me.state === 'idle' || me.state === 'block')) {
      me.facing = other.x >= me.x ? 1 : -1;
    }
  }
}

// Zarba va To'qnashuv mantiqi
function checkCombat(attacker, defender) {
  if (!attacker.isAttacking || attacker.swingHit || defender.isDead || defender.isInvulnerable) return;

  const hitbox = attacker.getHitbox();
  if (!hitbox) return;

  const hurtbox = defender.getHurtbox();

  // AABB to'qnashuvi
  if (
    hitbox.x < hurtbox.x + hurtbox.width &&
    hitbox.x + hitbox.width > hurtbox.x &&
    hitbox.y < hurtbox.y + hurtbox.height &&
    hitbox.y + hitbox.height > hurtbox.y
  ) {
    const currentWeapon = attacker.getCurrentWeapon ? attacker.getCurrentWeapon() : null;
    let dmg = 10;
    let kx = 180;
    let ky = -90;

    if (attacker.state === 'attack_light') {
      const baseDmg = currentWeapon ? currentWeapon.damage : 10;
      dmg = attacker.comboStep === 3 ? Math.round(baseDmg * 1.4) : baseDmg;
      kx = currentWeapon ? currentWeapon.knockback * 0.55 : 180;
    } else if (attacker.state === 'attack_heavy') {
      dmg = currentWeapon ? currentWeapon.heavyDamage : 22;
      kx = currentWeapon ? currentWeapon.knockback : 380;
      ky = -220;
    } else if (attacker.state === 'skill') {
      dmg = attacker.heroConfig.combat.skill.damage || 28;
      kx = 420;
      ky = -240;
    }

    if (attacker.damageBuffTimer > 0) dmg *= 1.25;
    if (attacker.isAwakened) dmg *= 1.15;

    // Qurollar to'qnashuvi (Clash) tekshiruvi
    if (defender.isAttacking && (attacker.state === 'attack_heavy' || attacker.state === 'skill') && (defender.state === 'attack_heavy' || defender.state === 'skill')) {
      loop.setTimeScale(0.25, 1.2);
      camera.triggerShake(16);
      audioEngine.playClash();
      particleSystem.emit('spark', (attacker.x + defender.x) / 2, attacker.y - 60, 18, { color: '#ffd45c', speed: 320 });
      particleSystem.addImpact((attacker.x + defender.x) / 2, attacker.y - 60, '#ffd45c', 1.3);
      particleSystem.addDamageText((attacker.x + defender.x) / 2, attacker.y - 90, 'Qurollar toʻqnashdi', '#ffd166', false, 16);
      attacker.swingHit = true;
      defender.swingHit = true;
      attacker.vx = -attacker.facing * 160;
      defender.vx = -defender.facing * 160;
      return;
    }

    const hitResult = defender.takeDamage(dmg, kx, ky, attacker);
    attacker.swingHit = true;

    if (hitResult === 'parry') {
      loop.triggerHitstop(0.08);
      camera.triggerShake(12);
      audioEngine.playParry();
      particleSystem.emit('spark', defender.x + defender.facing * 22, defender.y - 62, 12, { color: '#ffd45c', speed: 300 });
      particleSystem.addImpact(defender.x + defender.facing * 22, defender.y - 62, '#ffd45c', 1);
      particleSystem.addDamageText(defender.x, defender.y - 80, 'Qaytarildi!', '#ffd166', true);
    } else if (hitResult === true) {
      attacker.hitsLanded++;
      attacker.totalDamageDealt += dmg;
      attacker.currentComboCount++;
      attacker.maxComboInMatch = Math.max(attacker.maxComboInMatch, attacker.currentComboCount);

      loop.triggerHitstop(attacker.state === 'attack_heavy' ? 0.07 : 0.04);
      camera.triggerShake(attacker.state === 'attack_heavy' ? 14 : 7);
      audioEngine.playHit(attacker.state === 'attack_heavy');

      // Zamin Decali (Zarba izi)
      const decalType = attacker.heroConfig.element === 'fire' ? 'scorch' : attacker.heroConfig.element === 'frost' ? 'frost' : 'shadow';
      arenaRenderer.addDecal(decalType, defender.x);

      // Zarba tekkan joyda portlash va bir nechta uchqun
      const heavyHit = attacker.state === 'attack_heavy' || attacker.state === 'skill';
      const hx = defender.x - attacker.facing * 8, hy = defender.y - 62;
      particleSystem.addImpact(hx, hy, heavyHit ? '#ffd45c' : '#fff4dc', heavyHit ? 1.15 : 0.75);
      particleSystem.emit('spark', hx, hy, heavyHit ? 10 : 6, { color: attacker.heroConfig.palette.accent, speed: 260, angle: attacker.facing > 0 ? 0 : Math.PI });
      particleSystem.addDamageText(defender.x, defender.y - 110, Math.round(dmg), '#ffe9c2', attacker.state === 'attack_heavy');
    }
  }
}

// Snaryadlar harakati va to'qnashuvlari
function updateProjectiles(dt) {
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const proj = projectiles[i];
    proj.update(dt, particleSystem);

    if (!proj.isActive) {
      projectiles.splice(i, 1);
      continue;
    }

    const target = proj.ownerId === 'p1' ? p2 : p1;
    if (proj.checkHit(target)) {
      const hitRes = target.takeDamage(proj.damage, 140, -80);
      if (hitRes === 'parry') {
        audioEngine.playParry();
      } else {
        audioEngine.playHit(false);
        arenaRenderer.addDecal(proj.element === 'frost' ? 'frost' : 'shadow', target.x);
        particleSystem.addImpact(proj.x, proj.y, proj.element === 'frost' ? '#d9f6ff' : '#e2d6ff', 0.8);
        particleSystem.emit('spark', proj.x, proj.y, 8, { color: proj.element === 'frost' ? '#a7ebff' : '#c9b8ff', speed: 200 });
        particleSystem.addDamageText(target.x, target.y - 110, proj.damage, '#ffe9c2');
      }
      projectiles.splice(i, 1);
    }
  }
}

// Render Sikli
function onRender(alpha) {
  ctx.clearRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

  // 1. Kamera transformatsiyasini qo'llash
  camera.apply(ctx);

  // 2. Arena foni
  arenaRenderer.render(ctx, camera, arenaObjects);

  // 3. Snaryadlar
  for (const proj of projectiles) {
    proj.render(ctx);
  }

  // 4. Jangchilar
  fighterRenderer.render(ctx, p1, isAnimeKo);
  fighterRenderer.render(ctx, p2, isAnimeKo);

  // 5. Zarralar
  particleSystem.render(ctx);

  camera.restore(ctx);

  // 6. HUD (Kameradan tashqari ekranda qat'iy)
  if (matchState !== 'attract') {
    hud.render(ctx, p1, p2, roundTime);
  }
}

// Boshqaruv va Menyularni yuklash
const menuManager = new MenuManager(uiRoot, {
  onStart: ({ mode, hero, rival, difficulty, arena }) => startMatch(mode, hero, rival, difficulty, arena),
  onMenu: backToMenu,
});

// Menyuga qaytish: orqa fonda yana ikki bot jang qiladi
function backToMenu() {
  isPaused = false;
  matchState = 'attract';
  hud.p1Wins = 0;
  hud.p2Wins = 0;
  p1 = new Fighter('p1', '', p1.heroId, 380, 1);
  p2 = new Fighter('p2', '', p2.heroId, 900, -1);
  p2.altLook = p1.heroId === p2.heroId;
  projectiles = [];
  projectiles.ProjectileClass = Projectile;
}

// Escape — pauza
window.addEventListener('keydown', (e) => {
  if (e.code !== 'Escape' || matchState !== 'playing' && matchState !== 'round_start') return;
  if (document.querySelector('.modal')) return;
  isPaused = true;
  menuManager.showPause(() => { isPaused = false; }, () => { menuManager.show(); backToMenu(); });
});

const touchControls = new TouchControls(uiRoot);

// Game Loop ni ishga tushirish
const loop = new GameLoop(onUpdate, onRender);
if (import.meta.env.DEV) window.__arena = () => ({ p1, p2, matchState, arenaObjects, particleSystem });
loop.start();

// Mobil ekranining gorizontal (Landscape) holatini tekshirish
function checkOrientation() {
  const overlay = document.getElementById('orientation-overlay');
  if (!overlay) return;
  const isPortrait = window.innerHeight > window.innerWidth;
  const isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || (window.innerWidth <= 900);
  if (isPortrait && isTouch) {
    overlay.classList.add('active');
  } else {
    overlay.classList.remove('active');
  }
}
window.addEventListener('resize', checkOrientation);
window.addEventListener('orientationchange', checkOrientation);
checkOrientation();


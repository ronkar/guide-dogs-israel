import React, { useRef, useEffect, useState, useCallback } from "react";
import socket from "../socket";
import "./IronDomeGame.css";

// ─────────────────────────── constants ───────────────────────────
const W = 900;
const H = 600;
const GROUND_Y = 538;
const LAUNCHER_X = W / 2;
const LAUNCHER_Y = GROUND_Y;
const INTERCEPT_RADIUS = 42;
const INTERCEPTOR_SPEED = 8;
const LASER_RADIUS = 58;        // px – click within this to fire laser
const LASER_MAX_CD = 140;       // frames cooldown between laser shots

// City skyline buildings
const BUILDINGS = [
  { x: 4,   w: 52,  h: 82  },
  { x: 64,  w: 44,  h: 118 },
  { x: 116, w: 60,  h: 92  },
  { x: 184, w: 38,  h: 110 },
  { x: 230, w: 74,  h: 150 },
  { x: 312, w: 48,  h: 104 },
  { x: 368, w: 58,  h: 170 },
  { x: 434, w: 44,  h: 88  },
  { x: 486, w: 66,  h: 134 },
  { x: 560, w: 52,  h: 96  },
  { x: 620, w: 62,  h: 124 },
  { x: 690, w: 50,  h: 152 },
  { x: 748, w: 56,  h: 92  },
  { x: 812, w: 50,  h: 114 },
  { x: 870, w: 26,  h: 76  },
];

// Pre-compute deterministic window grids (no flicker)
const BUILDING_WINDOWS = BUILDINGS.map((b, bi) => {
  const wins = [];
  for (let row = 0; row * 16 + 14 < b.h - 8; row++) {
    for (let col = 0; col * 13 + 7 < b.w - 7; col++) {
      const seed = bi * 10000 + row * 100 + col;
      const r = Math.abs(Math.sin(seed * 9301 + 49297));
      wins.push({
        x: b.x + col * 13 + 7,
        y: GROUND_Y - b.h + row * 16 + 14,
        lit: r > 0.38,
      });
    }
  }
  return wins;
});

// Pre-compute star field
const STARS = Array.from({ length: 130 }, (_, i) => ({
  x: ((i * 137.508) % (W - 10)) + 5,
  y: ((i * 97.312) % (GROUND_Y * 0.88)) + 4,
  r: i % 5 === 0 ? 1.8 : i % 3 === 0 ? 1.3 : 0.9,
  phase: i * 0.43,
}));

// ─────────────────────────── uid ─────────────────────────────────
let _uid = 0;
const uid = () => ++_uid;

// ─────────────────────────── helpers ─────────────────────────────
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

// ═════════════════════════ Missile ═══════════════════════════════
class Missile {
  constructor({ id, startX, startY, targetX, targetY, speed }) {
    this.id = id || uid();
    this.x = startX;
    this.y = startY;
    this.targetX = targetX;
    this.targetY = targetY;
    this.speed = speed;
    this.trail = [];
    this.active = true;
    const dx = targetX - startX;
    const dy = targetY - startY;
    const d = Math.hypot(dx, dy);
    this.vx = (dx / d) * speed;
    this.vy = (dy / d) * speed;
  }
  update() {
    this.trail.unshift({ x: this.x, y: this.y });
    if (this.trail.length > 22) this.trail.pop();
    this.x += this.vx;
    this.y += this.vy;
    if (this.y >= GROUND_Y - 5) { this.active = false; return "hit"; }
    return null;
  }
  draw(ctx) {
    for (let i = this.trail.length - 1; i >= 0; i--) {
      const t = 1 - i / this.trail.length;
      ctx.beginPath();
      ctx.arc(this.trail[i].x, this.trail[i].y, t * 3.2, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,${Math.floor(80 + t * 110)},0,${t * 0.75})`;
      ctx.fill();
    }
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(Math.atan2(this.vy, this.vx));
    const fl = ctx.createLinearGradient(-10, 0, -24, 0);
    fl.addColorStop(0, "rgba(255,200,50,0.9)");
    fl.addColorStop(1, "rgba(255,60,0,0)");
    ctx.fillStyle = fl;
    ctx.beginPath(); ctx.moveTo(-10,-4); ctx.lineTo(-24,0); ctx.lineTo(-10,4); ctx.fill();
    ctx.fillStyle = "#c03010";
    roundRect(ctx, -10, -3.5, 20, 7, 2); ctx.fill();
    ctx.fillStyle = "#ff5522";
    ctx.beginPath(); ctx.moveTo(10,-3.5); ctx.lineTo(16,0); ctx.lineTo(10,3.5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#992200";
    [[-3.5,-8],[3.5,8]].forEach(([b,t]) => {
      ctx.beginPath(); ctx.moveTo(-8,b); ctx.lineTo(-16,t); ctx.lineTo(-6,b); ctx.fill();
    });
    ctx.restore();
  }
}

// ═════════════════════════ Interceptor ═══════════════════════════
class Interceptor {
  constructor(tx, ty) {
    this.id = uid();
    // Launch from one of the 4 tube tips (slightly randomised)
    this.x = LAUNCHER_X - 18 + Math.floor(Math.random() * 4) * 12;
    this.y = LAUNCHER_Y - 52;
    this.speed = INTERCEPTOR_SPEED;
    this.trail = [];
    this.active = true;
    const dx = tx - this.x;
    const dy = ty - this.y;
    const d = Math.hypot(dx, dy);
    this.vx = (dx / d) * this.speed;
    this.vy = (dy / d) * this.speed;
    this.maxDist = d;
    this.traveled = 0;
  }
  update() {
    this.trail.unshift({ x: this.x, y: this.y });
    if (this.trail.length > 14) this.trail.pop();
    this.x += this.vx;
    this.y += this.vy;
    this.traveled += this.speed;
    if (this.traveled > this.maxDist + 50) this.active = false;
  }
  draw(ctx) {
    for (let i = this.trail.length - 1; i >= 0; i--) {
      const t = 1 - i / this.trail.length;
      ctx.beginPath();
      ctx.arc(this.trail[i].x, this.trail[i].y, t * 2.8, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(80,210,255,${t * 0.85})`;
      ctx.fill();
    }
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(Math.atan2(this.vy, this.vx));
    ctx.fillStyle = "#0099ee";
    roundRect(ctx, -7, -2.8, 14, 5.6, 1.5); ctx.fill();
    ctx.fillStyle = "#eef8ff";
    ctx.beginPath(); ctx.moveTo(7,-2.8); ctx.lineTo(13,0); ctx.lineTo(7,2.8); ctx.closePath(); ctx.fill();
    const glow = ctx.createRadialGradient(-7,0,0,-7,0,6);
    glow.addColorStop(0,"rgba(80,210,255,0.9)"); glow.addColorStop(1,"rgba(0,80,200,0)");
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(-7,0,6,0,Math.PI*2); ctx.fill();
    ctx.restore();
  }
}

// ═════════════════════════ PathInterceptor ═══════════════════════
// Follows a user-drawn list of waypoints instead of a single point
class PathInterceptor {
  constructor(waypoints) {
    this.id = uid();
    this.waypoints = waypoints;   // [{x,y}, ...]
    this.wpIdx = 0;
    this.x = waypoints[0].x;
    this.y = waypoints[0].y;
    this.speed = INTERCEPTOR_SPEED;
    this.trail = [];
    this.active = true;
    this.vx = 0; this.vy = 0;
    this._aim();
  }
  _aim() {
    const nxt = this.waypoints[this.wpIdx + 1];
    if (!nxt) { this.active = false; return; }
    const dx = nxt.x - this.x, dy = nxt.y - this.y;
    const d = Math.hypot(dx, dy) || 1;
    this.vx = dx / d * this.speed;
    this.vy = dy / d * this.speed;
  }
  update() {
    this.trail.unshift({ x: this.x, y: this.y });
    if (this.trail.length > 14) this.trail.pop();
    const nxt = this.waypoints[this.wpIdx + 1];
    if (!nxt) { this.active = false; return; }
    const dist = Math.hypot(nxt.x - this.x, nxt.y - this.y);
    if (dist <= this.speed) {
      this.x = nxt.x; this.y = nxt.y;
      this.wpIdx++;
      this._aim();
    } else {
      this.x += this.vx; this.y += this.vy;
    }
  }
  draw(ctx) {
    // Cyan trail (same look as Interceptor)
    for (let i = this.trail.length - 1; i >= 0; i--) {
      const t = 1 - i / this.trail.length;
      ctx.beginPath(); ctx.arc(this.trail[i].x, this.trail[i].y, t * 2.8, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(80,210,255,${t * 0.85})`; ctx.fill();
    }
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(Math.atan2(this.vy, this.vx));
    ctx.fillStyle = "#0099ee";
    roundRect(ctx, -7, -2.8, 14, 5.6, 1.5); ctx.fill();
    ctx.fillStyle = "#eef8ff";
    ctx.beginPath(); ctx.moveTo(7,-2.8); ctx.lineTo(13,0); ctx.lineTo(7,2.8); ctx.closePath(); ctx.fill();
    const glow = ctx.createRadialGradient(-7,0,0,-7,0,6);
    glow.addColorStop(0,"rgba(80,210,255,0.9)"); glow.addColorStop(1,"rgba(0,80,200,0)");
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(-7,0,6,0,Math.PI*2); ctx.fill();
    ctx.restore();
  }
}

// ═════════════════════════ CruiseMissile ═════════════════════════
// altitude: "low" (laser) | "high" (iron dome)
class CruiseMissile {
  constructor(level, altitude) {
    this.id = uid();
    this.altitude = altitude || (Math.random() > 0.5 ? "low" : "high");
    // Always spawn from the top of the screen so the player has time to intercept
    this.x = 60 + Math.random() * (W - 120);
    this.y = -40;
    // Target a random building
    const bi = Math.floor(Math.random() * BUILDINGS.length);
    const b  = BUILDINGS[bi];
    this.targetX  = b.x + b.w / 2;
    this.targetBI = bi;
    const speed   = (this.altitude === "low" ? 1.5 : 1.1) + (level - 1) * 0.09;
    const dx = this.targetX - this.x;
    const dy = GROUND_Y - 20 - this.y;
    const d  = Math.hypot(dx, dy) || 1;
    this.vx = dx / d * speed;
    this.vy = dy / d * speed;
    this.trail = [];
    this.active = true;
  }
  update() {
    this.trail.unshift({ x: this.x, y: this.y });
    if (this.trail.length > 18) this.trail.pop();
    this.x += this.vx;
    this.y += this.vy;
    if (this.y >= GROUND_Y - 12) { this.active = false; return "hit"; }
    if (this.x < -90 || this.x > W + 90) { this.active = false; return "miss"; }
    return null;
  }
  draw(ctx) {
    const tc = this.altitude === "low" ? "210,190,120" : "160,170,210";
    for (let i = this.trail.length - 1; i >= 0; i--) {
      const t = 1 - i / this.trail.length;
      ctx.beginPath(); ctx.arc(this.trail[i].x, this.trail[i].y, t * 2.5, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${tc},${t * 0.55})`; ctx.fill();
    }
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(Math.atan2(this.vy, this.vx));  // face direction of movement

    if (this.altitude === "low") {
      // Drone / cruise silhouette
      ctx.fillStyle = "#8a8878"; ctx.fillRect(-14,-2.5,28,5);
      ctx.fillStyle = "#9a9888";
      ctx.beginPath(); ctx.moveTo(-2,-2.5); ctx.lineTo(-10,-12); ctx.lineTo(8,-2.5); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-2, 2.5); ctx.lineTo(-10, 12); ctx.lineTo(8, 2.5); ctx.fill();
      ctx.fillStyle = "#aaa";
      ctx.beginPath(); ctx.moveTo(14,-2.5); ctx.lineTo(21,0); ctx.lineTo(14,2.5); ctx.fill();
      const ef = ctx.createRadialGradient(-14,0,0,-14,0,8);
      ef.addColorStop(0,"rgba(255,180,0,0.9)"); ef.addColorStop(1,"rgba(255,60,0,0)");
      ctx.fillStyle = ef; ctx.beginPath(); ctx.arc(-14,0,8,0,Math.PI*2); ctx.fill();
    } else {
      // High-altitude stealth shape
      ctx.fillStyle = "#505868"; ctx.fillRect(-16,-2.5,32,5);
      ctx.fillStyle = "#606878";
      ctx.beginPath(); ctx.moveTo(-8,-2.5); ctx.lineTo(-18,-10); ctx.lineTo(6,-2.5); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-8, 2.5); ctx.lineTo(-18, 10); ctx.lineTo(6, 2.5); ctx.fill();
      ctx.fillStyle = "#708090";
      ctx.beginPath(); ctx.moveTo(16,-2.5); ctx.lineTo(24,0); ctx.lineTo(16,2.5); ctx.fill();
      const eg = ctx.createRadialGradient(-14,0,0,-14,0,6);
      eg.addColorStop(0,"rgba(100,160,255,0.8)"); eg.addColorStop(1,"rgba(0,60,200,0)");
      ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(-14,0,6,0,Math.PI*2); ctx.fill();
    }
    ctx.restore();

  }
}

// ═════════════════════════ LaserBeam ═════════════════════════════
class LaserBeam {
  constructor(x1, y1, x2, y2) {
    this.id = uid(); this.x1=x1; this.y1=y1; this.x2=x2; this.y2=y2;
    this.life = 1; this.active = true;
  }
  update() { this.life -= 0.06; if (this.life <= 0) this.active = false; }
  draw(ctx) {
    ctx.save(); ctx.globalAlpha = this.life; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(this.x1,this.y1); ctx.lineTo(this.x2,this.y2);
    ctx.strokeStyle = "rgba(255,50,0,0.3)"; ctx.lineWidth = 16; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(this.x1,this.y1); ctx.lineTo(this.x2,this.y2);
    ctx.strokeStyle = "rgba(255,110,0,0.75)"; ctx.lineWidth = 6; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(this.x1,this.y1); ctx.lineTo(this.x2,this.y2);
    ctx.strokeStyle = "rgba(255,255,200,1)"; ctx.lineWidth = 2; ctx.stroke();
    ctx.globalAlpha = 1; ctx.restore();
  }
}

// ═════════════════════════ Explosion ═════════════════════════════
class Explosion {
  constructor(x, y, type) {
    this.id = uid();
    this.x = x; this.y = y; this.type = type;
    this.age = 0;
    // "bigImpact" is the massive ground hit
    this.maxAge = type === "intercept" ? 48 : type === "bigImpact" ? 110 : 72;
    this.maxR   = type === "intercept" ? 58  : type === "bigImpact" ? 180 : 95;
    this.active = true;
    const n = type === "intercept" ? 22 : type === "bigImpact" ? 60 : 32;
    this.particles = Array.from({ length: n }, (_, i) => {
      const angle = (i / n) * Math.PI * 2 + (Math.random() - 0.5) * 0.6;
      const spd = Math.random() * (type === "intercept" ? 4.5 : type === "bigImpact" ? 9 : 6) + 2;
      return { x, y, vx: Math.cos(angle) * spd, vy: Math.sin(angle) * spd, life: 1 };
    });
  }
  update() {
    this.age++;
    this.particles.forEach(p => {
      p.x += p.vx; p.y += p.vy; p.vy += 0.18; p.life -= 1.1 / this.maxAge;
    });
    if (this.age >= this.maxAge) this.active = false;
  }
  draw(ctx) {
    const prog = this.age / this.maxAge;
    const alpha = Math.max(0, 1 - prog * 1.15);
    const r = this.maxR * Math.min(prog * 2.8, 1);
    const isBig = this.type === "bigImpact";
    const col1 = this.type === "intercept" ? "90,215,255" : isBig ? "255,200,30" : "255,155,20";
    const col2 = this.type === "intercept" ? "0,110,210"  : isBig ? "255,80,0"   : "255,40,0";

    // Shockwave rings (bigImpact draws 3)
    const rings = isBig ? 3 : 1;
    for (let ri = 0; ri < rings; ri++) {
      const rr = r * (1 - ri * 0.28);
      if (rr <= 0) continue;
      ctx.beginPath(); ctx.arc(this.x, this.y, rr, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${col1},${alpha * (1.5 - ri * 0.4)})`;
      ctx.lineWidth = (isBig ? 6 : 4) * (1 - prog) / (ri + 1);
      ctx.stroke();
    }

    // Inner glow
    if (prog < 0.55) {
      const gr = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, r * 0.9);
      gr.addColorStop(0, `rgba(255,255,255,${alpha * (isBig ? 1 : 0.9)})`);
      gr.addColorStop(0.35, `rgba(${col1},${alpha * 0.7})`);
      gr.addColorStop(1, `rgba(${col2},0)`);
      ctx.beginPath(); ctx.arc(this.x, this.y, r * 0.9, 0, Math.PI * 2);
      ctx.fillStyle = gr; ctx.fill();
    }

    // Ground scorch for bigImpact
    if (isBig && prog < 0.7) {
      const scorch = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, r * 0.6);
      scorch.addColorStop(0, `rgba(80,20,0,${alpha * 0.8})`);
      scorch.addColorStop(1, "rgba(0,0,0,0)");
      ctx.beginPath(); ctx.ellipse(this.x, this.y, r * 0.6, r * 0.18, 0, 0, Math.PI * 2);
      ctx.fillStyle = scorch; ctx.fill();
    }

    // Particles
    this.particles.forEach(p => {
      if (p.life > 0) {
        ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(0, (isBig ? 3.5 : 2.2) * p.life), 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${col1},${Math.max(0, p.life)})`; ctx.fill();
      }
    });
  }
}

// ═════════════════════════ Fire Particle ═════════════════════════
class FireParticle {
  constructor(x, y) {
    this.id = uid();
    this.x = x + (Math.random() - 0.5) * 22;
    this.y = y;
    this.vx = (Math.random() - 0.5) * 0.7;
    this.vy = -(0.8 + Math.random() * 1.6);
    this.size = 4 + Math.random() * 7;
    this.life = 1;
    this.active = true;
  }
  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.vy -= 0.04;
    this.size += 0.3;
    this.life -= 0.022;
    if (this.life <= 0) this.active = false;
  }
  draw(ctx) {
    const l = Math.max(0, this.life);
    const r = l > 0.5
      ? `255,${Math.floor(l * 220)},0`
      : `255,${Math.floor(l * 80)},0`;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size * l, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${r},${l * 0.85})`;
    ctx.fill();
  }
}

// ═════════════════════════ Smoke ═════════════════════════════════
class Smoke {
  constructor(x, y) {
    this.id = uid();
    this.x = x + (Math.random() - 0.5) * 20; this.y = y;
    this.r = 6 + Math.random() * 8;
    this.vy = -(0.4 + Math.random() * 0.4); this.vx = (Math.random() - 0.5) * 0.8;
    this.life = 1; this.active = true;
  }
  update() {
    this.x += this.vx; this.y += this.vy; this.r += 0.5;
    this.life -= 0.016; if (this.life <= 0) this.active = false;
  }
  draw(ctx) {
    ctx.beginPath(); ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(160,120,80,${this.life * 0.35})`; ctx.fill();
  }
}

// ═════════════════════════ Iron Dome Launcher ════════════════════
function drawLauncher(ctx, frame) {
  const lx = LAUNCHER_X;
  const ly = LAUNCHER_Y;

  // ── Radar vehicle (left) ──────────────────────────────────────
  const rx = lx - 105;

  // Radar vehicle chassis
  const rChGrad = ctx.createLinearGradient(rx - 38, 0, rx + 38, 0);
  rChGrad.addColorStop(0, "#2a361a"); rChGrad.addColorStop(0.5, "#3d4e28"); rChGrad.addColorStop(1, "#2a361a");
  ctx.fillStyle = rChGrad;
  roundRect(ctx, rx - 38, ly - 20, 76, 20, 3); ctx.fill();

  // Radar vehicle cabin
  ctx.fillStyle = "#273319";
  roundRect(ctx, rx + 28, ly - 30, 18, 30, 2); ctx.fill();
  ctx.fillStyle = "rgba(100,170,220,0.35)";
  ctx.fillRect(rx + 30, ly - 28, 14, 11);

  // Radar wheels
  [-26, 0, 26].forEach(wx => {
    ctx.beginPath(); ctx.arc(rx + wx, ly, 8, 0, Math.PI * 2);
    ctx.fillStyle = "#181818"; ctx.fill();
    ctx.strokeStyle = "#444"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.beginPath(); ctx.arc(rx + wx, ly, 3, 0, Math.PI * 2);
    ctx.fillStyle = "#666"; ctx.fill();
  });

  // Radar mast
  ctx.strokeStyle = "#5a6a4a"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(rx - 5, ly - 20); ctx.lineTo(rx - 5, ly - 48); ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(rx - 5, ly - 35); ctx.lineTo(rx - 18, ly - 28); ctx.stroke();

  // Rotating radar dish
  ctx.save();
  ctx.translate(rx - 5, ly - 48);
  ctx.rotate(frame * 0.025);
  ctx.strokeStyle = "#8aaa6a"; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(0, 0, 20, -Math.PI * 0.85, 0.05); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-20, 0); ctx.lineTo(0, 0); ctx.lineTo(0, -18);
  ctx.strokeStyle = "#6a8a5a"; ctx.lineWidth = 1.5; ctx.stroke();
  // Dish centre dot
  ctx.beginPath(); ctx.arc(0, 0, 3, 0, Math.PI * 2);
  ctx.fillStyle = "#aac880"; ctx.fill();
  ctx.restore();

  // Radar label
  ctx.fillStyle = "rgba(180,220,120,0.6)";
  ctx.font = "bold 8px monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("EL/M-2084", rx, ly - 8);

  // ── Main launcher vehicle ─────────────────────────────────────
  // Vehicle chassis
  const vGrad = ctx.createLinearGradient(lx - 52, 0, lx + 52, 0);
  vGrad.addColorStop(0, "#2a361a"); vGrad.addColorStop(0.4, "#3d4e28");
  vGrad.addColorStop(0.6, "#475a30"); vGrad.addColorStop(1, "#2a361a");
  ctx.fillStyle = vGrad;
  roundRect(ctx, lx - 52, ly - 22, 104, 22, 3); ctx.fill();
  // Chassis highlight
  ctx.fillStyle = "rgba(120,160,80,0.25)";
  ctx.fillRect(lx - 50, ly - 22, 100, 3);

  // Cabin
  ctx.fillStyle = "#273319";
  roundRect(ctx, lx + 32, ly - 34, 22, 34, 2); ctx.fill();
  ctx.fillStyle = "rgba(100,170,220,0.4)";
  ctx.fillRect(lx + 34, ly - 32, 17, 13);
  // Windshield divider
  ctx.strokeStyle = "rgba(80,120,160,0.4)"; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(lx + 42, ly - 32); ctx.lineTo(lx + 42, ly - 19); ctx.stroke();

  // Launcher box on top of chassis
  const boxGrad = ctx.createLinearGradient(lx - 44, 0, lx + 28, 0);
  boxGrad.addColorStop(0, "#1e2c12"); boxGrad.addColorStop(0.5, "#2d3e1a"); boxGrad.addColorStop(1, "#1e2c12");
  ctx.fillStyle = boxGrad;
  roundRect(ctx, lx - 44, ly - 54, 72, 34, 3); ctx.fill();
  // Box top highlight
  ctx.fillStyle = "rgba(100,140,60,0.3)";
  ctx.fillRect(lx - 42, ly - 54, 68, 4);
  // Box outline
  ctx.strokeStyle = "rgba(80,110,40,0.6)"; ctx.lineWidth = 1;
  roundRect(ctx, lx - 44, ly - 54, 72, 34, 3); ctx.stroke();

  // ── 4 launch tubes ───────────────────────────────────────────
  const TUBE_ANGLE = -Math.PI * 0.62;   // ~68° upward-left
  const TUBE_LEN   = 44;
  const TUBE_W     = 9;
  const TUBE_GAP   = 13;
  const TUBE_BASE_X = lx - 24;
  const TUBE_BASE_Y = ly - 48;

  for (let t = 0; t < 4; t++) {
    const tx = TUBE_BASE_X + t * TUBE_GAP;
    const ty = TUBE_BASE_Y;
    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(TUBE_ANGLE);

    // Tube body gradient (metallic green)
    const tGrad = ctx.createLinearGradient(-TUBE_W / 2, 0, TUBE_W / 2, 0);
    tGrad.addColorStop(0, "#1c2a10"); tGrad.addColorStop(0.3, "#3a5020");
    tGrad.addColorStop(0.65, "#5a7034"); tGrad.addColorStop(1, "#1c2a10");
    ctx.fillStyle = tGrad;
    ctx.fillRect(-TUBE_W / 2, -TUBE_LEN, TUBE_W, TUBE_LEN);

    // Tube end cap
    ctx.fillStyle = "#6a8048";
    ctx.fillRect(-TUBE_W / 2 - 1.5, -TUBE_LEN - 4, TUBE_W + 3, 5);

    // Opening (dark circle)
    ctx.fillStyle = "#080808";
    ctx.beginPath();
    ctx.ellipse(0, -TUBE_LEN - 2, TUBE_W / 2 - 0.5, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#3a5020"; ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.ellipse(0, -TUBE_LEN - 2, TUBE_W / 2 - 0.5, 2.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Mid-tube band
    ctx.fillStyle = "#2a3a18";
    ctx.fillRect(-TUBE_W / 2 - 0.5, -TUBE_LEN * 0.55 - 2, TUBE_W + 1, 4);

    ctx.restore();
  }

  // Launcher wheels (main vehicle)
  [-36, -14, 14, 36].forEach(wx => {
    ctx.beginPath(); ctx.arc(lx + wx, ly, 9, 0, Math.PI * 2);
    ctx.fillStyle = "#181818"; ctx.fill();
    ctx.strokeStyle = "#4a5a3a"; ctx.lineWidth = 1.5; ctx.stroke();
    // Hubcap
    ctx.beginPath(); ctx.arc(lx + wx, ly, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = "#888"; ctx.fill();
  });

  // IDF emblem on launcher box
  ctx.fillStyle = "rgba(120,190,255,0.85)";
  ctx.font = "bold 11px Arial"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("✡", lx - 8, ly - 36);

  // IDF text label
  ctx.fillStyle = "rgba(140,200,100,0.55)";
  ctx.font = "bold 7px monospace"; ctx.textAlign = "center";
  ctx.fillText("IDF IRON DOME", lx, ly - 10);

  // ── Radar rings ──────────────────────────────────────────────
  const pulse = 0.07 + 0.04 * Math.sin(frame * 0.04);
  for (let rr = 90; rr <= 520; rr += 110) {
    ctx.beginPath(); ctx.arc(lx, ly, rr, -Math.PI, 0);
    ctx.strokeStyle = `rgba(0,255,120,${pulse})`;
    ctx.lineWidth = 0.6; ctx.stroke();
  }
}

// ═════════════════════════ Laser Turret ══════════════════════════
function drawLaserTurret(ctx, lx, ly, readyPct) {
  // Base / vehicle
  const bg = ctx.createLinearGradient(lx-20,0,lx+20,0);
  bg.addColorStop(0,"#1a1a2c"); bg.addColorStop(0.5,"#26263e"); bg.addColorStop(1,"#1a1a2c");
  ctx.fillStyle = bg; roundRect(ctx,lx-20,ly-18,40,18,3); ctx.fill();

  // Turret housing
  ctx.fillStyle = "#1c1c30";
  roundRect(ctx,lx-11,ly-38,22,22,4); ctx.fill();
  ctx.strokeStyle = "rgba(220,80,30,0.45)"; ctx.lineWidth = 1; ctx.stroke();

  // Barrel (angled upward ~68°)
  ctx.save();
  ctx.translate(lx, ly-30);
  ctx.rotate(-Math.PI*0.4);
  ctx.fillStyle = "#383852"; ctx.fillRect(-2.5,-24,5,24);
  // Tip glow (red when ready)
  const tipR = readyPct;
  ctx.beginPath(); ctx.arc(0,-24,4,0,Math.PI*2);
  ctx.fillStyle = `rgba(255,${Math.floor(80*tipR)},0,${0.4+tipR*0.5})`; ctx.fill();
  if (readyPct > 0.98) {
    const tg = ctx.createRadialGradient(0,-24,0,0,-24,11);
    tg.addColorStop(0,"rgba(255,120,0,0.7)"); tg.addColorStop(1,"rgba(255,0,0,0)");
    ctx.fillStyle = tg; ctx.beginPath(); ctx.arc(0,-24,11,0,Math.PI*2); ctx.fill();
  }
  ctx.restore();

  // Cooldown arc (orange when charging, bright when ready)
  ctx.beginPath();
  ctx.arc(lx, ly-22, 13, -Math.PI/2, -Math.PI/2 + Math.PI*2*Math.min(readyPct,1));
  ctx.strokeStyle = readyPct >= 1 ? "rgba(255,120,0,0.95)" : "rgba(130,80,50,0.4)";
  ctx.lineWidth = 2.5; ctx.stroke();

  // Wheels
  [-14,14].forEach(wx => {
    ctx.beginPath(); ctx.arc(lx+wx, ly, 6.5, 0, Math.PI*2);
    ctx.fillStyle = "#141420"; ctx.fill();
    ctx.strokeStyle = "#333"; ctx.lineWidth = 1; ctx.stroke();
    ctx.beginPath(); ctx.arc(lx+wx, ly, 2.5, 0, Math.PI*2);
    ctx.fillStyle = "#555"; ctx.fill();
  });

  // Label
  ctx.fillStyle = readyPct >= 1 ? "rgba(255,150,60,0.9)" : "rgba(150,110,80,0.55)";
  ctx.font = "bold 7px monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("LASER", lx, ly-7);
}

// ═════════════════════════ Background ════════════════════════════
function drawBackground(ctx, frame, buildingDamages, laserCooldown) {
  // Sky
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, "#04040f"); sky.addColorStop(0.55, "#091540"); sky.addColorStop(1, "#0e2265");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, GROUND_Y);

  // Stars
  STARS.forEach(s => {
    const tw = 0.55 + 0.35 * Math.sin(frame * 0.018 + s.phase);
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255,255,255,${tw})`; ctx.fill();
  });

  // Moon
  ctx.beginPath(); ctx.arc(795, 68, 36, 0, Math.PI * 2); ctx.fillStyle = "#f5e8a0"; ctx.fill();
  ctx.beginPath(); ctx.arc(808, 62, 30, 0, Math.PI * 2); ctx.fillStyle = "#04040f"; ctx.fill();

  // Ground
  const ground = ctx.createLinearGradient(0, GROUND_Y, 0, H);
  ground.addColorStop(0, "#4e3c1c"); ground.addColorStop(1, "#2c1e08");
  ctx.fillStyle = ground; ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);

  // Buildings
  BUILDINGS.forEach((b, bi) => {
    const dmg = buildingDamages ? buildingDamages[bi] : 0;
    // Each damage level collapses ~15% of height, min 35%
    const heightRatio = Math.max(0.35, 1 - dmg * 0.15);
    const visH = Math.floor(b.h * heightRatio);
    const by = GROUND_Y - visH;

    // Building gradient (darker when damaged)
    const bGrad = ctx.createLinearGradient(b.x, 0, b.x + b.w, 0);
    if (dmg === 0) {
      bGrad.addColorStop(0, "#181830"); bGrad.addColorStop(0.5, "#22224a"); bGrad.addColorStop(1, "#141428");
    } else {
      const d = Math.min(dmg / 3, 1);
      bGrad.addColorStop(0, `rgb(${Math.floor(24+d*16)},${Math.floor(10-d*8)},${Math.floor(10-d*8)})`);
      bGrad.addColorStop(0.5, `rgb(${Math.floor(34+d*20)},${Math.floor(14)},${Math.floor(10)})`);
      bGrad.addColorStop(1, `rgb(${Math.floor(20+d*12)},${Math.floor(8)},${Math.floor(8)})`);
    }
    ctx.fillStyle = bGrad; ctx.fillRect(b.x, by, b.w, visH);

    // Left highlight
    ctx.fillStyle = dmg > 0 ? "rgba(60,20,10,0.4)" : "rgba(90,90,160,0.45)";
    ctx.fillRect(b.x, by, 2, visH);

    // Windows
    BUILDING_WINDOWS[bi].forEach(w => {
      if (w.y < by) return;
      const flicker = Math.sin(frame * 0.004 + w.x * 0.7 + w.y * 0.3) > 0.985;
      if (dmg === 0 && (w.lit || flicker)) {
        ctx.fillStyle = flicker ? "rgba(255,255,190,1)" : "rgba(255,225,110,0.78)";
      } else if (dmg > 0 && Math.sin(frame * 0.02 + w.x + w.y) > 0.92) {
        // Fire-glow flicker on damaged windows
        ctx.fillStyle = "rgba(255,80,0,0.55)";
      } else {
        ctx.fillStyle = "rgba(8,6,6,0.9)";
      }
      ctx.fillRect(w.x, w.y, 6, 7);
    });

    // Rubble pile at base
    if (dmg > 0) {
      const rubW = b.w + dmg * 12;
      const rubH = 5 + dmg * 4;
      ctx.fillStyle = `rgba(80,55,35,${Math.min(dmg * 0.28, 0.8)})`;
      ctx.beginPath();
      ctx.ellipse(b.x + b.w / 2, GROUND_Y - 3, rubW / 2, rubH / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      // Rubble chunks
      for (let ci = 0; ci < dmg * 3; ci++) {
        const seed = bi * 100 + ci;
        const cx = b.x + ((seed * 13) % b.w);
        const cy = GROUND_Y - 3 - (seed * 7) % 8;
        ctx.fillStyle = `rgba(60,45,28,0.7)`;
        ctx.fillRect(cx, cy, 3, 3);
      }
    }
  });

  // Launch platform (wider to include laser turret)
  ctx.fillStyle = "#2a3218";
  roundRect(ctx, LAUNCHER_X - 115, GROUND_Y - 4, 270, 8, 2); ctx.fill();
  ctx.fillStyle = "rgba(80,100,50,0.4)";
  ctx.fillRect(LAUNCHER_X - 113, GROUND_Y - 4, 266, 3);

  drawLauncher(ctx, frame);

  // Laser turret – to the right of the launcher
  const laserReadyPct = laserCooldown > 0 ? 1 - laserCooldown / LASER_MAX_CD : 1;
  drawLaserTurret(ctx, LAUNCHER_X + 138, LAUNCHER_Y, laserReadyPct);
}

// ═════════════════════════ Main Component ════════════════════════
export default function IronDomeGame() {
  const canvasRef = useRef(null);

  const gRef = useRef({
    missiles: [],
    interceptors: [],
    cruiseMissiles: [],
    lasers: [],
    explosions: [],
    smokes: [],
    fires: [],
    buildingDamages: new Array(BUILDINGS.length).fill(0),
    score: 0, level: 1, cityHealth: 5,
    gameOver: false, started: false,
    frame: 0, raf: null, connected: false,
    laserCooldown: 0,
    cruiseTimer: 0,
    cruiseInterval: 380,  // frames between cruise spawns
    // drag-to-draw path
    isDragging: false,
    dragPath: [],
    dragStart: null,
  });

  const [ui, setUi] = useState({
    score: 0, level: 1, cityHealth: 5,
    gameOver: false, started: false,
    connected: false, leaderboard: [], showLeaderboard: false,
  });

  // Screen-shake state
  const [shake, setShake] = useState(false);

  // ── socket listeners ──────────────────────────────────────────
  useEffect(() => {
    const g = gRef.current;
    socket.on("connect",    () => { g.connected = true;  setUi(p => ({ ...p, connected: true  })); });
    socket.on("disconnect", () => { g.connected = false; setUi(p => ({ ...p, connected: false })); });

    socket.on("game_started", data => {
      g.score = data.score; g.level = data.level; g.cityHealth = data.city_health;
      setUi(p => ({ ...p, score: data.score, level: data.level, cityHealth: data.city_health }));
    });

    socket.on("spawn_missile", data => {
      if (g.started && !g.gameOver) g.missiles.push(new Missile(data));
    });

    socket.on("score_update", data => {
      g.score = data.score; g.level = data.level;
      setUi(p => ({ ...p, score: data.score, level: data.level }));
    });

    socket.on("city_damaged", data => {
      g.cityHealth = data.city_health;
      setUi(p => ({ ...p, cityHealth: data.city_health }));
    });

    socket.on("game_over", data => {
      g.gameOver = true; g.score = data.score; g.level = data.level;
      setUi(p => ({ ...p, gameOver: true, score: data.score, level: data.level }));
      fetchAndSaveScore(data.score, data.level);
    });

    return () => {
      ["connect","disconnect","game_started","spawn_missile",
       "score_update","city_damaged","game_over"].forEach(e => socket.off(e));
    };
  }, []);

  // ── leaderboard ───────────────────────────────────────────────
  const fetchAndSaveScore = useCallback(async (score, level) => {
    try {
      const name = window.prompt("🏆 Game Over! Enter your name:", "Player") || "Anonymous";
      await fetch("/api/scores", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, score, level }),
      });
    } catch (_) {}
  }, []);

  const fetchLeaderboard = useCallback(async () => {
    try {
      const res  = await fetch("/api/scores");
      const data = await res.json();
      setUi(p => ({ ...p, leaderboard: data, showLeaderboard: true }));
    } catch (_) {
      setUi(p => ({ ...p, leaderboard: [], showLeaderboard: true }));
    }
  }, []);

  // ── game loop ─────────────────────────────────────────────────
  const loop = useCallback(() => {
    const g = gRef.current;
    const canvas = canvasRef.current;
    if (!canvas || !g.started || g.gameOver) return;
    const ctx = canvas.getContext("2d");
    g.frame++;

    // Laser cooldown countdown
    if (g.laserCooldown > 0) g.laserCooldown--;

    // ── Auto-laser: targets the lowest (most dangerous) incoming missile or low-altitude cruise ──
    if (g.laserCooldown === 0) {
      let target = null;
      let targetList = null;
      let targetIdx = -1;

      // Find the lowest regular missile
      g.missiles.forEach(m => { if (!target || m.y > target.y) target = m; });

      // Also check low-altitude cruise missiles
      g.cruiseMissiles.forEach((cm, idx) => {
        if (cm.altitude === "low" && (!target || cm.y > target.y)) {
          target = cm;
          targetList = g.cruiseMissiles;
          targetIdx = idx;
        }
      });

      if (target) {
        const lx = LAUNCHER_X + 138, ly = LAUNCHER_Y - 30;
        g.lasers.push(new LaserBeam(lx, ly, target.x, target.y));
        g.explosions.push(new Explosion(target.x, target.y, "intercept"));
        target.active = false;
        socket.emit("interception", { missileId: target.id });
        // If it was a cruise missile, remove it from the list immediately
        if (targetList && targetIdx >= 0) {
          targetList.splice(targetIdx, 1);
        }
        g.laserCooldown = LASER_MAX_CD;
      }
    }

    // Spawn cruise missiles client-side
    g.cruiseTimer++;
    if (g.cruiseTimer >= g.cruiseInterval) {
      g.cruiseTimer = 0;
      g.cruiseMissiles.push(new CruiseMissile(g.level, "high"));
      // At higher levels occasionally spawn two
      if (g.level >= 3 && Math.random() < 0.3)
        g.cruiseMissiles.push(new CruiseMissile(g.level, "high"));
      g.cruiseInterval = Math.max(200, 380 - (g.level - 1) * 22);
    }

    // Update cruise missiles
    g.cruiseMissiles = g.cruiseMissiles.filter(cm => {
      const res = cm.update();
      if (res === "hit") {
        socket.emit("city_hit");
        const bi = cm.targetBI;
        g.buildingDamages[bi] = Math.min(5, g.buildingDamages[bi] + 1);
        g.explosions.push(new Explosion(cm.x, cm.y < GROUND_Y - 30 ? cm.y : GROUND_Y - 22, "bigImpact"));
        g.explosions.push(new Explosion(cm.x + (Math.random()-0.5)*25, cm.y, "impact"));
        for (let s = 0; s < 14; s++) g.smokes.push(new Smoke(cm.x, cm.y));
        setShake(true); setTimeout(() => setShake(false), 650);
        return false;
      }
      return cm.active;
    });

    // Spawn persistent fire on damaged buildings every 2 frames
    if (g.frame % 2 === 0) {
      BUILDINGS.forEach((b, bi) => {
        const dmg = g.buildingDamages[bi];
        if (dmg > 0) {
          const heightRatio = Math.max(0.35, 1 - dmg * 0.15);
          const fireY = GROUND_Y - b.h * heightRatio - 5;
          for (let f = 0; f < dmg + 1; f++) {
            g.fires.push(new FireParticle(b.x + Math.random() * b.w, fireY));
          }
        }
      });
    }

    // Update missiles
    g.missiles = g.missiles.filter(m => {
      const res = m.update();
      if (res === "hit") {
        socket.emit("city_hit");

        // Find nearest building and damage it
        let nearestBi = 0, nearestDist = Infinity;
        BUILDINGS.forEach((b, bi) => {
          const dist = Math.abs(m.x - (b.x + b.w / 2));
          if (dist < nearestDist) { nearestDist = dist; nearestBi = bi; }
        });
        g.buildingDamages[nearestBi] = Math.min(5, g.buildingDamages[nearestBi] + 1);

        // BIG explosion (3 nested explosions)
        g.explosions.push(new Explosion(m.x, GROUND_Y - 22, "bigImpact"));
        g.explosions.push(new Explosion(m.x + (Math.random()-0.5)*30, GROUND_Y - 35, "impact"));
        g.explosions.push(new Explosion(m.x + (Math.random()-0.5)*50, GROUND_Y - 18, "impact"));

        // Smoke cloud
        for (let s = 0; s < 18; s++) g.smokes.push(new Smoke(m.x, GROUND_Y - 20));

        // Screen shake
        setShake(true);
        setTimeout(() => setShake(false), 650);
        return false;
      }
      return m.active;
    });

    // Update interceptors + collision (vs ballistic + high-altitude cruise)
    g.interceptors = g.interceptors.filter(inter => {
      inter.update();

      // vs ballistic missiles
      for (let i = g.missiles.length - 1; i >= 0; i--) {
        const m = g.missiles[i];
        if (Math.hypot(inter.x - m.x, inter.y - m.y) < INTERCEPT_RADIUS) {
          const ex = (inter.x + m.x) / 2, ey = (inter.y + m.y) / 2;
          g.explosions.push(new Explosion(ex, ey, "intercept"));
          g.missiles.splice(i, 1); inter.active = false;
          socket.emit("interception", { missileId: m.id });
          break;
        }
      }

      // vs ALL cruise missiles (both high and low altitude)
      if (inter.active) {
        for (let i = g.cruiseMissiles.length - 1; i >= 0; i--) {
          const cm = g.cruiseMissiles[i];
          if (Math.hypot(inter.x - cm.x, inter.y - cm.y) < INTERCEPT_RADIUS) {
            const ex = (inter.x + cm.x) / 2, ey = (inter.y + cm.y) / 2;
            g.explosions.push(new Explosion(ex, ey, "intercept"));
            g.cruiseMissiles.splice(i, 1); inter.active = false;
            socket.emit("interception", { missileId: cm.id });
            break;
          }
        }
      }
      return inter.active;
    });

    // Update laser beams
    g.lasers = g.lasers.filter(l => { l.update(); return l.active; });

    // Update VFX
    g.explosions = g.explosions.filter(e => { e.update(); return e.active; });
    g.smokes     = g.smokes.filter(s     => { s.update(); return s.active; });
    g.fires      = g.fires.filter(f      => { f.update(); return f.active; });

    // Draw
    ctx.clearRect(0, 0, W, H);
    drawBackground(ctx, g.frame, g.buildingDamages, g.laserCooldown);
    g.fires.forEach(f => f.draw(ctx));
    g.smokes.forEach(s => s.draw(ctx));
    g.explosions.forEach(e => e.draw(ctx));
    g.lasers.forEach(l => l.draw(ctx));
    g.missiles.forEach(m => m.draw(ctx));
    g.cruiseMissiles.forEach(cm => cm.draw(ctx));
    g.interceptors.forEach(i => i.draw(ctx));

    // ── Draw live drag-path preview ──
    if (g.isDragging && g.dragPath.length > 1) {
      const pts = g.dragPath;
      ctx.save();

      // Animated dashed glow line
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      // Outer glow
      ctx.beginPath();
      ctx.moveTo(LAUNCHER_X, LAUNCHER_Y - 52);
      pts.forEach(p => ctx.lineTo(p.x, p.y));
      ctx.strokeStyle = "rgba(0,180,255,0.22)";
      ctx.lineWidth = 10;
      ctx.setLineDash([]);
      ctx.stroke();

      // Inner animated dash
      ctx.beginPath();
      ctx.moveTo(LAUNCHER_X, LAUNCHER_Y - 52);
      pts.forEach(p => ctx.lineTo(p.x, p.y));
      ctx.strokeStyle = "rgba(0,220,255,0.85)";
      ctx.lineWidth = 2.2;
      ctx.setLineDash([8, 5]);
      ctx.lineDashOffset = -(g.frame % 13);
      ctx.stroke();

      ctx.setLineDash([]);

      // Dot at cursor tip
      const last = pts[pts.length - 1];
      ctx.beginPath();
      ctx.arc(last.x, last.y, 5, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(0,230,255,0.95)";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(last.x, last.y, 9, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(0,200,255,0.45)";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.restore();
    }

    g.raf = requestAnimationFrame(loop);
  }, []);

  // ── canvas coordinate helper ──────────────────────────────────
  const toCanvas = useCallback((clientX, clientY) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left) * (W / rect.width),
      y: (clientY - rect.top)  * (H / rect.height),
    };
  }, []);

  // ── pointer down: begin recording drag path ───────────────────
  const handlePointerDown = useCallback(e => {
    e.preventDefault();
    const g = gRef.current;
    if (!g.started || g.gameOver) return;
    const pos = toCanvas(e.clientX, e.clientY);
    if (!pos || pos.y >= LAUNCHER_Y - 10) return;
    canvasRef.current?.setPointerCapture(e.pointerId);
    g.isDragging = true;
    g.dragStart  = { ...pos, time: Date.now() };
    g.dragPath   = [pos];
  }, [toCanvas]);

  // ── pointer move: extend drag path ───────────────────────────
  const handlePointerMove = useCallback(e => {
    const g = gRef.current;
    if (!g.isDragging) return;
    const pos = toCanvas(e.clientX, e.clientY);
    if (!pos || pos.y >= LAUNCHER_Y - 10) return;
    const last = g.dragPath[g.dragPath.length - 1];
    if (Math.hypot(pos.x - last.x, pos.y - last.y) > 10) {
      g.dragPath.push(pos);
    }
  }, [toCanvas]);

  // ── pointer up: fire based on gesture ────────────────────────
  const handlePointerUp = useCallback(e => {
    const g = gRef.current;
    if (!g.isDragging) return;
    g.isDragging = false;
    if (!g.started || g.gameOver) { g.dragPath = []; return; }

    const elapsed = Date.now() - (g.dragStart?.time || 0);
    const path    = g.dragPath;
    const capOk   = g.interceptors.filter(i => i.active).length < 7;
    const pos     = path[path.length - 1];
    if (!pos || pos.y >= LAUNCHER_Y - 10) { g.dragPath = []; return; }

    if (!capOk) { g.dragPath = []; return; }

    if (path.length >= 5 || elapsed > 220) {
      // ── Long drag → PathInterceptor follows drawn route ──────────
      const sampled = path.filter((_, i) => i % 3 === 0);
      if (sampled[sampled.length - 1] !== path[path.length - 1])
        sampled.push(path[path.length - 1]);
      const full = [{ x: LAUNCHER_X, y: LAUNCHER_Y - 52 }, ...sampled];
      g.interceptors.push(new PathInterceptor(full));
    } else {
      // ── Short tap → standard Iron Dome interceptor ───────────────
      g.interceptors.push(new Interceptor(pos.x, pos.y));
    }

    g.dragPath = [];
  }, []);

  // ── start / restart ───────────────────────────────────────────
  const startGame = useCallback(() => {
    const g = gRef.current;
    if (g.raf) cancelAnimationFrame(g.raf);
    Object.assign(g, {
      missiles: [], interceptors: [], cruiseMissiles: [], lasers: [],
      explosions: [], smokes: [], fires: [],
      buildingDamages: new Array(BUILDINGS.length).fill(0),
      score: 0, level: 1, cityHealth: 5,
      gameOver: false, started: true, frame: 0,
      laserCooldown: 0, cruiseTimer: 0, cruiseInterval: 380,
      isDragging: false, dragPath: [], dragStart: null,
    });
    setUi(p => ({ ...p, score: 0, level: 1, cityHealth: 5, gameOver: false, started: true, showLeaderboard: false }));
    socket.emit("start_game");
    g.raf = requestAnimationFrame(loop);
  }, [loop]);

  // ── initial static draw ───────────────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    drawBackground(canvas.getContext("2d"), 0, null);
    return () => { if (gRef.current.raf) cancelAnimationFrame(gRef.current.raf); };
  }, []);

  const healthPct = ui.cityHealth / 5;
  const healthColor = healthPct > 0.59 ? "#22dd55" : healthPct > 0.29 ? "#ffbb00" : "#ff3333";

  return (
    <div className="iron-dome-root">

      {/* HUD */}
      <div className="hud">
        <div className="hud-block">
          <span className="hud-label">SCORE</span>
          <span className="hud-val">{ui.score.toLocaleString()}</span>
        </div>
        <div className="hud-center">
          <span className="hud-title">🛡 IRON DOME</span>
          <span className={`conn-dot ${ui.connected ? "online" : "offline"}`}>
            {ui.connected ? "● SERVER" : "○ OFFLINE"}
          </span>
        </div>
        <div className="hud-block hud-right">
          <span className="hud-label">LEVEL {ui.level}</span>
          <div className="hbar-wrap">
            <div className="hbar-fill" style={{ width: `${healthPct * 100}%`, background: healthColor }} />
          </div>
          <span className="hud-label" style={{ color: healthColor }}>
            {"❤️".repeat(ui.cityHealth)}{"🖤".repeat(5 - ui.cityHealth)}
          </span>
        </div>
      </div>

      {/* Canvas */}
      <div className={`canvas-wrap${shake ? " shake" : ""}`}>
        <canvas
          ref={canvasRef}
          width={W} height={H}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className={ui.started && !ui.gameOver ? "cursor-cross" : ""}
        />

        {/* Start */}
        {!ui.started && !ui.showLeaderboard && (
          <div className="overlay">
            <div className="card">
              <div className="card-title-row"><span>🇮🇱</span><h1>Iron Dome</h1><span>🇮🇱</span></div>
              <p className="subtitle">הגן על העיר מפני מטחי טילים</p>
              <div className="instructions">
                <div>👆 <strong>לחץ / גע</strong> בשמים לשגר מיירט כיפת ברזל</div>
                <div>✏️ <strong>לחיצה ארוכה + גרירה</strong> לסרטט מסלול מיירט</div>
                <div>🔴 <strong>כטב"מ נמוך</strong> – לחץ עליו ישירות לירי לייזר</div>
                <div>🔵 <strong>כטב"מ גבוה</strong> – יירוט על ידי כיפת ברזל</div>
                <div>📈 הרמה עולה עם כל 5 יירוטים</div>
                <div>❤️ יש לך 5 נקודות חיים לעיר</div>
              </div>
              <div className="btn-row">
                <button className="btn-primary" onClick={startGame}>▶ התחל משחק</button>
                <button className="btn-secondary" onClick={fetchLeaderboard}>🏆 לוח תוצאות</button>
              </div>
            </div>
          </div>
        )}

        {/* Leaderboard */}
        {ui.showLeaderboard && !ui.started && (
          <div className="overlay">
            <div className="card">
              <h1>🏆 לוח תוצאות</h1>
              {ui.leaderboard.length === 0 ? (
                <p className="subtitle">עדיין אין תוצאות</p>
              ) : (
                <table className="lb-table">
                  <thead><tr><th>#</th><th>שם</th><th>ניקוד</th><th>רמה</th></tr></thead>
                  <tbody>
                    {ui.leaderboard.map((e, i) => (
                      <tr key={i} className={i===0?"lb-gold":i===1?"lb-silver":i===2?"lb-bronze":""}>
                        <td>{i+1}</td><td>{e.name}</td>
                        <td>{e.score.toLocaleString()}</td><td>{e.level}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              <div className="btn-row">
                <button className="btn-primary" onClick={startGame}>▶ התחל משחק</button>
                <button className="btn-secondary" onClick={() => setUi(p => ({ ...p, showLeaderboard: false }))}>✕ סגור</button>
              </div>
            </div>
          </div>
        )}

        {/* Game Over */}
        {ui.gameOver && (
          <div className="overlay">
            <div className="card">
              <h1 className="game-over-title">💥 העיר נהרסה!</h1>
              <div className="stats">
                <div className="stat-row"><span>ניקוד סופי</span><span className="stat-val">{ui.score.toLocaleString()}</span></div>
                <div className="stat-row"><span>רמה שהגעת</span><span className="stat-val">{ui.level}</span></div>
              </div>
              <div className="btn-row">
                <button className="btn-primary" onClick={startGame}>🔄 שחק שוב</button>
                <button className="btn-secondary" onClick={fetchLeaderboard}>🏆 לוח תוצאות</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

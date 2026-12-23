/* Rival de judo controlado por la máquina. Produce las mismas entradas que un jugador. */
(function () {
'use strict';
const G = window.G;

// think: segundos entre decisiones · react: tiempo de reacción · sprawl: cortar agarres · block: bloquear entradas
G.AI_LEVELS = [
  { name: 'Entrenamiento', think: 1.2, aggr: 0, tie: 0, feint: 0, sprawl: 0, react: 9, block: 0, mash: 0, throwP: 0, goBehind: 0, groundAtk: 0, pummel: 0, keep: 1.6, counter: 0 },
  { name: 'Novato', think: 0.7, aggr: 0.16, tie: 0.16, feint: 0.02, sprawl: 0.16, react: 0.4, block: 0.08, mash: 3.6, throwP: 0.12, goBehind: 0.25, groundAtk: 0.18, pummel: 0.16, keep: 1.5, counter: 0.03 },
  { name: 'Regional', think: 0.58, aggr: 0.22, tie: 0.22, feint: 0.04, sprawl: 0.26, react: 0.33, block: 0.15, mash: 4.6, throwP: 0.17, goBehind: 0.36, groundAtk: 0.24, pummel: 0.22, keep: 1.45, counter: 0.06 },
  { name: 'Nacional', think: 0.47, aggr: 0.28, tie: 0.27, feint: 0.06, sprawl: 0.37, react: 0.27, block: 0.24, mash: 5.7, throwP: 0.22, goBehind: 0.47, groundAtk: 0.31, pummel: 0.29, keep: 1.4, counter: 0.1 },
  { name: 'Internacional', think: 0.37, aggr: 0.35, tie: 0.32, feint: 0.09, sprawl: 0.5, react: 0.21, block: 0.35, mash: 7, throwP: 0.29, goBehind: 0.6, groundAtk: 0.39, pummel: 0.37, keep: 1.33, counter: 0.15 },
  { name: 'Campeón olímpico', think: 0.27, aggr: 0.43, tie: 0.37, feint: 0.13, sprawl: 0.64, react: 0.16, block: 0.48, mash: 8.6, throwP: 0.37, goBehind: 0.75, groundAtk: 0.48, pummel: 0.45, keep: 1.27, counter: 0.22 }
];

const rnd = Math.random;

class AICtrl {
  constructor(level) {
    this.lv = level; this.L = G.AI_LEVELS[level];
    this.human = false;
    this.out = { mx: 0, mz: 0, p: {}, h: {} };
    this.th = 0; this.circ = rnd() < 0.5 ? 1 : -1; this.queue = [];
    this.mashAcc = 0; this.seen = {}; this.wantDist = this.L.keep; this.push = { x: 0, z: 0 };
    this.force = null; // dirección que acompaña a una pulsación (entradas con dirección)
    // cada rival tiene técnicas favoritas
    this.fav = { a1: ['n', 's', 'f'][Math.floor(rnd() * 3)], a2: ['n', 's', 'b'][Math.floor(rnd() * 3)] };
  }
  press(b, delay, dir) { this.queue.push({ b, t: delay || 0, dir }); }
  read(m, i) {
    const o = this.out, dt = G.DT, L = this.L;
    o.p = {}; o.h = {};
    let fired = null;
    for (let k = this.queue.length - 1; k >= 0; k--) {
      const e = this.queue[k]; e.t -= dt;
      if (e.t <= 0) { o.p[e.b] = true; if (e.dir) fired = e.dir; this.queue.splice(k, 1); }
    }
    const me = m.f[i], op = m.f[1 - i];
    if (m.phase !== 'live') { o.mx = o.mz = 0; this.queue.length = 0; this.seen = {}; return o; }
    const it = m.inter;
    this.th -= dt;
    const think = this.th <= 0;
    if (think) this.th = L.think * (0.7 + rnd() * 0.6);
    if (!it) this.neutral(m, me, op, o, think);
    else {
      o.mx = o.mz = 0;
      if (it.type === 'clinch') this.clinch(m, me, op, o, think, it);
      else if (it.type === 'ground') this.ground(m, me, op, o, think, it);
      else if (it.type === 'pin') this.pin(m, me, o, think, it);
      else if (it.type === 'sub') this.mash(o, it.bot === me ? L.mash * 1.05 : L.mash * 0.9, it.bot === me ? 'def' : 'a1');
    }
    // dirección de la entrada (neutra, hacia el rival, tirando o al lado)
    if (fired) this.force = { dir: fired, n: 2, side: rnd() < 0.5 ? 1 : -1 };
    if (this.force) {
      const f = this.force, fx = Math.sin(me.yaw), fz = Math.cos(me.yaw);
      if (f.dir === 'n') { o.mx = 0; o.mz = 0; }
      else if (f.dir === 'f') { o.mx = fx; o.mz = fz; }
      else if (f.dir === 'b') { o.mx = -fx; o.mz = -fz; }
      else { o.mx = fz * f.side; o.mz = -fx * f.side; }
      if (--f.n <= 0) this.force = null;
    }
    return o;
  }
  once(key) { if (this.seen[key]) return false; this.seen[key] = true; return true; }
  mash(o, rate, btn) {
    if (rate <= 0) return;
    this.mashAcc += G.DT * rate * (0.8 + rnd() * 0.4);
    if (this.mashAcc >= 1) { this.mashAcc -= 1; o.p[btn] = true; }
  }

  neutral(m, me, op, o, think) {
    const L = this.L;
    const dx = op.x - me.x, dz = op.z - me.z, d = Math.hypot(dx, dz) || 1;
    const ux = dx / d, uz = dz / d;
    // el rival intenta agarrar: a veces se le cortan las manos
    if (op.st === 'reach' && this.once('rc' + op.stId) && me.st === 'stance' && rnd() < L.sprawl * 0.55) this.press('def', L.react * 0.5 * (0.6 + rnd() * 0.6));
    if (me.st !== 'stance') { o.mx = o.mz = 0; return; }
    if (think) {
      if (rnd() < 0.25) this.circ = -this.circ;
      this.wantDist = L.keep * (0.85 + rnd() * 0.3) - (rnd() < L.aggr ? 0.35 : 0);
    }
    let mx = 0, mz = 0;
    const err = d - this.wantDist;
    mx += ux * Math.max(-1, Math.min(1, err * 2.2)); mz += uz * Math.max(-1, Math.min(1, err * 2.2));
    mx += -uz * this.circ * 0.5; mz += ux * this.circ * 0.5;
    // lejos de los bordes del área cuadrada
    const lim = G.OUT - 0.9;
    if (Math.abs(me.x) > lim) mx -= Math.sign(me.x) * (Math.abs(me.x) - lim) * 2;
    if (Math.abs(me.z) > lim) mz -= Math.sign(me.z) * (Math.abs(me.z) - lim) * 2;
    const len = Math.hypot(mx, mz);
    if (len > 1) { mx /= len; mz /= len; }
    o.mx = mx * (L.aggr > 0 ? 0.85 : 0.35); o.mz = mz * (L.aggr > 0 ? 0.85 : 0.35);
    if (!think || L.aggr <= 0 || me.stam < 15) return;
    if (d < 1.3 && rnd() < L.tie * 2.2) this.press('grab', 0);
    else if (d < 1.8 && rnd() < L.aggr * 0.7) { this.wantDist = 0.9; }
    else if (rnd() < L.feint) this.press('a3', 0);
  }

  clinch(m, me, op, o, think, it) {
    const L = this.L;
    const s = it.setup;
    if (s && s.by === op.idx && this.once('set' + s.id)) {
      const def = G.MOVES[s.kind];
      const r = rnd();
      if (def.back && r < L.counter * 2) this.press('a3', 0.08 + L.react * 0.5 * rnd());
      else if (def.cat === 'ashi' && r < L.counter * 1.2) this.press('a3', 0.06 + L.react * 0.4 * rnd());
      else if (rnd() < Math.min(0.75, L.block * 1.5)) this.press('def', Math.min(0.25, L.react * 0.75) * (0.6 + rnd() * 0.6));
    }
    // empujar hacia el borde si el rival está cerca; si no, mover al rival para desequilibrarlo
    const lim = G.OUT;
    const r = G.outR(op.x, op.z), rm = G.outR(me.x, me.z);
    if (think) {
      if (rm > lim - 0.6) { this.push.x = -Math.sign(me.x) * (Math.abs(me.x) > lim - 0.6 ? 1 : 0); this.push.z = -Math.sign(me.z) * (Math.abs(me.z) > lim - 0.6 ? 1 : 0); }
      else if (r > lim - 1.1 && L.aggr > 0) { this.push.x = (op.x - me.x); this.push.z = (op.z - me.z); }
      else { const a = rnd() * 6.283; const k = rnd() < 0.5 ? 0 : 0.7; this.push.x = Math.cos(a) * k; this.push.z = Math.sin(a) * k; }
    }
    o.mx = this.push.x; o.mz = this.push.z;
    if (!think || s || L.aggr <= 0) return;
    const g = it.grip[me.idx];
    const roll = rnd();
    if (roll < L.throwP * 0.7) {
      if (g >= 3 && rnd() < 0.6) this.press('a3');
      else if (g >= 2 && rnd() < 0.65) this.press('a2', 0, rnd() < 0.55 ? this.fav.a2 : ['n', 's', 'b'][Math.floor(rnd() * 3)]);
      else if (rnd() < 0.5) this.press('a1', 0, rnd() < 0.55 ? this.fav.a1 : ['n', 's', 'f'][Math.floor(rnd() * 3)]);
      else if (g < 3) this.press('a3', 0, 'n');
      else this.press('grab');
    } else if (roll < L.throwP * 0.7 + L.pummel) this.press('grab');
  }

  ground(m, me, op, o, think, it) {
    const L = this.L, s = it.setup, lat = G.latAxis(it.frame);
    if (it.bot === me) {
      if (s && this.once('gs' + s.id)) {
        const r = rnd();
        this.baseDir = r < L.block ? s.side : r < L.block + 0.25 ? -s.side : 0;
        this.baseAt = m.time + L.react * (0.8 + rnd() * 0.8);
      }
      if (s && this.baseDir && m.time >= this.baseAt) { o.mx = lat.x * this.baseDir; o.mz = lat.z * this.baseDir; }
      if (think) this.burst = rnd() < 0.5;
      if (this.burst && !s) this.mash(o, L.mash * 0.8, 'def');
      if (think && rnd() < L.groundAtk * 0.12) this.press('a1');
    } else {
      if (think) this.topSide = rnd() < 0.5 ? 1 : -1;
      o.mx = lat.x * (this.topSide || 1) * 0.6; o.mz = lat.z * (this.topSide || 1) * 0.6;
      if (think && !s && L.groundAtk > 0) {
        const roll = rnd();
        if (roll < L.groundAtk) {
          const r2 = rnd();
          this.press(r2 < 0.5 ? 'a1' : r2 < 0.78 ? 'a2' : 'a3');
        } else if (it.t > 5 && rnd() < 0.08) this.press('grab');
      }
    }
  }
  pin(m, me, o, think, it) {
    const L = this.L;
    if (it.bot === me) { this.mash(o, L.mash * 1.2, 'def'); return; }
    this.mash(o, L.mash * 0.8, 'a1');
    // si se le escapa, prueba el juji-gatame
    if (think && it.esc > 0.55 && rnd() < L.groundAtk * 0.6) this.press('a3');
  }
}
G.AICtrl = AICtrl;
})();

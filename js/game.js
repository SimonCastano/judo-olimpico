/* Lógica del combate de judo: estados de los judokas, interacciones a dos cuerpos y reglamento */
(function () {
'use strict';
const G = window.G;
const T = THREE;
const D2R = Math.PI / 180;
const DT = (G.DT = 1 / 60);
const OUT = (G.OUT = 4.0);           // área de competición de 8 x 8 m
const R_MAT = (G.R_MAT = OUT);
const outR = (G.outR = (x, z) => Math.max(Math.abs(x), Math.abs(z)));
let UID = 1;
const AU = () => G.audio;
const rnd = Math.random;

const _q = new T.Quaternion();
function rootQuat(r, frameYaw, out) {
  out = out || new T.Quaternion();
  out.setFromAxisAngle(G.VY, frameYaw + r[0] * D2R);
  _q.setFromAxisAngle(G.VX, r[1] * D2R); out.multiply(_q);
  _q.setFromAxisAngle(G.VZ, r[2] * D2R); out.multiply(_q);
  _q.setFromAxisAngle(G.VY, (r[3] || 0) * D2R); out.multiply(_q);
  return out;
}
function toWorld(fr, lx, ly, lz, out) {
  const c = Math.cos(fr.yaw), s = Math.sin(fr.yaw);
  return out.set(fr.x + lx * c + lz * s, ly, fr.z - lx * s + lz * c);
}
function wrap(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }
function turn(a, b, step) { const d = wrap(b - a); return Math.abs(d) <= step ? b : a + Math.sign(d) * step; }
function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
// Eje lateral (+x local) de un marco en el mundo
function latAxis(fr) { return { x: Math.cos(fr.yaw), z: -Math.sin(fr.yaw) }; }
G.rootQuat = rootQuat; G.toWorld = toWorld; G.latAxis = latAxis;

/* ---------------- Luchador ---------------- */
class Fighter {
  constructor(idx, info, ctrl) {
    this.idx = idx; this.info = info; this.ctrl = ctrl;
    this.rig = new G.Rig(info.look);
    G.scene.add(this.rig.root);
    this.cur = G.clonePose(G.poseRes('idle'));
    this.tRes = this.cur;
    this.rootPos = new T.Vector3(); this.rootQuat = new T.Quaternion();
    this.tPos = new T.Vector3(); this.tQuat = new T.Quaternion();
    this.kPose = 10; this.kRoot = 12;
    this.voice = info.voice || (idx ? 0.88 : 1.08);
    this.stam = 100; this.passive = 0; this.stId = 0; this.jolt = 0;
    this.reset(0, 0, 0);
  }
  reset(x, z, yaw) {
    this.x = x; this.z = z; this.yaw = yaw; this.vx = 0; this.vz = 0;
    this.setState('stance'); this.kind = null; this.cd = 0; this.cdSwitch = 0;
    this.gait = { ph: 0, amp: 0, lx: 0, lz: 0 }; this.sprawlAt = -99; this.stepAcc = 0;
  }
  setState(s) { this.st = s; this.stT = 0; this.stId = UID++; }
  activity(k) { this.passive = Math.max(0, this.passive - 9 * (k == null ? 1 : k)); }
  bump(k) { this.jolt = Math.max(this.jolt, k == null ? 1 : k); } // sacudida visible al pulsar
  canTie() { return this.st === 'stance' || this.st === 'feint' || this.st === 'reach' || this.st === 'stagger'; }
  guarding() { return this.st === 'guard' && this.stT < 0.5; }
  snap() {
    this.rootPos.copy(this.tPos); this.rootQuat.copy(this.tQuat);
    G.blendPose(this.tRes, this.tRes, 0, this.cur);
  }
  render(dt) {
    const a = 1 - Math.exp(-this.kPose * dt);
    G.blendPose(this.cur, this.tRes, a, this.cur);
    const b = 1 - Math.exp(-this.kRoot * dt);
    this.rootPos.lerp(this.tPos, b);
    this.rootQuat.slerp(this.tQuat, b);
    this.rig.root.position.copy(this.rootPos);
    this.rig.root.quaternion.copy(this.rootQuat);
    this.rig.apply(this.cur);
  }
  // Aplica una configuración [x,y,z,yaw,pitch,roll,twist,pose] de un marco local
  cfg(arr, fr, k, res) {
    toWorld(fr, arr[0], arr[1], arr[2], this.tPos);
    rootQuat([arr[3], arr[4], arr[5], arr[6]], fr.yaw, this.tQuat);
    this.tRes = res || G.poseRes(arr[7]);
    this.kRoot = k || 12; this.kPose = k || 12;
    this.x = this.tPos.x; this.z = this.tPos.z; this.yaw = fr.yaw + arr[3] * D2R;
  }
  dispose() { G.scene.remove(this.rig.root); }
}

/* ---------------- Árbitro ---------------- */
class Referee {
  constructor() {
    this.rig = new G.Rig({ ref: true, cuffs: false, shirt: 0x1d2333, pantsC: 0x161a24, skin: 0xd9a27a, hair: 0x2b2b2b });
    G.scene.add(this.rig.root);
    this.x = 0; this.z = 2.4; this.yaw = Math.PI; this.cur = G.clonePose(G.poseRes('refStand'));
    this.gait = 0; this.sig = null; this.sigT = 0;
    this.pos = new T.Vector3(0, 0.97, 2.4);
  }
  // gestos: ippon (brazo arriba), waza (brazo al lado), osae (señala la inmovilización), matte, shido
  signal(idx, kind) { this.sig = kind || 'waza'; this.sigIdx = idx; this.sigT = 1.6; }
  update(dt, m) {
    const a = m.f[0], b = m.f[1];
    const cx = (a.x + b.x) / 2, cz = (a.z + b.z) / 2;
    const ca = G.camAxes();
    let tx = cx + ca.fx * 2.3 + ca.rx * 0.6, tz = cz + ca.fz * 2.3 + ca.rz * 0.6;
    const r = Math.hypot(tx, tz);
    if (r > 5.3) { tx *= 5.3 / r; tz *= 5.3 / r; }
    const osae = m.inter && m.inter.type === 'pin' && m.phase === 'live';
    if (osae || (m.inter && m.inter.type === 'sub')) { tx = cx + ca.fx * 1.5 + ca.rx * 0.9; tz = cz + ca.fz * 1.5 + ca.rz * 0.9; }
    const dx = tx - this.x, dz = tz - this.z, d = Math.hypot(dx, dz);
    const sp = Math.min(d * 2.2, 2.2);
    if (d > 0.05) { this.x += dx / d * sp * dt; this.z += dz / d * sp * dt; }
    this.yaw = turn(this.yaw, Math.atan2(cx - this.x, cz - this.z), dt * 5);
    this.gait += dt * sp * 6;
    this.sigT -= dt;
    let pose;
    if (this.sigT > 0 && this.sig) pose = G.poseRes({ ippon: 'refIppon', waza: 'refWaza', osae: 'refOsae', matte: 'refMatte', shido: 'refShido' }[this.sig] || 'refWaza');
    else if (osae) pose = G.poseRes('refOsae');
    else if (m.inter && m.inter.type === 'clinch' && m.inter.t > 12) pose = G.poseRes('refBreak');
    else {
      const amp = Math.min(1, sp / 1.2), s = Math.sin(this.gait);
      const P = Object.assign({}, G.P.refStand);
      const lift = v => Math.max(0, v) * 0.08 * amp;
      P.lf = [0.13, -0.97 + G.DIM.ankle + lift(Math.cos(this.gait)), 0.02 + s * 0.18 * amp];
      P.rf = [-0.13, -0.97 + G.DIM.ankle + lift(-Math.cos(this.gait)), -0.02 - s * 0.18 * amp];
      P.lu = [-s * 18 * amp, 0, 9]; P.ru = [s * 18 * amp, 0, -9];
      pose = G.evalPose(P);
    }
    G.blendPose(this.cur, pose, 1 - Math.exp(-dt * 8), this.cur);
    this.pos.lerp(new T.Vector3(this.x, this.cur.h, this.z), 1 - Math.exp(-dt * 10));
    this.rig.root.position.copy(this.pos);
    this.rig.root.quaternion.setFromAxisAngle(G.VY, this.yaw);
    this.rig.apply(this.cur);
  }
  dispose() { G.scene.remove(this.rig.root); }
}

/* ---------------- Combate ---------------- */
// Técnicas que se lanzan desde el agarre, con el agarre mínimo y el tiempo de entrada
const THROWS = {
  oSotoGari: { need: 1, dur: 0.26, p: 0.56, pose: 'osotoStep' },
  oUchiGari: { need: 1, dur: 0.24, p: 0.6, pose: 'ouchiHook' },
  deAshiBarai: { need: 1, dur: 0.2, p: 0.46, pose: 'sweepL' },
  seoiNage: { need: 1, dur: 0.36, p: 0.55, pose: 'turnIn' },
  oGoshi: { need: 2, dur: 0.42, p: 0.62, pose: 'hipIn' },
  haraiGoshi: { need: 2, dur: 0.42, p: 0.58, pose: 'hipIn' },
  uchiMata: { need: 2, dur: 0.38, p: 0.6, pose: 'hipIn' },
  uraNage: { need: 3, dur: 0.3, p: 0.66, pose: 'suplexDip' }
};
G.THROWS = THROWS;
const GAESHI = { oSotoGari: 'O-soto-gaeshi', oUchiGari: 'O-uchi-gaeshi', deAshiBarai: 'Tsubame-gaeshi' };
G.GRIP_NAMES = ['', 'Manga-solapa', 'Solapa alta', 'Cinturón'];
// Dirección de la entrada relativa a quien ataca: n (neutra), f (hacia el rival), b (tirando), s (lado)
function dirOf(c, yaw) {
  const fw = c.mx * Math.sin(yaw) + c.mz * Math.cos(yaw), lat = c.mx * Math.cos(yaw) - c.mz * Math.sin(yaw);
  if (Math.abs(lat) > 0.55 && Math.abs(lat) >= Math.abs(fw)) return 's';
  if (fw > 0.55) return 'f';
  if (fw < -0.55) return 'b';
  return 'n';
}
G.dirOf = dirOf;
// Qué técnica sale con cada botón en el agarre
G.throwFor = function (btn, dir, grip) {
  if (btn === 'a1') return dir === 's' ? 'deAshiBarai' : dir === 'f' ? 'oUchiGari' : 'oSotoGari';
  if (btn === 'a2') return dir === 's' ? 'haraiGoshi' : dir === 'b' ? 'uchiMata' : 'oGoshi';
  if (btn === 'a3') return grip >= 3 ? 'uraNage' : 'seoiNage';
  return null;
};
const smooth = (a, b, x) => { const t = clamp((x - a) / Math.max(1e-4, b - a), 0, 1); return t * t * (3 - 2 * t); };

class Match {
  /* opts: { mode: 'solo'|'duo'|'train'|'tutor'|'demo', p: [info, info], ctrl: [c0, c1], period: s, onEnd, onEvent } */
  constructor(opts) {
    this.opts = opts;
    this.mode = opts.mode;
    this.demo = opts.mode === 'demo';
    this.tutor = opts.mode === 'tutor';
    this.train = opts.mode === 'train' || this.tutor;
    this.f = [new Fighter(0, opts.p[0], opts.ctrl[0]), new Fighter(1, opts.p[1], opts.ctrl[1])];
    this.ref = new Referee();
    this.wz = [0, 0]; this.shidos = [0, 0]; this.ipponBy = -1; this.golden = false;
    this.periodLen = opts.period || 240; this.clock = this.train ? Infinity : this.periodLen;
    this.time = 0; this.inter = null; this.phase = 'intro'; this.phaseT = 0;
    this.stats = [{ att: 0, thr: 0, ippon: 0, osae: 0, sub: 0 }, { att: 0, thr: 0, ippon: 0, osae: 0, sub: 0 }];
    this.resetCenter();
    for (const f of this.f) { f.tRes = G.poseRes('idle'); f.tPos.y = f.tRes.h; f.snap(); }
    if (!this.demo && !this.tutor) G.ui && G.ui.msg(this.train ? 'Randori' : 'Rei', this.f[0].info.name + '  vs  ' + this.f[1].info.name, 'gold');
  }
  get score() { return [0, 1].map(i => (this.ipponBy === i ? 10 : this.wz[i])); }
  dispose() { for (const f of this.f) f.dispose(); this.ref.dispose(); }
  sfx(name, ...a) { if (!this.demo && AU()[name]) AU()[name](...a); }
  say(txt, yomi) { if (!this.demo && AU().say) AU().say(txt, yomi); }
  ui(fn, ...a) { if (!this.demo && G.ui && G.ui[fn]) G.ui[fn](...a); }
  other(f) { return this.f[1 - f.idx]; }
  emit(name, f, extra) { if (this.opts.onEvent) this.opts.onEvent(name, f, extra, this); }

  resetCenter() {
    const [a, b] = this.f;
    a.reset(-0.9, 0, Math.PI / 2);
    b.reset(0.9, 0, -Math.PI / 2);
    this.inter = null;
    for (const f of this.f) { f.passive = Math.max(0, f.passive - 4); }
  }

  /* ---------------- Bucle ---------------- */
  update(dt, firstTick) {
    this.time += dt; this.phaseT += dt;
    const inp = [this.f[0].ctrl.read(this, 0, firstTick), this.f[1].ctrl.read(this, 1, firstTick)];
    switch (this.phase) {
      case 'intro':
        if (this.phaseT > (this.demo ? 0.5 : 2.2)) this.setPhase('ready');
        break;
      case 'ready':
        if (this.phaseT > (this.demo ? 0.3 : 0.9)) {
          this.setPhase('live');
          this.ui('msg', '¡Hajime!', this.golden ? 'Golden Score' : '', 'gold');
          this.say('Hajime', 'はじめ');
        }
        break;
      case 'live':
        if (!this.inter) this.updateFree(dt, inp);
        else this.updateInter(dt, inp);
        if (this.phase !== 'live') break;
        this.updateClock(dt);
        this.updatePassivity(dt);
        break;
      case 'stop':
        for (const f of this.f) { f.vx *= 0.9; f.vz *= 0.9; f.x += f.vx * dt; f.z += f.vz * dt; f.yaw = turn(f.yaw, Math.atan2(this.other(f).x - f.x, this.other(f).z - f.z), dt * 4); }
        if (this.phaseT > this.stopDur) { this.resetCenter(); this.setPhase('ready'); }
        break;
      case 'over':
        if (this.inter && this.inter.type === 'move') this.updateMove(dt);
        if (this.phaseT > 1.4 && !this.celebrated) {
          this.celebrated = true;
          if (this.inter) this.toNeutral(true);
          this.inter = null;
        }
        if (this.phaseT > (this.demo ? 3 : 3.4) && !this.reported) {
          this.reported = true;
          if (this.opts.onEnd) this.opts.onEnd(this);
        }
        break;
    }
    for (const f of this.f) f.stam = clamp(f.stam, 0, 100);
    this.updateVisuals(dt);
  }
  setPhase(p) { this.phase = p; this.phaseT = 0; }
  // Matte: se separan y vuelven a su sitio
  stopReset(delay, quiet) {
    if (this.phase === 'over') return;
    this.inter = null; G.slowTarget = 1;
    for (const f of this.f) { if (f.st !== 'stance') f.setState('stance'); f.kRoot = Math.min(f.kRoot, 7); }
    this.stopDur = delay || 1.5; this.setPhase('stop');
    if (!quiet) { this.ref.signal(-1, 'matte'); this.say('Matte', 'まて'); }
  }
  matte(text) { this.ui('toast', text ? text + ' · Matte' : 'Matte'); this.sfx('whistle'); this.stopReset(1.3); }

  updateClock(dt) {
    if (this.train) return;
    if (this.golden) { this.clock += dt; return; }
    this.clock -= dt;
    if (this.clock <= 0) {
      this.clock = 0;
      // la inmovilización, la luxación o la técnica en curso terminan antes de cerrar el combate
      if (this.inter && ['move', 'pin', 'sub'].includes(this.inter.type)) return;
      this.sfx('buzzer');
      if (this.wz[0] !== this.wz[1]) { this.endMatch(this.wz[0] > this.wz[1] ? 0 : 1, 'points'); return; }
      this.golden = true; this.clock = 0;
      this.ui('msg', 'Golden Score', 'La primera puntuación gana', 'gold');
      this.say('Golden score');
      this.stopReset(2.2, true);
    }
  }
  // Pasividad: no atacar, huir o negarse al agarre llena el medidor. Al llenarse: shido.
  updatePassivity(dt) {
    if (this.train || this.demo) return;
    const it = this.inter;
    if (it && it.type !== 'clinch') return;
    for (const f of this.f) {
      const o = this.other(f);
      let k = 0.38;                                   // sin atacar
      if (!it) {
        const dx = o.x - f.x, dz = o.z - f.z, d = Math.hypot(dx, dz) || 1;
        const radial = (f.vx * dx + f.vz * dz) / d;
        const edge = outR(f.x, f.z) > OUT - 1.1;
        if (radial < -0.3) k = edge ? 4.2 : 3.0;     // huyendo
        else if (radial > 0.35) k = -0.6;            // presionando
      } else if (it.setup && it.setup.by === f.idx) k = -1;
      else if (it.grip[f.idx] < it.grip[o.idx]) k = 0.7; // agarre peor y sin atacar
      f.passive = Math.max(0, f.passive + dt * k);
      if (f.passive > 22) {
        f.passive = 0;
        this.giveShido(f.idx, 'pasividad');
        return;
      }
    }
  }

  /* ---------------- De pie, sin agarre ---------------- */
  updateFree(dt, inp) {
    for (let i = 0; i < 2; i++) {
      const f = this.f[i], o = this.f[1 - i], c = inp[i];
      f.stT += dt; f.cd -= dt; f.cdSwitch -= dt;
      const dx = o.x - f.x, dz = o.z - f.z, d = Math.hypot(dx, dz) || 1e-3;
      const face = Math.atan2(dx, dz);
      const stamK = 0.6 + 0.4 * f.stam / 100;
      const damp = k => { f.vx *= Math.pow(k, dt * 60); f.vz *= Math.pow(k, dt * 60); };
      switch (f.st) {
        case 'stance': {
          const sp = 1.6 * stamK;
          const a = Math.min(1, dt * 10);
          f.vx += (c.mx * sp - f.vx) * a; f.vz += (c.mz * sp - f.vz) * a;
          f.yaw = turn(f.yaw, face, dt * 9);
          f.stam += dt * 7;
          if (f.cd > 0) break;
          if (c.p.grab || c.p.a1 || c.p.a2) { f.setState('reach'); f.cd = 0.3; }
          else if (c.p.def) { f.setState('guard'); f.stam -= 2; f.passive += 1.2; }
          else if (c.p.a3) { f.setState('feint'); f.stam -= 2; f.activity(0.3); }
          break;
        }
        case 'guard': damp(0.85); f.yaw = turn(f.yaw, face, dt * 8); if (f.stT > 0.5) { f.setState('stance'); f.cd = 0.1; } break;
        case 'feint': damp(0.85); f.yaw = turn(f.yaw, face, dt * 9); if (f.stT > 0.32) f.setState('stance'); break;
        case 'reach':
          damp(0.85);
          // las manos tardan un instante en llegar al judogi: hay tiempo para cortar
          if (f.stT >= 0.1 && f.stT < 0.32 && d < 1.45) {
            if (o.guarding()) {
              f.setState('stagger'); f.cd = 0.4; o.activity(0.2); f.passive = Math.max(0, f.passive - 2);
              this.sfx('grip'); this.ui('toast', 'Corta el agarre'); this.emit('cut', o);
              break;
            }
            if (o.canTie()) { this.startClinch(f, o); return; }
          }
          if (f.stT > 0.4) f.setState('stance');
          break;
        case 'stagger': damp(0.9); if (f.stT > 0.5) f.setState('stance'); break;
        default: f.setState('stance');
      }
      f.x += f.vx * dt; f.z += f.vz * dt;
    }
    // colisión de cuerpos
    const [a, b] = this.f;
    const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1e-3;
    const minD = 0.8;
    if (d < minD) {
      const push = (minD - d) / 2;
      a.x -= dx / d * push; a.z -= dz / d * push; b.x += dx / d * push; b.z += dz / d * push;
    }
    for (const f of this.f) {
      if (outR(f.x, f.z) > OUT) { this.stepOut(f); return; }
    }
  }

  /* ---------------- Interacciones ---------------- */
  updateInter(dt, inp) {
    const t = this.inter.type;
    if (t === 'move') this.updateMove(dt);
    else if (t === 'clinch') this.updateClinch(dt, inp);
    else if (t === 'ground') this.updateGround(dt, inp);
    else if (t === 'pin') this.updatePin(dt, inp);
    else if (t === 'sub') this.updateSub(dt, inp);
  }

  // Técnicas con fotogramas clave
  startMove(key, A, D, frame, opt) {
    opt = opt || {};
    const def = G.MOVES[key];
    const it = this.inter = { type: 'move', id: UID++, def, key, A, D, frame: { x: frame.x, z: frame.z, yaw: frame.yaw }, t: 0, fired: 0, smp: null, awarded: false,
      label: opt.label || def.label, q: null, slamT: 1 };
    if (def.throw) {
      // calidad de la proyección: ippon o waza-ari
      let pI = def.ippon - 0.06 + (opt.edge || 0) * 0.1 + 0.2 * (1 - D.stam / 100) - 0.1 * (1 - A.stam / 100);
      if (opt.counter) pI += 0.06;
      if (opt.kuzushi) pI += 0.1;
      it.q = rnd() < clamp(pI, 0.08, 0.92) ? 'ippon' : 'waza';
      const sk = def.kf.find(k => k.ev && /^slam/.test(k.ev));
      it.slamT = sk ? sk.t : 0.8;
    }
    A.setState('move'); D.setState('move');
    A.activity();
    this.emit('move', A, key);
    A.stam -= def.big ? 12 : 6;
    D.stam -= def.big ? 8 : 4;
  }
  updateMove(dt) {
    const it = this.inter, def = it.def;
    it.t += dt;
    const u = Math.min(1, it.t / def.dur);
    G.slowTarget = def.slow && u >= def.slow[0] && u <= def.slow[1] && !this.demo ? (it.q === 'ippon' ? 0.3 : 0.45) : 1;
    it.smp = G.sampleMove(def, u, it.smp);
    // waza-ari: el rival no cae de espaldas del todo, aterriza de lado
    if (it.q === 'waza') it.smp.d.r[3] += 68 * smooth(it.slamT - 0.2, it.slamT, u) * (1 - smooth(it.slamT + 0.06, 1, u));
    const k = it.t < 0.12 ? 10 : 18;
    for (const w of ['a', 'd']) {
      const f = w === 'a' ? it.A : it.D, s = it.smp[w];
      toWorld(it.frame, s.p.x, s.p.y, s.p.z, f.tPos);
      rootQuat(s.r, it.frame.yaw, f.tQuat);
      f.tRes = s.pose; f.kRoot = k; f.kPose = k + 4;
      f.x = f.tPos.x; f.z = f.tPos.z;
    }
    while (it.fired < def.kf.length && u >= def.kf[it.fired].t) {
      const ev = def.kf[it.fired].ev;
      it.fired++;
      if (ev) this.moveEvent(ev, it);
    }
    if (u >= 1) this.endMove();
  }
  moveEvent(ev, it) {
    const victim = it.def.scorer === 'd' ? it.A : it.D;
    switch (ev) {
      case 'grip': this.sfx('grip'); break;
      case 'gruntA': this.sfx('grunt', it.A.voice, 1); break;
      case 'gruntD': this.sfx('grunt', it.D.voice, 1); break;
      case 'whoosh': this.sfx('whoosh'); break;
      case 'thud': this.sfx('slam', 0.5); if (!this.demo) G.cam.shake = Math.max(G.cam.shake, 0.25); break;
      case 'slam': case 'slamBig': case 'slamHuge': {
        let p = ev === 'slam' ? 0.85 : ev === 'slamBig' ? 1.25 : 1.6;
        if (it.q === 'ippon') p *= 1.15;
        this.sfx('slam', p);
        if (!this.demo) { G.cam.shake = Math.max(G.cam.shake, p * 0.7); G.burst(victim.tPos.x, 0.05, victim.tPos.z, p); }
        this.sfx('grunt', victim.voice * 0.95, 0.7);
        if (!it.awarded) this.scoreMove(it);
        break;
      }
    }
  }
  scoreMove(it) {
    it.awarded = true;
    if (!it.def.throw) return;
    const st = this.stats[it.A.idx];
    st.thr++;
    if (it.q === 'ippon') { st.ippon++; this.win(it.A.idx, 'ippon', it.label); }
    else this.waza(it.A.idx, it.label);
  }
  endMove() {
    const it = this.inter, def = it.def, e = def.end;
    G.slowTarget = 1;
    if (!it.awarded) this.scoreMove(it);
    if (this.phase === 'over' || this.phase === 'stop') return;
    if (it.trainEnd) { this.toNeutral(true); this.stopReset(1.2, true); return; }
    const at = toWorld(it.frame, e.at[0], 0, e.at[1], new T.Vector3());
    const fr = { x: at.x, z: at.z, yaw: it.frame.yaw + e.yaw * D2R };
    const top = e.top === 'a' ? it.A : it.D, bot = top === it.A ? it.D : it.A;
    if (outR(fr.x, fr.z) > OUT + 1.3) { this.toNeutral(true); this.matte('Fuera del tatami'); return; }
    // tras un waza-ari, uke a menudo se gira boca abajo (tortuga) en vez de quedar inmovilizado
    if (e.type === 'pin' && def.throw && it.q === 'waza' && rnd() < 0.5) { this.ui('toast', 'Se gira boca abajo'); this.startGround(top, bot, fr); return; }
    if (e.type === 'pin') this.startPin(top, bot, fr, e.side || 1, def.hold);
    else if (e.type === 'sub') this.startSub(top, bot, e.sub, fr, e.side || 1);
    else this.startGround(top, bot, fr);
  }

  /* ---------------- Kumikata (agarre de pie) ---------------- */
  startClinch(a, b) {
    const it = this.inter = { type: 'clinch', id: UID++, a, b, c: { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }, ax: Math.atan2(b.x - a.x, b.z - a.z),
      grip: [1, 1], t: 0, setup: null, brk: [0, 0], pumAt: [-9, -9], blockAt: [-9, -9], cd: [0.3, 0.3], sp: 0 };
    a.setState('clinch'); b.setState('clinch');
    a.activity(0.5);
    this.emit('clinch', a);
    this.sfx('grip');
    return it;
  }
  updateClinch(dt, inp) {
    const it = this.inter, a = it.a, b = it.b;
    it.t += dt;
    const pw = f => 0.8 * (0.55 + 0.45 * f.stam / 100);
    const ia = inp[a.idx], ib = inp[b.idx];
    if (!it.setup) {
      const max = ia.mx * pw(a), maz = ia.mz * pw(a), mbx = ib.mx * pw(b), mbz = ib.mz * pw(b);
      const vx = (max + mbx) * 0.5, vz = (maz + mbz) * 0.5;
      it.c.x += vx * dt; it.c.z += vz * dt;
      it.sp += (Math.hypot(vx, vz) - it.sp) * Math.min(1, dt * 6); // velocidad del par (para el de-ashi)
      const pax = a.x + max * dt * 0.7, paz = a.z + maz * dt * 0.7, pbx = b.x + mbx * dt * 0.7, pbz = b.z + mbz * dt * 0.7;
      it.ax = Math.atan2(pbx - pax, pbz - paz);
    }
    const lock = it.grip[0] === 3 || it.grip[1] === 3;
    const half = (lock ? 0.55 : 0.64) / 2;
    a.x = it.c.x - Math.sin(it.ax) * half; a.z = it.c.z - Math.cos(it.ax) * half; a.yaw = it.ax;
    b.x = it.c.x + Math.sin(it.ax) * half; b.z = it.c.z + Math.cos(it.ax) * half; b.yaw = it.ax + Math.PI;
    for (const f of [a, b]) {
      const c = inp[f.idx], o = this.other(f), k = f.idx;
      it.cd[k] -= dt;
      f.stam += dt * 2;
      const away = -(c.mx * Math.sin(f.yaw) + c.mz * Math.cos(f.yaw));
      it.brk[k] = away > 0.6 ? it.brk[k] + dt : Math.max(0, it.brk[k] - dt * 2);
      if (it.brk[k] > 0.6 && !it.setup) { this.ui('toast', 'Rompe el agarre'); this.toNeutral(true); return; }
      const s = it.setup;
      // contraataque mientras el rival entra
      if (s && s.by === o.idx && c.p.a3 && s.t >= 0.05 && !s.ctr) {
        s.ctr = true; f.bump(1);
        const def = G.MOVES[s.kind];
        if (def.back) {
          if (f.stam >= 8 && rnd() < 0.8 * (0.75 + 0.25 * f.stam / 100)) {
            f.stam -= 8; this.stats[f.idx].att++;
            this.ui('toast', '¡Te dio la espalda!');
            this.startMove('uraNageCtr', f, o, { x: f.x, z: f.z, yaw: f.yaw }, { counter: true });
            return;
          }
          this.ui('toast', 'No alcanza la cintura');
        } else if (GAESHI[s.kind]) {
          if (f.stam >= 8 && rnd() < 0.55 * (0.75 + 0.25 * f.stam / 100)) {
            f.stam -= 8; this.stats[f.idx].att++;
            this.ui('toast', '¡Kaeshi-waza!');
            this.startMove(s.kind, f, o, { x: f.x, z: f.z, yaw: f.yaw }, { counter: true, label: GAESHI[s.kind] });
            return;
          }
          this.ui('toast', 'No entra la contra');
        }
      }
      if (c.p.def) {
        f.bump(0.5);
        it.blockAt[k] = this.time; f.stam -= 1.5;
        if (s && s.by === o.idx && s.t <= s.dur && s.blocked == null) s.blocked = s.t;
      }
      if (s || it.cd[k] > 0) continue;
      if (c.p.grab) this.pummel(f, o);
      else if (c.p.a1 || c.p.a2 || c.p.a3) {
        const btn = c.p.a1 ? 'a1' : c.p.a2 ? 'a2' : 'a3';
        this.tryThrow(f, o, G.throwFor(btn, dirOf(c, f.yaw), it.grip[f.idx]));
      }
    }
    if (it.setup) {
      const s = it.setup; s.t += dt;
      const A = this.f[s.by], D = this.other(A);
      if (s.t >= s.dur) {
        if (s.blocked != null) {
          if (rnd() < 0.3 + 0.5 * (s.dur - s.blocked) / s.dur) {
            this.ui('toast', '¡Bloqueado! Cae a cuatro apoyos');
            this.emit('block', D);
            this.startMove('throwCounter', A, D, { x: A.x, z: A.z, yaw: A.yaw });
          } else {
            this.ui('toast', '¡Bloqueado!');
            this.emit('block', D);
            this.sfx('grip');
            this.toNeutral(true); A.setState('stagger');
          }
          return;
        }
        const th = THROWS[s.kind];
        let p = th.p * (0.7 + 0.3 * A.stam / 100) * (1.1 - 0.2 * D.stam / 100);
        if (it.grip[D.idx] > it.grip[A.idx]) p *= 0.7;
        const kuzushi = s.kind === 'deAshiBarai' ? it.sp > 0.25 : D.st === 'stagger' || it.sp > 0.45;
        if (s.kind === 'deAshiBarai') p *= kuzushi ? 1.2 : 0.75;
        if (rnd() < p) {
          this.startMove(s.kind, A, D, { x: A.x, z: A.z, yaw: A.yaw }, { edge: it.grip[A.idx] - it.grip[D.idx], kuzushi });
          return;
        }
        // falla la entrada: de cadera o de seoi a veces se cae de rodillas (newaza)
        if ((th.pose === 'hipIn' || th.pose === 'turnIn') && rnd() < 0.3) {
          this.ui('toast', 'Cae de rodillas: ¡newaza!');
          this.sfx('slam', 0.4);
          this.startGround(D, A, { x: A.x, z: A.z, yaw: A.yaw });
          return;
        }
        this.ui('toast', 'Lo resiste');
        A.stam -= 4; it.setup = null; it.cd[A.idx] = 0.6; it.grip[A.idx] = Math.max(1, it.grip[A.idx] - 1);
        this.sfx('grunt', D.voice, 0.6);
      }
    }
    if (it.t > 14 && !it.setup) { this.matte('Agarre sin atacar'); return; }
    for (const f of [a, b]) if (outR(f.x, f.z) > OUT) { this.stepOut(f); return; }
  }
  pummel(f, o) {
    const it = this.inter, k = f.idx;
    it.cd[k] = 0.4; f.stam -= 3; f.activity(0.4);
    f.bump(1); o.bump(0.45);
    this.sfx('grip');
    if (this.time - it.pumAt[o.idx] < 0.3) { it.grip[k] = 1; it.grip[o.idx] = 1; }
    else {
      let g = it.grip[k] + 1;
      if (g === 3 && it.grip[o.idx] >= 2) { g = 2; it.grip[o.idx] = 1; }
      else it.grip[o.idx] = Math.max(1, it.grip[o.idx] - 1);
      it.grip[k] = Math.min(3, g);
    }
    it.pumAt[k] = this.time;
    this.emit('grip', f, it.grip[k]);
  }
  tryThrow(f, o, kind) {
    const it = this.inter, th = THROWS[kind];
    if (it.grip[f.idx] < th.need) {
      if (f.ctrl.human) this.ui('toast', th.need === 2 ? 'Necesitas solapa alta: mejora el agarre' : 'Necesitas agarre de cinturón');
      f.bump(0.5); it.cd[f.idx] = 0.25; return;
    }
    if (f.stam < 10) { if (f.ctrl.human) this.ui('toast', 'Sin energía'); it.cd[f.idx] = 0.4; return; }
    f.stam -= 10; f.activity(); this.stats[f.idx].att++;
    it.setup = { id: UID++, by: f.idx, kind, t: 0, dur: th.dur, blocked: (this.time - it.blockAt[o.idx] < 0.14) ? 0 : null };
    this.sfx('grunt', f.voice, 0.5);
    this.emit('setup', f, kind);
  }

  /* ---------------- Newaza: rival en tortuga ---------------- */
  startGround(top, bot, frame) {
    this.inter = { type: 'ground', id: UID++, top, bot, frame, t: 0, esc: 0, setup: null, cd: 0.45, lastDef: -9 };
    top.setState('top'); bot.setState('bottom');
    this.emit('ground', top);
  }
  updateGround(dt, inp) {
    const it = this.inter, top = it.top, bot = it.bot;
    it.t += dt; it.cd -= dt; bot.cdSwitch -= dt;
    const ct = inp[top.idx], cb = inp[bot.idx];
    const lat = latAxis(it.frame);
    top.stam += dt * 1.5; bot.stam -= dt * 0.6;
    const s = it.setup;
    if (cb.p.def) {
      bot.bump(1);
      if (!s) { it.esc += 0.075 * (0.6 + 0.4 * bot.stam / 100); bot.stam -= 0.5; }
      it.lastDef = this.time;
    }
    it.esc = Math.max(0, it.esc - dt * 0.12);
    if (it.esc >= 1) { this.emit('escape', bot); this.matte('Se levanta'); return; }
    if (!s && cb.p.a1 && bot.cdSwitch <= 0 && it.t > 0.4) {
      bot.cdSwitch = 1.6; bot.stam -= 6; bot.bump(1);
      if (rnd() < 0.2 * (1.3 - 0.6 * top.stam / 100)) { this.emit('reversal', bot); this.startMove('switchRev', bot, top, it.frame); return; }
      this.ui('toast', 'Reversión fallida');
    }
    if (!s && it.cd <= 0) {
      if (ct.p.a1 && top.stam >= 8) {
        // vuelta hacia el lado elegido: el de abajo se defiende haciendo base hacia ese lado
        const d = ct.mx * lat.x + ct.mz * lat.z;
        it.setup = { id: UID++, kind: 'turn', t: 0, base: 0, side: d > 0.3 ? 1 : d < -0.3 ? -1 : (rnd() < 0.5 ? 1 : -1) };
        top.stam -= 6; top.activity(); top.bump(0.8); this.stats[top.idx].att++;
      } else if (ct.p.a2 && top.stam >= 8) {
        top.stam -= 8; top.activity(); top.bump(1); this.stats[top.idx].att++;
        if (rnd() < 0.72 * (0.7 + 0.3 * top.stam / 100) * (1.15 - 0.3 * bot.stam / 100)) { this.startSub(top, bot, 'shime', it.frame, 1); return; }
        this.ui('toast', 'Protege el cuello'); this.emit('defend', bot); it.cd = 0.7; it.esc += 0.08;
      } else if (ct.p.a3 && top.stam >= 10) {
        top.stam -= 10; top.activity(); top.bump(1); this.stats[top.idx].att++;
        if (rnd() < 0.6 * (0.7 + 0.3 * top.stam / 100) * (1.15 - 0.3 * bot.stam / 100)) { this.startMove('jujiRoll', top, bot, it.frame); return; }
        this.ui('toast', 'Esconde el brazo'); this.emit('defend', bot); it.cd = 0.8; it.esc += 0.1;
      } else if (ct.p.grab && it.t > 0.4) { this.matte('Suelta'); return; }
    }
    if (it.setup) {
      const s = it.setup; s.t += dt;
      const dd = (cb.mx * lat.x + cb.mz * lat.z) * s.side;
      if (dd > 0.5) { s.base += dt; if (s.t < 0.5) bot.bump(0.4); } else if (dd < -0.5) s.base -= dt * 0.6;
      if (s.t >= 0.5) {
        let go;
        if (s.base >= 0.1) { go = false; this.ui('toast', '¡Hace base!'); this.emit('base', bot); }
        else { go = rnd() < (s.base < -0.05 ? 1 : 0.8 * (0.7 + 0.3 * top.stam / 100)); if (!go) this.ui('toast', 'Resiste'); }
        if (go) { this.startMove(s.side > 0 ? 'turnR' : 'turnL', top, bot, it.frame); return; }
        this.sfx('grip'); it.cd = 0.7; it.esc += 0.12; it.setup = null; bot.bump(1);
      }
    }
    if (it.t > (this.tutor ? 30 : 7) && !it.setup) { this.matte('Sin progreso'); return; }
    // visual
    const S = G.STD.ground;
    const br = Math.sin(this.time * 2.2) * 0.008;
    let topRes = G.poseRes('topRide');
    const a = S.a.slice(), d = S.d.slice();
    if (it.setup) {
      const k = Math.min(1, it.setup.t / 0.25), sd = it.setup.side;
      topRes = G.blendPose(topRes, G.poseRes('nelson'), k);
      a[0] += sd * 0.1 * k; d[5] += sd * -14 * Math.min(1, it.setup.t / 0.4);
      const b = clamp(it.setup.base / 0.1, 0, 1);
      d[0] += sd * 0.08 * b; d[5] += sd * 18 * b; d[1] -= 0.03 * b;
    }
    top.cfg(a, it.frame, 10, topRes);
    bot.cfg(d, it.frame, 10);
    top.tPos.y += br - 0.025 * top.jolt; bot.tPos.y -= br - 0.045 * bot.jolt;
    const fz = { x: Math.sin(it.frame.yaw), z: Math.cos(it.frame.yaw) };
    bot.tPos.x += fz.x * 0.05 * bot.jolt; bot.tPos.z += fz.z * 0.05 * bot.jolt;
  }

  /* ---------------- Osaekomi (inmovilización) ---------------- */
  startPin(top, bot, frame, side, hold) {
    this.inter = { type: 'pin', id: UID++, top, bot, frame, side: side || 1, hold: hold || 'Kesa-gatame', t: 0, esc: 0, wig: 0, awasete: false };
    top.setState('pinTop'); bot.setState('pinned');
    this.stats[top.idx].osae++;
    this.ref.signal(top.idx, 'osae');
    this.ui('toast', 'Osaekomi · ' + this.inter.hold);
    this.say('Osaekomi', 'おさえこみ');
    this.emit('osae', top);
    if (!this.demo) { AU().ooh(); G.excite(0.7); }
  }
  updatePin(dt, inp) {
    const it = this.inter, top = it.top, bot = it.bot;
    it.t += dt;
    const ct = inp[top.idx], cb = inp[bot.idx];
    if (cb.p.def) { it.esc += 0.062 * (0.55 + 0.45 * bot.stam / 100); it.wig = 1; bot.stam -= 0.4; }
    if (ct.p.a1 || ct.p.a2 || ct.p.def) { it.esc = Math.max(0, it.esc - 0.03 * (0.6 + 0.4 * top.stam / 100)); top.bump(0.7); }
    it.esc = Math.max(0, it.esc - dt * 0.1);
    it.wig = Math.max(0, it.wig - dt * 3);
    // 10 s con un waza-ari previo: waza-ari awasete ippon
    if (it.t >= 10 && !it.awasete && this.wz[top.idx] >= 1 && !this.train) { it.awasete = true; this.waza(top.idx, 'Osaekomi 10 s'); return; }
    if (it.t >= 10 && !it.at10) { it.at10 = true; this.emit('osae10', top); }
    if (it.t >= 20) { this.win(top.idx, 'osae', 'Osaekomi 20 s'); if (this.phase === 'live') this.stopReset(1.6, true); return; }
    if (ct.p.a3 && it.t > 0.6 && top.stam >= 10) {
      top.stam -= 10; top.bump(1); this.stats[top.idx].att++;
      if (rnd() < 0.58 * (0.7 + 0.3 * top.stam / 100)) {
        if (it.t >= 10 && !this.train) this.waza(top.idx, 'Osaekomi 10 s');
        if (this.phase !== 'live') return;
        this.startMove(it.side > 0 ? 'jujiPin' : 'jujiPinM', top, bot, it.frame);
        return;
      }
      this.ui('toast', 'Esconde el brazo'); it.esc += 0.12;
    }
    if (ct.p.grab && it.t > 0.5) { if (it.t >= 10 && !this.train) this.waza(top.idx, 'Osaekomi ' + Math.floor(it.t) + ' s'); if (this.phase === 'live') this.matte('Suelta'); return; }
    if (it.esc >= 1) {
      this.ui('toast', '¡Toketa! Se escapa');
      this.say('Toketa', 'とけた');
      this.emit('toketa', bot);
      this.sfx('grunt', bot.voice, 1);
      if (it.t >= 10 && !this.train) this.waza(top.idx, 'Osaekomi ' + Math.floor(it.t) + ' s');
      if (this.phase === 'live') { this.sfx('whistle'); this.stopReset(1.4); }
      return;
    }
    const S = it.side > 0 ? G.STD.pin : G.STD.pinM;
    const w = Math.max(it.wig, 0.25 + 0.25 * Math.sin(this.time * 9)) * (it.esc * 0.8 + 0.2);
    const botRes = G.blendPose(G.poseRes('onBack'), G.poseRes('bridge'), Math.min(1, w));
    const d = S.d.slice(); d[1] += w * 0.1; d[5] = Math.sin(this.time * 7) * 12 * w;
    const a = S.a.slice(); a[1] += w * 0.08;
    bot.cfg(d, it.frame, 14, botRes);
    top.cfg(a, it.frame, 12);
    top.tPos.y -= 0.03 * top.jolt;
  }

  /* ---------------- Shime-waza / kansetsu-waza ---------------- */
  startSub(top, bot, kind, frame, side) {
    const label = kind === 'shime' ? 'Okuri-eri-jime' : 'Juji-gatame';
    this.inter = { type: 'sub', id: UID++, kind, label, top, bot, frame: { x: frame.x, z: frame.z, yaw: frame.yaw }, side: side || 1, t: 0, cA: 0.12, cD: 0 };
    top.setState('subTop'); bot.setState('subBot');
    this.stats[top.idx].sub++;
    this.ui('toast', label + ': ¡aprieta!');
    this.sfx('grip'); this.sfx('grunt', bot.voice, 0.9);
    this.emit('sub', top, kind);
    if (!this.demo) { AU().ooh(); G.excite(0.6); }
  }
  updateSub(dt, inp) {
    const it = this.inter, top = it.top, bot = it.bot;
    it.t += dt;
    const ct = inp[top.idx], cb = inp[bot.idx];
    if (ct.p.a1 || ct.p.a2 || ct.p.a3) { it.cA += (it.kind === 'kansetsu' ? 0.1 : 0.088) * (0.7 + 0.3 * top.stam / 100); top.bump(0.8); bot.bump(0.4); top.stam -= 0.4; }
    if (cb.p.def) { it.cD += 0.095 * (0.6 + 0.4 * bot.stam / 100); bot.bump(1); bot.stam -= 0.5; }
    it.cA += dt * 0.045;
    if (it.cA >= 1) {
      this.ui('toast', '¡Maitta! Golpea el tatami');
      this.emit('maitta', top, it.kind);
      this.sfx('slam', 0.35);
      this.win(top.idx, 'maitta', it.label);
      if (this.phase === 'live') this.stopReset(1.6, true);
      return;
    }
    if (it.cD >= 1 || it.t > 6) { this.emit(it.cD >= 1 ? 'subEscape' : 'subTimeout', bot); this.matte(it.cD >= 1 ? 'Se libera' : 'Sin efecto'); return; }
    // visual: tiembla al apretar
    const S = it.kind === 'shime' ? G.STD.choke : it.side > 0 ? G.STD.juji : G.STD.jujiM;
    const w = Math.sin(this.time * 21) * 0.5 * Math.max(top.jolt, bot.jolt * 0.6);
    const a = S.a.slice(), d = S.d.slice();
    if (it.kind === 'shime') { a[2] += 0.03 * top.jolt; a[4] -= 6 * top.jolt; d[4] -= 4 * top.jolt; d[5] += w * 8; }
    else { a[4] += -4 * top.jolt; d[5] += w * 6; d[1] += 0.02 * bot.jolt; }
    top.cfg(a, it.frame, 12);
    bot.cfg(d, it.frame, 12);
  }

  toNeutral(sep) {
    const [a, b] = this.f;
    for (const f of this.f) {
      f.x = f.tPos.x; f.z = f.tPos.z;
      const lim = OUT - 0.35;
      f.x = clamp(f.x, -lim, lim); f.z = clamp(f.z, -lim, lim);
      f.setState('stance'); f.vx = f.vz = 0; f.cd = 0.35; f.kRoot = 7; f.kPose = 7;
    }
    let dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
    if (d < 0.05) { dx = 1; dz = 0; d = 1; }
    if (sep && d < 1.15) {
      const push = (1.15 - d) / 2;
      a.x -= dx / d * push; a.z -= dz / d * push; b.x += dx / d * push; b.z += dz / d * push;
    }
    a.yaw = Math.atan2(b.x - a.x, b.z - a.z); b.yaw = a.yaw + Math.PI;
    this.inter = null;
  }

  /* ---------------- Puntuación ---------------- */
  waza(idx, label) {
    this.wz[idx]++;
    this.ref.signal(idx, 'waza');
    this.emit('waza', this.f[idx], label);
    if (!this.demo) {
      G.ui.msg('Waza-ari', label, idx === 0 ? 'red' : 'blue');
      AU().ding(false); AU().cheer(0.9); G.excite(0.7);
      this.say('Waza-ari', 'わざあり');
    }
    if (this.train) return;
    if (this.wz[idx] >= 2) this.endMatch(idx, 'awasete', label);
    else if (this.golden) this.endMatch(idx, 'golden', label);
  }
  // Ippon (o equivalente). En entrenamiento solo se anuncia.
  win(idx, method, label) {
    this.emit(method, this.f[idx], label);
    if (this.train) {
      this.ref.signal(idx, 'ippon');
      if (!this.demo) { G.ui.msg('¡Ippon!', label, 'gold'); AU().ding(true); AU().cheer(1.2); G.excite(1); this.say('Ippon', 'いっぽん'); }
      if (this.inter && this.inter.type === 'move') this.inter.trainEnd = true;
      return;
    }
    this.ipponBy = idx;
    this.endMatch(idx, method, label);
  }
  giveShido(idx, reason) {
    if (this.train) return;
    const f = this.f[idx];
    this.shidos[idx]++;
    this.ref.signal(idx, 'shido');
    this.sfx('whistle');
    this.emit('shido', f, reason);
    if (this.shidos[idx] >= 3) { this.endMatch(1 - idx, 'hansoku', 'Tercer shido de ' + f.info.name); return; }
    this.ui('msg', 'Shido', f.info.name + ' · ' + reason, idx === 0 ? 'red' : 'blue');
    this.say('Shido', 'しどう');
    this.stopReset(1.6, true);
  }
  stepOut(f) {
    if (this.train) { this.matte('Fuera del área'); return; }
    this.giveShido(f.idx, 'sale del área');
  }
  endMatch(winner, method, label) {
    if (this.phase === 'over') return;
    this.result = { winner, method, label };
    this.setPhase('over');
    G.slowTarget = 1;
    this.ref.signal(winner, method === 'points' || method === 'hansoku' ? 'waza' : 'ippon');
    if (!this.demo) {
      AU().buzzer(); AU().whistle(true); AU().cheer(1.4); G.excite(1);
      const name = this.f[winner].info.name;
      const txt = { ippon: '¡IPPON!', osae: '¡IPPON!', maitta: '¡IPPON!', awasete: 'Waza-ari awasete ippon', points: 'Yusei-gachi', golden: 'Golden Score', hansoku: 'Hansoku-make' }[method];
      G.ui.msg(txt, name + (label ? ' · ' + label : ''), winner === 0 ? 'red' : 'blue');
      if (['ippon', 'osae', 'maitta', 'awasete'].includes(method)) this.say('Ippon', 'いっぽん');
      else this.say('Sore made', 'それまで');
    }
  }

  /* ---------------- Visuales ---------------- */
  updateVisuals(dt) {
    const over = this.phase === 'over' && this.celebrated;
    for (const f of this.f) f.jolt = Math.max(0, f.jolt - dt * 5);
    for (const f of this.f) {
      if (this.inter && this.phase !== 'stop') continue; // las interacciones fijan sus propios objetivos
      let pose;
      const sp = Math.hypot(f.vx, f.vz);
      const g = f.gait;
      g.amp += (Math.min(1, sp / 1.5) - g.amp) * Math.min(1, dt * 8);
      if (sp > 0.05) {
        const fx = Math.sin(f.yaw), fz = Math.cos(f.yaw);
        g.lz = (f.vx * fx + f.vz * fz) / sp; g.lx = (f.vx * fz - f.vz * fx) / sp;
      }
      g.ph += dt * (5 + sp * 4.2);
      if (sp > 0.6 && !this.demo) { f.stepAcc += dt * sp; if (f.stepAcc > 0.9) { f.stepAcc = 0; if (rnd() < 0.35) AU().squeak(); } }
      const breathe = Math.sin(this.time * 2.4 + f.idx);
      if (over) pose = this.result.winner === f.idx ? 'celebrate' : 'dejected';
      else if (this.phase === 'intro') pose = 'idle';
      else switch (f.st) {
        case 'feint': pose = 'low'; break;
        case 'guard': pose = 'guard'; break;
        case 'reach': pose = 'reach'; break;
        case 'stagger': pose = 'stagger'; break;
        default: pose = G.stancePose(g, 0, breathe);
      }
      f.tRes = G.poseRes(pose);
      f.tPos.set(f.x, f.tRes.h, f.z);
      f.tQuat.setFromAxisAngle(G.VY, f.yaw);
      const fast = f.st === 'guard' || f.st === 'reach';
      f.kRoot = Math.max(f.kRoot, fast ? 18 : 14);
      if (f.kRoot < 14) f.kRoot += dt * 6;
      f.kPose = fast ? 16 : 11;
    }
    // poses del kumikata
    if (this.inter && this.inter.type === 'clinch') {
      const it = this.inter;
      for (const f of [it.a, it.b]) {
        let res = G.poseRes('clinch' + it.grip[f.idx]);
        const s = it.setup;
        if (s && s.by === f.idx) {
          res = G.blendPose(res, G.poseRes(THROWS[s.kind].pose), Math.min(0.6, s.t / 0.3 * 0.6));
        } else if (s) {
          res = G.blendPose(res, G.poseRes('block'), s.blocked != null ? 0.8 : 0.1);
        } else if (this.time - it.blockAt[f.idx] < 0.35) res = G.blendPose(res, G.poseRes('block'), 0.6);
        f.tRes = res;
        const j = f.jolt, fx = Math.sin(f.yaw), fz = Math.cos(f.yaw);
        f.tPos.set(f.x + fx * 0.07 * j, res.h + Math.sin(this.time * 3 + f.idx * 2) * 0.006 - 0.03 * j, f.z + fz * 0.07 * j);
        let yaw = f.yaw + Math.sin(this.time * 31 + f.idx) * 0.1 * j;
        if (s && s.by === f.idx && G.MOVES[s.kind].back) yaw -= 1.3 * Math.min(1, s.t / s.dur); // da la espalda
        f.tQuat.setFromAxisAngle(G.VY, yaw);
        f.kRoot = 14; f.kPose = 12;
      }
    }
    this.ref.update(dt, this);
  }
  render(dt) { for (const f of this.f) f.render(dt); }
}
G.Match = Match;
})();

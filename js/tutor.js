/* Modo tutorial: lecciones cortas. Cada una prepara la situación, explica las teclas
   y detecta cuando la haces bien. El compañero obedece un guion (no es una IA). */
(function () {
'use strict';
const G = window.G;
const $ = id => document.getElementById(id);
const STORE = 'judo-tutor-v1';
let done = [];
try { done = JSON.parse(localStorage.getItem(STORE) || '[]'); if (!Array.isArray(done)) done = []; } catch (e) { done = []; }
const saveDone = () => { try { localStorage.setItem(STORE, JSON.stringify(done)); } catch (e) { /* sin almacenamiento */ } };

// Compañero con guion: pulsaciones programadas y machaque
class TutorCtrl {
  constructor() { this.human = false; this.out = { mx: 0, mz: 0, p: {}, h: {} }; this.queue = []; this.mash = null; this.acc = 0; }
  press(b, delay) { this.queue.push({ b, t: delay || 0 }); }
  read() {
    const o = this.out; o.p = {}; o.h = {}; o.mx = o.mz = 0;
    for (let k = this.queue.length - 1; k >= 0; k--) { const e = this.queue[k]; e.t -= G.DT; if (e.t <= 0) { o.p[e.b] = true; this.queue.splice(k, 1); } }
    if (this.mash) { this.acc += G.DT * this.mash[1]; if (this.acc >= 1) { this.acc -= 1; o.p[this.mash[0]] = true; } }
    return o;
  }
}
G.TutorCtrl = TutorCtrl;

/* ---------- utilidades para preparar situaciones ---------- */
function fresh(m) {
  G.slowTarget = 1;
  m.phase = 'live'; m.phaseT = 0; m.result = null;
  m.wz = [0, 0]; m.shidos = [0, 0]; m.ipponBy = -1;
  for (const f of m.f) { f.stam = 100; f.passive = 0; f.jolt = 0; }
  m.f[1].ctrl.queue.length = 0; m.f[1].ctrl.mash = null;
}
function neutral(m, dist) {
  fresh(m);
  m.toNeutral(true); m.resetCenter();
  const [a, b] = m.f;
  a.x = -dist / 2; b.x = dist / 2; a.z = b.z = 0; a.yaw = Math.PI / 2; b.yaw = -Math.PI / 2;
}
function ground(m, playerTop) {
  neutral(m, 1);
  const [a, b] = m.f;
  m.startGround(playerTop ? a : b, playerTop ? b : a, { x: 0, z: 0, yaw: 0.3 });
  m.inter.cd = 0.4;
}
function clinch(m, mine, his) {
  neutral(m, 0.8);
  const it = m.startClinch(m.f[0], m.f[1]);
  it.grip = [mine, his]; it.cd = [0.2, 0.2];
}
function pin(m, playerTop) {
  neutral(m, 1);
  const [a, b] = m.f;
  m.startPin(playerTop ? a : b, playerTop ? b : a, { x: 0, z: 0, yaw: 0.3 }, 1, 'Yoko-shiho-gatame');
}
const T = m => (m.inter ? m.inter.type : null);
// en las lecciones de proyecciones el agarre necesario se mantiene aunque un intento falle
const keepGrip = n => m => { const it = m.inter; if (T(m) === 'clinch' && !it.setup && it.grip[0] < n) { it.grip[0] = n; it.grip[1] = 1; } };
const isMove = (k, ...keys) => keys.includes(k);
// el compañero entra con una técnica cada cierto tiempo
const partnerThrow = (kind, every) => (m, L) => {
  const it = m.inter;
  if (T(m) === 'clinch' && !it.setup && L.t > L.next) {
    m.f[1].stam = 100; it.grip[1] = Math.max(it.grip[1], G.THROWS[kind].need);
    m.tryThrow(m.f[1], m.f[0], kind); L.next = L.t + (every || 2.8);
  }
};
const throwLesson = (t, key, grip, d) => ({ g: 'Nage-waza', t, need: ['clinch'], d, setup: m => clinch(m, grip, 1), tick: keepGrip(grip), ok: (e, x) => e === 'move' && x === key });

/* ---------- lecciones ---------- */
// K(b): nombre de la tecla/botón · MV: cómo moverse
const LESSONS = [
  { g: 'Kumikata', t: 'Moverse', need: [null],
    d: (K, MV) => `Muévete con ${MV}. Acércate al compañero hasta quedar a un paso de él.`,
    setup: m => neutral(m, 3.4),
    tick: (m) => Math.hypot(m.f[1].x - m.f[0].x, m.f[1].z - m.f[0].z) < 1.25 && 'ok' },
  { g: 'Kumikata', t: 'Agarrar y mejorar el agarre', need: [null, 'clinch'],
    d: K => `Acércate y pulsa ${K('grab')} para agarrar manga y solapa. Púlsalo otra vez para subir a <b>solapa alta</b> y otra más para el <b>cinturón</b>.`,
    setup: m => neutral(m, 1.1), ok: (e, x) => e === 'grip' && x >= 3 },
  { g: 'Kumikata', t: 'Cortar el agarre', need: [null],
    d: K => `Cuando el compañero se agache para entrar a agarrarte, pulsa ${K('def')}: pones los brazos rígidos y le cortas el agarre.`,
    setup: m => neutral(m, 1.2),
    tick: (m, L) => {
      if (!m.inter && m.f[1].st === 'stance' && L.t > L.next) { m.f[1].setState('feint'); L.reachAt = L.t + 0.45; L.next = L.t + 2.4; }
      if (L.reachAt && L.t > L.reachAt) { L.reachAt = 0; if (!m.inter) m.f[1].setState('reach'); }
      if (T(m) === 'clinch') neutral(m, 1.2);
    },
    ok: e => e === 'cut' },

  throwLesson('O-soto-gari', 'oSotoGari', 1, K => `Estás agarrado. Pulsa ${K('a1')}: das un paso al lado y siegas su pierna desde fuera. Si cae de espaldas con fuerza es <b>ippon</b>.`),
  throwLesson('De-ashi-barai', 'deAshiBarai', 1, (K, MV) => `Mantén ${MV} <b>hacia un lado</b> y pulsa ${K('a1')}: barres su pie adelantado. Entra mejor si os estáis moviendo.`),
  throwLesson('O-uchi-gari', 'oUchiGari', 1, (K, MV) => `Mantén ${MV} <b>hacia el compañero</b> y pulsa ${K('a1')}: enganchas su pierna por dentro y lo empujas hacia atrás.`),
  throwLesson('Seoi-nage', 'seoiNage', 1, K => `Pulsa ${K('a3')}: giras, lo cargas sobre la espalda tirando de la manga y lo proyectas por encima del hombro.`),
  throwLesson('O-goshi', 'oGoshi', 2, K => `Con <b>solapa alta</b>, pulsa ${K('a2')}: metes la cadera y lo haces girar por encima de ella.`),
  throwLesson('Harai-goshi', 'haraiGoshi', 2, (K, MV) => `Con solapa alta, mantén ${MV} <b>hacia un lado</b> y pulsa ${K('a2')}: entras de cadera y barres sus dos piernas.`),
  throwLesson('Uchi-mata', 'uchiMata', 2, (K, MV) => `Con solapa alta, mantén ${MV} <b>alejándote</b> (tirando de él) y pulsa ${K('a2')}: la pierna sube entre sus piernas.`),
  throwLesson('Ura-nage', 'uraNage', 3, K => `Con el agarre de <b>cinturón</b>, pulsa ${K('a3')}: lo levantas y lo lanzas hacia atrás por encima del hombro (el suplex del judo).`),

  { g: 'Kaeshi-waza', t: 'Bloquear una entrada', need: ['clinch'],
    d: K => `El compañero va a entrar con seoi-nage (aparece la barra <b>Entrada</b>). Pulsa ${K('def')} en ese momento para bloquearlo.`,
    setup: m => clinch(m, 1, 1), tick: partnerThrow('seoiNage', 2.6),
    ok: e => e === 'block' },
  { g: 'Kaeshi-waza', t: 'Ura-nage de contra', need: ['clinch'],
    d: K => `El compañero va a entrar de cadera. En ese instante <b>te da la espalda</b>: pulsa ${K('a3')} para abrazarlo por la cintura y lanzarlo hacia atrás.`,
    setup: m => clinch(m, 1, 2), tick: partnerThrow('oGoshi', 3),
    ok: (e, x) => e === 'move' && x === 'uraNageCtr' },
  { g: 'Kaeshi-waza', t: 'O-soto-gaeshi', need: ['clinch'],
    d: K => `El compañero va a entrar con o-soto-gari. Cuando lo intente, pulsa ${K('a3')} para devolverle la técnica.`,
    setup: m => clinch(m, 1, 1), tick: partnerThrow('oSotoGari', 2.8),
    ok: (e, x, f, m) => e === 'move' && x === 'oSotoGari' && f.idx === 0 },

  { g: 'Newaza', t: 'Vuelta a osaekomi', need: ['ground'],
    d: (K, MV) => `El compañero está en tortuga. Pulsa ${K('a1')} con ${MV} hacia un lado: lo das la vuelta y lo inmovilizas.`,
    setup: m => ground(m, true), ok: (e, x) => e === 'move' && isMove(x, 'turnL', 'turnR') },
  { g: 'Newaza', t: 'Osaekomi', need: ['pin'],
    d: K => `Lo tienes inmovilizado de espaldas. Aguanta <b>10 segundos</b> (waza-ari) machacando ${K('a1')} para que no se escape. A los 20 s es ippon.`,
    setup: m => pin(m, true), mash: m => T(m) === 'pin' && ['def', 1.6], ok: e => e === 'osae10' },
  { g: 'Newaza', t: 'Shime-waza (estrangulación)', need: ['ground', 'sub'],
    d: K => `Desde su espalda pulsa ${K('a2')} para la estrangulación y <b>machaca ${K('a1')}</b> hasta que golpee el tatami (maitta = ippon).`,
    setup: m => ground(m, true), mash: m => T(m) === 'sub' && ['def', 1.6],
    ok: (e, x) => e === 'maitta' && x === 'shime' },
  { g: 'Newaza', t: 'Juji-gatame', need: ['ground', 'sub'],
    d: K => `Pulsa ${K('a3')}: lo haces rodar, quedas tumbado con sus brazo estirado entre tus piernas. <b>Machaca ${K('a1')}</b> hasta que abandone.`,
    setup: m => ground(m, true), mash: m => T(m) === 'sub' && ['def', 1.6],
    ok: (e, x) => e === 'maitta' && x === 'kansetsu' },
  { g: 'Newaza', t: 'Hacer base contra la vuelta', need: ['ground'],
    d: (K, MV) => `Estás en tortuga. Cuando te quieran dar la vuelta aparece una flecha: empuja ${MV} <b>hacia ese lado</b> para hacer base.`,
    setup: m => ground(m, false),
    tick: (m, L) => { const it = m.inter; if (T(m) === 'ground' && !it.setup && L.t > L.next) { it.setup = { id: 'tg' + L.t, kind: 'turn', t: 0, base: 0, side: Math.random() < 0.5 ? 1 : -1 }; m.f[1].bump(0.8); L.next = L.t + 2.8; } },
    ok: e => e === 'base' },
  { g: 'Newaza', t: 'Toketa: escapar del osaekomi', need: ['pin'],
    d: K => `Te tienen inmovilizado: <b>machaca ${K('def')}</b> para escapar antes de los 10 segundos.`,
    setup: m => pin(m, false), mash: m => T(m) === 'pin' && ['a1', 1.2], ok: e => e === 'toketa' },
  { g: 'Newaza', t: 'Liberarse de la estrangulación', need: ['ground', 'sub'],
    d: K => `El compañero te va a estrangular desde la espalda: <b>machaca ${K('def')}</b> para liberarte antes de que se llene su barra.`,
    setup: m => ground(m, false), mash: m => T(m) === 'sub' && ['a1', 1.6],
    tick: (m, L) => { const it = m.inter; if (T(m) === 'ground' && L.t > L.next) { m.startSub(m.f[1], m.f[0], 'shime', it.frame, 1); L.next = L.t + 3; } },
    ok: e => e === 'subEscape' }
];

/* ---------- estado ---------- */
const TU = (G.tutor = { lessons: LESSONS, cur: 0, done: () => done });
let L = null, match = null;
const keyName = b => {
  const s = G.SCHEMES.solo, pad = match && match.f[0].ctrl.pad != null && G.input.pads[match.f[0].ctrl.pad];
  return `<kbd>${pad ? G.padName[b] : G.keyName(s[b][0])}</kbd>`;
};
const mvName = () => (G.touch ? 'el joystick' : '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>');

TU.start = function (i) {
  TU.cur = Math.max(0, Math.min(LESSONS.length - 1, i | 0));
  G.startMatch({
    mode: 'tutor', kind: 'tutor', level: 0,
    opp: { name: 'Uke', country: 'Tutorial', look: { gi: 0x1f4db6, belt: 0x141418, skin: 0xd6a07a, hair: 0x241811 }, voice: 0.92 },
    onEvent: onEvent,
    onStart: m => { match = m; begin(); }
  });
};
function begin() {
  const les = LESSONS[TU.cur];
  L = { t: 0, next: 1.2, ok: false, okT: 0, lost: 0 };
  les.setup(match);
  match.ui('msg', les.t, 'Lección ' + (TU.cur + 1), 'gold');
  render();
}
function onEvent(name, f, extra, m) {
  if (!L || L.ok || m !== match || !f || f.idx !== 0) return;
  const les = LESSONS[TU.cur];
  if (les.ok && les.ok(name, extra, f, m)) success();
}
function success() {
  L.ok = true; L.okT = 0;
  if (!done.includes(TU.cur)) { done.push(TU.cur); saveDone(); }
  G.audio.ding && G.audio.ding(true);
  render();
}
TU.update = function (m, dt) {
  if (!L || m !== match) return;
  const les = LESSONS[TU.cur];
  L.t += dt;
  const c = m.f[1].ctrl;
  c.mash = les.mash ? (les.mash(m) || null) : null;
  if (!L.ok && les.tick && m.phase === 'live' && les.tick(m, L) === 'ok') success();
  // si la situación se perdió (y no hay una técnica en curso), se vuelve a preparar
  const t = T(m);
  if (!L.ok && m.phase === 'live' && t !== 'move' && !les.need.includes(t)) { L.lost += dt; if (L.lost > 0.9) { les.setup(m); L.lost = 0; L.next = L.t + 1.2; } }
  else L.lost = 0;
  if (m.phase === 'stop' && m.phaseT > 1.4) { les.setup(m); L.next = L.t + 1.2; }
  if (L.ok) {
    L.okT += dt;
    // tras la técnica, vuelve a preparar para practicar más (o pasa a la siguiente con el botón)
    if (L.okT > 2.6 && t !== 'move') { L.ok = false; les.setup(m); L.next = L.t + 1.2; render(); }
  }
};
function render() {
  const el = $('tut'); if (!el) return;
  const les = LESSONS[TU.cur];
  el.classList.toggle('ok', !!(L && L.ok));
  el.querySelector('.tutN').textContent = `Lección ${TU.cur + 1} de ${LESSONS.length} · ${les.g}`;
  el.querySelector('.tutT').innerHTML = (done.includes(TU.cur) ? '<i>✓</i> ' : '') + les.t;
  el.querySelector('.tutD').innerHTML = (L && L.ok) ? '<b class="tutOk">¡Bien hecho!</b> Repítela para practicar o pasa a la siguiente.' : les.d(keyName, mvName());
  el.querySelector('[data-t=prev]').disabled = TU.cur === 0;
  el.querySelector('[data-t=next]').textContent = TU.cur === LESSONS.length - 1 ? 'Terminar' : 'Siguiente ▶';
}
TU.state = () => L;
TU.show = function (on) { const el = $('tut'); if (el) el.classList.toggle('hidden', !on); if (on) render(); };

/* ---------- interfaz ---------- */
function build() {
  const el = $('tut');
  const keep = e => e.preventDefault();
  el.querySelectorAll('button').forEach(b => {
    b.addEventListener('mousedown', keep);
    b.addEventListener('click', () => {
      b.blur(); G.audio.click();
      const a = b.dataset.t;
      if (a === 'prev') { TU.cur--; begin(); }
      else if (a === 'rep') begin();
      else if (a === 'next') { if (TU.cur < LESSONS.length - 1) { TU.cur++; begin(); } else { G.toMenu(); TU.openList(); } }
      else if (a === 'list') { G.toMenu(); TU.openList(); }
    });
  });
  $('tutList').addEventListener('click', e => {
    const b = e.target.closest('[data-l]'); if (!b) return;
    G.audio.click(); TU.start(+b.dataset.l);
  });
}
TU.openList = function () {
  let html = '', g = '';
  LESSONS.forEach((les, i) => {
    if (les.g !== g) { g = les.g; html += `<h3>${g}</h3>`; }
    const ok = done.includes(i);
    html += `<button class="rung ${ok ? 'done' : ''}" data-l="${i}"><div class="lv">${ok ? '✓' : i + 1}</div><div><b>${les.t}</b></div><i>${ok ? 'Hecha' : ''}</i></button>`;
  });
  $('tutList').innerHTML = html;
  $('tutProg').textContent = `${done.length} de ${LESSONS.length} lecciones hechas.`;
  G.ui.show('tutor');
};
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();

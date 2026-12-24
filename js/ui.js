/* Menús, marcador, ayudas contextuales y pantallas */
(function () {
'use strict';
const G = window.G;
const $ = id => document.getElementById(id);
const UI = (G.ui = {});
const SAVE_KEY = 'judo-olimpico-v1';

const WHITE = 0xf0f0ec, BLUE = 0x1f4db6, BELT = 0x141418;
// Rivales del torneo, de menor a mayor dificultad (lv = nivel de la IA). Al final, Simón Castaño y tres leyendas.
G.ROSTER = [
  ['Juan Manuel Gómez', 1, 0xe6b893, 0x3b2414, 0.99, 0.83, 'Club de judo'],
  ['Johnatan Jiménez', 1, 0xdcaa84, 0x2a1a10, 0.98, 0.83, 'Club de judo'],
  ['Kevin Alfonso', 1, 0xdcaa84, 0x0e0b09, 0.95, 0.91, 'Club de judo'],
  ['Sebastián López', 1, 0xd9a47c, 0x0e0b09, 0.96, 0.9, 'Club de judo'],
  ['Sara Zapata', 1, 0xb98258, 0x2a1a10, 0.94, 1.25, 'Club de judo'],
  ['José Zuluaga', 1, 0xb98258, 0x15100c, 1.0, 0.9, 'Club de judo'],
  ['Mateo', 1, 0xb47a52, 0x15100c, 1.0, 0.85, 'Club de judo'],
  ['Sebastián Muñetón', 1, 0xa86e48, 0x3b2414, 1.0, 0.93, 'Club de judo'],
  ['Santiago Ochoa', 1, 0xdcaa84, 0x3b2414, 0.96, 0.93, 'Club de judo'],
  ['Johan Rojas', 2, 0xb47a52, 0x0b0b0b, 1.0, 0.96, 'Colombia'],
  ['Darwin Josué Hernández', 2, 0x5a3826, 0x15100c, 1.05, 0.92, 'Colombia'],
  ['Jhordan Vanegas', 2, 0xdcaa84, 0x241811, 1.06, 0.91, 'Colombia'],
  ['Juan Hernández', 2, 0xc99266, 0x0b0b0b, 1.02, 0.98, 'Colombia'],
  ['Andrés Sandoval', 2, 0xcf9a70, 0x0e0b09, 1.0, 0.88, 'Colombia'],
  ['Daniel Paz Albarracín', 2, 0xc99266, 0x0b0b0b, 1.06, 0.88, 'Colombia'],
  ['Francisco Balanta', 2, 0x8a5a3c, 0x2a1a10, 1.04, 0.85, 'Colombia'],
  ['Christopherd Galvis', 2, 0xe6b893, 0x3b2414, 1.07, 0.9, 'Colombia'],
  ['Duvan Nieto', 3, 0xe2b48c, 0x2a1a10, 1.1, 0.93, 'Colombia'],
  ['Santiago Vásquez', 3, 0xe6b893, 0x0b0b0b, 1.09, 0.94, 'Colombia'],
  ['Gustavo Andrés León Mariño', 3, 0xb98258, 0x4a2c16, 1.04, 0.84, 'Colombia'],
  ['Anyinzan Palacio Giraldo', 3, 0x6e4630, 0x4a2c16, 1.09, 0.83, 'Colombia'],
  ['Roberto Carlos Rahamut Suteu', 3, 0xcf9a70, 0x1a120c, 1.09, 1.02, 'Colombia'],
  ['Yulder Estiver Gil Posada', 3, 0xc99266, 0x1a120c, 1.09, 1.0, 'Colombia'],
  ['Juan Carlos Betancour Acevedo', 3, 0xe6b893, 0x15100c, 1.11, 0.89, 'Colombia'],
  ['Juan Diego Hurtado Cañas', 3, 0xb98258, 0x2a1a10, 1.07, 0.86, 'Colombia'],
  ['Yeison Santiago Quejada Moreno', 3, 0x6e4630, 0x3b2414, 1.1, 0.9, 'Colombia'],
  ['Jerónimo Betancur Molina', 4, 0xc99266, 0x2a1a10, 1.08, 0.9, 'Colombia'],
  ['Miguel López Tejada', 4, 0xd6a07a, 0x3b2414, 1.14, 0.99, 'Colombia'],
  ['Jacobo López', 4, 0xd6a07a, 0x241811, 1.16, 0.96, 'Colombia'],
  ['Andrés Santiago Cabrera Batista', 4, 0xa86e48, 0x0e0b09, 1.08, 0.86, 'Colombia'],
  ['Jhojann Steven Giraldo Córdoba', 4, 0xb47a52, 0x0e0b09, 1.07, 0.99, 'Colombia'],
  ['Jhoan Stick Portilla Garzón', 4, 0xe0b08a, 0x1a120c, 1.1, 0.85, 'Colombia'],
  ['Juan Sebastián Santos Rodríguez', 4, 0xdcaa84, 0x0b0b0b, 1.12, 0.88, 'Colombia'],
  ['Juan Sebastián Ruiz Guerrero', 4, 0xe0b08a, 0x15100c, 1.11, 0.99, 'Colombia'],
  ['Moche Yoel Olave Orozco', 5, 0x5a3826, 0x241811, 1.15, 0.9, 'Colombia'],
  ['Sergio Saldaña Serrano', 5, 0xc99266, 0x241811, 1.12, 0.83, 'Colombia'],
  ['Geovanny Daniel Ruano Imbachi', 5, 0xb47a52, 0x4a2c16, 1.12, 0.89, 'Colombia'],
  ['Keiner Sánchez Garnica', 5, 0xc08a62, 0x2a1a10, 1.11, 0.85, 'Colombia'],
  ['Jhon Caicedo Sinisterra', 5, 0x8a5a3c, 0x0b0b0b, 1.17, 0.83, 'Colombia'],
  ['Jerónimo Pino Balbín', 5, 0xb47a52, 0x241811, 1.12, 0.87, 'Colombia'],
  ['John Keiner Pérez Ruiz', 5, 0xe6b893, 0x0b0b0b, 1.15, 0.84, 'Colombia'],
  ['Ferney Ruiz Mesa', 5, 0xc99266, 0x4a2c16, 1.15, 0.88, 'Colombia'],
  ['Simón Castaño', 5, 0xc68e64, 0x14100c, 1.1, 0.82, 'Club de judo'],
  ['Hifumi Abe', 5, 0xe4b98f, 0x0b0b0b, 1.0, 0.9, 'Japón'],
  ['Teddy Riner', 5, 0x5a3826, 0x0b0b0b, 1.2, 0.78, 'Francia'],
  ['Shohei Ono', 5, 0xe0b48a, 0x0b0b0b, 1.05, 0.86, 'Japón']
].map(([name, lv, skin, hair, build, voice, country]) => ({ name, country, lv, look: { gi: BLUE, belt: BELT, skin, hair, build }, voice }));
G.rivalFor = lv => { const c = G.ROSTER.filter(r => r.lv === lv); return c[Math.floor(Math.random() * c.length)]; };
G.PLAYER_LOOK = { gi: WHITE, belt: BELT, skin: 0xb9805a, hair: 0x14100c, build: 1.02 };
G.P2_LOOK = { gi: BLUE, belt: BELT, skin: 0xe0ac85, hair: 0x3b2414, build: 1.02 };

/* ---------- Guardado ---------- */
UI.save = { ladder: 0, beaten: [], opts: { music: 55, sfx: 85, period: 180, cam: 'auto', q: G.touch ? 'low' : 'high' } };
try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (s) {
  UI.save.ladder = s.lad | 0; Object.assign(UI.save.opts, s.opts || {});
  // rivales vencidos (antes solo se guardaba cuántos en orden)
  UI.save.beaten = Array.isArray(s.bt) ? s.bt.filter(i => i >= 0 && i < G.ROSTER.length) : [];
} } catch (e) { /* sin almacenamiento */ }
UI.persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify({ lad: UI.save.ladder, bt: UI.save.beaten, opts: UI.save.opts })); } catch (e) { /* ignorado */ } };

/* ---------- Pantallas ---------- */
const SCREENS = ['menu', 'ladder', 'quick', 'tutor', 'controls', 'options', 'pause', 'result'];
let backTo = 'menu';
UI.show = function (name) {
  for (const s of SCREENS) $(s).classList.toggle('hidden', s !== name);
  if (name) {
    const first = $(name).querySelector('button');
    if (first) setTimeout(() => first.focus({ preventScroll: true }), 30);
  }
  UI.current = name;
  if (G.touchUI) G.touchUI.show(!name && G.inMatch);
};
UI.hud = on => { $('hud').classList.toggle('hidden', !on); if (G.touchUI) G.touchUI.show(on && !UI.current); };

UI.init = function () {
  if (G.touch) {
    // En pantalla táctil no hay modo de 2 jugadores (un solo teléfono)
    const duo = document.querySelector('[data-go=duo]'); if (duo) duo.remove();
    const foot = document.querySelector('#menu .foot'); if (foot) foot.textContent = 'Arrastra en la parte de arriba de la pantalla para girar la cámara.';
  }
  document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => { G.audio.click(); go(b.dataset.go); }));
  document.querySelectorAll('[data-back]').forEach(b => b.addEventListener('click', () => { G.audio.click(); UI.show(backTo); if (backTo === 'pause') renderControls(); }));
  $('ladderGo').addEventListener('click', () => { G.audio.click(); startLadder(); });
  $('ladderReset').addEventListener('click', () => { UI.save.ladder = 0; UI.save.beaten = []; UI.selRung = null; UI.persist(); renderLadder(); });
  $('ladderList').addEventListener('click', e => {
    const r = e.target.closest('[data-rung]'); if (!r) return;
    G.audio.click(); UI.selRung = +r.dataset.rung; renderLadder();
  });
  $('ladderList').addEventListener('dblclick', e => { if (e.target.closest('[data-rung]')) startLadder(); });
  $('pResume').addEventListener('click', () => G.setPaused(false));
  $('pControls').addEventListener('click', () => { backTo = 'pause'; renderControls(); UI.show('controls'); });
  $('pQuit').addEventListener('click', () => { G.setPaused(false, true); G.toMenu(); });
  // opciones
  const o = UI.save.opts;
  $('optMusic').value = o.music; $('optSfx').value = o.sfx;
  const applyVol = () => {
    G.audio.setVolumes(o.musicOff ? 0 : o.music / 100, o.sfxOff ? 0 : o.sfx / 100);
    document.querySelectorAll('[data-snd] button').forEach(b => {
      const off = !!o[b.dataset.k];
      b.classList.toggle('mute', off); b.setAttribute('aria-pressed', String(!off));
      b.querySelector('i').textContent = off ? 'Apagada' : 'Encendida';
      if (b.dataset.k === 'sfxOff') b.querySelector('i').textContent = off ? 'Apagados' : 'Encendidos';
    });
    $('snd').classList.toggle('off', !!(o.musicOff && o.sfxOff));
  };
  const vol = () => { o.music = +$('optMusic').value; o.sfx = +$('optSfx').value; applyVol(); UI.persist(); };
  // Botón flotante de sonido (sin robar el foco, para que Espacio siga siendo una tecla del juego)
  const keepFocus = e => e.preventDefault();
  $('sndBtn').addEventListener('mousedown', keepFocus);
  $('sndBtn').addEventListener('click', e => {
    const open = !$('snd').classList.contains('open');
    $('snd').classList.toggle('open', open); $('sndBtn').setAttribute('aria-expanded', String(open)); e.currentTarget.blur();
  });
  document.querySelectorAll('[data-snd] button').forEach(b => {
    b.addEventListener('mousedown', keepFocus);
    b.addEventListener('click', () => {
      const k = b.dataset.k; o[k] = !o[k]; applyVol(); UI.persist(); b.blur();
      if (!o.sfxOff) G.audio.click();
      UI.toast((k === 'musicOff' ? 'Música ' : 'Efectos ') + (o[k] ? 'apagados' : 'encendidos').replace(/os$/, k === 'musicOff' ? 'a' : 'os'));
    });
  });
  document.addEventListener('pointerdown', e => { if (!$('snd').contains(e.target)) { $('snd').classList.remove('open'); $('sndBtn').setAttribute('aria-expanded', 'false'); } });
  $('optMusic').addEventListener('input', vol); $('optSfx').addEventListener('input', vol);
  seg('optPeriod', String(o.period), v => { o.period = +v; });
  seg('optCam', o.cam, v => { o.cam = v; G.cam.mode = v; });
  seg('optQ', o.q, v => { o.q = v; UI.toast('Se aplicará al recargar la página'); });
  G.cam.mode = o.cam;
  applyVol();
  renderControls();
  // dificultad
  $('diffList').innerHTML = [1, 2, 3, 4, 5].map(l => {
    const c = ['#46d38a', '#9bd34a', '#f2c230', '#ff8a3c', '#ff3b3b'][l - 1];
    return `<button data-lv="${l}" style="--c:${c}"><b>${G.AI_LEVELS[l].name}</b><span>Nivel ${l}</span></button>`;
  }).join('');
  $('diffList').querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
    G.audio.click();
    const lv = +b.dataset.lv;
    const opp = G.rivalFor(lv);
    G.startMatch({ mode: 'solo', kind: 'quick', level: lv, opp });
  }));
};
function seg(id, cur, fn) {
  const el = $(id);
  el.querySelectorAll('button').forEach(b => {
    b.classList.toggle('on', b.dataset.v === cur);
    b.addEventListener('click', () => {
      el.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
      fn(b.dataset.v); UI.persist(); G.audio.click();
    });
  });
}
function go(where) {
  backTo = 'menu';
  if (where === 'ladder') { renderLadder(); UI.show('ladder'); }
  else if (where === 'quick') UI.show('quick');
  else if (where === 'duo') G.startMatch({ mode: 'duo', kind: 'duo' });
  else if (where === 'train') G.startMatch({ mode: 'train', kind: 'train', level: 0, opp: { name: 'Uke', country: 'Randori', look: { gi: BLUE, belt: BELT, skin: 0xd6a07a, hair: 0x241811 } } });
  else if (where === 'tutor') G.tutor.openList();
  else if (where === 'controls') { renderControls(); UI.show('controls'); }
  else if (where === 'options') UI.show('options');
}

// Cualquier rival se puede elegir; los vencidos llevan una marca
const isBeaten = i => UI.save.beaten.includes(i);
const firstOpen = () => { for (let i = 0; i < G.ROSTER.length; i++) if (!isBeaten(i)) return i; return G.ROSTER.length - 1; };
function renderLadder() {
  if (UI.selRung == null) UI.selRung = firstOpen();
  const sel = UI.selRung, nb = UI.save.beaten.length;
  $('ladderList').innerHTML = G.ROSTER.map((r, i) => {
    const done = isBeaten(i);
    const cls = (done ? 'done' : '') + (i === sel ? ' sel' : '');
    const tag = done ? '✓ Ganado' : i === firstOpen() ? 'Siguiente' : '';
    return `<button class="rung ${cls}" data-rung="${i}" aria-pressed="${i === sel}"><div class="lv">${done ? '✓' : i + 1}</div><div><b>${esc(r.name)}</b><span>Nivel ${r.lv} · ${G.AI_LEVELS[r.lv].name}</span></div><i>${tag}</i></button>`;
  }).join('');
  $('ladderProg').textContent = nb >= G.ROSTER.length ? `¡Venciste a los ${G.ROSTER.length}! Eres el campeón.` : `Vencidos: ${nb} de ${G.ROSTER.length}. Toca un rival para elegirlo.`;
  const selEl = $('ladderList').querySelector('.rung.sel'); if (selEl) requestAnimationFrame(() => selEl.scrollIntoView({ block: 'nearest' }));
  $('ladderGo').textContent = 'Luchar contra ' + G.ROSTER[sel].name.split(' ')[0] + (isBeaten(sel) ? ' (revancha)' : '');
}
function startLadder() {
  const n = UI.selRung == null ? firstOpen() : UI.selRung;
  const opp = G.ROSTER[n];
  G.startMatch({ mode: 'solo', kind: 'ladder', level: opp.lv, opp, rung: n });
}
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

function kb(list) { return list.map(c => `<kbd>${esc(G.keyName(c))}</kbd>`).join(''); }
function renderControls() {
  const S = G.SCHEMES;
  const rows = s => [
    ['Moverse / empujar en el agarre', kb([s.up[0], s.left[0], s.down[0], s.right[0]])],
    ['Agarrar (kumikata) · <i>en agarre:</i> mejorar el agarre', kb(s.grab)],
    ['<i>En agarre:</i> ashi-waza (o-soto · lado: de-ashi · hacia el rival: o-uchi)', kb(s.a1)],
    ['<i>En agarre:</i> koshi-waza (o-goshi · lado: harai-goshi · tirando: uchi-mata)', kb(s.a2)],
    ['Finta · <i>en agarre:</i> seoi-nage / ura-nage (con cinturón) · <i>contra</i>', kb(s.a3)],
    ['Cortar agarre / bloquear / escapar', kb(s.def)]
  ].map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('');
  const touchRows = G.touch ? `<div><h3>Pantalla táctil</h3><table>
      <tr><td>Moverse / empujar</td><td>Joystick: toca y arrastra en la mitad izquierda</td></tr>
      <tr><td>Agarrar · <i>en agarre:</i> mejorar el agarre</td><td><kbd>Agarre</kbd></td></tr>
      <tr><td>Ashi-waza: o-soto · joystick al lado: de-ashi · hacia el rival: o-uchi</td><td><kbd>A</kbd></td></tr>
      <tr><td>Koshi-waza: o-goshi · al lado: harai-goshi · tirando: uchi-mata</td><td><kbd>B</kbd></td></tr>
      <tr><td>Seoi-nage · con cinturón: ura-nage · contras</td><td><kbd>C</kbd></td></tr>
      <tr><td>Cortar agarre / bloquear / escapar</td><td><kbd>Def</kbd></td></tr>
      <tr><td>Cada botón muestra la técnica que sale con la dirección que tengas</td><td></td></tr>
      <tr><td>Pausa y cámara</td><td>botones de arriba a la izquierda</td></tr>
      <tr><td>Girar la cámara</td><td>arrastra en la parte de arriba</td></tr></table></div>` : '';
  $('ctlBody').innerHTML = touchRows + (G.touch ? '' : `
    <div><h3>1 jugador</h3><table>${rows(S.solo)}</table></div>
    <div><h3>2 jugadores · Blanco</h3><table>${rows(S.p1)}</table></div>
    <div><h3>2 jugadores · Azul</h3><table>${rows(S.p2)}</table></div>
    <div><h3>Mando</h3><table>
      <tr><td>Moverse</td><td>Stick izquierdo / cruceta</td></tr>
      <tr><td>Agarre</td><td><kbd>LB</kbd> <kbd>RB</kbd></td></tr>
      <tr><td>Ashi-waza</td><td><kbd>A</kbd></td></tr>
      <tr><td>Koshi-waza</td><td><kbd>X</kbd></td></tr>
      <tr><td>Seoi-nage / ura-nage / finta</td><td><kbd>Y</kbd></td></tr>
      <tr><td>Cortar / bloquear</td><td><kbd>B</kbd></td></tr>
      <tr><td>Pausa</td><td><kbd>Start</kbd></td></tr></table></div>`) + `
    <div><h3>Kumikata (agarre)</h3><table>
      <tr><td>Nivel 1 · manga-solapa</td><td>ashi-waza y seoi-nage</td></tr>
      <tr><td>Nivel 2 · solapa alta</td><td>koshi-waza: o-goshi, harai-goshi, uchi-mata</td></tr>
      <tr><td>Nivel 3 · cinturón</td><td>ura-nage</td></tr>
      <tr><td>Si los dos suben a la vez, los agarres se anulan</td><td></td></tr>
      <tr><td>De-ashi-barai entra mejor si os estáis moviendo</td><td></td></tr></table></div>
    <div><h3>Newaza (suelo)</h3><table>
      <tr><td>Rival en tortuga: vuelta a osaekomi (mantén una dirección para el lado)</td><td>ashi-waza + dirección</td></tr>
      <tr><td>Rival en tortuga: estrangulación (okuri-eri-jime)</td><td>koshi-waza</td></tr>
      <tr><td>Rival en tortuga o en osaekomi: juji-gatame</td><td>seoi-nage</td></tr>
      <tr><td>Shime / kansetsu: machaca para que golpee el tatami</td><td>cualquier ataque</td></tr>
      <tr><td>Osaekomi: machaca para controlar</td><td>ashi-waza</td></tr>
      <tr><td>Soltar y levantarse</td><td>agarre</td></tr>
      <tr><td>Abajo: escapar (machacar), toketa, liberarse</td><td>cortar / escapar</td></tr>
      <tr><td>Abajo en tortuga: reversión</td><td>ashi-waza</td></tr>
      <tr><td>Abajo: contra la vuelta, empuja hacia la flecha</td><td>dirección</td></tr></table></div>
    <div><h3>Contraataques (kaeshi-waza)</h3><table>
      <tr><td>El rival entra de cadera o seoi y te da la espalda</td><td>ura-nage</td></tr>
      <tr><td>El rival entra con o-soto, o-uchi o de-ashi</td><td>gaeshi (le devuelves la técnica)</td></tr>
      <tr><td>Bloquear justo cuando entra: puede caer a cuatro apoyos y sigues en newaza</td><td>bloquear</td></tr>
      <tr><td>Antes de que te agarre: brazos rígidos</td><td>cortar agarre</td></tr></table></div>
    ` + (G.touch ? '' : `<div><h3>Cámara y partida</h3><table>
      <tr><td>Cambiar plano</td><td><kbd>C</kbd></td></tr>
      <tr><td>Girar la cámara</td><td><kbd>Q</kbd> <kbd>E</kbd> o arrastrar con el ratón</td></tr>
      <tr><td>Zoom</td><td>Rueda del ratón</td></tr>
      <tr><td>Pausa</td><td><kbd>Esc</kbd> <kbd>P</kbd></td></tr></table></div>`);
}
UI.openControlsFromPause = renderControls;

/* ---------- Mensajes ---------- */
let msgTimer = 0, toastTimer = 0;
UI.msg = function (text, sub, cls) {
  const m = $('msg');
  m.innerHTML = `<div class="m ${cls || ''}">${esc(text)}${sub ? `<small>${esc(sub)}</small>` : ''}</div>`;
  clearTimeout(msgTimer);
  msgTimer = setTimeout(() => { m.innerHTML = ''; }, 1900);
};
UI.toast = function (text) {
  const t = $('toast');
  t.textContent = text; t.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('on'), 1300);
};

/* ---------- HUD ---------- */
function fmt(s) { if (!isFinite(s)) return '∞'; s = Math.ceil(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
const hudEls = {};
// Texto del marcador de un judoka: IPPON, número de waza-ari o 0
G.scoreText = (m, i) => (m.ipponBy === i ? 'IPPON' : m.wz[i] ? m.wz[i] + ' W' : '0');
UI.setupHud = function (m) {
  const set = (id, f) => { const el = $(id); el.querySelector('b').textContent = f.info.name; el.querySelector('span').textContent = f.info.country || ''; };
  set('bR', m.f[0]); set('bB', m.f[1]);
  hudEls.sR = $('bR').querySelector('.sc'); hudEls.sB = $('bB').querySelector('.sc');
  hudEls.stR = $('mR').querySelector('.bar i'); hudEls.stB = $('mB').querySelector('.bar i');
  hudEls.pR = $('mR').querySelectorAll('.pas i'); hudEls.pB = $('mB').querySelectorAll('.pas i');
  $('hintR').classList.toggle('hidden', m.mode !== 'duo');
  $('tip').classList.toggle('hidden', m.mode !== 'train');
  if (G.tutor) G.tutor.show(!!m.tutor);
  $('hud').classList.toggle('tutor', !!m.tutor);
  UI.lastHint = ['', ''];
  UI.tipIdx = -1; UI.tipT = 0;
  UI.camLabel();
};
UI.camLabel = () => { $('cam').textContent = 'Cámara: ' + G.camModeName() + (G.touch ? '' : ' (C)'); };

const TIPS = s => [
  `Muévete con ${G.touch ? 'el joystick (toca y arrastra a la izquierda)' : G.keyName(s.up[0]) + G.keyName(s.left[0]) + G.keyName(s.down[0]) + G.keyName(s.right[0])}. La cámara te deja a la izquierda: derecha es hacia el rival.`,
  `${G.keyName(s.grab[0])}: agarra al rival (kumikata). Púlsalo otra vez para subir el agarre: solapa alta y luego cinturón.`,
  `En el agarre, ${G.keyName(s.a1[0])} es ashi-waza: o-soto-gari. Con la dirección al lado sale de-ashi-barai y hacia el rival o-uchi-gari.`,
  `${G.keyName(s.a2[0])} es koshi-waza (necesita solapa alta): o-goshi. Al lado: harai-goshi. Tirando hacia atrás: uchi-mata.`,
  `${G.keyName(s.a3[0])} en el agarre: seoi-nage. Con agarre de cinturón sale ura-nage, el suplex del judo.`,
  `Una proyección limpia es IPPON y gana el combate. Si no cae del todo de espaldas es waza-ari: dos waza-ari también ganan.`,
  `Si el rival entra de cadera o de seoi, por un instante te da la espalda: ${G.keyName(s.a3[0])} = ura-nage de contra.`,
  `${G.keyName(s.def[0])} justo cuando el rival entra = bloqueo. A veces cae a cuatro apoyos y sigues en newaza.`,
  `Newaza, rival en tortuga: ${G.keyName(s.a1[0])} + dirección = vuelta a osaekomi, ${G.keyName(s.a2[0])} estrangulación, ${G.keyName(s.a3[0])} juji-gatame.`,
  `Osaekomi: 10 s = waza-ari, 20 s = ippon. Si te inmovilizan, machaca ${G.keyName(s.def[0])} para el toketa.`,
  `Shime-waza y juji-gatame: machaca para ganar la barra. Si se llena, el rival golpea el tatami (maitta) = ippon.`,
  `Huir, no atacar o salir del área se castiga con shido. Tres shidos = hansoku-make (derrota).`
];

// Cada ayuda: [tecla, texto, activa, botón]. El botón permite iluminar la tecla al pulsarla.
function hintsFor(m, i) {
  const f = m.f[i], o = m.f[1 - i], it = m.inter, c = f.ctrl;
  if (!c.human || m.phase !== 'live') return null;
  const K = b => c.label(b);
  const mv = c.scheme === 'p2' ? '←↑↓→' : G.touch ? 'Joystick' : 'WASD';
  const short = k => G.MOVES[k].label;
  if (!it) {
    return [[mv, 'Moverse', 1, 'mv'], [K('grab'), 'Agarrar', 1, 'grab'], [K('a1'), 'Agarrar', 1, 'a1'], [K('a2'), 'Agarrar', 1, 'a2'], [K('a3'), 'Finta', 1, 'a3'], [K('def'), 'Cortar agarre', 1, 'def']];
  }
  if (it.type === 'clinch') {
    const g = it.grip[f.idx], s = it.setup;
    if (s && s.by === o.idx && !s.ctr) {
      const def = G.MOVES[s.kind];
      if (def.back) return [[K('a3'), '¡Te da la espalda: URA-NAGE!', 1, 'a3'], [K('def'), 'Bloquear', 1, 'def']];
      if (def.cat === 'ashi') return [[K('a3'), '¡Gaeshi: devuélvela!', 1, 'a3'], [K('def'), 'Bloquear', 1, 'def']];
      return [[K('def'), '¡Bloquear!', 1, 'def']];
    }
    const d = G.dirOf(c.out, f.yaw);
    const t1 = G.throwFor('a1', d, g), t2 = G.throwFor('a2', d, g), t3 = G.throwFor('a3', d, g);
    return [[K('a1'), short(t1), 1, 'a1'], [K('a2'), short(t2), g >= 2, 'a2'], [K('a3'), short(t3), 1, 'a3'],
      [K('grab'), g < 3 ? 'Subir agarre' : 'Pelear agarre', 1, 'grab'], [K('def'), 'Bloquear', 1, 'def'], [mv + ' + botón', 'Cambia la técnica', 1, 'mv']];
  }
  if (it.type === 'ground') {
    const s = it.setup;
    if (it.top === f) return [[K('a1') + ' + ' + mv, 'Vuelta a osaekomi', 1, 'a1'], [K('a2'), 'Shime-waza', 1, 'a2'], [K('a3'), 'Juji-gatame', 1, 'a3'], [K('grab'), 'Soltar', 1, 'grab']];
    if (s) return [[UI.arrowFor(G.latAxis(it.frame), s.side), '¡HAZ BASE HACIA ESE LADO!', 1, 'mv']];
    return [[K('def'), 'Machaca: levantarse', 1, 'def'], [K('a1'), 'Reversión', 1, 'a1'], [mv, 'Base contra la vuelta', 1, 'mv']];
  }
  if (it.type === 'pin') {
    if (it.top === f) return [[K('a1'), 'Machaca: controlar', 1, 'a1'], [K('a3'), 'Juji-gatame', 1, 'a3'], [K('grab'), 'Soltar', 1, 'grab']];
    return [[K('def'), '¡MACHACA: TOKETA!', 1, 'def']];
  }
  if (it.type === 'sub') {
    if (it.top === f) return [[K('a1'), '¡MACHACA: APRIETA!', 1, 'a1']];
    return [[K('def'), '¡MACHACA: LIBÉRATE!', 1, 'def']];
  }
  return [];
}
// Flecha en pantalla para una dirección lateral del marco (según la cámara)
UI.arrowFor = function (lat, side) {
  const ca = G.camAxes(), vx = lat.x * side, vz = lat.z * side;
  const r = vx * ca.rx + vz * ca.rz, fw = vx * ca.fx + vz * ca.fz;
  return Math.abs(r) >= Math.abs(fw) ? (r > 0 ? '→' : '←') : (fw > 0 ? '↑' : '↓');
};
function renderHint(el, list, key) {
  const sig = list ? list.map(x => x.join('|')).join(';') : '';
  if (sig === key) return key;
  el.innerHTML = (list || []).map(([k, t, on, b]) => `<span class="k ${on === false ? 'off' : ''}" data-b="${b || ''}"><kbd>${esc(k)}</kbd> ${esc(t)}</span>`).join('');
  el.style.visibility = list && list.length ? 'visible' : 'hidden';
  el._keys = el.querySelectorAll('.k');
  return sig;
}
// Ilumina la tecla que se acaba de pulsar
function flashHint(el, ctrl) {
  if (!el._keys || !ctrl || !ctrl.human) return;
  const now = performance.now();
  for (const k of el._keys) {
    const b = k.dataset.b;
    const on = b === 'mv' ? ctrl.moving : (now - (ctrl.flash[b] || -1e9) < 170);
    if (on !== k._on) { k._on = on; k.classList.toggle('hit', on); }
  }
}
// Panel pequeño con el estado de la acción en curso
function statusBox(m) {
  const it = m.inter, el = $('act');
  let html = '';
  if (it && m.phase === 'live') {
    const col = f => f.idx === 0 ? 'r' : 'b';
    const bar = (cls, v, label) => `<div class="ab ${cls}"><span>${label}</span><div class="bar"><i style="width:${Math.round(Math.min(1, Math.max(0, v)) * 100)}%"></i></div></div>`;
    if (it.type === 'ground') {
      const s = it.setup;
      if (s) html = `<b>Vuelta <em>${UI.arrowFor(G.latAxis(it.frame), s.side)}</em></b>` + bar(col(it.bot), s.base / 0.1, 'Base');
      else html = `<b>Newaza · tortuga</b>` + bar(col(it.bot), it.esc, 'Escape') + bar(col(it.top), it.t / (m.tutor ? 30 : 7), 'Matte');
    } else if (it.type === 'sub') {
      html = `<b>${it.label}</b>` + bar(col(it.top), it.cA, 'Aprieta') + bar(col(it.bot), it.cD, 'Libera');
    } else if (it.type === 'clinch' && it.setup) {
      const s = it.setup, A = m.f[s.by];
      html = `<b>${G.MOVES[s.kind].label}${G.MOVES[s.kind].back ? ' · da la espalda' : ''}</b>` + bar(col(A), s.t / s.dur, 'Entrada');
    }
  }
  if (el._h !== html) { el._h = html; el.innerHTML = html; el.classList.toggle('hidden', !html); }
}

UI.update = function (m, dt) {
  if (!m || m.demo) return;
  $('clk').textContent = m.train ? '∞' : (m.golden ? '+' : '') + fmt(m.clock);
  $('clk').classList.toggle('gs', !!m.golden);
  if (m.tutor && G.tutor) G.tutor.update(m, dt);
  $('per').textContent = m.tutor ? 'Tutorial' : m.train ? 'Randori' : m.golden ? 'Golden Score' : 'Tiempo';
  const sc = (el, i) => {
    const ip = m.ipponBy === i, w = m.wz[i];
    const h = ip ? '<em>IPPON</em>' : `<small>W</small>${w}`;
    if (el._h !== h) { el._h = h; el.innerHTML = h; el.classList.toggle('ip', ip); }
  };
  sc(hudEls.sR, 0); sc(hudEls.sB, 1);
  hudEls.stR.style.width = m.f[0].stam + '%'; hudEls.stB.style.width = m.f[1].stam + '%';
  hudEls.pR.forEach((e, k) => { e.classList.toggle('on', m.shidos[0] > k); e.classList.toggle('hk', m.shidos[0] >= 3); });
  hudEls.pB.forEach((e, k) => { e.classList.toggle('on', m.shidos[1] > k); e.classList.toggle('hk', m.shidos[1] >= 3); });
  // agarre
  const it = m.inter;
  const grip = $('grip');
  if (it && it.type === 'clinch' && m.phase === 'live') {
    grip.classList.remove('hidden');
    const g = i => `<div class="g ${i ? 'b' : 'r'}"><span>${G.GRIP_NAMES[it.grip[i]]}</span><span class="pip">${[1, 2, 3].map(k => `<i class="${it.grip[i] >= k ? 'on' : ''}"></i>`).join('')}</span></div>`;
    const html = g(0) + g(1);
    if (grip._h !== html) { grip.innerHTML = html; grip._h = html; }
  } else grip.classList.add('hidden');
  // osaekomi
  const pb = $('pinbox');
  if (it && it.type === 'pin' && m.phase === 'live') {
    pb.classList.remove('hidden');
    pb.querySelector('b').textContent = 'Osaekomi · ' + Math.floor(it.t) + ' s';
    pb.querySelector('.fall i').style.width = Math.min(100, it.t / 20 * 100) + '%';
    pb.querySelector('.esc i').style.width = Math.min(100, it.esc * 100) + '%';
    const human = it.bot.ctrl.human;
    pb.querySelector('small').textContent = human ? `¡Machaca ${it.bot.ctrl.label('def')} para escapar! 10 s = waza-ari · 20 s = ippon` : it.top.ctrl.human ? `${it.hold} · 10 s = waza-ari · 20 s = ippon` : it.hold;
  } else pb.classList.add('hidden');
  // ayudas
  if (G.touchUI) G.touchUI.update(hintsFor(m, 0));
  else { UI.lastHint[0] = renderHint($('hintL'), hintsFor(m, 0), UI.lastHint[0]); flashHint($('hintL'), m.f[0].ctrl); }
  if (m.mode === 'duo') { UI.lastHint[1] = renderHint($('hintR'), hintsFor(m, 1), UI.lastHint[1]); flashHint($('hintR'), m.f[1].ctrl); }
  statusBox(m);
  // consejos de entrenamiento
  if (m.train && !m.tutor) {
    UI.tipT -= dt;
    if (UI.tipT <= 0) {
      const tips = TIPS(m.f[0].ctrl.s);
      UI.tipIdx = (UI.tipIdx + 1) % tips.length; UI.tipT = 7;
      $('tip').textContent = tips[UI.tipIdx];
    }
  }
};

/* ---------- Resultado ---------- */
UI.result = function (m, cfg) {
  const w = m.result.winner, solo = m.mode === 'solo';
  const youWin = w === 0;
  let title = m.mode === 'duo' ? (w === 0 ? 'Gana Blanco' : 'Gana Azul') : (youWin ? '¡Victoria!' : 'Derrota');
  const method = { ippon: 'por ippon', osae: 'por ippon (osaekomi)', maitta: 'por ippon (maitta)', awasete: 'por waza-ari awasete ippon', points: 'por waza-ari', golden: 'en el golden score', hansoku: 'por hansoku-make' }[m.result.method];
  let champion = false;
  if (cfg.kind === 'ladder' && youWin) {
    const before = UI.save.beaten.length;
    if (!UI.save.beaten.includes(cfg.rung)) UI.save.beaten.push(cfg.rung);
    UI.save.ladder = Math.max(UI.save.ladder, cfg.rung + 1);
    UI.persist();
    if (before < G.ROSTER.length && UI.save.beaten.length === G.ROSTER.length) { title = '¡Campeón del torneo!'; champion = true; }
    UI.selRung = firstOpen();
  }
  $('resTitle').textContent = title;
  $('resTitle').style.color = m.mode === 'duo' ? (w === 0 ? '#f4f6fb' : '#6c9dff') : (youWin ? 'var(--gold)' : '#c9cfdc');
  $('resMethod').textContent = (m.f[w].info.name === 'Tú' ? 'Ganas ' : m.f[w].info.name + ' gana ') + method + (m.result.label && m.result.method !== 'points' ? ' · ' + m.result.label : '');
  $('resR').textContent = G.scoreText(m, 0); $('resB').textContent = G.scoreText(m, 1);
  const s = m.stats[0];
  $('resStats').textContent = solo ? `Tus ataques: ${s.att} · proyecciones: ${s.thr} (ippon: ${s.ippon}) · osaekomi: ${s.osae} · shime/kansetsu: ${s.sub} · shidos: ${m.shidos[0]}` : '';
  const btns = [];
  if (cfg.kind === 'ladder') {
    if (youWin && UI.save.beaten.length < G.ROSTER.length) btns.push(['Siguiente rival', () => { const n = firstOpen(); G.startMatch({ mode: 'solo', kind: 'ladder', level: G.ROSTER[n].lv, opp: G.ROSTER[n], rung: n }); }]);
    else btns.push([youWin ? 'Revancha' : 'Revancha', () => G.startMatch(cfg)]);
    btns.push(['Elegir rival', () => { G.toMenu(); renderLadder(); UI.show('ladder'); }]);
  } else btns.push(['Revancha', () => G.startMatch(cfg)]);
  btns.push(['Menú', () => G.toMenu()]);
  $('resBtns').innerHTML = btns.map((b, i) => `<button class="btn ${i ? 'ghost' : ''}" data-i="${i}">${esc(b[0])}</button>`).join('');
  $('resBtns').querySelectorAll('button').forEach(b => b.addEventListener('click', () => { G.audio.click(); btns[+b.dataset.i][1](); }));
  UI.hud(false);
  UI.show('result');
  if (youWin || m.mode === 'duo') G.audio.playSong('win');
};
})();

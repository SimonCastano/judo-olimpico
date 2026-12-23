/* Técnicas a dos cuerpos: fotogramas clave del atacante (a) y del defensor (d) en un marco local.
   Cada cuerpo: [x, y, z, guiñada, cabeceo, alabeo, giro-propio, pose]. Ángulos en grados.
   Marco: atacante en el origen mirando a +Z. */
(function () {
'use strict';
const G = window.G;

// Configuraciones estándar
G.STD = {
  // newaza: el de abajo en tortuga (a cuatro apoyos), el de arriba a su lado
  ground: { d: [0, 0.52, 0, 0, 0, 0, 0, 'allFours'], a: [0.3, 0.52, -0.32, -10, 0, 0, 0, 'topRide'] },
  // osaekomi (inmovilización): el de abajo de espaldas, el de arriba cruzado sobre su pecho
  pin: { d: [0, 0.14, 0, 180, -90, 0, 0, 'onBack'], a: [0.36, 0.31, 0.3, -90, 72, 0, 0, 'pinTop'] },
  // shime-waza por la espalda sobre la tortuga
  choke: { d: [0, 0.52, 0, 0, 0, 0, 0, 'turtleChoked'], a: [0, 0.55, -0.34, 0, 0, 0, 0, 'chokeTop'] },
  // juji-gatame
  juji: { d: [0, 0.15, 0, 180, -90, 0, 0, 'armBar'], a: [0.4, 0.15, 0.47, -90, -90, 0, 0, 'jujiTori'] }
};
const D2 = Math.PI / 180;
// Coloca una configuración estándar (relativa al de abajo) dentro del marco de una técnica
function rel(cfg, x, z, yaw) {
  const r = yaw * D2, c = Math.cos(r), sn = Math.sin(r);
  return [x + cfg[0] * c + cfg[2] * sn, cfg[1], z - cfg[0] * sn + cfg[2] * c, cfg[3] + yaw, cfg[4], cfg[5], cfg[6], cfg[7]];
}
// Espejo de una configuración (izquierda <-> derecha), con la pose reflejada
function mir(c) { return [-c[0], c[1], c[2], -c[3], c[4], -c[5], -c[6], G.mirrorPose(c[7])]; }
function mirrorMove(def, extra) {
  return Object.assign({}, def, extra || {}, { kf: def.kf.map(k => Object.assign({}, k, { a: mir(k.a), d: mir(k.d) })) });
}
G.STD.jujiM = { d: mir(G.STD.juji.d), a: mir(G.STD.juji.a) };
G.STD.pinM = { d: G.STD.pin.d, a: mir(G.STD.pin.a) };
G.relCfg = rel; G.mirCfg = mir;

const M = (G.MOVES = {});


/* ---------------- Nage-waza (proyecciones) ----------------
   throw: true  → puntúa (ippon o waza-ari según la calidad)
   ippon: probabilidad base de que sea ippon · back: da la espalda al entrar (permite el ura-nage de contra)
   cat: ashi (pierna) · koshi (cadera) · te (brazo) · sutemi (sacrificio) */

// Seoi-nage: carga al rival sobre la espalda tirando de la manga
M.seoiNage = {
  label: 'Seoi-nage', throw: true, ippon: 0.36, back: true, cat: 'te', dur: 1.65, slow: [0.42, 0.62], big: true,
  end: { type: 'pin', top: 'a', at: [0.05, -0.62], yaw: 0 },
  kf: [
    { t: 0, a: [0, 0.82, 0, 0, 0, 0, 0, 'clinch1'], d: [0, 0.82, 0.62, 180, 0, 0, 0, 'clinch1'] },
    { t: 0.16, a: [0.05, 0.74, 0.25, 90, 0, 0, 0, 'turnIn'], d: [0, 0.85, 0.66, 180, 8, 0, 0, 'grabbedArm'], ev: 'grip' },
    { t: 0.32, a: [0.02, 0.62, 0.38, 175, 8, 0, 0, 'armLoad'], d: [0, 0.92, 0.72, 180, 28, 0, 0, 'overBack'], ev: 'gruntA' },
    { t: 0.5, a: [0, 0.47, 0.36, 180, 22, 0, 0, 'armDrop'], d: [0.04, 1.32, 0.42, 180, 110, 0, 0, 'flying'], ev: 'whoosh' },
    { t: 0.66, a: [0, 0.45, 0.32, 180, 32, 0, 0, 'armDrop'], d: [0.05, 0.95, -0.15, 180, 200, 0, 0, 'flying'] },
    { t: 0.78, a: [0, 0.46, 0.3, 180, 25, 0, 0, 'armDrop'], d: [0.05, 0.17, -0.6, 180, 270, 0, 0, 'onBack'], ev: 'slamBig' },
    { t: 1, a: [0.41, 0.31, -0.32, 270, 72, 0, 0, 'pinTop'], d: [0.05, 0.15, -0.62, 180, 270, 0, 0, 'onBack'] }
  ]
};

// O-goshi: gran cadera, el brazo rodea la espalda del rival
M.oGoshi = {
  label: 'O-goshi', throw: true, ippon: 0.34, back: true, cat: 'koshi', dur: 1.6, slow: [0.42, 0.62], big: true,
  end: { type: 'pin', top: 'a', at: [-0.35, -0.57], yaw: 20 },
  kf: [
    { t: 0, a: [0, 0.82, 0, 0, 0, 0, 0, 'clinch2'], d: [0, 0.82, 0.62, 180, 0, 0, 0, 'clinch2'] },
    { t: 0.16, a: [-0.05, 0.72, 0.3, -100, 0, 0, 0, 'hipIn'], d: [0, 0.85, 0.64, 180, 10, 0, 0, 'grabbedArm'], ev: 'grip' },
    { t: 0.34, a: [-0.08, 0.66, 0.42, -170, 12, 0, 0, 'hipLoad'], d: [0.02, 0.98, 0.62, 180, 30, -10, 0, 'overHip'], ev: 'gruntA' },
    { t: 0.52, a: [-0.08, 0.6, 0.4, -175, 24, -10, 0, 'hipThrow'], d: [-0.15, 1.25, 0.35, 190, 110, -35, 0, 'flying'], ev: 'whoosh' },
    { t: 0.68, a: [-0.08, 0.56, 0.36, -175, 28, -10, 0, 'hipThrow'], d: [-0.3, 0.85, -0.15, 200, 200, -25, 0, 'flying'] },
    { t: 0.8, a: [-0.05, 0.55, 0.3, -175, 22, 0, 0, 'hipThrow'], d: [-0.35, 0.17, -0.55, 200, 270, 0, 0, 'onBack'], ev: 'slamBig' },
    { t: 1, a: [0.08, 0.31, -0.43, -70, 72, 0, 0, 'pinTop'], d: [-0.35, 0.15, -0.57, 200, 270, 0, 0, 'onBack'] }
  ]
};

// Harai-goshi: la cadera entra y la pierna barre hacia atrás las dos piernas del rival
M.haraiGoshi = {
  label: 'Harai-goshi', throw: true, ippon: 0.4, back: true, cat: 'koshi', dur: 1.6, slow: [0.42, 0.64], big: true,
  end: M.oGoshi.end,
  kf: M.oGoshi.kf.map((k, i) => {
    const o = Object.assign({}, k, { a: k.a.slice(), d: k.d.slice() });
    if (i === 3) { o.a[7] = 'haraiSweep'; o.d = [-0.12, 1.38, 0.3, 190, 120, -40, 0, 'flying']; }
    if (i === 4) { o.a[7] = 'haraiSweep'; o.a[4] = 34; }
    return o;
  })
};

// Uchi-mata: la pierna sube entre las piernas del rival
M.uchiMata = {
  label: 'Uchi-mata', throw: true, ippon: 0.44, back: true, cat: 'koshi', dur: 1.55, slow: [0.4, 0.62], big: true,
  end: { type: 'pin', top: 'a', at: [-0.35, -0.57], yaw: 20 },
  kf: [
    { t: 0, a: [0, 0.82, 0, 0, 0, 0, 0, 'clinch2'], d: [0, 0.82, 0.62, 180, 0, 0, 0, 'clinch2'], ev: 'grip' },
    { t: 0.14, a: [-0.05, 0.74, 0.25, -100, 0, 0, 0, 'hipIn'], d: [0, 0.8, 0.58, 180, 15, 0, 0, 'overHip'], ev: 'gruntA' },
    { t: 0.32, a: [-0.08, 0.68, 0.38, -170, 14, 0, 0, 'hipLoad'], d: [0.02, 1.02, 0.55, 180, 40, -10, 0, 'overHip'] },
    { t: 0.5, a: [-0.08, 0.66, 0.4, -175, 30, -10, 0, 'uchiLift'], d: [-0.15, 1.35, 0.35, 190, 115, -35, 0, 'flying'], ev: 'whoosh' },
    { t: 0.68, a: [-0.08, 0.6, 0.36, -175, 38, -10, 0, 'uchiLift'], d: [-0.3, 0.9, -0.15, 200, 200, -25, 0, 'flying'] },
    { t: 0.8, a: [-0.05, 0.55, 0.3, -175, 22, 0, 0, 'hipThrow'], d: [-0.35, 0.17, -0.55, 200, 270, 0, 0, 'onBack'], ev: 'slamBig' },
    { t: 1, a: [0.08, 0.31, -0.43, -70, 72, 0, 0, 'pinTop'], d: [-0.35, 0.15, -0.57, 200, 270, 0, 0, 'onBack'] }
  ]
};

// Ura-nage: abrazado a la cintura, se lanza al rival hacia atrás por encima del hombro (el "suplex" del judo)
M.uraNage = {
  label: 'Ura-nage', throw: true, ippon: 0.5, cat: 'sutemi', dur: 1.9, slow: [0.4, 0.66], big: true,
  end: { type: 'pin', top: 'a', at: [0, -1.1], yaw: 0 },
  kf: [
    { t: 0, a: [0, 0.82, 0, 0, 0, 0, 0, 'clinch3'], d: [0, 0.84, 0.55, 180, 0, 0, 0, 'bodyLocked'] },
    { t: 0.15, a: [0, 0.66, 0.1, 0, -4, 0, 0, 'suplexDip'], d: [0, 0.84, 0.48, 180, 6, 0, 0, 'bodyLocked'], ev: 'grip' },
    { t: 0.32, a: [0, 0.88, 0.05, 0, -18, 0, 0, 'suplexLift'], d: [0, 1.22, 0.3, 180, -8, 0, 0, 'lifted'], ev: 'gruntA' },
    { t: 0.5, a: [0, 0.78, -0.05, 0, -60, 0, 0, 'suplexArch'], d: [0, 1.6, -0.12, 180, 85, 0, 0, 'flying'], ev: 'whoosh' },
    { t: 0.64, a: [0, 0.5, -0.15, 0, -95, 0, 0, 'archBridge'], d: [0, 1.15, -0.72, 180, 175, 0, 0, 'flying'] },
    { t: 0.76, a: [0, 0.32, -0.25, 0, -98, 0, 0, 'archBridge'], d: [0, 0.17, -1.1, 180, 270, 0, 0, 'onBack'], ev: 'slamHuge' },
    { t: 0.88, a: [0.25, 0.3, -0.55, 0, -90, 0, -90, 'onBack'], d: [0, 0.15, -1.1, 180, 270, 0, 0, 'onBack'] },
    { t: 1, a: [0.36, 0.31, -0.8, -90, 72, 0, 0, 'pinTop'], d: [0, 0.15, -1.1, 180, 270, 0, 0, 'onBack'] }
  ]
};

// Ura-nage de contra (kaeshi-waza): el rival entra de cadera o seoi y da la espalda
M.uraNageCtr = {
  label: 'Ura-nage (contra)', throw: true, ippon: 0.42, cat: 'sutemi', dur: 1.85, slow: [0.38, 0.66], big: true,
  end: { type: 'pin', top: 'a', at: [0, -1.1], yaw: 0 },
  kf: [
    { t: 0, a: [0, 0.82, 0, 0, 0, 0, 0, 'clinch2'], d: [0, 0.74, 0.4, 180, 0, 0, 180, 'hipIn'], ev: 'grip' },
    { t: 0.15, a: [0, 0.66, 0.08, 0, -4, 0, 0, 'suplexDip'], d: [0, 0.84, 0.4, 180, 6, 0, 180, 'lifted'], ev: 'gruntA' },
    { t: 0.32, a: [0, 0.88, 0.05, 0, -18, 0, 0, 'suplexLift'], d: [0, 1.22, 0.3, 180, -8, 0, 180, 'lifted'] },
    { t: 0.5, a: [0, 0.78, -0.05, 0, -60, 0, 0, 'suplexArch'], d: [0, 1.6, -0.12, 180, 85, 0, 230, 'flying'], ev: 'whoosh' },
    { t: 0.64, a: [0, 0.5, -0.15, 0, -95, 0, 0, 'archBridge'], d: [0, 1.15, -0.72, 180, 175, 0, 300, 'flying'] },
    { t: 0.76, a: [0, 0.32, -0.25, 0, -98, 0, 0, 'archBridge'], d: [0, 0.17, -1.1, 180, 270, 0, 360, 'onBack'], ev: 'slamHuge' },
    { t: 0.88, a: [0.25, 0.3, -0.55, 0, -90, 0, -90, 'onBack'], d: [0, 0.15, -1.1, 180, 270, 0, 360, 'onBack'] },
    { t: 1, a: [0.36, 0.31, -0.8, -90, 72, 0, 0, 'pinTop'], d: [0, 0.15, -1.1, 180, 270, 0, 360, 'onBack'] }
  ]
};

// O-soto-gari: paso al lado y siega la pierna desde fuera; el rival cae de espaldas
(function () {
  const P0 = rel(G.STD.pin.d, 0, 1.3, 0), A0 = rel(G.STD.pin.a, 0, 1.3, 0);
  M.oSotoGari = {
    label: 'O-soto-gari', throw: true, ippon: 0.38, cat: 'ashi', dur: 1.45, slow: [0.3, 0.52], big: true,
    end: { type: 'pin', top: 'a', at: [0, 1.3], yaw: 0 },
    kf: [
      { t: 0, a: [0, 0.82, 0, 0, 0, 0, 0, 'clinch1'], d: [0, 0.82, 0.62, 180, 0, 0, 0, 'clinch1'], ev: 'grip' },
      { t: 0.18, a: [0.18, 0.82, 0.28, 0, 4, 0, 0, 'osotoStep'], d: [0, 0.84, 0.64, 180, -10, 0, 0, 'grabbedArm'], ev: 'gruntA' },
      { t: 0.36, a: [0.16, 0.84, 0.36, 0, 18, 0, 0, 'osotoReap'], d: [0.04, 0.95, 0.78, 180, -42, 0, 0, 'falling'], ev: 'whoosh' },
      { t: 0.54, a: [0.12, 0.72, 0.55, 0, 30, 0, 0, 'osotoReap'], d: [0.02, 0.55, 1.06, 180, -76, 0, 0, 'falling'] },
      { t: 0.68, a: [0.2, 0.52, 0.82, 0, 38, 0, 0, 'diveTop'], d: [0, 0.17, 1.3, 180, -90, 0, 0, 'onBack'], ev: 'slamBig' },
      { t: 1, a: A0, d: P0 }
    ]
  };
  // O-uchi-gari: engancha la pierna por dentro y empuja hacia atrás; tori cae encima
  M.oUchiGari = {
    label: 'O-uchi-gari', throw: true, ippon: 0.24, cat: 'ashi', dur: 1.35,
    end: { type: 'pin', top: 'a', at: [0, 1.3], yaw: 0 },
    kf: [
      { t: 0, a: [0, 0.82, 0, 0, 0, 0, 0, 'clinch1'], d: [0, 0.82, 0.62, 180, 0, 0, 0, 'clinch1'], ev: 'grip' },
      { t: 0.18, a: [0.02, 0.78, 0.24, 0, 8, 0, 0, 'ouchiHook'], d: [0, 0.84, 0.66, 180, -10, 0, 0, 'grabbedArm'], ev: 'gruntA' },
      { t: 0.42, a: [0, 0.66, 0.55, 0, 25, 0, 0, 'drive'], d: [0, 0.72, 1.0, 180, -55, 0, 0, 'falling'], ev: 'whoosh' },
      { t: 0.62, a: [0, 0.46, 0.9, 0, 45, 0, 0, 'diveTop'], d: [0, 0.17, 1.3, 180, -90, 0, 0, 'onBack'], ev: 'slam' },
      { t: 0.8, a: [0.2, 0.42, 1.25, -40, 60, 0, 0, 'pinTop'], d: [0, 0.15, 1.3, 180, -90, 0, 0, 'onBack'] },
      { t: 1, a: A0, d: P0 }
    ]
  };
  // De-ashi-barai: barre el pie adelantado del rival en el momento justo; cae de lado
  const P1 = rel(G.STD.pin.d, -0.45, 0.95, 25), A1 = rel(G.STD.pin.a, -0.45, 0.95, 25);
  M.deAshiBarai = {
    label: 'De-ashi-barai', throw: true, ippon: 0.2, cat: 'ashi', dur: 1.3,
    end: { type: 'pin', top: 'a', at: [-0.45, 0.95], yaw: 25 },
    kf: [
      { t: 0, a: [0, 0.82, 0, 0, 0, 0, 0, 'clinch1'], d: [0, 0.82, 0.62, 180, 0, 0, 0, 'clinch1'], ev: 'grip' },
      { t: 0.2, a: [0, 0.84, 0.06, 15, 0, 0, 0, 'sweepL'], d: [0, 0.86, 0.62, 180, 0, -8, 0, 'slHop'], ev: 'gruntA' },
      { t: 0.4, a: [-0.05, 0.84, 0.1, 22, 0, 0, 0, 'sweepL'], d: [-0.25, 0.78, 0.72, 195, -32, -35, 0, 'falling'], ev: 'whoosh' },
      { t: 0.6, a: [-0.12, 0.6, 0.42, 30, 30, 0, 0, 'diveTop'], d: [-0.45, 0.17, 0.95, 205, -90, 0, 0, 'onBack'], ev: 'slam' },
      { t: 1, a: A1, d: P1 }
    ]
  };
})();

/* ---------------- Sin puntuación ---------------- */
// Bloqueo: el lanzamiento no entra, el atacante cae a cuatro apoyos y el defensor sigue en newaza
M.throwCounter = {
  label: 'Bloqueo', dur: 1.1, scorer: 'd',
  end: { type: 'ground', top: 'd', at: [0.03, 0.25], yaw: 180 },
  kf: [
    { t: 0, a: [0, 0.82, 0, 0, 0, 0, 0, 'clinch1'], d: [0, 0.82, 0.62, 180, 0, 0, 0, 'clinch1'] },
    { t: 0.25, a: [0.03, 0.72, 0.28, 120, 0, 0, 0, 'turnIn'], d: [0, 0.8, 0.75, 180, 0, 0, 0, 'block'], ev: 'grip' },
    { t: 0.5, a: [0.03, 0.5, 0.3, 175, 20, 0, 0, 'armDrop'], d: [0, 0.62, 0.85, 180, 0, 0, 0, 'block'], ev: 'gruntD' },
    { t: 0.72, a: [0.03, 0.5, 0.25, 180, 0, 0, 0, 'allFours'], d: [0, 0.45, 0.75, 180, 0, 0, 0, 'sprawl'], ev: 'thud' },
    { t: 1, a: [0.03, 0.52, 0.25, 180, 0, 0, 0, 'allFours'], d: [-0.27, 0.52, 0.57, 170, 0, 0, 0, 'topRide'] }
  ]
};

// Reversión desde abajo en la tortuga: se sale y queda encima (sin puntos)
M.switchRev = {
  label: 'Reversión', dur: 1.0, ground: true,
  end: { type: 'ground', top: 'a', at: [0.25, -0.25], yaw: 0 },
  kf: [
    { t: 0, a: [0, 0.52, 0, 0, 0, 0, 0, 'allFours'], d: [0.3, 0.52, -0.32, -10, 0, 0, 0, 'topRide'] },
    { t: 0.3, a: [0.1, 0.42, -0.05, 40, 0, 0, 0, 'sitOut'], d: [0.3, 0.5, -0.25, -10, 0, 0, 0, 'topRide'], ev: 'gruntA' },
    { t: 0.6, a: [0.45, 0.5, -0.45, 120, 0, 0, 0, 'gutLock'], d: [0.25, 0.5, -0.25, 0, 0, 0, 0, 'allFours'], ev: 'grip' },
    { t: 1, a: [0.55, 0.52, -0.57, 350, 0, 0, 0, 'topRide'], d: [0.25, 0.52, -0.25, 0, 0, 0, 0, 'allFours'] }
  ]
};

// Vuelta desde la tortuga hasta el osaekomi. turnL: el rival rueda hacia -x; turnR es el espejo
M.turnL = {
  label: 'Vuelta a osaekomi', dur: 1.25, ground: true, hold: 'Yoko-shiho-gatame',
  end: { type: 'pin', top: 'a', at: [-0.3, 0.05], yaw: 0 },
  kf: [
    { t: 0, a: [0.3, 0.52, -0.32, -10, 0, 0, 0, 'topRide'], d: [0, 0.52, 0, 0, 0, 0, 0, 'allFours'] },
    { t: 0.25, a: [0.3, 0.55, -0.12, -25, 8, 0, 0, 'nelson'], d: [0, 0.48, 0, 0, 10, 0, 0, 'allFours'], ev: 'grip' },
    { t: 0.5, a: [0.28, 0.55, 0.0, -40, 15, 0, 0, 'nelson'], d: [-0.05, 0.45, 0, 0, 5, 45, 0, 'allFours'], ev: 'gruntA' },
    { t: 0.75, a: [0.3, 0.45, 0.15, -70, 40, 0, 0, 'pinTop'], d: [-0.22, 0.32, 0.05, 0, 0, 135, 0, 'tuck'] },
    { t: 1, a: [0.06, 0.31, 0.35, -90, 72, 0, 0, 'pinTop'], d: [-0.3, 0.2, 0.05, 0, 0, 180, 0, 'tuck'], ev: 'thud' }
  ]
};
M.turnR = mirrorMove(M.turnL, { end: { type: 'pin', top: 'a', at: [0.3, 0.05], yaw: 0, side: -1 } });

// Juji-gatame rodando desde la tortuga: el rival queda de espaldas con el brazo estirado
M.jujiRoll = {
  label: 'Juji-gatame', dur: 1.5, ground: true, slow: [0.42, 0.6],
  end: { type: 'sub', sub: 'kansetsu', top: 'a', at: [0, 0], yaw: 0, side: 1 },
  kf: [
    { t: 0, a: [0.3, 0.52, -0.32, -10, 0, 0, 0, 'topRide'], d: [0, 0.52, 0, 0, 0, 0, 0, 'allFours'] },
    { t: 0.25, a: [0.42, 0.48, 0.12, -80, 0, 0, 0, 'spin'], d: [0, 0.5, 0, 0, 0, 12, 0, 'allFours'], ev: 'grip' },
    { t: 0.5, a: [0.45, 0.4, 0.32, -90, -30, 0, 0, 'tuck'], d: [0.04, 0.32, 0, 0, 0, 180, 0, 'tuck'], ev: 'gruntA' },
    { t: 0.75, a: [0.42, 0.2, 0.45, -90, -75, 0, 0, 'jujiTori'], d: [0.02, 0.2, 0, 0, -60, 180, 0, 'onBack'], ev: 'thud' },
    { t: 1, a: G.STD.juji.a, d: [0, 0.15, 0, 0, -90, 180, 0, 'armBar'] }
  ]
};
// Juji-gatame desde el osaekomi: tori se sienta, pasa la pierna y se tumba
M.jujiPin = {
  label: 'Juji-gatame', dur: 1.25, ground: true,
  end: { type: 'sub', sub: 'kansetsu', top: 'a', at: [0, 0], yaw: 0, side: 1 },
  kf: [
    { t: 0, a: G.STD.pin.a, d: G.STD.pin.d },
    { t: 0.3, a: [0.4, 0.45, 0.35, -90, 10, 0, 0, 'spin'], d: [0, 0.15, 0, 180, -90, 0, 0, 'onBack'], ev: 'grip' },
    { t: 0.6, a: [0.42, 0.3, 0.45, -90, -40, 0, 0, 'tuck'], d: [0, 0.15, 0, 180, -90, 0, 0, 'armBar'], ev: 'gruntA' },
    { t: 1, a: G.STD.juji.a, d: G.STD.juji.d, ev: 'thud' }
  ]
};
M.jujiPinM = mirrorMove(M.jujiPin, { end: { type: 'sub', sub: 'kansetsu', top: 'a', at: [0, 0], yaw: 0, side: -1 } });

// Normaliza: resuelve poses en resultados cacheados
for (const k in M) {
  M[k].key = k;
  for (const f of M[k].kf) { f.aRes = null; f.dRes = null; }
}

function ease(x) { return x * x * (3 - 2 * x); }

// Muestra una técnica en u (0..1). Devuelve transformaciones locales y pose mezclada de cada cuerpo.
G.sampleMove = function (def, u, out) {
  const kf = def.kf;
  let i = 0;
  while (i < kf.length - 2 && u > kf[i + 1].t) i++;
  const k0 = kf[i], k1 = kf[i + 1];
  const e = ease(THREE.MathUtils.clamp((u - k0.t) / Math.max(1e-4, k1.t - k0.t), 0, 1));
  out = out || { a: { p: new THREE.Vector3(), r: [0, 0, 0, 0], pose: null }, d: { p: new THREE.Vector3(), r: [0, 0, 0, 0], pose: null } };
  for (const w of ['a', 'd']) {
    const A = k0[w], B = k1[w];
    out[w].p.set(A[0] + (B[0] - A[0]) * e, A[1] + (B[1] - A[1]) * e, A[2] + (B[2] - A[2]) * e);
    for (let j = 0; j < 4; j++) out[w].r[j] = A[3 + j] + (B[3 + j] - A[3 + j]) * e;
    out[w].pose = G.blendPose(G.poseRes(A[7]), G.poseRes(B[7]), e, out[w].pose || undefined);
  }
  out.seg = i;
  return out;
};
})();

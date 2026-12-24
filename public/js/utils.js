'use strict';
// Funções utilitárias

const $ = (id) => document.getElementById(id);
const rnd = (a, b) => a + Math.random() * (b - a),
  pick = (a) => a[(Math.random() * a.length) | 0],
  clamp = (v, a, b) => Math.max(a, Math.min(b, v));

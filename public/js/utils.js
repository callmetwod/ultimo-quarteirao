'use strict';
// Funções utilitárias

// link de teste (dev) com ?teste: abre a central de testes e não mexe em nada salvo (ver test.js)
const TESTING =
  /^(dev-|localhost)/.test(location.hostname) && new URLSearchParams(location.search).has('teste');
const $ = (id) => document.getElementById(id);
const rnd = (a, b) => a + Math.random() * (b - a),
  pick = (a) => a[(Math.random() * a.length) | 0],
  clamp = (v, a, b) => Math.max(a, Math.min(b, v));

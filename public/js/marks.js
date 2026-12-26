'use strict';
// Marcas dos vídeos: cada episódio postado deixa um rastro no mapa.
// A data segura o spoiler: a marca só aparece no dia em que o vídeo vai ao ar.

const MARKS = [
  {
    from: '2026-12-26', // ep. 1, "Não abre"
    at: [-97, -1.5],
    title: 'Bilhete na porta da venda',
    text: 'Três batidas, meia-noite. Era a voz da Cida. Ela escondia o braço.\n\n— Bento',
  },
  {
    from: '2026-12-27', // ep. 2, "Eu abri"
    at: [7, 8],
    title: 'Caixa de remédio de pressão',
    text: 'Uma caixa de remédio com o nome dela. Alguém deixou cair no caminho, voltando com pressa.',
  },
  {
    from: '2026-12-28', // ep. 3, "O Fusca"
    at: [-88, 1.5],
    car: [-86, 1.5],
    title: 'Bilhete no para-brisa',
    text: 'Tanque seco. O posto fica a seis quarteirões. A febre dela começou.\n\n— Bento',
  },
];
const today = () => new Date().toLocaleDateString('sv'); // aaaa-mm-dd no horário do aparelho

function buildMarks() {
  for (const m of MARKS) {
    if (today() < m.from) continue;
    if (m.car) car(m.car[0], m.car[1], 0x6a8a9a, 'fusca');
    const g = new THREE.Group();
    g.position.set(m.at[0], 0, m.at[1]);
    box(0.06, 0.8, 0.06, 0x5c432a, 0, 0.4, 0, g);
    box(0.34, 0.26, 0.03, 0xf1e6c0, 0, 0.86, 0, g);
    box(0.22, 0.02, 0.035, 0x5a4a3a, 0, 0.91, 0, g);
    box(0.26, 0.02, 0.035, 0x5a4a3a, 0, 0.85, 0, g);
    box(0.07, 0.07, 0.04, 0xc4241c, 0.12, 0.96, 0, g);
    bake(g);
    S.add(g);
    fixtures.push({ fix: 'mark', x: m.at[0], z: m.at[1], mark: m });
  }
}
const readMark = (o) => ask(o.mark.title, o.mark.text, [['Guardar na memória']]);

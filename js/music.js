/* Metais 3D CCB — regras musicais puras (sem DOM), compartilhadas entre
   aplicativo, PDF e tools/auditoria.mjs. Instrumentos, transposições e
   tabela de pistões exatamente como no modelo HTML de W:
   trompete Si♭ (escrito = som + 2, clave de Sol), trompa em Fá
   (escrito = som + 7, clave de Sol), trombone de pistões (escrito na
   clave de Fá, na altura do som — convenção do modelo), tuba 3 e 4
   pistões (clave de Fá, sem transposição).
   A digitação usa a "altura equivalente de trompete" f do modelo
   (f = som + off): trompete off 2, trompa off 19, trombone off 14,
   tubas off 26. Regra de iniciante: a oitava de execução é escolhida
   para f caber na faixa confortável de cada instrumento, sem
   superagudo; nota extrema dobra de oitava, com registro. */
(function (G) {
  'use strict';
  const INS = {
    trompete: { n: 'TROMPETE', label: 'Trompete (soprano)', voice: 'soprano',
      off: 2, wr: 2, fifths: 2, clef: 'G', cam: [13.4, 58, .68, 1.4, .14],
      minF: 54, maxF: 79, bright: 1.3, sample: 'trumpet', four: false },
    trompa: { n: 'TROMPA', label: 'Trompa (contralto)', voice: 'contralto',
      off: 19, wr: 7, fifths: 1, clef: 'G', cam: [11.6, 47, .12],
      minF: 60, maxF: 91, bright: .6, sample: 'french-horn', four: false },
    trombone: { n: 'TROMBONE DE PISTÕES', label: 'Trombone de pistões (tenor)', voice: 'tenor',
      off: 14, wr: 0, fifths: 0, clef: 'F', cam: [14, 71, .2, .3, .02],
      minF: 54, maxF: 79, bright: .8, sample: 'trombone', four: false },
    tuba3: { n: 'TUBA · 3 PISTÕES', label: 'Tuba 3 pistões (baixo)', voice: 'baixo',
      off: 26, wr: 0, fifths: 0, clef: 'F', cam: [11.2, 52, .18],
      minF: 54, maxF: 79, bright: .42, sample: 'tuba', four: false },
    tuba4: { n: 'TUBA · 4 PISTÕES', label: 'Tuba 4 pistões (baixo)', voice: 'baixo',
      off: 26, wr: 0, fifths: 0, clef: 'F', cam: [11.2, 52, .18],
      minF: 53, maxF: 79, bright: .42, sample: 'tuba', four: true }
  };
  const VOICES = { soprano: 'S', contralto: 'A', tenor: 'T', baixo: 'B' };
  /* Oitava base (deslocamento do som real) por instrumento/voz: a voz
     natural de cada instrumento na oitava do modelo; as outras vozes
     sobem/descem em direção ao registro do instrumento. */
  const BASE = {
    trompete: { soprano: 0, contralto: 0, tenor: 12, baixo: 12 },
    trompa:   { soprano: -12, contralto: -12, tenor: 0, baixo: 0 },
    trombone: { soprano: -12, contralto: -12, tenor: 0, baixo: 0 },
    tuba3:    { soprano: -24, contralto: -24, tenor: -12, baixo: 0 },
    tuba4:    { soprano: -24, contralto: -24, tenor: -12, baixo: 0 }
  };
  function chooseOctave(pitches, ins, transpose, voice) {
    const I = INS[ins], base = BASE[ins][voice] || 0;
    let best = null;
    for (let s = base - 36; s <= base + 36; s += 12) {
      const out = pitches.filter(p => {
        const f = p + (transpose || 0) + s + I.off;
        return f < I.minF || f > I.maxF;
      }).length;
      if (!best || out < best.out ||
          (out === best.out && Math.abs(s - base) < Math.abs(best.shift - base)))
        best = { shift: s, out };
    }
    return best;
  }
  function foldF(f, ins) {
    const I = INS[ins]; let g = f;
    while (g < I.minF) g += 12;
    while (g > I.maxF) g -= 12;
    return g;
  }
  const FIFTHS_BY_SEMITONE = [0, -5, 2, -3, 4, -1, 6, 1, -4, 3, -2, 5];
  function writtenFifths(concertFifths, ins, transpose) {
    let f = concertFifths + INS[ins].fifths +
      FIFTHS_BY_SEMITONE[((transpose || 0) % 12 + 12) % 12];
    while (f > 6) f -= 12;
    while (f < -6) f += 12;
    return f;
  }
  /* Tabela de pistões do modelo: altura equivalente f -> pistões
     apertados (54 = nota mais grave com 3 pistões). Na tuba de 4, o
     4º pistão substitui 1+3 e 1+2+3 nas graves, como no modelo. */
  const VALVES = ['123','13','23','12','1','2','','123','13','23','12','1','2','','23','12','1','2','','12','1','2','','1','2','','23','12','1','2','','23','1','2','','1','2','','23','12','1','2',''];
  function valves(f, ins) {
    let v = f === 53 ? '14' : (VALVES[f - 54] ?? '');
    if (INS[ins] && INS[ins].four) v = v === '13' ? '4' : v === '123' ? '24' : v;
    return v;
  }
  const fingering = (f, ins) => [...valves(f, ins)].map(n => 'v' + n);
  const PT = ['Dó', 'Dó♯', 'Ré', 'Mi♭', 'Mi', 'Fá', 'Fá♯', 'Sol', 'Sol♯', 'Lá', 'Si♭', 'Si'];
  function noteName(w, flat) {
    const n = PT[((w % 12) + 12) % 12];
    return flat ? ({ 'Dó♯': 'Ré♭', 'Fá♯': 'Sol♭', 'Sol♯': 'Lá♭' })[n] || n : n;
  }
  G.MetaisMusic = { INS, VOICES, BASE, VALVES, chooseOctave, foldF,
    writtenFifths, valves, fingering, noteName };
})(typeof window !== 'undefined' ? window : globalThis);

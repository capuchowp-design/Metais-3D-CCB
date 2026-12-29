/* Auditoria musical do Metais 3D CCB: 480 hinos × 4 vozes ×
   5 instrumentos. Confere a oitava escolhida (regra de iniciante:
   altura equivalente f na faixa confortável de cada instrumento, sem
   superagudo), a digitação de pistões de cada nota, nenhuma nota
   cortada e o esticamento das gravações reais de cada instrumento.
   Uso: node tools/auditoria.mjs */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
globalThis.window = globalThis;
for (const f of ['js/xml.js', 'js/mxl.js', 'js/music.js'])
  eval(fs.readFileSync(path.join(root, f), 'utf8'));

const { INS, VOICES, BASE, chooseOctave, foldF, valves } = globalThis.MetaisMusic;
const catalog = JSON.parse(fs.readFileSync(path.join(root, 'hinos/index.json'), 'utf8'));
const SAMPLES = {};
for (const I of Object.values(INS))
  if (!SAMPLES[I.sample])
    SAMPLES[I.sample] = JSON.parse(fs.readFileSync(
      path.join(root, 'samples', I.sample, 'index.json'), 'utf8')).notas.map(n => n.midi);

const stats = {};
let combos = 0, notas = 0, fora = 0, semDigitacao = 0, dobradas = 0,
    combosDobradas = 0, ajustadas = 0;
const especiais = [];

for (const h of catalog) {
  const buf = fs.readFileSync(path.join(root, 'hinos', h.file));
  const sc = DH.mxl.parseScore(DH.xml.loadMusicXML(
    buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)));
  const lines = DH.mxl.extractVoices(sc);
  for (const [voice, key] of Object.entries(VOICES)) {
    const ps = lines[key].map(n => n.p);
    if (!ps.length) { especiais.push(`hino ${h.n}: voz ${voice} vazia`); continue; }
    for (const ins of Object.keys(INS)) {
      combos++;
      const I = INS[ins];
      const sel = chooseOctave(ps, ins, 0, voice);
      const k = ins + '|' + voice;
      const st = stats[k] = stats[k] || { combos: 0, oct: {}, fLo: 999, fHi: 0,
        somLo: 999, somHi: 0, escLo: 999, escHi: 0, dobradas: 0,
        stretchMax: 0, abaixo: 0 };
      st.combos++;
      st.oct[sel.shift] = (st.oct[sel.shift] || 0) + 1;
      if (sel.shift !== BASE[ins][voice]) ajustadas++;
      const lowest = Math.min(...SAMPLES[I.sample]);
      let dobrou = 0;
      for (const p of ps) {
        notas++;
        const fRaw = p + sel.shift + I.off;
        const f = foldF(fRaw, ins);
        if (f !== fRaw) { dobradas++; dobrou++; st.dobradas++; }
        if (f < I.minF || f > I.maxF) {
          fora++;
          if (especiais.length < 20) especiais.push(`hino ${h.n} ${ins}/${voice}: f=${f} fora da faixa`);
        }
        if (valves(f, ins) === undefined) semDigitacao++;
        const som = f - I.off, esc = som + I.wr;
        st.fLo = Math.min(st.fLo, f); st.fHi = Math.max(st.fHi, f);
        st.somLo = Math.min(st.somLo, som); st.somHi = Math.max(st.somHi, som);
        st.escLo = Math.min(st.escLo, esc); st.escHi = Math.max(st.escHi, esc);
        st.stretchMax = Math.max(st.stretchMax,
          Math.min(...SAMPLES[I.sample].map(x => Math.abs(som - x))));
        if (som < lowest) st.abaixo++;
      }
      if (dobrou) {
        combosDobradas++;
        if (especiais.length < 20)
          especiais.push(`hino ${h.n} ${ins}/${voice}: ${dobrou} nota(s) extrema(s) dobrada(s) de oitava`);
      }
    }
  }
}

console.log(`Combinações: ${combos} (480 hinos × 4 vozes × 5 instrumentos)`);
console.log(`Notas conferidas: ${notas}`);
console.log(`Fora da faixa confortável: ${fora} · sem digitação: ${semDigitacao}`);
console.log(`Oitava ajustada além da base: ${ajustadas} combinações`);
console.log(`Notas extremas dobradas de oitava: ${dobradas} em ${combosDobradas} combinações`);
for (const [k, st] of Object.entries(stats))
  console.log(`${k.padEnd(20)} escrito ${st.escLo}–${st.escHi} · soando ${st.somLo}–${st.somHi} · f ${st.fLo}–${st.fHi} · oitavas ${JSON.stringify(st.oct)} · dobradas ${st.dobradas} · esticamento máx. ${st.stretchMax} semitom(ns) · abaixo da gravação mais grave: ${st.abaixo}`);
if (especiais.length) { console.log('Casos especiais:'); for (const e of especiais) console.log(' -', e); }
process.exit(fora || semDigitacao ? 1 : 0);

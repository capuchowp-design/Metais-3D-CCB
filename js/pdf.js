/* Metais 3D CCB — PDF da partitura, gerado no navegador, sem biblioteca
   externa: A4, clave de Sol ou Fá conforme o instrumento, armadura da
   parte escrita e DIAGRAMA DOS PISTÕES sob cada nota (mesma tabela
   valves() de js/music.js que anima o 3D), preto e branco e grande
   para o leigo: pistão preto = aperte, branco = solto, número dentro.
   Sem trava por enquanto — Pro/preço ainda não aprovado por W. */
(function () {
  'use strict';
  const PT = ['Dó', 'Dó#', 'Ré', 'Mib', 'Mi', 'Fá', 'Fá#', 'Sol', 'Sol#', 'Lá', 'Sib', 'Si'];
  const STEPS = [0, 0, 1, 2, 2, 3, 3, 4, 4, 5, 6, 6], STEPS_F = [0, 1, 1, 2, 2, 3, 4, 4, 5, 5, 6, 6];
  const INSNAME = { trompete: 'trompete Si♭', trompa: 'trompa em Fá', trombone: 'trombone de pistões (clave de Fá)', tuba3: 'tuba de 3 pistões (clave de Fá)', tuba4: 'tuba de 4 pistões (clave de Fá)' };
  const BASESTEP = 30; /* clave de Sol: Mi4 na linha de baixo */

  function win(s) {
    return String(s || '')
      .replace(/♯/g, '#').replace(/♭/g, 'b').replace(/♮/g, '')
      .replace(/[—–]/g, '-').replace(/[“”]/g, '"').replace(/[‘’]/g, "'")
      .replace(/…/g, '...').replace(/[^\x20-\x7E\xA0-\xFF]/g, '');
  }
  const esc = s => win(s).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
  function textW(s, size, bold) {
    let w = 0;
    for (const ch of win(s)) {
      if ('ilj.,:;!|\' '.includes(ch)) w += 278;
      else if ('mwMW'.includes(ch)) w += 889;
      else if (ch >= 'A' && ch <= 'Z') w += 667;
      else if (ch >= '0' && ch <= '9') w += 556;
      else w += 500;
    }
    return w * size / 1000 * (bold ? 1.04 : 1);
  }

  function generate(song, meta) {
    const PW = 595, PH = 842, MX = 42, CW = PW - MX * 2;
    const ins = song.ins || song.sax || 'trompete';
    const BASS = MetaisMusic.INS[ins].clef === 'F';
    const baseStep = BASS ? 18 : BASESTEP; /* clave de Fá: Sol2 na linha de baixo */
    const flat = song.fifths < 0, sig = Math.abs(song.fifths);
    const altered = (flat ? [6, 2, 5, 1, 4, 0, 3] : [3, 0, 4, 1, 5, 2, 6]).slice(0, sig);
    const noteName = w => {
      let n = PT[((w % 12) + 12) % 12];
      if (flat) n = ({ 'Dó#': 'Réb', 'Fá#': 'Solb', 'Sol#': 'Láb' })[n] || n;
      return n;
    };
    const barBeats = song.barBeats && song.barBeats.length > 1
      ? song.barBeats : [0, Math.max(4, ...song.notes.map(n => (n.q || 0) + n.beats))];
    const measures = [];
    for (let i = 0; i < barBeats.length - 1; i++) {
      const from = barBeats[i], to = barBeats[i + 1];
      if (to - from < 0.01) continue;
      measures.push({ from, beats: to - from, notes: song.notes.filter(n => (n.q || 0) >= from - 1e-6 && (n.q || 0) < to - 1e-6) });
    }
    if (!measures.length) measures.push({ from: 0, beats: 4, notes: song.notes });

    /* Compasso muito denso (mais de 9 notas) é partido em trechos que
       cabem num sistema sem apertar os diagramas; a barra de compasso só
       aparece no fim de verdade do compasso. */
    const segments = [];
    for (const m of measures) {
      if (m.notes.length <= 9) { segments.push({ ...m, endBar: true }); continue; }
      for (let i = 0; i < m.notes.length; i += 9) {
        const chunk = m.notes.slice(i, i + 9);
        const from = i === 0 ? m.from : (chunk[0].q || 0);
        const to = i + 9 < m.notes.length ? (m.notes[i + 9].q || 0) : m.from + m.beats;
        segments.push({ from, beats: Math.max(0.5, to - from), notes: chunk, endBar: i + 9 >= m.notes.length });
      }
    }

    const HEAD = 34 + sig * 8;
    const systems = []; let cur = [], curW = 0;
    for (const m of segments) {
      const w = Math.max(64, m.beats * 30, m.notes.length * 54);
      if (cur.length && HEAD + curW + w > CW) { systems.push(cur); cur = []; curW = 0; }
      cur.push({ ...m, w }); curW += w;
    }
    if (cur.length) systems.push(cur);

    const GAP = 7, STAFF = GAP * 4, SYS_H = 196;
    const pages = [[]]; let y = PH - 284;
    const newPage = () => { pages.push([]); y = PH - 64; };

    const line = (c, x1, y1, x2, y2, w) => c.push(`${w || 0.7} w ${x1.toFixed(1)} ${y1.toFixed(1)} m ${x2.toFixed(1)} ${y2.toFixed(1)} l S`);
    const text = (c, s, x, yy, size, bold, align, white) => {
      const w = textW(s, size, bold);
      const tx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
      c.push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${white ? '1 1 1' : '0 0 0'} rg ${tx.toFixed(1)} ${yy.toFixed(1)} Td (${esc(s)}) Tj ET`);
    };
    function circle(c, cx, cy, r, fill) {
      const k = 0.5523 * r;
      c.push(`${(cx - r).toFixed(1)} ${cy.toFixed(1)} m ` +
        `${(cx - r).toFixed(1)} ${(cy + k).toFixed(1)} ${(cx - k).toFixed(1)} ${(cy + r).toFixed(1)} ${cx.toFixed(1)} ${(cy + r).toFixed(1)} c ` +
        `${(cx + k).toFixed(1)} ${(cy + r).toFixed(1)} ${(cx + r).toFixed(1)} ${(cy + k).toFixed(1)} ${(cx + r).toFixed(1)} ${cy.toFixed(1)} c ` +
        `${(cx + r).toFixed(1)} ${(cy - k).toFixed(1)} ${(cx + k).toFixed(1)} ${(cy - r).toFixed(1)} ${cx.toFixed(1)} ${(cy - r).toFixed(1)} c ` +
        `${(cx - k).toFixed(1)} ${(cy - r).toFixed(1)} ${(cx - r).toFixed(1)} ${(cy - k).toFixed(1)} ${(cx - r).toFixed(1)} ${cy.toFixed(1)} c ` +
        (fill ? 'f' : 'S'));
    }
    function clefG(c, x, bottom) {
      const s = GAP / 8, X = v => (x + v * s).toFixed(1), Y = v => (bottom + GAP + v * s).toFixed(1);
      c.push('1.3 w 0 0 0 RG',
        `${X(1)} ${Y(-14)} m ${X(-8)} ${Y(-14)} ${X(-12)} ${Y(-6)} ${X(-10)} ${Y(1)} c ` +
        `${X(-8)} ${Y(9)} ${X(8)} ${Y(10)} ${X(11)} ${Y(1)} c ${X(13)} ${Y(-8)} ${X(0)} ${Y(-11)} ${X(-4)} ${Y(-5)} c ` +
        `${X(-7)} ${Y(1)} ${X(-2)} ${Y(5)} ${X(3)} ${Y(4)} c S`,
        `${X(1)} ${Y(-14)} m ${X(13)} ${Y(-14)} ${X(20)} ${Y(-1)} ${X(9)} ${Y(8)} c ` +
        `${X(-4)} ${Y(18)} ${X(-6)} ${Y(24)} ${X(2)} ${Y(30)} c ${X(8)} ${Y(36)} ${X(-6)} ${Y(36)} ${X(-3)} ${Y(24)} c ` +
        `${X(7)} ${Y(-24)} l ${X(9)} ${Y(-34)} ${X(-8)} ${Y(-34)} ${X(-8)} ${Y(-27)} c S`);
    }
    function clefF(c, x, bottom) {
      const y = bottom + 3 * GAP;
      c.push('0 0 0 rg'); circle(c, x, y, 2.6, true);
      c.push(`1.6 w 0 0 0 RG ${x} ${y} m ${x + 4} ${y + 12} ${x + 16} ${y + 10} ${x + 15} ${y - 2} c ` +
        `${x + 14} ${y - 12} ${x + 4} ${y - 16} ${x - 2} ${y - 12} c S`);
      c.push('0 0 0 rg'); circle(c, x + 20, y + 5, 1.7, true); circle(c, x + 20, y - 5, 1.7, true);
    }
    function noteHead(c, x, yy, hollow) {
      const rx = 4.6, ry = 3.4, k = 0.5523;
      c.push(`${(x - rx).toFixed(1)} ${yy.toFixed(1)} m ` +
        `${(x - rx).toFixed(1)} ${(yy + ry * k).toFixed(1)} ${(x - rx * k).toFixed(1)} ${(yy + ry).toFixed(1)} ${x.toFixed(1)} ${(yy + ry).toFixed(1)} c ` +
        `${(x + rx * k).toFixed(1)} ${(yy + ry).toFixed(1)} ${(x + rx).toFixed(1)} ${(yy + ry * k).toFixed(1)} ${(x + rx).toFixed(1)} ${yy.toFixed(1)} c ` +
        `${(x + rx).toFixed(1)} ${(yy - ry * k).toFixed(1)} ${(x + rx * k).toFixed(1)} ${(yy - ry).toFixed(1)} ${x.toFixed(1)} ${(yy - ry).toFixed(1)} c ` +
        `${(x - rx * k).toFixed(1)} ${(yy - ry).toFixed(1)} ${(x - rx).toFixed(1)} ${(yy - ry * k).toFixed(1)} ${(x - rx).toFixed(1)} ${yy.toFixed(1)} c ` +
        (hollow ? '1.1 w S' : 'f'));
    }
    /* Diagrama dos pistões: caixas verticais, botão redondo em cima com
       o número dentro; preto e abaixado = apertado, branco = solto. */
    function diagram(c, px, top, pressed, sc) {
      const nv = MetaisMusic.INS[ins].four ? 4 : 3;
      const gap = 17 * sc, r = 7.6 * sc, x0 = px - (nv - 1) * gap / 2;
      for (let i = 0; i < nv; i++) {
        const x = x0 + i * gap, on = pressed.includes('v' + (i + 1));
        const by = top - 12 * sc - (on ? 7 * sc : 0);
        c.push('0.92 0.92 0.92 rg 0.35 0.35 0.35 RG 0.7 w ' +
          `${(x - 6 * sc).toFixed(1)} ${(top - 78 * sc).toFixed(1)} ${(12 * sc).toFixed(1)} ${(58 * sc).toFixed(1)} re B`);
        c.push('0.35 0.35 0.35 RG 1.4 w');
        line(c, x, by - r, x, top - 20 * sc, 1.4);
        c.push(on ? '0 0 0 rg' : '1 1 1 rg', '0 0 0 RG 1 w');
        circle(c, x, by, r, true); circle(c, x, by, r, false);
        text(c, String(i + 1), x, by - 3.4 * sc, 9.5 * sc, true, 'center', on);
      }
      c.push('0 0 0 RG 0 0 0 rg');
    }
    function fingering(c, px, top, n) {
      const pressed = MetaisMusic.fingering(n.f, ins);
      diagram(c, px, top, pressed, 1);
      const v = MetaisMusic.valves(n.f, ins);
      text(c, v ? 'pistões ' + [...v].join('+') : 'solto', px, top - 92, 8, true, 'center');
      return pressed;
    }

    for (const sys of systems) {
      if (y < 240) newPage(); /* letra do sistema acima do rodapé */
      const c = pages[pages.length - 1];
      const bottom = y - STAFF - 22;
      const stepY = st => bottom + (st - baseStep) * GAP / 2;
      const scale = (CW - HEAD) / Math.max(1, sys.reduce((s, m) => s + m.w, 0));
      c.push('0 0 0 RG 0 0 0 rg');
      for (let l = 0; l < 5; l++) line(c, MX, bottom + l * GAP, MX + CW, bottom + l * GAP, 0.6);
      line(c, MX, bottom, MX, bottom + STAFF, 1.1);
      if (BASS) clefF(c, MX + 13, bottom); else clefG(c, MX + 13, bottom);
      /* armadura: passos diatônicos dos acidentes por clave */
      const order = flat ? [34, 37, 33, 36, 32, 35, 31] : [38, 35, 39, 36, 33, 37, 34];
      for (let s = 0; s < sig; s++)
        text(c, flat ? 'b' : '#', MX + 27 + s * 8, stepY(order[s] - (BASS ? 10 : 0)) - 3.5, 11, false, 'center');
      let x = MX + HEAD;
      for (const m of sys) {
        const mw = m.w * scale, x0 = x + 22, x1 = x + mw - 22;
        /* centros das notas: pelo ritmo, mas nunca a menos de 44 pt um do
           outro (o diagrama tem 38 pt de largura) nem fora do compasso */
        const pxs = m.notes.map(n => {
          const frac = m.beats ? ((n.q || 0) - m.from) / m.beats : 0;
          return m.notes.length === 1 ? (x0 + x1) / 2 : x0 + frac * Math.max(8, x1 - x0);
        });
        for (let i = 1; i < pxs.length; i++) pxs[i] = Math.max(pxs[i], pxs[i - 1] + 52);
        for (let i = pxs.length - 1; i >= 0; i--)
          pxs[i] = Math.min(pxs[i], i === pxs.length - 1 ? x1 : pxs[i + 1] - 52);
        m.notes.forEach((n, ni) => {
          const px = pxs[ni];
          const table = flat ? STEPS_F : STEPS, letter = table[((n.w % 12) + 12) % 12];
          const step = Math.floor(n.w / 12 - 1) * 7 + letter, py = stepY(step);
          for (let st = baseStep - 2; st >= step; st -= 2) line(c, px - 7, stepY(st), px + 7, stepY(st), 0.7);
          for (let st = baseStep + 10; st <= step; st += 2) line(c, px - 7, stepY(st), px + 7, stepY(st), 0.7);
          const natural = [0, 2, 4, 5, 7, 9, 11][letter];
          const alt = ((((n.w % 12) + 12) % 12) - natural + 18) % 12 - 6;
          const keyAlt = altered.includes(letter) ? (flat ? -1 : 1) : 0;
          if (alt !== keyAlt) text(c, alt > 0 ? '#' : alt < 0 ? 'b' : 'n', px - 10, py - 3.5, 10, false, 'center');
          noteHead(c, px, py, n.beats >= 1.9);
          const up = step < baseStep + 4, sx = up ? px + 4.3 : px - 4.3;
          const ey = up ? py + 24 : Math.max(py - 24, bottom - 4); /* haste não invade o diagrama */
          line(c, sx, py, sx, ey, 0.9);
          const flags = n.beats < 0.3 ? 2 : n.beats < 0.8 ? 1 : 0;
          for (let f = 0; f < flags; f++) {
            const fy = ey + (up ? -f * 6 : f * 6);
            c.push(`0.9 w ${sx.toFixed(1)} ${fy.toFixed(1)} m ${(sx + 7).toFixed(1)} ${(fy + (up ? -3 : 3)).toFixed(1)} ${(sx + 6).toFixed(1)} ${(fy + (up ? -10 : 10)).toFixed(1)} ${(sx + 1).toFixed(1)} ${(fy + (up ? -13 : 13)).toFixed(1)} c S`);
          }
          if ([0.75, 1.5, 3].some(d => Math.abs(n.beats - d) < 0.05))
            c.push(`${(px + 8.5).toFixed(1)} ${(py + 2).toFixed(1)} m ${(px + 10.2).toFixed(1)} ${(py + 2).toFixed(1)} l 1.7 w S`);
          fingering(c, px, bottom - 9, n);
          text(c, noteName(n.w), px, bottom - 118, 8, true, 'center');
          if (n.lyr) text(c, n.lyr, px, bottom - 130, 7.5, false, 'center');
        });
        x += mw;
        if (m.endBar) line(c, x, bottom, x, bottom + STAFF, 0.8);
      }
      y -= SYS_H;
    }
    const head = [];
    text(head, meta.title || 'Sem título', PW / 2, PH - 52, 19, true, 'center');
    const sub = [meta.credit, 'Partitura transposta para ' + INSNAME[ins] + ' - voz ' + song.voice]
      .filter(Boolean).join('  ·  ');
    text(head, sub, PW / 2, PH - 70, 10.5, false, 'center');
    /* legenda grande da digitação (1ª página), com dois diagramas de
       exemplo no mesmo desenho usado sob as notas */
    const lx = MX, ly = PH - 94;
    text(head, 'Como ler a digitação (embaixo de cada nota):', lx, ly, 11, true, 'left');
    const exTop = ly - 14, exScale = 1.3;
    diagram(head, lx + 40, exTop, ['v1', 'v2'], exScale);
    diagram(head, lx + 130, exTop, [], exScale);
    text(head, 'pistões 1+2', lx + 40, exTop - 92 * exScale - 10, 8.5, true, 'center');
    text(head, 'solto', lx + 130, exTop - 92 * exScale - 10, 8.5, true, 'center');
    const tx = lx + 190;
    text(head, 'Preto e abaixado = aperte esse pistão.', tx, ly - 30, 10, true, 'left');
    text(head, 'Branco = deixe solto. O número vai dentro', tx, ly - 48, 10, false, 'left');
    text(head, 'do botão: 1, 2, 3' + (MetaisMusic.INS[ins].four ? ' e 4' : '') + ', da esquerda para a direita.', tx, ly - 66, 10, false, 'left');
    text(head, 'Embaixo de cada desenho vem escrito,', tx, ly - 92, 10, false, 'left');
    text(head, 'por exemplo: "pistões 1+2" ou "solto".', tx, ly - 110, 10, true, 'left');
    text(head, 'Leia a nota escrita e aperte os pistões pretos.', lx, ly - 170, 10, false, 'left');
    pages[0] = head.concat(pages[0]);
    pages.forEach((c, i) => {
      text(c, 'Metais 3D CCB', MX, 34, 8.5, false, 'left');
      text(c, 'página ' + (i + 1) + ' de ' + pages.length, PW - MX, 34, 8.5, false, 'right');
    });

    const objs = [];
    const addObj = body => { objs.push(body); return objs.length; };
    const font1 = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    const font2 = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    const pageIds = [];
    for (const c of pages) {
      const stream = c.join('\n');
      const contentId = addObj('<< /Length ' + stream.length + ' >>\nstream\n' + stream + '\nendstream');
      pageIds.push(addObj('<< /Type /Page /Parent PAGES /MediaBox [0 0 ' + PW + ' ' + PH + '] ' +
        '/Resources << /Font << /F1 ' + font1 + ' 0 R /F2 ' + font2 + ' 0 R >> >> /Contents ' + contentId + ' 0 R >>'));
    }
    const pagesId = addObj('<< /Type /Pages /Kids [' + pageIds.map(id => id + ' 0 R').join(' ') + '] /Count ' + pageIds.length + ' >>');
    const catalogId = addObj('<< /Type /Catalog /Pages ' + pagesId + ' 0 R >>');
    for (const id of pageIds) objs[id - 1] = objs[id - 1].replace('PAGES', pagesId + ' 0 R');

    let pdf = '%PDF-1.4\n';
    const offsets = [];
    objs.forEach((body, i) => {
      offsets.push(pdf.length);
      pdf += (i + 1) + ' 0 obj\n' + body + '\nendobj\n';
    });
    const xref = pdf.length;
    pdf += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n';
    for (const off of offsets) pdf += String(off).padStart(10, '0') + ' 00000 n \n';
    pdf += 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root ' + catalogId + ' 0 R >>\nstartxref\n' + xref + '\n%%EOF';
    const bytes = new Uint8Array(pdf.length);
    for (let i = 0; i < pdf.length; i++) bytes[i] = pdf.charCodeAt(i) & 0xFF;
    return new Blob([bytes], { type: 'application/pdf' });
  }

  window.MetaisPdf = { generate };
})();

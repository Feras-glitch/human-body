/* رسوم «أنا وجسمي» المتجهية: الوجه (ولد/بنت) وأجزاؤه للتركيب، واليدان للعدّ.
   كل الرسوم مرسومة هنا بلا ملفات خارجية؛ مواضع اللمس بإحداثيات viewBox نفسها. */
'use strict';

const SKIN = '#f4c095', SKIN_D = '#e2a171', HAIR = '#3b2416', LINE = '#7a4a2a';

const FACE_SPOTS = { /* [cx, cy, rx, ry] في viewBox 0 0 400 420 */
  eye: [[158, 200, 32, 32], [242, 200, 32, 32]],
  ear: [[80, 228, 30, 42], [320, 228, 30, 42]],
  nose: [[200, 240, 22, 20]],
  mouth: [[200, 298, 58, 30]],
  tooth: [[200, 287, 44, 9]],
  tongue: [[200, 311, 26, 10]],
  hair: [[200, 100, 130, 48]],
};

const ART = {
  ear(x, flip) {
    const s = flip ? -1 : 1;
    return `<g transform="translate(${x} 228) scale(${s} 1)"><ellipse rx="25" ry="38" fill="${SKIN}" stroke="${LINE}" stroke-width="3"/>
      <path d="M8 -20 C -10 -18 -10 18 6 22" fill="none" stroke="${SKIN_D}" stroke-width="6" stroke-linecap="round"/></g>`;
  },
  eyes() {
    const one = x => `<g transform="translate(${x} 200)"><ellipse rx="24" ry="27" fill="#fff" stroke="${LINE}" stroke-width="3"/>
      <circle r="15" fill="#6b3e1f"/><circle r="8" fill="#1d120a"/><circle cx="-5" cy="-6" r="4.5" fill="#fff"/></g>`;
    return `<g>${one(158)}${one(242)}
      <path d="M128 165 Q158 150 186 162" fill="none" stroke="${HAIR}" stroke-width="7" stroke-linecap="round"/>
      <path d="M214 162 Q242 150 272 165" fill="none" stroke="${HAIR}" stroke-width="7" stroke-linecap="round"/></g>`;
  },
  nose() {
    return `<path d="M201 220 C 193 236 186 249 197 254 C 204 257 211 254 214 249" fill="none" stroke="#c4835a" stroke-width="5" stroke-linecap="round"/>`;
  },
  mouth() {
    return `<g><clipPath id="mclip"><path d="M148 279 Q200 362 252 279 Q200 291 148 279 Z"/></clipPath>
      <path d="M148 279 Q200 362 252 279 Q200 291 148 279 Z" fill="#8a2333"/>
      <g clip-path="url(#mclip)"><path d="M150 279 Q200 291 250 279 L250 289 Q200 299 150 289 Z" fill="#fff"/>
      <path d="M180 283 L180 293 M200 285 L200 296 M220 283 L220 293" stroke="#e8d6d6" stroke-width="2"/>
      <ellipse cx="200" cy="314" rx="30" ry="13" fill="#ff7f93"/></g>
      <path d="M148 279 Q200 362 252 279" fill="none" stroke="${LINE}" stroke-width="3"/></g>`;
  },
  hairFront(g) {
    if (g === 'girl') return `<path d="M92 215 C 78 40 322 40 308 215 C 300 160 252 122 200 116 C 148 122 100 160 92 215 Z" fill="${HAIR}"/>
      <path d="M200 86 L 200 114" stroke="#5a3a26" stroke-width="4" stroke-linecap="round"/>`;
    let curls = '';
    for (let i = 0; i <= 10; i++) { const a = Math.PI * (1 - i / 10), x = 200 + 118 * Math.cos(a), y = 160 - 92 * Math.sin(a); curls += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${i % 2 ? 26 : 30}" fill="${HAIR}"/>`; }
    return `<g>${curls}<path d="M92 210 C 80 45 320 45 308 210 C 296 152 262 124 200 124 C 138 124 104 152 92 210 Z" fill="${HAIR}"/></g>`;
  },
  hairBack(g) {
    if (g !== 'girl') return '';
    const braid = x => { let s = ''; for (let i = 0; i < 5; i++) s += `<ellipse cx="${x}" cy="${290 + i * 26}" rx="${19 - i}" ry="16" fill="${HAIR}" stroke="#2a180e" stroke-width="2"/>`; return s + `<circle cx="${x}" cy="${290 + 5 * 26 - 6}" r="9" fill="#ff6fa8"/>`; };
    return `<ellipse cx="200" cy="205" rx="132" ry="128" fill="${HAIR}"/>${braid(76)}${braid(324)}`;
  },
  headShape() {
    return `<ellipse cx="200" cy="222" rx="108" ry="122" fill="${SKIN}" stroke="${LINE}" stroke-width="3"/>
      <circle cx="128" cy="262" r="18" fill="#ff9e9e" opacity=".45"/><circle cx="272" cy="262" r="18" fill="#ff9e9e" opacity=".45"/>`;
  },
  /* الوجه كاملاً */
  face(g) {
    return `<svg viewBox="0 0 400 420" class="face-svg" role="img">
      ${ART.hairBack(g)}${ART.ear(80, false)}${ART.ear(320, true)}${ART.headShape()}${ART.hairFront(g)}
      ${ART.eyes()}${ART.nose()}${ART.mouth()}</svg>`;
  },
  /* قطع التركيب: كل قطعة مرسومة حول (0,0)، وموضعها الصحيح في الوجه */
  pieces() {
    return [
      { id: 'eye', home: [200, 195], svg: `<g transform="translate(-200 -195)">${ART.eyes()}</g>` },
      { id: 'nose', home: [202, 238], svg: `<g transform="translate(-202 -238)">${ART.nose()}<rect x="180" y="215" width="44" height="45" fill="transparent"/></g>` },
      { id: 'mouth', home: [200, 300], svg: `<g transform="translate(-200 -300)">${ART.mouth()}</g>` },
      { id: 'ear', key: 'earL', home: [80, 228], svg: ART.ear(0, false) },
      { id: 'ear', key: 'earR', home: [320, 228], svg: ART.ear(0, true) },
    ];
  },
  blankFace(g) {
    return `${ART.hairBack(g)}${ART.headShape()}${ART.hairFront(g)}
      <g class="ghost" opacity=".18" stroke="#7a4a2a" stroke-dasharray="6 6" fill="none" stroke-width="3">
      <ellipse cx="158" cy="200" rx="24" ry="27"/><ellipse cx="242" cy="200" rx="24" ry="27"/>
      <ellipse cx="200" cy="240" rx="16" ry="18"/><path d="M148 279 Q200 362 252 279 Z"/>
      <ellipse cx="80" cy="228" rx="25" ry="38"/><ellipse cx="320" cy="228" rx="25" ry="38"/></g>`;
  },
  /* اليدان للعدّ: عشرة أصابع، يُنقر كل إصبع فيُضاء */
  hands() {
    const fingers = [];
    const hand = (cx, mirror) => {
      const m = mirror ? -1 : 1;
      const defs = [ /* [dx, len, angle] من الإبهام إلى الخنصر */
        [-70, 62, -55], [-38, 92, -14], [-6, 102, -2], [26, 94, 10], [54, 74, 24] ];
      let s = `<ellipse cx="${cx}" cy="215" rx="78" ry="70" fill="${SKIN}" stroke="${LINE}" stroke-width="3"/>`;
      defs.forEach(([dx, len, ang], i) => {
        const x = cx + m * dx, y = dx === -70 ? 205 : 160, a = m * ang;
        const idx = fingers.length;
        fingers.push(idx);
        s += `<g class="finger" data-f="${idx}" transform="translate(${x} ${y}) rotate(${a})">
          <rect x="-17" y="${-len}" width="34" height="${len + 20}" rx="17" fill="${SKIN}" stroke="${LINE}" stroke-width="3"/>
          <ellipse cx="0" cy="${-len + 12}" rx="9" ry="7" fill="#fff" opacity=".55"/>
          <text class="fnum" x="0" y="${-len / 2 + 8}" text-anchor="middle"></text></g>`;
      });
      return s;
    };
    return `<svg viewBox="0 0 640 300" class="hands-svg">${hand(160, true)}${hand(480, false)}</svg>`;
  },
  /* صور الأعضاء الحسية للاختيار والمطابقة */
  organEmoji: { eye: '👁️', ear: '👂', nose: '👃', tongue: '👅', hand: '✋' },
};

if (typeof module !== 'undefined') module.exports = { ART, FACE_SPOTS };

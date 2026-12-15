/* رسوم «أنا وجسمي» المتجهية: الوجه (ولد/بنت) وأجزاؤه للتركيب، واليدان للعدّ.
   كل الرسوم مرسومة هنا بلا ملفات خارجية؛ مواضع اللمس بإحداثيات viewBox نفسها. */
'use strict';

const SKIN = '#f1b78c', SKIN_SH = '#dd9a6b', SKIN_D = '#c97f52', HAIR = '#4a2b1a', HAIR_HI = '#7d5236', LINE = '#3d2416';
const SHIRT = { boy: ['#62b1ee', '#3f8fd2'], girl: ['#f58bbd', '#dc679e'] };

const FACE_SPOTS = { /* [cx, cy, rx, ry] في viewBox 0 0 400 420 */
  eye: [[158, 200, 32, 32], [242, 200, 32, 32]],
  ear: [[80, 228, 30, 42], [320, 228, 30, 42]],
  nose: [[200, 240, 22, 20]],
  mouth: [[200, 298, 58, 30]],
  tooth: [[200, 287, 44, 9]],
  tongue: [[200, 311, 26, 10]],
  hair: [[200, 100, 130, 48]],
};

/* يرسم الأشكال مرتين: بحدّ داكن عريض ثم بالتعبئة فوقه، فيبقى الحدّ على الحافة الخارجية وحدها */
const outlined = (shapes, fill, w = 8) =>
  `<g fill="${LINE}" stroke="${LINE}" stroke-width="${w}" stroke-linejoin="round">${shapes}</g><g fill="${fill}">${shapes}</g>`;
const HEAD = '<ellipse cx="200" cy="222" rx="108" ry="122"/>';

/* خصلات الولد المجعّدة (مواضع ثابتة) */
const boyBackCurls = () => {
  let s = '<ellipse cx="200" cy="170" rx="118" ry="96"/>';
  for (let i = 0; i <= 12; i++) {
    const a = Math.PI * (-0.08 + 1.16 * i / 12), x = 200 + 126 * Math.cos(a), y = 178 - 110 * Math.sin(a);
    s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${i % 2 ? 27 : 32}"/>`;
  }
  return s + '<circle cx="90" cy="232" r="22"/><circle cx="310" cy="232" r="22"/>';
};
const boyFringe = () => {
  let s = '<path d="M94 196 C 84 78 316 78 306 196 C 290 146 250 124 200 124 C 150 124 110 146 94 196 Z"/>';
  for (let i = 0; i <= 8; i++) {
    const t = i / 8, x = 106 + 188 * t, y = 152 - 30 * Math.sin(Math.PI * t) - (i === 0 || i === 8 ? -10 : 0);
    s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${i % 2 ? 17 : 20}"/>`;
  }
  return s;
};
const curlMarks = pts => pts.map(([x, y, r]) =>
  `<path d="M${x - r} ${y + 2} C ${x - r} ${y - r} ${x + r} ${y - r} ${x + r * 0.6} ${y + r * 0.4}" fill="none" stroke="${HAIR_HI}" stroke-width="3.5" stroke-linecap="round"/>`).join('');

const GIRL_FRONT = '<path d="M92 214 C 78 66 322 66 308 214 C 300 166 264 130 207 121 L 200 113 L 193 121 C 136 130 100 166 92 214 Z"/>';

const ART = {
  ear(x, flip, y = 228) {
    const s = flip ? -1 : 1;
    return `<g transform="translate(${x} ${y}) scale(${s} 1)"><path d="M12 -34 C -22 -40 -30 -6 -24 14 C -19 32 -4 40 12 32 Z" fill="${SKIN}" stroke="${LINE}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M6 -20 C -12 -22 -16 4 -8 16 C -4 22 2 22 6 18" fill="none" stroke="${SKIN_D}" stroke-width="5" stroke-linecap="round"/></g>`;
  },
  eyes(g) {
    const lash = g === 'girl';
    const one = (x, side) => `<g transform="translate(${x} 200)">
      <ellipse rx="24" ry="27" fill="#fff" stroke="${LINE}" stroke-width="2.5"/>
      <circle cy="2" r="17" fill="#7b4322"/><circle cy="2" r="17" fill="none" stroke="#3a1d0d" stroke-width="2"/>
      <path d="M-13 10 A 17 17 0 0 0 13 10" fill="none" stroke="#a0643a" stroke-width="3"/>
      <circle cy="2" r="9" fill="#1b0f08"/><circle cx="-6" cy="-6" r="6" fill="#fff"/><circle cx="6" cy="8" r="2.6" fill="#fff"/>
      <path d="M-26 -4 C -20 -31 20 -31 26 -4" fill="none" stroke="${LINE}" stroke-width="5" stroke-linecap="round"/>
      ${lash ? `<path d="M${side * 24} -9 L${side * 33} -16 M${side * 19} -17 L${side * 26} -25" stroke="${LINE}" stroke-width="3.5" stroke-linecap="round"/>` : ''}</g>`;
    const brow = (d) => `<path d="${d}" fill="${HAIR}" stroke="${LINE}" stroke-width="1.5" stroke-linejoin="round"/>`;
    return `<g>${one(158, -1)}${one(242, 1)}
      ${brow('M126 164 C 140 146 170 144 188 156 C 186 162 184 163 180 162 C 166 155 146 156 130 168 Z')}
      ${brow('M274 164 C 260 146 230 144 212 156 C 214 162 216 163 220 162 C 234 155 254 156 270 168 Z')}</g>`;
  },
  nose() {
    return `<g><path d="M203 222 C 196 234 191 244 196 250" fill="none" stroke="${SKIN_D}" stroke-width="4" stroke-linecap="round"/>
      <ellipse cx="208" cy="238" rx="4" ry="6" fill="#fff" opacity=".45"/>
      <path d="M190 251 C 194 257 206 258 212 251" fill="none" stroke="${LINE}" stroke-width="3.5" stroke-linecap="round"/></g>`;
  },
  mouth() {
    return `<g><clipPath id="mclip"><path d="M148 279 Q200 362 252 279 Q200 291 148 279 Z"/></clipPath>
      <path d="M148 279 Q200 362 252 279 Q200 291 148 279 Z" fill="#7c1f2b"/>
      <g clip-path="url(#mclip)"><path d="M150 279 Q200 291 250 279 L250 290 Q200 300 150 290 Z" fill="#fff"/>
      <ellipse cx="200" cy="316" rx="32" ry="15" fill="#f26f80"/><path d="M190 312 Q200 316 210 312" fill="none" stroke="#d9506a" stroke-width="2.5" stroke-linecap="round"/></g>
      <path d="M148 279 Q200 362 252 279 Q200 291 148 279 Z" fill="none" stroke="${LINE}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M140 274 Q146 281 152 278 M260 274 Q254 281 248 278" fill="none" stroke="${LINE}" stroke-width="3" stroke-linecap="round"/></g>`;
  },
  /* الشعر خلف الرأس: كتلة الخصل للولد، والشعر الطويل للبنت */
  hairBack(g) {
    if (g === 'girl') return outlined('<path d="M200 68 C 108 68 70 140 74 230 C 76 290 84 340 100 396 L 300 396 C 316 340 324 290 326 230 C 330 140 292 68 200 68 Z"/>', HAIR)
      + `<path d="M84 250 C 86 290 90 316 96 340 M316 250 C 314 290 310 316 304 340" fill="none" stroke="${HAIR_HI}" stroke-width="3.5" stroke-linecap="round"/>`;
    return outlined(boyBackCurls(), HAIR) + curlMarks([[96, 160, 12], [118, 104, 13], [168, 66, 13], [232, 66, 13], [282, 104, 13], [304, 160, 12]]);
  },
  /* العنق والقميص كما في صور الطفل: أزرق للولد، وردي للبنت */
  clothes(g) {
    const [c, cd] = SHIRT[g === 'girl' ? 'girl' : 'boy'];
    return `<path d="M170 318 L170 372 L230 372 L230 318 Z" fill="${SKIN}" stroke="${LINE}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M172 330 Q200 350 228 330 L228 318 L172 318 Z" fill="${SKIN_SH}"/>
      <path d="M58 422 C 60 392 92 372 152 364 Q200 394 248 364 C 308 372 340 392 342 422 Z" fill="${c}" stroke="${LINE}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M152 364 Q200 394 248 364 Q200 408 152 364 Z" fill="${cd}" stroke="${LINE}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M100 422 C 104 404 112 394 118 388 M300 422 C 296 404 288 394 282 388" fill="none" stroke="${cd}" stroke-width="4" stroke-linecap="round"/>`;
  },
  /* ضفيرتا البنت تنزلان أمام الكتفين */
  braids(g) {
    if (g !== 'girl') return '';
    const braid = (x, dir) => {
      let s = '';
      for (let i = 0; i < 5; i++) {
        const cx = x + dir * i * 1.5 + (i % 2 ? 5 : -5), cy = 286 + i * 23;
        s += `<ellipse cx="${cx}" cy="${cy}" rx="${16 - i}" ry="14" transform="rotate(${i % 2 ? 22 : -22} ${cx} ${cy})" fill="${HAIR}" stroke="${LINE}" stroke-width="3"/>
          <path d="M${cx - 7} ${cy - 4} Q${cx} ${cy - 10} ${cx + 7} ${cy - 4}" fill="none" stroke="${HAIR_HI}" stroke-width="3" stroke-linecap="round"/>`;
      }
      const bx = x + dir * 6, by = 286 + 5 * 23 - 8;
      return s + `<rect x="${bx - 9}" y="${by - 5}" width="18" height="10" rx="5" fill="#ff6fa8" stroke="${LINE}" stroke-width="2.5"/>
        <path d="M${bx - 8} ${by + 4} C ${bx - 10} ${by + 16} ${bx - 4} ${by + 20} ${bx} ${by + 24} C ${bx + 4} ${by + 20} ${bx + 10} ${by + 16} ${bx + 8} ${by + 4} Z" fill="${HAIR}" stroke="${LINE}" stroke-width="2.5" stroke-linejoin="round"/>`;
    };
    return braid(96, -1) + braid(304, 1);
  },
  hairFront(g) {
    if (g === 'girl') return outlined(GIRL_FRONT, HAIR, 8)
      + `<path d="M200 80 L 200 114" stroke="${LINE}" stroke-width="3" stroke-linecap="round"/>
      <path d="M180 86 C 146 92 116 120 104 170 M220 86 C 254 92 284 120 296 170 M160 98 C 140 112 128 128 122 146 M240 98 C 260 112 272 128 278 146" fill="none" stroke="${HAIR_HI}" stroke-width="3.5" stroke-linecap="round"/>`;
    return outlined(boyFringe(), HAIR, 8) + curlMarks([[108, 160, 10], [130, 136, 10], [176, 122, 10], [224, 122, 10], [270, 136, 10], [292, 160, 10], [200, 96, 13], [150, 100, 12], [250, 100, 12]]);
  },
  /* الرأس بتظليل ناعم: جانب أغمق، وظل الشعر على الجبهة، وخدّان ورديّان */
  headShape(g) {
    const id = `hclip-${g === 'girl' ? 'g' : 'b'}`;
    const shade = g === 'girl' ? GIRL_FRONT : boyFringe();
    return `<clipPath id="${id}">${HEAD}</clipPath>
      <ellipse cx="200" cy="222" rx="108" ry="122" fill="${SKIN_SH}"/>
      <g clip-path="url(#${id})"><ellipse cx="210" cy="214" rx="102" ry="120" fill="${SKIN}"/>
      <g fill="${SKIN_SH}" transform="translate(4 10)">${shade}</g></g>
      <ellipse cx="200" cy="222" rx="108" ry="122" fill="none" stroke="${LINE}" stroke-width="4"/>
      <ellipse cx="128" cy="266" rx="21" ry="13" fill="#f2877a" opacity=".5"/><ellipse cx="272" cy="266" rx="21" ry="13" fill="#f2877a" opacity=".5"/>`;
  },
  /* الوجه كاملاً */
  face(g) {
    return `<svg viewBox="0 0 400 420" class="face-svg" role="img">
      ${ART.hairBack(g)}${ART.clothes(g)}${ART.braids(g)}${ART.ear(80, false)}${ART.ear(320, true)}${ART.headShape(g)}${ART.hairFront(g)}
      ${ART.eyes(g)}${ART.nose()}${ART.mouth()}</svg>`;
  },
  /* قطع التركيب: كل قطعة مرسومة حول (0,0)، وموضعها الصحيح في الوجه */
  pieces(g) {
    return [
      { id: 'eye', home: [200, 195], svg: `<g transform="translate(-200 -195)">${ART.eyes(g)}</g>` },
      { id: 'nose', home: [202, 238], svg: `<g transform="translate(-202 -238)">${ART.nose()}<rect x="180" y="215" width="44" height="45" fill="transparent"/></g>` },
      { id: 'mouth', home: [200, 300], svg: `<g transform="translate(-200 -300)">${ART.mouth()}</g>` },
      { id: 'ear', key: 'earL', home: [80, 228], svg: ART.ear(0, false, 0) },
      { id: 'ear', key: 'earR', home: [320, 228], svg: ART.ear(0, true, 0) },
    ];
  },
  blankFace(g) {
    return `${ART.hairBack(g)}${ART.clothes(g)}${ART.braids(g)}${ART.headShape(g)}${ART.hairFront(g)}
      <g class="ghost" opacity=".18" stroke="#7a4a2a" stroke-dasharray="6 6" fill="none" stroke-width="3">
      <ellipse cx="158" cy="200" rx="24" ry="27"/><ellipse cx="242" cy="200" rx="24" ry="27"/>
      <ellipse cx="200" cy="240" rx="16" ry="18"/><path d="M148 279 Q200 362 252 279 Z"/>
      <ellipse cx="80" cy="228" rx="25" ry="38"/><ellipse cx="320" cy="228" rx="25" ry="38"/></g>`;
  },
  /* «ركّب الوجه» بالصور المولّدة: الصورة 1024 تُصغَّر إلى عرض 400 كالرسم بالكود.
     الأساس صورة الوجه بلا ملامح، وكل قطعة مقصوصة من صورة الوجه الكامل بشكل موضع لمسها. */
  imgScale: 400 / 1024,
  blankFaceImg(fi) {
    const k = ART.imgScale, [dx, dy, sc] = fi.blankFit || [0, 0, 1];
    return `<g transform="scale(${k})"><g transform="translate(${dx} ${dy}) scale(${sc})"><image href="${fi.blank}" width="${fi.w}" height="${fi.h}"/></g></g>`;
  },
  piecesImg(fi) {
    const k = ART.imgScale, sp = fi.spots, out = [];
    const cut = (key, list) => {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const [cx, cy, rx, ry] of list) { x0 = Math.min(x0, cx - rx); x1 = Math.max(x1, cx + rx); y0 = Math.min(y0, cy - ry); y1 = Math.max(y1, cy + ry); }
      const hx = (x0 + x1) / 2, hy = (y0 + y1) / 2, id = `pc-${key}-${fi.src.length}`;
      const clip = list.map(([cx, cy, rx, ry]) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/>`).join('');
      return { home: [hx * k, hy * k], svg: `<g transform="scale(${k}) translate(${-hx} ${-hy})"><clipPath id="${id}">${clip}</clipPath>
        <ellipse class="pc-hit" cx="${hx}" cy="${hy}" rx="${Math.max((x1 - x0) / 2, 120)}" ry="${Math.max((y1 - y0) / 2, 100)}" fill="#000" fill-opacity="0"/>
        <image href="${fi.src}" width="${fi.w}" height="${fi.h}" clip-path="url(#${id})"/>${list.map(([cx, cy, rx, ry]) => `<ellipse class="pc-ring" cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="#fff" stroke-width="6"/>`).join('')}</g>` };
    };
    const area = k => (fi.cut && fi.cut[k]) || sp[k], kept = fi.blankHas || [];
    if (sp.eye) out.push({ id: 'eye', ...cut('eye', area('eye')) });
    if (sp.nose) out.push({ id: 'nose', ...cut('nose', area('nose')) });
    if (sp.mouth) out.push({ id: 'mouth', ...cut('mouth', area('mouth')) });
    if (!kept.includes('ear')) (sp.ear || []).forEach((e, i) => out.push({ id: 'ear', key: i ? 'earR' : 'earL', ...cut(`ear${i}`, [e]) }));
    return out;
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
  /* أيقونات الأزرار مرسومة بالكود لتظهر بشكل واحد على كل الأجهزة (بدل الرموز التعبيرية) */
  icon: {
    home: `<svg class="ico" viewBox="0 0 48 48" aria-hidden="true"><path d="M8 23 24 9l16 14" fill="none" stroke="#3d2416" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 21 24 11l12 10v17a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3z" fill="#ffd36e" stroke="#3d2416" stroke-width="3" stroke-linejoin="round"/><path d="M7 24 24 9l17 15" fill="none" stroke="#ff7a59" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><rect x="20" y="28" width="8" height="13" rx="3" fill="#a0673f" stroke="#3d2416" stroke-width="2.5"/></svg>`,
    speaker: `<svg class="ico" viewBox="0 0 48 48" aria-hidden="true"><path d="M8 19h7l10-8v26l-10-8H8z" fill="#4db6ff" stroke="#3d2416" stroke-width="3" stroke-linejoin="round"/><path d="M31 18a9 9 0 0 1 0 12M35.5 13a15 15 0 0 1 0 22" fill="none" stroke="#3d2416" stroke-width="3.5" stroke-linecap="round"/></svg>`,
    next: `<svg class="ico" viewBox="0 0 48 48" aria-hidden="true"><path d="M30 10 15 24l15 14" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    again: `<svg class="ico" viewBox="0 0 48 48" aria-hidden="true"><path d="M37 25a13 13 0 1 1-4.5-10.2" fill="none" stroke="#2fbf71" stroke-width="5.5" stroke-linecap="round"/><path d="M36 8v10h-10" fill="none" stroke="#2fbf71" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    lock: `<svg class="ico" viewBox="0 0 48 48" aria-hidden="true"><path d="M15 22v-6a9 9 0 0 1 18 0v6" fill="none" stroke="#8d8d8d" stroke-width="4.5"/><rect x="10" y="21" width="28" height="21" rx="5" fill="#ffc83d" stroke="#3d2416" stroke-width="3"/><circle cx="24" cy="30" r="3" fill="#3d2416"/><path d="M24 31v5" stroke="#3d2416" stroke-width="3" stroke-linecap="round"/></svg>`,
    thumb: `<svg class="ico" viewBox="0 0 48 48" aria-hidden="true"><rect x="6" y="21" width="9" height="20" rx="3" fill="#fff" stroke="#3d2416" stroke-width="3"/><path d="M15 23l7-12c1.5-2.6 5.5-1.6 5.5 1.5V20h9a4 4 0 0 1 3.9 4.9l-2.6 12A5 5 0 0 1 32.9 41H15z" fill="#f1b78c" stroke="#3d2416" stroke-width="3" stroke-linejoin="round"/></svg>`,
  },
  /* اليدان من الصورة المولَّدة: كل إصبع منطقة لمس يظهر فوقها رقمه */
  handsImg(hi) {
    const fingers = hi.fingers.map(([cx, cy, rx, ry], i) => `<g class="finger" data-f="${i}">
      <ellipse class="f-hit" cx="${cx}" cy="${cy}" rx="${Math.max(rx, 34)}" ry="${Math.max(ry, 60)}" fill="#ffd84d" fill-opacity="0"/>
      <circle class="f-badge" cx="${cx}" cy="${cy - ry - 26}" r="34"/><text class="fnum" x="${cx}" y="${cy - ry - 14}" text-anchor="middle"></text></g>`).join('');
    return `<svg viewBox="0 0 ${hi.w} ${hi.h}" class="hands-svg hands-img"><image href="${hi.src}" width="${hi.w}" height="${hi.h}"/>${fingers}</svg>`;
  },
  /* صور الأعضاء الحسية للاختيار والمطابقة */
  organEmoji: { eye: '👁️', ear: '👂', nose: '👃', tongue: '👅', hand: '✋' },
};

if (typeof module !== 'undefined') module.exports = { ART, FACE_SPOTS };

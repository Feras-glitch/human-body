/* «أنا وجسمي» — مادة التطبيق كلها في هذا الملف: الكلمات والجمل والوحدات.
   كل نص يُقال له معرّف ثابت (id) يُربط به التسجيل الصوتي، فإن تغيّر النص لزم تسجيله من جديد.
   ar: النص بالتشكيل الكامل كما يُعرض. en: المعنى بالإنجليزية، zh: بالصينية، py: البينيين بعلامات النغمات — لولي الأمر والمعلمة فقط، ولا تظهر على شاشة الطفل. tr: نطق تقريبي بحروف لاتينية.
   الصيغ المخاطَبة لها نسختان: b للولد وg للبنت. لا عامية في أي نص. */
'use strict';

const BODY = { /* مواضع الأجزاء على صورة الولد/البنت (768×1152): [cx, cy, rx, ry] */
  boy: {
    src: 'img/s04-bodymap-boy.webp', w: 768, h: 1152,
    spots: {
      head: [[381, 177, 150, 165]], hair: [[374, 80, 130, 62]], neck: [[384, 330, 40, 22]],
      shoulder: [[290, 362, 38, 28], [478, 362, 38, 28]], belly: [[384, 535, 85, 60]],
      hand: [[105, 650, 55, 55], [663, 650, 55, 55]], finger: [[92, 690, 50, 38], [676, 690, 50, 38]],
      knee: [[318, 830, 40, 30], [450, 830, 40, 30]],
      leg: [[318, 730, 48, 70], [452, 730, 48, 70], [312, 940, 40, 70], [455, 940, 40, 70]],
      foot: [[268, 1090, 70, 35], [512, 1090, 70, 35]],
      chest: [[384, 440, 95, 55]], heart: [[420, 445, 30, 30]], stomach: [[410, 520, 40, 32]],
    },
  },
  girl: { src: 'img/s04-bodymap-girl.webp', w: 768, h: 1152 }, /* المواضع نفسها */
  backBoy: { src: 'img/hero-boy-4.webp', w: 221, h: 767, spots: { back: [[110, 270, 48, 75]] } },
  backGirl: { src: 'img/hero-girl-4.webp', w: 233, h: 777, spots: { back: [[116, 285, 50, 75]] } },
};
BODY.girl.spots = BODY.boy.spots;

/* صور الوجه المولّدة لنشاط «أين الأنف؟» و«ركّب الوجه» (1024×1024).
   ما دام ready=false يُستعمل الوجه المرسوم بالكود في art.js. عند وصول الصور:
   تُضبط spots لكل صورة، وblankFit = [dx, dy, scale] يطابق الوجه بلا ملامح على الوجه الكامل. */
/* صور مولَّدة تحل محل الرموز التعبيرية. تُفعَّل كل مجموعة بعد وصول صورها.
   units: img/n-unit-u1..u6.webp   organs: img/n-organ-<eye|ear|nose|tongue|hand>.webp
   hands: صورة اليدين للعدّ، fingers مواضع الأصابع العشرة [cx, cy, rx, ry] بإحداثيات الصورة. */
const ART_IMG = {
  units: true,
  organs: true,
  hands: { ready: true, src: 'img/n-hands.webp', w: 1536, h: 1024,
    fingers: [[112, 445, 50, 70], [232, 365, 46, 105], [361, 330, 44, 130], [495, 365, 48, 105], [625, 540, 72, 45],
      [911, 540, 72, 45], [1041, 365, 48, 105], [1175, 330, 44, 130], [1304, 365, 46, 105], [1424, 445, 50, 70]] },
};

/* صور الوجه المولَّدة (1024×1024). مناطق اللمس بإحداثيات الصورة نفسها.
   cut: حدود قطع القطع في لعبة «ركّب الوجه» (العين مع حاجبها).
   blankHas: ما بقي ظاهرًا في الوجه الفارغ فلا يُجعل قطعة (الأذنان موجودتان فيه). */
const FACE_IMG_SPOTS = {
  eye: [[418, 462, 58, 52], [608, 462, 58, 52]],
  ear: [[298, 524, 50, 68], [728, 524, 50, 68]],
  nose: [[516, 528, 38, 26]],
  mouth: [[517, 603, 78, 44]],
  tooth: [[518, 577, 62, 12]],
  tongue: [[518, 618, 38, 22]],
  hair: [[512, 228, 255, 92]],
};
const FACE_IMG_CUT = {
  eye: [[412, 440, 74, 86], [612, 440, 74, 86]],
  mouth: [[517, 603, 84, 50]],
};
const FACE_IMG = {
  boy: { ready: true, src: 'img/n-face-b.webp', blank: 'img/n-face-blank-b.webp', w: 1024, h: 1024, blankFit: [0, 0, 1], spots: FACE_IMG_SPOTS, cut: FACE_IMG_CUT, blankHas: ['ear'] },
  girl: { ready: true, src: 'img/n-face-g.webp', blank: 'img/n-face-blank-g.webp', w: 1024, h: 1024, blankFit: [0, 0, 1], spots: FACE_IMG_SPOTS, cut: FACE_IMG_CUT, blankHas: ['ear'] },
};

/* الكلمات. pic: أين تُرسم — face (الوجه المرسوم) أو body (صورة الطفل) أو back أو img (صورة عضو) أو scene (صورة مشهد للولد أو البنت: img/n-<scene>-b|g.webp، والرمز التعبيري emoji احتياط إن لم تُحمَّل). obj: صورة الشيء وحده في نشاط المطابقة: img/n-obj-<obj>.webp */
const WORDS = {
  /* ١ وجهي */
  eye:    { ar: 'عَيْنٌ', en: 'eye', zh: '眼睛', py: 'yǎnjing', tr: 'ʿayn', s: 'هٰذِهِ عَيْنِي', sen: 'This is my eye.', q: 'أَيْنَ الْعَيْنُ؟', two: 'لِي عَيْنانِ', twoEn: 'I have two eyes.', pic: 'face' },
  ear:    { ar: 'أُذُنٌ', en: 'ear', zh: '耳朵', py: 'ěrduo', tr: 'udhun', s: 'هٰذِهِ أُذُنِي', sen: 'This is my ear.', q: 'أَيْنَ الْأُذُنُ؟', two: 'لِي أُذُنانِ', twoEn: 'I have two ears.', pic: 'face' },
  nose:   { ar: 'أَنْفٌ', en: 'nose', zh: '鼻子', py: 'bízi', tr: 'anf', s: 'هٰذا أَنْفِي', sen: 'This is my nose.', q: 'أَيْنَ الْأَنْفُ؟', pic: 'face' },
  mouth:  { ar: 'فَمٌ', en: 'mouth', zh: '嘴巴', py: 'zuǐba', tr: 'fam', s: 'هٰذا فَمِي', sen: 'This is my mouth.', q: 'أَيْنَ الْفَمُ؟', pic: 'face' },
  hair:   { ar: 'شَعْرٌ', en: 'hair', zh: '头发', py: 'tóufa', tr: 'shaʿr', s: 'هٰذا شَعْرِي', sen: 'This is my hair.', q: 'أَيْنَ الشَّعْرُ؟', pic: 'face' },
  tooth:  { ar: 'سِنٌّ', en: 'tooth', zh: '牙齿', py: 'yáchǐ', tr: 'sinn', s: 'هٰذِهِ سِنِّي', sen: 'This is my tooth.', q: 'أَيْنَ السِّنُّ؟', pic: 'face' },
  tongue: { ar: 'لِسانٌ', en: 'tongue', zh: '舌头', py: 'shétou', tr: 'lisān', s: 'هٰذا لِسانِي', sen: 'This is my tongue.', q: 'أَيْنَ اللِّسانُ؟', pic: 'face' },
  /* ٢ جسمي */
  head:     { ar: 'رَأْسٌ', en: 'head', zh: '头', py: 'tóu', tr: 'raʾs', s: 'هٰذا رَأْسِي', sen: 'This is my head.', q: 'أَيْنَ الرَّأْسُ؟', pic: 'body' },
  neck:     { ar: 'رَقَبَةٌ', en: 'neck', zh: '脖子', py: 'bózi', tr: 'raqaba', s: 'هٰذِهِ رَقَبَتِي', sen: 'This is my neck.', q: 'أَيْنَ الرَّقَبَةُ؟', pic: 'body' },
  shoulder: { ar: 'كَتِفٌ', en: 'shoulder', zh: '肩膀', py: 'jiānbǎng', tr: 'katif', s: 'هٰذا كَتِفِي', sen: 'This is my shoulder.', q: 'أَيْنَ الْكَتِفُ؟', pic: 'body' },
  hand:     { ar: 'يَدٌ', en: 'hand', zh: '手', py: 'shǒu', tr: 'yad', s: 'هٰذِهِ يَدِي', sen: 'This is my hand.', q: 'أَيْنَ الْيَدُ؟', two: 'لِي يَدانِ', twoEn: 'I have two hands.', pic: 'body' },
  finger:   { ar: 'إِصْبَعٌ', en: 'finger', zh: '手指', py: 'shǒuzhǐ', tr: 'iṣbaʿ', s: 'هٰذِهِ إِصْبَعِي', sen: 'This is my finger.', pic: 'body' },
  belly:    { ar: 'بَطْنٌ', en: 'tummy', zh: '肚子', py: 'dùzi', tr: 'baṭn', s: 'هٰذا بَطْنِي', sen: 'This is my tummy.', q: 'أَيْنَ الْبَطْنُ؟', pic: 'body' },
  back:     { ar: 'ظَهْرٌ', en: 'back', zh: '背', py: 'bèi', tr: 'ẓahr', s: 'هٰذا ظَهْرِي', sen: 'This is my back.', pic: 'back' },
  leg:      { ar: 'رِجْلٌ', en: 'leg', zh: '腿', py: 'tuǐ', tr: 'rijl', s: 'هٰذِهِ رِجْلِي', sen: 'This is my leg.', q: 'أَيْنَ الرِّجْلُ؟', two: 'لِي رِجْلانِ', twoEn: 'I have two legs.', pic: 'body' },
  knee:     { ar: 'رُكْبَةٌ', en: 'knee', zh: '膝盖', py: 'xīgài', tr: 'rukba', s: 'هٰذِهِ رُكْبَتِي', sen: 'This is my knee.', q: 'أَيْنَ الرُّكْبَةُ؟', pic: 'body' },
  foot:     { ar: 'قَدَمٌ', en: 'foot', zh: '脚', py: 'jiǎo', tr: 'qadam', s: 'هٰذِهِ قَدَمِي', sen: 'This is my foot.', q: 'أَيْنَ الْقَدَمُ؟', pic: 'body' },
  /* ٣ حواسي: الفعل وعضوه */
  see:   { ar: 'أَرَى', en: 'I see', zh: '我看', py: 'wǒ kàn', tr: 'arā', s: 'أَرَى بِعَيْنَيَّ', sen: 'I see with my eyes.', q: 'بِماذا أَرَى؟', organ: 'eye', emoji: '🌈', pic: 'scene', scene: 'see', obj: 'rainbow' },
  hear:  { ar: 'أَسْمَعُ', en: 'I hear', zh: '我听', py: 'wǒ tīng', tr: 'asmaʿu', s: 'أَسْمَعُ بِأُذُنَيَّ', sen: 'I hear with my ears.', q: 'بِماذا أَسْمَعُ؟', organ: 'ear', emoji: '🔔', pic: 'scene', scene: 'hear', obj: 'bell' },
  smell: { ar: 'أَشَمُّ', en: 'I smell', zh: '我闻', py: 'wǒ wén', tr: 'ashammu', s: 'أَشَمُّ بِأَنْفِي', sen: 'I smell with my nose.', q: 'بِماذا أَشَمُّ؟', organ: 'nose', emoji: '🌸', pic: 'scene', scene: 'smell', obj: 'flower' },
  taste: { ar: 'أَذُوقُ', en: 'I taste', zh: '我尝', py: 'wǒ cháng', tr: 'adhūqu', s: 'أَذُوقُ بِلِسانِي', sen: 'I taste with my tongue.', q: 'بِماذا أَذُوقُ؟', organ: 'tongue', emoji: '🍓', pic: 'scene', scene: 'taste', obj: 'strawberry' },
  touch: { ar: 'أَلْمِسُ', en: 'I touch', zh: '我摸', py: 'wǒ mō', tr: 'almisu', s: 'أَلْمِسُ بِيَدِي', sen: 'I touch with my hand.', q: 'بِماذا أَلْمِسُ؟', organ: 'hand', emoji: '🧸', pic: 'scene', scene: 'touch', obj: 'teddy' },
  /* ٤ أتحرك */
  walk:  { ar: 'أَمْشِي', en: 'I walk', zh: '我走', py: 'wǒ zǒu', tr: 'amshī', s: 'أَنا أَمْشِي', sen: 'I am walking.', emoji: '🚶', pic: 'scene', scene: 'walk' },
  run:   { ar: 'أَجْرِي', en: 'I run', zh: '我跑', py: 'wǒ pǎo', tr: 'ajrī', s: 'أَنا أَجْرِي', sen: 'I am running.', emoji: '🏃', pic: 'scene', scene: 'run' },
  clap:  { ar: 'أُصَفِّقُ', en: 'I clap', zh: '我拍手', py: 'wǒ pāishǒu', tr: 'uṣaffiqu', s: 'أَنا أُصَفِّقُ', sen: 'I am clapping.', emoji: '👏', pic: 'scene', scene: 'clap' },
  eat:   { ar: 'آكُلُ', en: 'I eat', zh: '我吃', py: 'wǒ chī', tr: 'ākulu', s: 'أَنا آكُلُ', sen: 'I am eating.', emoji: '🍽️', pic: 'scene', scene: 'eat' },
  drink: { ar: 'أَشْرَبُ', en: 'I drink', zh: '我喝', py: 'wǒ hē', tr: 'ashrabu', s: 'أَنا أَشْرَبُ', sen: 'I am drinking.', emoji: '🥛', pic: 'scene', scene: 'drink' },
  sleep: { ar: 'أَنامُ', en: 'I sleep', zh: '我睡觉', py: 'wǒ shuìjiào', tr: 'anāmu', s: 'أَنا أَنامُ', sen: 'I am sleeping.', emoji: '😴', pic: 'scene', scene: 'sleep' },
  /* ٥ داخل جسمي */
  heart:   { ar: 'قَلْبٌ', en: 'heart', zh: '心脏', py: 'xīnzàng', tr: 'qalb', s: 'قَلْبِي يَدُقُّ: دُمْ، دُمْ', sen: 'My heart beats: dum, dum.', q: 'أَيْنَ الْقَلْبُ؟', img: 'img/sv-heart-ext.webp', pic: 'img' },
  lungs:   { ar: 'رِئَتانِ', en: 'lungs', zh: '肺', py: 'fèi', tr: 'riʾatān', s: 'أَتَنَفَّسُ بِرِئَتَيَّ', sen: 'I breathe with my lungs.', q: 'أَيْنَ الرِّئَتانِ؟', img: 'img/sv-lungs.webp', pic: 'img' },
  bones:   { ar: 'عِظامٌ', en: 'bones', zh: '骨头', py: 'gǔtou', tr: 'ʿiẓām', s: 'عِظامِي قَوِيَّةٌ', sen: 'My bones are strong.', q: 'أَيْنَ الْعِظامُ؟', img: 'img/sv-skeleton.webp', pic: 'img' },
  stomach: { ar: 'مَعِدَةٌ', en: 'stomach', zh: '胃', py: 'wèi', tr: 'maʿida', s: 'الطَّعامُ يَذْهَبُ إِلَى مَعِدَتِي', sen: 'Food goes to my stomach.', q: 'أَيْنَ الْمَعِدَةُ؟', img: 'img/sv-stomach.webp', pic: 'img' },
  /* ٦ أعتني بجسمي */
  wash:   { ar: 'أَغْسِلُ يَدَيَّ', en: 'I wash my hands', zh: '我洗手', py: 'wǒ xǐ shǒu', tr: 'aghsilu yadayya', s: 'أَغْسِلُ يَدَيَّ بِالْماءِ وَالصّابُونِ', sen: 'I wash my hands with water and soap.', emoji: '🧼', pic: 'scene', scene: 'wash' },
  brush:  { ar: 'أُنَظِّفُ أَسْنانِي', en: 'I brush my teeth', zh: '我刷牙', py: 'wǒ shuā yá', tr: 'unaẓẓifu asnānī', s: 'أُنَظِّفُ أَسْنانِي بِالْفُرْشاةِ', sen: 'I clean my teeth with the brush.', emoji: '🪥', pic: 'scene', scene: 'brush' },
  water:  { ar: 'أَشْرَبُ الْماءَ', en: 'I drink water', zh: '我喝水', py: 'wǒ hē shuǐ', tr: 'ashrabu al-māʾ', s: 'أَشْرَبُ الْماءَ كُلَّ يَوْمٍ', sen: 'I drink water every day.', emoji: '💧', pic: 'scene', scene: 'water' },
  fruit:  { ar: 'آكُلُ الْفاكِهَةَ', en: 'I eat fruit', zh: '我吃水果', py: 'wǒ chī shuǐguǒ', tr: 'ākulu al-fākiha', s: 'الْفاكِهَةُ مُفِيدَةٌ لِجِسْمِي', sen: 'Fruit is good for my body.', emoji: '🍎', pic: 'scene', scene: 'fruit' },
  early:  { ar: 'أَنامُ مُبَكِّرًا', en: 'I sleep early', zh: '我早睡', py: 'wǒ zǎo shuì', tr: 'anāmu mubakkiran', s: 'أَنامُ مُبَكِّرًا فَيَرْتاحُ جِسْمِي', sen: 'I sleep early, so my body rests.', emoji: '🛌', pic: 'scene', scene: 'early' },
};

/* الأعداد من ١ إلى ١٠ (لعدّ الأصابع): [عربي، إنجليزي، نطق، صيني، بينيين] */
const NUMBERS = [
  ['واحِدٌ', 'one', 'wāḥid', '一', 'yī'], ['اثْنانِ', 'two', 'ithnān', '二', 'èr'], ['ثَلاثَةٌ', 'three', 'thalātha', '三', 'sān'], ['أَرْبَعَةٌ', 'four', 'arbaʿa', '四', 'sì'],
  ['خَمْسَةٌ', 'five', 'khamsa', '五', 'wǔ'], ['سِتَّةٌ', 'six', 'sitta', '六', 'liù'], ['سَبْعَةٌ', 'seven', 'sabʿa', '七', 'qī'], ['ثَمانِيَةٌ', 'eight', 'thamāniya', '八', 'bā'],
  ['تِسْعَةٌ', 'nine', 'tisʿa', '九', 'jiǔ'], ['عَشَرَةٌ', 'ten', 'ʿashara', '十', 'shí'],
];

/* أوامر حركية: الطفل يفعلها وولي الأمر يؤكد */
const COMMANDS = {
  touchNose:   { b: 'الْمِسْ أَنْفَكَ', g: 'الْمِسِي أَنْفَكِ', en: 'Touch your nose.', show: 'nose' },
  closeEyes:   { b: 'أَغْمِضْ عَيْنَيْكَ', g: 'أَغْمِضِي عَيْنَيْكِ', en: 'Close your eyes.', show: 'eye' },
  openMouth:   { b: 'افْتَحْ فَمَكَ', g: 'افْتَحِي فَمَكِ', en: 'Open your mouth.', show: 'mouth' },
  touchEars:   { b: 'الْمِسْ أُذُنَيْكَ', g: 'الْمِسِي أُذُنَيْكِ', en: 'Touch your ears.', show: 'ear' },
  touchHair:   { b: 'الْمِسْ شَعْرَكَ', g: 'الْمِسِي شَعْرَكِ', en: 'Touch your hair.', show: 'hair' },
  touchHead:   { b: 'الْمِسْ رَأْسَكَ', g: 'الْمِسِي رَأْسَكِ', en: 'Touch your head.', show: 'head' },
  raiseHands:  { b: 'ارْفَعْ يَدَيْكَ', g: 'ارْفَعِي يَدَيْكِ', en: 'Raise your hands.', show: 'hand' },
  touchKnees:  { b: 'الْمِسْ رُكْبَتَيْكَ', g: 'الْمِسِي رُكْبَتَيْكِ', en: 'Touch your knees.', show: 'knee' },
  touchBelly:  { b: 'الْمِسْ بَطْنَكَ', g: 'الْمِسِي بَطْنَكِ', en: 'Touch your tummy.', show: 'belly' },
  shrug:       { b: 'حَرِّكْ كَتِفَيْكَ', g: 'حَرِّكِي كَتِفَيْكِ', en: 'Move your shoulders.', show: 'shoulder' },
  stamp:       { b: 'اضْرِبِ الْأَرْضَ بِقَدَمِكَ', g: 'اضْرِبِي الْأَرْضَ بِقَدَمِكِ', en: 'Stamp your foot.', show: 'foot' },
  walkCmd:     { b: 'امْشِ', g: 'امْشِي', en: 'Walk.', emoji: '🚶', scene: 'walk' },
  jumpCmd:     { b: 'اقْفِزْ', g: 'اقْفِزِي', en: 'Jump.', emoji: '⬆️', scene: 'jump' },
  clapCmd:     { b: 'صَفِّقْ', g: 'صَفِّقِي', en: 'Clap.', emoji: '👏', scene: 'clap' },
  standCmd:    { b: 'قِفْ', g: 'قِفِي', en: 'Stand up.', emoji: '🧍', scene: 'stand' },
  sitCmd:      { b: 'اجْلِسْ', g: 'اجْلِسِي', en: 'Sit down.', emoji: '🪑', scene: 'sit' },
  handOnChest: { b: 'ضَعْ يَدَكَ عَلَى صَدْرِكَ', g: 'ضَعِي يَدَكِ عَلَى صَدْرِكِ', en: 'Put your hand on your chest.', show: 'chest' },
  breathe:     { b: 'خُذْ نَفَسًا عَمِيقًا', g: 'خُذِي نَفَسًا عَمِيقًا', en: 'Take a deep breath.', emoji: '🌬️', scene: 'breathe' },
};

/* عبارات عامة تتكرر */
const PHRASES = {
  bismillah: { ar: 'بِسْمِ اللَّهِ', en: 'In the name of Allah.' },
  hamd:      { ar: 'الْحَمْدُ لِلَّهِ', en: 'Praise be to Allah.' },
  good:      { b: 'أَحْسَنْتَ!', g: 'أَحْسَنْتِ!', en: 'Well done!' },
  great:     { ar: 'رائِعٌ!', en: 'Wonderful!' },
  again:     { b: 'حاوِلْ مَرَّةً أُخْرَى', g: 'حاوِلِي مَرَّةً أُخْرَى', en: 'Try again.' },
  listen:    { b: 'اسْمَعْ وَاخْتَرْ', g: 'اسْمَعِي وَاخْتارِي', en: 'Listen and choose.' },
  doIt:      { b: 'افْعَلْ مِثْلِي', g: 'افْعَلِي مِثْلِي', en: 'Do as I do.' },
  learnNow:  { ar: 'هَيّا نَتَعَلَّمُ', en: "Let's learn." },
  playNow:   { ar: 'هَيّا نَلْعَبُ', en: "Let's play." },
  buildFace: { b: 'رَكِّبِ الْوَجْهَ', g: 'رَكِّبِي الْوَجْهَ', en: 'Build the face.' },
  countFingers: { b: 'عُدَّ أَصابِعَكَ', g: 'عُدِّي أَصابِعَكِ', en: 'Count your fingers.' },
  tenFingers: { ar: 'لِي عَشْرُ أَصابِعَ', en: 'I have ten fingers.' },
  matchIt:   { b: 'صِلْ كُلَّ صُورَةٍ بِصاحِبَتِها', g: 'صِلِي كُلَّ صُورَةٍ بِصاحِبَتِها', en: 'Match each picture with its partner.' },
  orderIt:   { b: 'رَتِّبِ الصُّوَرَ', g: 'رَتِّبِي الصُّوَرَ', en: 'Put the pictures in order.' },
  myWords:   { ar: 'كَلِماتِي', en: 'My words' },
  done:      { b: 'أَنْهَيْتَ الدَّرْسَ', g: 'أَنْهَيْتِ الدَّرْسَ', en: 'You finished the lesson.' },
  beforeEat: { ar: 'قَبْلَ الْأَكْلِ أَقُولُ: بِسْمِ اللَّهِ', en: 'Before eating I say: Bismillah.', scene: 'story-m5' },
  afterEat:  { ar: 'بَعْدَ الْأَكْلِ أَقُولُ: الْحَمْدُ لِلَّهِ', en: 'After eating I say: Alhamdulillah.', scene: 'after-eat' },
  boy:       { ar: 'وَلَدٌ', en: 'boy' },
  girl:      { ar: 'بِنْتٌ', en: 'girl' },
  whoAreYou: { ar: 'وَلَدٌ أَمْ بِنْتٌ؟', en: 'A boy or a girl?' },
};

/* قصص قصيرة: إطارات بصورة وجملة */
const STORIES = {
  washStory: { title: 'أَغْسِلُ يَدَيَّ', en: 'I wash my hands', frames: [
    { id: 'w1', scene: 'story-w1', e: '🚰', ar: 'أَفْتَحُ الْماءَ', en: 'I turn on the water.' },
    { id: 'w2', scene: 'story-w2', e: '🧼', ar: 'آخُذُ الصّابُونَ', en: 'I take the soap.' },
    { id: 'w3', scene: 'story-w3', e: '👐', ar: 'أَفْرُكُ يَدَيَّ', en: 'I rub my hands.' },
    { id: 'w4', scene: 'story-w4', e: '💦', ar: 'أَغْسِلُ يَدَيَّ بِالْماءِ', en: 'I rinse my hands with water.' },
    { id: 'w5', scene: 'story-w5', e: '🧻', ar: 'أُنَشِّفُ يَدَيَّ', en: 'I dry my hands.' },
  ] },
  morningStory: { title: 'صَباحُ الْخَيْرِ يا جِسْمِي', en: 'Good morning, my body', frames: [
    { id: 'm1', scene: 'story-m1', e: '☀️', ar: 'أَسْتَيْقِظُ وَأَقُولُ: الْحَمْدُ لِلَّهِ', en: 'I wake up and say: Alhamdulillah.' },
    { id: 'm2', scene: 'story-m2', e: '👀', ar: 'أَفْتَحُ عَيْنَيَّ', en: 'I open my eyes.' },
    { id: 'm3', scene: 'story-m3', e: '🙆', ar: 'أَرْفَعُ يَدَيَّ', en: 'I raise my hands.' },
    { id: 'm4', scene: 'story-m4', e: '🚶', ar: 'أَمْشِي إِلَى الْمائِدَةِ', en: 'I walk to the table.' },
    { id: 'm5', scene: 'story-m5', e: '🍎', ar: 'أَقُولُ: بِسْمِ اللَّهِ، وَآكُلُ', en: 'I say Bismillah and eat.' },
  ] },
};

/* أناشيد قصيرة (تُسجَّل بصوت ولي الأمر أو المطوّر) */
const SONGS = {
  songFace: { title: 'وَجْهِي', en: 'My face', lines: [
    ['عَيْنِي أَرَى بِها', 'With my eye I see'], ['أُذُنِي أَسْمَعُ بِها', 'With my ear I hear'],
    ['أَنْفِي أَشَمُّ بِهِ', 'With my nose I smell'], ['فَمِي أَتَكَلَّمُ بِهِ', 'With my mouth I speak'],
    ['الْحَمْدُ لِلَّهِ', 'Praise be to Allah'] ] },
  songBody: { title: 'جِسْمِي', en: 'My body', lines: [
    ['رَأْسِي، كَتِفِي، رُكْبَتِي، قَدَمِي', 'Head, shoulder, knee, foot'], ['يَدِي تُصَفِّقُ', 'My hand claps'],
    ['رِجْلِي تَمْشِي', 'My leg walks'], ['الْحَمْدُ لِلَّهِ', 'Praise be to Allah'] ] },
  songSenses: { title: 'حَواسِّي', en: 'My senses', lines: [
    ['أَرَى بِعَيْنَيَّ', 'I see with my eyes'], ['أَسْمَعُ بِأُذُنَيَّ', 'I hear with my ears'],
    ['أَشَمُّ بِأَنْفِي، أَذُوقُ بِلِسانِي', 'I smell with my nose, I taste with my tongue'],
    ['أَلْمِسُ بِيَدِي', 'I touch with my hand'], ['الْحَمْدُ لِلَّهِ', 'Praise be to Allah'] ] },
  songMove: { title: 'أَتَحَرَّكُ', en: 'I move', lines: [
    ['أَمْشِي، أَمْشِي', 'I walk, I walk'], ['أَجْرِي، أَجْرِي', 'I run, I run'],
    ['أُصَفِّقُ، أُصَفِّقُ', 'I clap, I clap'], ['ثُمَّ أَنامُ', 'Then I sleep'] ] },
  songInside: { title: 'داخِلَ جِسْمِي', en: 'Inside my body', lines: [
    ['قَلْبِي يَدُقُّ: دُمْ، دُمْ', 'My heart beats: dum, dum'], ['رِئَتايَ تَتَنَفَّسانِ', 'My lungs breathe'],
    ['عِظامِي قَوِيَّةٌ', 'My bones are strong'], ['الْحَمْدُ لِلَّهِ', 'Praise be to Allah'] ] },
  songCare: { title: 'أَعْتَنِي بِجِسْمِي', en: 'I take care of my body', lines: [
    ['أَغْسِلُ يَدَيَّ', 'I wash my hands'], ['أُنَظِّفُ أَسْنانِي', 'I clean my teeth'],
    ['أَشْرَبُ الْماءَ، وَأَنامُ مُبَكِّرًا', 'I drink water and sleep early'], ['الْحَمْدُ لِلَّهِ', 'Praise be to Allah'] ] },
};

/* الوحدات وخطواتها. كل وحدة تبدأ بـ«بسم الله» وتنتهي بـ«الحمد لله».
   أنواع الخطوات: learn (بطاقة كلمة)، two (المثنى)، find (أين؟ على الصورة)، pick (اسمع واختر من صور)،
   tpr (أمر حركي)، build (ركّب الوجه)، count (عدّ الأصابع)، match (صِل)، story، song، order (رتّب)، beat (القلب والتنفس) */
const UNITS = [
  { id: 'u1', title: 'وَجْهِي', en: 'My face', icon: '🙂', color: '#ffb84d', steps: [
    { t: 'learn', w: ['eye', 'ear', 'nose', 'mouth'] },
    { t: 'find', on: 'face', w: ['eye', 'nose', 'mouth', 'ear'] },
    { t: 'learn', w: ['hair', 'tooth', 'tongue'] },
    { t: 'two', w: ['eye', 'ear'] },
    { t: 'tpr', c: ['touchNose', 'closeEyes', 'openMouth', 'touchEars', 'touchHair'] },
    { t: 'build' },
    { t: 'find', on: 'face', w: ['hair', 'tongue', 'tooth', 'eye', 'ear', 'nose'] },
    { t: 'song', id: 'songFace' },
  ] },
  { id: 'u2', title: 'جِسْمِي', en: 'My body', icon: '🧒', color: '#4db6ff', steps: [
    { t: 'learn', w: ['head', 'neck', 'shoulder', 'belly'] },
    { t: 'find', on: 'body', w: ['head', 'belly', 'shoulder', 'neck'] },
    { t: 'learn', w: ['hand', 'finger', 'leg', 'knee', 'foot', 'back'] },
    { t: 'two', w: ['hand', 'leg'] },
    { t: 'count' },
    { t: 'tpr', c: ['touchHead', 'raiseHands', 'touchKnees', 'touchBelly', 'shrug', 'stamp'] },
    { t: 'find', on: 'body', w: ['hand', 'foot', 'knee', 'leg', 'head', 'belly'] },
    { t: 'song', id: 'songBody' },
  ] },
  { id: 'u3', title: 'حَواسِّي', en: 'My senses', icon: '👀', color: '#b07cff', steps: [
    { t: 'learn', w: ['see', 'hear', 'smell', 'taste', 'touch'] },
    { t: 'pick', mode: 'organ', w: ['see', 'hear', 'smell', 'taste', 'touch'] },
    { t: 'match', w: ['see', 'hear', 'smell', 'taste', 'touch'] },
    { t: 'song', id: 'songSenses' },
  ] },
  { id: 'u4', title: 'أَتَحَرَّكُ', en: 'I move', icon: '🏃', color: '#4dd08a', steps: [
    { t: 'learn', w: ['walk', 'run', 'clap', 'eat', 'drink', 'sleep'] },
    { t: 'pick', w: ['walk', 'run', 'clap', 'eat', 'drink', 'sleep'] },
    { t: 'tpr', c: ['standCmd', 'walkCmd', 'jumpCmd', 'clapCmd', 'sitCmd'] },
    { t: 'story', id: 'morningStory' },
    { t: 'song', id: 'songMove' },
  ] },
  { id: 'u5', title: 'داخِلَ جِسْمِي', en: 'Inside my body', icon: '❤️', color: '#ff6b8a', steps: [
    { t: 'learn', w: ['heart', 'lungs', 'bones', 'stomach'] },
    { t: 'beat' },
    { t: 'pick', w: ['heart', 'lungs', 'bones', 'stomach'] },
    { t: 'tpr', c: ['handOnChest', 'breathe', 'touchBelly'] },
    { t: 'song', id: 'songInside' },
  ] },
  { id: 'u6', title: 'أَعْتَنِي بِجِسْمِي', en: 'I take care of my body', icon: '🧼', color: '#2ec4c4', steps: [
    { t: 'learn', w: ['wash', 'brush', 'water', 'fruit', 'early'] },
    { t: 'story', id: 'washStory' },
    { t: 'order', id: 'washStory', take: ['w2', 'w3', 'w5'] },
    { t: 'say', p: ['beforeEat', 'afterEat'] },
    { t: 'pick', w: ['wash', 'brush', 'water', 'fruit', 'early'] },
    { t: 'song', id: 'songCare' },
  ] },
];

/* قائمة كل ما يُقال (للصوت واستوديو التسجيل). المعرّف: نوع.مفتاح[.ولد/بنت] */
function allLines() {
  const L = [];
  const add = (id, ar, en, group) => L.push({ id, ar, en, group });
  for (const [k, w] of Object.entries(WORDS)) {
    add(`w.${k}`, w.ar, w.en, 'كلمات');
    add(`s.${k}`, w.s, w.sen, 'جمل');
    if (w.q) add(`q.${k}`, w.q, `Where is the ${w.en}?`, 'أسئلة');
    if (w.two) add(`t.${k}`, w.two, w.twoEn, 'جمل');
  }
  NUMBERS.forEach(([ar, en], i) => add(`n.${i + 1}`, ar, en, 'أعداد'));
  for (const [k, c] of Object.entries(COMMANDS)) { add(`c.${k}.b`, c.b, c.en + ' (boy)', 'أوامر'); add(`c.${k}.g`, c.g, c.en + ' (girl)', 'أوامر'); }
  for (const [k, p] of Object.entries(PHRASES)) {
    if (p.ar) add(`p.${k}`, p.ar, p.en, 'عبارات');
    else { add(`p.${k}.b`, p.b, p.en + ' (boy)', 'عبارات'); add(`p.${k}.g`, p.g, p.en + ' (girl)', 'عبارات'); }
  }
  for (const [k, s] of Object.entries(STORIES)) { add(`st.${k}`, s.title, s.en, 'قصص'); s.frames.forEach(f => add(`st.${k}.${f.id}`, f.ar, f.en, 'قصص')); }
  for (const [k, s] of Object.entries(SONGS)) { add(`so.${k}`, s.lines.map(l => l[0]).join('\n'), s.lines.map(l => l[1]).join(' / '), 'أناشيد'); }
  for (const u of UNITS) add(`u.${u.id}`, u.title, u.en, 'عناوين');
  return L;
}

/* تسجيلات الكلمات بالإنجليزية والصينية لصفحة «كلماتي»: المعرّف en:w.eye و zh:w.eye، والبصمة نص الكلمة بتلك اللغة */
function allForeign() {
  const L = [];
  for (const [k, w] of Object.entries(WORDS)) {
    L.push({ id: `en:w.${k}`, lang: 'en', text: w.en, ar: w.ar, group: 'English' });
    L.push({ id: `zh:w.${k}`, lang: 'zh', text: w.zh, ar: w.ar, py: w.py, group: '中文' });
  }
  return L;
}

if (typeof module !== 'undefined') module.exports = { BODY, FACE_IMG, ART_IMG, WORDS, NUMBERS, COMMANDS, PHRASES, STORIES, SONGS, UNITS, allLines, allForeign };

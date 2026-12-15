# صور مقترحة بدل الرموز التعبيرية

الأفعال والحواس والعادات والقصص تظهر الآن برموز تعبيرية مؤقتة. هذه أوصاف لصور تُرسم بأسلوب واحد، والوصف بالإنجليزية لأن أدوات الرسم تفهمها أفضل.

**الأسلوب لكل الصور:** flat children's book illustration, soft rounded shapes, warm pastel palette, plain cream background (#fff8ec), one child aged 4–5, modest clothing, no text, square 1024×1024. نسخة للولد ونسخة للبنت لكل صورة فيها طفل.

## الحواس (الوحدة ٣)
| الكلمة | الوصف |
|---|---|
| أَرَى | child looking at a rainbow, eyes wide open, hand shading eyes |
| أَسْمَعُ | child cupping hand behind ear, a small bell ringing nearby |
| أَشَمُّ | child smelling a pink flower with eyes closed |
| أَذُوقُ | child tasting a strawberry, happy face |
| أَلْمِسُ | child gently touching a soft teddy bear |

## الحركة (الوحدة ٤)
| الكلمة | الوصف |
|---|---|
| أَمْشِي | child walking on a path, side view |
| أَجْرِي | child running happily |
| أُصَفِّقُ | child clapping hands, motion lines |
| آكُلُ | child sitting at a table eating with a spoon |
| أَشْرَبُ | child drinking a cup of milk |
| أَنامُ | child sleeping in bed with a blanket, moon at the window |

## العناية (الوحدة ٦)
| الكلمة | الوصف |
|---|---|
| أَغْسِلُ يَدَيَّ | child washing hands with soap bubbles at a sink |
| أُنَظِّفُ أَسْنانِي | child brushing teeth in front of a mirror |
| أَشْرَبُ الْماءَ | child drinking a glass of water |
| آكُلُ الْفاكِهَةَ | child holding an apple, bowl of fruit nearby |
| أَنامُ مُبَكِّرًا | child going to bed, clock showing early evening |

## قصة غسل اليدين
w1 opening the tap · w2 taking the soap · w3 rubbing hands with bubbles · w4 rinsing under water · w5 drying with a towel

## قصة الصباح
m1 waking up stretching in bed, morning sun · m2 opening eyes · m3 raising both hands · m4 walking to the breakfast table · m5 sitting at the table about to eat

## طريقة الاستبدال
- للكلمة: ضع الصورة في `img/` بصيغة webp، وفي `data.js` غيّر `pic: 'emoji'` إلى `pic: 'img'` وأضف `img: 'img/اسم-الصورة.webp'`، وأضف الملف إلى قائمة `CORE` في `sw.js`.
- لإطارات القصص: تحتاج تعديلاً صغيراً في `app.js` ليقبل صورة بدل الرمز.
- إن اختلفت صورة الولد عن البنت: يلزم حقل لكل منهما، وهو تعديل صغير أيضاً.

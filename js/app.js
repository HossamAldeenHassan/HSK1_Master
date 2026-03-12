
// --- SRS & Progress Tracking System ---
const STORAGE_KEY = 'hsk1_progress';
let userProgress = { words: {}, stats: { xp: 0, streak: 1, lastLogin: new Date().toDateString() } };

function initProgress() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    try {
      userProgress = JSON.parse(stored);
    } catch (e) {
      console.error('Error parsing progress', e);
    }
  }
  checkStreak();
  updateStatsUI();
}

function saveProgress() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(userProgress));
  updateStatsUI();
}

function checkStreak() {
  const today = new Date().toDateString();
  if (userProgress.stats.lastLogin !== today) {
    const last = new Date(userProgress.stats.lastLogin);
    const now = new Date();
    const diffTime = Math.abs(now - last);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
    
    if (diffDays === 1) {
      userProgress.stats.streak += 1;
    } else {
      userProgress.stats.streak = 1;
    }
    userProgress.stats.lastLogin = today;
    saveProgress();
  }
}

function addXP(amount) {
  userProgress.stats.xp += amount;
  saveProgress();
}

function updateWordSRS(hanzi, isCorrect) {
  if (!userProgress.words[hanzi]) {
    userProgress.words[hanzi] = { level: 0, nextReview: Date.now() };
  }
  
  let wStats = userProgress.words[hanzi];
  if (isCorrect) {
    wStats.level += 1;
    const hours = Math.pow(2, wStats.level);
    wStats.nextReview = Date.now() + (hours * 60 * 60 * 1000);
    addXP(10);
  } else {
    wStats.level = Math.max(0, wStats.level - 1);
    wStats.nextReview = Date.now() + (10 * 60 * 1000);
    addXP(2);
  }
  saveProgress();
}

function updateStatsUI() {
   const xpEl = document.getElementById('user-xp');
   const streakEl = document.getElementById('user-streak');
   if(xpEl) xpEl.innerText = userProgress.stats.xp + ' XP';
   if(streakEl) streakEl.innerText = '🔥 ' + userProgress.stats.streak;
}

document.addEventListener('DOMContentLoaded', initProgress);
// ------------------------------------


// --- Audio System (Cross-Browser) ---
let _ttsAudio = null;

function _gttsUrl(text, speed) {
  // Google Translate TTS endpoint (works on mobile / Firefox / Safari)
  const rate = speed < 0.8 ? 'slow' : 'normal';
  return `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(text)}&tl=zh-CN&ttsspeed=${rate === 'slow' ? '0.24' : '1'}&client=gtx`;
}

function _tryGoogleTTS(text, speed) {
  if (_ttsAudio) { _ttsAudio.pause(); _ttsAudio = null; }
  _ttsAudio = new Audio(_gttsUrl(text, speed));
  _ttsAudio.playbackRate = 1.0;
  _ttsAudio.play().catch(() => {
    // Last resort: open TTS in new tab (works everywhere)
    // window.open(_gttsUrl(text, speed), '_blank');
  });
}

function playAudio(text, speed = 1.0) {
  if (!text) return;
  // Try Web Speech API first
  if (window.speechSynthesis) {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'zh-CN';
    utterance.rate = speed;
    const voices = window.speechSynthesis.getVoices();
    const zhVoice = voices.find(v => v.lang.startsWith('zh') || v.lang.startsWith('cmn'));
    if (zhVoice) {
      utterance.voice = zhVoice;
      window.speechSynthesis.speak(utterance);
      // Fallback if it fails silently after 1s
      setTimeout(() => {
        if (!window.speechSynthesis.speaking) _tryGoogleTTS(text, speed);
      }, 1200);
      return;
    }
  }
  // No Chinese Web Speech voice found -> use Google TTS directly
  _tryGoogleTTS(text, speed);
}

// Alias used throughout the code
function speakChinese(text, isPinyin = false) {
  const slider = document.getElementById('rateSlider');
  const rate = slider ? parseFloat(slider.value) : 0.9;
  let textToSpeak = text;
  if (isPinyin) {
    // For pinyin basics, speak the character mapped to the pinyin
    const pinyinMap = window.pinyinExamples || {};
    if (pinyinMap[text]) textToSpeak = pinyinMap[text];
  }
  playAudio(textToSpeak, rate);
}
window.speakChinese = speakChinese;
window.playAudio = playAudio;

// Ensure Web Speech voices load in Chrome
if (window.speechSynthesis) {
  window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices();
}


    // =========================================================================
    // 1. البيانات الأساسية (المصفوفات والكائنات) - من ملفك القديم
    // =========================================================================
    

    
    const SENTS = {
      1: [
        ['你好！我叫王明。', 'Nǐ hǎo! Wǒ jiào Wáng Míng.', 'مرحباً! اسمي وانغ مينغ.', '💡 叫 (jiào) = يُسمى — لتقديم الاسم'],
        ['你叫什么名字？', 'Nǐ jiào shénme míngzi?', 'ما اسمك؟', '💡 什么 = ماذا / أيّ؟'],
        ['你好吗？我很好，谢谢！', 'Nǐ hǎo ma? Wǒ hěn hǎo, xièxie!', 'كيف حالك؟ أنا بخير، شكراً!', '💡 吗 في الآخر = سؤال نعم/لا'],
        ['你是哪国人？我是中国人。', 'Nǐ shì nǎ guó rén? Wǒ shì Zhōngguó rén.', 'من أي بلد أنت؟ أنا صيني.', '💡 اسم البلد + 人 = الجنسية'],
        ['对不起！没关系！', 'Duìbuqǐ! Méi guānxi!', 'آسف! — لا بأس!', ''],
        ['很高兴认识你！', 'Hěn gāoxìng rènshi nǐ!', 'سعيد بمعرفتك!', '💡 高兴 = سعيد / مبتهج'],
        ['请问，您叫什么名字？', 'Qǐngwèn, nín jiào shénme míngzi?', 'عفواً، ما اسمك؟ (رسمي)', '💡 您 = أنت بصيغة التعظيم والاحترام'],
        ['再见！明天见！', 'Zàijiàn! Míngtiān jiàn!', 'وداعاً! إلى اللقاء غداً!', ''],
        ['我是阿拉伯人，我在学中文。', 'Wǒ shì Ālābó rén, wǒ zài xué Zhōngwén.', 'أنا عربي، أنا أتعلم الصينية.', '💡 正在/在 + فعل = الاستمرار (الآن)'],
        ['你会说英语吗？会一点儿。', 'Nǐ huì shuō Yīngyǔ ma? Huì yīdiǎnr.', 'هل تتحدث الإنجليزية؟ قليلاً.', '💡 一点儿 = قليلاً'],
      ],
      2: [
        ['我家有五口人。', 'Wǒ jiā yǒu wǔ kǒu rén.', 'في عائلتي خمسة أشخاص.', '💡 口 (kǒu) = وحدة عد لأفراد العائلة'],
        ['他有一只猫和两只狗。', 'Tā yǒu yī zhī māo hé liǎng zhī gǒu.', 'لديه قطة واحدة وكلبان.', '💡 只 (zhī) = وحدة عد للحيوانات الصغيرة'],
        ['我爸爸是老师，妈妈是医生。', 'Wǒ bàba shì lǎoshī, māma shì yīshēng.', 'أبي معلم، وأمي طبيبة.', '💡 هذا هو الترتيب: اسم العائلة + 是 + المهنة'],
        ['你有哥哥还是姐姐？', 'Nǐ yǒu gēge háishì jiějie?', 'هل لديك أخ أكبر أم أخت أكبر؟', '💡 还是 = أم (في الأسئلة فقط)'],
        ['我住在北京，家里有四间房间。', 'Wǒ zhù zài Běijīng, jiā lǐ yǒu sì jiān fángjiān.', 'أسكن في بكين. في بيتنا أربع غرف.', '💡 间 (jiān) = وحدة عد للغرف'],
        ['爷爷奶奶今年都七十岁了。', 'Yéye nǎinai jīnnián dōu qīshí suì le.', 'جدي وجدتي كلاهما عمرهما سبعون سنة.', '💡 都 (dōu) = كلاهما / كلهم'],
        ['我家有一张大桌子和六把椅子。', 'Wǒ jiā yǒu yī zhāng dà zhuōzi hé liù bǎ yǐzi.', 'في بيتنا طاولة كبيرة وست كراسٍ.', '💡 张 = وحدة عد للأشياء المسطحة'],
        ['我的朋友在我家里。', 'Wǒ de péngyou zài wǒ jiā lǐ.', 'صديقي في بيتي.', '💡 的 = حرف الملكية'],
      ],
      3: [
        ['这个苹果多少钱？三块五。', 'Zhège píngguǒ duōshao qián? Sān kuài wǔ.', 'كم سعر هذه التفاحة؟ ثلاثة يوانات وخمسة.', '💡 多少钱 = كم السعر؟'],
        ['你有几本书？我有两本。', 'Nǐ yǒu jǐ běn shū? Wǒ yǒu liǎng běn.', 'كم كتاباً لديك؟ لدي كتابان.', '💡 几 للأعداد الصغيرة (أقل من 10)'],
        ['我们班有二十五个学生。', 'Wǒmen bān yǒu èrshíwǔ gè xuésheng.', 'في فصلنا خمسة وعشرون طالباً.', '💡 25 = 二十五 (عشرون + خمسة)'],
        ['第一名是他！第二名是我。', 'Dì-yī míng shì tā! Dì-èr míng shì wǒ.', 'المركز الأول هو! المركز الثاني أنا.', '💡 第 (dì) = يُحوّل الرقم إلى ترتيبي'],
        ['请给我两杯茶和一瓶水。', 'Qǐng gěi wǒ liǎng bēi chá hé yī píng shuǐ.', 'أعطني من فضلك كوبَي شاي وزجاجة ماء.', '💡 瓶 (píng) = وحدة عد للزجاجات'],
        ['一百零五个人在这里。', 'Yī bǎi líng wǔ gè rén zài zhèlǐ.', 'مئة وخمسة أشخاص هنا.', '💡 零 (líng) = يُستخدم للصفر بين الأرقام'],
      ],
      4: [
        ['现在几点？现在两点半。', 'Xiànzài jǐ diǎn? Xiànzài liǎng diǎn bàn.', 'كم الساعة الآن؟ الثانية والنصف.', '💡 半 (bàn) = نصف / 30 دقيقة'],
        ['今天星期几？今天星期三。', 'Jīntiān xīngqī jǐ? Jīntiān xīngqīsān.', 'ما يوم الأسبوع اليوم؟ الأربعاء.', '💡 星期 + رقم = اسم اليوم'],
        ['你什么时候来？我明天上午九点来。', 'Nǐ shénme shíhou lái? Wǒ míngtiān shàngwǔ jiǔ diǎn lái.', 'متى ستأتي؟ غداً الساعة التاسعة صباحاً.', '💡 الترتيب: الزمن أولاً في الجملة الصينية'],
        ['今天是二月十四号。', 'Jīntiān shì èryuè shísì hào.', 'اليوم الرابع عشر من فبراير.', '💡 الترتيب: الشهر + 月 + اليوم + 号'],
        ['从早上七点到晚上九点，我都在学校。', 'Cóng zǎoshang qī diǎn dào wǎnshang jiǔ diǎn, wǒ dōu zài xuéxiào.', 'من الساعة السابعة صباحاً حتى التاسعة مساءً، أنا في المدرسة.', '💡 从...到... = من...إلى...'],
        ['我常常在晚上看书。', 'Wǒ chángcháng zài wǎnshang kàn shū.', 'أنا في الغالب أقرأ في المساء.', '💡 常常 = في الغالب / كثيراً'],
        ['生日快乐！你今年几岁了？', 'Shēngrì kuàilè! Nǐ jīnnián jǐ suì le?', 'عيد ميلاد سعيد! كم عمرك هذا العام؟', '💡 快乐 (kuàilè) = سعيد'],
      ],
      5: [
        ['今天天气怎么样？很热！', 'Jīntiān tiānqì zěnme yàng? Hěn rè!', 'كيف الطقس اليوم؟ حار جداً!', '💡 怎么样 = كيف الحال؟'],
        ['北京的冬天很冷，夏天很热。', 'Běijīng de dōngtiān hěn lěng, xiàtiān hěn rè.', 'شتاء بكين بارد جداً، والصيف حار.', '💡 的 تربط الاسم بالصفة'],
        ['今天下雨了，我没带伞。', 'Jīntiān xià yǔ le, wǒ méi dài sǎn.', 'اليوم أمطر، ولم أحمل مظلة.', '💡 了 = بدأ حدث جديد'],
        ['外面风很大，穿多一点儿。', 'Wàimian fēng hěn dà, chuān duō yīdiǎnr.', 'الريح قوية بالخارج، ارتدِ ثياباً أكثر.', '💡 多 + فعل = فعل أكثر'],
        ['春天花开了，非常漂亮。', 'Chūntiān huā kāi le, fēicháng piàoliang.', 'في الربيع تتفتح الأزهار، جميلة جداً.', '💡 非常 = للغاية (أقوى من 很)'],
        ['山上有雪，山下有树。', 'Shān shàng yǒu xuě, shān xià yǒu shù.', 'فوق الجبل ثلج، وتحته أشجار.', '💡 上/下 = فوق/تحت مع الأسماء'],
      ],
      6: [
        ['他的衣服是红色的。', 'Tā de yīfu shì hóng sè de.', 'ملابسه حمراء اللون.', '💡 اللون + 色 + 的 = صفة اللون'],
        ['那个高个子男生是我的朋友。', 'Nàge gāo gèzi nánshēng shì wǒ de péngyou.', 'ذلك الطالب الطويل صديقي.', '💡 الصفة تأتي قبل الاسم في الصينية'],
        ['她的头发很长，眼睛很大。', 'Tā de tóufa hěn cháng, yǎnjīng hěn dà.', 'شعرها طويل وعيناها كبيرتان.', '💡 اسم الجسم + 很 + صفة'],
        ['这件白色的衬衫很好看。', 'Zhè jiàn báisè de chènshān hěn hǎokàn.', 'هذا القميص الأبيض جميل المنظر.', '💡 件 (jiàn) = وحدة عد للملابس'],
        ['太大了！你有小一点儿的吗？', 'Tài dà le! Nǐ yǒu xiǎo yīdiǎnr de ma?', 'كبير جداً! هل لديك أصغر قليلاً؟', '💡 太...了 = ... جداً!'],
      ],
      7: [
        ['你想吃什么？我想吃米饭和鸡蛋。', 'Nǐ xiǎng chī shénme? Wǒ xiǎng chī mǐfàn hé jīdàn.', 'ماذا تريد أن تأكل؟ أريد أرزاً وبيضاً.', '💡 想 + فعل = أريد أن + فعل'],
        ['服务员！多少钱？这个很好吃。', 'Fúwùyuán! Duōshao qián? Zhège hěn hǎochī.', 'يا نادل! كم الحساب؟ هذا لذيذ جداً.', '💡 好吃 = tasty (حرفياً: جيد الأكل)'],
        ['我渴了，想喝一杯茶。', 'Wǒ kě le, xiǎng hē yī bēi chá.', 'أنا عطشان، أريد كوب شاي.', '💡 渴了 = أصبح عطشاناً (تغيّر الحال)'],
        ['饭店里有什么水果？有苹果和香蕉。', 'Fàndiàn lǐ yǒu shénme shuǐguǒ? Yǒu píngguǒ hé xiāngjiāo.', 'ما الفاكهة المتوفرة في المطعم؟ تفاح وموز.', '💡 里 = داخل'],
        ['我不喝咖啡，我只喝水。', 'Wǒ bù hē kāfēi, wǒ zhǐ hē shuǐ.', 'لا أشرب القهوة، أشرب الماء فقط.', '💡 只 (zhǐ) = فقط'],
        ['妈妈做的菜最好吃。', 'Māma zuò de cài zuì hǎochī.', 'الطعام الذي تصنعه أمي هو الألذ.', '💡 最 + صفة = الأكثر (صفة التفضيل)'],
        ['早饭我吃面包，午饭我吃米饭。', 'Zǎofàn wǒ chī miànbāo, wǔfàn wǒ chī mǐfàn.', 'في الفطور آكل خبزاً، وفي الغداء آكل أرزاً.', '💡 الوجبة تأتي في بداية الجملة (ظرف)'],
      ],
      8: [
        ['这件衣服多少钱？两百块。', 'Zhè jiàn yīfu duōshao qián? Liǎng bǎi kuài.', 'كم سعر هذه الملابس؟ مئتا يوان.', '💡 块 = اليوان في الحديث اليومي'],
        ['太贵了！便宜一点儿行吗？', 'Tài guì le! Piányí yīdiǎnr xíng ma?', 'غالٍ جداً! هل يمكن تخفيضه قليلاً؟', '💡 行吗 = هل يمكن؟ / هل ممكن؟'],
        ['我想买一本书，在哪里买？', 'Wǒ xiǎng mǎi yī běn shū, zài nǎlǐ mǎi?', 'أريد شراء كتاب، أين يمكنني الشراء؟', '💡 在哪里 = أين؟ (للمكان)'],
        ['这个商场里有很多商店。', 'Zhège shāngchǎng lǐ yǒu hěn duō shāngdiàn.', 'في هذا المول متاجر كثيرة.', '💡 很多 = كثير جداً'],
        ['我带了钱包，里面有三百元。', 'Wǒ dài le qiánbāo, lǐmiàn yǒu sān bǎi yuán.', 'أحضرت محفظتي، فيها ثلاثمئة يوان.', '💡 里面 = بداخل'],
      ],
      9: [
        ['请问，银行在哪里？', 'Qǐngwèn, yínháng zài nǎlǐ?', 'عفواً، أين البنك؟', '💡 在哪里 = أين؟ (السؤال عن المكان)'],
        ['学校在医院旁边，前面有公园。', 'Xuéxiào zài yīyuàn pángbiān, qiánmiàn yǒu gōngyuán.', 'المدرسة بجانب المستشفى، وأمامها حديقة.', '💡 旁边 = بجانب، 前面 = أمام'],
        ['一直走，然后左转，就到了。', 'Yīzhí zǒu, ránhòu zuǒ zhuǎn, jiù dào le.', 'امشِ مستقيماً، ثم اتجه يساراً، ستصل.', '💡 就 = إذن / بالضبط'],
        ['洗手间在楼上还是楼下？', 'Xǐshǒujiān zài lóushàng háishì lóuxià?', 'هل الحمام في الطابق العلوي أم السفلي؟', '💡 还是 = أم (في الأسئلة الاختيارية)'],
        ['书在桌子上面，包在椅子下面。', 'Shū zài zhuōzi shàngmiàn, bāo zài yǐzi xiàmiàn.', 'الكتاب فوق الطاولة، والحقيبة تحت الكرسي.', '💡 上面/下面 تُحدد الموقع بدقة'],
        ['我家在学校和医院的中间。', 'Wǒ jiā zài xuéxiào hé yīyuàn de zhōngjiān.', 'بيتي في المنتصف بين المدرسة والمستشفى.', '💡 中间 = في المنتصف / بين'],
      ],
      10: [
        ['我要坐飞机去上海。', 'Wǒ yào zuò fēijī qù Shànghǎi.', 'سأسافر بالطائرة إلى شانغهاي.', '💡 坐 + وسيلة مواصلات = الركوب'],
        ['从北京到上海坐火车要五个小时。', 'Cóng Běijīng dào Shànghǎi zuò huǒchē yào wǔ gè xiǎoshí.', 'من بكين إلى شانغهاي بالقطار تستغرق خمس ساعات.', '💡 从...到... = من...إلى...'],
        ['请问，去机场怎么走？', 'Qǐngwèn, qù jīchǎng zěnme zǒu?', 'عفواً، كيف أذهب إلى المطار؟', '💡 怎么走 = كيف أذهب؟'],
        ['我打车去，你坐地铁吧。', 'Wǒ dǎ chē qù, nǐ zuò dìtiě ba.', 'سأذهب بالتاكسي، واذهب أنت بالمترو.', '💡 吧 في الآخر = اقتراح'],
        ['下一站是北京站，请注意。', 'Xià yī zhàn shì Běijīng zhàn, qǐng zhùyì.', 'المحطة التالية هي محطة بكين، انتبه.', '💡 下一 = التالي'],
      ],
      11: [
        ['你在哪里上学？我在北京大学学习。', 'Nǐ zài nǎlǐ shàng xué? Wǒ zài Běijīng Dàxué xuéxí.', 'أين تدرس؟ أدرس في جامعة بكين.', '💡 在 + مكان + فعل = يفعل في مكان'],
        ['我会说一点儿中文，但汉字很难写。', 'Wǒ huì shuō yīdiǎnr Zhōngwén, dàn Hànzì hěn nán xiě.', 'أتحدث قليلاً من الصينية، لكن الكتابة صعبة.', '💡 但 (dàn) = لكن'],
        ['今天有考试，我需要准备。', 'Jīntiān yǒu kǎoshì, wǒ xūyào zhǔnbèi.', 'اليوم يوجد امتحان، أحتاج للاستعداد.', '💡 需要 = يحتاج'],
        ['上课的时候，不可以用手机。', 'Shàngkè de shíhou, bù kěyǐ yòng shǒujī.', 'أثناء الدرس، لا يجوز استخدام الهاتف.', '💡 的时候 = أثناء / حين'],
        ['老师教我们写汉字，读课文。', 'Lǎoshī jiāo wǒmen xiě Hànzì, dú kèwén.', 'يُعلّمنا المعلم كتابة الحروف الصينية وقراءة النص.', ''],
        ['我每天听写十个汉字。', 'Wǒ měi tiān tīngxiě shí gè Hànzì.', 'أتدرب يومياً على إملاء عشرة حروف صينية.', '💡 每天 (měi tiān) = كل يوم'],
      ],
      12: [
        ['我爸爸是医生，在医院工作。', 'Wǒ bàba shì yīshēng, zài yīyuàn gōngzuò.', 'أبي طبيب، يعمل في المستشفى.', '💡 是 + مهنة + في + مكان العمل'],
        ['你今天几点上班？早上八点。', 'Nǐ jīntiān jǐ diǎn shàngbān? Zǎoshang bā diǎn.', 'متى موعد عملك اليوم؟ الثامنة صباحاً.', ''],
        ['老师工作很认真，学生很喜欢她。', 'Lǎoshī gōngzuò hěn rènzhēn, xuésheng hěn xǐhuan tā.', 'المعلمة جادة في عملها، والطلاب يحبونها.', '💡 认真 = جاد / مجتهد'],
        ['我能帮你做这件事吗？', 'Wǒ néng bāng nǐ zuò zhè jiàn shì ma?', 'هل يمكنني مساعدتك في هذا الأمر؟', '💡 能 = يستطيع / قادر على'],
        ['他不用来上班，今天放假。', 'Tā búyòng lái shàngbān, jīntiān fàngjià.', 'لا داعي له للمجيء للعمل، اليوم إجازة.', '💡 不用 = لا داعي / ليس من الضروري'],
      ],
      13: [
        ['你有什么爱好？我喜欢唱歌和打球。', 'Nǐ yǒu shénme àihào? Wǒ xǐhuan chànggē hé dǎ qiú.', 'ما هواياتك؟ أحب الغناء ولعب الكرة.', '💡 有什么...? = ما الـ...لديك؟'],
        ['我们去打篮球吧！好，我也去。', 'Wǒmen qù dǎ lánqiú ba! Hǎo, wǒ yě qù.', 'لنذهب لنلعب كرة السلة! حسناً، سأذهب أيضاً.', '💡 吧 في الآخر = اقتراح'],
        ['他一边听音乐，一边读书。', 'Tā yìbiān tīng yīnyuè, yìbiān dú shū.', 'هو يستمع للموسيقى ويقرأ في نفس الوقت.', '💡 一边...一边... = بينما / في نفس الوقت'],
        ['这个电影非常好看，我看了三次。', 'Zhège diànyǐng fēicháng hǎokàn, wǒ kàn le sān cì.', 'هذا الفيلم جميل جداً، شاهدته ثلاث مرات.', '💡 次 = مرة (وحدة عد للأحداث)'],
        ['他跑步很快，我跑得很慢。', 'Tā pǎobù hěn kuài, wǒ pǎo de hěn màn.', 'هو يجري بسرعة، وأنا أجري ببطء.', '💡 得 يربط الفعل بالتعليق على طريقة تنفيذه'],
      ],
      14: [
        ['你哪里不舒服？我头很疼。', 'Nǐ nǎlǐ bú shūfu? Wǒ tóu hěn téng.', 'أين يؤلمك؟ رأسي يؤلمني.', '💡 哪里不舒服 = أين الألم؟'],
        ['我生病了，需要看医生。', 'Wǒ shēngbìng le, xūyào kàn yīshēng.', 'أنا مريض، أحتاج لزيارة الطبيب.', '💡 了 = حدوث تغيير (أصبحت مريضاً)'],
        ['他很累，需要休息一下。', 'Tā hěn lèi, xūyào xiūxi yīxià.', 'هو متعب جداً، يحتاج للراحة قليلاً.', '💡 一下 = قليلاً / للحظة'],
        ['我手很疼，不能写字了。', 'Wǒ shǒu hěn téng, bù néng xiě zì le.', 'يدي تؤلمني، لا أستطيع الكتابة.', '💡 不能 = لا يستطيع (بسبب عجز)'],
        ['你渴了吗？来喝点儿水。', 'Nǐ kě le ma? Lái hē diǎnr shuǐ.', 'هل أنت عطشان؟ تعال اشرب قليلاً من الماء.', '💡 点儿 = قليل (في الحديث اليومي)'],
        ['医院里有很多病人。', 'Yīyuàn lǐ yǒu hěn duō bìngrén.', 'في المستشفى مرضى كثيرون.', '💡 里 = داخل / في'],
      ],
      15: [
        ['我很高兴，因为今天考试考得好。', 'Wǒ hěn gāoxìng, yīnwèi jīntiān kǎoshì kǎo de hǎo.', 'أنا سعيد لأنني أجبت جيداً في الامتحان.', '💡 因为 = لأن (يأتي بعده السبب)'],
        ['他觉得这个菜太辣了。', 'Tā juéde zhège cài tài là le.', 'يعتقد أن هذا الطبق حار جداً.', '💡 觉得 = يعتقد / يشعر بـ'],
        ['你喜欢夏天还是冬天？', 'Nǐ xǐhuan xiàtiān háishì dōngtiān?', 'هل تُفضّل الصيف أم الشتاء؟', '💡 还是 في الأسئلة الاختيارية'],
        ['我不知道他为什么生气了。', 'Wǒ bù zhīdào tā wèishénme shēngqì le.', 'لا أعرف لماذا غضب.', '💡 为什么 (wèishénme) = لماذا؟'],
        ['这本书很有用，你也应该看看。', 'Zhè běn shū hěn yǒuyòng, nǐ yě yīnggāi kànkan.', 'هذا الكتاب مفيد جداً، يجب عليك قراءته أيضاً.', '💡 看看 = تكرار الفعل = جرّبه قليلاً'],
        ['他笑着说：太好了！', 'Tā xiào zhe shuō: tài hǎo le!', 'قال وهو يبتسم: رائع جداً!', '💡 着 بعد الفعل = الاستمرار أثناء فعل آخر'],
      ]
    };

    

    const DIALOGUES = {
      1: [{
        title: 'في المطار — التعارف', speakers: ['موظف الجوازات', 'سائح'],
        lines: [
          { sp: 0, zh: '你好！你叫什么名字？', py: 'Nǐ hǎo! Nǐ jiào shénme míngzi?', ar: 'مرحباً! ما اسمك؟' },
          { sp: 1, zh: '你好！我叫阿里。', py: 'Nǐ hǎo! Wǒ jiào Ālǐ.', ar: 'مرحباً! اسمي علي.' },
          { sp: 0, zh: '你是哪国人？', py: 'Nǐ shì nǎ guó rén?', ar: 'من أي بلد أنت؟' },
          { sp: 1, zh: '我是阿拉伯人，我从沙特来。你呢？', py: 'Wǒ shì Ālābó rén, wǒ cóng Shātè lái. Nǐ ne?', ar: 'أنا عربي، أنا من السعودية. وأنت؟' },
          { sp: 0, zh: '我是中国人。很高兴认识你！', py: 'Wǒ shì Zhōngguó rén. Hěn gāoxìng rènshi nǐ!', ar: 'أنا صيني. سعيد بمعرفتك!' },
          { sp: 1, zh: '我也很高兴！', py: 'Wǒ yě hěn gāoxìng!', ar: 'أنا أيضاً سعيد!' }
        ]
      }],
      2: [{
        title: 'زيارة الجار — الأسرة', speakers: ['جارة', 'زائرة'],
        lines: [
          { sp: 0, zh: '请进！你好！', py: 'Qǐng jìn! Nǐ hǎo!', ar: 'تفضلي! مرحباً!' },
          { sp: 1, zh: '你好！你家有几口人？', py: 'Nǐ hǎo! Nǐ jiā yǒu jǐ kǒu rén?', ar: 'مرحباً! كم عدد أفراد عائلتك؟' },
          { sp: 0, zh: '我家有四口人：爸爸、妈妈、哥哥和我。', py: 'Wǒ jiā yǒu sì kǒu rén: bàba, māma, gēge hé wǒ.', ar: 'أربعة أشخاص: أبي، أمي، أخي الكبير، وأنا.' },
          { sp: 1, zh: '你哥哥多大了？', py: 'Nǐ gēge duō dà le?', ar: 'كم عمر أخيك؟' },
          { sp: 0, zh: '他二十岁了，在大学学习。', py: 'Tā èrshí suì le, zài dàxué xuéxí.', ar: 'عمره عشرون سنة، يدرس في الجامعة.' }
        ]
      }],
      7: [{
        title: 'في المطعم — الطلب', speakers: ['نادل', 'زبون'],
        lines: [
          { sp: 0, zh: '你好！你要吃什么？', py: 'Nǐ hǎo! Nǐ yào chī shénme?', ar: 'مرحباً! ماذا تريد أن تأكل؟' },
          { sp: 1, zh: '嗯…我不知道。有什么好吃的？', py: 'En… Wǒ bù zhīdào. Yǒu shénme hǎochī de?', ar: 'أمم… لا أعرف. ما الأطباق اللذيذة؟' },
          { sp: 0, zh: '米饭和鸡蛋很好吃！你要吗？', py: 'Mǐfàn hé jīdàn hěn hǎochī! Nǐ yào ma?', ar: 'الأرز والبيض لذيذان! هل تريدهما؟' },
          { sp: 1, zh: '好！我要米饭。你们有水吗？', py: 'Hǎo! Wǒ yào mǐfàn. Nǐmen yǒu shuǐ ma?', ar: 'حسناً! أريد أرزاً. هل لديكم ماء؟' },
          { sp: 0, zh: '有！要一杯还是两杯？', py: 'Yǒu! Yào yī bēi háishi liǎng bēi?', ar: 'نعم! كوب أم كوبان؟' },
          { sp: 1, zh: '要一杯，谢谢！', py: 'Yào yī bēi, xièxie!', ar: 'كوب واحد، شكراً!' },
          { sp: 0, zh: '好的，请等一下。', py: 'Hǎo de, qǐng děng yīxià.', ar: 'حسناً، انتظر لحظة.' },
          { sp: 1, zh: '（吃完）多少钱？', py: '(Chī wán) Duōshao qián?', ar: '(بعد الأكل) كم الحساب؟' },
          { sp: 0, zh: '二十块。', py: 'Èrshí kuài.', ar: 'عشرون يوان.' },
          { sp: 1, zh: '哦…好吧，给你。', py: 'Ó… hǎo ba, gěi nǐ.', ar: 'آه… حسناً، تفضل.' }
        ]
      }],
      8: [{
        title: 'في السوق — التسوق', speakers: ['بائع', 'مشترٍ'],
        lines: [
          { sp: 1, zh: '请问，这件衣服多少钱？', py: 'Qǐngwèn, zhè jiàn yīfu duōshao qián?', ar: 'عفواً، كم سعر هذه الملابس؟' },
          { sp: 0, zh: '三百块。', py: 'Sān bǎi kuài.', ar: 'ثلاثمئة يوان.' },
          { sp: 1, zh: '太贵了！便宜一点儿行吗？', py: 'Tài guì le! Piányí yīdiǎnr xíng ma?', ar: 'غالٍ جداً! هل يمكن تخفيضه قليلاً؟' },
          { sp: 0, zh: '好吧，两百五十块，怎么样？', py: 'Hǎo ba, liǎng bǎi wǔshí kuài, zěnme yàng?', ar: 'حسناً، مئتان وخمسون يواناً، كيف ذلك؟' },
          { sp: 1, zh: '行！我买了。', py: 'Xíng! Wǒ mǎi le.', ar: 'مقبول! سأشتريه.' }
        ]
      }],
      9: [{
        title: 'في الشارع — طلب الاتجاهات', speakers: ['سائح', 'مواطن'],
        lines: [
          { sp: 0, zh: '请问，地铁站在哪里？', py: 'Qǐngwèn, dìtiě zhàn zài nǎlǐ?', ar: 'عفواً، أين محطة المترو؟' },
          { sp: 1, zh: '一直走，然后右转，就到了。', py: 'Yīzhí zǒu, ránhòu yòu zhuǎn, jiù dào le.', ar: 'امشِ مستقيماً، ثم اتجه يميناً، ستصل.' },
          { sp: 0, zh: '走路要几分钟？', py: 'Zǒu lù yào jǐ fēnzhōng?', ar: 'كم دقيقة مشياً؟' },
          { sp: 1, zh: '大概五分钟。', py: 'Dàgài wǔ fēnzhōng.', ar: 'حوالي خمس دقائق.' },
          { sp: 0, zh: '谢谢！', py: 'Xièxie!', ar: 'شكراً!' },
          { sp: 1, zh: '不客气！', py: 'Bú kèqi!', ar: 'عفواً!' }
        ]
      }],
      10: [{
        title: 'في محطة القطار', speakers: ['مسافر', 'موظف'],
        lines: [
          { sp: 0, zh: '请问，去北京的火车票多少钱？', py: 'Qǐngwèn, qù Běijīng de huǒchē piào duōshao qián?', ar: 'عفواً، كم سعر تذكرة القطار إلى بكين؟' },
          { sp: 1, zh: '二等座一百八十块，一等座三百块。', py: 'Èr děng zuò yī bǎi bāshí kuài, yī děng zuò sān bǎi kuài.', ar: 'الدرجة الثانية 180 يوان، الأولى 300 يوان.' },
          { sp: 0, zh: '好，我要一张二等座。', py: 'Hǎo, wǒ yào yī zhāng èr děng zuò.', ar: 'حسناً، أريد تذكرة درجة ثانية.' },
          { sp: 1, zh: '几号出发？', py: 'Jǐ hào chūfā?', ar: 'في أيّ تاريخ ستسافر؟' },
          { sp: 0, zh: '明天，三月六号。', py: 'Míngtiān, sān yuè liù hào.', ar: 'غداً، السادس من مارس.' },
          { sp: 1, zh: '好的，请等一下。', py: 'Hǎo de, qǐng děng yīxià.', ar: 'حسناً، انتظر لحظة.' }
        ]
      }],
      14: [{
        title: 'في العيادة', speakers: ['طبيب', 'مريض'],
        lines: [
          { sp: 0, zh: '你哪里不舒服？', py: 'Nǐ nǎlǐ bú shūfu?', ar: 'أين يؤلمك؟ (ما الشكوى؟)' },
          { sp: 1, zh: '我头很疼，还有一点儿发烧。', py: 'Wǒ tóu hěn téng, háiyǒu yīdiǎnr fāshāo.', ar: 'رأسي يؤلمني جداً، ولديّ حمى خفيفة.' },
          { sp: 0, zh: '从什么时候开始的？', py: 'Cóng shénme shíhou kāishǐ de?', ar: 'منذ متى وأنت هكذا؟' },
          { sp: 1, zh: '昨天开始的。', py: 'Zuótiān kāishǐ de.', ar: 'منذ أمس.' },
          { sp: 0, zh: '你要休息，多喝水。这是药。', py: 'Nǐ yào xiūxi, duō hē shuǐ. Zhè shì yào.', ar: 'عليك الراحة وشرب الكثير من الماء. هذا الدواء.' },
          { sp: 1, zh: '谢谢医生！', py: 'Xièxie yīshēng!', ar: 'شكراً يا طبيب!' }
        ]
      }]
    };
    // =========================================================================
    // قاموس PinyinExamples (لتحسين النطق)
    // =========================================================================
    const pinyinExamples = {
      'a': '啊', 'o': '哦', 'e': '额', 'i': '一', 'u': '五', 'ü': '鱼',
      'ai': '爱', 'ei': '诶', 'ao': '奥', 'ou': '欧', 'ia': '呀', 'ie': '也', 'ua': '哇', 'uo': '我', 'üe': '月',
      'iao': '要', 'iou': '有', 'uai': '外', 'uei': '为',
      'an': '安', 'en': '嗯', 'in': '因', 'un': '温', 'ün': '云', 'ian': '眼', 'uan': '玩', 'uen': '文', 'üan': '元',
      'ang': '昂', 'eng': '嗯', 'ing': '英', 'ong': '中', 'iong': '用', 'iang': '样', 'uang': '王',
      'b': '波', 'p': '坡', 'm': '摸', 'f': '佛', 'd': '的', 't': '特', 'n': '呢', 'l': '了',
      'g': '哥', 'k': '科', 'h': '和', 'j': '机', 'q': '七', 'x': '西',
      'z': '子', 'c': '次', 's': '斯', 'zh': '之', 'ch': '吃', 'sh': '是', 'r': '日'
    };

    // =========================================================================
    // المتغيرات العامة والإعدادات
    // =========================================================================
    let currentLang = 'ar';
    let showPinyin = true;
    let learnedWords = new Set(JSON.parse(localStorage.getItem('hsk_learned') || '[]'));
    let currentTab = 'intro';
    let fcState = { topic: 0, idx: 0, flipped: false, filtered: [] };

    function toggleLang() {
      currentLang = currentLang === 'ar' ? 'en' : 'ar';
      document.documentElement.lang = currentLang;
      document.documentElement.dir = currentLang === 'ar' ? 'rtl' : 'ltr';
      document.getElementById('lang-btn-text').innerText = currentLang === 'ar' ? '🌐 English' : '🌐 العربية';
      
      // Update Hero and Logos Texts
      let elSubtitle = document.getElementById('hero-subtitle');
      if (elSubtitle) elSubtitle.innerText = currentLang === 'ar' ? 'تعلم اللغة الصينية' : 'Learn Chinese Language';
      
      let elDesc = document.getElementById('hero-desc');
      if (elDesc) elDesc.innerText = currentLang === 'ar' ? 'المستوى الأول — 500 كلمة · 15 موضوعاً · قواعد كاملة' : 'Level 1 — 500 Words · 15 Topics · Full Grammar';
      
      let elGlbl = document.getElementById('glbl');
      if (elGlbl) elGlbl.innerText = currentLang === 'ar' ? 'ابدأ رحلتك! انقر على أي كلمة لتحفظها 🎯' : 'Start your journey! Click on any word to save it 🎯';
      
      let elLogo = document.querySelector('.nav-logo-ar');
      if (elLogo) elLogo.innerText = currentLang === 'ar' ? 'HSK 1 — المنهج الشامل' : 'HSK 1 Comprehensive Course';

      // Rebuild interface
      buildNav();
      buildContentFrames();
      showTab(currentTab);
    }
    window.toggleLang = toggleLang;

    function saveProgress() {
      try {
        localStorage.setItem('hsk_learned', JSON.stringify([...learnedWords]));
      } catch (e) { }
    }

    function updateProgressBar() {
      const pct = Math.round((learnedWords.size / 500) * 100);
      const bar = document.getElementById('gbar');
      if (bar) bar.style.width = pct + '%';
      const glbl = document.getElementById('glbl');
      if (glbl) glbl.innerHTML = `✅ حفظت ${learnedWords.size} من 500 كلمة`;
      const learnedCount = document.getElementById('learned_count');
      if (learnedCount) learnedCount.textContent = learnedWords.size;
    }

    // دالة النطق المحسنة (تدعم شريط السرعة و Pinyin)
    function speakChinese(text, isPinyin = false) {
      if (!text || !window.speechSynthesis) return;
      let textToSpeak = (isPinyin && pinyinExamples[text]) ? pinyinExamples[text] : text;
      const utterance = new SpeechSynthesisUtterance(textToSpeak);
      utterance.lang = 'zh-CN';
      const slider = document.getElementById('rateSlider');
      utterance.rate = slider ? parseFloat(slider.value) : 0.9;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utterance);
    }

    function togglePinyin() {
      showPinyin = !showPinyin;
      document.querySelectorAll('.py, .opt-py, .bwc-py, .fc-py, .chip-pinyin, .sent-py, .line-py').forEach(el => {
        el.style.display = showPinyin ? 'block' : 'none';
      });
      document.querySelectorAll('.py-toggle').forEach(btn => {
        btn.innerHTML = showPinyin ? 'إخفاء Pinyin 👁️' : 'إظهار Pinyin 👁️';
      });
    }

    function zhSpan(hanzi, pinyin) {
      return `<span class="zh-wrap"><span class="hanzi">${hanzi}</span>${pinyin ? '<span class="py" style="display:' + (showPinyin ? 'block' : 'none') + '">' + pinyin + '</span>' : ''}</span>`;
    }

    window.flipCard = function (cardId) {
      // cardId is like "fc_N" where N is topic number
      // We need to find the .fc-inner inside fc_card_N and toggle flipped
      const wrap = document.getElementById('fc_card_' + cardId.replace('fc_', ''));
      if (wrap) {
        const inner = wrap.querySelector('.fc-inner');
        if (inner) {
          inner.classList.toggle('flipped');
          fcState.flipped = inner.classList.contains('flipped');
          // Speak the word when flipping to show
          if (!fcState.flipped) {
            const w = fcState.filtered[fcState.idx];
            if (w) speakChinese(w[0]);
          }
        }
      }
    };

    // =========================================================================
    // نظام الاختبارات (Quiz Engine)
    // =========================================================================
    function renderQuestion(cid) {
      const state = window[cid + '_state'];
      const questions = window[cid + '_questions'];
      if (!state || !questions) return;
      const q = questions[state.idx];
      const pct = Math.round((state.idx / state.total) * 100);
      let html = `<div class="quiz-header">
        <span class="quiz-prog">${state.idx + 1} / ${state.total}</span>
        <button class="py-toggle" onclick="togglePinyin()">${showPinyin ? 'إخفاء Pinyin 👁️' : 'إظهار Pinyin 👁️'}</button>
        <div class="prog-bar"><div class="prog-fill" style="width:${pct}%"></div></div>
      </div>
      <div class="quiz-q">
        <p class="q-text">${q.q}</p>
        ${q.zh ? `<div class="q-zh">${zhSpan(q.zh, q.py || '')}</div>` : ''}
      </div>
      <div class="opts" id="${cid}_opts">`;

      q.opts.forEach((o, i) => {
        let optHtml = o;
        // إذا كان الخيار يحتوي على حروف صينية، نضيف البينيين تحته
        if (/[\u4e00-\u9fa5]/.test(o)) {
          const found = W.find(w => w[0] === o);
          if (found) {
            optHtml = o + '<span class="opt-py" style="display:' + (showPinyin ? 'block' : 'none') + '">' + found[1] + '</span>';
          }
        }
        html += `<button class="opt-btn" onclick="answerQuiz('${cid}', ${i})">${optHtml}</button>`;
      });

      html += `</div><div id="${cid}_exp" class="quiz-exp hidden"></div>
      <div id="${cid}_nav" class="quiz-nav hidden">
        <button class="btn-next" onclick="nextQuestion('${cid}')">${state.idx + 1 < state.total ? 'السؤال التالي ←' : 'عرض النتيجة 🏆'}</button>
      </div>`;
      document.getElementById(cid).innerHTML = html;
    }

    function answerQuiz(cid, chosen) {
      const state = window[cid + '_state'];
      const questions = window[cid + '_questions'];
      if (state.answered) return;
      state.answered = true;
      const q = questions[state.idx];
      const correct = q.a;
      if (chosen === correct) state.score++;

      const btns = document.querySelectorAll(`#${cid}_opts .opt-btn`);
      btns.forEach((b, i) => {
        b.disabled = true;
        if (i === correct) b.classList.add('correct');
        else if (i === chosen) b.classList.add('wrong');
      });

      const expDiv = document.getElementById(cid + '_exp');
      expDiv.classList.remove('hidden');
      let expHtml = `<div class="exp-box">`;
      expHtml += `<p class="exp-result">${chosen === correct ? '✅ إجابة صحيحة!' : '❌ إجابة خاطئة — الصحيحة: <strong>' + q.opts[correct] + '</strong>'}</p>`;
      if (q.exp) expHtml += `<p class="exp-detail">${q.exp}</p>`;
      expHtml += `<div class="all-opts-exp"><strong>📋 شرح جميع الخيارات:</strong><ul>`;
      q.opts.forEach((o, i) => {
        const icon = i === correct ? '✅' : '❌';
        expHtml += `<li>${icon} <strong>${o}</strong>${i === correct ? ' — الإجابة الصحيحة' : ''}</li>`;
      });
      expHtml += `</ul></div></div>`;
      expDiv.innerHTML = expHtml;
      document.getElementById(cid + '_nav').classList.remove('hidden');
    }

    function nextQuestion(cid) {
      const state = window[cid + '_state'];
      if (!state) return;
      state.answered = false;
      state.idx++;
      if (state.idx >= state.total) {
        const pct = Math.round((state.score / state.total) * 100);
        const emoji = pct >= 90 ? '🏆' : pct >= 70 ? '🌟' : pct >= 50 ? '👍' : '💪';
        const msg = pct >= 90 ? 'ممتاز! أنت نجم الصف!' : pct >= 70 ? 'جيد جداً! استمر!' : pct >= 50 ? 'جيد، تحتاج مراجعة قليلة' : 'لا بأس، راجع الدرس وحاول مجدداً!';
        document.getElementById(cid).innerHTML = `<div class="result-box">
          <div class="result-emoji">${emoji}</div>
          <h3>انتهى الاختبار!</h3>
          <p class="result-score">${state.score} / ${state.total}</p>
          <p class="result-pct">${pct}%</p>
          <p class="result-msg">${msg}</p>
          <button class="btn-retry" onclick="makeQuizInto('${cid}')">إعادة الاختبار 🔄</button>
        </div>`;
      } else {
        renderQuestion(cid);
      }
    }

    function makeQuizInto(cid) {
      const orig = window[cid + '_orig'] || window[cid + '_questions'];
      window[cid + '_questions'] = [...orig].sort(() => Math.random() - 0.5);
      window[cid + '_state'] = { idx: 0, score: 0, answered: false, total: window[cid + '_questions'].length, id: cid };
      renderQuestion(cid);
    }

    // =========================================================================
    // نظام الفلاش كارد (Flashcards)
    // =========================================================================
    function initFlashcards(topicN) {
      fcState.topic = topicN;
      fcState.idx = 0;
      fcState.flipped = false;
      fcState.filtered = topicN === 0 ? W : W.filter(w => w[4] === topicN);
      renderFC();
    }

    function renderFC() {
      const n = fcState.topic;
      const card = document.getElementById(`fc_card_${n}`);
      const counter = document.getElementById(`fc_counter_${n}`);
      const learnBtn = document.getElementById(`fc_learned_btn_${n}`);
      if (!card) return;
      const w = fcState.filtered[fcState.idx];
      if (!w) return;
      const learned = learnedWords.has(w[0]);

      card.innerHTML = `
        <div class="fc-inner ${fcState.flipped ? 'flipped' : ''}" onclick="flipCard('fc_${n}')">
          <div class="fc-front">
            <div class="fc-hanzi">${w[0]}</div>
            <div class="fc-py" style="display:${showPinyin ? 'block' : 'none'}">${w[1]}</div>
            <div class="fc-type">${w[3] || ''}</div>
            <div class="fc-hint">اضغط للترجمة 👆</div>
          </div>
          <div class="fc-back">
            <div class="fc-arabic">${w[2]}</div>
            <div class="fc-hanzi-sm">${w[0]}</div>
            <div class="fc-py-sm">${w[1]}</div>
            <div class="fc-hint">اضغط للرجوع 👆</div>
          </div>
        </div>`;

      if (counter) counter.textContent = `${fcState.idx + 1} / ${fcState.filtered.length}`;
      if (learnBtn) {
        learnBtn.textContent = learned ? '✅ تم الحفظ' : '🔖 احفظها';
        learnBtn.className = 'btn-learned' + (learned ? ' learned' : '');
      }
    }

    function fcPrev() {
      if (fcState.idx > 0) {
        fcState.idx--;
        fcState.flipped = false;
        renderFC();
      }
    }

    function fcNext() {
      if (fcState.idx < fcState.filtered.length - 1) {
        fcState.idx++;
        fcState.flipped = false;
        renderFC();
      }
    }

    function toggleLearned() {
      const w = fcState.filtered[fcState.idx];
      if (!w) return;
      if (learnedWords.has(w[0])) {
        learnedWords.delete(w[0]);
      } else {
        learnedWords.add(w[0]);
      }
      saveProgress();
      updateProgressBar();
      renderFC();
    }

    function jumpToFC(topicN, word) {
      initFlashcards(topicN);
      const idx = fcState.filtered.findIndex(w => w[0] === word);
      if (idx >= 0) {
        fcState.idx = idx;
        renderFC();
      }
      showSTab(topicN, 'words');
    }

    // =========================================================================
    // عرض الحوارات والجمل
    // =========================================================================
    function renderDialogue(n) {
      const dialogs = DIALOGUES[n] || [];
      if (!dialogs.length) return '<p class="no-dialog">لا يوجد حوار لهذا الموضوع بعد.</p>';
      let html = '';
      dialogs.forEach(d => {
        html += `<div class="dialog-box"><h4 class="dialog-title">💬 ${d.title}</h4>`;
        html += `<div class="dialog-speakers">`;
        d.speakers.forEach((s, i) => html += `<span class="spk-label spk-${i}">${s}</span>`);
        html += `</div>`;
        d.lines.forEach(l => {
          html += `<div class="dialog-line spk-line-${l.sp}">
            <span class="spk-badge spk-${l.sp}">${d.speakers[l.sp].split(' ')[0]}</span>
            <div class="line-content">
              <div class="line-zh" onclick="speakChinese('${l.zh.replace(/'/g,"\\'")}');" style="cursor:pointer;" title="انقر للسماع">${l.zh} <span style="font-size:.7rem;opacity:.5">🔊</span></div>
              <div class="line-py py" style="display:${showPinyin ? 'block' : 'none'}">${l.py}</div>
              <div class="line-ar">${l.ar}</div>
            </div>
          </div>`;
        });
        html += `</div>`;
      });
      return html;
    }

    // =========================================================================
    // عرض القواعد
    // =========================================================================
    function renderGrammarRule(g) {
      const qid = `gram_q_${g.id}`;
      let qs = g.q || [];
      let qhtml = '';
      if (qs.length) {
        window[qid + '_questions'] = [...qs];
        window[qid + '_orig'] = [...qs];
        window[qid + '_state'] = { idx: 0, score: 0, answered: false, total: qs.length, id: qid };
        qhtml = `<div class="gram-quiz-section"><h5>🧪 اختبر نفسك</h5><div id="${qid}">`;
        const q = qs[0];
        qhtml += `<div class="quiz-header">
          <span class="quiz-prog">1 / ${qs.length}</span>
          <div class="prog-bar"><div class="prog-fill" style="width:0%"></div></div>
        </div>
        <div class="quiz-q"><p class="q-text">${q.q}</p>
        ${q.zh ? `<div class="q-zh">${zhSpan(q.zh, q.py || '')}</div>` : ''}
        </div>
        <div class="opts" id="${qid}_opts">`;
        q.opts.forEach((o, i) => qhtml += `<button class="opt-btn" onclick="answerQuiz('${qid}',${i})">${o}</button>`);
        qhtml += `</div><div id="${qid}_exp" class="quiz-exp hidden"></div>
        <div id="${qid}_nav" class="quiz-nav hidden"><button class="btn-next" onclick="nextQuestion('${qid}')">${qs.length > 1 ? 'التالي ←' : 'النتيجة 🏆'}</button></div>`;
        qhtml += `</div></div>`;
      }

      return `<div class="gram-card" id="gram_${g.id}" style="border-top:4px solid ${g.color}">
        <div class="gram-head" onclick="toggleGram(${g.id})">
          <span class="gram-num">${g.id}</span>
          <div class="gram-titles">
            <span class="gram-title-ar">${g.title}</span>
            <span class="gram-title-en">${g.en}</span>
          </div>
          <span class="gram-formula">${g.formula}</span>
          <span class="gram-arrow" id="garrow_${g.id}">▼</span>
        </div>
        <div class="gram-body hidden" id="gbody_${g.id}">
          <p class="gram-exp">${g.exp}</p>
          <div class="gram-rules"><ul>${g.rules.map(r => `<li>${r}</li>`).join('')}</ul></div>
          <div class="gram-examples">
            <h5>📝 أمثلة</h5>
            ${g.ex.map(e => `<div class="gram-ex-row" onclick="playAudio('${e[0].replace(/'/g, "\\'")}')" style="cursor:pointer;" title="استمع">
              <div class="gram-ex-zh">${zhSpan(e[0], e[1])} <span style="font-size:.7rem;opacity:.5">🔊</span></div>
              <div class="gram-ex-ar">${e[2]}</div>
              ${e[3] ? `<div class="gram-ex-note">💡 ${e[3]}</div>` : ''}
            </div>`).join('')}
          </div>
          ${qhtml}
        </div>
      </div>`;
    }

    function toggleGram(id) {
      const body = document.getElementById('gbody_' + id);
      const arrow = document.getElementById('garrow_' + id);
      const isOpen = !body.classList.contains('hidden');
      body.classList.toggle('hidden');
      arrow.textContent = isOpen ? '▼' : '▲';
      arrow.style.background = isOpen ? '#1a1a2e' : '#c0392b';
    }

    // =========================================================================
    // توليد أسئلة ديناميكية لكل موضوع
    // =========================================================================
    function generateDynamicQuiz(topicNum) {
      const words = W.filter(w => w[4] === topicNum);
      if (words.length === 0) return [];
      const questions = [];
      const shuffled = [...words].sort(() => Math.random() - 0.5);
      const selected = shuffled.slice(0, Math.min(15, words.length));
      selected.forEach(w => {
        // سؤال عن المعنى
        let wrong = words.filter(x => x[2] !== w[2]).sort(() => Math.random() - 0.5).slice(0, 3).map(x => x[2]);
        while (wrong.length < 3) wrong.push('......');
        const opts = [w[2], ...wrong].sort(() => Math.random() - 0.5);
        questions.push({
          q: `ما معنى "${w[0]}" ؟`,
          zh: w[0],
          py: w[1],
          opts: opts,
          a: opts.indexOf(w[2]),
          exp: `الكلمة "${w[0]}" (${w[1]}) تعني "${w[2]}".`
        });
        // سؤال عن الترجمة من العربية للصينية
        let wrongHanzi = words.filter(x => x[2] !== w[2]).sort(() => Math.random() - 0.5).slice(0, 3).map(x => x[0]);
        while (wrongHanzi.length < 3) wrongHanzi.push('？');
        const hanziOpts = [w[0], ...wrongHanzi].sort(() => Math.random() - 0.5);
        questions.push({
          q: `أي من هذه الكلمات تعني "${w[2]}" ؟`,
          zh: '',
          py: '',
          opts: hanziOpts,
          a: hanziOpts.indexOf(w[0]),
          exp: `الكلمة الصحيحة هي "${w[0]}" (${w[1]}).`
        });
      });
      return questions.sort(() => Math.random() - 0.5).slice(0, 15);
    }

    // =========================================================================
    // عرض صفحة الموضوع (Topic)
    // =========================================================================
    function renderTopic(n) {
      const t = TOPICS[n - 1];
      const words = W.filter(w => w[4] === n);
      const sents = SENTS[n] || [];
      const quizQs = generateDynamicQuiz(n);
      const qid = `topic_q_${n}`;

      window[qid + '_questions'] = [...quizQs].sort(() => Math.random() - 0.5);
      window[qid + '_orig'] = [...quizQs];
      window[qid + '_state'] = { idx: 0, score: 0, answered: false, total: quizQs.length, id: qid };

      let html = `<div class="topic-section" id="topic_${n}">
        <div class="topic-header" style="background:var(--r)">
          <div class="topic-header-inner">
            <span class="topic-num">${n}</span>
            <div>
              <div class="topic-zh-title">${t.h}</div>
              <div class="topic-ar-title">${t.t}</div>
              <div class="topic-en-title">${t.s}</div>
            </div>
          </div>
          <button class="py-toggle white-py" onclick="togglePinyin()">${showPinyin ? 'إخفاء Pinyin 👁️' : 'إظهار Pinyin 👁️'}</button>
        </div>
        
        <div class="section-tabs">
          <button class="stab active" onclick="showSTab(${n},'words')">📚 المفردات (${words.length})</button>
          <button class="stab" onclick="showSTab(${n},'sents')">📖 جمل</button>
          <button class="stab" onclick="showSTab(${n},'dialog')">💬 حوار</button>
          <button class="stab" onclick="showSTab(${n},'quiz')">🧪 اختبار</button>
        </div>
        
        <div class="stab-content" id="stab_${n}_words">
          <div class="fc-container">
            <div class="fc-controls">
              <button onclick="fcPrev()" class="fc-nav-btn">← السابق</button>
              <span id="fc_counter_${n}" class="fc-count">1 / ${words.length}</span>
              <button onclick="fcNext()" class="fc-nav-btn">التالي →</button>
            </div>
            <div id="fc_card_${n}" class="fc-card-wrap"></div>
            <div class="fc-actions">
              <button id="fc_learned_btn_${n}" class="btn-learned" onclick="toggleLearned()">🔖 احفظها (SRS)</button>
              <button class="btn-shuffle" onclick="initFlashcards(${n})">🔀 ابدأ من أول</button>
            </div>
            <div class="word-grid">
              ${words.map(w => `<div class="word-card" onclick="playAudio('${w[0].replace(/'/g,"\\'")}'); jumpToFC(${n}, '${w[0].replace(/'/g,"\\'")}')">
                <div class="wc-zh">${w[0]}</div>
                <div class="wc-py py" style="display:${showPinyin ? 'block' : 'none'}">${w[1]}</div>
                <div class="wc-ar">${w[2]}</div>
                <div class="wc-type">${w[3] || ''}</div>
              </div>`).join('')}
            </div>
          </div>
        </div>
        
        <div class="stab-content hidden" id="stab_${n}_sents">
          ${sents.map(s => `<div class="sent-card">
            <div class="sent-zh" onclick="playAudio('${s[0].replace(/'/g,"\\'")}');" style="cursor:pointer;" title="انقر للسماع">${zhSpan(s[0], s[1])} <span style="font-size:.75rem;opacity:.45">🔊</span></div>
            <div class="sent-ar">${s[2]}</div>
            ${s[3] ? `<div class="sent-note">💡 ${s[3]}</div>` : ''}
          </div>`).join('')}
        </div>
        
        <div class="stab-content hidden" id="stab_${n}_dialog">
          ${renderDialogue(n)}
        </div>
        
        <div class="stab-content hidden" id="stab_${n}_quiz">
          <div id="${qid}" class="quiz-wrap">`;

      if (quizQs.length) {
        const q = window[qid + '_questions'][0];
        html += `<div class="quiz-header">
          <span class="quiz-prog">1 / ${quizQs.length}</span>
          <button class="py-toggle" onclick="togglePinyin()">${showPinyin ? 'إخفاء Pinyin 👁️' : 'إظهار Pinyin 👁️'}</button>
          <div class="prog-bar"><div class="prog-fill" style="width:0%"></div></div>
        </div>
        <div class="quiz-q"><p class="q-text">${q.q}</p>
        ${q.zh ? `<div class="q-zh">${zhSpan(q.zh, q.py || '')}</div>` : ''}
        </div>
        <div class="opts" id="${qid}_opts">`;
        q.opts.forEach((o, i) => html += `<button class="opt-btn" onclick="answerQuiz('${qid}',${i}); updateWordSRS('${q.zh || ''}', ${i}===window['${qid}_questions'][window['${qid}_state'].idx].a);">${o}</button>`);
        html += `</div><div id="${qid}_exp" class="quiz-exp hidden"></div>
        <div id="${qid}_nav" class="quiz-nav hidden"><button class="btn-next" onclick="nextQuestion('${qid}')">التالي ←</button></div>`;
      } else {
        html += `<p style="color:#999;text-align:center;padding:2rem">الاختبار قيد الإعداد...</p>`;
      }
      html += `</div></div></div></div>`;
      return html;
    }

    function showSTab(n, tab) {
      ['words', 'sents', 'dialog', 'quiz'].forEach(t => {
        const el = document.getElementById(`stab_${n}_${t}`);
        if (el) el.classList.toggle('hidden', t !== tab);
      });
      const tabs = document.querySelectorAll(`#topic_${n} .stab`);
      tabs.forEach((b, i) => b.classList.toggle('active', ['words', 'sents', 'dialog', 'quiz'][i] === tab));
      if (tab === 'words') initFlashcards(n);
    }
    // =========================================================================
    // دوال الصفحات الرئيسية
    // =========================================================================
    function renderIntro() {
      let isEn = (currentLang === 'en');
      let html = `
        <div class="intro-page">
          <div class="intro-hero">
            <div class="intro-title-zh">汉语</div>
            <div class="intro-title-ar">${isEn ? 'Learn Chinese Language' : 'تعلم اللغة الصينية'}</div>
            <div class="intro-sub">${isEn ? 'Level One HSK 1 — Comprehensive' : 'المستوى الأول HSK 1 — المنهج الشامل'}</div>
          </div>
          
          <div style="background:#fff; padding:20px; border-radius:12px; margin:20px 0; line-height:1.8; color:#333; box-shadow:0 4px 6px rgba(0,0,0,0.05);">
            <h3 style="color:#d32f2f; margin-top:0; margin-bottom:10px;">${isEn ? 'Platform Features:' : 'أقسام ومميزات المنصة:'}</h3>
            <ul style="list-style-type:none; padding:0; margin:0; ${isEn ? 'text-align:left' : 'text-align:right'}; direction:${isEn ? 'ltr' : 'rtl'};">
              <li style="margin-bottom:10px;">📚 <strong>${isEn ? 'Vocabulary (500 Words):' : 'المفردات (500 كلمة):'}</strong> ${isEn ? 'Interactive flashcards with Spaced Repetition System (SRS) to track and master your vocabulary.' : 'بطاقات تفاعلية مع نظام التكرار المتباعد (SRS) المعزز بنقاط الخبرة لتسريع الحفظ وتثبيته.'}</li>
              <li style="margin-bottom:10px;">📐 <strong>${isEn ? 'Grammar:' : 'القواعد:'}</strong> ${isEn ? 'All HSK 1 rules explained simply with audio examples and interactive quizzes.' : 'شرح مفصل ومبسط لكل قواعد HSK 1 مع أمثلة صوتية واختبارات لضمان الفهم.'}</li>
              <li style="margin-bottom:10px;">🦻 <strong>${isEn ? 'Voice Shadowing:' : 'الترديد الصوتي:'}</strong> ${isEn ? 'Listen to native speakers and shadow them at normal or slow speed to perfect your pronunciation.' : 'طور نطقك من خلال الاستماع والترديد خلف المتحدث الأصلي بسرعات مختلفة (طبيعي / بطيء).'}</li>
              <li style="margin-bottom:10px;">🔊 <strong>${isEn ? 'Smart Translator:' : 'المترجم الذكي:'}</strong> ${isEn ? 'Translate Chinese words/sentences instantly into Arabic/English with Pinyin breakdown.' : 'فكك الجمل الصينية المعقدة، اعرف معانيها نطقها الصحيح بنظام البينيين.'}</li>
            </ul>
            <div class="tip" style="margin-top:15px; border-radius:8px;">💡 <strong>${isEn ? 'Bonus Tip:' : 'تلميح:'}</strong> ${isEn ? 'Practice daily to keep your learning streak 🔥 and earn max XP!' : 'تصفح المنصة وحل الاختبارات يومياً للحفاظ على شعلتك 🔥 وزيادة نقاطك الـ XP!'}</div>
          </div>

          <div class="stats-row">
            <div class="stat-box"><div class="stat-num">500</div><div class="stat-label">${isEn ? 'Words' : 'كلمة'}</div></div>
            <div class="stat-box"><div class="stat-num">15</div><div class="stat-label">${isEn ? 'Topics' : 'موضوعاً'}</div></div>
            <div class="stat-box"><div class="stat-num" id="learned_count">${learnedWords.size}</div><div class="stat-label">${isEn ? 'Learned' : 'محفوظة'}</div></div>
            <div class="stat-box"><div class="stat-num">15</div><div class="stat-label">${isEn ? 'Grammar Rules' : 'قاعدة نحوية'}</div></div>
          </div>
          <div class="progress-wrap">
            <div class="progress-label">${isEn ? 'Your Progress:' : 'تقدمك:'} ${learnedWords.size} / 500</div>
            <div class="progress-track"><div class="prog-fill" style="width:${Math.round(learnedWords.size / 500 * 100)}%"></div></div>
          </div>
          <div class="intro-topics">
            <h3>${isEn ? 'Learning Modules' : 'الوحدات الدراسية'}</h3>
            <div class="topic-grid">
              ${TOPICS.map((t, i) => `<button class="topic-card-btn" onclick="showTab('t${i + 1}')">
                <span class="tcb-num">${i + 1}</span>
                <span class="tcb-ar">${isEn && t.s ? t.s : t.t.split(' (')[0]}</span>
              </button>`).join('')}
            </div>
          </div>
        </div>
      `;
      return html;
    }

    function renderPinyinBasics() {
      const groups = [
        { title: '🔊 الحروف الصوتية البسيطة', items: ['a', 'o', 'e', 'i', 'u', 'ü'] },
        { title: '🔊 الحروف المركبة', items: ['ai', 'ei', 'ao', 'ou', 'ia', 'ie', 'ua', 'uo', 'üe', 'iao', 'iou', 'uai', 'uei'] },
        { title: '🔊 الحروف الأنفية', items: ['an', 'en', 'in', 'un', 'ün', 'ian', 'uan', 'uen', 'üan', 'ang', 'eng', 'ing', 'ong', 'iong', 'iang', 'uang'] },
        { title: '🔊 الحروف الساكنة', items: ['b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'j', 'q', 'x', 'z', 'c', 's', 'zh', 'ch', 'sh', 'r'] }
      ];
      return `
        <div class="pinyin-page" style="padding:1.5rem; background:#f9f5f0; border-radius:12px;">
          <div style="background: linear-gradient(135deg, #1a1a2e, #c0392b); border-radius: 12px; padding: 1.5rem; color: #fff; margin-bottom: 2rem;">
            <h2 style="margin:0; font-family: 'Noto Serif SC', serif;">拼音速查</h2>
            <p style="opacity:0.9;">أساسيات النطق - انقر على أي زر لسماع الصوت بالصينية</p>
          </div>
          ${groups.map(g => `
            <div class="py-group" style="background:#fdf8f0; padding:1rem; border-radius:8px; margin-bottom:1rem; border-right:3px solid #c0392b;">
              <h5 style="color:#c0392b; margin-top:0;">${g.title}</h5>
              <div style="display:flex; flex-wrap:wrap; gap:0.5rem;">
                ${g.items.map(c => `<button class="py-card" onclick="speakChinese('${c}', true)">${c}</button>`).join('')}
              </div>
            </div>
          `).join('')}
          <div class="py-group" style="background:#fdf8f0; padding:1rem; border-radius:8px; margin-bottom:1rem; border-right:3px solid #c0392b;">
            <h5 style="color:#c0392b; margin-top:0;">🎵 النغمات (انقر لسماع مثال)</h5>
            <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
              <button class="py-card" style="background:#e3f0ff;" onclick="speakChinese('mā', true)">mā (أم)</button>
              <button class="py-card" style="background:#fff0e0;" onclick="speakChinese('má', true)">má (قنب)</button>
              <button class="py-card" style="background:#e6f3e6;" onclick="speakChinese('mǎ', true)">mǎ (حصان)</button>
              <button class="py-card" style="background:#ffe6e6;" onclick="speakChinese('mà', true)">mà (يشتم)</button>
              <button class="py-card" style="background:#f0f0f0;" onclick="speakChinese('ma', true)">ma (أداة)</button>
            </div>
          </div>
          <div class="tip" style="margin-top:1rem;">💡 تذكر: النغمة تغير المعنى تماماً! مثلاً 妈 (mā) = أم، 马 (mǎ) = حصان.</div>
        </div>
      `;
    }

    function renderTones() {
      const tones = [
        { n: 1, name: 'النغمة الأولى', sym: 'ā', desc: 'صوت مسطح ثابت ومرتفع', color: '#e74c3c', ex: [['妈', 'mā', 'أم'], ['书', 'shū', 'كتاب']] },
        { n: 2, name: 'النغمة الثانية', sym: 'á', desc: 'صوت صاعد (كأنك تسأل "آه؟")', color: '#3498db', ex: [['国', 'guó', 'بلد'], ['人', 'rén', 'إنسان']] },
        { n: 3, name: 'النغمة الثالثة', sym: 'ǎ', desc: 'صوت هابط ثم صاعد', color: '#27ae60', ex: [['你', 'nǐ', 'أنت'], ['我', 'wǒ', 'أنا']] },
        { n: 4, name: 'النغمة الرابعة', sym: 'à', desc: 'صوت هابط قاطع', color: '#8e44ad', ex: [['是', 'shì', 'يكون'], ['去', 'qù', 'يذهب']] },
        { n: 0, name: 'النغمة المحايدة', sym: 'a', desc: 'صوت قصير خفيف', color: '#7f8c8d', ex: [['吧', 'ba', 'أداة'], ['吗', 'ma', '؟']] }
      ];
      return `
        <div class="tones-page">
          <h2>🎵 النغمات الأربع في الصينية</h2>
          <p class="tones-intro">الصينية لغة نغمية — نفس الصوت بنبرة مختلفة يعني كلمات مختلفة تماماً!</p>
          <div class="tones-grid">
            ${tones.map(t => `
              <div class="tone-card" style="border-top:4px solid ${t.color}">
                <div class="tone-symbol" style="color:${t.color}">${t.sym}</div>
                <div class="tone-name">${t.name}</div>
                <div class="tone-desc">${t.desc}</div>
                <div class="tone-examples">
                  ${t.ex.map(e => `<span class="tone-ex" onclick="speakChinese('${e[0]}')">${e[0]} <em>${e[1]}</em> = ${e[2]}</span>`).join('')}
                </div>
              </div>
            `).join('')}
          </div>
          <div class="tone-tip">
            <h4>💡 نصيحة:</h4>
            <p>انقر على أي مثال لسماع النطق الصحيح.</p>
          </div>
        </div>
      `;
    }

    function renderGrammar() {
      return `
        <div class="page-header">
          <h2>📐 القواعد الأساسية — HSK 1</h2>
          <p>15 قاعدة أساسية شاملة مع أمثلة وتمارين</p>
        </div>
        ${GRAMMAR.map(g => renderGrammarRule(g)).join('')}
      `;
    }

    function renderVocab() {
      return `
        <div class="section-card" style="background:#fff; border-radius:12px; padding:1rem;">
          <div class="section-title">📖 جميع الكلمات (500)</div>
          <div style="display:flex; gap:0.5rem; flex-wrap:wrap; margin-bottom:1rem;">
            <button class="py-toggle" onclick="togglePinyin()">${showPinyin ? 'إخفاء Pinyin 👁️' : 'إظهار Pinyin 👁️'}</button>
            <button class="btn-sec" onclick="filterVocab('all')">الكل</button>
            <button class="btn-sec" onclick="filterVocab('learned')">المحفوظة ✅</button>
            <button class="btn-sec" onclick="filterVocab('new')">الجديدة 🆕</button>
          </div>
          <div class="big-word-grid" id="vocab-grid"></div>
        </div>
      `;
    }

    function filterVocab(filter) {
      const grid = document.getElementById('vocab-grid');
      if (!grid) return;
      let words = filter === 'all' ? W : (filter === 'learned' ? W.filter(w => learnedWords.has(w[0])) : W.filter(w => !learnedWords.has(w[0])));
      grid.innerHTML = words.map(w => {
        const isLearned = learnedWords.has(w[0]);
        return `
          <div class="big-wc ${isLearned ? 'learned' : ''}" onclick="speakChinese('${w[0]}'); toggleWordLearned('${w[0]}', this)">
            <div class="bwc-num">${W.indexOf(w) + 1}</div>
            <div class="bwc-zh">${w[0]}</div>
            <div class="bwc-py py" style="display:${showPinyin ? 'block' : 'none'}">${w[1]}</div>
            <div class="bwc-type">${w[3] || ''}</div>
          </div>
        `;
      }).join('');
    }

    function toggleWordLearned(word, el) {
      if (learnedWords.has(word)) {
        learnedWords.delete(word);
        el.classList.remove('learned');
      } else {
        learnedWords.add(word);
        el.classList.add('learned');
      }
      saveProgress();
      updateProgressBar();
    }

    function renderSmartTranslator() {
      let isEn = (currentLang === 'en');
      return `
        <div class="smart-translator">
          <div class="st-title">🔊 ${isEn ? 'Smart Translator' : 'المترجم الذكي'}</div>
          <p style="text-align:center;color:#666;font-size:0.9rem;margin-bottom:15px;">${isEn ? 'Paste Chinese text here for translation, dictionary lookups, and Pinyin breakdown' : 'ضع أي نص صيني هنا ليتم تفكيكه، ترجمته، ومعرفة النطق'}</p>
          <textarea id="translator-input" class="st-input" placeholder="${isEn ? 'Enter Chinese phrase (e.g. 你好)' : 'أدخل نصاً صينياً... (مثال: 你好)'}">你好</textarea>
          <div class="st-buttons">
            <button class="st-btn" onclick="translateText()">🔍 ${isEn ? 'Analyze' : 'شرح وتحليل'}</button>
            <button class="st-btn secondary" onclick="speakChinese(document.getElementById('translator-input').value)">🔊 ${isEn ? 'Speak' : 'تحدث'}</button>
            <button class="st-btn secondary" onclick="document.getElementById('translator-input').value=''; document.getElementById('trans-res').innerHTML='';" style="background:#e74c3c;">✨ ${isEn ? 'Clear' : 'مسح'}</button>
          </div>
          <div class="speed-slider">
            <span>🐢</span>
            <input type="range" id="rateSlider" min="0.5" max="1.8" value="0.9" step="0.1" style="flex:1;">
            <span>🐇</span>
          </div>
          <div id="translation-output" class="analysis-area">
            <div class="analysis-grid" id="analysis-output"></div>
          </div>
          <div class="info-panel" style="margin-top:1rem;">
            <p>ℹ️ اضغط على أي كلمة لسماع نطقها. الترجمة العربية مأخوذة من قاعدة بيانات HSK1.</p>
          </div>
        </div>
      `;
    }

    // Build a combined dictionary map from FULL_DICT (HSK 1-6) + W (local words)
    function buildLookupMap() {
      const map = new Map();
      // Load local HSK1 words first (they have Arabic translations)
      (W || []).forEach(w => map.set(w[0], { zh: w[0], py: w[1], ar: w[2], en: w[2], level: 1 }));
      // Layer on FULL_DICT (English only) for words not already known
      (typeof FULL_DICT !== 'undefined' ? FULL_DICT : []).forEach(w => {
        if (!map.has(w.zh)) {
          map.set(w.zh, { zh: w.zh, py: w.py, ar: w.en, en: w.en, level: w.level || 0 });
        }
      });
      return map;
    }

    window.translateText = async function () {
      const text = document.getElementById('translator-input')?.value?.trim();
      if (!text) return;
      const isEn = (currentLang === 'en');
      
      // Find the result containers
      const output = document.getElementById('analysis-output') || document.getElementById('trans-res');
      if (!output) return;
      output.innerHTML = `<div style="text-align:center;padding:20px;color:#888;">${isEn ? 'Analyzing...' : 'جارٍ التحليل...'} ⏳</div>`;
      
      const dictMap = buildLookupMap();
      const sortedDict = [...dictMap.keys()].sort((a, b) => b.length - a.length);
      
      // Build word chips
      let chipsHTML = `<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:20px;padding-bottom:15px;border-bottom:2px dashed #eee;">`;
      let i = 0;
      while (i < text.length) {
        let matched = false;
        for (let zh of sortedDict) {
          if (text.startsWith(zh, i)) {
            const entry = dictMap.get(zh);
            const levelLabel = entry.level ? `HSK${entry.level}` : '';
            const translation = isEn ? entry.en : entry.ar;
            chipsHTML += `<div class="word-chip" onclick="speakChinese('${zh.replace(/'/g, "\\'")}')" title="${isEn ? 'Click to pronounce' : 'انقر للنطق'}">
              <div class="chip-hanzi">${zh}</div>
              <div class="chip-pinyin">${entry.py}</div>
              <div class="chip-ar">${translation}</div>
              ${levelLabel ? `<div style="font-size:0.6rem;color:#999;">${levelLabel}</div>` : ''}
            </div>`;
            i += zh.length;
            matched = true;
            break;
          }
        }
        if (!matched) {
          const char = text[i];
          if (/[\s،，。！？、；：""''（）\.,!?]/.test(char)) {
            chipsHTML += `<span class="punct">${char}</span>`;
          } else {
            chipsHTML += `<div class="word-chip unknown" onclick="speakChinese('${char}')">
              <div class="chip-hanzi">${char}</div>
              <div class="chip-pinyin">?</div>
              <div class="chip-ar">${isEn ? 'Unknown' : 'غير معروف'}</div>
            </div>`;
          }
          i++;
        }
      }
      chipsHTML += `</div>`;
      
      output.innerHTML = chipsHTML + `<div id="sentence-trans" style="margin-top:10px;">
        <div style="text-align:center;color:#888;font-size:.9rem;">${isEn ? 'Loading sentence translation...' : 'جارٍ تحميل ترجمة الجملة...'} ⏳</div>
      </div>`;
      
      // Fetch full sentence translation from MyMemory API
      const targetLang = isEn ? 'en' : 'ar';
      try {
        const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=zh|${targetLang}`;
        const res = await fetch(url);
        const data = await res.json();
        const translatedText = data?.responseData?.translatedText || '—';
        document.getElementById('sentence-trans').innerHTML = `
          <div style="background:#f0f8ff;border-right:4px solid #1a5276;padding:15px;border-radius:8px;">
            <div style="font-size:.8rem;color:#777;margin-bottom:5px;">${isEn ? '📖 Full Sentence Translation:' : '📖 ترجمة الجملة كاملة:'}</div>
            <div style="font-size:1.2rem;font-weight:bold;color:#1a5276;">${translatedText}</div>
          </div>`;
      } catch(e) {
        document.getElementById('sentence-trans').innerHTML = `<div style="color:#e74c3c;padding:10px;">${isEn ? '⚠️ Translation unavailable (offline?)' : '⚠️ الترجمة غير متاحة (هل أنت متصل؟)'}</div>`;
      }
    };

    function renderBigExam() {
      return `
        <div class="bigexam-page">
          <div class="exam-hero">
            <h2>🏆 الامتحان الشامل</h2>
            <p>100 سؤالاً يغطي جميع المواضيع والقواعد</p>
          </div>
          <div id="bigexam" class="quiz-wrap">
            <div class="exam-start">
              <p>هل أنت مستعد للاختبار الشامل؟ اضغط للبدء!</p>
              <button class="btn-start-exam" onclick="startBigExam()">🚀 ابدأ الامتحان</button>
            </div>
          </div>
        </div>
      `;
    }

    function startBigExam() {
      const shuffled = [...BIGEXAM].sort(() => Math.random() - 0.5);
      window['bigexam_orig'] = shuffled;
      window['bigexam_questions'] = [...shuffled];
      window['bigexam_state'] = { idx: 0, score: 0, answered: false, total: shuffled.length, id: 'bigexam' };
      renderQuestion('bigexam');
    }

    // =========================================================================
    // بناء قائمة الشريط الجانبي
    // =========================================================================
    function buildNav() {
      const navEl = document.getElementById('main_nav');
      if (!navEl) return;
      let html = '';
      let isEn = (currentLang === 'en');
      const mainTabs = [
        ['intro',    '🏠', isEn ? 'Introduction'    : 'مقدمة'],
        ['pinyin',   '🗣️', isEn ? 'Pinyin Basics'    : 'أساسيات Pinyin'],
        ['grammar',  '📐', isEn ? 'Grammar'          : 'القواعد'],
        ['vocab',    '📖', isEn ? '500 Words'        : '500 كلمة'],
        ['shadowing','🦻', isEn ? 'Shadowing'        : 'الترديد الصوتي'],
        ['translator','🔊', isEn ? 'Smart Translator' : 'المترجم الذكي'],
        ['bigexam',  '🏆', isEn ? 'Full Exam'        : 'الامتحان الشامل']
      ];
      mainTabs.forEach(([id, icon, label]) => {
        html += `<button class="nav-tab ${currentTab === id ? 'active' : ''}" data-tab="${id}" onclick="showTab('${id}')">${icon} ${label}</button>`;
      });
      html += `<div class="nav-divider"></div>`;
      html += `<div style="font-size:.65rem;color:rgba(255,255,255,.4);padding:.2rem .8rem;margin-bottom:.2rem;">${isEn ? 'Topics (15)' : 'المواضيع (15)'}</div>`;
      TOPICS.forEach(t => {
        const isActive = currentTab === 't' + t.n;
        let label = isEn && t.s ? t.s : t.t.split(' (')[0].split(' —')[0];
        html += `<button class="nav-tab topic-tab ${isActive ? 'active' : ''}" data-tab="t${t.n}" onclick="showTab('t${t.n}')">
          <span class="nt-num">${t.n}</span>${label}
        </button>`;
      });
      navEl.innerHTML = html;
    }

    // =========================================================================
    // بناء إطارات المحتوى
    // =========================================================================
    function buildContentFrames() {
      const mainArea = document.getElementById('main_area');
      let html = '';

      html += `<div id="sec-intro" class="sec active" style="padding:.5rem">${renderIntro()}</div>`;
      html += `<div id="sec-pinyin" class="sec" style="padding:.5rem">${renderPinyinBasics()}</div>`;
      html += `<div id="sec-tones" class="sec" style="padding:.5rem">${renderTones()}</div>`;
      html += `<div id="sec-grammar" class="sec" style="padding:.5rem">${renderGrammar()}</div>`;
      html += `<div id="sec-vocab" class="sec" style="padding:.5rem">${renderVocab()}</div>`;
      html += `<div id="sec-shadowing" class="sec" style="padding:.5rem">${renderShadowing()}</div>`;
      html += `<div id="sec-translator" class="sec" style="padding:.5rem">${renderSmartTranslator()}</div>`;
      html += `<div id="sec-bigexam" class="sec" style="padding:.5rem">${renderBigExam()}</div>`;

      for (let i = 1; i <= 15; i++) {
        html += `<div id="sec-t${i}" class="sec">${renderTopic(i)}</div>`;
      }

      mainArea.innerHTML = html;
    }

    // =========================================================================
    // عرض التبويب المحدد
    // =========================================================================

    function renderShadowing() {
      let isEn = (currentLang === 'en');
      let html = `<div class="page-header">
        <h2>🦻 ${isEn ? 'Shadowing Unit' : 'الترديد الصوتي'} (Shadowing)</h2>
        <p>${isEn ? 'Listen to the sentence native speed and tone and try to repeat it' : 'استمع للجملة بصوت أصلي ثم حاول تكرارها بنفس النغمة والسرعة لتقوية النطق'}</p>
      </div>
      <div class="tip">💡 <strong>${isEn ? 'How shadowing works?' : 'كيف يعمل الترديد الصوتي؟'}</strong><br>
      1- ${isEn ? 'Listen to the whole module.' : 'استمع للمقطع كاملاً لتعويد أذنك.'}<br>
      2- ${isEn ? 'Change speed to 0.5 and repeat slowly.' : 'غيّر السرعة لـ 0.5 واستمع وردد ببطء عدة مرات.'}<br>
      3- ${isEn ? 'Return speed to 1.0 and shadow the speaker!' : 'أعد السرعة لـ 1.0 وردد بالتزامن مع المتحدث الأصلي!'}</div>
      <div id="shadowing_content">`;
      
      for(let topicNum in DIALOGUES) {
        let topicTitle = TOPICS.find(t => t.n == topicNum)?.t || (isEn ? "Topic " : "موضوع ") + topicNum;
        if(isEn) topicTitle = TOPICS.find(t => t.n == topicNum)?.s || topicTitle;

        html += `<div class="shadow-lesson">
          <div class="shadow-header" onclick="this.parentElement.classList.toggle('open')">
            <span>📚 ${topicTitle}</span>
            <span style="font-size:0.8rem">▼ ${isEn ? 'Toggle' : 'عرض/طي'}</span>
          </div>
          <div class="shadow-body">`;
          
        DIALOGUES[topicNum].forEach(d => {
           html += `<h4>${isEn && typeof d.title_en !== 'undefined' ? d.title_en : d.title}</h4>`;
           d.lines.forEach(l => {
              html += `<div class="sent" style="border-right:4px solid #1a5276; background:#f4f9f9;">
                <div class="sent-zh">${l.zh}</div>
                <div class="py" style="display:${showPinyin ? 'block' : 'none'}; color:#1a5276; font-weight:bold; font-size:0.85rem">${l.py}</div>
                <div class="sent-ar">${isEn ? (l.s || l.ar) : l.ar}</div>
                <div style="margin-top:10px; display:flex; gap:10px; flex-wrap:wrap;">
                    <button class="btn-sec" onclick="playAudio('${l.zh.replace(/'/g,"\\'").replace(/"/g,"&quot;")}', 1.0)">▶️ ${isEn ? 'Normal Speed' : 'سرعة طبيعية'}</button>
                    <button class="btn-sec" onclick="playAudio('${l.zh.replace(/'/g,"\\'").replace(/"/g,"&quot;")}', 0.5)">🐢 ${isEn ? 'Slow Speed' : 'سرعة بطيئة'}</button>
                </div>
              </div>`;
           });
        });
        html += `</div></div>`;
      }
      
      html += `</div>`;
      return html;
    }

    // =========================================================================
    // عرض التبويب المحدد
    // =========================================================================
    function showTab(tabId) {
      currentTab = tabId;
      document.querySelectorAll('.sec').forEach(sec => sec.classList.remove('active'));
      const target = document.getElementById(`sec-${tabId}`);
      if (target) {
        target.classList.add('active');
        // Scroll content area to top on tab change
        document.getElementById('content').scrollTo(0, 0);
      }

      // Update sidebar nav
      document.querySelectorAll('.nav-tab').forEach(tab => tab.classList.remove('active'));
      const activeTab = document.querySelector(`.nav-tab[data-tab="${tabId}"]`);
      if (activeTab) activeTab.classList.add('active');

      if (tabId === 'vocab') {
        filterVocab('all');
      } else if (tabId === 'translator') {
        setTimeout(translateText, 100);
      } else if (tabId.startsWith('t')) {
        const num = parseInt(tabId.substring(1));
        initFlashcards(num);
      }
    }

    // =========================================================================
    // التهيئة
    // =========================================================================
    document.addEventListener('DOMContentLoaded', () => {
      buildNav();
      buildContentFrames();
      updateProgressBar();
      showTab('intro');
    });

    // تصدير الدوال المطلوبة للاستخدام العام
    window.showTab = showTab;
    window.togglePinyin = togglePinyin;
    window.fcPrev = fcPrev;
    window.fcNext = fcNext;
    window.toggleLearned = toggleLearned;
    window.jumpToFC = jumpToFC;
    window.showSTab = showSTab;
    window.answerQuiz = answerQuiz;
    window.nextQuestion = nextQuestion;
    window.makeQuizInto = makeQuizInto;
    window.startBigExam = startBigExam;
    window.speakChinese = speakChinese;
    window.filterVocab = filterVocab;
    window.toggleWordLearned = toggleWordLearned;
    window.toggleGram = toggleGram;
    window.flipCard = flipCard;
    window.translateText = translateText;
  
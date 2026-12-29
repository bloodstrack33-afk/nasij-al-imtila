/* نَسِيجُ الامْتِلَاء (Weave of Fullness)
 * 2D Action-Platformer Vertical Slice — Anti-Void Lore, Body Threads, Complete Masks & Integrated Glasses
 * Works offline on desktop (keyboard) & mobile (touch controls + PWA).
 */
(() => {
  'use strict';

  const SAVE_KEY = 'nasij_al_imtila_save_v1';
  const GRAVITY = 1520;
  const WORLD_H = 620;

  // ---------- Audio (Procedural Web Audio — zero external files) ----------
  const Sound = {
    ctx: null,
    enabled: true,
    unlocked: false,
    ambientGain: null,
    ambientOsc: null,
    unlock() {
      if (this.unlocked) return;
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.ambientGain = this.ctx.createGain();
        this.ambientGain.gain.value = 0.0;
        this.ambientGain.connect(this.ctx.destination);
        const osc = this.ctx.createOscillator();
        const flt = this.ctx.createBiquadFilter();
        osc.type = 'triangle';
        osc.frequency.value = 68;
        flt.type = 'lowpass';
        flt.frequency.value = 180;
        osc.connect(flt);
        flt.connect(this.ambientGain);
        osc.start();
        this.ambientOsc = osc;
        this.unlocked = true;
      } catch (_) {}
    },
    setBiome(env) {
      if (!this.ctx || !this.ambientOsc || !this.ambientGain) return;
      const t = this.ctx.currentTime;
      const targetFreq = env === 'water' ? 62 : env === 'heat' ? 84 : env === 'cold' ? 112 : env === 'sound' ? 54 : 72;
      this.ambientOsc.frequency.setTargetAtTime(targetFreq, t, 0.35);
      this.ambientGain.gain.setTargetAtTime(this.enabled ? 0.032 : 0, t, 0.4);
    },
    tone(freq, endFreq, dur, type = 'sine', gain = 0.08) {
      if (!this.enabled || !this.ctx) return;
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (endFreq !== freq) o.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + dur);
      g.gain.setValueAtTime(gain, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g);
      g.connect(this.ctx.destination);
      o.start(t);
      o.stop(t + dur + 0.02);
    },
    noise(dur, freq = 900, q = 1.2, gain = 0.06) {
      if (!this.enabled || !this.ctx) return;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const f = this.ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = freq;
      f.Q.value = q;
      const g = this.ctx.createGain();
      const t = this.ctx.currentTime;
      g.gain.setValueAtTime(gain, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f);
      f.connect(g);
      g.connect(this.ctx.destination);
      src.start(t);
    },
    lightSlash() { this.tone(440, 190, 0.11, 'triangle', 0.07); this.noise(0.08, 2200, 1.8, 0.045); },
    heavySlam() { this.tone(150, 42, 0.24, 'sawtooth', 0.11); this.noise(0.16, 420, 0.8, 0.08); },
    threadZip() { this.tone(580, 960, 0.12, 'sine', 0.06); this.tone(240, 480, 0.12, 'triangle', 0.04); },
    lensPulse() { this.tone(620, 880, 0.28, 'sine', 0.06); this.tone(930, 1240, 0.2, 'triangle', 0.035); },
    hit() { this.tone(210, 75, 0.09, 'square', 0.065); },
    hurt() { this.tone(180, 58, 0.24, 'sawtooth', 0.1); this.noise(0.12, 650, 1.2, 0.07); },
    stepHeavy() { this.tone(88, 34, 0.22, 'triangle', 0.13); this.noise(0.14, 240, 0.7, 0.07); },
    glassBreak() {
      this.noise(0.32, 3400, 2.2, 0.13);
      this.tone(1800, 420, 0.28, 'sawtooth', 0.08);
      setTimeout(() => this.noise(0.18, 4200, 3.0, 0.09), 70);
    },
    stitchFail() { this.tone(920, 180, 0.14, 'sawtooth', 0.06); },
    wipe() { this.noise(0.12, 1600, 1.4, 0.04); },
    acousticBoom() { this.tone(92, 38, 0.7, 'sine', 0.11); this.tone(184, 76, 0.55, 'triangle', 0.05); },
    bossGong() { this.tone(126, 62, 0.9, 'sawtooth', 0.1); this.tone(252, 126, 0.8, 'triangle', 0.07); },
    pickup() { this.tone(520, 780, 0.14, 'sine', 0.07); setTimeout(() => this.tone(780, 1040, 0.18, 'triangle', 0.06), 70); },
    toggle() {
      this.enabled = !this.enabled;
      if (this.ambientGain && this.ctx) this.ambientGain.gain.setTargetAtTime(this.enabled ? 0.032 : 0, this.ctx.currentTime, 0.15);
      return this.enabled;
    }
  };

  // ---------- Static Lore, Crests & Charms ----------
  const ENV_INFO = {
    calm:  { label: 'غبار كثيف متزن', desc: 'الكثافة مستقرة والخيوط متوازنة.' },
    water: { label: 'الماء والرذاذ', desc: 'الماء يُثقِل الخيوط ويرشّ العدستين برذاذ يُمسَح بالمنديل.' },
    heat:  { label: 'الحرارة الشديدة', desc: 'الحرارة تشدّ الأوتار وتوهّجها برتقاليًا مع زيادة ارتداد الشدّ.' },
    cold:  { label: 'البرد الشديد', desc: 'الصقيع يجعل الخيوط بلورية هشة وأسرع تقصّفًا، ويغبّش العدسة.' },
    sound: { label: 'الصوت الشديد', desc: 'موجات الرنين تهزّ كل خيط مرسوم وتختبر ثبات القناع والنظارة.' }
  };

  const BASE_CRESTS = [
    { id: 'loom_base', name: 'كريست النّول العتيق', style: 'متوازن', lightMul: 1.0, heavyMul: 1.0, threadMul: 1.0, desc: 'نسج البداية المستقر — يتيح الطفرة المزدوجة بسلاسة.' },
    { id: 'anvil_heavy', name: 'كريست السندان الثقيل', style: 'فصيل الثِّقَل', lightMul: 0.85, heavyMul: 1.38, threadMul: 0.95, desc: 'ضربات ثقيلة قاصمة مستمدة من أصل الكريست.' },
    { id: 'spindle_light', name: 'كريست المغزل الخفيف', style: 'فصيل النَّغَم', lightMul: 1.35, heavyMul: 0.9, threadMul: 1.15, desc: 'سرعة عالية في الخفيف ومرونة في التأرجح.' }
  ];

  const CHARMS = [
    { id: 'heavy_knot', name: 'عقدة الثِّقَل', cost: 1, desc: '+25% ضرر الضربة الثقيلة وكسر ثبات الخصم.' },
    { id: 'echo_strand', name: 'وتر الصدى', cost: 1, desc: 'يقلل ارتداد الصوت الشديد ويطيل مدى رؤية العدسة.' },
    { id: 'thermal_weave', name: 'نسيج الدفء', cost: 1, desc: 'يقاوم هشاشة البرد ويجعل الخيوط أكثر ليونة في الحرارة.' },
    { id: 'silent_glass', name: 'عدسة الصمت', cost: 1, desc: 'يقلل تراكم الغبار والرذاذ على النظارة.' },
    { id: 'anchor_coil', name: 'ملف المرساة', cost: 1, desc: 'يزيد قوة التأرجح بالبندول واندفاع الخيط.' },
    { id: 'dual_stitch', name: 'غرزة الطفرة', cost: 2, desc: 'يرفع ضرر سلسلة الخفيف ← الثقيل إلى +55%.' }
  ];

  // ---------- Zones Definition ----------
  function makeZones() {
    return {
      opening_relay: {
        id: 'opening_relay',
        name: 'مِرسَى النَّيْزَك',
        width: 1580,
        env: 'calm',
        bgTop: '#1d1712',
        bgBot: '#0f0c09',
        exits: { right: { to: 'courtyard_knots', spawnX: 90, spawnY: 460 } },
        platforms: [
          { x: 0, y: 520, w: 1580, h: 120, mat: 'stone' },
          { x: 340, y: 420, w: 180, h: 24, mat: 'stone' },
          { x: 640, y: 340, w: 220, h: 24, mat: 'brass' },
          { x: 960, y: 410, w: 190, h: 24, mat: 'stone' },
          { x: 0, y: 0, w: 34, h: 620, mat: 'wall' }
        ],
        anchors: [
          { x: 580, y: 210 },
          { x: 890, y: 190 },
          { x: 1220, y: 230 }
        ],
        waterZones: [],
        interactables: [
          {
            id: 'first_trace',
            type: 'relic',
            x: 520, y: 486,
            label: 'التقاط أثر الخيط الأول',
            oneShot: true,
            flag: 'gotFirstTrace',
            msg: 'التقطتَ أثر الخيط الأول من مكان تلاشي الشخصية المجهولة — بدأت مهمة «نداء الخيط الأول»!'
          },
          {
            id: 'tablet_ten',
            type: 'tablet',
            x: 750, y: 306,
            label: 'لوح قاعدة العشر سنوات',
            title: 'قانون الوعي والعمر',
            text: 'لا تظهر القيود ولا الأوتار قبل سنِّ العاشرة. لا تكفي الطفولة ولا يكفي الجسد وحده؛ بل يتقاطع نضج العمر مع وعيٍ زائد حتى ينبثق الخيط من صاحبه.'
          },
          {
            id: 'witness_npc',
            type: 'npc',
            x: 1055, y: 376,
            faction: 'light',
            label: 'تحدّث مع النسّاج الشاهد',
            title: 'شاهد بشارة فصيل النَّغَم',
            text: '«الأقنعة المكتملة هي الأصل منذ ذلك الانهيار... أما أنت فتلك النظارة المندمجة في قناعك تكشف ما نخفيه. اتجه يمينًا نحو ساحة الغرز؛ هناك عقدٌ تنتظر من يقطعها.»'
          }
        ],
        enemies: [
          { id: 'loom_dummy', kind: 'knot_node', x: 1320, y: 470, hp: 40, maxHp: 40, faction: 'heavy', isTraining: true }
        ]
      },

      courtyard_knots: {
        id: 'courtyard_knots',
        name: 'سَاحَةُ الغُرَز',
        width: 1960,
        env: 'water',
        bgTop: '#131d21',
        bgBot: '#0d1214',
        exits: {
          left: { to: 'opening_relay', spawnX: 1470, spawnY: 460 },
          right: { to: 'echo_shaft', spawnX: 90, spawnY: 460 }
        },
        platforms: [
          { x: 0, y: 520, w: 1960, h: 120, mat: 'stone' },
          { x: 260, y: 420, w: 200, h: 24, mat: 'stone' },
          { x: 560, y: 350, w: 180, h: 24, mat: 'brass' },
          { x: 840, y: 410, w: 220, h: 24, mat: 'stone' },
          { x: 1180, y: 340, w: 190, h: 24, mat: 'brass' },
          { x: 1480, y: 415, w: 220, h: 24, mat: 'stone' }
        ],
        anchors: [
          { x: 470, y: 210 },
          { x: 760, y: 185 },
          { x: 1090, y: 195 },
          { x: 1410, y: 190 },
          { x: 1710, y: 210 }
        ],
        waterZones: [
          { x: 180, y: 500, w: 620, h: 30 },
          { x: 1040, y: 500, w: 640, h: 30 }
        ],
        interactables: [
          {
            id: 'contract_board',
            type: 'tablet',
            x: 205, y: 486,
            label: 'لوح عقد «عُقد الساحة»',
            title: 'عقد فصلي واضح (أسلوب HK2)',
            text: 'مطلوب: فكّ وقطع ثلاث عُقدٍ حارسة في ساحة الغرز (0/3). استخدم رؤية النظارة لكشف نقاط الضعف، واجمع بين الضربة الخفيفة والثقيلة بطفرتك المزدوجة.'
          },
          {
            id: 'hidden_clue_courtyard',
            type: 'hidden',
            x: 650, y: 316,
            label: 'خيط خفي — أثر النظارة الصامتة',
            oneShot: true,
            flag: 'foundSilentClue',
            msg: 'كشفت نظارتك خيطًا صامتًا يتجه نحو بهو الرنين وممر الصقيع: «تلميح النظارة الصامتة»!'
          }
        ],
        enemies: [
          { id: 'arena_knot_1', kind: 'heavy_sentry', x: 640, y: 476, hp: 70, maxHp: 70, faction: 'heavy', isArenaKnot: true, dir: -1, patrolMin: 460, patrolMax: 790 },
          { id: 'arena_knot_2', kind: 'light_weaver', x: 1120, y: 476, hp: 52, maxHp: 52, faction: 'light', isArenaKnot: true, dir: 1, patrolMin: 980, patrolMax: 1320 },
          { id: 'arena_knot_3', kind: 'heavy_sentry', x: 1580, y: 371, hp: 78, maxHp: 78, faction: 'heavy', isArenaKnot: true, dir: -1, patrolMin: 1490, patrolMax: 1690 }
        ]
      },

      echo_shaft: {
        id: 'echo_shaft',
        name: 'بَهوُ الرَّنِين',
        width: 1840,
        env: 'sound',
        bgTop: '#1a151c',
        bgBot: '#0d0a0e',
        exits: {
          left: { to: 'courtyard_knots', spawnX: 1850, spawnY: 460 },
          right: { to: 'unfinished_workshop', spawnX: 90, spawnY: 460 },
          up: { to: 'frost_gallery', spawnX: 140, spawnY: 460 }
        },
        platforms: [
          { x: 0, y: 520, w: 1840, h: 120, mat: 'stone' },
          { x: 240, y: 430, w: 180, h: 24, mat: 'stone' },
          { x: 520, y: 350, w: 180, h: 24, mat: 'brass' },
          { x: 780, y: 265, w: 240, h: 24, mat: 'stone' },
          { x: 1140, y: 355, w: 200, h: 24, mat: 'brass' },
          { x: 1440, y: 430, w: 220, h: 24, mat: 'stone' }
        ],
        anchors: [
          { x: 430, y: 200 },
          { x: 710, y: 150 },
          { x: 1090, y: 170 },
          { x: 1410, y: 210 }
        ],
        waterZones: [],
        interactables: [
          {
            id: 'portal_frost',
            type: 'portal',
            x: 900, y: 230,
            to: 'frost_gallery',
            spawnX: 130, spawnY: 460,
            label: 'صعود إلى مَمَرِّ الصَّقِيع'
          },
          {
            id: 'silent_glasses_shrine',
            type: 'relic',
            x: 1550, y: 396,
            label: 'فحص «النظارة الصامته»',
            oneShot: true,
            flag: 'gotSilentGlasses',
            msg: 'اكتملت مهمة الاستكشاف «النظاره الصامته»! حصلتَ على شظية عدسة صافية + عقدة عدسة الصمت.'
          }
        ],
        enemies: [
          { id: 'echo_sentry_1', kind: 'heavy_sentry', x: 1230, y: 311, hp: 74, maxHp: 74, faction: 'heavy', dir: -1, patrolMin: 1145, patrolMax: 1330 },
          { id: 'echo_weaver_1', kind: 'light_weaver', x: 1320, y: 476, hp: 54, maxHp: 54, faction: 'light', dir: 1, patrolMin: 1080, patrolMax: 1560 }
        ]
      },

      frost_gallery: {
        id: 'frost_gallery',
        name: 'مَمَرُّ الصَّقِيع',
        width: 1560,
        env: 'cold',
        bgTop: '#121d24',
        bgBot: '#091016',
        exits: {
          left: { to: 'echo_shaft', spawnX: 900, spawnY: 210 },
          right: { to: 'unfinished_workshop', spawnX: 280, spawnY: 320 }
        },
        platforms: [
          { x: 0, y: 520, w: 1560, h: 120, mat: 'frost' },
          { x: 260, y: 415, w: 210, h: 24, mat: 'frost' },
          { x: 590, y: 340, w: 220, h: 24, mat: 'frost' },
          { x: 930, y: 400, w: 210, h: 24, mat: 'brass' },
          { x: 1230, y: 330, w: 210, h: 24, mat: 'frost' }
        ],
        anchors: [
          { x: 490, y: 200 },
          { x: 840, y: 185 },
          { x: 1160, y: 185 }
        ],
        waterZones: [],
        interactables: [
          {
            id: 'frost_rivet',
            type: 'relic',
            x: 700, y: 306,
            label: 'مسمار التوتر البلوري',
            oneShot: true,
            flag: 'gotTensionRivet',
            msg: 'حصلتَ على مسمار التوتر! مع شظية العدسة يمكنك إصلاح نظارتك في المنسج غير المكتمل.'
          },
          {
            id: 'frost_shard',
            type: 'relic',
            x: 1330, y: 296,
            label: 'شظية عدسة صافية',
            oneShot: true,
            flag: 'gotRepairShard',
            msg: 'حصلتَ على شظية عدسة صافية من قلب الصقيع!'
          }
        ],
        enemies: [
          { id: 'frost_weaver', kind: 'light_weaver', x: 1030, y: 356, hp: 56, maxHp: 56, faction: 'light', dir: -1, patrolMin: 940, patrolMax: 1125 }
        ]
      },

      unfinished_workshop: {
        id: 'unfinished_workshop',
        name: 'المَنسَج غَير المُكتَمَل',
        width: 1780,
        env: 'heat',
        bgTop: '#261710',
        bgBot: '#120a07',
        exits: {
          left: { to: 'echo_shaft', spawnX: 1730, spawnY: 460 },
          right: { to: 'boss_hall', spawnX: 100, spawnY: 460 }
        },
        platforms: [
          { x: 0, y: 520, w: 1780, h: 120, mat: 'scaffold' },
          { x: 220, y: 380, w: 260, h: 22, mat: 'scaffold' },
          { x: 600, y: 420, w: 240, h: 22, mat: 'brass' },
          { x: 960, y: 375, w: 280, h: 22, mat: 'scaffold' },
          { x: 1360, y: 430, w: 240, h: 22, mat: 'brass' }
        ],
        anchors: [
          { x: 520, y: 205 },
          { x: 890, y: 185 },
          { x: 1290, y: 200 }
        ],
        waterZones: [],
        interactables: [
          {
            id: 'custom_crest_forge',
            type: 'forge',
            x: 720, y: 386,
            label: 'صياغة كريست مخصص (مكان لم يكتمل بعد)'
          },
          {
            id: 'lens_repair_bench',
            type: 'repair',
            x: 1100, y: 341,
            label: 'منضدة ترميم النظارة المكسورة'
          },
          {
            id: 'workshop_note',
            type: 'tablet',
            x: 340, y: 346,
            label: 'سجلّ الورشة غير المكتملة',
            title: 'ليس معبدًا ولا فضاءً ذهنيًا',
            text: 'هذا المكان سقالاتٌ وحجارة لم تكتمل بعد. هنا فقط يُصاغ كريست لم يوجد من قبل في اللعبة، وهنا تُلحَم العدسة الأولى والثانية بعد الكمين.'
          }
        ],
        enemies: [
          { id: 'heat_sentry', kind: 'heavy_sentry', x: 1470, y: 386, hp: 82, maxHp: 82, faction: 'heavy', dir: -1, patrolMin: 1365, patrolMax: 1590 }
        ]
      },

      boss_hall: {
        id: 'boss_hall',
        name: 'قَاعَةُ النَّوْل الأُولَى',
        width: 1440,
        env: 'sound',
        bgTop: '#211612',
        bgBot: '#0f0a08',
        exits: {
          left: { to: 'unfinished_workshop', spawnX: 1680, spawnY: 460 }
        },
        platforms: [
          { x: 0, y: 520, w: 1440, h: 120, mat: 'stone' },
          { x: 240, y: 390, w: 190, h: 22, mat: 'brass' },
          { x: 1010, y: 390, w: 190, h: 22, mat: 'brass' },
          { x: 1406, y: 0, w: 34, h: 620, mat: 'wall' }
        ],
        anchors: [
          { x: 460, y: 195 },
          { x: 720, y: 170 },
          { x: 980, y: 195 }
        ],
        waterZones: [],
        interactables: [],
        enemies: []
      }
    };
  }

  // ---------- Game State ----------
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  let viewW = 1280;
  let viewH = 720;

  const state = {
    mode: 'title', // title | cutscene | ambush | playing | bag | victory
    zoneId: 'opening_relay',
    zones: makeZones(),
    camX: 0,
    camY: 0,
    shake: 0,
    hitstop: 0,
    time: 0,
    envPulseTimer: 0,
    soundWaveX: -500,
    soundWaveAlpha: 0,
    lensActive: false,
    lensPulse: 0,
    lensDust: 0.36, // surface dust/spray (wipeable!)
    lensCracked: false, // shattered after ambush (NOT wipeable!)
    lensRepaired: false,
    stitchAttemptTimer: 0,
    ambushStep: 0,
    ambushTriggeredCount: 0,
    shards: 0,
    arenaKnotsBroken: 0,
    equippedCrest: 'loom_base',
    customCrest: null,
    equippedCharms: ['heavy_knot'],
    flags: {
      gotFirstTrace: false,
      foundSilentClue: false,
      gotSilentGlasses: false,
      gotTensionRivet: false,
      gotRepairShard: false,
      ambushDone: false,
      bossDefeated: false,
      forgedCustomCrest: false
    },
    particles: [],
    floatingTexts: [],
    slashArcs: [],
    threadBeams: [],
    driftingMasks: [],
    narrationQueue: [],
    cutsceneTime: 0,
    ambushTime: 0,
    bagTab: 'quests',
    hero: {
      x: 240, y: 460, w: 30, h: 54,
      vx: 0, vy: 0,
      dir: 1,
      grounded: false,
      wallDir: 0,
      coyote: 0,
      jumpBuf: 0,
      hp: 6,
      maxHp: 6,
      invuln: 0,
      lightCd: 0,
      heavyCd: 0,
      lightMaxCd: 0.28,
      heavyMaxCd: 0.62,
      lastAttackType: null,
      lastAttackTime: -10,
      attackAnim: 0,
      attackKind: null,
      dashTimer: 0,
      dashCd: 0,
      pendulum: null, // { ax, ay, len, angle, angVel }
      inWater: false,
      cloakWave: 0,
      recoilTimer: 0
    },
    boss: null
  };

  function resetBoss() {
    state.boss = {
      active: false,
      defeated: state.flags.bossDefeated,
      x: 920, y: 416, w: 78, h: 104,
      vx: 0, vy: 0,
      hp: 420, maxHp: 420,
      phase: 1, // 1: الرسوّ, 2: سحب الأوتار, 3: انفكاك الغرز
      state: 'idle',
      timer: 1.5,
      dir: -1,
      shockwaves: [],
      chords: [],
      weakKnots: [
        { ox: -28, oy: -60, exposed: false },
        { ox: 26, oy: -38, exposed: false },
        { ox: 0, oy: -88, exposed: false }
      ],
      flash: 0
    };
  }
  resetBoss();

  // ---------- Helpers ----------
  function getCrest() {
    if (state.customCrest && state.equippedCrest === state.customCrest.id) return state.customCrest;
    return BASE_CRESTS.find((c) => c.id === state.equippedCrest) || BASE_CRESTS[0];
  }
  function hasCharm(id) { return state.equippedCharms.includes(id); }

  function saveGame() {
    try {
      const payload = {
        zoneId: state.zoneId,
        heroX: Math.round(state.hero.x),
        heroY: Math.round(state.hero.y),
        hp: state.hero.hp,
        shards: state.shards,
        arenaKnotsBroken: state.arenaKnotsBroken,
        lensDust: state.lensDust,
        lensCracked: state.lensCracked,
        lensRepaired: state.lensRepaired,
        ambushTriggeredCount: state.ambushTriggeredCount,
        equippedCrest: state.equippedCrest,
        customCrest: state.customCrest,
        equippedCharms: state.equippedCharms,
        flags: state.flags
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
    } catch (_) {}
  }

  function loadGame() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const d = JSON.parse(raw);
      state.zones = makeZones();
      state.zoneId = d.zoneId && state.zones[d.zoneId] ? d.zoneId : 'opening_relay';
      state.hero.x = typeof d.heroX === 'number' ? d.heroX : 240;
      state.hero.y = typeof d.heroY === 'number' ? d.heroY : 450;
      state.hero.hp = Math.max(1, Math.min(state.hero.maxHp, d.hp || 6));
      state.shards = d.shards || 0;
      state.arenaKnotsBroken = d.arenaKnotsBroken || 0;
      state.lensDust = typeof d.lensDust === 'number' ? d.lensDust : 0.36;
      state.lensCracked = !!d.lensCracked;
      state.lensRepaired = !!d.lensRepaired;
      state.ambushTriggeredCount = d.ambushTriggeredCount || 0;
      state.equippedCrest = d.equippedCrest || 'loom_base';
      state.customCrest = d.customCrest || null;
      state.equippedCharms = Array.isArray(d.equippedCharms) ? d.equippedCharms : ['heavy_knot'];
      state.flags = Object.assign(state.flags, d.flags || {});
      // Remove already-defeated arena knots cleanly
      if (state.arenaKnotsBroken > 0) {
        const list = state.zones.courtyard_knots.enemies;
        for (let i = 0; i < Math.min(state.arenaKnotsBroken, list.length); i++) list[i].hp = 0;
      }
      resetBoss();
      return true;
    } catch (_) {
      return false;
    }
  }

  function toast(msg) {
    const stack = document.getElementById('toast-stack');
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    stack.appendChild(el);
    setTimeout(() => {
      el.style.transition = 'opacity 0.25s ease';
      el.style.opacity = '0';
      setTimeout(() => el.remove(), 260);
    }, 3200);
  }

  function spawnParticles(x, y, count, color, speed = 170, grav = 380, size = 3) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = speed * (0.3 + Math.random() * 0.9);
      state.particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 40,
        life: 0.35 + Math.random() * 0.45,
        maxLife: 0.8,
        color,
        size: size * (0.6 + Math.random() * 0.9),
        grav
      });
    }
  }

  function addFloatText(x, y, text, color = '#f1c56d') {
    state.floatingTexts.push({ x, y, text, color, life: 1.0, vy: -46 });
  }

  // ---------- Dynamic Mask + Integrated Glasses SVG (HUD & Bag) ----------
  function buildMaskSVG(sizeMode = 'mini') {
    const dustOp = Math.min(0.88, state.lensDust * 0.95);
    const cracked = state.lensCracked && !state.lensRepaired;
    const repaired = state.lensRepaired;
    const lensGlow = state.lensActive ? '#8fe4ef' : '#e6a94b';
    const lensCore = state.lensActive ? '#dcffff' : '#ffebb0';
    const wStroke = sizeMode === 'large' ? 3.8 : 4.2;

    return `
      <defs>
        <radialGradient id="pm-${sizeMode}" cx="45%" cy="32%" r="68%">
          <stop offset="0%" stop-color="#f7efe0"/>
          <stop offset="72%" stop-color="#cfc0a4"/>
          <stop offset="100%" stop-color="#7c6c52"/>
        </radialGradient>
        <radialGradient id="lg-${sizeMode}" cx="42%" cy="36%" r="68%">
          <stop offset="0%" stop-color="${lensCore}"/>
          <stop offset="66%" stop-color="${lensGlow}"/>
          <stop offset="100%" stop-color="#5a3f1a"/>
        </radialGradient>
        <clipPath id="cl1-${sizeMode}"><circle cx="40" cy="50" r="14"/></clipPath>
        <clipPath id="cl2-${sizeMode}"><circle cx="76" cy="50" r="14"/></clipPath>
      </defs>
      <!-- Body-threads emerging beneath mask -->
      <path d="M22 68 C8 58, 12 36, 26 30 M94 68 C108 58, 104 36, 90 30 M26 88 C36 105, 80 105, 90 88"
        fill="none" stroke="${cracked ? '#d86c3b' : '#d89b44'}" stroke-width="2.4" stroke-linecap="round"/>
      <!-- Complete smooth porcelain mask -->
      <path d="M58 10 C35 10, 24 29, 26 57 C28 84, 43 102, 58 104 C73 102, 88 84, 90 57 C92 29, 81 10, 58 10 Z"
        fill="url(#pm-${sizeMode})" stroke="#544734" stroke-width="2.2"/>
      <!-- Subtle sculptural ridge -->
      <path d="M58 56 Q58 70 58 76" stroke="rgba(120,98,70,0.28)" stroke-width="2" fill="none"/>
      <!-- Integrated Glasses: outer temples, bridge, nose pads, rims, dual lenses -->
      <path d="M25 47 L27 51 M91 47 L89 51" stroke="#2d2318" stroke-width="3.6" stroke-linecap="round"/>
      <circle cx="40" cy="50" r="14" fill="url(#lg-${sizeMode})" stroke="#2f2419" stroke-width="${wStroke}"/>
      <circle cx="76" cy="50" r="14" fill="url(#lg-${sizeMode})" stroke="#2f2419" stroke-width="${wStroke}"/>
      <path d="M54 49 Q58 44 62 49" fill="none" stroke="#2f2419" stroke-width="${wStroke}"/>
      <path d="M52 55 L54 60 M64 55 L62 60" stroke="#2f2419" stroke-width="2.2" stroke-linecap="round"/>
      <!-- Lens dust / spray / frost overlay (wipeable!) -->
      <g opacity="${dustOp.toFixed(2)}">
        <circle cx="40" cy="50" r="13.5" fill="#9a8d78" clip-path="url(#cl1-${sizeMode})"/>
        <circle cx="76" cy="50" r="13.5" fill="#9a8d78" clip-path="url(#cl2-${sizeMode})"/>
      </g>
      <!-- Cracks after ambush: Lens 1 shattered, Lens 2 large missing chunk -->
      ${cracked ? `
        <g stroke="#1b1410" stroke-width="2" fill="none" clip-path="url(#cl1-${sizeMode})">
          <path d="M26 42 L54 58 M42 35 L36 65 M48 39 L31 61 M33 48 L47 45"/>
          <path d="M35 38 L45 55 L53 46" stroke="#f6c770" stroke-width="1.3" stroke-dasharray="3 2"/>
        </g>
        <!-- Missing dark chunk on Lens 2 -->
        <path d="M77 35 L91 41 L88 58 L79 52 L82 44 Z" fill="#17120e" stroke="#2f2419" stroke-width="1.4"/>
        <!-- Failed golden stitching threads sparking -->
        <path d="M26 50 L36 47 M46 53 L53 50 M72 46 L81 48" stroke="#f5a242" stroke-width="1.4" stroke-dasharray="2 2"/>
      ` : ''}
      ${repaired ? `
        <!-- Subtle golden seam showing successful workshop repair -->
        <path d="M28 48 L52 52" stroke="#f5d98e" stroke-width="1.2" opacity="0.7"/>
        <circle cx="82" cy="44" r="2.2" fill="#f5d98e" opacity="0.8"/>
      ` : ''}
    `;
  }

  function updateHUD() {
    const mini = document.getElementById('hud-mask-svg');
    mini.setAttribute('viewBox', '0 0 116 116');
    mini.innerHTML = buildMaskSVG('mini');

    const hpWrap = document.getElementById('hp-knots');
    hpWrap.innerHTML = '';
    for (let i = 0; i < state.hero.maxHp; i++) {
      const k = document.createElement('span');
      k.className = 'hp-knot' + (i >= state.hero.hp ? ' empty' : '');
      hpWrap.appendChild(k);
    }

    const lPct = Math.max(0, Math.min(100, (1 - state.hero.lightCd / state.hero.lightMaxCd) * 100));
    const hPct = Math.max(0, Math.min(100, (1 - state.hero.heavyCd / state.hero.heavyMaxCd) * 100));
    document.getElementById('meter-light').style.width = `${lPct}%`;
    document.getElementById('meter-heavy').style.width = `${hPct}%`;

    const z = state.zones[state.zoneId];
    document.getElementById('zone-badge').textContent = z.name;
    document.getElementById('env-chip').textContent = ENV_INFO[z.env].label + (state.lensCracked && !state.lensRepaired ? ' • نظارة مختلة' : '');
    document.getElementById('btn-lens').classList.toggle('active', state.lensActive);
    document.getElementById('bag-shard-pill').textContent = `شظايا: ${state.shards}`;

    const bossWrap = document.getElementById('boss-bar-wrap');
    if (state.zoneId === 'boss_hall' && state.boss && state.boss.active && !state.boss.defeated) {
      bossWrap.classList.add('visible');
      const phaseNames = { 1: 'المرحلة ١: الرسوّ', 2: 'المرحلة ٢: سحب الأوتار', 3: 'المرحلة ٣: انفكاك الغرز' };
      document.getElementById('boss-phase').textContent = phaseNames[state.boss.phase];
      document.getElementById('boss-fill').style.width = `${Math.max(0, (state.boss.hp / state.boss.maxHp) * 100)}%`;
    } else {
      bossWrap.classList.remove('visible');
    }
  }

  // ---------- Narration & Cutscenes ----------
  function showNarration(lines, onDone) {
    state.narrationQueue = lines.slice();
    state.onNarrationDone = onDone || null;
    advanceNarration();
  }

  function advanceNarration() {
    const bar = document.getElementById('narrative-bar');
    if (!state.narrationQueue.length) {
      bar.classList.remove('visible');
      const cb = state.onNarrationDone;
      state.onNarrationDone = null;
      if (cb) cb();
      return;
    }
    const line = state.narrationQueue.shift();
    document.getElementById('narrative-speaker').textContent = line.speaker || '';
    document.getElementById('narrative-text').textContent = line.text || '';
    bar.classList.add('visible');
  }

  function startOpeningCutscene() {
    Sound.unlock();
    document.getElementById('title-screen').classList.add('hidden');
    state.mode = 'cutscene';
    state.cutsceneTime = 0;
    state.driftingMasks = [];
    state.zoneId = 'opening_relay';
    Sound.setBiome('calm');
    showNarration([
      { speaker: 'مشهد البداية — الانتقال (Relay Opening)', text: 'في قلب الكثافة والامتلاء... ينشقُّ نيزكُ النسيج الأول. لا يظهر وجه الشخصية الجانبية أبدًا — فقط يداها وجسدها الملتفُّ بعباءتها.' },
      { speaker: 'انتقال الخيوط', text: 'تندفع الأوتار الذهبية من النيزك المتصدّع لتصبّ في اليدين والجسد... ثم تنهار الشخصية وتختفي، وتنتشر الأقنعة والخيوط في أرجاء العالم.' },
      { speaker: 'قاعدة العشر سنوات', text: 'بعد ذلك بزمن، يظهر البطل في عالمٍ متأثر بالحادثة. الخيوط لا تظهر قبل سنّ العاشرة، ولا تنبثق إلا حين يتقاطع نضج السنّ مع وعيٍ زائد.' }
    ], () => {
      state.mode = 'playing';
      state.hero.x = 240;
      state.hero.y = 460;
      toast('التقط «أثر الخيط الأول» أمامك — أو اضغط F للتفاعل.');
      saveGame();
    });
  }

  function triggerRandomAmbush() {
    if (state.flags.ambushDone || state.mode !== 'playing') return;
    state.flags.ambushDone = true;
    state.ambushTriggeredCount++;
    state.mode = 'ambush';
    state.ambushTime = 0;
    Sound.stepHeavy();
    setTimeout(() => Sound.stepHeavy(), 520);
    setTimeout(() => Sound.glassBreak(), 1150);
    setTimeout(() => Sound.stitchFail(), 1650);
    setTimeout(() => Sound.stitchFail(), 1950);

    showNarration([
      { speaker: 'كمين عشوائي — النصف الأول', text: 'خطواتٌ ثقيلة تتردّد في العتمة... لا وقت لرؤية الوجه أو القناع! فقط لمحةٌ لشارة فصيل الضربات التقيلة على الرداء.' },
      { speaker: 'خلل القناع والنظارة!', text: 'ضربةٌ ساحقة تهرب بعدها الشخصية المجهولة — العدسة الأولى تنكسر بالكامل، والثانية يتكسّر جزء كبير منها! تحاول خيوطك ترقيعها فتفشل!' },
      { speaker: 'فصل الإصلاح', text: 'المنديل يمسح الغبار فقط ولا يعالج الكسور الكبيرة. اجمع مسمار التوتر وشظية العدسة ثم اصلح النظارة في «المَنسَج غَير المُكتَمَل».' }
    ], () => {
      state.lensCracked = true;
      state.lensRepaired = false;
      state.lensDust = Math.min(1, state.lensDust + 0.35);
      state.hero.hp = Math.max(2, state.hero.hp - 1);
      state.hero.recoilTimer = 1.6;
      state.shake = 18;
      state.mode = 'playing';
      toast('النظارة مختلة! الكسور لا تُمسَح بالمنديل — توجّه إلى المَنسَج غَير المُكتَمَل للإصلاح.');
      saveGame();
      updateHUD();
    });
  }

  // ---------- Zone Switching ----------
  function enterZone(toId, spawnX, spawnY) {
    if (!state.zones[toId]) return;
    state.zoneId = toId;
    state.hero.x = spawnX;
    state.hero.y = spawnY;
    state.hero.vx = 0;
    state.hero.vy = 0;
    state.hero.pendulum = null;
    state.slashArcs = [];
    state.threadBeams = [];
    const env = state.zones[toId].env;
    Sound.setBiome(env);

    if (env === 'water') state.lensDust = Math.min(1, state.lensDust + (hasCharm('silent_glass') ? 0.08 : 0.16));
    if (env === 'cold' || env === 'heat') state.lensDust = Math.min(1, state.lensDust + (hasCharm('silent_glass') ? 0.06 : 0.12));

    if (toId === 'boss_hall' && state.boss && !state.boss.defeated) {
      state.boss.active = true;
      Sound.bossGong();
      toast('النّسّاج المُثقَل — المرحلة ١: الرسوّ!');
    }

    // Natural ambush trigger inside Resonance Shaft on first visit (or 2nd zone cross)
    if (toId === 'echo_shaft' && !state.flags.ambushDone) {
      setTimeout(() => {
        if (state.zoneId === 'echo_shaft' && !state.flags.ambushDone && state.mode === 'playing') {
          triggerRandomAmbush();
        }
      }, 1900);
    }

    saveGame();
    updateHUD();
  }

  // ---------- Input ----------
  const keys = {};
  const touchKeys = { left: false, right: false, down: false };

  function handleKeyDown(e) {
    Sound.unlock();
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'tab'].includes(k)) e.preventDefault();
    keys[k] = true;

    if (state.mode === 'bag' && (k === 'escape' || k === 'tab' || k === 'b')) {
      closeBag();
      return;
    }
    if (state.mode === 'cutscene' || state.mode === 'ambush') {
      if (k === 'enter' || k === ' ') advanceNarration();
      return;
    }
    if (state.mode !== 'playing') return;

    if (k === ' ' || k === 'w' || k === 'arrowup') state.hero.jumpBuf = 0.15;
    if (k === 'j' || k === 'z') performLightAttack();
    if (k === 'k' || k === 'x') performHeavyAttack();
    if (k === 'l' || k === 'c' || k === 'shift') performThreadAction();
    if (k === 'e' || k === 'q') toggleLensSight();
    if (k === 'f' || k === 'enter') tryInteract();
    if (k === 'tab' || k === 'b') openBag('quests');
  }

  function handleKeyUp(e) {
    const k = e.key.toLowerCase();
    keys[k] = false;
    if (k === 'l' || k === 'c' || k === 'shift') {
      if (state.hero.pendulum) releasePendulum();
    }
  }

  window.addEventListener('keydown', handleKeyDown);
  window.addEventListener('keyup', handleKeyUp);

  // ---------- Combat & Thread Mechanics ----------
  function getAttackRect(range, height, downPogo = false) {
    const h = state.hero;
    if (downPogo) {
      return { x: h.x - 10, y: h.y + h.h - 4, w: h.w + 20, h: 48 };
    }
    return {
      x: h.dir > 0 ? h.x + h.w - 4 : h.x - range + 4,
      y: h.y - 6,
      w: range,
      h: height
    };
  }

  function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function applyDamageToTargets(rect, baseDmg, kind, downPogo) {
    const z = state.zones[state.zoneId];
    const h = state.hero;
    let connected = false;

    // Rare Mutation combo bonus: Light <-> Heavy within 0.95s!
    const isMutationChain = h.lastAttackType && h.lastAttackType !== kind && (state.time - h.lastAttackTime) < 0.95;
    const mutationMul = isMutationChain ? (hasCharm('dual_stitch') ? 1.55 : 1.32) : 1.0;

    // Environmental effects on body-threads
    const envMul = z.env === 'heat' ? 1.14 : z.env === 'cold' ? 0.92 : 1.0;
    const crest = getCrest();
    const crestMul = kind === 'light' ? crest.lightMul : crest.heavyMul * (hasCharm('heavy_knot') ? 1.25 : 1.0);
    const crackedPenalty = state.lensCracked && !state.lensRepaired ? 0.88 : 1.0;
    const finalDmg = Math.max(4, Math.round(baseDmg * crestMul * mutationMul * envMul * crackedPenalty));

    // Normal enemies
    for (const en of z.enemies) {
      if (en.hp <= 0) continue;
      const eb = { x: en.x - 20, y: en.y - 26, w: 40, h: 52 };
      if (rectsOverlap(rect, eb)) {
        en.hp -= finalDmg;
        en.hurtFlash = 0.16;
        en.vx = (en.vx || 0) + (kind === 'heavy' ? h.dir * 260 : h.dir * 110);
        connected = true;
        spawnParticles(en.x, en.y, kind === 'heavy' ? 14 : 8, isMutationChain ? '#ffdf88' : '#e6a84c', kind === 'heavy' ? 240 : 160);
        addFloatText(en.x, en.y - 34, isMutationChain ? `${finalDmg}! سلسلة` : `${finalDmg}`, isMutationChain ? '#8ef1ff' : '#f1c56d');

        if (en.hp <= 0) {
          en.hp = 0;
          state.shards += 15;
          spawnParticles(en.x, en.y, 22, '#f1c56d', 280);
          if (en.isArenaKnot) {
            state.arenaKnotsBroken++;
            toast(`عقدة ساحة قُطعت! (${state.arenaKnotsBroken}/3)`);
            if (state.arenaKnotsBroken >= 3) {
              toast('اكتمل عقد «عُقد الساحة»! حصلتَ على +40 شظية.');
              state.shards += 40;
            }
          } else {
            toast(`تم فكّ خصم! (+15 شظية)`);
          }
          saveGame();
        }
      }
    }

    // Boss hits + Lens Sight weak knots
    if (state.zoneId === 'boss_hall' && state.boss && state.boss.active && !state.boss.defeated) {
      const b = state.boss;
      const bb = { x: b.x - b.w / 2, y: b.y - b.h / 2, w: b.w, h: b.h };
      if (rectsOverlap(rect, bb)) {
        const weakMul = state.lensActive ? 1.38 : 1.0;
        const bDmg = Math.round(finalDmg * weakMul);
        b.hp -= bDmg;
        b.flash = 0.14;
        connected = true;
        spawnParticles(b.x, b.y, kind === 'heavy' ? 16 : 9, state.lensActive ? '#8ef1ff' : '#f1c56d', 260);
        addFloatText(b.x, b.y - 68, state.lensActive ? `${bDmg} (عُقدة ضعف!)` : `${bDmg}`, state.lensActive ? '#8ef1ff' : '#f1c56d');
        checkBossPhase();
      }
      // Sever boss chords in phase 2/3
      for (const ch of b.chords) {
        if (ch.cut) continue;
        const cb = { x: Math.min(ch.x1, ch.x2) - 8, y: Math.min(ch.y1, ch.y2) - 8, w: Math.abs(ch.x2 - ch.x1) + 16, h: Math.abs(ch.y2 - ch.y1) + 16 };
        if (rectsOverlap(rect, cb)) {
          ch.cut = true;
          b.hp -= 18;
          connected = true;
          spawnParticles((ch.x1 + ch.x2) / 2, (ch.y1 + ch.y2) / 2, 12, '#f5c76e', 210);
          addFloatText((ch.x1 + ch.x2) / 2, (ch.y1 + ch.y2) / 2 - 14, 'انقطع الوتر!', '#9fe8f5');
          checkBossPhase();
        }
      }
    }

    if (connected) {
      Sound.hit();
      state.hitstop = kind === 'heavy' ? 0.065 : 0.028;
      state.shake = Math.max(state.shake, kind === 'heavy' ? 9 : 3.5);
      if (downPogo) {
        h.vy = -560; // HK1-style pogo bounce!
        h.grounded = false;
      }
      if (isMutationChain) {
        toast('طفرة مزدوجة! ربط الخفيف بالتقيل في نفس السلسلة!');
        h.lastAttackType = null;
      } else {
        h.lastAttackType = kind;
        h.lastAttackTime = state.time;
      }
    } else {
      h.lastAttackType = kind;
      h.lastAttackTime = state.time;
    }
  }

  function performLightAttack() {
    const h = state.hero;
    if (h.lightCd > 0) return;
    h.lightCd = h.lightMaxCd;
    h.attackAnim = 0.16;
    h.attackKind = 'light';
    const downPogo = !h.grounded && (keys['s'] || keys['arrowdown'] || touchKeys.down);
    Sound.lightSlash();
    const r = getAttackRect(66, 62, downPogo);
    state.slashArcs.push({
      x: h.x + h.w / 2, y: h.y + h.h / 2,
      dir: h.dir, radius: downPogo ? 46 : 56,
      kind: 'light', down: downPogo, life: 0.15, maxLife: 0.15
    });
    applyDamageToTargets(r, 16, 'light', downPogo);
  }

  function performHeavyAttack() {
    const h = state.hero;
    if (h.heavyCd > 0) return;
    h.heavyCd = h.heavyMaxCd * (state.zones[state.zoneId].env === 'cold' && !hasCharm('thermal_weave') ? 1.18 : 1.0);
    h.attackAnim = 0.28;
    h.attackKind = 'heavy';
    // Recoil when glasses are cracked or in extreme heat!
    if (state.lensCracked && !state.lensRepaired) {
      h.recoilTimer = 0.45;
      state.shake = Math.max(state.shake, 6);
    } else if (state.zones[state.zoneId].env === 'heat' && !hasCharm('thermal_weave')) {
      h.vx -= h.dir * 120;
    }
    Sound.heavySlam();
    const r = getAttackRect(86, 72, false);
    state.slashArcs.push({
      x: h.x + h.w / 2, y: h.y + h.h / 2,
      dir: h.dir, radius: 74,
      kind: 'heavy', down: false, life: 0.24, maxLife: 0.24
    });
    applyDamageToTargets(r, 34, 'heavy', false);
  }

  function performThreadAction() {
    const h = state.hero;
    const z = state.zones[state.zoneId];
    // 1. Check nearby overhead anchor ring -> Pendulum Swing!
    let bestAnchor = null;
    let bestDist = 260;
    for (const a of z.anchors) {
      const d = Math.hypot(a.x - (h.x + h.w / 2), a.y - (h.y + 12));
      if (d < bestDist && a.y < h.y + 30) {
        bestDist = d;
        bestAnchor = a;
      }
    }
    if (bestAnchor && !h.pendulum) {
      const dx = (h.x + h.w / 2) - bestAnchor.x;
      const dy = (h.y + h.h / 2) - bestAnchor.y;
      const len = Math.max(70, Math.min(230, Math.hypot(dx, dy)));
      h.pendulum = {
        ax: bestAnchor.x,
        ay: bestAnchor.y,
        len,
        angle: Math.atan2(dx, dy),
        angVel: (h.vx / len) * (hasCharm('anchor_coil') ? 1.25 : 1.0)
      };
      h.grounded = false;
      Sound.threadZip();
      state.threadBeams.push({ x1: h.x + h.w / 2, y1: h.y + 16, x2: bestAnchor.x, y2: bestAnchor.y, life: 0.14 });
      return;
    }

    // 2. Otherwise -> Sever & Dash!
    if (h.dashCd > 0) return;
    h.dashTimer = 0.18;
    h.dashCd = 0.42;
    h.invuln = Math.max(h.invuln, 0.2);
    const dashSpeed = 760 * (hasCharm('anchor_coil') ? 1.15 : 1.0);
    h.vx = h.dir * dashSpeed;
    h.vy = 0;
    Sound.threadZip();
    spawnParticles(h.x + h.w / 2, h.y + h.h / 2, 10, '#f1c56d', 180, 0);
    state.threadBeams.push({ x1: h.x + h.w / 2, y1: h.y + 24, x2: h.x + h.w / 2 - h.dir * 110, y2: h.y + 24, life: 0.2 });
  }

  function releasePendulum() {
    const h = state.hero;
    if (!h.pendulum) return;
    const p = h.pendulum;
    const boost = hasCharm('anchor_coil') ? 1.22 : 1.0;
    h.vx = Math.cos(p.angle) * p.angVel * p.len * boost;
    h.vy = Math.min(-340, -Math.sin(p.angle) * p.angVel * p.len - 220);
    h.pendulum = null;
  }

  function toggleLensSight() {
    state.lensActive = !state.lensActive;
    state.lensPulse = 1.0;
    Sound.lensPulse();
    if (state.lensCracked && !state.lensRepaired && state.lensActive) {
      toast('تحذير: العدسة الأولى مكسورة — رؤية العُقد أضيق وفيها تشوّه بصري!');
    }
    updateHUD();
  }

  // ---------- Boss: النّسّاج المُثقَل (3 Phases) ----------
  function checkBossPhase() {
    const b = state.boss;
    if (!b || b.defeated) return;
    if (b.hp <= 0) {
      b.hp = 0;
      b.defeated = true;
      b.active = false;
      state.flags.bossDefeated = true;
      state.shards += 120;
      Sound.bossGong();
      spawnParticles(b.x, b.y, 48, '#f1c56d', 360);
      toast('سقط النّسّاج المُثقَل! التقطتَ نواة الخيط الأول (+120 شظية).');
      saveGame();
      updateHUD();
      setTimeout(() => {
        showNarration([
          { speaker: 'اكتمال مهمة «نداء الخيط الأول»', text: 'تهدأ أوتار قاعة النول الأولى. لقد واجهتَ النّسّاج المُثقَل بمراحله الثلاث (الرسوّ، سحب الأوتار، انفكاك الغرز) دون أن يتغلب عليك الفراغ.' },
          { speaker: 'استمرار الرحلة', text: 'يمكنك الآن متابعة الاستكشاف بحرية: صُغ كريستك المخصص في المنسج غير المكتمل، أو أصلح النظارة، أو أتمّ عقد الساحة والنظارة الصامتة.' }
        ]);
      }, 650);
      return;
    }
    const pct = b.hp / b.maxHp;
    if (b.phase === 1 && pct <= 0.66) {
      b.phase = 2;
      b.state = 'chords';
      b.timer = 0.2;
      Sound.bossGong();
      spawnParticles(b.x, b.y, 26, '#e89d47', 260);
      toast('المرحلة ٢: سحب الأوتار! اقطع الخيوط المشدودة أو تأرجح فوقها.');
    } else if (b.phase === 2 && pct <= 0.34) {
      b.phase = 3;
      b.state = 'unravel';
      b.timer = 0.2;
      Sound.bossGong();
      spawnParticles(b.x, b.y, 32, '#f5c76e', 300);
      toast('المرحلة ٣: انفكاك الغرز! كشف عُقد الضعف بالعدسة يضاعف الضرر!');
    }
  }

  function updateBoss(dt) {
    const b = state.boss;
    const h = state.hero;
    if (!b || !b.active || b.defeated) return;
    b.flash = Math.max(0, b.flash - dt);
    b.timer -= dt;

    // Move & attack by phase
    const dx = (h.x + h.w / 2) - b.x;
    b.dir = dx >= 0 ? 1 : -1;

    if (b.phase === 1) {
      // الرسوّ: Heavy grounded loom slams sending floor shockwaves
      b.y = 468;
      if (b.timer <= 0) {
        b.timer = 2.1;
        b.shockwaves.push({ x: b.x - 20, y: 508, vx: -340, life: 1.8 });
        b.shockwaves.push({ x: b.x + 20, y: 508, vx: 340, life: 1.8 });
        Sound.heavySlam();
        state.shake = Math.max(state.shake, 9);
        spawnParticles(b.x, 514, 16, '#d89b44', 200);
      } else {
        b.x += Math.sign(dx) * Math.min(Math.abs(dx), 68) * dt;
      }
    } else if (b.phase === 2) {
      // سحب الأوتار: hovers slightly, stretches glowing tension chords across arena
      b.y = 410 + Math.sin(state.time * 2.5) * 18;
      if (b.timer <= 0) {
        b.timer = 2.8;
        b.chords = [
          { x1: 120, y1: 455, x2: 1320, y2: 455, cut: false, life: 2.5 },
          { x1: b.x, y1: b.y - 30, x2: h.x + h.w / 2, y2: h.y + h.h / 2, cut: false, life: 2.2 }
        ];
        Sound.threadZip();
      }
    } else {
      // انفكاك الغرز: rapid shuttle dashes + chords + shockwaves
      b.y = 448 + Math.sin(state.time * 4.5) * 24;
      if (b.timer <= 0) {
        b.timer = 1.65;
        b.vx = b.dir * 380;
        b.shockwaves.push({ x: b.x, y: 508, vx: b.dir * 420, life: 1.3 });
        Sound.heavySlam();
        state.shake = Math.max(state.shake, 7);
      }
      b.x += b.vx * dt;
      b.vx *= Math.pow(0.18, dt);
    }

    b.x = Math.max(120, Math.min(1320, b.x));

    // Update shockwaves & chords
    for (let i = b.shockwaves.length - 1; i >= 0; i--) {
      const sw = b.shockwaves[i];
      sw.x += sw.vx * dt;
      sw.life -= dt;
      if (h.invuln <= 0 && Math.abs((h.x + h.w / 2) - sw.x) < 22 && h.y + h.h > 488) {
        damageHero(1, Math.sign(sw.vx));
      }
      if (sw.life <= 0) b.shockwaves.splice(i, 1);
    }
    for (let i = b.chords.length - 1; i >= 0; i--) {
      const ch = b.chords[i];
      ch.life -= dt;
      if (ch.life <= 0) { b.chords.splice(i, 1); continue; }
      if (!ch.cut && h.invuln <= 0 && h.dashTimer <= 0 && ch.y1 === ch.y2) {
        if (Math.abs((h.y + h.h / 2) - ch.y1) < 18 && h.x + h.w > ch.x1 && h.x < ch.x2) {
          damageHero(1, -b.dir);
        }
      }
    }
    // Contact damage
    if (h.invuln <= 0 && h.dashTimer <= 0) {
      if (rectsOverlap({ x: h.x, y: h.y, w: h.w, h: h.h }, { x: b.x - 32, y: b.y - 44, w: 64, h: 88 })) {
        damageHero(1, h.x < b.x ? -1 : 1);
      }
    }
  }

  function damageHero(amount, pushDir) {
    const h = state.hero;
    if (h.invuln > 0) return;
    h.hp = Math.max(0, h.hp - amount);
    h.invuln = 1.05;
    h.vx = pushDir * 290;
    h.vy = -260;
    state.shake = Math.max(state.shake, 11);
    Sound.hurt();
    spawnParticles(h.x + h.w / 2, h.y + h.h / 2, 14, '#d85b48', 220);
    if (h.hp <= 0) {
      toast('انفرط النسيج مؤقتًا — تمت استعادة توازنك عند بداية المنطقة.');
      h.hp = h.maxHp;
      h.x = state.zoneId === 'boss_hall' ? 140 : 120;
      h.y = 460;
      h.vx = 0;
      h.vy = 0;
      if (state.zoneId === 'boss_hall' && state.boss && !state.boss.defeated) {
        state.boss.hp = state.boss.maxHp;
        state.boss.phase = 1;
        state.boss.x = 920;
        state.boss.y = 468;
        state.boss.vx = 0;
        state.boss.vy = 0;
        state.boss.timer = 1.6;
        state.boss.shockwaves = [];
        state.boss.chords = [];
      }
    }
    updateHUD();
  }

  // ---------- Interactables ----------
  function findNearestInteractable() {
    const z = state.zones[state.zoneId];
    const hx = state.hero.x + state.hero.w / 2;
    const hy = state.hero.y + state.hero.h / 2;
    for (const it of z.interactables) {
      if (it.oneShot && state.flags[it.flag]) continue;
      if (it.type === 'hidden' && !state.lensActive) continue;
      if (Math.hypot(it.x - hx, it.y - hy) < 72) return it;
    }
    return null;
  }

  function tryInteract() {
    const it = findNearestInteractable();
    if (!it) return;
    if (it.type === 'portal') {
      enterZone(it.to, it.spawnX, it.spawnY);
      return;
    }
    if (it.type === 'relic' || it.type === 'hidden') {
      state.flags[it.flag] = true;
      state.shards += it.type === 'hidden' ? 25 : 20;
      Sound.pickup();
      spawnParticles(it.x, it.y, 18, '#f1c56d', 200);
      toast(it.msg);
      if (it.flag === 'gotSilentGlasses' && !hasCharm('silent_glass')) {
        state.equippedCharms = [...state.equippedCharms.slice(0, 2), 'silent_glass'];
      }
      saveGame();
      updateHUD();
      return;
    }
    if (it.type === 'tablet' || it.type === 'npc') {
      showNarration([{ speaker: it.title, text: it.text }]);
      return;
    }
    if (it.type === 'forge') {
      openBag('loadout');
      toast('اختر إعدادات الكريست المخصص واضغط «صياغة وتجهيز»!');
      return;
    }
    if (it.type === 'repair') {
      if (!state.lensCracked) {
        toast('النظارة سليمة الآن — لا تحتاج لترميم.');
      } else if (state.lensRepaired) {
        toast('النظارة مرمَّمة بالفعل! أثر اللحام الذهبي مستقر.');
      } else if (state.flags.gotTensionRivet && state.flags.gotRepairShard) {
        state.lensRepaired = true;
        state.lensCracked = false;
        state.lensDust = 0.05;
        Sound.pickup();
        toast('تم إصلاح النظارة في المنسج غير المكتمل! عاد التوازن الكامل للعدستين.');
        saveGame();
        updateHUD();
      } else {
        toast('ينقصك مسمار التوتر وشظية العدسة من «ممرّ الصقيع» أو «بهو الرنين»!');
      }
    }
  }

  // ---------- Main Update Loop ----------
  function update(dt) {
    state.time += dt;
    state.shake = Math.max(0, state.shake - dt * 28);
    state.lensPulse = Math.max(0, state.lensPulse - dt * 1.6);

    if (state.mode === 'cutscene') {
      state.cutsceneTime += dt;
      if (state.cutsceneTime > 1.8 && state.driftingMasks.length < 28 && Math.random() < 0.3) {
        state.driftingMasks.push({
          x: viewW * 0.5 + (Math.random() - 0.5) * 90,
          y: viewH * 0.58 + (Math.random() - 0.5) * 60,
          vx: (Math.random() - 0.5) * 140,
          vy: -30 - Math.random() * 80,
          rot: Math.random() * Math.PI,
          s: 0.4 + Math.random() * 0.7
        });
      }
      for (const m of state.driftingMasks) {
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        m.rot += dt * 0.6;
      }
      return;
    }

    if (state.mode === 'ambush') {
      state.ambushTime += dt;
      return;
    }

    if (state.mode !== 'playing') return;

    if (state.hitstop > 0) {
      state.hitstop -= dt;
      return;
    }

    const z = state.zones[state.zoneId];
    const h = state.hero;

    h.lightCd = Math.max(0, h.lightCd - dt);
    h.heavyCd = Math.max(0, h.heavyCd - dt);
    h.dashCd = Math.max(0, h.dashCd - dt);
    h.dashTimer = Math.max(0, h.dashTimer - dt);
    h.invuln = Math.max(0, h.invuln - dt);
    h.attackAnim = Math.max(0, h.attackAnim - dt);
    h.jumpBuf = Math.max(0, h.jumpBuf - dt);
    h.recoilTimer = Math.max(0, h.recoilTimer - dt);

    // Extreme Sound periodic acoustic resonance waves
    if (z.env === 'sound') {
      state.envPulseTimer += dt;
      if (state.envPulseTimer > 4.2) {
        state.envPulseTimer = 0;
        state.soundWaveX = h.x + h.w / 2;
        state.soundWaveAlpha = 0.9;
        Sound.acousticBoom();
        if (!hasCharm('echo_strand')) state.shake = Math.max(state.shake, 5);
      }
      state.soundWaveAlpha = Math.max(0, state.soundWaveAlpha - dt * 0.8);
    }

    // Cracked glasses random failed-stitch spark attempt
    if (state.lensCracked && !state.lensRepaired) {
      state.stitchAttemptTimer += dt;
      if (state.stitchAttemptTimer > 5.0) {
        state.stitchAttemptTimer = 0;
        Sound.stitchFail();
        spawnParticles(h.x + h.w / 2, h.y + 12, 6, '#f5a242', 110, 120, 2);
      }
    }

    // Movement input
    const moveL = keys['a'] || keys['arrowleft'] || touchKeys.left;
    const moveR = keys['d'] || keys['arrowright'] || touchKeys.right;
    const inputX = (moveR ? 1 : 0) - (moveL ? 1 : 0);
    if (inputX !== 0) h.dir = inputX;

    // Water detection
    h.inWater = z.waterZones.some((w) => h.x + h.w > w.x && h.x < w.x + w.w && h.y + h.h > w.y);
    const speedMul = h.inWater ? 0.72 : (z.env === 'cold' ? 0.95 : 1.0);

    if (h.pendulum) {
      // True pendulum physics!
      const p = h.pendulum;
      const gTerm = (-GRAVITY * 0.92 / p.len) * Math.sin(p.angle);
      const pump = inputX * 4.2;
      p.angVel += (gTerm + pump) * dt;
      p.angVel *= Math.pow(0.75, dt);
      p.angle += p.angVel * dt;
      h.x = p.ax + Math.sin(p.angle) * p.len - h.w / 2;
      h.y = p.ay + Math.cos(p.angle) * p.len - h.h / 2;
      if (h.jumpBuf > 0) {
        h.jumpBuf = 0;
        releasePendulum();
      }
    } else if (h.dashTimer <= 0) {
      const targetVx = inputX * 330 * speedMul;
      const accel = h.grounded ? (z.env === 'cold' ? 1400 : 2800) : 1800;
      if (h.vx < targetVx) h.vx = Math.min(targetVx, h.vx + accel * dt);
      else if (h.vx > targetVx) h.vx = Math.max(targetVx, h.vx - accel * dt);

      h.vy += GRAVITY * (h.inWater ? 0.8 : 1.0) * dt;
      if (h.wallDir !== 0 && !h.grounded && h.vy > 140) h.vy = 140; // wall slide

      if (h.grounded) h.coyote = 0.12;
      else h.coyote = Math.max(0, h.coyote - dt);

      if (h.jumpBuf > 0) {
        if (h.coyote > 0) {
          h.vy = h.inWater ? -540 : -610;
          h.grounded = false;
          h.coyote = 0;
          h.jumpBuf = 0;
          spawnParticles(h.x + h.w / 2, h.y + h.h, 6, h.inWater ? '#8ed0df' : '#cbb48c', 90, 180);
        } else if (h.wallDir !== 0) {
          // HK1 wall jump!
          h.vy = -590;
          h.vx = -h.wallDir * 390;
          h.dir = -h.wallDir;
          h.jumpBuf = 0;
          spawnParticles(h.x + (h.wallDir > 0 ? h.w : 0), h.y + h.h / 2, 7, '#e2c590', 110);
        }
      }

      // Integrate X + collisions
      h.x += h.vx * dt;
      h.wallDir = 0;
      for (const pl of z.platforms) {
        if (rectsOverlap({ x: h.x, y: h.y + 4, w: h.w, h: h.h - 8 }, pl)) {
          if (h.vx > 0) { h.x = pl.x - h.w; h.wallDir = 1; }
          else if (h.vx < 0) { h.x = pl.x + pl.w; h.wallDir = -1; }
          h.vx = 0;
        }
      }

      // Integrate Y + collisions
      const prevBottom = h.y + h.h;
      h.y += h.vy * dt;
      h.grounded = false;
      for (const pl of z.platforms) {
        if (rectsOverlap({ x: h.x + 2, y: h.y, w: h.w - 4, h: h.h }, pl)) {
          if (h.vy >= 0 && prevBottom <= pl.y + 18) {
            h.y = pl.y - h.h;
            h.vy = 0;
            h.grounded = true;
          } else if (h.vy < 0 && h.y >= pl.y + pl.h - 18) {
            h.y = pl.y + pl.h;
            h.vy = 0;
          }
        }
      }
    } else {
      h.x += h.vx * dt;
    }

    // Zone exits
    if (h.x < -12 && z.exits.left) { enterZone(z.exits.left.to, z.exits.left.spawnX, z.exits.left.spawnY); return; }
    if (h.x + h.w > z.width + 12 && z.exits.right) { enterZone(z.exits.right.to, z.exits.right.spawnX, z.exits.right.spawnY); return; }
    h.x = Math.max(0, Math.min(z.width - h.w, h.x));
    if (h.y > WORLD_H + 80) { h.y = 320; h.vy = 0; }

    // Enemies AI
    for (const en of z.enemies) {
      if (en.hp <= 0) continue;
      en.hurtFlash = Math.max(0, (en.hurtFlash || 0) - dt);
      if (en.kind === 'knot_node') continue;
      const spd = en.kind === 'light_weaver' ? 115 : 58;
      en.x += (en.vx || 0) * dt;
      en.vx = (en.vx || 0) * Math.pow(0.06, dt);
      en.x += en.dir * spd * dt;
      if (en.x < en.patrolMin) en.dir = 1;
      if (en.x > en.patrolMax) en.dir = -1;

      if (h.invuln <= 0 && h.dashTimer <= 0) {
        if (rectsOverlap({ x: h.x, y: h.y, w: h.w, h: h.h }, { x: en.x - 16, y: en.y - 22, w: 32, h: 44 })) {
          damageHero(1, h.x < en.x ? -1 : 1);
        }
      }
    }

    updateBoss(dt);

    // Particles / FX
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.life -= dt;
      p.vy += p.grav * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      const t = state.floatingTexts[i];
      t.life -= dt;
      t.y += t.vy * dt;
      if (t.life <= 0) state.floatingTexts.splice(i, 1);
    }
    for (let i = state.slashArcs.length - 1; i >= 0; i--) {
      state.slashArcs[i].life -= dt;
      if (state.slashArcs[i].life <= 0) state.slashArcs.splice(i, 1);
    }
    for (let i = state.threadBeams.length - 1; i >= 0; i--) {
      state.threadBeams[i].life -= dt;
      if (state.threadBeams[i].life <= 0) state.threadBeams.splice(i, 1);
    }

    // Camera smooth follow
    const scale = viewH / WORLD_H;
    const visW = viewW / scale;
    const targetCamX = Math.max(0, Math.min(Math.max(0, z.width - visW), h.x + h.w / 2 - visW / 2));
    state.camX += (targetCamX - state.camX) * Math.min(1, dt * 8);

    // Interact prompt
    const near = findNearestInteractable();
    const promptEl = document.getElementById('interact-prompt');
    if (near) {
      promptEl.textContent = `[F] ${near.label}`;
      promptEl.classList.add('visible');
    } else {
      promptEl.classList.remove('visible');
    }

    updateHUD();
  }

  // ---------- Rendering ----------
  function drawSeal(cx, cy, faction, r = 6) {
    ctx.save();
    ctx.translate(cx, cy);
    if (faction === 'heavy') {
      // Diamond-anvil seal (Crest origin)
      ctx.fillStyle = '#d89b44';
      ctx.beginPath();
      ctx.moveTo(0, -r); ctx.lineTo(r, 0); ctx.lineTo(0, r); ctx.lineTo(-r, 0);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#312113'; ctx.lineWidth = 1.2; ctx.stroke();
    } else if (faction === 'light') {
      // Twin-spindle seal (Charm origin)
      ctx.strokeStyle = '#7ad0de'; ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(-r * 0.35, 0, r * 0.45, 0, Math.PI * 2);
      ctx.arc(r * 0.35, 0, r * 0.45, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      // Hero's RARE MUTATION split hybrid seal!
      ctx.fillStyle = '#f1c56d';
      ctx.beginPath();
      ctx.moveTo(0, -r); ctx.lineTo(r, 0); ctx.lineTo(0, r); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#7ad0de'; ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(-r * 0.3, 0, r * 0.52, Math.PI * 0.5, Math.PI * 1.5);
      ctx.stroke();
    }
    ctx.restore();
  }

  function renderRelayCutscene() {
    const t = state.cutsceneTime;
    const g = ctx.createRadialGradient(viewW * 0.5, viewH * 0.38, 20, viewW * 0.5, viewH * 0.5, Math.max(viewW, viewH) * 0.72);
    g.addColorStop(0, '#3e2d1b');
    g.addColorStop(0.5, '#1d150e');
    g.addColorStop(1, '#0b0907');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, viewW, viewH);

    // Dense drifting anti-Void chalk & brass motes
    for (let i = 0; i < 42; i++) {
      const px = ((i * 197 + t * 24) % viewW);
      const py = ((i * 131 + Math.sin(t + i) * 30 + viewH) % viewH);
      ctx.fillStyle = `rgba(232,188,108,${0.12 + (i % 5) * 0.05})`;
      ctx.beginPath(); ctx.arc(px, py, 1.5 + (i % 3), 0, Math.PI * 2); ctx.fill();
    }

    // Meteorite / entity core fracturing
    const coreX = viewW * 0.5;
    const coreY = viewH * 0.34;
    const crackAmt = Math.min(1, t / 2.2);
    ctx.save();
    ctx.translate(coreX, coreY);
    const glow = ctx.createRadialGradient(0, 0, 8, 0, 0, 120 + crackAmt * 60);
    glow.addColorStop(0, 'rgba(255,222,138,0.85)');
    glow.addColorStop(0.5, 'rgba(216,142,58,0.28)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, 180, 0, Math.PI * 2); ctx.fill();

    // Shattered dark mineral shell
    ctx.fillStyle = '#2d241c';
    ctx.strokeStyle = '#e8b65e';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.3;
      const off = crackAmt * (12 + i * 6);
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * off, Math.sin(a) * off);
      ctx.lineTo(Math.cos(a + 0.5) * (48 + off), Math.sin(a + 0.5) * (48 + off));
      ctx.lineTo(Math.cos(a + 1.05) * (36 + off), Math.sin(a + 1.05) * (36 + off));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // SIDE CHARACTER — STRICTLY NO FACE / NO HEAD SHOWN!
    // Only cloaked shoulders/lower silhouette & outstretched HANDS/FOREARMS catching the threads!
    const bodyAlpha = t > 4.2 ? Math.max(0, 1 - (t - 4.2) / 2.0) : 1;
    ctx.save();
    ctx.globalAlpha = bodyAlpha;
    const baseX = viewW * 0.5;
    const baseY = viewH * 0.92;

    // Cloak torso silhouette cropped below neck (no head drawn at all!)
    ctx.fillStyle = '#181410';
    ctx.strokeStyle = '#8b683b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(baseX - 96, baseY + 20);
    ctx.quadraticCurveTo(baseX - 72, baseY - 125, baseX - 38, baseY - 155);
    ctx.lineTo(baseX + 38, baseY - 155);
    ctx.quadraticCurveTo(baseX + 72, baseY - 125, baseX + 96, baseY + 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Outstretched hands & forearms rising toward the fractured core
    const reachY = coreY + 95 + Math.sin(t * 2) * 4;
    ctx.strokeStyle = '#3b2e22';
    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(baseX - 42, baseY - 140);
    ctx.lineTo(baseX - 58, reachY);
    ctx.moveTo(baseX + 42, baseY - 140);
    ctx.lineTo(baseX + 58, reachY);
    ctx.stroke();

    // Stylized gloved hands (no face anywhere!)
    ctx.fillStyle = '#d5c1a0';
    for (const sx of [-58, 58]) {
      ctx.beginPath();
      ctx.arc(baseX + sx, reachY, 11, 0, Math.PI * 2);
      ctx.fill();
      for (let f = -1; f <= 1; f++) {
        ctx.strokeStyle = '#d5c1a0'; ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(baseX + sx + f * 5, reachY - 6);
        ctx.lineTo(baseX + sx + f * 8, reachY - 22);
        ctx.stroke();
      }
    }

    // Golden-ochre threads pouring directly from meteorite into the character's hands
    for (let i = 0; i < 10; i++) {
      const targetX = baseX + (i % 2 === 0 ? -58 : 58) + Math.sin(t * 5 + i) * 6;
      const cpx = (coreX + targetX) / 2 + Math.sin(t * 3 + i * 1.4) * 55;
      const cpy = (coreY + reachY) / 2;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(241,197,109,0.88)' : 'rgba(216,138,56,0.75)';
      ctx.lineWidth = 1.6 + (i % 3) * 0.6;
      ctx.beginPath();
      ctx.moveTo(coreX + Math.sin(i * 2) * 18, coreY + 12);
      ctx.quadraticCurveTo(cpx, cpy, targetX, reachY - 10);
      ctx.stroke();
    }
    ctx.restore();

    // Drifting complete porcelain masks scattering across the world as character vanishes
    for (const m of state.driftingMasks) {
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(m.rot);
      ctx.scale(m.s, m.s);
      ctx.fillStyle = 'rgba(240,230,210,0.82)';
      ctx.strokeStyle = 'rgba(120,96,62,0.7)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  function renderAmbushScene() {
    const t = state.ambushTime;
    ctx.fillStyle = '#0e0b09';
    ctx.fillRect(0, 0, viewW, viewH);

    // Silhouette passing quickly — NO face, NO mask shown! Only cloak hem & Heavy Faction Seal!
    const sweepX = viewW * 0.85 - Math.min(1, t / 1.5) * viewW * 0.65;
    ctx.fillStyle = '#18130f';
    ctx.beginPath();
    ctx.moveTo(sweepX - 80, viewH);
    ctx.lineTo(sweepX - 50, viewH * 0.34);
    ctx.lineTo(sweepX + 50, viewH * 0.34);
    ctx.lineTo(sweepX + 95, viewH);
    ctx.closePath();
    ctx.fill();
    // Glowing Heavy Faction Seal flash
    drawSeal(sweepX, viewH * 0.62, 'heavy', 26);

    // Shatter flash!
    if (t > 1.1 && t < 1.38) {
      ctx.fillStyle = `rgba(255,232,175,${(1.38 - t) * 2.8})`;
      ctx.fillRect(0, 0, viewW, viewH);
    }
    if (t > 1.25) {
      // Big stylized crack lines across screen representing broken Lens 1 & chipped Lens 2
      ctx.strokeStyle = 'rgba(245,198,108,0.85)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(viewW * 0.2, viewH * 0.12);
      ctx.lineTo(viewW * 0.44, viewH * 0.5);
      ctx.lineTo(viewW * 0.36, viewH * 0.88);
      ctx.moveTo(viewW * 0.44, viewH * 0.5);
      ctx.lineTo(viewW * 0.68, viewH * 0.36);
      ctx.stroke();
    }
  }

  function renderWorld() {
    const z = state.zones[state.zoneId];
    const scale = viewH / WORLD_H;

    // Sky/Cavern gradient
    const bg = ctx.createLinearGradient(0, 0, 0, viewH);
    bg.addColorStop(0, z.bgTop);
    bg.addColorStop(1, z.bgBot);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, viewW, viewH);

    // Shake offset
    const sx = (Math.random() - 0.5) * state.shake;
    const sy = (Math.random() - 0.5) * state.shake;

    ctx.save();
    ctx.scale(scale, scale);
    ctx.translate(-state.camX + sx, sy);

    // Architectural background scaffolding / pillars / looms (anti-Void rich density!)
    for (let px = 80; px < z.width; px += 220) {
      ctx.fillStyle = z.env === 'heat' ? 'rgba(130,72,38,0.14)' : 'rgba(186,154,104,0.06)';
      ctx.fillRect(px, 0, 26, WORLD_H);
      if (z.env === 'heat') {
        // Explicit unfinished timber/brass diagonal scaffolding beams
        ctx.strokeStyle = 'rgba(204,132,68,0.22)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(px, 90); ctx.lineTo(px + 220, 290);
        ctx.moveTo(px + 220, 90); ctx.lineTo(px, 290);
        ctx.stroke();
      }
      // Subtle vertical background tension threads vibrating in Extreme Sound!
      const vib = z.env === 'sound' ? Math.sin(state.time * 28 + px) * (4 + state.soundWaveAlpha * 14) : Math.sin(state.time * 1.4 + px) * 2;
      ctx.strokeStyle = z.env === 'cold' ? 'rgba(140,214,228,0.18)' : 'rgba(216,162,78,0.12)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(px + 100, 0);
      ctx.quadraticCurveTo(px + 100 + vib, 260, px + 100, WORLD_H);
      ctx.stroke();
    }

    // Platforms
    for (const pl of z.platforms) {
      if (pl.mat === 'frost') ctx.fillStyle = '#2b3e47';
      else if (pl.mat === 'brass') ctx.fillStyle = '#5c4527';
      else if (pl.mat === 'scaffold') ctx.fillStyle = '#4e3523';
      else if (pl.mat === 'wall') ctx.fillStyle = '#1c1712';
      else ctx.fillStyle = '#2c251f';
      ctx.fillRect(pl.x, pl.y, pl.w, pl.h);
      ctx.fillStyle = pl.mat === 'frost' ? '#95d4e2' : pl.mat === 'brass' ? '#d89b44' : '#856e4d';
      ctx.fillRect(pl.x, pl.y, pl.w, 4);
    }

    // Water pools
    for (const w of z.waterZones) {
      const wg = ctx.createLinearGradient(0, w.y, 0, w.y + w.h);
      wg.addColorStop(0, 'rgba(94,166,178,0.52)');
      wg.addColorStop(1, 'rgba(26,64,74,0.82)');
      ctx.fillStyle = wg;
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.strokeStyle = 'rgba(168,230,240,0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = w.x; x <= w.x + w.w; x += 18) {
        const y = w.y + Math.sin(state.time * 4 + x * 0.05) * 2.5;
        if (x === w.x) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // Overhead Loom Anchor Rings (for Anchor Throw & Pendulum Swing!)
    for (const a of z.anchors) {
      ctx.strokeStyle = '#d89b44';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(a.x, a.y, 12, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(241,197,109,0.28)';
      ctx.beginPath(); ctx.arc(a.x, a.y, 6, 0, Math.PI * 2); ctx.fill();
    }

    // Interactables
    for (const it of z.interactables) {
      if (it.oneShot && state.flags[it.flag]) continue;
      if (it.type === 'hidden' && !state.lensActive) continue;
      ctx.save();
      ctx.translate(it.x, it.y);
      const bob = Math.sin(state.time * 3 + it.x) * 4;
      if (it.type === 'relic' || it.type === 'hidden') {
        ctx.fillStyle = it.type === 'hidden' ? '#8de4f2' : '#f1c56d';
        ctx.beginPath(); ctx.arc(0, bob, 11, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(255,244,210,0.7)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, bob, 18 + Math.sin(state.time * 5) * 3, 0, Math.PI * 2); ctx.stroke();
      } else if (it.type === 'tablet' || it.type === 'forge' || it.type === 'repair') {
        ctx.fillStyle = it.type === 'forge' ? '#9e4e2a' : it.type === 'repair' ? '#3d6f79' : '#4a3d2d';
        ctx.fillRect(-16, -24, 32, 48);
        ctx.strokeStyle = '#e6b868'; ctx.lineWidth = 2; ctx.strokeRect(-16, -24, 32, 48);
      } else if (it.type === 'portal') {
        ctx.strokeStyle = '#9fe3f0'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(0, 0, 18, 28, 0, 0, Math.PI * 2); ctx.stroke();
      } else if (it.type === 'npc') {
        ctx.fillStyle = '#25211e';
        ctx.fillRect(-14, -22, 28, 44);
        drawSeal(0, 2, it.faction, 6);
        ctx.fillStyle = '#efe2c8';
        ctx.beginPath(); ctx.ellipse(0, -34, 11, 14, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // Enemies with Faction Seals!
    for (const en of z.enemies) {
      if (en.hp <= 0) continue;
      ctx.save();
      ctx.translate(en.x, en.y);
      const isFlash = (en.hurtFlash || 0) > 0;
      // Cloak body
      ctx.fillStyle = isFlash ? '#ffe6a8' : (en.faction === 'heavy' ? '#2e2219' : '#1b282c');
      ctx.fillRect(-16, -16, 32, 38);
      // Faction seal on garment
      drawSeal(0, 4, en.faction, 7);
      // Complete porcelain mask
      ctx.fillStyle = isFlash ? '#ffffff' : '#dfd2b8';
      ctx.beginPath(); ctx.ellipse(0, -28, 12, 14, 0, 0, Math.PI * 2); ctx.fill();
      // Weak knot visible under Lens Sight!
      if (state.lensActive) {
        ctx.strokeStyle = '#8ef1ff';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, -6, 12 + Math.sin(state.time * 10) * 2, 0, Math.PI * 2); ctx.stroke();
      }
      // Small HP bar
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(-20, -52, 40, 5);
      ctx.fillStyle = en.faction === 'heavy' ? '#d89b44' : '#7ad0de';
      ctx.fillRect(-20, -52, 40 * (en.hp / en.maxHp), 5);
      ctx.restore();
    }

    // Boss: النّسّاج المُثقَل
    if (state.zoneId === 'boss_hall' && state.boss && !state.boss.defeated) {
      const b = state.boss;
      // Tension chords in phase 2/3
      for (const ch of b.chords) {
        if (ch.cut) continue;
        ctx.strokeStyle = '#f5c76e';
        ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(ch.x1, ch.y1); ctx.lineTo(ch.x2, ch.y2); ctx.stroke();
      }
      // Shockwaves
      for (const sw of b.shockwaves) {
        ctx.fillStyle = 'rgba(241,197,109,0.85)';
        ctx.beginPath(); ctx.arc(sw.x, sw.y, 16, Math.PI, 0); ctx.fill();
      }
      ctx.save();
      ctx.translate(b.x, b.y);
      // Heavy loom mantle
      ctx.fillStyle = b.flash > 0 ? '#ffe6a8' : '#251a14';
      ctx.beginPath();
      ctx.moveTo(-48, 52); ctx.lineTo(-34, -42); ctx.lineTo(34, -42); ctx.lineTo(48, 52);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#d89b44'; ctx.lineWidth = 2.5; ctx.stroke();
      // Heavy faction emblem
      drawSeal(0, 8, 'heavy', 14);
      // Complete ornate full-face mask
      ctx.fillStyle = b.flash > 0 ? '#ffffff' : '#e6d8bd';
      ctx.beginPath(); ctx.ellipse(0, -54, 24, 28, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#6c5334'; ctx.lineWidth = 2; ctx.stroke();
      // Weak knots exposed by Hero's integrated glasses!
      if (state.lensActive) {
        for (const wk of b.weakKnots) {
          ctx.strokeStyle = '#8ef1ff';
          ctx.lineWidth = 2.4;
          ctx.beginPath(); ctx.arc(wk.ox, wk.oy, 10 + Math.sin(state.time * 12) * 2.5, 0, Math.PI * 2); ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Active pendulum line
    const h = state.hero;
    if (h.pendulum) {
      ctx.strokeStyle = '#f1c56d';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(h.pendulum.ax, h.pendulum.ay);
      ctx.lineTo(h.x + h.w / 2, h.y + 18);
      ctx.stroke();
    }

    // Body-thread beams
    for (const tb of state.threadBeams) {
      ctx.strokeStyle = `rgba(241,197,109,${tb.life / 0.2})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(tb.x1, tb.y1); ctx.lineTo(tb.x2, tb.y2); ctx.stroke();
    }

    // Hero rendering: complete mask + integrated glasses + crossbody bag + split seal + body-emergent threads!
    ctx.save();
    const hx = h.x + h.w / 2;
    const hy = h.y + h.h / 2;
    if (h.invuln > 0 && Math.floor(state.time * 18) % 2 === 0) ctx.globalAlpha = 0.5;

    // Trailing body-emergent threads reacting to the 4 environmental effects!
    const threadColor = z.env === 'cold' ? '#95e0ef' : z.env === 'heat' ? '#ff9648' : (state.lensCracked && !state.lensRepaired) ? '#d86e3e' : '#e6b25c';
    for (let i = 0; i < 3; i++) {
      const droop = h.inWater ? 26 : 6;
      const vib = z.env === 'sound' ? Math.sin(state.time * 32 + i * 2) * 14 : Math.sin(state.time * 7 + i) * 5;
      ctx.strokeStyle = threadColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(hx - h.dir * 6, hy - 4 + i * 5);
      ctx.quadraticCurveTo(hx - h.dir * 26, hy + droop + vib, hx - h.dir * (42 + i * 8), hy + 10 + droop * 0.6 - vib * 0.6);
      ctx.stroke();
    }

    // Cloak & torso
    ctx.fillStyle = '#221c17';
    ctx.beginPath();
    ctx.moveTo(hx - 14, h.y + h.h);
    ctx.lineTo(hx - 11, h.y + 18);
    ctx.lineTo(hx + 11, h.y + 18);
    ctx.lineTo(hx + 14, h.y + h.h);
    ctx.closePath();
    ctx.fill();
    // Crossbody satchel strap!
    ctx.strokeStyle = '#9c6e3b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(hx - 10 * h.dir, h.y + 20);
    ctx.lineTo(hx + 11 * h.dir, h.y + 40);
    ctx.stroke();
    ctx.fillStyle = '#6c4928';
    ctx.fillRect(hx + (h.dir > 0 ? 5 : -13), h.y + 34, 9, 10);
    // Split Rare Mutation seal!
    drawSeal(hx, h.y + 30, 'hybrid', 5.5);

    // Complete porcelain mask + welded integrated glasses!
    ctx.fillStyle = '#f2e8d4';
    ctx.beginPath(); ctx.ellipse(hx, h.y + 11, 12, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5c4b36'; ctx.lineWidth = 1.4; ctx.stroke();
    // Glasses frame, bridge, dual lenses
    ctx.fillStyle = state.lensActive ? '#8ef1ff' : '#e6a84c';
    ctx.strokeStyle = '#2b2117'; ctx.lineWidth = 1.8;
    const gx = h.dir * 2;
    ctx.beginPath(); ctx.arc(hx - 4.5 + gx, h.y + 11, 4.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(hx + 4.5 + gx, h.y + 11, 4.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(hx - 0.5 + gx, h.y + 10.5); ctx.lineTo(hx + 0.5 + gx, h.y + 10.5); ctx.stroke();

    // Lens Sight scan cone
    if (state.lensActive) {
      const coneR = state.lensCracked && !state.lensRepaired ? 160 : 280;
      const cg = ctx.createRadialGradient(hx, h.y + 11, 8, hx, h.y + 11, coneR);
      cg.addColorStop(0, 'rgba(142,241,255,0.22)');
      cg.addColorStop(1, 'rgba(142,241,255,0)');
      ctx.fillStyle = cg;
      ctx.beginPath(); ctx.arc(hx, h.y + 11, coneR, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    // Slash arcs
    for (const sa of state.slashArcs) {
      const a = sa.life / sa.maxLife;
      ctx.save();
      ctx.translate(sa.x, sa.y);
      ctx.strokeStyle = sa.kind === 'heavy' ? `rgba(245,186,84,${a})` : `rgba(142,232,245,${a})`;
      ctx.lineWidth = sa.kind === 'heavy' ? 14 * a : 7 * a;
      ctx.beginPath();
      if (sa.down) ctx.arc(0, 12, sa.radius, 0.15 * Math.PI, 0.85 * Math.PI);
      else if (sa.dir > 0) ctx.arc(0, 0, sa.radius, -0.45 * Math.PI, 0.45 * Math.PI);
      else ctx.arc(0, 0, sa.radius, 0.55 * Math.PI, 1.45 * Math.PI);
      ctx.stroke();
      ctx.restore();
    }

    // Extreme Sound expanding ring
    if (state.soundWaveAlpha > 0) {
      ctx.strokeStyle = `rgba(224,186,120,${state.soundWaveAlpha * 0.5})`;
      ctx.lineWidth = 4;
      const rr = (1 - state.soundWaveAlpha) * 620 + 40;
      ctx.beginPath(); ctx.arc(state.soundWaveX, 340, rr, 0, Math.PI * 2); ctx.stroke();
    }

    // Particles
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Floating combat texts
    ctx.font = 'bold 16px Tahoma, sans-serif';
    ctx.textAlign = 'center';
    for (const t of state.floatingTexts) {
      ctx.globalAlpha = Math.max(0, t.life);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;

    ctx.restore();

    // Screen-space atmospheric motes / frost / embers / cracked glass distortion!
    if (z.env === 'heat' || z.env === 'cold') {
      for (let i = 0; i < 18; i++) {
        const x = (i * 117 + state.time * (z.env === 'cold' ? 28 : 14)) % viewW;
        const y = (z.env === 'heat' ? (viewH - ((i * 83 + state.time * 55) % viewH)) : ((i * 83 + state.time * 42) % viewH));
        ctx.fillStyle = z.env === 'heat' ? 'rgba(255,148,72,0.38)' : 'rgba(180,236,248,0.42)';
        ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Persistent cracked lens visual distortion overlay until repaired!
    if (state.lensCracked && !state.lensRepaired) {
      ctx.save();
      ctx.strokeStyle = 'rgba(241,197,109,0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(viewW * 0.08, viewH * 0.14);
      ctx.lineTo(viewW * 0.22, viewH * 0.36);
      ctx.lineTo(viewW * 0.15, viewH * 0.56);
      ctx.moveTo(viewW * 0.92, viewH * 0.2);
      ctx.lineTo(viewW * 0.84, viewH * 0.32);
      ctx.stroke();
      ctx.restore();
    }

    // Subtle lens dust haze on screen edges
    if (state.lensDust > 0.22) {
      const dustG = ctx.createRadialGradient(viewW * 0.5, viewH * 0.5, viewH * 0.28, viewW * 0.5, viewH * 0.5, Math.max(viewW, viewH) * 0.72);
      dustG.addColorStop(0, 'rgba(0,0,0,0)');
      dustG.addColorStop(1, `rgba(148,132,108,${(state.lensDust - 0.18) * 0.36})`);
      ctx.fillStyle = dustG;
      ctx.fillRect(0, 0, viewW, viewH);
    }
  }

  function render() {
    if (state.mode === 'cutscene') renderRelayCutscene();
    else if (state.mode === 'ambush') renderAmbushScene();
    else renderWorld();
  }

  // ---------- Crossbody Bag Modal Rendering ----------
  function openBag(tab = 'quests') {
    if (state.mode !== 'playing' && state.mode !== 'bag') return;
    state.mode = 'bag';
    state.bagTab = tab;
    document.getElementById('bag-modal').classList.remove('hidden');
    document.querySelectorAll('.bag-tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
    renderBagBody();
  }

  function closeBag() {
    document.getElementById('bag-modal').classList.add('hidden');
    if (state.mode === 'bag') state.mode = 'playing';
  }

  function renderBagBody() {
    const body = document.getElementById('bag-body');
    const tab = state.bagTab;

    if (tab === 'quests') {
      body.innerHTML = `
        <div class="bag-grid">
          <div class="bag-card">
            <span class="quest-tag ${state.flags.bossDefeated ? 'done' : 'main'}">${state.flags.bossDefeated ? 'مكتملة' : 'مهمة رئيسية'}</span>
            <h3>نداء الخيط الأول</h3>
            <p>تتبّع أثر الخيط من مِرسَى النَّيْزَك وصولًا إلى «قاعة النول الأولى»، وواجه البوس الأول «النّسّاج المُثقَل» بمراحله الثلاث (الرسوّ، سحب الأوتار، انفكاك الغرز).</p>
            <p>أثر الخيط: ${state.flags.gotFirstTrace ? '✅ تم التقاطه' : '⏳ في مرسى النيزك'} • البوس: ${state.flags.bossDefeated ? '✅ مهزوم' : '⏳ بانتظارك'}</p>
          </div>
          <div class="bag-card">
            <span class="quest-tag ${state.arenaKnotsBroken >= 3 ? 'done' : 'contract'}">${state.arenaKnotsBroken >= 3 ? 'مكتملة' : 'عقد (HK2)'}</span>
            <h3>عُقد الساحة</h3>
            <p>اقطع 3 عُقد حارسة في ساحة الغرز مستعينًا برؤية النظارة وسلسلة الطفرة المزدوجة.</p>
            <p>التقدّم: <strong>${Math.min(3, state.arenaKnotsBroken)} / 3</strong></p>
          </div>
          <div class="bag-card">
            <span class="quest-tag ${state.flags.gotSilentGlasses ? 'done' : 'explore'}">${state.flags.gotSilentGlasses ? 'مكتملة' : 'استكشاف (HK1)'}</span>
            <h3>النظاره الصامته</h3>
            <p>مهمة استكشاف غامضة بتلميحات خيطية. فعّل رؤية العدسة في ساحة الغرز وابحث عن الأثر الصامت داخل «بهو الرنين».</p>
            <p>التلميح: ${state.flags.foundSilentClue ? '✅ مكتشف' : '⏳ خفي بالعدسة'} • الأثر: ${state.flags.gotSilentGlasses ? '✅ تم العثور عليه' : '⏳ في بهو الرنين'}</p>
          </div>
          <div class="bag-card">
            <span class="quest-tag ${state.lensRepaired ? 'done' : state.lensCracked ? 'danger' : 'explore'}">${state.lensRepaired ? 'مكتملة' : state.lensCracked ? 'فصل الإصلاح نشط' : 'غير مفعّلة بعد'}</span>
            <h3>ترميم العدستين</h3>
            <p>بعد الكمين العشوائي تنكسر العدسة الأولى ويتكسر جزء من الثانية. اجمع مسمار التوتر وشظية العدسة ثم اصلحهما في «المنسج غير المكتمل».</p>
            <p>مسمار التوتر: ${state.flags.gotTensionRivet ? '✅' : '⏳ ممر الصقيع'} • شظية عدسة: ${state.flags.gotRepairShard ? '✅' : '⏳ ممر الصقيع'}</p>
            ${!state.flags.ambushDone ? `<button id="btn-test-ambush" class="btn small secondary">تشغيل مشهد الكمين الآن</button>` : ''}
          </div>
        </div>`;
      const ambBtn = document.getElementById('btn-test-ambush');
      if (ambBtn) ambBtn.onclick = () => { closeBag(); triggerRandomAmbush(); };
    } else if (tab === 'lens') {
      const dustPct = Math.round(state.lensDust * 100);
      body.innerHTML = `
        <div class="bag-grid">
          <div class="bag-card">
            <h3>أداة مسح عدسة النظارة المندمجة</h3>
            <div id="lens-wipe-box" class="lens-wipe-stage">
              <svg id="bag-mask-svg" width="176" height="176" viewBox="0 0 116 116">${buildMaskSVG('large')}</svg>
              <div style="font-size:0.84rem;color:var(--ink-muted);">امرر إصبعك/الماوس فوق العدسة أو اضغط زر المسح لإزالة الغبار والرذاذ السطحي (${dustPct}%)</div>
              <button id="btn-wipe-lens" class="btn small">مسح الغبار والرذاذ بالمنديل</button>
            </div>
          </div>
          <div class="bag-card">
            <h3>حالة القناع والنظارة</h3>
            <p>الإطار: برونز داكن مندمج بالكامل مع القناع (إطار + جسر + وسادات + عدستان).</p>
            <p>الكسور: <strong>${state.lensCracked && !state.lensRepaired ? 'العدسة الأولى منكسرة والثانية ناقصة جزء كبير! (فشلت محاولات الترقيع بالخيوط)' : state.lensRepaired ? 'مُرمَّمة بلحام ذهبي مستقر' : 'سليمة'}</strong></p>
            <p style="color:${state.lensCracked && !state.lensRepaired ? '#f29d94' : 'var(--ink-muted)'};">
              ${state.lensCracked && !state.lensRepaired ? 'تنبيه: المنديل يزيل الغبار السطحي فقط ولا يعالج الكسور الكبيرة — تحتاج إلى منضدة الترميم في المنسج غير المكتمل.' : 'المنديل فعّال ضد رذاذ الماء وغبار الحرارة وضباب الصقيع.'}
            </p>
          </div>
        </div>`;
      const wipeFn = () => {
        state.lensDust = Math.max(0, state.lensDust - 0.18);
        Sound.wipe();
        renderBagBody();
        updateHUD();
        saveGame();
      };
      document.getElementById('btn-wipe-lens').onclick = wipeFn;
      const box = document.getElementById('lens-wipe-box');
      let wiping = false;
      box.addEventListener('pointerdown', () => { wiping = true; });
      window.addEventListener('pointerup', () => { wiping = false; }, { once: true });
      box.addEventListener('pointermove', () => {
        if (!wiping) return;
        state.lensDust = Math.max(0, state.lensDust - 0.025);
        document.getElementById('bag-mask-svg').innerHTML = buildMaskSVG('large');
        updateHUD();
      });
    } else if (tab === 'loadout') {
      const allCrests = state.customCrest ? [...BASE_CRESTS, state.customCrest] : BASE_CRESTS;
      const cName = state.customCrest ? state.customCrest.name : 'نسج البطل الخاص';
      body.innerHTML = `
        <div class="bag-grid">
          <div class="bag-card">
            <h3>الكريست (أسلوب القتال والنول)</h3>
            ${allCrests.map((c) => `
              <button class="charm-btn ${state.equippedCrest === c.id ? 'equipped' : ''}" data-crest="${c.id}">
                <span><strong>${c.name}</strong><br><small style="color:var(--ink-muted)">${c.style} — ${c.desc}</small></span>
                <span>${state.equippedCrest === c.id ? 'مُجهَّز' : 'تجهيز'}</span>
              </button>
            `).join('')}
          </div>
          <div class="bag-card">
            <h3>التشارمز / العُقد (اختر حتى 3)</h3>
            ${CHARMS.map((ch) => {
              const eq = hasCharm(ch.id);
              return `
                <button class="charm-btn ${eq ? 'equipped' : ''}" data-charm="${ch.id}">
                  <span><strong>${ch.name}</strong><br><small style="color:var(--ink-muted)">${ch.desc}</small></span>
                  <span>${eq ? '✓' : '+'}</span>
                </button>`;
            }).join('')}
          </div>
          <div class="bag-card">
            <h3>صياغة كريست مخصص (منتصف اللعبة)</h3>
            <p>يُصاغ داخل <strong>«المَنسَج غَير المُكتَمَل»</strong> (سقالات غير مكتملة — ليس معبدًا ولا مكانًا ذهنيًا).</p>
            <div class="form-row">
              <label>اسم الكريست الجديد</label>
              <input id="custom-crest-name" type="text" maxlength="26" value="${cName}" />
            </div>
            <div class="form-row">
              <label>توازن الخفيف مقابل الثقيل: <span id="cc-val">50</span>%</label>
              <input id="custom-crest-slider" type="range" min="15" max="85" value="50" />
            </div>
            <button id="btn-forge-crest" class="btn small">صياغة وتجهيز الكريست المخصص</button>
          </div>
        </div>`;
      body.querySelectorAll('[data-crest]').forEach((btn) => {
        btn.onclick = () => { state.equippedCrest = btn.dataset.crest; Sound.pickup(); renderBagBody(); saveGame(); };
      });
      body.querySelectorAll('[data-charm]').forEach((btn) => {
        btn.onclick = () => {
          const id = btn.dataset.charm;
          if (hasCharm(id)) state.equippedCharms = state.equippedCharms.filter((x) => x !== id);
          else if (state.equippedCharms.length < 3) state.equippedCharms.push(id);
          else toast('يمكن تجهيز 3 تشارمز/عُقد كحد أقصى.');
          Sound.wipe();
          renderBagBody();
          saveGame();
        };
      });
      const sl = document.getElementById('custom-crest-slider');
      sl.oninput = () => { document.getElementById('cc-val').textContent = sl.value; };
      document.getElementById('btn-forge-crest').onclick = () => {
        const name = (document.getElementById('custom-crest-name').value || 'كريست مخصص').trim();
        const ratio = Number(sl.value) / 100;
        state.customCrest = {
          id: 'custom_player_crest',
          name,
          style: 'كريست مخصص (الورشة غير المكتملة)',
          lightMul: +(0.8 + (1 - ratio) * 0.65).toFixed(2),
          heavyMul: +(0.8 + ratio * 0.65).toFixed(2),
          threadMul: 1.15,
          desc: 'كريست غير موجود سابقًا في اللعبة، صُنع خصيصًا في المنسج غير المكتمل.'
        };
        state.equippedCrest = state.customCrest.id;
        state.flags.forgedCustomCrest = true;
        Sound.pickup();
        toast(`تمت صياغة وتجهيز «${name}»!`);
        renderBagBody();
        saveGame();
      };
    } else if (tab === 'map') {
      const order = ['opening_relay', 'courtyard_knots', 'echo_shaft', 'frost_gallery', 'unfinished_workshop', 'boss_hall'];
      body.innerHTML = `
        <p style="margin-top:0;font-size:0.84rem;color:var(--ink-muted);">اضغط على أي منطقة للانتقال السريع أو استكشفها بالسير عبر المخارج.</p>
        <div class="world-map-grid">
          ${order.map((id) => {
            const zn = state.zones[id];
            return `<button class="map-node ${state.zoneId === id ? 'current' : ''}" data-go="${id}">
              <strong>${zn.name}</strong>
              <span class="node-sub">${ENV_INFO[zn.env].label}</span>
            </button>`;
          }).join('')}
        </div>`;
      body.querySelectorAll('[data-go]').forEach((btn) => {
        btn.onclick = () => {
          closeBag();
          enterZone(btn.dataset.go, 120, 460);
        };
      });
    } else if (tab === 'lore') {
      body.innerHTML = `
        <div class="bag-grid">
          <div class="bag-card">
            <h3>ضد الـ Void: الكثافة والامتلاء</h3>
            <p>العالم لا يُبنى على فراغٍ مبتلِع؛ بل على <strong>الكثافة والثبات الجوهري وقابلية التشكيل</strong>. الأوتار تُولَد من الجسد نفسه وتُنسج وتُعقَد.</p>
          </div>
          <div class="bag-card">
            <h3>قاعدة الـ 10 سنوات والوعي</h3>
            <p>القيود والخيوط لا تظهر قبل سنّ العاشرة أبدًا، وتنبثق فعليًا مع نضج العمر وتقاطعه مع وعي أو معرفة زائدة.</p>
          </div>
          <div class="bag-card">
            <h3>الفصائل والطفرة المزدوجة</h3>
            <p><strong>فصيل الثِّقَل</strong> (أصل الكريست — نادرًا يضرب خفيف). <strong>فصيل النَّغَم</strong> (أصل التشارم — مستحيل يضرب ثقيل). أما البطل فيحمل <strong>طفرة نادرة</strong> تدمج الخفيف والثقيل في نفس السلسلة!</p>
          </div>
          <div class="bag-card">
            <h3>التأثيرات البيئية الأربع</h3>
            <p>الماء • الحرارة الشديدة • البرد الشديد • الصوت الشديد — كلٌّ منها يغيّر شكل الخيوط وحالة العدسة وأسلوب القتال.</p>
          </div>
        </div>`;
    }
  }

  // ---------- Wire UI Events ----------
  document.getElementById('btn-start').onclick = startOpeningCutscene;
  document.getElementById('btn-quick-play').onclick = () => {
    Sound.unlock();
    document.getElementById('title-screen').classList.add('hidden');
    state.mode = 'playing';
    Sound.setBiome(state.zones[state.zoneId].env);
    toast('مرحبًا بك في نَسيج الامتلاء!');
  };
  document.getElementById('btn-continue').onclick = () => {
    Sound.unlock();
    if (loadGame()) {
      document.getElementById('title-screen').classList.add('hidden');
      state.mode = 'playing';
      Sound.setBiome(state.zones[state.zoneId].env);
      toast('تمت متابعة الحفظ بنجاح.');
      updateHUD();
    }
  };
  document.getElementById('btn-narrative-next').onclick = advanceNarration;
  document.getElementById('btn-narrative-skip').onclick = () => {
    state.narrationQueue = [];
    advanceNarration();
  };
  document.getElementById('btn-bag').onclick = () => openBag('quests');
  document.getElementById('btn-bag-close').onclick = closeBag;
  document.getElementById('btn-lens').onclick = () => { Sound.unlock(); toggleLensSight(); };
  document.getElementById('btn-audio').onclick = (e) => {
    Sound.unlock();
    const on = Sound.toggle();
    e.currentTarget.textContent = on ? 'صوت' : 'صامت';
  };
  document.getElementById('btn-touch-toggle').onclick = () => {
    document.getElementById('touch-controls').classList.toggle('visible');
  };
  document.getElementById('interact-prompt').onclick = () => { Sound.unlock(); tryInteract(); };

  document.querySelectorAll('.bag-tab').forEach((btn) => {
    btn.onclick = () => {
      state.bagTab = btn.dataset.tab;
      document.querySelectorAll('.bag-tab').forEach((b) => b.classList.toggle('active', b === btn));
      renderBagBody();
    };
  });

  // Touch Controls wiring
  const isTouchDevice = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  if (isTouchDevice) document.getElementById('touch-controls').classList.add('visible');

  document.querySelectorAll('.touch-btn[data-key]').forEach((btn) => {
    const k = btn.dataset.key;
    const on = (e) => { e.preventDefault(); Sound.unlock(); touchKeys[k] = true; btn.classList.add('pressed'); };
    const off = (e) => { e.preventDefault(); touchKeys[k] = false; btn.classList.remove('pressed'); };
    btn.addEventListener('pointerdown', on);
    btn.addEventListener('pointerup', off);
    btn.addEventListener('pointercancel', off);
    btn.addEventListener('pointerleave', off);
  });

  document.querySelectorAll('.touch-btn[data-action]').forEach((btn) => {
    const act = btn.dataset.action;
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      Sound.unlock();
      btn.classList.add('pressed');
      if (state.mode !== 'playing') return;
      if (act === 'jump') state.hero.jumpBuf = 0.16;
      if (act === 'light') performLightAttack();
      if (act === 'heavy') performHeavyAttack();
      if (act === 'thread') performThreadAction();
      if (act === 'lens') toggleLensSight();
      if (act === 'interact') tryInteract();
    });
    const off = () => {
      btn.classList.remove('pressed');
      if (act === 'thread' && state.hero.pendulum) releasePendulum();
    };
    btn.addEventListener('pointerup', off);
    btn.addEventListener('pointercancel', off);
  });

  // PWA Service Worker + Install Prompt
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
  let deferredInstall = null;
  const installBtn = document.getElementById('btn-install-pwa');
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstall = e;
    installBtn.classList.remove('hidden');
  });
  installBtn.onclick = async () => {
    if (!deferredInstall) return;
    deferredInstall.prompt();
    deferredInstall = null;
    installBtn.classList.add('hidden');
  };

  // Show Continue button if save exists
  try {
    if (localStorage.getItem(SAVE_KEY)) {
      document.getElementById('btn-continue').classList.remove('hidden');
    }
  } catch (_) {}

  // Canvas resize
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();
  updateHUD();

  // Main animation loop
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;
    update(dt);
    render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();

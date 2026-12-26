// ============================================================
// 厕所大战的台词。只有文字，改这里就行，不用动别的文件。
//
// 设定：两个人合租，客厅隔音不好，豆沙把直播间搭在厕所里——四面贴隔音棉，马桶上横一张小折叠桌。
//       直播就是和观众打弹幕战。小室在门外。Kimo熊 就是直播间里的那群人。
// 写法：短句，说日常的事。小室话少，嘴上逗人，手上照顾；Kimo熊 管豆沙叫「小李」，管自己叫「Kimo熊」。
//
// 一句 = [谁, 表情, 说什么]
//   谁：me 主控（豆沙）· boss 对面 · shitsu 小室 · kimo Kimo熊 · dousha 豆沙（主控换成别人的时候）
//   豆沙表情：normal smile blush pout surprised worried；小室：normal serious smile tease；Kimo熊：normal grin sad
// 主控不是豆沙的时候不放整段对话，只说 hi / bye 各一句（见 PILOT）。
// ============================================================
export type Line = readonly [who: 'me' | 'boss' | 'shitsu' | 'kimo' | 'dousha', face: string, text: string];
export interface BossTalk { pre: Line[]; post: Line[]; hi: string; bye: string }

/** 开播前。第一次一定是第一段，之后随机 */
export const PROLOGUE: Line[][] = [
  [['shitsu', 'normal', '真要在厕所播啊？'], ['me', 'worried', '客厅隔音太差了嘛，隔壁会来敲门的。'], ['shitsu', 'normal', '那我要用厕所呢？'], ['me', 'blush', '……你先忍一下？'], ['shitsu', 'tease', '行。忍不住了我就敲门。'], ['me', 'smile', '好耶！那我开播啦！']],
  [['me', 'smile', '桌子架好啦，麦也接上啦！'], ['shitsu', 'normal', '桌子站得稳吗？'], ['me', 'normal', '稳的！……不碰它就很稳。'], ['shitsu', 'tease', '那你别碰它。']],
  [['me', 'worried', '小室，你说今天会有人来吗？'], ['shitsu', 'normal', '上次不是来了七个。'], ['me', 'pout', '七个也很多了好不好！'], ['shitsu', 'smile', '我又没说少。']],
  [['shitsu', 'normal', '水带了吗？'], ['me', 'normal', '带了。'], ['shitsu', 'normal', '充电器呢？'], ['me', 'normal', '带了带了。'], ['shitsu', 'tease', '拖鞋呢？'], ['me', 'surprised', '……啊。']],
];

/** 每一章开头 */
export const INTRO: Record<string, Line[][]> = {
  open: [[['me', 'smile', '大家好呀，听得到吗？'], ['me', 'surprised', '诶，等一下，怎么一进来就刷屏！']]],
  foam: [[['me', 'normal', '右上角那块隔音棉又翘起来了。'], ['shitsu', 'normal', '你拿什么粘的？'], ['me', 'normal', '胶带。'], ['shitsu', 'tease', '嗯。']]],
  wait: [[['shitsu', 'normal', '豆沙。'], ['me', 'normal', '嗯？'], ['shitsu', 'normal', '门口好像有人在排队。'], ['me', 'surprised', '谁啊？我们家就两个人！']]],
  night: [[['me', 'worried', '人怎么越来越多了，大家都不睡觉的吗？'], ['kimo', 'normal', '小李不是也没睡嘛。'], ['me', 'pout', '我这是在工作！']]],
  camp: [[['me', 'surprised', '哇，好多没见过的！'], ['kimo', 'grin', '别家的团子说想来看看小李的直播间。'], ['me', 'worried', '可是我这里只有一个马桶可以坐诶。']]],
  collab: [[['me', 'surprised', '有人发连麦过来了！'], ['me', 'worried', '接还是不接呀……我头发是不是乱的？'], ['kimo', 'grin', '小李没开摄像头哦。'], ['me', 'blush', '……那接吧。']]],
  kimo: [[['me', 'normal', '最后一波啦，打完就下播。'], ['me', 'surprised', '诶，前面那个好大一只——']]],
  door: [[['me', 'normal', '外面是不是有声音？'], ['me', 'worried', '小室？你还没睡吗？']]],
  crash: [[['me', 'worried', '……是不是有什么在响？'], ['shitsu', 'serious', '豆沙，你是不是踩桌子了？'], ['me', 'pout', '我就轻轻踩了一下！']]],
};

export const TALK: Record<string, BossTalk> = {
  // ---- 第一层 ----
  spam: {
    pre: [['boss', '', '小李小李小李小李小李。'], ['me', 'pout', '叫一声就够啦！我看得见！'], ['boss', '', '可是刚才那句没有念。'], ['me', 'worried', '你刷得太快了，我还没念完就没了嘛。'], ['boss', '', '那我再刷一遍！'], ['me', 'surprised', '不是这个意思！']],
    post: [['boss', '', '啊，念到我了。'], ['me', 'smile', '念到啦。你下次慢一点发，我就不会漏掉了。']],
    hi: '你好你好你好你好你好。', bye: '……你念得比我刷得还快。',
  },
  first: {
    pre: [['boss', '', '那个……我是不是来早了？'], ['me', 'surprised', '没有没有！你快坐！'], ['boss', '', '就我一个人吗？'], ['me', 'blush', '算上我，两个。'], ['boss', '', '那我可以多说几句了。']],
    post: [['boss', '', '以后人多了，还看得见我吗？'], ['me', 'normal', '看得见呀。你第一个来的，我记得。'], ['boss', '', '……那我去坐前排了。']],
    hi: '那个……我是不是来早了？', bye: '我明天还来。',
  },
  foam: {
    pre: [['me', 'worried', '怎么又掉下来了。'], ['boss', '', '……'], ['me', 'pout', '你好好待在墙上嘛，下来干什么？'], ['boss', '', '（又掉了一块。）'], ['me', 'surprised', '别往桌子那边倒！桌子站不稳的！']],
    post: [['me', 'smile', '好啦，这次多贴两条。'], ['shitsu', 'normal', '你一共贴了几条？'], ['me', 'normal', '十七条。'], ['shitsu', 'tease', '难怪胶带没了。']],
    hi: '（一大块隔音棉慢慢倒了过来。）', bye: '（它自己贴回去了。）',
  },
  copy: {
    pre: [['me', 'normal', '诶，这里怎么有回声？'], ['boss', '', '诶，这里怎么有回声？'], ['me', 'pout', '你不要学我说话！'], ['boss', '', '你不要学我说话！'], ['me', 'smile', '嘿嘿，我是笨蛋。'], ['boss', '', '嗯，小李是笨蛋。'], ['me', 'surprised', '你怎么这句就不学了！']],
    post: [['me', 'smile', '明天见！'], ['boss', '', '明天见！'], ['me', 'blush', '……嗯，这句可以学。']],
    hi: '你好。你好。', bye: '再见。再见。',
  },
  queue: {
    pre: [['boss', '', '请问，里面有人吗？'], ['me', 'surprised', '有人！我在直播！'], ['boss', '', '那还要多久呀？'], ['me', 'worried', '快了快了，马上就好。'], ['boss', '', '小李上次也是这么说的。']],
    post: [['me', 'blush', '好啦好啦，让你先用。'], ['boss', '', '我已经不急啦。'], ['me', 'surprised', '那你还站在门口干嘛？'], ['boss', '', '听你说话呀。']],
    hi: '请问，里面有人吗？', bye: '没事，我再等一会儿。',
  },
  plumber: {
    pre: [['boss', '', '师傅到啦。哪里漏水？'], ['me', 'normal', '哪里都没漏呀，我在直播呢。'], ['boss', '', '单子上写的就是厕所。'], ['me', 'worried', '能不能等我播完再修？'], ['boss', '', '就看一眼。一眼就好。']],
    post: [['boss', '', '修好啦。'], ['me', 'pout', '本来就没坏好不好！'], ['boss', '', '那我坐下来看会儿直播。'], ['me', 'smile', '……这个可以。']],
    hi: '师傅到啦。哪里漏水？', bye: '修好啦。本来就没坏。',
  },
  // ---- 第二层 ----
  shades: {
    pre: [['boss', '', '我不困。'], ['me', 'normal', '我还没问你呢。'], ['boss', '', '戴墨镜是因为屏幕太亮，不是因为黑眼圈。'], ['me', 'smile', '你本来就是熊猫，看不出来的啦。'], ['boss', '', '……真的吗？'], ['boss', '', '那再来一局。']],
    post: [['boss', '', '那我真的去睡了。小李也早点睡。'], ['me', 'blush', '知道啦，再播一小会儿。'], ['boss', '', '一小会儿是多久？'], ['me', 'pout', '哎呀你快去睡！']],
    hi: '我不困。真的。', bye: '……好像是有一点困。',
  },
  homework: {
    pre: [['boss', '', '不用管我，我开着直播写作业。'], ['me', 'smile', '好乖哦。写多少啦？'], ['boss', '', '名字写好了。'], ['me', 'surprised', '就写了名字吗！'], ['boss', '', '因为小李一直在讲话嘛。'], ['me', 'pout', '怎么还怪我！']],
    post: [['boss', '', '写到第二题了。'], ['me', 'smile', '好厉害！那我小声一点，你继续写。']],
    hi: '不用管我，我在写作业。', bye: '写到第二题了。',
  },
  pumpkin: {
    pre: [['boss', '', '打扰一下，我来找人。'], ['me', 'normal', '找谁呀？'], ['boss', '', '还没想好。先四处看看。'], ['me', 'worried', '你这样很可疑诶。'], ['boss', '', '说明我看得很仔细。']],
    post: [['me', 'normal', '所以你找到了吗？'], ['boss', '', '找到了。大家都在这里。']],
    hi: '打扰一下，我来找人。', bye: '找到了。原来都在这里。',
  },
  jelly: {
    pre: [['boss', '', '咕嘟。'], ['me', 'normal', '你好呀。你是果冻，还是鱼？'], ['boss', '', '都是。'], ['me', 'surprised', '那可以吃吗？'], ['boss', '', '……不可以。'], ['me', 'blush', '对不起嘛，我就问一下。']],
    post: [['boss', '', '不能吃，但是可以摸一下。'], ['me', 'smile', '哇，好软！']],
    hi: '咕嘟。', bye: '咕嘟咕嘟。',
  },
  drip: {
    pre: [['boss', '', '听你嗓子有点哑。'], ['me', 'worried', '有吗？……好像有一点。'], ['boss', '', '那打一针吧。'], ['me', 'surprised', '不用不用不用！我喝水就好了！'], ['boss', '', '是葡萄味的。'], ['me', 'pout', '葡萄味的也不要！']],
    post: [['boss', '', '跑得这么快，看来没事。'], ['me', 'pout', '我本来就没事！'], ['boss', '', '那水记得喝。']],
    hi: '嗓子有点哑。打一针吧，葡萄味的。', bye: '跑得很快，不用打了。',
  },
  cat: {
    pre: [['boss', '', '你看到我的扫帚了吗？'], ['me', 'normal', '没有诶。你要扫什么呀？'], ['boss', '', '雪。扫干净了，大家就能坐下来。'], ['me', 'worried', '可是它还在下诶。'], ['boss', '', '……'], ['boss', '', '那就扫快一点。']],
    post: [['boss', '', '不扫了。'], ['me', 'smile', '来这边坐嘛，这边暖和。'], ['boss', '', '……嗯。']],
    hi: '你看到我的扫帚了吗？', bye: '不扫了，坐一会儿。',
  },
  // ---- 连麦（也可以自己选来当对手）----
  ludis: {
    pre: [['boss', '', '连上了。你那边怎么有回声？'], ['me', 'normal', '因为我在厕所里呀。'], ['boss', '', '……肚子不舒服？'], ['me', 'pout', '不是！是这里隔音好！'], ['boss', '', '不用不好意思。我给你开点药。']],
    post: [['boss', '', '精神很好，不用复诊了。'], ['me', 'normal', '那药还要吃吗？'], ['boss', '', '不用。那本来就是糖。']],
    hi: '听得到吗？你那边怎么有回声。', bye: '精神很好，不用复诊。',
  },
  rinco: {
    pre: [['boss', '', '喂喂，听得到吗？'], ['me', 'smile', '听得到！你那边好安静哦。'], ['boss', '', '神社嘛。现在就我和落叶。'], ['me', 'normal', '那你陪我打一局！'], ['boss', '', '好呀。输了的人帮我扫一天地。'], ['me', 'surprised', '诶？']],
    post: [['me', 'smile', '赢啦！不用扫地啦！'], ['boss', '', '那我自己扫吧。……其实叶子也不多。'], ['me', 'worried', '……我明天过去帮你扫一半。']],
    hi: '喂喂，听得到吗？', bye: '输了。那我去扫地了。',
  },
  nanting: {
    pre: [['boss', '', '你在厕所。'], ['me', 'surprised', '你怎么知道！'], ['boss', '', '有水声，有回音，你说话还压着嗓子。'], ['me', 'smile', '哇，好厉害。'], ['boss', '', '还有，你直播间的标题就写着「厕所」。'], ['me', 'pout', '那前面那些有什么用嘛！']],
    post: [['boss', '', '好了，结案。'], ['me', 'normal', '查出什么了？'], ['boss', '', '你今天很开心。']],
    hi: '你在厕所。', bye: '结案。',
  },
  ling: {
    pre: [['boss', '', '您好，您是第一位。'], ['me', 'normal', '我们在连麦呀，不用排队的。'], ['boss', '', '那……您也是最后一位。'], ['me', 'worried', '你这样说好吓人。'], ['boss', '', '不好意思，习惯了。']],
    post: [['boss', '', '可以了，请慢走。'], ['me', 'normal', '我就在自己家呀。'], ['boss', '', '那我慢走。']],
    hi: '您好，您是第一位。', bye: '可以了，请慢走。',
  },
  kaoru: {
    pre: [['boss', '', '豆沙豆沙，你猜我在哪里？'], ['me', 'normal', '在哪里？'], ['boss', '', '在你家沙发上！'], ['me', 'surprised', '那你连什么麦，直接敲门呀！'], ['boss', '', '小室说你在忙，不让敲嘛。']],
    post: [['boss', '', '播完快出来，橘子要被吃完了。'], ['me', 'worried', '给我留一半！'], ['boss', '', '……还剩三瓣。']],
    hi: '听得到吗听得到吗？', bye: '输了……再来一局嘛。',
  },
  dousha: { pre: [], post: [], hi: '今天我来当弹幕！准备好了吗！', bye: '哎呀，你怎么打得这么好嘛。' },
  shitsu: { pre: [], post: [], hi: '我就打一局。', bye: '行，算你赢。' },
  // ---- 第三层 ----
  kimo: {
    pre: [['kimo', 'grin', '小李小李！'], ['me', 'surprised', '你怎么自己过来啦！'], ['kimo', 'normal', '前面那些团子，都是 Kimo熊叫来的哦。'], ['me', 'pout', '我就知道！我差点被你们刷死！'], ['kimo', 'normal', '小李累不累呀？'], ['me', 'normal', '不累。……有一点点啦。'], ['kimo', 'grin', '那最后再玩一局，玩完就下播！']],
    post: [['me', 'smile', '赢啦！'], ['kimo', 'sad', '呜，输掉了。'], ['me', 'normal', '你刚才是不是让我了？'], ['kimo', 'grin', '没有哦！']],
    hi: '咦，今天不是小李呀？那也来玩！', bye: '呜，输掉了。',
  },
  door: {
    pre: [['shitsu', 'normal', '咚咚。'], ['me', 'worried', '等一下等一下，我马上就播完了！'], ['shitsu', 'smile', '不急，我在门口听着呢。'], ['me', 'surprised', '你不是说你先睡了吗？'], ['shitsu', 'tease', '你笑那么大声，我怎么睡。'], ['me', 'blush', '……那我小声一点嘛。'], ['shitsu', 'tease', '不用。陪我打一局就行。']],
    post: [['shitsu', 'smile', '行，算你赢。'], ['me', 'smile', '好耶！']],
    hi: '门开着一条缝。……陪我打一局？', bye: '行，算你赢。',
  },
  crash: {
    pre: [['me', 'surprised', '桌子！桌子歪了！'], ['shitsu', 'serious', '你先别动。'], ['me', 'worried', '我没动！是墙在动！'], ['boss', '', '（隔音棉一块接一块地倒了下来。）']],
    post: [['me', 'normal', '……停了？'], ['shitsu', 'normal', '门打不开。里面什么东西顶着？'], ['me', 'worried', '桌子。'], ['me', 'worried', '桌子骨折了。']],
    hi: '（隔音棉一块接一块地倒了下来。）', bye: '（总算停了。）',
  },
  /** 收下三封信、打赢 Kimo熊 之后。pre 是下播以后，post 在结局里 */
  after: {
    pre: [['me', 'normal', '那今天就播到这里啦，大家拜拜！'], ['me', 'normal', '……'], ['kimo', 'normal', '小李还没走呀？'], ['me', 'surprised', '诶，你们怎么也没走？'], ['kimo', 'normal', '看小李没走嘛。'], ['me', 'blush', '我就再坐一会儿。'], ['kimo', 'normal', '信都看了吗？'], ['me', 'smile', '看啦。字写得歪歪扭扭的。'], ['kimo', 'grin', '因为团子没有手嘛！'], ['kimo', 'normal', '那这次换我们放给小李看。小李不用打，看着就好。']],
    post: [], hi: '下播啦？那再坐一会儿吧。', bye: '晚安。',
  },
};

/** 结局。hint：还没见过的时候，标题界面上写的提示。alt：主控不是豆沙时 */
export interface Ending { id: string; title: string; hint: string; lines: Line[]; alt: Line[] }
export const ENDINGS: Ending[] = [
  { id: 'tonight', title: '今天就播到这里', hint: '打赢 Kimo熊。',
    lines: [['me', 'smile', '那今天就播到这里啦！'], ['kimo', 'normal', '小李明天还来吗？'], ['me', 'normal', '来呀。'], ['kimo', 'grin', '那 Kimo熊也来！'], ['me', 'smile', '好，拜拜！'], ['me', 'normal', '……怎么没有人退出去？'], ['kimo', 'normal', '等小李先关呀。']],
    alt: [['kimo', 'grin', '今天就到这里啦！明天小李来吗？'], ['me', '', '#yes'], ['kimo', 'normal', '那 Kimo熊也来！']] },
  { id: 'door', title: '门外', hint: '有人敲门的时候，去开一下。',
    lines: [['me', 'normal', '你在门口坐了多久呀？'], ['shitsu', 'normal', '剥了一袋橘子那么久。'], ['me', 'worried', '地上不凉吗？'], ['shitsu', 'smile', '凉。所以你快出来。'], ['shitsu', 'normal', '橘子给你留了一半。'], ['me', 'smile', '好耶！一半是多少？'], ['shitsu', 'tease', '两瓣。'], ['me', 'pout', '小室——！']],
    alt: [['shitsu', 'normal', '橘子剥好了，出来吃。'], ['me', '', '#bye']] },
  { id: 'crash', title: '塌了', hint: '动静大到顶，桌子会先撑不住。',
    lines: [['shitsu', 'serious', '人没事吧？'], ['me', 'normal', '人没事！就是出不去。'], ['shitsu', 'smile', '那你先播着，我去找螺丝刀。'], ['me', 'smile', '大家听到了吗！加播啦！'], ['shitsu', 'tease', '你还挺高兴。'], ['shitsu', 'normal', '……好了，手给我。'], ['me', 'worried', '头发上粘了隔音棉。'], ['shitsu', 'smile', '别动，我给你摘。']],
    alt: [['shitsu', 'serious', '人没事吧？门我来开。'], ['me', '', '#bye']] },
  { id: 'after', title: '下播以后', hint: '有的熊会写信。收下来，看完。',
    lines: [['me', 'smile', '好漂亮。'], ['kimo', 'normal', '小李关掉以后，Kimo熊也都在哦。'], ['me', 'blush', '我知道呀。'], ['kimo', 'normal', '嗯，就是再说一遍。'], ['me', 'normal', '那我关灯啦？'], ['kimo', 'grin', '小李小李，晚安！'], ['me', 'smile', '晚安。']],
    alt: [['kimo', 'normal', '关掉以后，Kimo熊也都在哦。'], ['me', '', '#yes'], ['kimo', 'grin', '晚安！']] },
];
/** 没打完 */
export const LOSE: Line[][] = [
  [['me', 'worried', '啊，断了！'], ['shitsu', 'normal', '先喝口水。'], ['me', 'pout', '我马上就要赢了！'], ['shitsu', 'tease', '嗯，马上。']],
  [['me', 'pout', '刚刚那个不算！'], ['kimo', 'grin', '那小李再来一次嘛！']],
  [['shitsu', 'normal', '里面怎么没声音了？'], ['me', 'worried', '……刷太快了，没躲开。'], ['shitsu', 'smile', '出来歇会儿。']],
];

/** 有人敲门。a：去开门（纸条 +1），b：先不开 */
export interface Visit { lines: Line[]; a: [label: string, text: string, act: string]; b: [label: string, text: string, act: string] }
export const VISITS: Visit[] = [
  { lines: [['shitsu', 'normal', '水给你放门口了。'], ['me', 'normal', '我带水了呀。'], ['shitsu', 'normal', '你那杯早就喝完了吧。'], ['me', 'surprised', '……真的诶。']], a: ['开门拿一下', '回一颗心，动静 -1', 'note,heal1,noise-1'], b: ['先放着，这波打完再说', '开麦 +1，+20 礼物', 'voice,gifts+20'] },
  { lines: [['shitsu', 'normal', '隔壁刚才来敲门了。'], ['me', 'worried', '啊，我是不是太吵了？'], ['shitsu', 'normal', '我说是电视。'], ['me', 'smile', '小室最好啦！'], ['shitsu', 'tease', '电视说你下次小声点。']], a: ['「那我小声一点」', '动静 -4', 'note,noise-4'], b: ['「那我再播一小会儿」', '+45 礼物，动静 +2', 'gifts+45,noise+2'] },
  { lines: [['shitsu', 'normal', '橘子吃不吃？'], ['me', 'smile', '吃！'], ['shitsu', 'normal', '手伸出来。'], ['me', 'worried', '门缝太窄了，拿不进来。'], ['shitsu', 'tease', '那你开门啊。']], a: ['开门', '心的上限 +1', 'note,maxhp'], b: ['一瓣一瓣从门缝里塞', '得到「熊猫抱枕」', 'item:pillow'] },
  { lines: [['shitsu', 'normal', '你的外卖。'], ['me', 'surprised', '我没点外卖呀？'], ['shitsu', 'normal', '我点的。你晚饭就吃了两口。'], ['me', 'blush', '……你怎么连这个都记得。']], a: ['开门，趁热吃', '回满心', 'note,healall'], b: ['「你先帮我吃一口」', '得到「夜宵」', 'item:snack'] },
  { lines: [['shitsu', 'normal', '豆沙，充电器。'], ['me', 'surprised', '啊！还剩百分之三！'], ['shitsu', 'tease', '我听你声音都断断续续的了。']], a: ['开门接一下', '主武器升一级', 'note,wup'], b: ['「再撑一会儿！」', '+30 礼物，动静 +1', 'gifts+30,noise+1'] },
];
export const VISIT_ALT = '东西给你放门口了。';

/** 精英留下的信 */
export const LETTERS = [
  '第一次点进来，只是想找个声音当背景。后来就没换过别的。',
  '今天考砸了。听你笑了一会儿，觉得也还行。',
  '不知道说什么，就是来签个到。',
  '你把我的名字念错了。没关系，我觉得你念的那个更好听。',
  '刚搬家，网还没装，是用手机看的。画面小小的，你也小小的。',
  '我不怎么发弹幕，但是每次都在。',
  '上次你说那家面好吃，我去吃了。是真的好吃。',
  '加班回来的路上听的回放。地铁上忍着没笑出来。',
];

/** 主控不是豆沙的时候：上场一句、打赢一句、答应一句 */
export const PILOT: Record<string, { hi: string; bye: string; yes: string }> = {
  dousha: { hi: '开播啦！', bye: '好耶！', yes: '来呀！' },
  shitsu: { hi: '……怎么变成我来播了。', bye: '行了，下一个。', yes: '看她。她来我就来。' },
  kaoru: { hi: '好耶，轮到我了！', bye: '赢啦赢啦！', yes: '来！我还没玩够呢。' },
  ludis: { hi: '下一位。', bye: '恢复得很好。', yes: '可以，记得预约。' },
  rinco: { hi: '那就陪你玩一会儿。', bye: '今天运气不错。', yes: '扫完地就来。' },
  nanting: { hi: '你的弹幕里有破绽。', bye: '破案。', yes: '门别锁，我自己会来。' },
  ling: { hi: '请一个一个来。', bye: '可以了，请慢走。', yes: '我会在这里等。' },
};
/** 把直播间让给别人的时候 */
export const HANDOVER: Record<string, string> = { shitsu: '小室，今天换你播嘛！', other: '今天换你来播！桌子别碰，它站不稳。' };

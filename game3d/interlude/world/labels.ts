// 提示图标旁边的短名字：这是什么、按了会做什么。键是「区域/落脚点」，同一个地方有两种互动时用「区域/落脚点#图标」分开。
import type { IconKind } from '../icons';
import type { SkyMode } from '../outdoor/state';

export const AREA_NAME: Record<string, string> = {
  house: '家', base: '地下影院', cell: '暗室', up: '卧室', roof: '晾衣台', guest: '客房', town: '家门口的街', river: '河边', subway: '地铁站', car: '地铁车厢', terminus: '终点站', shotengai: '商店街', cafe: '咖啡店', record: '唱片店', arcade: '电玩城', beach: '海边', backstage: 'Livehouse',
  gugu: '咕咕街', clinic: '咕咕诊所', office: '院长办公室', lab: '诊所地下', agency: '咕咕侦探事务所', crema: '咕咕火葬场',
};
export const PLACE_NAME: Record<string, string> = { house: '家', roof: '晾衣台', konbini: '便利店', park: '公园', shrine: '神社', river: '河边', subway: '地铁站', bus: '公交站', gugu: '咕咕街' };
export const STOP_NAME: Record<string, string> = { subway: '家', shotengai: '商店街', arcade: '电玩城', backstage: 'Livehouse', beach: '海边', terminus: '？？？' };
export const MODE_NAME: Record<SkyMode, string> = { morning: '早上', day: '白天', dusk: '傍晚', night: '夜晚', rain: '下雨', festival: '夏日祭' };

const L: Record<string, string> = {
  // 家
  'house/doorIn': '出门', 'house/upDoor': '卧室', 'house/baseDoor': '地下影院', 'house/guestDoor': '客房', 'house/clock': '挂钟', 'house/bath': '浴室', 'house/toilet': '马桶', 'house/throne': '开播', 'house/fridge': '冰箱', 'house/sofaIn': '沙发', 'house/sofaIn#camera': '合照', 'house/tableIn': '桌游', 'house/tv': '看电视', 'house/display': '展示架', 'house/piano': '钢琴', 'house/keys': '合成器', 'house/guitar': '吉他',
  'house/cab0': '太鼓', 'house/cab1': 'maimai', 'house/cab2': '赛车', 'house/pool': '台球桌', 'house/record': '唱片机', 'house/scope': '望远镜', 'house/easel': '画架', 'house/hammock': '吊床', 'house/mattress': '地铺', 'house/gswing': '秋千椅', 'house/party': '开派对', 'house/fishtank': '鱼缸',
  'up/stairs': '下楼', 'up/roofDoor': '晾衣台', 'up/bed': '大床', 'up/bed2': '小室的枕边', 'up/desk': '书桌', 'up/books': '漫画架', 'up/wardrobe': '衣柜', 'up/window': '窗边', 'up/vanity': '梳妆台', 'up/calendar': '日历', 'up/walkman': '随身听',
  'roof/exit': '回卧室', 'roof/cushion': '坐垫', 'roof/laundry': '晾着的衣服', 'base/exit': '上楼', 'base/screen': '大银幕', 'base/sofaIn': '影院沙发', 'base/bar': '吧台', 'base/pop': '爆米花', 'base/vending': '自动贩卖机', 'base/hatch': '海报', 'cell/exit': '出去', 'cell/lock': '锁', 'cell/board': '木板',
  'guest/exit': '回客厅', 'guest/kroom': '海月薰的房间', 'guest/kbed': '贝壳床', 'guest/tank': '水族箱', 'guest/bedN': '客床', 'guest/bedL': '客床', 'guest/n_table': '小桌', 'guest/tatami': '被褥', 'guest/lbed': '纱帐床', 'guest/lroom': '梳妆台', 'guest/bench': '长凳',
  // 街上
  'town/doorOut': '回家', 'town/subway': '地铁站', 'town/river': '河边', 'town/gugu': '咕咕街', 'town/postbox': '邮筒', 'town/vending': '自动贩卖机', 'town/vending2': '自动贩卖机', 'town/photo': '拍照', 'town/flicker': '路灯', 'town/courier': '取件单', 'town/parcelEnd': '箱子', 'town/busStop': '站牌', 'town/busStop#play': '上车', 'town/pandaFigure': '熊猫小摆件',
  'town/k_register': '收银台', 'town/k_snack': '零食', 'town/k_drink': '饮料', 'town/k_icecream': '冰淇淋', 'town/k_bread': '面包', 'town/k_oden': '关东煮', 'town/k_magazine': '杂志', 'town/k_cat': '流浪猫', 'town/p_swing': '秋千', 'town/p_slide': '滑梯', 'town/p_wc': '公厕', 'town/p_bench': '长椅', 'town/p_sand': '堆沙子',
  'town/goldfish': '捞金鱼', 'town/shooting': '射击', 'town/masks': '面具', 'town/s_temizu': '洗手', 'town/s_box': '赛钱箱', 'town/s_altar': '神前', 'town/s_gap': '缝隙', 'town/s_engawa': '缘侧', 'town/s_hall': '坐垫', 'town/s_drum': '大太鼓', 'town/s_bell': '摇铃许愿', 'town/s_omikuji': '抽签', 'town/s_ema': '写绘马', 'town/s_tree': '老树', 'town/s_tree#paw': '挂绘马', 'town/s_orb': '阴阳玉', 'town/s_broom': '扫帚', 'town/s_nine': '⑨', 'town/s_gourd': '葫芦',
  'river/exit': '回街上', 'river/skip': '打水漂', 'river/bench': '长椅', 'river/fire': '篝火',
  // 坐车去的地方
  'subway/exit': '出站', 'subway/ticket': '售票机', 'subway/board': '时刻屏', 'car/seatNIn': '坐下', 'car/seatSIn': '坐下', 'car/map': '线路图', 'terminus/door': '坐回去', 'terminus/door2': '坐回去', 'terminus/board': '时刻屏',
  'shotengai/exit': '地铁站', 'shotengai/busStop': '公交回家', 'shotengai/claw1': '抓娃娃', 'shotengai/claw2': '抓娃娃', 'shotengai/taiyaki': '鲷鱼烧', 'shotengai/gacha': '扭蛋', 'shotengai/panda': '周边店', 'shotengai/cafe': '咖啡店', 'shotengai/records': '唱片店', 'cafe/exit': '出门', 'cafe/case': '橱窗', 'cafe/counter': '点咖啡', 'cafe/booth': '卡座', 'record/exit': '出门', 'record/counter': '换唱片', 'record/bins': '挑唱片', 'record/chair': '听歌',
  'beach/exit': '地铁站', 'beach/vending': '自动贩卖机', 'beach/tower': '瞭望台', 'beach/reef': '礁石', 'arcade/exit': '地铁站', 'arcade/taiko': '太鼓', 'arcade/mai': 'maimai', 'arcade/chuni': 'CHUNITHM', 'arcade/race': '赛车', 'arcade/claw': '抓娃娃', 'arcade/claw2': '抓娃娃', 'arcade/pusher': '推币机', 'arcade/puri': '大头贴',
  'backstage/exit': '地铁站', 'backstage/mirror': '化妆镜', 'backstage/rack': '演出服', 'backstage/sofa': '沙发', 'backstage/desk': '调音台', 'backstage/desk#play': '大屏幕', 'backstage/piano': '钢琴', 'backstage/synth': '合成器', 'backstage/guitar': '吉他', 'backstage/bass': '贝斯', 'backstage/drums': '架子鼓', 'backstage/stage': '上台唱歌', 'backstage/pit': '看演出',
  // 咕咕街
  'gugu/exit': '回家那边', 'gugu/clinic': '诊所', 'gugu/agency': '侦探事务所', 'gugu/crema': '火葬场', 'gugu/van': '救护车', 'gugu/dove': '鸽子铜像', 'gugu/flag': '锦旗', 'gugu/vending': '自动贩卖机', 'clinic/exit': '出门', 'clinic/flags': '锦旗', 'clinic/bones': '骨架', 'clinic/chart': '挂图', 'clinic/tank': '鱼缸', 'clinic/drip': '点滴', 'clinic/price': '价目表', 'clinic/dir': '楼层指引', 'clinic/lift': '电梯', 'clinic/number': '取号机', 'clinic/pay': '缴费处', 'clinic/drug': '药房', 'clinic/seatIn': '候诊椅', 'clinic/staff': '员工通道',
  'office/exit': '电梯', 'office/stairs': '楼梯', 'office/trophy': '奖杯', 'office/folder': '文件夹', 'office/curve': '曲线图', 'office/model': '诊所模型', 'office/view': '看窗外', 'office/globe': '地球仪', 'office/seatIn': '沙发',
  'lab/exit': '上楼', 'lab/dr0': '冷柜', 'lab/dr1': '冷柜', 'lab/dr2': '冷柜', 'lab/dr3': '冷柜', 'lab/heart': '玻璃罩', 'lab/tanks': '培养舱', 'lab/bench': '实验台', 'lab/rack': '装备架', 'lab/vault': '大铁门', 'lab/icebox': '保温箱', 'lab/scp0': '收容间', 'lab/scp1': '收容间', 'lab/scp2': '收容间', 'lab/squad': '出动', 'lab/mem': '记忆椅', 'lab/op': '手术台',
  'agency/exit': '出门', 'agency/board': '线索板', 'agency/files': '档案柜', 'agency/coop': '信鸽', 'agency/seatIn': '沙发', 'agency/parlor': '沙发', 'agency/dark': '洗好的照片', 'agency/fire': '壁炉', 'crema/exit': '出门', 'crema/oven': '砖炉', 'crema/keeper': '看炉人', 'crema/jars': '饼干罐', 'crema/yam': '烤红薯', 'crema/bad': '差评',
};
for (let i = 0; i < 6; i++) { L['subway/door' + i] = '上车'; L['car/door' + i] = '下车'; }
/** 没有单独起名的，按图标给一个 */
const BY: Partial<Record<IconKind, string>> = { eye: '看看', seat: '坐下', orange: '给橘子', cat: '摸猫', play: '去', heart: '打招呼', camera: '拍照' };
export const labelOf = (key: string, icon: IconKind) => L[key + '#' + icon] ?? L[key] ?? BY[icon] ?? '';

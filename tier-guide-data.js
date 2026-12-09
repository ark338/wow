// Factual requirements, cross-checked against the linked Forever quest records.
export const tierGuide={
 date:'2026-12-07',
 sources:{
  handbook:'https://wowhandbook.com/zh/endgame/t05-upgrade/',
  method:'https://www.method.gg/wow-forever/dungeon-tier-sets-and-full-tier-dungeon-set-quest-chain-guide-in-wow-forever',
  kovarel:'https://kovarel.com/cn/wow-forever/guides/tier-0-5'
 },
 stages:[
  {id:1,title:'护腕',quest:'热心的建议',pieces:1,t0:[16714],fee:'20 金',requirement:'58 级起可接；准备野性之心护腕，向奥格瑞玛智慧谷／格罗玛什要塞内的莫克瓦尔接任务。',
   steps:[{id:'venom',title:'收集毒液，交付护腕',location:'希利苏斯野外；交付：奥格瑞玛 · 莫克瓦尔',text:'接任务后击杀当地蝎子、蜘蛛，取得希利苏斯毒液样品 ×15。带样品、20 金和野性之心护腕 ×1 回去交付；奖励界面选择所需方向的狂野之心护腕。',url:'https://wuxianwow.com/quest/84155'}],
   note:'部落收毒液；冬泉谷血样属于联盟的起始路线。无需提前凑齐八件 T0。'},
  {id:2,title:'腰带、手套',quest:'小小的补偿',pieces:3,t0:[16716,16717],fee:'80 金＋材料',requirement:'完成第一阶段；准备野性之心腰带、手套。工程／炼金／附魔材料可以买，不要求角色本人学习这些专业。',
   steps:[
    {id:'device',title:'超自然的设备',location:'塔纳利斯 · 加基森 · 穆克斯·玛纳斯卡波',text:'把主城交给你的封装样本送到穆克斯处，开启制作装置的后续。',url:'https://wuxianwow.com/quest/8923'},
    {id:'distiller',title:'灵质提纯器',location:'燃烧平原拾取火山灰；交付：加基森',text:'交精密奥金转换器 ×1、强效不灭精华 ×4、石鳞鱼油 ×10、火山灰 ×25 和 40 金。前三种可买，火山灰在燃烧平原地面采集。',url:'https://wuxianwow.com/quest/8921'},
    {id:'ectoplasm',title:'猎取灵质',location:'希利苏斯／冬泉谷／东瘟疫之地',text:'在灵质提纯器作用范围内击杀相应幽灵，分别收集烧焦、冰冻、稳定的灵质，各 ×12。按任务提示使用装置；地精火箭燃油作为装置补充消耗另备。',url:'https://wuxianwow.com/quest/8924'},
    {id:'core',title:'便携的能量源',location:'燃烧平原 · 熔岩领主博奥克',text:'击杀博奥克，取得岩浆核心后交回加基森。该精英目标建议组队处理。'},
    {id:'rod',title:'小巧的商人',location:'冬泉谷 · 暗语峡谷入口附近洞穴 · 维尔（维伊尔）',text:'花 40 金购买恶魔元素之杖，再回加基森完成装置。'},
    {id:'belt-gloves',title:'回主城复命、小小的补偿',location:'奥格瑞玛 · 莫克瓦尔',text:'带回超维度幽灵显形器；交野性之心腰带和手套，领取对应狂野之心奖励。'}
   ],note:'超维度幽灵显形器后面还要使用：第三阶段找安泰恩，第四阶段找伯德雷，均需保留它。'},
  {id:3,title:'长靴、褶裙、肩甲',quest:'告别安泰恩',pieces:6,t0:[16715,16719,16718],fee:'6 种可交易材料',requirement:'完成第二阶段并保留显形器；准备三个拾绑底装。涉及限时副本和召唤战，建议提前组好队。',
   steps:[
    {id:'anthion',title:'寻找安泰恩',location:'东瘟疫之地 · 斯坦索姆正门外（血色路线入口外）',text:'在门外使用超维度幽灵显形器，与安泰恩·哈尔蒙的灵魂对话。接任务的位置在正门外，随后要打的是 DK 区。'},
    {id:'rescue',title:'死人的请求、生命的证据',location:'斯坦索姆 · DK 区／亡灵区 · 瑞文戴尔男爵',text:'按任务进行 45 分钟限时救人。开亡灵区计时栅栏前补齐状态，限时内击杀男爵，救出伊思达·哈尔蒙；完成对话并把她的盒子交回安泰恩。'},
    {id:'banner-materials',title:'安泰恩的奇怪请求、安泰恩的老朋友',location:'斯坦索姆正门外；随后前往厄运之槌图书馆',text:'交黑铁锭 ×3、魔化皮 ×20、月布 ×3、熟化毛皮 ×4。再带着任务物品找厄运图书馆的法尔林·树影。'},
    {id:'warbeads',title:'法尔林的复仇',location:'厄运北／黑石塔 · 食人魔；交付：厄运图书馆',text:'收集食人魔珠串 ×25，回法尔林处交付，继续接旗帜附魔任务。',url:'https://wuxianwow.com/quest/8949'},
    {id:'enchantment',title:'旗帜上的附魔',location:'厄运西 · 艾德雷斯亡灵；交付：厄运图书馆',text:'游荡鬼灵的精华 ×1 来自厄运西的艾德雷斯亡灵；另交黑暗符文 ×4、大块魔光碎片 ×8，制成挑战之旗。',url:'https://wuxianwow.com/quest/8950'},
    {id:'challenge',title:'挑战、告别安泰恩',location:'黑石深渊 · 竞技场／法律之环；最后回奥格瑞玛',text:'按任务提示在竞技场挑战标记处插旗，触发塞尔德林小队事件；领取瓦塔拉克饰品的第一部分，回安泰恩复命，再找莫克瓦尔交 T0 靴、腿、肩。进入前先和队伍确认召唤步骤，别直接打完普通竞技场事件。',url:'https://wuxianwow.com/quest/9015'}
   ],note:'做到这里累计获得六件。狂野之心的最高套装门槛为六件；升级头、胸仍需继续第四阶段。'},
  {id:4,title:'兜帽、外衣',quest:'最后的奖赏（最好的留在最后）',pieces:8,t0:[16720,16706],fee:'空火盆约 120 金＋合剂',requirement:'完成第三阶段；保留显形器；准备 T0 头、胸。空火盆购买要求银色黎明尊敬，费用按尊敬折扣约 120 金列出。',
   steps:[
    {id:'flames',title:'伯德雷的不幸、烈焰之王',location:'黑石塔入口外 · 伯德雷；黑石深渊、黑上、燃烧平原',text:'用显形器找到伯德雷。收集伊森迪奥斯的余炭 ×1（黑石深渊）、艾博希尔灰烬 ×1（黑上烈焰卫士艾博希尔）、阿沙雷尔的灰烬 ×1（燃烧平原执行官阿沙瑞尔），再交空火盆 ×1。无限服此处使用执行官阿沙瑞尔的灰烬。',url:'https://www.wowhead.com/forever/cn/quest=8961'},
    {id:'left',title:'重要的材料、瓦塔拉克饰品的左瓣',location:'先完成材料分支，再去指定副本的召唤位置',text:'先看日志要求哪种遗物，按下方分支表收集并交付；携召唤火盆打对应灵魂首领，取得左瓣。当前职业资料：德鲁伊左瓣为伊萨利恩，猎人左瓣为亚雷恩与索托斯；仍以本人日志为准。'},
    {id:'blood',title:'奥卡兹岛血藻',location:'尘泥沼泽 · 奥卡兹岛 · 斯塔莎兹纳迦',text:'收集血藻 ×20 后交回伯德雷，再接第二轮材料与右瓣任务。'},
    {id:'right',title:'更多重要的材料、瓦塔拉克饰品的右瓣',location:'按新接任务指定的材料与召唤副本',text:'重新核对任务日志里的遗物和首领，完成第二轮。当前职业资料：德鲁伊右瓣为莫尔·灰蹄，猎人右瓣为库尔莫克；不要把其他职业的首领全部算作必打。'},
    {id:'preparation',title:'最后的准备',location:'黑石塔上层／下层 · 兽人；交付：伯德雷',text:'收集黑石护腕 ×40；另准备超级能量合剂 ×1，一并交付。合剂是上交材料，留着交任务，不要喝掉。',url:'https://www.wowhead.com/forever/cn/quest=8994'},
    {id:'valthalak',title:'瓦塔拉克公爵',location:'黑石塔上层 · 比斯巨兽房间',text:'清好场地，用任务火盆召唤并击败瓦塔拉克公爵。对尸体使用瓦塔拉克饰品，和出现的灵魂对话，按日志交还任务物品。'},
    {id:'finish',title:'回伯德雷复命、最好的留在最后',location:'黑石塔入口外；奥格瑞玛 · 莫克瓦尔',text:'完成伯德雷处的收尾，再回莫克瓦尔处交野性之心兜帽和外衣，领取狂野之心头、胸奖励。'}
   ],note:'召唤首领、任务怪与 T0 掉落首领是两套目标。例如瓦塔拉克公爵用于任务，野性之心外衣仍需达基萨斯将军掉落。'}
 ],
 materials:[
  {stage:2,name:'精密奥金转换器',quantity:1,source:'工程制造／拍卖行'},
  {stage:2,name:'强效不灭精华',quantity:4,source:'附魔材料／拍卖行'},
  {stage:2,name:'石鳞鱼油',quantity:10,source:'炼金材料／拍卖行'},
  {stage:3,name:'黑铁锭',quantity:3,source:'熔炼材料／拍卖行'},
  {stage:3,name:'魔化皮',quantity:20,source:'附魔加工／拍卖行'},
  {stage:3,name:'月布',quantity:3,source:'裁缝材料／拍卖行'},
  {stage:3,name:'熟化毛皮',quantity:4,source:'制皮材料／拍卖行'},
  {stage:3,name:'黑暗符文',quantity:4,source:'通灵学院掉落／拍卖行'},
  {stage:3,name:'大块魔光碎片',quantity:8,source:'附魔材料／拍卖行'},
  {stage:4,name:'超级能量合剂',quantity:1,source:'炼金制造／拍卖行'}
 ],
 branches:[
  {material:'星风村遗物',location:'冬泉谷南部 · 霜槌巨人',boss:'伊萨利恩（伊萨莉恩）',room:'厄运东 · 奥兹恩房间'},
  {material:'德鲁伊的遗骸',location:'希利苏斯 · 雷戈虫巢',boss:'莫尔·灰蹄',room:'黑石塔下层 · 指挥官沃恩房间'},
  {material:'狂热光芒之剑',location:'东瘟疫之地 · 提尔之手 · 血色十字军',boss:'亚雷恩与索托斯',room:'斯坦索姆血色区 · 赤色王座／巴纳扎尔房间'},
  {material:'放逐者的灵魂灰烬',location:'希尔斯布莱德丘陵海岸外 · 赎罪岛',boss:'库尔莫克',room:'通灵学院 · 莱斯·霜语房间'}
 ]
};

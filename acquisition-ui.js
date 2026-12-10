import {esc} from './custom-core.mjs?v=20261210-custom-visibility';
import {auctionUrl,questCommands,isCrafted,canAuction,questIds} from './acquisition-core.mjs';
const link=(url,label)=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;
let ctx=null,promise=null;
const data=()=>promise||(promise=fetch('acquisition-data.json?v=20261210-handbook').then(r=>{if(!r.ok)throw Error('获取资料暂不可用');return r.json()}).catch(e=>{promise=null;throw e}));
export const loadAcquisitionData=()=>data();
export const auctionLink=(i,label='国服无限服 PVP · 部落查价')=>canAuction(i)?`<a class="acquisition-auction" data-auction-item="${Number(i.id)}" href="${esc(auctionUrl(i.id))}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`:'';
export function acquisitionActions(i){
 if(!i)return '';const market=auctionLink(i);
 if(i.custom&&!ctx?.db?.items[i.id])return `${market?`<div class="acquisition-actions">${market}</div>`:''}<p class="subtle">保存此装备后，可查看任务链和材料查价。</p>`;
 const task=/任务/.test(i.source?.kind||''),craft=isCrafted(i);if(!market&&!task&&!craft)return '';
 return `<div class="acquisition-actions">${market}${craft?`<button class="text-button" data-acquisition-craft="${i.id}">${i.binding==='拾取后绑定'?'制作材料查价':'制作材料与查价'}</button>`:''}${task?`<button class="text-button" data-acquisition-quest="${i.id}">任务链 · 声望 · /run 查询</button>`:''}</div>`;
}
export const tierQuestButton=stage=>`<button class="outline-button" data-acquisition-tier="${stage}">本阶段完整任务链与 /run 查询</button>`;
const titleOf=(d,id)=>`${d.quests[id]?.name||'任务'} #${id}`;
function prereqMarkup(d,edges){
 const labels={all:'必须全部完成',any:'完成其一',breadcrumb:'可选引导',active:'需要正在进行',guide:'地区引导（依赖关系待核）'};
 return Object.entries(edges||{}).filter(([,ids])=>ids.length).map(([kind,ids])=>`<p class="quest-pre"><b>${kind==='any'&&ids.length===1?'前置任务':labels[kind]||'前置'}：</b>${ids.map(id=>`<a href="#quest-step-${id}" data-quest-jump="${id}">${esc(titleOf(d,id))}</a>`).join('、')}</p>`).join('');
}
function people(refs){return refs?.length?refs.map(r=>`${esc(r.name)}${r.places?.length?' · '+r.places.map(esc).join('／'):''}`).join('；'):'资料未列出，点任务资料查看'}
function requirements(q){
 const c=q.conditions||{},rows=[];
 if(q.minLevel)rows.push(`${q.minLevel} 级起可接`);
 if(c.rep_min)rows.push(`声望门槛：${c.rep_min.name} ${c.rep_min.standing}（总声望 ≥ ${c.rep_min.value.toLocaleString('en-US')}）`);
 if(c.rep_max)rows.push(`声望上限：${c.rep_max.name}，总声望低于 ${c.rep_max.value}`);
 if(c.skill)rows.push(`专业门槛：${c.skill.name} ${c.skill.value}`);
 if(c.classes?.length)rows.push('职业：'+c.classes.join('、'));
 if(c.races?.length)rows.push('种族：'+c.races.join('、'));
 if(c.src_items?.length)rows.push('接取关联物品：'+c.src_items.map(x=>x.name).join('、'));
 if(c.repeatable)rows.push('可重复任务；历史完成标记不一定永久保留');
 return rows.map(s=>`<span class="quest-condition">${esc(s)}</span>`).join('');
}
const commandBox=(command,label='复制 /run')=>`<div class="quest-command"><code>${esc(command)}</code><button class="outline-button" data-quest-copy="${esc(command)}">${label}</button></div>`;
function questStep(d,id,g){
 const q=d.quests[id]||{id,name:'任务资料缺失',url:`https://wuxianwow.com/quest/${id}`},edges=g.edges[id];
 const branch=Object.values(g.edges).some(e=>e.any?.length>1&&e.any.includes(id));
 const optional=Object.values(g.edges).some(e=>e.breadcrumb?.includes(id));const guide=Object.values(g.edges).some(e=>e.guide?.includes(id));
 return `<li id="quest-step-${id}" class="quest-step"><div class="quest-step-title"><h4>${esc(q.name)} <small>#${id}</small></h4><span>${id===g.reward?'领取奖励':guide?'关系待核':optional?'可选引导':branch?'任选分支':'任务步骤'}</span></div><div class="quest-conditions">${requirements(q)}</div>${prereqMarkup(d,edges)}<p><b>接：</b>${people(q.start)}</p><p><b>交：</b>${people(q.end)}</p>${q.zone?`<p class="subtle">任务区域：${esc(q.zone)}</p>`:''}<p class="quest-objective">${esc(q.objective||'任务目标文本暂缺，请点开任务资料核对。')}</p>${q.dungeon?`<p class="quest-extra"><b>副本分区与目标：</b>${esc(q.dungeon)}</p>`:''}${q.extra?`<p class="quest-extra">${esc(q.extra)}</p>`:''}${q.startItems?.length?`<p>起始物品：${q.startItems.map(r=>link(`https://wuxianwow.com/item/${r.id}`,r.name)).join('、')}</p>`:''}<details class="quest-step-command"><summary>查询这一项的执行状态</summary>${commandBox(questCommands([id])[0])}</details>${link(q.url,'任务资料')}</li>`;
}
function chainMarkup(d,g,n){
 const gates=g.steps.map(id=>d.quests[id]).filter(q=>q&&(q.conditions?.rep_min||q.extra&&q.id===8961));
 const commands=questCommands(g.steps);
 return `<section class="quest-chain"><h3>${n===null?'':`途径 ${n+1} · `}${esc(titleOf(d,g.reward))}</h3><p>${g.steps.length} 个任务节点。按前置关系推进；“必须全部”与“完成其一”分别标明，可选引导可跳过。查询命令可包含所有分支，不代表每条都要做。</p>${gates.length?`<div class="quest-gates"><b>这条链的声望要求</b>${gates.map(q=>`<p>${esc(q.name)}：${esc(q.conditions?.rep_min?`${q.conditions.rep_min.name} ${q.conditions.rep_min.standing}，总声望至少 ${q.conditions.rep_min.value.toLocaleString('en-US')}`:q.extra)}</p>`).join('')}</div>`:'<p class="subtle">已查资料未列额外声望门槛；不把完成任务获得的声望视为接取条件。</p>'}${g.missing?.length?'<p class="planner-alert">部分前置资料尚缺，链条不能视为已完整核验。</p>':''}<details class="quest-batch"><summary>分段查询整条链（${commands.length} 条命令）</summary><p>每条单独复制进游戏聊天栏运行，按任务 ID 对照下面的列表。每段不超过 255 字节。</p>${commands.map((c,k)=>commandBox(c,`复制第 ${k+1} 段`)).join('')}</details><ol class="quest-steps">${g.steps.map(id=>questStep(d,id,g)).join('')}</ol></section>`;
}
export function questPanel(d,entry,title,extra=''){
 return `<div class="acquisition-panel"><p class="eyebrow">QUEST JOURNEY · 国服无限服 · 部落</p><h2>${esc(title)}</h2>${entry.warning?`<p class="planner-alert">${esc(entry.warning)}</p>`:''}${extra}<p class="quest-command-help">命令只读取当前角色状态：“已交付”表示已完成交付；“已接未交”包含目标完成但尚未交任务；“未接未交”不代表已经满足接取条件。副本队伍共享进度不会自动算成本角色完成。</p>${entry.chains.map((g,n)=>chainMarkup(d,g,entry.chains.length>1?n:null)).join('')}<details class="quest-evidence"><summary>资料来源与查询说明</summary><p>核对日 ${esc(d.meta.date)} · 国服 ${esc(d.meta.build)}。任务文本来自无限图鉴的服务器缓存；前置关系、NPC 与接取条件结合 Polestar、Questie 临时资料及当前修正，未逐条在国服角色上实跑。新任务隐藏条件可能未被公开数据库记录。</p><p>查询使用无限服 API 手册列出的 C_QuestLog.IsQuestFlaggedCompleted 与 C_QuestLog.IsOnQuest。网站无法读取你的游戏客户端；页面勾选记录与游戏任务状态互不代替。</p>${d.meta.sources.map(([label,url])=>`<p>${link(url,label)}</p>`).join('')}<p>${link('acquisition-attribution.txt','资料署名与原始来源说明')}</p></details><p role="status" class="acquisition-status"></p></div>`;
}
function craftPanel(d,i){
 const recipes=d.crafts[i.id]||[];
 return `<div class="acquisition-panel"><p class="eyebrow">AUCTION HOUSE · PVP · 部落</p><h2>${esc(i.name)}</h2><p>无限图鉴 · 国服无限服 · PVP 部落市场。打开后查看网站最新采集时间、挂单与走势；参考价不保证现在仍有货。</p>${i.binding==='拾取后绑定'?'<p class="quest-extra">成品拾取后绑定，不能从拍卖行购买。以下只查询可交易制作材料。</p>':`<p>${link(auctionUrl(i.id),'查看成品价格与走势')}</p>`}${recipes.length?recipes.map(r=>`<section class="craft-recipe"><h3>${esc(r.name)}${r.rank?` · ${({164:'锻造',165:'制皮',197:'裁缝',202:'工程',333:'附魔',171:'炼金'})[r.skill]||'专业'} ${r.rank}`:''}</h3><ul class="craft-materials">${r.materials.map(m=>`<li><span>${esc(m.name)} <b>×${m.n}</b></span>${m.bound?link(`https://wuxianwow.com/item/${m.id}`,'拾绑材料 · 查看获取'):link(auctionUrl(m.id),'查价')}</li>`).join('')}</ul>${link(`https://wuxianwow.com/recipe/${r.id}`,'配方与专业要求')}</section>`).join(''):`<p>该物品的制作材料暂未缓存。${link(i.itemUrl||`https://wuxianwow.com/item/${i.id}`,'打开国服物品页查看制作配方')}</p>`}<p class="subtle">可购买材料不等于可以使用成品；仍需满足装备注明的专业、分支与等级条件。</p><p role="status" class="acquisition-status"></p></div>`;
}
export function setupAcquisition({db,cls,openModal}){
 ctx={db,cls,openModal};document.getElementById('modal')?.addEventListener('close',()=>{ctx.pending=null;});
 document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-acquisition-quest],[data-acquisition-tier],[data-acquisition-craft],[data-quest-copy],[data-quest-jump]');if(!b)return;
  if(b.dataset.questCopy){
   try{await navigator.clipboard.writeText(b.dataset.questCopy);b.textContent='已复制';}catch{const s=b.closest('.acquisition-panel')?.querySelector('.acquisition-status');if(s)s.textContent='自动复制失败，请选中上面的完整命令复制。';}return;
  }
  if(b.dataset.questJump){e.preventDefault();document.getElementById('quest-step-'+b.dataset.questJump)?.scrollIntoView({block:'center',behavior:'smooth'});return;}
  const token={};ctx.pending=token;
  openModal('获取详情','<p class="subtle" role="status">正在载入获取资料…</p>');
  try{
   const d=await data();if(ctx.pending!==token)return;
   if(b.dataset.acquisitionCraft){const i=db.items[b.dataset.acquisitionCraft];if(i)openModal('材料与拍卖行',craftPanel(d,i));return;}
   if(b.dataset.acquisitionTier){
    const reward=d.tier[cls][Number(b.dataset.acquisitionTier)-1];
    const entry=Object.values(d.items[cls]).find(e=>e.chains.some(g=>g.reward===reward));
    if(entry)openModal('T0.5 任务链',questPanel(d,entry,'T0.5 · 第 '+b.dataset.acquisitionTier+' 阶段'));return;
   }
   const i=db.items[b.dataset.acquisitionQuest];if(!i)return;
   let entry=d.items[cls][i.id];
   if(!entry&&i.custom){const {loadCustomQuestChain}=await import('./quest-live.js?v=20261210-custom-visibility');entry=await loadCustomQuestChain(i,cls,d);if(ctx.pending!==token)return;}
   entry||={chains:[],warning:'此物品的部落任务奖励尚未核实。请从获取依据继续查询。'};
   const extra=i.source.upgrade?`<p class="quest-extra">T0.5 第 ${i.source.upgrade.stage} 阶段：先完成前面的解锁，再准备本阶段底装。德鲁伊部分阶段奖励为专精装备包；已解锁部位按页面说明补购。</p>`:'';
   openModal('任务获取详情',questPanel(d,entry,i.name,extra));
  }catch(err){openModal('获取资料暂不可用',`<p>${esc(err.message)}</p><p>稍后重新点击即可重试，收藏与配装不受影响。</p>`);}
 });
}

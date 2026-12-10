const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const link=(url,label)=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;
export function recommendationDetails(db,id,spec,mode){
 const entry=Object.values(db.rankings[spec]?.[mode]||{}).flat().find(e=>Number(e.id)===Number(id));
 const alt=Object.values(db.handbookAlternatives?.bySpec?.[spec]?.[mode]||{}).flat().find(e=>Number(e.id)===Number(id));
 if((!entry&&!alt)||!db.handbookRefresh)return '';
 const base=entry?.reviewSource||db.references?.[spec],source=base?base.split('#')[0]+(mode==='pvp'?'#lv-60-pvp':'#lv-60'):'';
 const profiles=entry?.handbookProfiles||alt?.profiles;
 return `<details class="recommendation-evidence" style="margin-top:12px;font-size:12px;line-height:1.8"><summary style="cursor:pointer;color:#c7b57c">推荐依据 · ${esc(entry?.label||'手册替换项')} · ${esc(db.handbookRefresh.date)}</summary><p>${esc(entry?.reason||alt.reason)}</p>${alt&&alt.status!=='recommended'&&entry?`<p>${esc(alt.reason)}</p>`:''}${profiles?`<p>WoW Handbook · 60级部落 ${mode.toUpperCase()}：${Object.entries(profiles).map(([profile,rank])=>`${esc(db.handbookAlternatives.profiles[profile])}方案第 ${rank} 项`).join('；')}。${entry?`本站本栏第 ${entry.rank} 项。`:''}</p>`:entry?.handbookRank?`<p>WoW Handbook · 60级部落 ${mode.toUpperCase()} 来源表第 ${entry.handbookRank} 项；本站按获取条件与已核对用途调整后为本栏第 ${entry.rank} 项。</p>`:''}<p>${source?link(source,'查看对应专精资料'):''} · ${link('handbook-refresh.json','逐项更新记录')}${alt?` · ${link('handbook-alternatives.json','全部替换项核对')}`:''}</p></details>`;
}
export function conditionalAlternatives(db,spec,mode,slot,query=''){
 const key=slot.replace(/[12]$/,'');query=query.trim().toLowerCase();
 return (db.handbookAlternatives?.bySpec?.[spec]?.[mode]?.[key]||[]).filter(e=>['conditional','slot-mismatch'].includes(e.status)&&(e.status==='slot-mismatch'||!db.items[e.id]?.localAdded)).filter(e=>{
  const i=db.items[e.id];return i&&(!query||[i.name,i.id,i.source.text,i.source.kind,e.reason].join(' ').toLowerCase().includes(query));
 });
}
export function conditionalAlternativesMarkup(db,spec,mode,slot,query='',wish=new Set(),owned=new Set()){
 const rows=conditionalAlternatives(db,spec,mode,slot,query);if(!rows.length)return '';
 return `<details class="handbook-conditional" style="grid-column:1/-1;margin-top:10px;padding:8px;border:1px dashed #526348;border-radius:4px;font-size:12px" ${query.trim()?'open':''}><summary style="cursor:pointer;color:#c7b57c">手册其他替换项 · ${rows.length} 件有条件限制</summary>${rows.map(e=>{const i=db.items[e.id];return `<article data-handbook-conditional="${i.id}" class="q-${esc(i.quality)}" style="padding:10px 0;border-top:1px solid #35462f"><button class="text-button" data-action="detail" data-id="${i.id}" data-gear-hover="${i.id}" style="display:flex;align-items:center;gap:8px;text-align:left"><img src="assets/${esc(i.icon.split('/').pop())}" width="32" height="32" alt="" loading="lazy"><b>${esc(i.name)}</b></button><p class="subtle" style="margin:6px 0">${esc(e.reason)}</p><div class="character-choice-actions"><button class="text-button" data-action="favorite" data-id="${i.id}" aria-pressed="${wish.has(i.id)}">${wish.has(i.id)?'★ 已收藏':'☆ 收藏'}</button><label class="picker-owned"><input type="checkbox" data-owned="${i.id}" aria-label="${esc(i.name)}：已获得" ${owned.has(i.id)?'checked':''}>已获得</label></div></article>`}).join('')}</details>`;
}
export function handbookReview(db){
 const r=db.handbookRefresh;
 return `<div class="method-content"><h3>推荐范围</h3><p>推荐表核对日：${esc(r.date)}；参考 WoW Handbook 客户端 ${esc(r.build)} 的 60级部落 PVE 与 PVP 独立表。覆盖${Object.keys(db.rankings).length}个专精，${Object.keys(db.rankings).length*2}种用途；已收录 ${Object.keys(db.items).length} 件装备（含条件未满足的后续资料）。</p><p>PVE 来源表仍为团本前装备范围，含可购买或制作的装备；它不是已开放团本的完整毕业榜。单件顺序需结合整套命中、套装、武器组合、唯一装备和获取条件比较，不是你的角色模拟结果。</p><p>已合并“含专属专业装备”与“排除专属专业装备”两种方案的全部替换项；可用项进入候选列表，军衔、来源或栏位受限的条目在选装列表底部折叠展示，仍可查看属性和收藏。</p><h3>当前获取条件</h3><p>官方已于2026年12月10日开放深穴、海加尔峰和奥妮克希亚。依赖可塑自然精华的制作装已解除旧的未开放限制，仍须满足配方、专业与材料条件。精锐军衔装备按第6周最高 R${r.maxRank} 筛选；更高军衔和未核实配方不进入当前推荐。</p><p>${link('https://wow.blizzard.cn/news/24303009/index.html','官方团本开放公告')} · ${link('https://wowforever.wclbox.com/junxian','军衔周表')}</p><h3>取舍与保留</h3><ul>${r.caveats.map(s=>`<li>${esc(s)}</li>`).join('')}</ul><p>PVP 另保留解控饰品；熊坦的防御与正面仇恨备选按已核对用途补充。主动、触发效果不作为常驻属性，缺少的随机后缀和来源不补造。更新不会替换已保存的装备。</p><h3>参考页面</h3>${r.sources.map(([spec,url])=>`<p>${link(url,({cat:'猫德',bear:'熊德',balance:'平衡',resto:'恢复',bm:'野兽控制',mm:'射击',sv:'生存'})[spec]||spec)}</p>`).join('')}<p>${link('handbook-refresh.json','本轮逐项推荐与排除记录')}</p><p>装备属性沿用逐件核对记录；新增装备交叉核对了国服物品资料。推荐表日期不代表所有旧物品和机制都重新进行了游戏内实测。</p></div>`;
}

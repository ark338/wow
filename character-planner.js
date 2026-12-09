import {cleanAlternatives,readPlanningScopes} from './loadout-options-core.mjs';
import {createLoadoutOptions} from './loadout-options.js';
import {itemIcon} from './custom-core.mjs';
import {setupEquipmentHover} from './equipment-tooltip.js';
import {formPanel} from './form-panel.js';
import {formDefaults,cleanFormSettings} from './form-core.mjs';
import {SLOTS,slotType,total,delta,round,makeDefault,evaluate} from './hit-core.mjs';
import {emptyLoadout,cleanLoadout,equipItem,itemChoices} from './character-core.mjs';

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const names={cat:'猫德',bear:'熊德',balance:'平衡',resto:'恢复'};
const icons={cat:'ability_druid_catform',bear:'ability_racial_bearform',balance:'spell_nature_starfall',resto:'spell_nature_healingtouch'};
const statNames={Strength:'力量',Agility:'敏捷',Stamina:'耐力',Intellect:'智力',Spirit:'精神',Armor:'装备护甲',Hit:'命中','Melee Hit':'近战专属命中','Spell Hit':'法术专属命中', 'Critical Strike':'通用暴击','Physical Critical Strike':'额外物理暴击','Spell Critical Strike':'额外法术暴击',Haste:'急速',Dodge:'躲闪',Defense:'防御','Attack Power':'攻击强度','Weapon DPS':'武器每秒伤害','Weapon Damage':'装备额外武器伤害','Spell Power':'法术强度',Healing:'治疗效果','Mana per 5 sec':'每 5 秒回蓝','Health per 5 sec':'每 5 秒回血','Expertise Rating':'精准等级',Expertise:'精准','Spell Penetration':'法术穿透','Arcane Damage':'奥术伤害','Nature Damage':'自然伤害','Fire Damage':'火焰伤害','Arcane Resistance':'奥术抗性','Fire Resistance':'火焰抗性','Frost Resistance':'冰霜抗性','Nature Resistance':'自然抗性','Shadow Resistance':'暗影抗性'};
const groups=[['基础属性',['Strength','Agility','Stamina','Intellect','Spirit']],['物理与防御',['Armor','Attack Power','Hit','Melee Hit','Spell Hit','Critical Strike','Physical Critical Strike','Spell Critical Strike','Haste','Dodge','Defense','Expertise Rating','Expertise','Weapon DPS','Weapon Damage']],['法术与恢复',['Spell Power','Healing','Mana per 5 sec','Health per 5 sec','Spell Penetration','Arcane Damage','Nature Damage','Fire Damage']],['抗性',['Arcane Resistance','Fire Resistance','Frost Resistance','Nature Resistance','Shadow Resistance']]];
const percentages=new Set(['Hit','Melee Hit','Spell Hit','Critical Strike','Physical Critical Strike','Spell Critical Strike','Haste','Dodge','Expertise']);
const fmt=(k,v)=>`${round(v)}${percentages.has(k)?'%':''}`;
const difference=(k,v)=>`${v>0?'+':''}${round(v)}${percentages.has(k)?' 个百分点':''}`;
const icon=i=>itemIcon(i);
const left=['Head','Neck','Shoulder','Back','Chest','Wrist'];
const right=['Hands','Waist','Legs','Feet','Finger1','Finger2','Trinket1','Trinket2'];

export function createCharacterPlanner(db,hd,{toast,tooltip,openHit,getOwned=()=>new Set(),routes={items:{},encounters:{},bases:{}},showDetail}){
 const root=document.querySelector('#character-panel');
 let spec='bear',mode='pve',plan,selected='Head',query='',filter='all',undo=null;
 const hover=setupEquipmentHover(root,{renderItem:id=>tooltip(db.items[id]||routes.baseItems?.[id],false,plan.current).replace('<div class="tooltip-name">',`<p class="equipment-tooltip-note">${Object.values(plan.current).includes(id)?'已装备':'未装备 · 套装按当前穿戴计算'}</p><div class="tooltip-name">`)});
 const key=()=>`druid-character-v1-${spec}-${mode}`;
 const slotName=s=>db.slots[slotType(s)]+(/[12]$/.test(s)?' '+s.slice(-1):'');
 const allowed=(slot,id)=>!!db.items[id]&&!db.items[id].future&&!db.items[id].sourcePending&&(!db.items[id].classes?.length||db.items[id].classes.includes('druid'))&&hd.items[id]?.slot===slotType(slot);
 const planningScopes=()=>readPlanningScopes(localStorage,{cls:'druid',names,spec,mode,activePlan:plan,normalize:raw=>{const current=cleanLoadout(raw.current,db,hd);return {current,alternatives:cleanAlternatives(raw.alternatives,current,SLOTS,allowed)};}});
 const choices=createLoadoutOptions({root,db,slots:SLOTS,slotName,allowed,getPlan:()=>plan,cls:'druid',getPlanningScopes:planningScopes,getOwned,meta:routes,onDetail:showDetail,toast,render,onSelect:slot=>{selected=slot;query='';render(true);root.querySelector('#character-picker-title')?.focus({preventScroll:true});},onAlternatives:next=>{undo=structuredClone(plan);plan.alternatives=next;save();render();},onEquip:(slot,id)=>{selected=slot;const r=equipItem(plan.current,slot,id,db,hd);if(r.errors.length)toast(r.errors.join('；'));else change(r.next,`已换上 ${db.items[id].name}${r.removed.length?'；已卸下 '+r.removed.map(slotName).join('、'):''}`);}});
 const settings=()=>({purpose:spec==='resto'?'healing':spec==='balance'?'spell':'melee',target:mode==='pvp'?'player':'level62',talent:0,external:0,customCap:6,locks:[]});
 function save(){try{localStorage.setItem(key(),JSON.stringify(plan))}catch{toast('浏览器暂时无法保存，本次配装仍可使用。')}}
 function load(){
  plan={current:emptyLoadout(),baseline:null,label:'自定义配装',form:formDefaults(spec),alternatives:{}};
  try{const old=JSON.parse(localStorage.getItem(key())||'null');if(old?.current){plan.current=cleanLoadout(old.current,db,hd);plan.baseline=old.baseline?cleanLoadout(old.baseline,db,hd):null;plan.label=typeof old.label==='string'?old.label:'自定义配装';plan.form=cleanFormSettings(old.form||{},spec);plan.alternatives=cleanAlternatives(old.alternatives,plan.current,SLOTS,allowed)}}catch{}
 }
 function change(next,message,label='自定义配装'){
  undo=structuredClone(plan);plan.alternatives=choices.afterEquip(next);plan.current=next;plan.label=label;save();render();if(message)toast(message);
 }
 function slotButton(slot){
  const i=db.items[plan.current[slot]],blocked=slot==='Off Hand'&&hd.items[plan.current.Weapon]?.twoHand;
  return choices.wrap(slot,`<button class="paper-slot ${i?'q-'+esc(i.quality):'paper-empty'} ${selected===slot?'selected':''}" data-character-slot="${slot}" ${i?`data-gear-hover="${i.id}"`:""} aria-pressed="${selected===slot}" aria-label="选择${slotName(slot)}${i?'：'+esc(i.name):'：未装备'}"><span class="paper-icon">${i?`<img src="${icon(i)}" alt="" width="44" height="44">`:`<span aria-hidden="true">${slot.startsWith('Finger')?'○':slot.startsWith('Trinket')?'◇':slot==='Weapon'?'†':slot==='Relic'?'✦':'⌑'}</span>`}</span><span class="paper-slot-name"><small>${slotName(slot)}</small><b>${i?esc(i.name):blocked?'双手武器占用':'点击选择'}</b></span></button>`);
 }
 function portrait(){return `<div class="paper-portrait" aria-hidden="true"><div class="portrait-ring"></div><svg viewBox="0 0 260 450"><defs><linearGradient id="cloak" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#60806a"/><stop offset=".45" stop-color="#263b32"/><stop offset="1" stop-color="#0b1916"/></linearGradient></defs><ellipse cx="130" cy="417" rx="88" ry="15" fill="#060f0b"/><g stroke="#7e9272" stroke-width="1.5" stroke-linejoin="round"><path d="M102 81 79 61 65 27 64 66 89 103M158 81 181 61 195 27 196 66 171 103" fill="#8b9071"/><path d="m106 100 24-17 24 17 10 41-18 22h-32l-18-22z" fill="#4a5c4b"/><path d="M95 148 51 173 32 237 56 251 73 210 59 340 35 408 106 414 129 376 155 414 226 408 201 340 187 210 204 251 228 237 209 173 165 148 130 178Z" fill="url(#cloak)"/><path d="m51 173 41-27 12 44-27 25-42-14zM209 173l-41-27-12 44 27 25 42-14z" fill="#3c5645"/><path d="m91 201 39 26 39-26-12 59 26 137-53-34-53 34 26-137z" fill="#2f493c"/><path d="m83 270 47 13 47-13-5 17-42 13-42-13z" fill="#8c7e50"/><path d="m130 227 0 40m-12-22 12-10 12 10-12 12z" fill="#b6aa74"/><path d="m27 245-2 165m0-165-14-27 14-25 14 25z" fill="#697a57"/></g><path d="m108 120 13 3m18 0 13-3" stroke="#c9edac" stroke-width="3"/><path d="m118 144 12 22 12-22" fill="#829775"/></svg><span class="portrait-caption">德鲁伊 · 造型示意</span></div>`}
 function statPanel(result){
  const before=plan.baseline?total(plan.baseline,hd).stats:null;
  const rows=groups.map(([title,keys])=>`<div class="character-stat-group"><h4>${title}</h4>${keys.filter(k=>['Strength','Agility','Stamina','Intellect','Spirit','Armor','Hit','Attack Power','Spell Power','Healing'].includes(k)||result.stats[k]||before?.[k]).map(k=>{const n=result.stats[k]||0,d=round(n-(before?.[k]||0));return `<div class="character-stat" data-character-stat="${k}"><span>${statNames[k]}</span><b>${fmt(k,n)}</b>${before?`<small class="${d>0?'positive':d<0?'negative':'subtle'}">${d?difference(k,d):'—'}</small>`:''}</div>`}).join('')}</div>`).join('');
  return `<aside class="character-stats"><div class="character-panel-title"><div><p class="eyebrow">EQUIPMENT BONUS</p><h3>装备属性加成</h3></div><span class="character-live">实时</span></div><p class="character-stat-caption">${before?'右列：相对比较基准的变化':'装备＋可计算的常驻套装加成'}</p>${rows}<p class="character-stat-footnote">百分比为装备直接加成。物理／法术限定暴击另列，加在通用暴击之上；力量、敏捷未折算为攻强或暴击。武器 DPS 为原始值。</p></aside>`;
 }
 function setsPanel(result){
  const ids=new Set(Object.values(plan.current));
  const sets=hd.sets.map(s=>({s,count:s.items.filter(id=>ids.has(id)).length})).filter(x=>x.count);
  return `<section class="character-sets"><h3>套装效果 <small>${result.active.length} 项已激活</small></h3>${sets.length?sets.map(({s,count})=>`<div class="character-set-row"><span class="set-hover" role="button" tabindex="0" aria-expanded="false" data-set-id="${s.id}" data-set-count="${count}">${esc(s.name)} · ${count} 件</span><span class="set-thresholds">${[...new Set(s.bonuses.map(b=>b[0]))].map(n=>`<span class="${count>=n?'is-active':''}">${n} 件</span>`).join('')}</span></div>`).join(''):'<p class="subtle">选择套装部件后，这里会显示件数和已激活效果。</p>'}<p class="character-help">悬停或点按虚线名称查看完整效果。狂野之心四系分支合并计数；触发与条件效果保留原文。</p></section>`;
 }
 function picker(){
  const current=db.items[choices.selectedId(selected)];
  return `<section class="character-picker" aria-label="选择装备"><div class="character-picker-heading"><div><p class="eyebrow">CHOOSE YOUR EQUIPMENT</p><h3 id="character-picker-title" tabindex="-1">选择${slotName(selected)} · ${choices.label}</h3></div><button class="text-button" data-character-action="remove" ${!current?'disabled':''}>${choices.target?'清除备选':'卸下'}</button></div>${choices.tabs(selected)}<div class="character-picker-filters"><label class="search"><span aria-hidden="true">⌕</span><input type="search" data-character-search aria-label="搜索候选装备" placeholder="装备名、Boss、来源或 ID" value="${esc(query)}"></label><label><span class="sr-only">候选范围</span><select data-character-filter><option value="all">所有已收录当前装备</option><option value="recommended">本专精 ${mode.toUpperCase()} 推荐</option></select></label></div><div class="character-current-item">${current?`<button class="character-current-button q-${esc(current.quality)}" data-action="detail" data-id="${current.id}" data-gear-hover="${current.id}" aria-label="${choices.label}：${esc(current.name)}，查看属性与来源"><img src="${icon(current)}" alt="" width="30" height="30"><span><small>${choices.label} · 悬停看属性</small><b>${esc(current.name)}</b></span><span aria-hidden="true">↗</span></button>`:`<p class="character-help">${choices.target?'此备选尚未设置，点击候选即可保存。':'此栏未装备 · 悬停图标看属性，点击装备即可换上'}</p>`}</div><div class="character-picker-body"><p class="character-help" id="character-choice-count"></p><div class="character-choices" role="group" aria-label="可选装备"></div></div></section>`;
 }
 function renderChoices(){
  const recommended=new Map((db.rankings[spec][mode][slotType(selected)]||[]).map(e=>[e.id,e]));
  const ids=itemChoices(selected,spec,mode,db,hd).filter(id=>{const i=db.items[id];return (filter!=='recommended'||recommended.has(id))&&(!query||[i.name,id,i.source.text,i.source.kind,i.source.route?.location,i.source.route?.detail].join(' ').toLowerCase().includes(query.toLowerCase()))});
  root.querySelector('#character-choice-count').textContent=`${ids.length} 件候选 · 推荐在前，其余按物品等级排列`;
  root.querySelector('.character-choices').innerHTML=ids.map(id=>{
   const i=db.items[id],on=choices.selectedId(selected)===id,attempt=equipItem(plan.current,selected,id,db,hd),rank=recommended.get(id),s=hd.items[id].stats;
   const changes=delta(total(plan.current,hd).stats,total(attempt.next,hd).stats);
   const preview=['Armor','Stamina','Hit',spec==='balance'?'Spell Power':spec==='resto'?'Healing':'Attack Power','Agility','Intellect'].filter(k=>changes[k]).slice(0,3).map(k=>`${statNames[k]} ${difference(k,changes[k])}`).join(' · ');
   return `<article class="character-choice ${on?'equipped':''} q-${esc(i.quality)}"><div class="character-choice-main"><button class="item-icon" data-action="detail" data-id="${id}" data-gear-hover="${id}" aria-label="查看${esc(i.name)}属性"><img src="${icon(i)}" alt="" loading="lazy" width="40" height="40"></button><div><b>${esc(i.name)}</b><small>${rank?`本专精参考 #${rank.rank}`:'跨专精备选'}${s.Hit?' · 命中 '+fmt('Hit',s.Hit):''}${i.incompleteStats?' · 随机后缀未计入':''}</small><p title="${esc(i.source.route?.location||i.source.text)}">${esc(i.source.text)}</p></div><button class="character-equip" data-character-equip="${id}" ${on||(choices.target?plan.current[selected]===id:attempt.errors.length)?'disabled':''}>${on?(choices.target?'已选择':'已装备'):(choices.target?'设为'+choices.label:'装备')}</button></div>${!choices.target&&!on&&preview?`<p class="character-choice-delta">换上后：${preview}</p>`:''}${!choices.target&&attempt.errors.length?`<p class="character-choice-conflict">${attempt.errors.map(esc).join('；')}</p>`:''}</article>`;
  }).join('')||'<p class="character-help">没有匹配的装备，试试其他关键词或候选范围。</p>';
 }
 function render(resetChoices=false){
  const choiceScroll=resetChoices?0:root.querySelector('.character-choices')?.scrollTop||0;
  hover.hide();
  const optionsOpen=!!root.querySelector('[data-form-options]')?.open;const explanationOpen=!!root.querySelector('.form-explanation')?.open;
  const result=evaluate(plan.current,settings(),db,hd),count=Object.values(plan.current).filter(Boolean).length;
  root.innerHTML=`<div class="planner-heading"><div><p class="eyebrow">THE CHARACTER SHEET</p><h2>角色配装</h2><p class="subtle">${names[spec]} · ${mode.toUpperCase()} · 悬停图标看属性与套装 · 点击装备栏选装</p></div><span class="planner-private">四系 × PVE / PVP 独立保存于此浏览器</span></div><div class="character-toolbar"><button class="outline-button" data-character-action="example">载入推荐示例</button><button class="outline-button" data-character-action="baseline">设为比较基准</button><button class="text-button" data-character-action="import-hit">导入命中页拟换装</button><button class="text-button" data-character-action="open-hit">送到命中页比较</button><div class="character-toolbar-end"><button class="text-button" data-character-action="undo" ${!undo?'disabled':''}>撤销上一步</button><button class="text-button" data-character-action="clear">清空穿戴</button></div></div><div class="character-layout"><section class="paperdoll"><div class="paper-heading"><img src="assets/${icons[spec]}.jpg" alt="" width="42" height="42"><div><h3>${names[spec]} <span>60 级 · 部落</span></h3><p>${esc(plan.label)} · ${count} 个栏位已装备</p></div><span class="paper-mode">${mode.toUpperCase()}</span></div><div class="paper-body"><div class="paper-left">${left.map(slotButton).join('')}</div>${portrait()}<div class="paper-right">${right.map(slotButton).join('')}</div><div class="paper-weapons">${['Weapon','Off Hand','Relic'].map(slotButton).join('')}</div></div>${setsPanel(result)}</section>${statPanel(result)}${picker()}</div><p class="character-calculation-note"><strong>装备属性栏保留原始加成，形态结果见下方。</strong>原始加成已计入可解析的常驻套装数值，不叠加下方的角色、形态和天赋参数。下方单独估算牛头人变形后的护甲与生命；法强与治疗加成仍分别列出，未折算最终治疗量。空栏或未收录装备会使统计不完整。</p>${result.warnings.length?`<div class="planner-template-warning">${result.warnings.map(esc).join('<br>')}</div>`:''}${formPanel(plan,db,hd,optionsOpen)}${choices.planning()}<details class="character-effects"><summary>已选装备的效果原文 · 主动、触发与条件效果</summary><p class="character-help">下列原文同时可能包含已计入面板的常驻数值，不要再次相加。无法折算的倍率、技能加成和触发效果只在这里展示。</p>${SLOTS.filter(s=>plan.current[s]).map(s=>{const i=db.items[plan.current[s]];const lines=[['equip','装备'],['use','使用'],['onHit','击中时可能']].flatMap(([k,label])=>(i[k]||[]).map(t=>`${label}：${t}`));return lines.length?`<article><button class="text-button q-${esc(i.quality)}" data-action="detail" data-id="${i.id}">${esc(i.name)}</button>${lines.map(t=>`<p>${esc(t)}</p>`).join('')}</article>`:''}).join('')||'<p class="character-help">尚未选择带特效的装备。</p>'}</details><p class="character-help">同物品 ID 的戒指／饰品暂不双戴；唯一装备按资料检查。专业、声望和任务资格请在详情中确认。套装阈值与数值沿用本手册当前版本数据。</p>`;
  root.querySelector('[data-character-filter]').value=filter;root.querySelectorAll('select[data-form-setting]').forEach(el=>el.value=String(plan.form[el.dataset.formSetting]));root.querySelector('.form-explanation').open=explanationOpen;renderChoices();root.querySelector('.character-choices').scrollTop=choiceScroll;choices.mount();
 }
 root.addEventListener('input',e=>{if(e.target.hasAttribute('data-character-search')){query=e.target.value.trim();renderChoices()}});
 root.addEventListener('change',e=>{if(e.target.dataset.formSetting){const field=e.target.dataset.formSetting;undo=structuredClone(plan);plan.form=cleanFormSettings({...plan.form,[field]:e.target.value},spec);save();render();root.querySelector(`[data-form-setting="${field}"]`)?.focus({preventScroll:true});return}if(e.target.hasAttribute('data-character-filter')){filter=e.target.value;renderChoices()}});
 root.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.characterSlot){choices.normal();selected=b.dataset.characterSlot;query='';render(true);root.querySelector('#character-picker-title').focus({preventScroll:true});if(window.innerWidth<1100)root.querySelector('.character-picker').scrollIntoView({block:'start',behavior:'auto'});return;}
  if(b.dataset.characterEquip){const id=+b.dataset.characterEquip;if(choices.select(selected,id))return;const r=equipItem(plan.current,selected,id,db,hd);if(r.errors.length){toast(r.errors[0]);return}change(r.next,`已装备${db.items[id].name}${r.removed.length?'；已自动卸下'+r.removed.map(slotName).join('、'):''}`);root.querySelector(`[data-character-slot="${selected}"]`).focus({preventScroll:true});if(window.innerWidth<1100)root.querySelector('.paperdoll').scrollIntoView({block:'start',behavior:'auto'});return;}
  const action=b.dataset.characterAction;if(!action)return;
  if(action==='remove'){if(choices.remove(selected))return;change({...plan.current,[selected]:0},'已卸下此栏装备');return}
  if(action==='example'){change(makeDefault(spec,mode,db,hd),'已载入候选表示例，请按实际装备替换。','推荐示例 · 请按实际装备替换');return}
  if(action==='clear'){change(emptyLoadout(),'已清空装备，可撤销。');return}
  if(action==='baseline'){undo=structuredClone(plan);plan.baseline={...plan.current};save();render();toast('比较基准已保存；之后换装会显示属性增减。');return}
  if(action==='undo'&&undo){const previous=undo;undo=null;plan=previous;save();render();toast('已撤销上一步。');return}
  if(action==='import-hit'){
   let old;try{old=JSON.parse(localStorage.getItem(`druid-hit-v2-${spec}-${mode}`)||'null')}catch{}
   if(!old?.draft){toast('命中页还没有保存的拟换装，请先在那里调整配装。');return}
   const next=cleanLoadout(old.draft,db,hd),skipped=SLOTS.filter(s=>old.draft[s]&&!next[s]);
   change(next,skipped.length?'已导入；有冲突或不在当前资料中的装备已跳过。':'已导入命中页拟换装。','从命中页导入');return;
  }
  if(action==='open-hit'){
   try{let old=JSON.parse(localStorage.getItem(`druid-hit-v2-${spec}-${mode}`)||'null');old={base:plan.baseline||{...plan.current},draft:{...plan.current},settings:old?.settings||settings()};localStorage.setItem(`druid-hit-v2-${spec}-${mode}`,JSON.stringify(old));openHit();toast('已载入命中页：基准为原配装，当前为拟换装。')}catch{toast('浏览器无法保存，请检查存储权限。')}
  }
 });
 return {refresh:()=>render(),hideTooltip:()=>{hover.hide();choices.close();},show(newSpec,newMode){if(!plan||spec!==newSpec||mode!==newMode){spec=newSpec;mode=newMode;undo=null;query='';filter='all';choices.reset();load();render(true);return}render()}};
}

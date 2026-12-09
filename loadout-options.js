import {esc,itemIcon} from './custom-core.mjs';
import {CHOICE_LABELS,PLANNING_KEYS,validPlanningSelection,plannedItems,mergePlannedItems,setAlternative,alternativesAfterEquip} from './loadout-options-core.mjs';
import {buildRoutes} from './routes-core.mjs';
import {acquisitionActions} from './acquisition-ui.js?v=20261209-workspace';
const categories={all:'全部来源',dungeon:'副本',quest:'任务',other:'制造／兑换等'};
const routes={main:'常规线路',optional:'非常规线路',tribute:'贡品路线',unknown:'路线待核'};
const types={normal:'普通首领',rare:'稀有刷新',summon:'需召唤',trigger:'触发事件',random:'随机事件',chest:'宝箱',trash:'小怪',objective:'任务目标',turnin:'副本内接交',unknown:'类型待核'};
const safeLink=(url,name)=>url?`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(name)}</a>`:'';
export function createLoadoutOptions({root,db,slots,slotName,allowed,getPlan,cls,getPlanningScopes,getOwned=()=>new Set(),meta={items:{},encounters:{},bases:{}},onDetail,onAlternatives,onEquip,onSelect,render,toast=()=>{}}){
 let target=0,openSlot=null,category='all',includedChoices=new Set([0,1,2]),hideOwned=false,opened=new Map(),includedScopes=null;
 try{const saved=JSON.parse(localStorage.getItem(PLANNING_KEYS[cls])||'null');if(validPlanningSelection(saved,cls)){includedScopes=saved.scopes===null?null:new Set(saved.scopes);includedChoices=new Set(saved.choices);}}catch{}
 function saveSelection(){try{localStorage.setItem(PLANNING_KEYS[cls],JSON.stringify({scopes:includedScopes===null?null:[...includedScopes],choices:[...includedChoices]}));}catch{toast('规划选择暂时无法保存，请检查浏览器存储空间。');}}
 const plan=()=>getPlan(),selectedId=slot=>target?plan().alternatives?.[slot]?.[target-1]||0:plan().current[slot]||0;
 const image=i=>`<img src="${esc(itemIcon(i))}" width="34" height="34" alt="" loading="lazy">`;
 function close(focus=false){const s=openSlot;openSlot=null;root.querySelector('.loadout-popover')?.remove();root.querySelectorAll('[data-loadout-arrow]').forEach(b=>b.setAttribute('aria-expanded','false'));if(focus&&s)root.querySelector(`[data-loadout-arrow="${s}"]`)?.focus({preventScroll:true});}
 function begin(slot,n){target=n;close();onSelect(slot);}
 function assign(slot,id){try{onAlternatives(setAlternative(plan().alternatives,plan().current,slot,target-1,id,slots,allowed));toast(id?`已保存为${CHOICE_LABELS[target]}；当前穿戴未改变`:'已清除此备选');}catch(e){toast(e.message);}}
 function wrap(slot,button){const count=(plan().alternatives?.[slot]||[]).filter(Boolean).length;return `<div class="loadout-slot-wrap">${button}<button class="loadout-slot-arrow" data-loadout-arrow="${slot}" aria-label="${esc(slotName(slot))}：展开换装备选${count?'，已保存 '+count+' 件':''}" aria-expanded="${openSlot===slot}" aria-controls="loadout-popover"><span aria-hidden="true">▸</span>${count?`<small>${count}</small>`:''}</button></div>`;}
 function tabs(slot){return `<div class="loadout-target-tabs" role="group" aria-label="选择要修改的配装位置">${CHOICE_LABELS.map((s,n)=>`<button data-loadout-target="${n}" data-loadout-slot="${slot}" aria-pressed="${target===n}">${s}</button>`).join('')}</div><p class="loadout-target-help">${target?`正在设置${CHOICE_LABELS[target]}，选择后不会改变属性。`:'点击候选可立即换上；备选可留作尚未获得的目标。'}</p>`;}
 function popover(){
  const slot=openSlot;if(!slot)return;root.querySelector('.loadout-popover')?.remove();const trigger=root.querySelector(`[data-loadout-arrow="${slot}"]`);if(!trigger){close();return;}
  const ids=[plan().current[slot],...(plan().alternatives?.[slot]||[0,0])],owned=getOwned();
  const row=(id,n)=>{const i=db.items[id];return `<div class="loadout-pop-row ${i?'q-'+esc(i.quality):''}">${i?`<button class="loadout-pop-item" ${n===0?`data-loadout-detail="${i.id}"`:`data-loadout-equip="${i.id}" data-loadout-slot="${slot}"`} data-gear-hover="${i.id}">${image(i)}<span><small>${CHOICE_LABELS[n]} · ${owned.has(i.id)?'已获得':'未标记获得'}</small><b>${esc(i.name)}</b></span></button>`:`<span class="loadout-pop-empty">${CHOICE_LABELS[n]} · 未设置</span>`}<button class="text-button" data-loadout-target="${n}" data-loadout-slot="${slot}">${i?'更改':'选择'}</button>${n&&i?`<button class="loadout-clear" data-loadout-clear="${n}" data-loadout-slot="${slot}" aria-label="清除${CHOICE_LABELS[n]}">×</button>`:''}</div>`;};
  const bag=[...owned].filter(id=>db.items[id]&&allowed(slot,id)&&!ids.includes(id));
  const div=document.createElement('div');div.id='loadout-popover';div.className='loadout-popover';div.setAttribute('role','dialog');div.setAttribute('aria-label',slotName(slot)+'换装备选');
  div.innerHTML=`<div class="loadout-pop-heading"><b>${esc(slotName(slot))} · 换装备选</b><button data-loadout-close aria-label="关闭换装备选">×</button></div><p>点击装备可模拟换上；悬停查看当前套装状态。</p>${ids.map(row).join('')}<h4>其他已获得装备 <small>按你的获得标记</small></h4><div class="loadout-bag">${bag.map(id=>{const i=db.items[id];return `<button class="loadout-bag-item q-${esc(i.quality)}" data-loadout-equip="${id}" data-loadout-slot="${slot}" data-gear-hover="${id}">${image(i)}<span>${esc(i.name)}</span></button>`}).join('')||'<p>此栏暂无其他已标记获得的装备。</p>'}</div><button class="text-button" data-loadout-target="0" data-loadout-slot="${slot}">查看全部候选</button>`;
  root.append(div);trigger.setAttribute('aria-expanded','true');
  const rect=trigger.getBoundingClientRect(),width=Math.min(360,window.innerWidth-20);div.style.width=width+'px';div.style.left=Math.max(10,Math.min(window.innerWidth-width-10,rect.left+rect.width/2-width/2))+'px';div.style.maxHeight=Math.max(180,window.innerHeight-24)+'px';
  const height=div.getBoundingClientRect().height;div.style.top=Math.max(12,Math.min(rect.bottom+7,window.innerHeight-height-12))+'px';
 }
 function planning(){
  root.querySelectorAll('[data-loadout-group]').forEach(el=>opened.set(el.dataset.loadoutGroup,el.open));
  const scopes=getPlanningScopes(),scopeIds=includedScopes??new Set(scopes.filter(s=>s.isCurrent).map(s=>s.id)),selectedScopes=scopes.filter(s=>scopeIds.has(s.id)),roles=mergePlannedItems(scopes,slots,{scopeIds,choices:includedChoices}),owned=getOwned();
  const emptyScopes=selectedScopes.filter(s=>!plannedItems(s.plan,slots).size);
  const scopeSelector=`<div class="loadout-scope-options"><div class="loadout-scope-heading"><h3>合并哪些专精配装</h3><button class="text-button" data-loadout-current-only>只看当前配装</button></div><div class="loadout-scope-groups" tabindex="0" aria-label="PVE 与 PVP 配装，窄屏可左右滚动">${['pve','pvp'].map(m=>`<div class="loadout-scope-row" role="group" aria-label="${m.toUpperCase()} 配装"><b>${m.toUpperCase()}</b>${scopes.filter(s=>s.mode===m).map(s=>{const count=plannedItems(s.plan,slots).size;return `<label><input type="checkbox" data-loadout-scope="${s.id}" ${scopeIds.has(s.id)?'checked':''} aria-label="${esc(s.label)}"><span>${esc(s.label)}<small>${count?count+' 件装备与备选':'未设置装备'}${s.isCurrent?' · 当前编辑':''}</small></span></label>`}).join('')}</div>`).join('')}</div><p>PVE 与 PVP 分别保存。读取各专精已保存的配装，勾选仅影响下方获取路线。属性与套装悬停仍按上方当前编辑的配装计算。</p></div>`;
  const model=buildRoutes(db,meta,roles.keys(),{owned,hideOwned,category,includeBases:true});
  const fullModel=hideOwned?buildRoutes(db,meta,roles.keys(),{owned,category,includeBases:true}):model,fullGroups=new Map(fullModel.groups.map(g=>[g.key,g]));
  const progress=ids=>{const unique=[...new Set(ids.map(Number))];return unique.filter(id=>owned.has(id)).length+'/'+unique.length;};
  const groupProgress=g=>{const full=fullGroups.get(g.key)||g;return `已获得 <span data-loadout-target-progress>${progress(full.ids)}</span> 件目标${full.baseIds.length?` · T0 底装 <span data-loadout-base-progress>${progress(full.baseIds)}</span> 种`:''}`;};
  function itemRow(e){
   const base=e.acquisitionId?e.base:null,id=base?.id||e.id,i=db.items[id]||meta.baseItems?.[id];if(!i)return '';
   const targets=base?e.targets.map(t=>t.id):[e.id],labels=[...new Set(targets.flatMap(id=>(roles.get(id)||[]).map(r=>`${r.scopeLabel} · ${slotName(r.slot)} · ${CHOICE_LABELS[r.choice]}`)))];
   const s=i.source||{},u=base?null:s.upgrade;
   return `<div class="loadout-plan-item q-${esc(i.quality)} ${owned.has(id)?'is-owned':''}" data-item-card="${id}" data-planned-item="${id}"><button class="loadout-plan-name" data-loadout-detail="${id}" data-gear-hover="${id}">${image(i)}<span><b>${esc(i.name)}</b><small>${esc(base?'T0 共用底装 · '+labels.join('、'):labels.join('、'))}</small></span></button><div class="loadout-plan-source"><p>${esc(base?base.detail:e.relation==='quest'?`${e.questStep?.name||e.quest?.name||'任务步骤'}：${e.questStep?.text||e.quest?.chain||s.text}`:s.text)}</p>${base?`<p>用于：${targets.map(id=>esc(db.items[id]?.name||id)).join('、')}。同一底装已合并，不重复计数。</p>`:''}${e.relation==='quest'?'<p class="loadout-indirect">此处完成任务步骤，装备需交任务领取。</p>':''}${u?`<p>T0.5 第 ${u.stage} 阶段 · 底装 ${esc(u.prerequisite.name)}；先完成前序阶段。</p>`:''}${s.professional?`<p>专业要求：${esc(s.professional)}</p>`:''}${i.requiredSkill?`<p>使用要求：${esc(typeof i.requiredSkill==='object'?JSON.stringify(i.requiredSkill):i.requiredSkill)}</p>`:''}${s.currency?`<p>需要 ${s.currency} 枚雷亚尔</p>`:''}${s.rank?`<p>军衔 R${s.rank}</p>`:''}${i.binding?`<p class="subtle">${esc(i.binding)}</p>`:''}${base?safeLink(base.url,'底装获取依据'):''}${acquisitionActions(i)}</div><div class="loadout-plan-actions"><label><input type="checkbox" data-owned="${id}" ${owned.has(id)?'checked':''}>已获得</label>${!base?`<button class="text-button" data-loadout-detail="${id}">完整属性与条件</button>`:''}</div></div>`;
  }
  const groups=model.groups.map((g,n)=>`<details class="loadout-plan-group" data-loadout-group="${esc(g.key)}" ${opened.has(g.key)?opened.get(g.key)?'open':'':n===0?'open':''}><summary><span>${esc(g.destination)}</span><small>${groupProgress(g)}</small></summary>${g.encounters.map(b=>`<section class="loadout-plan-boss"><h4>${esc(b.title)}${b.encounter?`<small>${routes[b.encounter.route]||'路线待核'} · ${types[b.encounter.type]||'类型待核'}</small>`:''}</h4>${b.encounter?`<p class="loadout-boss-note">${esc(b.encounter.location)} · ${esc(b.encounter.note)}</p>`:''}${b.entries.map(itemRow).join('')}</section>`).join('')}</details>`).join('');
  return `<section class="loadout-acquisition" aria-label="配装与备选获取规划"><div class="loadout-plan-heading"><div><p class="eyebrow">GEAR ACQUISITION PLAN</p><h2>配装与备选 · 获取规划</h2><p>已勾选 ${selectedScopes.length} 套配装，合并 ${roles.size} 件装备与备选，不需要另行收藏。已穿戴是模拟状态，实际拥有以“已获得”标记为准。</p></div></div>${scopeSelector}<div class="loadout-plan-filters"><div role="group" aria-label="配装规划来源">${Object.entries(categories).map(([key,label])=>`<button data-loadout-category="${key}" aria-pressed="${category===key}">${label} <small>${model.categories[key]}</small></button>`).join('')}</div><div class="loadout-choice-options" role="group" aria-label="纳入规划的装备顺位"><span>纳入装备</span>${CHOICE_LABELS.map((s,n)=>`<label><input type="checkbox" data-loadout-choice="${n}" ${includedChoices.has(n)?'checked':''}>${s}</label>`).join('')}</div><label><input type="checkbox" data-loadout-hide-owned ${hideOwned?'checked':''}>隐藏已获得</label></div>${emptyScopes.length?`<p class="loadout-plan-empty-scopes">${emptyScopes.map(s=>esc(s.label)).join('、')} 尚未设置装备，暂未贡献目标。</p>`:''}<p class="loadout-plan-count" role="status">当前目标已获得 ${progress(fullModel.visibleIds)} 件${fullModel.visibleBaseIds.length?' · T0 底装已获得 '+progress(fullModel.visibleBaseIds)+' 种':''}；当前显示 ${model.visibleIds.length} 件目标。分数为已获得／总数，隐藏已获得不改变总数。任务及其副本步骤会同时列出，来源任选不代表需要重复获取。</p>${groups||`<p class="loadout-plan-empty">${!selectedScopes.length?'请勾选上方的专精配装，可同时合并多个专精与 PVE／PVP 的获取路线。':!includedChoices.size?'请勾选至少一种装备顺位，查看对应装备的获取路线。':roles.size?'当前筛选没有匹配目标。可切换来源、勾选配装，或取消隐藏已获得。':'所选配装暂无目标。先在对应专精设置穿戴装备或第二、第三选择。'}</p>`}</section>`;
 }
 root.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.loadoutDetail){close();onDetail?.(Number(b.dataset.loadoutDetail));return;}
  if(b.dataset.loadoutArrow){const slot=b.dataset.loadoutArrow;if(openSlot===slot)close(true);else{close();openSlot=slot;popover();root.querySelector('.loadout-popover [data-loadout-close]')?.focus({preventScroll:true});}return;}
  if(b.hasAttribute('data-loadout-close')){close(true);return;}
  if(b.hasAttribute('data-loadout-target')){begin(b.dataset.loadoutSlot,Number(b.dataset.loadoutTarget));return;}
  if(b.dataset.loadoutClear){const slot=b.dataset.loadoutSlot;onAlternatives(setAlternative(plan().alternatives,plan().current,slot,Number(b.dataset.loadoutClear)-1,0,slots,allowed));popover();return;}
  if(b.dataset.loadoutEquip){const slot=b.dataset.loadoutSlot,id=Number(b.dataset.loadoutEquip);close();target=0;onEquip(slot,id);return;}
  if(b.dataset.loadoutCategory){category=b.dataset.loadoutCategory;render();return;}
  if(b.hasAttribute('data-loadout-current-only')){includedScopes=null;saveSelection();render();root.querySelector('[data-loadout-current-only]')?.focus({preventScroll:true});return;}
 });
 root.addEventListener('change',e=>{if(e.target.hasAttribute('data-loadout-scope')){const scopes=getPlanningScopes(),id=e.target.dataset.loadoutScope;if(scopes.some(s=>s.id===id)){includedScopes??=new Set(scopes.filter(s=>s.isCurrent).map(s=>s.id));e.target.checked?includedScopes.add(id):includedScopes.delete(id);saveSelection();render();root.querySelector(`[data-loadout-scope="${id}"]`)?.focus({preventScroll:true});}}if(e.target.hasAttribute('data-loadout-choice')){const n=Number(e.target.dataset.loadoutChoice);if([0,1,2].includes(n)){e.target.checked?includedChoices.add(n):includedChoices.delete(n);saveSelection();render();root.querySelector(`[data-loadout-choice="${n}"]`)?.focus({preventScroll:true});}}if(e.target.hasAttribute('data-loadout-hide-owned')){hideOwned=e.target.checked;render();}});
 document.addEventListener('click',e=>{if(openSlot&&!e.target.closest('.loadout-popover,[data-loadout-arrow]'))close();});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&openSlot){e.preventDefault();close(true);}});
 window.addEventListener('resize',()=>{if(openSlot)popover();});
 window.addEventListener('scroll',e=>{if(openSlot&&!e.target?.closest?.('.loadout-popover'))close();},true);
 return {wrap,tabs,planning,mount:popover,close,selectedId,get target(){return target},get label(){return CHOICE_LABELS[target]},
  reset(){close();target=0;category='all';hideOwned=false;opened.clear();},
  select(slot,id){if(!target)return false;assign(slot,id);return true;},
  remove(slot){if(!target)return false;assign(slot,0);return true;},
  afterEquip:next=>alternativesAfterEquip(plan().alternatives,plan().current,next,slots,allowed),
  normal(){target=0;close();}
 };
}

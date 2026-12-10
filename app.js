import {recommendationDetails,handbookReview} from './recommendation-ui.mjs?v=20261210-custom-visibility';
import {createBossLocations} from './boss-locations.js?v=20261210-alternatives';
import {setupAcquisition,acquisitionActions,auctionLink} from './acquisition-ui.js?v=20261210-custom-visibility';
import {normalizeView,workspaceHash,readWorkspaceHash} from './workspace-navigation.mjs?v=20261209-direct';
import {setupCustom} from './custom-ui.js?v=20261210-custom-visibility';
import {applyCustom,readCustom,itemIcon,installCustomRoutes} from './custom-core.mjs?v=20261210-custom-visibility';
import {createWishlistRoutes} from './wishlist-routes.js?v=20261210-custom-visibility';
import {acquisitionEntries} from './routes-core.mjs';
import {equipmentSetMarkup} from './equipment-tooltip.js';
import {createCharacterPlanner} from './character-planner.js?v=20261210-custom-visibility';
import {setupSetTooltips} from './set-tooltips.js';
import {setupTransfer} from './transfer-ui.js?v=20261210-custom-visibility';
const $=s=>document.querySelector(s);
setupTransfer({openModal});
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const specs={cat:{name:'猫德',role:'野性 · 近战输出',icon:'ability_druid_catform',title:'锋利爪牙',pve:'伤害与能量循环',pvp:'爆发与生存'},bear:{name:'熊德',role:'野性 · 坦克',icon:'ability_racial_bearform',title:'坚韧守护',pve:'物理生存与稳定仇恨',pvp:'持旗与承压生存'},balance:{name:'平衡',role:'枭兽 · 法术输出',icon:'spell_nature_starfall',title:'星月之力',pve:'法术输出与续航',pvp:'法术压力与生存'},resto:{name:'恢复',role:'自然 · 治疗',icon:'spell_nature_healingtouch',title:'生生不息',pve:'治疗效果与续航',pvp:'移动治疗与生存'}};
let bossLocations,db,routeEntries={},characterPlanner,routesPlanner,state={view:'character',spec:'bear',mode:'pve'},wish=new Set(),owned=new Set(),toastTimer;
function readSaved(key){try{return new Set(JSON.parse(localStorage.getItem(key)||'[]').map(Number))}catch{return new Set()}}
function persist(){try{localStorage.setItem('druid-wishlist-v1',JSON.stringify([...wish]));localStorage.setItem('druid-owned-v1',JSON.stringify([...owned]))}catch{toast('当前浏览器无法保存清单，请检查存储权限。')}}
function toast(s){$('#toast').textContent=s;$('#toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('visible'),2400)}
function icon(i){return itemIcon(i)}
function link(url,label,cls=''){return `<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`}
function money(n){const g=Math.floor(n/10000),s=Math.floor(n%10000/100),c=n%100;return `${g?`<span class="coin-gold">${g} 金</span> `:''}${s?`<span class="coin-silver">${s} 银</span> `:''}<span class="coin-copper">${c} 铜</span>`}
function openModal(title,html){$('#modal-title').textContent=title;$('#modal-content').innerHTML=html;if(!$('#modal').open)$('#modal').showModal();$('#modal').scrollTop=0}
function tooltip(i,expanded=false,loadout=null){
 const set=db.sets.find(s=>s.items.includes(i.id));
 return `<div class="wow-tooltip q-${esc(i.quality)}"><div class="tooltip-name">${esc(i.name)}</div>${i.itemLevel?`<div class="tooltip-level">物品等级 ${i.itemLevel}</div>`:''}${i.binding?`<p>${esc(i.binding)}</p>`:''}${i.unique?'<p>唯一</p>':''}${i.uniqueEquipped?`<p>装备唯一：${esc(i.uniqueEquipped)}</p>`:''}<div class="tooltip-row"><span>${esc(i.slot)}</span><span>${esc(i.type||'')}</span></div>${i.damage?`<div class="tooltip-row"><span>${i.damage.min} - ${i.damage.max} 伤害</span><span>速度 ${Number(i.damage.speed).toFixed(2)}</span></div><p>（每秒伤害 ${Number(i.damage.dps).toFixed(1)}）</p>`:''}${i.armor?`<p>${i.armor} 点护甲</p>`:''}${(i.stats||[]).map(s=>`<p>${esc(s)}</p>`).join('')}${i.classes?.length?`<p>职业：${i.classes.map(s=>({druid:'德鲁伊'})[s]||esc(s)).join('、')}</p>`:''}${i.requiredLevel?`<p>需要等级 ${i.requiredLevel}</p>`:''}${i.requiredSkill?`<p>需要 ${esc(typeof i.requiredSkill==='object'?JSON.stringify(i.requiredSkill):i.requiredSkill)}</p>`:''}${i.incompleteStats?'<p class="tooltip-extra">随机后缀模板：未计入实际后缀属性。</p>':''}<div class="tooltip-effects">${[['equip','装备'],['use','使用'],['onHit','击中时可能']].map(([key,label])=>(i[key]||[]).map(s=>`<p class="tooltip-green">${label}：${esc(s)}</p>`).join('')).join('')}</div>${i.description?`<p class="tooltip-gold tooltip-extra">“${esc(i.description)}”</p>`:''}${loadout?equipmentSetMarkup(db,i,loadout):set?`<div class="tooltip-set"><span class="set-hover" tabindex="0" role="button" aria-expanded="false" data-set-id="${set.id}">${esc(set.name)} · 套装效果</span></div>`:''}${i.sellPrice?`<p class="tooltip-price">卖价：${money(i.sellPrice)}</p>`:''}</div>`;
}
function sourceBlock(i){const s=i.source,u=s.upgrade,t=u?.prerequisite||s.t0;const dungeonPlaces=s.kind.includes('任务')?[...new Set((routeEntries[i.id]||[]).filter(e=>e.category==='dungeon'&&e.relation==='quest').map(e=>e.destination))]:[];return `<div class="source-box"><div class="source-kind"><b>获取 · ${esc(s.kind)}</b>${s.currency?`<span class="currency">${s.currency} 雷亚尔</span>`:''}${u?`<span class="source-stage">第 ${u.stage} 阶段</span>`:''}</div>${s.availability?`<p class="availability-note">${esc(s.availability)} ${link(s.availabilityUrl,'材料依据')}</p>`:''}${s.route?`<p class="route-label">${esc(s.route.location)}</p>`:''}${u?`<p>奥格瑞玛智慧谷 · 莫克瓦尔 · 第 ${u.stage} 阶段「${esc(u.stageName)}」</p>`:`<p>${esc(s.text)}</p>`}${s.route?`<p class="route-detail">${esc(s.route.detail)}</p>`:''}${t?`<div class="upgrade-source"><p><b>${u?'需交底装':'T0 底装'}：${esc(t.name)}</b></p><p>${esc(t.dropboss)} · ${esc(t.zone)}</p><p class="${t.auction?'auction-yes':'auction-no'}">${t.auction?'可在拍卖行买未绑定件':'拾取后绑定，不能在拍卖行买'}</p>${u?`<p>本阶段一起准备：${u.requiredForStage.map(id=>esc(db.t0Sources[id]?.name||id)).join('、')}。</p><p class="auction-no">T0.5 成品拾取后绑定，不能在拍卖行买。</p>`:''}${link(t.url,'底装掉落与绑定依据')}${u&&t.auction?`<p>${auctionLink({id:t.id,binding:'装备后绑定'},'T0 底装 · 国服 PVP 部落查价')}</p>`:''}</div>`:''}${dungeonPlaces.length?`<p class="route-detail">关联副本：${dungeonPlaces.map(esc).join('、')}。包含任务步骤／前置，完成后交任务领装备；条件分支以日志为准。</p>`:''}${s.choice?`<p class="task-choice">${esc(s.choice)} ${link(s.choiceUrl,'任务奖励依据')}</p>`:''}${s.currency?'<p>货币：褪色的安德麦雷亚尔</p>':''}${s.rank?`<p>军衔门槛：R${s.rank}${s.rank===db.meta.maxRank?' · 当前阶段上限':''}</p>`:''}${link(s.url,'查看获取依据')}${s.route?` · ${link(s.route.url,'分区路线依据')}`:''}${acquisitionActions(i)}</div>`}

function notes(i){return i.notes?.length?`<div class="item-notes">${i.notes.map(n=>`<p>${esc(n)}</p>`).join('')}</div>`:''}

function showDetail(id){const i=db.items[id];openModal(i.name,`<div class="item-detail"><div class="detail-grid"><div>${tooltip(i,true)}</div><div>${sourceBlock(i)}${recommendationDetails(db,i.id,state.spec,state.mode)}${bossLocations.slot(i)}${notes(i)}<p class="subtle" style="margin-top:18px">数据口径：${i.basis==='forever-runtime'?'无限服运行时物品记录':i.basis==='current-forever-tooltip-crosscheck'?'当前无限服第三方物品页交叉核验，部分中文为转述；非逐件国服实测':'无限服客户端物品记录'}。缺失字段未按经典版补造。</p><div class="detail-nav">${link(i.itemUrl,'国服物品页')}${link(i.dataSource,'属性依据')}${i.cooldownSource?link(i.cooldownSource,'冷却依据'):''}${i.supplementSource?link(i.supplementSource,'补充字段'):''}</div><button class="outline-button" data-action="favorite" data-id="${id}">${wish.has(id)?'已加入获取清单 · 点击移除':'加入获取清单'}</button></div></div></div>`);bossLocations.mount(i,$('#modal-content'));}
function showMethod(){openModal('推荐表与资料来源',handbookReview(db));}
function readHash(){const r=readWorkspaceHash(location.hash);if(specs[r.spec])state.spec=r.spec;if(['pve','pvp'].includes(r.mode))state.mode=r.mode;state.view=r.view;history.replaceState(null,'',workspaceHash(state.spec,state.mode,state.view));}
function navigate(changes){Object.assign(state,changes);state.view=normalizeView(state.view);history.replaceState(null,'',workspaceHash(state.spec,state.mode,state.view));render();}
function render(){
 characterPlanner?.hideTooltip();routesPlanner?.hideTooltip();
 $('.spec-toolbar').hidden=state.view!=='character';
 $('.spec-tabs').innerHTML=Object.entries(specs).map(([key,s])=>`<button class="spec-tab" data-spec="${key}" role="tab" aria-selected="${state.spec===key}"><img src="assets/${s.icon}.jpg" alt="" width="37" height="37"><span><b>${s.name}</b><small>${s.role.split(' · ')[1]}</small></span></button>`).join('');
 document.querySelectorAll('[data-mode]').forEach(b=>{b.classList.toggle('active',b.dataset.mode===state.mode);b.setAttribute('aria-pressed',String(b.dataset.mode===state.mode))});

 document.querySelectorAll('.character-subtabs [data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===state.view)));
 $('#wish-count').textContent=wish.size;$('#character-panel').hidden=state.view!=='character';$('#routes-panel').hidden=state.view!=='routes';
 if(state.view==='character')characterPlanner.show(state.spec,state.mode);else routesPlanner.show();
}
function refreshSaved(){ $('#wish-count').textContent=wish.size;if(state.view==='routes')routesPlanner.refresh();if(state.view==='character')characterPlanner.refresh();}
function exportFavorites(){const rows=[['物品ID','装备','来源','已获得'],...[...wish].filter(id=>db.items[id]).map(id=>[id,db.items[id].name,db.items[id].source.text,owned.has(id)?'是':'否'])];const csv='\ufeff'+rows.map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='德鲁伊-收藏清单.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!db)return;if(b.dataset.view){if(b.closest('dialog'))$('#modal').close();navigate({view:b.dataset.view});return;}if(b.dataset.spec){navigate({spec:b.dataset.spec});return;}if(b.dataset.mode){navigate({mode:b.dataset.mode});return;}const id=Number(b.dataset.id);
 if(b.dataset.action==='favorite'&&db.items[id]){wish.has(id)?wish.delete(id):wish.add(id);persist();refreshSaved();if($('#modal').open&&$('#modal-title').textContent===db.items[id].name)showDetail(id);toast(wish.has(id)?'已收藏':'已移出收藏');}
 if(b.dataset.action==='detail'&&db.items[id])showDetail(id);if(b.dataset.action==='close')$('#modal').close();if(['method','review'].includes(b.dataset.action))showMethod();if(b.dataset.action==='wishlist')navigate({view:'routes'});if(b.dataset.action==='export-wish')exportFavorites();
});
document.addEventListener('change',e=>{if(!e.target.dataset.owned)return;const id=Number(e.target.dataset.owned),fromPicker=!!e.target.closest('.character-picker');e.target.checked?owned.add(id):owned.delete(id);persist();refreshSaved();if(fromPicker)$(`.character-picker [data-owned="${id}"]`)?.focus({preventScroll:true});});
$('#modal').addEventListener('click',e=>{if(e.target===$('#modal')){const r=$('#modal').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('#modal').close();}});
window.addEventListener('hashchange',()=>{if(db){readHash();render();}});
try{
 const loadJSON=async name=>{const r=await fetch(name+'?v=20261210-alternatives');if(!r.ok)throw Error(name+' '+r.status);return r.json();};
 const [items,hd,rd,names]=await Promise.all(['data.json','hit-data.json','routes-data.json','stat-names.json'].map(loadJSON));db=items;bossLocations=createBossLocations(db,rd);
 applyCustom(db,hd,readCustom(localStorage,'druid'),names);installCustomRoutes(rd,readCustom(localStorage,'druid'));setupCustom({cls:'druid',db,names,openModal,onAdded:entry=>{applyCustom(db,hd,[entry],names);installCustomRoutes(rd,[entry]);routeEntries[entry.id]=acquisitionEntries(db,rd,entry.id);},onLocate:id=>{$('#modal').close();navigate({view:'character'});characterPlanner.locate(id);}});setupAcquisition({cls:'druid',db,openModal});
 routeEntries=Object.fromEntries(Object.keys(db.items).map(id=>[id,acquisitionEntries(db,rd,Number(id))]));if(rd.baseSet&&!db.sets.some(s=>s.id===rd.baseSet.id))db.sets.push(rd.baseSet);
 wish=readSaved('druid-wishlist-v1');owned=readSaved('druid-owned-v1');wish=new Set([...wish].filter(id=>db.items[id]));
 const detailWithBase=id=>{if(db.items[id])showDetail(id);else if(rd.baseItems[id]){const i=rd.baseItems[id];openModal(i.name,`<div class="detail-grid"><div>${tooltip(i)}</div><div>${sourceBlock(i)}${recommendationDetails(db,i.id,state.spec,state.mode)}${bossLocations.slot(i)}</div></div>`);bossLocations.mount(i,$('#modal-content'));}};
 routesPlanner=createWishlistRoutes(db,rd,{getWish:()=>wish,getOwned:()=>owned,tooltip,showBaseDetail:detailWithBase});
 characterPlanner=createCharacterPlanner(db,hd,{toast,tooltip,getWish:()=>wish,getOwned:()=>owned,routes:rd,showDetail:detailWithBase});
 setupSetTooltips(db);readHash();render();
}catch(e){$('#app-error').hidden=false;$('#app-error').textContent='资料加载失败：'+e.message;console.error(e);}

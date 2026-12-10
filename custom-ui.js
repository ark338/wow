import {CUSTOM_KEYS,readCustom,saveCustom,snapshotItem,normalizeCustom,fetchSource,esc,itemIcon,canPlanItem} from './custom-core.mjs?v=20261210-custom-visibility';
import {itemTooltip,itemSource,link} from './item-ui.js?v=20261210-custom-visibility';
export function setupCustom({cls,db,names,openModal,storage=localStorage,reload=()=>location.reload(),fetcher=fetch,onAdded=null,onLocate=null}){
 document.addEventListener('click',e=>{if(e.target.closest('[data-action="custom"]'))open()});
 function open(){
  openModal('添加装备 · '+(cls==='hunter'?'猎人':'德鲁伊'),`<div class="custom-panel"><p>查询 ${link('https://wuxianwow.com','无限图鉴')} 的国服资料，确认后保存到当前浏览器。支持中文名、物品 ID。加入个人候选后可收藏、配装并随“备份与迁移”搬家。</p><form id="custom-search-form" class="custom-search"><label for="custom-query" class="sr-only">装备名称或 ID</label><input id="custom-query" type="search" maxlength="100" required placeholder="例如：变形者头盔，或 270117"><button class="outline-button">查询装备</button></form><p id="custom-status" role="status" aria-live="polite"></p><div id="custom-results"></div><div id="custom-preview"></div><section><h3>本地补充库 <small>最多 200 件 / 职业</small></h3><div id="custom-saved"></div></section><p class="subtle">手动添加不会改变推荐排名或已核对属性；阶段／来源待核的物品可用于个人模拟，原提示仍保留。不提供的属性、分区或首领信息会保留“待核实”。图标使用资料站链接；装备文本和属性随字符串迁移。</p></div>`);
  const root=document.querySelector('.custom-panel'),$=s=>root.querySelector(s);let generation=0,current=null;
  const status=(s,error=false)=>{$('#custom-status').textContent=s;$('#custom-status').classList.toggle('is-error',error)};
  function saved(){const es=readCustom(storage,cls);$('#custom-saved').innerHTML=es.length?es.map(e=>`<div class="custom-saved-row"><button class="text-button" data-custom-preview="${e.id}">${esc(e.raw.name)} · #${e.id}</button><span>${e.addedAt.slice(0,10)}</span><button class="text-button" data-custom-remove="${e.id}">移除补充记录</button></div>`).join(''):'<p class="subtle">还没有补充装备。</p>';}
  async function preview(id,local=null){const run=++generation;current=null;$('#custom-preview').innerHTML='';status(local?'读取已保存资料…':'正在查询完整属性与获取资料…');try{const e=local||snapshotItem(await fetchSource(`/data/page/item/${id}.json`,fetcher),id,cls);if(run!==generation||!root.isConnected)return;current=e;
    const i=db.items[id]&&!db.items[id].custom?db.items[id]:normalizeCustom(e,names),set=e.set?{id:e.set.id,name:e.set.name,items:e.set.pieces,bonuses:e.set.bonuses}:null,temp={items:{...db.items,[id]:i},sets:db.sets.some(s=>s.items.includes(id))?db.sets:set?[set]:[]};
    const builtIn=!!db.items[id]&&!db.items[id].custom,stored=readCustom(storage,cls).some(x=>x.id===id),restricted=!!(i.future||i.sourcePending),locateLabel=`在${esc(i.slot||'对应装备栏')}候选中查看`;
    $('#custom-preview').innerHTML=`<div class="detail-grid"><div><img class="item-icon" src="${itemIcon(i)}" alt="">${itemTooltip(temp,i,{})}</div>${itemSource(i)}</div><p class="subtle">资料版本：${esc(e.build)} · #${id}</p>${builtIn?`<p>内置库已收录：${esc(i.slot)}。${restricted?'阶段或获取来源待核实，加入个人候选后可手动模拟；不会因此成为当前推荐。':'保留网站已核对属性。'}</p>`:''}${!stored||!local?`<button class="outline-button" id="custom-add">${stored?'更新本地资料并定位':'加入我的候选并定位'}</button>`:''}${onLocate&&db.items[id]&&canPlanItem(db.items[id])?`<button class="outline-button" id="custom-locate">${locateLabel}</button>`:''}${local?'<button class="text-button" id="custom-refresh">重新查询此装备</button>':''}`;
    const refresh=$('#custom-refresh');if(refresh)refresh.onclick=()=>preview(id);
    const locate=$('#custom-locate');if(locate)locate.onclick=()=>onLocate(id);
    const add=$('#custom-add');if(add)add.onclick=()=>{
      const snapshot=current;
      try{const entries=readCustom(storage,cls).filter(x=>x.id!==snapshot.id);entries.push(snapshot);saveCustom(storage,cls,entries);}catch(error){status(`保存失败：${error.message}；请先导出备份或检查浏览器空间。`,true);return;}
      status('已加入个人候选，正在定位装备栏。');
      if(onAdded&&onLocate){try{onAdded(snapshot);onLocate(snapshot.id);}catch{status('装备已保存，请刷新页面后在对应装备栏查看。',true);}}else reload();
    };
    status(stored?'已在你的个人候选中，可直接定位查看。':builtIn?restricted?'内置库已收录，但被阶段／来源筛选隐藏；可加入个人候选用于模拟。':'内置库已收录，可定位查看或加入个人候选。':'查询完成，请核对属性和来源后加入个人候选。');
   }catch(e){if(run===generation)status(e.message,true);}}
  $('#custom-search-form').onsubmit=async e=>{e.preventDefault();const q=$('#custom-query').value.trim();if(!q)return;$('#custom-preview').innerHTML='';$('#custom-results').innerHTML='';if(/^\d+$/.test(q)){const id=Number(q);if(id>0&&id<=10000000)await preview(id);else status('请输入有效的物品 ID。',true);return;}
   const run=++generation;status('正在按装备名称查询…');try{const d=await fetchSource(`/data/items/search?q=${encodeURIComponent(q)}&in=name&limit=30`,fetcher);if(run!==generation||!root.isConnected)return;
    const rows=(d.items||[]).filter(x=>x.kind==='gear'&&Number.isSafeInteger(x.id)&&x.id>0);$('#custom-results').innerHTML=rows.map(i=>`<button class="custom-result q-${['poor','common','uncommon','rare','epic','legendary'][i.q]||'common'}" data-custom-preview="${i.id}"><b>${esc(i.name)}</b><small>#${i.id} · ${esc(i.extra)}</small></button>`).join('');status(rows.length?`找到 ${rows.length} 件装备。点击查看完整资料；同名不同 ID 请核对。`:'未找到装备。可改用准确的物品 ID；不会自动创建猜测数据。');
   }catch(e){if(run===generation)status(e.message,true);}};
  root.addEventListener('click',e=>{const p=e.target.closest('[data-custom-preview]');if(p)preview(Number(p.dataset.customPreview),readCustom(storage,cls).find(x=>x.id===Number(p.dataset.customPreview)));const remove=e.target.closest('[data-custom-remove]');if(remove){try{saveCustom(storage,cls,readCustom(storage,cls).filter(x=>x.id!==Number(remove.dataset.customRemove)));reload()}catch(e){status(e.message,true)}}});saved();
 }
}

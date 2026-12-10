import {bossDropEntries,locateBoss,preferredLayer} from './boss-locations-core.mjs';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const link=(url,label)=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;
const types={normal:'普通首领',rare:'稀有刷新',summon:'需要召唤',trigger:'事件触发',random:'随机首领',unknown:'刷新类型待核实'};
const routes={main:'常规路线',optional:'非常规／可选路线',tribute:'贡品路线',unknown:'路线待核实'};
let atlasPromise;
function loadAtlas(){return atlasPromise ||= fetch('boss-atlas.json?v=20261210-alternatives').then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).catch(e=>{atlasPromise=null;throw e})}
function portrait(boss,name){return boss.portrait?`<img class="boss-portrait" src="${esc(boss.portrait)}" alt="${esc(name)}的参考头像" width="64" height="64">`:'<span class="boss-portrait boss-portrait-missing">头像<br>待补充</span>'}
function mapPanel(record,layerIndex,large=false){
 const {boss,instance,entry}=record,map=instance.maps.find(m=>m.index===Number(layerIndex));
 if(!map)return '<p class="boss-missing">暂无可核对的副本内部地图。</p>';
 const point=boss.position?.points.find(p=>p.layer===map.index),uncertain=boss.position&&!boss.position.certainFloor;
 const known=new Set(boss.position?.points.map(p=>p.layer)||[]);
 const selector=instance.maps.length>1?`<label class="boss-floor-select">区域／楼层 <select data-boss-layer aria-label="${esc(entry.title)}地图楼层">${instance.maps.map(m=>`<option value="${m.index}" ${m.index===map.index?'selected':''}>${esc(m.name)}${known.has(m.index)?uncertain?' · 可能位置':' · Boss位置':''}</option>`).join('')}</select></label>`:`<span class="boss-floor-name">${esc(map.name)}</span>`;
 const percent=n=>Number(n).toFixed(5)+'%';
 const rect=map.rect;
 const scene=`<span class="boss-map-scene" style="aspect-ratio:${map.ratio};--map-ratio:${map.ratio}" role="img" aria-label="${esc(instance.name+'，'+map.name+'；'+(point?entry.title+(uncertain?'的可能位置':'的位置'):'本层未标首领坐标'))}"><img class="boss-map-image" src="${esc(map.image)}" alt="" style="left:${percent(rect[0])};top:${percent(rect[1])};width:${percent(rect[2])};height:${percent(rect[3])}" loading="lazy">${map.entrances.map(e=>`<span class="boss-map-door" style="left:${percent(e.point[0])};top:${percent(e.point[1])}" title="${esc(e.name)}"></span>`).join('')}${point?`<span class="boss-map-pin ${uncertain?'uncertain':''}" style="left:${percent(point.point[0])};top:${percent(point.point[1])}" title="${esc(entry.title)}${uncertain?' · 楼层未确定':''}"><span>★</span></span>`:''}</span>`;
 return `<div class="boss-map-toolbar">${selector}${large?'':'<button type="button" class="boss-map-expand" data-boss-expand>放大地图 ↗</button>'}</div>${large?`<div class="boss-map-large">${scene}</div>`:`<button type="button" class="boss-map-thumb" data-boss-expand aria-label="放大${esc(entry.title)}的位置地图">${scene}</button>`}<div class="boss-map-legend"><span>◆ 副本入口</span><span>★ ${point?uncertain?'可能位置（楼层未确定）':'首领位置':boss.position?'首领在其他楼层':'首领坐标待核实'}</span></div>`;
}
function positionNote(boss){
 if(!boss.position)return '暂无可核对的首领坐标，当前仅展示副本地图；请结合上方位置说明查找。';
 const p=boss.position;
 return (p.source==='eglink'?'位置：EG Link 无限服战斗记录（开战位置，可能与静止刷新点不同）':'位置：cMaNGOS 经典坐标参考，尚未在无限服逐点复核')+(p.certainFloor?'。':'；楼层未确定，切换标有“可能位置”的楼层查看。');
}
function card(record,index){
 const {boss,instance,entry}=record,e=entry.encounter;
 return `<article class="boss-location-card" data-boss-card="${index}"><header class="boss-location-heading">${portrait(boss,entry.title)}<div><h4>${esc(entry.title)}</h4><p>${esc(entry.destination)}</p><div class="boss-location-badges"><span>${esc(types[e.type]||e.type)}</span><span>${esc(routes[e.route]||'路线待核实')}</span></div></div></header>${e.location?`<p class="boss-location-text">${esc(e.location)}</p>`:''}${e.note?`<p class="boss-location-note">${esc(e.note)}</p>`:''}<div class="boss-map-panel">${mapPanel(record,preferredLayer(boss,instance))}</div><p class="boss-position-note">${esc(positionNote(boss))} ${link(instance.url,'副本地图来源')}</p></article>`;
}
function credits(atlas){return `<details class="boss-map-credits"><summary>地图与头像依据 · ${esc(atlas.date)}</summary><p>${esc(atlas.credits.maps)} ${link(atlas.source,'无限图鉴')}</p><p>${esc(atlas.credits.portraits)}</p><p>${esc(atlas.credits.positions)} ${link(atlas.credits.eglink,'EG Link')} · ${link('https://efficient.games','Efficient Games')} · ${link(atlas.credits.license,'CC BY 4.0')} · ${link(atlas.credits.cmangos,'cMaNGOS')} · ${link(atlas.credits.cmangosLicense,'GPL-3.0')}</p></details>`}
export function createBossLocations(db,routeData){
 let active=[],zoom;
 function zoomDialog(){
  if(zoom)return zoom;
  zoom=document.createElement('dialog');zoom.className='boss-map-dialog';zoom.setAttribute('aria-labelledby','boss-map-title');
  document.body.append(zoom);
  zoom.addEventListener('click',e=>{if(e.target.closest('[data-boss-close]'))zoom.close();});
  zoom.addEventListener('change',e=>{if(!e.target.matches('[data-boss-layer]'))return;const record=active[Number(zoom.dataset.bossCard)];zoom.querySelector('.boss-map-panel').innerHTML=mapPanel(record,e.target.value,true);zoom.querySelector('[data-boss-layer]')?.focus({preventScroll:true})});
  return zoom;
 }
 function bind(container){
  container.addEventListener('change',e=>{
   if(!e.target.matches('[data-boss-layer]'))return;
   const c=e.target.closest('[data-boss-card]'),record=active[Number(c.dataset.bossCard)];
   c.querySelector('.boss-map-panel').innerHTML=mapPanel(record,e.target.value);
   c.querySelector('[data-boss-layer]')?.focus({preventScroll:true});
  });
  container.addEventListener('click',e=>{
   if(e.target.closest('[data-boss-retry]')){mount(container.dataset.itemId,container.parentElement);return}
   if(!e.target.closest('[data-boss-expand]'))return;
   const c=e.target.closest('[data-boss-card]'),index=Number(c.dataset.bossCard),record=active[index],dialog=zoomDialog();
   dialog.dataset.bossCard=String(index);
   dialog.innerHTML=`<header><div><h3 id="boss-map-title">${esc(record.entry.title)}</h3><p>${esc(record.entry.destination)} · ${esc(record.entry.encounter.location)}</p></div><button type="button" data-boss-close aria-label="关闭位置地图">×</button></header><div class="boss-map-panel">${mapPanel(record,c.querySelector('[data-boss-layer]')?.value??preferredLayer(record.boss,record.instance),true)}</div><p class="boss-position-note">${esc(positionNote(record.boss))}</p>`;
   if(!dialog.open)dialog.showModal();
  });
  // Broken images keep a readable fallback instead of an unexplained broken-image glyph.
  container.addEventListener('error',e=>{if(e.target.matches('.boss-portrait'))e.target.replaceWith(Object.assign(document.createElement('span'),{className:'boss-portrait boss-portrait-missing',textContent:'头像加载失败'}));else if(e.target.matches('.boss-map-image')){e.target.closest('.boss-map-scene').textContent='地图加载失败，请查看下方副本地图来源。'}},true);
 }
 function slot(item){return bossDropEntries(db,routeData,item).length?`<section class="boss-locations" data-item-id="${Number(item.id)}" aria-label="副本首领位置"><p role="status">正在加载 Boss 头像与地图…</p></section>`:''}
 async function mount(itemOrId,root){
  const container=root.querySelector('.boss-locations');if(!container)return;
  const item=typeof itemOrId==='object'?itemOrId:db.items[itemOrId]||routeData.baseItems[itemOrId];
  const entries=bossDropEntries(db,routeData,item),ticket={};container._ticket=ticket;
  if(!container._bound){bind(container);container._bound=true;}
  try{
   const atlas=await loadAtlas();if(!container.isConnected||container._ticket!==ticket)return;
   active=entries.map(e=>locateBoss(atlas,e)).filter(Boolean);
   container.innerHTML=active.map(card).join('')+entries.filter(e=>!locateBoss(atlas,e)).map(e=>`<p class="boss-missing">${esc(e.title)}：地图与头像资料待补充。${link(e.encounter.url,'查看首领资料')}</p>`).join('')+(active.length?credits(atlas):'');
  }catch{if(container.isConnected&&container._ticket===ticket)container.innerHTML='<p class="boss-missing">位置资料加载失败。<button type="button" data-boss-retry>重新加载</button></p>';}
 }
 return {slot,mount};
}

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// Count the actual loadout, never the hovered candidate or the saved comparison.
export function equipmentSetMarkup(db,item,loadout){
 const set=db.sets.find(s=>s.items.includes(item.id));if(!set)return '';
 const equipped=new Set(Object.values(loadout).map(Number));
 const members=set.items.filter(id=>equipped.has(id));
 const total=set.pieceCount||(set.id===900000?8:set.items.length);
 const known=set.items.filter(id=>db.items[id]);
 // T0.5 has four variants per slot; show the actual mixed pieces, not 32 names.
 const listed=set.pieceCount||set.id===900000?members:known;
 return `<div class="tooltip-set equipment-set" data-equipped-set="${set.id}" data-equipped-count="${members.length}"><p class="tooltip-gold">${esc(set.name)}（${members.length}/${total}）</p><div class="equipment-set-pieces">${listed.map(id=>`<p class="${equipped.has(id)?'tooltip-gold':'tooltip-muted'}">${esc(db.items[id]?.name||id)}${equipped.has(id)?' · 已装备':''}</p>`).join('')}</div>${set.bonuses.map(([n,t])=>`<p class="${members.length>=n?'tooltip-green':'tooltip-muted'}" data-bonus-active="${members.length>=n}">（${n}）套装：${esc(t)}</p>`).join('')}${set.variantNote?`<p class="equipment-tooltip-note">${esc(set.variantNote)}</p>`:''}<p class="equipment-tooltip-note">绿色：当前已激活 · 灰色：尚未激活</p></div>`;
}

export function setupEquipmentHover(root,{renderItem,id='equipment-hover',accept=()=>true}){
 const popup=document.createElement('div');popup.id=id;popup.className='equipment-hover';popup.setAttribute('role','tooltip');popup.tabIndex=-1;popup.hidden=true;document.body.append(popup);
 let anchor=null,timer,lastPointer='',pinned=false,bypass=false;
 function hide(){clearTimeout(timer);popup.hidden=true;if(anchor)anchor.removeAttribute('aria-describedby');anchor=null;pinned=false;}
 function position(){if(!anchor)return;const r=anchor.getBoundingClientRect();const box=popup.getBoundingClientRect();let x=r.right+12;if(x+box.width>innerWidth-12)x=r.left-box.width-12;popup.style.left=Math.max(12,Math.min(x,innerWidth-box.width-12))+'px';popup.style.top=Math.max(12,Math.min(r.top,innerHeight-box.height-12))+'px';}
 function show(el,touch=false){clearTimeout(timer);if(anchor!==el)hide();anchor=el;pinned=touch;popup.innerHTML=renderItem(Number(el.dataset.gearHover))+`<div class="equipment-hover-actions"><button data-hover-open>${el.dataset.characterSlot?'更换此栏装备':el.dataset.loadoutEquip?'模拟换上此装备':'详情与获取渠道'}</button><button data-hover-close aria-label="关闭装备属性">关闭</button></div>`;popup.hidden=false;el.setAttribute('aria-describedby',popup.id);position();}
 function delayHide(){if(!pinned){clearTimeout(timer);timer=setTimeout(hide,140);}}
 root.addEventListener('pointerdown',e=>{lastPointer=e.pointerType;});
 root.addEventListener('pointerover',e=>{const el=e.target.closest('[data-gear-hover]');if(el&&accept(el)&&e.pointerType!=='touch'){lastPointer=e.pointerType;if(anchor!==el||popup.hidden)show(el);else clearTimeout(timer);}});
 root.addEventListener('pointerout',e=>{const el=e.target.closest('[data-gear-hover]');if(el&&!el.contains(e.relatedTarget)&&!popup.contains(e.relatedTarget))delayHide();});
 root.addEventListener('focusin',e=>{const el=e.target.closest('[data-gear-hover]');if(el&&accept(el)&&lastPointer!=='touch')show(el);});
 root.addEventListener('focusout',e=>{if(e.target.closest('[data-gear-hover]')&&!popup.contains(e.relatedTarget))delayHide();});
 root.addEventListener('click',e=>{const el=e.target.closest('[data-gear-hover]');if(!el||!accept(el)||bypass)return;if(lastPointer==='touch'){e.preventDefault();e.stopImmediatePropagation();if(anchor===el&&pinned)hide();else show(el,true);}else hide();},true);
 popup.addEventListener('pointerenter',()=>clearTimeout(timer));popup.addEventListener('pointerleave',delayHide);
 popup.addEventListener('focusin',()=>clearTimeout(timer));popup.addEventListener('focusout',e=>{if(!popup.contains(e.relatedTarget))delayHide();});
 popup.addEventListener('click',e=>{if(e.target.closest('[data-hover-close]')){const previous=anchor;hide();previous?.focus({preventScroll:true});hide();}if(e.target.closest('[data-hover-open]')){const previous=anchor;hide();bypass=true;previous?.click();bypass=false;}});
 document.addEventListener('pointerdown',e=>{if(anchor&&!anchor.contains(e.target)&&!popup.contains(e.target))hide();});
 document.addEventListener('keydown',e=>{if(e.key==='Tab')lastPointer='keyboard';if(e.key==='Escape')hide();});
 document.addEventListener('scroll',e=>{if(!e.target?.nodeType||!popup.contains(e.target))hide();},true);window.addEventListener('resize',hide);
 return {hide};
}

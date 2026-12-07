const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function setupSetTooltips(db) {
 const popup=document.createElement('div');popup.id='set-tooltip';popup.className='wow-tooltip floating-set';popup.setAttribute('role','tooltip');popup.hidden=true;document.body.append(popup);
 let anchor=null,timer;
 const hide=()=>{popup.hidden=true;if(anchor){anchor.setAttribute('aria-expanded','false');anchor.removeAttribute('aria-describedby')}anchor=null;};
 const delayHide=()=>{clearTimeout(timer);timer=setTimeout(hide,160)};
 function show(el){clearTimeout(timer);const set=db.sets.find(x=>String(x.id)===el.dataset.setId);if(!set)return;if(anchor&&anchor!==el)anchor.setAttribute('aria-expanded','false');anchor=el;
  const count=el.dataset.setCount===undefined?null:Number(el.dataset.setCount);
  popup.innerHTML=`<div class="tooltip-gold">${esc(set.name)} · 套装效果${count!==null?`（已选 ${count} 件）`:''}</div>${set.bonuses.map(([n,t])=>`<p class="${count!==null&&count>=n?'tooltip-green':'tooltip-muted'}">（${n}）${esc(t)}</p>`).join('')}${set.variantNote?`<p class="set-tooltip-note">${esc(set.variantNote)}</p>`:''}${set.localeNote?`<p class="set-tooltip-note">后续资料预览 · ${esc(set.localeNote)} <a href="${esc(set.source)}" target="_blank" rel="noopener noreferrer">套装依据</a></p>`:''}<p class="set-tooltip-note">${count===null?'装备卡展示完整套装效果；在配装页查看激活状态。':'按当前所选装备计数；触发效果不折算成常驻收益。'}<br>悬停／聚焦查看 · 点击可展开或收起 · Esc 关闭</p>`;
  (el.closest('dialog')||document.body).append(popup);
  popup.hidden=false;el.setAttribute('aria-expanded','true');el.setAttribute('aria-describedby',popup.id);
  const r=el.getBoundingClientRect(),h=popup.offsetHeight,w=popup.offsetWidth;
  popup.style.left=Math.max(12,Math.min(r.left,innerWidth-w-12))+'px';
  popup.style.top=Math.max(12,r.bottom+h+14<innerHeight?r.bottom+8:r.top-h-8)+'px';
 }
 document.addEventListener('pointerover',e=>{const el=e.target.closest('[data-set-id]');if(el&&e.pointerType!=='touch')show(el)});
 document.addEventListener('pointerout',e=>{if(e.target.closest('[data-set-id]'))delayHide()});
 document.addEventListener('focusin',e=>{const el=e.target.closest('[data-set-id]');if(el)show(el)});
 document.addEventListener('focusout',e=>{if(e.target.closest('[data-set-id]'))delayHide()});
 document.addEventListener('click',e=>{const el=e.target.closest('[data-set-id]');if(el){if(anchor===el&&!popup.hidden&&el.dataset.openByClick==='true'){el.dataset.openByClick='false';hide()}else{show(el);el.dataset.openByClick='true'}}else if(!popup.contains(e.target))hide()});
 document.addEventListener('keydown',e=>{const el=e.target.closest('[data-set-id]');if(e.key==='Escape')hide();if(el&&['Enter',' '].includes(e.key)){e.preventDefault();show(el)}});
 popup.addEventListener('pointerenter',()=>clearTimeout(timer));popup.addEventListener('pointerleave',delayHide);
 window.addEventListener('resize',hide);document.addEventListener('scroll',hide,true);
}

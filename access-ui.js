import {verifyPassword,rememberedAccess,rememberAccess,forgetAccess} from './access-core.mjs';
export function setupAccess({root=document,local=localStorage,session=sessionStorage,verify=verifyPassword,onUnlock}){
 const gate=root.querySelector('#access-gate'),app=root.querySelector('#atlas-app'),form=root.querySelector('#access-form'),
  input=root.querySelector('#access-password'),submit=root.querySelector('#access-submit'),message=root.querySelector('#access-message');
 let loaded=false,busy=false;
 const lock=()=>{
  const cleared=forgetAccess(local,session);
  root.querySelectorAll('dialog[open]').forEach(el=>el.close());
  root.querySelectorAll('#set-tooltip,.equipment-hover').forEach(el=>el.hidden=true);
  root.documentElement.setAttribute('data-access-locked','');
  app.hidden=true;gate.hidden=false;input.value='';input.focus();
  message.textContent=cleared?'已锁定；收藏与配装仍保留在此浏览器。':'已锁定本页；浏览器禁止清除记忆，请在浏览器设置中清除本站登录记录。';
 };
 async function unlock(){if(!loaded){await onUnlock();loaded=true}app.hidden=false;gate.hidden=true;root.documentElement.removeAttribute('data-access-locked');input.value=''}
 root.addEventListener('click',e=>{if(e.target.closest('[data-action="lock"]'))lock()});
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(busy)return;busy=true;submit.disabled=true;message.textContent='正在验证…';
  try{
   if(!await verify(input.value)){message.textContent='密码不正确，请重试。';input.select();return}
   const remembered=rememberAccess(local,session,root.querySelector('#access-remember').checked);
   await unlock();
   if(!remembered){const status=root.querySelector('#toast');status.textContent='浏览器禁止长期保存，本次仍可访问。';status.classList.add('visible')}
  }catch{message.textContent='暂时无法完成验证或载入，请刷新页面后重试。'}
  finally{busy=false;submit.disabled=false}
 });
 const ready=(async()=>{if(rememberedAccess(local,session)){try{await unlock()}catch{message.textContent='资料暂时无法载入，请刷新重试。'}}})();
 return {ready,lock};
}

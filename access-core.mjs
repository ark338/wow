// A convenience gate for a public static site, not server-side authorization.
export const ACCESS_KEY='druid-access-v1';
const SALT='druid-atlas-access-2026-12-v1';
export const PASSWORD_DIGEST='7f6d5f7cc702f7ac5a0c6956ac481dfa5c94d2ab7f106a411891121f0c723816';
export const ACCESS_VERSION='v1.'+PASSWORD_DIGEST.slice(0,20);
export async function passwordDigest(password){
 const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);
 const bytes=await crypto.subtle.deriveBits({name:'PBKDF2',salt:new TextEncoder().encode(SALT),iterations:150000,hash:'SHA-256'},key,256);
 return Array.from(new Uint8Array(bytes)).map(n=>n.toString(16).padStart(2,'0')).join('');
}
export async function verifyPassword(password){return typeof password==='string'&&password.length<=256&&await passwordDigest(password)===PASSWORD_DIGEST}
export function rememberedAccess(local,session){for(const s of [local,session])try{if(s.getItem(ACCESS_KEY)===ACCESS_VERSION)return true}catch{}return false}
export function rememberAccess(local,session,remember){
 for(const s of [local,session])try{s.removeItem(ACCESS_KEY)}catch{}
 try{(remember?local:session).setItem(ACCESS_KEY,ACCESS_VERSION);return true}catch{
  if(remember)try{session.setItem(ACCESS_KEY,ACCESS_VERSION);return false}catch{}
  return false;
 }
}
export function forgetAccess(local,session){let cleared=true;for(const s of [local,session])try{s.removeItem(ACCESS_KEY)}catch{cleared=false}return cleared}

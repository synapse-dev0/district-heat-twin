const KEY='district-heat-twin.lang'
function detect(){
 const w=typeof window!=='undefined'?window:null
 try{
  const p=new URLSearchParams(w?.location?.search||'').get('lang')
  if(p)return /^en/i.test(p)?'en':/^zh/i.test(p)?'zh':null
 }catch{}
 try{
  const s=w?.localStorage?.getItem(KEY)
  if(s==='en'||s==='zh')return s
 }catch{}
 try{
  const n=w?.navigator?.language
  if(n)return /^zh/i.test(n)?'zh':'en'
 }catch{}
 return 'zh'
}
export const lang=detect()||'zh'
export const en=lang==='en'
export const deg=en?'°C':'℃'
export const t=(zh,enText)=>en?enText:zh
export const plural=(n,one,many)=>n+' '+(n===1?one:many)
export function setLang(next){
 const w=typeof window!=='undefined'?window:null
 try{w?.localStorage?.setItem(KEY,next)}catch{}
 try{
  if(w?.location?.href){
   const u=new URL(w.location.href)
   u.searchParams.set('lang',next)
   w.location.href=u.toString()
  }
 }catch{}
}

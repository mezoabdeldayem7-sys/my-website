/* Site defaults read-only. No account/session and no private settings involved. */
const maintenancePage = new URL('./maintenance.html', import.meta.url);
const filename = location.pathname.split('/').pop().toLowerCase();
const skip = filename === 'admin.html' || filename === 'maintenance.html';
const project = 'https://zfxxvxoysxfmpyywtwpv.supabase.co';
const key = 'sb_publishable_d9ZgOp940F-MWJPXR-10IQ_mY1ZdxUp';
const fields = 'maintenance_mode,ads_enabled,default_theme,default_lang,site_name,tagline,welcome_message';
function ownerBrowser(){
  try { return localStorage.getItem('mezo_owner') === '1'; } catch { return false; }
}
export function underMaintenance(settings){
  return !skip && settings?.maintenance_mode === true && !ownerBrowser();
}
const CACHE_KEY='mzk:settings:1';
const CACHE_TTL=5*60*1000;
function cachedSettings(){
  try{
    const raw=sessionStorage.getItem(CACHE_KEY);
    if(!raw)return null;
    const box=JSON.parse(raw);
    if(!box||typeof box!=='object')return null;
    if(Date.now()-(box.t||0)>CACHE_TTL)return null;
    return box.d&&typeof box.d==='object'?box.d:null;
  }catch{return null}
}
function storeSettings(d){
  try{sessionStorage.setItem(CACHE_KEY,JSON.stringify({t:Date.now(),d:d}));}catch{}
}
async function read(){
  if(skip)return null;
  const cached=cachedSettings();
  if(cached)return cached;
  const controller = new AbortController();
  const timeout = setTimeout(()=>controller.abort(),2500);
  try {
    const res=await fetch(project+'/rest/v1/site_settings?id=eq.1&select='+fields,{
      headers:{apikey:key,Accept:'application/json'},credentials:'omit',cache:'no-store',signal:controller.signal
    });
    if(!res.ok)return null;
    const rows=await res.json();
    const out=Array.isArray(rows)&&rows.length===1&&rows[0]&&typeof rows[0]==='object'?rows[0]:null;
    if(out)storeSettings(out);
    return out;
  } catch { return null; }
  finally { clearTimeout(timeout); }
}
export const settingsReady=read().then(settings=>{
  if(underMaintenance(settings))location.replace(maintenancePage.href);
  return settings;
});

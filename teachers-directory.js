import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { safeContentLink } from './safe-content-link.js';
import { settingsReady, underMaintenance } from './site-runtime-settings.js?v=1';
const sb = createClient('https://zfxxvxoysxfmpyywtwpv.supabase.co', 'sb_publishable_d9ZgOp940F-MWJPXR-10IQ_mY1ZdxUp', {auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
const text={
  ar:{brand:'مذكرة',home:'الرئيسية',badge:'دليل الطلاب',title:'دليل المدرسين والسناتر',intro:'ابحث بالاسم، أو اختار المادة والمنطقة. الدليل بيعرض بيانات التواصل اللي نُشرت على الموقع.',search:'بحث',placeholder:'اسم أو منطقة',type:'النوع',all:'الكل',subject:'المادة',allSubjects:'كل المواد',area:'المنطقة',allAreas:'كل المناطق',teachers:'المدرسون',centers:'السناتر',loading:'جارٍ تحميل الدليل…',unavailable:'تعذّر تحميل جزء من الدليل.',retry:'حاول تاني',noTeachers:'مفيش مدرسين مطابقين للبحث.',noCenters:'مفيش سناتر مطابقة للبحث.',emptyTeachers:'مفيش مدرسين منشورين لسه.',emptyCenters:'مفيش سناتر منشورة لسه.',results:'النتائج:',phone:'تليفون',whatsapp:'واتساب',map:'افتح الخريطة',filters:'فلترة الدليل'},
  en:{brand:'Mozakera',home:'Home',badge:'Student directory',title:'Teachers and tutoring centers',intro:'Search by name, or choose a subject and area. The directory uses contact details published on the site.',search:'Search',placeholder:'Name or area',type:'Type',all:'All',subject:'Subject',allSubjects:'All subjects',area:'Area',allAreas:'All areas',teachers:'Teachers',centers:'Tutoring centers',loading:'Loading the directory…',unavailable:'Part of the directory could not be loaded.',retry:'Try again',noTeachers:'No teachers match your search.',noCenters:'No centers match your search.',emptyTeachers:'No teachers have been published yet.',emptyCenters:'No centers have been published yet.',results:'Results:',phone:'Phone',whatsapp:'WhatsApp',map:'Open map',filters:'Filter directory'}
};
const $=id=>document.getElementById(id);
let teachers=[], centers=[], ready=false, failed=false, myGrade="";
const lang=()=>document.documentElement.lang==='en'?'en':'ar';
const o=(tag,value,cls)=>{const n=document.createElement(tag);if(value!=null)n.textContent=value;if(cls)n.className=cls;return n;};
const clean=v=>String(v??'').trim();
const normalized=v=>clean(v).normalize('NFKC').toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/gu,'').replace(/[أإآ]/gu,'ا');
function select(id, options){const el=$(id), before=el.value; el.replaceChildren(...options.map(([value,label])=>new Option(label,value))); if(options.some(([v])=>v===before))el.value=before;}
function attrs(rows,name){const a=new Map();for(const row of rows){const x=clean(row[name]);if(x&&!a.has(normalized(x)))a.set(normalized(x),x);}return [...a].sort((a,b)=>a[1].localeCompare(b[1],lang()));}
function applyLabels(){
  const t=text[lang()];
  for(const el of document.querySelectorAll('[data-dir-label]'))el.textContent=t[el.dataset.dirLabel];
  document.title=t.title+' | '+t.brand;
  $('directorySearch').placeholder=t.placeholder; $('directoryFilters').setAttribute('aria-label',t.filters);
  select('directoryType',[['',t.all],['teacher',t.teachers],['center',t.centers]]);
  select('directorySubject',[['',t.allSubjects],...attrs(teachers,'subject')]);
  select('directoryArea',[['',t.allAreas],...attrs([...teachers,...centers],'area')]);
  render();
}
function webUrl(s){const v=clean(s);return /^https:\/\//i.test(v)?safeContentLink(v):'';}
function phoneDigits(s){return clean(s).replace(/[\u0660-\u0669\u06f0-\u06f9]/gu,c=>String(c.charCodeAt(0)&15)).replace(/[().\s-]/gu,'');}
function contact(label,value,href){
  if(!clean(value))return null;
  const e=o(href?'a':'span');e.append(document.createTextNode(label+': '));
  const number=o('bdi',value);number.dir='ltr';e.append(number);
  if(href){e.href=href;if(href.startsWith('https:')){e.rel='noopener noreferrer';e.target='_blank';}}
  return e;
}
function card(row,type){
  const t=text[lang()], article=o('article',null,'dir-card');
  const head=o('div',null,'dir-person');
  const avatar=o('span',clean(row.name).slice(0,1),'dir-avatar');avatar.setAttribute('aria-hidden','true');
  const src=type==='teacher'&&webUrl(row.image_url);
  if(src){const image=o('img');image.alt='';image.loading='lazy';image.referrerPolicy='no-referrer';image.addEventListener('error',()=>{avatar.textContent=clean(row.name).slice(0,1);},{once:true});image.src=src;avatar.replaceChildren(image);}
  head.append(avatar,o('h3',row.name));article.append(head);
  const details=o('div',null,'dir-meta');
  for(const v of [row.subject,row.area,row.center_name])if(clean(v))details.append(o('span',v));
  if(details.childNodes.length)article.append(details);
  const about=type==='teacher'?row.bio:row.address;if(clean(about))article.append(o('p',about));
  const links=o('div',null,'dir-links');
  const p=phoneDigits(row.phone), w=phoneDigits(row.whatsapp);
  const pnode=contact(t.phone,row.phone,/^\+?[0-9]{3,16}$/.test(p)?'tel:'+p:'');if(pnode)links.append(pnode);
  const wnode=type==='teacher'&&contact(t.whatsapp,row.whatsapp,/^\+[1-9][0-9]{6,14}$/.test(w)?'https://wa.me/'+w.slice(1):'');if(wnode)links.append(wnode);
  const map=type==='center'&&webUrl(row.map_url);if(map){const link=o('a',t.map);link.href=map;link.rel='noopener noreferrer';link.target='_blank';links.append(link);}
  if(links.childNodes.length)article.append(links);
  return article;
}
function render(){
  const t=text[lang()];
  $('directoryRetry').hidden=!failed;
  if(!ready){$('directoryCount').textContent=t.loading;return;}
  const q=normalized($('directorySearch').value), type=$('directoryType').value, subject=$('directorySubject').value, area=$('directoryArea').value;
  const matches=r=>(!area||normalized(r.area)===area)&&(!q||normalized([r.name,r.subject,r.area,r.center_name,r.address].filter(Boolean).join(' ')).includes(q));
  const inMyGrade=r=>!myGrade||!Array.isArray(r.grades)||r.grades.length===0||r.grades.indexOf(myGrade)!==-1;
  const foundTeachers=type==='center'?[]:teachers.filter(r=>matches(r)&&inMyGrade(r)&&(!subject||normalized(r.subject)===subject));
  const foundCenters=type==='teacher'||subject?[]:centers.filter(matches);
  const count=new Intl.NumberFormat(lang()==='en'?'en':'ar-EG').format(foundTeachers.length+foundCenters.length);
  $('directoryCount').textContent=(failed?t.unavailable+' ':'')+t.results+' '+count;
  function group(name,data,visible,kind,zero){
    $(name+'Group').hidden=!visible;
    $(name+'Cards').replaceChildren(...(data.length?data.map(r=>card(r,kind)):[o('p',zero,'dir-empty')]));
  }
  group('teacher',foundTeachers,type!=='center','teacher',teachers.length?t.noTeachers:t.emptyTeachers);
  group('center',foundCenters,type!=='teacher'&&!subject,'center',centers.length?t.noCenters:t.emptyCenters);
}
async function readPublished(table,columns){
  const all=[];
  for(let start=0;;start+=200){
    const {data,error}=await sb.from(table).select(columns).eq('status','published').order('sort_order').order('id').range(start,start+199);
    if(error)throw error;
    all.push(...data.filter(row=>row.status==='published'));
    if(data.length<200)return all;
  }
}
/* صف الطالب: بيتقري من البروفايل، ومفيش أي زرار في الصفحة */
function sessionToken(){
  try{const raw=localStorage.getItem('mzk.auth.v1');if(!raw)return null;const s=JSON.parse(raw);return s&&s.access_token?s.access_token:null;}catch(e){return null;}
}
function uidFromToken(token){
  try{const p=JSON.parse(atob(token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));return p.sub||'';}catch(e){return '';}
}
async function readGrade(){
  const token=sessionToken();if(!token)return '';
  const uid=uidFromToken(token);if(!uid)return '';
  try{
    const res=await fetch('https://zfxxvxoysxfmpyywtwpv.supabase.co/rest/v1/profiles?id=eq.'+encodeURIComponent(uid)+'&select=grade',{headers:{apikey:'sb_publishable_d9ZgOp940F-MWJPXR-10IQ_mY1ZdxUp',Authorization:'Bearer '+token}});
    if(!res.ok)return '';
    const rows=await res.json();
    const g=rows&&rows[0]&&rows[0].grade;
    return (g==='g1'||g==='g2'||g==='g3')?g:'';
  }catch(e){return '';}
}
async function load(){
  if(underMaintenance(await settingsReady))return;
  myGrade=await readGrade();
  ready=false;failed=false;render();
  const results=await Promise.allSettled([
    readPublished('public_teacher_directory','id,name,subject,phone,whatsapp,area,center_name,bio,image_url,status,sort_order,grades')
      .catch(()=>readPublished('teachers','id,name,subject,area,center_name,bio,image_url,status,sort_order')),
    readPublished('public_center_directory','id,name,area,address,phone,map_url,status,sort_order')
      .catch(()=>readPublished('centers','id,name,area,address,map_url,status,sort_order'))
  ]);
  teachers=results[0].value??[];centers=results[1].value??[];failed=results.some(r=>r.status==='rejected');
  ready=true;applyLabels();
}
$('directorySearch').addEventListener('input',render);
for(const id of ['directoryType','directorySubject','directoryArea'])$(id).addEventListener('change',()=>{
  if(id==='directoryType'&&$(id).value==='center')$('directorySubject').value='';
  if(id==='directorySubject'&&$(id).value&&$('directoryType').value==='center')$('directoryType').value='';
  render();
});
$('directoryRetry').addEventListener('click',load);
window.addEventListener('site:lang',applyLabels);
applyLabels();load();

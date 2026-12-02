/* 쏙: 캡처를 폴더별로 모아 두는 앱. 모든 데이터는 이 기기(IndexedDB)에만 저장해요. */
{
'use strict';
const I={
 back:'<path d="M15 18l-6-6 6-6"/>',search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',check:'<path d="M5 12l5 5 9-10"/>',
 folder:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',move:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M10 13h6M13 10l3 3-3 3"/>',
 share:'<path d="M12 3v12M8 7l4-4 4 4"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>',trash:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
 more:'<circle cx="12" cy="5" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="12" cy="19" r="1.4"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',plus:'<path d="M12 5v14M5 12h14"/>',
 inbox:'<path d="M4 13l2-8h12l2 8v6H4z"/><path d="M4 13h5l1 2h4l1-2h5"/>',shot:'<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M10 18h4"/>',sel:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 12l3 3 5-6"/>'
};
const ic=n=>`<svg viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const COLORS=['#B54E26','#4A7BD0','#3E9C74','#9A6BC4','#C79A2B','#4A9FB0','#B5527A'];
const SUGGEST=['요리법','쇼핑','육아팁','여행','공부','건강'];
/* 캡처 속 글자로 폴더를 추천할 때 쓰는 낱말 (폴더 이름이 이것과 같을 때만 써요) */
const WORDS={'요리법':['레시피','재료','큰술','작은술','티스푼','분량','인분','볶','끓','굽','양념','조리','반죽','에어프라이어','오븐','간장','설탕','소금','다진'],
 '쇼핑':['원','할인','쿠폰','배송','장바구니','구매','주문','결제','최저가','무료배송','리뷰','사이즈','옵션','특가','정가'],
 '육아팁':['아기','아이','육아','개월','이유식','수면','기저귀','분유','어린이집','유치원','발달','엄마','아빠','놀이'],
 '여행':['호텔','숙소','항공','공항','여행','체크인','관광','맛집','코스','일정','예약','투어','입장'],
 '공부':['문제','정답','해설','공부','시험','단어','강의','요약','개념','공식','학습'],
 '건강':['운동','스트레칭','칼로리','건강','병원','증상','영양','수면','다이어트','혈압']};
const fmt=new Intl.DateTimeFormat('ko-KR',{month:'long',day:'numeric'});
const APP=!!(window.Bridge&&Bridge.isApp&&Bridge.isApp());
const canOcr=APP&&typeof Bridge.ocr==='function';

/* ---------- 저장: 기기 안 IndexedDB (안 되면 이번 실행 동안만 메모리) ---------- */
const DB={db:null,mem:{folders:[],items:[]},
 async open(){try{this.db=await new Promise((ok,no)=>{const r=indexedDB.open('ssok',1);r.onupgradeneeded=()=>{r.result.createObjectStore('folders',{keyPath:'id'});r.result.createObjectStore('items',{keyPath:'id'})};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}catch(e){this.db=null}},
 async all(s){if(!this.db)return this.mem[s].slice();return new Promise(ok=>{try{const q=this.db.transaction(s).objectStore(s).getAll();q.onsuccess=()=>ok(q.result);q.onerror=()=>ok([])}catch(e){ok([])}})},
 async put(s,v){if(!this.db){const a=this.mem[s],i=a.findIndex(x=>x.id===v.id);i<0?a.push(v):a[i]=v;return true}return new Promise(ok=>{try{const t=this.db.transaction(s,'readwrite');t.objectStore(s).put(v);t.oncomplete=()=>ok(true);t.onerror=t.onabort=()=>ok(false)}catch(e){ok(false)}})},
 async del(s,id){if(!this.db){this.mem[s]=this.mem[s].filter(x=>x.id!==id);return}return new Promise(ok=>{try{const t=this.db.transaction(s,'readwrite');t.objectStore(s).delete(id);t.oncomplete=ok;t.onerror=ok}catch(e){ok()}})}};

const S={folders:[],items:[],view:'home',folder:null,q:'',sel:null,demo:false,real:null};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const urls=new Map();
const src=(it,k)=>{if(typeof it[k]==='string')return it[k];const key=it.id+k;if(!urls.has(key))urls.set(key,URL.createObjectURL(it[k]));return urls.get(key)};
const freeUrls=it=>['thumb','full'].forEach(k=>{const u=urls.get(it.id+k);if(u){URL.revokeObjectURL(u);urls.delete(it.id+k)}});
const inFolder=id=>S.items.filter(x=>x.folderId===id).sort((a,b)=>b.added-a.added);
const fname=id=>id?(S.folders.find(f=>f.id===id)||{}).name||'':'정리 안 한 캡처';

/* ---------- 화면 ---------- */
const hd=document.getElementById('hd'),mn=document.getElementById('mn'),fab=document.getElementById('fab');
function render(){
 fab.classList.toggle('hide',!!S.sel||S.view==='search');
 const demoBar=S.demo?`<div class="demo">예시를 보는 중이에요 · 저장되지 않아요<button type="button" data-a="demoOff">예시 닫기</button></div>`:'';
 if(S.view==='home'){
  hd.innerHTML=`<h1>쏙</h1><button type="button" class="ib" data-a="search" aria-label="찾기">${ic('search')}</button>`;
  const inbox=inFolder(null);
  if(!S.folders.length&&!S.items.length){
   mn.innerHTML=demoBar+`<div class="empty"><div class="big">${ic('shot')}</div><h2>캡처를 폴더별로 모아 보세요</h2><p>앨범에 섞인 캡처를 가져와서<br>요리법·쇼핑처럼 폴더로 나눠 둘 수 있어요</p><button type="button" class="go" data-a="import">${ic('shot')}캡처 가져오기</button>
   <div class="lbl">자주 쓰는 폴더 바로 만들기</div><div class="chips">${SUGGEST.map(n=>`<button type="button" class="chip" data-a="quick" data-n="${n}">+ ${n}</button>`).join('')}</div>
   <p style="margin-top:20px"><button type="button" class="link" data-a="demoOn">예시로 둘러보기</button></p></div>`;renderSelBar();return;}
  mn.innerHTML=demoBar+(inbox.length?`<button type="button" class="inbox" data-a="open" data-id="">${ic('inbox')}<span><b>정리 안 한 캡처 ${inbox.length}장</b><small>눌러서 폴더로 옮겨 주세요</small></span></button>`:'')+
  `<div class="grid">${S.folders.map(f=>{const its=inFolder(f.id),c=its.slice(0,4);return `<button type="button" class="fd" data-a="open" data-id="${esc(f.id)}"><div class="cov ${c.length<2?'one':''}">${c.length?c.map(i=>`<img src="${src(i,'thumb')}" alt="" loading="lazy">`).join(''):`<div class="ph" style="background:${esc(f.color)}">${ic('folder')}</div>`}</div><div class="nm"><b>${esc(f.name)}</b><small>${its.length}장</small></div></button>`}).join('')}
  <button type="button" class="fd add" data-a="newFolder">${ic('plus')}새 폴더</button></div>`;
 } else if(S.view==='folder'){
  const its=inFolder(S.folder),isInbox=S.folder===null,sel=S.sel;
  hd.innerHTML=sel?`<button type="button" class="ib" data-a="selOff" aria-label="고르기 끝내기">${ic('x')}</button><h1>${sel.size}장 골랐어요</h1><button type="button" class="go2" data-a="selAll" style="margin-right:4px">${sel.size===its.length&&its.length?'모두 풀기':'모두 고르기'}</button>`
   :`<button type="button" class="ib" data-a="home" aria-label="뒤로">${ic('back')}</button><h1>${esc(fname(S.folder))}</h1>${its.length?`<button type="button" class="ib" data-a="selOn" aria-label="여러 장 고르기">${ic('sel')}</button>`:''}${isInbox?'':`<button type="button" class="ib" data-a="fmenu" aria-label="폴더 메뉴">${ic('more')}</button>`}`;
  mn.innerHTML=demoBar+(its.length?`<div class="shots">${its.map(shot).join('')}</div>`:`<div class="empty"><h2>${isInbox?'모두 정리했어요':'아직 캡처가 없어요'}</h2><p>${isInbox?'새 캡처를 가져오면 여기에 모여요':'캡처를 가져올 때 이 폴더를 고르면 돼요'}</p>${isInbox?'':`<button type="button" class="go" data-a="import">캡처 가져오기</button>`}</div>`);
 } else {
  if(!document.getElementById('q')){
   hd.innerHTML=`<button type="button" class="ib" data-a="home" aria-label="뒤로">${ic('back')}</button><input id="q" type="search" placeholder="${canOcr?'캡처 속 글자·메모·폴더 이름으로 찾기':'메모·폴더 이름으로 찾기'}" style="margin-right:8px" enterkeyhint="search" aria-label="찾기">`;
   const qi=document.getElementById('q');qi.value=S.q;qi.oninput=()=>{S.q=qi.value;render()};
  }
  const q=S.q.trim().toLowerCase();
  const res=q?S.items.filter(i=>(i.memo||'').toLowerCase().includes(q)||fname(i.folderId).toLowerCase().includes(q)||(i.text||'').toLowerCase().includes(q)).sort((a,b)=>b.added-a.added):[];
  mn.innerHTML=demoBar+(q?(res.length?`<div class="res-h">${res.length}장 찾았어요</div><div class="shots">${res.map(shot).join('')}</div>`:`<div class="empty"><h2>찾는 캡처가 없어요</h2><p>다른 낱말로 찾아보세요</p></div>`)
   :`<div class="tip">${canOcr?'캡처 속 글자(예: 김치찌개), 메모, 폴더 이름으로 찾을 수 있어요.':'메모와 폴더 이름으로 찾을 수 있어요. 캡처 속 글자로 찾기는 안드로이드 앱에서 돼요.'}</div>`);
 }
 renderSelBar();
}
const shot=i=>`<button type="button" class="sh ${S.sel&&S.sel.has(i.id)?'sel':''}" data-a="shot" data-id="${esc(i.id)}" aria-label="캡처${i.memo?' '+esc(i.memo):''}"><img src="${src(i,'thumb')}" alt="" loading="lazy">${S.demo?'<span class="tag">예시</span>':''}${S.sel?`<span class="ck">${ic('check')}</span>`:''}${i.memo?`<span class="mm">${esc(i.memo)}</span>`:''}</button>`;
function renderSelBar(){let b=document.getElementById('selbar');if(!S.sel){if(b)b.remove();return}
 if(!b){b=document.createElement('div');b.id='selbar';b.className='selbar';document.body.appendChild(b)}
 const d=S.sel.size?'':'disabled';b.innerHTML=`<button type="button" ${d} data-a="moveSel">${ic('move')}폴더 옮기기</button><button type="button" ${d} data-a="shareSel">${ic('share')}공유</button><button type="button" ${d} data-a="delSel">${ic('trash')}지우기</button>`}

/* ---------- 바텀시트 ---------- */
const stack=[];
function sheet(html,onMount){const dim=document.createElement('div');dim.className='dim';const sh=document.createElement('div');sh.className='sheet';sh.setAttribute('role','dialog');sh.innerHTML=`<button type="button" class="shx" aria-label="닫기">×</button>`+html;dim.appendChild(sh);document.body.appendChild(dim);
 const o={sh,dim,close(){dim.remove();const i=stack.indexOf(o);if(i>=0)stack.splice(i,1);o.onClose&&o.onClose()}};
 dim.addEventListener('click',e=>{if(e.target===dim)o.close()});sh.querySelector('.shx').onclick=()=>o.close();stack.push(o);onMount&&onMount(sh,o);return o}
function folderPicker(title,cb,opt={}){
 return sheet(`<h3>${esc(title)}</h3><div class="chips">${S.folders.map(f=>`<button type="button" class="chip" data-f="${esc(f.id)}">${esc(f.name)}</button>`).join('')}<button type="button" class="chip" data-new="1">+ 새 폴더</button></div>
 ${opt.later?`<div class="row"><button type="button" class="go2" data-f="">나중에 정리하기</button></div>`:''}${opt.note?`<div class="tip">${esc(opt.note)}</div>`:''}`,(sh,o)=>{
  sh.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.classList.contains('shx'))return;
   if(b.dataset.new){nameSheet('새 폴더 만들기','',async n=>{const f=await addFolder(n);o.done=true;o.close();cb(f.id)});return}
   if(b.dataset.f!==undefined){o.done=true;o.close();cb(b.dataset.f||null)}})});
}
function nameSheet(title,val,cb){sheet(`<h3>${esc(title)}</h3><input id="nm" maxlength="20" placeholder="예: 요리법" value="${esc(val)}" enterkeyhint="done" aria-label="폴더 이름"><div class="chips">${SUGGEST.filter(n=>!S.folders.some(f=>f.name===n)).map(n=>`<button type="button" class="chip" data-s="${n}">${n}</button>`).join('')}</div><div class="tip hide" id="err" role="alert"></div><div class="row"><button type="button" class="go2" data-x="1">취소</button><button type="button" class="go" data-ok="1">저장</button></div>`,(sh,o)=>{
 const inp=sh.querySelector('#nm');const ok=()=>{const n=inp.value.trim();const er=sh.querySelector('#err');
  if(!n){er.textContent='폴더 이름을 적어 주세요';er.classList.remove('hide');return}
  if(S.folders.some(f=>f.name===n&&n!==val)){er.textContent='같은 이름의 폴더가 이미 있어요';er.classList.remove('hide');return}
  o.close();cb(n)};
 inp.onkeydown=e=>{if(e.key==='Enter')ok()};
 sh.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.s){inp.value=b.dataset.s;ok()}else if(b.dataset.ok)ok();else if(b.dataset.x)o.close()})})}

/* ---------- 동작 ---------- */
async function addFolder(name){const f={id:uid(),name,color:COLORS[S.folders.length%COLORS.length],created:Date.now()};S.folders.push(f);if(!S.demo)await DB.put('folders',f);return f}
async function saveItem(it){if(S.demo)return true;return DB.put('items',it)}
let toastT;
function toast(msg,act,fn){document.querySelector('.toast')?.remove();clearTimeout(toastT);const t=document.createElement('div');t.className='toast';t.setAttribute('role','status');const sp=document.createElement('span');sp.textContent=msg;t.appendChild(sp);
 if(act){const b=document.createElement('button');b.type='button';b.textContent=act;b.onclick=()=>{t.remove();fn()};t.appendChild(b)}document.body.appendChild(t);toastT=setTimeout(()=>t.remove(),act?6000:2800)}
async function makeThumb(blob){try{const bm=await createImageBitmap(blob);const w=Math.min(360,bm.width),h=Math.round(bm.height*w/bm.width);const c=document.createElement('canvas');c.width=w;c.height=Math.min(h,w*3);c.getContext('2d').drawImage(bm,0,0,w,h);const out=await new Promise(ok=>c.toBlob(ok,'image/webp',.8));const r={thumb:out||blob,w:bm.width,h:bm.height};bm.close&&bm.close();return r}catch(e){return null}}

let pending=null; // 지금 폴더를 고르는 중인 가져오기 (추천 폴더 표시용)
async function importFiles(list){
 list=list.filter(x=>x&&x.blob&&/^image\//.test(x.blob.type||'image/'));if(!list.length)return;
 if(S.demo)demoOff();
 const keys=new Set(S.items.map(i=>i.key));const fresh=[];let dup=0,bad=0;
 for(const x of list){const key=(x.name||'')+'|'+x.blob.size;if(x.name&&keys.has(key)){dup++;continue}const t=await makeThumb(x.blob);if(!t){bad++;continue}keys.add(key);
  fresh.push({id:uid(),key,full:x.blob,thumb:t.thumb,w:t.w,h:t.h,memo:'',folderId:null,added:Date.now()+fresh.length})}
 if(!fresh.length){toast(dup?'이미 가져온 캡처라 건너뛰었어요':'사진을 열 수 없었어요');return}
 const extra=[dup&&`이미 있는 ${dup}장은 건너뛰었어요`,bad&&`열 수 없는 ${bad}장은 뺐어요`].filter(Boolean).join(' · ');
 // 먼저 '정리 안 한 캡처'로 저장해 둬요 (창을 그냥 닫아도 사라지지 않게)
 let failed=0;for(const it of fresh){S.items.push(it);if(!await saveItem(it))failed++}
 render();
 if(failed){toast('휴대폰 저장 공간이 부족해서 일부를 저장하지 못했어요')}
 fresh.forEach(it=>queueOcr(it));
 pending={ids:fresh.map(i=>i.id)};
 const o=folderPicker(`캡처 ${fresh.length}장을 어디에 넣을까요?`,async fid=>{
  pending=null;
  if(fid)for(const it of fresh){it.folderId=fid;await saveItem(it)}
  if(S.view==='folder')S.folder=fid;render();
  afterImport(`${fname(fid)}에 ${fresh.length}장 넣었어요`+(extra?' · '+extra:''));
 },{later:true,note:canOcr?'캡처 속 글자를 읽어서 어울리는 폴더에 \'추천\'을 붙여요.':''});
 pending.sheet=o;o.onClose=()=>{if(!o.done){pending=null;afterImport(`'정리 안 한 캡처'에 ${fresh.length}장 넣었어요`)}};
 markRec();
}
function afterImport(msg){
 if(APP&&Bridge.canDelete&&Bridge.canDelete())toast(msg,'원본 지우기',()=>Bridge.deleteOriginals());
 else{toast(msg);let seen='1';try{seen=localStorage.getItem('ssok_tip')}catch(e){}if(!seen)setTimeout(cleanTip,700)}
}
function cleanTip(){try{localStorage.setItem('ssok_tip','1')}catch(e){}
 sheet(`<h3>앨범에 남은 원본은 지워도 돼요</h3><p>가져온 캡처는 쏙에 따로 보관돼요. 앨범을 깔끔하게 하려면 원본을 지워 주세요.</p><div class="tip">${APP?'갤러리 앱에서 캡처를 골라 지워 주세요.':'아이폰: 사진 앱 → 앨범 → 스크린샷 → 선택 → 삭제<br>안드로이드: 갤러리 앱에서 캡처를 골라 삭제'}</div><div class="row"><button type="button" class="go" data-x="1">알겠어요</button></div>`,(sh,o)=>sh.querySelector('[data-x]').onclick=()=>o.close())}
window.onShareFail=()=>toast('공유하지 못했어요');
window.onDeleted=n=>{if(n>0)toast(`앨범에서 원본 ${n}장을 지웠어요`);else if(n<0)cleanTip()};

/* 폴더 추천: 폴더 이름이 글자에 있거나, 기본 폴더(요리법 등)의 낱말이 많이 나오면 그 폴더 */
function suggest(text){if(!text)return null;const t=text.toLowerCase().replace(/\s+/g,' ');let best=null,score=0;
 for(const f of S.folders){let s=0;const n=f.name.toLowerCase();if(n.length>=2&&t.includes(n))s+=3;for(const w of WORDS[f.name]||[])if(t.includes(w))s++;if(s>score){score=s;best=f.id}}
 return score>=2?best:null}
function markRec(){if(!pending||!pending.sheet)return;const cnt={};
 for(const id of pending.ids){const it=S.items.find(x=>x.id===id);const f=it&&suggest(it.text);if(f)cnt[f]=(cnt[f]||0)+1}
 let best=null,n=0;for(const k in cnt)if(cnt[k]>n){n=cnt[k];best=k}
 pending.sheet.sh.querySelectorAll('[data-f]').forEach(b=>b.classList.toggle('rec',!!best&&b.dataset.f===best))}

/* 글자 읽기 (안드로이드 앱만, 폰 안에서 읽어요) — 한 장씩 차례로 */
const ocrQ=[];let ocrBusy=null;
function queueOcr(it){if(!canOcr||S.demo||it.text!=null||(it.ocrTry||0)>=3)return;if(!ocrQ.includes(it.id))ocrQ.push(it.id);nextOcr()}
async function nextOcr(){if(ocrBusy||!ocrQ.length)return;const id=ocrQ.shift();const it=S.items.find(x=>x.id===id);if(!it||!(it.full instanceof Blob)){nextOcr();return}
 ocrBusy=id;try{const bm=await createImageBitmap(it.full);const sc=Math.min(1,2400/bm.height,1440/bm.width);const c=document.createElement('canvas');c.width=Math.round(bm.width*sc);c.height=Math.round(bm.height*sc);c.getContext('2d').drawImage(bm,0,0,c.width,c.height);bm.close&&bm.close();
  Bridge.ocr(id,c.toDataURL('image/jpeg',.9))}catch(e){ocrBusy=null;nextOcr()}}
window.onOcr=async(id,text)=>{ocrBusy=null;const it=S.items.find(x=>x.id===id);
 if(it){if(typeof text==='string'){it.text=text.slice(0,5000)}else{it.ocrTry=(it.ocrTry||0)+1}await saveItem(it);
  if(pending&&pending.ids.includes(id))markRec();if(S.view==='search')render()}
 nextOcr()};

async function moveItems(ids,fid){const moved=[];for(const id of ids){const it=S.items.find(x=>x.id===id);if(it&&it.folderId!==fid){moved.push([it,it.folderId]);it.folderId=fid;await saveItem(it)}}
 S.sel=null;render();if(moved.length)toast(`${fname(fid)}(으)로 ${moved.length}장 옮겼어요`,'되돌리기',async()=>{for(const[it,old]of moved){it.folderId=old;await saveItem(it)}render()});else toast('이미 이 폴더에 있어요')}
let delTimer=null,delGone=[];
async function flushDel(){clearTimeout(delTimer);const g=delGone;delGone=[];if(S.demo)return;for(const x of g){await DB.del('items',x.id);freeUrls(x)}}
async function delItems(ids){await flushDel();const gone=S.items.filter(i=>ids.includes(i.id));S.items=S.items.filter(i=>!ids.includes(i.id));S.sel=null;render();delGone=gone;
 toast(`캡처 ${gone.length}장을 지웠어요`,'되돌리기',()=>{clearTimeout(delTimer);S.items.push(...delGone);delGone=[];render()});
 delTimer=setTimeout(flushDel,6200)}
const blobToData=b=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(b)});
async function shareItems(ids){const its=S.items.filter(i=>ids.includes(i.id)&&i.full instanceof Blob).slice(0,20);
 if(!its.length){toast(S.demo?'예시는 공유할 수 없어요':'공유할 캡처가 없어요');return}
 if(APP&&Bridge.shareImages){try{Bridge.shareImages(JSON.stringify(await Promise.all(its.map(i=>blobToData(i.full)))))}catch(e){toast('공유하지 못했어요')}return}
 try{const files=its.map((i,n)=>new File([i.full],`ssok-${n+1}.${(i.full.type.split('/')[1]||'png').replace(/[^a-z0-9]/g,'')}`,{type:i.full.type}));
  if(navigator.canShare&&navigator.canShare({files})){await navigator.share({files});return}}catch(e){if(e.name==='AbortError')return}
 toast('이 브라우저는 공유를 지원하지 않아요')}
function folderMenu(){const f=S.folders.find(x=>x.id===S.folder);if(!f)return;
 sheet(`<h3>${esc(f.name)}</h3><div style="display:flex;flex-direction:column;gap:8px"><button type="button" class="go2" data-m="rename">폴더 이름 바꾸기</button><button type="button" class="go2" data-m="del" style="color:#B42318">폴더 지우기</button></div>`,(sh,o)=>sh.addEventListener('click',e=>{const m=e.target.closest('button')?.dataset.m;if(!m)return;o.close();
  if(m==='rename')nameSheet('폴더 이름 바꾸기',f.name,async n=>{f.name=n;if(!S.demo)await DB.put('folders',f);render();toast('이름을 바꿨어요')});
  else{const n=inFolder(f.id).length;sheet(`<h3>'${esc(f.name)}' 폴더를 지울까요?</h3><p>${n?`안에 있는 캡처 ${n}장은 지워지지 않고 '정리 안 한 캡처'로 옮겨져요.`:'빈 폴더예요.'}</p><div class="row"><button type="button" class="go2" data-x="1">취소</button><button type="button" class="go" data-ok="1" style="background:#B42318">지우기</button></div>`,(s2,o2)=>s2.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b||b.classList.contains('shx'))return;o2.close();if(!b.dataset.ok)return;
   for(const it of inFolder(f.id)){it.folderId=null;await saveItem(it)}S.folders=S.folders.filter(x=>x!==f);if(!S.demo)await DB.del('folders',f.id);S.view='home';render();toast('폴더를 지웠어요')}))}}))}

/* ---------- 크게 보기 ---------- */
let viewer=null;
function openViewer(id){const it=S.items.find(x=>x.id===id);if(!it)return;
 const v=document.createElement('div');v.className='viewer';v.setAttribute('role','dialog');
 v.innerHTML=`<div class="top"><button type="button" class="ib" data-v="close" aria-label="닫기" style="color:#fff">${ic('x')}</button><span>${esc(fname(it.folderId))} · ${fmt.format(it.added)}</span><span style="width:48px"></span></div><div class="img"><img src="${src(it,'full')}" alt="캡처"></div>
 <div class="memo"><textarea rows="1" maxlength="200" placeholder="메모 남기기 (예: 다음 주에 만들기)" aria-label="메모">${esc(it.memo)}</textarea></div>
 <div class="bot"><button type="button" data-v="move">${ic('move')}폴더 옮기기</button><button type="button" data-v="share">${ic('share')}공유</button><button type="button" data-v="del">${ic('trash')}지우기</button></div>`;
 document.body.appendChild(v);viewer={v,it,m0:it.memo};const ta=v.querySelector('textarea');ta.oninput=()=>{clearTimeout(memoT);memoT=setTimeout(saveMemoNow,800)};
 v.addEventListener('click',e=>{const a=e.target.closest('[data-v]')?.dataset.v;if(!a)return;
  if(a==='close')closeViewer();
  else if(a==='move')folderPicker('어느 폴더로 옮길까요?',fid=>{closeViewer();moveItems([it.id],fid)});
  else if(a==='share')shareItems([it.id]);
  else if(a==='del'){closeViewer();delItems([it.id])}})}
async function closeViewer(){if(!viewer)return;const{v,it,m0}=viewer;viewer=null;clearTimeout(memoT);const m=v.querySelector('textarea').value.trim();v.remove();
 if(m!==it.memo){it.memo=m;await saveItem(it)}if(m!==m0){render();toast(m?'메모를 저장했어요':'메모를 지웠어요')}}
// 메모는 쓰는 중에도 저장해요 (앱을 갑자기 닫아도 남게)
let memoT;function saveMemoNow(){clearTimeout(memoT);if(!viewer)return;const{v,it}=viewer;const m=v.querySelector('textarea').value.trim();if(m!==it.memo){it.memo=m;saveItem(it)}}

/* ---------- 예시 (저장하지 않아요) ---------- */
function demoImg(title,lines,color){const l=lines.map((t,i)=>`<rect x="40" y="${360+i*90}" width="${520-(i%3)*90}" height="34" rx="8" fill="#E7E9EE"/><text x="52" y="${384+i*90}" font-size="24" fill="#555">${t}</text>`).join('');
 return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 1067"><rect width="600" height="1067" fill="#fff"/><rect width="600" height="300" fill="${color}"/><text x="40" y="250" font-size="44" font-weight="700" fill="#fff">${title}</text>${l}<text x="300" y="1030" font-size="26" text-anchor="middle" fill="#B0B4BB">예시 이미지</text></svg>`)}
function demoOn(){S.real={folders:S.folders,items:S.items};S.demo=true;
 const fs=[['요리법','#B54E26'],['쇼핑','#4A7BD0'],['육아팁','#3E9C74']].map(([n,c],i)=>({id:'d'+i,name:n,color:c,created:0}));
 const mk=(f,t,lines,c,memo,ago)=>{const u=demoImg(t,lines,c);return{id:uid(),folderId:f,thumb:u,full:u,memo,added:Date.now()-ago*36e5,text:[t,...lines].join(' ')}};
 S.folders=fs;S.items=[mk('d0','김치찌개 황금레시피',['재료 2인분','돼지고기 200g','묵은지 1/4포기'],'#B54E26','다음 주말에 만들기',1),mk('d0','에어프라이어 감자',['감자 3개','180도 15분'],'#C9653F','',30),mk('d0','10분 계란말이',['계란 4개','대파 조금'],'#E07A55','',60),
  mk('d1','겨울 패딩 할인',['정가 159,000원','쿠폰 적용가'],'#4A7BD0','사이즈 M',5),mk('d1','장바구니',['기저귀 3팩','물티슈'],'#3D6CC0','',80),
  mk('d2','수면 루틴 만들기',['저녁 8시 목욕','조명 낮추기'],'#3E9C74','꼭 해 보기',10),mk('d2','이유식 2단계',['쌀죽 + 소고기'],'#2F8A63','',90),mk(null,'오늘의 뉴스',['헤드라인','요약'],'#777','',2)];
 S.view='home';S.sel=null;render()}
function demoOff(){if(!S.demo)return;S.folders=S.real.folders;S.items=S.real.items;S.real=null;S.demo=false;S.view='home';S.sel=null;render()}

/* ---------- 공유하기로 받은 캡처 ---------- */
// 안드로이드 앱: 네이티브가 캐시에 둔 파일 목록을 알려 줘요
const ready=new Promise(r=>window.__ready=r);
window.onSharedImages=async list=>{await ready;const out=[];
 for(const x of Array.isArray(list)?list:[]){try{if(!/^[A-Za-z0-9._-]+$/.test(x.f))continue;const r=await fetch('/shared/'+x.f);if(!r.ok)continue;const b=await r.blob();out.push({blob:new Blob([b],{type:x.m||b.type||'image/png'}),name:String(x.n||x.f)})}catch(e){}}
 try{Bridge.clearShared()}catch(e){}
 if(out.length)importFiles(out);else toast('받은 사진을 열 수 없었어요')};
// 웹페이지(홈 화면 앱): 서비스워커가 잠깐 보관해 둔 파일을 가져와요
async function takeWebShare(){if(!/[?&]shared=1/.test(location.search)||!('caches' in window))return;
 history.replaceState(null,'',location.pathname);const out=[];
 try{const box=await caches.open('ssok-share');for(const req of await box.keys()){const r=await box.match(req);if(r){out.push({blob:await r.blob(),name:decodeURIComponent(r.headers.get('x-name')||'')})}await box.delete(req)}}catch(e){}
 if(out.length)importFiles(out)}

/* ---------- 이벤트 ---------- */
const fileIn=document.getElementById('file');
fileIn.onchange=()=>{const l=[...fileIn.files].map(f=>({blob:f,name:f.name}));fileIn.value='';importFiles(l)};
fab.onclick=()=>fileIn.click();
document.body.addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b||b.closest('.sheet,.viewer'))return;const a=b.dataset.a;
 if(a==='import')return fileIn.click();
 if(a==='search'){S.view='search';S.q='';render();document.getElementById('q')?.focus();return}
 if(a==='home'){S.view='home';S.sel=null;render();return}
 if(a==='open'){S.view='folder';S.folder=b.dataset.id||null;render();scrollTo(0,0);return}
 if(a==='newFolder')return nameSheet('새 폴더 만들기','',async n=>{await addFolder(n);render();toast(`'${n}' 폴더를 만들었어요`)});
 if(a==='quick'){const n=b.dataset.n;if(!S.folders.some(f=>f.name===n))await addFolder(n);render();toast(`'${n}' 폴더를 만들었어요`);return}
 if(a==='fmenu')return folderMenu();
 if(a==='selOn'){S.sel=new Set();render();return}
 if(a==='selOff'){S.sel=null;render();return}
 if(a==='selAll'){const its=inFolder(S.folder);S.sel=S.sel.size===its.length?new Set():new Set(its.map(i=>i.id));render();return}
 if(a==='shot'){if(S.sel){const id=b.dataset.id;S.sel.has(id)?S.sel.delete(id):S.sel.add(id);render()}else openViewer(b.dataset.id);return}
 if(a==='moveSel')return folderPicker(`${S.sel.size}장을 어디로 옮길까요?`,fid=>moveItems([...S.sel],fid));
 if(a==='shareSel')return shareItems([...S.sel]);
 if(a==='delSel')return delItems([...S.sel]);
 if(a==='demoOn')return demoOn();
 if(a==='demoOff')return demoOff();
});
/* 뒤로 가기: 열린 창부터 닫기 */
window.onBackKey=()=>{if(window.AppInfo&&AppInfo.close())return true;if(viewer){closeViewer();return true}if(stack.length){stack[stack.length-1].close();return true}if(S.sel){S.sel=null;render();return true}if(S.view!=='home'){S.view='home';render();return true}return false};
document.addEventListener('keydown',e=>{if(e.key==='Escape')window.onBackKey()});
window.addEventListener('pagehide',flushDel);
window.addEventListener('pagehide',saveMemoNow);document.addEventListener('visibilitychange',()=>{if(document.hidden)saveMemoNow()});
// 웹페이지: 휴대폰 '뒤로'를 누르면 창을 닫고, 첫 화면에서만 나가요
if(!APP){history.pushState({ssok:1},'');window.addEventListener('popstate',()=>{if(window.onBackKey())history.pushState({ssok:1},'');else history.back()})}

(async()=>{
 if(window.AppInfo)AppInfo.init();
 await DB.open();
 S.folders=(await DB.all('folders')).sort((a,b)=>a.created-b.created);S.items=await DB.all('items');render();
 window.__ready();
 S.items.forEach(queueOcr);
 takeWebShare();
 if(!APP&&'serviceWorker' in navigator&&/\.github\.io$/.test(location.hostname))navigator.serviceWorker.register('sw.js').catch(()=>{});
})();
}

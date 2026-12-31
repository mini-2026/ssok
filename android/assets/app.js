/* 쏙: 캡처를 폴더별로 모아 두는 앱. 모든 데이터는 이 기기(IndexedDB)에만 저장해요. */
/* 이미지로 저장할 때도 우리 글꼴이 쓰이게 미리 불러와요 */
try{['400 16px NotoKR','700 16px NotoKR','16px AppSym','16px AppEmoji'].forEach(function(f){document.fonts.load(f).catch(function(){})})}catch(e){}
{
'use strict';
/* 화면 색·글자 크기: 정보 창(왼쪽 아래 버전) '화면' 카드에서 바꿈 (모든 앱 같게, 12/21). 화면 색 기본은 밝게 */
{const VK='ssok_view';let v={theme:'light',size:1};try{const o=JSON.parse(localStorage.getItem(VK)||'{}');if(['auto','light','dark'].includes(o.theme)&&o.thLight2)v.theme=o.theme;v.thLight2=1;/* 12/21 저장된 화면 색을 한 번 밝게 */if([1,1.15,1.3].includes(o.size))v.size=o.size}catch(e){}
 try{localStorage.setItem(VK,JSON.stringify(v))}catch(e){}
 const apply=()=>{const r=document.documentElement;if(v.theme==='auto')r.removeAttribute('data-theme');else r.setAttribute('data-theme',v.theme);r.style.zoom=v.size===1?'':String(v.size);r.style.setProperty('--vz',v.size===1?'1':String(1/v.size));
  const dk=v.theme==='dark'||(v.theme==='auto'&&matchMedia('(prefers-color-scheme: dark)').matches),m=document.querySelector('meta[name=theme-color]');if(m)m.content=dk?'#1A1714':'#F4EFE6'};
 window.APP_VIEW={sizes:[[1,'보통'],[1.15,'크게'],[1.3,'아주 크게']],get:()=>({theme:v.theme,size:v.size}),
  set:(k,x)=>{if(k==='theme'&&['auto','light','dark'].includes(x))v.theme=x;else if(k==='size'&&[1,1.15,1.3].includes(+x))v.size=+x;else return;apply();try{localStorage.setItem(VK,JSON.stringify(v))}catch(e){}}};
 apply();try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',apply)}catch(e){}}
const I={
 next:'<path d="M9 18l6-6-6-6"/>',zoom:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5M11 8v6M8 11h6"/>',txt:'<path d="M5 7V4h14v3M12 4v16M9 20h6"/>',
 back:'<path d="M15 18l-6-6 6-6"/>',search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',check:'<path d="M5 12l5 5 9-10"/>',
 folder:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',move:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M10 13h6M13 10l3 3-3 3"/>',
 share:'<path d="M12 3v12M8 7l4-4 4 4"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>',trash:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
 more:'<circle cx="12" cy="5" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="12" cy="19" r="1.4"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',plus:'<path d="M12 5v14M5 12h14"/>',
 inbox:'<path d="M4 13l2-8h12l2 8v6H4z"/><path d="M4 13h5l1 2h4l1-2h5"/>',shot:'<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M10 18h4"/>',sel:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 12l3 3 5-6"/>',
 pin:'<path d="M9 3h6l-1 7 4 4H6l4-4z"/><path d="M12 14v7"/>',pdf:'<path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6"/><path d="M9 13h6M9 17h4"/>',
 up:'<path d="M6 15l6-6 6 6"/>',down:'<path d="M6 9l6 6 6-6"/>',save:'<path d="M12 3v12M7 10l5 5 5-5"/><path d="M5 21h14"/>',load:'<path d="M12 15V3M7 8l5-5 5 5"/><path d="M5 21h14"/>'
};
const ic=n=>`<svg viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const COLORS=['#B54E26','#4A7BD0','#3E9C74','#9A6BC4','#C79A2B','#4A9FB0','#B5527A'];
const SUGGEST=['요리법','쇼핑','육아팁','여행','공부','건강'];
// 기본 폴더 그림 (이름이 같을 때만). 캡처가 들어가면 캡처가 대신 보여요
const FPIC=new Map([['요리법','cook'],['쇼핑','shop'],['육아팁','baby'],['여행','trip'],['공부','study'],['건강','health']]);
const fpic=n=>FPIC.has(n)?`<img src="img/${FPIC.get(n)}.webp" alt="" width="64" height="64">`:'';
const epic=k=>`<img class="epic" src="img/${k}.webp" alt="" width="144" height="144">`;
/* 캡처 속 글자로 폴더를 추천할 때 쓰는 낱말 (폴더 이름이 이것과 같을 때만 써요) */
const WORDS={'요리법':['레시피','재료','큰술','작은술','티스푼','분량','인분','볶','끓','굽','양념','조리','반죽','에어프라이어','오븐','간장','설탕','소금','다진'],
 '쇼핑':['원','할인','쿠폰','배송','장바구니','구매','주문','결제','최저가','무료배송','리뷰','사이즈','옵션','특가','정가'],
 '육아팁':['아기','아이','육아','개월','이유식','수면','기저귀','분유','어린이집','유치원','발달','엄마','아빠','놀이'],
 '여행':['호텔','숙소','항공','공항','여행','체크인','관광','맛집','코스','일정','예약','투어','입장'],
 '공부':['문제','정답','해설','공부','시험','단어','강의','요약','개념','공식','학습'],
 '건강':['운동','스트레칭','칼로리','건강','병원','증상','영양','수면','다이어트','혈압']};
const fmt=new Intl.DateTimeFormat('ko-KR',{month:'long',day:'numeric'}),fmtY=new Intl.DateTimeFormat('ko-KR',{year:'numeric',month:'long',day:'numeric'});
const dayOf=t=>(new Date(t).getFullYear()===new Date().getFullYear()?fmt:fmtY).format(t);
const APP=!!(window.Bridge&&Bridge.isApp&&Bridge.isApp());
const canOcr=APP&&typeof Bridge.ocr==='function';

/* ---------- 저장: 기기 안 IndexedDB (안 되면 이번 실행 동안만 메모리) ---------- */
const DB={db:null,tried:false,mem:{folders:[],items:[]},
 async open(){try{this.db=await new Promise((ok,no)=>{const r=indexedDB.open('ssok',1);r.onupgradeneeded=()=>{r.result.createObjectStore('folders',{keyPath:'id'});r.result.createObjectStore('items',{keyPath:'id'})};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}catch(e){this.db=null}this.tried=true},
 async all(s){if(!this.db)return this.mem[s].slice();return new Promise(ok=>{try{const q=this.db.transaction(s).objectStore(s).getAll();q.onsuccess=()=>ok(q.result);q.onerror=()=>ok([])}catch(e){ok([])}})},
 async put(s,v){if(!this.db){const a=this.mem[s],i=a.findIndex(x=>x.id===v.id);i<0?a.push(v):a[i]=v;return true}return new Promise(ok=>{try{const t=this.db.transaction(s,'readwrite');t.objectStore(s).put(v);t.oncomplete=()=>ok(true);t.onerror=t.onabort=()=>ok(false)}catch(e){ok(false)}})},
 async del(s,id){if(!this.db){this.mem[s]=this.mem[s].filter(x=>x.id!==id);return}return new Promise(ok=>{try{const t=this.db.transaction(s,'readwrite');t.objectStore(s).delete(id);t.oncomplete=ok;t.onerror=ok}catch(e){ok()}})}};

const S={folders:[],items:[],trash:[],view:'home',folder:null,q:'',sel:null,demo:false,real:null,homeY:0};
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
 const demoBar=S.demo?`<div class="demo">예시를 보는 중이에요 · 저장되지 않아요<button type="button" data-a="demoOff">예시 닫기</button></div>`:DB.db||!DB.tried?'':`<div class="demo" role="alert">저장소를 열 수 없어요. 지금 넣는 캡처는 쏙을 닫으면 사라져요</div>`;
 if(S.view==='home'){
  hd.innerHTML=`<h1>쏙</h1><button type="button" class="ib" data-a="search" aria-label="찾기">${ic('search')}</button><button type="button" class="ib" data-a="hmenu" aria-label="메뉴 (백업·폴더 순서)">${ic('more')}</button>`;
  const inbox=inFolder(null);
  if(!S.folders.length&&!S.items.length){
   mn.innerHTML=demoBar+`<div class="empty">${epic('hello')}<h2>캡처를 폴더별로 모아 둬요</h2><p>앨범에 섞인 캡처를 가져와서<br>요리법·쇼핑처럼 폴더로 나눠 둘 수 있어요</p><button type="button" class="go" data-a="import">${ic('shot')}캡처 가져오기</button>
   <div class="lbl">자주 쓰는 폴더 바로 만들기</div><div class="chips">${SUGGEST.map(n=>`<button type="button" class="chip" data-a="quick" data-n="${n}">${fpic(n)}+ ${n}</button>`).join('')}</div>
   <p style="margin-top:20px"><button type="button" class="link" data-a="demoOn">예시로 둘러보기</button></p><p><button type="button" class="link" data-a="restore">백업 불러오기</button></p></div>`;fab.classList.add('hide');renderSelBar();return;}
  mn.innerHTML=demoBar+oldBanner()+(inbox.length?`<button type="button" class="inbox" data-a="open" data-id="">${ic('inbox')}<span><b>정리 안 한 캡처 ${inbox.length}장</b><small>눌러서 폴더로 옮겨 주세요</small></span></button>`:'')+
  `<div class="grid">${S.folders.map(f=>{const its=inFolder(f.id),c=its.slice(0,4);return `<button type="button" class="fd" data-a="open" data-id="${esc(f.id)}"><div class="cov ${c.length<2?'one':''}">${c.length?c.map(i=>`<img src="${src(i,'thumb')}" alt="" loading="lazy">`).join(''):`<div class="ph" style="background:${esc(f.color)}">${fpic(f.name)?`<span class="fp">${fpic(f.name)}</span>`:ic('folder')}</div>`}</div><div class="nm"><b>${f.pin?`<span class="pin" aria-label="고정">${ic('pin')}</span>`:''}${esc(f.name)}</b><small>${its.length}장</small></div></button>`}).join('')}
  <button type="button" class="fd add" data-a="newFolder">${ic('plus')}새 폴더</button></div>`;
 } else if(S.view==='folder'){
  const its=inFolder(S.folder),isInbox=S.folder===null;
  hd.innerHTML=S.sel?selHead(its)
   :`<button type="button" class="ib" data-a="home" aria-label="뒤로">${ic('back')}</button><h1>${esc(fname(S.folder))}</h1>${its.length?`<button type="button" class="ib" data-a="selOn" aria-label="여러 장 고르기">${ic('sel')}</button>`:''}${isInbox?'':`<button type="button" class="ib" data-a="fmenu" aria-label="폴더 메뉴">${ic('more')}</button>`}`;
  mn.innerHTML=demoBar+(its.length?`${isInbox&&!S.sel?`<button type="button" class="go tri" data-a="tri">${ic('move')}한 장씩 정리</button>`:''}<div class="shots">${its.map(shot).join('')}</div>`:`<div class="empty">${epic(isInbox?'done':'hello')}<h2>${isInbox?'모두 정리했어요':'아직 캡처가 없어요'}</h2><p>${isInbox?'새 캡처를 가져오면 여기에 모여요':'캡처를 가져올 때 이 폴더를 고르면 돼요'}</p>${isInbox?'':`<button type="button" class="go" data-a="import">캡처 가져오기</button>`}</div>`);
 } else {
  const res=found();
  if(S.sel)hd.innerHTML=selHead(res);
  else if(!document.getElementById('q')){
   hd.innerHTML=`<button type="button" class="ib" data-a="home" aria-label="뒤로">${ic('back')}</button><input id="q" type="search" placeholder="${canOcr?'캡처 속 글자·메모·폴더 이름으로 찾기':'메모·폴더 이름으로 찾기'}" style="margin-right:8px" enterkeyhint="search" aria-label="찾기"><button type="button" class="ib hide" id="qsel" data-a="selOn" aria-label="여러 장 고르기">${ic('sel')}</button>`;
   const qi=document.getElementById('q');qi.value=S.q;qi.oninput=()=>{S.q=qi.value;render()};
  }
  const q=S.q.trim();document.getElementById('qsel')?.classList.toggle('hide',!res.length);
  mn.innerHTML=demoBar+(q?(res.length?`<div class="res-h">${res.length}장 찾았어요</div><div class="shots">${res.map(shot).join('')}</div>`:`<div class="empty">${epic('find')}<h2>찾는 캡처가 없어요</h2><p>다른 단어로 찾아 주세요</p></div>`)
   :`<div class="tip">${canOcr?'캡처 속 글자(예: 김치찌개), 메모, 폴더 이름으로 찾을 수 있어요.':'메모와 폴더 이름으로 찾을 수 있어요. 캡처 속 글자로 찾기는 안드로이드 앱에서 돼요.'}</div>`);
 }
 renderSelBar();
}
// 찾기: 띄어쓰기는 무시하고, 여러 단어를 쓰면 모두 들어 있는 캡처만
const flat=t=>String(t||'').toLowerCase().replace(/\s+/g,'');
function found(){const w=S.q.trim().toLowerCase().split(/\s+/).filter(Boolean);if(!w.length)return[];
 return S.items.filter(i=>{const t=[i.memo,fname(i.folderId),i.text].map(flat).join('\n');return w.every(x=>t.includes(x))}).sort((a,b)=>b.added-a.added)}
const listNow=()=>S.view==='search'?found():inFolder(S.folder);
const selHead=its=>`<button type="button" class="ib" data-a="selOff" aria-label="고르기 끝내기">${ic('x')}</button><h1 aria-label="${S.sel.size}장 골랐어요">${S.sel.size}장</h1><button type="button" class="go2" data-a="selAll" style="margin-right:4px">${its.length&&S.sel.size===its.length?'모두 풀기':'모두 고르기'}</button>`;
const shot=i=>`<button type="button" class="sh ${S.sel&&S.sel.has(i.id)?'sel':''}" data-a="shot" data-id="${esc(i.id)}" ${S.sel?`aria-pressed="${S.sel.has(i.id)}"`:''} aria-label="${fmt.format(i.added)} 캡처${i.memo?' '+esc(i.memo):''}"><img src="${src(i,'thumb')}" alt="" loading="lazy">${S.demo?'<span class="tag">예시</span>':''}${S.sel?`<span class="ck">${ic('check')}</span>`:''}${i.memo?`<span class="mm">${esc(i.memo)}</span>`:''}</button>`;
function renderSelBar(){let b=document.getElementById('selbar');if(!S.sel){if(b)b.remove();return}
 if(!b){b=document.createElement('div');b.id='selbar';b.className='selbar';document.body.appendChild(b)}
 const d=S.sel.size?'':'disabled';b.innerHTML=`<button type="button" ${d} data-a="moveSel">${ic('move')}옮기기</button><button type="button" ${d} data-a="shareSel">${ic('share')}공유</button><button type="button" ${d} data-a="pdfSel">${ic('pdf')}PDF로 공유</button><button type="button" ${d} data-a="delSel">${ic('trash')}지우기</button>`}

/* ---------- 바텀시트 ---------- */
let viewer=null;const stack=[];
// 창이 열려 있으면 뒤 화면은 눌리거나 읽히지 않게 하고, 안내는 창 버튼을 가리지 않게 위로 올려요
function lockBack(){const on=!!stack.length;document.body.classList.toggle('has-sheet',on);for(const e of[hd,mn,fab,document.getElementById('ver'),document.getElementById('selbar')])if(e)e.inert=on||!!viewer;if(viewer)viewer.v.inert=on}
function sheet(html,onMount){const dim=document.createElement('div');dim.className='dim';const sh=document.createElement('div');sh.className='sheet';sh.setAttribute('role','dialog');sh.setAttribute('aria-modal','true');const from=document.activeElement;sh.innerHTML=`<button type="button" class="shx" aria-label="닫기">×</button>`+html;dim.appendChild(sh);document.body.appendChild(dim);const t=sh.querySelector('h3');if(t)sh.setAttribute('aria-label',t.textContent);
 const o={sh,dim,close(){dim.remove();const i=stack.indexOf(o);if(i>=0)stack.splice(i,1);lockBack();if(from&&from.isConnected&&!stack.length)try{from.focus({preventScroll:true})}catch(e){}o.onClose&&o.onClose()}};
 dim.addEventListener('click',e=>{if(e.target===dim)o.close()});sh.querySelector('.shx').onclick=()=>o.close();stack.push(o);lockBack();onMount&&onMount(sh,o);return o}
function folderPicker(title,cb,opt={}){const nw='<button type="button" class="chip" data-new="1">+ 새 폴더</button>';
 return sheet(`<h3>${esc(title)}</h3><div class="chips">${S.folders.length>8?nw:''}${S.folders.map(f=>`<button type="button" class="chip" data-f="${esc(f.id)}">${esc(f.name)}</button>`).join('')}${S.folders.length>8?'':nw}${opt.none?'<button type="button" class="chip" data-f="">폴더에서 빼기</button>':''}</div>
 ${opt.later?`<div class="row stick"><button type="button" class="go2" data-f="">나중에 정리하기</button></div>`:''}${opt.note?`<div class="tip">${esc(opt.note)}</div>`:''}`,(sh,o)=>{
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
async function addFolder(name){const f={id:uid(),name,color:COLORS[S.folders.length%COLORS.length],created:Date.now(),order:S.folders.reduce((m,x)=>Math.max(m,ford(x)),0)+1};S.folders.push(f);sortF();if(!S.demo)await DB.put('folders',f);return f}
async function saveItem(it){if(S.demo)return true;return DB.put('items',it)}
let toastT;
function toast(msg,act,fn){document.querySelector('.toast')?.remove();clearTimeout(toastT);const t=document.createElement('div');t.className='toast';t.setAttribute('role','status');const sp=document.createElement('span');sp.textContent=msg;t.appendChild(sp);
 if(act){const b=document.createElement('button');b.type='button';b.textContent=act;b.onclick=()=>{t.remove();fn()};t.appendChild(b)}document.body.appendChild(t);toastT=setTimeout(()=>t.remove(),act?6000:2800)}
async function makeThumb(blob){try{const bm=await createImageBitmap(blob);const w=Math.min(360,bm.width),h=Math.round(bm.height*w/bm.width);const c=document.createElement('canvas');c.width=w;c.height=Math.min(h,w*3);c.getContext('2d').drawImage(bm,0,0,w,h);const out=await new Promise(ok=>c.toBlob(ok,'image/webp',.8));const r={thumb:out||blob,w:bm.width,h:bm.height};bm.close&&bm.close();return r}catch(e){return null}}

let pending=null; // 지금 폴더를 고르는 중인 가져오기 (추천 폴더 표시용)
let impSeq=0,impQ=Promise.resolve(); // 가져오기는 한 묶음씩 차례로. '원본 지우기'는 가장 마지막 묶음에만 떠요
function importFiles(list,into){const seq=++impSeq;document.querySelector('.toast')?.remove();
 return impQ=impQ.then(()=>doImport(list,into,seq)).catch(()=>toast('캡처를 가져오지 못했어요. 다시 해 주세요'))}
// 이름과 크기가 같으면 내용까지 같은지 확인해요
async function sameFile(a,b){try{if(a.size!==b.size)return false;const[x,y]=(await Promise.all([a.arrayBuffer(),b.arrayBuffer()])).map(z=>new Uint8Array(z));for(let i=0;i<x.length;i++)if(x[i]!==y[i])return false;return true}catch(e){return false}}
// into: 폴더 안에서 가져오면 그 폴더에 바로 넣어요
async function doImport(list,into,seq){
 const n0=list.length;list=list.filter(x=>x&&x.blob&&/^image\//.test(x.blob.type||'image/'));if(!n0)return;
 if(S.demo)demoOff();
 let fresh=[],dup=0,failed=0,bad=n0-list.length,step=0;
 // 한 장씩 바로 '정리 안 한 캡처'로 저장해요 (도중에 닫아도 넣은 만큼 남게)
 for(const x of list){if(++step%10===0)toast(`캡처를 가져오는 중… ${step}/${list.length}`);
  const key=(x.name||'')+'|'+x.blob.size;let same=false;if(x.name)for(const o of S.items.filter(i=>i.key===key&&i.full instanceof Blob))if(await sameFile(o.full,x.blob)){same=true;break}
  if(same){dup++;continue}
  const t=await makeThumb(x.blob);if(!t){bad++;continue}
  const it={id:uid(),key,full:x.blob,thumb:t.thumb,w:t.w,h:t.h,memo:'',folderId:null,added:Date.now()+fresh.length,hash:await phash(t.thumb)};
  if(!await saveItem(it)){failed++;continue}
  S.items.push(it);fresh.push(it)}
 const miss=failed+bad,okDel=()=>!miss&&!!DB.db&&seq===impSeq;
 const extraOf=l=>l.filter(Boolean).join(' · ');
 let extra=extraOf([failed&&`저장 공간이 부족해서 ${failed}장은 넣지 못했어요`,dup&&`이미 있는 ${dup}장은 건너뛰었어요`,bad&&`열 수 없는 ${bad}장은 뺐어요`]);
 if(!fresh.length){render();toast(failed?'저장 공간이 부족해서 캡처를 넣지 못했어요':dup?'이미 가져온 캡처라 건너뛰었어요':'이미지를 열 수 없었어요');return}
 try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{})}catch(e){}
 render();document.querySelector('.toast')?.remove();
 // 이미 있는 캡처와 그림이 똑같아 보이면 먼저 물어봐요
 let dropped=0;const pairs=await findSimilar(fresh);
 if(pairs.length&&await askSimilar(pairs)){const gone=new Set(pairs.map(p=>p[0].id));dropped=gone.size;for(const it of fresh.filter(i=>gone.has(i.id))){S.items=S.items.filter(i=>i!==it);await DB.del('items',it.id);freeUrls(it)}
   fresh=fresh.filter(i=>!gone.has(i.id));render();
   if(!fresh.length){toast(extraOf([`똑같은 캡처 ${dropped}장은 가져오지 않았어요`,extra]));return}
   extra=extraOf([extra,`똑같은 ${dropped}장은 뺐어요`])}
 fresh.forEach(it=>queueOcr(it));
 // 안 넣은 장이 하나라도 있으면 '원본 지우기'를 띄우지 않아요 (쏙에 없는 원본이 지워지지 않게)
 const okDelAll=()=>okDel()&&!dropped;
 const put=async fid=>{let no=0;if(fid)for(const it of fresh){it.folderId=fid;if(!await saveItem(it)){it.folderId=null;no++}}render();
  afterImport(extraOf([`${fname(fid)}에 ${fresh.length-no}장 넣었어요`,no&&`${no}장은 저장 공간이 부족해서 '정리 안 한 캡처'에 있어요`,extra]),okDelAll,miss)};
 if(into&&S.folders.some(f=>f.id===into))return put(into);
 await new Promise(end=>{
  pending={ids:fresh.map(i=>i.id)};
  const o=folderPicker(`캡처 ${fresh.length}장을 어디에 넣을까요?`,async fid=>{
   pending=null;if(S.view==='folder'){S.folder=fid;S.sel=null}
   await put(fid);end();
  },{later:true,note:canOcr?'캡처 속 글자를 읽어서 어울리는 폴더에 \'추천\'을 붙여요.':''});
  pending.sheet=o;o.onClose=()=>{if(!o.done){pending=null;afterImport(extraOf([`'정리 안 한 캡처'에 ${fresh.length}장 넣었어요`,extra]),okDelAll,miss);end()}};
  markRec()});
}
function afterImport(msg,okDel,miss){
 if(okDel()&&APP&&Bridge.canDelete&&Bridge.canDelete())toast(msg,'원본 지우기',()=>{if(okDel())Bridge.deleteOriginals()});
 else{toast(msg);if(miss||!DB.db)return;let seen='1';try{seen=localStorage.getItem('ssok_tip')}catch(e){}if(!seen)setTimeout(cleanTip,700)}
}
function cleanTip(){if(stack.length||viewer||busy){setTimeout(cleanTip,1500);return} // 다른 창이 열려 있으면 닫힌 뒤에 보여 줘요
 try{localStorage.setItem('ssok_tip','1')}catch(e){}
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

async function moveItems(ids,fid){const moved=[];let no=0;for(const id of ids){const it=S.items.find(x=>x.id===id);if(it&&it.folderId!==fid){const old=it.folderId;it.folderId=fid;if(await saveItem(it))moved.push([it,old]);else{it.folderId=old;no++}}}
 S.sel=null;render();if(no){toast(`저장 공간이 부족해서 ${no}장은 옮기지 못했어요`);return}if(moved.length)toast(`${ro(fname(fid))} ${moved.length}장 옮겼어요`,'되돌리기',async()=>{for(const[it,old]of moved){it.folderId=old;await saveItem(it)}render()});else toast('이미 이 폴더에 있어요')}
// 휴지통: 지운 캡처는 30일 동안 두었다가 저절로 지워요. 백업에는 넣지 않아요
const TRASH_D=30;
async function purge(l){for(const x of l){await DB.del('items',x.id);freeUrls(x)}const g=new Set(l);S.trash=S.trash.filter(x=>!g.has(x))}
async function untrash(l){let no=0;for(const it of l){const d=it.del;delete it.del;if(it.folderId&&!S.folders.some(f=>f.id===it.folderId))it.folderId=null;if(!await saveItem(it)){it.del=d;no++;continue}S.trash=S.trash.filter(x=>x!==it);if(!S.items.includes(it))S.items.push(it)}render();return no}
async function delItems(ids){const gone=S.items.filter(i=>ids.includes(i.id));S.items=S.items.filter(i=>!ids.includes(i.id));S.sel=null;render();
 if(!S.demo)for(const it of gone){it.del=Date.now();S.trash.push(it);if(!await saveItem(it))await DB.del('items',it.id)} // 휴지통에 둘 자리도 없으면 바로 지워요
 toast(`캡처 ${gone.length}장을 지웠어요`,'되돌리기',async()=>{if(S.demo){S.items.push(...gone);render();return}if(await untrash(gone))toast('저장 공간이 부족해서 일부를 되돌리지 못했어요')})}
function trashSheet(){if(S.demo){toast('예시를 닫은 뒤에 볼 수 있어요');return}
 const its=S.trash.slice().sort((a,b)=>b.del-a.del);if(!its.length){sheet(`<h3>휴지통이 비어 있어요</h3><p>지운 캡처는 ${TRASH_D}일 동안 여기에 있다가 저절로 지워져요.</p><div class="row"><button type="button" class="go" data-x="1">알겠어요</button></div>`,(sh,o)=>sh.addEventListener('click',e=>{if(e.target.closest('[data-x]'))o.close()}));return}
 const sel=new Set(),left=i=>Math.max(1,TRASH_D-Math.floor((Date.now()-i.del)/864e5));
 sheet(`<h3>휴지통 ${its.length}장</h3><p>지운 지 ${TRASH_D}일이 지나면 저절로 지워져요. 되살리거나 지울 캡처를 골라 주세요.</p><button type="button" class="go2" data-all="1" style="margin-bottom:8px">모두 고르기</button><div class="shots">${its.map(i=>`<button type="button" class="sh" aria-pressed="false" data-o="${esc(i.id)}" aria-label="${left(i)}일 남은 캡처${i.memo?' '+esc(i.memo):''}"><img src="${src(i,'thumb')}" alt="" loading="lazy"><span class="ck">${ic('check')}</span><span class="mm">D-${left(i)}</span></button>`).join('')}</div><div class="row stick"><button type="button" class="go2" data-k="1" style="color:color-mix(in srgb,#E5362A 58%,var(--tx))">완전히 지우기</button><button type="button" class="go" data-ok="1">되살리기</button></div>`,
 (sh,o)=>{const upd=()=>{sh.querySelectorAll('[data-ok],[data-k]').forEach(b=>{b.disabled=!sel.size;b.style.opacity=sel.size?'':'.4'});sh.querySelector('[data-all]').textContent=sel.size===its.length?'모두 풀기':'모두 고르기';sh.querySelectorAll('[data-o]').forEach(b=>{const on=sel.has(b.dataset.o);b.classList.toggle('sel',on);b.setAttribute('aria-pressed',on)})};upd();
  sh.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b||b.classList.contains('shx'))return;const l=its.filter(i=>sel.has(i.id));
   if(b.dataset.o){const id=b.dataset.o;sel.has(id)?sel.delete(id):sel.add(id);upd();return}
   if(b.dataset.all){const all=sel.size===its.length;sel.clear();if(!all)its.forEach(i=>sel.add(i.id));upd();return}
   if(b.dataset.ok){o.close();const no=await untrash(l);toast(no?`저장 공간이 부족해서 ${no}장은 되살리지 못했어요`:`캡처 ${l.length}장을 되살렸어요`);return}
   if(b.dataset.k)sheet(`<h3>${l.length}장을 완전히 지울까요?</h3><p>다시 되살릴 수 없어요.</p><div class="row"><button type="button" class="go2" data-y="1" style="color:color-mix(in srgb,#E5362A 58%,var(--tx))">완전히 지우기</button><button type="button" class="go" data-x="1">돌아가기</button></div>`,(s2,o2)=>s2.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b||b.classList.contains('shx'))return;o2.close();if(!b.dataset.y)return;o.close();await purge(l);toast(`캡처 ${l.length}장을 완전히 지웠어요`)}))})})}
const blobToData=b=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(b)});
async function shareItems(ids){const its=S.items.filter(i=>ids.includes(i.id)&&i.full instanceof Blob);
 if(!its.length){toast(S.demo?'예시는 공유할 수 없어요':'공유할 캡처가 없어요');return}
 if(its.length>20){toast('이미지 공유는 한 번에 20장까지 돼요. 더 많으면 PDF로 공유해 주세요');return}
 if(APP&&its.reduce((n,i)=>n+i.full.size,0)>55*1048576){toast('이미지가 너무 커요. 나눠서 공유해 주세요');return}
 if(APP&&Bridge.shareImages){try{Bridge.shareImages(JSON.stringify(await Promise.all(its.map(i=>blobToData(i.full)))))}catch(e){toast('공유하지 못했어요')}return}
 try{const files=its.map((i,n)=>new File([i.full],`ssok-${n+1}.${(i.full.type.split('/')[1]||'png').replace(/[^a-z0-9]/g,'')}`,{type:i.full.type}));
  if(navigator.canShare&&navigator.canShare({files})){await navigator.share({files});return}}catch(e){if(e.name==='AbortError')return}
 toast('이 브라우저에서는 공유가 안 돼요. 안드로이드 앱이나 다른 브라우저로 해 주세요')}
function folderMenu(){const f=S.folders.find(x=>x.id===S.folder);if(!f)return;
 const n0=inFolder(f.id).length;
 sheet(`<h3>${esc(f.name)}</h3><div class="menu"><button type="button" class="go2" data-m="pin">${ic('pin')}${f.pin?'고정 풀기':'맨 앞에 고정하기'}</button>${n0?`<button type="button" class="go2" data-m="pdf">${ic('pdf')}이 폴더를 PDF로 공유 (${n0}장)</button>`:''}${S.folders.length>1?`<button type="button" class="go2" data-m="order">${ic('up')}폴더 순서 바꾸기</button>`:''}<button type="button" class="go2" data-m="rename">폴더 이름 바꾸기</button><button type="button" class="go2" data-m="del" style="color:color-mix(in srgb,#E5362A 58%,var(--tx))">폴더 지우기</button></div>`,(sh,o)=>sh.addEventListener('click',e=>{const m=e.target.closest('button')?.dataset.m;if(!m)return;o.close();
  if(m==='pin'){f.pin=!f.pin;sortF();if(!S.demo)DB.put('folders',f);render();toast(f.pin?`'${f.name}' 폴더를 맨 앞에 고정했어요`:'고정을 풀었어요');return}
  if(m==='pdf')return sharePdf(inFolder(f.id),f.name);
  if(m==='order')return orderSheet();
  if(m==='rename')nameSheet('폴더 이름 바꾸기',f.name,async n=>{f.name=n;if(!S.demo)await DB.put('folders',f);render();toast('이름을 바꿨어요')});
  else{const n=inFolder(f.id).length;sheet(`<h3>'${esc(f.name)}' 폴더를 지울까요?</h3><p>${n?`안에 있는 캡처 ${n}장은 지워지지 않고 '정리 안 한 캡처'로 옮겨져요.`:'빈 폴더예요.'}</p><div class="row"><button type="button" class="go2" data-ok="1" style="color:color-mix(in srgb,#E5362A 58%,var(--tx))">지우기</button><button type="button" class="go" data-x="1">돌아가기</button></div>`,(s2,o2)=>s2.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b||b.classList.contains('shx'))return;o2.close();if(!b.dataset.ok)return;
   for(const it of inFolder(f.id)){it.folderId=null;await saveItem(it)}S.folders=S.folders.filter(x=>x!==f);if(!S.demo)await DB.del('folders',f.id);S.view='home';render();toast('폴더를 지웠어요')}))}}))}

/* ---------- 크게 보기 ---------- */
// 화면 켜 두기: 필요한 화면에서만 켜 두고, 10분 동안 안 만지면 원래대로 꺼지게 한다 (배터리)
const keepScreen=(()=>{let want=false,act=false,lock=null,t=0;
 const nat=on=>{try{const b=window.Bridge;if(b&&b.keepOn){b.keepOn(on);return true}}catch(e){/* 무시 */}return false};
 async function set(on){if(on===act)return;act=on;if(nat(on))return;
  try{if(on){if(!navigator.wakeLock)return;const l=await navigator.wakeLock.request('screen');if(act&&!lock)lock=l;else l.release()}
   else if(lock){const l=lock;lock=null;await l.release()}}catch(e){/* 못 켜도 앱은 그대로 */}}
 function arm(){clearTimeout(t);if(!want||document.hidden)return;set(true);t=setTimeout(()=>set(false),6e5)}
 document.addEventListener('pointerdown',()=>{if(want)arm()},{passive:true,capture:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTimeout(t);set(false)}else arm()});
 return on=>{on=!!on;if(on===want)return;want=on;if(on)arm();else{clearTimeout(t);set(false)}}})();
// ids: 옆으로 넘길 캡처 순서, tri: 한 장씩 정리
function openViewer(id,ids,tri,from=document.activeElement){const it=S.items.find(x=>x.id===id);if(!it)return;ids=(ids||[id]).filter(x=>S.items.some(i=>i.id===x));
 const n=ids.indexOf(id),v=document.createElement('div');v.className='viewer'+(tri?' tri':'');v.setAttribute('role','dialog');v.setAttribute('aria-modal','true');v.setAttribute('aria-label',tri?'한 장씩 정리':'캡처 크게 보기');
 const best=tri?suggest(it.text):null,fs=best?[...S.folders].sort((a,b)=>(b.id===best)-(a.id===best)):S.folders;
 v.innerHTML=`<div class="top"><button type="button" class="ib" data-v="close" aria-label="닫기">${ic('x')}</button><span class="ti"><b>${esc(fname(it.folderId))}</b><small>${ids.length>1?`${n+1}/${ids.length} · `:''}${dayOf(it.added)}</small></span><button type="button" class="ib" data-v="zoom" aria-label="확대">${ic('zoom')}</button></div>
 <div class="mid"><div class="img"><img src="${src(it,'full')}" alt="캡처"></div>${n>0?`<button type="button" class="nav pv" data-v="prev" aria-label="앞 캡처">${ic('back')}</button>`:''}${n<ids.length-1?`<button type="button" class="nav nx" data-v="next" aria-label="다음 캡처">${ic('next')}</button>`:''}</div>
 <div class="memo"><textarea rows="1" maxlength="200" placeholder="메모 남기기" aria-label="메모">${esc(it.memo)}</textarea></div>
 ${tri?`<div class="tris">${fs.map(f=>`<button type="button" class="chip ${f.id===best?'rec':''}" data-v="to" data-id="${esc(f.id)}">${esc(f.name)}</button>`).join('')}<button type="button" class="chip" data-v="tonew">+ 새 폴더</button></div>`:''}
 <div class="bot">${tri?'':`<button type="button" data-v="move">${ic('move')}옮기기</button><button type="button" data-v="share">${ic('share')}공유</button>`}${(it.text||'').trim()?`<button type="button" data-v="text">${ic('txt')}글자</button>`:''}<button type="button" data-v="del">${ic('trash')}지우기</button>${tri?`<button type="button" data-v="skip">${ic('next')}건너뛰기</button>`:''}</div>`;
 document.body.appendChild(v);viewer={v,it,m0:it.memo,from,ids,tri};document.body.classList.add('has-view');lockBack();keepScreen(true);if(!S.demo){it.seen=Date.now();saveItem(it)}const ta=v.querySelector('textarea');ta.oninput=()=>{clearTimeout(memoT);memoT=setTimeout(saveMemoNow,800)};
 const go=async d=>{if(!viewer||viewer.v!==v)return;const to=ids[n+d];if(!to)return;await closeViewer(true);openViewer(to,ids,tri,from)};viewer.go=go;
 // 한 장씩 정리: 아직 폴더가 없는 다음 캡처로 (끝까지 갔으면 닫기)
 const nextTri=async act=>{if(!viewer||viewer.v!==v)return;await closeViewer(true);if(act)await act();const to=ids.slice(n+1).find(x=>S.items.some(i=>i.id===x&&!i.folderId));if(to)openViewer(to,ids,true,from);else{S.homeY=0;if(!inFolder(null).length)goHome();if(!act)toast('마지막 캡처까지 봤어요')}};
 const z=zoomer(v,go);
 v.addEventListener('click',e=>{const b=e.target.closest('[data-v]'),a=b?.dataset.v;if(!a)return;
  if(a==='close')closeViewer();else if(a==='zoom')z();else if(a==='prev')go(-1);else if(a==='next')go(1);
  else if(a==='move')folderPicker('어느 폴더로 옮길까요?',async fid=>{await closeViewer(true);moveItems([it.id],fid)},{none:!!it.folderId});
  else if(a==='share')shareItems([it.id]);else if(a==='text')textSheet(it.text);
  else if(a==='to')nextTri(()=>moveItems([it.id],b.dataset.id));
  else if(a==='tonew')nameSheet('새 폴더 만들기','',async n=>{const f=await addFolder(n);nextTri(()=>moveItems([it.id],f.id))});
  else if(a==='skip')nextTri();
  else if(a==='del')tri?nextTri(()=>delItems([it.id])):closeViewer(true).then(()=>delItems([it.id]))})}
/* 확대: 두 손가락·두 번 누르기·확대 버튼. 안 키운 상태에서 옆으로 밀면 다음 캡처 */
function zoomer(v,go){const box=v.querySelector('.img'),im=box.firstElementChild,btn=v.querySelector('[data-v=zoom]');let z=1,w0=0,pin=null,st=null,tap=0,tx=0,ty=0;
 const set=(nz,cx,cy)=>{nz=Math.min(6,Math.max(1,nz));if(z===1)w0=im.offsetWidth;if(!w0)return;const r=im.getBoundingClientRect(),b=box.getBoundingClientRect(),k=b.width/box.offsetWidth||1;
  if(cx==null){cx=b.left+b.width/2;cy=b.top+b.height/2}const fx=(cx-r.left)/r.width,fy=(cy-r.top)/r.height;
  z=nz;im.style.maxWidth=z>1?'none':'';im.style.width=z>1?w0*z+'px':'';v.classList.toggle('zoomed',z>1);btn.setAttribute('aria-label',z>1?'원래 크기로':'확대');
  if(z>1){const q=im.getBoundingClientRect();box.scrollLeft+=(q.left+fx*q.width-cx)/k;box.scrollTop+=(q.top+fy*q.height-cy)/k}};
 const two=t=>({d:Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY),x:(t[0].clientX+t[1].clientX)/2,y:(t[0].clientY+t[1].clientY)/2});
 box.addEventListener('touchstart',e=>{if(e.touches.length===2){pin={...two(e.touches),z};st=null}else if(e.touches.length===1)st={x:e.touches[0].clientX,y:e.touches[0].clientY,t:Date.now()}},{passive:true});
 box.addEventListener('touchmove',e=>{if(pin&&e.touches.length===2){e.preventDefault();const p=two(e.touches);if(pin.d>0)set(pin.z*p.d/pin.d,p.x,p.y)}},{passive:false});
 box.addEventListener('touchend',e=>{if(pin){if(!e.touches.length){pin=null;if(z<1.05)set(1)}st=null;return}if(!st)return;const c=e.changedTouches[0],dx=c.clientX-st.x,dy=c.clientY-st.y,t=Date.now();
  if(z===1&&Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.5){st=null;go(dx<0?1:-1);return}
  if(Math.abs(dx)<10&&Math.abs(dy)<10&&t-st.t<300){if(t-tap<320&&Math.hypot(c.clientX-tx,c.clientY-ty)<30){tap=0;e.preventDefault();set(z>1?1:2.5,c.clientX,c.clientY)}else{tap=t;tx=c.clientX;ty=c.clientY}}st=null},{passive:false});
 box.addEventListener('touchcancel',()=>{pin=st=null});
 return()=>set(z>1?1:2.5)}
/* 캡처 속 글자: 골라서 복사하거나 모두 복사, 주소는 바로 열기 */
async function copyText(t){try{await navigator.clipboard.writeText(t);return true}catch(e){}
 try{const a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;top:0;opacity:0';(stack.length?stack[stack.length-1].sh:document.body).appendChild(a);a.select();const ok=document.execCommand('copy');a.remove();return ok}catch(e){return false}}
function textSheet(t){const links=[...new Set((t.match(/(?:https?:\/\/|www\.)[^\s<>"'()\[\]{}]+/gi)||[]).map(u=>u.replace(/[.,;:!?…]+$/,'')))].map(u=>'https://'+u.replace(/^https?:\/\//i,'')).filter(u=>{try{return new URL(u).hostname.includes('.')}catch(e){return false}}).slice(0,5);
 sheet(`<h3>캡처 속 글자</h3><p>길게 눌러 필요한 만큼만 복사할 수도 있어요. 잘못 읽은 글자가 있을 수 있어요.</p><div class="ocr">${esc(t.trim())}</div>${links.map((u,i)=>`<button type="button" class="go2 lk" data-l="${i}">열기 · ${esc(u.slice(8))}</button>`).join('')}<div class="row stick"><button type="button" class="go" data-c="1">모두 복사</button></div>`,(sh,o)=>sh.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.l){const u=links[+b.dataset.l];if(APP&&Bridge.openUrl)Bridge.openUrl(u);else open(u,'_blank','noopener,noreferrer')}
  else if(b.dataset.c){const ok=await copyText(t.trim());if(ok)o.close();toast(ok?'글자를 복사했어요':'복사하지 못했어요. 글자를 길게 눌러 복사해 주세요')}}))}
// quiet: 바로 뒤에 옮기기·지우기 안내가 뜰 때 (메모 안내가 '되돌리기'를 덮지 않게)
async function closeViewer(quiet){if(!viewer)return;const{v,it,m0,from}=viewer;viewer=null;keepScreen(false);clearTimeout(memoT);const m=v.querySelector('textarea').value.trim();v.remove();document.body.classList.remove('has-view');lockBack();
 let ok=!memoBad;memoBad=false;if(m!==it.memo||!ok){it.memo=m;ok=await saveItem(it)}
 if(m!==m0)render();else if(from&&from.isConnected)try{from.focus({preventScroll:true})}catch(e){}
 if(!ok)toast('저장 공간이 부족해서 메모를 저장하지 못했어요');
 else if(m!==m0&&!quiet)toast(S.demo?'예시라서 메모는 저장되지 않아요':m?'메모를 저장했어요':'메모를 지웠어요')}
// 메모는 쓰는 중에도 저장해요 (앱을 갑자기 닫아도 남게)
let memoT,memoBad=false;function saveMemoNow(){clearTimeout(memoT);if(!viewer)return;const{v,it}=viewer;const m=v.querySelector('textarea').value.trim();if(m!==it.memo){it.memo=m;saveItem(it).then(ok=>{memoBad=!ok})}}

/* ---------- 예시 (저장하지 않아요) ---------- */
function demoImg(title,lines,color){const l=lines.map((t,i)=>`<rect x="40" y="${360+i*90}" width="${520-(i%3)*90}" height="34" rx="8" fill="#E7E9EE"/><text x="52" y="${384+i*90}" font-size="24" fill="#555">${t}</text>`).join('');
 return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 1067"><rect width="600" height="1067" fill="#fff"/><rect width="600" height="300" fill="${color}"/><text x="40" y="250" font-size="44" font-weight="700" fill="#fff">${title}</text>${l}<text x="300" y="1030" font-size="26" text-anchor="middle" fill="#B0B4BB">예시 이미지</text></svg>`)}
async function demoOn(){if(busy){toast('백업을 불러온 뒤에 볼 수 있어요');return}S.real={folders:S.folders,items:S.items};S.demo=true;
 const fs=[['요리법','#B54E26'],['쇼핑','#4A7BD0'],['육아팁','#3E9C74']].map(([n,c],i)=>({id:'d'+i,name:n,color:c,created:0}));
 const mk=(f,t,lines,c,memo,ago)=>{const u=demoImg(t,lines,c);return{id:uid(),folderId:f,thumb:u,full:u,memo,added:Date.now()-ago*36e5,text:[t,...lines].join(' ')}};
 S.folders=fs;S.items=[mk('d0','김치찌개 황금레시피',['재료 2인분','돼지고기 200g','묵은지 1/4포기'],'#B54E26','다음 주말에 만들기',1),mk('d0','에어프라이어 감자',['감자 3개','180도 15분'],'#C9653F','',30),mk('d0','10분 계란말이',['계란 4개','대파 조금'],'#E07A55','',60),
  mk('d1','겨울 패딩 할인',['정가 159,000원','쿠폰 적용가'],'#4A7BD0','사이즈 M',5),mk('d1','장바구니',['기저귀 3팩','물티슈'],'#3D6CC0','',80),
  mk('d2','수면 루틴 만들기',['저녁 8시 목욕','조명 낮추기'],'#3E9C74','꼭 해 보기',10),mk('d2','이유식 2단계',['쌀죽 + 소고기'],'#2F8A63','',90),mk(null,'오늘의 뉴스',['헤드라인','요약'],'#777','',2)];
 S.view='home';S.sel=null;render()}
function demoOff(){if(!S.demo)return;document.querySelector('.toast')?.remove();S.folders=S.real.folders;S.items=S.real.items;S.real=null;S.demo=false;S.view='home';S.sel=null;render()}

/* ---------- 공유하기로 받은 캡처 ---------- */
// 안드로이드 앱: 네이티브가 캐시에 둔 파일 목록을 알려 줘요
const ready=new Promise(r=>window.__ready=r);
window.onSharedImages=async list=>{impSeq++;await ready;const out=[],got=Array.isArray(list)?list:[];
 for(const x of got){let blob=null;try{if(/^[A-Za-z0-9._-]+$/.test(x.f)){const r=await fetch('/shared/'+x.f);if(r.ok){const b=await r.blob();blob=new Blob([b],{type:x.m||b.type||'image/png'})}}}catch(e){}
  out.push({blob,name:String(x&&(x.n||x.f)||'')});if(Bridge.clearSharedFile)try{Bridge.clearSharedFile(String(x.f))}catch(e){}} // 못 읽은 장도 세어 둬요
 if(!Bridge.clearSharedFile)try{Bridge.clearShared()}catch(e){}
 if(out.some(x=>x.blob))importFiles(out);else toast('받은 이미지를 열 수 없었어요')};
// 웹페이지(홈 화면 앱): 서비스워커가 잠깐 보관해 둔 파일을 가져와요
async function takeWebShare(){if(!/[?&]shared=1/.test(location.search)||!('caches' in window))return;
 history.replaceState(null,'',location.pathname);const out=[];
 try{const box=await caches.open('ssok-share');for(const req of await box.keys()){const r=await box.match(req);if(r){out.push({blob:await r.blob(),name:(()=>{try{return decodeURIComponent(r.headers.get('x-name')||'')}catch(e){return''}})()})}await box.delete(req)}}catch(e){}
 if(out.length)importFiles(out);else toast('받은 이미지를 열 수 없었어요')}


/* ---------- 폴더 순서·고정 ---------- */
const ford=f=>f.order??f.created;
// 받침에 맞게 '로/으로' (예: 쇼핑으로, 요리법으로, 여행으로)
const ro=w=>{const c=String(w).charCodeAt(String(w).length-1)-0xAC00;if(c<0||c>11171)return w+'(으)로';const j=c%28;return w+(j===0||j===8?'로':'으로')};
function sortF(){S.folders.sort((a,b)=>(b.pin?1:0)-(a.pin?1:0)||ford(a)-ford(b))}
function orderSheet(){
 const draw=sh=>{sh.querySelector('.ord').innerHTML=S.folders.map((f,i)=>{const pv=S.folders[i-1],nx=S.folders[i+1];const upOk=pv&&!!pv.pin===!!f.pin,dnOk=nx&&!!nx.pin===!!f.pin;
  return `<div class="orow"><b>${f.pin?`<span class="pin">${ic('pin')}</span>`:''}${esc(f.name)}</b><button type="button" class="ib" data-u="${i}" ${upOk?'':'disabled'} aria-label="${esc(f.name)} 위로">${ic('up')}</button><button type="button" class="ib" data-d="${i}" ${dnOk?'':'disabled'} aria-label="${esc(f.name)} 아래로">${ic('down')}</button></div>`}).join('')};
 sheet(`<h3>폴더 순서 바꾸기</h3><p class="sub">화살표를 누르면 바로 저장돼요. 고정한 폴더는 늘 맨 앞에 있어요.</p><div class="ord"></div><div class="row"><button type="button" class="go" data-x="1">완료</button></div>`,(sh,o)=>{draw(sh);
  sh.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.x)return o.close();
   const i=+(b.dataset.u??b.dataset.d??-1),j=b.dataset.u!=null?i-1:i+1;const A=S.folders[i],B=S.folders[j];if(!A||!B||!!A.pin!==!!B.pin)return;
   S.folders.forEach((f,k)=>f.order=k+1);[A.order,B.order]=[B.order,A.order];sortF();draw(sh);render();
   if(!S.demo)for(const f of S.folders)await DB.put('folders',f);
   sh.querySelector(`[data-${j<i?'u':'d'}="${j}"]:not([disabled])`)?.focus()})})}

/* ---------- 똑같아 보이는 캡처 찾기 (그림을 작게 줄여 밝기 차이를 비교해요, 폰 안에서만) ---------- */
async function phash(blob){try{const bm=await createImageBitmap(blob);const c=document.createElement('canvas');c.width=17;c.height=16;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(bm,0,0,17,16);bm.close&&bm.close();
 const d=x.getImageData(0,0,17,16).data,g=[];for(let k=0;k<d.length;k+=4)g.push(d[k]*.299+d[k+1]*.587+d[k+2]*.114);
 let h='';for(let r=0;r<16;r++){for(let q=0;q<16;q+=4){let n=0;for(let b=0;b<4;b++){const k=r*17+q+b;n=n<<1|(g[k]>g[k+1]?1:0)}h+=n.toString(16)}}return h}catch(e){return null}}
const BITS=[0,1,1,2,1,2,2,3,1,2,2,3,2,3,3,4];
function hdist(a,b){if(!a||!b||a.length!==b.length)return 999;let n=0;for(let k=0;k<a.length;k++)n+=BITS[parseInt(a[k],16)^parseInt(b[k],16)];return n}
// 후보를 찾은 뒤 더 크게 다시 비교해요: 글자·금액만 다른 캡처를 똑같다고 하지 않게 (맨 위 상태 표시줄은 빼고 봐요)
const CW=360;
async function gray(blob){try{const bm=await createImageBitmap(blob);const h=Math.min(6000,Math.round(bm.height*CW/bm.width)),c=document.createElement('canvas');c.width=CW;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#fff';x.fillRect(0,0,CW,h);x.imageSmoothingQuality='high';x.drawImage(bm,0,0,CW,h);bm.close&&bm.close();
 const d=x.getImageData(0,0,CW,h).data,g=new Uint8Array(CW*h);for(let k=0;k<g.length;k++)g[k]=(d[k*4]*77+d[k*4+1]*150+d[k*4+2]*29)>>8;return{g,h}}catch(e){return null}}
async function reallySame(a,b){const A=await gray(a.full),B=await gray(b.full);if(!A||!B||Math.abs(A.h-B.h)>2)return false;const h=Math.min(A.h,B.h),T=8;
 for(let y=a.h>a.w?32:0;y+T<=h;y+=T)for(let x=0;x+T<=CW;x+=T){let n=0;for(let j=0;j<T;j++)for(let i=0;i<T;i++){const k=(y+j)*CW+x+i;n+=Math.abs(A.g[k]-B.g[k])}if(n/(T*T)>DIFF)return false}
 return true}
const DIFF=14;
async function findSimilar(fresh){const ids=new Set(fresh.map(i=>i.id)),old=S.items.filter(i=>!ids.has(i.id)&&i.hash&&i.full instanceof Blob),out=[];
 for(const it of fresh){if(!it.hash)continue;const near=old.filter(o=>Math.abs(it.w/it.h-o.w/o.h)<=.02).map(o=>[hdist(it.hash,o.hash),o]).filter(x=>x[0]<40).sort((a,b)=>a[0]-b[0]).slice(0,5);let hit=null;
  for(const[,o]of near)if(await reallySame(it,o)){hit=o;break}
  if(hit)out.push([it,hit]);else old.push(it)}return out}
function askSimilar(pairs){return new Promise(done=>{let ans=false;
 const o=sheet(`<h3>이미 있는 캡처와 똑같아 보여요 (${pairs.length}장)</h3><p class="sub">왼쪽이 새로 가져온 캡처, 오른쪽이 이미 있는 캡처예요.</p><div class="pairs">${pairs.slice(0,30).map(([n,o])=>`<div class="pair"><img src="${src(n,'thumb')}" alt="새 캡처"><img src="${src(o,'thumb')}" alt="이미 있는 캡처"><small>${esc(fname(o.folderId))}에 있어요</small></div>`).join('')}</div>
  <div class="row"><button type="button" class="go" data-k="1">모두 넣기</button><button type="button" class="go2" data-r="1">${pairs.length}장 빼기</button></div>`,(sh,o)=>sh.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.classList.contains('shx'))return;if(b.dataset.r){ans=true;o.close()}else if(b.dataset.k)o.close()}));
 o.onClose=()=>done(ans)})}
async function hashOld(){for(const it of S.items){if(S.demo)return;if(it.hash||!(it.thumb instanceof Blob))continue;const h=await phash(it.thumb);if(h){it.hash=h;await saveItem(it)}}}

/* ---------- PDF 한 개로 묶기 (폰 안에서 만들어요) ---------- */
const enc=t=>new TextEncoder().encode(t);
async function makePdf(its,onStep){const parts=[],xref=[];let len=0;const put=b=>{const u=typeof b==='string'?enc(b):b;parts.push(u);len+=u.length};
 const n=its.length,obj=(id,body)=>{xref[id]=len;put(`${id} 0 obj\n`);body();put('\nendobj\n')};
 put('%PDF-1.4\n');
 obj(1,()=>put('<< /Type /Catalog /Pages 2 0 R >>'));
 obj(2,()=>put(`<< /Type /Pages /Kids [${its.map((_,i)=>`${3+i*3} 0 R`).join(' ')}] /Count ${n} >>`));
 for(let i=0;i<n;i++){const bm=await createImageBitmap(its[i].full);let sc=Math.min(1,1080/bm.width);if(bm.height*sc>12000)sc=12000/bm.height;
  const iw=Math.max(1,Math.round(bm.width*sc)),ih=Math.max(1,Math.round(bm.height*sc));const c=document.createElement('canvas');c.width=iw;c.height=ih;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(bm,0,0,c.width,c.height);bm.close&&bm.close();
  const jpg=new Uint8Array(await (await new Promise(ok=>c.toBlob(ok,'image/jpeg',.85))).arrayBuffer());c.width=c.height=0;
  const W=595,id=3+i*3,PH=Math.min(14000,Math.round(W*ih/iw*100)/100);
  obj(id,()=>put(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${PH}] /Resources << /XObject << /Im0 ${id+2} 0 R >> >> /Contents ${id+1} 0 R >>`));
  const cs=`q ${W} 0 0 ${PH} 0 0 cm /Im0 Do Q`;obj(id+1,()=>put(`<< /Length ${cs.length} >>\nstream\n${cs}\nendstream`));
  obj(id+2,()=>{put(`<< /Type /XObject /Subtype /Image /Width ${iw} /Height ${ih} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`);put(jpg);put('\nendstream')});
  onStep&&onStep(i+1,n)}
 const xo=len,N=3+n*3;put(`xref\n0 ${N}\n0000000000 65535 f \n`+xref.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<< /Size ${N} /Root 1 0 R >>\nstartxref\n${xo}\n%%EOF\n`);
 return new Blob(parts,{type:'application/pdf'})}
let busy=false;
async function sharePdf(its,title){its=its.filter(i=>i.full instanceof Blob);
 if(!its.length){toast(S.demo?'예시는 공유할 수 없어요':'공유할 캡처가 없어요');return}
 if(its.length>100){toast('PDF는 한 번에 100장까지 묶을 수 있어요');return}
 if(busy)return;busy=true;
 try{const pdf=await makePdf(its,(k,n)=>toast(`PDF 만드는 중… ${k}/${n}`));
  const name=`쏙-${String(title||'캡처').replace(/[\\/:*?"<>|]/g,'').slice(0,20)}.pdf`;
  S.sel=null;render();
  if(APP&&Bridge.pdfShare){if(await sendBlob(pdf))Bridge.pdfShare();else toast('PDF를 공유하지 못했어요');return}
  const file=new File([pdf],name,{type:'application/pdf'});
  try{if(navigator.canShare&&navigator.canShare({files:[file]})){toast(`PDF ${its.length}쪽을 만들었어요`);await navigator.share({files:[file]});return}}catch(e){if(e.name==='AbortError')return}
  download(pdf,name);toast(`PDF ${its.length}쪽을 저장했어요`)}
 catch(e){toast('PDF를 만들지 못했어요')}finally{busy=false}}
function download(blob,name){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)}
// 안드로이드 앱: 큰 파일을 조각내서 네이티브로 보내요
async function sendBlob(b,onStep){if(!Bridge.bakStart())return false;const C=3<<20;
 for(let o=0;o<b.size;o+=C){const d=await blobToData(b.slice(o,o+C));if(!Bridge.bakWrite(d.slice(d.indexOf(',')+1))){return false}onStep&&onStep(Math.min(o+C,b.size),b.size)}return true}

/* ---------- 백업·불러오기 (캡처·폴더·메모를 파일 한 개로) ---------- */
const MAGIC='SSOKBAK1',MAGIC2='SSOKBAK2',BAK_MAX=2000*1024*1024;
// 백업 잠금: 비밀번호로 암호화 (PBKDF2-SHA256 60만 번 + AES-GCM, 다른 앱과 같은 방식 · 폰 안에서만 처리)
// 캡처가 많아 파일이 크기 때문에 한 장씩 따로 잠가요. 잠근 파일은 맨 앞이 SSOKBAK2예요.
const LOCK=(()=>{
 const IT=600000;
 const ok=()=>!!(window.crypto&&crypto.subtle&&crypto.getRandomValues&&window.TextEncoder);
 const key=(pw,salt,it)=>crypto.subtle.importKey('raw',enc(String(pw)),'PBKDF2',false,['deriveKey'])
  .then(k=>crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:it||IT,hash:'SHA-256'},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt']));
 const b64=u=>{let t='';for(let i=0;i<u.length;i+=0x8000)t+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(t)};
 const unb64=t=>{try{const b=atob(String(t||'')),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a}catch(e){return new Uint8Array(0)}};
 // 블록 한 개 = 앞 12바이트 IV + 잠근 내용
 const seal=async(k,buf)=>{const iv=crypto.getRandomValues(new Uint8Array(12));
  const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},k,buf);return new Blob([iv,new Uint8Array(ct)])};
 const open=async(k,buf)=>{const u=new Uint8Array(buf);if(u.length<13)throw 0;
  return crypto.subtle.decrypt({name:'AES-GCM',iv:u.slice(0,12)},k,u.slice(12))};
 return {ok,IT,key,seal,open,b64,unb64};
})();
const PW_HINT='비밀번호 (선택, 8글자 이상)';
// 새로 잠글 비밀번호 확인: 8글자 이상, 숫자만이면 한 번 더 확인 (막지는 않아요)
let pwNumOk='';
function pwCheck(v,say){
 if(v.length<8){say('비밀번호는 8글자 이상으로 해 주세요');return false}
 if(/^\d+$/.test(v)&&pwNumOk!==v){pwNumOk=v;say('숫자만 쓴 비밀번호는 알아내기 쉬워요. 글자를 섞어 주세요. 그래도 쓰려면 한 번 더 눌러 주세요');return false}
 return true}
const mb=n=>n>=1024*1024*1024?(n/1073741824).toFixed(1)+'GB':(n/1048576).toFixed(n<10485760?1:0)+'MB';
const lastBak=()=>{try{return +localStorage.getItem('ssok_bak')||0}catch(e){return 0}};
// 오래된 캡처 정리: 90일 넘게 안 본 캡처(메모 없는 것)를 모아 보고 한 번에 지우기
const OLD_D=90;
const oldItems=()=>{const t=Date.now()-OLD_D*864e5;return S.items.filter(i=>!i.memo&&Math.max(i.added||0,i.seen||0)<t).sort((a,b)=>a.added-b.added)};
function oldBanner(){if(S.demo)return'';let z=0;try{z=+localStorage.getItem('ssok_old_snooze')||0}catch(e){}if(Date.now()-z<30*864e5)return'';
 const n=oldItems().length;if(n<10)return'';
 return `<div class="bak">${ic('trash')}<span><b>${OLD_D}일 넘게 안 본 캡처 ${n}장</b><small>모아 보고 필요 없는 건 한 번에 지워요</small></span><button type="button" class="go" data-a="oldNow">모아 보기</button><button type="button" class="ib" data-a="oldLater" aria-label="나중에 하기">${ic('x')}</button></div>`}
function oldSheet(){if(S.demo){toast('예시를 닫은 뒤에 정리해 주세요');return}
 const its=oldItems();if(!its.length){sheet(`<h3>오래된 캡처가 없어요</h3><p>${OLD_D}일 넘게 안 본 캡처가 생기면 여기에 모아 보여 드려요. 메모를 남긴 캡처는 빼고 모아요.</p><div class="row"><button type="button" class="go" data-x="1">알겠어요</button></div>`,(sh,o)=>sh.addEventListener('click',e=>{if(e.target.closest('[data-x]'))o.close()}));return}
 const sel=new Set();
 sheet(`<h3>${OLD_D}일 넘게 안 본 캡처 ${its.length}장</h3><p>지울 캡처를 눌러서 골라 주세요. 메모를 남긴 캡처는 여기에 없어요.</p><button type="button" class="go2" data-all="1" style="margin-bottom:8px">모두 고르기</button><div class="shots">${its.map(i=>`<button type="button" class="sh" aria-pressed="false" data-o="${esc(i.id)}" aria-label="${esc(fname(i.folderId))} · ${fmt.format(i.added)}"><img src="${src(i,'thumb')}" alt="" loading="lazy"><span class="ck">${ic('check')}</span></button>`).join('')}</div><div class="row" style="position:sticky;bottom:0;background:var(--card);padding-top:8px"><button type="button" class="go2" data-x="1">나중에</button><button type="button" class="go" data-ok="1" style="background:#B42318;color:#fff;flex:1"></button></div>`,
 (sh,o)=>{const ok=sh.querySelector('[data-ok]');const upd=()=>{ok.textContent=sel.size?`${sel.size}장 지우기`:'지우기';ok.disabled=!sel.size;ok.style.opacity=sel.size?'':'.4';sh.querySelector('[data-all]').textContent=sel.size===its.length?'모두 풀기':'모두 고르기';sh.querySelectorAll('[data-o]').forEach(b=>{const on=sel.has(b.dataset.o);b.classList.toggle('sel',on);b.setAttribute('aria-pressed',on)})};upd();
  sh.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.classList.contains('shx'))return;
   if(b.dataset.o){const id=b.dataset.o;sel.has(id)?sel.delete(id):sel.add(id);upd();return}
   if(b.dataset.all){const all=sel.size===its.length;sel.clear();if(!all)its.forEach(i=>sel.add(i.id));upd();return}
   if(b.dataset.x){o.close();return}
   if(b.dataset.ok&&sel.size){const keep=its.filter(i=>!sel.has(i.id));keep.forEach(i=>{i.seen=Date.now();saveItem(i)});o.close();delItems([...sel])}})})}
function homeMenu(){const l=lastBak();
 sheet(`<h3>메뉴</h3><div class="menu"><button type="button" class="go2" data-m="bak">${ic('save')}<span>백업 파일로 저장<small>${l?`마지막 백업 ${fmt.format(l)}`:'아직 백업한 적이 없어요'}</small></span></button><button type="button" class="go2" data-m="res">${ic('load')}<span>백업 불러오기<small>지금 있는 캡처는 그대로 두고 더해요</small></span></button><button type="button" class="go2" data-m="old">${ic('trash')}<span>오래된 캡처 지우기<small>${OLD_D}일 넘게 안 본 캡처를 모아 보고 지워요</small></span></button><button type="button" class="go2" data-m="trash">${ic('load')}<span>휴지통<small>${S.trash.length?`${S.trash.length}장 · ${mb(S.trash.reduce((n,i)=>n+(i.full&&i.full.size||0),0))}`:`지운 캡처를 ${TRASH_D}일 동안 보관해요`}</small></span></button>${S.folders.length>1?`<button type="button" class="go2" data-m="order">${ic('up')}폴더 순서 바꾸기</button>`:''}</div>`,(sh,o)=>sh.addEventListener('click',e=>{const m=e.target.closest('button')?.dataset.m;if(!m)return;o.close();
  if(m==='bak')backupSheet();else if(m==='res')bakIn.click();else if(m==='order')orderSheet();else if(m==='old')oldSheet();else if(m==='trash')trashSheet()}))}
function backupSheet(){if(S.demo){toast('예시를 닫은 뒤에 백업해 주세요');return}
 const its=S.items.filter(i=>i.full instanceof Blob);if(!its.length&&!S.folders.length){toast('아직 백업할 캡처가 없어요');return}
 const size=its.reduce((n,i)=>n+i.full.size+(i.thumb instanceof Blob?i.thumb.size:0)+56,0); // 56: 잠글 때 한 장마다 늘어나는 크기
 if(size>BAK_MAX){toast(`캡처가 너무 많아요 (${mb(size)}). 백업은 ${mb(BAK_MAX)}까지 돼요. 안 쓰는 캡처를 지운 뒤 다시 해 주세요`);return}
 const canLock=LOCK.ok();
 sheet(`<h3>백업 파일로 저장</h3><p>캡처 ${its.length}장 · 폴더 ${S.folders.length}개 · 메모를 파일 한 개(약 ${mb(size)})로 저장해요.</p>${canLock?`<div class="tip">🔒 캡처와 메모가 들어 있어서 비밀번호로 잠가 두면 안전해요. 비밀번호를 잊으면 열 수 없어요.</div><div class="pw"><input type="password" id="bpw" autocapitalize="off" spellcheck="false" maxlength="40" autocomplete="new-password" placeholder="${PW_HINT}" aria-label="${PW_HINT}" enterkeyhint="done"><button type="button" class="go2" data-pw="bpw" aria-pressed="false">보기</button></div><div class="tip hide" id="berr" role="alert"></div>`:''}<div class="tip">휴대폰을 바꾸거나 앱을 지운 뒤에 '백업 불러오기'로 그대로 옮길 수 있어요. 드라이브 같은 다른 곳에 옮겨 두면 더 안전해요.</div><div class="row"><button type="button" class="go2" data-x="1">취소</button><button type="button" class="go" data-ok="1">저장하기</button></div>`,
  (sh,o)=>sh.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.dataset.pw||b.classList.contains('shx'))return;
   if(b.dataset.ok){const v=canLock?(sh.querySelector('#bpw').value||''):'';if(v&&!pwCheck(v,m=>{const er=sh.querySelector('#berr');er.textContent=m;er.classList.remove('hide')}))return;o.close();makeBackup(its,v);return}
   o.close()}))}
let bakLocked=false;
async function makeBackup(its,pw){if(busy)return;busy=true;bakLocked=!!pw;
 try{
  let kk=null,salt=null;
  if(pw){try{salt=crypto.getRandomValues(new Uint8Array(16));kk=await LOCK.key(pw,salt,LOCK.IT)}
   catch(e){toast('이 폰에서는 잠글 수 없어요. 비밀번호 칸을 비우면 잠그지 않고 저장돼요');return}}
  const blobs=[],meta=[];let off=0;
  const add=async b=>{const part=kk?await LOCK.seal(kk,await b.arrayBuffer()):b;
   const r=[off,part.size,b.type||'image/png'];blobs.push(part);off+=part.size;return r};
  let n=0;
  for(const i of its){const f=await add(i.full),t=i.thumb instanceof Blob?await add(i.thumb):null;
   meta.push({id:i.id,key:i.key||'',memo:i.memo||'',folderId:i.folderId||null,added:i.added,w:i.w||0,h:i.h||0,seen:i.seen||0,text:i.text??null,hash:i.hash||null,f,t});
   if(kk&&++n%10===0)toast(`잠그는 중… ${n}/${its.length}`)}
  const headTxt=JSON.stringify({app:'ssok',v:1,made:Date.now(),folders:S.folders.map(f=>({id:f.id,name:f.name,color:f.color,created:f.created,order:ford(f),pin:!!f.pin})),items:meta});
  let parts;
  if(kk){const hb=new Uint8Array(await (await LOCK.seal(kk,enc(headTxt))).arrayBuffer());
   const hl=new Uint8Array(4);new DataView(hl.buffer).setUint32(0,hb.length,true);
   const info=enc(JSON.stringify({app:'ssok',v:2,it:LOCK.IT,s:LOCK.b64(salt)}));
   const il=new Uint8Array(4);new DataView(il.buffer).setUint32(0,info.length,true);
   parts=[enc(MAGIC2),il,info,hl,hb,...blobs]}
  else{const head=enc(headTxt);const hl=new Uint8Array(4);new DataView(hl.buffer).setUint32(0,head.length,true);
   parts=[enc(MAGIC),hl,head,...blobs]}
  const file=new Blob(parts,{type:'application/octet-stream'});
  const d=new Date(),name=`쏙백업-${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}.ssok`;
  if(APP&&Bridge.bakSave){toast('백업 파일 만드는 중…');if(!await sendBlob(file,(k,n)=>toast(`백업 파일 만드는 중… ${Math.round(k/n*100)}%`))){try{Bridge.bakAbort()}catch(e){}toast('백업 파일을 만들지 못했어요. 휴대폰 저장 공간을 확인해 주세요');return}
   Bridge.bakSave(name);return}
  download(file,name);bakDone()}
 catch(e){toast('백업 파일을 만들지 못했어요')}finally{busy=false}}
function bakDone(){try{localStorage.setItem('ssok_bak',String(Date.now()))}catch(e){}if(window.__bakMark)window.__bakMark();render();toast((bakLocked?'잠근 ':'')+'백업 파일을 저장했어요')}
window.onBakSaved=r=>{if(r>0)bakDone();else if(r<0)toast('백업 파일을 저장하지 못했어요');else toast('백업을 취소했어요')};

if(window.APP_INFO)APP_INFO.backup={save:()=>backupSheet(),open:()=>bakIn.click(),hasData:()=>!S.demo&&S.items.length>=10}; // 버전 정보 창의 '내 기록 백업'
const bakIn=document.createElement('input');bakIn.type='file';bakIn.accept='.ssok,application/octet-stream';bakIn.className='hide';document.body.appendChild(bakIn);
bakIn.onchange=()=>{const f=bakIn.files[0];bakIn.value='';if(f)readBackup(f)};
const ID=/^[a-z0-9]{1,30}$/,IMG=/^image\/(png|jpe?g|webp|gif|heic|heif|avif|bmp)$/;
const bakBad=()=>toast('쏙 백업 파일(.ssok)이 아니거나 망가진 파일이에요. 다른 백업 파일을 골라 주세요');
// 잠근 백업: 비밀번호를 받아 머리글을 열고, 캡처는 불러올 때 한 장씩 열어요
function lockedBackup(file){
 if(!LOCK.ok()){toast('이 폰에서는 잠근 백업을 열 수 없어요');return}
 sheet(`<h3>잠근 백업이에요</h3><p>백업할 때 넣은 비밀번호를 넣어 주세요.</p><div class="pw"><input type="password" id="rpw" autocapitalize="off" spellcheck="false" maxlength="40" autocomplete="current-password" placeholder="비밀번호" aria-label="비밀번호" enterkeyhint="done"><button type="button" class="go2" data-pw="rpw" aria-pressed="false">보기</button></div><div class="tip hide" id="rerr" role="alert"></div><div class="row"><button type="button" class="go2" data-x="1">취소</button><button type="button" class="go" data-ok="1">열기</button></div>`,(sh,o)=>{
  const inp=sh.querySelector('#rpw'),say=m=>{const er=sh.querySelector('#rerr');er.textContent=m;er.classList.toggle('hide',!m)};setTimeout(()=>{try{inp.focus()}catch(e){}},120);let wait=false;
  const go=async()=>{if(wait)return;const pw=inp.value;if(!pw){say('비밀번호를 넣어 주세요');return}
   wait=true;
   try{const top=new Uint8Array(await file.slice(0,12).arrayBuffer());
    const il=new DataView(top.buffer).getUint32(8,true);if(il<2||il>4096||12+il+4>file.size)return bakBad();
    const info=JSON.parse(new TextDecoder().decode(await file.slice(12,12+il).arrayBuffer()));
    if(!info||info.app!=='ssok'||info.v!==2||!Number.isInteger(info.it)||info.it<100000||info.it>1000000)return bakBad();
    const salt=LOCK.unb64(info.s);if(salt.length!==16)return bakBad();
    const hb=new Uint8Array(await file.slice(12+il,16+il).arrayBuffer());
    const hl=new DataView(hb.buffer).getUint32(0,true);if(hl<13||hl>50*1048576||16+il+hl>file.size)return bakBad();
    say('백업을 여는 중…');
    const k=await LOCK.key(pw,salt,info.it);let h;
    try{h=JSON.parse(new TextDecoder().decode(await LOCK.open(k,await file.slice(16+il,16+il+hl).arrayBuffer())))}
    catch(e){say('비밀번호가 맞지 않아요. 다시 넣어 주세요');inp.select();return}
    h.base=16+il+hl;o.close();useBackup(file,h,k)}
   catch(e){bakBad()}finally{wait=false}};
  inp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();go()}});
  sh.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.classList.contains('shx'))return;if(b.dataset.pw)return;if(b.dataset.ok)go();else o.close()})})}
async function readBackup(file){
 if(file.size>BAK_MAX){toast(`백업 파일이 너무 커요 (${mb(file.size)}). ${mb(BAK_MAX)}까지 불러올 수 있어요`);return}
 const bad=bakBad;
 let h;try{const top=new Uint8Array(await file.slice(0,12).arrayBuffer());const mg=new TextDecoder().decode(top.slice(0,8));
  if(mg===MAGIC2)return lockedBackup(file);
  if(mg!==MAGIC)return bad();
  const hl=new DataView(top.buffer).getUint32(8,true);if(hl<2||hl>50*1048576||12+hl>file.size)return bad();
  h=JSON.parse(new TextDecoder().decode(await file.slice(12,12+hl).arrayBuffer()));h.base=12+hl}catch(e){return bad()}
 return useBackup(file,h,null)}
// k: 잠근 백업이면 열쇠, 아니면 null
async function useBackup(file,h,k){const bad=bakBad,day=v=>Number.isFinite(v)&&v>0&&v<=Date.now()+864e5?v:0;
 if(!h||h.app!=='ssok'||h.v!==1||!Array.isArray(h.folders)||!Array.isArray(h.items))return bad();
 const dataSize=file.size-h.base,str=(v,n)=>typeof v==='string'?v.slice(0,n):'';
 const okPart=p=>Array.isArray(p)&&Number.isSafeInteger(p[0])&&Number.isSafeInteger(p[1])&&p[0]>=0&&p[1]>0&&p[1]<=60*1048576+28&&p[0]+p[1]<=dataSize&&IMG.test(p[2]);
 // 폴더: 같은 폴더(또는 같은 이름)가 있으면 그 폴더에 넣어요
 const fmap=new Map(),newF=[];let ord=S.folders.reduce((m,x)=>Math.max(m,ford(x)),0);
 for(const f of h.folders.slice(0,500)){if(!f||!ID.test(f.id))continue;const name=str(f.name,20).trim();if(!name)continue;
  const ex=S.folders.find(x=>x.id===f.id)||S.folders.find(x=>x.name===name)||newF.find(x=>x.name===name);if(ex){fmap.set(f.id,ex.id);continue}
  const nf={id:f.id,name,color:/^#[0-9A-Fa-f]{6}$/.test(f.color)?f.color:COLORS[(S.folders.length+newF.length)%COLORS.length],created:day(f.created)||Date.now(),order:++ord,pin:!!f.pin};newF.push(nf);fmap.set(f.id,nf.id)}
 const ids=new Set(S.items.map(i=>i.id)),keys=new Set(S.items.map(i=>i.key).filter(Boolean)),add=[];let skip=0,broken=0;
 for(const m of h.items.slice(0,20000)){if(!m||!ID.test(m.id)||!okPart(m.f)||(m.t!=null&&!okPart(m.t))){broken++;continue}
  if(ids.has(m.id)||(m.key&&keys.has(m.key))){skip++;continue}ids.add(m.id);
  add.push({id:m.id,key:str(m.key,300),memo:str(m.memo,200),folderId:m.folderId!=null&&fmap.has(m.folderId)?fmap.get(m.folderId):null,added:day(m.added)||Date.now(),seen:day(m.seen)||Date.now(),w:Number.isFinite(m.w)?m.w:0,h:Number.isFinite(m.h)?m.h:0,
   text:typeof m.text==='string'?m.text.slice(0,5000):undefined,hash:typeof m.hash==='string'&&/^[0-9a-f]{64}$/.test(m.hash)?m.hash:null,
   full:file.slice(h.base+m.f[0],h.base+m.f[0]+m.f[1],m.f[2]),thumb:m.t?file.slice(h.base+m.t[0],h.base+m.t[0]+m.t[1],m.t[2]):null})}
 if(!add.length&&!newF.length){toast(skip?'백업에 있는 캡처가 이미 모두 있어요':'불러올 캡처가 없어요');return}
 const note=[skip&&`이미 있는 ${skip}장은 건너뛰어요`,broken&&`망가진 ${broken}장은 빼요`].filter(Boolean).join(' · ');
 sheet(`<h3>백업을 불러올까요?</h3><p>${add.length?`캡처 ${add.length}장${newF.length?`과 폴더 ${newF.length}개를`:'을'}`:`폴더 ${newF.length}개를`} 더해요. 지금 있는 캡처와 폴더는 그대로 둬요.</p>${note?`<div class="tip">${note}</div>`:''}<div class="row"><button type="button" class="go2" data-x="1">취소</button><button type="button" class="go" data-ok="1">불러오기</button></div>`,
  (sh,o)=>sh.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b||b.classList.contains('shx'))return;o.close();if(!b.dataset.ok)return;if(busy){toast('지금 하는 일이 끝난 뒤에 다시 해 주세요');return}busy=true;
   try{if(S.demo)demoOff();let fail=0,cnt=0,brk=0;
   for(const f of newF){S.folders.push(f);await DB.put('folders',f)}sortF();
   for(const it of add){
    if(k){try{it.full=new Blob([await LOCK.open(k,await it.full.arrayBuffer())],{type:it.full.type});if(it.thumb)it.thumb=new Blob([await LOCK.open(k,await it.thumb.arrayBuffer())],{type:it.thumb.type})}catch(e){brk++;continue}}
    if(!it.thumb){const t=await makeThumb(it.full);if(!t){fail++;continue}it.thumb=t.thumb;if(!it.w){it.w=t.w;it.h=t.h}}
    // 파일 조각이 아니라 실제 내용으로 저장해요 (백업 파일을 지워도 남게)
    it.full=new Blob([await it.full.arrayBuffer()],{type:it.full.type});it.thumb=new Blob([await it.thumb.arrayBuffer()],{type:it.thumb.type});
    if(!await DB.put('items',it)){fail++;continue}S.trash=S.trash.filter(x=>x.id!==it.id);S.items.push(it);if(++cnt%20===0)toast(`불러오는 중… ${cnt}/${add.length}`)}
   render();toast((add.length?`캡처 ${cnt}장을 불러왔어요`:`폴더 ${newF.length}개를 불러왔어요`)+(fail?` · ${fail}장은 저장 공간이 부족해서 못 했어요`:'')+(brk?` · ${brk}장은 망가져서 뺐어요`:''));
   S.items.forEach(queueOcr);hashOld()}finally{busy=false}}))}

/* ---------- 이벤트 ---------- */
const fileIn=document.getElementById('file');
fileIn.onchange=()=>{const l=[...fileIn.files].map(f=>({blob:f,name:f.name}));fileIn.value='';if(l.length)importFiles(l,S.view==='folder'&&!S.demo?S.folder:null)};
fab.onclick=()=>fileIn.click();
document.body.addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b||b.closest('.sheet,.viewer'))return;const a=b.dataset.a;
 if(a==='import')return fileIn.click();
 if(a==='search'){if(S.view==='home')S.homeY=scrollY;S.view='search';S.q='';render();document.getElementById('q')?.focus();return}
 if(a==='home')return goHome();
 if(a==='open'){if(S.view==='home')S.homeY=scrollY;S.view='folder';S.folder=b.dataset.id||null;render();scrollTo(0,0);return}
 if(a==='newFolder')return nameSheet('새 폴더 만들기','',async n=>{await addFolder(n);render();toast(`'${n}' 폴더를 만들었어요`)});
 if(a==='quick'){const n=b.dataset.n;if(!S.folders.some(f=>f.name===n))await addFolder(n);render();toast(`'${n}' 폴더를 만들었어요`);return}
 if(a==='fmenu')return folderMenu();
 if(a==='tri'){const l=inFolder(null);if(l.length)openViewer(l[0].id,l.map(i=>i.id),true);return}
 if(a==='selOn'){S.sel=new Set();render();return}
 if(a==='selOff'){S.sel=null;render();return}
 if(a==='selAll'){const its=listNow();S.sel=S.sel.size===its.length?new Set():new Set(its.map(i=>i.id));render();return}
 if(a==='shot'){if(S.sel){const id=b.dataset.id;S.sel.has(id)?S.sel.delete(id):S.sel.add(id);render()}else openViewer(b.dataset.id,listNow().map(i=>i.id));return}
 if(a==='moveSel')return folderPicker(`${S.sel.size}장을 어디로 옮길까요?`,fid=>moveItems([...S.sel],fid),{none:S.items.some(i=>S.sel.has(i.id)&&i.folderId)});
 if(a==='shareSel')return shareItems([...S.sel]);
 if(a==='pdfSel'){const ids=S.sel;return sharePdf(S.items.filter(i=>ids.has(i.id)).sort((x,y)=>y.added-x.added),S.view==='folder'?fname(S.folder):'캡처')}
 if(a==='hmenu')return homeMenu();
 if(a==='restore')return bakIn.click();
 if(a==='oldNow')return oldSheet();
 if(a==='oldLater'){try{localStorage.setItem('ssok_old_snooze',String(Date.now()))}catch(e){}render();toast('30일 뒤에 다시 알려 드려요');return}
 if(a==='delSel')return delItems([...S.sel]);
 if(a==='demoOn')return demoOn();
 if(a==='demoOff')return demoOff();
});
function goHome(){S.view='home';S.sel=null;render();scrollTo(0,S.homeY)}
/* 뒤로 가기: 열린 창부터 닫기 */
window.onBackKey=()=>{if(window.AppInfo&&AppInfo.close())return true;if(stack.length){stack[stack.length-1].close();return true}if(viewer){closeViewer();return true}if(S.sel){S.sel=null;render();return true}if(S.view!=='home'){goHome();return true}return false};
document.addEventListener('keydown',e=>{if(e.key==='Escape')window.onBackKey();else if(viewer&&!stack.length&&!/TEXTAREA|INPUT/.test(e.target.tagName)&&(e.key==='ArrowLeft'||e.key==='ArrowRight'))viewer.go(e.key==='ArrowLeft'?-1:1)});
// 비밀번호 보기
document.addEventListener('click',e=>{const b=e.target.closest('[data-pw]');if(!b)return;const i=document.getElementById(b.dataset.pw),on=i.type==='password';i.type=on?'text':'password';b.textContent=on?'가리기':'보기';b.setAttribute('aria-pressed',on)});
window.addEventListener('pagehide',saveMemoNow);document.addEventListener('visibilitychange',()=>{if(document.hidden)saveMemoNow()});
// 웹페이지: 휴대폰 '뒤로'를 누르면 창을 닫고, 첫 화면에서만 나가요
if(!APP){history.pushState({ssok:1},'');window.addEventListener('popstate',()=>{if(window.onBackKey())history.pushState({ssok:1},'');else history.back()})}

(async()=>{
 if(window.AppInfo)AppInfo.init();
 await DB.open();
 S.folders=await DB.all('folders');sortF();S.items=await DB.all('items');
 {let left=[];try{left=JSON.parse(localStorage.getItem('ssok_del')||'[]')}catch(e){}if(Array.isArray(left)&&left.length){const g=new Set(left.filter(x=>typeof x==='string'));for(const id of g)await DB.del('items',id);S.items=S.items.filter(i=>!g.has(i.id))}try{localStorage.removeItem('ssok_del')}catch(e){}} // 예전 버전에서 지우던 캡처
 S.trash=S.items.filter(i=>i.del);S.items=S.items.filter(i=>!i.del);await purge(S.trash.filter(i=>Date.now()-i.del>TRASH_D*864e5));
 {const has=new Set(S.folders.map(f=>f.id));for(const i of S.items)if(i.folderId&&!has.has(i.folderId)){i.folderId=null;saveItem(i)}} // 폴더가 없어진 캡처는 '정리 안 한 캡처'로
 render();
 window.__ready();
 S.items.forEach(queueOcr);
 hashOld();
 takeWebShare();
 if(!APP&&'serviceWorker' in navigator&&/\.github\.io$/.test(location.hostname))navigator.serviceWorker.register('sw.js').catch(()=>{});
})();
}

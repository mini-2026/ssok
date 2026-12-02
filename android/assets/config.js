// 앱 정보 (버전은 index.html의 app-version 한 곳에서만 바꿔요)
(function(){
var VERSION=(document.querySelector('meta[name=app-version]')||{}).content||'1.0';
window.APP_INFO={name:'쏙',repo:'mini-2026/ssok',apkName:'ssok.apk',version:VERSION,online:location.protocol!=='file:',mount:'#ver',
  notes:[["1.0", "2026.12.02", ["📥 캡처를 여러 장 한 번에 가져와서 요리법·쇼핑·육아팁처럼 폴더로 나눠 둬요", "🔎 메모와 폴더 이름으로 찾고, 안드로이드 앱은 캡처 속 글자로도 찾아요", "☑ 여러 장을 골라 한 번에 옮기거나 지우고, 실수하면 '되돌리기'로 돌아가요"]]],
  privacy:'캡처·폴더·메모는 이 휴대폰에만 저장돼요. 어디에도 올리지 않아요. 인터넷은 새 버전을 확인하고 받을 때만 써요.'};
})();

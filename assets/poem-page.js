(function(){
'use strict';
var sc=document.currentScript||document.querySelector('script[data-pid]');
var PID=sc?sc.getAttribute('data-pid'):'';
var IMGS=[];try{IMGS=JSON.parse(sc.getAttribute('data-images')||'[]')}catch(e){}
var R2='https://pub-1f89bdd823e748d3b468bb1566f0c2a5.r2.dev',AUDIO='https://audio.bingxue2026.com';
var h1=document.querySelector('h1'),tm=document.querySelector('time'),bodyBox=document.querySelector('.body');
function linesOf(text){return String(text||'').replace(/\r/g,'').split('\n').map(function(x){return x.trim()}).filter(Boolean)}
var BASE={title:h1?h1.textContent.trim():'',date:tm?String(tm.getAttribute('datetime')||'').replace(/-/g,'.'):'',body:bodyBox?Array.prototype.map.call(bodyBox.querySelectorAll('p'),function(p){return p.textContent.trim()}).filter(Boolean).join('\n'):''};
function apply(title,date,body){
  if(title&&h1){h1.textContent=title;document.title=title+' · 冰雪诗词';}
  if(date&&tm){var parts=String(date).split(/[.-]/);if(parts.length===3){tm.textContent=parts[0]+'年'+parseInt(parts[1],10)+'月'+parseInt(parts[2],10)+'日';tm.setAttribute('datetime',parts[0]+'-'+parts[1]+'-'+parts[2]);}}
  if(body&&bodyBox){bodyBox.innerHTML='';linesOf(body).forEach(function(ln){var p=document.createElement('p');p.textContent=ln;bodyBox.appendChild(p);});}
}
function toast(msg){var t=document.createElement('div');t.className='toast-inline';t.textContent=msg;document.body.appendChild(t);setTimeout(function(){t.remove()},2200)}
// 赏析
var b=document.getElementById('btnAna'),o=document.getElementById('ana');
if(b&&o){
  var _mi=window.BX_MEDIA_INDEX;
  if(_mi&&Array.isArray(_mi.analysis_missing)&&_mi.analysis_missing.indexOf(PID)>=0){o.textContent='暂无赏析';o.hidden=true;b.textContent='暂无赏析';b.disabled=true;b.onclick=null;}
  else{
    var u=[AUDIO+'/recite/'+PID+'_analysis.txt',R2+'/recite/'+PID+'_analysis.txt'];
    var f=function(){o.textContent='暂无赏析';o.hidden=false;b.textContent='赏析'};
    var go=function(i){if(i>=u.length)return f();fetch(u[i]).then(function(r){if(!r.ok)throw 0;return r.text()}).then(function(t){o.textContent=t.trim()||'暂无赏析';o.hidden=false;b.textContent='收起赏析'}).catch(function(){go(i+1)})};
    b.onclick=function(){if(!o.hidden){o.hidden=true;b.textContent='赏析';return}b.textContent='加载中…';go(0)};
  }
}
// 查看配图
var imgBtn=document.getElementById('btnImgs'),imgBox=document.getElementById('imgBox');
if(imgBtn&&imgBox&&IMGS.length){
  var bases=[AUDIO+'/images/',R2+'/images/'];
  IMGS.forEach(function(file,i){
    var rel=encodeURIComponent(PID)+'/'+encodeURIComponent(file);
    var a=document.createElement('a');a.className='img-cell';a.target='_blank';a.rel='noopener';a.href=bases[0]+rel;
    var im=document.createElement('img');im.loading='lazy';im.alt=BASE.title+' 配图 '+(i+1);im.src=bases[0]+rel;im.setAttribute('data-fb',bases[1]+rel);
    im.addEventListener('error',function(){var fb=im.getAttribute('data-fb');if(fb&&im.src!==fb){im.src=fb;}});
    a.appendChild(im);imgBox.appendChild(a);
  });
  imgBtn.onclick=function(){imgBox.hidden=!imgBox.hidden;};
}
// 编辑诗词（云端修订）
var editOverlay=document.getElementById('editOverlay'),editBtn=document.getElementById('btnEdit');
if(editOverlay&&editBtn&&window.BXBridge){
  var KEY=window.BXBridge.editTokenKey||'bx_poem_edit_token_v1';
  var authStep=document.getElementById('editAuthStep'),formStep=document.getElementById('editFormStep');
  var pwd=document.getElementById('editPwd'),authMsg=document.getElementById('editAuthMsg'),editMsg=document.getElementById('editMsg');
  var ti=document.getElementById('editTitle'),dt=document.getElementById('editDate'),bd=document.getElementById('editBody');
  var current={title:BASE.title,date:BASE.date,body:BASE.body};
  function openOverlay(showForm){
    authStep.hidden=!!showForm;formStep.hidden=!showForm;editOverlay.hidden=false;
    if(showForm){ti.value=current.title;dt.value=current.date;bd.value=current.body;editMsg.textContent='';}
    else{pwd.value='';authMsg.textContent='';if(pwd)pwd.focus();}
  }
  function closeOverlay(){editOverlay.hidden=true;editMsg.textContent='';}
  editBtn.onclick=function(){var token=sessionStorage.getItem(KEY);if(token)openOverlay(true);else openOverlay(false);};
  document.getElementById('editAuthBtn').onclick=function(){
    var val=(pwd.value||'').trim();if(!val){authMsg.textContent='请输入编辑口令';return;}
    authMsg.textContent='验证中…';
    window.BXBridge.editAuth(val).then(function(d){
      if(d&&d.ok!==false&&!(d._status>=400)){sessionStorage.setItem(KEY,val);openOverlay(true);}
      else{authMsg.textContent=(d&&d.error)||'口令不正确';}
    }).catch(function(){authMsg.textContent='网络异常，请稍后再试';});
  };
  document.getElementById('editAuthCancel').onclick=closeOverlay;
  document.getElementById('editCancelBtn').onclick=closeOverlay;
  document.getElementById('editSaveBtn').onclick=function(){
    var token=sessionStorage.getItem(KEY)||'';
    var t=(ti.value||'').trim(),d=(dt.value||'').trim(),b2=(bd.value||'').replace(/\r/g,'').trim();
    if(!t||!d||!b2){editMsg.textContent='标题、日期、正文都不能为空';return;}
    editMsg.textContent='保存中…';
    window.BXBridge.saveCloudEdit(PID,{title:t,date:d,body:b2},token).then(function(res){
      if(res&&res.ok!==false&&!(res._status>=400)){
        current={title:t,date:d,body:b2};BASE=current;apply(t,d,b2);closeOverlay();toast('已保存云端修订');
      }else if(res&&res._status===401){sessionStorage.removeItem(KEY);openOverlay(false);authMsg.textContent='登录已失效，请重新输入口令';}
      else{editMsg.textContent=(res&&res.error)||'保存失败';}
    }).catch(function(){editMsg.textContent='网络异常，请稍后再试';});
  };
  editOverlay.addEventListener('click',function(e){if(e.target===editOverlay)closeOverlay();});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!editOverlay.hidden)closeOverlay();});
  window.BXBridge.fetchCloudEdits(4500).then(function(edits){
    (edits||[]).forEach(function(item){
      if(String(item.poem_id)!==String(PID))return;
      try{var ed=typeof item.edited_body==='string'?JSON.parse(item.edited_body):item.edited_body;if(ed){var tt=ed.title||current.title,dd=ed.date||current.date,bb=ed.body||current.body;current={title:tt,date:dd,body:bb};apply(tt,dd,bb);}}catch(e){}
    });
  }).catch(function(){});
}
})();
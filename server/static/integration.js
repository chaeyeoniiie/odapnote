/* Real multi-object inference behind the supplied odapnote UI. */
updateAnalyze=function(){
  $('analyzeBtn').disabled=!ready||!photo||busy;
  for(const id of ['fileBtn','fileIn','cameraBtn','snapshotBtn','exampleBtn'])$(id).disabled=busy;
};

showPhoto=async function(blob){
  if(busy)return;
  if(!['image/jpeg','image/png','image/webp'].includes(blob.type)){notice('JPG, PNG, WebP 사진을 선택해 주세요.');return;}
  if(blob.size>8*1024*1024){notice('8MB 이하 사진을 선택해 주세요.');return;}
  try{
    const bitmap=await createImageBitmap(blob),scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height));
    const canvas=document.createElement('canvas');canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);
    canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
    const prepared=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.92));
    if(!prepared)throw Error('사진 변환 실패');
    const newImage=await createImageBitmap(prepared);
    stopCamera();image?.close?.();clearResults();image=newImage;photo=prepared;
    cv.width=newImage.width;cv.height=newImage.height;ctx.drawImage(image,0,0);
    $('guide').hidden=true;cv.hidden=false;$('image-note').textContent=`${cv.width} × ${cv.height} · 사진 선택됨`;
    notice('사진을 불러왔습니다.');updateAnalyze();
  }catch{notice('사진을 열지 못했습니다. 다른 파일을 선택해 주세요.');}
};

const baseRenderSelected=renderSelected;
renderSelected=function(){
  baseRenderSelected();
  if(!pills.length||isExample)return;
  const p=pills[selected];
  if(p.reasons.length){
    const note=document.createElement('div');note.className='inference-reasons';
    for(const reason of p.reasons){const line=document.createElement('p');line.textContent=reason;note.append(line);}
    $('result').prepend(note);
  }
};

cv.addEventListener('click',event=>{
  if(!pills.length||busy)return;
  const rect=cv.getBoundingClientRect(),scale=Math.min(rect.width/cv.width,rect.height/cv.height);
  const offsetX=(rect.width-cv.width*scale)/2,offsetY=(rect.height-cv.height*scale)/2;
  const x=(event.clientX-rect.left-offsetX)/scale,y=(event.clientY-rect.top-offsetY)/scale;
  if(x<0||y<0||x>cv.width||y>cv.height)return;
  const hits=pills.map((p,i)=>({p,i})).filter(({p})=>p.bbox&&x>=p.bbox[0]&&y>=p.bbox[1]&&x<=p.bbox[0]+p.bbox[2]&&y<=p.bbox[1]+p.bbox[3]);
  hits.sort((a,b)=>a.p.bbox[2]*a.p.bbox[3]-b.p.bbox[2]*b.p.bbox[3]);
  if(hits.length){selected=hits[0].i;renderSelected();}
});

document.addEventListener('click',event=>{
  const button=event.target.closest('[data-cand]');if(!button||!pills.length)return;
  const p=pills[selected];p.choice=Number(button.dataset.cand);p.status='candidate';p.reviewed=false;renderSelected();
});

$('analyzeBtn').onclick=async()=>{
  if(!ready||!photo||busy)return;
  busy=true;clearResults();updateAnalyze();$('analyzeBtn').textContent='알약 위치 찾는 중…';notice('사진의 알약을 개별 분석합니다.');
  try{
    const form=new FormData();form.append('image',photo,'pills.jpg');
    const response=await fetch('/api/identify/jobs',{method:'POST',body:form});
    const job=await response.json();if(!response.ok)throw Error(job.detail||'분석 요청 실패');
    const deadline=Date.now()+20*60*1000;let result;
    while(Date.now()<deadline){
      await new Promise(resolve=>setTimeout(resolve,700));
      const res=await fetch(job.status_url,{cache:'no-store'}),state=await res.json();
      if(!res.ok)throw Error(state.detail||'분석 상태 확인 실패');
      if(state.stage==='failed')throw Error(state.error||'분석 실패');
      if(state.stage==='attributes')$('analyzeBtn').textContent=`알약 분석 ${state.completed} / ${state.total}…`;
      if(state.stage==='detecting')$('analyzeBtn').textContent='알약 위치 찾는 중…';
      if(state.stage==='queued')$('analyzeBtn').textContent='분석 대기 중…';
      if(state.stage==='complete'&&state.result){result=state.result;break;}
    }
    if(!result)throw Error('분석 시간이 길어지고 있습니다. 서버 상태를 확인해 주세요.');
    if(!Array.isArray(result.pills))throw Error('식별 결과 형식이 올바르지 않습니다.');
    if(result.width!==image.width||result.height!==image.height)throw Error('사진 좌표가 일치하지 않습니다. 다시 사진을 선택해 주세요.');
    pills=result.pills.map(normalizePill);selected=0;isExample=false;
    if(pills.length){renderSelected();notice(`${pills.length}알 분석 완료 · 알약 번호나 사진의 박스를 눌러 확인하세요.`);}
    else{clearResults();$('total').textContent='0알';notice('알약을 검출하지 못했습니다. 사진을 다시 촬영해 주세요.');}
  }catch(error){notice(error.message);}
  finally{busy=false;$('analyzeBtn').textContent='알약 분석 시작';updateAnalyze();}
};

init=async function(){
  let retry=true;
  try{
    const response=await fetch('/api/identify/status',{cache:'no-store'}),state=await response.json();
    ready=response.ok&&!!state.ready;
    $('health').textContent=ready?'식별 AI 연결됨':state.error?'식별 AI 준비 오류':'식별 AI 준비 중';
    $('health').classList.toggle('ready',ready);
    $('connection-note').textContent=ready?'사진 속 알약을 나누어 색상·모양·각인·분할선을 분석합니다. 환자·처방 정보는 사용하지 않습니다.':state.error?'모델 준비에 실패했습니다. 실행 창의 오류 기록을 확인해 주세요.':'식별 모델을 준비 중입니다. 준비가 끝나면 분석 버튼이 활성화됩니다.';
    retry=!ready&&!state.error;updateAnalyze();
  }catch{ready=false;$('health').textContent='서버 연결 대기';updateAnalyze();}
  if(retry)setTimeout(init,2000);
};
init();

/* Demonstration photos use the same image preparation and inference API as uploads. */
let testPhotoLoading=false;
const updateBeforeTestPhotos=updateAnalyze;
updateAnalyze=function(){
  updateBeforeTestPhotos();
  const locked=busy||testPhotoLoading;
  if(testPhotoLoading){
    $('analyzeBtn').disabled=true;
    for(const id of ['fileBtn','fileIn','cameraBtn','snapshotBtn','exampleBtn'])$(id).disabled=true;
  }
  for(const button of $('testPhotoList').querySelectorAll('button'))button.disabled=locked;
};

function clearTestPhotoReference(){
  $('testPhotoAnswers').hidden=true;
  $('testPhotoAnswerList').replaceChildren();
  for(const button of $('testPhotoList').querySelectorAll('button'))button.setAttribute('aria-pressed','false');
}

const showPhotoBeforeTestPhotos=showPhoto;
showPhoto=async function(blob){
  const previousPhoto=photo;
  await showPhotoBeforeTestPhotos(blob);
  const loaded=photo!==previousPhoto&&!!photo;
  if(loaded)clearTestPhotoReference();
  return loaded;
};

async function chooseTestPhoto(sample,button){
  if(busy||testPhotoLoading)return;
  testPhotoLoading=true;updateAnalyze();notice('테스트 사진을 불러오는 중입니다.');
  try{
    const response=await fetch(sample.image);
    if(!response.ok)throw Error('테스트 사진을 불러오지 못했습니다. 잠시 후 다시 선택해 주세요.');
    if(!await showPhoto(await response.blob()))throw Error('테스트 사진을 열지 못했습니다.');
    button.setAttribute('aria-pressed','true');
    for(const name of sample.reference_names){
      const item=document.createElement('li');item.textContent=name;$('testPhotoAnswerList').append(item);
    }
    $('testPhotoAnswers').hidden=false;$('testPhotoAnswers').open=false;
    $('image-note').textContent+=' · '+sample.title;
    notice(sample.title+' 선택 완료. 알약 분석 시작을 누르면 실제 모델이 분석합니다.');
  }catch(error){notice(error.message);}
  finally{testPhotoLoading=false;updateAnalyze();}
}

async function loadTestPhotos(){
  try{
    const response=await fetch('/samples/catalog.json');
    if(!response.ok)throw Error('테스트 사진 목록을 불러오지 못했습니다.');
    const data=await response.json();
    if(!Array.isArray(data.samples))throw Error('테스트 사진 목록을 확인해 주세요.');
    const list=$('testPhotoList');list.replaceChildren();
    for(const sample of data.samples){
      const button=document.createElement('button');button.type='button';button.className='test-photo-card';
      button.setAttribute('aria-label',sample.title+' 선택');button.setAttribute('aria-pressed','false');
      const thumbnail=document.createElement('img');thumbnail.src=sample.image;thumbnail.alt='';thumbnail.loading='lazy';
      const title=document.createElement('strong');title.textContent=sample.title;
      const caption=document.createElement('span');caption.textContent='알약 '+sample.pill_count+'개 · 선택해서 분석';
      button.append(thumbnail,title,caption);button.onclick=()=>chooseTestPhoto(sample,button);list.append(button);
    }
    updateAnalyze();
  }catch(error){$('testPhotoList').textContent=error.message+' 사진 올리기도 사용할 수 있습니다.';}
}

for(const id of ['cameraBtn','exampleBtn']){
  const before=$(id).onclick;
  $(id).onclick=function(event){if(!busy&&!testPhotoLoading)clearTestPhotoReference();return before.call(this,event);};
}
loadTestPhotos();

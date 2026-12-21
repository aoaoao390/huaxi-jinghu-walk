'use strict';
window.mountWeatherPanel = function(weather,resetInput){
  const icons={
    clear:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4L19 5M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
    cloudy:'M8 17h10',fog:'M4 17h16M7 21h10',
    flurry:'M12 16v6m-2.6-4.5 5.2 3m-5.2 0 5.2-3',
    snow:'M7 16v6m-2.6-4.5 5.2 3m-5.2 0 5.2-3M17 16v6m-2.6-4.5 5.2 3m-5.2 0 5.2-3',
    storm:'M13 11l-4 6h5l-3 5',light:'M9 17l-1 3m8-3-1 3',heavy:'M7 16l-2 5m7-5-2 5m7-5-2 5'
  };
  const cloud='M6 13.5a4 4 0 0 1-.1-8A6 6 0 0 1 17 6a3.8 3.8 0 1 1 1 7.5Z ';
  const svg=id=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+(id==='clear'?'':cloud)+icons[id]+'"/></svg>';
  const button=document.createElement('button'),box=document.createElement('dialog');
  button.id='weather';button.title='天气';button.setAttribute('aria-label','天气设置');
  button.innerHTML=svg('light');document.getElementById('time').after(button);
  const sliders=[
    ['intensity','降雨强度',0,100,1,100,'%'],['wind','风力 · 倾角',-36,36,1,1,'°'],
    ['speed','雨速',6,26,1,1,' m/s'],['length','雨线长度',12,95,1,100,' cm']
  ];
  box.id='weatherPanel';box.setAttribute('aria-label','天气设置');
  box.innerHTML=`
    <header>天气<button aria-label="关闭天气设置"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></header>
    <section>${Object.entries(WeatherSystem.profiles).map(([id,[name]])=>
      '<button data-sky="'+id+'">'+svg(id)+name+'</button>').join('')}</section>
    <div id="rainOptions">${sliders.map(([key,label,min,max,step])=>
      '<label>'+label+'<input type="range" name="'+key+'" min="'+min+'" max="'+max+'" step="'+step+'"><output></output></label>').join('')}</div>
    <footer>天气画质<div>${['低','中','高'].map((x,i)=>'<button data-level="'+i+'">'+x+'</button>').join('')}</div></footer>
    <small>顶部扬声器可分别调节音乐和环境音量，B 键静音</small>`;
  document.body.append(box);
  const sky=box.querySelectorAll('[data-sky]'),levels=box.querySelectorAll('[data-level]');
  function refresh(){
    for(const b of sky)b.setAttribute('aria-pressed',b.dataset.sky===weather.mode);
    for(const b of levels)b.setAttribute('aria-pressed',+b.dataset.level===weather.level);
    const profile=WeatherSystem.profiles[weather.mode];
    for(const [key,,,,,scale,unit] of sliders){
      const input=box.querySelector('[name='+key+']');
      input.parentElement.hidden=!profile[3]&&!(profile[4]&&key==='wind');
      input.value=Math.round(weather[key]*scale);
      input.nextElementSibling.value=input.value+unit;
      input.oninput=()=>{weather[key]=+input.value/scale;input.nextElementSibling.value=input.value+unit};
    }
    button.classList.toggle('on',weather.mode!=='clear');
    button.title='天气 · '+WeatherSystem.profiles[weather.mode][0];
    button.innerHTML=svg(weather.mode==='clear'?'light':weather.mode);
  }
  for(const b of sky)b.onclick=()=>{weather.select(b.dataset.sky);refresh()};
  for(const b of levels)b.onclick=()=>{weather.level=+b.dataset.level;refresh()};
  refresh();
  button.onclick=()=>{resetInput();refresh();box.showModal()};
  box.querySelector('header button').onclick=()=>box.close();
  box.addEventListener('click',e=>{
    if(e.target!==box)return;
    const r=box.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)box.close();
  });
};

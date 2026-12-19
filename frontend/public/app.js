const room=new URLSearchParams(location.search).get('room');let show;if(room&&!localStorage.ssDevice)localStorage.ssDevice=crypto.randomUUID().replaceAll('-','');async function eventView(){const r=await fetch('/api/reservations',{method:'POST',headers:{'Content-Type':'application/json','x-event-key':localStorage.getItem('ssDevice'),...(T?{Authorization:'Bearer '+T}:{})},body:JSON.stringify({action:'view',id:room})});show=await r.json();if(!r.ok)throw Error(show.error);return show}
const icons={
 search:'M17 17l5 5M19 10.5a8.5 8.5 0 1 1-17 0 8.5 8.5 0 1 1 17 0',
 calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M7 3v4m10-4v4M3 10h18M8 15h2',
 down:'M6 9l6 6 6-6',right:'M5 12h14m-6-6 6 6-6 6',left:'M20 12H4m7-7-7 7 7 7', close:'M6 6l12 12M6 18 18 6',
 save:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',expand:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',shrink:'M9 3v6H3m12-6v6h6m0 6h-6v6m-6 0v-6H3',
 crown:'M3 6l5 5 4-8 4 8 5-5-2 11H5L3 6Zm3 14h12',plus:'M12 4v16M4 12h16',minus:'M4 12h16',
 moon:'M20.7 14.2A9 9 0 0 1 9.8 3.3 9 9 0 1 0 20.7 14.2Z',sun:'M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
 reset:'M4 10a8.3 8.3 0 1 1 1.3 7M4 4v6h6',list:'M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1',
 building:'M2 8q10 5 20 0l-2 10q-8 4-16 0L2 8q10-6 20 0M8 11v8m8-8v8M3 14q9 4 18 0',
 mic:'M9 6a3 3 0 0 1 6 0v5a3 3 0 1 1-6 0V6M5 10a7 7 0 0 0 14 0m-7 7v4m-4 0h8',
 hand:'M8 12V5a1.5 1.5 0 0 1 3 0v5-7a1.5 1.5 0 0 1 3 0v7-5a1.5 1.5 0 0 1 3 0v6-3a1.5 1.5 0 0 1 3 0v7c0 8-10 9-13 4l-4-6q0-3 3-1l2 2Z',
 location:'M20 10q0 5-8 12Q4 15 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 ticket:'M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 1 0 0-4V5m12 0v3m0 3v2m0 3v3',
 people:'M15 21v-2q0-5-6-5t-6 5v2M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M16 4q6 3 0 7m1 4q4 0 4 6',
 check:'M4 12l5 5L20 6',phone:'M7 2h10q1 0 1 2v16q0 2-1 2H7q-1 0-1-2V4q0-2 1-2m4 17h2',
 eye:'M2 12Q12-3 22 12 12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0'
};
const icon=k=>'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[k]+'"/></svg>';
document.querySelectorAll('[data-icon]').forEach(i=>i.outerHTML=icon(i.dataset.icon));
const modal=$('#modal'),mc=$('#mc'),seatPanel=$('#seatp'),notice=$('#notice');
let previewOnly=false,toastTimer,previousFocus,seatRequest=0,booking=false;
function toast(msg){notice.textContent=msg;notice.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>notice.hidden=true,3300)}
function mod(title,body,type=''){
 if(modal.hidden)previousFocus=document.activeElement;
 modal.className=type;mc.onclick=null;mc.innerHTML='<h2 id="dialogTitle">'+title+'</h2>'+body;
 modal.hidden=false;modal.querySelector('.card').scrollTop=0;
 if(type==='auth')modal.querySelector('.card').scrollIntoView({block:'nearest'});
 $('#dismiss').focus({preventScroll:true})
}
function dismiss(){
 if(booking)return;
 modal.hidden=true;modal.className='';mc.innerHTML='';previousFocus?.focus({preventScroll:true})
}
$('#dismiss').onclick=dismiss;modal.onclick=e=>{if(e.target===modal)dismiss()};
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){if(!modal.hidden)dismiss();else if(S.mode==='seat')backAll();else resetOrbit()}
 if(e.key==='Tab'&&!modal.hidden){
 const elements=[...modal.querySelectorAll('button:not(:disabled),a,input,select')].filter(n=>n.offsetWidth);
 if(e.shiftKey&&document.activeElement===elements[0]){e.preventDefault();elements.at(-1).focus()}
 else if(!e.shiftKey&&document.activeElement===elements.at(-1)){e.preventDefault();elements[0].focus()}
 }
});
const priceOf=(sec,r)=>sec.rowPrices[r],shortDate=d=>new Date(d+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
const tierNames=['Lower tier','Upper tier','VIP suites'];
function info(){
 const st=S.st;
 $('#info').innerHTML='<div class="sport"><i></i>'+esc(st.sport)+(profile.id==='camp'?' • Historic':'')+'</div><h1>'+esc(st.name)+'</h1><div class="sub">'+icon('location')+esc(st.city)+', '+esc(st.country)+'<u></u>'+icon('people')+st.cap.toLocaleString('en-IN')+'</div>';
 $('#day').textContent=shortDate(S.date);$('#dt').value=S.date;
 document.querySelectorAll('[data-tier]').forEach(b=>{
 const tier=+b.dataset.tier,price=Math.min(...S.ev.sections.filter(x=>x.t===tier).map(x=>x.price));
 b.querySelector('small').textContent='From '+money(price);
 if(tier<2)b.style.setProperty('--tier',tierInk[tier])
 });
}
async function pickStadium(st,date=S.date){
 const id=++venueSeq;seatRequest++;$('#loading').hidden=false;
 try{
 const sameVenue=S.st===st&&!!G?.userData.field;
 const ev=room?{sections:show.stands}:await api('/event/'+st.id+'/'+date);if(id!==venueSeq)return;
 S.st=st;S.date=date;S.ev=ev;S.sec=null;S.sel.clear();S.mode='orbit';seatPanel.hidden=true;tw=null;exterior=false;
 savedViews.length=0;if(!sameVenue)build(st);cam.fov=45;cam.updateProjectionMatrix();info();setLight(night);resetOrbit(true);
 document.title=st.name+' · Seatzo';if(!room)history.replaceState(null,'','?s='+st.id);
 }catch(e){if(id===venueSeq){$('#dt').value=S.date;toast(e.message);console.error(e)}}
 finally{if(id===venueSeq)$('#loading').hidden=true}
}
function setupMatchCalendar(){
 const trigger=$('#matchDate'),field=$('#dt'),panel=document.createElement('dialog');
 panel.id='matchCalendar';
 panel.setAttribute('aria-label','Choose match date');
 panel.innerHTML=`<div class="monthBar"><strong aria-live="polite"></strong><button aria-label="Previous month">${icon('left')}</button><button aria-label="Next month">${icon('right')}</button></div>
 <div class="weekdays"></div><div class="monthDays"></div>
 <div class="quickDates"><button>Today</button><button>Tomorrow</button><button>Cancel</button></div>`;
 document.body.append(panel);
 panel.querySelector('.weekdays').innerHTML=['Mo','Tu','We','Th','Fr','Sa','Su'].map(d=>'<span>'+d+'</span>').join('');
 const grid=panel.querySelector('.monthDays'),[prev,next,today,tomorrow,cancel]=panel.querySelectorAll('button');
 let month;
 function choose(value){
  field.min=iso(new Date());
  if(value<field.min)return;
  panel.close();
  if(value!==S.date){field.value=value;field.dispatchEvent(new Event('change'))}
 }
 function place(){
  const r=trigger.getBoundingClientRect();
  panel.style.left=Math.max(10,Math.min(innerWidth-panel.offsetWidth-10,r.right-panel.offsetWidth))+'px';
  panel.style.top=Math.max(10,Math.min(innerHeight-panel.offsetHeight-10,r.bottom+10))+'px';
 }
 function draw(){
  const y=month.getFullYear(),m=month.getMonth(),min=iso(new Date());
  panel.querySelector('strong').textContent=month.toLocaleDateString('en-GB',{month:'long',year:'numeric'});
  prev.disabled=iso(month).slice(0,7)<=min.slice(0,7);
  grid.replaceChildren();
  for(let i=1;i<=new Date(y,m+1,0).getDate();i++){
   const date=new Date(y,m,i),value=iso(date),button=document.createElement('button');
   if(i===1)button.style.gridColumnStart=(date.getDay()+6)%7+1;
   button.textContent=i;
   button.disabled=value<min;
   button.setAttribute('aria-label',shortDate(value));
   button.setAttribute('aria-pressed',String(value===S.date));
   if(value===min)button.setAttribute('aria-current','date');
   button.onclick=()=>choose(value);
   grid.append(button);
  }
  if(panel.open)place();
 }
 trigger.onclick=()=>{
  if(!S.st||field.disabled)return;
  month=new Date((S.date||iso(new Date())).slice(0,7)+'-01T12:00');
  draw();panel.showModal();place();
  (grid.querySelector('[aria-pressed=true]:enabled')||grid.querySelector(':enabled')||next).focus({preventScroll:true});
 };
 prev.onclick=()=>{month.setMonth(month.getMonth()-1);draw()};
 next.onclick=()=>{month.setMonth(month.getMonth()+1);draw()};
 today.onclick=()=>choose(iso(new Date()));
 tomorrow.onclick=()=>{const d=new Date();d.setDate(d.getDate()+1);choose(iso(d))};
 cancel.onclick=()=>panel.close();
 panel.onclick=e=>{
  if(e.target!==panel)return;
  const r=panel.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close();
 };
 panel.onkeydown=e=>e.stopPropagation();
 window.addEventListener('resize',()=>{if(panel.open)place()});
}
setupMatchCalendar();
$('#dt').min=iso(new Date());$('#dt').onchange=e=>{if(e.target.value&&e.target.validity.valid&&S.st)pickStadium(S.st,e.target.value);else e.target.value=S.date};
$('#pick').onclick=()=>{
 mod('Choose a stadium','<input id="q" placeholder="Search stadium, city or country" aria-label="Search"><div class="two"><select id="sp" aria-label="Sport"><option value="">All sports</option><option value="cricket">Cricket</option><option value="football">Football</option></select><select id="rg" aria-label="Region"><option value="">Worldwide</option><option value="in">India</option><option value="w">Outside India</option></select></div><select id="venueCategory" aria-label="Category"><option value="">All categories</option></select><div id="ls"></div>','stadiums');
 const pairs=JSON.parse(localStorage.ssCategories||'[]'),cat=s=>pairs.find(r=>r[0].toLowerCase()===s.name.toLowerCase())?.[1]||s.sport;
 const category=$('#venueCategory');for(const c of new Set(S.list.map(cat)))category.add(new Option(c,c));category.hidden=!pairs.length;
 const draw=()=>{const q=$('#q').value.toLowerCase().trim(),sp=$('#sp').value,rg=$('#rg').value;
 $('#ls').innerHTML=S.list.filter(s=>(!category.value||cat(s)===category.value)&&(!sp||s.sport===sp)&&(!rg||(rg==='in')===(s.country==='India'))&&[s.name,s.city,s.country].join(' ').toLowerCase().includes(q)).map(s=>'<button class="row" data-st="'+s.id+'"><img width="88" height="58" loading="lazy" alt="" src="/venues/'+s.id+'.webp"><span>'+esc(s.name)+'<small>'+esc(s.city)+' · '+esc(s.country)+'</small></span><small class="sport">'+s.sport+'</small>'+icon(S.st?.id===s.id?'check':'right')+'</button>').join('')||'<p>No stadiums match this search.</p>'};
 ['#q','#sp','#rg','#venueCategory'].forEach(i=>$(i).oninput=draw);draw();
 $('#ls').onclick=e=>{const b=e.target.closest('[data-st]');if(b){dismiss();pickStadium(S.list.find(s=>s.id===b.dataset.st))}}
};
$('#saveView').onclick=export4K;
cv.addEventListener('dblclick',()=>{if(S.mode==='seat'&&!mediaView&&preview&&!tw)focusSeat(S.sec,preview.r,preview.c,.3)});
function wideView(on){
 document.body.classList.toggle('panorama',on);$('#wide').innerHTML=icon(on?'shrink':'expand');$('#wide').setAttribute('aria-label',on?'Show seat map':'Expand seat view');if(on)$('#wide').innerHTML=icon('list')+'Seat map';
 resize()
}
$('#wide').onclick=()=>{
 const openMap=document.body.classList.contains('panorama');
 wideView(!openMap);
 if(openMap){drawSeats();seatPanel.querySelector('.current')?.scrollIntoView({block:'nearest'})}
};
$('#exitView').onclick=backAll;
$('#list').onclick=()=>showSections(-1);
document.querySelectorAll('[data-tier]').forEach(b=>b.onclick=()=>showSections(+b.dataset.tier));
function standDiagram(filter){
 const rings=[29,46.5,37.75];
 return '<div class="standDiagram" role="group" aria-label="Section map"><strong>FIELD</strong>'+S.ev.sections.filter(s=>filter<0||s.t===filter).map(s=>{
  const angle=(s.p+.5)*Math.PI/10-1.02+Math.PI/2,r=filter<0?rings[s.t]:39;
  return '<button type="button" data-i="'+s.i+'" data-tier="'+s.t+'" title="'+esc(s.name)+' · '+money(s.price)+'" aria-label="'+['Lower ','Upper ','VIP '][s.t]+s.no+'" style="left:'+(50+r*Math.cos(angle))+'%;top:'+(50+r*Math.sin(angle))+'%">'+s.no+'</button>'
 }).join('')+'</div>'
}
function showSections(filter){
 if(!S.ev)return;
 mod('Choose a stand','<p style="font-size:13px;line-height:1.8"><b style="color:#62f3cd">101–120 · Lower</b> — close to the field<br><b style="color:#94bdff">201–220 · Upper</b> — wider stadium view<br><b style="color:#ffda73">301–320 · VIP</b> — premium suites</p><p class="muted">'+esc(S.st.name)+' · '+shortDate(S.date)+'</p><div class="tabs">'+['All','Upper','Lower','VIP'].map((t,i)=>'<button data-filter="'+[-1,1,0,2][i]+'" aria-pressed="'+(filter===[-1,1,0,2][i])+'">'+t+'</button>').join('')+'</div>'+standDiagram(filter)+'<div id="stands">'+S.ev.sections.filter(s=>filter<0||s.t===filter).sort((x,y)=>x.price-y.price||x.no-y.no).map(s=>'<button class="row '+(s.t===2?'gold':'')+'" data-i="'+s.i+'"><strong>'+s.no+'</strong><span>'+esc(s.name)+'<small>'+dimOf(s.i)[0]+' rows</small></span><b>'+money(s.price)+'<small>onwards</small></b>'+icon('right')+'</button>').join('')+'</div>','sections');
 mc.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-filter'))return showSections(+b.dataset.filter);if(b.hasAttribute('data-i')){dismiss();selectSec(+b.dataset.i)}}
}
async function selectSec(i,target){
 if(!S.ev||S.mode!=='orbit'||!$('#loading').hidden)return;
 const token=++seatRequest;
 const [rows,cols]=dimOf(i),r=target?.r??rows>>1,c=target?.c??cols>>1;
 const stand=S.ev.sections[i];
 hov=null;S.sec=i;S.mode='seat';S.sel.clear();S.taken=new Set();
 previewOnly=false;exterior=false;
 const request=room?eventView().then(o=>({taken:[...o.held,...o.sold,...o.blocked].filter(x=>x.startsWith(i+'-')).map(x=>x.split('-').slice(1).join('-'))})):api('/event/'+S.st.id+'/'+S.date+'/'+i);
 document.body.classList.add('inside','panorama','approaching','checking');
 $('#sectionNumber').textContent=stand.no;
 $('#standName').textContent=stand.name;
 $('#rowNumber').textContent='Checking availability…';
 $('#seatGate').textContent='';
 $('#previewPrice').textContent='';
 $('#seatFare').hidden=true;
 $('#renderNote').textContent=(i>=40?'Inside the VIP box':'3D preview')+' · Drag to look around';
 $('#wide').innerHTML=icon('list')+'Seat map';
 $('#wide').setAttribute('aria-label','Show seat map');
 seatPanel.hidden=false;
 paint();updateAppearance();resize();
 flyToStand(i,r,c);
 // Fill the prepared chair buffers before the first flight frame.
 detailRows();
 for(const [j,m] of far.entries())m.visible=meshes[j].visible;
 previousView='';
 try{
  const data=await request;
  if(token!==seatRequest)return;
  S.taken=new Set(data.taken);
  let row=r,col=c,best=Infinity;
  for(let a=0;a<rows;a++)for(let b=0;b<cols;b++){
   const score=(a-r)**2*4+(b-c)**2;
   if(!(room&&target&&show.mine.some(x=>x.seat===[i,r,c].join('-')&&!x.cancelled))&&score<best&&!S.taken.has(a+'-'+b)){best=score;row=a;col=b}
  }
  if(row!==r||col!==c){
   if(tw?.route){
    preview={i,r:row,c:col};
    tw.target.copy(seatPos(i,row,col));
    $('#viewLabel').textContent='Sec '+stand.no+'  ·  Row '+(row+1)+'  ·  Seat '+(col+1)
   }else focusSeat(i,row,col,reduceMotion()?.01:.34)
  }
  quickSeat();
  document.body.classList.remove('checking')
 }catch(e){if(token===seatRequest){backAll();toast(e.message)}}
}

function backAll(){
 if(inPicker){tellEvent('back');return}
 if(!modal.hidden)return;
 seatRequest++;document.body.classList.remove('approaching','checking');
 if(locator){locator.destroy();locator=null}
 mediaView=false;document.body.classList.remove('media');preview=null;hov=null;S.sec=null;S.mode='orbit';S.sel.clear();seatPanel.hidden=true;seatPanel.replaceChildren();
 setChairs(false);updateAppearance();paint();resetOrbit(false)
}
const selected=()=>[...S.sel].map(id=>{const [r,c]=id.split('-').map(Number);return {id,r,c,label:'R'+(r+1)+' · S'+(c+1),price:priceOf(S.ev.sections[S.sec],r)}});
const total=()=>selected().reduce((n,x)=>n+x.price,0);

function canExplore(){
 return S.mode==='seat'&&preview&&!mediaView&&modal.hidden&&document.body.classList.contains('panorama')&&!document.body.matches('.checking,.approaching')
}
const savedViews=[];
function updatePin(){
 const button=$('#compare');
 button.textContent=savedViews.length?'Compare · '+savedViews.length:'Pin view';
 button.title='Compare up to four seat views';
 button.setAttribute('aria-label',button.title);
 button.classList.toggle('pinned',!!savedViews.length)
}
$('#compare').onclick=()=>{
 if(!canExplore()||tw)return;
 const key=[S.st.id,S.date,preview.i,preview.r,preview.c].join('/');
 if(!savedViews.some(x=>x.key===key)&&savedViews.length<4){
  const canvas=document.createElement('canvas');canvas.width=520;canvas.height=320;
  R.render(sc,cam);canvas.getContext('2d').drawImage(cv,0,0,520,320);
  const s=S.ev.sections[preview.i];
  savedViews.push({...preview,key,image:canvas.toDataURL('image/jpeg',.86),price:priceOf(s,preview.r),no:s.no})
 }
 updatePin();showViews()
};
function showViews(){
 mod('Compare seats','<p>Pin another seat from the same stadium to compare views.</p><div class="viewGrid">'+savedViews.map((x,i)=>'<div><img src="'+x.image+'" alt="Section '+x.no+'"><strong>'+x.no+' · R'+(x.r+1)+' · S'+(x.c+1)+'</strong><p>'+money(x.price)+'</p><button data-open="'+i+'">View</button> <button data-drop="'+i+'">Remove</button></div>').join('')+'</div>');
 mc.onclick=ev=>{
  const b=ev.target.closest('button');if(!b)return;
  if('drop' in b.dataset){savedViews.splice(+b.dataset.drop,1);updatePin();return savedViews.length?showViews():dismiss()}
  const x=savedViews[+b.dataset.open];if(!x)return;
  if(x.i!==S.sec&&S.sel.size)return toast('Clear your seat selection before switching sections.');
  dismiss();
  if(x.i===S.sec){focusSeat(x.i,x.r,x.c,.4);quickSeat()}
  else{backAll();selectSec(x.i,x)}
 }
}
document.addEventListener('keydown',e=>{
 if(e.altKey||e.metaKey||e.ctrlKey||!canExplore())return;
 const cols=dimOf(S.sec)[1];
 const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:cols,ArrowDown:-cols}[e.key];
 if(delta){e.preventDefault();stepSeat(delta)}
});
function previewChair(e){
 if(!canExplore()||tw)return;
 const rect=cv.getBoundingClientRect();
 M.set((e.clientX-rect.left)*2/rect.width-1,1-(e.clientY-rect.top)*2/rect.height);
 RC.setFromCamera(M,cam);
 if(S.sec>=40){
  const sofa=G.userData.suite?.userData.sofas;
  if(!sofa)return;
  const hit=RC.intersectObject(sofa,false)[0];
  if(!hit)return;
  // Each seat has three leather instances (base cushion, back and arm).
  const seat=Math.floor(hit.instanceId/3),row=Math.floor(seat/8),col=seat%8;
  if(row!==preview.r||col!==preview.c){focusSeat(S.sec,row,col,.44);quickSeat()}
  return
 }
 if(!nearGroup?.userData.backs)return;
 const {backs,cushions,places}=nearGroup.userData;
 const hit=RC.intersectObjects([backs,cushions],false)[0];
 if(!hit)return;
 const [row,col]=places[hit.instanceId];
 if(row===preview.r&&col===preview.c)return;
 focusSeat(S.sec,row,col,.44);quickSeat()
}

function quickSeat(){
 updatePin();
 const s=S.ev.sections[S.sec],{r,c}=preview,id=r+'-'+c;
 const sold=S.taken.has(id),button=$('#quickSelect');
 $('#sectionNumber').textContent=s.no;
 $('#standName').textContent=s.name;
 $('#seatGate').textContent='Gate '+(1+Math.floor(s.p/5));
 $('#rowNumber').textContent='Row '+(r+1)+' · Seat '+(c+1);
 $('#seatFare').hidden=false;
 $('#seatFare small').textContent=sold?'Status':'Price';
 $('#previewPrice').textContent=sold?'Sold':money(priceOf(s,r));
 $('#seatFare').classList.toggle('unavailable',sold);
 button.textContent=S.taken.size===dimOf(S.sec)[0]*dimOf(S.sec)[1]?'Sold out · Map':sold?'Other seats':S.sel.has(id)?'Review seats':S.sel.size>=8?'Seat map':'Select seat';
 const [rows,cols]=dimOf(S.sec);
 $('#prevSeat').disabled=!r&&!c;
 $('#nextSeat').disabled=r===rows-1&&c===cols-1
}
function stepSeat(delta){
 const [rows,cols]=dimOf(S.sec),n=preview.r*cols+preview.c+delta;
 if(n<0||n>=rows*cols)return;
 focusSeat(S.sec,Math.floor(n/cols),n%cols,reduceMotion()?.01:.34);quickSeat();
 if(!reduceMotion())$('#rowNumber').animate([{opacity:.45,transform:'translateX('+(delta*7)+'px)'},{opacity:1,transform:'translateX(0)'}],{duration:240})
}
$('#prevSeat').onclick=()=>stepSeat(-1);
$('#nextSeat').onclick=()=>stepSeat(1);
$('#quickSelect').onclick=()=>{
 const id=preview.r+'-'+preview.c;
 if(!S.taken.has(id)&&S.sel.size<8){S.sel.add(id);previewOnly=false}
 wideView(false);drawSeats();
 seatPanel.querySelector('.current')?.scrollIntoView({block:'nearest'})
};
// Compare the two aisle ends along the curved seating row.
function nearestExit(s,r,c){
 if(s.t===2)return 1+Math.floor(s.p/5);
 const [a,b]=rng(s.p),[d,h,w,rise]=steps[s.t],q=(r+.5)/10;
 const at=t=>P(t,d+w*q,h+rise*q);
 const start=a+(b-a)*(c+.5)/14;
 function distance(end){
  let last=at(start),sum=0;
  for(let j=1;j<=12;j++){
   const next=at(start+(end-start)*j/12);
   sum+=last.distanceTo(next);last=next
  }
  return sum
 }
 const portal=distance(a-.008)<distance(b+.008)?(s.p+19)%20:s.p;
 return 1+Math.floor(portal/5)
}
let fixtureList,fixtureStamp=0;
window.addEventListener('storage',ev=>{
 if(!ev.key||ev.key==='t'||ev.key==='ssDevice')location.reload()
});
window.addEventListener('pageshow',ev=>{if(ev.persisted)location.reload()});
function fixtureTime(match){
 const [h,m]=match.time.split(':');
 return shortDate(match.date)+' · '+(+h%12||12)+':'+m+' '+(+h>=12?'PM':'AM')+' IST'
}
function seatFixture(){
 const head=seatPanel.querySelector('.seatHead');
 if(!head)return;
 const box=document.createElement('div');box.className='seatFixture';
 const menu=document.createElement('select'),detail=document.createElement('small');
 menu.setAttribute('aria-label','Choose a match');
 const action=seatPanel.querySelector('#buy');
 if(!room&&action){
  action.disabled=true;
  action.textContent='Choose a match';
 }
 menu.add(new Option(room?show.title:'Choose a match',room||''));
 detail.textContent=room?fixtureTime(show):'Stadium preview · '+shortDate(S.date);
 box.append(menu,detail);head.querySelector('small').textContent=S.st.name;head.querySelector('.tabs').before(box);
 if(!fixtureList||Date.now()-fixtureStamp>30000){
  fixtureStamp=Date.now();fixtureList=api('/events').catch(()=>{fixtureStamp=0;return null})
 }
 fixtureList.then(list=>{
  if(!box.isConnected)return;
  if(!list){if(!room)menu.options[0].text='Fixtures unavailable';return}
  for(const local of [true,false]){
   const group=document.createElement('optgroup');group.label=local?'At this stadium':'Other stadiums';
   for(const item of list){
    if(item.id===room||(item.stadium===S.st.id)!==local)continue;
    const option=new Option(item.title+' · '+fixtureTime(item)+(local?'':' · '+item.city)+(item.available?'':' · Sold out'),item.id);
    group.append(option)
   }
   if(group.children.length)menu.append(group)
  }
  if(!room&&action){
   if(list.some(item=>item.stadium===S.st.id)){
    detail.textContent='Select a match to see availability and book';
    action.disabled=false;
   }else{
    menu.options[0].text='No upcoming matches here';
    detail.textContent='Stadium only · '+shortDate(S.date)+' · No match ticket';
    action.textContent='Reserve stadium seats';
    action.dataset.mode='standalone';
    action.disabled=!S.sel.size
   }
  }
  menu.onchange=()=>{
   const next=list.find(item=>item.id===menu.value);
   if(!next||next.id===room)return;
   if(S.sel.size&&!confirm('Switch matches? You will need to select seats again.')){menu.value=room||'';return}
   const dest=new URL('/',location.origin);dest.searchParams.set('room',next.id);
   dest.searchParams.set('seat',[S.sec,preview.r,preview.c].join('-'));dest.searchParams.set('map','1');
   if(inPicker)window.top.location.assign(dest.href);else location.assign(dest.href)
  }
 })
}
function drawSeats(initial=false){
 quickSeat();
 const s=S.ev.sections[S.sec],[rows,cols]=dimOf(s.i),vip=s.t===2;
 const soldOut=S.taken.size===rows*cols;
 if(soldOut)previewOnly=true;
 const prevScroll=$('#seatScroll')?.scrollTop||0;
 seatPanel.className=vip?'premium':'';
 let html='<div class="seatHead"><div class="sport">'+(vip?icon('crown'):'')+esc(s.name)+' · '+s.no+'</div><h2>Choose your seats</h2><small>'+esc(S.st.name)+' · '+shortDate(S.date)+'</small><div class="tabs"><button id="choose" aria-pressed="'+!previewOnly+'">'+icon('ticket')+'Choose tickets</button><button id="inspect" aria-pressed="'+previewOnly+'">'+icon('eye')+'Preview only</button></div></div>';
 html+='<div id="seatScroll"><div class="key"><span>Available</span><span>Selected</span><span>Sold</span></div><div class="grid" style="--n:'+cols+'">';
 for(let r=rows-1;r>=0;r--){
 html+='<small>R'+(r+1)+'</small>';
 for(let c=0;c<cols;c++){
 const id=r+'-'+c,taken=S.taken.has(id),isCurrent=preview?.r===r&&preview.c===c;
 const label='Row '+(r+1)+', seat '+(c+1)+' · '+(taken?'Sold':money(priceOf(s,r)));
 html+='<button data-id="'+id+'" class="'+(taken?'sold':S.sel.has(id)?'chosen':'')+(isCurrent?' current':'')+'" aria-label="'+label+'" aria-pressed="'+S.sel.has(id)+'" title="'+label+'" '+(taken&&!previewOnly?'disabled':'')+'>'+(c+1)+'</button>'
 }
 html+='<small class="price">'+money(priceOf(s,r))+'</small>'
 }
 html+='</div><div class="pitch">'+(S.st.sport==='cricket'?'Cricket pitch':'Football pitch')+'</div><p class="help">'+(previewOnly?'Look around any seat without changing your tickets.':vip?'Premium seats in the gold middle tier.':'Front rows cost more. Choose up to 8 seats.')+'</p></div>';
 html+='<div class="buyBar">'+(S.sel.size?'<div class="chips">'+selected().map(x=>'<button data-remove="'+x.id+'" aria-label="Remove '+x.label+'">'+x.label+' &middot; Nearest exit '+nearestExit(s,x.r,x.c)+icon('close')+'</button>').join('')+'</div>':'')+'<div class="buyLine"><span><small>'+S.sel.size+' seat'+(S.sel.size===1?'':'s')+'</small><strong>'+money(total())+'</strong></span><button class="cta" id="buy" '+(!S.sel.size?'disabled':'')+'>Continue '+icon('right')+'</button></div></div>';
 seatPanel.innerHTML=html;seatFixture();$('#seatScroll').scrollTop=initial?0:prevScroll;
 showLocator(s);
 if(soldOut){
  $('.seatHead h2').textContent='Preview seats';
  $('#choose').disabled=true;
  $('#choose').textContent='Section sold out';
  $('.buyBar').innerHTML='<div class="buyLine"><span><small>Section '+s.no+'</small><strong>Sold out</strong></span><button class="cta" id="otherStand">Other stands '+icon('right')+'</button></div>';
 }
}
seatPanel.onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.id==='otherStand'){
  const s=S.ev.sections[S.sec];
  backAll();showSections(s.t);
  const current=$('#stands [data-i="'+s.i+'"]');
  if(current){current.disabled=true;current.querySelector('b').textContent='Sold out'}
  return
 }
 if(b.id==='buy'){
  if(!room&&b.dataset.mode!=='standalone'){
   const menu=seatPanel.querySelector('.seatFixture select');
   menu?.focus();try{menu?.showPicker?.()}catch{}
   return
  }
  if(S.sel.size)checkout();return
 }
 if(b.id==='inspect'||b.id==='choose'){previewOnly=b.id==='inspect';drawSeats();return}
 if(b.dataset.remove){S.sel.delete(b.dataset.remove);drawSeats();return}
 const id=b.dataset.id;if(!id)return;
 if(!previewOnly){if(S.taken.has(id))return;if(S.sel.has(id))S.sel.delete(id);else{if(S.sel.size>=8)return toast('Choose up to 8 seats.');S.sel.add(id)}}
 const [r,c]=id.split('-').map(Number);focusSeat(S.sec,r,c,reduceMotion()?.01:.48);drawSeats();
 if(e.detail===0)seatPanel.querySelector('[data-id="'+id+'"]')?.focus()
};

function acct(){
 const user=S.user;
 $('#acct').innerHTML=user?'<button id="mt">'+icon('ticket')+'My tickets</button><button id="profile" aria-label="Account menu" aria-expanded="false">'+esc(user.name.trim()[0]?.toUpperCase()||'A')+'</button><div id="profileMenu" hidden><strong>'+esc(user.name)+'</strong><button id="lo">Log out</button></div>':'<button id="li">Log in</button><button class="cta" id="su">Sign up</button>';
 if(user){
  const menu=$('#profileMenu');
 const item=(id,symbol,label)=>'<button id="'+id+'">'+icon(symbol)+label+'</button>';
 menu.innerHTML='<strong>'+esc(user.name)+'</strong><small>'+esc(user.email||user.phone||'')+'</small>'+
 item('myProfile','people','My profile')+item('allTickets','ticket','My tickets')+
 item('myEvents','calendar','My events & saved tickets')+
 (room?'':item('findVenue','search','Find a stadium'))+
 item('standGuide','list','Stand guide & prices')+item('vipMenu','crown','VIP suites')+
 item('toggleMode','sun','Switch day / night')+item('lo','right','Log out');
 $('#myProfile').onclick=()=>mod('My profile','<div class="pass"><h3>'+esc(user.name)+'</h3><p>'+esc(user.email||'No email linked')+'</p><p>'+esc(user.phone||'No mobile number linked')+'</p></div>');
 $('#allTickets').onclick=tickets;
 $('#myEvents').onclick=()=>location.href='/events';
 if(!room)$('#findVenue').onclick=()=>$('#pick').click();
 $('#standGuide').onclick=()=>showSections(-1);
 $('#vipMenu').onclick=()=>showSections(2);
 $('#toggleMode').onclick=()=>setLight(!night);
 menu.onkeydown=ev=>{if(ev.key==='Escape'){$('#profile').click();$('#profile').focus()}};

 $('#mt').onclick=tickets;$('#profile').onclick=()=>{const m=$('#profileMenu');m.hidden=!m.hidden;$('#profile').setAttribute('aria-expanded',String(!m.hidden))};
 $('#lo').onclick=()=>{T=null;S.user=null;try{localStorage.removeItem('t')}catch{}acct();toast('Logged out')}
  }else{
 if(localStorage.rooms){
  const mt=document.createElement('button');mt.id='mt';mt.className='guestWallet';mt.setAttribute('aria-label','My tickets');mt.title='My tickets';mt.innerHTML=icon('ticket')+'<span>My tickets</span>';mt.onclick=tickets;$('#acct').prepend(mt)
 }
 $('#li').onclick=()=>authForm('login');$('#su').onclick=()=>authForm('signup')}
}
document.addEventListener('click',e=>{if($('#profileMenu')&&!e.target.closest('#profile')){$('#profileMenu').hidden=true;$('#profile').setAttribute('aria-expanded','false')}});
async function me(){const ref=new URLSearchParams(location.search).get('booking');if(T)try{S.user=(await api('/me')).user}catch(err){if(/log in first/i.test(err.message)){localStorage.removeItem('t');T=null}else toast('Could not verify your session. Reload to retry.')}acct();if(ref&&/^BK[A-Z0-9]+$/.test(ref)){const open=async()=>{try{const b=(await api('/bookings')).find(b=>b.id===ref);if(b)ticket(b);else toast('No active reservation on this account.')}catch(err){toast(err.message)}};if(S.user)open();else authForm('login',open)}}
let identityScript,googleConfig;
async function googleButton(token,done){
 const active=()=>token===authRequest&&!!$('#authForm');
 try{
  const {clientId}=await (googleConfig??=api('/google').catch(e=>{googleConfig=null;throw e}));
  if(!clientId||!active())return;
  if(!identityScript)identityScript=new Promise((resolve,reject)=>{
   const script=document.createElement('script');
   script.src='https://accounts.google.com/gsi/client';script.async=true;
   script.onload=resolve;script.onerror=()=>{identityScript=null;reject(Error())};
   document.head.append(script)
  });
  await identityScript;if(!active())return;
  const host=document.createElement('div');host.style.cssText='display:grid;justify-content:center;margin:14px auto 0';
  $('#authForm').after(host);
  const finish=async(credential,password,newPassword)=>{
   if(!active())return;
   try{
    const j=await api('/google',{method:'POST',body:{credential,password,newPassword}});
    if(!active())return;
    if(j.link){
     host.remove();$('.authLinks').hidden=true;
     $('#dialogTitle').textContent='Link your Google account';
     $('#authForm').previousElementSibling.textContent='Enter your Seatzo password once to link '+j.email+' and keep your tickets.';
     $('#authForm').innerHTML='<label>Seatzo password<input type="password" id="linkPassword" autocomplete="current-password" required></label><p id="er" role="alert"></p><button class="cta">Link and sign in</button>';
     $('#authForm').onsubmit=e=>{e.preventDefault();finish(credential,$('#linkPassword').value)};
     const form=$('#authForm');
     const reset=document.createElement('button');reset.type='button';reset.textContent='Forgot Seatzo password?';reset.style.cssText='color:#ffda86;background:transparent;width:100%;padding:13px';
     if(j.canReset)form.append(reset);
     reset.onclick=()=>{
      $('#dialogTitle').textContent='Recover your Seatzo account';
      form.previousElementSibling.textContent='Google verified '+j.email+'. Choose a new Seatzo password. This links Google, keeps your tickets and signs out other sessions. Never enter your Google password.';
      form.innerHTML='<label>New Seatzo password<input id="newPass" type="password" autocomplete="new-password" required minlength="10" placeholder="At least 10 characters"></label><label>Confirm new password<input id="confirmPass" type="password" required autocomplete="new-password"></label><p id="er" role="alert"></p><button class="cta">Reset and link Google</button>';
      form.onsubmit=evt=>{evt.preventDefault();const pwd=$('#newPass').value;if(pwd!==$('#confirmPass').value){$('#er').textContent='Passwords do not match.';return}finish(credential,undefined,pwd)};
      passwordSwitch($('#newPass'));passwordSwitch($('#confirmPass'));$('#newPass').focus()
     };
     passwordSwitch($('#linkPassword'));$('#linkPassword').focus();return
    }
    T=j.token;try{localStorage.setItem('t',T)}catch{}S.user=j.user;acct();dismiss();if(done)done()
   }catch(e){if(active())$('#er').textContent=e.message}
  };
  google.accounts.id.initialize({client_id:clientId,callback:r=>finish(r.credential),auto_select:false});
  google.accounts.id.renderButton(host,{theme:'outline',size:'large',text:'continue_with',width:Math.min(364,$('#authForm').clientWidth)})
 }catch{if(active())$('#er').textContent='Google sign-in could not load. Use email instead.'}
}

function passwordSwitch(input){
 const wrap=document.createElement('span'),toggle=document.createElement('button');
 wrap.className='pw';input.replaceWith(wrap);wrap.append(input,toggle);
 toggle.type='button';toggle.className='togglePassword';toggle.textContent='Show';
 toggle.setAttribute('aria-controls',input.id);toggle.setAttribute('aria-pressed','false');
 toggle.onclick=()=>{
  const reveal=input.type==='password';input.type=reveal?'text':'password';
  toggle.textContent=reveal?'Hide':'Show';toggle.setAttribute('aria-pressed',String(reveal))
 }
}
let authRequest=0;
function authForm(mode,done,mobile=false,phone='',hint=''){
 const login=mode==='login',token=++authRequest;
 const link=(id,text)=>'<a id="'+id+'" href="#'+id+'">'+text+'</a>';
 const name='<label>Full name<input id="an" autocomplete="name" placeholder="Your name" minlength="2" maxlength="60" required></label>';
 const mobileFields=phone?'<label>Verification code<input id="ot" inputmode="numeric" maxlength="6" pattern="[0-9]{6}" autocomplete="one-time-code" required></label>'+(login?name.replace('Full name','Name for a new number').replace(' required',''):name)+'<small>'+esc(hint)+'</small>':'<label>Mobile number<input id="ph" placeholder="+91 98765 43210" autocomplete="tel" type="tel" required></label>';
 const emailFields=(login?'':name)+'<label>Email address<input id="ae" type="email" autocomplete="email" placeholder="you@example.com" required></label><label>Password<span class="pw"><input id="ap" type="password" minlength="8" autocomplete="'+(login?'current-password':'new-password')+'" placeholder="'+(login?'Enter password':'At least 8 characters')+'" required><button type="button" id="reveal" aria-label="Show password">'+icon('eye')+'</button></span></label>';
 mod(mobile?(phone?'Enter your code':'Use mobile number'):login?'Welcome back':'Create your account',
 '<p class="muted">'+(mobile?(phone?'Check messages for '+esc(phone):'We’ll send a verification code by SMS, if available.'):login?'Log in to manage your tickets.':'Choose seats and keep your tickets together.')+'</p><form id="authForm">'+(mobile?mobileFields:emailFields)+'<p id="er" role="alert"></p><button class="cta" id="go">'+(mobile?(phone?'Verify code':'Send code'):login?'Log in':'Sign up')+icon('right')+'</button></form><div class="authLinks">'+(login&&!mobile?'<div>New here? '+link('sw','Sign up')+'</div>':'')+(mobile?(phone?link('rs','Resend code'):'')+link('emailLink','Use email instead'):link('so',icon('phone')+'Use mobile number'))+'</div>','auth');
 const hero=document.createElement('div');hero.className='story';
 hero.innerHTML=$('.brand').outerHTML+'<div><span>SEATZO &nbsp;/&nbsp; 3D TICKETING</span><h3>See the view.<br>Pick your seat.</h3></div>';
 mc.prepend(hero);if(!mobile)googleButton(token,done);
 if(G&&innerWidth>900){try{R.render(sc,cam);hero.style.backgroundImage='linear-gradient(180deg,#040910b8,transparent 35%,#0309120a 50%,#030914f5),url('+cv.toDataURL('image/jpeg',.91)+')'}catch{}}
 const action=(id,fn)=>{const a=$(id);if(a)a.onclick=e=>{e.preventDefault();fn()}};
 action('#sw',()=>authForm('signup',done));action('#so',()=>authForm(mode,done,true));action('#emailLink',()=>authForm(mode,done));
 action('#reveal',()=>{const p=$('#ap');p.type=p.type==='text'?'password':'text';$('#reveal').setAttribute('aria-pressed',String(p.type==='text'));$('#reveal').setAttribute('aria-label',p.type==='text'?'Hide password':'Show password')});
 const send=async number=>{
 const j=await api('/otp/send',{method:'POST',body:{phone:number}});
 if(token===authRequest&&$('#authForm'))authForm(mode,done,true,j.phone,j.devOtp?'Test code '+j.devOtp+' · No SMS sent.':'This code expires in 5 minutes.')
 };
 action('#rs',()=>send(phone).catch(e=>{if($('#er'))$('#er').textContent=e.message}));
 $('#authForm').onsubmit=async e=>{
 e.preventDefault();const go=$('#go'),er=$('#er');go.disabled=true;er.textContent='';
 try{
 if(mobile&&!phone)return await send($('#ph').value);
 const name=$('#an')?.value.trim(),body=mobile?{phone,otp:$('#ot').value,name}:{name,email:$('#ae').value.trim(),password:$('#ap').value};
 const j=await api('/'+(mobile?'otp/verify':mode),{method:'POST',body});
 if(token!==authRequest||!go.isConnected)return;
 T=j.token;try{localStorage.setItem('t',T)}catch{}S.user=j.user;acct();dismiss();if(done)done()
 }catch(e){er.textContent=e.message}finally{go.disabled=false}
 }
}
const inPicker=!!room&&window.parent!==window&&new URLSearchParams(location.search).get('picker')==='1';
function tellEvent(type,seats){window.parent.postMessage({room,type,seats},location.origin)}
function checkout(){if(!room&&$('#buy')?.dataset.mode!=='standalone')return toast('Choose a match first.');if(inPicker){tellEvent('checkout',[...S.sel].map(k=>S.sec+'-'+k));return}if(room){location.href='/events?id='+encodeURIComponent(room)+'&seats='+[...S.sel].map(k=>S.sec+'-'+k).join(',');return}if(!S.user)authForm('login',pay);else pay()}
function pay(){
 const s=S.ev.sections[S.sec],ids=[...S.sel],sum=total();
 mod('Review tickets','<div class="pass"><div class="sport">'+esc(S.st.sport)+' · '+shortDate(S.date)+'</div><h3>'+esc(S.st.name)+'</h3><small>'+s.no+' · '+esc(s.name)+'</small><hr>'+selected().map(x=>'<div class="spread"><span>Row '+(x.r+1)+' · Seat '+(x.c+1)+'</span><b>'+money(x.price)+'</b></div>').join('')+'<hr><div class="spread"><b>Total</b><strong>'+money(sum)+'</strong></div></div><label>Payment preference<select id="pm"><option value="upi">UPI</option><option value="card">Credit / debit card</option><option value="netbanking">Net banking</option><option value="wallet">Wallet</option></select></label><p class="help">No payment will be collected. This reservation does not grant venue entry.</p><p id="er" role="alert"></p><button id="pay" class="cta">Confirm reservation · '+money(sum)+'</button>','reviewOrder');
 paymentButtons($("#pm"));const emailBox=document.createElement('div');$('#pay').before(emailBox);ticketDelivery.mount(emailBox);
 const practiceDone=practiceCheck(emailBox.parentElement);$('#pay').before(emailBox.parentElement.querySelector('.practiceCheck'));
 $('#pay').onclick=async()=>{
 if(!practiceDone())return;
 booking=true;$('#pay').disabled=true;
 try{
 const j=await api('/book',{method:'POST',body:{stadium:S.st.id,date:S.date,sec:S.sec,seats:ids,method:$('#pm').value,simulation:true,quotedTotal:sum,gmailCredential:ticketDelivery.credential()}});
 ids.forEach(id=>S.taken.add(id));S.sel.clear();drawSeats();ticket(j.booking,j.emailStatus)
 }catch(e){
 $('#er').textContent=e.message;$('#pay').disabled=false;
 if(/taken|pick others/i.test(e.message)){try{S.taken=new Set((await api('/event/'+S.st.id+'/'+S.date+'/'+S.sec)).taken);S.taken.forEach(id=>S.sel.delete(id));drawSeats();dismissAfter=true}catch{}}
 }finally{booking=false;if(dismissAfter){dismiss();toast('Some seats were taken. Review your selection.')}}
 };let dismissAfter=false
}
function gateLabels(g){
 if(!g)return '';
 return '<span class="ticketGates"><span>Entry gate '+Number(g.entryGate)+'</span><span>Nearest exit gate '+Number(g.exitGate)+'</span></span>'
}
function qrButton(j){
 return '<button type="button" class="seatQr" data-qr="'+j+'">Show QR</button>'
}
async function showSeatQr(b,j){
 const key=b.seats[j],[r,c]=key.split('-').map(Number);
 const dialog=document.createElement('dialog');
 dialog.className='qrPass';dialog.setAttribute('aria-label','Reservation QR');
 dialog.innerHTML='<strong>'+esc(b.stadiumName)+'</strong><p>'+shortDate(b.date)+' &middot; '+esc(b.secName)+'</p><b>Row '+(r+1)+' &middot; Seat '+(c+1)+'</b>'+gateLabels(b.gates?.[j])+'<div role="status">Loading QR...</div><small>Reservation reference only. Not valid for venue entry.</small><button class="cta">Close</button>';
 document.body.append(dialog);
 dialog.querySelector('button').onclick=()=>dialog.close();
 dialog.onclose=()=>dialog.remove();
 dialog.onkeydown=ev=>ev.stopPropagation();
 dialog.showModal();
 const slot=dialog.querySelector('[role=status]');
 try{
  const {image}=await api('/bookings/'+encodeURIComponent(b.id)+'/qr/'+encodeURIComponent(key));
  const img=new Image();img.alt='Reservation QR for row '+(r+1)+', seat '+(c+1);img.src=image;
  await img.decode();slot.replaceChildren(img)
 }catch{slot.textContent='QR unavailable. Close and try again.'}
}
function ticket(b,status){
 mod('Your reservation','<div class="pass"><div class="sport">'+shortDate(b.date)+'</div><h3>'+esc(b.stadiumName)+'</h3><small>'+esc(b.addr)+'</small><hr><h4>'+esc(b.secName)+'</h4>'+b.seats.map((x,j)=>{const[r,c]=x.split('-');return '<p>Row '+(+r+1)+' · Seat '+(+c+1)+gateLabels(b.gates?.[j])+qrButton(j)+'</p>'}).join('')+'<hr><div class="spread"><b>'+esc(b.id)+'</b><strong>'+money(b.total)+'</strong></div></div><p class="help">Saved to My tickets. No charge · Not valid for venue entry.</p><button id="ok" class="cta">Done</button>');
 mc.querySelectorAll('[data-qr]').forEach(btn=>btn.onclick=()=>showSeatQr(b,+btn.dataset.qr));
 const file=document.createElement('button');file.className='cta';file.textContent='Download PDF ticket';
 file.onclick=()=>ticketDelivery.download(b.id).catch(err=>toast(err.message));
 $('#ok').before(file);if(status){const note=document.createElement('p');note.textContent=ticketDelivery.message(status);file.before(note)}
 $('#ok').onclick=dismiss
}
async function eventRequest(action,params={}){
 const key=localStorage.ssDevice||=crypto.randomUUID().replaceAll('-','');
 const r=await fetch('/api/reservations',{method:'POST',headers:{'Content-Type':'application/json','x-event-key':key,...(T?{Authorization:'Bearer '+T}:{})},body:JSON.stringify({action,...params})});
 if(action==='pdf'&&r.ok)return r.blob();
 const result=await r.json();if(!r.ok)throw Error(result.error||'Ticket unavailable');return result
}
let walletVersion=0;
async function tickets(refresh=false){
 refresh=refresh===true;
 const version=++walletVersion;
 const previous=refresh?$('#walletList'):null;
 if(!previous){
 mod('My tickets','<div id="walletList" role="status">Loading tickets…</div>','wallet');
 }
 const list=$('#walletList');
 const [events,standard]=await Promise.allSettled([eventRequest('wallet'),S.user?api('/bookings'):Promise.resolve([])]);
 if(!list?.isConnected||version!==walletVersion)return;
 const signature=JSON.stringify([events,standard]);
 clearTimeout(list.updateTimer);
 list.updateTimer=setTimeout(()=>{
  if(list.isConnected&&!modal.hidden)tickets(true)
 },5000);
 if(refresh&&list.signature===signature)return;
 const scroll=modal.querySelector('.card').scrollTop;
 list.signature=signature;
 list.observer?.disconnect();
 for(const dialog of document.querySelectorAll('dialog.qrPass'))dialog.close();
 list.replaceChildren();
 const passes=[];
 for(const t of events.value||[]){
  passes.push({t,load:()=>eventRequest('qr',{id:t.event,order:t.order,ticket:t.id}),link:'/events?id='+encodeURIComponent(t.event)+'&tab=Inbox'})
 }
 for(const b of standard.value||[])b.seats.forEach((key,j)=>{
  const [r,c]=key.split('-').map(Number);
  passes.push({t:{...b.gates[j],id:b.id+'-'+key,title:b.stadiumName,venue:b.secName,date:b.date,no:b.secName.split(' ')[0],r,c,order:b.id,name:'Stadium reservation',reference:true},load:()=>api('/bookings/'+encodeURIComponent(b.id)+'/qr/'+key),booking:b})
 });
 if(!passes.length)list.textContent='No active tickets yet.';
 if(events.status==='rejected'||standard.status==='rejected')list.append(' Some tickets could not load. Reopen My tickets to retry.');
 const observer=list.observer=new IntersectionObserver(entries=>{
  for(const item of entries)if(item.isIntersecting){
   observer.unobserve(item.target);item.target.loadCode()
  }
 },{root:modal.querySelector('.card'),rootMargin:'240px'});
 for(const {t,load,link,booking} of passes){
  const controls='<div class="passActions">'+(t.entry||t.archived?'':'<button type="button" class="seatQr">Show QR</button>')+(t.archived?'<button class="receipt">Download receipt</button>':link?'<a href="'+link+'">Manage ticket →</a>':'<button class="bookingDetails">Details & PDF</button>')+'</div>';
  list.insertAdjacentHTML('beforeend',stadiumPass(t,controls));
  const card=list.lastElementChild,slot=card.querySelector('.inlineCode');
  if(t.archived)card.querySelector('.receipt').onclick=async()=>{
   try{
    const file=await eventRequest('pdf',{id:t.event,order:t.order});
    const a=document.createElement('a');a.download='Seatzo-'+t.order+'.pdf';
    a.href=URL.createObjectURL(file);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
   }catch(err){toast(err.message)}
  };
  if(booking)card.querySelector('.bookingDetails').onclick=()=>ticket(booking);
  if(!slot)continue;
  let pending;
  slot.loadCode=async()=>{
   try{
    const {image}=await (pending||=load());
    const img=new Image();img.src=image;img.alt='QR · Stand '+t.no+', row '+(t.r+1)+', seat '+(t.c+1);await img.decode();
    slot.replaceChildren(img);return image
   }catch{pending=null;slot.textContent='QR unavailable. Tap Show QR to retry.'}
  };
  observer.observe(slot);
  card.querySelector('.seatQr').onclick=async()=>{
   const src=await slot.loadCode();if(!src||!slot.isConnected)return;
   const dialog=document.createElement('dialog');dialog.className='qrPass';
   dialog.innerHTML='<strong>'+esc(t.title)+'</strong><p>Stand '+esc(t.no)+' · Row '+(t.r+1)+' · Seat '+(t.c+1)+'</p>'+gateLabels(t)+'<img alt="Ticket QR"><small>'+(t.reference?'Reservation reference only':'Seatzo check-in only')+' · No venue admission</small><button class="cta">Close</button>';
   dialog.querySelector('img').src=src;document.body.append(dialog);dialog.onkeydown=ev=>ev.stopPropagation();dialog.querySelector('button').onclick=()=>dialog.close();dialog.onclose=()=>dialog.remove();dialog.showModal()
  }
 }
 if(refresh)modal.querySelector('.card').scrollTop=scroll
}
(async()=>{
 acct();me();
 try{S.list=await api('/stadiums');const q=new URLSearchParams(location.search).get('s');if(room){
 await eventView();
 $('.chooser').style.display='none';
 const link=$('.eventLink');link.textContent='Back to event';link.href='/events?id='+encodeURIComponent(room);
 link.title='Return to event';link.setAttribute('aria-label','Seatzo · Return to event');
 await pickStadium(S.list.find(s=>s.id===show.stadium),show.date);eventLayers();if(show.time>='18:00'&&!night)setLight(true);
 if(inPicker){
   const i=Number(new URLSearchParams(location.search).get('stand'));
   $('#exitView').hidden=true;
   if(Number.isInteger(i)&&i>=0&&i<S.ev.sections.length){
    requestAnimationFrame(()=>requestAnimationFrame(()=>{tellEvent('ready');selectSec(i)}))
   }
  }
  const seat=new URLSearchParams(location.search).get('seat');if(!inPicker&&seat&&/^(?:[0-9]|[1-5][0-9])-\d-\d{1,2}$/.test(seat)){const [i,r,c]=seat.split('-').map(Number);if(r<dimOf(i)[0]&&c<dimOf(i)[1]){
   selectSec(i,{r,c}).then(()=>{
    if(new URLSearchParams(location.search).get('map')!=='1')return;
    function reveal(){if(S.mode!=='seat'||S.sec!==i)return;if(tw){requestAnimationFrame(reveal);return}wideView(false);drawSeats()}
    reveal()
   })
  }}
 }else await pickStadium(S.list.find(x=>x.id===q)||S.list[0]);frame()}
 catch(e){$('#loading').hidden=true;toast(e.message);console.error(e)}
})();

// Optional event overlays.
function eventLayers(){
 const tools=document.createElement('div');
 tools.id='eventLayers';
 tools.innerHTML='<button id="heat">Demand</button><button id="sunClock">Sun</button>';
 document.body.append(tools);
 let heat=false,mode=0;
 function tint(){
  const used=[...show.sold,...show.held,...show.blocked];
  for(const m of meshes){
   const i=m.userData.i,s=S.ev.sections[i],n=used.filter(k=>k.startsWith(i+'-')).length;
   m.userData.tint=heat?new THREE.Color().setHSL(.43*(1-Math.sqrt(n/(i>=40?24:140))),.95,.58):mode?(i<20&&Math.cos((s.p-5*mode)*Math.PI/10)>0?0xffad42:0x7dbeff):null
  }
  paint();previousView=''
 }
 $('#heat').onclick=async()=>{heat=!heat;mode=0;$('#heat').textContent=heat?'Demand ✓':'Demand';$('#sunClock').textContent='Sun';tint();if(heat){toast('Green = available • Red = full');try{await eventView();tint()}catch{}}};
 $('#sunClock').onclick=()=>{heat=false;$('#heat').textContent='Demand';mode=(mode+1)%4;$('#sunClock').textContent=['Sun','10 am','1 pm','4 pm'][mode];if(mode){if(night)setLight(false);toast('Illustrative • Gold = exposed • Blue = shade')}tint()};
 tint()
}
const atmosphere=document.createElement('button');
const sceneIcon=path=>'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>';
const moodIcons={
 day:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
 sunset:'M2 16h20M5 20h14M6 16a6 6 0 0 1 12 0M12 3v4M3 8l2 2m16-2-2 2',
 night:'M20.8 14.1A9 9 0 0 1 9.9 3.2a9 9 0 1 0 10.9 10.9ZM17 3v5m-2.5-2.5h5',
 adjust:'M3 6h4m4 0h10M3 12h10m4 0h4M3 18h4m4 0h10M11 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M11 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0'
};
atmosphere.id='atmosphere';atmosphere.title='Stadium lighting';atmosphere.setAttribute('aria-label','Stadium lighting');atmosphere.innerHTML=sceneIcon(moodIcons.adjust);
$('#rail').append(atmosphere);
atmosphere.onclick=()=>{
 mod('Stadium lighting','<div class="moods" role="group" aria-label="Lighting">'+['Day','Sunset','Night'].map(title=>'<button data-scene="'+title.toLowerCase()+'">'+sceneIcon(moodIcons[title.toLowerCase()])+title+'</button>').join('')+'</div><button class="cta" id="applyScene">Done</button>','atmo');
 const sync=()=>{
  const light=document.body.classList.contains('sunset')?'sunset':night?'night':'day';
  mc.querySelectorAll('[data-scene]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.scene===light));
 };
 sync();
 mc.onclick=ev=>{
  const b=ev.target.closest('button');if(!b)return;
  if(b.dataset.scene){setLight(b.dataset.scene==='night');document.body.classList.toggle('sunset',b.dataset.scene==='sunset')}
  else if(b.id==='applyScene')return dismiss();
  sync()
 }
};

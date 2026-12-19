'use strict';
const $=q=>document.querySelector(q),esc=s=>String(s??'').replace(/[<>&"']/g,x=>'&#'+x.charCodeAt(0)+';'),rs=n=>'₹'+n.toLocaleString('en-IN'),params=new URLSearchParams(location.search),id=params.get('id'),base=location.origin+'/events?id='+id;
const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');
const device=localStorage.ssDevice||=token(),frag=new URLSearchParams(location.hash.slice(1));
if(frag.has('gate'))sessionStorage['gate'+id]=frag.get('gate');
if(location.hash)history.replaceState(null,'',location.pathname+location.search);
const studio=/^\/admin\/?$/.test(location.pathname);
if(studio){
 document.title='Seatzo • Admin';
 const homeLink=$('header a[href="/events"]');homeLink.href='/admin';homeLink.textContent='Events';
 $('#language').hidden=true;
 const logout=document.createElement('button');logout.textContent='Sign out';logout.id='adminSignOut';$('header').append(logout);
 logout.onclick=async()=>{try{await ownerRequest('logout');location.replace('/admin')}catch(err){note(err.message)}};
 window.addEventListener('pageshow',event=>{if(event.persisted)location.reload()})
}
const sessionAtOpen=localStorage.t;
window.addEventListener('storage',ev=>{
 if(!ev.key||ev.key==='t'||ev.key==='ssDevice'){
  const next=new URL(location.href);next.searchParams.delete('seats');location.replace(next.href)
 }
});
window.addEventListener('pageshow',ev=>{if(!studio&&ev.persisted)location.reload()});
const gateMode=!studio&&params.has('gate'),key=gateMode?sessionStorage['gate'+id]:device;
let e,tab=gateMode?'Gate':params.get('tab')||(studio?'Dashboard':'Book'),clock=0,stream,toastTime,closing=false,order,refreshing=false;
const saved=()=>JSON.parse(localStorage.rooms||'{}'),remember=()=>{const a=saved();a[id]=e.title;localStorage.rooms=JSON.stringify(a)};
function note(s){const t=$('#toast');if($('dialog').open){let v=$('#sheet .alert');if(!v){v=document.createElement('div');v.className='alert';$('#sheet').prepend(v)}v.textContent=s;return}t.textContent=s;t.hidden=false;clearTimeout(toastTime);toastTime=setTimeout(()=>t.hidden=true,4200)}
async function api(action,data={}){
 if(!studio&&sessionAtOpen!==localStorage.t)throw Error('Account changed. Reload before continuing.');
 const r=await fetch(studio?'/api/admin':'/api/reservations',{method:'POST',headers:{'Content-Type':'application/json','x-event-key':key||'',...(studio?{'X-SS-Admin':'1'}:{}),...(sessionAtOpen&&!studio&&!gateMode?{Authorization:'Bearer '+sessionAtOpen}:{})},body:JSON.stringify({id,action,...data})});
 if(!studio&&r.status===401)throw Error('Session expired. Sign in again from the stadium page.');
 if(studio&&r.status===401){location.reload();throw Error('Sign in again')}
 if(r.ok&&action==='pdf')return r.blob();
 const d=await r.json();if(!r.ok)throw Error(d.error);return d
}
const btn=(a,label,v='',cls='')=>`<button type="button" data-a="${a}" data-v="${esc(v)}" class="${cls}">${label}</button>`;
const input=(n,l,v='',t='text',opts='required')=>`<label>${l}<input name="${n}" type="${t}" value="${esc(v)}" ${opts}></label>`;
const select=(n,l,a)=>`<label>${l}<select name="${n}">${a.map(([v,t])=>`<option value="${esc(v)}">${esc(t)}</option>`).join('')}</select></label>`;
const check=(n,l,on=false)=>`<label><input type="checkbox" name="${n}" ${on?'checked':''}>${l}</label>`;
const submit=s=>`<button class="primary">${s}</button>`;
const form=(a,h,t)=>`<form data-form="${a}">${h}<div class="row">${submit(t)}</div></form>`;
const gate=i=>1+Math.floor(i%20/5),cnt=i=>i>=40?24:140,stand=()=>select('i','Stand',e.stands.map(s=>[s.i,s.no+' · '+s.name]));
const label=k=>{const [i,r,c]=k.split('-').map(Number);return e.stands[i].no+' · Row '+(r+1)+' · Seat '+(c+1)};
const view=(seat='',text='Explore in 3D')=>`<a class="btn" href="/?room=${id}&seat=${seat}">${text} ↗</a>`;
const pop=h=>{$('#sheet').innerHTML=h;$('dialog').showModal();$('dialog').scrollTop=0};
$('#close').onclick=()=>$('dialog').close();
$('dialog').onclose=()=>{stream?.getTracks().forEach(t=>t.stop());stream=null};
function details(x={}){return input('title','Match or concert',x.title||'India vs Australia','text','required maxlength="55"')+`<div class="fields">${input('date','Date',x.date||new Date(Date.now()+86400000).toISOString().slice(0,10),'date')}${input('time','Time · IST',x.time||'19:30','time')}</div>`+check('age','Require age confirmation (18+)',x.age)}
const categories=()=>JSON.parse(localStorage.ssCategories||'[]');
function sheets(){
 const s=e.sheet;
 return `<div class="cols"><article><h2>Google Sheets</h2><p>This event only · one row per ticket. Bookings, check-ins, transfers and cancellations update automatically while the event is active.</p>${s?`<b>${s.synced?'Last successful export '+new Date(s.synced).toLocaleString():'Waiting for Google authorization'}</b>
 <div class="row"><a class="btn" href="${esc(s.url)}" target="_blank" rel="noreferrer">Open sheet ↗</a>${btn('refreshSheet','Refresh status')}</div>
 <ol><li>Copy your private script below.</li><li>Open <a target="_blank" rel="noreferrer" href="https://script.google.com/home/projects/create"><b>Google Apps Script ↗</b></a> using an account with sheet edit access.</li><li>Replace the blank project code, save and run <b>connectSeatzo</b>. Review and approve the requested access.</li><li>Refresh status here. Keep the script private.</li></ol>
 <div class="row">${btn('copyScript','Copy private script','','primary')}${btn('sheetOff','Disconnect')}</div>`:form('sheetLink',input('url','Private Google Sheets URL',localStorage.ssSheetUrl||'','url'),'Prepare connection')}
 <small>Sync runs about once a minute. Keep the sheet private. The generated tab is managed by Seatzo. Edits to its ticket rows will be replaced. Disconnecting stops access and keeps previous exports.</small></article>
 <article><h2>Stadium categories</h2><p>${esc(e.venue)} · ${esc(e.category)}</p>
 ${form('category',input('value','Category for this event',e.category,'text','maxlength=60'),'Save category')}
 <p>To import categories, add a tab named <b>Stadium Categories</b> with <b>Stadium</b> in A1 and <b>Category</b> in B1. Use exact stadium names. Matching rows override manual labels on sync.</p>
 ${(s?.pairs||[]).map(([k,v])=>`<small>${esc(k)} · ${esc(v)}</small>`).join('')}
 <hr><small>Use Dashboard to review and cancel tickets. Booking and entry decisions stay in Seatzo. No QR or gate keys are exported.</small></article></div>`
}
async function copyScript(){
 const sheet=e.sheet.url.split('/d/')[1].split('/')[0];
 const code=(await (await fetch('/seat-export.txt')).text()).replace('EVENT_PLACEHOLDER',id).replace('TOKEN_PLACEHOLDER',e.sheet.key).replace('SHEET_PLACEHOLDER',sheet).replace('ORIGIN_PLACEHOLDER',location.origin);
 try{await navigator.clipboard.writeText(code);note('Private script copied. Keep it confidential.')}
 catch{pop('<h2>Copy private script</h2><textarea readonly style="width:100%;height:300px"></textarea>');$('textarea').value=code;$('textarea').select()}
}


document.body.classList.add(studio?'operations':'fans');
const workspaceIcons={
 eventLibrary:'M3 5h18v16H3z M7 3v4m10-4v4M3 10h18M7 14h3m4 0h3M7 17h3',
 createBox:'M12 4v16M4 12h16',
 orders:'M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4zM15 6v2m0 3v2m0 3v2',
 senderSettings:'M3 5h18v14H3zM3 6l9 7 9-7',
 Dashboard:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 Manage:'M3 7h5m4 0h9M3 17h9m4 0h5M8 4h4v6H8zM12 14h4v6h-4z',
 Sheets:'M4 3h16v18H4zM4 9h16M4 15h16M10 9v12',
 Gate:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6M3 12h18',
 Book:'M5 4h14v9H5zM3 11v7h18v-7M6 18v3m12-3v3',
 Inbox:'M3 13l3-9h12l3 9v7H3zM3 13h6l1 3h4l1-3h6'
};
function workspaceNav(selector){
 for(const button of document.querySelectorAll(selector)){
  const path=workspaceIcons[button.dataset.section||button.dataset.v];
  if(path)button.insertAdjacentHTML('afterbegin','<svg class="workspaceIcon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>')
 }
}
function countdown(){
 for(const el of document.querySelectorAll('[data-start]')){
 const mins=Math.ceil((Date.parse(el.dataset.start+'+05:30')-Date.now())/60000);
 el.textContent=mins>1440?Math.floor(mins/1440)+'d '+Math.floor(mins%1440/60)+'h to go':mins>0?Math.floor(mins/60)+'h '+mins%60+'m to go':'Starting now'
 }
}
setInterval(countdown,30000);
function matchBadge(x){
 const teams=x.title.split(/\s+v(?:s\.?)?\s+/i);
 return '<div class="matchMark">'+teams.slice(0,2).map(t=>'<b>'+esc(t.trim().slice(0,3).toUpperCase())+'</b>').join('<small>VS</small>')+'<time data-start="'+esc(x.date+'T'+x.time)+'"></time></div>'
}
function askSeats(){
 const f=$('[data-form=recommend]'),text=$('#ask').value.toLowerCase().replaceAll(',','');
 const words=['one','two','three','four','five','six','seven','eight'];
 const q=text.replace(/\b(one|two|three|four|five|six|seven|eight)\b/g,m=>words.indexOf(m)+1);
 const count=q.match(/\b(\d+)\s*(?:seats?|tickets?|people|together|adjacent|friends|vip)/)||q.match(/(?:for|group of)\s+(\d+)/);
 const price=q.match(/(?:under|below|max|budget|within|upto|up to|₹|rs\.?)\s*₹?\s*(\d+(?:\.\d+)?)(k)?/);
 if(!count&&!price&&!/vip|front|shade|family|cheap|view|accessible/.test(q))return note('Try “4 seats under ₹6000 near the front”');
 if(count)f.elements.count.value=count[1];
 if(price)f.elements.max.value=Math.floor(+price[1]*(price[2]?1000:1)*(/each|per seat/.test(q)?+f.elements.count.value:1));
 for(const [name,re] of Object.entries({vip:/vip|lounge/,family:/family/,food:/food/,access:/accessible|wheelchair|step.free/,shade:/shade|covered/}))f.elements[name].checked=re.test(q);
 f.elements.pref.value=/cheap|value|lowest/.test(q)?'Value':/front|closest/.test(q)?'Front':'View';
 f.requestSubmit()
}
function healthMap(){
 const counts=Array(60).fill(0),blocks=counts.slice(),holds=counts.slice();
 for(const [arr,source] of [[counts,e.sold],[blocks,e.blocked],[holds,e.held]])for(const k of source)arr[+k.split('-')[0]]++;
 return '<article class="capacity"><div class="row spread"><h2>Stand occupancy</h2><small>Reserved % · Grey means blocked</small></div>'+['Lower','Upper','VIP'].map((name,t)=>'<h3>'+name+'</h3><div class="heat">'+e.stands.slice(t*20,t*20+20).map(s=>{
 const i=s.i,n=cnt(i)-blocks[i],pc=n?Math.round(counts[i]/n*100):0;
 return '<button data-a="breakdown" data-v="'+i+'" style="background:'+(n?'hsl('+(166-pc*1.35)+' 53% '+(17+pc*.15)+'%)':'#303542')+'">'+s.no+'<small>'+(n?pc+'%':'—')+'</small></button>'
 }).join('')+'</div>').join('')+'</article>'
}
function breakdown(i){
 const tally=arr=>arr.filter(k=>k.startsWith(i+'-')).length;
 const n=tally(e.sold),b=tally(e.blocked),h=tally(e.held);
 pop('<h2>Stand '+e.stands[i].no+'</h2><p>Gate '+gate(i)+' · '+esc(e.stands[i].name)+'</p><div class="metrics">'+[['Available',cnt(i)-n-b-h],['Reserved',n],['Held',h],['Blocked',b]].map(([k,v])=>'<article><small>'+k+'</small><strong>'+v+'</strong></article>').join('')+'</div><p>Booking value '+rs(e.records.filter(t=>!t.cancelled&&t.i===i).reduce((s,t)=>s+t.price,0))+'</p>')
}
function standEditor(){
 return '<article><h2>Stand guide</h2><p>Publish confirmed details only. Directions and access notes appear before booking.</p>'+form('guide',stand()+'<div id="guideFields"></div>','Update stand')+'</article>'
}
function bindGuide(){
 const f=$('[data-form=guide]');if(!f)return;
 const syncFields=()=>{
  const i=+f.elements.i.value,x=e.stands[i].guide||{};
  $('#guideFields').innerHTML=input('title','Display name',x.title||'','text','maxlength="65"')+input('directions','Entrance and concourse directions',x.directions||'','text','maxlength="200"')+input('perks','Facilities and package inclusions',x.perks||'','text','maxlength="160"')+input('warning','Sightline warning',x.warning||'','text','maxlength="140"')+check('access','Step-free access',x.access)+check('family','Family section',x.family)+check('food','Near food',x.food)+check('shade','Covered seating',x.shade)
 };
 f.elements.i.onchange=syncFields;syncFields()
}
function standInfo(s){
 const g=s.guide;
 if(!g)return '<small>Access and amenities unconfirmed. Check with the venue.</small>';
 return '<aside class="guide"><b>'+esc(g.title||s.name)+'</b><p>'+esc(g.directions)+'</p><small>'+esc([g.perks,g.access?'Step-free':'',g.food?'Food nearby':'',g.shade?'Covered':'',g.family?'Family section':''].filter(Boolean).join(' · '))+'</small>'+(g.warning?'<p class="warn">View advisory · '+esc(g.warning)+'</p>':'')+'</aside>'
}
function trend(records){
 const days=Array.from({length:7},(_,j)=>{
  const start=e.now-(7-j)*86400000;
  return records.filter(t=>t.at>start&&t.at<=start+86400000).reduce((sum,t)=>sum+t.price,0)
 });
 const max=Math.max(1,...days);
 return '<article class="trend"><h2>Booking value · 7 days</h2><small>Rolling 24-hour periods · excludes cancellations</small><div>'+days.map((v,j)=>'<div><small>'+rs(v)+'</small><i style="height:'+Math.max(2,78*v/max)+'px"></i><small>'+(j===6?'Latest':(6-j)+'d ago')+'</small></div>').join('')+'</div></article>'
}
let registerSearch='';
function searchRegister(){
 const q=registerSearch.trim().toLowerCase();
 document.querySelectorAll('.guestLine').forEach(line=>line.style.display=line.textContent.toLowerCase().includes(q)?'':'none')
}
document.addEventListener('input',x=>{if(x.target.id==='attendeeFilter'){registerSearch=x.target.value;searchRegister()}});
function offers(){
 return '<article><h2>Promotion</h2><p>One active code per event. Applies to seats only.</p>'+form('promo',input('code','Code · clear to disable',e.promo?.code||'','text','maxlength="16" pattern="[A-Za-z0-9]{3,16}"')+input('percent','Discount %',e.promo?.percent||10,'number','min=1 max=90 required'),'Save promotion')+'</article>'
}
function offlinePass(t){
 return api('qr',{order:t.order,ticket:t.id}).then(r=>{
 if(!/^data:image\/png;base64,/.test(r.image))throw Error('QR unavailable. Use PDF instead.');
 const artwork='<svg xmlns="http://www.w3.org/2000/svg" width="720" height="960"><rect width="720" height="960" rx="32" fill="#081625"/><g font-family="Arial" fill="white" text-anchor="middle"><g transform="translate(204 31) scale(1.2)"><g transform="translate(6 4) skewX(-9)"><path fill="#B3FA55" d="M8 0H51Q58 0 58 7V16C49 16 49 28 58 28V37Q58 44 51 44H8Q1 44 1 37V28C10 28 10 16 1 16V7Q1 0 8 0Z"/><path fill="#081420" d="M46 8H24C12 8 9 22 21 24L33 26Q36 27 32 29H16L12 36H34C46 36 49 22 37 20L25 18Q22 17 26 15H42Z"/></g><g transform="translate(75 11) skewX(-9)" fill="#F5FAFF" fill-rule="evenodd"><path d="M27 0H10C-2 0-3 15 7 17L18 19Q21 20 18 23H2V30H19C31 30 32 15 22 13L11 11Q8 10 11 7H27Z"/><path d="M33 0H57V7H41V12H55V18H41V23H57V30H33Z"/><path d="M59 30L71 0H81L93 30H84L82 24H70L68 30ZM72 18H80L76 7Z"/><path d="M89 0H117V7H107V30H99V7H89Z"/><path fill="#B3FA55" d="M120 0H146V6L130 23H146V30H119V24L135 7H120Z"/><path fill="#B3FA55" d="M165 -1C187 -1 187 31 165 31C143 31 143 -1 165 -1ZM165 6.5C154 6.5 154 23.5 165 23.5C176 23.5 176 6.5 165 6.5Z"/></g></g><text x="360" y="145" font-size="26">'+esc(e.title.slice(0,37))+'</text><text x="360" y="179" font-size="21">'+esc(e.date)+' · '+esc(e.time)+' IST</text><text x="360" y="210" font-size="21">'+esc(e.venue)+'</text><rect x="100" y="225" width="520" height="520" fill="white"/><image x="120" y="245" width="480" height="480" href="'+r.image+'"/><text x="360" y="808" font-size="30">'+label(t.seat)+'</text><text x="360" y="850" font-size="25">Entry gate '+Number(t.entryGate)+' · Nearest exit gate '+Number(t.exitGate)+'</text><text x="360" y="888" font-size="22">Reservation only · No venue entry</text></g></svg>';
 const img=new Image(),canvas=document.createElement('canvas');canvas.width=720;canvas.height=960;
 img.onload=()=>{canvas.getContext('2d').drawImage(img,0,0);canvas.toBlob(b=>b?download(b,'Seatzo-'+t.id+'.png'):note('Use PDF instead'))};
 img.onerror=()=>note('Use PDF instead');img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(artwork)
 })
}

function fanHome(){
 document.body.classList.add('discover');
 $('#stage').innerHTML='<div class="spotCopy"><small>ON THE CALENDAR</small><h1>Find your event</h1><a href="/">Explore stadiums in 3D ↗</a></div>';
 function spotlight(x){
  if(!x)return;
  const el=$('#stage');
  if(el.dataset.feature===x.id)return;
  el.dataset.feature=x.id;
  el.innerHTML=`<img class="spotImage" src="/venues/${encodeURIComponent(x.stadium)}.webp" alt=""><div class="spotCopy"><small>NEXT UP · ${esc(x.category)}</small><h1>${esc(x.title)}</h1><p>${esc(x.venue)} · ${esc(x.city)}</p><p>${eventDate(x.date)} · ${esc(x.time)} IST</p><div class="spotActions"><a href="?id=${x.id}">View event →</a><a href="/?room=${x.id}">Explore in 3D ↗</a></div></div>`
 }
 const venues=[['wembley-stadium','Wembley Stadium','London'],['eden-gardens','Eden Gardens','Kolkata'],['santiago-bernabeu','Santiago Bernabéu','Madrid']];
 const recent=Object.entries(saved()).reverse().filter(([k])=>/^[a-f0-9]{32}$/.test(k)).map(([k,v])=>'<article><h2>'+(localStorage['fav'+k]?'★ ':'')+esc(v)+'</h2><div class="row"><a class="btn" href="?id='+k+'">Open event</a><a class="btn" href="?id='+k+'&tab=Inbox">My tickets</a></div></article>').join('');
 $('#panel').innerHTML=`<div class="catalogTitle"><h2>Explore events</h2><div class="viewSwitch"><button type="button" aria-pressed="true" id="cardsView">Grid</button><button type="button" aria-pressed="false" id="rowsView">List</button></div></div><div class="eventSearch"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg><input id="searchEvents" type="search" aria-label="Search events" placeholder="Search match, venue or city"><select id="sportFilter" aria-label="Event category"><option value="">All categories</option></select></div><div class="fixtureFilters" aria-label="Fixture filters"><button data-kind="all" aria-pressed="true">All events</button><button data-kind="ipl" aria-pressed="false">IPL</button><button data-kind="playoffs" aria-pressed="false">Playoffs</button><button data-kind="weekend" aria-pressed="false">Weekend</button><button data-kind="available" aria-pressed="false">Available</button></div><div class="eventHeading"><div><h2>Upcoming events</h2><span id="summary" role="status">Loading events...</span></div><button id="refreshEvents">Refresh</button></div><div class="cards" id="upcoming"></div>${recent?'<h2>Recently opened</h2><div class="cards">'+recent+'</div>':''}<h2>Explore stadiums</h2><div class="venues">${venues.map(([id,name,city])=>'<a href="/?s='+id+'"><img src="/venues/'+id+'.webp" alt=""><i>3D ↗</i><b>'+name+'</b><small>'+city+'</small></a>').join('')}</div>`;
 const layout=list=>{
  $('#upcoming').classList.toggle('listMode',list);
  $('#cardsView').setAttribute('aria-pressed',String(!list));
  $('#rowsView').setAttribute('aria-pressed',String(list))
 };
 $('#cardsView').onclick=()=>layout(false);
 $('#rowsView').onclick=()=>layout(true);
 const query=$('#searchEvents'),filter=$('#sportFilter');
 let events=[],pending=false,kind='all';
 function fixtureFilter(x){
  switch(kind){
   case 'ipl':return /\bIPL\b/i.test(x.title);
   case 'playoffs':return /\b(qualifier|eliminator|final)\b/i.test(x.title);
   case 'weekend':return [0,6].includes(new Date(x.date+'T12:00').getDay());
   case 'available':return x.available>0;
   default:return true
  }
 }
 for(const chip of document.querySelectorAll('[data-kind]'))chip.onclick=()=>{
  kind=chip.dataset.kind;
  for(const item of document.querySelectorAll('[data-kind]'))item.setAttribute('aria-pressed',String(item===chip));
  draw()
 };
 function draw(){
  const matches=events.filter(fixtureFilter).filter(x=>(!filter.value||x.category===filter.value)&&[x.title,x.venue,x.category,x.city].join(' ').toLowerCase().includes(query.value.trim().toLowerCase()));
  $('#summary').textContent=matches.length+' upcoming · All times in IST';
  $('#upcoming').innerHTML=matches.map(x=>`<article class="listing"><img class="venueShot" loading="lazy" alt="3D venue preview" src="/venues/${encodeURIComponent(x.stadium)}.webp">${matchBadge(x)}<div class="row spread"><b>${new Date(x.date+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})} · ${x.time} IST</b><small>${esc(x.category)}${x.age?' · 18+':''}</small></div><h2>${esc(x.title)}</h2><p>${esc(x.venue)} · ${esc(x.city)}</p><strong>${x.available?'From '+rs(x.price):'Sold out'}</strong><small>${x.available.toLocaleString('en-IN')} seats available</small><div class="row"><a class="btn primary" href="?id=${x.id}">${x.available?'Book tickets':'Join waitlist'}</a><a class="btn" href="/?room=${x.id}">3D preview ↗</a></div></article>`).join('')||'<article class="emptyDates"><svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 2v6m8-6v6M8 15h4"/></svg><div><h2>'+(events.length?'No matches':'No events scheduled yet')+'</h2><p>'+(events.length?'Try another category or search term.':'New events will appear here automatically.')+'</p></div></article>';countdown()
 }
 async function refresh(){
  if(document.hidden||pending)return;
  pending=true;
  try{
   const r=await fetch('/api/events');if(!r.ok)throw Error();
   const fresh=await r.json();
   if(!events.length||JSON.stringify(events)!==JSON.stringify(fresh)){
    events=fresh;spotlight(events[0]);const value=filter.value;
    filter.replaceChildren(new Option('All categories',''),...[...new Set(events.map(x=>x.category))].map(x=>new Option(x,x)));
    if(events.some(x=>x.category===value))filter.value=value;
   }
   draw()
  }catch{$('#summary').textContent='Update failed. Tap Refresh.'}finally{pending=false}
 }
 query.oninput=filter.onchange=draw;
 $('#refreshEvents').onclick=refresh;refresh();setInterval(refresh,12000);document.addEventListener('visibilitychange',refresh)
}


async function senderSettings(){
 const host=$('#senderSettings');
 const {sender,counts}=await ownerRequest('delivery');
 const recent=sender&&+sender.quota>0&&+sender.seen>Date.now()-900000;
 host.innerHTML=`<div class="row spread"><h2>Ticket email</h2><b>${recent?'Connected':sender?'Awaiting sender or quota':'PDF downloads only'}</b></div><p>${counts.pending||0} queued · ${counts.sent||0} sent in 48 hours ${recent?' · '+sender.quota+' recipients remaining at last check':''}</p>
 <p>Google Apps Script checks every five minutes. Each booking goes to the verified address with a QR ticket PDF. Pending requests expire after 48 hours.</p>
 <div class="row">${btn('senderConnect',sender?'Replace sender':'Connect Gmail','','primary')}${btn('senderRefresh','Refresh')}${sender?btn('senderOff','Disconnect'):''}</div>`
}
async function connectSender(){
 const current=await ownerRequest('delivery');
 if(current.sender&&!confirm('Replace the current sender? The previous connection will stop.'))return;
 const {script}=await ownerRequest('delivery',{action:'connect'});
 pop(`<h2>Connect Gmail</h2><ol><li>Copy the private code below.</li><li>Open <a target="_blank" rel="noreferrer" href="https://script.google.com/home/projects/create"><b>Google Apps Script ↗</b></a> in your sending account.</li><li>Replace the default code, save, choose <b>connectSeatzo</b> and click Run.</li><li>Review permissions and authorize sending. Return here and refresh the sender status.</li></ol><p>Starts sending pending reservations. Keep this project private. Never share this code or add it to GitHub.</p><textarea readonly aria-label="Private sender code" style="width:100%;height:110px"></textarea><button id="copySender" class="primary">Copy private code</button>`);
 const box=$('#sheet textarea');box.value=script;
 $('#copySender').onclick=async()=>{try{await navigator.clipboard.writeText(script);$('#copySender').textContent='Copied'}catch{box.select()}};
 $('dialog').addEventListener('close',()=>{box.value='';senderSettings().catch(x=>note(x.message))},{once:true})
}


async function ownerRequest(path,body={}){
 const r=await fetch('/api/admin/'+path,{method:'POST',headers:{'Content-Type':'application/json','X-SS-Admin':'1'},body:JSON.stringify(body)});
 if(r.status===401){location.reload();throw Error('Session expired')}
 const result=await r.json();if(!r.ok)throw Error(result.error);return result
}
async function websiteOrders(cancel){
 const orders=await ownerRequest('orders',cancel?{cancel}:{});
 const region=$('#orders');if(!region)return;
 const active=orders.filter(o=>o.active);
 $('#activeCount').textContent=active.length;
 $('#seatCount').textContent=active.reduce((sum,o)=>sum+o.seats.length,0);
 region.innerHTML='<div class="row spread"><h2>Website bookings</h2>'+btn('reloadOrders','Refresh')+'</div><p>Bookings from the main stadium map. Open an event above for its attendee register.</p><input type="search" placeholder="Search name, venue, date or booking ID" aria-label="Search website bookings"><div id="orderResults"></div>';
 const search=region.querySelector('input');
 const draw=()=>{
 const matches=orders.filter(o=>[o.name,o.id,o.event_date,o.stadium_name].join(' ').toLowerCase().includes(search.value.trim().toLowerCase()));
 $('#orderResults').innerHTML=matches.map(o=>`<hr><div class="row spread"><div><b>${esc(o.name)} · ${rs(o.total)}</b><br>${esc(o.stadium_name)} · ${esc(o.event_date)}<small>${esc(o.id)} · ${esc(o.sec_name)} · ${o.seats.map(k=>{const [r,c]=k.split('-').map(Number);return 'R'+(r+1)+' S'+(c+1)}).join(', ')}</small></div>${o.active?btn('cancelOrder','Cancel booking',o.id):'<small>Cancelled</small>'}</div>`).join('')||'<small>No bookings found.</small>'
 };
 search.oninput=draw;draw()
}


function venuePicker(list,group,f){
 const button=$('#venueButton');
 const drawing=s=>`<svg aria-hidden="true" viewBox="0 0 56 56" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><g transform="rotate(-14 28 28)"><ellipse cx="28" cy="22" rx="21" ry="10"/><ellipse cx="28" cy="22" rx="14" ry="6"/><path d="M7 22l4 13c4 11 30 11 34 0l4-13M10 29c5 11 32 11 36 0M15 31l2 8m22-8-2 8M28 33v9"/>${s.sport==='football'?'<path d="M12 18q15-27 32 0"/>':'<path d="M21 23l12-2"/>'}</g></svg>`;
 const row=s=>`<img class="arenaThumb" width="62" height="46" alt="" loading="lazy" src="/venues/${encodeURIComponent(s.id)}.webp"><span class="arenaText"><strong>${esc(s.name)}</strong><small>${esc(s.city)} · ${esc(s.country)} · ${s.cap.toLocaleString('en-IN')} seats</small><em>${esc(group(s))}</em></span>`;
 function choose(s){f.stadium.value=s.id;f.category.value=group(s);button.innerHTML=row(s)+'<span aria-hidden="true">⌄</span>'}
 choose(list[0]);
 button.onclick=()=>{
  let category='';
  pop(`<div class="arenaHeader"><b>EVENT VENUE</b><h2>Choose a stadium</h2></div><input type="search" id="arenaQuery" aria-label="Find a stadium" placeholder="Search stadium, city or country"><div id="arenaTabs"></div><small id="arenaCount" role="status"></small><div id="arenaList"></div>`);
  const query=$('#arenaQuery'),results=$('#arenaList'),tabs=$('#arenaTabs');
  const draw=()=>{
   const text=query.value.trim().toLowerCase();
   const options=list.filter(s=>(!category||group(s)===category)&&[s.name,s.city,s.country,group(s)].join(' ').toLowerCase().includes(text));
   $('#arenaCount').textContent=options.length+' venue'+(options.length===1?'':'s');
   results.innerHTML=options.map(s=>`<button type="button" data-stadium="${esc(s.id)}" aria-pressed="${s.id===f.stadium.value}">${row(s)}<span class="arenaMark">${s.id===f.stadium.value?'✓':'›'}</span></button>`).join('')||'<p>No matches. Try a city or clear your search.</p>';
   results.scrollTop=0
  };
  for(const value of ['',...new Set(list.map(group))]){
   const tab=document.createElement('button');tab.type='button';tab.textContent=value||'All venues';
   tab.setAttribute('aria-pressed',String(!value));
   tab.onclick=()=>{category=value;for(const other of tabs.children)other.setAttribute('aria-pressed',String(other===tab));draw()};tabs.append(tab)
  }
  results.onclick=ev=>{const item=ev.target.closest('[data-stadium]');if(!item)return;choose(list.find(s=>s.id===item.dataset.stadium));$('dialog').close();button.focus()};
  query.oninput=draw;draw();
  if(matchMedia('(pointer:fine)').matches)query.focus()
 }
}


async function home(){
 if(!studio)return fanHome();
 document.body.classList.add('organizerHome');
 const owned=await api('owned');
 $('#stage').innerHTML='<small>ORGANIZER</small><h1>Event management</h1><div class="overview"><div><span>Events</span><strong>'+Object.keys(owned).length+'</strong></div><div><span>Active website bookings</span><strong id="activeCount">—</strong></div><div><span>Reserved website seats</span><strong id="seatCount">—</strong></div></div>';
 const list=await(await fetch('/api/stadiums')).json();const group=x=>categories().find(r=>r[0].toLowerCase()===x.name.toLowerCase())?.[1]||x.sport;
 $('#panel').innerHTML=`<div class="opLinks"><button data-section="eventLibrary">All events</button><button data-section="createBox">Create event</button><button data-section="orders">Bookings</button><button data-section="senderSettings">Ticket email</button></div><div class="cols workspace"><article id="createBox"><h2>Create event</h2>${form('create','<span style="color:var(--dim);font-size:14px">VENUE</span><input type="hidden" name="stadium"><button type="button" aria-haspopup="dialog" id="venueButton"></button>'+input('category','Event category','','text','required maxlength=60')+details(),'Create & publish')}</article><article id="eventLibrary"><h2>All events</h2><input id="filterLibrary" type="search" placeholder="Search by team or event" aria-label="Search admin events"><small id="libraryCount" role="status"></small><div class="libraryRows">${Object.entries(owned).map(([k,v])=>`<div class="row"><a class="btn" href="?id=${esc(k)}">${localStorage['fav'+k]?'★ ':''}${esc(v)} →</a></div>`).join('')||'<small>No events yet.</small>'}</div><small>Bookings close at start time. Tickets archive after seven days.</small></article></div>`
 const f=$('form').elements;
 const filterLibrary=$('#filterLibrary');
 filterLibrary.oninput=()=>{
  let count=0;
  for(const row of document.querySelectorAll('.libraryRows .row')){
   row.hidden=!row.textContent.toLowerCase().includes(filterLibrary.value.trim().toLowerCase());
   if(!row.hidden)count++
  }
  $('#libraryCount').textContent=count?count+' event'+(count===1?'':'s'):'No matching events'
 };
 filterLibrary.oninput();
 venuePicker(list,group,f);const orders=document.createElement('article');orders.id='orders';orders.style.marginTop='16px';$('#panel').append(orders);websiteOrders().catch(err=>note(err.message));const sender=document.createElement('article');sender.id='senderSettings';orders.before(sender);senderSettings().catch(err=>note(err.message));
 const sections=document.querySelectorAll('.opLinks button');
 function showSection(selected){
  for(const button of sections){
   const current=button===selected;
   button.setAttribute('aria-pressed',String(current));
   document.getElementById(button.dataset.section).hidden=!current
  }
  $('.workspace').hidden=!['eventLibrary','createBox'].includes(selected.dataset.section)
 }
 for(const button of sections)button.onclick=()=>showSection(button);
 workspaceNav('.opLinks button');
 showSection(sections[0])
}
const busy=()=>new Set([...e.held,...e.blocked,...e.sold]);
// Public booking view. Reuse the existing seat picker and reservation actions.
let fanTier=0,fanSort='section',fanAssist=false;
function fanBanner(){
 if(/^[a-z0-9-]+$/.test(e.stadium))$('#stage').style.setProperty('--matchArt','url("/venues/'+e.stadium+'.webp")');
 const link='/?room='+encodeURIComponent(id);
 $('#stage').innerHTML='<div class="eventIntro"><small>'+esc(e.category)+(e.age?' · 18+':'')+'</small><h1>'+esc(e.title)+'</h1><p>'+eventDate(e.date)+' &nbsp;·&nbsp; '+esc(e.time)+' IST</p><p>'+esc(e.venue)+'</p></div><div class="eventTools">'+btn('fav',localStorage['fav'+id]?'★ Saved':'☆ Save')+btn('share','Share')+'<a class="btn" target="_blank" rel="noopener" href="https://www.google.com/search?q='+encodeURIComponent(e.venue+' weather forecast '+e.date)+'">Weather ↗</a><a class="btn primary" href="'+link+'">Explore in 3D ↗</a></div>';
 $('nav').innerHTML=btn('tab',hi?tr('Book'):'Choose seats','Book',tab==='Book'?'active':'')+(tab==='Checkout'?'<span>Checkout</span>':'')+btn('tab',hi?tr('Inbox'):'My tickets','Inbox',tab==='Inbox'?'active':'')
}
function fanBook(){
 const pref=select('pref','What matters most?',[['View','Best view'],['Value','Lowest price'],['Front','Closest to the pitch']]);
 const filters=check('vip','VIP only')+check('shade','Covered seating')+check('family','Family section')+check('food','Near food')+check('access','Step-free stand')+check('clear','Exclude flagged views');
 return '<div class="fanLayout"><article class="bowlPlan"><div class="row spread"><h2>Stadium map</h2><small>Tap a section</small></div><div id="bowlDrawing"></div><div class="planKey"><span>Lower</span><span>Upper</span><span>VIP</span><span>Sold out</span></div><div id="planHint" aria-live="polite"></div></article>'+
 '<article class="standPicker"><div class="pickModes">'+btn('pickMode','Browse stands','browse')+btn('pickMode','Find seats together','group')+'</div>'+
 '<div id="browseStands"><div class="tierPills">'+['Lower','Upper','VIP'].map((t,i)=>btn('fanTier',t,i)).join('')+'</div><div class="row spread sortRow"><small id="standCount"></small><select aria-label="Sort stands" id="sortStands"><option value="section">Section number</option><option value="price">Lowest price</option><option value="free">Most available</option></select></div><div id="availability"></div></div>'+
 '<div id="groupChoice"><div class="fields quickMatch"><input aria-label="Describe your group" id="ask" placeholder="4 seats under ₹6000">'+btn('ask','Match')+'</div>'+form('recommend','<div class="fields">'+input('count','Tickets',2,'number','required min=1 max=8')+input('max','Total budget (₹)',6000,'number','required min=0')+'</div>'+pref+'<details><summary>Seat preferences</summary>'+filters+'<small>Facilities are listed by the organiser. Confirm access with the venue.</small></details>','Find best seats')+'<div id="choice"></div></div>'+(e.waiting?btn('leave','Leave waitlist'):'')+'</article></div>'
}
function drawFanStands(){
 const used=busy(),tones=['#52d7b6','#9fbaff','#ffcc64'];
 const data=e.stands.map(s=>{
  let free=0,price=Infinity;
  s.rowPrices.forEach((p,r)=>{
   for(let c=0;c<(s.t===2?8:14);c++)if(!used.has([s.i,r,c].join('-'))){free++;price=Math.min(price,p)}
  });
  return {...s,free,price,tone:free?tones[s.t]:'#e0e4ea'}
 });
 const cricket=/cricket/i.test(e.category);
 const pitch=cricket?'<ellipse rx="99" ry="63" fill="#237453"/><ellipse rx="88" ry="55" stroke="#ceefd9" fill="none"/><ellipse rx="50" ry="30" stroke="#b4e1c8" stroke-dasharray="3 4" fill="none"/><rect x="-24" y="-6" width="48" height="12" fill="#f3d798"/><path d="M-19 -8v16M19 -8v16" stroke="white"/>':'<rect x="-84" y="-44" width="168" height="88" rx="3" fill="#237453" stroke="white"/><path d="M0 -44v88M-84 -23h24v46h-24M84 -23h-24v46h24" stroke="white" fill="none"/><circle r="15" stroke="white" fill="none"/>';
 const point=(r,a)=>[r*Math.cos(a),.73*r*Math.sin(a)];
 const shape=s=>{
  const start=s.p*Math.PI/10,end=start+Math.PI/10,inner=[110,194,154][s.t],outer=inner+[40,43,36][s.t];
  const arc=r=>'A'+r+' '+(.73*r)+' 0 0 ';
  const [x,y]=point((inner+outer)/2,(start+end)/2);
  return '<g data-a="stand" data-v="'+s.i+'"><title>Section '+s.no+' · '+(s.free?'From '+rs(s.price):'Sold out')+'</title><path fill="'+s.tone+'" d="M'+point(inner,start)+arc(inner)+'1 '+point(inner,end)+'L'+point(outer,end)+arc(outer)+'0 '+point(outer,start)+'Z"/><text x="'+x+'" y="'+(y+4)+'">'+s.no+'</text></g>'
 };
 $('#bowlDrawing').innerHTML='<svg viewBox="-244 -180 488 360" aria-label="Seat sections by tier" role="img">'+pitch+data.map(shape).join('')+'</svg>';
 const stands=data.filter(s=>s.t===fanTier);
 if(fanSort==='price')stands.sort((a,b)=>a.price-b.price);
 if(fanSort==='free')stands.sort((a,b)=>b.free-a.free);
 $('#standCount').textContent=stands.length+' sections';
 $('#availability').innerHTML=stands.map(s=>'<button type="button" data-a="stand" data-v="'+s.i+'"><span class="numberTag" style="background:'+s.tone+'">'+s.no+'</span><span>'+esc(s.guide?.title||s.name)+'<small>'+(s.free?s.free+' available':'Join waitlist')+' · Gate '+gate(s.i)+'</small></span><span>'+(s.free?'<small>From</small>'+rs(s.price):'Sold out')+'</span><span>›</span></button>').join('');
 $('#sortStands').value=fanSort;
 $('#sortStands').onchange=ev=>{fanSort=ev.target.value;drawFanStands()};
 $('#browseStands').hidden=fanAssist;$('#groupChoice').hidden=!fanAssist;
 document.querySelectorAll('.pickModes button,.tierPills button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.a==='fanTier'?+b.dataset.v===fanTier:(b.dataset.v==='group')===fanAssist));
 const highlight=i=>{
  const s=data[i];
  $('#bowlDrawing .lit')?.classList.remove('lit');
  if(s)$('#bowlDrawing [data-v="'+i+'"]').classList.add('lit');
  $('#planHint').textContent=s?'Section '+s.no+' · '+s.name+' · '+(s.free?'From '+rs(s.price):'Sold out'):'Select a section to see rows and seat prices.'
 };
 highlight(-1);
 for(const el of [$('#availability'),$('#bowlDrawing')]){
  el.onpointerover=el.onfocusin=ev=>{const b=ev.target.closest('[data-v]');if(b)highlight(+b.dataset.v)};
  el.onpointerleave=el.onfocusout=()=>highlight(-1)
 }
}

function map(){
 const used=busy(),all=e.stands.flatMap(s=>s.rowPrices),min=Math.min(...all),span=Math.max(...all)-min||1;
 return '<div class="scale"><small>Lower price</small><i></i><small>Higher price</small></div>'+['Lower','Upper','VIP suites'].map((tier,i)=>{
  const stands=e.stands.slice(i*20,i*20+20);
  let low=Infinity;
  const buttons=stands.map(s=>{
   const cols=s.t===2?8:14;
   let free=0,from=Infinity;
   for(let r=0;r<s.rowPrices.length;r++)for(let c=0;c<cols;c++)if(!used.has([s.i,r,c].join('-'))){free++;from=Math.min(from,s.rowPrices[r]);low=Math.min(low,s.rowPrices[r])}
   const text=free?free+' left':'Full';
   return `<button type="button" style="--heat:${free?169-135*(from-min)/span:0}" data-a="stand" data-v="${s.i}" class="${free?'':'fullStand'}" title="${tier} ${s.no} · ${text}" aria-label="${tier} ${s.no}, ${text}">${s.no}<small>${free?rs(from):text}</small><small>${free?text:""}</small></button>`
  }).join('');
  return `<div class="tierGroup"><div class="row spread"><b>${tier}</b><small>${Number.isFinite(low)?'From '+rs(low):'Sold out'}</small></div><div class="map">${buttons}</div></div>`
 }).join('')
}
// Same-origin 3D picker keeps the event and its checkout in the current tab.
function enterStand(index){
 const section=e.stands[index];
 if(!section||document.querySelector('#seatStudio'))return;
 const panel=document.createElement('dialog'),frame=document.createElement('iframe');
 panel.id='seatStudio';panel.setAttribute('aria-label','Choose seats in 3D');
 panel.innerHTML='<div class="studioBar"><button type="button" id="exitStudio">← Event</button><b>Stand '+section.no+'</b><button type="button" id="flatSeats">2D seats</button></div><div class="studioWait" role="status">Opening stand '+section.no+'…</div>';
 const status=panel.querySelector('.studioWait');
 frame.title='3D view of stand '+section.no;
 frame.src='/?room='+encodeURIComponent(id)+'&picker=1&stand='+index;
 panel.append(frame);document.body.append(panel);
 let submitting=false;
 const timer=setTimeout(()=>{if(!status.hidden)status.textContent='Still loading. Choose 2D seats above to continue.'},12000);
 function leave(){
  clearTimeout(timer);window.removeEventListener('message',receive);
  panel.close();panel.remove()
 }
 async function receive(ev){
  if(ev.origin!==location.origin||ev.source!==frame.contentWindow||ev.data?.room!==id)return;
  if(ev.data.type==='ready'){clearTimeout(timer);status.hidden=true;frame.classList.add('loaded');return}
  if(ev.data.type==='back'&&!submitting){leave();return}
  if(ev.data.type!=='checkout'||submitting)return;
  const {seats}=ev.data;
  if(!Array.isArray(seats)||!seats.length||seats.length>8||seats.some(k=>typeof k!=='string'||!/^([0-9]|[1-5][0-9])-\d-([0-9]|1[0-3])$/.test(k)))return;
  submitting=true;status.textContent='Holding your seats…';status.hidden=false;
  try{
   await hold(seats);
   if(tab==='Checkout'&&e.own){leave();return}
  }catch(err){note(err.message)}
  finally{submitting=false;status.hidden=true}
  if(panel.open){leave();grid(index)}
 }
 panel.oncancel=ev=>{ev.preventDefault();if(!submitting)leave()};
 panel.querySelector('#exitStudio').onclick=()=>{if(!submitting)leave()};
 panel.querySelector('#flatSeats').onclick=()=>{if(!submitting){leave();grid(index)}};
 window.addEventListener('message',receive);panel.showModal()
}

function grid(i){
 const used=busy(),s=e.stands[i],cols=i>=40?8:14;
 let first=true;
 const rows=s.rowPrices.map((p,r)=>{
  const keys=Array.from({length:cols},(_,c)=>[i,r,c].join('-'));
  const free=keys.filter(k=>!used.has(k)).length;
  const open=first&&free;if(open)first=false;
  return `<details ${open?'open':''}><summary>Row ${r+1} · ${rs(p)} <small>${free} left</small></summary><div class="seatTiles">${keys.map((k,c)=>`<label><input type="checkbox" name="seat" aria-label="Row ${r+1}, seat ${c+1}" value="${k}" ${used.has(k)?'disabled':''}><span>${c+1}</span></label>`).join('')}</div></details>`
 }).join('');
 pop(`<h2>Stand ${s.no}</h2>${standInfo(s)}<p>${esc(s.name)} · Gate ${gate(i)}<br>Choose up to 8 seats. Grey seats are unavailable.</p><div class="row">${view(i+'-0-0')}${btn('wait','Join waitlist',i)}</div><form data-form="manual">${rows}<div class="seatSummary"><b aria-live="polite">Select seats</b><button class="primary" disabled>Hold for 5 min</button></div></form>`);
 const f=$('[data-form=manual]');
 f.onchange=ev=>{
  const items=new FormData(f).getAll('seat');
  if(items.length>8){ev.target.checked=false;return note('Choose up to eight seats.')}
  const total=items.reduce((v,k)=>v+s.rowPrices[+k.split('-')[1]],0);
  f.querySelector('b').textContent=items.length?items.length+' seat'+(items.length>1?'s':'')+' · '+rs(total):'Select seats';
  f.querySelector('button').disabled=!items.length
 }
}

function recommend(d){
 const n=+d.count,max=+d.max,used=busy();let best=null;
 for(const s of e.stands){
 if(d.vip&&s.t!==2||['shade','access','family','food'].some(k=>d[k]&&!s.guide?.[k])||d.clear&&s.guide?.warning)continue;
 const width=s.t===2?8:14;
 s.rowPrices.forEach((p,r)=>{
 if(p*n>max)return;
 for(let j=0;j<=width-n;j++){
 const seats=Array.from({length:n},(_,c)=>[s.i,r,j+c].join('-'));if(seats.some(x=>used.has(x)))continue;
 const score=100-(s.guide?.warning?25:0)-s.z*9-(s.t===1?14:0)-r-Math.round(Math.abs(j+n/2-width/2));
 const rank=d.pref==='Value'?-p+score/1000:d.pref==='Front'?score-r*30-(s.t?50:0):score;
 if(!best||rank>best.rank)best={rank,seats,score,p}
 }
 })
 }
 if(!best)$('#choice').replaceChildren();if(!best)return note('No match. Check the budget or remove unconfirmed facility filters.');
 const k=best.seats[0];
 $('#choice').innerHTML=`<hr>${standInfo(e.stands[+k.split("-")[0]])}<b>View score ${best.score}/100</b><h2>${label(k)}${n>1?' – '+(+k.split('-')[2]+n):''}</h2><p>${n} together · ${rs(best.p*n)} · Based on tier, angle and row. ${best.score<78?'Possible restricted angle. Check the 3D view.':''}</p><div class="row">${btn('hold','Hold for 5 min',best.seats.join(','),'primary')}${view(k,'Preview seat')}</div>`
}
function book(){if(!studio&&!gateMode)return fanBook();
 return `<div class="cols"><article><h2>Find your seats</h2><label>Describe your group<input id="ask" placeholder="4 seats under ₹6000 near the front"></label><div class="row">${btn("ask","Match my request")}</div><hr>${form('recommend',`<div class="fields">${input('count','People',2,'number','required min=1 max=8')}${input('max','Group budget · ₹',6000,'number','required min=0')}</div>`+select('pref','Prioritize',['View','Front','Value'].map(t=>[t,t]))+check('vip','VIP only')+check('shade','Covered / shaded')+check('family','Family section')+check('food','Near food')+check('access','Step-free stand')+check('clear','Exclude flagged views')+'<small>Facility filters use organizer listings only. Confirm individual accessibility with the venue.</small>','Find best seats')}<div id="choice"></div></article><article><h2>Availability</h2><p>Choose a stand to select seats or join the waitlist.</p><div id="availability"></div><div class="row">${view()}</div>${e.waiting?btn('leave','Leave waitlist'):''}</article></div>`
}
let practiceDone;
function checkout(){
 const h=e.own;if(!h)return note('No active hold');
 const fields=h.seats.map((k,j)=>input('guest',label(k)+' · '+rs(h.prices[j]),'Guest '+String.fromCharCode(65+j),'text','required maxlength=30')).join('');
 const extras=check('food','Snack box · ₹150')+check('park','Parking · ₹100');
 const options=select('method','Payment preference',['UPI','Card','Bank','Split'].map(v=>[v,v==='Split'?'Split estimate':v]))+
 (e.admin?check('comp','Complimentary reservation'):'')+(e.age?check('verified','I confirm all attendees are 18 or older'):'')+
 '<div id="ticketAddress"></div>';
 $('#panel').innerHTML=`<form class="reservation" data-form="buy">
 <article><div class="row spread"><h2>Guest details</h2><span id="timer" aria-label="Hold time remaining"></span></div>
 <p>Use a nickname for each seat. No ID numbers needed.</p>${!studio&&!sessionAtOpen?'<p class="scopeNotice">Guest tickets stay in this browser while signed out. On a shared device, sign in before booking.</p>':''}${fields}<hr><h2>Optional extras</h2>${extras}<hr>${options}</article>
 <article class="summaryCard"><div class="eyebrow">Booking summary</div><h2>${esc(e.title)}</h2>
 <small>${esc(e.venue)} · ${eventDate(e.date)} · ${e.time} IST</small><hr>
 <div class="row spread"><span>${h.seats.length} ${h.seats.length===1?'seat':'seats'}</span><b>${rs(h.prices.reduce((s,p)=>s+p,0))}</b></div>
 <div class="row spread"><span>Extras</span><b id="extras"></b></div>
 <div class="row spread"><span>Booking fees</span><b>₹0</b></div>
 <label>Promo code<input name="coupon" maxlength="16" autocomplete="off"></label><input type="hidden" name="rate" value="0"><div class="row spread">${btn("quote","Apply code")}<b id="saving"></b></div><div class="row spread valueLine"><span>Booking value</span><strong id="total"></strong></div>
 <div class="scopeNotice">No payment will be collected. This reservation is for planning only and does not grant venue entry or services.</div>
 ${submit('Confirm reservation')}${btn('release','Release seats')}
 <small>Your tickets include a QR code per seat and a downloadable PDF. Extras are listed on the first ticket.</small></article></form>`;
 if(!studio)paymentButtons($('[name=method]'));if(!studio)practiceDone=practiceCheck($('#ticketAddress').parentElement);
 ticketDelivery.mount($('#ticketAddress'));order=h.order;const f=$('[data-form=buy]');f.elements.coupon.oninput=()=>{f.elements.rate.value=0;f.onchange()};f.onchange=()=>{const d=Object.fromEntries(new FormData(f)),extra=(d.food?150:0)+(d.park?100:0),total=d.comp?0:h.prices.reduce((s,p)=>s+Math.round(p*(100-Number(d.rate))/100),0)+extra;$('#saving').textContent=+d.rate?d.rate+'% off seats':'';$('#extras').textContent=rs(extra);$('#total').textContent=rs(total)+(d.method==='Split'?' · ₹'+(total/h.seats.length).toFixed(2)+' each':'')};f.onchange();tick()
}
function eventDate(d){return new Date(d+'T12:00').toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',year:'numeric'})}
function inbox(){
 const active=e.mine.filter(t=>!t.cancelled);
 return `<div class="row spread"><h2>My tickets</h2><b>${active.length} ${e.archived?'archived':'active'}</b></div><p>${e.mailReady?'Send your PDF to your linked Google account.':'Download your PDF to keep a copy on this device.'}</p><div class="cards">`+e.mine.slice().reverse().map(t=>`<article class="ticketCard">${stadiumPass({...t,title:e.title,venue:e.venue,date:e.date,time:e.time})}
 <div class="row spread"><span>${t.extra==='Admission'?'Seat reservation':esc(t.extra)}</span><b>${rs(t.price)}</b></div>
 ${t.cancelled?'':t.archived?btn('pdf','Download receipt',t.order):`<div class="row">${t.entry?'':btn('qr','Show QR',t.id,'primary')}${btn('pdf','PDF',t.order)}${t.entry?'':btn('offline','Save offline',t.id)}${btn('route','Directions',t.id)}${view(t.seat,'Seat view')}${btn('calendar','Calendar')}${e.mailReady?btn('mail','Email',t.order):''}</div><small>No charge · Not valid for venue entry</small>${!t.entry?`<details><summary>Manage ticket</summary>${!e.age?btn('transfer','Transfer ticket',t.id):''} ${btn('cancel','Cancel reservation',t.id)}</details>`:''}`}</article>`).join('')+'</div>'+(e.mine.length?'':'<article><h2>No tickets yet</h2><p>Your reservations will appear here.</p>'+btn('tab','Find seats','Book','primary')+'</article>')
}

function stats(){
 const a=e.records.filter(t=>!t.cancelled),sum=x=>x.reduce((s,t)=>s+t.price,0),cap=6080-new Set([...e.blocked,...(e.legacy||[])]).size,total=sum(a);
 const metrics=[['Booking value',rs(total)],['Seats reserved',a.length],['Checked in',a.filter(t=>t.entry).length],['Occupancy',(100*a.length/Math.max(1,cap)).toFixed(2)+'%'],['Available',(6080-busy().size).toLocaleString('en-IN')],['Held',e.held.length],['VIP',a.filter(t=>t.i>=40).length],['Cancelled value',rs(sum(e.records.filter(t=>t.cancelled)))]];
 return `<div class="metrics">${metrics.map(([k,v])=>`<article><small>${k}</small><strong>${v}</strong></article>`).join('')}</div>
 ${trend(a)}${healthMap()}<div class="cols reportPair">
 <article><h2>Value by tier</h2><small>${cap.toLocaleString('en-IN')} seats · ${e.queue} waiting · ${e.records.length-a.length} cancelled</small>
 ${['Lower','Upper','VIP'].map((k,i)=>{const seats=a.filter(t=>Math.floor(t.i/20)===i),v=sum(seats);return `<div class="tierRow"><span>${k}</span><small>${seats.length} reserved</small><b>${rs(v)}</b></div><div class="track"><div class="bar" style="width:${100*v/Math.max(1,total)}%;background:${['#69edc1','#88bffe','#ffcc6a'][i]}"></div></div>`}).join('')}
 <div class="periods">${[1,7,30].map(n=>`<div><small>${n===1?'Last 24 hours':'Last '+n+' days'}</small><b>${rs(sum(a.filter(t=>e.now-t.at<n*86400000)))}</b></div>`).join('')}</div></article>
 <article><h2>Gate activity</h2><table><thead><tr><th>Gate</th><th>Checked in</th><th>Last minute</th></tr></thead><tbody>${[1,2,3,4].map(g=>{const arrivals=a.filter(t=>gate(t.i)===g&&t.entry);return `<tr><td><span>0${g}</span></td><td>${arrivals.length}</td><td>${arrivals.filter(t=>t.entry>e.now-60000).length}</td></tr>`}).join('')}</tbody></table>
 <div class="reportActions">${btn('csv','Export CSV')} ${btn('print','Print / PDF')}</div></article></div>
 <article><div class="registerTitle"><h2>Attendee register</h2><input type="search" id="attendeeFilter" placeholder="Name, order or stand" value="${esc(registerSearch)}" aria-label="Search attendees"><small>${e.records.length} ${e.records.length===1?'record':'records'}</small></div>
 ${e.records.slice().reverse().map(t=>`<div class="guestLine"><div><strong>${esc(t.name)}</strong><small>${esc(t.order)} · ${t.verified?'Age declared':'No declaration'}</small></div><div>${label(t.seat)}<small>${rs(t.price)}</small></div><span class="passState ${t.cancelled?'voided':''}">${t.cancelled?'Cancelled':t.entry?'Entered':'Confirmed'}</span><div>${!t.entry&&!t.cancelled?btn('cancel','Cancel',t.id):''}</div></div>`).join('')||`<div class="emptyRegister"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 5h20v5a2 2 0 0 0 0 4v5H2v-5a2 2 0 0 0 0-4zM15 5v4m0 2v2m0 2v4"/></svg><div><b>No bookings yet</b><small>Names, seats and check-in status will appear here after the first booking.</small></div></div>`}</article>
 <article><h2>Activity log</h2>${e.log.map(l=>`<div class="logLine"><small>${new Date(l.at).toLocaleTimeString()}</small>${esc(l.msg)}</div>`).join('')||'<small>No recent activity.</small>'}</article>`
}

function settings(){return offers()+standEditor()+`<div class="cols"><article><h2>Event controls</h2><div class="row"><b>${e.published?'Public listing':'Unlisted'}</b>${btn('publish',e.published?'Unlist event':'Publish to homepage')}</div><small>Unlisting keeps direct links working. Past events are hidden automatically.</small><hr>${form('edit',details(e)+input('notice','Public announcement',e.notice,'text','maxlength=120'),'Update event')}<small>Only announcements can change during active reservations.</small><hr>${btn('gateKey','Revoke gate link')} ${btn('delete','Delete event')}</article><article><h2>Price editor</h2>${form('price',stand()+input('row','Row · 0 for entire stand',0,'number','required min=0 max=10')+input('price','Price in ₹',1500,'number','required min=0 max=100000'),'Apply price')}<small>Existing holds retain the original price.</small><hr><h2>Block or reopen</h2>${form('block',stand()+`<div class="fields">${input('row','Row',1,'number')}${input('seat','Seat',1,'number')}</div>`,'Toggle availability')}${e.blocked.map(label).join(', ')}</article></div>`}
function scanner(){
 return `<article class="scanBox"><h2>Ticket scanner</h2><p>Select the gate. Scanning a valid ticket checks the guest in immediately.</p>
 ${select('gate','Current gate',[1,2,3,4].map(g=>[g,'Gate '+g]))}
 <div class="row">${btn('camera','Use camera','','primary')}${btn('image','Scan QR image')}<input type="file" hidden accept="image/png,image/jpeg,image/webp" id="qrFile"></div>
 <div id="result" aria-live="polite"></div><video hidden playsinline muted></video><hr>
 ${form('scan',input('code','Or paste ticket code'),'Check in')}</article>`
}
let decoding=false,reader;
async function scan(code){
 const result=$('#result');if(!result||decoding)return;
 decoding=true;stop();result.textContent='Checking ticket…';
 try{
  const r=await api('scan',{code,gate:+$('[name=gate]').value});
  result.innerHTML=`<h2 class="${r.ok?'good':'bad'}">${esc(r.status)}</h2>`;
  if(result.isConnected)$('[name=code]').value=''
 }catch(err){result.textContent='Check-in failed. '+err.message}
 finally{decoding=false}
}
async function loadReader(){
 if(window.jsQR)return;
 await (reader??=new Promise((ok,no)=>{const s=document.createElement('script');s.src='/scanner.js';s.onload=ok;s.onerror=()=>{reader=null;no(Error('Scanner unavailable. Paste the code instead.'))};document.head.append(s)}))
}
function imageScan(){
 const file=$('#qrFile');file.value='';
 file.onchange=async()=>{
  if(!file.files.length)return;
  const result=$('#result');stop();result.textContent='Reading image…';
  try{
   const data=file.files[0];
   if(data.size>10000000)throw Error('Choose a QR image under 10 MB.');
   await loadReader();
   const bitmap=await createImageBitmap(data),canvas=document.createElement('canvas'),scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height));
   const w=canvas.width=Math.max(1,Math.round(bitmap.width*scale)),h=canvas.height=Math.max(1,Math.round(bitmap.height*scale)),ctx=canvas.getContext('2d');
   ctx.drawImage(bitmap,0,0,w,h);bitmap.close();
   const qr=jsQR(ctx.getImageData(0,0,w,h).data,w,h);
   if(!qr)throw Error('No QR found. Crop around the pass code and retry.');
   if(result.isConnected)await scan(qr.data)
  }catch(err){result.textContent=err.message}
 };
 file.click()
}
async function camera(){
 if(stream){stop();return}
 const v=$('video'),result=$('#result');result.textContent='';
 try{
  await loadReader();
  const c=document.createElement('canvas'),ctx=c.getContext('2d',{willReadFrequently:true});
  const current=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'},audio:false});
  if(!v.isConnected){current.getTracks().forEach(t=>t.stop());return}
  stream=current;v.srcObject=current;v.hidden=false;await v.play();
  if(stream!==current)return;
  $('[data-a=camera]').textContent='Stop camera';
  function frame(){
   if(stream!==current)return;
   if(v.readyState>=2&&v.videoWidth){
    c.width=480;c.height=Math.round(480*v.videoHeight/v.videoWidth);ctx.drawImage(v,0,0,c.width,c.height);
    const qr=jsQR(ctx.getImageData(0,0,c.width,c.height).data,c.width,c.height);
    if(qr){scan(qr.data);return}
   }
   setTimeout(frame,180)
  }
  frame()
 }catch{stop();result.textContent='Camera unavailable. Scan a QR image or paste the ticket code.'}
}
window.addEventListener('pagehide',()=>stop());

function stop(){stream?.getTracks().forEach(t=>t.stop());stream=null;if($('video')){$('video').hidden=true;$('[data-a=camera]').textContent='Use camera'}}
function route(t){
 const g=gate(t.i),x=50+100*(g-1),end=80+(t.i%5)*60,y=136-t.r*5;
 pop(`<h2>Gate ${g} → ${t.no}</h2>${standInfo(e.stands[t.i])}<p>Illustrative map only. Follow venue signs for access and safety.</p><svg viewBox="0 0 400 300"><rect width="400" height="300" fill="#0a1723"/><rect x="40" y="12" width="320" height="52" rx="15" fill="#17523c"/><g text-anchor="middle" fill="white"><text x="200" y="44">PITCH</text>${[0,1,2,3,4].map(j=>`<rect x="${55+j*60}" y="78" width="50" height="74" fill="#30495f"/>`).join('')}<path id="path" d="M${x} 254V190H${end}V${y}" stroke="#63f5c0" stroke-width="5" fill="none"/><circle cx="${end}" cy="${y}" r="8" fill="#ffd076"/><text x="${x}" y="280">Gate ${g}</text></g></svg><p>Parking → Gate ${g} → ${t.i>=20?'Lift':'Concourse'} → ${label(t.seat)}</p><small>Example concourse · Food and toilets near A · First aid and exits near B · Water and merchandise near C</small><div class="row">${view(t.seat+'&walk=1','Take me to my seat')}<a class="btn" target="_blank" rel="noreferrer" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(e.venue)}">Maps</a></div>`)
}
const hi=localStorage.ssLang==='hi',tr=k=>hi?({Book:'सीट चुनें',Inbox:'टिकट',Dashboard:'बिक्री',Manage:'प्रबंधन',Gate:'प्रवेश'}[k]||k):k;
$('#language').textContent=hi?'English':'हिन्दी';
$('#language').onclick=()=>{localStorage.ssLang=hi?'en':'hi';location.reload()};
function live(){
 $('#live').innerHTML=[e.notice,e.alert?'Seats released in your waitlisted stand. Check availability.':''].filter(Boolean).map(s=>'<div class="alert">'+esc(s)+'</div>').join('');
 if(!gateMode&&e.own&&tab!=='Checkout')$('#live').innerHTML+=btn('resume','Resume checkout','', 'primary');
 if($('#stats')){const box=$('#stats'),stamp=JSON.stringify([e.records,e.sold,e.held,e.blocked,e.queue,e.log,Math.floor(e.now/30000)]);if(box.stamp!==stamp&&!box.contains(document.activeElement)){box.innerHTML=stats();box.stamp=stamp;searchRegister()}}
 const board=$('#availability');
 if(board){
  const stamp=JSON.stringify([e.sold,e.held,e.blocked,e.stands.map(s=>s.rowPrices)]);
  if(board.lastView!==stamp){
   if(!studio&&!gateMode)drawFanStands();else board.innerHTML=map();
   if(board.lastView&&$('#choice')?.children.length)$('#choice').innerHTML='<small>Availability or prices changed. Find seats again to refresh.</small>';
   board.lastView=stamp
  }
 }
}
function render(){
 stop();
 if(studio)document.body.classList.add('organizerEvent');
 const tabs=studio?['Dashboard','Manage','Sheets','Gate','Book','Inbox']:gateMode?['Gate']:['Book','Inbox'];
 if(e.archived&&!studio&&!gateMode)tab='Inbox';
 if(!tabs.includes(tab)&&(tab!=='Checkout'||!e.own||gateMode))tab=tabs[0];
 $('#stage').innerHTML=`<small>${gateMode?'GATE OPERATIONS':e.admin?'EVENT MANAGEMENT':'SEATZO'} / ${esc(e.category)}</small><h1>${esc(e.title)}</h1><p>${esc(e.venue)} · ${eventDate(e.date)} · ${e.time} IST</p>${gateMode?'':`<div class="row">${btn('share',hi?'फैन लिंक':'Share event')}${e.admin?btn('staff','Gate link'):''}${btn('fav',localStorage['fav'+id]?'★ Saved':'☆ Save event')}${view()}<a class="btn" target="_blank" rel="noreferrer" href="https://www.google.com/search?q=${encodeURIComponent(e.venue+' weather forecast '+e.date)}">Weather ↗</a></div>`}`;
 $('nav').innerHTML=tabs.map(k=>btn('tab',tr(k),k,k===tab?'active':'')).join('');
 if(studio)workspaceNav('nav button');
 if(!studio&&!gateMode){
  document.body.classList.add('boxOffice');fanBanner();
  if(e.archived){$('nav').innerHTML='Archived event · Receipts only';$('.eventTools').replaceChildren()}
 }
 if(tab==='Checkout'&&e.own)checkout();else $('#panel').innerHTML=({Book:book,Inbox:inbox,Dashboard:()=>'<div id="stats"></div>',Sheets:sheets,Gate:scanner,Manage:settings}[tab]||book)();
 if(tab==='Inbox')$('#panel').querySelectorAll('[data-pass]').forEach(async slot=>{
  const t=e.mine.find(ticket=>ticket.id===slot.dataset.pass);
  try{
   const {image}=await api('qr',{order:t.order,ticket:t.id});
   const img=new Image();img.src=image;img.alt='Check-in QR for '+label(t.seat);
   await img.decode();slot.replaceChildren(img)
  }catch{slot.textContent='QR unavailable. Tap Show QR to retry.'}
 });
 bindGuide();live()
}
let seq=0;
async function sync(){const n=++seq,x=await api('view');if(n!==seq)return false;e=x;if(e.admin&&e.sheet?.pairs?.length)localStorage.ssCategories=JSON.stringify(e.sheet.pairs);clock=e.now-Date.now();return true}
async function change(a,d={},next=tab){const r=await api(a,d);await sync();$('dialog').close();tab=next;render();return r}
function tick(){if($('#timer')){const n=Math.max(0,Math.ceil(((e.own?.until||0)-Date.now()-clock)/1000));$('#timer').textContent=Math.floor(n/60)+':'+String(n%60).padStart(2,'0');if(!n){e.own=null;tab='Book';render();note('Hold expired');sync().then(()=>live()).catch(err=>note(err.message))}}}
function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}
const share=(title,url)=>pop(`<h2>${title}</h2><input readonly value="${esc(url)}" onclick="this.select()">${btn('copy','Copy link',url)}`);
async function hold(seats,fromMap=false){
 if(e.own){
  if(e.own.seats.join(',')===seats.join(',')){$('dialog').close();tab='Checkout';render();return}
  if(!confirm('Replace your current seat hold with this selection?'))return;
 }
 const body={seats,replace:e.own?.order};
 if(!fromMap)body.quote=seats.map(k=>{const [i,r]=k.split('-');return e.stands[i].rowPrices[r]});
 try{await change('hold',body,'Checkout');$('#panel').scrollIntoView({block:'start'})}
 catch(err){$('dialog').close();if(await sync()){tab='Book';render()}throw err}
}
async function mail(order){await api('mail',{order});note('Email accepted by provider')}
async function action(a,v){
 if(!studio&&!gateMode&&(a==='pickMode'||a==='fanTier')){
  if(a==='pickMode')fanAssist=v==='group';else fanTier=+v;
  drawFanStands();$('#availability').scrollTop=0;return
 }
 if(a==='breakdown')return breakdown(+v);
 if(a==='ask')return askSeats();
 if(a==='quote'){
 const f=$('[data-form=buy]'),code=f.elements.coupon.value.trim();
 const q=await api('quote',{coupon:code});
 if(code!==f.elements.coupon.value.trim())return;
 f.elements.rate.value=q.discount;f.onchange();note(q.discount+'% applied');return
 }
 if(a==='offline')return offlinePass(e.mine.find(t=>t.id===v));
 if(a==='senderConnect')return connectSender();
 if(a==='senderRefresh')return senderSettings();
 if(a==='senderOff'&&confirm('Stop email delivery?')){await ownerRequest('delivery',{action:'stop'});return senderSettings()}
 if(a==='reloadOrders')return websiteOrders();
 if(a==='cancelOrder'&&confirm('Cancel the entire booking and release its seats?'))return websiteOrders(v);
 if(a==='publish'){await change('publish',{visible:!e.published});note(e.published?'Published':'Removed from homepage')}
 if(a==='refreshSheet'){await sync();render()}
 if(a==='copyScript')await copyScript();
 if(a==='sheetOff'&&confirm('Revoke this connection? Existing sheet records will remain.'))await change(a);
 if(a==='tab'){await sync();tab=v;render();window.scrollTo(0,0)}
 if(a==='resume'){await sync();tab=e.own?'Checkout':'Book';render();if(!e.own)note('This hold expired.')}
 if(a==='stand')return studio||gateMode?grid(+v):enterStand(+v);
 if(a==='hold')await hold(v.split(','));
 if(a==='share')share('Fan access',base);
 if(a==='staff')share('Private gate access',base+'&gate=1#gate='+e.gateKey);
 if(a==='share'||a==='staff'){const r=await api('linkQR',{kind:a==='share'?'fan':'gate'});if($('dialog').open)$('#sheet').insertAdjacentHTML('beforeend','<img src="'+r.image+'" alt="Open on phone">')}
 if(a==='copy'){await navigator.clipboard.writeText(v);$('dialog').close();note('Copied')}
 if(a==='fav'){const k='fav'+id;if(localStorage[k])localStorage.removeItem(k);else localStorage[k]=1;remember();render()}
 if(a==='release')await change(a,{order},'Book');
 
 if(a==='wait'||a==='leave'){await change('wait',{i:+v,leave:a==='leave'});note(a==='wait'?'Watching for released seats':'Left waitlist')}
 if(a==='transfer'){const r=await api(a,{ticket:v});share('One-time transfer',base+'#invite='+r.invite)}
 if(a==='cancel'&&confirm('Cancel this reservation and release the seat?'))await change(a,{ticket:v});
 if(a==='gateKey'&&confirm('Revoke all gate staff links?'))await change(a);
 if(a==='delete'&&confirm('Delete this empty event? Events with reservations can only be unlisted.')){await api(a);const x=saved();delete x[id];localStorage.rooms=JSON.stringify(x);location.href='/admin'}
 const t=e.mine.find(x=>x.id===v);
 if(a==='route')route(t);
 if(a==='qr'){const r=await api('qr',{order:t.order,ticket:v});pop(`<h2>Entry gate ${Number(t.entryGate)}</h2><p>Nearest exit gate ${Number(t.exitGate)}</p><p>${label(t.seat)}</p><img alt="Pass QR" src="${r.image}"><p class="scopeNotice">Seatzo check-in only. Not valid for venue entry.</p><small>${t.code}</small>${btn('copy','Copy code',t.code)}`)}
 if(a==='pdf')download(await api('pdf',{order:v}),'Seatzo-'+v+'.pdf');
 if(a==='mail')await mail(v);
 if(a==='calendar')download(new Blob(['BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Seatzo//Events//EN\r\nBEGIN:VEVENT\r\nUID:'+id+'@seatzo\r\nDTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').split('.')[0]+'Z\r\nDTSTART;TZID=Asia/Kolkata:'+e.date.replaceAll('-','')+'T'+e.time.replace(':','')+'00\r\nSUMMARY:'+e.title.replace(/[\\,;]/g,'\\$&')+'\r\nBEGIN:VALARM\r\nTRIGGER:-PT1H\r\nACTION:DISPLAY\r\nDESCRIPTION:Seatzo\r\nEND:VALARM\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n'],{type:'text/calendar'}),'match.ics');
 if(a==='image')imageScan();if(a==='camera')await camera();
 if(a==='print')print();
 if(a==='csv')download(new Blob(['Order,Name,Stand,Row,Seat,INR,Status\r\n'+e.records.map(t=>[t.order,'"'+t.name.replace(/^\s*[=+\-@]/,"'").replaceAll('"','""')+'"',t.no,t.r+1,t.c+1,t.price,t.entry?'Entered':t.cancelled?'Cancelled':'Active'].join(',')).join('\r\n')]),'reservations.csv')
}
async function send(f){
 const data=new FormData(f),d=Object.fromEntries(data),a=f.dataset.form;
 if(a==='sheetLink'||a==='category'){await change(a,d);if(a==='sheetLink')localStorage.ssSheetUrl=d.url;return}
 if(a==='create'){d.time=d.time.slice(0,5);const r=await api(a,d);location.href='?id='+r.id+'&tab=Dashboard';return}
 if(a==='recommend'){recommend(d);if($('#choice')?.children.length)$('#choice').scrollIntoView({block:'nearest'});return}
 if(a==='manual')return hold(data.getAll('seat'));
 if(a==='buy'){if(!studio&&!practiceDone())return;if(d.coupon&&!+d.rate)return note('Apply your code or clear the field');const r=await change(a,{...d,names:data.getAll('guest'),order,gmailCredential:ticketDelivery.credential()},'Inbox');$('#panel').scrollIntoView({block:'start'});note('Reservation saved · '+ticketDelivery.message(r.emailStatus));return}
 if(a==='scan')return scan(d.code);
 if(a==='promo'||a==='guide')await change(a,d);
 if(a==='price')await change(a,{i:+d.i,r:d.row-1,price:+d.price});
 if(a==='block')await change(a,{seat:[d.i,d.row-1,d.seat-1].join('-')});
 if(a==='edit')await change(a,d);
 if(a==='claim')await change(a,{invite:frag.get('invite'),name:d.name},'Inbox');
 note('Saved')
}
async function run(b,fn){if(b.disabled)return;b.disabled=true;try{await fn()}catch(err){note(err.message||'Try again')}finally{b.disabled=false}}
document.onclick=x=>{const b=x.target.closest('[data-a]');if(b)run(b,()=>action(b.dataset.a,b.dataset.v))};
document.onsubmit=x=>{x.preventDefault();run(x.submitter||x.target,()=>send(x.target))};
(async()=>{
 if(!id)return home();
 await sync();
 if(gateMode&&!e.staff)throw Error('Ask the organizer for a fresh gate link.');
 if(!gateMode)remember();if(e.own&&tab==='Book')tab='Checkout';
 const seats=!studio&&!gateMode&&params.get('seats');
 if(seats){history.replaceState(null,'',base);try{await hold(seats.split(','),true)}catch(x){note(x.message)}}
 render();
 if(frag.has('invite'))pop('<h2>Claim transfer</h2>'+form('claim',input('name','Guest nickname'),'Accept pass'));
 setInterval(tick,1000);
 setInterval(async()=>{if(document.hidden||refreshing||($('dialog').open&&tab!=='Inbox')||!['Book','Dashboard','Inbox'].includes(tab))return;refreshing=true;try{const before=JSON.stringify(e.mine);if(await sync()){if(tab==='Inbox'&&before!==JSON.stringify(e.mine)){if($('dialog').open)$('dialog').close();render()}else live()}}catch(err){note(err.message)}finally{refreshing=false}},4500)
})().catch(x=>$('#stage').textContent=x.message)

// Translate static interface labels only. Preserve names, prices and event data.
if(hi){
 document.documentElement.lang='hi';
 const words={'Create event':'कार्यक्रम बनाएँ','Venue':'स्टेडियम','Date':'तारीख','Time · IST':'समय · IST','Match or concert':'मैच या कार्यक्रम','Create & open dashboard':'बनाएँ और डैशबोर्ड खोलें','On this device':'इस डिवाइस पर','Find adjacent seats':'साथ में सीटें खोजें','People':'लोग','Group budget · ₹':'कुल बजट · ₹','Prioritize':'प्राथमिकता','VIP only':'केवल VIP','Covered / shaded':'छत या छाया','Family section':'परिवार क्षेत्र','Near food':'भोजन के पास','Step-free seating':'बिना सीढ़ी का क्षेत्र','Find best seats':'सीटें खोजें','Availability':'उपलब्धता','Hold for 5 min':'5 मिनट के लिए रोकें','Explore in 3D ↗':'3D में देखें ↗','Preview seat ↗':'सीट से देखें ↗','Confirm reservation':'आरक्षण की पुष्टि करें','Simulated payment':'आरक्षण की पुष्टि करें','Release seats':'सीटें छोड़ें','Delivery':'डिलीवरी','Show QR':'QR दिखाएँ','Calendar':'कैलेंडर','Directions':'रास्ता','Check in':'प्रवेश जाँचें','Current gate':'प्रवेश द्वार','Use camera':'कैमरा खोलें','Seats reserved':'बिके टिकट','Checked in':'प्रवेश हो चुका','Held':'आरक्षित','Available':'उपलब्ध','Occupancy':'भरी सीटें','Cancelled value':'वापसी','Value by tier':'श्रेणी के अनुसार बिक्री','Gate activity':'प्रवेश गतिविधि','Attendee register':'दर्शकों की सूची','Activity log':'गतिविधियाँ','Event controls':'कार्यक्रम प्रबंधन','Price editor':'मूल्य बदलें','Apply price':'मूल्य लागू करें','Update event':'अपडेट करें','Gate scanner':'गेट स्कैनर','Resume checkout':'भुगतान जारी रखें','Events':'कार्यक्रम'};
 const translate=node=>{if(node.nodeType===3){const x=node.data.trim();if(Object.hasOwn(words,x))node.data=node.data.replace(x,words[x])}else if(node.nodeType===1&&!node.matches('script,option,h1'))for(const child of node.childNodes)translate(child)};
 translate(document.body);new MutationObserver(records=>records.forEach(r=>r.addedNodes.forEach(translate))).observe(document.body,{childList:true,subtree:true})
}


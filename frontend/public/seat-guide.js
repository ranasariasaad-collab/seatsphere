// Local seat guide. Questions stay in the browser.
(()=>{
 const launch=document.createElement('button'),panel=document.createElement('dialog');
 launch.id='askSeatzo';launch.title='Ask Seatzo';launch.setAttribute('aria-label',launch.title);
 launch.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 18V7q0-3 3-3h10q3 0 3 3v8q0 3-3 3h-7l-6 4z"/><path d="M8 10h8M8 14h5"/></svg><span>Ask Seatzo</span>';
 $('#rail').append(launch);
 panel.id='seatGuide';panel.setAttribute('aria-label','Ask Seatzo');
 panel.innerHTML='<div class="guideHead"><div><strong>Ask Seatzo</strong><small></small></div><button aria-label="Close seat guide">'+icon('close')+'</button></div><div role="log"></div><div class="ideas"></div><form><input maxlength="160" required aria-label="Ask about seats or tickets" placeholder="Try 2 seats under ₹1500" autocomplete="off"><button aria-label="Send question">'+icon('right')+'</button></form>';
 document.body.append(panel);
 const log=panel.querySelector('[role=log]'),form=panel.querySelector('form'),input=form.querySelector('input');
 let context,busy=false,request=0;
 function say(text,mine=false){
  const el=document.createElement('div');el.className=mine?'mine':'reply';el.textContent=text;log.append(el);
  while(log.children.length>30)log.firstChild.remove();
  log.scrollTop=log.scrollHeight;return el
 }
 function action(parent,label,click){
  const b=document.createElement('button');b.textContent=label;b.onclick=click;parent.append(b);return b
 }
 launch.onclick=()=>{
  if(!S.ev||!$('#loading').hidden)return;
  if(context!==S.ev){
   context=S.ev;log.replaceChildren();
   panel.querySelector('small').textContent=S.st.name+' · '+shortDate(S.date);
   say('What matters most to you? I can check seats by view, price or group size, and help with tickets and gates.')
  }
  panel.showModal();log.scrollTop=log.scrollHeight
 };
 panel.querySelector('button').onclick=()=>panel.close();
 panel.onkeydown=e=>e.stopPropagation();
 panel.onclose=()=>{request++;busy=false;log.querySelector('.pending')?.remove()};
 for(const idea of ['Best view','Cheapest','VIP','Entry & exit','How to book'])action(panel.querySelector('.ideas'),idea,()=>ask(idea));
 form.onsubmit=e=>{e.preventDefault();if(!busy&&input.value.trim()){ask(input.value.trim());input.value=''}};
 async function ask(text){
  if(busy)return;
  say(text,true);
  const q=text.toLowerCase().replace(/,/g,''),sections=context.sections;
  const no=q.match(/(?:section|stand|sec|block)\s*#?\s*(\d+)/)?.[1]||q.match(/^(?:gate\s+)?([123]\d\d)$/)?.[1];
  const section=sections.find(s=>s.no===Number(no));
  if(no&&!section)return say('Choose a section from 101–120, 201–220 or 301–320.');
  if(/gate|entry|exit|entrance/.test(q)){
   const s=section||sections.find(s=>String(s.no)===q.match(/\b[123]\d\d\b/)?.[0]);
   return say((s?'Section '+s.no+' uses Gate '+(1+Math.floor(s.p/5))+'.':'Use the last two digits of your section. 01–05 → Gate 1, 06–10 → Gate 2, 11–15 → Gate 3, 16–20 → Gate 4.')+' Look for blue ENTRY and green EXIT signs inside the 3D stands. At the venue, follow posted signs and staff instructions.')
  }
  if(/login|log in|sign in|sign up/.test(q))return say('Use Log in in the top bar. Choose Google or enter your Seatzo email and password. Never share passwords or login codes in chat.');
  if(/change.*date|choose.*date/.test(q))return say(room?'This event has a fixed date. Return to the listings to choose another event.':'Select the calendar beside Change stadium, then choose a date. Prices and availability depend on your selection.');
  if(/commentary|press box/.test(q))return say('The commentary box is for staff only. Try VIP for a lounge view.');
  if(/refund|cancel|reschedule/.test(q))return say('Check the terms for your event and contact its organiser before changing plans. I can’t change a booking here.');
  if(/how.*(book|buy|select|pay)|booking process/.test(q))return say('Choose a stand, preview a seat and tap Select seat. Use Seat map to add seats in that section, then review the total and continue to checkout.');
  if(/qr|pdf|email|my ticket|download|lost ticket/.test(q))return say('Sign in with the account you booked with and open My tickets. For an event booking, return to that event on the same device to view your pass. Keep your QR code private.');
  if(/wheelchair|accessible|disab/.test(q))return say('This map doesn’t confirm step-free routes or wheelchair spaces. Please confirm accessible seating with the organiser before booking.');
  if(/compar|difference/.test(q))return say('Lower rows bring you closer to play. Upper sidelines give a wider view of the field. VIP suites offer lounge seating. Try a budget or section number for a preview.');
  if(/capacity|where is|location|address/.test(q))return say(S.st.name+' · '+S.st.city+' · Capacity '+S.st.cap.toLocaleString('en-IN'));
  if(!section&&!/seat|view|best|better|cheap|budget|under|price|cost|vip|group|family|together|lower|upper|close|front|aisle|recommend|suggest|available|ticket|₹|stand|near|afford/.test(q))return say('Try “best view”, “3 seats under ₹2000”, “VIP”, “gate for section 106” or “how to book”. I can answer Seatzo questions only.');
  const n=Number(q.match(/(\d+)\s*(?:seats?|people|persons?|tickets?|friends?|together)/)?.[1]||q.match(/group of\s+(\d+)\b/)?.[1]||q.match(/for\s+(\d{1,2})\b/)?.[1]||1);
  if(n<1||n>8)return say('Choose between 1 and 8 seats in one booking.');
  const budget=q.match(/(?:for(?=\s+\d{3,})|₹|rs\.?|inr|under|below|max|budget(?: of)?|up to)\s*(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?)\s*(k)?/);
  const limit=budget?Number(budget[1])*(budget[2]?1000:1)/(/total|overall/.test(q)?n:1):Infinity;
  const cheap=/cheap|lowest|afford|budget/.test(q),front=/near|front|close/.test(q),aisle=/aisle/.test(q);
  const tier=/vip/.test(q)?2:/upper/.test(q)?1:/lower/.test(q)||front?0:null;
  const id=++request;busy=true;
  const wait=say('Checking availability…');wait.classList.add('pending');
  try{
   const event=room?await eventView():null,rows=[];
   for(const s of event?.stands||sections){
    if(section?s.i!==section.i:tier!==null?s.t!==tier:s.t===2)continue;
    s.rowPrices.forEach((price,r)=>{
     if(price>limit)return;
     const angle=Math.abs(Math.cos((s.p+.5)*Math.PI/10));
     const score=cheap?price:front?r*10+angle:angle*8+Math.abs(r-(s.t===2?0:4))*.35+(s.t===1?1:0);
     rows.push({s,r,price,score})
    })
   }
   rows.sort((a,b)=>a.score-b.score||a.price-b.price);
   const checked=new Map();
   for(const {s,r,price} of rows){
    if(id!==request||context!==S.ev||!panel.open)return;
    if(!checked.has(s.i)){
     if(!event&&checked.size>=5)continue;
     const taken=event?[...event.sold,...event.held,...event.blocked].filter(k=>k.startsWith(s.i+'-')).map(k=>k.split('-').slice(1).join('-')):(await api('/event/'+S.st.id+'/'+S.date+'/'+s.i)).taken;
     checked.set(s.i,new Set(taken))
    }
    if(id!==request||context!==S.ev||!panel.open)return;
    const cols=dimOf(s.i)[1],starts=Array.from({length:cols-n+1},(_,i)=>i);
    if(!aisle)starts.sort((a,b)=>Math.abs(2*a+n-cols)-Math.abs(2*b+n-cols));
    const c=starts.find(k=>(!aisle||k===0||k+n===cols)&&Array.from({length:n},(_,j)=>j).every(j=>!checked.get(s.i).has(r+'-'+(k+j))));
    if(c===undefined)continue;
    const why=cheap?'Low price':s.t===2?'Lounge seating':front?'Close to the action':s.z===0?'Side-on field view':s.z===1?'Angled field view':'End-on view';
    const msg=say(why+' · '+s.name+'\nSection '+s.no+' · Row '+(r+1)+' · Seat'+(n>1?'s ':' ')+(c+1)+(n>1?'–'+(c+n):'')+'\n'+money(price*n)+(n>1?' total · '+money(price)+' each':'')+' · Gate '+(1+Math.floor(s.p/5))+'\nAvailable now, not held.'+(n>1?' Select each seat on the map.':''));
    action(msg,'Preview seat '+(c+1)+' →',()=>{if(context!==S.ev)return;panel.close();selectSec(s.i,{r,c})});
    return
   }
   say(!rows.length?'No matching rows. Try a higher budget or another tier.':'No matching seats in the sections checked. Try another section or a smaller group.')
  }catch{if(id===request)say('I couldn’t confirm availability. Please retry or open the seat map.')}
  finally{wait.remove();if(id===request)busy=false;log.scrollTop=log.scrollHeight}
 }
})();
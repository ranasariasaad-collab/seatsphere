'use strict';
const crypto=require('crypto'),QR=require('qrcode'),PDF=require('pdfkit');
const id=()=>crypto.randomBytes(16).toString('hex');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const check=(v,msg='Invalid request')=>{if(!v)throw Object.assign(Error(msg),{demo:true})};
const clean=(v,max=55)=>{check(typeof v==='string'&&v.trim()&&v.length<=max&&!/[\x00-\x1f]/.test(v),'Check text fields');return v.trim()};
const integer=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
const gate=i=>1+Math.floor(i%20/5);
// Portals are at the end of each section. Seats 1-7 are closer to the
// preceding portal in the 14-column bowl. VIP suites use the rear door.
function nearestExitGate({i,c}){
 return i>=40||c>=7?gate(i):gate(i+19)
}
function ticketsPDF(e,items){
 return new Promise((resolve,reject)=>{
 const doc=new PDF({size:'A5',margin:30,info:{Title:'Seatzo reservation',Author:'Seatzo'}}),data=[];
 doc.on('data',d=>data.push(d)).on('end',()=>resolve(Buffer.concat(data))).on('error',reject);
 (async()=>{for(const [i,t] of items.entries()){
 if(i)doc.addPage();
 doc.rect(0,0,420,100).fill('#091e30');
 doc.image(require('node:path').join(__dirname,'../frontend/public/seatzo.png'),28,15,{width:122});
 doc.fillColor('#B3FA55').font('Helvetica-Bold').fontSize(10).text('RESERVATION',290,23,{width:100,align:'right'});
 doc.fillColor('white').fontSize(16).text(e.title,28,49,{width:365,height:45});
 doc.fillColor('#102838').fontSize(13).text(e.venue,28,110,{width:364,height:31,ellipsis:true});
 doc.font('Helvetica').fontSize(11).text(e.date+(e.time?'     /     '+e.time+' IST':''),28,144);
 const gates=[['ENTRY GATE',gate(t.i),'#e3efff','#124789'],['NEAREST EXIT GATE',nearestExitGate(t),'#def7eb','#075844']];
 gates.forEach(([label,number,background,ink],j)=>{
  const x=28+186*j;
  doc.roundedRect(x,164,178,37,6).fill(background);
  doc.fillColor(ink).font('Helvetica-Bold').fontSize(10).text(label,x+10,179,{lineBreak:false});
  doc.fontSize(21).text(String(number),x+142,173,{width:28,align:'center'});
 });
 doc.fillColor('#102838').font('Helvetica-Bold').fontSize(16).text('Stand '+t.no+'     Row '+(t.r+1)+'     Seat '+(t.c+1),28,212);
 doc.fontSize(11).text(t.name+'   |   INR '+t.price+'   |   Preference: '+t.method,28,236,{width:364,height:27,ellipsis:true});
 doc.image(await QR.toBuffer(t.code,{width:480}),114,265,{width:192});
  doc.font('Courier').text(t.code,28,470,{align:'center',width:364});
 doc.font('Helvetica').text(t.extra+'    /    Order '+t.order,28,499);
 doc.fontSize(10).text('Gate numbers follow the 3D map. Follow posted signs at the venue.',28,520);
 doc.text('No payment collected. Not valid for venue entry.',28,535);
 }doc.end()})().catch(reject)
 })
}
module.exports=({app,Q,find,sections,dims,okDate,signedUser,delivery,withInventory})=>{
 app.get('/scanner.js',(_,s)=>s.sendFile(require.resolve('jsqr')));
 // Serialize only public event information. Holds and attendee data stay server-side.
 const start=e=>Date.parse(e.date+'T'+e.time+':00+05:30');
 const expiry=e=>Math.max(Date.now(),start(e))+7*86400000;
 // Existing date-only seats belong to every match on that day. Never copy or reassign them.
 const legacySeats=async e=>(await Q('SELECT sec,seat FROM seats WHERE stadium=? AND event_date=?',[e.stadium,e.date])).map(x=>x.sec+'-'+x.seat);
 const schedule=(event,write)=>withInventory(async db=>{
  const field=k=>process.env.DATABASE_URL?"data::jsonb->>'"+k+"'":"json_extract(data,'$."+k+"')";
  const conflict=await db('SELECT id FROM judge_events WHERE '+field('stadium')+'=? AND '+field('date')+'=? AND '+field('time')+'=? AND id<>? LIMIT 1',[event.stadium,event.date,event.time,event.id]);
  check(!conflict.length,'This stadium already has a match at that date and time. Open the existing event.');
  return write(db)
 });
 let cached=null;
 app.get('/api/events',async(req,res)=>{
  res.set('Cache-Control','no-store');
  try{
   const now=Date.now();
   if(cached&&cached.until>now)return res.json(cached.list);
   const rows=await Q('SELECT id,data FROM judge_events WHERE expires>?',[now]);
   const list=[],legacy=new Map();
   for(const x of await Q('SELECT stadium,event_date,sec,seat FROM seats WHERE event_date>=?',[new Date(now+19800000).toISOString().slice(0,10)])){
    const k=x.stadium+'/'+x.event_date;
    if(!legacy.has(k))legacy.set(k,[]);
    legacy.get(k).push(x.sec+'-'+x.seat)
   }
   for(const row of rows){
    const e=JSON.parse(row.data),venue=find(e.stadium);
    if(e.published!==true||!venue||!(start(e)>now))continue;
    const used=new Set([...(legacy.get(e.stadium+"/"+e.date)||[]),...e.blocked,...e.tickets.filter(t=>!t.cancelled).map(t=>t.seat),...e.holds.filter(h=>h.until>now).flatMap(h=>h.seats)]);
    let price=null;
    for(const s of sections(venue)){
     const [,cols]=dims(s.i);
     s.rowPrices.forEach((normal,r)=>{
      const p=e.prices[s.i+'-'+r]??normal;
      if(price!==null&&price<=p)return;
      for(let c=0;c<cols;c++)if(!used.has([s.i,r,c].join('-'))){price=p;break}
     })
    }
    list.push({id:row.id,title:e.title,stadium:e.stadium,venue:venue.name,city:venue.city,category:e.category||venue.sport,date:e.date,time:e.time,age:!!e.age,available:6080-used.size,price})
   }
   list.sort((a,b)=>start(a)-start(b));
   cached={until:now+4000,list};res.json(list)
  }catch{res.status(503).json({error:'Events unavailable'})}
 });

 const limits=new Map();
 setInterval(()=>limits.clear(),60000).unref();
 app.post(['/api/demo','/api/reservations','/api/admin'],async(req,res)=>{
 const studio=req.path==='/api/admin';
 res.set('Cache-Control','no-store');
 try{
 const b=req.body||{},a=b.action,key=req.get('x-event-key')||req.get('x-demo-key')||'';
 check(/^[a-f0-9]{32}$/.test(key),'Reopen the event');
 let actor=hash(studio?'studio:'+key:key);const ip=req.ip+':'+a;
 check(['wallet','guide','promo','quote','owned','create','publish','view','hold','release','buy','cancel','transfer','claim','scan','edit','price','block','wait','pdf','mail','qr','delete','gateKey','linkQR','sheetLink','sheetOff','sheetRead','sheetAck','category'].includes(a));
 const count=(limits.get(ip)||0)+1;limits.set(ip,count);
 check(count<=({create:8,mail:4,pdf:30,scan:60,view:500}[a]||100),'Try again in one minute');
 // Signed-in orders, claims and holds use only the authenticated account.
 // Guest reservations stay with the original browser when signed out.
 if(!studio&&req.headers.authorization&&!['scan','sheetRead','sheetAck'].includes(a)){
  try{const u=await signedUser(req.headers.authorization.slice(7));actor=hash('account:'+u.id)}
  catch{return res.status(401).json({error:'Sign in again before continuing.'})}
 }
 const holder=actor,owns=t=>t.owner===holder;
 if(a==='wallet'){
  const result=[];
  const rows=await Q('SELECT data,expires FROM judge_events WHERE data LIKE ?',['%'+holder+'%']);
  for(const row of rows){
   const event=JSON.parse(row.data);
   for(const t of event.tickets){
    if(t.cancelled||!owns(t))continue;
    result.push({archived:+row.expires<=Date.now(),event:event.id,title:event.title,venue:event.venue,date:event.date,time:event.time,
     id:t.id,order:t.order,no:t.no,r:t.r,c:t.c,name:t.name,price:t.price,entry:!!t.entry,at:t.at,...module.exports.ticketGates(t)})
   }
  }
  return res.json(result.sort((x,y)=>y.at-x.at))
 }
 const settings=()=>{check(okDate(b.date)&&new Date(b.date).toISOString().slice(0,10)===b.date&&/^([01]\d|2[0-3]):[0-5]\d$/.test(b.time),'Choose a valid future date and time');
 return {title:clean(b.title),date:b.date,time:b.time,notice:b.notice?clean(b.notice,120):'',age:!!b.age}};
 if(a==='owned'){
 check(studio);
 const field=k=>process.env.DATABASE_URL?"data::jsonb->>'"+k+"'":"json_extract(data,'$."+k+"')";
 const rows=await Q("SELECT id,"+field('title')+" AS title FROM judge_events WHERE expires>? ORDER BY expires DESC",[Date.now()]);
 return res.json(Object.fromEntries(rows.map(r=>[r.id,r.title])))
 }
 if(a==='create'){
 check(studio,'Event creation is only available in the organizer portal');
 const st=find(b.stadium);check(st);
 const e={...settings(),published:true,category:b.category?clean(b.category,60):st.sport,id:id(),admin:actor,gate:id(),stadium:st.id,venue:st.name,created:Date.now(),prices:{},blocked:[],holds:[],tickets:[],log:[],wait:[],alerts:[]};
 check(start(e)>Date.now(),'Choose an upcoming event time in IST');
 await schedule(e,db=>db('INSERT INTO judge_events(id,rev,data,expires) VALUES(?,0,?,?)',[e.id,JSON.stringify(e),expiry(e)]));cached=null;
 return res.json({id:e.id})
 }
 check(typeof b.id==='string'&&/^[a-f0-9]{32}$/.test(b.id));
 for(let retry=0;retry<8;retry++){
 const now=Date.now(),[row]=await Q('SELECT * FROM judge_events WHERE id=?',[b.id]);
 const archived=row&&+row.expires<=now;
 check(!archived||['pdf','view'].includes(a),'This event is archived. Download your receipt from My tickets.');
 check(row,'Event expired or unavailable');
 const e=JSON.parse(row.data),admin=studio,staff=admin||key===e.gate;
 // The server requires an active owner session for every studio request.
 const stands=sections(find(e.stadium));
 for(const s of stands){s.guide=e.guides?.[s.i]||null;s.rowPrices=s.rowPrices.map((p,r)=>e.prices[s.i+'-'+r]??p);s.price=Math.min(...s.rowPrices)}
 e.holds=e.holds.filter(h=>h.until>now);
 const active=e.tickets.filter(t=>!t.cancelled),held=e.holds.flatMap(h=>h.seats);
 const legacy=['view','hold','buy','block','release','cancel','wait'].includes(a)?await legacySeats(e):[];
 const sold=[...new Set([...legacy,...active.map(t=>t.seat)])];
 const busy=[...sold,...held,...e.blocked];
 const own=e.holds.find(h=>h.owner===actor);
 const ticket=e.tickets.find(t=>t.id===b.ticket);
 const validSeat=k=>{check(typeof k==='string'&&/^(0|[1-9]\d?)-(0|[1-9])-(0|[1-9]\d?)$/.test(k));const [i,r,c]=k.split('-').map(Number);check(i<60&&r<dims(i)[0]&&c<dims(i)[1]);return {i,r,c}};
 const audit=msg=>{e.log.unshift({at:now,msg});e.log.length=Math.min(100,e.log.length)};
 const mine=e.tickets.filter(owns);
 const mailReady=!!(process.env.RESEND_API_KEY&&process.env.DEMO_FROM);
 let out={};
 if(a==='view'){
 const {title,date,time,venue,stadium,notice,age}=e;
 const summary={archived,legacy, published:e.published===true,category:e.category||find(e.stadium).sport,title,date,time,venue,stadium,notice,age,admin,staff,sold,held,blocked:e.blocked,stands,own,mine:mine.map(t=>({...t,archived,...module.exports.ticketGates(t)})),now,mailReady,expires:+row.expires,waiting:e.wait.find(w=>w.owner===actor),alert:e.alerts.includes(actor)};
 if(admin)Object.assign(summary,{promo:e.promo,sheet:e.sheet,gateKey:e.gate,records:e.tickets.map(({code,owner,invite,...t})=>t),log:e.log,queue:e.wait.length});
 return res.json(summary)
 }
 if(a==='guide'){
 check(admin&&integer(+b.i,0,59),'Organizer access required');
 const field=(k,n)=>String(b[k]||'').trim().slice(0,n);
 e.guides||={};
 const data={title:field('title',65),directions:field('directions',200),perks:field('perks',160),warning:field('warning',140)};
 for(const k of ['access','family','food','shade'])data[k]=b[k]==='on'||b[k]===true;
 e.guides[+b.i]=Object.values(data).some(Boolean)?data:null;
 audit('Updated stand '+stands[+b.i].no)
 }
 if(a==='promo'){
 check(admin,'Organizer access required');
 const code=String(b.code||'').trim().toUpperCase();
 check(!code||(/^[A-Z0-9]{3,16}$/.test(code)&&integer(+b.percent,1,90)),'Invalid promotion');
 e.promo=code?{code,percent:+b.percent}:null;audit(code?'Promotion updated':'Promotion disabled')
 }
 const reduction=()=>{
 if(!b.coupon)return 0;
 check(e.promo&&String(b.coupon).trim().toUpperCase()===e.promo.code,'Promotion invalid or expired');
 return e.promo.percent
 };
 if(a==='quote'){check(own,'Hold expired');return res.json({discount:reduction()})}
 if(a==='sheetLink'){
 check(admin,'Organizer access required');
 e.sheet={key:id(),url:clean(b.url,280),synced:0,revision:-1};
 check(/^https:\/\/docs\.google\.com\/spreadsheets\/d\/[a-zA-Z0-9_-]{20,120}\/edit(?:[?#][a-zA-Z0-9_?=&.#%-]*)?$/.test(e.sheet.url),'Paste a Google Sheets edit link');
 audit('Sheets access created');
}
if(a==='sheetOff'){check(admin);delete e.sheet;audit('Sheets access revoked')}
if(a==='category'){check(admin);e.category=b.value?clean(b.value,60):'';audit('Venue category updated')}
if(a==='sheetRead'||a==='sheetAck'){
 check(e.sheet&&key===e.sheet.key,'Sheets access revoked');
 if(a==='sheetRead'){
 const rows=[['Ticket ID','Order','Event','Stadium','Category','Date','Stand','Row','Seat','Guest','Amount INR','Payment preference','Status','Booked UTC','Entry UTC','Cancelled UTC','Reservation value INR','Extras']];
 const stamp=t=>t?new Date(t).toISOString():'';
 for(const t of e.tickets)rows.push([t.id,t.order,e.title,e.venue,e.category||find(e.stadium).sport,e.date,t.no,t.r+1,t.c+1,t.name,t.price,t.method,t.cancelled?'Cancelled':t.entry?'Entered':'Confirmed',stamp(t.at),stamp(t.entry),stamp(t.cancelled),t.cancelled?0:t.price,t.extra]);
 return res.json({rows,revision:row.rev});
 }
 check(integer(b.revision,0,row.rev)&&Array.isArray(b.pairs)&&b.pairs.length<=60);
 const pairs=b.pairs.map(r=>{check(Array.isArray(r));return [clean(r[0],60),clean(r[1],60)]});
 e.sheet.synced=now;e.sheet.revision=b.revision;e.sheet.pairs=pairs;
 const matched=pairs.find(r=>r[0].toLowerCase()===e.venue.toLowerCase());
 if(matched)e.category=matched[1];
}


if(a==='linkQR'){
 check(b.kind==='fan'||admin&&b.kind==='gate');
 const link=process.env.BASE_URL||process.env.RENDER_EXTERNAL_URL||'http://localhost:'+(process.env.PORT||3000);
 return res.json({image:await QR.toDataURL(link.replace(/\/$/,'')+'/events?id='+e.id+(b.kind==='gate'?'&gate=1#gate='+e.gate:''),{width:340})})
 }
 if(a==='gateKey'){check(admin);e.gate=id();audit('Gate link rotated')}
 if(a==='delete'){
  check(admin);
  check(!e.tickets.length&&!e.holds.length,'This event has bookings or holds. Unlist it to preserve receipts.');
  const removed=await Q('DELETE FROM judge_events WHERE id=? AND rev=? RETURNING id',[b.id,row.rev]);
  if(!removed.length)continue;
  cached=null;return res.json({})
 }
 if(a==='publish'){check(admin&&typeof b.visible==='boolean');if(b.visible)check(start(e)>now,'Choose a future time first');e.published=b.visible;audit(b.visible?'Listed on homepage':'Removed from homepage')}
 if(a==='edit'){check(admin);const next=settings();if(next.date!==e.date||next.time!==e.time)check(start(next)>now,'Choose an upcoming event time in IST');check(!e.tickets.length&&!e.holds.length||next.date===e.date&&next.time===e.time&&next.age===e.age&&next.title===e.title,'Only announcements can change after reservations begin');Object.assign(e,next);audit('Event updated')}
 if(a==='block'){check(admin);validSeat(b.seat);check(!sold.includes(b.seat)&&!held.includes(b.seat),'Already reserved');e.blocked=e.blocked.includes(b.seat)?e.blocked.filter(k=>k!==b.seat):e.blocked.concat(b.seat);audit('Seat availability updated '+b.seat)}
 if(a==='price'){check(admin&&integer(b.price,0,100000)&&integer(b.i,0,59)&&integer(b.r,-1,dims(b.i)[0]-1));for(let r=0;r<dims(b.i)[0];r++)if(b.r===-1||b.r===r)e.prices[b.i+'-'+r]=b.price;audit('Stand '+stands[b.i].no+' price INR '+b.price)}
 if(a==='wait'){check(integer(b.i,0,59));e.wait=e.wait.filter(w=>w.owner!==actor);e.alerts=e.alerts.filter(x=>x!==actor);if(!b.leave)e.wait.push({owner:actor,i:b.i})}
 if(a==='hold')check(start(e)>now,'Booking has closed for this event.');
 if(a==='hold'&&own)check(b.replace===own.order,'A hold is already active. Resume it first.');
 if(a==='release'&&own)check(b.order===own.order,'Hold changed. Refresh before releasing.');
 if(a==='release'||a==='hold')e.holds=e.holds.filter(h=>h.owner!==actor);
 if(a==='hold'){
 const seats=b.seats;
 check(Array.isArray(seats)&&seats.length>=1&&seats.length<=8&&new Set(seats).size===seats.length,'Select 1 to 8 seats');
 check(mine.filter(t=>!t.cancelled).length+seats.length<=8,'Eight active tickets per account or guest per event');
 check(e.holds.length<100,'Too many simultaneous holds. Please retry shortly.');
 const prices=seats.map(k=>{const {i,r}=validSeat(k);check(!busy.includes(k)||own?.seats.includes(k),'Seat just reserved. Choose another.');return stands[i].rowPrices[r]});
 if(b.quote!==undefined)check(Array.isArray(b.quote)&&prices.length===b.quote.length&&prices.every((p,j)=>p===b.quote[j]),'Ticket prices changed. Review your seats again.');
 out={seats,prices,owner:actor,until:Math.min(now+300000,start(e)),order:id().slice(0,12)};e.holds.push(out)
 }
 if(a==='buy'){
 const old=mine.filter(t=>t.order===b.order);
 if(old.length)return res.json({order:b.order});
 check(own&&own.order===b.order,'Hold expired. Choose seats again.');
 check(start(e)>now,'Booking has closed for this event.');
 check(mine.filter(t=>!t.cancelled).length+own.seats.length<=8,'Eight active tickets per account or guest per event');
 check(!own.seats.some(k=>sold.includes(k)||e.blocked.includes(k)),'Seat already reserved. Choose another.');
 check(Array.isArray(b.names)&&b.names.length===own.seats.length);
 check(['UPI','Card','Bank','Split'].includes(b.method));
 check(!e.age||b.verified===true||b.verified==='on','Confirm each attendee is 18 or older');
 check(!b.comp||admin);
 const discount=reduction();
 check(!discount||discount===+b.rate,'Apply the code again before confirming');
 const extras=(b.food?150:0)+(b.park?100:0);
 const extra=[b.food?'Snack box':'',b.park?'Parking':''].filter(Boolean).join(' + ')||'Seat reservation';
 own.seats.forEach((seat,j)=>{
 const {i,r,c}=validSeat(seat),name=clean(b.names[j],30);
 check(!/\d/.test(name),'Use a nickname without numbers. Do not enter ID details.');
 e.tickets.push({id:id(),order:own.order,owner:holder,seat,i,r,c,no:stands[i].no,name,discount,price:b.comp?0:Math.round(own.prices[j]*(100-discount)/100)+(j?0:extras),extra:j?'Seat reservation':extra,method:b.comp?'Guest':b.method,verified:!!b.verified,code:e.id.slice(0,8)+'-'+id(),at:now})
 });
 e.holds=e.holds.filter(h=>h!==own);audit('Confirmed '+own.order+' • '+own.seats.length+' seats');out={order:own.order}
 }
 if(a==='cancel'||a==='transfer'){
 check(ticket&&(owns(ticket)||admin)&&!ticket.cancelled&&!ticket.entry,'Invalid or used pass');
 if(a==='cancel'){ticket.cancelled=now;delete ticket.invite;audit('Cancelled INR '+ticket.price+' • '+ticket.order)}
 else{check(owns(ticket));ticket.invite=id();out={invite:ticket.invite};audit('Transfer requested')}
 }
 if(a==='claim'){
 const t=active.find(x=>x.invite&&x.invite===b.invite);
 check(t&&!t.entry&&!owns(t)&&!e.age&&mine.filter(x=>!x.cancelled).length+(own?.seats.length||0)<8,'Invalid transfer or restricted event');
 t.owner=holder;t.name=clean(b.name,30);check(!/\d/.test(t.name));t.verified=false;delete t.invite;t.code=e.id.slice(0,8)+'-'+id();audit('Transfer completed • previous code revoked')
 }
 if(a==='scan'){
 check(staff&&integer(b.gate,1,4),'Gate access required');
 const code=clean(b.code,100),t=e.tickets.find(x=>x.code===code);
 if(!t||t.cancelled)return res.json({status:/^[a-f0-9]{8}-[a-f0-9]{32}$/.test(code)&&!code.startsWith(e.id.slice(0,8))?'Wrong event':'Invalid or cancelled',ok:false});
 if(t.entry){out={status:'Duplicate entry',ok:false};audit('Duplicate scan • '+t.order)}
 else if(gate(t.i)!==b.gate)return res.json({status:'Go to gate '+gate(t.i),ok:false});
 else{t.entry=now;out={status:'Entry allowed • '+t.no+' / R'+(t.r+1)+' / S'+(t.c+1),ok:true};audit('Checked in • '+t.order)}
 }
 if(a==='pdf'||a==='mail'||a==='qr'){
 const items=mine.filter(t=>!t.cancelled&&t.order===b.order);
 check(items.length,'No active tickets');
 if(a==='qr'){check(items.includes(ticket)&&!ticket.entry,'Ticket already checked in');return res.json({image:await QR.toDataURL(ticket.code,{width:320})})}
 const pdf=await ticketsPDF(e,items);
 if(a==='pdf')return res.type('pdf').send(pdf);
 check(mailReady,'Email delivery is unavailable. Download your PDF.');
 let user;try{user=await signedUser((req.headers.authorization||'').slice(7))}catch{}
 check(user?.id,'Sign in with Google first');
 const [contact]=await Q('SELECT users.email FROM users JOIN google_accounts ON users.id=google_accounts.uid WHERE users.id=?',[user.id]);
 check(contact?.email,'A linked Google account is required');
 const sent=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+process.env.RESEND_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({from:process.env.DEMO_FROM,to:[contact.email],subject:'Your Seatzo reservation',text:'Your reservation is attached. No payment was collected. This PDF is not valid for venue entry.',attachments:[{filename:'Seatzo.pdf',content:pdf.toString('base64')}]})});
 check(sent.ok,'Email unavailable. Download the PDF.');return res.json({sent:true})
 }
 for(const w of [...e.wait]){
 const after=[...legacy,...e.blocked,...e.holds.flatMap(h=>h.seats),...e.tickets.filter(t=>!t.cancelled).map(t=>t.seat)];
 if(busy.some(k=>k.startsWith(w.i+'-')&&!after.includes(k))){e.alerts.push(w.owner);e.wait=e.wait.filter(x=>x!==w)}
 }
 // Optimistic compare-and-swap serializes holds, sales and check-ins across processes.
 const until=(a==='edit'||a==='publish')&&e.published?expiry(e):row.expires;
 const saveEvent=db=>db('UPDATE judge_events SET data=?,expires=?,rev=rev+1 WHERE id=? AND rev=? RETURNING rev',[JSON.stringify(e),until,b.id,row.rev]);
 const saved=await (a==='edit'?schedule(e,saveEvent):saveEvent(Q));
 if(saved.length){cached=null;if(a==='buy')out.emailStatus=await delivery.enqueue(req,e.id,out.order,holder);return res.json(out)}
 }
 res.status(409).json({error:'Event busy. Retry.'})
 }catch(err){if(!err.demo)console.error(err.message);res.status(err.demo?400:500).json({error:err.demo?err.message:'Could not complete action'})}
 });
};


module.exports.ticketsPDF=ticketsPDF;
module.exports.ticketGates=t=>({entryGate:gate(t.i),exitGate:nearestExitGate(t)});

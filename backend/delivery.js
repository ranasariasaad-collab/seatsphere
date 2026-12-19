'use strict';
const crypto=require('crypto'),fs=require('fs'),path=require('path');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const random=()=>crypto.randomBytes(32).toString('hex');
const ttl=48*3600000;
const schema=[
 'CREATE TABLE IF NOT EXISTS mail_sender(id INTEGER PRIMARY KEY,token TEXT,seen BIGINT,quota INTEGER)',
 'CREATE TABLE IF NOT EXISTS ticket_outbox(id TEXT PRIMARY KEY, room TEXT, reference TEXT, holder TEXT, recipient TEXT, created BIGINT, lease BIGINT, attempt INTEGER, receipt TEXT, state TEXT)',
 'CREATE INDEX IF NOT EXISTS ticket_pending ON ticket_outbox(state,lease,created)'
];
function setup({app,Q,A,auth,signedUser,googleClient,clientId,BASE,find,sections,pdf}){
 async function destination(req){
  if(req.body?.gmailCredential){
   try{
    const payload=(await googleClient.verifyIdToken({idToken:req.body?.gmailCredential,audience:clientId})).getPayload();
    if(payload?.sub&&payload.email_verified===true&&/^[a-z0-9.+_-]+@gmail\.com$/i.test(payload.email))return payload.email.toLowerCase()
   }catch{}
   return null
  }
  let user=req.u;
  if(!user&&req.headers.authorization)try{user=await signedUser(req.headers.authorization.slice(7))}catch{}
  if(!user)return null;
  const [row]=await Q('SELECT users.email FROM users JOIN google_accounts ON users.id=google_accounts.uid WHERE users.id=?',[user.id]);
  return row?.email||null
 }
 async function enqueue(req,room,reference,holder){
  try{
   const [sender]=await Q('SELECT seen,quota FROM mail_sender WHERE id=1');
   if(!sender||+sender.seen<=Date.now()-15*60000||+sender.quota<=0)return 'download';
   const recipient=await destination(req);
   if(!recipient)return 'download';
   const key=hash(JSON.stringify([room,reference,holder]));
   await Q("INSERT INTO ticket_outbox(id,room,reference,holder,recipient,created,lease,attempt,state) VALUES(?,?,?,?,?,?,0,0,'pending') ON CONFLICT(id) DO NOTHING",[key,room,reference,holder,recipient,Date.now()]);
   const [job]=await Q('SELECT state FROM ticket_outbox WHERE id=?',[key]);
   return job?.state||'download'
  }catch(err){console.warn('Ticket email could not be queued');return 'download'}
 }
 const seatCode=(id,seat)=>BASE+'/?booking='+encodeURIComponent(id)+'&seat='+seat;
 app.get('/api/bookings/:id/qr/:seat',auth,A(async(req,res)=>{
  const {id,seat}=req.params;
  const [row]=await Q('SELECT b.id FROM bookings b JOIN seats s ON s.booking_id=b.id WHERE b.id=? AND b.user_id=? AND s.seat=?',[id,req.u.id,seat]);
  res.set('Cache-Control','private, no-store');
  if(!row)return res.status(404).json({error:'Seat reservation unavailable'});
  res.json({image:await require('qrcode').toDataURL(seatCode(row.id,seat),{width:480,margin:4})})
 }));
 async function attachment(j){
  if(j.room){
   const [row]=await Q('SELECT data FROM judge_events WHERE id=? AND expires>?',[j.room,Date.now()]);
   if(!row)return null;
   const e=JSON.parse(row.data);
   const items=e.tickets.filter(t=>t.order===j.reference&&t.owner===j.holder&&!t.cancelled);
   return items.length?pdf(e,items):null
  }
  const [b]=await Q('SELECT * FROM bookings WHERE id=? AND user_id=? AND EXISTS(SELECT 1 FROM seats WHERE booking_id=bookings.id)',[j.reference,j.holder]);
  if(!b)return null;
  const stand=sections(find(b.stadium))[b.sec];
  const items=JSON.parse(b.seats).map((s,i)=>{
   const [r,c]=s.split('-').map(Number);
   return {i:b.sec,no:stand.no,r,c,name:'Guest '+(i+1),price:stand.rowPrices[r],method:b.method,order:b.id,extra:'Seat reservation',code:seatCode(b.id,s)}
  });
  return pdf({title:'Stadium reservation',venue:b.stadium_name,date:b.event_date,time:''},items)
 }
 app.get('/api/ticket-address',A(async(req,res)=>{
  const [sender]=await Q('SELECT seen,quota FROM mail_sender WHERE id=1');
  res.set('Cache-Control','no-store').json({address:await destination(req),connected:!!sender&&+sender.quota>0&&+sender.seen>Date.now()-15*60000})
 }));
 app.get('/api/bookings/:id/pdf',auth,A(async(req,res)=>{
  const file=await attachment({holder:req.u.id,reference:req.params.id});
  if(!file)return res.status(404).json({error:'Reservation no longer available'});
  res.set('Cache-Control','private, no-store').type('pdf').send(file)
 }));
 // Mounted after the admin middleware. Keys are returned only once and stored as hashes.
 app.post('/api/admin/delivery',A(async(req,res)=>{
  if(req.body.action==='connect'){
   const token=random();
   await Q('INSERT INTO mail_sender(id,token,seen,quota) VALUES(1,?,0,0) ON CONFLICT(id) DO UPDATE SET token=excluded.token,seen=0,quota=0',[hash(token)]);
   return res.json({script:fs.readFileSync(path.join(__dirname,'sender.gs'),'utf8').replace('PRIVATE_TOKEN',token).replace('SERVICE_URL',BASE+'/api/ticket-dispatch')})
  }
  if(req.body.action==='stop')await Q('DELETE FROM mail_sender WHERE id=1');
  const [sender]=await Q('SELECT seen,quota FROM mail_sender WHERE id=1');
  const counts=await Q('SELECT state,COUNT(*) AS n FROM ticket_outbox WHERE created>? GROUP BY state',[Date.now()-ttl]);
  res.json({sender,counts:Object.fromEntries(counts.map(r=>[r.state,+r.n]))})
 }));
 app.post('/api/ticket-dispatch',A(async(req,res)=>{
  res.set('Cache-Control','no-store');
  const [sender]=await Q('SELECT token FROM mail_sender WHERE id=1');
  if(!sender||sender.token!==hash(req.get('X-Delivery-Key')||''))return res.sendStatus(403);
  const {action,id,receipt,quota}=req.body||{},now=Date.now();
  if(action==='ack'){
   await Q("UPDATE ticket_outbox SET state='sent',recipient=NULL,receipt=NULL WHERE id=? AND receipt=? AND state='pending'",[id,receipt]);
   return res.json({ok:true})
  }
  if(action!=='pull'||!Number.isInteger(quota)||quota<0)return res.sendStatus(400);
  await Q('UPDATE mail_sender SET seen=?,quota=? WHERE id=1',[now,quota]);
  if(quota===0)return res.json({idle:true});
  for(let i=0;i<6;i++){
   const [j]=await Q("SELECT * FROM ticket_outbox WHERE state='pending' AND lease<=? AND created>? ORDER BY created LIMIT 1",[now,now-ttl]);
   if(!j)break;
   const proof=random();
   const locked=await Q("UPDATE ticket_outbox SET lease=?,receipt=?,attempt=attempt+1 WHERE id=? AND state='pending' AND lease<=? RETURNING id",[now+600000,proof,j.id,now]);
   if(!locked.length)continue;
   const data=await attachment(j);
   if(!data){await Q("UPDATE ticket_outbox SET recipient=NULL,state='void' WHERE id=?",[j.id]);continue}
   return res.json({id:j.id,receipt:proof,to:j.recipient,reference:j.reference,pdf:data.toString('base64')})
  }
  res.json({idle:true})
 }));
 setInterval(()=>Q('DELETE FROM ticket_outbox WHERE created<?',[Date.now()-ttl]).catch(()=>{}),3600000).unref();
 return {enqueue}
}
module.exports={schema,setup};


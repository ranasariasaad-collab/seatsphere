const express=require('express'),path=require('path'),fs=require('fs'),bcrypt=require('bcryptjs'),jwt=require('jsonwebtoken'),crypto=require('crypto');
const PORT=process.env.PORT||3000,BRAND='Seatzo',PROD=process.env.NODE_ENV==='production';
if(PROD&&!process.env.JWT_SECRET)throw new Error('Set JWT_SECRET');
const SECRET=process.env.JWT_SECRET||'dev-secret-change-me',BASE=(process.env.BASE_URL||process.env.RENDER_EXTERNAL_URL||`http://localhost:${PORT}`).replace(/\/$/,'');
const DEV_OTP=process.env.OTP_DEV==='true'||(!PROD&&!process.env.SMS_PROVIDER),DEMO=process.env.DEMO_SOLD!=='false'; // DEMO_SOLD=false → no fake sold seats
// ---------- database: Postgres when DATABASE_URL is set (hosting), otherwise SQLite file (localhost) ----------
let Q,withInventory;
if(process.env.DATABASE_URL){const{Pool}=require('pg'),pool=new Pool({connectionString:process.env.DATABASE_URL,ssl:/localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL)?false:{rejectUnauthorized:false}});
 const run=client=>async(s,p=[])=>{let i=0;return(await client.query(s.replace(/\?/g,()=>'$'+ ++i),p)).rows};
 Q=run(pool);
 // Serialize scheduling and standalone bookings across Render instances.
 withInventory=async fn=>{
  const client=await pool.connect();
  try{
   await client.query('BEGIN');
   await client.query('SELECT pg_advisory_xact_lock(738201,1)');
   const result=await fn(run(client));
   await client.query('COMMIT');
   return result
  }catch(error){await client.query('ROLLBACK');throw error}
  finally{client.release()}
 }
}
else{const f=process.env.DB_FILE||path.join(__dirname,'..','seatsphere.db');let D;try{D=new(require('node:sqlite').DatabaseSync)(f)}catch{D=require('better-sqlite3')(f)}D.exec('PRAGMA journal_mode=WAL');
 Q=async(s,p=[])=>(/^\s*select/i.test(s)||/RETURNING (rev|id)$/i.test(s))?D.prepare(s).all(...p):(D.prepare(s).run(...p),[]);
 let queue=Promise.resolve();
 withInventory=fn=>{
  const result=queue.then(async()=>{
   D.exec('BEGIN IMMEDIATE');
   try{const value=await fn(Q);D.exec('COMMIT');return value}
   catch(error){D.exec('ROLLBACK');throw error}
  });
  queue=result.catch(()=>{});
  return result
 }
}
const init=async()=>{for(const s of[...require('./delivery').schema,
 'CREATE TABLE IF NOT EXISTS judge_events(id TEXT PRIMARY KEY,rev INTEGER,data TEXT,expires BIGINT)',
 'CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,name TEXT NOT NULL,email TEXT UNIQUE,phone TEXT UNIQUE,hash TEXT)',
 'CREATE TABLE IF NOT EXISTS seatzo_admin_credentials(id TEXT PRIMARY KEY,password_hash TEXT NOT NULL)',
 'CREATE TABLE IF NOT EXISTS google_accounts(subject TEXT PRIMARY KEY,uid TEXT UNIQUE NOT NULL REFERENCES users(id))',
 'CREATE TABLE IF NOT EXISTS bookings(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,stadium TEXT NOT NULL,stadium_name TEXT,addr TEXT,event_date TEXT NOT NULL,sec INTEGER NOT NULL,sec_name TEXT,seats TEXT NOT NULL,total INTEGER NOT NULL,method TEXT,last4 TEXT,booked_at TEXT)',
 'CREATE TABLE IF NOT EXISTS seats(stadium TEXT,event_date TEXT,sec INTEGER,seat TEXT,booking_id TEXT,PRIMARY KEY(stadium,event_date,sec,seat))','CREATE INDEX IF NOT EXISTS seats_booking_idx ON seats(booking_id)']) await Q(s)};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const slug=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const stadiums=require('./stadiums').map(r=>{const[name,city,country,sport,cap,addr]=r.split('|'),IN=country==='India';return{id:slug(name),name,city,country,sport,cap:+cap,addr,base:IN?(sport==='cricket'?900:500):(sport==='cricket'?2500:3500)}});
// sections: 0-19 lower tier (front), 20-39 upper tier, 40-59 VIP suites. Front/sideline & VIP cost more.
const N=20,TOT=3*N,ZN=['Sideline','Corner','End'],MUL=[[2.8,2,1.5],[1.2,1.1,1]],dims=i=>i>=2*N?[3,8]:[10,14];
const zone=p=>{const s=Math.abs(Math.sin((p+.5)/N*2*Math.PI));return s>.75?0:s>.4?1:2};
const rawSections=st=>Array.from({length:TOT},(_,i)=>{const p=i%N;if(i>=2*N)return{i,t:2,p,z:0,no:300+p+1,name:'VIP Suite',price:Math.round(st.base*6/10)*10};const t=i<N?0:1,z=zone(p);return{i,t,p,z,no:(t?200:100)+p+1,name:`${t?'Upper Tier':'Lower Front'} ${ZN[z]}`,price:Math.round(st.base*MUL[t][z]/10)*10}});
// Row 1 is pitch-side. Use one schedule for the seat map and reservation.
const sections=st=>rawSections(st).map(sec=>{
 const rows=dims(sec.i)[0];
 const rowPrices=Array.from({length:rows},(_,r)=>Math.round(sec.price*(1+.20*(rows-1-r)/(rows-1))/10)*10);
 return {...sec,rowPrices}
});
const seatPrice=(sc,r)=>sc.rowPrices[r];
// Pick a stable fifth of each demo section. Adjacent seat numbers must not sell out a whole block.
const taken=async(sid,date,i)=>{const t=new Set,[R,C]=dims(i);
 if(DEMO){
  const seats=Array.from({length:R*C},(_,n)=>Math.floor(n/C)+'-'+n%C);
  let seed;
  for(let n=0;n<Math.round(R*C/5);n++){
   if(n%32===0)seed=crypto.createHash('sha256').update([sid,date,i,n].join('|')).digest();
   const j=n+Math.floor(seed[n%32]/256*(seats.length-n));
   [seats[n],seats[j]]=[seats[j],seats[n]];
   t.add(seats[n]);
  }
 }
 (await Q('SELECT seat FROM seats WHERE stadium=? AND event_date=? AND sec=?',[sid,date,i])).forEach(x=>t.add(x.seat));return t};
const find=id=>stadiums.find(s=>s.id===id),okDate=d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&typeof d==='string'&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d&&d>=new Date(Date.now()+19800000).toISOString().slice(0,10);
const newId=()=>Date.now().toString(36)+crypto.randomBytes(3).toString('hex');
const sessionTag=u=>crypto.createHmac('sha256',SECRET).update(u.id+'|'+(u.hash||'')).digest('hex');
async function signedUser(token){
 const user=jwt.verify(token,SECRET);
 const [account]=await Q('SELECT users.id,users.hash,google_accounts.subject FROM users LEFT JOIN google_accounts ON users.id=google_accounts.uid WHERE users.id=?',[user.id]);
 if(!account||(user.tag?user.tag!==sessionTag(account):account.hash&&account.subject))throw Error('Session expired');
 return user
}
const sess=u=>({token:jwt.sign({id:u.id,name:u.name,tag:sessionTag(u)},SECRET,{expiresIn:'7d'}),user:{name:u.name,email:u.email||'',phone:u.phone||''}});
const auth=async(q,s,n)=>{try{q.u=await signedUser((q.headers.authorization||'').slice(7));n()}catch{s.status(401).json({error:'Please log in first'})}};
const isDup=e=>/CONSTRAINT|23505/.test(e?.code||'')||[1555,2067].includes(e?.errcode);
const A=f=>(rq,rs,n)=>f(rq,rs,n).catch(e=>{if(isDup(e))return rs.status(409).json({error:'Already exists'});console.error(e);rs.status(500).json({error:'Server error. Please try again.'})});
const {ticketGates}=require('./demo');
const shape=r=>{
 const seats=JSON.parse(r.seats);
 const gates=seats.map(key=>ticketGates({i:Number(r.sec),c:Number(key.split('-')[1])}));
 return {id:r.id,stadiumName:r.stadium_name,addr:r.addr,date:r.event_date,secName:r.sec_name,seats,gates,total:+r.total,method:r.method,last4:r.last4||undefined}};
// payment validation only. Card data is NEVER stored. Replace the "SIMULATED GATEWAY" step in /api/book with Razorpay / Stripe / PayU.
const PM={upi:p=>/^[\w.-]{2,}@[a-z]{2,}$/i.test(p.upi||''),card:p=>/^\d{13,19}$/.test((p.card||'').replace(/\s/g,''))&&/^(0[1-9]|1[0-2])\/\d{2}$/.test(p.exp||'')&&/^\d{3,4}$/.test(p.cvv||''),netbanking:p=>!!p.bank,wallet:p=>!!p.wallet};

const app=express();app.set('trust proxy',1);app.use(express.json({limit:'10kb'}));
const clientId=(process.env.GOOGLE_CLIENT_ID||'').trim();
const googleClient=/^[\w-]+\.apps\.googleusercontent\.com$/.test(clientId)?new (require('google-auth-library').OAuth2Client)(clientId):null;
app.get('/api/google',(_,s)=>s.json({clientId:googleClient?clientId:null}));
app.post('/api/google',A(async(q,s)=>{
 if(!googleClient)return s.status(503).json({error:'Google sign-in is unavailable.'});
 const {credential,password,newPassword}=q.body||{};
 if(!q.is('application/json')||typeof credential!=='string'||credential.length>7000)return s.status(400).json({error:'Invalid sign-in request'});
 let p;
 try{p=(await googleClient.verifyIdToken({idToken:credential,audience:clientId})).getPayload()}
 catch{return s.status(401).json({error:'Please sign in with Google again.'})}
 if(!p?.sub||p.email_verified!==true||!p.email||(!p.hd&&!/@gmail\.com$/i.test(p.email)))return s.status(403).json({error:'Use a verified Gmail or Google Workspace account.'});
 const [linked]=await Q('SELECT users.* FROM users JOIN google_accounts ON users.id=google_accounts.uid WHERE google_accounts.subject=?',[p.sub]);
 if(linked)return s.json(sess(linked));
 const email=p.email.toLowerCase();
 const [existing]=await Q('SELECT * FROM users WHERE email=?',[email]);
 if(existing){
  if(!existing.hash)return s.status(409).json({error:'Please use your original sign-in method.'});
  const canReset=/@gmail\.com$/i.test(email)&&Number.isInteger(p.iat)&&Math.abs(Date.now()/1000-p.iat)<300;
  if(newPassword!==undefined){
   if(!canReset)return s.status(401).json({error:'Sign in again with your Gmail account to reset.'});
   if(typeof newPassword!=='string'||newPassword.length<10||Buffer.byteLength(newPassword)>72)return s.status(400).json({error:'Choose a new Seatzo password of at least 10 characters and at most 72 bytes.'});
   const next=await bcrypt.hash(newPassword,10);
   const changed=await Q('UPDATE users SET hash=? WHERE id=? AND hash=? AND NOT EXISTS (SELECT 1 FROM google_accounts WHERE uid=?) RETURNING id',[next,existing.id,existing.hash,existing.id]);
   if(!changed.length)return s.status(409).json({error:'Account changed. Sign in again.'});
   existing.hash=next
  }else{
  if(!password)return s.json({link:true,email,canReset});
  if(typeof password!=='string'||!(await bcrypt.compare(password,existing.hash)))return s.status(401).json({error:'Incorrect Seatzo password.'});
  }
  await Q('INSERT INTO google_accounts(subject,uid) VALUES(?,?)',[p.sub,existing.id]);
  return s.json(sess(existing))
 }
 const u={id:'g_'+crypto.createHash('sha256').update(p.sub).digest('hex'),email,name:String(p.name||email.split('@')[0]).slice(0,60)};
 await Q('INSERT INTO users(id,name,email) VALUES(?,?,?) ON CONFLICT(id) DO NOTHING',[u.id,u.name,email]);
 await Q('INSERT INTO google_accounts(subject,uid) VALUES(?,?) ON CONFLICT(subject) DO NOTHING',[p.sub,u.id]);
 const [account]=await Q('SELECT users.* FROM users JOIN google_accounts ON users.id=google_accounts.uid WHERE google_accounts.subject=?',[p.sub]);
 s.json(sess(account))
}));

app.get('/healthz',(q,s)=>{
  const revision=process.env.RENDER_GIT_COMMIT;
  if(revision && /^[0-9a-f]{40}$/i.test(revision))s.set('X-Seatzo-Revision',revision.slice(0,12));
  s.set('Cache-Control','no-store').send('ok');
});
app.get('/api/stadiums',(q,s)=>s.json(stadiums));
app.get('/api/event/:id/:date',(q,s)=>{const st=find(q.params.id);if(!st||!okDate(q.params.date))return s.status(400).json({error:'Invalid stadium or date'});s.json({stadium:st,sections:sections(st)})});
app.get('/api/event/:id/:date/:sec',A(async(q,s)=>{const st=find(q.params.id),i=+q.params.sec;if(!st||!okDate(q.params.date)||!Number.isInteger(i)||i<0||i>=TOT)return s.status(400).json({error:'Invalid request'});const[rows,cols]=dims(i);s.json({rows,cols,taken:[...await taken(st.id,q.params.date,i)]})}));
app.post('/api/signup',A(async(q,s)=>{const{name,email,password}=q.body||{};
 if(!name||String(name).trim().length<2||!/^\S+@\S+\.\S+$/.test(email||'')||String(password||'').length<8)return s.status(400).json({error:'Enter your name, a valid email and a password of 8+ characters'});
 const em=email.toLowerCase();if((await Q('SELECT id FROM users WHERE email=?',[em])).length)return s.status(409).json({error:'This email is already registered'});
 const u={id:newId(),name:String(name).trim().slice(0,60),email:em,hash:await bcrypt.hash(String(password),10)};await Q('INSERT INTO users(id,name,email,hash) VALUES(?,?,?,?)',[u.id,u.name,em,u.hash]);s.json(sess(u))}));
app.post('/api/login',A(async(q,s)=>{const{email,password}=q.body||{},[u]=await Q('SELECT * FROM users WHERE email=?',[String(email||'').toLowerCase()]);
 if(!u||!u.hash||!(await bcrypt.compare(String(password||''),u.hash)))return s.status(401).json({error:'Wrong email or password'});s.json(sess(u))}));
// ---------- Mobile number + OTP ----------
// Production SMS: SMS_PROVIDER=twilio + TWILIO_SID, TWILIO_TOKEN, TWILIO_FROM (India: DLT-registered sender/template, e.g. MSG91 – swap the fetch below).
// Local testing: OTP is printed in the console and returned to the page (automatic when not in production).
const otps=new Map(),normPhone=p=>{p=String(p||'').replace(/[\s()-]/g,'');if(/^\d{10}$/.test(p))p='+91'+p;return /^\+\d{10,15}$/.test(p)?p:null};
const otpHash=(p,o)=>crypto.createHash('sha256').update(p+o+SECRET).digest('hex');
async function sendSms(to,body){
 if(process.env.SMS_PROVIDER==='twilio'){const r=await fetch(`https://api.twilio.com/2010-04-01/Accounts/${process.env.TWILIO_SID}/Messages.json`,{method:'POST',headers:{Authorization:'Basic '+Buffer.from(process.env.TWILIO_SID+':'+process.env.TWILIO_TOKEN).toString('base64'),'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({To:to,From:process.env.TWILIO_FROM,Body:body})});if(!r.ok)throw new Error('SMS provider error '+r.status);return true}
 if(DEV_OTP)return false;throw new Error('SMS provider not configured')}
app.post('/api/otp/send',async(q,s)=>{const phone=normPhone(q.body&&q.body.phone);if(!phone)return s.status(400).json({error:'Enter a valid mobile number'});
 const old=otps.get(phone);if(old&&Date.now()-old.at<30000)return s.status(429).json({error:'Please wait 30 seconds before requesting another OTP'});
 const otp=String(crypto.randomInt(100000,1000000));
 try{const sent=await sendSms(phone,`${otp} is your ${BRAND} login OTP. Valid for 5 minutes.`);otps.set(phone,{h:otpHash(phone,otp),exp:Date.now()+3e5,tries:0,at:Date.now()});
  if(!sent)console.log(`[DEV OTP] ${phone}: ${otp}`);s.json(sent?{phone}:{phone,devOtp:otp})}catch(e){console.error(e.message);s.status(503).json({error:'Mobile sign-in is unavailable. Please use email instead.'})}});
app.post('/api/otp/verify',A(async(q,s)=>{const{otp,name}=q.body||{},phone=normPhone(q.body&&q.body.phone),r=phone&&otps.get(phone);
 if(!r||r.exp<Date.now())return s.status(400).json({error:'OTP expired. Please request a new one.'});
 if(++r.tries>5){otps.delete(phone);return s.status(429).json({error:'Too many attempts. Please request a new OTP.'})}
 if(otpHash(phone,String(otp||''))!==r.h)return s.status(400).json({error:'Wrong OTP'});
 let[u]=await Q('SELECT * FROM users WHERE phone=?',[phone]);
 if(!u){if(!name||String(name).trim().length<2){r.tries--;return s.status(400).json({error:'New number – please enter your name to create your account'})}
  u={id:newId(),name:String(name).trim().slice(0,60),phone};await Q('INSERT INTO users(id,name,phone) VALUES(?,?,?)',[u.id,u.name,phone])}
 otps.delete(phone);s.json(sess(u))}));
app.get('/api/me',auth,A(async(q,s)=>{const[u]=await Q('SELECT name,email,phone FROM users WHERE id=?',[q.u.id]);if(!u)return s.status(401).json({error:'Please log in first'});s.json({user:{name:u.name,email:u.email||'',phone:u.phone||''}})}));
app.get('/api/bookings',auth,A(async(q,s)=>s.json((await Q('SELECT * FROM bookings WHERE user_id=? AND EXISTS(SELECT 1 FROM seats WHERE booking_id=bookings.id) ORDER BY booked_at DESC',[q.u.id])).map(shape))));
app.post('/api/book',auth,A(async(q,s)=>{const{stadium,date,sec,seats,method,pay}=q.body||{},st=find(stadium);
 if(!st||!okDate(date)||!Number.isInteger(sec)||sec<0||sec>=TOT||!Array.isArray(seats)||!seats.length||seats.length>8)return s.status(400).json({error:'Invalid booking request'});
 const[R,C]=dims(sec),ids=[...new Set(seats)];
 if(!ids.every(x=>typeof x==='string'&&/^(0|[1-9]\d*)-(0|[1-9]\d*)$/.test(x)&&+x.split('-')[0]<R&&+x.split('-')[1]<C))return s.status(400).json({error:'Invalid seats'});
 if(!Object.hasOwn(PM,method)||(q.body.simulation!==true&&!PM[method](pay||{})))return s.status(400).json({error:'Please check your payment details'});
 const tk=await taken(st.id,date,sec);if(ids.some(x=>tk.has(x)))return s.status(409).json({error:'Some seats were just taken. Please pick others.'});
 const sc=sections(st)[sec],total=ids.reduce((a,x)=>a+seatPrice(sc,+x.split('-')[0]),0),id='BK'+newId().toUpperCase();
 if(q.body.quotedTotal!==undefined&&q.body.quotedTotal!==total)return s.status(409).json({error:'Prices changed. Reload the map and review your seats.'});
 const last4=method==='card'&&q.body.simulation!==true?pay.card.replace(/\s/g,'').slice(-4):null;
 try{
  const booked=await withInventory(async db=>{
   const field=k=>process.env.DATABASE_URL?"data::jsonb->>'"+k+"'":"json_extract(data,'$."+k+"')";
   const matches=await db('SELECT id FROM judge_events WHERE '+field('stadium')+'=? AND '+field('date')+'=? LIMIT 1',[stadium,date]);
   if(matches.length)return false;
   await db(`INSERT INTO seats(stadium,event_date,sec,seat,booking_id) VALUES ${ids.map(()=>'(?,?,?,?,?)').join(',')}`,ids.flatMap(x=>[st.id,date,sec,x,id]));
   await db('INSERT INTO bookings(id,user_id,stadium,stadium_name,addr,event_date,sec,sec_name,seats,total,method,last4,booked_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)',[id,q.u.id,st.id,st.name,st.addr,date,sec,`${sc.no} · ${sc.name}`,JSON.stringify(ids),total,method,last4,new Date().toISOString()]);
   return true
  });
  if(!booked)return s.status(409).json({error:'This date has a scheduled event. Choose the match in the seat map.'})
 }catch(e){
  if(isDup(e))return s.status(409).json({error:'Some seats were just taken. Please pick others.'});
  throw e
 }
 const emailStatus=await delivery.enqueue(q,'',id,q.u.id);
 s.json({emailStatus,booking:shape({id,sec,stadium_name:st.name,addr:st.addr,event_date:date,sec_name:`${sc.no} · ${sc.name}`,seats:JSON.stringify(ids),total,method,last4})})}));

// ---------- SEO ----------
const page=fs.readFileSync(path.join(__dirname,'..','frontend','public','index.html'),'utf8');
const list='<ul>'+stadiums.map(x=>`<li><a href="/stadium/${x.id}">${esc(x.name)}, ${esc(x.city)}</a> – ${esc(x.addr)}</li>`).join('')+'</ul>';
app.get('/index.html',(q,s)=>s.redirect(301,'/'));
require('./admin')({app,Q,signedUser,PROD,A});
app.get('/events',(req,res)=>res.sendFile(path.join(__dirname,'..','frontend','public','demo.html')));
app.get('/demo.html',(req,res)=>res.redirect(302,'/events'+(req.originalUrl.includes('?')?req.originalUrl.slice(req.originalUrl.indexOf('?')):'')));
app.use(express.static(path.join(__dirname,'..','frontend','public'),{index:false}));
app.get('/',(q,s)=>s.type('html').send(page.replace(/\{\{BASE\}\}/g,BASE).replace('<!--STADIUMS-->',list)));
app.get('/robots.txt',(q,s)=>s.type('text').send(`User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ${BASE}/sitemap.xml\n`));
app.get('/sitemap.xml',(q,s)=>s.type('xml').send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${BASE}/</loc><priority>1.0</priority></url>${stadiums.map(x=>`<url><loc>${BASE}/stadium/${x.id}</loc><priority>0.7</priority></url>`).join('')}</urlset>`));
app.get('/stadium/:id',(q,s)=>{const x=find(q.params.id);if(!x)return s.status(404).send('Stadium not found');
 const t=`${x.name}, ${x.city} – 3D Seat Map & ${x.sport==='cricket'?'Cricket':'Football'} Tickets | ${BRAND}`,d=`Book tickets for ${x.name}, ${x.addr}. Capacity ${x.cap.toLocaleString('en-IN')}. Explore every section in 3D and see the view from your seat.`,url=`${BASE}/stadium/${x.id}`;
 const ld=JSON.stringify({'@context':'https://schema.org','@type':'StadiumOrArena',name:x.name,url,maximumAttendeeCapacity:x.cap,address:{'@type':'PostalAddress',streetAddress:x.addr,addressLocality:x.city,addressCountry:x.country}}).replace(/</g,'\\u003c');
 s.type('html').send(`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${esc(t)}</title><meta name="description" content="${esc(d)}"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="canonical" href="${url}"><meta property="og:title" content="${esc(t)}"><meta property="og:description" content="${esc(d)}"><meta property="og:url" content="${url}"><script type="application/ld+json">${ld}</script></head><body style="font-family:system-ui;max-width:640px;margin:40px auto;padding:0 16px"><h1>${esc(x.name)}</h1><p>${esc(x.addr)} · ${x.sport} · capacity ${x.cap.toLocaleString('en-IN')}</p><p><a href="/?s=${x.id}">Open the 3D seat map and book tickets →</a></p></body></html>`)});
const delivery=require('./delivery').setup({app,Q,A,auth,signedUser,googleClient,clientId,BASE,find,sections,pdf:require('./demo').ticketsPDF});
require('./demo')({app,Q,find,sections,dims,okDate,signedUser,delivery,withInventory});
// Expiration ends event operations. Retain receipts and their booking records.
init().then(()=>app.listen(PORT,()=>console.log(`${BRAND} running at ${BASE}`+(process.env.DATABASE_URL?' (Postgres)':' (SQLite)')))).catch(e=>{console.error(e);process.exit(1)});

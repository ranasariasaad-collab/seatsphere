'use strict';
const crypto=require('crypto'),path=require('path');
const digest=value=>crypto.createHash('sha256').update(value).digest('hex');
const random=()=>crypto.randomBytes(32).toString('hex');
// Public identifier only. Authorization requires a Google-signed, nonce-bound ID token.
const ownerDigest='921c4d0139a326d4d2e62b80057b404cde3e1a4d25b031f92379309f0f9e4f11';
module.exports=function({app,Q,googleClient,clientId,PROD,A}){
 const sessions=new Map(),challenges=new Map(),rates=new Map();
 const name=PROD?'__Host-ssOwner':'ssOwner',challenge=name+'Challenge';
 const options={httpOnly:true,sameSite:'strict',secure:PROD,path:'/'};
 const read=(req,key)=>req.headers.cookie?.split(/;\s*/).find(x=>x.startsWith(key+'='))?.slice(key.length+1)||'';
 const session=req=>digest(read(req,name));
 const active=req=>sessions.get(session(req))>Date.now();
 const ttl=8*3600000;
 setInterval(()=>{
  for(const store of [sessions,challenges])for(const [k,v] of store)if(v<=Date.now())store.delete(k);
  rates.clear()
 },60000).unref();
 const noCache=(req,res,next)=>{
  res.set({'Cache-Control':'private, no-store','X-Frame-Options':'DENY','X-Robots-Tag':'noindex, nofollow','Referrer-Policy':'strict-origin-when-cross-origin'});
  next()
 };
 app.get('/admin',noCache,(req,res)=>{
  if(!active(req))return res.sendFile(path.join(__dirname,'..','frontend','admin-login.html'));
  res.sendFile(path.join(__dirname,'..','frontend','public','demo.html'))
 });
 app.use('/api/admin',noCache,(req,res,next)=>{
  if(req.method!=='POST'||!req.is('application/json')||req.get('x-ss-admin')!=='1'||req.get('sec-fetch-site')==='cross-site')return res.status(403).json({error:'Use the admin page.'});
  next()
 });
 app.post('/api/admin/challenge',(req,res)=>{
  if(!googleClient)return res.status(503).json({error:'Google login is unavailable.'});
  const ip=req.ip;
  rates.set(ip,(rates.get(ip)||0)+1);
  if(rates.get(ip)>30)return res.status(429).json({error:'Please wait a minute and retry.'});
  const nonce=random(),key=random();
  challenges.set(digest(key+nonce),Date.now()+300000);
  res.cookie(challenge,key,{...options,maxAge:300000}).json({clientId,nonce})
 });
 app.post('/api/admin/login',async(req,res)=>{
  const {nonce,credential}=req.body||{};
  const attempt=digest(read(req,challenge)+String(nonce));
  const until=challenges.get(attempt);challenges.delete(attempt);
  res.clearCookie(challenge,options);
  const deny=()=>res.status(403).json({error:'Owner access only. Reload and select the authorized Google account.'});
  if(!googleClient||!until||until<=Date.now()||typeof credential!=='string'||credential.length>7000)return deny();
  try{
   const p=(await googleClient.verifyIdToken({idToken:credential,audience:clientId})).getPayload();
   if(!p?.sub||p.nonce!==nonce||p.email_verified!==true||typeof p.email!=='string'||digest(p.email.toLowerCase())!==ownerDigest)return deny();
   const key=random();sessions.delete(session(req));sessions.set(digest(key),Date.now()+ttl);
   return res.cookie(name,key,{...options,maxAge:ttl}).json({ok:true})
  }catch{return deny()}
 });
 app.use('/api/admin',(req,res,next)=>active(req)?next():res.status(401).json({error:'Admin sign-in required.'}));
 app.post('/api/admin/logout',(req,res)=>{
  sessions.delete(session(req));res.clearCookie(name,options).json({ok:true})
 });
 app.post('/api/admin/orders',A(async(req,res)=>{
  if(req.body.cancel){
   const id=req.body.cancel;
   if(typeof id!=='string'||!/^BK[A-Z0-9]{1,60}$/.test(id))return res.status(400).json({error:'Invalid reference'});
   // A single statement releases the entire order. Preserve its historical receipt.
   await Q('DELETE FROM seats WHERE booking_id=? AND EXISTS (SELECT 1 FROM bookings WHERE id=?)',[id,id])
  }
  const orders=await Q('SELECT b.id, b.stadium_name, b.event_date, b.sec_name, b.seats, b.total, b.booked_at, u.name, EXISTS(SELECT 1 FROM seats s WHERE s.booking_id=b.id) AS active FROM bookings b LEFT JOIN users u ON u.id=b.user_id ORDER BY b.booked_at DESC');
  res.json(orders.map(o=>({...o,seats:JSON.parse(o.seats)})))
 }))
};


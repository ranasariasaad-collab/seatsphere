'use strict';
const crypto=require('crypto'),path=require('path');
const digest=value=>crypto.createHash('sha256').update(value).digest('hex');
const random=()=>crypto.randomBytes(32).toString('hex');
const bcrypt=require('bcryptjs');
// Public identifier. Initial enrollment also requires a verified owner session.
const ownerDigest='921c4d0139a326d4d2e62b80057b404cde3e1a4d25b031f92379309f0f9e4f11';
module.exports=function({app,Q,signedUser,PROD,A}){
 const sessions=new Map(),rates=new Map();
 const name=PROD?'__Host-ssOwner':'ssOwner';
 const options={httpOnly:true,sameSite:'strict',secure:PROD,path:'/'};
 const read=(req,key)=>req.headers.cookie?.split(/;\s*/).find(x=>x.startsWith(key+'='))?.slice(key.length+1)||'';
 const session=req=>digest(read(req,name));
 const active=req=>sessions.get(session(req))>Date.now();
 const ttl=8*3600000;
 setInterval(()=>{
  for(const [k,v] of sessions)if(v<=Date.now())sessions.delete(k);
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
 const isOwner=email=>typeof email==='string'&&digest(email.trim().toLowerCase())===ownerDigest;
 async function verifiedOwner(req){
  const auth=req.get('authorization');
  if(!auth?.startsWith('Bearer '))return null;
  let user;
  try{user=await signedUser(auth.slice(7))}catch{return null}
  const [account]=await Q('SELECT users.email FROM users JOIN google_accounts ON users.id=google_accounts.uid WHERE users.id=?',[user.id]);
  return isOwner(account?.email)?account.email:null
 }
 function enter(req,res){
  const key=random();
  sessions.delete(session(req));
  sessions.set(digest(key),Date.now()+ttl);
  res.cookie(name,key,{...options,maxAge:ttl}).json({ok:true})
 }
 const limit=(req,res,next)=>{
  const ip=req.ip;
  rates.set(ip,(rates.get(ip)||0)+1);
  if(rates.get(ip)>10)return res.status(429).json({error:'Please wait a minute and retry.'});
  next()
 };
 const credential=async()=>(await Q('SELECT password_hash FROM seatzo_admin_credentials WHERE id=?',[ownerDigest]))[0];
 const valid=p=>typeof p==='string'&&Array.from(p).length>=12&&Buffer.byteLength(p)<=72;
 app.post('/api/admin/status',A(async(req,res)=>{
  if(await credential())return res.json({configured:true});
  res.json({configured:false,email:await verifiedOwner(req)})
 }));
 app.post('/api/admin/setup',limit,A(async(req,res)=>{
  const {email,password}=req.body||{};
  if(!isOwner(email)||!(await verifiedOwner(req)))return res.status(403).json({error:'Verified owner session required.'});
  if(!valid(password))return res.status(400).json({error:'Use at least 12 characters and at most 72 bytes.'});
  const hash=await bcrypt.hash(password,12);
  const rows=await Q('INSERT INTO seatzo_admin_credentials(id,password_hash) VALUES(?,?) ON CONFLICT(id) DO NOTHING RETURNING id',[ownerDigest,hash]);
  if(!rows.length)return res.status(409).json({error:'Password already set. Reload to sign in.'});
  enter(req,res)
 }));
 app.post('/api/admin/login',limit,A(async(req,res)=>{
  const {email,password}=req.body||{};
  const row=await credential();
  if(!row||!valid(password)||!await bcrypt.compare(password,row.password_hash)||!isOwner(email))
   return res.status(403).json({error:'Incorrect email or password.'});
  enter(req,res)
 }));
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


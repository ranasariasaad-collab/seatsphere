
const $=s=>document.querySelector(s),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),money=n=>'₹'+Math.round(n).toLocaleString('en-IN');
let T=null;try{T=localStorage.getItem('t')}catch{}
async function api(p,o={}){const r=await fetch('/api'+p,{method:o.method||'GET',headers:{'Content-Type':'application/json',...(T?{Authorization:'Bearer '+T}:{})},body:o.body?JSON.stringify(o.body):undefined});const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||'Something went wrong');return j}
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const nextSat=()=>{const d=new Date();d.setDate(d.getDate()+((6-d.getDay()+7)%7||7));return iso(d)};
const S={list:[],st:null,date:nextSat(),ev:null,sec:null,sel:new Set(),taken:new Set(),user:null,mode:'orbit'};
const fdate=()=>new Date(S.date+'T12:00').toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long',year:'numeric'});

/* ---------- 3D scene ---------- */
const cv=$('#c'),R=new THREE.WebGLRenderer({canvas:cv,antialias:true}),sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(45,1,.3,4000);
R.setPixelRatio(Math.min(devicePixelRatio,2.5));sc.background=new THREE.Color(0x23394f);sc.fog=new THREE.FogExp2(0xb7c8d0,.00155);
const hemi=new THREE.HemisphereLight(0xe7f0ff,0x706859,.86);sc.add(hemi);const dl=new THREE.DirectionalLight(0xfff0d9,.62);dl.position.set(120,200,80);sc.add(dl);
// Venue-specific visual estimates: envelope, cladding, club seats, skyline, open space, canopy reach, suite width.
const venues={
 motera:['mesh',0xe0ddd2,'#c45726',24,.59,.58,5],
 eden:['open',0xe0d8c8,'#30705b',21,.72,.86,4],
 mumbai:['slats',0xc7d1db,'#245a94',98,.18,.55,4],
 chepauk:['frame',0xeae8da,'#cd7724',25,.38,.64,4],
 bengaluru:['frame',0xb54636,'#ad262a',48,.51,.51,4],
 delhi:['open',0xe8d4b6,'#285488',23,.48,.79,3],
 uppal:['open',0xe4e1d9,'#aa3037',24,.6,.72,5],
 jaipur:['brick',0xcb7461,'#9a4053',14,.65,.9,3],
 mohali:['open',0xe4d8c0,'#39558e',15,.54,.9,4],
 ekana:['frame',0xe7ece5,'#b43d48',32,.62,.68,5],
 hpca:['open',0xe8b05a,'#167f89',10,.83,.85,3],
 holkar:['frame',0xdcb56a,'#254c90',29,.24,.66,3],
 kerala:['mesh',0xe4d3a8,'#216e55',16,.76,.78,5],
 pune:['open',0xcbd2d4,'#28448b',12,.84,.56,4],
 kolkata:['slats',0xd5dcdf,'#293e86',43,.64,.67,6],
 jnld:['frame',0xe8ede9,'#267798',20,.64,.46,5],
 kochi:['frame',0xecd396,'#226841',32,.42,.65,4],
 blr:['open',0xc8d3d1,'#254d92',53,.62,.82,3],
 dyp:['mesh',0xc6cbd5,'#28568f',57,.32,.49,5],
 goa:['open',0xe6ca90,'#3166b4',13,.65,.66,4],
 guwahati:['open',0xe8c885,'#275798',19,.71,.76,4],
 odisha:['brick',0xbf664c,'#a22d3a',17,.62,.72,3],
 mcg:['slats',0xcdd4db,'#316653',106,.76,.47,6],
 scg:['open',0x94aca1,'#397a72',32,.66,.62,4],
 gabba:['frame',0xd3d9dc,'#28695f',56,.35,.48,5],
 lords:['brick',0xa75540,'#385e51',23,.4,.65,4],
 oval:['brick',0x99503f,'#4e939b',47,.32,.48,4],
 wanderers:['open',0xd2d1c9,'#286451',22,.69,.82,5],
 dubai:['mesh',0xe8ece1,'#2278af',105,.71,.42,6],
 lahore:['brick',0xcc8658,'#28724a',22,.56,.81,4],
 colombo:['open',0xe5dcc2,'#265699',31,.47,.7,4],
 camp:['slats',0xb6b6b2,'#862542',38,.33,.58,5],
 real:['slats',0xd5dce5,'#25395a',53,.17,.16,6],
 united:['frame',0xc2c6ce,'#ac1e29',31,.48,.21,4],
 city:['frame',0xadc6d8,'#6594bb',28,.58,.3,5],
 lfc:['brick',0x984335,'#aa2028',10,.22,.19,4],
 wembley:['glass',0x97afba,'#a92132',45,.42,.37,6],
 arsenal:['glass',0xb64a46,'#a32230',25,.27,.34,5],
 bayern:['cushion',0xe1e2e3,'#ab222e',11,.86,.25,5],
 bvb:['frame',0x575e64,'#e7b729',13,.65,.22,4],
 milan:['open',0xa1a2a1,'#b54c36',28,.58,.27,5],
 rome:['slats',0xc3ccc9,'#225499',16,.76,.38,5],
 psg:['ribs',0xb7b6af,'#17356a',32,.26,.32,4],
 aztec:['frame',0xadb1ad,'#872d32',22,.39,.43,5],
 rio:['frame',0xe1e3d9,'#4599a7',64,.42,.23,6],
 metlife:['slats',0xb7bdc1,'#485766',14,.88,.9,6],
 lusail:['cushion',0xdaba78,'#cead78',96,.76,.14,6],
 river:['open',0xc1c1bf,'#343639',47,.56,.9,5]
};

const profiles={
"Narendra Modi Stadium":{"id":"motera","shape":"b2","a":77,"b":71,"colors":["#da601d","#153880"],"roof":"ring","bays":36,"poles":0,"heights":[1,1,1,1],"design":"flame"},
"Eden Gardens":{"id":"eden","shape":"b2","a":75,"b":66,"colors":["#5e9a7a","#c3ccc2"],"roof":"wing","bays":16,"poles":4,"heights":[0.44,1,0.48,0.9],"design":"bars"},
"Wankhede Stadium":{"id":"mumbai","shape":"b2","a":68,"b":64,"colors":["#2975b4","#1f4c91"],"roof":"lattice","bays":32,"poles":4,"heights":[0.97,1,0.97,1],"design":"gold"},
"M. A. Chidambaram Stadium":{"id":"chepauk","shape":"b3","a":69,"b":64,"colors":["#28639b","#254782"],"roof":"peaks","bays":18,"poles":4,"heights":[0.65,1,0.76,1],"design":"ends"},
"M. Chinnaswamy Stadium":{"id":"bengaluru","shape":"b2","a":67,"b":64,"colors":["#cf712c","#21447b"],"roof":"dark","bays":36,"poles":4,"heights":[0.77,1,0.72,1],"design":"bands"},
"Arun Jaitley Stadium":{"id":"delhi","shape":"b3","a":67,"b":63,"colors":["#4d8abc","#3872a8"],"roof":"wing","bays":12,"poles":4,"heights":[0.83,0.55,0.68,0.65],"design":"split"},
"Rajiv Gandhi International Stadium":{"id":"uppal","shape":"b2","a":74,"b":67,"colors":["#ba382b","#e1dfd7"],"roof":"arch","bays":20,"poles":6,"heights":[0.84,1,0.67,1],"design":"bands"},
"Sawai Mansingh Stadium":{"id":"jaipur","shape":"b2","a":73,"b":68,"colors":["#47a0c4","#c96089"],"roof":"none","bays":16,"poles":4,"heights":[0.64,0.16,0.48,0.18],"design":"blocks"},
"IS Bindra Stadium":{"id":"mohali","shape":"b2","a":74,"b":69,"colors":["#4074a2","#ded5b7"],"roof":"none","bays":20,"poles":16,"heights":[0.54,0.21,0.61,0.26],"design":"blocks"},
"Ekana Cricket Stadium":{"id":"ekana","shape":"b2","a":76,"b":71,"colors":["#4999c1","#c3414b"],"roof":"diamond","bays":32,"poles":4,"heights":[0.92,1,0.94,1],"design":"plain"},
"HPCA Stadium":{"id":"hpca","shape":"b2","a":68,"b":63,"colors":["#129ca4","#f6b72a"],"roof":"none","bays":12,"poles":4,"heights":[0.44,0.14,0.35,0.18],"design":"stripes"},
"Holkar Stadium":{"id":"holkar","shape":"b3","a":65,"b":60,"colors":["#304897","#e2a23e"],"roof":"arch","bays":12,"poles":4,"heights":[0.64,0.89,0.74,0.83],"design":"check"},
"Greenfield International Stadium":{"id":"kerala","shape":"b2","a":76,"b":69,"colors":["#368776","#dab14b"],"roof":"wing","bays":20,"poles":4,"heights":[0.43,1,0.48,1],"design":"blocks"},
"MCA International Stadium":{"id":"pune","shape":"b2","a":74,"b":69,"colors":["#2b4f99","#28478e"],"roof":"single","bays":24,"poles":4,"heights":[1,0.18,0.24,0.16],"design":"plain"},
"Salt Lake Stadium":{"id":"kolkata","shape":"track","a":93,"b":56,"colors":["#b3c4d6","#223f8b"],"roof":"ring","bays":48,"poles":0,"heights":[1,1,1,1],"design":"gold"},
"Jawaharlal Nehru Stadium Delhi":{"id":"jnld","shape":"track","a":93,"b":55,"colors":["#427eac","#6c9cbc"],"roof":"peaks","bays":40,"poles":0,"heights":[1,1,1,1],"design":"plain"},
"Jawaharlal Nehru Stadium Kochi":{"id":"kochi","shape":"b3","a":82,"b":63,"colors":["#16925f","#25609f"],"roof":"fold","bays":24,"poles":4,"heights":[0.9,1,0.9,1],"design":"rainbow"},
"Kanteerava Stadium":{"id":"blr","shape":"track","a":91,"b":53,"colors":["#284e92","#4868ac"],"roof":"arch","bays":24,"poles":4,"heights":[0.25,0.89,0.24,0.81],"design":"plain"},
"DY Patil Stadium":{"id":"dyp","shape":"b2","a":74,"b":68,"colors":["#67a3d4","#356dae"],"roof":"sail","bays":24,"poles":4,"heights":[0.62,1,0.67,1],"design":"wave"},
"Fatorda Stadium":{"id":"goa","shape":"curve","a":70,"b":49,"colors":["#337cc3","#d2972f"],"roof":"wing","bays":12,"poles":4,"heights":[0.67,0.92,0.62,0.95],"design":"blocks"},
"Indira Gandhi Athletic Stadium":{"id":"guwahati","shape":"track","a":92,"b":53,"colors":["#2c558a","#d19640"],"roof":"wing","bays":16,"poles":4,"heights":[0.18,0.95,0.26,0.76],"design":"split"},
"Kalinga Stadium":{"id":"odisha","shape":"track","a":91,"b":52,"colors":["#2072b2","#b82834"],"roof":"wing","bays":16,"poles":4,"heights":[0.17,0.78,0.23,0.87],"design":"blocks"},
"Melbourne Cricket Ground":{"id":"mcg","shape":"b2","a":86,"b":74,"colors":["#89aaa2","#577b76"],"roof":"lattice","bays":48,"poles":6,"heights":[1,1,1,1],"design":"layers"},
"Sydney Cricket Ground":{"id":"scg","shape":"b2","a":76,"b":69,"colors":["#6596a3","#638e85"],"roof":"wing","bays":20,"poles":6,"heights":[0.84,1,0.65,0.8],"design":"layers"},
"The Gabba":{"id":"gabba","shape":"b2","a":78,"b":69,"colors":["#226867","#507274"],"roof":"sail","bays":36,"poles":6,"heights":[1,0.97,0.98,1],"design":"confetti"},
"Lord's Cricket Ground":{"id":"lords","shape":"b3","a":73,"b":65,"colors":["#d9dbd7","#eae8df"],"roof":"wing","bays":22,"poles":0,"heights":[0.21,0.85,0.32,0.83],"design":"plain"},
"The Oval":{"id":"oval","shape":"b2","a":76,"b":68,"colors":["#58a4ac","#699fa3"],"roof":"sail","bays":22,"poles":4,"heights":[0.48,1,0.52,0.54],"design":"split"},
"Wanderers Stadium":{"id":"wanderers","shape":"b2","a":74,"b":65,"colors":["#418477","#659386"],"roof":"arch","bays":24,"poles":4,"heights":[0.37,1,0.4,0.22],"design":"plain"},
"Dubai International Cricket Stadium":{"id":"dubai","shape":"b2","a":73,"b":70,"colors":["#489cd0","#254e83"],"roof":"sail","bays":32,"poles":0,"heights":[1,1,1,1],"design":"wave"},
"Gaddafi Stadium":{"id":"lahore","shape":"b2","a":73,"b":69,"colors":["#228a5d","#dce2dc"],"roof":"arch","bays":24,"poles":6,"heights":[0.75,0.27,0.6,0.31],"design":"plain"},
"R. Premadasa Stadium":{"id":"colombo","shape":"b2","a":74,"b":66,"colors":["#2b4e96","#d6a43b"],"roof":"wing","bays":16,"poles":4,"heights":[0.82,0.93,0.64,1],"design":"bands"},
"Spotify Camp Nou":{"id":"camp","shape":"curve","a":65,"b":45,"colors":["#973145","#293a8a"],"roof":"main","bays":24,"poles":0,"heights":[0.82,1.24,0.82,0.73],"design":"camp"},
"Santiago Bernabéu":{"id":"real","shape":"box","a":61,"b":41,"colors":["#243562","#233660"],"roof":"retract","bays":40,"poles":0,"heights":[1,1,1,1],"design":"real"},
"Old Trafford":{"id":"united","shape":"square","a":60,"b":41,"colors":["#bf1825","#bc1721"],"roof":"flat","bays":32,"poles":0,"heights":[0.88,1.2,0.88,0.52],"design":"united"},
"Etihad Stadium":{"id":"city","shape":"curve","a":63,"b":43,"colors":["#58a9df","#66b7e6"],"roof":"wave","bays":36,"poles":0,"heights":[0.94,1,0.78,1],"design":"city"},
"Anfield":{"id":"lfc","shape":"square","a":59,"b":40,"colors":["#bb1325","#b81023"],"roof":"flat","bays":32,"poles":0,"heights":[0.86,1.28,0.46,0.84],"design":"lfc"},
"Wembley Stadium":{"id":"wembley","shape":"curve","a":66,"b":47,"colors":["#c52631","#c82332"],"roof":"ring","bays":48,"poles":0,"heights":[1,1,1,1],"design":"wembley"},
"Emirates Stadium":{"id":"arsenal","shape":"curve","a":63,"b":44,"colors":["#bb1d29","#c42433"],"roof":"wave","bays":32,"poles":0,"heights":[1,1,1,1],"design":"plain"},
"Allianz Arena":{"id":"bayern","shape":"curve","a":63,"b":43,"colors":["#c42e36","#b82431"],"roof":"shell","bays":40,"poles":0,"heights":[1,1,1,1],"design":"bayern"},
"Signal Iduna Park":{"id":"bvb","shape":"square","a":60,"b":40,"colors":["#e9bf21","#e3b124"],"roof":"flat","bays":32,"poles":0,"heights":[0.97,1,0.92,1],"design":"bvb"},
"San Siro":{"id":"milan","shape":"square","a":64,"b":44,"colors":["#bb3e33","#49679d"],"roof":"flat","bays":32,"poles":0,"heights":[1,0.55,1,1],"design":"milan"},
"Stadio Olimpico":{"id":"rome","shape":"track","a":94,"b":56,"colors":["#3466ad","#254d95"],"roof":"ring","bays":48,"poles":0,"heights":[1,1,1,1],"design":"plain"},
"Parc des Princes":{"id":"psg","shape":"curve","a":63,"b":43,"colors":["#263f84","#233976"],"roof":"dark","bays":48,"poles":0,"heights":[1,0.9,1,0.9],"design":"psg"},
"Estadio Azteca":{"id":"aztec","shape":"curve","a":68,"b":46,"colors":["#34383c","#444748"],"roof":"dark","bays":40,"poles":0,"heights":[1,1,1,1],"design":"aztec"},
"Maracanã":{"id":"rio","shape":"b2","a":79,"b":56,"colors":["#5894bb","#e2c86b"],"roof":"sail","bays":60,"poles":0,"heights":[1,1,1,1],"design":"rio"},
"MetLife Stadium":{"id":"metlife","shape":"box","a":66,"b":45,"colors":["#68737d","#525e6a"],"roof":"none","bays":36,"poles":0,"heights":[0.93,1,0.93,1],"design":"layers"},
"Lusail Stadium":{"id":"lusail","shape":"curve","a":65,"b":46,"colors":["#d8c9ac","#cdbd9c"],"roof":"weave","bays":48,"poles":0,"heights":[1,1,1,1],"design":"layers"},
"Estadio Monumental":{"id":"river","shape":"b2","a":78,"b":54,"colors":["#c1c8cc","#31363c"],"roof":"none","bays":36,"poles":0,"heights":[0.94,1,0.94,1],"design":"river"}
};
let far=[],A,G,meshes=[],hov=null,roof=[],profile,steps,colors,nearGroup,preview,venueSeq=0;
const TAU=Math.PI*2,NS=20,dimOf=i=>i>=40?[3,8]:[10,14],rng=i=>[i*TAU/20+.008,(i+1)*TAU/20-.008];
const V=(...v)=>new THREE.Vector3(...v),DS=THREE.DoubleSide;
const unit=x=>Math.max(0,Math.min(1,x));
function heightFactor(t){
 const k=t*4/TAU+4,j=Math.floor(k),u=k-j;
 const f=profile.heights,blend=profile.shape==='square'?unit((u-.4)*5):.5-.5*Math.cos(Math.PI*u);
 const result=f[j%4]*(1-blend)+f[(j+1)%4]*blend;
 return result+(profile.roof==='wave'?.15*Math.cos(4*t):0)
}
function P(t,d,y){
 const c=Math.cos(t),s=Math.sin(t),n=A.n,k=Math.pow(Math.abs(c)**n+Math.abs(s)**n,-1/n);
 const above=Math.max(0,y-A.sill),u=heightFactor(t);
 const r=d+Math.max(0,d-A.deck)*(u-1)*.68;
 return V((A.a+r)*c*k,y+Math.min(above,A.rise)*(u-1),(A.b+r)*s*k)
}
function rowPoint(i,r,c,up=0){
 const s=S.ev.sections[i],[nr,nc]=dimOf(i),[a,b]=rng(s.p),[d,h,w,rise]=steps[s.t],q=(r+.5)/nr;
 const p=P(a+(b-a)*(c+.5)/nc,d+q*w,h+q*rise);p.y+=up;return p
}
// Local +Z points away from the pitch. Four paired sofas per row.
function suiteFrame(i){
 const [a,b]=rng(S.ev.sections[i].p),[d,h]=steps[2];
 const center=P((a+b)/2,d-4,h+.24);
 return {center,angle:Math.atan2(center.x,center.z)}
}
const sofaX=c=>(Math.floor(c/2)-1.5)*3.24+(c%2?.57:-.57);
function seatPos(i,r,c){
 if(i<40)return rowPoint(i,r,c,1.24);
 const {center,angle}=suiteFrame(i);
 return V(sofaX(c),1.26+r*.43,(r-1)*2.02).applyAxisAngle(V(0,1,0),angle).add(center)
}
function openSuite(i){
 const {center,angle}=suiteFrame(i);
 if(G.userData.suite){
  const group=G.userData.suite;group.position.copy(center);group.rotation.y=angle;group.visible=true;return
 }
 const room=G.userData.suite=new THREE.Group();G.add(room);room.position.copy(center);room.rotation.y=angle;
 const cube=new THREE.BoxGeometry(),round=new THREE.SphereGeometry(1,16,10);
 const pos=round.attributes.position,soft=v=>Math.sign(v)*Math.pow(Math.abs(v),.29)*.5;
 for(let j=0;j<pos.count;j++)pos.setXYZ(j,soft(pos.getX(j)),soft(pos.getY(j)),soft(pos.getZ(j)));
 round.computeVertexNormals();
 const plant=new THREE.SphereGeometry(.5,10,7),disk=new THREE.CylinderGeometry(.5,.5,1,24),batches=new Map();
 const coat=(color,shine=15)=>new THREE.MeshPhongMaterial({color,shininess:shine,specular:0x454045});
 const leather=coat(0x243046,24),welt=coat(0x925932),gold=coat(0xd9a352,65),black=coat(0x101923),porcelain=coat(0xfff6df),leaf=coat(0x528463);
 const glow=new THREE.MeshBasicMaterial({color:0xffdf9a});
 const glass=new THREE.MeshBasicMaterial({color:0x91dfff,transparent:true,opacity:.067,depthWrite:false,side:THREE.DoubleSide});
 const shine=new THREE.MeshBasicMaterial({color:0xfff4d7,transparent:true,opacity:.09,depthWrite:false});
 function finish(wood){
  const map=tex(512,256,x=>{
   x.fillStyle=wood?'#70412b':'#212737';x.fillRect(0,0,512,256);
   for(let k=0;k<8500;k++){x.fillStyle=k%2?'#ffffff14':'#00000026';x.fillRect((k*313.743)%512,(k*81.827)%256,wood?17+k%100:2,1)}
  });return new THREE.MeshLambertMaterial({map})
 }
 const wood=finish(true),rug=finish(false);
 function part(m,x,y,z,w,h,d,g=cube,tilt=0){
  if(!batches.has(m))batches.set(m,new Map());
  const list=batches.get(m);if(!list.has(g))list.set(g,[]);
  const o=new THREE.Object3D();o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.x=tilt;o.updateMatrix();list.get(g).push(o.matrix)
 }
 part(wood,0,3.72,0,14.6,.16,7.6);
 part(black,0,1.93,3.39,14.6,3.9,.15);
 for(let k=-28;k<=28;k++)part(wood,k*.25,2.12,3.29,.16,3.2,.12);
 for(const sign of [-1,1]){
  part(wood,sign*7.2,1.76,0,.12,3.8,7.4);
  part(glow,sign*7.09,3.48,0,.055,.065,7.35);
  part(gold,sign*7.09,1.32,0,.045,.04,7.35)
 }
 for(let k=-2;k<=2;k++){
  part(black,k*3.24,1.78,-3.68,.055,3.76,.085);
  part(gold,k*3.24,1.78,-3.625,.018,3.76,.02);
  part(glow,k*3.24,3.6,0,.045,.04,7.4)
 }
 part(glass,0,1.8,-3.69,14.4,3.68,.012);
 part(wood,0,3.4,-3.68,14.4,.5,.25);
 part(glow,0,3.15,-3.54,14.4,.04,.05);
 part(black,0,.13,-3.68,14.4,.32,.1);
 part(gold,0,.31,-3.68,14.4,.042,.1);
 for(let r=0;r<3;r++){
  const y=r*.43,z=(r-1)*2.02;
  part(rug,0,y-.25,z-.28,14.42,.5,r===0?2.76:2.02);
  part(glow,0,y-.065,z-1.3,14.4,.035,.018);
  for(let pair=0;pair<4;pair++){
   const x=(pair-1.5)*3.24;
   part(black,x,y+.17,z,2.53,.29,1,round);
   part(gold,x,y+.22,z,2.57,.045,1.02,round);
   for(const side of [-1,1]){
    const xx=x+side*.57;
    part(leather,xx,y+.37,z,1.12,.23,.94,round);
    part(leather,xx,y+.72,z+.435,1.13,.83,.24,round,.13);
    part(welt,xx,y+.64,z+.22,.91,.32,.22,round,.16);
    part(leather,x+side*1.245,y+.49,z,.23,.64,1.04,round);
    part(wood,x+side*1.245,y+.805,z,.22,.05,.89,round)
   }
   const t=z-.94;
   part(black,x,y+.045,t,.48,.08,.48,disk);
   part(gold,x,y+.24,t,.08,.42,.08,disk);
   part(gold,x,y+.445,t,1.37,.05,.53,round);
   part(wood,x,y+.48,t,1.38,.055,.54,round);
   for(const side of [-1,1]){
    const xx=x+side*.46;
    part(porcelain,xx,y+.52,t,.18,.02,.18,disk);
    part(porcelain,xx,y+.58,t,.102,.113,.102,disk);
    part(black,xx,y+.638,t,.085,.005,.085,disk)
   }
   part(gold,x,y+.58,t,.145,.15,.145,disk);
   for(let n=-2;n<=2;n++)part(leaf,x+.035*n,y+.705,t,.054,.21-.026*Math.abs(n),.063,plant,n*.51);
   part(glow,x,3.62,z,.19,.045,.19,disk);
   part(shine,x,2.8-r*.18,-3.64,1.3,.022,.01)
  }
 }
 for(const [m,items] of batches)for(const [g,matrices] of items){
  const mesh=new THREE.InstancedMesh(g,m,matrices.length);
  matrices.forEach((matrix,k)=>mesh.setMatrixAt(k,matrix));room.add(mesh);if(m===leather)room.userData.sofas=mesh
 }
}
function release(group){
 if(!group)return;
 const objs=new Set();
 group.traverse(o=>{if(o.isInstancedMesh)objs.add(o);if(o.geometry)objs.add(o.geometry);
 if(o.material){objs.add(o.material);if(o.material.map)objs.add(o.material.map)}});
 group.removeFromParent?.();if(group.parent)group.parent.remove(group);
 for(const o of objs)o.dispose?.()
}
function skyDome(){
 const g=new THREE.SphereGeometry(1350,40,28);
 const m=new THREE.ShaderMaterial({uniforms:{nightMix:{value:0}},side:THREE.BackSide,depthWrite:false,
 vertexShader:`varying vec3 ray;
 void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 ray;uniform float nightMix;
 float h(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float n(vec2 p){vec2 k=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(h(k),h(k+vec2(1,0)),u.x),mix(h(k+vec2(0,1)),h(k+1.),u.x),u.y);}
 void main(){
 vec3 dir=normalize(ray);float y=max(0.,dir.y);
 vec2 p=dir.xz/(y+.12)*2.5;
 float cloud=.51*n(p)+.25*n(2.1*p)+.125*n(4.4*p)+.063*n(9.*p)+.031*n(p*21.)+.016*n(p*42.);
 float sun=max(0.,dot(dir,normalize(vec3(.6,.58,-.5))));
 vec3 c=mix(vec3(.93,.94,.94),vec3(.13,.40,.70),pow(y,.52));
 c=mix(c,vec3(.98,.98,.98),smoothstep(.48,.78,cloud)*.92);
 c+=vec3(1.,.90,.72)*(.18*pow(sun,9.)+.7*pow(sun,240.));
 vec3 nightSky=mix(vec3(.49,.316,.349),vec3(.023,.053,.147),smoothstep(.015,.31,y));
 nightSky+=vec3(.055,.076,.113)*smoothstep(.42,.81,cloud);
 nightSky+=step(.9985,h(floor(530.*dir.xz)))*.39*smoothstep(.12,.74,y);
 gl_FragColor=vec4(mix(c,nightSky,nightMix),1.);
 }`});
 const o=new THREE.Mesh(g,m);o.renderOrder=100;o.visible=false;G.userData.sky=o;G.add(o)
}
// Bake individual seat colours and aisle shadows into the distant banks.
// Geometry replaces the closest banks when the camera is in a row.
function seatColour(p,t,f,u){
 const id=profile.design,v=p+u,k=profile.id;
 if(t===2)return venues[k][2];
 const pal=['#2073ab','#ecb331','#23945e','#bb2638'];
 if(k==='bayern'&&t===0)return '#bc1c31';
 if(id==='flame'&&t===1&&f<Math.pow(.5+.5*Math.cos(v*TAU*.5),2)*.83)return '#ee842d';
 if(id==='ends'&&Math.abs(Math.sin(v*TAU/20))<.52)return '#cf7629';
 if(id==='bands'&&f>.57)return '#dedcd3';
 if(id==='rainbow')return pal[Math.floor(v*2)%4];
 if(id==='check')return (Math.floor(v*2)+t)%2?'#e3a535':'#2c4994';
 if(id==='blocks')return Math.floor(v*1.5)%3===0?'#d6dcd9':colors[(p+t)%2];
 if(id==='wave'&&Math.abs(f-.5-.29*Math.sin(v*3))<.09)return '#c2dce3';
 if(id==='split'&&t===0&&p%4===1)return '#e1e2de';
 if(id==='stripes')return f>.66||p%4===0?'#edc029':'#2397a0';
 if(id==='confetti'&&Math.sin(1548*v+751*f)>.54)return '#c67b44';
 if(id==='milan')return ['#2a9060','#b84a34','#284684','#df7841'][Math.floor((v+2.5)/5)%4];
 if(id==='psg'&&Math.abs(u+p-5)<.44+f*.46)return '#d92543';
 if(id==='rio')return ['#4f9e9c','#e5c647','#76abd0'][Math.floor(v*1.6+f*2)%3];
 if(id==='river'&&Math.abs(f-.5)<.12)return '#cc2427';
 if(id==='aztec'&&Math.cos(f*10-v*2.5)>.1)return '#ac3036';
 if(k==='bvb'&&(p%5===0||f<.12))return '#2d2924';
 return colors[t]
}
function bankTexture(t){
 const vip=t===2;
 const W=Math.min(R.capabilities.maxTextureSize,4096),H=vip?128:512;
 return tex(W,H,(x,w,h)=>{
 const cw=w/20,nr=vip?3:Math.max(12,Math.round(steps[t][2]/.84)),rh=h/nr;
 x.fillStyle='#1a232a';x.fillRect(0,0,w,h);
 for(let p=0;p<20;p++){
 const [u,v]=rng(p),d=steps[t][0]+steps[t][2]*.5;
 const n=Math.min(60,Math.floor(P(u,d,0).distanceTo(P(v,d,0))/(vip?.85:.59))),sw=cw/n;
 for(let r=0;r<nr;r++)for(let j=0;j<n;j++){
 const f=r/nr,y=h-rh*(r+1),a=p*cw+j*sw;
 x.fillStyle=seatColour(p,t,f,j/n);x.fillRect(a,y,sw*.94,rh*.87);
 x.fillStyle='#ffffff48';x.fillRect(a,y,sw*.92,rh*.1);
 x.fillStyle='#060f2366';x.fillRect(a,y+rh*.48,sw*.94,rh*.29);
 x.fillStyle='#0b1624'+(12+(p*9+j*19+r*13)%38).toString(16).padStart(2,'0');x.fillRect(a,y,sw,rh)
 }
 if(!vip){
 const k=p*cw+cw*.44,y=h*.61;
 x.fillStyle='#868b8c';x.fillRect(k-2,y-3,cw*.13+4,rh*4+4);
 x.fillStyle='#111b24';x.fillRect(k,y,cw*.13,rh*4);
 x.fillStyle='#c7ced0';x.fillRect(k,y,cw*.13,2)
 }
 }
 const label=({camp:'MÉS QUE UN CLUB',real:'REAL MADRID',united:'MANCHESTER UNITED',lfc:'LIVERPOOL',city:'CITY',wembley:'WEMBLEY',bayern:'BAYERN MÜNCHEN',bvb:'BVB 09',psg:'PARIS',river:'RIVER PLATE'})[profile.design];
 if(label&&t===(['camp','bayern'].includes(profile.id)?1:0)){
 x.save();x.translate(w*.75,h*.52);x.scale(1,1);x.textAlign='center';x.textBaseline='middle';
 x.font='900 '+Math.floor(h*.39)+'px Arial';x.fillStyle=profile.id==='camp'?'#f7cc40':profile.id==='bvb'?'#211e1b':'#ebe9e4';x.fillText(label,0,0,w*.183);x.restore();
 for(let j=0;j<nr;j++){x.fillStyle='#0a112655';x.fillRect(0,j*rh,w,rh*.25)}
 }
 const gr=x.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#07152077');gr.addColorStop(.48,'#10172217');gr.addColorStop(.5,'#ffffff08');gr.addColorStop(1,'#191f2c19');x.fillStyle=gr;x.fillRect(0,0,w,h)
 })
}

// Mid-distance seat backs use strips following each row rather than thousands of draw calls.
function distantRows(s,stamp){
 const [a,b]=rng(s.p),[d,h,w,rise]=steps[s.t],vip=s.t===2;
 const rows=vip?3:Math.max(12,Math.round(w/.84)),length=P(a,d+w*.5,h).distanceTo(P(b,d+w*.5,h));
 const cols=Math.min(60,Math.floor(length/(vip?.85:.59))),pos=[],uv=[],index=[],local=[];
 for(let r=0;r<rows;r++){
 const f=(r+.5)/rows;
 for(let j=0;j<=18;j++){
 const u=j/18,p=P(a+(b-a)*u,d+w*f,h+rise*f),k=pos.length/3;
 pos.push(p.x,p.y+.22,p.z,p.x,p.y+.9,p.z);
 uv.push((s.p+u)/20,f-.15/rows,(s.p+u)/20,f+.29/rows);
 local.push(u*cols,0,f,u*cols,1,f);
 if(j)index.push(k-2,k,k-1,k,k+1,k-1)
 }
 }
 const g=new THREE.BufferGeometry();
 for(const [name,data,dim] of [['position',pos,3],['uv',uv,2],['local',local,3]])g.setAttribute(name,new THREE.Float32BufferAttribute(data,dim));
 g.setIndex(index);
 const m=new THREE.ShaderMaterial({side:DS,uniforms:{atlas:{value:stamp},vip:{value:vip},sec:{value:s.p}},
 vertexShader:`attribute vec3 local;varying vec3 samplePos;varying vec2 coord;
 void main(){samplePos=local;coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 samplePos;varying vec2 coord;uniform sampler2D atlas;uniform bool vip;uniform float sec;
 void main(){float x=abs(fract(samplePos.x)-.5)*2.,y=samplePos.y;
 if(x>.91||y>1.-.16*pow(x,6.))discard;
 if(!vip&&abs(coord.x*20.-sec-.50)<.066&&samplePos.z<.40&&samplePos.z>.25)discard;
 vec3 c=texture2D(atlas,coord).rgb;
 c*=.90+.14*fract(sin(dot(floor(samplePos.xy)+floor(samplePos.zz*100.),vec2(.71,1.97)))*812.279);
 
 float ao=mix(.47,1.04,smoothstep(.0,.68,y));
 gl_FragColor=vec4(c*ao+.079*smoothstep(.85,1.,y),1.);}`});
 return new THREE.Mesh(g,m)
}

function surface(a,b,d,e,h,j,count=10,repeat=1){
 const pos=[],uv=[],idx=[];
 for(let i=0;i<=count;i++){
 const t=a+(b-a)*i/count;
 for(const q of [P(t,d,h),P(t,e,j)])pos.push(q.x,q.y,q.z);
 uv.push(repeat*i/count,0,repeat*i/count,1);
 const k=i*2;if(i)idx.push(k-2,k,k-1,k,k+1,k-1)
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g
}
function tex(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Math.min(4,R.capabilities.getMaxAnisotropy());return t
}
function turf(cr,resolution=1536){
 const w=Math.min(resolution,R.capabilities.maxTextureSize),h=Math.round(w*A.b/A.a);
 return tex(w,h,(x,W,H)=>{
 const m=W/(2*A.a);x.translate(W/2,H/2);x.scale(m,m);
 x.fillStyle='#385c39';x.fillRect(-110,-110,220,220);
 if(A.track){
 for(let i=8;i>=0;i--){x.fillStyle=i?'#a65342':'#376c44';x.strokeStyle='#edc7af';x.lineWidth=.065;
 x.beginPath();x.roundRect(-79-i*1.1,-38-i*1.1,158+2.2*i,76+2.2*i,38+i*1.1);x.fill();x.stroke()}
 }
 for(let i=-8;i<8;i++){x.fillStyle=night?(i%2?'#7fb645':'#95c34e'):(i%2?'#498239':'#5d913f');x.fillRect(i*(cr?11:6.5625),cr?-86:-34,cr?11:6.5625,cr?172:68)}
 x.strokeStyle='#f7f8ed';x.lineWidth=.14;
 const arc=(a,b,r,start=0,end=TAU)=>{x.beginPath();x.arc(a,b,r,start,end);x.stroke()};
 const line=(a,b,c,d)=>{x.beginPath();x.moveTo(a,b);x.lineTo(c,d);x.stroke()};
 if(cr){
 x.beginPath();x.ellipse(0,0,A.a-3,A.b-3,0,0,TAU);x.stroke();
 x.setLineDash([.45,.6]);x.beginPath();x.roundRect(-37.49,-27.43,74.98,54.86,27.43);x.stroke();x.setLineDash([]);
 for(let i=-2;i<=2;i++){x.fillStyle=i?'#899255':'#cbb27d';x.fillRect(-12,i*3.1-1.52,24,3.04)}
 for(const d of [-1,1]){line(10.06*d,-1.32,10.06*d,1.32);line(8.84*d,-2.1,8.84*d,2.1);for(const s of [-1,1])line(8.84*d,s*1.32,11.28*d,s*1.32)}
 }else{
 x.strokeRect(-52.5,-34,105,68);line(0,-34,0,34);arc(0,0,9.15);arc(0,0,.12);
 for(let i=0;i<2;i++){x.strokeRect(-52.5,-20.16,16.5,40.32);x.strokeRect(-52.5,-9.16,5.5,18.32);arc(-41.5,0,.13);arc(-41.5,0,9.15,-.925,.925);arc(-52.5,-34,1,0,Math.PI/2);arc(-52.5,34,1,-Math.PI/2,0);x.rotate(Math.PI)}
 }
 let seed=18347;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const grain=document.createElement('canvas');grain.width=grain.height=512;const gx=grain.getContext('2d');
 for(let i=0;i<22000;i++){if(i%1000===0)gx.fillStyle=i%2000?'#14231241':'#dadd9e38';gx.fillRect(rand()*512,rand()*512,1.3,2.7)}
 x.save();x.resetTransform();x.fillStyle=x.createPattern(grain,'repeat');x.fillRect(0,0,W,H);x.restore();
 if(profile.roof!=='none'&&!night){
 x.save();x.beginPath();x.rect(-110,-105,220,210);
 x.roundRect(-A.a*.99,-A.b*1.41,A.a*2.34,A.b*2.16,cr?A.b:12);
 x.fillStyle='#11263956';x.fill('evenodd');x.restore()
 }
 const shade=x.createRadialGradient(0,0,12,0,0,A.a*1.12);shade.addColorStop(0,night?'#fff7a32b':'#ffffff08');shade.addColorStop(1,night?'#12231977':'#0616226e');x.fillStyle=shade;x.fillRect(-110,-110,220,220)
 })
}

// Batch stationary panels by material. Keep individual stand meshes for ray picking.
function batchPanels(list){
 const grouped=new Map();
 for(const m of list){
  if(!grouped.has(m.material))grouped.set(m.material,[]);
  grouped.get(m.material).push(m.geometry);G.remove(m)
 }
 const merged=[];
 for(const [mat,parts] of grouped){
  const g=new THREE.BufferGeometry(),idx=[];
  let offset=0;
  for(const part of parts){
   for(const i of part.index.array)idx.push(i+offset);
   offset+=part.attributes.position.count
  }
  for(const key of Object.keys(parts[0].attributes)){
   const size=parts[0].attributes[key].itemSize,buf=new Float32Array(offset*size);
   let k=0;
   for(const part of parts){const a=part.attributes[key].array;buf.set(a,k);k+=a.length}
   g.setAttribute(key,new THREE.BufferAttribute(buf,size))
  }
  g.setIndex(idx);
  const mesh=new THREE.Mesh(g,mat);G.add(mesh);merged.push(mesh);
  parts.forEach(p=>p.dispose())
 }
 return merged
}
function build(st){
 document.body.classList.remove('inside','panorama');preview=null;G?.userData.altPitch?.dispose();release(G);
 nearGroup=null;G=new THREE.Group();sc.add(G);sc.fog.density=.00018;meshes=[];roof=[];hov=null;
 const cr=st.sport==='cricket';
 profile=profiles[st.name]||profiles[cr?'Eden Gardens':'Emirates Stadium'];
 const {shape,a,b,roof:cover,id,bays,poles}=profile;
 const size=Math.max(.53,Math.min(1.52,Math.sqrt(st.cap/57000)));
 const low=['jaipur','mohali','hpca','pune','blr','odisha','lahore','scg','oval','guwahati','lords'].includes(id);
 const steep=['real','lfc','bvb','milan','aztec','psg'].includes(id);
 const stacked=['mcg','real','aztec','metlife','milan','united','camp','lusail'].includes(id);
 const depth=21*size,H=depth*(low?.30:steep?.56:.45)+1.65,deck=depth+5.4,sill=H+(stacked?7.2:4.8),rise=depth*(steep?.92:low?.65:.75);
 A={a,b,n:({b2:2.03,b3:2.43,box:5.8,square:11,curve:3.9,track:2.8})[shape],track:shape==='track',deck,sill,rise};
 steps=[[0,1.65,depth,H-1.65],[deck,sill,depth*1.08,rise],[depth+.8,H+.85,3.9,2.1]];
 const edge=deck+depth*1.08,top=sill+rise;
 colors=profile.colors;skyDome();
 const mat=(color,opt={})=>new THREE.MeshLambertMaterial({color,side:DS,...opt}),lit=(color,map=null)=>new THREE.MeshBasicMaterial({color,map,side:DS});
 const add=(g,m,p=V())=>{const o=new THREE.Mesh(g,m);o.position.copy(p);G.add(o);return o};
 const cube=new THREE.BoxGeometry(),batch=new Map();
 const box=(w,h,l,m,p,rot=0)=>{
 const o=new THREE.Object3D();o.position.copy(p);o.rotation.y=rot;o.scale.set(w,h,l);
 if(!batch.has(m))batch.set(m,[]);batch.get(m).push(o);return o};
 const beam=(p,q,w,m)=>{const o=box(w,w,p.distanceTo(q),m,p.clone().lerp(q,.5));o.lookAt(q);return o};
 const band=(d,e,y,z,m,rep=1)=>add(surface(0,TAU,d,e,y,z,240,rep),m);
 const fascia=mat(id==='milan'||id==='bengaluru'||id==='delhi'?0xb6242d:cover==='weave'?0xb39555:0x515c65);
 const concrete=mat(0xa8a6a1),metal=mat(0x929ba1),dark=mat(0x202832),white=mat(0xe4e6e6),light=lit(0xfff9df),gold=mat(0xd8aa57);
 const sign=(label,bg,ink)=>lit(0xffffff,tex(1024,80,x=>{x.fillStyle=bg;x.fillRect(0,0,1024,80);x.fillStyle=ink;x.font='bold 46px Arial';x.textAlign='center';x.fillText(label,512,56,945)}));
 G.userData.fieldNight=night;const field=G.userData.field=add(new THREE.PlaneGeometry(a*2,b*2),lit(0xffffff,turf(cr)),V(0,.05,0));field.rotation.x=-Math.PI/2;field.renderOrder=-5;

 band(0,0,0,1.04,sign('SEATZO     /     '+st.city.toUpperCase(),'#19293b','#dbe6f4'),30);
 band(0,0,1.04,1.65,concrete);band(depth,depth,H-.15,H+.8,dark);
 band(depth,depth+1,H+.8,H+.8,metal);
 const windows=lit(0xffffff,tex(512,112,x=>{
 const g=x.createLinearGradient(0,0,0,112);g.addColorStop(0,'#0e1720');g.addColorStop(.54,'#546b75');g.addColorStop(1,'#131e25');x.fillStyle=g;x.fillRect(0,0,512,112);
 for(let i=0;i<10;i++){x.fillStyle='#1f2831';x.fillRect(i*51,0,4,112);x.fillStyle='#ffe1a4';x.fillRect(i*51+6,13,35,3);x.fillStyle='#abc7d455';x.fillRect(i*51+8,47,42,25)}
 }));
 band(depth+4.8,depth+4.8,H+2.8,H+4.6,windows,profile.bays);
 band(depth+4.7,deck,H+4.6,H+4.6,dark);
 band(deck,deck,H+4.6,H+4.8,metal);
 const baysVIP=Math.max(24,Math.round(TAU*(a+depth)/venues[id][6]));
 for(let k=0;k<baysVIP;k++){
  const t=k*TAU/baysVIP;
  beam(P(t,depth+4.68,H+2.8),P(t,depth+4.68,H+4.62),.135,metal);
  beam(P(t,depth+4.65,H+4.58),P(t,depth+3.72,H+4.58),.12,metal);
  if(k%3===0)beam(P(t,depth+.68,H+1.03),P(t,depth+4.61,H+3.14),.085,metal)
 }
 const trim=sign(id==='united'?'MANCHESTER   UNITED':st.name.toUpperCase(),id==='psg'?'#b62039':'#17212c','#ece9df');
 band(depth-.08,depth-.08,H-.06,H+.65,trim,25);
 band(depth+.45,depth+.45,H+.85,H+1.44,mat(0x90abbd,{transparent:true,opacity:.23,depthWrite:false}));
 band(depth+.45,depth+.45,H+1.44,H+1.48,metal);
 band(edge+.12,edge+.12,0,top+1,dark);
 const edges=[],inks=[];
 function markEdge(a,b,t){
  edges.push(a.x,a.y+.32,a.z,b.x,b.y+.32,b.z);
  const col=new THREE.Color(tierInk[t]);inks.push(col.r,col.g,col.b,col.r,col.g,col.b)
 }
 far=[];const stamps=[0,1,2].map(bankTexture);
 // Shared, instanced concourse entrances on the aisles between seating blocks.
 const portals=Array.from({length:4},(_,k)=>lit(0xffffff,tex(512,96,x=>{
  x.fillStyle='#095dba';x.fillRect(0,0,256,96);
  x.fillStyle='#00794e';x.fillRect(256,0,256,96);
  x.fillStyle='white';x.font='bold 48px Arial';x.textAlign='center';
  x.fillText('ENTRY '+(k+1),128,65);x.fillText('EXIT ↑',384,65)
 })));
 const recess=lit(0x080f19);
 function concourse(base,number,width){
  const angle=Math.atan2(-base.x,-base.z);
  const local=(x,y,z)=>V(x,y,z).applyAxisAngle(V(0,1,0),angle).add(base);
  const slab=(w,h,l,m,x,y,z)=>box(w*width,h,l,m,local(x*width,y,z),angle);
  slab(3.6,2.55,.1,recess,0,1.27,0);
  slab(4,.18,1.55,metal,0,2.63,-.48);
  slab(3.96,.74,.16,portals[number],0,2.98,.22);
  slab(3.5,.055,.12,light,0,2.5,.16);
  for(const side of [-1,1]){
   slab(.2,2.62,1.52,concrete,side*1.88,1.31,-.48);
   slab(.09,1.94,.08,metal,side*1.43,.98,.08);
   beam(local(side*1.6*width,.9,.16),local(side*.88*width,.6,.16),.066,gold)
  }
  slab(.1,2.46,.15,metal,0,1.23,.14);
  for(let j=0;j<4;j++)slab(3.55,.11,.3,concrete,0,.05-j*.1,.24+j*.3)
 }
 const stairs=lit(0xffffff,tex(64,512,x=>{
 x.fillStyle=profile.design==='gold'?'#dca339':'#9a9c9f';x.fillRect(0,0,64,512);
 for(let i=0;i<32;i++){x.fillStyle='#303940';x.fillRect(0,16*i,64,5);x.fillStyle='#fffc';x.fillRect(0,16*i+6,64,2)}
 }));
 for(const s of S.ev.sections){
 const [u,v]=rng(s.p),[d,h,w,rise]=steps[s.t],g=surface(u,v,d,d+w,h,h+rise,20,1);
 for(let k=0;k<20;k++){
  const l=u+(v-u)*k/20,r=u+(v-u)*(k+1)/20;
  markEdge(P(l,d,h),P(r,d,h),s.t);
  markEdge(P(l,d+w,h+rise),P(r,d+w,h+rise),s.t)
 }
 for(const angle of [u,v])markEdge(P(angle,d,h),P(angle,d+w,h+rise),s.t)
 const uv=g.attributes.uv;
 for(let j=0;j<uv.count;j++)uv.setX(j,(s.p+uv.getX(j))/20);
 const m=add(g,lit(0xffffff,stamps[s.t]));m.userData.i=s.i;meshes.push(m);const backs=distantRows(s,stamps[s.t]);backs.visible=false;G.add(backs);far.push(backs);
 add(surface(v,v+.016,d,d+w,h,h+rise,4),stairs);
 if(s.t!==2){
 const lo=P(v+.008,d,h),hi=P(v+.008,d+w,h+rise);
 const middle=lo.clone().lerp(hi,.54);
 const span=P(v,d+.54*w,h+.54*rise).distanceTo(P(v+.016,d+.54*w,h+.54*rise));
 concourse(middle,Math.floor(s.p/5),Math.min(1,span/4+.16));
 for(let j=0;j<4;j++){
 if(j===2)continue;
 const first=lo.clone().lerp(hi,j/4+.04),last=lo.clone().lerp(hi,j/4+.21);
 const p=first.clone().add(V(0,.78,0)),q=last.clone().add(V(0,.78,0));
 beam(first,p,.044,metal);beam(p,q,.048,metal);beam(last,q,.044,metal)
 }
 }
 }
 if(['delhi','mohali','uppal','chepauk','pune','lahore','eden','hpca','holkar','colombo','wanderers','lords','scg','oval','jaipur'].includes(id)){
 const span=({delhi:.39,uppal:.34,hpca:.24,lords:.23,jaipur:.26,scg:.27})[id]||.2;
 const extra=({delhi:13,uppal:8,hpca:7,jaipur:5,holkar:8})[id]||6;
 const centre=Math.PI;
 for(let j=0;j<3;j++){
 const y=top+(j*extra/3),b0=centre-span,b1=centre+span;
 add(surface(b0,b1,edge+.45,edge+.45,y,y+extra/3,18,3),windows);
 add(surface(b0,b1,edge-.2,edge+.5,y+extra/3,y+extra/3,18),white);
 add(surface(b0,b1,edge-.2,edge-.2,y+extra/3-.25,y+extra/3,18),id==='delhi'?fascia:white);
 for(let k=0;k<=8;k++){const t=b0+(b1-b0)*k/8;beam(P(t,edge+.13,y),P(t,edge+.13,y+extra/3),.28,white)}
 }
 }
 if(stacked){
 const d=deck,h=sill-2.24;
 band(d-.04,d-.04,h-.1,h+1.89,windows,35);band(d-.18,d-.18,h+1.90,h+2.17,white)
 }
 // Each roof bay has a back span, a compression rim and radial bracing.
 const lamp=lit(0xffffff,tex(128,32,x=>{x.fillStyle='#263447';x.fillRect(0,0,128,32);
 for(let i=0;i<16;i++){x.fillStyle='#fff9ed';x.fillRect(i%8*16+2,Math.floor(i/8)*16+2,12,12)}}));
 const skin=mat(cover==='dark'?0x515460:id==='lusail'?0xd9bc86:0xe3e4df,{transparent:true,opacity:.17,depthWrite:false});
 const glass=mat(cover==='diamond'?0x258786:0xb8d4e6,{transparent:true,opacity:.22,depthWrite:false});
 const ribs=cover==='weave'?gold:cover==='dark'||cover==='flat'?dark:metal;
 const short=['guwahati','blr','lahore','wanderers','scg'].includes(id);
 const inner=depth*venues[id][5];
 function supported(t){
 const s=Math.sin(t);
 if(cover==='none')return false;
 if(cover==='single')return Math.cos(t)>.91;
 if(cover==='main')return s<-.66;
 if(cover==='wing'||short)return Math.abs(s)>(id==='eden'?.61:.52)&&heightFactor(t)>.52;
 if(['lords','chepauk','uppal','dyp','oval','holkar'].includes(id))return Math.abs(s)>.35;
 return true
 }
 const arch=['arch','sail','peaks','diamond'].includes(cover);
 for(let j=0;j<bays;j++){
 const da=TAU/bays,u=j*da,v=u+da,t=u+da/2;
 if(!supported(t))continue;
 const enclosed=['flat','retract','lattice','shell','dark','weave'].includes(cover);
 if(enclosed){
 add(surface(u,v,edge+.4,edge+.4,top,top+6.8,6,2),windows);
 add(surface(u,v,edge+.15,edge+.15,top+5.7,top+6.45,6),fascia)
 }
 const offset=cover==='fold'?j%2*2:0;
 const high=top+6+offset,out=edge+2;
 const tip=(t,k)=>P(t,inner,high-(cover==='flat'?3:1)+(arch?Math.sin(k*Math.PI)*2.35:0));
 const base=(t,k)=>P(t,out,high+1+(cover==='peaks'?Math.cos(k*TAU)*2:0));
 for(let i=0;i<4;i++){
 const a=u+da*i/4,b=a+da/4;
 const p=base(a,i/4),q=base(b,(i+1)/4),r=tip(a,i/4),s=tip(b,(i+1)/4);
 const g=new THREE.BufferGeometry().setFromPoints([p,q,r,s]);g.setIndex([0,1,2,2,1,3]);g.computeVertexNormals();
 roof.push(add(g,cover==='diamond'&&i%3!==0?glass:skin));
 beam(r,s,.31,fascia);
 const trussHeight=cover==='flat'?1.87:cover==='ring'?1.25:.76;
 const bottom=r.clone().add(V(0,-trussHeight,0)),next=s.clone().add(V(0,-trussHeight,0));
 beam(bottom,next,.11,fascia);beam(bottom,s,.105,ribs);beam(r,next,.098,ribs);
 const shadePoint=p.clone().lerp(r,.69),shadeEnd=q.clone().lerp(s,.69);
 beam(shadePoint,shadeEnd,.15,metal);
 if(cover==='flat'||cover==='retract'||cover==='dark'){
 for(let step=1;step<=3;step++)beam(p.clone().lerp(r,step*.2),q.clone().lerp(s,step*.2),.18,fascia)
 }
 beam(p,q,.34,metal);
 if(cover==='weave'||cover==='lattice'||cover==='flat'||cover==='retract')beam(p,r,.115,ribs);
 if(cover==='weave'){beam(p,s,.2,gold);beam(q,r,.2,gold)}
 if(!poles||id==='motera')beam(r.clone().add(V(0,-.36,0)),s.clone().add(V(0,-.36,0)),.36,lamp)
 }
 const p=base(u,0),q=tip(u,0),z=p.clone().add(V(0,-2.1,0));
 beam(p,q,.27,ribs);beam(z,q,.18,ribs);beam(P(u,edge,top),p,.48,metal);beam(P(u,edge,top),base(v,1),.18,metal);beam(p,base(v,1),.6,metal);
 for(let k=0;k<8;k++)beam((k%2?p:z).clone().lerp(q,k/8),(k%2?z:p).clone().lerp(q,(k+1)/8),.1,ribs);
 if(['peaks','wave','fold'].includes(cover)){
 const peak=p.clone().add(V(0,7,0));beam(p,peak,.27,white);beam(peak,q,.086,white);beam(peak,P(u,edge+7,top-6),.09,white)
 }
 if(cover==='retract')add(surface(u,v,inner-.15,inner-.15,high-5,high-1.25,6),trim);
 if(id==='milan'||id==='united') {
 const r=base(v,1),s=p.clone().lerp(r,.5).add(V(0,3.5,0));beam(p,s,.45,fascia);beam(s,r,.45,fascia);beam(p.clone().add(V(0,3.5,0)),r.clone().add(V(0,3.5,0)),.4,fascia)
 }
 }
 for(let j=0;j<poles;j++){
 const t=(j+.5)*TAU/poles,p=P(t,edge+5,0),h=top+(poles>10?4:id==='mcg'?32:20),peak=V(p.x,h,p.z);
 beam(p,peak,poles>10?.47:1.1,metal);
 const rot=Math.atan2(-p.x,-p.z);
 box(poles>10?6:11,poles>10?2.5:5,.85,lamp,peak,rot);
 if(poles<10)for(const side of [-1,1])beam(p.clone().add(V(side*2,0,side*1.3)),peak,.21,metal)
 }


 // Landmarks seen from across the pitch.
 if(id==='wembley'){
 const point=(u,side)=>V((a+edge+4)*Math.cos(u),top+3+95*Math.sin(u)+2*Math.cos(side),-24-28*Math.sin(u)+2*Math.sin(side));
 for(let j=0;j<60;j++){
 const u=j*Math.PI/60,v=u+Math.PI/60;
 for(let k=0;k<4;k++){const t=k*TAU/4;beam(point(u,t),point(v,t),.44,white);beam(point(u,t),point(v,t+Math.PI/2),.23,white)}
 if(j%3===0)beam(point(u,0),V(point(u,0).x*.86,top+6,-b-edge),.16,white)
 }
 }
 if(id==='milan')for(let j=0;j<12;j++){
 if(j===3)continue;
 const p=P(j*TAU/12+Math.PI/12,edge+3,0);
 add(new THREE.CylinderGeometry(4,4,top+8,24),concrete,V(p.x,(top+8)/2,p.z));
 const spiral=new THREE.CatmullRomCurve3(Array.from({length:90},(_,i)=>V(p.x+4.4*Math.cos(i*.5),i*(top+7)/90,p.z+4.4*Math.sin(i*.5))));
 add(new THREE.TubeGeometry(spiral,120,.54,5,false),metal)
 }
 if(id==='bvb')for(let j=0;j<8;j++){
 const p=P((j+.5)*TAU/8,edge+1,0),q=V(p.x,top+18,p.z);
 beam(p,q,1.65,gold);beam(q,P((j+.5)*TAU/8,6,top+5),.48,gold)
 }
 const ends=['lords','scg','hpca','jaipur','mohali','delhi','kolkata','chepauk','lahore','colombo','oval','uppal','pune','holkar','eden','wanderers'];
 if(ends.includes(id)&&id!=='kolkata'){
 const classic=['lords','scg','oval'].includes(id),hill=id==='hpca';
 const y=P(Math.PI,edge,top).y-1,x=-a-edge-4,z=0;
 const brick=mat(hill?0xe6ba70:classic?0x964635:id==='jaipur'?0xe18676:0xc1bfba);
 const cap=mat(hill?0xa62927:id==='scg'?0x338455:0x405053);
 box(13,15,40,brick,V(x,y+1,z));
 for(let j=0;j<3;j++){
 box(.35,2.5,39,windows,V(x+6.6,y+j*4-3,0));box(3,.37,41,white,V(x+7,y+j*4-4.3,0));
 for(let k=-18;k<=18;k+=4)box(.53,3.8,.32,white,V(x+7,y+j*4-2.5,k))
 }
 box(15,.9,43,cap,V(x,y+8.7,0));
 if(classic||hill)for(let k=-1;k<=1;k++){
 const z=k*14;box(9,4,8,brick,V(x,y+10,z));
 const h=hill?8:5;add(new THREE.ConeGeometry(8,h,4),cap,V(x,y+12+h/2,z)).rotation.y=.785;
 beam(V(x,12+y+h,z),V(x,y+h+15,z),.14,white)
 }
 if(id==='lords'){
 const side=a+edge-1,cy=P(0,edge,top).y+6;
 for(const z of [-10,10])box(3,cy,2,white,V(side,cy/2,z));
 add(new THREE.SphereGeometry(1,32,20),white,V(side,cy,0)).scale.set(9,6,20);
 add(new THREE.SphereGeometry(1,32,16),dark,V(side-4.1,cy,0)).scale.set(6.5,3.4,17)
 }
 }
 if(id==='hpca'){
 // Two irregular ridgelines beyond the open terraces.
 for(let j=0;j<2;j++){
 const g=new THREE.PlaneGeometry(1,1,760,48),pos=g.attributes.position;
 for(let k=0;k<pos.count;k++){
 const u=pos.getX(k)+.5,v=pos.getY(k)+.5,t=u*TAU,r=390+j*170+v*61+Math.sin(t*51+v*5)*12+Math.sin(t*18)*16+Math.cos(t*109+v*13)*4;
 const level=(.69-.37*Math.sin(t))*(1+.19*Math.sin(t*7)+.115*Math.cos(t*24)+.048*Math.cos(t*101)+.027*Math.cos(t*209+v)+.018*Math.sin(t*356+v*7));
 pos.setXYZ(k,r*Math.cos(t),v*(90+j*67)*level-4,r*Math.sin(t))
 }
 g.computeVertexNormals();const peaks=tex(1536,128,x=>{const f=x.createLinearGradient(0,0,0,128);f.addColorStop(0,j?'#eaeff2':'#647d85');f.addColorStop(.21,'#667a90');f.addColorStop(1,'#3b5c52');x.fillStyle=f;x.fillRect(0,0,1536,128);for(let k=0;k<9000;k++){x.fillStyle=k%2?"#0e203746":"#dee7ec51";const q=Math.random()*1536;x.fillRect(q,Math.random()*116,.7,Math.sin(q*11)*6+7)}});
 add(g,mat(0xffffff,{map:peaks,flatShading:true}))
 }
 }
 const board=lit(0xffffff,tex(1024,448,x=>{
 x.fillStyle='#081220';x.fillRect(0,0,1024,448);x.textAlign='center';x.fillStyle='#e7effa';x.font='bold 59px Arial';x.fillText(st.name.toUpperCase(),512,110,952);
 x.fillStyle='#ffc269';x.font='bold 122px Arial';x.fillText(room&&show?show.title.toUpperCase():(cr?'CRICKET':'FOOTBALL'),512,277,960);x.fillStyle='#a8d5ea';x.font='40px Arial';x.fillText(room&&show?show.date+'   •   '+show.time+' IST':'SEATZO   •   '+st.city.toUpperCase(),512,390,900)
 }));
 const monitors=id==='metlife'?[.75,2.39,3.89,5.53]:id==='real'?[]:id==='river'?[0]:[.52,Math.PI+.52];
 for(const t of monitors){
 const p=P(t,edge+.2,top+3.65);const size=id==='metlife'?24:15;
 const screen=add(new THREE.PlaneGeometry(size,size*.4375),board,p);screen.lookAt(0,p.y,0)
 }
 const netTex=tex(128,128,x=>{x.clearRect(0,0,128,128);x.fillStyle='#ffffffab';x.fillRect(0,0,5,128);x.fillRect(0,0,128,5)});
 for(const side of [-1,1]){
 if(cr){
 for(const z of [-.115,0,.115])box(.04,.72,.04,white,V(10.06*side,.41,z));box(.045,.035,.29,white,V(10.06*side,.79,0));
 box(.22,4.8,13,white,V((a-.5)*side,2.45,0))
 }else{
 for(const z of [-3.66,3.66])box(.12,2.44,.12,white,V(52.5*side,1.27,z));
 box(.12,.12,7.44,white,V(52.5*side,2.49,0));
 const net=(w,h,p,rot)=>{const t=netTex.clone();t.repeat.set(w*7,h*7);t.needsUpdate=true;const o=add(new THREE.PlaneGeometry(w,h),mat(0xffffff,{map:t,transparent:true,depthWrite:false}),p);o.rotation.set(...rot)};
 net(7.32,2.44,V(54.5*side,1.27,0),[0,Math.PI/2,0]);net(2,7.32,V(53.5*side,2.49,0),[Math.PI/2,0,0]);
 for(const z of [-3.66,3.66])net(2,2.44,V(53.5*side,1.27,z),[0,0,0]);
 for(const z of [-34,34]){box(.055,1.6,.055,white,V(52.5*side,.85,z));box(.45,.3,.04,gold,V(52.5*side+.22,1.5,z))}
 box(11,1.7,.2,dark,V(side*9,.9,-37));box(11,.14,2,metal,V(side*9,1.8,-36));
 for(let k=0;k<13;k++)box(.65,.7,.44,dark,V(side*9-4.8+k*.8,.55,-36))
 }
 }

 netTex.dispose();
 grounds({add,mat,lit,box,beam,band,windows,edge,top,depth,H,deck,sill,inner,cr,st,metal,dark,white});
 batchPanels(G.children.filter(m=>m.material===stairs));roof=batchPanels(roof);
 for(const o of roof)o.userData.sunColor=o.material.color.getHex();
 for(const [m,objects] of batch){
 // Boxes are closed solids. Their interior faces are occluded.
 const outer=m.clone();outer.color=m.color;outer.side=THREE.FrontSide;
 const group=new THREE.InstancedMesh(cube,outer,objects.length);
 objects.forEach((o,i)=>{o.updateMatrix();group.setMatrixAt(i,o.matrix)});group.frustumCulled=false;G.add(group)
 }
 O.scale=(a+edge)*1.08;O.ph=.7;O.th=1.32;O.min=O.scale*1.16;O.max=O.scale*12;O.r=fit();O.y=top*.43;
 const boundaryGeo=new THREE.BufferGeometry();
 boundaryGeo.setAttribute('position',new THREE.Float32BufferAttribute(edges,3));
 boundaryGeo.setAttribute('color',new THREE.Float32BufferAttribute(inks,3));
 const outlines=new THREE.LineSegments(boundaryGeo,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.88,depthTest:false,depthWrite:false}));
 outlines.renderOrder=90;G.add(outlines);G.userData.sectionEdges=outlines;
 // Share the actual pick geometry so the illuminated outline follows each venue.
 const hover=new THREE.Mesh(meshes[0].geometry,new THREE.ShaderMaterial({
  transparent:true,depthTest:false,depthWrite:false,side:DS,
  uniforms:{ink:{value:new THREE.Color(0xb3fa55)}},
  vertexShader:'varying vec2 cell;void main(){cell=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 cell;uniform vec3 ink;
    void main(){
     vec2 p=vec2(cell.x*20.,cell.y);
     vec2 edge=abs(p-floor(p+.5))/max(fwidth(p),vec2(.00001));
     float line=1.-smoothstep(1.,2.,min(edge.x,edge.y));
     gl_FragColor=vec4(mix(ink,vec3(1.),line*.45),.38+.62*line);
    }`
 }));
 hover.visible=false;hover.renderOrder=95;G.add(hover);G.userData.hover=hover;
 paint();resize();
 const venue=G;
 const prepare=()=>{
  if(G!==venue||S.mode!=='orbit'||tw||drag||nearGroup)return;
  detailRows(0,true);
  R.compile(sc,cam)
 };
 if(window.requestIdleCallback)requestIdleCallback(prepare,{timeout:1300});else setTimeout(prepare,180)
}
function fit(){
 const aspect=Math.max(1,cv.clientWidth)/Math.max(1,cv.clientHeight);
 return O.scale*(exterior?Math.max(2.06,2.9/aspect):Math.max(innerHeight<560?3.54:3.01,2.97/aspect))
}
function paint(){
 const glow=G?.userData.hover;
 if(glow){
  glow.visible=hov!=null&&mapVisible();
  if(glow.visible){
   glow.geometry=meshes[hov].geometry;
   glow.material.uniforms.ink.value.set(hov>=40?0xffcb46:0xb3fa55)
  }
 }
 for(const m of meshes){const i=m.userData.i;m.material.color.set(S.mode==='orbit'&&i===S.sec?0xffb045:m.userData.tint||(m.userData.i>=40?0xffedb8:0xffffff))}
}
function setChairs(on){
 document.body.classList.remove('panorama');document.body.classList.toggle('inside',on);detailRows();G.userData.sky.visible=on;sc.fog.density=on?.00118:.00018;for(const [i,m] of far.entries())m.visible=on&&meshes[i].visible;
 for(const m of roof){m.material.opacity=on?.97:.17;m.material.depthWrite=on}
 resize()
}
function applySeats(){paint()}

function detailRows(section=S.sec,warming=false){
 if(nearGroup)nearGroup.visible=false;
 if(G.userData.suite)G.userData.suite.visible=false;
 for(const m of meshes)m.visible=true;
 if(!warming&&(S.mode!=='seat'||mediaView))return;
 if(section>=40){if(!warming){meshes[section].visible=false;openSuite(section)}return}
 if(!nearGroup){nearGroup=new THREE.Group();G.add(nearGroup)}
 const sec=S.ev.sections[section],pool=nearGroup.userData;
 nearGroup.visible=!warming;
 if(!warming)meshes[section].visible=false;
 if(pool.section===section)return;
 pool.section=section;
 const chairs=[];
 const pos=[],idx=[],uv=[];

 for(const s of S.ev.sections){

 if(s.i!==sec.i)continue;
 const [nr,nc]=dimOf(s.i),[d,h,w,rise]=steps[s.t],isBox=s.t===2;
 const subdivisions=w/nr>1.89?2:1,totalRows=nr*subdivisions;

 const [a,b]=rng(s.p);
 for(let r=0;r<totalRows;r++){
 const v=r/totalRows,step=w/totalRows,mid=d+(r+.5)*step;
 const y=h+rise*(r+.5)/totalRows;
 for(const pair of [[mid-step/2,mid+step/2,y,y],[mid+step/2,mid+step/2,y,y+rise/totalRows]]){
 const [l,f,y0,y1]=pair;
 for(let j=0;j<=28;j++){
 const t=a+(b-a)*j/28,k=pos.length/3;
 for(const q of [P(t,l,y0),P(t,f,y1)])pos.push(q.x,q.y,q.z);
 if(j)idx.push(k-2,k,k-1,k,k+1,k-1)
 }
 }
 for(let c=0;c<nc;c++){
 const lo=a+(b-a)*c/nc,hi=lo+(b-a)/nc;
 const length=P(lo,mid,y).distanceTo(P(hi,mid,y)),n=Math.max(1,Math.round(length/(isBox?.83:.57)));
 for(let j=0;j<n;j++){
 const u=(c+(j+.5)/n)/nc,t=a+(b-a)*u;
 const p=P(t,mid,y),tan=P(t+.0001,mid,y).sub(p).normalize();
 const angle=Math.atan2(-tan.z,tan.x);
 const colour=new THREE.Color(isBox?venues[profile.id][2]:seatColour(s.p,s.t,v,u));
 colour.multiplyScalar(.83+.15*Math.sin(r*3.4+c*14+j*5));
 chairs.push({row:Math.floor(r/subdivisions),col:c,p,angle,colour,isBox,width:Math.min(isBox?.73:.51,length/n*.92)})
 }
 }
 }
 }
 const stepsG=new THREE.BufferGeometry();stepsG.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));stepsG.setIndex(idx);stepsG.computeVertexNormals();
 if(pool.steps){pool.steps.geometry.dispose();pool.steps.geometry=stepsG}
 else{
  pool.steps=new THREE.Mesh(stepsG,new THREE.MeshLambertMaterial({color:0x8b8986,side:DS}));
  nearGroup.add(pool.steps)
 }
 if(!pool.parts){
 pool.parts=[];
 // Rounded seat backs with a bowed shell and a folded top lip.
 const shell=new THREE.PlaneGeometry(1,1,4,3),spos=shell.attributes.position;
 for(let i=0;i<spos.count;i++){
 const u=spos.getX(i),v=spos.getY(i),z=.32*u*u-.12*v+.036*Math.sin(4*v);
 spos.setXYZ(i,u*(1-.18*Math.pow(Math.abs(v*2),6)),v*.57-.052*Math.pow(2*u,6),z)
 }
 shell.computeVertexNormals();
 // One texture upload for all section labels, preserving the 128px seat artwork.
 const shellFinish=tex(1024,1024,x=>{
 for(const section of S.ev.sections){
 x.save();x.translate(128*(section.i%8),128*Math.floor(section.i/8));
 const g=x.createLinearGradient(0,0,0,128);
 g.addColorStop(0,'#ffffff');g.addColorStop(.06,'#eeeeee');g.addColorStop(.5,'#d9d9d9');g.addColorStop(1,'#8b8b8b');
 x.fillStyle=g;x.fillRect(0,0,128,128);
 x.strokeStyle='#ffffff73';x.lineWidth=2;x.beginPath();x.roundRect(7,6,114,119,14);x.stroke();
 x.fillStyle='#242c34';x.beginPath();x.roundRect(46,10,36,6,3);x.fill();x.strokeStyle='#ffffff70';x.stroke();
 for(let j=0;j<4;j++){x.fillStyle='#0003';x.beginPath();x.roundRect(21,52+j*7,86,2,1);x.fill()}
 x.fillStyle='#fff9';x.beginPath();x.roundRect(52,23,24,11,4);x.fill();x.fillStyle='#121212';x.font='bold 9px Arial';x.textAlign='center';x.save();x.translate(64,32);x.scale(-1,1);x.fillText(section.no,0,0);x.restore();
 for(const a of [12,116]){x.fillStyle='#575866';x.beginPath();x.arc(a,92,2.6,0,TAU);x.fill();x.fillStyle='#ffffff';x.fillRect(a-1,90,2,1)}
 x.restore()
 }
 });
 pool.finish=shellFinish;shellFinish.repeat.set(1/8,1/8);
 R.initTexture(shellFinish);
 const part=(geo,z,y,scale,offset=0,color=null)=>{
  const material=new THREE.MeshLambertMaterial({color:color??0xffffff,side:geo===shell?DS:THREE.FrontSide,map:geo===shell?shellFinish:null});
  const part={geo,material,z,y,scale,offset,tint:color===null};
  pool.parts.push(part);return part
 };
 part(shell,-.23,.741,[1,1,1]);
 const cube=new THREE.BoxGeometry();
 part(cube,0,.457,[.97,.085,.435]);part(cube,0,.217,[.2,.44,.15],0,0x252e35);
 part(cube,-.235,.62,[.76,.055,.055],0,0x343d47);
 for(const off of [-.49,.49])part(cube,.015,.635,[.086,.048,.42],off,0x263039);
 part(cube,.01,.018,[1.01,.014,.53],0,0x434347);
 }
 pool.finish.offset.set((section%8)/8, (7-Math.floor(section/8))/8);
 pool.places=chairs.map(chair=>[chair.row,chair.col]);
 // Reuse GPU buffers across visits, and write rigid transforms directly.
 for(const chair of chairs){chair.cs=Math.cos(chair.angle);chair.sn=Math.sin(chair.angle)}
 const matrix=new THREE.Matrix4();
 for(const part of pool.parts){
  const {geo,material,z,y,scale,offset,tint}=part;
  let mesh=part.mesh;
  if(!mesh||mesh.instanceMatrix.count<chairs.length){
   if(mesh){nearGroup.remove(mesh);mesh.dispose()}
   const capacity=Math.max(1024,THREE.MathUtils.ceilPowerOfTwo(chairs.length));
   mesh=part.mesh=new THREE.InstancedMesh(geo,material,capacity);
   mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);nearGroup.add(mesh)
  }
  mesh.count=chairs.length;
  for(let i=0;i<chairs.length;i++){
   const {p,cs,sn,width,isBox,colour}=chairs[i];
   const dx=offset*width,sx=width*scale[0]*(isBox&&offset!==0?2.2:1),sy=scale[1]*(isBox?1.25:1);
   matrix.set(cs*sx,0,sn*scale[2],p.x+sn*z+cs*dx, 0,sy,0,p.y+y, -sn*sx,0,cs*scale[2],p.z+cs*z-sn*dx, 0,0,0,1);
   mesh.setMatrixAt(i,matrix);if(tint)mesh.setColorAt(i,colour)
  }
  mesh.instanceMatrix.needsUpdate=true;
  if(tint)mesh.instanceColor.needsUpdate=true
 }
 pool.backs=pool.parts[0].mesh;pool.cushions=pool.parts[1].mesh
}
function focusSeat(i,r,c,duration){
 preview={i,r,c};const pos=seatPos(i,r,c);
 const point=V(0,.55,0);
 $('#viewLabel').textContent=(i>=40?'VIP lounge ':'Sec ')+S.ev.sections[i].no+'  ·  Row '+(r+1)+'  ·  Seat '+(c+1);
 fly(pos,point,i>=40?(cam.aspect<1?91:76):cam.aspect<1?78:67,duration);if(duration<.8&&!reduceMotion())tw.lift=Math.min(.62,tw.p0.distanceTo(pos)*.07);
}
function export4K(){
 if(S.mode!=='seat'||!preview)return;
 const {i,r,c}=preview,btn=$('#saveView'),status=$('#renderNote');
 const size=R.getSize(new THREE.Vector2()),pixelRatio=R.getPixelRatio();
 const canvas=document.createElement('canvas');canvas.width=3840;canvas.height=2160;
 const ctx=canvas.getContext('2d'),field=G.userData.field,original=field.material.map,slug=S.st.id+(night?'-night':'-day')+(mediaView?'-commentary':'-'+S.ev.sections[i].no+'-R'+(r+1)+'-S'+(c+1));
 btn.disabled=true;status.textContent='Rendering 3840 × 2160…';
 try{
 if(!ctx)throw Error('Canvas allocation failed');
 if(original.image.width<4096&&R.capabilities.maxTextureSize>=4096)field.material.map=turf(S.st.sport==="cricket",4096);
 const camera=cam.clone();camera.aspect=16/9;
 if(tw){camera.position.copy(tw.target||tw.p1);camera.lookAt(tw.l1);camera.fov=tw.f1}
 camera.updateProjectionMatrix();
 // Four native resolution tiles keep the WebGL drawing buffer below 2K.
 R.setPixelRatio(1);R.setSize(1920,1080,false);
 for(const x of [0,1920])for(const y of [0,1080]){
 camera.setViewOffset(3840,2160,x,y,1920,1080);R.render(sc,camera);ctx.drawImage(cv,x,y)
 }
 canvas.toBlob(blob=>{
 btn.disabled=false;
 if(!blob){status.textContent='Could not create image on this device.';return}
 const link=document.createElement('a');link.href=URL.createObjectURL(blob);
 link.download=slug+'-preview.jpg';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),60000);
 status.textContent='3840 × 2160  ·  Simulated sightline'
 },'image/jpeg',.965)
 }catch(e){btn.disabled=false;status.textContent='Render failed. Try a device with more graphics memory.'}
 finally{if(field.material.map!==original){field.material.map.dispose();field.material.map=original}R.setPixelRatio(pixelRatio);R.setSize(size.x,size.y,false);R.render(sc,cam)}
}

/* ---------- camera ---------- */
const O={th:.9,ph:.95,r:182,y:6,min:90,max:470},look=new THREE.Vector3(0,6,0),yaw={x:0,y:0};let tw=null,drag=false,moved=0,px=0,py=0,lastT=0;
const orbitPos=()=>new THREE.Vector3(O.r*Math.sin(O.ph)*Math.cos(O.th),O.y+O.r*Math.cos(O.ph),O.r*Math.sin(O.ph)*Math.sin(O.th));
function removeMark(f){
 if(!f?.mark)return;
 G.remove(f.mark);f.mark.material.dispose();f.mark=null
}
function fly(pos,lk,fov,dur){
 if(tw?.route){removeMark(tw);document.body.classList.remove('approaching');updateAppearance();paint()}
 if(reduceMotion())dur=.001;
 tw={p0:cam.position.clone(),l0:look.clone(),f0:cam.fov,p1:pos,l1:lk,f1:fov,t0:performance.now(),d:dur*1000};yaw.x=yaw.y=0}

// Approach over the pitch, turn along the selected row, then settle at eye height.
const easeWindow=(t,a,b)=>{const k=unit((t-a)/(b-a));return k*k*(3-2*k)};
function flyToStand(i,r,c){
 clearHover();
 const instant=reduceMotion();
 focusSeat(i,r,c,instant?.01:1.48);
 if(instant){document.body.classList.remove('approaching');return}
 const seat=tw.p1,top=G.userData.top;
 const inward=V(-seat.x,0,-seat.z).normalize();
 const across=V(-inward.z,0,inward.x);
 if(across.dot(tw.p0)<0)across.negate();
 const high=tw.p0.clone().multiplyScalar(.34).addScaledVector(seat,.48);
 high.y=Math.max(top+23,tw.p0.y*.53);
 // Keep the sightline off the vertical axis when tapping a stand directly below.
 const alignment=Math.max(0,-inward.dot(tw.p0)/Math.max(1,Math.hypot(tw.p0.x,tw.p0.z)));
 high.addScaledVector(across,alignment*alignment*Math.min(92,A.b+18));
 const aisle=seat.clone().multiplyScalar(.65).addScaledVector(across,Math.min(13,top*.38));
 aisle.y=seat.y+Math.max(7,(top-seat.y)*.6);
 // Aim at the chosen block first, then turn towards the playing surface.
 const mark=new THREE.Mesh(meshes[i].geometry,new THREE.MeshBasicMaterial({
  color:i>=40?0xffcb46:0xb3fa55,transparent:true,opacity:.48,side:DS,depthWrite:false,blending:THREE.AdditiveBlending
 }));
 mark.position.y=1.25;mark.renderOrder=4;G.add(mark);
 let path=new THREE.CubicBezierCurve3(tw.p0,high,aisle,seat);
 if(new URLSearchParams(location.search).has('walk')){
 const gateAngle=(Math.floor(i%20/5)*5+2.5)*TAU/20;
 const entry=P(gateAngle,steps[2][0]+35,top+16);
 const landing=seat.clone().addScaledVector(inward,-10);landing.y+=9;
 const approach=seat.clone().addScaledVector(inward,-2);approach.y+=2;
 path=new THREE.CatmullRomCurve3([entry,landing,approach,seat]);tw.d=3200;tw.l0.copy(landing);
 }
 // A side-on sightline keeps the horizon upright during the turn.
 const side=seat.clone().multiplyScalar(.73).addScaledVector(across,-36);
 side.y=seat.y+1;
 Object.assign(tw,{route:path,mark,neutral:new THREE.Color(i>=40?0xffedb8:0xffffff),target:seat.clone(),side,elapsed:0,last:0});
}
function advanceFlight(f,now){
 const dt=f.last?Math.max(0,now-f.last):16;
 f.last=now;
 // Avoid jumping past the stand if the GPU pauses for shader compilation.
 f.elapsed+=Math.min(dt,100);
 const t=Math.min(1,f.elapsed/f.d);
 const u=t*t*(3-2*t);
 f.p1.lerp(f.target,t===1?1:1-Math.exp(-dt/58));
 f.route.getPoint(u,cam.position);
 look.lerpVectors(f.l0,f.p1,easeWindow(t,0,.48));
 look.lerp(f.side,easeWindow(t,.48,.77));if(f.route.isCatmullRomCurve3||f.route.type==="CatmullRomCurve3")look.lerpVectors(f.p1,f.l1,easeWindow(t,.1,.8));
 look.lerp(f.l1,easeWindow(t,.7,.99));
 cam.fov=THREE.MathUtils.lerp(f.f0,38,easeWindow(t,0,.43))+(f.f1-38)*easeWindow(t,.42,.98);
 cam.updateProjectionMatrix();
 const cover=easeWindow(t,.68,.84);
 for(const o of roof){o.material.opacity=.105+.865*cover;o.material.depthWrite=cover>.91}
 sc.fog.density=.00038+((night?.0017:.00115)-.00038)*easeWindow(t,.38,.89);
 meshes[S.sec].material.color.set(0x65ffe0).lerp(f.neutral,u);
 if(f.mark)f.mark.material.opacity=(.47+.14*Math.sin(t*Math.PI*4))*(1-easeWindow(t,.44,.68));
 if(t===1){removeMark(f);tw=null;paint();document.body.classList.remove('approaching')}
}

let previousView='',orbitStamp='';
// Never reallocate the drawing surface on pointer or camera transitions.
function resolution(){
 const w=Math.max(1,cv.clientWidth),h=Math.max(1,cv.clientHeight);
 const ratio=Math.min(devicePixelRatio,1.65,Math.sqrt(2400000/(w*h)));
 if(R.getPixelRatio()!==ratio)R.setPixelRatio(ratio)
}
function frame(stamp){requestAnimationFrame(frame);if(document.hidden)return;
 if(!$('#modal').hidden&&!tw&&!$('#modal').classList.contains('atmo'))return;

 const view=[S.mode,venueSeq,S.sec,preview?.r,preview?.c,yaw.x,yaw.y,cv.width,cv.height,cam.fov].join('/');
 if(!tw&&S.mode==='seat'&&previousView===view)return;
 if(S.mode==='orbit'&&!tw&&previousView===view&&orbitStamp===[O.th,O.ph,O.r,hov,night].join('/'))return;
 orbitStamp=[O.th,O.ph,O.r,hov,night].join('/');
 previousView=tw?'':view;
 if(tw?.route)advanceFlight(tw,stamp??performance.now());
 else if(tw){let k=Math.min(1,(performance.now()-tw.t0)/tw.d);k=k*k*(3-2*k);cam.position.lerpVectors(tw.p0,tw.p1,k);look.lerpVectors(tw.l0,tw.l1,k);cam.fov=tw.f0+(tw.f1-tw.f0)*k;cam.updateProjectionMatrix();if(tw.lift)cam.position.y+=tw.lift*Math.sin(Math.PI*k);if(k===1)tw=null}
 else if(S.mode==='orbit'){cam.position.copy(orbitPos());look.set(0,O.y,0)}
 cam.lookAt(look);if(S.mode==='seat'){cam.rotateY(yaw.x);cam.rotateX(yaw.y)}const hideDetail=(!!tw||drag)&&S.mode==='seat';
 if(hideDetail)for(const m of far)m.visible=false;
 if(G?.userData.suite)G.userData.suite.visible=S.mode==='seat'&&S.sec>=40&&(!tw?.route||tw.elapsed/tw.d>.88);
 if(G?.userData.sectionEdges)G.userData.sectionEdges.visible=mapVisible();
 R.render(sc,cam);
 if(hideDetail)for(const [i,m] of far.entries())m.visible=meshes[i].visible;
 markers()}
function resize(){previousView="";
 const w=Math.max(1,cv.clientWidth),h=Math.max(1,cv.clientHeight);
 resolution();
 const size=R.getSize(new THREE.Vector2());
 if(size.x!==w||size.y!==h)R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();
 if(S.mode==='orbit'&&O.scale){O.r=fit();if(exterior)O.ph=innerWidth<innerHeight?1.255:1.42}
}
addEventListener('resize',resize);resize();
const RC=new THREE.Raycaster(),M=new THREE.Vector2();
function mapVisible(){return S.mode==='orbit'&&!tw&&!exterior&&O.ph<1.04}
function pick(e){if(!G||!mapVisible())return null;const b=cv.getBoundingClientRect();M.set((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1);RC.setFromCamera(M,cam);const h=RC.intersectObjects(meshes)[0];if(h&&RC.intersectObjects(G.userData.mediaFaces||[])[0]?.distance<h.distance)return null;return h?h.object.userData.i:null}
function clearHover(){
 if(hov!=null){hov=null;paint()}
 $('#tag').hidden=true;cv.style.cursor='grab'
}
function highlightStand(e){
 const i=pick(e),tag=$('#tag');
 if(i==null){clearHover();return}
 if(i!==hov||tag.hidden){
  hov=i;paint();
  const stand=S.ev.sections[i],price=Math.min(...stand.rowPrices);
  tag.replaceChildren();
  const number=document.createElement('strong'),name=document.createElement('b'),cost=document.createElement('span');
  number.textContent='SECTION '+stand.no;
  name.textContent=stand.name;
  cost.textContent='From '+money(price)+' per seat';
  tag.append(number,name,cost);tag.classList.toggle('premium',stand.t===2);
  tag.hidden=false;cv.style.cursor='pointer';
  tag.w=tag.offsetWidth;tag.h=tag.offsetHeight
 }
 const x=e.clientX+tag.w+24<innerWidth?e.clientX+16:e.clientX-tag.w-16;
 const y=e.clientY-tag.h-14>10?e.clientY-tag.h-14:e.clientY+16;
 tag.style.transform='translate3d('+Math.max(8,Math.min(innerWidth-tag.w-8,x))+'px,'+Math.max(8,Math.min(innerHeight-tag.h-8,y))+'px,0)'
}
cv.addEventListener('pointerdown',e=>{clearHover();drag=true;moved=0;px=e.clientX;py=e.clientY;lastT=performance.now();cv.setPointerCapture(e.pointerId);if(pts.size)moved=100});
cv.addEventListener('pointermove',e=>{if(drag&&pts.size<2){const dx=e.clientX-px,dy=e.clientY-py;moved+=Math.abs(dx)+Math.abs(dy);px=e.clientX;py=e.clientY;lastT=performance.now();
  if(tw?.route)return;
  if(S.mode==='orbit'&&!tw){O.th-=dx*.006;O.ph=Math.max(.25,Math.min(exterior?1.49:1.28,O.ph-dy*.005))}else{yaw.x=yaw.x+dx*.005;yaw.y=Math.max(-1,Math.min(1.18,yaw.y+dy*.004))}return}
 if(mapVisible()&&e.pointerType!=='touch')highlightStand(e)
});
cv.addEventListener('pointerleave',clearHover);
cv.addEventListener('wheel',clearHover,{passive:true});
window.addEventListener('blur',clearHover);
window.addEventListener('resize',clearHover);
cv.addEventListener('pointercancel',()=>{drag=false;moved=99});
cv.addEventListener('pointerup',e=>{drag=false;if(tw?.route&&moved<8){tw.elapsed=tw.d;return}if(moved<8&&pts.size<=1&&S.mode==='seat'){previewChair(e);return}if(moved<8&&S.mode==='orbit'&&!tw&&!exterior&&pts.size<=1){
 let i=pick(e);
 if(i==null)for(const [x,y] of [[0,3],[0,-3],[3,0],[-3,0]]){
 i=pick({clientX:e.clientX+x,clientY:e.clientY+y});if(i!=null)break
 }
 if(i!=null)selectSec(i)
 }});
function zoomSeat(factor){cam.fov=Math.max(29,Math.min(84,cam.fov*factor));cam.updateProjectionMatrix();previousView=''}
cv.addEventListener('wheel',e=>{if(S.mode==='seat'&&!tw){zoomSeat(Math.exp(.001*e.deltaY));e.preventDefault()}else if(S.mode==='orbit'){O.r=Math.max(O.min,Math.min(O.max,O.r*(1+e.deltaY*.001)));lastT=performance.now();e.preventDefault()}},{passive:false});

const pts=new Map();let pd=0;
cv.addEventListener('pointerdown',e=>{pts.set(e.pointerId,[e.clientX,e.clientY]);pd=0});
cv.addEventListener('pointermove',e=>{if(!pts.has(e.pointerId))return;pts.set(e.pointerId,[e.clientX,e.clientY]);if(pts.size===2){const[a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pd&&d&&S.mode==='seat'&&!tw){zoomSeat(pd/d);moved=99}else if(pd&&d&&S.mode==='orbit'){O.r=Math.max(O.min,Math.min(O.max,O.r*pd/d));moved=99}pd=d}});
['pointerup','pointercancel'].forEach(t=>cv.addEventListener(t,e=>{pts.delete(e.pointerId);pd=0}));

// Courtyard, access roads and a stylised district around each venue.
function grounds({add,mat,lit,box,beam,band,windows,edge,top,depth,H,deck,sill,inner,cr,st,metal,dark,white}){
 let seed=[...st.id].reduce((v,c)=>v*31+c.charCodeAt(0)>>>0,3);
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const data=G.userData;data.edge=edge;data.top=top;
 data.colours=[];data.lights=[];data.bloom=[];
 function tone(m,day,evening){data.colours.push([m,day,evening]);return m}
 const disk=tex(128,128,x=>{
 const g=x.createRadialGradient(64,64,0,64,64,64);
 for(const [u,c] of [[0,'#ffffffff'],[.04,'#ffffffe5'],[.12,'#ffffff77'],[.34,'#ffffff22'],[1,'#ffffff00']])g.addColorStop(u,c);
 x.fillStyle=g;x.fillRect(0,0,128,128)
 });
 function halos(points,color,size,strength){
 if(!points.length)return;
 const geometry=new THREE.BufferGeometry().setFromPoints(points);
 const m=new THREE.PointsMaterial({map:disk,color,size,blending:THREE.AdditiveBlending,transparent:true,opacity:strength,depthWrite:false});
 const cloud=new THREE.Points(geometry,m);cloud.renderOrder=5;G.add(cloud);data.bloom.push(cloud)
 }
 const plaza=tex(512,512,x=>{
 x.fillStyle='#a5acaf';x.fillRect(0,0,512,512);
 for(let j=0;j<512;j+=32)for(let i=0;i<512;i+=32){x.fillStyle='rgba(40,50,55,'+(.07+rand()*.12)+')';x.fillRect(i,j,31,31)}
 for(let j=0;j<6500;j++){x.fillStyle=rand()>.5?'#0002':'#fff2';x.fillRect(rand()*512,rand()*512,1,1)}
 for(let j=0;j<=512;j+=64){x.fillStyle='#434d5a';x.fillRect(j,0,2.5,512)}
 });
 const road=tex(512,256,x=>{
 x.fillStyle='#383f45';x.fillRect(0,0,512,256);x.fillStyle='#c5b999';
 for(const y of [8,124,132,244])x.fillRect(0,y,512,2);
 x.fillStyle='#eef2f4';for(const y of [63,190])for(let j=0;j<512;j+=128)x.fillRect(j,y,50,3);
 for(let i=0;i<4500;i++){x.fillStyle='#1111';x.fillRect(rand()*512,rand()*256,1,1)}
 });
 const green=tone(lit(0xffffff),0x45583f,0x0d2020);
 const pools=tex(256,128,x=>{
 const glow=x.createRadialGradient(128,64,0,128,64,121);
 glow.addColorStop(0,'#fff2cf');glow.addColorStop(.28,'#ffb581a5');glow.addColorStop(1,'#ff746500');
 x.fillStyle=glow;x.fillRect(0,0,256,128)
 });
 const spill=lit(0xffffff,pools);spill.blending=THREE.AdditiveBlending;spill.transparent=true;spill.depthWrite=false;spill.opacity=.82;
 data.bloom.push(band(edge+2,edge+30,.02,.02,spill,28));
 const out=tone(lit(0xffffff,plaza),0xaab4bd,0xbd9396);
 const asphalt=tone(lit(0xffffff,road),0x989da7,0x586474);
 const city=tone(lit(0xffffff,tex(1024,1024,x=>{
 x.fillStyle='#566255';x.fillRect(0,0,1024,1024);
 for(let i=0;i<8;i++)for(let j=0;j<8;j++){
 const a=i*128,b=j*128;x.fillStyle='#39424a';x.fillRect(a,b,128,128);x.fillStyle='#737e79';x.fillRect(a+7,b+7,114,114);x.fillStyle='#425540';x.fillRect(a+10,b+10,108,108);
 for(let k=0;k<12;k++){x.fillStyle=rand()<.62?'#606d71':'#394947';x.fillRect(a+10+rand()*68,b+10+rand()*68,14+rand()*26,15+rand()*24)}
 }
 })),0x86949c,0x171627);
 city.map.repeat.set(7,7);
 const base=add(new THREE.PlaneGeometry(4500,4500),city,V(0,-1,0));base.rotation.x=-Math.PI/2;base.renderOrder=95;
 band(edge,edge+24,-.15,-.15,out,38);
 band(edge+24,edge+30,-.18,-.18,green);
 band(edge+30,edge+47,-.24,-.24,asphalt,38);
 band(edge+47,edge+67,-.3,-.3,green);
 const [shell,cladding,club,skyline,space]=venues[profile.id];
 const facade=tone(lit(0xffffff,tex(768,512,x=>{
 for(let j=0;j<12;j++)for(let i=0;i<36;i++){
 const a=i*768/36,b=j*512/12;const v=rand();
 if(shell==='brick'){
 x.fillStyle='#aa9e92';x.fillRect(a,b,23,44);
 for(let row=0;row<8;row++){x.fillStyle=row%2?'#e7d9c7':'#eee1d6';x.fillRect(a,b+row*5.4,21,4.8)}
 if(j%3||i%2)continue;
 }
 if(shell==='open'||shell==='frame'){
 x.fillStyle='#19222b';x.fillRect(a,b,23,44);
 x.fillStyle='#78848b';x.fillRect(a,b+11,22,21);
 x.fillStyle=v>.54?'#fff1c7':'#b7cad1';x.fillRect(a+3,b+7,16,2);
 x.fillStyle='#303941';x.fillRect(a,b+27,21,13);continue
 }
 x.fillStyle='#182333';x.fillRect(a,b,23,44);
 x.fillStyle=v>.86?'#fff3cb':v>.72?'#99bdd6':v>.37?'#435369':'#27384c';x.fillRect(a+1,b+3,19,37);
 x.fillStyle='#121d3055';x.fillRect(a+1,b+21,19,19);
 x.fillStyle='#b4c5c8';x.fillRect(a+1,b+2,19,1)
 }
 })),cladding,shell==='brick'?0x97513b:0xffdeb0);
 band(edge+.31,edge+.31,0,top+.9,facade,17);
 const rim=tone(lit(0xffffff),0xe2e6ea,0xffdfc5);
 const warm=tone(lit(0xffffff),0xb5bec5,0xffbd70);
 const wall=tone(mat(0xffffff),0x8d9eac,0x5e7284);
 const reflect=tone(lit(0xffffff,windows.map),0xabc5dc,0xffcf8a);
 const marker=lit(0xffbd42);
 for(let i=1;i<=5;i++)band(edge+.8,edge+.8,top*i/5-.43,top*i/5,wall);
 band(edge+1,edge+1,top+.5,top+1.2,rim);
 band(edge+1.25,edge+1.25,6.3,6.65,warm);
 band(edge+1.18,edge+1.18,.15,6.3,reflect,44);
// The podium stays glazed below the venue-specific upper facade.
 const shellStyle=profile.id;
 if(shell==='slats'){
 const steel=tone(mat(0xffffff),0xc5c9cd,0x718aa5);
 for(let j=0;j<14;j++){
 const y=7+(top-6)*j/14;
 band(edge+1.6,edge+2.5,y,y+.42,steel);
 band(edge+2.5,edge+2.5,y+.42,y+.58,rim)
 }
 }else if(shell==='cushion'){
 const cushions=tex(1024,512,x=>{
 x.fillStyle='#444f63';x.fillRect(0,0,1024,512);
 for(let j=-1;j<10;j++)for(let i=-1;i<9;i++){
 const a=i*128+((j&1)*64),b=j*64;
 const grad=x.createRadialGradient(a,b-12,2,a,b,65);
 grad.addColorStop(0,'#ffffff');grad.addColorStop(1,'#7d8293');
 x.fillStyle=grad;x.beginPath();x.moveTo(a,b-61);x.lineTo(a+62,b);x.lineTo(a,b+61);x.lineTo(a-62,b);x.fill()
 }
 });
 const day=shellStyle==='lusail'?0xdaba78:0xd4dcdf;
 const evening=({bayern:0xff2929,lusail:0xffb445,psg:0x4371d7,wembley:0xd1e6fa})[shellStyle];
 const cover=tone(lit(0xffffff,cushions),day,evening);
 band(edge+1.6,edge+4,7,top*.66,cover,20);band(edge+4,edge+2,top*.66,top+.25,cover,20)
 }else{
 const ribs=tone(mat(0xffffff),cladding,0x8494a5);
 const n=profile.bays*(shell==='open'?2:shell==='mesh'?5:3);
 if(shell==='mesh'||shell==='glass'){
  for(let i=0;i<9;i++)band(edge+1.4,edge+1.8,7+(top-7)*i/9,7.2+(top-7)*i/9,ribs)
 }
 if(shell==='brick'||shell==='open')for(let j=0;j<5;j++){
  const y=7+(top-7)*j/5;
  band(edge+.4,edge+3,y,y+.3,ribs);band(edge+3,edge+3,y+.3,y+.85,ribs)
 }
 for(let j=0;j<n;j++){
 const t=j*TAU/n;
 const a=P(t,edge+2,6.6),b=P(t+.019,edge+3.25,top+.4);
 beam(a,b,shell==='ribs'?2.9:shell==='mesh'?.22:.67,ribs);
 if(shell==='frame'||shell==='mesh')beam(b,P(t+TAU/n,edge+2,6.6),.3,ribs);
 if(j%2===0)beam(P(t+.014,edge+3.2,6.83),P(t+.03,edge+3.4,top+.22),.21,rim)
 }
 }
 const glow=tone(lit(0xffffff),0xbfc5ca,0xddeeff);
 band(edge+3.6,edge+3.6,top+.72,top+1,glow);
 const spots=[];
 for(let j=0;j<72;j++)spots.push(P(j*TAU/72,edge+3.78,top+.91));
 halos(spots,0xffac80,33,.74);
 const emissive=lit(0xf5f1cf);
 for(let j=0;j<12;j++){
 const t=TAU*j/12;
 const p=P(t,edge+14,.01);const q=P(t+.012,edge+14,.01);const yaw=Math.atan2(q.x-p.x,q.z-p.z);
 box(2.6,.08,11,metal,p,yaw);
 for(const k of [-4,4]){
 const st=V(p.x+k*Math.sin(yaw),p.y,p.z+k*Math.cos(yaw));
 box(.32,3.5,.32,dark,V(st.x,1.8,st.z));
 box(1.58,2.4,.21,j%2?marker:rim,V(st.x,2.16,st.z),yaw+Math.PI/2);
 box(1.67,.1,.28,emissive,V(st.x,3.47,st.z),yaw+Math.PI/2)
 }
 }
 // Crossings and the painted paths leading to each gate.
 for(let j=0;j<16;j++){
 const t=TAU*j/16;
 for(let k=0;k<16;k++)beam(P(t-.017,edge+30+k,-.15),P(t+.017,edge+30+k,-.15),.29,wall)
 for(const sign of [-1,1]){
 const u=t+sign*.035;beam(P(u,edge+4,-.1),P(u,edge+24,-.1),.19,warm)
 }
 }


 const title=tex(2048,192,x=>{
 x.fillStyle='#0a1724';x.fillRect(0,0,2048,192);
 x.fillStyle='#f6f9f9';x.font='bold 105px Arial';x.textAlign='center';
 x.translate(1024,131);x.scale(-1,1);x.fillText(st.name.toUpperCase().split('').join(' '),0,0,1940)
 });
 const sign=lit(0xffffff,title);
 const entryLights=[],cityLights=[],streetLights=[],fieldLights=[],tips=[];
 for(let j=0;j<160;j++){
 const t=j*TAU/160;
 beam(P(t,edge+1.33,6.7),P(t+.017,edge+1.25,top+1),.38,wall);
 if(j%2===0)beam(P(t+.015,edge+1.35,6.7),P(t+.015,edge+1.35,top*.82),.14,rim);
 if(j%10===0){
 const p=P(t,edge+2,0),ang=Math.atan2(p.x,p.z);
 box(13,.42,7,dark,V(p.x,5.7,p.z),ang);
 for(const k of [-5.7,5.7]){
 const q=P(t,edge+4,0);q.x+=k*Math.cos(ang);q.z-=k*Math.sin(ang);
 box(.44,5.7,.44,wall,V(q.x,2.85,q.z),ang);
 entryLights.push(V(q.x,4.9,q.z))
 }
 add(surface(t-.031,t+.031,edge+1.52,edge+1.52,3.2,5.4,10),lit(0xffffff,tex(256,64,x=>{
 x.fillStyle='#f2c567';x.fillRect(0,0,256,64);x.translate(128,46);x.scale(-1,1);x.fillStyle='#111820';x.font='bold 41px Arial';x.textAlign='center';x.fillText('GATE '+(1+Math.floor(j/40)),0,0)
 })));
 }
 if(j%4===0){
 const p=P(t,edge+25,0);box(.11,7,.11,dark,V(p.x,3.5,p.z));box(.8,.26,.47,warm,V(p.x,7,p.z));streetLights.push(V(p.x,7.2,p.z))
 }
 if(j%2===0){
 const p=P(t,edge+2,6.45);entryLights.push(p)
 }
 }
 for(const center of [Math.PI/2,1.5*Math.PI]){
 const arc=Math.min(.46,50/(A.a+edge));const y=top*.54+1;
 add(surface(center-arc,center+arc,edge+4.5,edge+4.5,y-2.7,y+2.7,42),sign);
 }
 const cars=[0x9a9d9f,0x283647,0x585b6a,0x974c42,0x172a3c].map(c=>mat(c));
 const tails=[],heads=[];
 for(let i=0;i<66;i++){
 const t=(i+rand()*.47)*TAU/66,d=edge+[32.6,36.1,40.8,44.4][i%4],p=P(t,d,.45);
 const dir=P(t+.001,d,.45).sub(p).normalize();if(i%4>1)dir.multiplyScalar(-1);
 const yaw=Math.atan2(dir.x,dir.z);
 box(1.8,1.02,4.2,cars[i%cars.length],p,yaw);box(1.59,.53,2.4,dark,V(p.x,1.14,p.z),yaw);
 for(const k of [-.6,.6]){
 const q=V(Math.cos(yaw)*k,.1,-Math.sin(yaw)*k).add(p);
 heads.push(q.clone().addScaledVector(dir,2.15));tails.push(q.clone().addScaledVector(dir,-2.15))
 }
 }
 // Low-poly tree crowns use instancing to keep the surrounding park lightweight.
 const crowns=new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1,0),mat(0xffffff),420),tr=new THREE.Object3D();
 for(let i=0;i<420;i++){
 const d=edge+(i<120?27:48+rand()*17),p=P((i+rand())*TAU/(i<120?120:300),d,0),r=1.55+rand()*2.15;
 tr.position.copy(p);tr.position.y=r;tr.rotation.set(rand(),rand(),rand());tr.scale.set(r*.9,r*1.33,r);tr.updateMatrix();
 crowns.setMatrixAt(i,tr.matrix);crowns.setColorAt(i,new THREE.Color().setHSL(.28+rand()*.1,.23+rand()*.25,.11+rand()*.13))
 }
 crowns.frustumCulled=false;G.add(crowns);
 const towers=tone(lit(0xffffff,tex(512,512,x=>{
 x.fillStyle='#182437';x.fillRect(0,0,512,512);
 for(let i=0;i<12;i++)for(let j=0;j<14;j++){
 const a=i*512/12,b=j*512/14;
 x.fillStyle='#354358';x.fillRect(a,b,40,34);x.fillStyle=rand()<.8?'#253447':rand()<.5?'#bad6ea':'#ffda99';x.fillRect(a+6,b+6,28,20)
 }
 })),0xabbcca,0xdecee1);
 if(['hpca','rio','guwahati','pune','aztec','kerala','rome'].includes(profile.id)){
  const alpine=profile.id==='hpca';
  for(let layer=0;layer<2;layer++){
   const vertices=[],indices=[],colors=[];
   for(let j=0;j<=200;j++){
    const t=TAU*j/200,r=layer?610:820;
    const h=(alpine?251:profile.id==='rio'?179:106)*(layer?.44:1)*(.55+.19*Math.sin(5*t)+.16*Math.cos(9*t)+.09*Math.sin(31*t)+rand()*.08)*(.66-.34*Math.sin(t));
    for(const f of [0,.74,1]){
     vertices.push(Math.cos(t)*(r+f*105),h*f-6,Math.sin(t)*(r+f*105));
     const shade=new THREE.Color(alpine&&f===1&&h>132?0xf5fcff:layer?0x35524b:0x798b9a);
     shade.multiplyScalar(.7+.35*rand());colors.push(shade.r,shade.g,shade.b)
    }
    if(j)for(let k=j*3;k<j*3+2;k++)indices.push(k-3,k,k+1,k-3,k+1,k-2)
   }
   const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();
   add(geo,tone(mat(0xffffff,{vertexColors:true,flatShading:true}),0xffffff,0x203450))
  }
 }
 const skylineLights=[];const topMat=tone(mat(0xffffff),0x89919a,0x141122);
 for(let i=-14;i<=14;i++)for(let j=-14;j<=14;j++){
 const x=i*37+(rand()-.5)*8,z=j*37+(rand()-.5)*8;
 const r=Math.hypot(x,z);
 if((Math.abs(x)<A.a+edge+76&&Math.abs(z)<A.b+edge+76)||r<Math.max(A.a,A.b)+edge+74||rand()<space)continue;
 const h=5+Math.pow(rand(),2)*(r<276?skyline*.42:skyline),w=13+rand()*17,d=12+rand()*18;
 box(w,h,d,towers,V(x,h/2-1,z));box(w+.25,.42,d+.25,topMat,V(x,h-.9,z));
 box(w*.45,2,d*.45,topMat,V(x,h,z));
 for(let n=0;n<6;n++)skylineLights.push(V(x+w*.46*Math.cos(n),h+1.5,z+d*.46*Math.sin(n)));
 if(h>44)tips.push(V(x,h+1.5,z));cityLights.push(V(x+w*.55,2,z+d*.6))
 }
 // Gold fascia and a glazed, non-ticketed media booth above the hospitality tier.
 const goldLine=tone(lit(0xffffff),0xd4a254,0xffce78);
 band(depth+.49,depth+.49,H+1.47,H+1.71,goldLine);
 band(depth+4.76,depth+4.76,H+2.87,H+3.16,goldLine);
 for(let j=0;j<20;j++){
 const t=j*TAU/20;
 beam(P(t,depth+.47,H+.87),P(t,depth+.47,H+1.75),.16,marker)
 }
 const angle=cr?TAU/40:1.5*Math.PI;data.booth=P(angle,edge-4,top+5.4);
 const glass=lit(0xffffff,tex(1024,160,x=>{
 x.fillStyle='#142539';x.fillRect(0,0,1024,160);
 for(let j=0;j<12;j++){const a=j*85;
 x.fillStyle='#3e596e';x.fillRect(a+3,7,80,140);
 x.fillStyle='#819daa';x.fillRect(a+3,12,80,41);x.fillStyle='#ffdaa1';x.fillRect(a+12,10,53,6);
 x.fillStyle='#162435';x.fillRect(a+5,114,77,26);x.fillRect(a+24,85,46,30);
 x.fillStyle='#84bded';x.fillRect(a+27,89,40,22)
 }
 }));
 // A three-bay hospitality stand with open sightlines below the upper deck.
 data.vipStand=P(1.5*TAU/20,depth+3,H+5);
 const vipBoard=lit(0xffffff,tex(768,80,x=>{
  x.fillStyle='#21192a';x.fillRect(0,0,768,80);x.fillStyle='#ffda73';
  x.font='bold 52px Arial';x.textAlign='center';x.fillText('V I P   S T A N D',384,59)
 }));
 const lounge=lit(0xffffff,windows.map);
 const visor=new THREE.MeshBasicMaterial({color:0xffcb66,transparent:true,opacity:.37,depthWrite:false,side:DS});
 for(let j=0;j<3;j++){
  const [l,r]=rng(j),bay=(d,e,y,z,m)=>add(surface(l,r,depth+d,depth+e,H+y,H+z,20),m);
  bay(4.9,4.9,2.7,4.65,lounge);
  bay(2.8,5,4.6,4.75,visor);
  bay(2.8,2.8,4.38,4.62,goldLine);
  bay(.38,.38,.05,1.14,vipBoard);
  for(let k=0;k<=8;k++){
   const t=l+(r-l)*k/8;
   beam(P(t,depth+4.84,H+2.75),P(t,depth+4.84,H+4.7),.14,metal);
   beam(P(t,depth+4.84,H+4.7),P(t,depth+2.8,H+4.55),.1,goldLine);
   for(let row=0;row<3;row++){
    const p=P(t,depth+1.48+row*1.3,H+1.25+row*.7),rot=Math.atan2(p.x,p.z);
    box(1.64,.73,.25,dark,p,rot);
    const front=V(-Math.sin(rot),0,-Math.cos(rot));
    box(1.64,.22,.67,dark,p.clone().addScaledVector(front,.35).add(V(0,-.21,0)),rot);
    box(.96,.09,.38,goldLine,p.clone().addScaledVector(front,.84),rot);
    box(1.64,.085,.24,goldLine,p.clone().add(V(0,.36,0)),rot)
   }
  }
 }
 const pressSign=lit(0xffffff,tex(1024,72,x=>{
 x.fillStyle='#091521';x.fillRect(0,0,1024,72);x.fillStyle='#f4e9cd';x.font='bold 46px Arial';x.textAlign='center';x.fillText('COMMENTARY BOX    /    STAFF ONLY',512,53)
 }));
 const length=cr?A.b+edge:A.a+edge,arc=18/length;
 // Broadcast suite projects into the bowl, outside the seat inventory.
 const front=edge-4,back=edge+.1;
 data.mediaFaces=[];
 const sector=(d,e,y,z,m)=>{
  const panel=add(surface(angle-arc,angle+arc,d,e,y,z,24),m);
  data.mediaFaces.push(panel)
 };
 sector(front,front,top+1.16,top+4.82,glass);
 sector(front-.14,front-.14,top-.1,top+1.22,pressSign);
 sector(front-.42,back,top+4.85,top+5.14,dark);
 sector(front-.42,front-.42,top+4.72,top+4.95,warm);
 sector(front-.42,back,top-.16,top-.16,dark);
 sector(back,back,top,top+5.14,glass);
 for(let n=0;n<=12;n++){
  const t=angle-arc+2*arc*n/12;
  beam(P(t,front-.07,top+1.21),P(t,front-.07,top+4.82),.13,metal);
  beam(P(t,front-.42,top+4.94),P(t,back,top+5.27),.12,rim);
  if(n%3===0)beam(P(t,front,top-.15),P(t,edge,top-1),.2,dark)
 }
 for(const t of [angle-arc,angle+arc]){
  const p=P(t,front,top),q=P(t,back,top);
  const side=box(.24,5,p.distanceTo(q),dark,p.clone().lerp(q,.5).add(V(0,2.48,0)));
  side.lookAt(q.clone().add(V(0,2.48,0)))
 }
 for(let j=0;j<104;j++){
 const t=j*TAU/104;
 fieldLights.push(P(t,profile.roof==='none'?edge-.5:inner,top+(profile.roof==='none'?1:3.5)));
 }
 const floodMat=tone(lit(0xffffff),0xc3d3da,0xf4fcff);
 for(let i=0;i<profile.poles;i++){
 const p=P((i+.5)*TAU/profile.poles,edge+5,0);
 p.y=top+(profile.poles>10?4:profile.id==='mcg'?32:20);
 fieldLights.push(p);data.lights.push(p)
 }
 if(profile.roof==='none')band(edge-.45,edge-.45,top+.9,top+1.18,floodMat);
 halos(skylineLights,0xe1dfff,7,.94);data.twinkles=data.bloom.at(-1);
 const start=data.bloom.length;
 halos(fieldLights,0xff9957,58,.22);
 halos(fieldLights,0xffddb7,34,.99);halos(fieldLights,0xfff9ed,7,1);halos(data.lights,0xffddbb,61,.96);
 data.floods=data.bloom.slice(start).map(m=>[m,m.material.size]);
 halos(entryLights,0xffc09b,37,.99);halos(streetLights,0xffba98,42,1);halos(cityLights,0xffbc74,21,.86);
 halos(heads,0xffedc7,5,.95);halos(tails,0xff462e,4,.95);halos(tips,0xff5639,4,.97)
}


let night=true,exterior=false,mediaView=false;
try{night=localStorage.getItem('ss.light')!=='day'}catch{}
const reduceMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function setLight(value){document.body.classList.remove('sunset');
 night=value;
 if(G&&G.userData.fieldNight!==night){
 const field=G.userData.field;
 const data=G.userData;
 if(!data.altPitch)data.altPitch=turf(S.st.sport==='cricket');
 [field.material.map,data.altPitch]=[data.altPitch,field.material.map];data.fieldNight=night;
 }document.body.classList.toggle('daylight',!night);
 try{localStorage.setItem('ss.light',night?'night':'day')}catch{}
 $('#dayMode').setAttribute('aria-pressed',!night);$('#nightMode').setAttribute('aria-pressed',night);
 if(!G)return;
 const data=G.userData;
 for(const [m,a,b] of data.colours)m.color.set(night?b:a);
 for(const sprite of data.bloom)sprite.visible=night;
 data.sky.material.uniforms.nightMix.value=night?1:0;
 hemi.color.set(night?0xb8d7ff:0xe7f0ff);hemi.groundColor.set(night?0x4e556e:0x706859);hemi.intensity=night?.88:.9;
 dl.color.set(night?0xd9eaff:0xfff0d9);dl.intensity=night?.43:.72;
 sc.fog.color.set(night?0x211831:0x96b1c5);sc.background.set(night?0x050d1d:0xacc6e2);
 data.field.material.color.set(night?0xffffff:0xffffff);
 for(const m of roof)m.material.color.set(night?0xb8aeaf:m.userData.sunColor);
 updateAppearance();previousView=''
}
function updateAppearance(){
 const inside=S.mode==='seat',data=G.userData;
 for(const [cloud,size] of data.floods)cloud.material.size=size*(inside?.62:1);
 document.body.classList.toggle('street',exterior);
 $('#exterior').setAttribute('aria-pressed',String(exterior));
 $('#exterior span').textContent=exterior?'Seating':'Exterior';
 $('#hint').innerHTML=exterior?'Drag to look around · Tap Seating to go back':'<i></i>Tap a stand to choose seats <em></em> Drag to rotate';
 
 data.sky.visible=inside||exterior||O.ph>1.17;
 sc.fog.density=inside?(night?.0017:.00115):exterior?.00132:.00038;
 for(const o of roof){o.material.opacity=inside||exterior?.97:.105;o.material.depthWrite=inside||exterior}
 if(inside||exterior){$('#tag').hidden=true}
}
function resetOrbit(instant=false,outside=false){
 if(!G||S.mode!=='orbit')return;
 previousView='';exterior=outside;hov=null;O.th=outside?1.49:1.02;O.ph=outside?(innerWidth<innerHeight?1.255:1.42):.67;
 O.r=fit();O.y=G.userData.top*(outside?.55:.47);lastT=performance.now();paint();updateAppearance();
 if(instant||reduceMotion()){removeMark(tw);tw=null;cam.position.copy(orbitPos());look.set(0,O.y,0);cam.fov=45;cam.updateProjectionMatrix()}
 else {fly(orbitPos(),V(0,O.y,0),45,.88);tw.lift=G.userData.top*.82}
}
const tierInk=['#62f3cd','#94bdff','#ffda73'];
const pressTag=document.createElement('div');
pressTag.id='broadcastLabel';pressTag.hidden=true;
pressTag.innerHTML='<strong>Commentary box</strong><span>Staff only · No booking</span>';
document.body.append(pressTag);
const pressVector=new THREE.Vector3();
function markers(){
 pressTag.hidden=true;
 if(G?.userData.booth&&S.mode==='seat'&&!tw&&!exterior){
  const p=pressVector.copy(G.userData.booth).project(cam);
  const x=(1+p.x)*cv.clientWidth/2,y=(1-p.y)*cv.clientHeight/2;
  if(Math.abs(p.z)<1&&x>76&&x<cv.clientWidth-76&&y>128&&y<cv.clientHeight-90){
   pressTag.style.left=Math.round(x)+'px';pressTag.style.top=Math.round(y)+'px';pressTag.hidden=false
  }
 }
 if(!mapVisible())clearHover()
}
$('#dayMode').onclick=()=>setLight(false);$('#nightMode').onclick=()=>setLight(true);
$('#reset').onclick=()=>resetOrbit();$('#exterior').onclick=()=>resetOrbit(false,!exterior);
function zoomOrbit(factor){
 if(!G||tw)return;
 O.r=Math.max(O.min,Math.min(O.max,O.r*factor));lastT=performance.now()
}
$('#plus').onclick=()=>zoomOrbit(.81);$('#minus').onclick=()=>zoomOrbit(1.23);


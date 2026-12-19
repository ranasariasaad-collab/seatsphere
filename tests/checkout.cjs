const fs = require("node:fs"), vm = require("node:vm"), assert = require("node:assert/strict");
const path = require("node:path");
const root = path.resolve(__dirname,"..");
const files = name => fs.readFileSync(path.join(root,"frontend/public",name+".js"),"utf8");

const demo=files('demo-ui'),app=files('app');
const between=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)+a.length));
class El {
 constructor(tag){this.tag=tag;this.children=[];this.hidden=false;this.files=[];this.dataset={};this.selectedIndex=0;}
 get firstElementChild(){return this.children[0]}
 get lastElementChild(){return this.children.at(-1)}
 get options(){return this.children}
 get elements(){return Object.fromEntries(this.all().filter(el=>el.name).map(el=>[el.name,el]))}
 get value(){return this.tag==='select'?this.options[this.selectedIndex].value:(this._value??(this.type==='checkbox'?'on':''))}
 set value(v){this._value=v;if(v===''&&this.type==='file')this.files=[]}
 append(el){el.parentElement=this;this.children.push(el)}
 after(el){const list=this.parentElement.children;el.parentElement=this.parentElement;list.splice(list.indexOf(this)+1,0,el)}
 before(el){const list=this.parentElement.children;if(el.parentElement)el.parentElement.children=el.parentElement.children.filter(x=>x!==el);el.parentElement=this.parentElement;this.parentElement.children.splice(this.parentElement.children.indexOf(this),0,el)}
 setAttribute(k,v){this[k]=v}
 set innerHTML(html){
 this.children=[];let p=this;
 for(let tok of html.match(/<[^>]*>|[^<]+/g)||[]){
 if(tok.startsWith('</')){p=p.parentElement;continue}
 if(!tok.startsWith('<')){p.textContent=(p.textContent||'')+tok;continue}
 let [,tag,attrs]=tok.match(/^<([\w-]+)([^>]*)>$/),e=new El(tag);p.append(e);
 for(const [,k,v] of attrs.matchAll(/([\w-]+)(?:="([^"]*)")?/g)){if(k.startsWith('data-'))e.dataset[k.slice(5)]=v;e[k==='class'?'className':k]=v??true}
 if(!['input','br','hr','img'].includes(tag))p=e;
 }}
 all(){return this.children.flatMap(el=>[el,...el.all()])}
 querySelector(sel){return this.all().find(el=>sel.startsWith('.')?el.className===sel.slice(1):sel.startsWith('#')?el.id===sel.slice(1):sel.startsWith('[')?el[sel.slice(1,-1).split('=')[0]]===sel.slice(1,-1).split('=')[1]:el.tag===sel)}
 focus(){ctx.focus=this}scrollIntoView(){}
 dispatchEvent(ev){this['on'+ev.type]?.();if(ev.bubbles)this.parentElement?.dispatchEvent(ev)}
}
class Form {
 constructor(f){this.fields=f.all().filter(el=>el.name&&!el.disabled&&(el.type!=='checkbox'||el.checked)).map(el=>[el.name,el.type==='file'?el.files[0]:el.value])}
 [Symbol.iterator](){return this.fields[Symbol.iterator]()}
 getAll(key){return this.fields.filter(([k])=>k===key).map(([,v])=>v)}
}
let now=1000,seed=33,timeout=[],created=[],opened=[],released=[],sent=[],attempted=[],notes=[];
const noIO=(...args)=>{attempted.push(args);throw Error('IO attempted')};
const storage=new Proxy({},{get:noIO,set:noIO});
let panel=new El('div');
const ctx=vm.createContext({
 document:{createElement:n=>new El(n)}, Event,FormData:Form, Blob,crypto:{getRandomValues:x=>{x[0]=seed++;return x}},
 Date:{now:()=>now},URL:{createObjectURL:b=>{created.push(b);return 'blob:dummy'},revokeObjectURL:id=>released.push(id)},
 window:{open:(...args)=>opened.push(args)},setTimeout:(fn,ms)=>timeout.push([fn,ms]),localStorage:storage,sessionStorage:storage,fetch:noIO,XMLHttpRequest:noIO,
 note:t=>notes.push(t),tick(){},ticketDelivery:{mount(){},credential:()=>null,message:()=>''},
 $:s=>s==='#panel'?panel:panel.querySelector(s),esc:s=>s,rs:p=>'INR '+p,label:s=>s,eventDate:s=>s,studio:false,sessionAtOpen:null,e:{
 own:{order:'sample',seats:['A','B'],prices:[100,250]},venue:'Demo',title:'Game',date:'2027-01-01',time:'17:30'
 },change:async(...args)=>{sent.push(args);return {}}
});
vm.runInContext([files("practice"),files("passes"),between(demo,'const btn=', 'const gate='),between(demo,'let practiceDone;', 'function eventDate'),between(demo,'async function send(f)', 'async function run('),'let order;'].join('\n'),ctx);
let count=0;
const ok=(description,predicate)=>{assert(predicate,description);console.log('PASS',++count,description)};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
async function test(){
 let body='%PDF-1.4\n',xref='xref\n0 4\n0000000000 65535 f \n',idx=0; for(const part of ['/Type /Catalog /Pages 2 0 R','/Type /Pages /Kids [3 0 R] /Count 1','/Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << >>']){xref+=String(body.length).padStart(10,'0')+' 00000 n \n';body+=(++idx)+' 0 obj\n<< '+part+' >>\nendobj\n'}
 const bytes=Buffer.from(body+xref+'trailer\n<< /Size 4 /Root 1 0 R >>\nstartxref\n'+body.length+'\n%%EOF');
 const pdf=(name='test.pdf',body=bytes)=>new File([body],name,{type:'application/pdf'});
 const padded=n=>pdf('sample.PDF',Buffer.concat([bytes.subarray(0,body.length+xref.length),Buffer.alloc(n-bytes.length,32),bytes.subarray(body.length+xref.length)]));
 ctx.checkout();
 const q=s=>panel.querySelector(s),form=q('form'),box=q('.practiceCheck'),area=q('.localId'),input=box.querySelector('input'),file=area.querySelector('input'),tools=area.lastElementChild,issue=q('.issue'),verify=q('.verify'),challenge=q('.challenge'),status=box.querySelector('[role=status]'),code=()=>challenge.querySelector('small').textContent.match(/\d{6}/)[0];
 const upload=f=>{file.files=f?[f]:[];return file.onchange()};
 const passed=()=>vm.runInContext('practiceDone()',ctx);
 ok('checkout mounts OTP and local preview',box&&file.type==='file'&&challenge.hidden);
 await ctx.send(form);ok('missing code blocks checkout',sent.length===0&&ctx.focus===issue);
 issue.onclick();ok('six digits and focus',/^\d{6}$/.test(code())&&ctx.focus===input);
 input.value='999999';verify.onclick();ok('wrong code rejected',status.textContent.includes('six digits')&&!passed());
 let old=code();issue.onclick();input.value=old;verify.onclick();ok('resend invalidates old code',old!==code()&&!passed());
 input.value=code();now+=120000;verify.onclick();ok('expired exactly at 120 seconds',status.textContent.includes('expired')&&!passed());
 issue.onclick();input.value=code();now+=119999;let prevented=false;input.onkeydown({key:'Enter',preventDefault(){prevented=true}});
 ok('valid 119.999 seconds, Enter handled, code cleared',passed()&&prevented&&challenge.hidden&&issue.hidden&&input.value==='');
 await ctx.send(form);ok('optional PDF can be omitted',sent.length===1);
 await upload();ok('no file hides tools',tools.hidden);
 await upload(pdf('x.txt'));ok('wrong extension rejected',!file.files.length&&tools.hidden);
 await upload(pdf('bad.pdf','hello%%EOF'));ok('bad header rejected',!file.files.length&&tools.hidden);
 await upload(pdf('bad.pdf','%PDF-1.7'));ok('missing EOF rejected',!file.files.length&&tools.hidden);
 await upload(padded(2000001));ok('2,000,001 bytes rejected',!file.files.length&&tools.hidden&&area.querySelector('[role=status]').textContent.includes('2 MB'));
 await upload(padded(2000000));ok('2,000,000 bytes and uppercase extension accepted',file.files.length===1&&!tools.hidden);
 const real=pdf();await upload(real);ok('actual in-memory PDF document accepted',!tools.hidden&&!opened.length);
 tools.firstElementChild.onclick();ok('local Blob only and isolated preview',same(opened,[['blob:dummy','_blank','noopener,noreferrer']])&&created[0].type==='application/pdf'&&Buffer.from(await created[0].arrayBuffer()).equals(bytes));
 ok('blob lifetime is 60 seconds',timeout.length===1&&timeout[0][1]===60000);timeout[0][0]();ok('blob URL revoked',same(released,['blob:dummy']));
 const choices=q('.paymentChoices'),select=q('[name=method]');
 ok('payment choice default',select.hidden&&select.value==='UPI'&&choices.children.length===4);
 for(const [i,m] of ['UPI','Card','Bank','Split'].entries()){
 choices.children[i].onclick();
 ok('event '+m+' selected',select.value===m&&choices.children.every((el,j)=>el['aria-pressed']===String(i===j)&&el.type==='button'));
 }
 ok('split estimate updates on change',q('#total').textContent.includes('175.00 each'));
 form.elements.food.checked=true;form.elements.park.checked=true;form.onchange();ok('both extras recalculate total',q('#total').textContent==='INR 600 · ₹300.00 each');
 form.elements.coupon.value='TEST';await ctx.send(form);ok('unapplied promo blocked',sent.length===1&&notes.at(-1).includes('Apply'));
 form.elements.rate.value='10';form.onchange();ok('promo only discounts seats',q('#total').textContent==='INR 565 · ₹282.50 each');
 await ctx.send(form);const payload=sent.at(-1)[1];
 ok('submitted names and preference',same(payload.names,['Guest A','Guest B'])&&payload.method==='Split');
 ok('OTP and PDF excluded from submitted payload',!input.name&&!file.name&&same(Object.keys(payload).sort(),['coupon','food','gmailCredential','guest','method','names','order','park','rate']));
 tools.lastElementChild.onclick();ok('remove clears input and preview controls',!file.files.length&&tools.hidden&&area.querySelector('[role=status]').textContent==='');
 const pending=upload(pdf());await upload(pdf('bad.txt'));await pending;ok('stale file selection ignored',tools.hidden&&!file.files.length);
 await upload(pdf('truncated.pdf','%PDF-no valid contents%%EOF'));ok('malformed document rejected',tools.hidden);
 ctx.checkout();ok('fresh checkout requires new OTP',!passed());
 const card=new El('div');card.innerHTML='<label>'+between(app,'<select id="pm">','</label>')+'</label>';const pm=card.querySelector('select');ctx.paymentButtons(pm);
 for(const [i,m] of ['upi','card','netbanking','wallet'].entries()){card.querySelector('.paymentChoices').children[i].onclick();ok('stadium '+m+' selected',pm.value===m)}
 ok('no network or storage attempted by tested controls',!attempted.length);
 console.log(count+' tests passed');
}
test().catch(e=>{console.error(e);process.exitCode=1});

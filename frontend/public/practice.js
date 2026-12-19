// Presentation-only rehearsal. Never ask for a real identifier or persist an OTP.
function practiceCheck(container){
 const box=document.createElement('section');
 box.className='practiceCheck';
 box.innerHTML='<div><b>Aadhaar OTP</b> <span>Simulation</span></div><p>Practice only · Mobile ending 0042. No SMS is sent. Use only the code shown here.</p><button type="button" class="issue">Get practice code</button><div class="challenge" hidden><small></small><div><input type="text" inputmode="numeric" autocomplete="off" maxlength="6" aria-label="Practice code" placeholder="6 digits"><button type="button" class="verify">Verify</button></div></div><div role="status"></div>';
 container.append(box);localIdPreview(box);
 const issue=box.querySelector('.issue'),challenge=box.querySelector('.challenge'),input=box.querySelector('input'),status=box.querySelector('[role=status]');
 let code='',until=0,passed=false;
 issue.onclick=()=>{
  code=String(100000+crypto.getRandomValues(new Uint32Array(1))[0]%900000);
  until=Date.now()+120000;challenge.hidden=false;input.value='';
  challenge.querySelector('small').textContent='Practice code: '+code+' · valid for 2 minutes';
  issue.textContent='Get another code';status.textContent='';input.focus()
 };
 const verify=()=>{
  if(!code||Date.now()>=until){status.textContent='Code expired. Get another practice code.';return}
  if(input.value!==code){status.textContent='Enter the six digits shown above.';input.focus();return}
  passed=true;code='';input.value='';challenge.hidden=true;issue.hidden=true;
  status.textContent='Practice check complete · No identity verified.'
 };
 box.querySelector('.verify').onclick=verify;
 input.onkeydown=ev=>{if(ev.key==='Enter'){ev.preventDefault();verify()}};
 return ()=>{if(!passed){status.textContent='Complete the practice check to continue.';box.scrollIntoView({block:'center'});(challenge.hidden?issue:input).focus()}return passed}
}

function localIdPreview(box){
 const area=document.createElement('div');
 area.className='localId';
 area.innerHTML='<label>Sample Aadhaar PDF <span>Optional</span><input type="file" accept=".pdf,application/pdf"></label><small>PDF up to 2 MB. Use a fictional document. Stays on this device.</small><div role="status"></div><div hidden><button type="button">Preview PDF</button><button type="button">Remove</button></div>';
 box.append(area);
 const input=area.querySelector('input'),status=area.querySelector('[role=status]'),tools=area.lastElementChild;
 input.onchange=async()=>{
  const file=input.files[0];tools.hidden=true;status.textContent='';
  if(!file)return;
  try{
   if(file.size>2000000)throw Error('Choose a PDF of 2 MB or less.');
   const invalid=()=>{throw Error('Choose a valid PDF document.')};
   if(!/\.pdf$/i.test(file.name)||!/^%PDF-[12]\.\d/.test(await file.slice(0,12).text()))invalid();
   const end=/startxref\s+(\d+)\s+%%EOF\s*$/.exec(await file.slice(-2048).text());
   if(!end||+end[1]<8||+end[1]>=file.size)invalid();
   // Both traditional cross-reference tables and PDF cross-reference streams.
   const index=await file.slice(+end[1],+end[1]+4096).text();
   if(!/^xref\s+\d+\s+\d+\s+\d{10}\s+\d{5}\s+[nf]/.test(index)&&
      !/^\d+\s+\d+\s+obj\s*<<[\s\S]*?\/Type\s*\/XRef\b/.test(index))invalid();
   if(input.files[0]!==file)return;
   status.textContent='Ready for local preview';tools.hidden=false
  }catch(err){if(input.files[0]===file){input.value='';status.textContent=err.message}}
 };
 tools.firstElementChild.onclick=()=>{
  const file=input.files[0];if(!file)return;
  const url=URL.createObjectURL(new Blob([file],{type:'application/pdf'}));
  window.open(url,'_blank','noopener,noreferrer');setTimeout(()=>URL.revokeObjectURL(url),60000)
 };
 tools.lastElementChild.onclick=()=>{input.value='';tools.hidden=true;status.textContent=''}
}

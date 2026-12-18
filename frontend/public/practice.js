// Presentation-only rehearsal. Never ask for a real identifier or persist an OTP.
function practiceCheck(container){
 const box=document.createElement('section');
 box.className='practiceCheck';
 box.innerHTML='<div><b>Aadhaar OTP</b> <span>Simulation</span></div><p>Fictional linked mobile •••••• 0042. No SMS or identity check. Never enter a real OTP.</p><button type="button" class="issue">Get practice code</button><div class="challenge" hidden><small></small><div><input type="text" inputmode="numeric" autocomplete="off" maxlength="6" aria-label="Practice code" placeholder="6 digits"><button type="button" class="verify">Verify</button></div></div><div role="status"></div>';
 container.append(box);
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

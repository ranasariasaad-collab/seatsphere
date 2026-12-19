window.ticketDelivery=(()=>{
 let proof=null;
 function message(state){
  return state==='sent'?'Email sent.':state==='pending'?'Email queued. Your PDF is also available here.':'Download your PDF here.'
 }
 async function mount(host){
  proof=null;
  const t=localStorage.t;
  try{
   const result=await fetch('/api/ticket-address',{headers:t?{Authorization:'Bearer '+t}:{}});
   if(!result.ok)throw Error();
   const data=await result.json();
   if(!host.isConnected)return;
   const line=document.createElement('p');line.className='help';
   host.replaceChildren(line);
   if(!data.connected){line.textContent='Free PDF download after booking. No email required.';return}
   const status='Your PDF will be emailed automatically.';
   if(data.address){line.textContent=data.address+' · '+status;return}
   line.textContent='Verify Gmail for automatic PDF delivery or download the PDF after booking.';
   const {clientId}=await(await fetch('/api/google')).json();
   if(!clientId||!host.isConnected)return;
   if(!window.google?.accounts?.id)await new Promise((ok,no)=>{const script=document.createElement('script');script.src='https://accounts.google.com/gsi/client';script.onload=ok;script.onerror=no;document.head.append(script)});
   if(!host.isConnected)return;
   const button=document.createElement('div');host.append(button);
   google.accounts.id.initialize({client_id:clientId,auto_select:false,callback:r=>{
    if(!host.isConnected)return;
    proof=r.credential;
    line.textContent='Google account selected. '+status;button.remove()
   }});
   google.accounts.id.renderButton(button,{theme:'outline',size:'large',width:Math.min(340,host.clientWidth)})
  }catch{host.textContent='PDF download available after booking.'}
 }
 async function download(id){
  const r=await fetch('/api/bookings/'+encodeURIComponent(id)+'/pdf',{headers:{Authorization:'Bearer '+localStorage.t}});
  if(!r.ok)throw Error('Please sign in again or check this reservation.');
  const link=document.createElement('a');link.download='Seatzo-'+id+'.pdf';link.href=URL.createObjectURL(await r.blob());link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
 }
 return {mount,message,download,credential:()=>proof}
})();

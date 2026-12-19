// Ticket display shared by event inbox and stadium wallet.
function stadiumPass(t,controls=''){
 const stat=(label,n)=>'<div><small>'+label+'</small><b>'+esc(n)+'</b></div>';
 const stamp=new Date(t.date+'T12:00').toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',year:'numeric'});
 const status=t.cancelled?'Cancelled':t.archived?'Archived':t.entry?'Checked in':t.reference?'Reservation':'Reserved';
 return '<section class="stadiumPass"><div class="passBanner"><div><img src="/seatzo.svg" alt="Seatzo"><span>'+status+'</span></div><h3>'+esc(t.title)+'</h3><div>'+esc(t.venue)+'</div><time>'+stamp+(t.time?' · '+esc(t.time)+' IST':'')+'</time></div>'+
 '<div class="passPlaces">'+stat('Stand',t.no)+stat('Row',t.r+1)+stat('Seat',t.c+1)+'</div>'+
 '<div class="passGates">'+stat('Entry gate',t.entryGate)+stat('Nearest exit gate',t.exitGate)+'</div>'+
 '<div class="passStub">'+(!t.cancelled&&!t.entry&&!t.archived?'<div class="inlineCode" role="status" data-pass="'+esc(t.id)+'">Loading QR…</div>':'')+
 '<div><b>'+esc(t.name)+'</b><small>'+esc(t.order.toUpperCase())+'</small><small>'+(t.reference?'Reservation reference only':'Seatzo check-in only')+' · No venue admission</small></div></div>'+controls+'</section>'
}

function paymentButtons(select){
 if(!select)return;
 const row=document.createElement('div');row.className='paymentChoices';
 row.setAttribute('role','group');row.setAttribute('aria-label','Payment preference');
 const sync=()=>[...row.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===select.selectedIndex)));
 for(const [i,o] of [...select.options].entries()){
  const b=document.createElement('button');b.type='button';b.textContent=o.textContent;
  b.onclick=()=>{select.selectedIndex=i;sync();select.dispatchEvent(new Event('change',{bubbles:true}))};
  row.append(b)
 }
 select.hidden=true;select.parentElement.after(row);sync()
}

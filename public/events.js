(()=>{
 if(new URLSearchParams(location.search).has('room'))return;
 const root=document.getElementById('featured');
 if(!root)return;
 const title=root.querySelector('strong'),when=root.querySelector('time'),info=root.querySelector('small'),book=root.querySelector('a'),prev=root.querySelector('[data-step="-1"]'),next=root.querySelector('[data-step="1"]');
 let list=[],index=0,loading=false;
 function show(){
  const e=list[index];
  root.hidden=!e;document.getElementById('hint').hidden=!!e;
  if(!e)return;
  title.textContent=e.title;title.title=e.title+' · '+e.venue;
  when.textContent=new Date(e.date+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'short'});
  info.textContent=e.city+' · '+e.time+' IST · '+(e.available?'From ₹'+e.price.toLocaleString('en-IN'):'Sold out');
  book.href='/demo.html?id='+e.id;
  root.querySelector('b').textContent=e.available?'Book →':'View →';
  prev.hidden=next.hidden=list.length<2;
  for(const b of [prev,next])b.title=(index+1)+' of '+list.length;
 }
 function step(n){if(list.length){index=(index+n+list.length)%list.length;show()}}
 prev.onclick=()=>step(-1);next.onclick=()=>step(1);
 let x;root.addEventListener('touchstart',evt=>x=evt.touches[0].clientX,{passive:true});
 root.addEventListener('touchend',evt=>{const d=evt.changedTouches[0].clientX-x;if(Math.abs(d)>45){if(evt.cancelable)evt.preventDefault();step(d>0?-1:1)}},{passive:false});
 async function refresh(){
  if(loading||document.hidden||document.body.classList.contains('inside'))return;
  loading=true;
  try{
   const response=await fetch('/api/events');if(!response.ok)return;
   const items=await response.json(),current=list[index]?.id;
   list=items;index=Math.max(0,list.findIndex(i=>i.id===current));show()
  }catch{}finally{loading=false}
 }
 refresh();setInterval(refresh,12000);document.addEventListener('visibilitychange',refresh);window.addEventListener('pageshow',refresh)
})();

// Canvas UI stays independent of the WebGL camera and its 4K render buffer.
function enableLoader(){
 const loading=document.getElementById('loading');
 if(window.PIXI&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  const renderer=new PIXI.CanvasRenderer({width:48,height:34,resolution:2,autoDensity:true,backgroundAlpha:0});
  const ring=new PIXI.Graphics();
  loading.querySelector('span').replaceWith(renderer.view);
  let frame=0;
  function draw(ms){
   if(loading.hidden){frame=0;return}
   ring.clear();
   for(let i=0;i<20;i++){
    const a=i*Math.PI/10;
    const strength=1-((ms/52-i)%20+20)%20/20;
    ring.lineStyle(5,i===5?0xffcd61:0xd3ff54,.2+.8*strength);
    ring.moveTo(24+18*Math.cos(a),17+11*Math.sin(a));
    ring.lineTo(24+18*Math.cos(a+.23),17+11*Math.sin(a+.23))
   }
   renderer.render(ring);frame=requestAnimationFrame(draw)
  }
  function start(){if(!loading.hidden&&!frame)draw(performance.now())}
  new MutationObserver(start).observe(loading,{attributes:true,attributeFilter:['hidden']});start()
 }
}
function loadPixi(){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const tag=document.createElement('script');tag.src='/pixi-legacy.min.js';tag.onload=enableLoader;
 document.head.append(tag)
}
window.addEventListener('load',()=>window.requestIdleCallback?requestIdleCallback(loadPixi,{timeout:3000}):setTimeout(loadPixi,800));
let locator;
function showLocator(section){
 if(!window.Konva)return;
 const host=document.createElement('div');
 host.className='locator';host.setAttribute('aria-hidden','true');
 document.querySelector('.seatHead').prepend(host);
 if(locator){locator.setContainer(host);return}
 locator=new Konva.Stage({container:host,width:78,height:54,listening:false});
 const layer=new Konva.Layer({listening:false});locator.add(layer);
 const cr=S.st.sport==='cricket';
 layer.add(new Konva.Rect({x:21,y:16,width:36,height:22,fill:'#307c58',cornerRadius:cr?11:1}));
 layer.add(new Konva.Line({points:cr?[34,27,44,27]:[39,16,39,38],stroke:cr?'#d6bc86':'#c6efe1',strokeWidth:cr?3:1}));
 for(let i=0;i<20;i++){
  const pts=[];
  for(const r of [1,.65])for(let k=0;k<=6;k++){
   const a=(i+(r===1?k:6-k)/6)*Math.PI/10,c=Math.cos(a),s=Math.sin(a);
   const f=r/(Math.abs(c)**A.n+Math.abs(s)**A.n)**(1/A.n);
   pts.push(39+37*c*f,27+25*s*f)
  }
  layer.add(new Konva.Line({points:pts,closed:true,fill:i===section.p?(section.t===2?'#ffcf63':'#cdff49'):'#52677b',stroke:'#101a25',strokeWidth:1}))
 }
 layer.draw()
}

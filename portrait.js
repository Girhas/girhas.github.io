// Site controls
const mode=document.querySelector('.mode');
function syncTheme(){
  mode.setAttribute('aria-pressed',String(root.dataset.theme==='dark'));
  mode.title='Switch to '+(root.dataset.theme==='dark'?'light':'dark')+' mode';
  document.querySelector('meta[name="theme-color"]').content=getComputedStyle(root).getPropertyValue('--bg').trim();
}
mode.hidden=false;
syncTheme();
function followSystemTheme(){
  root.dataset.theme=systemTheme.matches?'dark':'light';
  syncTheme();
  drawAll();
}
if(!initialTheme)systemTheme.addEventListener('change',followSystemTheme);
mode.onclick=()=>{
  systemTheme.removeEventListener('change',followSystemTheme);
  root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';
  try{localStorage.setItem(themeKey,root.dataset.theme)}catch{}
  syncTheme();
  drawAll();
};
const menu=document.querySelector('.menu'),nav=document.querySelector('nav');
function toggleMenu(open){
  menu.setAttribute('aria-expanded',String(open));
  nav.classList.toggle('open',open);
}
menu.onclick=()=>toggleMenu(!nav.classList.contains('open'));
document.addEventListener('click',e=>{if(!menu.contains(e.target))toggleMenu(false)});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&nav.classList.contains('open')){toggleMenu(false);menu.focus()}
});
function markSection(){
  const links=[...nav.querySelectorAll('a')];
  const active=links.filter(a=>document.querySelector(a.hash).getBoundingClientRect().top<146).pop()||links[0];
  for(const a of links){
    if(a===active)a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  }
}
addEventListener('scroll',markSection,{passive:true});
markSection();

// Coordinates at 1800 x 1011 before trimming the sides of the pond portrait.
// Anatomical right appears on the viewer's left. IDs follow the exported H36M ordering.
const start=[[841,1040],[729,1040],[711,1480],[692,1900],[953,1040],[970,1480],[990,1900],
 [840,801],[838,566],[840,456],[838,362],[993,596],[1030,821],[1000,1150],
 [690,600],[658,826],[684,1154]];
const estimated=new Set([0,1,2,3,4,5,6,13,16]);
const {names,edges,predict}=portraitModel;
const $=selector=>document.querySelector(selector);
const demo=$('.demo'),dialog=$('#pose-editor'),select=$('select'),mini=$('.mini');
let xy=start.map(p=>p.slice()),prediction=predict(xy),selected=15,changed=false;
const homeYaw=.44,homePitch=.13;
let yaw=homeYaw,pitch=homePitch;
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
const side=i=>names[i].split(' ').length>1?names[i].split(' ')[0]:'middle';
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const minus=(a,b)=>a.map((x,i)=>x-b[i]);

// Resolve the arbitrary model frame once. The polar factor of the 3x2 cross-covariance
// gives orthonormal screen axes, preserving all relative 3D lengths and angles.
// Set the global depth sign from the reference clip, independently of this portrait.
function cameraBasis(P,Q){
  const center=A=>A[0].map((_,j)=>A.reduce((s,row)=>s+row[j],0)/A.length);
  const p=center(P),q=center(Q);
  const cov=j=>p.map((_,k)=>P.reduce((s,v,i)=>s+(v[k]-p[k])*(Q[i][j]-q[j]),0));
  const x=cov(0),y=cov(1),a=dot(x,x),b=dot(x,y),d=dot(y,y);
  const r=Math.sqrt(a*d-b*b),k=r*Math.sqrt(a+d+2*r);
  const u=x.map((v,i)=>((d+r)*v-b*y[i])/k);
  const v=y.map((w,i)=>((a+r)*w-b*x[i])/k);
  return [u,v,u.map((_,i)=>portraitModel.zSign*(u[(i+1)%3]*v[(i+2)%3]-u[(i+2)%3]*v[(i+1)%3]))];
}
const basis=cameraBasis(prediction,start);
function pose3D(){
  return prediction.map(p=>basis.map(axis=>dot(minus(p,prediction[0]),axis)));
}
// The model's absolute scale is arbitrary. Normalize the entire drawing uniformly.
const displayUnit=2.5/Math.hypot(...minus(prediction[8],prediction[0]));

const plots=[...document.querySelectorAll('canvas.orbit')];
function draw3D(canvas){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  const small=canvas.parentNode===mini;
  const dark=small||root.dataset.theme==='dark';
  const ratio=Math.min(2,window.devicePixelRatio||1);
  const c=canvas.getContext('2d');
  if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
  }
  c.setTransform(ratio,0,0,ratio,0,0);c.clearRect(0,0,w,h);
  const ca=Math.cos(yaw),sa=Math.sin(yaw),ct=Math.cos(pitch),st=Math.sin(pitch);
  const rotate=([x,y,z])=>[ca*x+sa*z,ct*y+st*(-sa*x+ca*z),ct*(-sa*x+ca*z)-st*y];
  const P=pose3D().map(p=>p.map(v=>v*displayUnit)),floor=Math.max(...P.map(q=>q[1]))+.1,Q=P.map(rotate);
  const ranges=[0,1].map(i=>[Math.min(...Q.map(p=>p[i])),Math.max(...Q.map(p=>p[i]))]);
  const scale=Math.min(h*.82/Math.max(6.2,ranges[1][1]-ranges[1][0]),w*.81/Math.max(3.6,ranges[0][1]-ranges[0][0]));
  const cx=w*.5-(ranges[0][1]+ranges[0][0])*scale/2;
  const cy=h*.48-(ranges[1][1]+ranges[1][0])*scale/2;
  const project=([x,y,z])=>[cx+x*scale,cy+y*scale,z];
  const points=Q.map(project);
  function line(a,b,color,width){
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(...a.slice(0,2));c.lineTo(...b.slice(0,2));c.stroke();
  }
  function disk(x,y,r,color){
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();
  }
  if(!small){
    const ground=(x,z)=>project(rotate([x,floor,z]));
    for(let i=-6;i<=6;i++){
      const col=dark?'#72879955':'#91a3bc75';
      line(ground(i*.58,-3.48),ground(i*.58,3.48),col,.8);
      line(ground(-3.48,i*.58),ground(3.48,i*.58),col,.8);
    }
  }
  const colors={left:dark?'#3dd6ff':'#008cd6',right:dark?'#ff895b':'#ed5c2b',middle:dark?'#edf5ff':'#2d3d52'};
  const s=clamp(scale/50,.34,1.6);
  c.lineCap='round';
  const parts=edges.map(([i,j])=>({i,j,z:(points[i][2]+points[j][2])*.5}));
  points.forEach((p,i)=>parts.push({i,z:p[2]+.08}));
  for(const {i,j,z} of parts.sort((a,b)=>a.z-b.z)){
    const amount=clamp(1+.12*z,.68,1.3);
    const [x,y]=points[i];
    if(j!==undefined){
      const b=points[j],r=5.7*s*amount;
      line(points[i],b,colors[side(j)],r);
      line([x-r*.16,y-r*.16],[b[0]-r*.16,b[1]-r*.16],'#ffffff4a',r*.29);
    }else{
      const r=6.9*s*amount;
      if(i===selected&&(dialog.open||changed)){
        disk(x,y,r*1.9,dark?'#ffe59855':'#ffae1f55');
        disk(x,y,r*1.43,dark?'#ffde6c':'#ffc54f');
      }
      disk(x,y,r+1,dark?'#202939':'#fff');
      const grad=c.createRadialGradient(x-r*.25,y-r*.38,r*.05,x,y,r);
      grad.addColorStop(0,'#ffffff');grad.addColorStop(.43,colors[side(i)]);grad.addColorStop(1,colors[side(i)]);
      disk(x,y,r,grad);
    }
  }
}
function drawAll(){plots.forEach(draw3D)}
const ro=new ResizeObserver(drawAll);
plots.forEach(c=>ro.observe(c));
const arrowMove={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
for(const canvas of plots){
  if(canvas.parentNode===mini)continue;
  let drag;
  canvas.onpointerdown=e=>{
    if(e.button||drag)return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch};
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    yaw=drag.yaw+(e.clientX-drag.x)*5/canvas.clientWidth;
    pitch=clamp(drag.pitch-(e.clientY-drag.y)*3/canvas.clientHeight,-1.35,1.35);
    drawAll();
  };
  canvas.onlostpointercapture=()=>{drag=null};
  canvas.onkeydown=e=>{
    const delta=arrowMove[e.key];
    if(!delta)return;
    e.preventDefault();
    yaw+=delta[0]*.14;pitch=clamp(pitch-delta[1]*.14,-1.35,1.35);
    drawAll();
  };
}

const planes=[...document.querySelectorAll('.plane-svg')];
const compact=matchMedia('(max-width:680px)');
function editorBounds(){
  // Zoom the input on small screens, retaining any joints already moved to the edges.
  const width=compact.matches?Math.max(1060,...xy.map(([x])=>2*Math.abs(x-842)+90)):1352;
  $('.complete svg').setAttribute('viewBox',[842-width/2,0,width,2010].join(' '));
}
compact.addEventListener('change',editorBounds);
function svgChild(parent,tag,attrs){
  const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [key,val] of Object.entries(attrs))el.setAttribute(key,val);
  parent.appendChild(el);
  return el;
}
function choose(i){
  selected=i;select.value=String(i);
  for(const plane of planes){
    plane.querySelectorAll('.points g').forEach(g=>g.classList.toggle('selected',+g.dataset.id===i&&(changed||dialog.open)));
  }
}
function render(){
  for(const plane of planes){
    plane.querySelectorAll('line').forEach(edge=>{
      const [x1,y1]=xy[edge.dataset.i],[x2,y2]=xy[edge.dataset.j];
      for(const [key,val] of Object.entries({x1,y1,x2,y2}))edge.setAttribute(key,val);
    });
    plane.querySelectorAll('.points g').forEach(g=>{
      const i=+g.dataset.id,[x,y]=xy[i];
      g.setAttribute('transform','translate('+x+' '+y+')');
      g.setAttribute('aria-label',names[i]+', x '+Math.round(x)+', y '+Math.round(y)+'. Use arrow keys to move.');
    });
  }
  demo.classList.toggle('edited',changed);
  mini.hidden=!changed||dialog.open;
  $('.floating').hidden=demo.dataset.view==='photo'||(!changed&&demo.dataset.view!=='space');
  $('.estimate').hidden=demo.dataset.view!=='space'&&(!changed||demo.dataset.view==='photo');
  choose(selected);
  drawAll();
}
function setJoint(i,x,y,full){
  const bounds=$('.complete svg').viewBox.baseVal;
  const vx=full?[bounds.x+45,bounds.x+bounds.width-45]:[205,1479],vy=full?[45,1965]:[39,972];
  xy[i]=[clamp(x,...vx),clamp(y,...vy)];
  selected=i;changed=true;
  prediction=predict(xy);
  render();
}
function nudge(i,key,step,full){
  const [dx,dy]=arrowMove[key];
  setJoint(i,xy[i][0]+dx*step,xy[i][1]+dy*step,full);
}
names.forEach((name,i)=>select.add(new Option(name[0].toUpperCase()+name.slice(1),String(i))));
select.onchange=()=>{choose(+select.value);drawAll()};
for(const b of document.querySelectorAll('.nudge button'))b.onclick=()=>nudge(selected,b.dataset.key,18,true);
for(const plane of planes){
  const full=plane.closest('dialog')!==null;
  // Keep the face clear on the landing page. All 17 joints are available in the editor.
  const shown=i=>full||(!estimated.has(i)&&i!==9&&i!==10);
  for(const [i,j] of edges){
    if(!full&&![7,8,11,12,13,14,15,16].includes(j))continue;
    svgChild(plane.querySelector('.lines'),'line',{'data-i':i,'data-j':j,class:estimated.has(i)||estimated.has(j)?'assumed':'measured'});
  }
  const pos=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(plane.getScreenCTM().inverse());
  let drag;
  names.forEach((name,i)=>{
    if(!shown(i))return;
    const g=svgChild(plane.querySelector('.points'),'g',{class:side(i),'data-id':i,tabindex:0,role:'button'});
    svgChild(g,'title',{}).textContent=name;
    svgChild(g,'circle',{r:full?50:44,fill:'transparent'});
    svgChild(g,'circle',{r:full?39:31,class:'ring'});
    svgChild(g,'circle',{r:full?21:15,class:'pin'});
    g.onkeydown=e=>{
      if(arrowMove[e.key]){e.preventDefault();nudge(i,e.key,e.shiftKey?24:5,full)}
      else if(e.key==='Enter'||e.key===' '){
        e.preventDefault();choose(i);
        if(!full)openEditor();
        else {drawAll();select.focus()}
      }
    };
  });
  plane.onpointerdown=e=>{
    if(e.button||drag)return;
    const p=pos(e);
    const distance=i=>Math.hypot(xy[i][0]-p.x,xy[i][1]-p.y);
    const i=xy.map((_,j)=>j).filter(shown).sort((a,b)=>distance(a)-distance(b))[0];
    if(distance(i)*plane.getScreenCTM().a>Math.max(22,plane.getScreenCTM().a*50))return;
    drag={id:e.pointerId,i,dx:xy[i][0]-p.x,dy:xy[i][1]-p.y};
    plane.setPointerCapture(e.pointerId);
    choose(i);drawAll();
  };
  plane.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    const p=pos(e);
    setJoint(drag.i,p.x+drag.dx,p.y+drag.dy,full);
  };
  plane.onlostpointercapture=()=>{drag=null};
}
for(const b of document.querySelectorAll('.views button'))b.onclick=()=>{
  const view=b.dataset.view;
  demo.dataset.view=view;
  for(const other of b.parentNode.children)other.setAttribute('aria-pressed',String(b===other));
  $('.demo .plane').hidden=view==='space';
  $('.demo .space').hidden=view!=='space';
  render();
};
function openEditor(){
  editorBounds();
  if(!dialog.open)dialog.showModal();
  $('.close').focus({preventScroll:true});
  render();
}
$('.expand').onclick=openEditor;
$('.inline-demo').onclick=e=>{e.preventDefault();openEditor()};
$('.front').onclick=()=>{yaw=0;pitch=0;drawAll()};
$('.close').onclick=()=>dialog.close();
dialog.onclose=render;
dialog.onclick=e=>{
  if(e.target!==dialog)return;
  const r=dialog.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
};
for(const b of document.querySelectorAll('.reset'))b.onclick=()=>{
  xy=start.map(p=>p.slice());prediction=predict(xy);changed=false;
  yaw=homeYaw;pitch=homePitch;selected=15;editorBounds();render();
};
render();
if(location.hash==='#pose-editor')openEditor();
addEventListener('hashchange',()=>{
  if(location.hash==='#pose-editor')openEditor();
  else if(dialog.open)dialog.close();
});

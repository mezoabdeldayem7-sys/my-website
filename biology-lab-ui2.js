/* biology-lab UI (2/2) */

(function(){
"use strict";
var $=function(s,r){return (r||document).querySelector(s);};
var $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s));};
var MODS=window.MODS||(window.MODS={});
function fit(cv){
  var r=cv.getBoundingClientRect(), dpr=Math.min(window.devicePixelRatio||1,2);
  var w=Math.max(1,Math.round(r.width)), h=Math.max(1,Math.round(r.height));
  cv.width=Math.round(w*dpr); cv.height=Math.round(h*dpr);
  var c=cv.getContext("2d"); c.setTransform(dpr,0,0,dpr,0,0);
  return {c:c,w:w,h:h};
}
var FONT="Arial, Tahoma, sans-serif";
function txt(c,s,x,y,size,color,align,weight){
  c.font=(weight||"")+" "+(size||13)+"px "+FONT;
  c.fillStyle=color||"#dbe4f0"; c.textAlign=align||"center"; c.textBaseline="middle";
  c.fillText(s,x,y);
}
function isLight(){return document.body.classList.contains("light-mode");}
function dimInk(){return isLight()?"#5c6d81":"#93a3b8";}

var PARTS=[
 {id:"skull",n:"الجمجمة",layer:"skeleton",x:0,y:-0.402,r:0.05,f:"عظام مسطحة متلاحمة بمفاصل ليفية ثابتة، بتحمي المخ وأعضاء الحس."},
 {id:"spine",n:"الفقرات",layer:"skeleton",x:0,y:-0.15,r:0.045,f:"33 فقرة بيدعموا الجسم ويحموا النخاع الشوكي، والأقراص الغضروفية بينهم بتمتص الصدمات."},
 {id:"sternum",n:"القص",layer:"skeleton",x:0,y:-0.24,r:0.035,f:"عظم مسطح في منتصف الصدر، الضلوع بتتصل بيه من الأمام وبيحمي القلب."},
 {id:"ribs",n:"الضلوع",layer:"skeleton",x:0.055,y:-0.235,r:0.05,f:"12 زوج من الضلوع بيكوّنوا القفص الصدري اللي بيحمي القلب والرئتين وبيتحرك مع التنفس."},
 {id:"clavicle",n:"الترقوة",layer:"skeleton",x:0.045,y:-0.292,r:0.035,f:"عظم طويل رفيع بين القص ولوح الكتف، بيثبت الكتف ويسمح بحركة الذراع."},
 {id:"scapula",n:"لوح الكتف",layer:"skeleton",x:0.072,y:-0.248,r:0.035,f:"عظم مسطح على الظهر، عضلات الكتف بتتصل بيه وهو اللي بيدي الكتف مدى حركته."},
 {id:"humerus",n:"عظم العضد",layer:"skeleton",x:0.112,y:-0.185,r:0.04,f:"عظم طويل بيعمل كرافعة للذراع، والمفصل الزلالي في الكتف والمرفق بيدي حركة واسعة."},
 {id:"forearm",n:"عظم الساعد",layer:"skeleton",x:0.119,y:-0.04,r:0.04,f:"الكعبرة والزند عظمتان بيدوا الساعد قدرة على اللف، والكعبرة بتدور حوالين الزند عشان الكف يتقلب."},
 {id:"pelvis",n:"الحوض",layer:"skeleton",x:0,y:0.055,r:0.055,f:"حوض عظمي بيدعم أعضاء البطن وينقل وزن الجسم للساقين، وبيحمي المثانة والأعضاء التناسلية."},
 {id:"femur",n:"عظم الفخذ",layer:"skeleton",x:0.043,y:0.18,r:0.045,f:"أطول وأقوى عظم في الجسم، بيرتكز في تجويف الحوض وبيشتغل كرافعة كبيرة لحركة الساق."},
 {id:"patella",n:"الرضفة",layer:"skeleton",x:0.046,y:0.312,r:0.03,f:"عظم صغير أمام مفصل الركبة، بيحمي المفصل وبيزوّد كفاءة عضلة الرباعية."},
 {id:"tibia",n:"عظم الساق",layer:"skeleton",x:0.036,y:0.45,r:0.045,f:"القصبة هي العظم الأساسي اللي بيحمل الوزن، والشظية جنبها بتثبت الكاحل."},
 {id:"deltoid",n:"الدالية",layer:"muscle",x:0.096,y:-0.245,r:0.04,f:"عضلة الكتف، بترفع الذراع للجانب وللأمام، وبتدي الكتف شكله المدوّر."},
 {id:"pectoral",n:"الصدرية الكبيرة",layer:"muscle",x:0.042,y:-0.212,r:0.045,f:"عضلة الصدر، بتسحب الذراع للجسم وللأمام وبتشارك في التنفس بعمق."},
 {id:"biceps",n:"ذات الرأسين العضدية",layer:"muscle",x:0.108,y:-0.13,r:0.035,f:"في مقدمة العضد، بتثني الساعد عند المرفق، ولها رأسين بيتصلوا بالكتف ولوح الكتف."},
 {id:"rectus",n:"المستقيمة البطنية",layer:"muscle",x:0.018,y:-0.07,r:0.04,f:"عضلة جدار البطن الأمامي، بتثني الجذع للأمام وبتثبت الحوض، وبتظهر فيها خطوط بتقسمها لقطاعات."},
 {id:"oblique",n:"المائلة",layer:"muscle",x:0.062,y:-0.08,r:0.035,f:"عضلات جانبية في جدار البطن، بتلف الجذع وبتساعد في الضغط والتنفس."},
 {id:"lat",n:"الظهرية العريضة",layer:"muscle",x:0.08,y:-0.15,r:0.035,f:"عضلة عريضة على الجانب الخلفي من الجسم، بتسحب الذراع للأسفل وللخلف."},
 {id:"quad",n:"الرباعية الفخذية",layer:"muscle",x:0.05,y:0.2,r:0.045,f:"أكبر عضلة في الفخذ، في مقدمة الفخذ، بتمد الركبة وبتثبت المفصل."},
 {id:"gastro",n:"التوأمية",layer:"muscle",x:0.036,y:0.40,r:0.035,f:"عضلة السمانة، بتدفع القدم للأسفل في المشي والجري والقفز."},
 {id:"brain",n:"المخ",layer:"organ",x:0,y:-0.402,r:0.04,f:"مركز التحكم في الجسم، وفيه الوطاء اللي بيوجه الغدة النخامية على إفراز هرموناتها."},
];
var LAYER_AR={skin:"الجلد",muscle:"العضلات",skeleton:"الهيكل العظمي",organ:"الأعضاء الداخلية"};
var state={skin:{on:false,op:0},muscle:{on:true,op:1},skeleton:{on:true,op:1},organ:{on:true,op:1},vessels:{on:false,op:1},nerves:{on:false,op:1}};
var selected=null;
var bc=document.getElementById("bodyCanvas");

function grad(c,x0,y0,r0,x1,y1,r1,stops){
  var g=c.createRadialGradient(x0,y0,r0,x1,y1,r1);
  stops.forEach(function(s){g.addColorStop(s[0],s[1]);});
  return g;
}
function lin(c,x0,y0,x1,y1,stops){
  var g=c.createLinearGradient(x0,y0,x1,y1);
  stops.forEach(function(s){g.addColorStop(s[0],s[1]);});
  return g;
}
function limbPath(c,pts,widths){
  var n=pts.length;
  c.beginPath();
  for(var i=0;i<n;i++){
    var p=pts[i], w=widths[i], nx,ny;
    if(i<n-1){var dx=pts[i+1][0]-p[0],dy=pts[i+1][1]-p[1];var l=Math.hypot(dx,dy)||1;nx=-dy/l;ny=dx/l;}
    else {var dx2=p[0]-pts[i-1][0],dy2=p[1]-pts[i-1][1];var l2=Math.hypot(dx2,dy2)||1;nx=-dy2/l2;ny=dx2/l2;}
    if(i===0) c.moveTo(p[0]+nx*w/2,p[1]+ny*w/2); else c.lineTo(p[0]+nx*w/2,p[1]+ny*w/2);
  }
  for(var j=n-1;j>=0;j--){
    var q=pts[j], ww=widths[j], nx3,ny3;
    if(j<n-1){var dx3=pts[j+1][0]-q[0],dy3=pts[j+1][1]-q[1];var l3=Math.hypot(dx3,dy3)||1;nx3=-dy3/l3;ny3=dx3/l3;}
    else {var dx4=q[0]-pts[j-1][0],dy4=q[1]-pts[j-1][1];var l4=Math.hypot(dx4,dy4)||1;nx3=-dy4/l4;ny3=dx4/l4;}
    c.lineTo(q[0]-nx3*ww/2,q[1]-ny3*ww/2);
  }
  c.closePath();
}
function spindle(c,x1,y1,x2,y2,width){
  var mx=(x1+x2)/2, my=(y1+y2)/2;
  var dx=x2-x1, dy=y2-y1, len=Math.hypot(dx,dy)||1;
  var nx=-dy/len, ny=dx/len;
  c.beginPath();
  c.moveTo(x1,y1);
  c.quadraticCurveTo(mx+nx*width,my+ny*width,x2,y2);
  c.quadraticCurveTo(mx-nx*width,my-ny*width,x1,y1);
  c.closePath();
}
function boneShape(c,x1,y1,x2,y2,w1,w2){
  var dx=x2-x1, dy=y2-y1, len=Math.hypot(dx,dy)||1;
  var nx=-dy/len, ny=dx/len;
  c.beginPath();
  c.moveTo(x1+nx*w1/2,y1+ny*w1/2);
  c.quadraticCurveTo((x1+x2)/2+nx*w2/2,(y1+y2)/2+ny*w2/2,x2+nx*w2/2,y2+ny*w2/2);
  c.lineTo(x2-nx*w2/2,y2-ny*w2/2);
  c.quadraticCurveTo((x1+x2)/2-nx*w2/2,(y1+y2)/2-ny*w2/2,x1-nx*w1/2,y1-ny*w1/2);
  c.closePath();
}
function drawBody(){
  if(!bc) return;
  var f=fit(bc), c=f.c, w=f.w, h=f.h;
  if(w<40||h<40){
    c.clearRect(0,0,Math.max(w,1),Math.max(h,1));
    if(!drawBody._retry){ drawBody._retry=setTimeout(function(){ drawBody._retry=null; drawBody(); },70); }
    return;
  }
  c.clearRect(0,0,w,h);
  var H=Math.min(h*0.92/1.10,700);
  var cx=w/2;
  var U=function(v){return v*H;};
  var X=function(v){return cx+v*H;};
  var Y=function(v){return h/2+(v-0.074)*H;};
  var bg=grad(c,cx,Y(-0.1),U(0.05),cx,Y(-0.1),U(0.62),[[0,isLight()?"#f7fafd":"#0f1b29"],[1,isLight()?"#eef2f7":"#0a121c"]]);
  c.fillStyle=bg; c.fillRect(0,0,w,h);
  c.save(); c.globalAlpha=.35;
  c.fillStyle=isLight()?"#c7d2de":"#050a10";
  c.beginPath(); c.ellipse(cx,Y(0.632),U(0.15),U(0.016),0,0,Math.PI*2); c.fill();
  c.restore();
  var A=state;
  if(A.organ.on && A.organ.op>0.02){ c.save(); c.globalAlpha=A.organ.op; drawOrgans(c,X,Y,U); c.restore(); }
  if(A.skeleton.on && A.skeleton.op>0.02){ c.save(); c.globalAlpha=A.skeleton.op; drawSkeleton(c,X,Y,U); c.restore(); }
  if(A.muscle.on && A.muscle.op>0.02){ c.save(); c.globalAlpha=A.muscle.op; drawMuscles(c,X,Y,U); c.restore(); }
  if(A.skin.on && A.skin.op>0.02){ c.save(); c.globalAlpha=A.skin.op; drawSkin(c,X,Y,U); c.restore(); }
  if(selected){
    var p=null;
    PARTS.forEach(function(q){ if(q.id===selected) p=q; });
    if(p){
      var px=X(p.x), py=Y(p.y), rr=U(p.r)*1.3;
      c.save();
      c.beginPath(); c.arc(px,py,rr,0,Math.PI*2);
      c.strokeStyle="#eac46e"; c.lineWidth=2.4; c.setLineDash([5,4]); c.stroke();
      c.restore();
      var lx=px+(px>cx?rr+14:-rr-14), align=px>cx?"left":"right";
      c.font="bold 13px "+FONT;
      var tw=c.measureText(p.n).width, bw=tw+16, bh=26, br=7;
      var bx=px>cx?lx-8:lx-tw-8;
      c.fillStyle=isLight()?"rgba(255,255,255,.95)":"rgba(9,15,24,.92)";
      c.beginPath();
      c.moveTo(bx+br,py-bh/2); c.arcTo(bx+bw,py-bh/2,bx+bw,py+bh/2,br);
      c.arcTo(bx+bw,py+bh/2,bx,py+bh/2,br); c.arcTo(bx,py+bh/2,bx,py-bh/2,br);
      c.arcTo(bx,py-bh/2,bx+bw,py-bh/2,br); c.closePath(); c.fill();
      c.strokeStyle="#c49b53"; c.lineWidth=1; c.stroke();
      txt(c,siteT(p.n),lx,py,13,"#eac46e",align,"bold");
      c.save(); c.strokeStyle="#c49b53"; c.setLineDash([3,3]);
      c.beginPath(); c.moveTo(px,py); c.lineTo(lx,py); c.stroke(); c.restore();
    }
  }
  txt(c,siteT("منظر أمامي · يمين الجسم على شمال الرسم"),w-14,h-14,10.5,dimInk(),"right");
  var vis=0; ["skin","muscle","skeleton","organ"].forEach(function(k){ if(A[k].on&&A[k].op>0.02) vis++; });
  var el=document.getElementById("bodyVisible"); if(el) el.textContent=String(vis);
  var tag=document.getElementById("bodyTag"); if(tag && !(document.getElementById("bodyStage")||{classList:{contains:function(){return false;}}}).classList.contains("b3d")) tag.textContent=vis+siteT(" طبقات ظاهرة");
}

/* ===== إطار الجسم المشترك (نسب تشريحية) ===== */
var FR={
  headTop:-0.470, headChin:-0.325, headCx:0,
  neck:-0.318, shoulder:-0.282, armpit:-0.215,
  nipple:-0.180, waist:-0.100, navel:-0.036,
  hip:0.030, crotch:0.073, knee:0.320, ankle:0.578, sole:0.615,
  shHalf:0.120, chestHalf:0.086, waistHalf:0.072, hipHalf:0.086,
  armX:0.108, elbowX:0.118, wristX:0.120, handX:0.118
};

/* النصف الأيمن من الصورة الظلية، من قمة الرأس إلى العانة */
var RIGHT_HALF=[
  [0,-0.470],[0.027,-0.463],[0.044,-0.438],[0.051,-0.402],[0.048,-0.368],[0.038,-0.344],[0.022,-0.329],[0.010,-0.323],
  [0.020,-0.313],[0.026,-0.297],
  [0.054,-0.288],[0.086,-0.284],[0.112,-0.271],[0.126,-0.250],
  [0.134,-0.220],[0.140,-0.180],[0.142,-0.142],[0.144,-0.108],
  [0.146,-0.070],[0.146,-0.020],[0.144,0.020],[0.142,0.046],
  [0.146,0.080],[0.150,0.116],[0.140,0.152],[0.122,0.168],[0.112,0.150],
  [0.108,0.110],[0.108,0.060],[0.104,0.010],[0.100,-0.040],[0.096,-0.090],[0.092,-0.140],[0.090,-0.180],
  [0.086,-0.212],
  [0.094,-0.190],[0.096,-0.158],[0.090,-0.128],[0.082,-0.098],[0.078,-0.070],[0.080,-0.040],[0.086,-0.010],[0.088,0.020],[0.085,0.050],[0.080,0.078],
  [0.080,0.115],[0.074,0.170],[0.068,0.235],[0.062,0.285],[0.060,0.318],
  [0.062,0.352],[0.066,0.400],[0.058,0.455],[0.048,0.510],[0.040,0.552],[0.036,0.574],
  [0.044,0.600],[0.048,0.616],[0.020,0.622],[0.010,0.598],[0.016,0.574],
  [0.020,0.540],[0.022,0.480],[0.024,0.420],[0.022,0.370],[0.020,0.320],
  [0.016,0.265],[0.016,0.210],[0.014,0.160],[0.010,0.120],[0.006,0.092],[0.003,0.075]
];
function mirrorHalf(pts){
  var out=[];
  for(var i=pts.length-1;i>=0;i--) out.push([-pts[i][0],pts[i][1]]);
  return out;
}
function bodyOutlinePts(){ return RIGHT_HALF.concat(mirrorHalf(RIGHT_HALF)); }

function smoothPath(c,X,Y,pts,closed){
  var p=[],i;
  for(i=0;i<pts.length;i++){
    var q=[X(pts[i][0]),Y(pts[i][1])];
    if(!p.length||Math.hypot(q[0]-p[p.length-1][0],q[1]-p[p.length-1][1])>0.35)p.push(q);
  }
  c.beginPath();
  var n=p.length;
  if(n<3)return;
  var S=7;
  function pt(k){
    if(closed)return p[((k%n)+n)%n];
    if(k<0)return [p[0][0]*2-p[1][0],p[0][1]*2-p[1][1]];
    if(k>n-1)return [p[n-1][0]*2-p[n-2][0],p[n-1][1]*2-p[n-2][1]];
    return p[k];
  }
  c.moveTo(p[0][0],p[0][1]);
  var last=closed?n:n-1;
  for(i=0;i<last;i++){
    var p0=pt(i-1),p1=pt(i),p2=pt(i+1),p3=pt(i+2);
    for(var s=1;s<=S;s++){
      var t=s/S,t2=t*t,t3=t2*t;
      var xx=0.5*((2*p1[0])+(-p0[0]+p2[0])*t+(2*p0[0]-5*p1[0]+4*p2[0]-p3[0])*t2+(-p0[0]+3*p1[0]-3*p2[0]+p3[0])*t3);
      var yy=0.5*((2*p1[1])+(-p0[1]+p2[1])*t+(2*p0[1]-5*p1[1]+4*p2[1]-p3[1])*t2+(-p0[1]+3*p1[1]-3*p2[1]+p3[1])*t3);
      c.lineTo(xx,yy);
    }
  }
  if(closed)c.closePath();
}
function bbox(pts){
  var x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
  pts.forEach(function(p){ if(p[0]<x0)x0=p[0]; if(p[0]>x1)x1=p[0]; if(p[1]<y0)y0=p[1]; if(p[1]>y1)y1=p[1]; });
  return [x0,y0,x1,y1];
}
function mirror(pts){ return pts.map(function(p){return [-p[0],p[1]];}); }
function both(pts){ return pts.concat(mirror(pts)); }
/* ظل ناعم داخل الشكل */
function soft(c,x,y,rx,ry,col){
  var g=c.createRadialGradient(x,y,0,x,y,Math.max(rx,ry));
  g.addColorStop(0,col); g.addColorStop(0.62,col.replace(/[\d.]+\)$/,"0.06)")); g.addColorStop(1,"rgba(0,0,0,0)");
  c.save(); c.translate(x,y); c.scale(1,ry/Math.max(rx,ry)); c.translate(-x,-y);
  c.fillStyle=g; c.beginPath(); c.arc(x,y,Math.max(rx,ry),0,Math.PI*2); c.fill(); c.restore();
}

/* ===== طبقة الجلد ===== */
function drawSkin(c,X,Y,U){
  var L=isLight();
  var sk={hi:L?"#fbe7d5":"#dcb08a",mid:L?"#f0cdb2":"#c28d66",lo:L?"#d6a888":"#96613f",deep:L?"#b8835f":"#6f442a"};
  var edge=L?"rgba(120,80,58,.55)":"rgba(40,22,12,.6)";
  smoothPath(c,X,Y,bodyOutlinePts(),true);
  c.save(); c.clip();
  /* أساس */
  c.fillStyle=lin(c,X(-0.09),Y(-0.47),X(0.12),Y(0.62),[[0,sk.hi],[0.3,sk.mid],[0.72,sk.lo],[1,sk.deep]]);
  c.fillRect(X(-0.24),Y(-0.52),U(0.48),U(1.2));
  /* إضاءة رئيسية من أعلى اليسار */
  c.globalCompositeOperation="screen";
  var key=c.createRadialGradient(X(-0.055),Y(-0.315),0,X(-0.055),Y(-0.315),U(0.55));
  key.addColorStop(0,L?"rgba(255,255,255,.50)":"rgba(255,236,214,.34)");
  key.addColorStop(0.55,L?"rgba(255,255,255,.16)":"rgba(255,236,214,.10)");
  key.addColorStop(1,"rgba(0,0,0,0)");
  c.fillStyle=key; c.fillRect(X(-0.24),Y(-0.52),U(0.48),U(1.2));
  /* ظل ناعم في الركن البعيد */
  c.globalCompositeOperation="multiply";
  var fillG=c.createRadialGradient(X(0.10),Y(0.42),0,X(0.10),Y(0.42),U(0.62));
  fillG.addColorStop(0,L?"rgba(120,85,62,.55)":"rgba(20,10,6,.62)");
  fillG.addColorStop(1,"rgba(255,255,255,0)");
  c.fillStyle=fillG; c.fillRect(X(-0.24),Y(-0.52),U(0.48),U(1.2));
  c.globalCompositeOperation="source-over";
  /* إضاءة من أعلى اليسار + ظل على الجانبين */
  c.globalCompositeOperation="multiply";
  c.fillStyle=lin(c,X(-0.14),0,X(0.01),0,[[0,L?"rgba(150,110,86,.85)":"rgba(70,40,24,.9)"],[1,"rgba(255,255,255,0)"]]);
  c.fillRect(X(-0.24),Y(-0.52),U(0.25),U(1.2));
  c.fillStyle=lin(c,X(0.14),0,X(0.0),0,[[0,L?"rgba(150,110,86,.8)":"rgba(70,40,24,.85)"],[1,"rgba(255,255,255,0)"]]);
  c.fillRect(X(-0.01),Y(-0.52),U(0.25),U(1.2));
  /* ظلال تحت الفك والصدر والبطن والركبة */
  soft(c,X(0.004),Y(-0.334),U(0.050),U(0.026),L?"rgba(150,105,80,.35)":"rgba(45,24,14,.40)");
  soft(c,X(0.0),Y(-0.200),U(0.062),U(0.022),L?"rgba(150,105,80,.16)":"rgba(45,24,14,.20)");
  soft(c,X(0.0),Y(0.030),U(0.060),U(0.030),L?"rgba(150,105,80,.28)":"rgba(45,24,14,.32)");
  soft(c,X(-0.052),Y(-0.250),U(0.028),U(0.040),L?"rgba(150,105,80,.18)":"rgba(45,24,14,.22)");
  soft(c,X(0.052),Y(-0.250),U(0.028),U(0.040),L?"rgba(150,105,80,.18)":"rgba(45,24,14,.22)");
  soft(c,X(-0.045),Y(0.322),U(0.026),U(0.030),L?"rgba(150,105,80,.35)":"rgba(45,24,14,.4)");
  soft(c,X(0.045),Y(0.322),U(0.026),U(0.030),L?"rgba(150,105,80,.35)":"rgba(45,24,14,.4)");
  soft(c,X(0.0),Y(0.075),U(0.045),U(0.028),L?"rgba(150,105,80,.35)":"rgba(45,24,14,.4)");
  /* لمعة */
  c.globalCompositeOperation="screen";
  soft(c,X(-0.030),Y(-0.250),U(0.075),U(0.075),L?"rgba(255,255,255,.35)":"rgba(255,225,195,.22)");
  soft(c,X(-0.012),Y(0.230),U(0.045),U(0.110),L?"rgba(255,255,255,.25)":"rgba(255,225,195,.14)");
  soft(c,X(-0.010),Y(-0.410),U(0.035),U(0.045),L?"rgba(255,255,255,.30)":"rgba(255,230,205,.20)");
  c.globalCompositeOperation="source-over";
  /* تدريج الحافة لقراءة الحجم */
  c.save();
  smoothPath(c,X,Y,bodyOutlinePts(),true);
  c.strokeStyle=L?"rgba(150,110,85,.26)":"rgba(45,22,12,.30)";
  c.lineWidth=U(0.013); c.stroke();
  c.strokeStyle=L?"rgba(160,120,95,.16)":"rgba(40,18,10,.20)";
  c.lineWidth=U(0.034); c.stroke();
  c.restore();

  /* تفاصيل: الوجه */
  c.strokeStyle=L?"rgba(120,80,60,.55)":"rgba(30,16,10,.55)"; c.lineWidth=1;
  /* الحاجبان */
  [-1,1].forEach(function(s){
    c.beginPath();
    c.moveTo(X(s*0.010),Y(-0.404));
    c.quadraticCurveTo(X(s*0.022),Y(-0.410),X(s*0.032),Y(-0.403));
    c.stroke();
  });
  /* العينان (مغمضتان) */
  [-1,1].forEach(function(s){
    c.beginPath();
    c.moveTo(X(s*0.012),Y(-0.394));
    c.quadraticCurveTo(X(s*0.021),Y(-0.387),X(s*0.030),Y(-0.394));
    c.stroke();
    c.beginPath();
    c.moveTo(X(s*0.012),Y(-0.394));
    c.quadraticCurveTo(X(s*0.021),Y(-0.398),X(s*0.030),Y(-0.394));
    c.strokeStyle=L?"rgba(120,80,60,.30)":"rgba(30,16,10,.30)"; c.stroke();
    c.strokeStyle=L?"rgba(120,80,60,.55)":"rgba(30,16,10,.55)";
  });
  /* الأنف */
  c.beginPath();
  c.moveTo(X(0.000),Y(-0.392));
  c.quadraticCurveTo(X(0.004),Y(-0.378),X(0.008),Y(-0.372));
  c.stroke();
  c.beginPath(); c.moveTo(X(-0.006),Y(-0.369)); c.quadraticCurveTo(X(0.000),Y(-0.366),X(0.007),Y(-0.369)); c.stroke();
  /* الفم */
  c.beginPath(); c.moveTo(X(-0.011),Y(-0.356)); c.quadraticCurveTo(X(0),Y(-0.352),X(0.011),Y(-0.356)); c.stroke();
  c.beginPath(); c.moveTo(X(-0.009),Y(-0.350)); c.quadraticCurveTo(X(0),Y(-0.347),X(0.009),Y(-0.350));
  c.strokeStyle=L?"rgba(150,90,80,.45)":"rgba(60,25,25,.5)"; c.stroke();
  /* الأذنان */
  [-1,1].forEach(function(s){
    c.beginPath();
    c.ellipse(X(s*0.045),Y(-0.388),U(0.0075),U(0.014),s*0.12,0,Math.PI*2);
    c.fillStyle=L?"rgba(190,140,110,.75)":"rgba(120,72,46,.85)"; c.fill();
    c.strokeStyle=L?"rgba(120,80,60,.45)":"rgba(30,16,10,.45)"; c.lineWidth=0.9; c.stroke();
    c.beginPath();
    c.arc(X(s*0.045),Y(-0.388),U(0.004),0.2,Math.PI*1.6);
    c.stroke();
  });
  /* تفاصيل: الجسم */
  c.strokeStyle=L?"rgba(140,95,72,.40)":"rgba(35,18,12,.40)"; c.lineWidth=1.1;
  /* عظمة الترقوة */
  [-1,1].forEach(function(s){
    c.beginPath();
    c.moveTo(X(s*0.008),Y(-0.302));
    c.quadraticCurveTo(X(s*0.055),Y(-0.296),X(s*0.086),Y(-0.284));
    c.stroke();
  });
  /* القص */
  c.beginPath(); c.moveTo(X(0),Y(-0.300)); c.lineTo(X(0),Y(-0.235)); c.stroke();
  /* خط تحت الصدر */
  [-1,1].forEach(function(s){
    c.beginPath();
    c.moveTo(X(s*0.008),Y(-0.186));
    c.quadraticCurveTo(X(s*0.045),Y(-0.176),X(s*0.072),Y(-0.192));
    c.strokeStyle=L?"rgba(140,95,72,.32)":"rgba(35,18,12,.32)"; c.stroke();
  });
  /* الحلمتان */
  [-1,1].forEach(function(s){
    c.beginPath(); c.arc(X(s*0.040),Y(-0.176),U(0.0055),0,Math.PI*2);
    c.fillStyle=L?"rgba(170,120,100,.55)":"rgba(110,62,44,.7)"; c.fill();
  });
  /* خطوط البطن + السرة */
  c.strokeStyle=L?"rgba(140,95,72,.30)":"rgba(35,18,12,.30)"; c.lineWidth=1;
  c.beginPath(); c.moveTo(X(0),Y(-0.160)); c.lineTo(X(0),Y(-0.020)); c.stroke();
  [-0.118,-0.078,-0.042].forEach(function(yy){
    c.beginPath();
    c.moveTo(X(-0.030),Y(yy)); c.quadraticCurveTo(X(0),Y(yy+0.006),X(0.030),Y(yy));
    c.stroke();
  });
  c.beginPath(); c.ellipse(X(0),Y(-0.010),U(0.006),U(0.0075),0,0,Math.PI*2);
  c.fillStyle=L?"rgba(150,100,78,.55)":"rgba(60,30,20,.65)"; c.fill();
  /* خط الوسط للصدر */
  c.beginPath(); c.moveTo(X(0),Y(-0.150)); c.lineTo(X(0),Y(-0.100)); c.stroke();
  /* الركبة والقصبة */
  [-1,1].forEach(function(s){
    c.beginPath(); c.ellipse(X(s*0.046),Y(0.315),U(0.020),U(0.016),0,0,Math.PI*2);
    c.strokeStyle=L?"rgba(140,95,72,.30)":"rgba(35,18,12,.30)"; c.stroke();
    c.beginPath(); c.moveTo(X(s*0.032),Y(0.380)); c.lineTo(X(s*0.028),Y(0.520)); c.stroke();
    /* الكاحل */
    c.beginPath(); c.arc(X(s*0.032),Y(0.572),U(0.007),0,Math.PI*2); c.stroke();
    /* أصابع القدم */
    c.beginPath(); c.moveTo(X(s*0.026),Y(0.606)); c.lineTo(X(s*0.010),Y(0.608)); c.stroke();
  });
  /* أصابع اليد */
  [-1,1].forEach(function(s){
    for(var i=0;i<3;i++){
      c.beginPath();
      c.moveTo(X(s*(0.104+i*0.006)),Y(0.118+i*0.008));
      c.lineTo(X(s*(0.112+i*0.005)),Y(0.148-i*0.004));
      c.strokeStyle=L?"rgba(140,95,72,.35)":"rgba(35,18,12,.35)"; c.lineWidth=0.9; c.stroke();
    }
    /* الإبهام */
    c.beginPath();
    c.moveTo(X(s*0.100),Y(0.090));
    c.quadraticCurveTo(X(s*0.094),Y(0.110),X(s*0.101),Y(0.126));
    c.stroke();
  });
  /* المرفق */
  [-1,1].forEach(function(s){
    c.beginPath(); c.moveTo(X(s*0.112),Y(-0.108)); c.quadraticCurveTo(X(s*0.120),Y(-0.100),X(s*0.112),Y(-0.090)); c.stroke();
  });
  c.restore();
  /* حد خارجي ناعم */
  smoothPath(c,X,Y,bodyOutlinePts(),true);
  c.strokeStyle=edge; c.lineWidth=1.1; c.stroke();
}

/* ===== طبقة العضلات ===== */
function drawMuscles(c,X,Y,U){
  var L=isLight();
  var hi=L?"#e8877a":"#cf5f55", mid=L?"#c9534a":"#a83a38", lo=L?"#a13a36":"#74232a", edge="rgba(50,10,12,.55)";
  var tend=L?"rgba(232,214,196,.75)":"rgba(210,186,160,.55)";
  c.save();
  smoothPath(c,X,Y,bodyOutlinePts(),true);
  c.clip();
  function striate(c2,x0,y0,x1,y1,n,ang){
    c2.save(); c2.clip();
    c2.lineWidth=0.9;
    for(var i=0;i<n;i++){
      var t=i/(n-1||1);
      var xa=x0+(x1-x0)*t, ya=y0+(y1-y0)*t;
      c2.strokeStyle=i%2? "rgba(255,225,215,.16)":"rgba(60,10,12,.20)";
      c2.beginPath();
      c2.moveTo(xa,ya);
      c2.lineTo(xa+Math.cos(ang)*U(0.075),ya+Math.sin(ang)*U(0.075));
      c2.stroke();
    }
    c2.restore();
  }
  function belly(pts,ang,n,extra){
    smoothPath(c,X,Y,pts,true);
    var bb=bbox(pts);
    c.fillStyle=lin(c,X(bb[0]),Y(bb[1]),X(bb[2]),Y(bb[3]),[[0,hi],[0.45,mid],[1,lo]]);
    c.fill();
    c.strokeStyle=edge; c.lineWidth=1; c.stroke();
    striate(c,X(bb[0]-0.02),Y(bb[1]-0.01),X(bb[2]+0.02),Y(bb[3]+0.01),n,ang||1.2);
    if(extra==="shine"){
      c.save(); smoothPath(c,X,Y,pts,true); c.clip();
      c.globalCompositeOperation="screen";
      soft(c,X((bb[0]+bb[2])/2-0.012),Y((bb[1]+bb[3])/2),U(0.02),U(0.03),L?"rgba(255,240,235,.35)":"rgba(255,200,190,.22)");
      c.restore();
    }
  }
  /* الدالية */
  belly(mirror([[0.072,-0.288],[0.106,-0.270],[0.121,-0.232],[0.113,-0.196],[0.092,-0.198],[0.074,-0.232],[0.066,-0.262]]),1.0,7,"shine");
  belly([[0.072,-0.288],[0.106,-0.270],[0.121,-0.232],[0.113,-0.196],[0.092,-0.198],[0.074,-0.232],[0.066,-0.262]],1.0,7,"shine");
  /* شبه المنحرفة */
  belly([[-0.010,-0.318],[0.020,-0.300],[0.058,-0.292],[0.074,-0.270],[0.040,-0.258],[-0.004,-0.268]],1.35,6);
  belly([[0.010,-0.318],[-0.020,-0.300],[-0.058,-0.292],[-0.074,-0.270],[-0.040,-0.258],[0.004,-0.268]],1.35,6);
  /* الصدرية الكبيرة */
  belly([[0.006,-0.248],[0.040,-0.256],[0.078,-0.242],[0.086,-0.208],[0.062,-0.180],[0.028,-0.176],[0.006,-0.192]],1.45,8,"shine");
  belly([[-0.006,-0.248],[-0.040,-0.256],[-0.078,-0.242],[-0.086,-0.208],[-0.062,-0.180],[-0.028,-0.176],[-0.006,-0.192]],1.45,8,"shine");
  /* المستقيمة البطنية: أربعة قطاعات */
  [-1,1].forEach(function(s){
    var segs=[[-0.168,-0.124],[-0.120,-0.078],[-0.074,-0.036],[-0.032,0.010]];
    segs.forEach(function(sg){
      belly([[s*0.006,sg[0]],[s*0.038,sg[0]+0.004],[s*0.040,sg[1]],[s*0.008,sg[1]+0.004]],1.57,5);
    });
  });
  /* المائلة */
  belly([[0.044,-0.150],[0.078,-0.126],[0.082,-0.040],[0.060,0.008],[0.044,-0.010]],0.9,8);
  belly([[-0.044,-0.150],[-0.078,-0.126],[-0.082,-0.040],[-0.060,0.008],[-0.044,-0.010]],0.9,8);
  /* ذات الرأسين */
  [-1,1].forEach(function(s){
    belly([[s*0.096,-0.186],[s*0.114,-0.170],[s*0.120,-0.120],[s*0.110,-0.076],[s*0.096,-0.084],[s*0.090,-0.140]],1.45,6,"shine");
    /* العضدية الثلاثية */
    belly([[s*0.116,-0.180],[s*0.124,-0.150],[s*0.122,-0.090],[s*0.112,-0.078],[s*0.114,-0.140]],1.5,5);
    /* الساعد */
    belly([[s*0.096,-0.068],[s*0.122,-0.072],[s*0.126,-0.010],[s*0.114,0.040],[s*0.100,0.020],[s*0.094,-0.020]],1.5,7,"shine");
  });
  /* الرباعية الفخذية */
  [-1,1].forEach(function(s){
    belly([[s*0.034,0.095],[s*0.078,0.100],[s*0.072,0.190],[s*0.060,0.285],[s*0.042,0.300],[s*0.028,0.230],[s*0.026,0.150]],1.4,8,"shine");
    /* العضلة الضامة */
    belly([[s*0.030,0.105],[s*0.048,0.115],[s*0.042,0.230],[s*0.030,0.270],[s*0.022,0.200]],1.4,5);
    /* التوأمية (السمانة) */
    belly([[s*0.024,0.348],[s*0.050,0.344],[s*0.046,0.440],[s*0.032,0.470],[s*0.022,0.420]],1.45,7,"shine");
    /* الوتر الظنبوبي */
    c.beginPath();
    c.moveTo(X(s*0.020),Y(0.478)); c.lineTo(X(s*0.030),Y(0.556));
    c.strokeStyle=tend; c.lineWidth=U(0.010); c.stroke();
  });
  /* الأوتار عند المرفق والركبة */
  [-1,1].forEach(function(s){
    c.beginPath(); c.moveTo(X(s*0.100),Y(-0.078)); c.lineTo(X(s*0.116),Y(-0.072));
    c.strokeStyle=tend; c.lineWidth=U(0.008); c.stroke();
    c.beginPath(); c.moveTo(X(s*0.038),Y(0.300)); c.lineTo(X(s*0.052),Y(0.300));
    c.stroke();
  });
  c.restore();
}

/* ===== طبقة الهيكل العظمي ===== */
function drawSkeleton(c,X,Y,U){
  var L=isLight();
  var b1=L?"#fdfaf1":"#f6eed8", b2=L?"#efe6d0":"#e0d2ac", b3=L?"#d9cdb2":"#c0ae85", ed=L?"rgba(120,102,74,.85)":"rgba(70,56,36,.9)";
  function boneGrad(x0,y0,x1,y1){ return lin(c,X(x0),Y(y0),X(x1),Y(y1),[[0,b1],[0.45,b2],[1,b3]]); }
  function longBone(x1,y1,x2,y2,w1,w2){
    var p1=[X(x1),Y(y1)], p2=[X(x2),Y(y2)];
    var dx=p2[0]-p1[0], dy=p2[1]-p1[1], len=Math.hypot(dx,dy)||1;
    var nx=-dy/len, ny=dx/len, W1=w1, W2=w2;
    c.beginPath();
    c.moveTo(p1[0]+nx*W1*0.62,p1[1]+ny*W1*0.62);
    c.lineTo(p2[0]+nx*W2*0.62,p2[1]+ny*W2*0.62);
    c.lineTo(p2[0]-nx*W2*0.62,p2[1]-ny*W2*0.62);
    c.lineTo(p1[0]-nx*W1*0.62,p1[1]-ny*W1*0.62);
    c.closePath();
    c.moveTo(p1[0]+W1,p1[1]); c.arc(p1[0],p1[1],W1,0,Math.PI*2);
    c.moveTo(p2[0]+W2,p2[1]); c.arc(p2[0],p2[1],W2,0,Math.PI*2);
    c.fillStyle=boneGrad(x1,y1,x2,y2); c.fill();
    c.strokeStyle=ed; c.lineWidth=0.9; c.stroke();
  }
  /* العمود الفقري */
  c.strokeStyle=ed; c.lineWidth=0.9;
  for(var v=0;v<24;v++){
    var vy=-0.300+v*0.0138;
    var vw=v<8?0.011:0.014;
    c.beginPath();
    c.moveTo(X(-vw),Y(vy)); c.quadraticCurveTo(X(0),Y(vy+0.006),X(vw),Y(vy));
    c.fillStyle=boneGrad(-vw,vy,vw,vy+0.008); c.fill(); c.stroke();
  }
  /* الحوض */
  c.beginPath();
  c.moveTo(X(-0.062),Y(0.022));
  c.quadraticCurveTo(X(-0.082),Y(0.048),X(-0.070),Y(0.076));
  c.quadraticCurveTo(X(-0.040),Y(0.092),X(-0.014),Y(0.078));
  c.quadraticCurveTo(X(-0.006),Y(0.060),X(-0.020),Y(0.046));
  c.quadraticCurveTo(X(-0.040),Y(0.040),X(-0.062),Y(0.022));
  c.closePath();
  c.fillStyle=boneGrad(-0.07,0.02,-0.01,0.09); c.fill(); c.stroke();
  c.beginPath();
  c.moveTo(X(0.062),Y(0.022));
  c.quadraticCurveTo(X(0.082),Y(0.048),X(0.070),Y(0.076));
  c.quadraticCurveTo(X(0.040),Y(0.092),X(0.014),Y(0.078));
  c.quadraticCurveTo(X(0.006),Y(0.060),X(0.020),Y(0.046));
  c.quadraticCurveTo(X(0.040),Y(0.040),X(0.062),Y(0.022));
  c.closePath();
  c.fillStyle=boneGrad(0.01,0.02,0.07,0.09); c.fill(); c.stroke();
  /* الحقان (فتحتا الحوض) */
  [-1,1].forEach(function(s){
    c.beginPath(); c.ellipse(X(s*0.038),Y(0.058),U(0.016),U(0.014),0,0,Math.PI*2);
    c.fillStyle=L?"#e9edf2":"#0c1420"; c.fill(); c.stroke();
  });
  /* القص */
  c.beginPath();
  c.moveTo(X(-0.011),Y(-0.292)); c.lineTo(X(0.011),Y(-0.292));
  c.lineTo(X(0.008),Y(-0.212)); c.lineTo(X(-0.008),Y(-0.212));
  c.closePath();
  c.fillStyle=boneGrad(-0.011,-0.29,0.011,-0.21); c.fill(); c.stroke();
  /* الضلوع */
  for(var r=0;r<9;r++){
    var ry=-0.276+r*0.0105;
    var wid=0.070+Math.sin(r/8*Math.PI)*0.014;
    var drop=0.030+r*0.0045;
    [-1,1].forEach(function(s){
      c.beginPath();
      c.moveTo(X(s*0.008),Y(ry));
      c.bezierCurveTo(X(s*wid*0.62),Y(ry-0.012),X(s*wid),Y(ry+drop*0.35),X(s*wid*0.74),Y(ry+drop));
      c.quadraticCurveTo(X(s*0.030),Y(ry+drop+0.006),X(s*0.010),Y(ry+drop*0.92));
      c.strokeStyle=ed; c.lineWidth=U(0.0075); c.stroke();
      c.strokeStyle=boneGrad(s*0.008,ry,s*wid,ry+drop); c.lineWidth=U(0.0055); c.stroke();
    });
  }
  /* الترقوة */
  [-1,1].forEach(function(s){
    c.beginPath();
    c.moveTo(X(s*0.008),Y(-0.298));
    c.quadraticCurveTo(X(s*0.050),Y(-0.300),X(s*0.086),Y(-0.282));
    c.strokeStyle=ed; c.lineWidth=U(0.0085); c.stroke();
    c.strokeStyle=boneGrad(s*0.008,-0.30,s*0.086,-0.282); c.lineWidth=U(0.0062); c.stroke();
  });
  /* لوح الكتف */
  [-1,1].forEach(function(s){
    c.beginPath();
    c.moveTo(X(s*0.062),Y(-0.276));
    c.quadraticCurveTo(X(s*0.092),Y(-0.262),X(s*0.090),Y(-0.232));
    c.quadraticCurveTo(X(s*0.074),Y(-0.216),X(s*0.058),Y(-0.232));
    c.closePath();
    c.fillStyle=boneGrad(s*0.06,-0.276,s*0.09,-0.216); c.fill(); c.strokeStyle=ed; c.lineWidth=0.8; c.stroke();
  });
  /* الجمجمة */
  c.beginPath();
  c.ellipse(X(0),Y(-0.402),U(0.040),U(0.045),0,0,Math.PI*2);
  c.fillStyle=boneGrad(-0.04,-0.447,0.04,-0.357); c.fill(); c.strokeStyle=ed; c.lineWidth=1; c.stroke();
  c.beginPath();
  c.moveTo(X(-0.030),Y(-0.372));
  c.quadraticCurveTo(X(-0.026),Y(-0.336),X(0),Y(-0.330));
  c.quadraticCurveTo(X(0.026),Y(-0.336),X(0.030),Y(-0.372));
  c.closePath();
  c.fillStyle=boneGrad(-0.03,-0.372,0.03,-0.330); c.fill(); c.stroke();
  /* محجرا العين والأنف */
  [-1,1].forEach(function(s){
    c.beginPath(); c.ellipse(X(s*0.017),Y(-0.404),U(0.011),U(0.009),0,0,Math.PI*2);
    c.fillStyle=L?"#cfc6b0":"#2a2418"; c.fill();
    c.beginPath(); c.ellipse(X(s*0.024),Y(-0.386),U(0.008),U(0.005),s*0.3,0,Math.PI*2); c.fill();
  });
  c.beginPath();
  c.moveTo(X(0),Y(-0.392)); c.lineTo(X(-0.005),Y(-0.376)); c.lineTo(X(0.005),Y(-0.376)); c.closePath();
  c.fillStyle=L?"#cfc6b0":"#2a2418"; c.fill();
  c.strokeStyle=L?"rgba(120,102,74,.5)":"rgba(70,56,36,.6)"; c.lineWidth=0.8;
  c.beginPath(); c.moveTo(X(-0.026),Y(-0.348)); c.lineTo(X(0.026),Y(-0.348)); c.stroke();
  /* الذراعان */
  [-1,1].forEach(function(s){
    longBone(s*0.106,-0.258,s*0.116,-0.112,U(0.0115),U(0.010));
    longBone(s*0.114,-0.108,s*0.118,0.020,U(0.0088),U(0.0072));
    longBone(s*0.121,-0.108,s*0.124,0.020,U(0.0062),U(0.0055));
    /* رسغ وكف */
    c.beginPath(); c.ellipse(X(s*0.120),Y(0.034),U(0.011),U(0.010),0,0,Math.PI*2);
    c.fillStyle=boneGrad(s*0.11,0.024,s*0.13,0.044); c.fill(); c.strokeStyle=ed; c.lineWidth=0.7; c.stroke();
    for(var f=0;f<4;f++){
      c.beginPath();
      c.moveTo(X(s*(0.113+f*0.005)),Y(0.046));
      c.lineTo(X(s*(0.112+f*0.006)),Y(0.126-f*0.010));
      c.strokeStyle=ed; c.lineWidth=U(0.0042); c.stroke();
    }
    c.beginPath();
    c.moveTo(X(s*0.108),Y(0.044)); c.lineTo(X(s*0.100),Y(0.104));
    c.strokeStyle=ed; c.lineWidth=U(0.0042); c.stroke();
  });
  /* الساقان */
  [-1,1].forEach(function(s){
    longBone(s*0.040,0.052,s*0.046,0.296,U(0.0135),U(0.0115));
    c.beginPath(); c.ellipse(X(s*0.030),Y(0.048),U(0.010),U(0.010),0,0,Math.PI*2);
    c.fillStyle=boneGrad(s*0.02,0.038,s*0.04,0.058); c.fill(); c.strokeStyle=ed; c.lineWidth=0.8; c.stroke();
    /* الرضفة */
    c.beginPath(); c.ellipse(X(s*0.046),Y(0.312),U(0.011),U(0.013),0,0,Math.PI*2);
    c.fillStyle=boneGrad(s*0.036,0.30,s*0.056,0.325); c.fill(); c.stroke();
    longBone(s*0.044,0.330,s*0.028,0.566,U(0.0125),U(0.0085));
    longBone(s*0.056,0.336,s*0.044,0.560,U(0.0055),U(0.0045));
    /* القدم */
    c.beginPath(); c.ellipse(X(s*0.026),Y(0.578),U(0.011),U(0.010),0,0,Math.PI*2);
    c.fillStyle=boneGrad(s*0.016,0.568,s*0.036,0.588); c.fill(); c.stroke();
    c.beginPath();
    c.moveTo(X(s*0.022),Y(0.582));
    c.quadraticCurveTo(X(s*0.018),Y(0.604),X(s*0.004),Y(0.606));
    c.strokeStyle=ed; c.lineWidth=U(0.0075); c.stroke();
    c.beginPath();
    c.moveTo(X(s*0.030),Y(0.582));
    c.quadraticCurveTo(X(s*0.026),Y(0.598),X(s*0.012),Y(0.600));
    c.strokeStyle=boneGrad(s*0.03,0.582,s*0.01,0.60); c.lineWidth=U(0.005); c.stroke();
  });
}

/* ===== طبقة الأعضاء الداخلية ===== */
function drawOrgans(c,X,Y,U){
  var L=isLight();
  var ed="rgba(60,30,30,.55)";
  /* المخ */
  c.save();
  c.beginPath(); c.ellipse(X(0),Y(-0.404),U(0.032),U(0.034),0,0,Math.PI*2);
  c.fillStyle=lin(c,X(-0.03),Y(-0.44),X(0.03),Y(-0.37),[[0,L?"#f0b9c0":"#c9818f"],[1,L?"#d98a97":"#a4606f"]]);
  c.fill(); c.strokeStyle=ed; c.lineWidth=0.9; c.stroke();
  c.save(); c.clip();
  c.strokeStyle="rgba(90,40,50,.45)"; c.lineWidth=0.8;
  for(var g=0;g<7;g++){
    c.beginPath();
    c.moveTo(X(-0.030+g*0.004),Y(-0.432+g*0.010));
    c.quadraticCurveTo(X(-0.008+g*0.006),Y(-0.440+g*0.010),X(0.006+g*0.004),Y(-0.424+g*0.011));
    c.stroke();
  }
  c.beginPath(); c.moveTo(X(0),Y(-0.436)); c.lineTo(X(0),Y(-0.372));
  c.strokeStyle="rgba(90,40,50,.5)"; c.lineWidth=1.1; c.stroke();
  c.restore(); c.restore();
  /* القصبة الهوائية والشعب */
  c.beginPath();
  c.moveTo(X(0.004),Y(-0.330)); c.lineTo(X(0.004),Y(-0.258));
  c.strokeStyle=L?"#d8c8b8":"#a89a86"; c.lineWidth=U(0.009); c.stroke();
  [-1,1].forEach(function(s){
    c.beginPath();
    c.moveTo(X(0.004),Y(-0.258));
    c.quadraticCurveTo(X(s*0.018),Y(-0.248),X(s*0.030),Y(-0.226));
    c.lineWidth=U(0.006); c.stroke();
  });
  /* الرئتان */
  [-1,1].forEach(function(s){
    c.beginPath();
    c.moveTo(X(s*0.012),Y(-0.258));
    c.bezierCurveTo(X(s*0.060),Y(-0.268),X(s*0.078),Y(-0.230),X(s*0.072),Y(-0.196));
    c.bezierCurveTo(X(s*0.066),Y(-0.170),X(s*0.030),Y(-0.166),X(s*0.016),Y(-0.190));
    c.closePath();
    c.fillStyle=lin(c,X(s*0.012),Y(-0.26),X(s*0.076),Y(-0.17),[[0,L?"#f3b9b4":"#c47f7e"],[0.55,L?"#e79b98":"#ad6a6c"],[1,L?"#cf8484":"#8e5155"]]);
    c.fill(); c.strokeStyle=ed; c.lineWidth=0.9; c.stroke();
    c.save(); c.clip();
    c.strokeStyle="rgba(255,255,255,.18)"; c.lineWidth=0.7;
    for(var i=0;i<5;i++){
      c.beginPath();
      c.moveTo(X(s*0.020),Y(-0.252+i*0.006));
      c.quadraticCurveTo(X(s*0.050),Y(-0.230+i*0.010),X(s*0.066),Y(-0.196+i*0.006));
      c.stroke();
    }
    c.restore();
  });
  /* القلب */
  c.save();
  c.translate(X(0.014),Y(-0.196));
  c.rotate(-0.18);
  c.beginPath();
  c.moveTo(0,U(0.030));
  c.bezierCurveTo(-U(0.030),U(0.004),-U(0.024),-U(0.024),0,-U(0.008));
  c.bezierCurveTo(U(0.024),-U(0.024),U(0.030),U(0.004),0,U(0.030));
  c.closePath();
  c.fillStyle=lin(c,-U(0.02),-U(0.02),U(0.02),U(0.03),[[0,L?"#e0655f":"#a83b3b"],[0.6,L?"#c8433f":"#8d2626"],[1,L?"#a72f2f":"#6d1a1a"]]);
  c.fill(); c.strokeStyle="rgba(60,10,10,.6)"; c.lineWidth=0.9; c.stroke();
  /* الأوعية */
  c.beginPath(); c.moveTo(-U(0.004),-U(0.010)); c.quadraticCurveTo(-U(0.010),-U(0.034),U(0.002),-U(0.040));
  c.strokeStyle=L?"#c07070":"#7d4a4a"; c.lineWidth=U(0.007); c.stroke();
  c.beginPath(); c.moveTo(U(0.010),-U(0.008)); c.quadraticCurveTo(U(0.016),-U(0.030),U(0.008),-U(0.038));
  c.stroke();
  c.restore();
  /* الكبد */
  c.beginPath();
  c.moveTo(X(-0.010),Y(-0.170));
  c.bezierCurveTo(X(-0.062),Y(-0.176),X(-0.082),Y(-0.156),X(-0.074),Y(-0.126));
  c.bezierCurveTo(X(-0.066),Y(-0.100),X(-0.026),Y(-0.104),X(-0.010),Y(-0.118));
  c.closePath();
  c.fillStyle=lin(c,X(-0.08),Y(-0.176),X(-0.01),Y(-0.104),[[0,L?"#b96a5c":"#8a4038"],[0.55,L?"#a0544a":"#74302c"],[1,L?"#8a4239":"#5e2321"]]);
  c.fill(); c.strokeStyle=ed; c.lineWidth=0.9; c.stroke();
  /* المعدة */
  c.beginPath();
  c.moveTo(X(0.014),Y(-0.168));
  c.bezierCurveTo(X(0.048),Y(-0.172),X(0.062),Y(-0.146),X(0.052),Y(-0.116));
  c.bezierCurveTo(X(0.044),Y(-0.092),X(0.022),Y(-0.098),X(0.014),Y(-0.112));
  c.closePath();
  c.fillStyle=lin(c,X(0.014),Y(-0.168),X(0.060),Y(-0.100),[[0,L?"#e6a898":"#bd7a6a"],[1,L?"#c98676":"#96605a"]]);
  c.fill(); c.strokeStyle=ed; c.lineWidth=0.9; c.stroke();
  /* الكليتان */
  [-1,1].forEach(function(s){
    c.beginPath();
    c.moveTo(X(s*0.048),Y(-0.126));
    c.bezierCurveTo(X(s*0.068),Y(-0.130),X(s*0.070),Y(-0.096),X(s*0.050),Y(-0.092));
    c.bezierCurveTo(X(s*0.040),Y(-0.090),X(s*0.038),Y(-0.122),X(s*0.048),Y(-0.126));
    c.closePath();
    c.fillStyle=lin(c,X(s*0.040),Y(-0.130),X(s*0.070),Y(-0.090),[[0,L?"#b9736a":"#8e4a44"],[1,L?"#96544c":"#6c322f"]]);
    c.fill(); c.strokeStyle=ed; c.lineWidth=0.8; c.stroke();
  });
  /* الأمعاء */
  c.save();
  c.beginPath();
  c.ellipse(X(0.002),Y(-0.040),U(0.048),U(0.048),0,0,Math.PI*2);
  c.fillStyle=L?"rgba(240,205,190,.55)":"rgba(150,100,80,.35)"; c.fill();
  c.restore();
  c.strokeStyle=L?"#c98a72":"#9a6152"; c.lineWidth=U(0.0085);
  c.beginPath();
  c.moveTo(X(-0.030),Y(-0.076));
  for(var k=0;k<5;k++){
    var yy=-0.070+k*0.014;
    c.quadraticCurveTo(X(-0.040),Y(yy+0.004),X(-0.014),Y(yy+0.002));
    c.quadraticCurveTo(X(0.012),Y(yy+0.006),X(0.030),Y(yy+0.002));
  }
  c.stroke();
  c.strokeStyle=L?"rgba(90,50,40,.35)":"rgba(40,20,16,.4)"; c.lineWidth=0.7;
  c.beginPath();
  c.moveTo(X(-0.030),Y(-0.076));
  for(var k2=0;k2<5;k2++){
    var y2=-0.070+k2*0.014;
    c.quadraticCurveTo(X(-0.040),Y(y2+0.004),X(-0.014),Y(y2+0.002));
    c.quadraticCurveTo(X(0.012),Y(y2+0.006),X(0.030),Y(y2+0.002));
  }
  c.stroke();
}

function syncLayerUI(){
  ["skin","muscle","skeleton","organ","vessels","nerves"].forEach(function(k){
    var chk=document.getElementById("ly-"+k), rng=document.getElementById("op-"+k), row=document.getElementById("row-"+k);
    if(chk) chk.checked=state[k].on;
    if(rng) rng.value=String(Math.round(state[k].op*100));
    if(row) row.classList.toggle("off",!state[k].on);
  });
}
function bindLayer(k){
  var chk=document.getElementById("ly-"+k), rng=document.getElementById("op-"+k);
  if(chk) chk.addEventListener("change",function(){
    state[k].on=chk.checked;
    var row=document.getElementById("row-"+k); if(row) row.classList.toggle("off",!chk.checked);
    drawBody();
  });
  if(rng) rng.addEventListener("input",function(){
    state[k].op=Number(rng.value)/100;
    if(state[k].op>0.02 && !state[k].on){ state[k].on=true; var c2=document.getElementById("ly-"+k); if(c2) c2.checked=true;
      var row2=document.getElementById("row-"+k); if(row2) row2.classList.remove("off"); }
    drawBody();
  });
}
["skin","muscle","skeleton","organ","vessels","nerves"].forEach(bindLayer);

var resetBtn=document.getElementById("bodyReset");
if(resetBtn) resetBtn.addEventListener("click",function(){
  ["skin","muscle","skeleton","organ","vessels","nerves"].forEach(function(k){ state[k].on=(k!=="vessels"&&k!=="nerves"&&k!=="skin"); state[k].op=(k==="skin"?0:1); });
  selected=null; syncLayerUI(); clearPart(); drawBody();
});
$$("[data-preset]").forEach(function(b){
  b.addEventListener("click",function(){
    var p=b.getAttribute("data-preset");
    if(p==="skin"){ state.skin={on:true,op:1}; state.muscle={on:false,op:1}; state.skeleton={on:false,op:1}; state.organ={on:false,op:1}; }
    if(p==="muscle"){ state.skin={on:false,op:1}; state.muscle={on:true,op:1}; state.skeleton={on:false,op:1}; state.organ={on:false,op:1}; }
    if(p==="skeleton"){ state.skin={on:false,op:1}; state.muscle={on:false,op:1}; state.skeleton={on:true,op:1}; state.organ={on:false,op:1}; }
    if(p==="organs"){ state.skin={on:false,op:1}; state.muscle={on:false,op:1}; state.skeleton={on:true,op:.35}; state.organ={on:true,op:1}; }
    if(p==="vessels"){ state.skin={on:false,op:1}; state.muscle={on:false,op:.25}; state.skeleton={on:true,op:.45}; state.organ={on:false,op:1}; state.vessels={on:true,op:1}; }
    if(p==="nerves"){ state.skin={on:false,op:1}; state.muscle={on:false,op:.2}; state.skeleton={on:true,op:.4}; state.organ={on:false,op:1}; state.nerves={on:true,op:1}; }
    syncLayerUI(); drawBody();
  });
});

function clearPart(){
  var n=document.getElementById("partName"), f2=document.getElementById("partFn"),
      l=document.getElementById("partLayer"), s2=document.getElementById("partShort");
  if(n) n.textContent="اضغط على جزء";
  if(f2) f2.textContent="كل جزء في الجسم ليه وظيفة محددة، اضغط عليه في الرسم أو من القائمة.";
  if(l) l.textContent="—";
  if(s2) s2.textContent="—";
}
function selectPart(id){
  selected=id;
  var p=null;
  PARTS.forEach(function(q){ if(q.id===id) p=q; });
  if(!p) return;
  var n=document.getElementById("partName"), f2=document.getElementById("partFn"),
      l=document.getElementById("partLayer"), s2=document.getElementById("partShort");
  if(n) n.textContent=p.n;
  if(f2) f2.textContent=p.f;
  if(l) l.textContent=LAYER_AR[p.layer]||"—";
  if(s2) s2.textContent=p.n;
  $$("#partPills .pill").forEach(function(q){ q.classList.toggle("on",q.getAttribute("data-part")===id); });
  if(!state[p.layer].on){ state[p.layer].on=true; var c3=document.getElementById("ly-"+p.layer); if(c3) c3.checked=true;
    var row3=document.getElementById("row-"+p.layer); if(row3) row3.classList.remove("off"); }
  if(state[p.layer].op<0.4){ state[p.layer].op=1; syncLayerUI(); }
  drawBody();
}
(function buildPills(){
  var box=document.getElementById("partPills");
  if(!box) return;
  var groups=[["skeleton","الهيكل"],["muscle","العضلات"],["organ","الأعضاء"]];
  groups.forEach(function(g){
    var head=document.createElement("div");
    head.style.cssText="width:100%;font-size:11px;color:#d7b66f;margin:6px 0 2px;font-weight:bold";
    head.textContent=g[1];
    box.appendChild(head);
    PARTS.filter(function(p){return p.layer===g[0];}).forEach(function(p){
      var b=document.createElement("button");
      b.type="button"; b.className="pill"; b.setAttribute("data-part",p.id); b.textContent=p.n;
      b.addEventListener("click",function(){ selectPart(p.id); });
      box.appendChild(b);
    });
  });
})();
if(bc){
  bc.addEventListener("click",function(e){
    var r=bc.getBoundingClientRect();
    var x=e.clientX-r.left, y=e.clientY-r.top;
    var H=Math.min(r.height*0.92/1.10,700), cx=r.width/2;
    var best=null, bd=1e9;
    PARTS.forEach(function(p){
      if(!state[p.layer].on) return;
      var px=cx+p.x*H, py=r.height/2+(p.y-0.074)*H;
      var d=Math.hypot(px-x,py-y);
      if(d<bd){ bd=d; best=p; }
    });
    if(best && bd < Math.max(H*best.r*1.4, 26)) selectPart(best.id);
  });
}

MODS.body={
  show:function(){
    syncLayerUI();
    requestAnimationFrame(function(){ drawBody(); });
    setTimeout(drawBody,90);
    setTimeout(drawBody,320);
  },
  resize:drawBody
};
(function bindBodyRedraw(){
  if(!bc) return;
  window.addEventListener("load",function(){ setTimeout(drawBody,80); setTimeout(drawBody,300); });
  window.addEventListener("pageshow",function(){ setTimeout(drawBody,80); });
  document.addEventListener("visibilitychange",function(){ if(!document.hidden) drawBody(); });
  if(window.ResizeObserver){
    var lastW=0,lastH=0;
    var ro=new ResizeObserver(function(){
      var w=bc.clientWidth, h=bc.clientHeight;
      if(w>40 && h>40 && (w!==lastW || h!==lastH)){ lastW=w; lastH=h; drawBody(); }
    });
    ro.observe(bc);
  }
})();

})();


/* المجسم بيتحمّل بس لما الطالب يفتح جسم الإنسان */
(function(){
  function load(cb){
    if(window.__avReady){ try{cb();}catch(e){} return; }
    (window.__avQ=window.__avQ||[]).push(cb);
    if(window.__avLoading) return;
    window.__avLoading=true;
    var s=document.createElement("script");
    s.src="anatomy-viewer.js?v=1";
    function done(){
      window.__avReady=true;
      var q=window.__avQ||[]; window.__avQ=[];
      q.forEach(function(f){ try{ f(); }catch(e){ if(window.console) console.error("[av] boot failed",e); } });
    }
    s.onload=done; s.onerror=done;
    document.head.appendChild(s);
  }
  function open(){
    var ov=document.getElementById("b3dLoad");
    if(ov) ov.style.display="flex";
    load(function(){ if(window.__avShow) window.__avShow(); });
  }
  if(window.MODS&&MODS.body){
    var prev=MODS.body.show;
    MODS.body.show=function(){ if(prev) prev.apply(this,arguments); open(); };
  }
  if((location.hash||"").replace("#","")==="body"){ setTimeout(open,0); }
})();


/* meshoptimizer meshopt_decoder - MIT License (c) Arseny Kapoulkine */
// This file is part of meshoptimizer library and is distributed under the terms of MIT License.
// Copyright (C) 2016-2022, by Arseny Kapoulkine (arseny.kapoulkine@gmail.com)
var MeshoptDecoder = (function() {
	"use strict";

	// Built with clang version 14.0.4
	// Built from meshoptimizer 0.18
	var wasm_base = "b9H79Tebbbe8Fv9Gbb9Gvuuuuueu9Giuuub9Geueu9Giuuueuikqbeeedddillviebeoweuec:q;iekr;leDo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8A9TW79O9V9Wt9F9KW9J9V9KW9wWVtW949c919M9MWVbeY9TW79O9V9Wt9F9KW9J9V9KW69U9KW949c919M9MWVbdE9TW79O9V9Wt9F9KW9J9V9KW69U9KW949tWG91W9U9JWbiL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9p9JtblK9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9r919HtbvL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVT949Wbol79IV9Rbrq:P8Yqdbk;3sezu8Jjjjjbcj;eb9Rgv8Kjjjjbc9:hodnadcefal0mbcuhoaiRbbc:Ge9hmbavaialfgrad9Radz1jjjbhwcj;abad9UhoaicefhldnadTmbaoc;WFbGgocjdaocjd6EhDcbhqinaqae9pmeaDaeaq9RaqaDfae6Egkcsfgocl4cifcd4hxdndndndnaoc9WGgmTmbcbhPcehsawcjdfhzalhHinaraH9Rax6midnaraHaxfgl9RcK6mbczhoinawcj;cbfaogifgoc9WfhOdndndndndnaHaic9WfgAco4fRbbaAci4coG4ciGPlbedibkaO9cb83ibaOcwf9cb83ibxikaOalRblalRbbgAco4gCaCciSgCE86bbaocGfalclfaCfgORbbaAcl4ciGgCaCciSgCE86bbaocVfaOaCfgORbbaAcd4ciGgCaCciSgCE86bbaoc7faOaCfgORbbaAciGgAaAciSgAE86bbaoctfaOaAfgARbbalRbegOco4gCaCciSgCE86bbaoc91faAaCfgARbbaOcl4ciGgCaCciSgCE86bbaoc4faAaCfgARbbaOcd4ciGgCaCciSgCE86bbaoc93faAaCfgARbbaOciGgOaOciSgOE86bbaoc94faAaOfgARbbalRbdgOco4gCaCciSgCE86bbaoc95faAaCfgARbbaOcl4ciGgCaCciSgCE86bbaoc96faAaCfgARbbaOcd4ciGgCaCciSgCE86bbaoc97faAaCfgARbbaOciGgOaOciSgOE86bbaoc98faAaOfgORbbalRbiglco4gAaAciSgAE86bbaoc99faOaAfgORbbalcl4ciGgAaAciSgAE86bbaoc9:faOaAfgORbbalcd4ciGgAaAciSgAE86bbaocufaOaAfgoRbbalciGglalciSglE86bbaoalfhlxdkaOalRbwalRbbgAcl4gCaCcsSgCE86bbaocGfalcwfaCfgORbbaAcsGgAaAcsSgAE86bbaocVfaOaAfgORbbalRbegAcl4gCaCcsSgCE86bbaoc7faOaCfgORbbaAcsGgAaAcsSgAE86bbaoctfaOaAfgORbbalRbdgAcl4gCaCcsSgCE86bbaoc91faOaCfgORbbaAcsGgAaAcsSgAE86bbaoc4faOaAfgORbbalRbigAcl4gCaCcsSgCE86bbaoc93faOaCfgORbbaAcsGgAaAcsSgAE86bbaoc94faOaAfgORbbalRblgAcl4gCaCcsSgCE86bbaoc95faOaCfgORbbaAcsGgAaAcsSgAE86bbaoc96faOaAfgORbbalRbvgAcl4gCaCcsSgCE86bbaoc97faOaCfgORbbaAcsGgAaAcsSgAE86bbaoc98faOaAfgORbbalRbogAcl4gCaCcsSgCE86bbaoc99faOaCfgORbbaAcsGgAaAcsSgAE86bbaoc9:faOaAfgORbbalRbrglcl4gAaAcsSgAE86bbaocufaOaAfgoRbbalcsGglalcsSglE86bbaoalfhlxekaOal8Pbb83bbaOcwfalcwf8Pbb83bbalczfhlkdnaiam9pmbaiczfhoaral9RcL0mekkaiam6mialTmidnakTmbawaPfRbbhOcbhoazhiinaiawcj;cbfaofRbbgAce4cbaAceG9R7aOfgO86bbaiadfhiaocefgoak9hmbkkazcefhzaPcefgPad6hsalhHaPad9hmexvkkcbhlasceGmdxikalaxad2fhCdnakTmbcbhHcehsawcjdfhminaral9Rax6mialTmdalaxfhlawaHfRbbhOcbhoamhiinaiawcj;cbfaofRbbgAce4cbaAceG9R7aOfgO86bbaiadfhiaocefgoak9hmbkamcefhmaHcefgHad6hsaHad9hmbkaChlxikcbhocehsinaral9Rax6mdalTmealaxfhlaocefgoad6hsadao9hmbkaChlxdkcbhlasceGTmekc9:hoxikabaqad2fawcjdfakad2z1jjjb8Aawawcjdfakcufad2fadz1jjjb8Aakaqfhqalmbkc9:hoxekcbc99aral9Radcaadca0ESEhokavcj;ebf8Kjjjjbaok;yzeHu8Jjjjjbc;ae9Rgv8Kjjjjbc9:hodnaeci9UgrcHfal0mbcuhoaiRbbgwc;WeGc;Ge9hmbawcsGgDce0mbavc;abfcFecjez:jjjjb8AavcUf9cu83ibavc8Wf9cu83ibavcyf9cu83ibavcaf9cu83ibavcKf9cu83ibavczf9cu83ibav9cu83iwav9cu83ibaialfc9WfhqaicefgwarfhodnaeTmbcmcsaDceSEhkcbhxcbhmcbhDcbhicbhlindnaoaq9nmbc9:hoxikdndnawRbbgrc;Ve0mbavc;abfalarcl4cu7fcsGcitfgPydlhsaPydbhzdnarcsGgPak9pmbavaiarcu7fcsGcdtfydbaxaPEhraPThPdndnadcd9hmbabaDcetfgHaz87ebaHcdfas87ebaHclfar87ebxekabaDcdtfgHazBdbaHclfasBdbaHcwfarBdbkaxaPfhxavc;abfalcitfgHarBdbaHasBdlavaicdtfarBdbavc;abfalcefcsGglcitfgHazBdbaHarBdlaiaPfhialcefhlxdkdndnaPcsSmbamaPfaPc987fcefhmxekaocefhrao8SbbgPcFeGhHdndnaPcu9mmbarhoxekaocvfhoaHcFbGhHcrhPdninar8SbbgOcFbGaPtaHVhHaOcu9kmearcefhraPcrfgPc8J9hmbxdkkarcefhokaHce4cbaHceG9R7amfhmkdndnadcd9hmbabaDcetfgraz87ebarcdfas87ebarclfam87ebxekabaDcdtfgrazBdbarclfasBdbarcwfamBdbkavc;abfalcitfgramBdbarasBdlavaicdtfamBdbavc;abfalcefcsGglcitfgrazBdbaramBdlaicefhialcefhlxekdnarcpe0mbaxcefgOavaiaqarcsGfRbbgPcl49RcsGcdtfydbaPcz6gHEhravaiaP9RcsGcdtfydbaOaHfgsaPcsGgOEhPaOThOdndnadcd9hmbabaDcetfgzax87ebazcdfar87ebazclfaP87ebxekabaDcdtfgzaxBdbazclfarBdbazcwfaPBdbkavaicdtfaxBdbavc;abfalcitfgzarBdbazaxBdlavaicefgicsGcdtfarBdbavc;abfalcefcsGcitfgzaPBdbazarBdlavaiaHfcsGgicdtfaPBdbavc;abfalcdfcsGglcitfgraxBdbaraPBdlalcefhlaiaOfhiasaOfhxxekaxcbaoRbbgzEgAarc;:eSgrfhsazcsGhCazcl4hXdndnazcs0mbascefhOxekashOavaiaX9RcsGcdtfydbhskdndnaCmbaOcefhxxekaOhxavaiaz9RcsGcdtfydbhOkdndnarTmbaocefhrxekaocdfhrao8SbegHcFeGhPdnaHcu9kmbaocofhAaPcFbGhPcrhodninar8SbbgHcFbGaotaPVhPaHcu9kmearcefhraocrfgoc8J9hmbkaAhrxekarcefhrkaPce4cbaPceG9R7amfgmhAkdndnaXcsSmbarhPxekarcefhPar8SbbgocFeGhHdnaocu9kmbarcvfhsaHcFbGhHcrhodninaP8SbbgrcFbGaotaHVhHarcu9kmeaPcefhPaocrfgoc8J9hmbkashPxekaPcefhPkaHce4cbaHceG9R7amfgmhskdndnaCcsSmbaPhoxekaPcefhoaP8SbbgrcFeGhHdnarcu9kmbaPcvfhOaHcFbGhHcrhrdninao8SbbgPcFbGartaHVhHaPcu9kmeaocefhoarcrfgrc8J9hmbkaOhoxekaocefhokaHce4cbaHceG9R7amfgmhOkdndnadcd9hmbabaDcetfgraA87ebarcdfas87ebarclfaO87ebxekabaDcdtfgraABdbarclfasBdbarcwfaOBdbkavc;abfalcitfgrasBdbaraABdlavaicdtfaABdbavc;abfalcefcsGcitfgraOBdbarasBdlavaicefgicsGcdtfasBdbavc;abfalcdfcsGcitfgraABdbaraOBdlavaiazcz6aXcsSVfgicsGcdtfaOBdbaiaCTaCcsSVfhialcifhlkawcefhwalcsGhlaicsGhiaDcifgDae6mbkkcbc99aoaqSEhokavc;aef8Kjjjjbaok:llevu8Jjjjjbcz9Rhvc9:hodnaecvfal0mbcuhoaiRbbc;:eGc;qe9hmbav9cb83iwaicefhraialfc98fhwdnaeTmbdnadcdSmbcbhDindnaraw6mbc9:skarcefhoar8SbbglcFeGhidndnalcu9mmbaohrxekarcvfhraicFbGhicrhldninao8SbbgdcFbGaltaiVhiadcu9kmeaocefhoalcrfglc8J9hmbxdkkaocefhrkabaDcdtfaicd4cbaice4ceG9R7avcwfaiceGcdtVgoydbfglBdbaoalBdbaDcefgDae9hmbxdkkcbhDindnaraw6mbc9:skarcefhoar8SbbglcFeGhidndnalcu9mmbaohrxekarcvfhraicFbGhicrhldninao8SbbgdcFbGaltaiVhiadcu9kmeaocefhoalcrfglc8J9hmbxdkkaocefhrkabaDcetfaicd4cbaice4ceG9R7avcwfaiceGcdtVgoydbfgl87ebaoalBdbaDcefgDae9hmbkkcbc99arawSEhokaok:Lvoeue99dud99eud99dndnadcl9hmbaeTmeindndnabcdfgd8Sbb:Yab8Sbbgi:Ygl:l:tabcefgv8Sbbgo:Ygr:l:tgwJbb;:9cawawNJbbbbawawJbbbb9GgDEgq:mgkaqaicb9iEalMgwawNakaqaocb9iEarMgqaqNMM:r:vglNJbbbZJbbb:;aDEMgr:lJbbb9p9DTmbar:Ohixekcjjjj94hikadai86bbdndnaqalNJbbbZJbbb:;aqJbbbb9GEMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkavad86bbdndnawalNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohdxekcjjjj94hdkabad86bbabclfhbaecufgembxdkkaeTmbindndnabclfgd8Ueb:Yab8Uebgi:Ygl:l:tabcdfgv8Uebgo:Ygr:l:tgwJb;:FSawawNJbbbbawawJbbbb9GgDEgq:mgkaqaicb9iEalMgwawNakaqaocb9iEarMgqaqNMM:r:vglNJbbbZJbbb:;aDEMgr:lJbbb9p9DTmbar:Ohixekcjjjj94hikadai87ebdndnaqalNJbbbZJbbb:;aqJbbbb9GEMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkavad87ebdndnawalNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohdxekcjjjj94hdkabad87ebabcwfhbaecufgembkkk;siliui99iue99dnaeTmbcbhiabhlindndnJ;Zl81Zalcof8UebgvciV:Y:vgoal8Ueb:YNgrJb;:FSNJbbbZJbbb:;arJbbbb9GEMgw:lJbbb9p9DTmbaw:OhDxekcjjjj94hDkalclf8Uebhqalcdf8UebhkabavcefciGaiVcetfaD87ebdndnaoak:YNgwJb;:FSNJbbbZJbbb:;awJbbbb9GEMgx:lJbbb9p9DTmbax:Ohkxekcjjjj94hkkabavcdfciGaiVcetfak87ebdndnaoaq:YNgoJb;:FSNJbbbZJbbb:;aoJbbbb9GEMgx:lJbbb9p9DTmbax:Ohqxekcjjjj94hqkabavcufciGaiVcetfaq87ebdndnJbbjZararN:tawawN:taoaoN:tgrJbbbbarJbbbb9GE:rJb;:FSNJbbbZMgr:lJbbb9p9DTmbar:Ohqxekcjjjj94hqkabavciGaiVcetfaq87ebalcwfhlaiclfhiaecufgembkkk9mbdnadcd4ae2geTmbinababydbgdcwtcw91:Yadce91cjjj;8ifcjjj98G::NUdbabclfhbaecufgembkkk9teiucbcbydj1jjbgeabcifc98GfgbBdj1jjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik;LeeeudndnaeabVciGTmbabhixekdndnadcz9pmbabhixekabhiinaiaeydbBdbaiclfaeclfydbBdbaicwfaecwfydbBdbaicxfaecxfydbBdbaiczfhiaeczfheadc9Wfgdcs0mbkkadcl6mbinaiaeydbBdbaeclfheaiclfhiadc98fgdci0mbkkdnadTmbinaiaeRbb86bbaicefhiaecefheadcufgdmbkkabk;aeedudndnabciGTmbabhixekaecFeGc:b:c:ew2hldndnadcz9pmbabhixekabhiinaialBdbaicxfalBdbaicwfalBdbaiclfalBdbaiczfhiadc9Wfgdcs0mbkkadcl6mbinaialBdbaiclfhiadc98fgdci0mbkkdnadTmbinaiae86bbaicefhiadcufgdmbkkabkkkebcjwklz9Kbb";
	var wasm_simd = "b9H79TebbbeKl9Gbb9Gvuuuuueu9Giuuub9Geueuikqbbebeedddilve9Weeeviebeoweuec:q;Aekr;leDo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8A9TW79O9V9Wt9F9KW9J9V9KW9wWVtW949c919M9MWVbdY9TW79O9V9Wt9F9KW9J9V9KW69U9KW949c919M9MWVblE9TW79O9V9Wt9F9KW9J9V9KW69U9KW949tWG91W9U9JWbvL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9p9JtboK9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9r919HtbrL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVT949Wbwl79IV9RbDq;t9tqlbzik9:evu8Jjjjjbcz9Rhbcbheincbhdcbhiinabcwfadfaicjuaead4ceGglE86bbaialfhiadcefgdcw9hmbkaec:q:yjjbfai86bbaecitc:q1jjbfab8Piw83ibaecefgecjd9hmbkk;h8JlHud97euo978Jjjjjbcj;kb9Rgv8Kjjjjbc9:hodnadcefal0mbcuhoaiRbbc:Ge9hmbavaialfgrad9Rad;8qbbcj;abad9UhoaicefhldnadTmbaoc;WFbGgocjdaocjd6EhwcbhDinaDae9pmeawaeaD9RaDawfae6Egqcsfgoc9WGgkci2hxakcethmaocl4cifcd4hPabaDad2fhscbhzdnincehHalhOcbhAdninaraO9RaP6miavcj;cbfaAak2fhCaOaPfhlcbhidnakc;ab6mbaral9Rc;Gb6mbcbhoinaCaofhidndndndndnaOaoco4fRbbgXciGPlbedibkaipxbbbbbbbbbbbbbbbbpklbxikaialpbblalpbbbgQclp:meaQpmbzeHdOiAlCvXoQrLgQcdp:meaQpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9ogLpxiiiiiiiiiiiiiiiip8JgQp5b9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibaKc:q:yjjbfpbbbgYaYpmbbbbbbbbbbbbbbbbaQp5e9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPaLaQp9spklbalclfaYpQbfaKc:q:yjjbfRbbfhlxdkaialpbbwalpbbbgQclp:meaQpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9ogLpxssssssssssssssssp8JgQp5b9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibaKc:q:yjjbfpbbbgYaYpmbbbbbbbbbbbbbbbbaQp5e9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPaLaQp9spklbalcwfaYpQbfaKc:q:yjjbfRbbfhlxekaialpbbbpklbalczfhlkdndndndndnaXcd4ciGPlbedibkaipxbbbbbbbbbbbbbbbbpklzxikaialpbblalpbbbgQclp:meaQpmbzeHdOiAlCvXoQrLgQcdp:meaQpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9ogLpxiiiiiiiiiiiiiiiip8JgQp5b9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibaKc:q:yjjbfpbbbgYaYpmbbbbbbbbbbbbbbbbaQp5e9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPaLaQp9spklzalclfaYpQbfaKc:q:yjjbfRbbfhlxdkaialpbbwalpbbbgQclp:meaQpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9ogLpxssssssssssssssssp8JgQp5b9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibaKc:q:yjjbfpbbbgYaYpmbbbbbbbbbbbbbbbbaQp5e9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPaLaQp9spklzalcwfaYpQbfaKc:q:yjjbfRbbfhlxekaialpbbbpklzalczfhlkdndndndndnaXcl4ciGPlbedibkaipxbbbbbbbbbbbbbbbbpklaxikaialpbblalpbbbgQclp:meaQpmbzeHdOiAlCvXoQrLgQcdp:meaQpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9ogLpxiiiiiiiiiiiiiiiip8JgQp5b9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibaKc:q:yjjbfpbbbgYaYpmbbbbbbbbbbbbbbbbaQp5e9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPaLaQp9spklaalclfaYpQbfaKc:q:yjjbfRbbfhlxdkaialpbbwalpbbbgQclp:meaQpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9ogLpxssssssssssssssssp8JgQp5b9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibaKc:q:yjjbfpbbbgYaYpmbbbbbbbbbbbbbbbbaQp5e9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPaLaQp9spklaalcwfaYpQbfaKc:q:yjjbfRbbfhlxekaialpbbbpklaalczfhlkdndndndndnaXco4Plbedibkaipxbbbbbbbbbbbbbbbbpkl8WxikaialpbblalpbbbgQclp:meaQpmbzeHdOiAlCvXoQrLgQcdp:meaQpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9ogLpxiiiiiiiiiiiiiiiip8JgQp5b9cjF;8;4;W;G;ab9:9cU1:NgXcitc:q1jjbfpbibaXc:q:yjjbfpbbbgYaYpmbbbbbbbbbbbbbbbbaQp5e9cjF;8;4;W;G;ab9:9cU1:NgXcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPaLaQp9spkl8WalclfaYpQbfaXc:q:yjjbfRbbfhlxdkaialpbbwalpbbbgQclp:meaQpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9ogLpxssssssssssssssssp8JgQp5b9cjF;8;4;W;G;ab9:9cU1:NgXcitc:q1jjbfpbibaXc:q:yjjbfpbbbgYaYpmbbbbbbbbbbbbbbbbaQp5e9cjF;8;4;W;G;ab9:9cU1:NgXcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPaLaQp9spkl8WalcwfaYpQbfaXc:q:yjjbfRbbfhlxekaialpbbbpkl8Walczfhlkaoc;abfhiaocjefak0meaihoaral9Rc;Fb0mbkkdndnaiak9pmbaici4hoinaral9RcK6mdaCaifhXdndndndndnaOaico4fRbbaocoG4ciGPlbedibkaXpxbbbbbbbbbbbbbbbbpklbxikaXalpbblalpbbbgQclp:meaQpmbzeHdOiAlCvXoQrLgQcdp:meaQpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9ogLpxiiiiiiiiiiiiiiiip8JgQp5b9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibaKc:q:yjjbfpbbbgYaYpmbbbbbbbbbbbbbbbbaQp5e9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPaLaQp9spklbalclfaYpQbfaKc:q:yjjbfRbbfhlxdkaXalpbbwalpbbbgQclp:meaQpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9ogLpxssssssssssssssssp8JgQp5b9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibaKc:q:yjjbfpbbbgYaYpmbbbbbbbbbbbbbbbbaQp5e9cjF;8;4;W;G;ab9:9cU1:NgKcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPaLaQp9spklbalcwfaYpQbfaKc:q:yjjbfRbbfhlxekaXalpbbbpklbalczfhlkaocdfhoaiczfgiak6mbkkalTmbaAci6hHalhOaAcefgohAaoclSmdxekkcbhlaHceGmdkdnakTmbavcjdfazfhiavazfpbdbhYcbhXinaiavcj;cbfaXfgopblbgLcep9TaLpxeeeeeeeeeeeeeeeegQp9op9Hp9rgLaoakfpblbg8Acep9Ta8AaQp9op9Hp9rg8ApmbzeHdOiAlCvXoQrLgEaoamfpblbg3cep9Ta3aQp9op9Hp9rg3aoaxfpblbg5cep9Ta5aQp9op9Hp9rg5pmbzeHdOiAlCvXoQrLg8EpmbezHdiOAlvCXorQLgQaQpmbedibedibedibediaYp9UgYp9AdbbaiadfgoaYaQaQpmlvorlvorlvorlvorp9UgYp9AdbbaoadfgoaYaQaQpmwDqkwDqkwDqkwDqkp9UgYp9AdbbaoadfgoaYaQaQpmxmPsxmPsxmPsxmPsp9UgYp9AdbbaoadfgoaYaEa8EpmwDKYqk8AExm35Ps8E8FgQaQpmbedibedibedibedip9UgYp9AdbbaoadfgoaYaQaQpmlvorlvorlvorlvorp9UgYp9AdbbaoadfgoaYaQaQpmwDqkwDqkwDqkwDqkp9UgYp9AdbbaoadfgoaYaQaQpmxmPsxmPsxmPsxmPsp9UgYp9AdbbaoadfgoaYaLa8ApmwKDYq8AkEx3m5P8Es8FgLa3a5pmwKDYq8AkEx3m5P8Es8Fg8ApmbezHdiOAlvCXorQLgQaQpmbedibedibedibedip9UgYp9AdbbaoadfgoaYaQaQpmlvorlvorlvorlvorp9UgYp9AdbbaoadfgoaYaQaQpmwDqkwDqkwDqkwDqkp9UgYp9AdbbaoadfgoaYaQaQpmxmPsxmPsxmPsxmPsp9UgYp9AdbbaoadfgoaYaLa8ApmwDKYqk8AExm35Ps8E8FgQaQpmbedibedibedibedip9UgYp9AdbbaoadfgoaYaQaQpmlvorlvorlvorlvorp9UgYp9AdbbaoadfgoaYaQaQpmwDqkwDqkwDqkwDqkp9UgYp9AdbbaoadfgoaYaQaQpmxmPsxmPsxmPsxmPsp9UgYp9AdbbaoadfhiaXczfgXak6mbkkazclfgzad6mbkasavcjdfaqad2;8qbbavavcjdfaqcufad2fad;8qbbaqaDfhDc9:hoalmexikkc9:hoxekcbc99aral9Radcaadca0ESEhokavcj;kbf8Kjjjjbaokwbz:bjjjbk;uzeHu8Jjjjjbc;ae9Rgv8Kjjjjbc9:hodnaeci9UgrcHfal0mbcuhoaiRbbgwc;WeGc;Ge9hmbawcsGgDce0mbavc;abfcFecje;8kbavcUf9cu83ibavc8Wf9cu83ibavcyf9cu83ibavcaf9cu83ibavcKf9cu83ibavczf9cu83ibav9cu83iwav9cu83ibaialfc9WfhqaicefgwarfhodnaeTmbcmcsaDceSEhkcbhxcbhmcbhDcbhicbhlindnaoaq9nmbc9:hoxikdndnawRbbgrc;Ve0mbavc;abfalarcl4cu7fcsGcitfgPydlhsaPydbhzdnarcsGgPak9pmbavaiarcu7fcsGcdtfydbaxaPEhraPThPdndnadcd9hmbabaDcetfgHaz87ebaHcdfas87ebaHclfar87ebxekabaDcdtfgHazBdbaHclfasBdbaHcwfarBdbkaxaPfhxavc;abfalcitfgHarBdbaHasBdlavaicdtfarBdbavc;abfalcefcsGglcitfgHazBdbaHarBdlaiaPfhialcefhlxdkdndnaPcsSmbamaPfaPc987fcefhmxekaocefhrao8SbbgPcFeGhHdndnaPcu9mmbarhoxekaocvfhoaHcFbGhHcrhPdninar8SbbgOcFbGaPtaHVhHaOcu9kmearcefhraPcrfgPc8J9hmbxdkkarcefhokaHce4cbaHceG9R7amfhmkdndnadcd9hmbabaDcetfgraz87ebarcdfas87ebarclfam87ebxekabaDcdtfgrazBdbarclfasBdbarcwfamBdbkavc;abfalcitfgramBdbarasBdlavaicdtfamBdbavc;abfalcefcsGglcitfgrazBdbaramBdlaicefhialcefhlxekdnarcpe0mbaxcefgOavaiaqarcsGfRbbgPcl49RcsGcdtfydbaPcz6gHEhravaiaP9RcsGcdtfydbaOaHfgsaPcsGgOEhPaOThOdndnadcd9hmbabaDcetfgzax87ebazcdfar87ebazclfaP87ebxekabaDcdtfgzaxBdbazclfarBdbazcwfaPBdbkavaicdtfaxBdbavc;abfalcitfgzarBdbazaxBdlavaicefgicsGcdtfarBdbavc;abfalcefcsGcitfgzaPBdbazarBdlavaiaHfcsGgicdtfaPBdbavc;abfalcdfcsGglcitfgraxBdbaraPBdlalcefhlaiaOfhiasaOfhxxekaxcbaoRbbgzEgAarc;:eSgrfhsazcsGhCazcl4hXdndnazcs0mbascefhOxekashOavaiaX9RcsGcdtfydbhskdndnaCmbaOcefhxxekaOhxavaiaz9RcsGcdtfydbhOkdndnarTmbaocefhrxekaocdfhrao8SbegHcFeGhPdnaHcu9kmbaocofhAaPcFbGhPcrhodninar8SbbgHcFbGaotaPVhPaHcu9kmearcefhraocrfgoc8J9hmbkaAhrxekarcefhrkaPce4cbaPceG9R7amfgmhAkdndnaXcsSmbarhPxekarcefhPar8SbbgocFeGhHdnaocu9kmbarcvfhsaHcFbGhHcrhodninaP8SbbgrcFbGaotaHVhHarcu9kmeaPcefhPaocrfgoc8J9hmbkashPxekaPcefhPkaHce4cbaHceG9R7amfgmhskdndnaCcsSmbaPhoxekaPcefhoaP8SbbgrcFeGhHdnarcu9kmbaPcvfhOaHcFbGhHcrhrdninao8SbbgPcFbGartaHVhHaPcu9kmeaocefhoarcrfgrc8J9hmbkaOhoxekaocefhokaHce4cbaHceG9R7amfgmhOkdndnadcd9hmbabaDcetfgraA87ebarcdfas87ebarclfaO87ebxekabaDcdtfgraABdbarclfasBdbarcwfaOBdbkavc;abfalcitfgrasBdbaraABdlavaicdtfaABdbavc;abfalcefcsGcitfgraOBdbarasBdlavaicefgicsGcdtfasBdbavc;abfalcdfcsGcitfgraABdbaraOBdlavaiazcz6aXcsSVfgicsGcdtfaOBdbaiaCTaCcsSVfhialcifhlkawcefhwalcsGhlaicsGhiaDcifgDae6mbkkcbc99aoaqSEhokavc;aef8Kjjjjbaok:llevu8Jjjjjbcz9Rhvc9:hodnaecvfal0mbcuhoaiRbbc;:eGc;qe9hmbav9cb83iwaicefhraialfc98fhwdnaeTmbdnadcdSmbcbhDindnaraw6mbc9:skarcefhoar8SbbglcFeGhidndnalcu9mmbaohrxekarcvfhraicFbGhicrhldninao8SbbgdcFbGaltaiVhiadcu9kmeaocefhoalcrfglc8J9hmbxdkkaocefhrkabaDcdtfaicd4cbaice4ceG9R7avcwfaiceGcdtVgoydbfglBdbaoalBdbaDcefgDae9hmbxdkkcbhDindnaraw6mbc9:skarcefhoar8SbbglcFeGhidndnalcu9mmbaohrxekarcvfhraicFbGhicrhldninao8SbbgdcFbGaltaiVhiadcu9kmeaocefhoalcrfglc8J9hmbxdkkaocefhrkabaDcetfaicd4cbaice4ceG9R7avcwfaiceGcdtVgoydbfgl87ebaoalBdbaDcefgDae9hmbkkcbc99arawSEhokaok:EPliuo97eue978Jjjjjbca9Rhidndnadcl9hmbdnaec98GglTmbcbhvabhdinadadpbbbgocKp:RecKp:Sep;6egraocwp:RecKp:Sep;6earp;Geaoczp:RecKp:Sep;6egwp;Gep;Kep;LegDpxbbbbbbbbbbbbbbbbp:2egqarpxbbbjbbbjbbbjbbbjgkp9op9rp;Kegrpxbb;:9cbb;:9cbb;:9cbb;:9cararp;MeaDaDp;Meawaqawakp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFbbbFbbbFbbbFbbbp9oaopxbbbFbbbFbbbFbbbFp9op9qarawp;Meaqp;Kecwp:RepxbFbbbFbbbFbbbFbbp9op9qaDawp;Meaqp;Keczp:RepxbbFbbbFbbbFbbbFbp9op9qpkbbadczfhdavclfgval6mbkkalae9pmeaiaeciGgvcdtgdVcbczad9R;8kbaiabalcdtfglad;8qbbdnavTmbaiaipblbgocKp:RecKp:Sep;6egraocwp:RecKp:Sep;6earp;Geaoczp:RecKp:Sep;6egwp;Gep;Kep;LegDpxbbbbbbbbbbbbbbbbp:2egqarpxbbbjbbbjbbbjbbbjgkp9op9rp;Kegrpxbb;:9cbb;:9cbb;:9cbb;:9cararp;MeaDaDp;Meawaqawakp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFbbbFbbbFbbbFbbbp9oaopxbbbFbbbFbbbFbbbFp9op9qarawp;Meaqp;Kecwp:RepxbFbbbFbbbFbbbFbbp9op9qaDawp;Meaqp;Keczp:RepxbbFbbbFbbbFbbbFbp9op9qpklbkalaiad;8qbbskdnaec98GgxTmbcbhvabhdinadczfglalpbbbgopxbbbbbbFFbbbbbbFFgkp9oadpbbbgDaopmlvorxmPsCXQL358E8FpxFubbFubbFubbFubbp9op;6eaDaopmbediwDqkzHOAKY8AEgoczp:Sep;6egrp;Geaoczp:Reczp:Sep;6egwp;Gep;Kep;Legopxb;:FSb;:FSb;:FSb;:FSawaopxbbbbbbbbbbbbbbbbp:2egqawpxbbbjbbbjbbbjbbbjgmp9op9rp;Kegwawp;Meaoaop;Mearaqaramp9op9rp;Kegoaop;Mep;Kep;Kep;Jep;Negrp;Mepxbbn0bbn0bbn0bbn0gqp;Keczp:Reawarp;Meaqp;KepxFFbbFFbbFFbbFFbbp9op9qgwaoarp;Meaqp;KepxFFbbFFbbFFbbFFbbp9ogopmwDKYqk8AExm35Ps8E8Fp9qpkbbadaDakp9oawaopmbezHdiOAlvCXorQLp9qpkbbadcafhdavclfgvax6mbkkaxae9pmbaiaeciGgvcitgdfcbcaad9R;8kbaiabaxcitfglad;8qbbdnavTmbaiaipblzgopxbbbbbbFFbbbbbbFFgkp9oaipblbgDaopmlvorxmPsCXQL358E8FpxFubbFubbFubbFubbp9op;6eaDaopmbediwDqkzHOAKY8AEgoczp:Sep;6egrp;Geaoczp:Reczp:Sep;6egwp;Gep;Kep;Legopxb;:FSb;:FSb;:FSb;:FSawaopxbbbbbbbbbbbbbbbbp:2egqawpxbbbjbbbjbbbjbbbjgmp9op9rp;Kegwawp;Meaoaop;Mearaqaramp9op9rp;Kegoaop;Mep;Kep;Kep;Jep;Negrp;Mepxbbn0bbn0bbn0bbn0gqp;Keczp:Reawarp;Meaqp;KepxFFbbFFbbFFbbFFbbp9op9qgwaoarp;Meaqp;KepxFFbbFFbbFFbbFFbbp9ogopmwDKYqk8AExm35Ps8E8Fp9qpklzaiaDakp9oawaopmbezHdiOAlvCXorQLp9qpklbkalaiad;8qbbkk;4wllue97euv978Jjjjjbc8W9Rhidnaec98GglTmbcbhvabhoinaiaopbbbgraoczfgwpbbbgDpmlvorxmPsCXQL358E8Fgqczp:Segkclp:RepklbaopxbbjZbbjZbbjZbbjZpx;Zl81Z;Zl81Z;Zl81Z;Zl81Zakpxibbbibbbibbbibbbp9qp;6ep;NegkaraDpmbediwDqkzHOAKY8AEgrczp:Reczp:Sep;6ep;MegDaDp;Meakarczp:Sep;6ep;Megxaxp;Meakaqczp:Reczp:Sep;6ep;Megqaqp;Mep;Kep;Kep;Lepxbbbbbbbbbbbbbbbbp:4ep;Jepxb;:FSb;:FSb;:FSb;:FSgkp;Mepxbbn0bbn0bbn0bbn0grp;KepxFFbbFFbbFFbbFFbbgmp9oaxakp;Mearp;Keczp:Rep9qgxaqakp;Mearp;Keczp:ReaDakp;Mearp;Keamp9op9qgkpmbezHdiOAlvCXorQLgrp5baipblbpEb:T:j83ibaocwfarp5eaipblbpEe:T:j83ibawaxakpmwDKYqk8AExm35Ps8E8Fgkp5baipblbpEd:T:j83ibaocKfakp5eaipblbpEi:T:j83ibaocafhoavclfgval6mbkkdnalae9pmbaiaeciGgvcitgofcbcaao9R;8kbaiabalcitfgwao;8qbbdnavTmbaiaipblbgraipblzgDpmlvorxmPsCXQL358E8Fgqczp:Segkclp:RepklaaipxbbjZbbjZbbjZbbjZpx;Zl81Z;Zl81Z;Zl81Z;Zl81Zakpxibbbibbbibbbibbbp9qp;6ep;NegkaraDpmbediwDqkzHOAKY8AEgrczp:Reczp:Sep;6ep;MegDaDp;Meakarczp:Sep;6ep;Megxaxp;Meakaqczp:Reczp:Sep;6ep;Megqaqp;Mep;Kep;Kep;Lepxbbbbbbbbbbbbbbbbp:4ep;Jepxb;:FSb;:FSb;:FSb;:FSgkp;Mepxbbn0bbn0bbn0bbn0grp;KepxFFbbFFbbFFbbFFbbgmp9oaxakp;Mearp;Keczp:Rep9qgxaqakp;Mearp;Keczp:ReaDakp;Mearp;Keamp9op9qgkpmbezHdiOAlvCXorQLgrp5baipblapEb:T:j83ibaiarp5eaipblapEe:T:j83iwaiaxakpmwDKYqk8AExm35Ps8E8Fgkp5baipblapEd:T:j83izaiakp5eaipblapEi:T:j83iKkawaiao;8qbbkk:Pddiue978Jjjjjbc;ab9Rhidnadcd4ae2glc98GgvTmbcbhdabheinaeaepbbbgocwp:Recwp:Sep;6eaocep:SepxbbjZbbjZbbjZbbjZp:UepxbbjFbbjFbbjFbbjFp9op;Mepkbbaeczfheadclfgdav6mbkkdnaval9pmbaialciGgdcdtgeVcbc;abae9R;8kbaiabavcdtfgvae;8qbbdnadTmbaiaipblbgocwp:Recwp:Sep;6eaocep:SepxbbjZbbjZbbjZbbjZp:UepxbbjFbbjFbbjFbbjFp9op;Mepklbkavaiae;8qbbkk9teiucbcbydj1jjbgeabcifc98GfgbBdj1jjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaikkkebcjwklz9Tbb";

	var detector = new Uint8Array([0,97,115,109,1,0,0,0,1,4,1,96,0,0,3,3,2,0,0,5,3,1,0,1,12,1,0,10,22,2,12,0,65,0,65,0,65,0,252,10,0,0,11,7,0,65,0,253,15,26,11]);
	var wasmpack = new Uint8Array([32,0,65,2,1,106,34,33,3,128,11,4,13,64,6,253,10,7,15,116,127,5,8,12,40,16,19,54,20,9,27,255,113,17,42,67,24,23,146,148,18,14,22,45,70,69,56,114,101,21,25,63,75,136,108,28,118,29,73,115]);

	if (typeof WebAssembly !== 'object') {
		return {
			supported: false,
		};
	}

	var wasm = WebAssembly.validate(detector) ? wasm_simd : wasm_base;

	var instance;

	var ready =
		WebAssembly.instantiate(unpack(wasm), {})
		.then(function(result) {
			instance = result.instance;
			instance.exports.__wasm_call_ctors();
		});

	function unpack(data) {
		var result = new Uint8Array(data.length);
		for (var i = 0; i < data.length; ++i) {
			var ch = data.charCodeAt(i);
			result[i] = ch > 96 ? ch - 97 : ch > 64 ? ch - 39 : ch + 4;
		}
		var write = 0;
		for (var i = 0; i < data.length; ++i) {
			result[write++] = (result[i] < 60) ? wasmpack[result[i]] : (result[i] - 60) * 64 + result[++i];
		}
		return result.buffer.slice(0, write);
	}

	function decode(fun, target, count, size, source, filter) {
		var sbrk = instance.exports.sbrk;
		var count4 = (count + 3) & ~3;
		var tp = sbrk(count4 * size);
		var sp = sbrk(source.length);
		var heap = new Uint8Array(instance.exports.memory.buffer);
		heap.set(source, sp);
		var res = fun(tp, count, size, sp, source.length);
		if (res == 0 && filter) {
			filter(tp, count4, size);
		}
		target.set(heap.subarray(tp, tp + count * size));
		sbrk(tp - sbrk(0));
		if (res != 0) {
			throw new Error("Malformed buffer data: " + res);
		}
	}

	var filters = {
		NONE: "",
		OCTAHEDRAL: "meshopt_decodeFilterOct",
		QUATERNION: "meshopt_decodeFilterQuat",
		EXPONENTIAL: "meshopt_decodeFilterExp",
	};

	var decoders = {
		ATTRIBUTES: "meshopt_decodeVertexBuffer",
		TRIANGLES: "meshopt_decodeIndexBuffer",
		INDICES: "meshopt_decodeIndexSequence",
	};

	var workers = [];
	var requestId = 0;

	function createWorker(url) {
		var worker = {
			object: new Worker(url),
			pending: 0,
			requests: {}
		};

		worker.object.onmessage = function(event) {
			var data = event.data;

			worker.pending -= data.count;
			worker.requests[data.id][data.action](data.value);

			delete worker.requests[data.id];
		};

		return worker;
	}

	function initWorkers(count) {
		var source =
			"var instance; var ready = WebAssembly.instantiate(new Uint8Array([" + new Uint8Array(unpack(wasm)) + "]), {})" +
			".then(function(result) { instance = result.instance; instance.exports.__wasm_call_ctors(); });" +
			"self.onmessage = workerProcess;" +
			decode.toString() + workerProcess.toString();

		var blob = new Blob([source], {type: 'text/javascript'});
		var url = URL.createObjectURL(blob);

		for (var i = 0; i < count; ++i) {
			workers[i] = createWorker(url);
		}

		URL.revokeObjectURL(url);
	}

	function decodeWorker(count, size, source, mode, filter) {
		var worker = workers[0];

		for (var i = 1; i < workers.length; ++i) {
			if (workers[i].pending < worker.pending) {
				worker = workers[i];
			}
		}

		return new Promise(function (resolve, reject) {
			var data = new Uint8Array(source);
			var id = requestId++;

			worker.pending += count;
			worker.requests[id] = { resolve: resolve, reject: reject };
			worker.object.postMessage({ id: id, count: count, size: size, source: data, mode: mode, filter: filter }, [ data.buffer ]);
		});
	}

	function workerProcess(event) {
		ready.then(function() {
			var data = event.data;
			try {
				var target = new Uint8Array(data.count * data.size);
				decode(instance.exports[data.mode], target, data.count, data.size, data.source, instance.exports[data.filter]);
				self.postMessage({ id: data.id, count: data.count, action: "resolve", value: target }, [ target.buffer ]);
			} catch (error) {
				self.postMessage({ id: data.id, count: data.count, action: "reject", value: error });
			}
		});
	}

	return {
		ready: ready,
		supported: true,
		useWorkers: function(count) {
			initWorkers(count);
		},
		decodeVertexBuffer: function(target, count, size, source, filter) {
			decode(instance.exports.meshopt_decodeVertexBuffer, target, count, size, source, instance.exports[filters[filter]]);
		},
		decodeIndexBuffer: function(target, count, size, source) {
			decode(instance.exports.meshopt_decodeIndexBuffer, target, count, size, source);
		},
		decodeIndexSequence: function(target, count, size, source) {
			decode(instance.exports.meshopt_decodeIndexSequence, target, count, size, source);
		},
		decodeGltfBuffer: function(target, count, size, source, mode, filter) {
			decode(instance.exports[decoders[mode]], target, count, size, source, instance.exports[filters[filter]]);
		},
		decodeGltfBufferAsync: function(count, size, source, mode, filter) {
			if (workers.length > 0) {
				return decodeWorker(count, size, source, decoders[mode], filters[filter]);
			}

			return ready.then(function() {
				var target = new Uint8Array(count * size);
				decode(instance.exports[decoders[mode]], target, count, size, source, instance.exports[filters[filter]]);
				return target;
			});
		}
	};
})();

// UMD-style export
if (typeof exports === 'object' && typeof module === 'object')
	module.exports = MeshoptDecoder;
else if (typeof define === 'function' && define['amd'])
	define([], function() {
		return MeshoptDecoder;
	});
else if (typeof exports === 'object')
	exports["MeshoptDecoder"] = MeshoptDecoder;
else
	(typeof self !== 'undefined' ? self : this).MeshoptDecoder = MeshoptDecoder;



/* anatomy-catalog: structures, systems, colours */
var CATALOG=[{"key":"hip_l","label":"Hip Joint (L)","system":"joints","color":"#ff9a3c","anchor":[0.0966,0.8944,-0.024]},{"key":"hip_r","label":"Hip Joint (R)","system":"joints","color":"#ff9a3c","anchor":[-0.0948,0.8943,-0.0244]},{"key":"abdominal_muscles","label":"Abdominal Wall Muscles","system":"muscles","color":"#b5463d","anchor":null},{"key":"back_muscles_l","label":"Back Muscles (L)","system":"muscles","color":"#b5463d","anchor":null},{"key":"back_muscles_r","label":"Back Muscles (R)","system":"muscles","color":"#b5463d","anchor":null},{"key":"calf_l","label":"Calf Muscles (L)","system":"muscles","color":"#b5463d","anchor":null},{"key":"calf_r","label":"Calf Muscles (R)","system":"muscles","color":"#b5463d","anchor":null},{"key":"chest_muscles_l","label":"Chest (Pectoral) Muscle (L)","system":"muscles","color":"#b5463d","anchor":null},{"key":"chest_muscles_r","label":"Chest (Pectoral) Muscle (R)","system":"muscles","color":"#b5463d","anchor":null},{"key":"deltoid_l","label":"Deltoid (Shoulder) (L)","system":"muscles","color":"#b5463d","anchor":null},{"key":"deltoid_r","label":"Deltoid (Shoulder) (R)","system":"muscles","color":"#b5463d","anchor":null},{"key":"diaphragm","label":"Diaphragm","system":"muscles","color":"#b85a4a","anchor":null},{"key":"foot_muscles_l","label":"Foot Muscles (L)","system":"muscles","color":"#b5463d","anchor":null},{"key":"foot_muscles_r","label":"Foot Muscles (R)","system":"muscles","color":"#b5463d","anchor":null},{"key":"forearm_muscles_l","label":"Forearm Muscles (L)","system":"muscles","color":"#b5463d","anchor":null},{"key":"forearm_muscles_r","label":"Forearm Muscles (R)","system":"muscles","color":"#b5463d","anchor":null},{"key":"gluteal_l","label":"Gluteal Muscles (L)","system":"muscles","color":"#b5463d","anchor":null},{"key":"gluteal_r","label":"Gluteal Muscles (R)","system":"muscles","color":"#b5463d","anchor":null},{"key":"hamstrings_l","label":"Hamstrings (Back Thigh) (L)","system":"muscles","color":"#b5463d","anchor":null},{"key":"hamstrings_r","label":"Hamstrings (Back Thigh) (R)","system":"muscles","color":"#b5463d","anchor":null},{"key":"hand_muscles_l","label":"Hand Muscles (L)","system":"muscles","color":"#b5463d","anchor":null},{"key":"hand_muscles_r","label":"Hand Muscles (R)","system":"muscles","color":"#b5463d","anchor":null},{"key":"iliopsoas_l","label":"Hip Flexor (Iliopsoas) (L)","system":"muscles","color":"#b5463d","anchor":null},{"key":"iliopsoas_r","label":"Hip Flexor (Iliopsoas) (R)","system":"muscles","color":"#b5463d","anchor":null},{"key":"adductors_l","label":"Inner Thigh (Adductors) (L)","system":"muscles","color":"#b5463d","anchor":null},{"key":"adductors_r","label":"Inner Thigh (Adductors) (R)","system":"muscles","color":"#b5463d","anchor":null},{"key":"intercostals_l","label":"Intercostal Muscles (L)","system":"muscles","color":"#b5463d","anchor":null},{"key":"intercostals_r","label":"Intercostal Muscles (R)","system":"muscles","color":"#b5463d","anchor":null},{"key":"neck_muscles_l","label":"Neck Muscles (L)","system":"muscles","color":"#b5463d","anchor":null},{"key":"neck_muscles_r","label":"Neck Muscles (R)","system":"muscles","color":"#b5463d","anchor":null},{"key":"pelvic_floor","label":"Pelvic Floor","system":"muscles","color":"#b5463d","anchor":null},{"key":"quadriceps_l","label":"Quadriceps (Front Thigh) (L)","system":"muscles","color":"#b5463d","anchor":null},{"key":"quadriceps_r","label":"Quadriceps (Front Thigh) (R)","system":"muscles","color":"#b5463d","anchor":null},{"key":"rotator_cuff_l","label":"Rotator Cuff (L)","system":"muscles","color":"#b5463d","anchor":null},{"key":"rotator_cuff_r","label":"Rotator Cuff (R)","system":"muscles","color":"#b5463d","anchor":null},{"key":"shin_muscles_l","label":"Shin Muscles (L)","system":"muscles","color":"#b5463d","anchor":null},{"key":"shin_muscles_r","label":"Shin Muscles (R)","system":"muscles","color":"#b5463d","anchor":null},{"key":"shoulder_muscles_l","label":"Shoulder Girdle Muscles (L)","system":"muscles","color":"#b5463d","anchor":null},{"key":"shoulder_muscles_r","label":"Shoulder Girdle Muscles (R)","system":"muscles","color":"#b5463d","anchor":null},{"key":"trapezius_l","label":"Trapezius (L)","system":"muscles","color":"#b5463d","anchor":null},{"key":"trapezius_r","label":"Trapezius (R)","system":"muscles","color":"#b5463d","anchor":null},{"key":"upper_arm_muscles_l","label":"Upper Arm Muscles (L)","system":"muscles","color":"#b5463d","anchor":null},{"key":"upper_arm_muscles_r","label":"Upper Arm Muscles (R)","system":"muscles","color":"#b5463d","anchor":null},{"key":"brain","label":"Brain","system":"organs","color":"#e4aaa6","anchor":null},{"key":"brainstem","label":"Brainstem","system":"organs","color":"#cf8f8f","anchor":null},{"key":"cerebellum","label":"Cerebellum","system":"organs","color":"#d99a9a","anchor":null},{"key":"pituitary","label":"Pituitary Gland","system":"organs","color":"#e0a050","anchor":null},{"key":"clavicle_l","label":"Collarbone (L)","system":"skeleton","color":"#efe6d2","anchor":null},{"key":"clavicle_r","label":"Collarbone (R)","system":"skeleton","color":"#efe6d2","anchor":null},{"key":"foot_l","label":"Foot (L)","system":"skeleton","color":"#efe6d2","anchor":null},{"key":"foot_r","label":"Foot (R)","system":"skeleton","color":"#efe6d2","anchor":null},{"key":"hand_l","label":"Hand (L)","system":"skeleton","color":"#efe6d2","anchor":null},{"key":"hand_r","label":"Hand (R)","system":"skeleton","color":"#efe6d2","anchor":null},{"key":"mandible","label":"Jaw (Mandible)","system":"skeleton","color":"#efe6d2","anchor":null},{"key":"patella_l","label":"Kneecap (L)","system":"skeleton","color":"#efe6d2","anchor":null},{"key":"patella_r","label":"Kneecap (R)","system":"skeleton","color":"#efe6d2","anchor":null},{"key":"scapula_l","label":"Shoulder Blade (L)","system":"skeleton","color":"#efe6d2","anchor":null},{"key":"scapula_r","label":"Shoulder Blade (R)","system":"skeleton","color":"#efe6d2","anchor":null},{"key":"skull","label":"Skull","system":"skeleton","color":"#efe6d2","anchor":null},{"key":"sternum","label":"Sternum","system":"skeleton","color":"#efe6d2","anchor":null},{"key":"femur_l","label":"Thigh Bone (Femur) (L)","system":"skeleton","color":"#efe6d2","anchor":null},{"key":"femur_r","label":"Thigh Bone (Femur) (R)","system":"skeleton","color":"#efe6d2","anchor":null},{"key":"humerus_l","label":"Upper Arm Bone (L)","system":"skeleton","color":"#efe6d2","anchor":null},{"key":"humerus_r","label":"Upper Arm Bone (R)","system":"skeleton","color":"#efe6d2","anchor":null},{"key":"skin","label":"Skin","system":"skin","color":"#e9b596","anchor":null}];

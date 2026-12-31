/* biology-lab UI (1/2) */

(function(){
"use strict";
var $=function(s,r){return (r||document).querySelector(s);};
var $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s));};

/* ===== المظهر ===== */
var themeBtn=$("#themeBtn");
function syncThemeLabel(){
  if(!themeBtn) return;
  var light=document.body.classList.contains("light-mode");
  themeBtn.textContent = light ? "🌙 الوضع الداكن" : "☀️ الوضع الفاتح";
}
if(themeBtn){
  themeBtn.addEventListener("click",function(){
    var light=!document.body.classList.contains("light-mode");
    document.body.classList.toggle("light-mode",light);
    try{localStorage.setItem("theme",light?"light":"dark");}catch(e){}
    syncThemeLabel();
  });
  try{
    new MutationObserver(syncThemeLabel).observe(document.body,{attributes:true,attributeFilter:["class"]});
  }catch(e){}
  syncThemeLabel();
}
var printBtn=$("#printBtn");
if(printBtn) printBtn.addEventListener("click",function(){window.print();});

/* ===== أدوات الرسم ===== */
var FONT="Arial, Tahoma, sans-serif";
function fit(cv){
  var r=cv.getBoundingClientRect();
  var dpr=Math.min(window.devicePixelRatio||1,2);
  var w=Math.max(1,Math.round(r.width)), h=Math.max(1,Math.round(r.height));
  cv.width=Math.round(w*dpr); cv.height=Math.round(h*dpr);
  var c=cv.getContext("2d");
  c.setTransform(dpr,0,0,dpr,0,0);
  return {c:c,w:w,h:h};
}
function txt(c,s,x,y,size,color,align,weight){
  c.font=(weight||"")+" "+(size||13)+"px "+FONT;
  c.fillStyle=color||"#dbe4f0";
  c.textAlign=align||"center";
  c.textBaseline="middle";
  c.fillText(s,x,y);
}
function roundRect(c,x,y,w,h,r){
  if(!(w>0)||!(h>0)) return;
  r=Math.max(0,Math.min(r,w/2,h/2));
  c.beginPath();
  c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r);
  c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath();
}
function line(c,x1,y1,x2,y2,color,width,dash){
  c.save(); c.beginPath();
  c.strokeStyle=color||"#5b6b80"; c.lineWidth=width||1;
  if(dash) c.setLineDash(dash);
  c.moveTo(x1,y1); c.lineTo(x2,y2); c.stroke(); c.restore();
}
function arrowHead(c,x,y,angle,size,color){
  c.save(); c.translate(x,y); c.rotate(angle);
  c.beginPath(); c.moveTo(0,0); c.lineTo(-size,-size*0.55); c.lineTo(-size,size*0.55);
  c.closePath(); c.fillStyle=color||"#8b9ab0"; c.fill(); c.restore();
}
function isLight(){return document.body.classList.contains("light-mode");}
function ink(){return isLight()?"#26364a":"#dbe4f0";}
function dimInk(){return isLight()?"#5c6d81":"#9fb0c4";}
function panelInk(){return isLight()?"#ffffff":"#0b121d";}
function gridInk(){return isLight()?"#cbd5e2":"#26354a";}

/* ===== التنقل ===== */
var MODS={};              /* كل فرع بيسجل نفسه هنا */
window.MODS=MODS;
var current=null;
function openBranch(id){
  var ws=document.getElementById("ws-"+id);
  if(!ws) return;
  $$(".bio-workspace").forEach(function(s){s.classList.remove("on");});
  ws.classList.add("on");
  var home=document.getElementById("homeScreen");
  if(home) home.style.display="none";
  current=id;
  try{ if(location.hash!=="#"+id) history.replaceState(null,"","#"+id); }catch(e){}
  window.scrollTo(0,0);
  var mod=MODS[id];
  if(mod && mod.show) requestAnimationFrame(function(){mod.show();});
}
function closeBranch(){
  $$(".bio-workspace").forEach(function(s){s.classList.remove("on");});
  var home=document.getElementById("homeScreen");
  if(home) home.style.display="block";
  current=null;
  try{ history.replaceState(null,"","#"); }catch(e){}
  window.scrollTo(0,0);
}
$$("[data-open]").forEach(function(b){b.addEventListener("click",function(){openBranch(b.getAttribute("data-open"));});});
$$(".back-btn").forEach(function(b){b.addEventListener("click",closeBranch);});

/* التابات داخل كل فرع */
$$(".bio-workspace").forEach(function(ws){
  var tabs=$$("[data-tab]",ws);
  tabs.forEach(function(tab){
    tab.addEventListener("click",function(){
      tabs.forEach(function(t){t.classList.remove("active");});
      tab.classList.add("active");
      var key=tab.getAttribute("data-tab");
      $$(".sub",ws).forEach(function(p){p.classList.toggle("active",p.getAttribute("data-panel")===key);});
      var mod=MODS[ws.getAttribute("data-branch")];
      if(mod && mod.show) requestAnimationFrame(function(){mod.show();});
      var main=$(".bio-main",ws);
      if(main && window.innerWidth<980) main.scrollIntoView({behavior:"smooth",block:"start"});
    });
  });
});

/* ===== محرك الاختبارات ===== */
$$(".quiz").forEach(function(quiz){
  var grade=$(".grade-btn",quiz), reset=$(".reset-btn",quiz), result=$(".quiz-result",quiz);
  var qs=$$(".q",quiz);
  function gradeIt(){
    var score=0, answered=0, html="";
    qs.forEach(function(q,i){
      var opts=$$("input[type=radio]",q);
      var correct=null, picked=null;
      opts.forEach(function(o){
        if(o.closest(".option").hasAttribute("data-correct")) correct=o;
        if(o.checked) picked=o;
      });
      $$(".option",q).forEach(function(l){l.classList.remove("correct","wrong");});
      if(picked) answered++;
      var ok=Boolean(picked && correct && picked===correct);
      if(ok) score++;
      if(correct) correct.closest(".option").classList.add("correct");
      if(picked && !ok) picked.closest(".option").classList.add("wrong");
      var fb=$(".q-feedback",q);
      if(fb){
        var why=fb.getAttribute("data-why")||"";
        fb.innerHTML="<b>"+(ok?"إجابة صحيحة ✓":(picked?"إجابة غير صحيحة ✗":"لم تتم الإجابة"))+"</b> — "+why;
        fb.classList.add("on");
      }
      html+="";
    });
    var total=qs.length;
    var pct=Math.round(score/total*100);
    result.innerHTML=siteT("<strong>نتيجتك: ")+score+siteT(" من ")+total+" ("+pct+"%)</strong>"+
      "<div class='line'>"+(answered<total?"فيه أسئلة لسه مش متجابة. ":"")+
      (score===total?"ممتاز، الفصل ده متثبت عندك 👏":"راجع الجزء اللي غلطت فيه فوق، وبعدين اضغط «إعادة الاختبار».")+"</div>";
    result.classList.add("on");
    result.scrollIntoView({behavior:"smooth",block:"nearest"});
  }
  function resetIt(){
    $$("input[type=radio]",quiz).forEach(function(i){i.checked=false;});
    $$(".option",quiz).forEach(function(l){l.classList.remove("correct","wrong");});
    $$(".q-feedback",quiz).forEach(function(f){f.classList.remove("on");f.innerHTML="";});
    result.classList.remove("on"); result.innerHTML="";
  }
  if(grade) grade.addEventListener("click",gradeIt);
  if(reset) reset.addEventListener("click",resetIt);
});

/* ===== إعادة الرسم عند تغيير المقاس ===== */
var rzTimer=null;
window.addEventListener("resize",function(){
  clearTimeout(rzTimer);
  rzTimer=setTimeout(function(){
    if(current && MODS[current] && MODS[current].resize) MODS[current].resize();
  },120);
});

/* ===================== الفصل الأول: الدعامة والحركة ===================== */
(function(){
  /* --- الانقباض العضلي --- */
  var cvs=document.getElementById("muscleCanvas");
  var slider=document.getElementById("muscleContraction");
  var out=document.getElementById("muscleContractionOut");
  var mLen=document.getElementById("mLen"), mI=document.getElementById("mI"),
      mH=document.getElementById("mH"), mPct=document.getElementById("mPct");
  var playing=false, playDir=1, p=0, raf=null;

  function drawMuscle(){
    if(!cvs) return;
    var f=fit(cvs), c=f.c, w=f.w, h=f.h;
    if(w<40||h<40){c.clearRect(0,0,Math.max(w,1),Math.max(h,1));return;}
    c.clearRect(0,0,w,h);
    var cy=h*0.52;
    var W0=Math.min(w*0.72, 760);
    var L=2.5-0.9*p;                 /* ميكرومتر */
    var sarW=W0*(L/2.5);
    var x1=(w-sarW)/2, x2=x1+sarW;
    var aBand=W0*(1.6/2.5);
    var ax1=(w-aBand)/2, ax2=ax1+aBand;
    var actLen=W0*(0.9/2.5);

    /* خلفية الشرائط */
    c.fillStyle=isLight()?"#eef2f7":"#0f1a28";
    c.fillRect(x1-8,cy-h*0.26,(x2-x1)+16,h*0.52);

    /* شريط A */
    c.fillStyle=isLight()?"#e3e9f2":"#16233a";
    c.fillRect(ax1,cy-h*0.22,aBand,h*0.44);
    txt(c,siteT("شريط A"),(ax1+ax2)/2,cy-h*0.22-14,11,dimInk(),"center","bold");

    /* منطقة H */
    var hGap=Math.max(0,L-1.8);
    var hPx=W0*(hGap/2.5);
    if(hPx>4){
      c.fillStyle="rgba(120,170,255,.13)";
      c.fillRect((w-hPx)/2,cy-h*0.20,hPx,h*0.40);
      txt(c,siteT("منطقة H"),w/2,cy+h*0.24,11,"#7fa8e8","center");
    }

    /* خطوط Z */
    c.strokeStyle=isLight()?"#243247":"#e9eef7";
    c.lineWidth=5;
    c.beginPath(); c.moveTo(x1,cy-h*0.24); c.lineTo(x1,cy+h*0.24); c.stroke();
    c.beginPath(); c.moveTo(x2,cy-h*0.24); c.lineTo(x2,cy+h*0.24); c.stroke();
    txt(c,siteT("خط Z"),x1,cy-h*0.24-12,11,ink(),"center","bold");
    txt(c,siteT("خط Z"),x2,cy-h*0.24-12,11,ink(),"center","bold");

    /* شريط I (المناطق الفاتحة على الجانبين) */
    var iWidth=x1<ax1?ax1-x1:0;
    if(iWidth>6){
      c.fillStyle="rgba(127,216,200,.10)";
      c.fillRect(x1,cy-h*0.18,iWidth,h*0.36);
      c.fillRect(ax2,cy-h*0.18,x2-ax2,h*0.36);
      txt(c,siteT("شريط I"),(x1+ax1)/2,cy+h*0.24,11,"#6fd3c0","center");
      txt(c,siteT("شريط I"),(ax2+x2)/2,cy+h*0.24,11,"#6fd3c0","center");
    }

    /* خيوط الميوسين: حُزم سميكة برؤوس */
    var myoRows=[-14,-7,0,7,14];
    myoRows.forEach(function(dy,ri){
      var y=cy+dy;
      var g=c.createLinearGradient(ax1,y-3,ax1,y+3);
      g.addColorStop(0,isLight()?"#e8c882":"#f6dfa4");
      g.addColorStop(0.5,isLight()?"#c39a45":"#e2b45c");
      g.addColorStop(1,isLight()?"#8f6a26":"#a8802f");
      c.strokeStyle=g; c.lineWidth=6.5; c.lineCap="round";
      c.beginPath(); c.moveTo(ax1+6,y); c.lineTo(ax2-6,y); c.stroke();
      /* رؤوس الميوسين على الجانبين */
      var stepX=Math.max(16,aBand/12);
      for(var hx=ax1+stepX*0.6;hx<ax2;hx+=stepX){
        [-1,1].forEach(function(sgn){
          c.beginPath();
          c.moveTo(hx,y+sgn*2.4);
          c.lineTo(hx-6,y+sgn*8.5);
          c.strokeStyle=isLight()?"#b98d3e":"#d9ab55"; c.lineWidth=2.6; c.stroke();
          c.beginPath(); c.arc(hx-6,y+sgn*8.5,1.9,0,Math.PI*2);
          c.fillStyle=isLight()?"#e0bd74":"#f2d391"; c.fill();
        });
      }
    });

    /* خيوط الأكتين: سلاسل حبيبية */
    function actin(xStart,dir){
      var rows=[-14,-7,0,7,14];
      rows.forEach(function(dy){
        var y=cy+dy, xEnd=xStart+dir*actLen;
        c.strokeStyle=isLight()?"#2f9b8a":"#7fd8c8"; c.lineWidth=2.6; c.lineCap="round";
        c.beginPath(); c.moveTo(xStart,y); c.lineTo(xEnd,y); c.stroke();
        for(var x=xStart+dir*4; Math.abs(x-xStart)<Math.abs(xEnd-xStart); x+=dir*7){
          c.beginPath(); c.arc(x,y,2.5,0,Math.PI*2);
          c.fillStyle=isLight()?"#59c2b0":"#a6e8dc"; c.fill();
        }
      });
    }
    actin(x1,1); actin(x2,-1);

    /* أسهم الزحف */
    if(p>0.02){
      var ay=cy-h*0.30;
      line(c,x1+16,ay,x1+16+34,ay,"#8fd9c8",2,[6,4]);
      arrowHead(c,x1+16+34,ay,0,7,"#8fd9c8");
      line(c,x2-16,ay,x2-16-34,ay,"#8fd9c8",2,[6,4]);
      arrowHead(c,x2-16-34,ay,Math.PI,7,"#8fd9c8");
      txt(c,siteT("اتجاه زحف الأكتين"),w/2,ay-14,11,"#8fd9c8","center");
    }

    /* المسطرة */
    var rulerY=cy+h*0.30;
    line(c,w/2-W0/2,rulerY,w/2+W0/2,rulerY,gridInk(),1.5);
    line(c,w/2-W0/2,rulerY-5,w/2-W0/2,rulerY+5,gridInk(),1.5);
    line(c,w/2+W0/2,rulerY-5,w/2+W0/2,rulerY+5,gridInk(),1.5);
    txt(c,siteT("طول الساركومير = ")+L.toFixed(2)+" µm",w/2,rulerY+16,12,ink(),"center","bold");

    /* القراءات */
    var iPx=Math.max(0,L-1.6);
    if(mLen) mLen.textContent=L.toFixed(2)+" µm";
    if(mI) mI.textContent=iPx.toFixed(2)+" µm";
    if(mH) mH.textContent=hGap.toFixed(2)+" µm";
    if(mPct) mPct.textContent=Math.round(p*100)+"%";
    if(out) out.textContent=Math.round(p*100)+"%";
  }

  function setP(v){
    p=Math.max(0,Math.min(1,v/100));
    if(slider) slider.value=String(Math.round(p*100));
    drawMuscle();
  }
  if(slider){
    slider.addEventListener("input",function(){ stopPlay(); setP(Number(slider.value)); });
    setP(Number(slider.value));
  }
  $$("[data-muscle-preset]").forEach(function(b){
    b.addEventListener("click",function(){ stopPlay(); setP(Number(b.getAttribute("data-muscle-preset"))); });
  });
  function stopPlay(){
    playing=false; if(raf) cancelAnimationFrame(raf); raf=null;
    var btn=document.getElementById("musclePlay");
    if(btn) btn.textContent="▶ شغّل الانقباض والانبساط";
  }
  var playBtn=document.getElementById("musclePlay");
  if(playBtn){
    playBtn.addEventListener("click",function(){
      if(playing){ stopPlay(); return; }
      playing=true; playBtn.textContent="⏸ إيقاف";
      var t0=null;
      function step(ts){
        if(!playing) return;
        if(t0===null) t0=ts;
        var ph=((ts-t0)/2600)%2;
        var v=ph<1?ph:2-ph;
        setP(v*100);
        raf=requestAnimationFrame(step);
      }
      raf=requestAnimationFrame(step);
    });
  }

  /* --- الهيكل والمفاصل --- */
  var sk=document.getElementById("skeletonCanvas");
  var BONES={
    skull:{name:"الجمجمة",type:"عظام مسطحة",joint:"مفاصل ليفية ثابتة",role:"الجمجمة مجموعة عظام مسطحة متلاحمة بمفاصل ليفية ثابتة، بتكوّن تجويف يحمي المخ والحواس. حجمها كبير وسطحها واسع عشان الحماية مش الحركة.",typeShort:"مسطح",move:"ثابت",func:"حماية",ax:.5,ay:.075},
    spine:{name:"الفقرة",type:"عظام غير منتظمة",joint:"مفاصل غضروفية نصف متحركة",role:"العمود الفقري 33 فقرة تقريبًا، بيدعم الجسم ويحمل الرأس، والأقراص الغضروفية بين الفقرات بتمتص الصدمات وتسمح بحركة محدودة.",typeShort:"غير منتظم",move:"نصف متحرك",func:"دعامة وحماية النخاع",ax:.5,ay:.30},
    ribs:{name:"الضلوع",type:"عظام مسطحة منحنية",joint:"مفاصل غضروفية مع القص",role:"الضلوع بتكوّن القفص الصدري اللي بيحمي القلب والرئتين، وبتتحرك مع التنفس بسبب مرونة الغضاريف.",typeShort:"مسطح",move:"نصف متحرك",func:"حماية",ax:.585,ay:.255},
    humerus:{name:"العضد",type:"عظم طويل",joint:"مفصل زلالي متحرك",role:"العضد عظم طويل بيعمل كرافعة، وبيشتغل عليه عضلات مثلثة وذات الرأسين، والمفصل الزلالي في الكتف والمرفق بيدي مدى حركة واسع.",typeShort:"طويل",move:"متحرك",func:"حركة وارتكاز",ax:.615,ay:.205},
    radius:{name:"الكعبرة والزند",type:"عظام طويلة",joint:"مفصل زلالي متحرك",role:"عظمتان جنب بعض بيدوا الساعد قدرة على اللف والدوران، والكعبرة هي اللي بتدور حوالين الزند عشان الكف يتقلب.",typeShort:"طويل",move:"متحرك",func:"حركة دقيقة",ax:.665,ay:.355},
    pelvis:{name:"الحوض",type:"عظام مسطحة وغير منتظمة",joint:"مفصل غضروفي في عظم العانة",role:"الحوض حوض عظمي بيدعم أعضاء البطن وينقل وزن الجسم للساقين، وفي الأنثى أوسع عشان الحمل والولادة.",typeShort:"مسطح",move:"شبه ثابت",func:"دعامة ونقل الحمل",ax:.5,ay:.445},
    femur:{name:"الفخذ",type:"عظم طويل",joint:"مفصل زلالي متحرك",role:"أطول وأقوى عظم في الجسم، بيعمل كرافعة كبيرة لحركة الساق، ورأسه الكروي بتدخل في تجويف الحوض.",typeShort:"طويل",move:"متحرك",func:"حركة وارتكاز",ax:.555,ay:.565},
    tibia:{name:"القصبة",type:"عظم طويل",joint:"مفصل زلالي متحرك",role:"القصبة هي العظم الأساسي في الساق اللي بيحمل الوزن، والشظية جنبها بتساعد في تثبيت الكاحل.",typeShort:"طويل",move:"متحرك",func:"حمل الوزن",ax:.57,ay:.79},
    knee:{name:"مفصل الركبة",type:"مفصل زلالي",joint:"مفصل زلالي متحرك",role:"أكبر مفصل في الجسم، بينه غضروف وسائل زلالي بيقللوا الاحتكاك، والأربطة بتثبته. الحركة فيه أساسًا انثناء وامتداد.",typeShort:"مفصل",move:"متحرك",func:"حركة",ax:.57,ay:.685},
    elbow:{name:"مفصل المرفق",type:"مفصل زلالي",joint:"مفصل زلالي متحرك",role:"مفصل بين العضد والزند والكعبرة، بيسمح بالانثناء والامتداد، وبيفصل بين عضلات العضد والساعد.",typeShort:"مفصل",move:"متحرك",func:"حركة",ax:.655,ay:.30}
  };
  var boneKey="skull";
  function drawSkeleton(){
    if(!sk) return;
    var f=fit(sk), c=f.c, w=f.w, h=f.h;
    if(w<40||h<40){c.clearRect(0,0,Math.max(w,1),Math.max(h,1));return;}
    c.clearRect(0,0,w,h);
    var H=Math.min(h*0.9, 520), top=(h-H)/2, cx=w/2;
    var bone=isLight()?"#8d9bb0":"#c9d4e2", jointC=isLight()?"#b58b18":"#eac46e";
    var Y=function(v){return top+v*H;}, X=function(v){return cx+v*H;};

    c.strokeStyle=bone; c.lineWidth=3.4; c.lineCap="round";
    /* الجمجمة */
    c.beginPath(); c.arc(cx,Y(.06),H*.052,0,Math.PI*2); c.stroke();
    c.beginPath(); c.moveTo(cx,Y(.112)); c.lineTo(cx,Y(.145)); c.stroke();
    /* العمود الفقري */
    c.beginPath(); c.moveTo(cx,Y(.15)); c.lineTo(cx,Y(.435)); c.stroke();
    for(var v=.17;v<.43;v+=.028){
      c.beginPath(); c.moveTo(cx-H*.028,Y(v)); c.lineTo(cx+H*.028,Y(v)); c.stroke();
    }
    /* القفص الصدري */
    for(var r=0;r<5;r++){
      var yy=Y(.19+r*.042), ww=H*(.075-r*.004);
      c.beginPath(); c.ellipse(cx,yy,ww,H*.030,0,Math.PI*0.06,Math.PI*0.94); c.stroke();
      c.beginPath(); c.ellipse(cx,yy,ww,H*.030,0,Math.PI*1.06,Math.PI*1.94); c.stroke();
    }
    /* الحوض */
    c.beginPath(); c.moveTo(X(-.055),Y(.435)); c.quadraticCurveTo(cx,Y(.485),X(.055),Y(.435)); c.stroke();
    c.beginPath(); c.arc(cx,Y(.455),H*.045,0.15*Math.PI,0.85*Math.PI); c.stroke();
    /* الذراعان */
    [1,-1].forEach(function(s){
      c.beginPath(); c.moveTo(X(s*.075),Y(.17)); c.lineTo(X(s*.135),Y(.30)); c.lineTo(X(s*.165),Y(.40)); c.stroke();
      c.beginPath(); c.arc(X(s*.135),Y(.30),H*.012,0,Math.PI*2); c.fillStyle=jointC; c.fill();
      c.beginPath(); c.arc(X(s*.075),Y(.17),H*.012,0,Math.PI*2); c.fill();
    });
    /* الساقان */
    [1,-1].forEach(function(s){
      c.beginPath(); c.moveTo(X(s*.045),Y(.465)); c.lineTo(X(s*.06),Y(.685)); c.lineTo(X(s*.07),Y(.90)); c.stroke();
      c.beginPath(); c.arc(X(s*.06),Y(.685),H*.014,0,Math.PI*2); c.fillStyle=jointC; c.fill();
    });
    c.fillStyle=bone;
    c.beginPath(); c.arc(X(-.07),Y(.90),H*.014,0,Math.PI*2); c.fill();
    c.beginPath(); c.arc(X(.07),Y(.90),H*.014,0,Math.PI*2); c.fill();

    /* التحديد */
    var b=BONES[boneKey];
    var hx=cx+(b.ax-.5)*H, hy=top+b.ay*H;
    c.beginPath(); c.arc(hx,hy,H*.045,0,Math.PI*2);
    c.fillStyle="rgba(234,196,110,.18)"; c.fill();
    c.beginPath(); c.arc(hx,hy,H*.045,0,Math.PI*2);
    c.strokeStyle="#eac46e"; c.lineWidth=2.4; c.stroke();
    c.beginPath(); c.arc(hx,hy,H*.012,0,Math.PI*2); c.fillStyle="#eac46e"; c.fill();

    var lx=hx+(hx>cx?H*.09:-H*.09);
    var align=hx>cx?"left":"right";
    var label=b.name;
    c.font="bold 13px "+FONT;
    var tw=c.measureText(label).width;
    var bx=hx>cx?lx-6:lx-tw-6;
    c.fillStyle=isLight()?"rgba(255,255,255,.92)":"rgba(11,18,29,.88)";
    roundRect(c,bx-8,hy-13,tw+16,26,7); c.fill();
    c.strokeStyle="#c49b5366"; c.lineWidth=1; c.stroke();
    txt(c,siteT(label),lx,hy,13,"#eac46e",align,"bold");
    line(c,hx,hy,lx,hy,"#c49b53",1,[3,3]);
  }
  function showBone(k){
    boneKey=k;
    var b=BONES[k]; if(!b) return;
    $$("#bonePills .pill").forEach(function(p){p.classList.toggle("on",p.getAttribute("data-bone")===k);});
    var set=function(id,v){var el=document.getElementById(id); if(el) el.textContent=v;};
    set("boneName",b.name); set("boneType",b.type); set("boneJoint",b.joint);
    set("boneRole",b.role); set("boneTypeShort",b.typeShort); set("boneMove",b.move); set("boneFunc",b.func);
    drawSkeleton();
  }
  $$("#bonePills .pill").forEach(function(p){
    p.addEventListener("click",function(){showBone(p.getAttribute("data-bone"));});
  });
  if(sk){
    sk.addEventListener("click",function(e){
      var r=sk.getBoundingClientRect();
      var x=e.clientX-r.left, y=e.clientY-r.top;
      var H=Math.min(r.height*0.9,520), top=(r.height-H)/2, cx=r.width/2;
      var best=null,bd=1e9;
      Object.keys(BONES).forEach(function(k){
        var b=BONES[k];
        var bx=cx+(b.ax-.5)*H, by=top+b.ay*H;
        var d=Math.hypot(bx-x,by-y);
        if(d<bd){bd=d;best=k;}
      });
      if(best && bd<H*0.06) showBone(best);
    });
  }

  /* --- الدعامة في النبات --- */
  var pcv=document.getElementById("plantCanvas");
  var tur=document.getElementById("turgorRange");
  var turOut=document.getElementById("turgorOut");
  function drawPlant(){
    if(!pcv) return;
    var f=fit(pcv), c=f.c, w=f.w, h=f.h;
    if(w<40||h<40){c.clearRect(0,0,Math.max(w,1),Math.max(h,1));return;}
    c.clearRect(0,0,w,h);
    var t=tur?Number(tur.value)/100:0.85;
    var narrow=w<520;

    /* الخلية الكبيرة */
    var cw=Math.min(w*(narrow?0.86:0.58), 470), ch=Math.min(h*0.66, 260);
    var cxx=narrow?w/2:w*0.62, cyy=h*0.46;
    var x0=cxx-cw/2, y0=cyy-ch/2;

    /* الجدار الخلوي */
    c.fillStyle=isLight()?"#cfe3cf":"#1d3a2c";
    roundRect(c,x0,y0,cw,ch,16); c.fill();
    c.strokeStyle=isLight()?"#5f8f6a":"#4d8a63"; c.lineWidth=3; c.stroke();
    /* السيتوبلازم */
    var inset=10;
    c.fillStyle=isLight()?"#f2f8f2":"#12261d";
    roundRect(c,x0+inset,y0+inset,cw-inset*2,ch-inset*2,12); c.fill();

    /* الغشاء البلازمي: بيبعد عن الجدار لما الماء يقل */
    var shrink=t*14;
    var mx=x0+inset+shrink, my=y0+inset+shrink,
        mw=cw-inset*2-shrink*2, mh=ch-inset*2-shrink*2;
    c.fillStyle=isLight()?"rgba(120,180,220,.30)":"rgba(90,160,220,.16)";
    roundRect(c,mx,my,mw,mh,10); c.fill();
    c.strokeStyle=isLight()?"#4f7fa8":"#79b6e8"; c.lineWidth=2.4; c.stroke();

    /* الفجوة العصارية */
    var vw=mw*0.56, vh=mh*0.58;
    c.fillStyle=isLight()?"rgba(90,150,210,.35)":"rgba(90,160,230,.30)";
    roundRect(c,cxx-vw/2,cyy-vh/2+4,vw,vh,10); c.fill();
    c.strokeStyle=isLight()?"#3f6f9c":"#5f9fd8"; c.lineWidth=1.6; c.stroke();
    txt(c,siteT("الفجوة العصارية"),cxx,cyy+4,11,isLight()?"#2f5f8a":"#9fd0f5","center","bold");

    /* النواة */
    c.beginPath(); c.arc(x0+cw*0.24,y0+ch*0.72,Math.min(mw,mh)*0.10,0,Math.PI*2);
    c.fillStyle=isLight()?"#c9b6e6":"#6b4f9c"; c.fill();
    c.strokeStyle=isLight()?"#8a76b8":"#a48fd6"; c.lineWidth=1.6; c.stroke();
    txt(c,siteT("النواة"),x0+cw*0.24,y0+ch*0.72,9,"#fff","center","bold");

    /* البلاستيدات */
    for(var i=0;i<4;i++){
      c.beginPath();
      c.ellipse(x0+cw*0.80-i*7, y0+ch*0.28+i*20, 9,5, -0.5,0,Math.PI*2);
      c.fillStyle=isLight()?"#8fc48f":"#3f8a5c"; c.fill();
    }

    /* سهم الماء */
    var inFlow=t>0.5;
    var ax = inFlow? x0-26 : x0-26;
    var ay1 = cyy-18, ay2 = cyy+18;
    line(c,ax,ay1,x0-8,cyy,"#5fb6ff",2.4,[5,4]);
    arrowHead(c,x0-8,cyy,0,7,"#5fb6ff");
    txt(c,inFlow?"الماء داخل":"الماء خارج",ax-2,cyy+34,10.5,"#5fb6ff","center");

    /* الخلايا الصغيرة على اليسار */
    if(!narrow){
      var sx=w*0.20, sy1=h*0.30, sy2=h*0.66;
      function smallCell(cx2,cy2,label,thickCorners,dead){
        var s=54;
        c.fillStyle=isLight()?"#e9f1ea":"#132a20";
        roundRect(c,cx2-s/2,cy2-s/2,s,s,10); c.fill();
        c.strokeStyle=isLight()?"#4d7d5c":"#3f7a55"; c.lineWidth=dead?5:3; c.stroke();
        if(thickCorners){
          c.fillStyle=isLight()?"#7fae8a":"#3f7a55";
          [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(p){
            c.beginPath();
            c.arc(cx2+p[0]*(s/2-6),cy2+p[1]*(s/2-6),9,0,Math.PI*2); c.fill();
          });
        }
        if(!dead){
          c.beginPath(); c.arc(cx2,cy2,10,0,Math.PI*2);
          c.fillStyle=isLight()?"#c9b6e6":"#6b4f9c"; c.fill();
        }
        txt(c,siteT(label),cx2,cy2+s/2+14,10.5,dimInk(),"center","bold");
      }
      smallCell(sx,sy1,"كولنشيما (حية ومرنة)",true,false);
      smallCell(sx,sy2,"سكلرنشيما (ميتة وصلبة)",false,true);
    }

    /* القراءات */
    var st,kind,eff;
    if(t>=0.6){st="ممتلئة";kind="فسيولوجية";eff="قائمة";}
    else if(t>=0.25){st="مرتخية";kind="فسيولوجية ضعيفة";eff="متدلية";}
    else {st="منكمشة (انكماش بلازمي)";kind="تركيبية فقط";eff="ذابلة";}
    var set=function(id,v){var el=document.getElementById(id); if(el) el.textContent=v;};
    set("turgorPressure",t.toFixed(2));
    set("turgorState",st); set("turgorKind",kind); set("turgorEffect",eff);
    if(turOut) turOut.textContent=Math.round(t*100)+"%";
  }
  if(tur) tur.addEventListener("input",drawPlant);

  MODS.motion={
    show:function(){
      drawMuscle(); drawSkeleton(); drawPlant();
      var b=BONES[boneKey];
      var set=function(id,v){var el=document.getElementById(id); if(el) el.textContent=v;};
      if(b){set("boneRole",b.role);}
    },
    resize:function(){drawMuscle(); drawSkeleton(); drawPlant();}
  };
})();
})();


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
function roundRect(c,x,y,w,h,r){
  if(!(w>0)||!(h>0)) return;
  r=Math.max(0,Math.min(r,w/2,h/2)); c.beginPath();
  c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r);
  c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath();
}
function line(c,x1,y1,x2,y2,color,width,dash){
  c.save(); c.beginPath(); c.strokeStyle=color||"#5b6b80"; c.lineWidth=width||1;
  if(dash) c.setLineDash(dash);
  c.moveTo(x1,y1); c.lineTo(x2,y2); c.stroke(); c.restore();
}
function arrowHead(c,x,y,angle,size,color){
  c.save(); c.translate(x,y); c.rotate(angle);
  c.beginPath(); c.moveTo(0,0); c.lineTo(-size,-size*0.55); c.lineTo(-size,size*0.55);
  c.closePath(); c.fillStyle=color||"#8b9ab0"; c.fill(); c.restore();
}
function isLight(){return document.body.classList.contains("light-mode");}
function ink(){return isLight()?"#26364a":"#dbe4f0";}
function dimInk(){return isLight()?"#5c6d81":"#9fb0c4";}
function gridInk(){return isLight()?"#d3dce8":"#26354a";}

/* ===================== الفصل الثاني: التنسيق الهرموني ===================== */
(function(){
  var GLANDS={
    pituitary:{
      name:"النخامية", target:"عدة غدد وأعضاء", short:"عدة أعضاء",
      note:"النخامية بتسمى سيدة الغدد، لأن هرموناتها المنشطة بتتحكم في الدرقية والكظرية والمناسل. أي خلل فيها بيبان على الغدد اللي تحتها.",
      x:.5,y:.075,
      rows:[
        ["هرمون النمو GH","العظام والعضلات والكبد","نمو الجسم واستطالة العظام","قزامة في الأطفال","عملقة قبل البلوغ، وضخامة الأطراف بعده"],
        ["TSH المنشط للدرقية","الغدة الدرقية","ينشط إفراز الثيروكسين","قصور الدرقية","تضخم الغدة الدرقية"],
        ["ACTH المنشط للكظرية","قشرة الكظرية","ينشط إفراز الكورتيزول","ضعف الاستجابة للإجهاد","زيادة الكورتيزول"],
        ["FSH و LH","المناسل","نمو الحويصلات والإباضة، وإفراز التستوستيرون","تأخر البلوغ وضعف التكاثر","بلوغ مبكر"],
        ["ADH المضاد للإدرار","الكلى","إعادة امتصاص الماء في الأنابيب","زيادة إدرار البول","احتباس الماء"]
      ]
    },
    thyroid:{
      name:"الدرقية", target:"جميع خلايا الجسم", short:"كل الخلايا",
      note:"الدرقية محتاجة يود عشان تصنع الثيروكسين، وهرمونها هو المنظم الرئيسي لمعدل الأيض في الجسم كله.",
      x:.5,y:.185,
      rows:[
        ["الثيروكسين T4 و T3","جميع خلايا الجسم","تنظيم معدل الأيض والنمو وتطور المخ","قصر القامة وضعف النمو، وقصور الدرقية","زيادة معدل الأيض وفقد الوزن وزيادة ضربات القلب"],
        ["الكالسيتونين","العظام","يقلل الكالسيوم في الدم بترسيبه في العظام","قلة ترسيب الكالسيوم في العظام","انخفاض الكالسيوم في الدم"]
      ]
    },
    parathyroid:{
      name:"الجاردرقية", target:"العظام والكلى والأمعاء", short:"العظام والكلى",
      note:"الجاردرقية أربع غدد صغيرة على سطح الدرقية، وشغلها عكس الكالسيتونين: بترفع الكالسيوم في الدم.",
      x:.56,y:.205,
      rows:[
        ["الباراثورمون PTH","العظام والكلى والأمعاء","يرفع الكالسيوم في الدم بسحبه من العظام وزيادة امتصاصه","تكزز عضلي وانخفاض الكالسيوم","لين العظام وارتفاع الكالسيوم"]
      ]
    },
    adrenal:{
      name:"الكظرية", target:"الكبد والكلى والأوعية", short:"الكبد والكلى",
      note:"الكظرية ليها قشرة ونخاع. القشرة بتفرز الكورتيزول والألدوستيرون، والنخاع بيفرز الأدرينالين في لحظات الطوارئ.",
      x:.42,y:.40,
      rows:[
        ["الكورتيزول","الكبد والعضلات","يرفع سكر الدم ويقاوم الالتهاب","مرض أديسون (ضعف وإجهاد)","متلازمة كوشينج (زيادة الوزن وضعف العضلات)"],
        ["الألدوستيرون","الكلى","يزيد إعادة امتصاص الصوديوم والبوتاسيوم","فقد الصوديوم وهبوط الضغط","ارتفاع ضغط الدم"],
        ["الأدرينالين","القلب والرئتين والعضلات","يزيد ضربات القلب وسكر الدم ويوسع الشعب","ضعف الاستجابة للطوارئ","زيادة الضغط والقلق"]
      ]
    },
    pancreas:{
      name:"البنكرياس", target:"الكبد والعضلات والدهون", short:"الكبد والخلايا",
      note:"البنكرياس غدة مزدوجة: جزء خارجي بيفرز إنزيمات هضمية، وجزر لانجرهانز بتفرز هرمونات تنظيم السكر.",
      x:.5,y:.465,
      rows:[
        ["الإنسولين (خلايا بيتا)","الكبد والعضلات والدهون","يدخل الجلوكوز للخلايا فيقل سكر الدم","السكري وارتفاع سكر الدم","انخفاض سكر الدم"],
        ["الجلوكاجون (خلايا ألفا)","الكبد","يحلل الجليكوجين فيرفع سكر الدم","انخفاض سكر الدم","ارتفاع سكر الدم"]
      ]
    },
    gonads:{
      name:"المناسل", target:"الأعضاء التناسلية والجسم", short:"الأعضاء التناسلية",
      note:"المناسل هي الخصيتان في الذكر والمبيضان في الأنثى، وهرموناتها مسؤولة عن الصفات الجنسية الثانوية والتكاثر.",
      x:.5,y:.60,
      rows:[
        ["التستوستيرون (الخصية)","الأعضاء التناسلية والعضلات","الصفات الجنسية الذكرية وإنتاج الحيوانات المنوية","ضعف الصفات الذكرية","بلوغ مبكر"],
        ["الإستروجين (المبيض)","الرحم والغدد اللبنية","الصفات الجنسية الأنثوية وبناء بطانة الرحم","ضعف الصفات الأنثوية واضطراب الدورة","اضطراب الدورة"],
        ["البروجسترون (الجسم الأصفر)","الرحم","يثبت بطانة الرحم ويحافظ على الحمل","سقوط البطانة (حيض)","احتباس البطانة"]
      ]
    }
  };
  var PH={
    auxin:{name:"الأوكسينات",where:"القمم النامية للساق والجذور، وتتكون في الأوراق الصغيرة.",effect:"استطالة الخلايا، وبتسبب الانتحاء الضوئي والانتحاء الجذري.",use:"الاستخدام: تجذير العقل، ومنع سقوط الثمار، وإنتاج ثمار بلا بذور."},
    gibberellin:{name:"الجبريلينات",where:"البذور النامية والأجنة والأوراق.",effect:"استطالة الساق وكسر سكون البذور وتحفيز الإنبات والإزهار.",use:"الاستخدام: تسريع الإنبات وتكبير حبة العنب."},
    cytokinin:{name:"السيتوكينينات",where:"الجذور بشكل أساسي، وبتنتقل للساق.",effect:"انقسام الخلايا وتأخير الشيخوخة والحفاظ على اللون الأخضر.",use:"الاستخدام: إطالة عمر الأوراق بعد الحصاد."},
    ethylene:{name:"الإثيلين",where:"كل أجزاء النبات، وبيزيد في الثمار الناضجة.",effect:"نضج الثمار وسقوط الأوراق والأزهار.",use:"الاستخدام: إنضاج الموز والطماطم صناعيًا."},
    abscisic:{name:"حمض الأبسيسيك",where:"الأوراق والجذور والبذور.",effect:"إغلاق الثغور وسكون البذور، وبيسمى هرمون الإجهاد.",use:"الاستخدام: فهم استجابة النبات للجفاف."}
  };
  var glandKey="pituitary", phKey="auxin";

  var gc=document.getElementById("glandCanvas");
  function drawGland(){
    if(!gc) return;
    var f=fit(gc), c=f.c, w=f.w, h=f.h;
    if(w<40||h<40){c.clearRect(0,0,Math.max(w,1),Math.max(h,1));return;}
    c.clearRect(0,0,w,h);
    var H=Math.min(h*0.88, 460), top=(h-H)/2, cx=w*0.5;
    var Y=function(v){return top+v*H;};
    var body=isLight()?"#dbe3ee":"#16233a", bodyLine=isLight()?"#9fb0c4":"#3c5273";
    function taper(pts,widths){
      var p=pts, wd=widths, i, n=p.length;
      c.beginPath();
      for(i=0;i<n;i++){
        var dx=(i<n-1?p[i+1][0]-p[i][0]:p[i][0]-p[i-1][0]);
        var dy=(i<n-1?p[i+1][1]-p[i][1]:p[i][1]-p[i-1][1]);
        var l=Math.hypot(dx,dy)||1, nx=-dy/l, ny=dx/l;
        var px=p[i][0]+nx*wd[i]/2, py=p[i][1]+ny*wd[i]/2;
        if(i) c.lineTo(px,py); else c.moveTo(px,py);
      }
      for(i=n-1;i>=0;i--){
        var dx2=(i<n-1?p[i+1][0]-p[i][0]:p[i][0]-p[i-1][0]);
        var dy2=(i<n-1?p[i+1][1]-p[i][1]:p[i][1]-p[i-1][1]);
        var l2=Math.hypot(dx2,dy2)||1, nx2=dy2/l2, ny2=-dx2/l2;
        c.lineTo(p[i][0]+nx2*wd[i]/2,p[i][1]+ny2*wd[i]/2);
      }
      c.closePath();
      c.fill(); c.stroke();
    }
    /* الرأس والرقبة */
    c.fillStyle=body; c.strokeStyle=bodyLine; c.lineWidth=2;
    c.beginPath(); c.ellipse(cx,Y(.065),H*.045,H*.058,0,0,Math.PI*2); c.fill(); c.stroke();
    c.beginPath();
    c.moveTo(cx-H*.018,Y(.118)); c.lineTo(cx+H*.018,Y(.118));
    c.lineTo(cx+H*.024,Y(.150)); c.lineTo(cx-H*.024,Y(.150)); c.closePath();
    c.fill(); c.stroke();
    /* الجذع */
    c.beginPath();
    c.moveTo(cx-H*.028,Y(.148));
    c.bezierCurveTo(cx-H*.080,Y(.158),cx-H*.092,Y(.185),cx-H*.088,Y(.215));
    c.bezierCurveTo(cx-H*.084,Y(.250),cx-H*.072,Y(.270),cx-H*.070,Y(.300));
    c.bezierCurveTo(cx-H*.068,Y(.340),cx-H*.078,Y(.380),cx-H*.076,Y(.420));
    c.bezierCurveTo(cx-H*.074,Y(.445),cx-H*.055,Y(.458),cx,Y(.460));
    c.bezierCurveTo(cx+H*.055,Y(.458),cx+H*.074,Y(.445),cx+H*.076,Y(.420));
    c.bezierCurveTo(cx+H*.078,Y(.380),cx+H*.068,Y(.340),cx+H*.070,Y(.300));
    c.bezierCurveTo(cx+H*.072,Y(.270),cx+H*.084,Y(.250),cx+H*.088,Y(.215));
    c.bezierCurveTo(cx+H*.092,Y(.185),cx+H*.080,Y(.158),cx+H*.028,Y(.148));
    c.closePath(); c.fill(); c.stroke();
    /* الذراعان والساقان */
    [1,-1].forEach(function(sg){
      taper([[cx+sg*H*.078,Y(.172)],[cx+sg*H*.112,Y(.255)],[cx+sg*H*.126,Y(.335)],[cx+sg*H*.130,Y(.405)]],
            [H*.040,H*.032,H*.026,H*.020]);
      taper([[cx+sg*H*.040,Y(.455)],[cx+sg*H*.048,Y(.600)],[cx+sg*H*.050,Y(.730)],[cx+sg*H*.052,Y(.880)]],
            [H*.072,H*.056,H*.046,H*.030]);
    });
    /* الغدد */

    Object.keys(GLARDS).forEach(function(k){
      var g=GLARDS[k], on=(k===glandKey);
      var gx=cx+(g.x-.5)*H, gy=top+g.y*H;
      var r=on?H*.032:H*.020;
      c.beginPath(); c.arc(gx,gy,r,0,Math.PI*2);
      c.fillStyle=on?"#eac46e":"#8d713b"; c.fill();
      if(on){
        c.beginPath(); c.arc(gx,gy,r+8,0,Math.PI*2);
        c.strokeStyle="rgba(234,196,110,.55)"; c.lineWidth=2.5; c.stroke();
      }
      if(on){
        var lx=gx+(gx>cx?H*.10:-H*.10), align=gx>cx?"left":"right";
        c.font="bold 13px "+FONT;
        var tw=c.measureText(g.name).width;
        var bx=gx>cx?lx-8:lx-tw-8;
        c.fillStyle=isLight()?"rgba(255,255,255,.94)":"rgba(11,18,29,.9)";
        roundRect(c,bx,gy-14,tw+16,28,7); c.fill();
        c.strokeStyle="#c49b53"; c.lineWidth=1; c.stroke();
        txt(c,siteT(g.name),lx,gy,13,"#eac46e",align,"bold");
        line(c,gx,gy,lx,gy,"#c49b53",1,[3,3]);
      }
    });
    txt(c,siteT("اضغط على الغدة أو اختارها من القائمة"),w/2,h-16,11.5,dimInk(),"center");
  }
  var GLARDS=GLANDS;

  function renderGland(k){
    glandKey=k;
    var g=GLANDS[k]; if(!g) return;
    $$("#glandPills .pill").forEach(function(p){p.classList.toggle("on",p.getAttribute("data-gland")===k);});
    var tb=$("#hormoneTable tbody");
    if(tb){
      tb.innerHTML="";
      g.rows.forEach(function(r){
        var tr=document.createElement("tr");
        r.forEach(function(cell){var td=document.createElement("td"); td.textContent=cell; tr.appendChild(td);});
        tb.appendChild(tr);
      });
    }
    var set=function(id,v){var el=document.getElementById(id); if(el) el.textContent=v;};
    set("glandName",g.name); set("glandCount",String(g.rows.length)); set("glandTarget",g.short);
    updateSecretion();
    drawGland();
  }
  var secRange=document.getElementById("secretionRange");
  function updateSecretion(){
    var v=secRange?Number(secRange.value):50;
    var state= v<35?"نقص":(v>65?"زيادة":"طبيعي");
    var g=GLANDS[glandKey];
    var set=function(id,val){var el=document.getElementById(id); if(el) el.textContent=val;};
    set("glandState",state);
    if(secRange) set("secretionOut",state);
    var note=document.getElementById("secretionNote");
    if(note){
      if(v<35) note.innerHTML=siteT("<b>حالة نقص:</b> ")+siteT(g.rows[0][3]||"—")+siteT(". لو النقص في هرمون منشط من النخامية، الغدة اللي تحتها هي اللي بتتأثر.");
      else if(v>65) note.innerHTML=siteT("<b>حالة زيادة:</b> ")+siteT(g.rows[0][4]||"—")+siteT(". الزيادة بتقلل إفراز الهرمون المنشط من النخامية بالتغذية الراجعة السالبة.");
      else note.innerHTML=siteT("<b>إفراز طبيعي:</b> ")+g.note;
    }
  }
  if(secRange) secRange.addEventListener("input",updateSecretion);
  $$("#glandPills .pill").forEach(function(p){
    p.addEventListener("click",function(){renderGland(p.getAttribute("data-gland"));});
  });
  if(gc){
    gc.addEventListener("click",function(e){
      var r=gc.getBoundingClientRect();
      var x=e.clientX-r.left, y=e.clientY-r.top;
      var H=Math.min(r.height*0.88,460), top=(r.height-H)/2, cx=r.width*0.5;
      var best=null,bd=1e9;
      Object.keys(GLARDS).forEach(function(k){
        var g=GLARDS[k], gx=cx+(g.x-.5)*H, gy=top+g.y*H;
        var d=Math.hypot(gx-x,gy-y);
        if(d<bd){bd=d;best=k;}
      });
      if(best && bd<H*0.07) renderGland(best);
    });
  }
  function renderPlantHorm(k){
    phKey=k;
    var d=PH[k]; if(!d) return;
    $$("#plantHormPills .pill").forEach(function(p){p.classList.toggle("on",p.getAttribute("data-ph")===k);});
    var set=function(id,v){var el=document.getElementById(id); if(el) el.textContent=v;};
    set("phName",d.name); set("phWhere",d.where); set("phEffect",d.effect); set("phUse",d.use);
  }
  $$("#plantHormPills .pill").forEach(function(p){
    p.addEventListener("click",function(){renderPlantHorm(p.getAttribute("data-ph"));});
  });

  var started=false;
  MODS.hormones={
    show:function(){
      if(!started){ started=true; renderGland(glandKey); renderPlantHorm(phKey); }
      drawGland();
    },
    resize:drawGland
  };
})();

/* ===================== الفصل الثالث: التكاثر ===================== */
(function(){
  var CURVES={
    fsh:[[1,55],[3,62],[6,45],[10,30],[12,28],[13,40],[14,48],[16,25],[20,18],[24,20],[28,35]],
    lh:[[1,20],[6,16],[10,14],[12,25],[13.5,95],[15,40],[17,18],[22,12],[26,14],[28,20]],
    est:[[1,25],[4,22],[8,40],[11,62],[13,88],[14,70],[16,32],[19,38],[21,46],[24,32],[27,18],[28,15]],
    prog:[[1,12],[5,8],[10,7],[13,9],[15,22],[18,45],[21,68],[24,58],[26,35],[28,12]]
  };
  var COLORS={fsh:"#7fb2ff",lh:"#eac46e",est:"#7fd8c8",prog:"#e88aa8"};
  var NAMES={fsh:"FSH",lh:"LH",est:"إستروجين",prog:"بروجسترون"};
  function series(pts){
    var out=[];
    for(var d=1;d<=28;d++){
      var v=0;
      for(var i=0;i<pts.length-1;i++){
        if(d>=pts[i][0] && d<=pts[i+1][0]){
          var t=(d-pts[i][0])/((pts[i+1][0]-pts[i][0])||1);
          v=pts[i][1]+(pts[i+1][1]-pts[i][1])*t;
          break;
        }
      }
      out.push(v);
    }
    /* تنعيم خفيف */
    var sm=out.slice();
    for(var j=1;j<27;j++) sm[j]=(out[j-1]+2*out[j]+out[j+1])/4;
    return sm;
  }
  var S={fsh:series(CURVES.fsh),lh:series(CURVES.lh),est:series(CURVES.est),prog:series(CURVES.prog)};
  var day=14;
  var cc=document.getElementById("cycleCanvas");

  function events(d){
    var ov,ut;
    if(d<=5){ov="نمو حويصلات جديدة تحت تأثير FSH";ut="تساقط بطانة الرحم (الحيض) بسبب انخفاض الإستروجين والبروجسترون";}
    else if(d<=12){ov="حويصلة جراف بتكبر وتفرز إستروجين متزايد";ut="إعادة بناء البطانة وزيادة سمكها";}
    else if(d===13){ov="الحويصلة ناضجة، وارتفاع مفاجئ في LH";ut="البطانة في أقصى سمك قبل الإباضة";}
    else if(d===14){ov="الإباضة: انفجار الحويصلة وخروج البويضة";ut="البطانة جاهزة لاستقبال البويضة الملقحة";}
    else if(d<=21){ov="الجسم الأصفر بيفرز بروجسترون وإستروجين";ut="البطانة بتثخن أكتر وتفرز مواد غذائية للجنين";}
    else if(d<=27){ov="الجسم الأصفر بيتحلل ويقل البروجسترون";ut="البطانة بتبدأ ترتخي استعدادًا للتساقط";}
    else {ov="انتهاء الجسم الأصفر، والبروجسترون في أقل مستوى";ut="البطانة جاهزة للتساقط وبداية دورة جديدة";}
    return {ov:ov,ut:ut};
  }

  function drawCycle(){
    if(!cc) return;
    var f=fit(cc), c=f.c, w=f.w, h=f.h;
    if(w<40||h<40){c.clearRect(0,0,Math.max(w,1),Math.max(h,1));return;}
    c.clearRect(0,0,w,h);
    var m={l:44,r:16,t:38,b:32};
    var pw=w-m.l-m.r, ph=h-m.t-m.b;
    var X=function(d){return m.l+(d-1)/27*pw;};
    var Y=function(v){return m.t+ph-(v/100)*ph;};

    /* خلفية المراحل */
    c.fillStyle=isLight()?"rgba(232,138,168,.10)":"rgba(232,138,168,.07)";
    c.fillRect(X(1),m.t,X(5)-X(1),ph);
    c.fillStyle=isLight()?"rgba(127,216,200,.08)":"rgba(127,216,200,.05)";
    c.fillRect(X(15),m.t,X(28)-X(15),ph);
    txt(c,siteT("حيض"),X(3),m.t+12,10.5,"#e88aa8","center","bold");
    txt(c,siteT("مرحلة الجسم الأصفر"),X(21.5),m.t+12,10.5,"#7fd8c8","center","bold");

    /* المحاور */
    line(c,m.l,m.t,m.l,m.t+ph,gridInk(),1.4);
    line(c,m.l,m.t+ph,m.l+pw,m.t+ph,gridInk(),1.4);
    for(var v=0;v<=100;v+=25){
      line(c,m.l,Y(v),m.l+pw,Y(v),gridInk(),1,[3,4]);
      txt(c,String(v),m.l-8,Y(v),10,dimInk(),"right");
    }
    for(var d=1;d<=28;d+=3){
      txt(c,String(d),X(d),m.t+ph+14,10,dimInk(),"center");
    }
    txt(c,siteT("اليوم"),m.l+pw/2,m.t+ph+28,10.5,dimInk(),"center");

    /* خط الإباضة */
    line(c,X(14),m.t,X(14),m.t+ph,"#eac46e",1.6,[5,4]);
    txt(c,siteT("الإباضة (14)"),X(14),m.t-12,11,"#eac46e","center","bold");

    /* المنحنيات */
    Object.keys(S).forEach(function(k){
      c.beginPath();
      c.strokeStyle=COLORS[k]; c.lineWidth=2.6; c.lineJoin="round";
      S[k].forEach(function(v,i){
        var x=X(i+1), y=Y(v);
        if(i===0) c.moveTo(x,y); else c.lineTo(x,y);
      });
      c.stroke();
    });

    /* المؤشر */
    var cxp=X(day);
    line(c,cxp,m.t,cxp,m.t+ph,isLight()?"#1b2735":"#ffffff",1.6);
    Object.keys(S).forEach(function(k){
      var v=S[k][day-1];
      c.beginPath(); c.arc(cxp,Y(v),4.5,0,Math.PI*2);
      c.fillStyle=COLORS[k]; c.fill();
      c.strokeStyle=isLight()?"#fff":"#0b121d"; c.lineWidth=1.6; c.stroke();
    });

    /* مفتاح الرسم */
    var lx=m.l+6, ly=h-14;
    Object.keys(S).forEach(function(k){
      c.beginPath(); c.arc(lx,ly,4,0,Math.PI*2); c.fillStyle=COLORS[k]; c.fill();
      c.font="11px "+FONT; c.fillStyle=dimInk(); c.textAlign="left"; c.textBaseline="middle";
      c.fillText(siteT(NAMES[k]),lx+8,ly);
      lx+=c.measureText(siteT(NAMES[k])).width+28;
    });
  }

  function updateCycle(){
    var set=function(id,v){var el=document.getElementById(id); if(el) el.textContent=v;};
    set("cFsh",Math.round(S.fsh[day-1])+siteT(" وحدة نسبية"));
    set("cLh",Math.round(S.lh[day-1])+siteT(" وحدة نسبية"));
    set("cEst",Math.round(S.est[day-1])+siteT(" وحدة نسبية"));
    set("cProg",Math.round(S.prog[day-1])+siteT(" وحدة نسبية"));
    var e=events(day);
    set("ovaryEvent",e.ov); set("uterusEvent",e.ut);
    var out=document.getElementById("cycleDayOut");
    if(out) out.textContent=String(day);
    drawCycle();
  }
  var dayRange=document.getElementById("cycleDay");
  if(dayRange){
    dayRange.addEventListener("input",function(){stopCycle(); day=Number(dayRange.value); updateCycle();});
    day=Number(dayRange.value);
  }
  $$("[data-cycle-day]").forEach(function(b){
    b.addEventListener("click",function(){
      stopCycle(); day=Number(b.getAttribute("data-cycle-day"));
      if(dayRange) dayRange.value=String(day);
      updateCycle();
    });
  });
  var cycleTimer=null;
  function stopCycle(){
    if(cycleTimer){clearInterval(cycleTimer); cycleTimer=null;}
    var b=document.getElementById("cyclePlay");
    if(b) b.textContent="▶ شغّل الدورة";
  }
  var cyclePlay=document.getElementById("cyclePlay");
  if(cyclePlay){
    cyclePlay.addEventListener("click",function(){
      if(cycleTimer){stopCycle(); return;}
      cyclePlay.textContent="⏸ إيقاف";
      cycleTimer=setInterval(function(){
        day=day>=28?1:day+1;
        if(dayRange) dayRange.value=String(day);
        updateCycle();
      },420);
    });
  }

  /* --- تكوين الجنين --- */
  var EMB=[
    {name:"الإخصاب",cells:"1",place:"قناة فالوب",time:"الساعة الأولى",
     text:"الحيوان المنوي بيدخل البويضة، وبتتحد نواتيهما فتتكون الزيجوت. عدد الكروموسومات بيرجع 46 بعد ما كان 23 في كل مشيج.",
     note:"البويضة بتتلقح في الثلث العلوي من قناة فالوب، مش في الرحم."},
    {name:"الانقسام (التفلج)",cells:"2 ثم 4 ثم 8",place:"قناة فالوب",time:"من 12 لـ 72 ساعة",
     text:"الزيجوت بيبدأ ينقسم انقسامًا ميتوزيًا، وعدد الخلايا بيزيد، لكن الحجم الكلي ما بيكبرش لأن الخلايا بتتقسم جوه غلاف البويضة.",
     note:"انقسام ميتوزي، وعدد الكروموسومات في كل خلية لسه 46."},
    {name:"التوتة (Morula)",cells:"16 – 32",place:"قناة فالوب ← الرحم",time:"حوالي 3 – 4 أيام",
     text:"الخلايا بتتجمع في كتلة مصمتة شكلها زي التوتة، وبتفضل تتحرك ناحية الرحم.",
     note:"تسميتها من شكلها، وهي لسه كتلة من غير تجويف."},
    {name:"الكيس الأريمة (Blastocyst)",cells:"حوالي 100",place:"الرحم",time:"حوالي 5 أيام",
     text:"بيظهر تجويف داخلي، والخلايا بتتقسم لمجموعة داخلية هتكوّن الجنين، ومجموعة محيطة هتكوّن المشيمة.",
     note:"أول مرة بيبان فيها تمايز واضح بين خلايا هتكوّن الجنين وخلايا هتكوّن المشيمة."},
    {name:"الانغماس (Implantation)",cells:"الكيس الأريمة",place:"بطانة الرحم",time:"حوالي 6 – 7 أيام",
     text:"الكيس بيلتصق ببطانة الرحم وينغمس فيها، وبيبدأ إفراز هرمون الحمل HCG اللي بيحافظ على الجسم الأصفر والبروجسترون.",
     note:"من غير انغماس مفيش حمل، لأن الجنين محتاج الغذاء من بطانة الرحم."}
  ];
  var ei=0;
  var ec=document.getElementById("embryoCanvas");
  function drawEmbryo(){
    if(!ec) return;
    var f=fit(ec), c=f.c, w=f.w, h=f.h;
    if(w<40||h<40){c.clearRect(0,0,Math.max(w,1),Math.max(h,1));return;}
    c.clearRect(0,0,w,h);
    var st=EMB[ei];
    var narrow=w<520;

    /* قناة فالوب والرحم */
    c.strokeStyle=isLight()?"#d3dce8":"#2c3d52"; c.lineWidth=narrow?14:20; c.lineCap="round";
    c.beginPath();
    c.moveTo(w*0.08,h*0.28);
    c.bezierCurveTo(w*0.3,h*0.16,w*0.42,h*0.3,w*0.52,h*0.34);
    c.stroke();
    /* الرحم */
    c.fillStyle=isLight()?"#e8eef6":"#101a29";
    c.strokeStyle=isLight()?"#c3cfdd":"#33465d"; c.lineWidth=2;
    var ux=w*0.62, uy=h*0.55, uw=Math.min(w*0.30,240), uh=h*0.52;
    roundRect(c,ux-uw/2,uy-uh/2,uw,uh,26); c.fill(); c.stroke();
    /* بطانة الرحم */
    c.fillStyle=isLight()?"rgba(232,138,168,.28)":"rgba(232,138,168,.20)";
    roundRect(c,ux-uw/2+7,uy-uh/2+7,uw-14,uh-14,20); c.fill();
    txt(c,siteT("الرحم"),ux,uy+uh/2-16,11,dimInk(),"center","bold");

    var eggX, eggY, cells=1;
    if(ei===0){ eggX=w*0.30; eggY=h*0.30; }
    else if(ei<=2){ eggX=w*0.30+ei*w*0.03; eggY=h*0.30+ei*h*0.03; }
    else if(ei===3){ eggX=w*0.46; eggY=h*0.40; }
    else { eggX=ux; eggY=uy; }

    if(ei===0){
      /* بويضة + حيوانات منوية */
      c.beginPath(); c.arc(eggX,eggY,22,0,Math.PI*2);
      c.fillStyle=isLight()?"#f6e2c9":"#3a2f22"; c.fill();
      c.strokeStyle="#eac46e"; c.lineWidth=2.5; c.stroke();
      txt(c,siteT("البويضة"),eggX,eggY+36,10.5,dimInk(),"center","bold");
      for(var s=0;s<5;s++){
        var ang=Math.PI*(0.15+s*0.18);
        var sx=eggX+Math.cos(ang)*52, sy=eggY+Math.sin(ang)*40;
        line(c,sx,sy,eggX+Math.cos(ang)*24,eggY+Math.sin(ang)*20,"#7fb2ff",2);
        c.beginPath(); c.arc(sx,sy,4,0,Math.PI*2); c.fillStyle="#7fb2ff"; c.fill();
      }
      txt(c,siteT("حيوانات منوية"),eggX+50,eggY-52,10.5,"#7fb2ff","center","bold");
      line(c,eggX-30,eggY,eggX+30,eggY,"#eac46e",1.4,[4,3]);
    } else if(ei<=2){
      var n=ei===1?8:20, R=ei===1?20:30;
      for(var i=0;i<n;i++){
        var a=(i/n)*Math.PI*2, rr=R*(i%3===0?0.45:0.85);
        c.beginPath(); c.arc(eggX+Math.cos(a)*rr,eggY+Math.sin(a)*rr,ei===1?7:5.5,0,Math.PI*2);
        c.fillStyle=isLight()?"#cfe3f7":"#2f5f8a"; c.fill();
        c.strokeStyle=isLight()?"#7fa8c8":"#5f9fd8"; c.lineWidth=1.2; c.stroke();
      }
      txt(c,ei===1?"2 ← 4 ← 8 خلايا":"التوتة (كتلة مصمتة)",eggX,eggY+R+26,10.5,dimInk(),"center","bold");
    } else if(ei===3){
      c.beginPath(); c.arc(eggX,eggY,34,0,Math.PI*2);
      c.fillStyle=isLight()?"rgba(127,216,200,.25)":"rgba(127,216,200,.16)"; c.fill();
      c.strokeStyle="#7fd8c8"; c.lineWidth=2.4; c.stroke();
      for(var k=0;k<10;k++){
        var a2=(k/10)*Math.PI*2;
        c.beginPath(); c.arc(eggX+Math.cos(a2)*26,eggY+Math.sin(a2)*26,4.5,0,Math.PI*2);
        c.fillStyle=isLight()?"#4f8f7f":"#7fd8c8"; c.fill();
      }
      c.beginPath(); c.arc(eggX+7,eggY-6,10,0,Math.PI*2);
      c.fillStyle=isLight()?"#e8b45c":"#eac46e"; c.fill();
      txt(c,siteT("الكتلة الداخلية"),eggX+7,eggY+22,9.5,"#eac46e","center","bold");
      txt(c,siteT("الكيس الأريمة"),eggX,eggY-50,10.5,dimInk(),"center","bold");
    } else {
      c.beginPath(); c.arc(eggX,eggY,26,0,Math.PI*2);
      c.fillStyle=isLight()?"rgba(127,216,200,.35)":"rgba(127,216,200,.22)"; c.fill();
      c.strokeStyle="#7fd8c8"; c.lineWidth=2.6; c.stroke();
      txt(c,siteT("منغمس في البطانة"),eggX,eggY+42,10.5,"#7fd8c8","center","bold");
      line(c,eggX,eggY+26,eggX,eggY+34,"#7fd8c8",2);
    }

    var set=function(id,v){var el=document.getElementById(id); if(el) el.textContent=v;};
    set("embryoName",st.name); set("embryoText",st.text); set("embryoNote",st.note);
    set("embryoCells",st.cells); set("embryoPlace",st.place); set("embryoTime",st.time);
    set("embryoTag",siteT("المرحلة ")+(ei+1)+siteT(" من ")+EMB.length);
  }
  var ePrev=document.getElementById("embryoPrev"), eNext=document.getElementById("embryoNext");
  if(ePrev) ePrev.addEventListener("click",function(){ ei=(ei+EMB.length-1)%EMB.length; drawEmbryo(); });
  if(eNext) eNext.addEventListener("click",function(){ ei=(ei+1)%EMB.length; drawEmbryo(); });

  MODS.repro={
    show:function(){updateCycle(); drawEmbryo();},
    resize:function(){drawCycle(); drawEmbryo();}
  };
})();

/* ===================== الفصل الرابع: المناعة ===================== */
(function(){
  var STEPS=[
    {name:"دخول الميكروب",kind:"اختراق خطوط الدفاع الأولى",
     text:"الميكروب بيدخل من جرح أو أغشية مخاطية، ويكسر الحواجز الطبيعية زي الجلد والأغشية المخاطية. أول ما يدخل، خلايا الجسم بتتعرف على مكوناته (الأنتيجين).",
     cells:"خلايا النسيج",agent:"أنتيجين",memory:"لا"},
    {name:"الخلية البلعمية",kind:"مناعة طبيعية",
     text:"الخلية البلعمية بتبلع الميكروب وتهضمه، وبعدين بتعرض جزء من أنتيجينه على سطحها (عرض الأنتيجين) عشان تنبه الخلايا التائية.",
     cells:"الخلية البلعمية",agent:"أنتيجين معروض",memory:"لا"},
    {name:"الخلية التائية المساعدة",kind:"بداية المناعة المكتسبة",
     text:"الخلية التائية المساعدة بتتعرف على الأنتيجين المعروض، وبتتنشط وتفرز مواد منشطة بتنبه الخلايا البائية والخلايا التائية القاتلة.",
     cells:"الخلية التائية المساعدة",agent:"سيتوكينات",memory:"لا"},
    {name:"الخلية البائية والخلايا البلازمية",kind:"مناعة مكتسبة",
     text:"الخلية البائية اللي اتنشطت بتتكاثر وبتتحول لخلايا بلازمية، والبلازمية هي المصنع اللي بيفرز الأجسام المضادة في الدم.",
     cells:"الخلايا البائية والبلازمية",agent:"أجسام مضادة",memory:"لا"},
    {name:"الأجسام المضادة",kind:"مناعة مكتسبة",
     text:"الجسم المضاد بيرتبط بالأنتيجين بشكل متخصص، فيعادله ويمنع إصابة الخلايا، ويسهّل بلعمته. ده اللي بيسمى معادلة الأنتيجين.",
     cells:"الأجسام المضادة والبلاعم",agent:"معادلة الأنتيجين",memory:"لا"},
    {name:"خلايا الذاكرة",kind:"مناعة مكتسبة بذاكرة",
     text:"جزء من الخلايا التائية والبائية بيفضل كخلايا ذاكرة. لو نفس الميكروب دخل تاني، الاستجابة بتكون أسرع وأقوى، وده أساس عمل التحصين.",
     cells:"خلايا ذاكرة T و B",agent:"استجابة ثانوية",memory:"نعم"}
  ];
  var si=0;
  var ic=document.getElementById("immuneCanvas");

  function cell(c,x,y,r,fill,stroke,label,fs){
    var g=c.createRadialGradient(x-r*0.35,y-r*0.4,r*0.1,x,y,r);
    g.addColorStop(0,isLight()?"#ffffff":fill);
    g.addColorStop(1,fill);
    c.beginPath(); c.arc(x,y,r,0,Math.PI*2);
    c.fillStyle=g; c.fill();
    c.strokeStyle=stroke; c.lineWidth=2.2; c.stroke();
    c.beginPath(); c.arc(x,y,r-3.5,0,Math.PI*2);
    c.strokeStyle=stroke; c.globalAlpha=.35; c.lineWidth=1.2; c.stroke(); c.globalAlpha=1;
    c.beginPath(); c.arc(x+r*0.16,y+r*0.1,r*0.34,0,Math.PI*2);
    c.fillStyle=isLight()?"rgba(90,120,160,.20)":"rgba(120,170,220,.22)"; c.fill();
    c.strokeStyle=stroke; c.globalAlpha=.5; c.lineWidth=1; c.stroke(); c.globalAlpha=1;
    if(label) txt(c,siteT(label),x,y+r+13,fs||10,dimInk(),"center","bold");
  }
  function microbe(c,x,y,r){
    var g=c.createRadialGradient(x-r*0.35,y-r*0.45,r*0.15,x,y,r*1.15);
    g.addColorStop(0,isLight()?"#e88a86":"#c05a56");
    g.addColorStop(0.6,isLight()?"#c96b6b":"#8f3b3b");
    g.addColorStop(1,isLight()?"#a8464a":"#5e2226");
    /* جسم بكتيريا عصوية */
    c.save();
    c.beginPath();
    c.moveTo(x-r*0.95,y-r*0.42);
    c.quadraticCurveTo(x,y-r*0.78,x+r*0.95,y-r*0.42);
    c.quadraticCurveTo(x+r*1.15,y,x+r*0.95,y+r*0.42);
    c.quadraticCurveTo(x,y+r*0.78,x-r*0.95,y+r*0.42);
    c.quadraticCurveTo(x-r*1.15,y,x-r*0.95,y-r*0.42);
    c.closePath();
    c.fillStyle=g; c.fill();
    c.strokeStyle=isLight()?"#8c3b3b":"#ff9a9a"; c.lineWidth=1.4; c.stroke();
    /* محيط لامع */
    c.beginPath();
    c.ellipse(x-r*0.25,y-r*0.3,r*0.42,r*0.16,-0.5,0,Math.PI*2);
    c.fillStyle="rgba(255,255,255,.22)"; c.fill();
    /* أسواط */
    c.strokeStyle="rgba(255,154,154,.7)"; c.lineWidth=1.2;
    for(var i=0;i<3;i++){
      c.beginPath();
      c.moveTo(x-r*0.95,y-r*0.16+i*r*0.16);
      c.quadraticCurveTo(x-r*1.45,y-r*0.30+i*r*0.18,x-r*1.75,y-r*0.06+i*r*0.20);
      c.stroke();
    }
    c.restore();
  }
  function antibody(c,x,y,s,color){
    var col=color||"#eac46e";
    c.save(); c.translate(x,y); c.lineCap="round"; c.lineJoin="round";
    c.strokeStyle=col; c.lineWidth=Math.max(2.6,s*0.13);
    c.beginPath(); c.moveTo(0,0); c.lineTo(0,-s*0.52); c.stroke();
    c.beginPath(); c.moveTo(0,-s*0.52); c.lineTo(-s*0.42,-s*0.95); c.stroke();
    c.beginPath(); c.moveTo(0,-s*0.52); c.lineTo(s*0.42,-s*0.95); c.stroke();
    /* مناطق متغيرة عند الأطراف */
    c.fillStyle=col;
    [[-s*0.42,-s*0.95],[s*0.42,-s*0.95]].forEach(function(p){
      c.beginPath(); c.arc(p[0],p[1],Math.max(2.4,s*0.10),0,Math.PI*2); c.fill();
    });
    c.beginPath(); c.arc(0,-s*0.52,Math.max(2.2,s*0.08),0,Math.PI*2);
    c.fillStyle=isLight()?"#b98d3e":"#c49b43"; c.fill();
    c.restore();
  }

  function drawImmune(){
    if(!ic) return;
    var f=fit(ic), c=f.c, w=f.w, h=f.h;
    if(w<40||h<40){c.clearRect(0,0,Math.max(w,1),Math.max(h,1));return;}
    c.clearRect(0,0,w,h);
    var cx=w/2, cy=h/2;
    var sc=Math.max(0.85,Math.min(1.45,w/720));
    c.save(); c.translate(cx,cy); c.scale(sc,sc); c.translate(-cx,-cy);
    var tissue=isLight()?"#f2f6fa":"#0d1622";
    c.fillStyle=tissue;
    roundRect(c,10,10,w-20,h-20,14); c.fill();
    c.strokeStyle=isLight()?"#d3dce8":"#2c3d52"; c.lineWidth=1.5; c.stroke();

    /* جدار الأنسجة في الخطوة الأولى */
    if(si===0){
      c.fillStyle=isLight()?"#e3ebf3":"#16233a";
      c.fillRect(10,10,w-20,26);
      txt(c,siteT("الحواجز: الجلد والأغشية المخاطية"),cx,23,10.5,dimInk(),"center","bold");
      microbe(c,cx,cy,18);
      txt(c,siteT("ميكروب"),cx,cy+40,11,"#ff7373","center","bold");
      line(c,cx,10+30,cx,cy-22,"#ff7373",2,[5,4]);
      arrowHead(c,cx,cy-22,Math.PI/2,7,"#ff7373");
    }
    if(si===1){
      /* بلعمية بتبلع ميكروب */
      c.beginPath();
      c.arc(cx-40,cy,44,0,Math.PI*2);
      c.fillStyle=isLight()?"#dfe9f5":"#1c3049"; c.fill();
      c.strokeStyle="#7fb2ff"; c.lineWidth=2.4; c.stroke();
      microbe(c,cx-40,cy,13);
      txt(c,siteT("الخلية البلعمية"),cx-40,cy+62,11,"#7fb2ff","center","bold");
      /* عرض الأنتيجين */
      for(var i=0;i<4;i++){
        var a=-0.9+i*0.45;
        var px=cx-40+Math.cos(a)*44, py=cy+Math.sin(a)*44;
        c.beginPath(); c.arc(px,py,5,0,Math.PI*2);
        c.fillStyle="#eac46e"; c.fill();
      }
      txt(c,siteT("أنتيجين معروض على السطح"),cx+90,cy-20,10.5,"#eac46e","center","bold");
      line(c,cx+30,cy-14,cx+40,cy-18,"#eac46e",1.4,[3,3]);
    }
    if(si===2){
      cell(c,cx-90,cy,34,isLight()?"#e8eef8":"#1b2c44","#7fb2ff","البلعمية");
      cell(c,cx+40,cy,38,isLight()?"#e6f4ec":"#12302a","#7fd8c8","الخلية التائية المساعدة");
      for(var j=0;j<3;j++){
        c.beginPath(); c.arc(cx-30+j*10,cy-14+j*12,5,0,Math.PI*2);
        c.fillStyle="#eac46e"; c.fill();
      }
      txt(c,siteT("تعرف وتنشيط"),cx-20,cy-58,11,"#eac46e","center","bold");
      line(c,cx-56,cy,cx+2,cy,"#7fd8c8",2,[5,4]);
      arrowHead(c,cx+2,cy,0,7,"#7fd8c8");
    }
    if(si===3){
      cell(c,cx-110,cy-20,30,isLight()?"#e6f4ec":"#12302a","#7fd8c8","خلية B");
      cell(c,cx-20,cy+34,34,isLight()?"#f4ecd8":"#2a2312","#eac46e","خلية بلازمية");
      cell(c,cx+95,cy-14,26,isLight()?"#f4ecd8":"#2a2312","#eac46e","بلازمية");
      line(c,cx-80,cy-16,cx-48,cy+18,"#7fd8c8",2,[5,4]);
      arrowHead(c,cx-48,cy+18,0.8,7,"#7fd8c8");
      line(c,cx+8,cy+22,cx+70,cy-4,"#eac46e",2,[5,4]);
      arrowHead(c,cx+70,cy-4,-0.4,7,"#eac46e");
      for(var k=0;k<5;k++){ antibody(c,cx+95+(k%2)*16-8,cy+50+Math.floor(k/2)*18,14,"#eac46e"); }
      txt(c,siteT("إفراز الأجسام المضادة"),cx+95,cy+96,10.5,"#eac46e","center","bold");
    }
    if(si===4){
      for(var m=0;m<3;m++){ microbe(c,cx-100+m*90,cy-10,16); }
      for(var n=0;n<6;n++){
        var ax=cx-120+n*46, ay=cy+52+((n%2)?14:0);
        antibody(c,ax,ay,20,"#eac46e");
        line(c,ax,ay-20,cx-100+(n%3)*90,cy+4,"#eac46e",1.4,[3,3]);
      }
      txt(c,siteT("الأجسام المضادة بترتبط بالأنتيجين وتعادله"),cx,cy+112,11,"#eac46e","center","bold");
    }
    if(si===5){
      cell(c,cx-80,cy,34,isLight()?"#e6f4ec":"#12302a","#7fd8c8","ذاكرة T");
      cell(c,cx+30,cy,34,isLight()?"#f4ecd8":"#2a2312","#eac46e","ذاكرة B");
      txt(c,siteT("استجابة ثانوية أسرع وأقوى"),cx,cy+70,11.5,isLight()?"#176b50":"#54f0ae","center","bold");
      txt(c,siteT("لو نفس الميكروب دخل تاني، الخلايا دي بتشتغل في ساعات مش أيام"),cx,cy+92,10.5,dimInk(),"center");
    }

    c.restore();
    var st=STEPS[si];
    var set=function(id,v){var el=document.getElementById(id); if(el) el.textContent=v;};
    set("immuneName",st.name); set("immuneText",st.text); set("immuneKind",st.kind);
    set("immuneCells",st.cells); set("immuneAgent",st.agent); set("immuneMemory",st.memory);
    set("immuneStepNum",(si+1)+" / "+STEPS.length);
    set("immuneTag",siteT("الخطوة ")+(si+1)+siteT(" من ")+STEPS.length);
  }
  var ip=document.getElementById("immunePrev"), inx=document.getElementById("immuneNext"), ir=document.getElementById("immuneReset");
  if(ip) ip.addEventListener("click",function(){si=(si+STEPS.length-1)%STEPS.length; drawImmune();});
  if(inx) inx.addEventListener("click",function(){si=(si+1)%STEPS.length; drawImmune();});
  if(ir) ir.addEventListener("click",function(){si=0; drawImmune();});

  MODS.immune={
    show:drawImmune,
    resize:drawImmune
  };
})();
})();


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
function roundRect(c,x,y,w,h,r){
  if(!(w>0)||!(h>0)) return;
  r=Math.max(0,Math.min(r,w/2,h/2)); c.beginPath();
  c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r);
  c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath();
}
function line(c,x1,y1,x2,y2,color,width,dash){
  c.save(); c.beginPath(); c.strokeStyle=color||"#5b6b80"; c.lineWidth=width||1;
  if(dash) c.setLineDash(dash);
  c.moveTo(x1,y1); c.lineTo(x2,y2); c.stroke(); c.restore();
}
function arrowHead(c,x,y,angle,size,color){
  c.save(); c.translate(x,y); c.rotate(angle);
  c.beginPath(); c.moveTo(0,0); c.lineTo(-size,-size*0.55); c.lineTo(-size,size*0.55);
  c.closePath(); c.fillStyle=color||"#8b9ab0"; c.fill(); c.restore();
}
function isLight(){return document.body.classList.contains("light-mode");}
function ink(){return isLight()?"#26364a":"#dbe4f0";}
function dimInk(){return isLight()?"#5c6d81":"#9fb0c4";}
function gridInk(){return isLight()?"#d3dce8":"#26354a";}
function setText(id,v){var el=document.getElementById(id); if(el) el.textContent=v;}

/* ===== الشفرة الوراثية ===== */
var CODON_AR={
  F:"فينيل ألانين",L:"ليوسين",I:"أيزوليوسين",M:"ميثيونين",V:"فالين",S:"سيرين",
  P:"برولين",T:"ثريونين",A:"ألانين",Y:"تيروسين",H:"هيستيدين",Q:"جلوتامين",
  N:"أسباراجين",K:"ليسين",D:"أسبارتيك",E:"جلوتاميك",C:"سيستين",W:"تريبتوفان",
  R:"أرجينين",G:"جليسين","*":"توقف"
};
var CODONS={
  UUU:"F",UUC:"F",UUA:"L",UUG:"L",CUU:"L",CUC:"L",CUA:"L",CUG:"L",
  AUU:"I",AUC:"I",AUA:"I",AUG:"M",GUU:"V",GUC:"V",GUA:"V",GUG:"V",
  UCU:"S",UCC:"S",UCA:"S",UCG:"S",CCU:"P",CCC:"P",CCA:"P",CCG:"P",
  ACU:"T",ACC:"T",ACA:"T",ACG:"T",GCU:"A",GCC:"A",GCA:"A",GCG:"A",
  UAU:"Y",UAC:"Y",UAA:"*",UAG:"*",CAU:"H",CAC:"H",CAA:"Q",CAG:"Q",
  AAU:"N",AAC:"N",AAA:"K",AAG:"K",GAU:"D",GAC:"D",GAA:"E",GAG:"E",
  UGU:"C",UGC:"C",UGA:"*",UGG:"W",CGU:"R",CGC:"R",CGA:"R",CGG:"R",
  AGU:"S",AGC:"S",AGA:"R",AGG:"R",GGU:"G",GGC:"G",GGA:"G",GGG:"G"
};
function dnaToRna(seq){return seq.replace(/T/g,"U");}
function translate(seq){
  var rna=dnaToRna(seq), out=[];
  for(var i=0;i+3<=rna.length;i+=3){
    var cod=rna.substr(i,3);
    var aa=CODONS[cod]||"?";
    out.push({codon:cod,aa:aa,name:CODON_AR[aa]||"?",stop:aa==="*"});
    if(aa==="*") break;
  }
  return out;
}
var BASE_COLOR={A:"#7fb2ff",T:"#eac46e",U:"#eac46e",G:"#7fd8c8",C:"#e88aa8"};

/* ===================== الفصل الخامس: DNA ===================== */
(function(){
  var PAIRS=["AT","GC","TA","CG","AT","GC","GC","TA","AT","CG","AT","GC","TA","CG","AT","GC"];
  var hc=document.getElementById("helixCanvas");
  var spin=true, showBonds=true, phase=0, rafId=null;

  function drawHelix(){
    if(!hc) return;
    var f=fit(hc), c=f.c, w=f.w, h=f.h;
    if(w<40||h<40){c.clearRect(0,0,Math.max(w,1),Math.max(h,1));return;}
    c.clearRect(0,0,w,h);
    var cx=w/2, top=26, bottom=h-26, amp=Math.min(w*0.17,92);
    var n=PAIRS.length, step=(bottom-top)/n, K=0.62;
    var light=isLight();
    var strandA=light?"#3f7fd4":"#5b9bf0", strandA2=light?"#8ab8f0":"#a8cdfb";
    var strandB=light?"#c49b43":"#eac46e", strandB2=light?"#e6c882":"#f6dfa4";

    /* ظل أرضي خفيف */
    c.save();
    var gg=c.createLinearGradient(0,top,0,bottom);
    gg.addColorStop(0,"rgba(0,0,0,0)");
    gg.addColorStop(0.5,light?"rgba(120,140,170,.07)":"rgba(90,130,190,.07)");
    gg.addColorStop(1,"rgba(0,0,0,0)");
    c.fillStyle=gg; c.fillRect(cx-amp*1.35,top,amp*2.7,bottom-top);
    c.restore();

    function strandPath(sign,color,color2,offset){
      var pts=[];
      for(var y=top;y<=bottom;y+=2){
        var ang=phase+(y-top)/step*K+offset;
        pts.push([cx+amp*sign*Math.sin(ang),y,Math.cos(ang)]);
      }
      /* الجسم */
      c.save();
      c.lineJoin="round"; c.lineCap="round";
      c.beginPath();
      pts.forEach(function(p,i){ if(i)c.lineTo(p[0],p[1]); else c.moveTo(p[0],p[1]); });
      c.strokeStyle=color; c.lineWidth=7.5; c.stroke();
      c.strokeStyle=color2; c.lineWidth=2.2; c.globalAlpha=.75; c.stroke();
      c.restore();
    }
    strandPath(1,strandA,strandA2,0);
    strandPath(-1,strandB,strandB2,0);

    /* القواعد والروابط */
    for(var i=0;i<n;i++){
      var y=top+step*(i+0.5);
      var ang=phase+(y-top)/step*K;
      var sA=Math.sin(ang), sB=Math.sin(ang+Math.PI);
      var xA=cx+amp*sA, xB=cx+amp*sB;
      var zA=Math.cos(ang);
      var pair=PAIRS[i%PAIRS.length];
      var b1=pair[0], b2=pair[1];
      var bonds=(b1==="A"||b1==="T")?2:3;
      var alpha=0.5+0.5*Math.abs(zA);
      var len=Math.min(Math.abs(xA-xB)*0.33, 19);

      /* شريط القاعدة من العمود للداخل */
      c.save();
      c.globalAlpha=alpha;
      var dirA=xA<cx?1:-1, dirB=xB<cx?1:-1;
      c.lineCap="round";
      c.strokeStyle=BASE_COLOR[b1]||"#7fb2ff"; c.lineWidth=6;
      c.beginPath(); c.moveTo(xA,y); c.lineTo(xA+dirA*len,y); c.stroke();
      c.strokeStyle=BASE_COLOR[b2]||"#7fd8c8";
      c.beginPath(); c.moveTo(xB,y); c.lineTo(xB+dirB*len,y); c.stroke();
      /* الحروف */
      c.globalAlpha=alpha;
      txt(c,siteT(b1),xA+dirA*(len*0.55),y+0.5,10,"#08111c","center","bold");
      txt(c,siteT(b2),xB+dirB*(len*0.55),y+0.5,10,"#08111c","center","bold");
      /* الروابط الهيدروجينية */
      if(showBonds){
        var x1=xA+dirA*len, x2=xB+dirB*len;
        c.strokeStyle=light?"rgba(90,105,125,.55)":"rgba(150,170,195,.45)";
        c.lineWidth=1.5;
        for(var b=0;b<bonds;b++){
          var off=(b-(bonds-1)/2)*4.2;
          c.beginPath(); c.moveTo(x1,y+off); c.lineTo(x2,y+off); c.stroke();
        }
      }
      c.restore();
    }

    /* مفتاح */
    var lx=16, ly=20;
    [[(light?"#3f7fd4":"#5b9bf0"),"شريط السكر والفوسفات 1"],
     [(light?"#c49b43":"#eac46e"),"شريط السكر والفوسفات 2"]].forEach(function(it){
      c.beginPath(); c.roundRect? c.roundRect(lx,ly-4,16,8,4) : c.rect(lx,ly-4,16,8);
      c.fillStyle=it[0]; c.fill();
      txt(c,siteT(it[1]),lx+24,ly,11,dimInk(),"left");
      ly+=19;
    });
    c.beginPath(); c.arc(lx+8,ly,5,0,Math.PI*2); c.fillStyle=BASE_COLOR.A; c.fill();
    txt(c,siteT("A–T رابطتان هيدروجينيتان"),lx+24,ly,11,dimInk(),"left");
    ly+=19;
    c.beginPath(); c.arc(lx+8,ly,5,0,Math.PI*2); c.fillStyle=BASE_COLOR.G; c.fill();
    txt(c,siteT("G–C ثلاث روابط هيدروجينية"),lx+24,ly,11,dimInk(),"left");
  }
  function loop(){
    if(!spin) return;
    phase+=0.014;
    drawHelix();
    rafId=requestAnimationFrame(loop);
  }
  var spinBtn=document.getElementById("helixSpin");
  if(spinBtn) spinBtn.addEventListener("click",function(){
    spin=!spin;
    spinBtn.textContent=spin?"⏸ إيقاف الدوران":"▶ تشغيل الدوران";
    if(spin){ rafId=requestAnimationFrame(loop); } else if(rafId){ cancelAnimationFrame(rafId); }
  });
  var bondBtn=document.getElementById("helixToggleBonds");
  if(bondBtn) bondBtn.addEventListener("click",function(){ showBonds=!showBonds; drawHelix(); });

  /* --- التضاعف --- */
  var REPL=[
    {name:"فك اللولب",text:"إنزيم الهيليكيز بيكسر الروابط الهيدروجينية بين القاعدتين المتقابلتين، واللولب بيبدأ يفك من نقطة معينة اسمها نقطة الأصل.",
     enzyme:"الهيليكيز (Helicase)",mol:"1",strands:"ملتفان",old:"—"},
    {name:"فصل الشريطين",text:"الشريطان بينفصلوا وكل واحد بيبقى قالب مستقل. الشكل اللي بيتكون اسمه شوكة التضاعف، وكل شريط بيتمسك ببروتينات تثبيت.",
     enzyme:"بروتينات تثبيت الشريط",mol:"1",strands:"منفصلان",old:"—"},
    {name:"بناء الشريط الجديد",text:"إنزيم البوليميراز بيمشي على كل قالب ويضيف النيوكليوتيدات المكملة (A مع T، وG مع C) في اتجاه 5' → 3'.",
     enzyme:"بوليميراز DNA",mol:"1",strands:"قالب + شريط جديد",old:"شريط واحد في كل قالب"},
    {name:"النتيجة نصف المحافظة",text:"جزيئين متطابقين، كل واحد فيه شريط قديم (محفوظ) وشريط جديد. الجزء المحفوظ هو نص الجزيء، عشان كده الاسم نصف محافظ.",
     enzyme:"—",mol:"2",strands:"جزيئان",old:"شريط قديم في كل جزيء"}
  ];
  var ri=0;
  var rc=document.getElementById("replicationCanvas");
  function drawStrand(c,x,y1,y2,color,dash){
    c.save();
    c.strokeStyle=color; c.lineWidth=5; c.lineCap="round";
    if(dash) c.setLineDash([7,6]);
    c.beginPath(); c.moveTo(x,y1); c.lineTo(x,y2); c.stroke();
    c.restore();
  }
  function drawRepl(){
    if(!rc) return;
    var f=fit(rc), c=f.c, w=f.w, h=f.h;
    if(w<40||h<40){c.clearRect(0,0,Math.max(w,1),Math.max(h,1));return;}
    c.clearRect(0,0,w,h);
    var top=46, bot=h-46, cx=w/2;
    var oldC="#eac46e", newC="#7fd8c8";

    if(ri===0){
      drawStrand(c,cx-14,top,bot,oldC);
      drawStrand(c,cx+14,top,bot,oldC);
      for(var y=top+8;y<bot;y+=16){ line(c,cx-14,y,cx+14,y,isLight()?"#b9c7d8":"#5b6b80",1.6); }
      /* الهيليكيز */
      c.beginPath();
      c.moveTo(cx-30,top-16); c.lineTo(cx+30,top-16); c.lineTo(cx+18,top+18); c.lineTo(cx-18,top+18);
      c.closePath(); c.fillStyle=isLight()?"#c9a45c":"#b58a43"; c.fill();
      txt(c,siteT("الهيليكيز"),cx,top+1,11,"#120d05","center","bold");
      txt(c,siteT("اللولب مغلق والروابط سليمة"),cx,bot+22,11.5,dimInk(),"center");
    } else if(ri===1){
      /* شوكة التضاعف */
      var forkY=top+70, fg=Math.min(w*0.12,95);
      c.strokeStyle=oldC; c.lineWidth=5; c.lineCap="round";
      c.beginPath(); c.moveTo(cx-fg,top); c.lineTo(cx-fg,forkY); c.lineTo(cx-14,bot); c.stroke();
      c.beginPath(); c.moveTo(cx+fg,top); c.lineTo(cx+fg,forkY); c.lineTo(cx+14,bot); c.stroke();
      for(var y2=top+10;y2<forkY;y2+=14){ line(c,cx-fg,y2,cx+fg,y2,isLight()?"#b9c7d8":"#5b6b80",1.6); }
      txt(c,siteT("شوكة التضاعف"),cx,forkY-16,11.5,"#eac46e","center","bold");
      txt(c,siteT("كل شريط بقى قالب مستقل"),cx,bot+22,11.5,dimInk(),"center");
    } else if(ri===2){
      var forkY2=top+40;
      drawStrand(c,cx-46,top,bot,oldC);
      drawStrand(c,cx-26,top,bot,newC,true);
      drawStrand(c,cx+26,top,bot,newC,true);
      drawStrand(c,cx+46,top,bot,oldC);
      for(var y3=top+10;y3<bot;y3+=16){
        line(c,cx-46,y3,cx-26,y3,"#7fb2ff",1.2);
        line(c,cx+26,y3,cx+46,y3,"#7fb2ff",1.2);
      }
      /* البوليميراز */
      [cx-36,cx+36].forEach(function(px){
        c.beginPath(); c.arc(px,forkY2+80,15,0,Math.PI*2);
        c.fillStyle=isLight()?"#8fb6d8":"#2f5f8a"; c.fill();
        c.strokeStyle="#7fb2ff"; c.lineWidth=2; c.stroke();
        txt(c,"Pol",px,forkY2+80,9,"#fff","center","bold");
      });
      txt(c,siteT("الأصفر قديم · الأخضر جديد"),cx,bot+22,11.5,dimInk(),"center");
    } else {
      var mid=w/2, gap=Math.min(w*0.17,130);
      [mid-gap,mid+gap].forEach(function(gx){
        drawStrand(c,gx-11,top+10,bot-10,oldC);
        drawStrand(c,gx+11,top+10,bot-10,newC);
        for(var y4=top+18;y4<bot-10;y4+=18){
          line(c,gx-11,y4,gx+11,y4,isLight()?"#b9c7d8":"#5b6b80",1.3);
        }
        c.beginPath(); c.arc(gx,bot+4,6,0,Math.PI*2); c.fillStyle=oldC; c.fill();
      });
      txt(c,siteT("جزيء 1"),mid-gap,bot+22,11,oldC,"center","bold");
      txt(c,siteT("جزيء 2"),mid+gap,bot+22,11,oldC,"center","bold");
      txt(c,siteT("كل جزيء: شريط قديم + شريط جديد"),mid,bot+42,11.5,isLight()?"#176b50":"#54f0ae","center","bold");
    }

    var st=REPL[ri];
    setText("replName",st.name); setText("replText",st.text); setText("replEnzyme",st.enzyme);
    setText("replMolecules",st.mol); setText("replStrands",st.strands); setText("replOld",st.old);
    setText("replTag","الخطوة "+(ri+1)+" من "+REPL.length);
  }
  var rp=document.getElementById("replPrev"), rn=document.getElementById("replNext");
  if(rp) rp.addEventListener("click",function(){ ri=(ri+REPL.length-1)%REPL.length; drawRepl(); });
  if(rn) rn.addEventListener("click",function(){ ri=(ri+1)%REPL.length; drawRepl(); });

  /* --- الطفرة --- */
  var ORIG="ATGGCTTTCGGA";
  var curSeq=ORIG, mutPos=4, mutType="sub", mutBase="T";
  var mc=document.getElementById("mutationCanvas");

  function applyMutation(){
    var pos=Math.max(1,Math.min(12,mutPos))-1;
    var s=ORIG;
    if(mutType==="sub") s=s.substring(0,pos)+mutBase+s.substring(pos+1);
    else if(mutType==="del") s=s.substring(0,pos)+s.substring(pos+1);
    else s=s.substring(0,pos)+mutBase+s.substring(pos);
    return s;
  }
  function classify(orig,now){
    var a=translate(orig), b=translate(now);
    if(mutType!=="sub") return {kind:"إزاحة إطار القراءة",effect:"كل الكودونات بعد مكان الطفرة بتتغير، والبروتين بيتلخبط بالكامل"};
    var idx=Math.floor((mutPos-1)/3);
    if(b[idx] && b[idx].stop) return {kind:"عديمة المعنى",effect:"الكودون بقى كودون توقف، والترجمة بتقف والبروتين بيطلع ناقص"};
    if(a[idx] && b[idx] && a[idx].aa===b[idx].aa) return {kind:"صامتة",effect:"الحمض الأميني ما اتغيرش، فالبروتين بيفضل زي ما هو"};
    return {kind:"مغيّرة للمعنى",effect:"حمض أميني واحد اتغير، والبروتين ممكن يفقد وظيفته أو يقل نشاطه"};
  }
  function drawMutation(){
    if(!mc) return;
    var f=fit(mc), c=f.c, w=f.w, h=f.h;
    if(w<40||h<40){c.clearRect(0,0,Math.max(w,1),Math.max(h,1));return;}
    c.clearRect(0,0,w,h);
    var n=curSeq.length;
    var bw=Math.min(30,(w-40)/Math.max(n,1));
    var x0=(w-bw*n)/2;
    var yDNA=h*0.24, yRNA=h*0.46, yCod=h*0.66, yAA=h*0.82;

    /* DNA */
    txt(c,"DNA",x0-10,yDNA,11.5,"#eac46e","right","bold");
    for(var i=0;i<n;i++){
      var x=x0+i*bw;
      var changed=(i===mutPos-1 && mutType==="sub") || (mutType!=="sub" && i>=mutPos-1);
      c.fillStyle=changed? (isLight()?"#f7d9d9":"#3a1f22") : (isLight()?"#eef2f7":"#16233a");
      roundRect(c,x+1,yDNA-bw*0.62,bw-2,bw*1.24,4); c.fill();
      c.strokeStyle=changed?"#ff7373":(isLight()?"#cbd5e2":"#2c3d52");
      c.lineWidth=changed?1.8:1; c.stroke();
      txt(c,siteT(curSeq[i]),x+bw/2,yDNA,Math.min(13,bw*0.62),BASE_COLOR[curSeq[i]]||ink(),"center","bold");
    }
    /* mRNA */
    var rna=dnaToRna(curSeq);
    txt(c,"mRNA",x0-10,yRNA,11.5,"#7fd8c8","right","bold");
    for(var j=0;j<rna.length;j++){
      var xr=x0+j*bw;
      var ch2=(j===mutPos-1 && mutType==="sub") || (mutType!=="sub" && j>=mutPos-1);
      c.fillStyle=ch2?(isLight()?"#e6f4ec":"#12302a"):(isLight()?"#f2f7fb":"#101a29");
      roundRect(c,xr+1,yRNA-bw*0.55,bw-2,bw*1.1,4); c.fill();
      c.strokeStyle=ch2?"#54f0ae":(isLight()?"#cbd5e2":"#2c3d52"); c.lineWidth=ch2?1.8:1; c.stroke();
      txt(c,siteT(rna[j]),xr+bw/2,yRNA,Math.min(12,bw*0.58),BASE_COLOR[rna[j]]||ink(),"center","bold");
    }
    /* الكودونات */
    var tr=translate(curSeq);
    var grp=Math.floor((mutPos-1)/3);
    for(var k=0;k<Math.ceil(n/3);k++){
      var xc=x0+k*3*bw;
      var sel=(k===grp);
      c.strokeStyle=sel?"#eac46e":(isLight()?"#cbd5e2":"#2c3d52");
      c.lineWidth=sel?2:1;
      roundRect(c,xc+1,yCod-bw*0.55,3*bw-2,bw*1.1,5); c.stroke();
      var cd=tr[k];
      if(cd){
        txt(c,siteT(cd.codon),xc+1.5*bw,yCod,Math.min(11,bw*0.55),sel?"#eac46e":dimInk(),"center","bold");
        txt(c,cd.aa==="*"?"توقف":cd.aa,xc+1.5*bw,yAA,Math.min(11,bw*0.55),cd.stop?"#ff7373":ink(),"center","bold");
      }
    }
    txt(c,siteT("الكودونات"),x0-10,yCod,11.5,dimInk(),"right","bold");
    txt(c,siteT("الحمض"),x0-10,yAA,11.5,dimInk(),"right","bold");

    var res=classify(ORIG,curSeq);
    var origAA=translate(ORIG)[grp]||{name:"—"};
    var newAA=tr[grp]||{name:"—"};
    setText("mutKind",mutType==="sub"?"استبدال":(mutType==="del"?"حذف":"إضافة"));
    setText("mutCodon",(tr[grp]?tr[grp].codon:"—")+siteT("  (كان ")+(translate(ORIG)[grp]?translate(ORIG)[grp].codon:"—")+")");
    setText("mutAA",siteT(newAA.name||"—")+"  ←  "+siteT(origAA.name||"—"));
    setText("mutEffect",siteT(res.kind)+" · "+siteT(res.effect));
  }
  var mp=document.getElementById("mutPos"), mt=document.getElementById("mutType"), mb=document.getElementById("mutBase");
  function refreshMut(){
    curSeq=applyMutation();
    var out=document.getElementById("mutPosOut");
    if(out) out.textContent=String(mutPos);
    drawMutation();
  }
  if(mp) mp.addEventListener("input",function(){ mutPos=Number(mp.value); refreshMut(); });
  if(mt) mt.addEventListener("change",function(){ mutType=mt.value; refreshMut(); });
  if(mb) mb.addEventListener("change",function(){ mutBase=mb.value; refreshMut(); });
  var mApply=document.getElementById("mutApply");
  if(mApply) mApply.addEventListener("click",refreshMut);
  var mReset=document.getElementById("mutReset");
  if(mReset) mReset.addEventListener("click",function(){
    mutType="sub"; mutPos=1; mutBase="A";
    if(mt) mt.value="sub"; if(mp) mp.value="1"; if(mb) mb.value="A";
    curSeq=ORIG; drawMutation();
    var out=document.getElementById("mutPosOut"); if(out) out.textContent="1";
  });

  MODS.dna={
    show:function(){ drawHelix(); drawRepl(); drawMutation(); if(spin && !rafId) rafId=requestAnimationFrame(loop); },
    resize:function(){ drawHelix(); drawRepl(); drawMutation(); }
  };
})();

/* ===================== الفصل السادس: تخليق البروتين ===================== */
(function(){
  var pc=document.getElementById("proteinCanvas");
  var input=document.getElementById("dnaInput");
  var errBox=document.getElementById("dnaError");
  var chainBox=document.getElementById("pChain");
  var seq="ATGGCTTTCGGA";

  function drawProtein(){
    if(!pc) return;
    var f=fit(pc), c=f.c, w=f.w, h=f.h;
    if(w<40||h<40){c.clearRect(0,0,Math.max(w,1),Math.max(h,1));return;}
    c.clearRect(0,0,w,h);
    var s=seq, rna=dnaToRna(s), tr=translate(s);
    var n=Math.max(s.length,1);
    var bw=Math.min(30,(w-70)/n);
    var x0=(w-bw*n)/2+10;

    var yDNA=h*0.17, yRNA=h*0.42, yCod=h*0.62, yChain=h*0.84;
    var light=isLight();

    /* ---- شريطا DNA ---- */
    var dTop=yDNA-bw*0.78, dBot=yDNA+bw*0.78;
    c.save();
    c.lineCap="round";
    c.strokeStyle=light?"#5b9bf0":"#4a86d8"; c.lineWidth=6;
    c.beginPath(); c.moveTo(x0-8,dTop); c.lineTo(x0+bw*n+8,dTop); c.stroke();
    c.strokeStyle=light?"#e6c882":"#c49b43"; c.lineWidth=6;
    c.beginPath(); c.moveTo(x0-8,dBot); c.lineTo(x0+bw*n+8,dBot); c.stroke();
    c.restore();

    txt(c,"DNA",x0-16,yDNA,12,"#eac46e","right","bold");
    for(var i=0;i<n;i++){
      var x=x0+i*bw;
      c.strokeStyle=light?"rgba(120,140,165,.75)":"rgba(140,165,200,.55)"; c.lineWidth=1.4;
      c.beginPath(); c.moveTo(x+bw/2,dTop+3); c.lineTo(x+bw/2,dBot-3); c.stroke();
      c.fillStyle=light?"#ffffff":"#101c2e";
      roundRect(c,x+3,yDNA-8,bw-6,16,5); c.fill();
      c.strokeStyle=light?"#cfd9e6":"#2c3d52"; c.lineWidth=1; c.stroke();
      txt(c,siteT(s[i]),x+bw/2,yDNA+0.5,Math.min(12,bw*0.6),BASE_COLOR[s[i]]||ink(),"center","bold");
    }
    /* سهم النسخ */
    var ax=w/2, ay1=dBot+8, ay2=yRNA-bw*0.9;
    line(c,ax,ay1,ax,ay2,"#7fd8c8",2,[5,4]);
    arrowHead(c,ay2>ay1?ax:ax,ay2,Math.PI/2,8,"#7fd8c8");
    txt(c,siteT("نسخ"),ax+30,(ay1+ay2)/2,11,"#7fd8c8","center","bold");

    /* ---- mRNA كشريط واحد ---- */
    c.save();
    c.strokeStyle=light?"#2f9c8a":"#3fb8a4"; c.lineWidth=6; c.lineCap="round";
    c.beginPath(); c.moveTo(x0-8,yRNA+bw*0.82); c.lineTo(x0+bw*rna.length+8,yRNA+bw*0.82); c.stroke();
    c.restore();
    txt(c,"mRNA",x0-16,yRNA,12,"#7fd8c8","right","bold");
    for(var j=0;j<rna.length;j++){
      var xr=x0+j*bw;
      c.fillStyle=light?"#ffffff":"#0e1a28";
      roundRect(c,xr+3,yRNA-8,bw-6,16,5); c.fill();
      c.strokeStyle=light?"#cfd9e6":"#2c3d52"; c.lineWidth=1; c.stroke();
      txt(c,siteT(rna[j]),xr+bw/2,yRNA+0.5,Math.min(12,bw*0.58),BASE_COLOR[rna[j]]||ink(),"center","bold");
    }
    /* الريبوسوم فوق الـ mRNA */
    var rcx=x0+bw*Math.min(rna.length,7)*0.55+bw, rcy=yRNA+bw*1.85;
    c.save();
    c.globalAlpha=.95;
    var rg=c.createRadialGradient(rcx,rcy-8,2,rcx,rcy,Math.min(bw*3.4,58));
    rg.addColorStop(0,light?"#e9f0f7":"#243a52");
    rg.addColorStop(1,light?"#c9d6e4":"#152435");
    c.beginPath(); c.ellipse(rcx,rcy-7,Math.min(bw*2.4,42),Math.min(bw*1.0,17),0,0,Math.PI*2);
    c.fillStyle=rg; c.fill();
    c.strokeStyle=light?"#9fb3c8":"#38536f"; c.lineWidth=1.4; c.stroke();
    c.beginPath(); c.ellipse(rcx,rcy+7,Math.min(bw*2.0,34),Math.min(bw*0.7,12),0,0,Math.PI*2);
    c.fillStyle=rg; c.fill(); c.stroke();
    c.restore();
    txt(c,siteT("ريبوسوم"),rcx-Math.min(bw*2.4,42)-9,rcy+1,10.5,ink(),"right","bold");

    /* سهم الترجمة */
    var by1=rcy+18, by2=yCod-bw*0.6;
    line(c,ax,by1,ax,by2,"#eac46e",2,[5,4]);
    arrowHead(c,ax,by2,Math.PI/2,8,"#eac46e");
    txt(c,siteT("ترجمة"),ax+34,(by1+by2)/2,11,"#eac46e","center","bold");

    /* الكودونات والأحماض */
    txt(c,siteT("كودون"),x0-16,yCod,12,dimInk(),"right","bold");
    for(var k=0;k<Math.ceil(n/3);k++){
      var xc=x0+k*3*bw;
      var cd=tr[k];
      c.strokeStyle=cd&&cd.stop?"#ff7373":(light?"#cfd9e6":"#2c3d52");
      c.lineWidth=cd&&cd.stop?2:1.2;
      roundRect(c,xc+2,yCod-bw*0.55,3*bw-4,bw*1.1,6); c.stroke();
      if(cd){
        txt(c,siteT(cd.codon),xc+1.5*bw,yCod,Math.min(11,bw*0.5),dimInk(),"center","bold");
        txt(c,cd.aa==="*"?"توقف":cd.aa,xc+1.5*bw,yCod+bw*1.15,Math.min(11,bw*0.55),cd.stop?"#ff7373":ink(),"center","bold");
      }
    }

    /* سلسلة البوليببتيد */
    txt(c,siteT("البوليببتيد"),x0-16,yChain,12,dimInk(),"right","bold");
    var cy=yChain, cx2=x0+22;
    tr.forEach(function(item,idx){
      if(item.stop) return;
      var gr=c.createRadialGradient(cx2-4,cy-5,1,cx2,cy,16);
      gr.addColorStop(0,light?"#fdf6e4":"#3a3116");
      gr.addColorStop(1,light?"#efe2c4":"#241d0d");
      c.beginPath(); c.arc(cx2,cy,15,0,Math.PI*2);
      c.fillStyle=gr; c.fill();
      c.strokeStyle="#eac46e"; c.lineWidth=1.8; c.stroke();
      txt(c,siteT(item.aa),cx2,cy,10,"#eac46e","center","bold");
      if(idx<tr.length-1 && !(tr[idx+1]&&tr[idx+1].stop)){
        line(c,cx2+15,cy,cx2+34,cy,"#c49b53",2);
        cx2+=49;
      }
    });
    if(tr.some(function(t){return t.stop;})){
      txt(c,siteT("توقف"),cx2+34,cy,10,"#ff7373","center","bold");
    }

    /* القراءات */
    var aaCount=tr.filter(function(t){return !t.stop;}).length;
    setText("pBases",String(s.length));
    setText("pCodons",String(Math.floor(s.length/3)));
    setText("pAmino",String(aaCount));
    setText("pStart",tr[0]?tr[0].codon:"—");
    if(chainBox){
      var names=tr.filter(function(t){return !t.stop;}).map(function(t){return siteT(t.name);});
      chainBox.innerHTML=siteT("<b>السلسلة:</b> ")+(names.length?names.join(" ← "):"—")+
        (tr.some(function(t){return t.stop;})?siteT(" ← توقف"):"");
    }
  }
  function runTranslate(){
    var raw=(input?input.value:"").toUpperCase().replace(/[^ATGC]/g,"");
    if(!raw){ if(errBox) errBox.textContent="اكتب تسلسل من الحروف A و T و G و C."; return; }
    if(raw.length>30) raw=raw.substring(0,30);
    if(input && input.value!==raw) input.value=raw;
    seq=raw;
    if(errBox) errBox.textContent = raw.length%3!==0
      ? siteT("التسلسل طوله مش من مضاعفات 3، فآخر ")+(raw.length%3)+siteT(" قاعدة مش هتترجم لكودون كامل.")
      : "";
    drawProtein();
  }
  if(input) input.addEventListener("input",runTranslate);
  var tb=document.getElementById("translateBtn");
  if(tb) tb.addEventListener("click",runTranslate);
  $$("[data-dna-preset]").forEach(function(b){
    b.addEventListener("click",function(){
      if(input) input.value=b.getAttribute("data-dna-preset");
      runTranslate();
    });
  });

  /* جدول الكودونات */
  (function buildTable(){
    var tbody=$("#codonTable tbody");
    if(!tbody) return;
    var keys=Object.keys(CODONS);
    for(var i=0;i<keys.length;i+=2){
      var tr=document.createElement("tr");
      [keys[i],keys[i+1]].forEach(function(k){
        if(!k){ tr.appendChild(document.createElement("td")); tr.appendChild(document.createElement("td")); return; }
        var td1=document.createElement("td"); td1.textContent=k;
        td1.style.direction="ltr"; td1.style.fontWeight="bold";
        if(CODONS[k]==="*"){ td1.style.color="#ff7373"; }
        var td2=document.createElement("td");
        td2.textContent=CODON_AR[CODONS[k]]||"?";
        if(CODONS[k]==="*"){ td2.style.color="#ff7373"; }
        tr.appendChild(td1); tr.appendChild(td2);
      });
      tbody.appendChild(tr);
    }
  })();

  MODS.protein={
    show:function(){ if(input) seq=(input.value||seq).toUpperCase().replace(/[^ATGC]/g,"")||seq; drawProtein(); },
    resize:drawProtein
  };
})();

/* ===================== الفصل السابع: الأحياء وعلوم الأرض ===================== */
(function(){
  var ROCKS={
    magma:{name:"الصهارة",how:"صخر منصهر في باطن الأرض، بيتكون من صهر صخور قديمة أو من صعود مواد من الوشاح.",ex:"—",process:"التبريد والتبلور",place:"باطن الأرض",texture:"منصهر",next:"نارية"},
    igneous:{name:"الصخور النارية",how:"لما الصهارة تبرد وتتجمد، البلورات بتتكون. التبريد البطيء في الباطن بيدي بلورات كبيرة (جوفية)، والسريع على السطح بيدي بلورات صغيرة (سطحية).",ex:"الجرانيت (جوفية) · البازلت (سطحية)",process:"التبريد والتبلور",place:"سطح أو باطن الأرض",texture:"بلوري",next:"رسوبية أو متحولة"},
    sedimentary:{name:"الصخور الرسوبية",how:"التجوية بتكسر الصخور، والنقل بيحرك الحبيبات، والترسيب بيكدسها في طبقات، وبعدين الضغط والتلاحم بيثبتوها.",ex:"الحجر الجيري · الحجر الرملي · الطَفْل",process:"تجوية ونقل وترسيب وضغط",place:"أحواض الترسيب",texture:"طبقي وحبيبي",next:"متحولة"},
    metamorphic:{name:"الصخور المتحولة",how:"صخور موجودة أصلًا بتتعرض لحرارة وضغط عاليين فبتتغير خصائصها من غير ما تنصهر.",ex:"الرخام من الحجر الجيري · الإردواز من الطَفْل",process:"حرارة وضغط",place:"أعماق القشرة",texture:"متورق وبلوري",next:"صهارة أو رسوبية"}
  };
  var rockKey="magma";
  var rkc=document.getElementById("rockCanvas");
  var rockNodes={};

  function drawRock(){
    if(!rkc) return;
    var f=fit(rkc), c=f.c, w=f.w, h=f.h;
    if(w<40||h<40){c.clearRect(0,0,Math.max(w,1),Math.max(h,1));return;}
    c.clearRect(0,0,w,h);
    var cx=w/2, cy=h/2+6, R=Math.min(w*0.30,h*0.34);
    var pos={
      magma:{x:cx,y:cy+R,a:Math.PI/2},
      igneous:{x:cx-R,y:cy,a:Math.PI},
      sedimentary:{x:cx,y:cy-R,a:-Math.PI/2},
      metamorphic:{x:cx+R,y:cy,a:0}
    };
    rockNodes=pos;

    /* الأسهم بين العقد */
    var order=["magma","igneous","sedimentary","metamorphic"];
    var labels={"magma>igneous":"تبريد","igneous>sedimentary":"تجوية وترسيب","sedimentary>metamorphic":"حرارة وضغط","metamorphic>magma":"صهر"};
    for(var i=0;i<order.length;i++){
      var a=order[i], b=order[(i+1)%order.length];
      var A=pos[a], B=pos[b];
      var mx=(A.x+B.x)/2, my=(A.y+B.y)/2;
      var dx=B.x-A.x, dy=B.y-A.y, len=Math.hypot(dx,dy)||1;
      var ux=dx/len, uy=dy/len;
      var sx=A.x+ux*46, sy=A.y+uy*46;
      var ex=B.x-ux*46, ey=B.y-uy*46;
      line(c,sx,sy,ex,ey,"#8b9ab0",2,[7,5]);
      arrowHead(c,ex,ey,Math.atan2(dy,dx),9,"#8b9ab0");
      txt(c,siteT(labels[a+">"+b]),mx+uy*16,my-ux*16,11,dimInk(),"center","bold");
    }

    Object.keys(pos).forEach(function(k){
      var p=pos[k], on=(k===rockKey), r=on?44:38;
      c.beginPath(); c.arc(p.x,p.y,r,0,Math.PI*2);
      c.fillStyle=on?(isLight()?"#f7e8c8":"#2b2314"):(isLight()?"#eef2f7":"#131f2f");
      c.fill();
      c.strokeStyle=on?"#eac46e":(isLight()?"#cbd5e2":"#34445a");
      c.lineWidth=on?3:1.6; c.stroke();
      txt(c,siteT(ROCKS[k].name),p.x,p.y+1,11.5,on?"#eac46e":ink(),"center","bold");
    });

    var d=ROCKS[rockKey];
    setText("rockName",d.name); setText("rockHow",d.how); setText("rockEx",d.ex);
    setText("rockProcess",d.process); setText("rockPlace",d.place);
    setText("rockTexture",d.texture); setText("rockNext",d.next);
  }
  $$("#rockPills .pill").forEach(function(p){
    p.addEventListener("click",function(){
      rockKey=p.getAttribute("data-rock");
      $$("#rockPills .pill").forEach(function(q){q.classList.toggle("on",q===p);});
      drawRock();
    });
  });
  if(rkc){
    rkc.addEventListener("click",function(e){
      var r=rkc.getBoundingClientRect();
      var x=e.clientX-r.left, y=e.clientY-r.top;
      var best=null,bd=1e9;
      Object.keys(rockNodes).forEach(function(k){
        var n=rockNodes[k], d=Math.hypot(n.x-x,n.y-y);
        if(d<bd){bd=d;best=k;}
      });
      if(best && bd<52){
        rockKey=best;
        $$("#rockPills .pill").forEach(function(q){q.classList.toggle("on",q.getAttribute("data-rock")===best);});
        drawRock();
      }
    });
  }

  /* --- طبقات الأرض --- */
  var LAYERS={
    crust:{name:"القشرة",text:"أرقى طبقة وبنعيش عليها، سمكها بيتغير حسب المكان: رقيقة تحت المحيطات وسميكة تحت الجبال.",comp:"سيليكات الألومنيوم والحديد والماغنسيوم",depth:"0 – 70 كم",state:"صلبة",temp:"حتى 1000 °م",density:"منخفضة",r0:0.62,r1:1.0,color:"#c9a45c"},
    mantle:{name:"الوشاح",text:"أكبر طبقة في الأرض، فيها تيارات حمل بتسبب حركة الصفائح الأرضية والزلازل والبراكين.",comp:"سيليكات الماغنسيوم والحديد",depth:"70 – 2900 كم",state:"شبه صلبة (لدنة)",temp:"1000 – 3700 °م",density:"متوسطة",r0:0.34,r1:0.62,color:"#a8794a"},
    outerCore:{name:"اللب الخارجي",text:"طبقة سائلة من الحديد والنيكل، وحركتها هي اللي بتولّد المجال المغناطيسي للأرض.",comp:"حديد ونيكل منصهرين",depth:"2900 – 5150 كم",state:"سائل",temp:"3700 – 5000 °م",density:"عالية",r0:0.18,r1:0.34,color:"#c96b3f"},
    innerCore:{name:"اللب الداخلي",text:"صلب رغم حرارته العالية جدًا، لأن الضغط هناك هائل بيمنع الصهر.",comp:"حديد ونيكل صلبين",depth:"5150 – 6370 كم",state:"صلب",temp:"حتى 5400 °م",density:"عالية جدًا",r0:0,r1:0.18,color:"#e8d5a0"}
  };
  var layerKey="crust";
  var lc=document.getElementById("layersCanvas");
  function drawLayers(){
    if(!lc) return;
    var f=fit(lc), c=f.c, w=f.w, h=f.h;
    if(w<40||h<40){c.clearRect(0,0,Math.max(w,1),Math.max(h,1));return;}
    c.clearRect(0,0,w,h);
    var cx=w*0.42, cy=h/2, R=Math.min(h*0.44, w*0.30);
    var keys=["crust","mantle","outerCore","innerCore"];
    keys.forEach(function(k){
      var L=LAYERS[k];
      c.beginPath(); c.arc(cx,cy,R*L.r1,0,Math.PI*2);
      c.fillStyle=L.color; c.globalAlpha=(k===layerKey)?1:0.55; c.fill();
      c.globalAlpha=1;
      c.strokeStyle=isLight()?"#ffffff":"#0b121d"; c.lineWidth=2; c.stroke();
      c.beginPath(); c.arc(cx,cy,R*L.r1,0,Math.PI*2);
      c.strokeStyle=(k===layerKey)?"#eac46e":"rgba(0,0,0,.15)";
      c.lineWidth=(k===layerKey)?3:1; c.stroke();
    });
    /* التسميات */
    var ly=h*0.14, labels=[["crust","القشرة"],["mantle","الوشاح"],["outerCore","اللب الخارجي"],["innerCore","اللب الداخلي"]];
    labels.forEach(function(it,i){
      var yy=ly+i*(h*0.20);
      var lx=w*0.70;
      var L=LAYERS[it[0]];
      var rr=R*((L.r0+L.r1)/2);
      var ang=-0.9+i*0.35;
      var px=cx+Math.cos(ang)*rr, py=cy+Math.sin(ang)*rr;
      line(c,px,py,lx-8,yy,"#8b9ab0",1.2,[3,3]);
      c.beginPath(); c.arc(lx-4,yy,4,0,Math.PI*2); c.fillStyle=L.color; c.fill();
      txt(c,siteT(it[1]),lx+4,yy,12,(it[0]===layerKey)?"#eac46e":ink(),"left","bold");
    });
    var d=LAYERS[layerKey];
    setText("layerName",d.name); setText("layerText",d.text); setText("layerComp",d.comp);
    setText("layerDepth",d.depth); setText("layerState",d.state);
    setText("layerTemp",d.temp); setText("layerDensity",d.density);
  }
  $$("#layerPills .pill").forEach(function(p){
    p.addEventListener("click",function(){
      layerKey=p.getAttribute("data-layer");
      $$("#layerPills .pill").forEach(function(q){q.classList.toggle("on",q===p);});
      drawLayers();
    });
  });
  if(lc){
    lc.addEventListener("click",function(e){
      var r=lc.getBoundingClientRect();
      var x=e.clientX-r.left, y=e.clientY-r.top;
      var cx=r.width*0.42, cy=r.height/2, R=Math.min(r.height*0.44, r.width*0.30);
      var d=Math.hypot(x-cx,y-cy)/R;
      var k=null;
      if(d<=LAYERS.innerCore.r1) k="innerCore";
      else if(d<=LAYERS.outerCore.r1) k="outerCore";
      else if(d<=LAYERS.mantle.r1) k="mantle";
      else if(d<=1.02) k="crust";
      if(k){
        layerKey=k;
        $$("#layerPills .pill").forEach(function(q){q.classList.toggle("on",q.getAttribute("data-layer")===k);});
        drawLayers();
      }
    });
  }

  /* --- الزمن الجيولوجي --- */
  var ERAS=[
    {id:"archean",name:"الأركي",from:4600,to:2500,text:"أقدم فترة في تاريخ الأرض، اتكونت فيها القشرة الأولى والمحيطات، وأقدم صخور معروفة.",life:"أول كائنات بدائية (بكتيريا) في الماء",dom:"البكتيريا",color:"#8b6f47"},
    {id:"proterozoic",name:"البروتيروزوي",from:2500,to:541,text:"فترة طويلة شهدت تغير كبير في الغلاف الجوي وزيادة الأكسجين.",life:"ظهور الطحالب والخلايا حقيقية النواة وكائنات متعددة الخلايا بسيطة",dom:"الطحالب",color:"#a8794a"},
    {id:"paleozoic",name:"الباليوزوي",from:541,to:252,text:"انفجار كبير في تنوع الحياة البحرية، وبعدها خروج الحياة للأرض.",life:"أسماك، أول نباتات أرضية، حشرات، برمائيات، وزواحف أولى",dom:"البرمائيات",color:"#7fa87f"},
    {id:"mesozoic",name:"الميزوزوي",from:252,to:66,text:"عصر الزواحف الكبرى، وانتهى بانقراض جماعي كبير.",life:"الديناصورات، وظهور الطيور والثدييات الأولى",dom:"الديناصورات",color:"#7f9fc0"},
    {id:"cenozoic",name:"السينوزوي",from:66,to:0,text:"أحدث حقبة، وفيها تنوعت الثدييات وسادت، وظهر الإنسان.",life:"الثدييات، الرئيسيات، وتطور الإنسان",dom:"الثدييات",color:"#c0a87f"}
  ];
  var eraKey="archean";
  var tc=document.getElementById("timeCanvas");
  var eraSegs=[];
  function drawTime(){
    if(!tc) return;
    var f=fit(tc), c=f.c, w=f.w, h=f.h;
    if(w<40||h<40){c.clearRect(0,0,Math.max(w,1),Math.max(h,1));return;}
    c.clearRect(0,0,w,h);
    var m={l:12,r:12,t:40,b:44};
    var pw=w-m.l-m.r;
    var X=function(ma){return m.l+(ma/4600)*pw;};
    var barY=h*0.42, barH=Math.max(34,h*0.24);
    eraSegs=[];
    ERAS.forEach(function(e){
      var x1=X(4600-e.from), x2=X(4600-e.to);
      var on=(e.id===eraKey);
      c.fillStyle=e.color; c.globalAlpha=on?1:0.55;
      c.fillRect(x1,barY,Math.max(x2-x1-2,3),barH);
      c.globalAlpha=1;
      if(on){
        c.strokeStyle="#eac46e"; c.lineWidth=3;
        c.strokeRect(x1,barY,Math.max(x2-x1-2,3),barH);
      }
      eraSegs.push({id:e.id,x1:x1,x2:x2});
      if(x2-x1>62){
        txt(c,siteT(e.name),(x1+x2)/2,barY+barH/2,11,isLight()?"#1b2735":"#0b121d","center","bold");
      }
    });
    /* محور الزمن */
    line(c,m.l,barY+barH+10,m.l+pw,barY+barH+10,"#8b9ab0",1.4);
    [4600,2500,541,252,66,0].forEach(function(ma){
      var x=X(4600-ma);
      line(c,x,barY+barH+6,x,barY+barH+14,"#8b9ab0",1.4);
      txt(c,ma===0?"الآن":String(ma),x,barY+barH+26,9.5,dimInk(),"center");
    });
    txt(c,siteT("مليون سنة مضت"),m.l+pw/2,barY+barH+40,10,dimInk(),"center");

    /* مؤشر الحقبة المختارة */
    var e=null;
    ERAS.forEach(function(x){ if(x.id===eraKey) e=x; });
    if(e){
      var cx=X(4600-(e.from+e.to)/2);
      var tx=Math.min(Math.max(cx,m.l+40),m.l+pw-40);
      line(c,tx,barY-8,tx,barY+barH+4,"#eac46e",1.6,[4,3]);
      txt(c,siteT(e.name),tx,barY-20,12,"#eac46e","center","bold");
    }

    var d=e||ERAS[0];
    setText("eraName",d.name); setText("eraText",d.text); setText("eraLife",d.life);
    setText("eraSpan",(d.from-d.to)+siteT(" مليون سنة"));
    setText("eraFrom",d.from+siteT(" مليون سنة"));
    setText("eraTo",d.to===0?"الآن":d.to+siteT(" مليون سنة"));
    setText("eraDom",d.dom);
  }
  $$("#eraPills .pill").forEach(function(p){
    p.addEventListener("click",function(){
      eraKey=p.getAttribute("data-era");
      $$("#eraPills .pill").forEach(function(q){q.classList.toggle("on",q===p);});
      drawTime();
    });
  });
  if(tc){
    tc.addEventListener("click",function(e){
      var r=tc.getBoundingClientRect();
      var x=e.clientX-r.left;
      var hit=null;
      eraSegs.forEach(function(s){ if(x>=s.x1-4 && x<=s.x2+4) hit=s.id; });
      if(hit){
        eraKey=hit;
        $$("#eraPills .pill").forEach(function(q){q.classList.toggle("on",q.getAttribute("data-era")===hit);});
        drawTime();
      }
    });
  }

  MODS.earth={
    show:function(){drawRock(); drawLayers(); drawTime();},
    resize:function(){drawRock(); drawLayers(); drawTime();}
  };
})();

/* ===== فتح الفرع من الرابط ===== */
(function(){
  var h=(location.hash||"").replace("#","");
  if(h && document.getElementById("ws-"+h)){
    var card=document.querySelector('[data-open="'+h+'"]');
    if(card) card.click();
  }
})();
})();


/* ===================== معمل الهيكل العظمي (الفصل الأول) ===================== */


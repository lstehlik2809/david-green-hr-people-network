'use strict';
function createNetwork(nodes, select, markRank) {
  const canvas = document.getElementById('network'), tip = document.getElementById('tip');
  const ctx = canvas.getContext('2d');
  // Positions for the opening 20 names keep lines away from unrelated circles.
  // These are display coordinates in percent, never data or proximity scores.
  const overview = [
    [65,43],[30,72],[31,34],[17,40],[48,11],[50,80],[7,15],[20,7],[44,48],[34,5],
    [35,91],[14,74],[62,7],[85,14],[90,34],[88,56],[84,80],[64,89],[71,69],[70,24]
  ];
  let ids=[], pairs=[], focus=null, points=[], labels=[], width=0, height=0;
  let scale=1, dx=0, dy=0, hot=null, frame, background;
  const name = i => nodes[i][0];
  const count = i => nodes[i][1];
  const clamp = (x,lo,hi) => Math.max(lo,Math.min(x,hi));
  const inside = (x,y,b,p=0) => x>=b.x-p && x<=b.x+b.w+p && y>=b.y-p && y<=b.y+b.h+p;
  const overlaps = (a,b) => a.x < b.x+b.w+3 && a.x+a.w+3 > b.x && a.y < b.y+b.h+3 && a.y+a.h+3 > b.y;
  const onScreen = p => p.x>=0 && p.x<=width && p.y>=0 && p.y<=height;
  const narrow = () => width<560;
  const isOpening = () => focus===null && ids.length===overview.length && ids.every(i=>i<overview.length);

  function layout() {
    const n=ids.length, compact=narrow(), opening=isOpening();
    // In larger sets a golden-angle spiral prevents coincident nodes, including ties.
    const rx = width/2 - Math.min(width*.13, n<=30?66:22);
    const ry = height/2 - (n<=30?44:23);
    const radius = Math.min(compact?15:22, Math.sqrt(width*height/Math.max(1,n))*.24);
    points=[];
    ids.forEach((i,k) => {
      let x,y;
      if (opening) {
        const [u,v] = overview[i];
        x = compact ? (v-50)*.022*rx : (u-50)*.023*rx;
        y = compact ? (u-50)*.0235*ry : (v-50)*.022*ry;
      } else if (focus!==null && n<=20) {
        const angle = 2*Math.PI*(k-1)/Math.max(n-1,1) - Math.PI/2;
        x = k===0 ? 0 : Math.cos(angle)*rx*.94;
        y = k===0 ? 0 : Math.sin(angle)*ry*.94;
      } else {
        const angle = k*2.39996323;
        const distance = Math.sqrt(k/Math.max(n-1,1));
        x = Math.cos(angle)*rx*distance;
        y = Math.sin(angle)*ry*distance;
      }
      const t = count(i)/60;
      const r = Math.max(2,Math.sqrt(t)*radius)*scale;
      const color = 'rgb('+[88,113,135].map((c,j) => Math.round(c+([13,69,88][j]-c)*t)).join(',')+')';
      points[i]={i,x:width/2+x*scale+dx,y:height/2+y*scale+dy,r,color};
    });
  }

  function drawEdge([a,b,w],accent=false) {
    const p = points[a], q = points[b];
    if ((p.x<0 && q.x<0)||(p.x>width && q.x>width)||(p.y<0 && q.y<0)||(p.y>height && q.y>height)) return;
    const density = Math.min(1,Math.sqrt(70/Math.max(1,pairs.length)));
    ctx.globalAlpha = accent ? .93 : Math.max(.012,density*(.82+.18*w/45));
    ctx.strokeStyle = accent ? '#AD491C' : '#587187';
    ctx.lineWidth = (1.45+3*Math.pow(w/45,2))*(accent ? 1.15 : Math.max(.4,density));
    ctx.beginPath();
    ctx.moveTo(p.x,p.y);
    ctx.lineTo(q.x,q.y);
    ctx.stroke();
  }
  function dot(p,accent) {
    ctx.beginPath();
    ctx.arc(p.x,p.y,p.r,0,Math.PI*2);
    ctx.fillStyle = accent ? '#AD491C' : p.color;
    ctx.fill();
    ctx.strokeStyle='white';
    ctx.lineWidth=p.r>=6?2:.8;
    ctx.stroke();
    if (accent) {
      ctx.beginPath();
      ctx.arc(p.x,p.y,p.r+2,0,Math.PI*2);
      ctx.strokeStyle='#AD491C';
      ctx.lineWidth=1.5;
      ctx.stroke();
    }
  }

  function drawLabels(visible) {
    const font = narrow()?12.5:14;
    ctx.font = '600 '+font+'px "Segoe UI", sans-serif';
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ctx.lineJoin='round';
    const obstacles = visible.map(({x,y,r}) => ({x:x-r,y:y-r,w:2*r,h:2*r}));
    labels=[];
    // Reserve room for circles and labels already placed. Exact names are in the list too.
    for (const p of visible) {
      if (labels.length>=Math.ceil(width*height/5500)) break;
      const text = name(p.i);
      const w = Math.ceil(ctx.measureText(text).width)+4, h = font+4;
      const x = clamp(p.x-w/2,2,width-w-2), y = p.y-h/2, offset = p.r+3;
      const candidates = [[x,p.y+offset],[x,p.y-offset-h],[p.x+offset,y],[p.x-offset-w,y]];
      if (p.y<height*.4) [candidates[0],candidates[1]]=[candidates[1],candidates[0]];
      for (const [left,top] of candidates) {
        const box={x:left,y:top,w,h,i:p.i};
        if (left<0 || top<0 || left+w>width || top+h>height || obstacles.some(b=>overlaps(box,b))) continue;
        obstacles.push(box);
        labels.push(box);
        writeLabel(box);
        break;
      }
    }
  }

  function writeLabel({i,x,y,w,h}) {
    ctx.strokeStyle='white';
    ctx.lineWidth=4;
    ctx.strokeText(name(i),x+w/2,y+h/2);
    ctx.fillStyle=i===focus?'#AD491C':'#182F3B';
    ctx.fillText(name(i),x+w/2,y+h/2);
  }
  function draw() {
    frame=null;
    if (!width || !height || !ids.length || !canvas.clientWidth) return;
    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,width,height);
    if (!background) {
      layout();
      const visible = ids.map(i => points[i]).filter(onScreen);
      const moving = drag?.moved && pairs.length>3000;
      if (!moving) for (const edge of pairs) drawEdge(edge);
      ctx.globalAlpha=1;
      for (const p of visible) dot(p,p.i===focus);
      drawLabels(visible);
      background = document.createElement('canvas');
      background.width=canvas.width;
      background.height=canvas.height;
      background.getContext('2d').drawImage(canvas,0,0);
    } else ctx.drawImage(background,0,0,width,height);
    if (hot===null) return;
    const a=Array.isArray(hot)?hot[0]:hot;
    if (!points[a]) return;
    const highlighted = Array.isArray(hot)?[hot]:pairs.filter(e => e[0]===a || e[1]===a);
    ctx.fillStyle='rgba(255,255,255,.69)';
    ctx.fillRect(0,0,width,height);
    for (const edge of highlighted) drawEdge(edge,true);
    ctx.globalAlpha=1;
    const active = new Set([a,...highlighted.map(([u,v])=>u===a?v:u)]);
    for (const i of active) if (onScreen(points[i])) dot(points[i],i===a || i===focus || Array.isArray(hot));
    for (const b of labels) if (active.has(b.i)) writeLabel(b);
  }
  function schedule(invalidate=true) {
    if (invalidate) background=null;
    if (!frame) frame=requestAnimationFrame(draw);
  }
  function resetHover() {
    tip.hidden=true;
    markRank(null);
    if (hot!==null) {
      hot=null;
      schedule(false);
    }
  }
  function zoom(factor,x=width/2,y=height/2) {
    const next = clamp(scale*factor,.6,12), k=next/scale;
    dx = (x-width/2)*(1-k)+dx*k;
    dy = (y-height/2)*(1-k)+dy*k;
    scale=next;
    canvas.style.touchAction = scale>1?'none':'pan-y';
    resetHover();
    schedule();
  }
  function fit() {
    dx=dy=0;
    zoom(1/scale);
  }
  function resize() {
    if (!canvas.clientWidth || !canvas.clientHeight) return;
    width=canvas.clientWidth;
    height=canvas.clientHeight;
    canvas.width=Math.round(width*(window.devicePixelRatio||1));
    canvas.height=Math.round(height*(window.devicePixelRatio||1));
    fit();
  }

  // Node and label targets take priority. For a line use distance to the finite segment.
  function hit(x,y,touch) {
    let best=null, dist=Infinity;
    for (const i of ids) {
      const p=points[i];
      if (!p || !onScreen(p)) continue;
      const d=(x-p.x)**2+(y-p.y)**2;
      if (d<dist && d<=Math.max(touch?14:7,p.r+2)**2) { best=i; dist=d; }
    }
    if (best!==null) return best;
    const label=labels.find(b=>inside(x,y,b,1));
    if (label) return label.i;
    dist = touch ? 49 : 12;
    for (const edge of pairs) {
      const p=points[edge[0]], q=points[edge[1]];
      if (!p || !q) continue;
      const vx=q.x-p.x, vy=q.y-p.y;
      const t=((x-p.x)*vx+(y-p.y)*vy)/(vx*vx+vy*vy);
      if (t<=0 || t>=1) continue;
      const d=(x-p.x-t*vx)**2+(y-p.y-t*vy)**2;
      if (d<dist) { best=edge; dist=d; }
    }
    return best;
  }
  function inspect(target,x,y) {
    if (target===null) {resetHover();canvas.style.cursor='grab';return;}
    const edge = Array.isArray(target);
    canvas.style.cursor=edge?'help':'pointer';
    if (hot!==target || tip.hidden) {
      hot=target;
      markRank(edge?null:target);
      tip.textContent = edge
        ? name(target[0])+' & '+name(target[1])+'\n'+target[2]+(target[2]===1?' shared edition':' shared editions')
        : name(target)+'\n'+count(target)+' of 60 editions';
      tip.hidden=false;
      schedule(false);
    }
    tip.style.left = clamp(x-tip.offsetWidth/2,0,width-tip.offsetWidth)+'px';
    tip.style.top = (y>tip.offsetHeight+20?y-tip.offsetHeight-16:y+16)+'px';
  }
  let drag=null;
  canvas.onwheel=e=>{
    e.preventDefault();
    zoom(Math.exp(-Math.sign(e.deltaY)*.15),e.offsetX,e.offsetY);
  };
  canvas.onpointerdown=e=>{
    if (!e.isPrimary || e.button!==0) return;
    canvas.setPointerCapture(e.pointerId);
    drag={x:e.offsetX,y:e.offsetY,dx,dy,moved:false};
  };
  canvas.onpointermove=e=>{
    if (!e.isPrimary || (!background && !drag)) return;
    const x=e.offsetX,y=e.offsetY;
    if (drag) {
      const mx=x-drag.x, my=y-drag.y;
      if (Math.hypot(mx,my)>5) drag.moved=true;
      if (drag.moved) {
        canvas.style.cursor='grabbing';
        resetHover();
        dx=drag.dx+mx;
        dy=drag.dy+my;
        schedule();
      }
    } else if (e.pointerType!=='touch') inspect(hit(x,y,false),x,y);
  };
  canvas.onpointerup=e=>{
    if (!e.isPrimary || !drag) return;
    const moved=drag.moved;
    drag=null;
    canvas.style.cursor='grab';
    if (moved || !background) {schedule();return;}
    const target=hit(e.offsetX,e.offsetY,e.pointerType==='touch');
    if (Array.isArray(target)) inspect(target,e.offsetX,e.offsetY);
    else {
      resetHover();
      select(target);
    }
  };
  canvas.onpointercancel=()=>{drag=null;schedule();};
  canvas.onpointerleave=e=>{if(e.pointerType!=='touch') resetHover();};
  document.getElementById('plus').onclick=()=>zoom(1.4);
  document.getElementById('minus').onclick=()=>zoom(1/1.4);
  document.getElementById('fit').onclick=fit;
  new ResizeObserver(resize).observe(canvas);
  return {
    show(names,edges,selected) {
      ids=names;
      pairs=edges;
      focus=selected;
      resize();
    },
    highlight(id) {
      hot=id;
      schedule(false);
    }
  };
}

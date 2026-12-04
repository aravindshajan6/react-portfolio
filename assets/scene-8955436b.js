import{W as pe,S as U,P as ge,B as we,a as z,b as ye,V as E,c as W,d as D,e as ae,N as xe,f as Se,M as oe,g as V,h as j,G as ne,T as Me,C as le,i as be,A as ke,j as Te,k as Pe,l as Re,m as Ae,R as Ce,n as Fe,L as Ge,o as ze}from"./three-6edf47a1.js";import{buildStages as Ee}from"./shapes-57147263.js";const Ie=`
  uniform float uTime;
  uniform float uStage;
  uniform float uPx;
  uniform float uSize;
  uniform float uStill;
  uniform vec2 uPointer;
  uniform float uPointerOn;
  uniform vec4 uSlash;   // origin.xy, direction.xy
  uniform float uSlashT; // 1 → 0 after a strike
  uniform vec4 uStageA;  // brightness of each stage (dense shapes need less)
  uniform float uLit;    // share of the opening cloud that is lit
  uniform float uFall;   // 0 → 1: the shape breaks into characters and drops
  attribute vec3 p0; attribute vec3 p1; attribute vec3 p2; attribute vec3 p3;
  attribute vec3 c0; attribute vec3 c1; attribute vec3 c2; attribute vec3 c3;
  attribute vec4 aRnd;
  varying vec3 vCol;
  varying float vFade;
  varying float vGlyph; // 0 = dot, 1 = character
  varying float vCell;  // which character

  vec3 pickP(float i) { return i < 0.5 ? p0 : i < 1.5 ? p1 : i < 2.5 ? p2 : p3; }
  vec3 pickC(float i) { return i < 0.5 ? c0 : i < 1.5 ? c1 : i < 2.5 ? c2 : c3; }
  float pickA(float i) { return i < 0.5 ? uStageA.x : i < 1.5 ? uStageA.y : i < 2.5 ? uStageA.z : uStageA.w; }

  void main() {
    float s = clamp(uStage, 0.0, 3.0);
    float i0 = floor(s);
    float i1 = min(i0 + 1.0, 3.0);
    float f = s - i0;

    // each particle leaves at its own moment, so shapes dissolve and re-form
    float t = clamp((f - aRnd.x * 0.45) / 0.55, 0.0, 1.0);
    t = t * t * (3.0 - 2.0 * t);

    vec3 pos = mix(pickP(i0), pickP(i1), t);
    vCol = mix(pickC(i0), pickC(i1), t);

    float move = 1.0 - uStill;
    // arc out while travelling between shapes
    float fly = sin(t * 3.14159);
    pos += fly * move * 0.9 * vec3(
      sin(aRnd.y * 40.0 + uTime * 0.6),
      cos(aRnd.z * 40.0 + uTime * 0.5),
      sin(aRnd.w * 40.0 + uTime * 0.4));

    // embers drift; formed shapes only shimmer
    float ember = (i0 < 0.5) ? 1.0 - t : 0.0;
    pos += ember * move * vec3(
      sin(uTime * 0.25 + aRnd.y * 30.0) * 0.4,
      cos(uTime * 0.2 + aRnd.z * 30.0) * 0.3 + mod(uTime * 0.12 + aRnd.w, 1.0) * 0.6 - 0.3,
      0.0);
    pos += (1.0 - ember) * move * 0.012 * vec3(
      sin(uTime * 1.7 + aRnd.y * 50.0), cos(uTime * 1.3 + aRnd.z * 50.0), 0.0);

    // the pointer pushes particles aside
    vec2 dp = pos.xy - uPointer;
    float push = smoothstep(0.85, 0.0, length(dp)) * uPointerOn;
    pos.xy += normalize(dp + 0.0001) * push * 0.32;
    pos.z += push * 0.5 * (aRnd.w - 0.5);

    // a strike parts everything along a line, then it heals
    vec2 rel = pos.xy - uSlash.xy;
    vec2 n = vec2(-uSlash.w, uSlash.z);
    float side = dot(rel, n);
    float cut = exp(-abs(side) * 1.8) * uSlashT;
    pos.xy += n * (side < 0.0 ? -1.0 : 1.0) * cut * 0.6 + uSlash.zw * cut * 0.25 * (aRnd.x - 0.5);

    // the end: each point lets go at its own moment, turns into a character
    // and drops. One in thirty becomes a glyph; the rest fall away as dust.
    float fd = clamp((uFall - aRnd.y * 0.5) / 0.5, 0.0, 1.0);
    float isGlyph = step(aRnd.z, 0.034);
    vGlyph = isGlyph * smoothstep(0.0, 0.1, fd);
    vCell = floor(mod(aRnd.x * 97.0 + floor(uTime * (2.0 + aRnd.w * 6.0)) * step(0.001, fd), 32.0));
    pos.y -= fd * fd * (2.5 + aRnd.x * 9.0);
    pos.x += sin(aRnd.w * 30.0 + fd * 5.0) * 0.14 * fd;

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = mix(uSize * (0.6 + aRnd.z * 0.9), 0.11 + aRnd.w * 0.08, vGlyph) * uPx / -mv.z;
    float twinkle = 1.0 - ember * (0.45 + 0.45 * sin(uTime * (0.8 + aRnd.y) + aRnd.x * 6.28));
    // only a third of the sparks are lit; the rest appear as they fly into a shape
    float lit = mix(1.0, step(aRnd.w, uLit), ember);
    vFade = mix(pickA(i0), pickA(i1), t) * twinkle * lit;
    vFade *= mix(1.0 - smoothstep(0.0, 0.45, fd), 1.0, isGlyph);
  }
`,Le=`
  uniform float uAlpha;
  uniform float uInk; // 0 on dark backgrounds, 1 on light
  varying vec3 vCol;
  uniform sampler2D uGlyphs; // 8 × 4 character atlas
  varying float vFade;
  varying float vGlyph;
  varying float vCell;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float dot = smoothstep(0.5, 0.12, d);
    vec2 cell = vec2(mod(vCell, 8.0), floor(vCell / 8.0));
    vec2 guv = vec2((cell.x + gl_PointCoord.x) / 8.0, 1.0 - (cell.y + gl_PointCoord.y) / 4.0);
    float glyph = texture2D(uGlyphs, guv).a;
    float a = mix(dot, glyph, vGlyph) * uAlpha * vFade;
    vec3 col = mix(vCol, vec3(0.5) + vCol * 0.5, vGlyph);
    col = mix(col, col * col * 0.62, uInk);
    gl_FragColor = vec4(col, a);
  }
`,Be=`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`,Oe=`
  uniform sampler2D tMap;
  uniform vec2 uRes;
  uniform float uTime;
  uniform float uAmt;
  uniform float uMono;
  uniform float uTone;
  uniform float uScan; // scanlines and grain; off for the opening cloud
  uniform float uInk;
  varying vec2 vUv;

  float h(float n) { return fract(sin(n * 91.345) * 47453.5453); }
  float h2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float lum(vec3 c) { return dot(c, vec3(0.45, 0.45, 0.2)); }

  void main() {
    vec2 uv = vUv;
    float tick = floor(uTime * 14.0);

    // thick slabs slip sideways
    float row = floor(uv.y * 46.0);
    float torn = step(0.96 - 0.3 * uAmt, h(row * 1.7 + tick));
    float shift = (h(row + tick * 3.1) - 0.5) * 0.18 * uAmt * torn;
    // hairline tears
    float row2 = floor(uv.y * 260.0);
    float torn2 = step(0.985 - 0.06 * uAmt, h(row2 + tick * 1.3));
    shift += (h(row2 * 2.0 + tick) - 0.5) * 0.32 * uAmt * torn2;
    uv.x += shift;

    // some bands smear into horizontal streaks
    float smear = step(0.94 - 0.14 * uAmt, h(row * 5.3 + floor(uTime * 6.0))) * step(0.02, uAmt);
    uv.x = mix(uv.x, floor(uv.x * 34.0) / 34.0, smear * 0.9);

    // blocky corruption, mostly in the lower half
    vec2 blk = floor(uv * vec2(30.0, 20.0));
    float bad = step(0.93 - 0.3 * uAmt, h2(blk + tick)) * smoothstep(0.62, 0.3, uv.y) * step(0.02, uAmt);
    uv += bad * (vec2(h2(blk + 1.0), h2(blk + 2.0)) - 0.5) * 0.09;

    // two offset samples: a ghost in black and white (a colour split if uMono < 1)
    float ca = 0.0005 + 0.007 * uAmt + abs(shift) * 0.16; // keep the body white, colour only at the fringes
    vec4 mag = texture2D(tMap, uv + vec2(ca, 0.0));
    vec4 grn = texture2D(tMap, uv - vec2(ca, 0.0));
    float lm = lum(mag.rgb);
    float lg = lum(grn.rgb);
    float gain = mix(1.45, 1.0, uInk);
    vec3 mono = vec3((lm + lg) * 0.5) * gain; // pure black and white
    vec3 col = mix(vec3(mag.r, grn.g, mag.b), mono, uMono);

    // grade: shadows sink into deep teal, highlights stay a cold near-white
    float L = clamp(dot(col, vec3(0.3333)), 0.0, 1.0);
    vec3 tone = mix(vec3(0.015, 0.05, 0.065), vec3(0.09, 0.33, 0.4), smoothstep(0.0, 0.5, L));
    tone = mix(tone, vec3(0.82, 0.95, 0.97), smoothstep(0.42, 1.0, L));
    col = mix(col, tone * min(1.0, max(mag.a, grn.a) * 4.0), uTone * (1.0 - uInk)); // nothing where the scene is empty
    float a = max(mag.a, grn.a);

    // corrupted blocks pick up a colour cast, only when colour is on
    vec3 tint = h2(blk + 7.0) > 0.5 ? vec3(0.45, 1.5, 0.6) : vec3(1.45, 0.5, 1.4);
    col = mix(col, col * tint, bad * 0.35 * (1.0 - uMono));

    // scanlines + grain, only where there is something to show
    col *= 1.0 - uScan * (0.08 - 0.08 * sin(vUv.y * uRes.y * 1.7));
    col += (h2(vUv * uRes + uTime) - 0.5) * 0.08 * a * uScan;

    gl_FragColor = vec4(col, a);
  }
`;function _e(){const g="0101010101010101010101{}<>/=;:+#",r=document.createElement("canvas");r.width=64*8,r.height=64*4;const h=r.getContext("2d");h.fillStyle="#fff",h.font=`600 ${64*.8}px "JetBrains Mono", ui-monospace, monospace`,h.textAlign="center",h.textBaseline="middle",[...g].slice(0,32).forEach((s,x)=>{h.fillText(s,x%8*64+64/2,Math.floor(x/8)*64+64/2+2)});const l=new le(r);return l.minFilter=Ge,l.generateMipmaps=!1,l}function De(g,{mobile:T=!1,reduce:r=!1,light:h=!1,photos:l=null}={}){const s=new pe({canvas:g,antialias:!1,alpha:!0,powerPreference:"high-performance"});s.setPixelRatio(Math.min(window.devicePixelRatio||1,2)),s.setClearColor(0,0);const x=new U,m=new ge(35,1,.1,50);m.position.set(0,0,9);const se=l?T?3e4:11e4:T?14e3:36e3,{pos:q,col:ie,rnd:re}=Ee(se,l),d=new we;d.setAttribute("position",new z(q[0],3)),q.forEach((e,a)=>d.setAttribute(`p${a}`,new z(e,3))),ie.forEach((e,a)=>d.setAttribute(`c${a}`,new z(e,3))),d.setAttribute("aRnd",new z(re,4)),d.boundingSphere=new ye(new E,12);const o={uTime:{value:0},uStage:{value:r?3:0},uPx:{value:1},uSize:{value:(T?.042:.032)*(l?.56:1)},uStill:{value:r?1:0},uPointer:{value:new W(99,99)},uPointerOn:{value:0},uSlash:{value:new D(0,0,1,0)},uSlashT:{value:0},uStageA:{value:l?new D(1,.25,.25,.25):new D(1,1,1,1)},uFall:{value:0},uLit:{value:l?.1:.33},uGlyphs:{value:_e()},uAlpha:{value:.75},uInk:{value:0}},I=new ae({uniforms:o,vertexShader:Ie,fragmentShader:Le,transparent:!0,blending:xe,depthTest:!1,depthWrite:!1}),ce=new Se(d,I),S=new oe({color:16777215,transparent:!0,opacity:0,depthTest:!1}),w=new V(new j(1,1),S);w.scale.set(.001,.03,1);const c=new ne;c.add(ce,w);const L=[];if(l!=null&&l.urls){const e=new Me;[{stage:1,url:l.urls.piece,width:5.2*.85,src:l.piece},{stage:2,url:l.urls.face,width:5.2*1.2,src:l.face},{stage:3,url:l.urls.figure,width:5.2*1,src:l.figure}].forEach(({stage:a,url:t,width:u,src:y})=>{const v=e.load(t),f=new oe({map:v,transparent:!0,opacity:0,depthTest:!1,depthWrite:!1});f.color.setScalar(1.7);const n=new V(new j(u,u*y.h/y.w),f);n.renderOrder=-1,c.add(n),L.push({stage:a,m:f,tex:v,plate:n})})}x.add(c);const ue=l?{2:[[-.429,-.505,.443,.196],[.411,-.505,.443,.196],[.016,.523,.261,.261]],3:[[-.358,.513,.364,.159],[.341,.513,.364,.159],[.013,1.37,.216,.216]]}:{},N=(()=>{const e=document.createElement("canvas");e.width=128,e.height=128;const a=e.getContext("2d"),t=a.createRadialGradient(64,64,0,64,64,64);return t.addColorStop(0,"rgba(255,255,255,1)"),t.addColorStop(.18,"rgba(120,240,255,0.9)"),t.addColorStop(.5,"rgba(40,190,220,0.25)"),t.addColorStop(1,"rgba(0,120,160,0)"),a.fillStyle=t,a.fillRect(0,0,128,128),new le(e)})(),M=new ne,P=[];Object.entries(ue).forEach(([e,a])=>{a.forEach(([t,u,y,v])=>{const f=new be({map:N,blending:ke,depthTest:!1,transparent:!0,opacity:0}),n=new Te(f);n.position.set(t,u,.15),n.scale.set(y,v,1),M.add(n),P.push({stage:Number(e),m:f})})});const $=new U;$.add(M);const R=new Pe(2,2,{depthBuffer:!1}),b={tMap:{value:R.texture},uRes:{value:new W(1,1)},uTime:o.uTime,uAmt:{value:0},uMono:{value:1},uTone:{value:1},uScan:{value:0},uInk:{value:0}},H=new ae({uniforms:b,vertexShader:Be,fragmentShader:Oe,blending:Re,depthTest:!1,depthWrite:!1}),B=new V(new j(2,2),H);B.frustumCulled=!1;const J=new U;J.add(B);const me=new Ae,Q=e=>{b.uInk.value=e?1:0,o.uInk.value=e?1:0,o.uAlpha.value=.92,S.color.set(e?1710626:16777215),I.needsUpdate=!0};Q(h);let A=1,O=1;const Y=()=>{A=g.clientWidth||1,O=g.clientHeight||1,s.setSize(A,O,!1),R.setSize(s.domElement.width,s.domElement.height),b.uRes.value.set(s.domElement.width,s.domElement.height),m.aspect=A/O,m.updateProjectionMatrix();const e=A<900,a=2*Math.tan(m.fov*Math.PI/360)*m.position.z,t=a*m.aspect,u=e?Math.min(1,t/5.6):Math.min(1.15,t/9.5);c.scale.setScalar(u),c.position.set(e?0:t*.2,e?a*.2:0,0),o.uPx.value=s.domElement.height/(2*Math.tan(m.fov*Math.PI/360))*u};Y();const i={fall:0,target:o.uStage.value,px:0,py:0,hasPointer:!1,slashT:0},K=new Ce,fe=new Fe(new E(0,0,1),0),X=new E,C=new W,Z=(e,a)=>{const t=g.getBoundingClientRect();return C.set((e-t.left)/t.width*2-1,-((a-t.top)/t.height*2-1)),K.setFromCamera(C,m),K.ray.intersectPlane(fe,X)?c.worldToLocal(X.clone()):null},he=(e,a)=>{const t=Z(e,a);t&&(o.uPointer.value.set(t.x,t.y),i.px=C.x,i.py=C.y,i.hasPointer=!0)},de=()=>{i.hasPointer=!1},ve=(e,a)=>{if(r)return;const t=Z(e,a)||new E,u=(Math.random()<.5?1:-1)*(.5+Math.random()*.5);o.uSlash.value.set(t.x,t.y,Math.cos(u),Math.sin(u)),i.slashT=1,w.position.set(t.x,t.y,.6),w.rotation.z=u};let F=0,k=!1;const ee=new ze,te=()=>{const e=Math.min(ee.getDelta(),.05);o.uTime.value+=e;const a=o.uStage;a.value+=(i.target-a.value)*Math.min(1,e*(r?60:4.5)),o.uFall.value+=(i.fall-o.uFall.value)*Math.min(1,e*(r?60:7)),o.uPointerOn.value+=((i.hasPointer?1:0)-o.uPointerOn.value)*Math.min(1,e*6);const t=r?0:Math.sin(o.uTime.value*.4)*.06,u=(i.hasPointer?i.px*.32:0)+t,y=i.hasPointer?-i.py*.2:0;if(c.rotation.y+=(u-c.rotation.y)*Math.min(1,e*3),c.rotation.x+=(y-c.rotation.x)*Math.min(1,e*3),i.slashT>.001){i.slashT*=Math.exp(-e*2.2);const n=i.slashT;o.uSlashT.value=Math.sin(Math.min(1,(1-n)*9)*1.5708)*n,S.opacity=Math.max(0,n*2-1.2),w.scale.x=.001+(1-n)*60}else o.uSlashT.value!==0&&(o.uSlashT.value=0,S.opacity=0);let v=0;if(!r){const p=o.uTime.value*.23%1,G=p>.9?Math.sin((p-.9)/.1*Math.PI):0,_=Math.min(1,Math.abs(a.value-Math.round(a.value))*2.4);v=Math.min(1,.04+G*.55+_*.7+i.slashT*.4+Math.sin(o.uFall.value*Math.PI)*.5)}const f=Math.min(1,Math.max(0,a.value*1.6-.3));if(b.uAmt.value=v*f,b.uScan.value=f,s.setRenderTarget(R),s.clear(),s.render(x,m),s.setRenderTarget(null),s.render(J,me),L.forEach(n=>{const p=Math.max(0,1-Math.abs(a.value-n.stage)*3.2);n.m.opacity=p*p*(1-Math.min(1,o.uFall.value*3.5)),n.plate.visible=n.m.opacity>.003}),P.length){M.position.copy(c.position),M.quaternion.copy(c.quaternion),M.scale.copy(c.scale);const n=r?1:.85+.15*Math.sin(o.uTime.value*3.1)*Math.sin(o.uTime.value*1.3),p=o.uInk.value;P.forEach(G=>{const _=Math.max(0,1-Math.abs(a.value-G.stage)*3);G.m.opacity=_*(1-Math.min(1,o.uFall.value*4))*n*(1-p*.6)}),s.autoClear=!1,s.render($,m),s.autoClear=!0}k&&(F=requestAnimationFrame(te))};return{setFall:e=>{i.fall=r?0:e},setStage:e=>{i.target=e},setPointer:he,clearPointer:de,slash:ve,setLight:Q,resize:Y,start:()=>{k||(k=!0,ee.getDelta(),F=requestAnimationFrame(te))},stop:()=>{k=!1,cancelAnimationFrame(F)},dispose:()=>{k=!1,cancelAnimationFrame(F),d.dispose(),I.dispose(),w.geometry.dispose(),S.dispose(),o.uGlyphs.value.dispose(),N.dispose(),L.forEach(e=>{e.tex.dispose(),e.m.dispose(),e.plate.geometry.dispose()}),P.forEach(e=>e.m.dispose()),R.dispose(),H.dispose(),B.geometry.dispose(),s.dispose()}}}export{De as createOniScene};

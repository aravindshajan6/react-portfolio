import{W as Fe,S as K,P as Ee,B as Ge,a as W,b as Le,V as z,c as X,d as Z,e as ee,N as Ie,f as ze,M as Ue,g as te,h as ae,G as ge,T as De,i as Oe,C as xe,j as _e,A as Be,k as Ve,l as We,m as je,n as He,R as qe,o as Ne,L as $e,p as Je}from"./three-59dbfae1.js";import{buildStages as Qe,PLATE_WIDTH as j,PLATE_SHIFT as Ye}from"./shapes-60abc33e.js";const Ke=`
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
  uniform float uFly;    // 1 while the points should show mid-flight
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
    // and drops. About one in eighty becomes a glyph; the rest fall away as dust.
    float fd = clamp((uFall - aRnd.y * 0.5) / 0.5, 0.0, 1.0);
    float isGlyph = step(aRnd.z, 0.012);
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
    // hidden while the footage shows; bright on the way into it and once the
    // points start to fall
    vFade = max(max(mix(pickA(i0), pickA(i1), t), fly * uFly), smoothstep(0.0, 0.15, fd)) * twinkle * lit;
    // dust fades early; the characters fade before they reach the text below,
    // where the ones that write it take over (Decode.jsx)
    vFade *= mix((1.0 - smoothstep(0.0, 0.28, fd)) * 0.6, 1.0 - smoothstep(0.5, 0.8, fd), isGlyph);
  }
`,Xe=`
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
`,Ze=`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`,et=`
  uniform sampler2D mapA; // two neighbouring frames of the footage,
  uniform sampler2D mapB; // cross-faded by uMix so slow scrolling stays fluid
  uniform float uMix;
  uniform float uOpacity;
  uniform float uGain;
  varying vec2 vUv;
  // a frame with a light sharpen: each pixel pushed away from its neighbours
  vec3 frame(sampler2D t) {
    vec2 px = vec2(1.0 / 1280.0, 1.0 / 720.0);
    vec3 c = texture2D(t, vUv).rgb;
    vec3 around = (texture2D(t, vUv + vec2(px.x, 0.0)).rgb + texture2D(t, vUv - vec2(px.x, 0.0)).rgb
      + texture2D(t, vUv + vec2(0.0, px.y)).rgb + texture2D(t, vUv - vec2(0.0, px.y)).rgb) * 0.25;
    return max(c + (c - around) * 0.6, 0.0);
  }
  void main() {
    vec3 c = mix(frame(mapA), frame(mapB), uMix);
    // fades out on the left, under the copy, and softly at the other edges
    // (keep in step with plateFade in shapes.js)
    float top = 1.0 - vUv.y;
    float edge = smoothstep(0.0, 0.14, vUv.x) * (1.0 - smoothstep(0.8, 0.93, vUv.x))
      * smoothstep(0.0, 0.14, top) * (1.0 - smoothstep(0.86, 1.0, top));
    float key = smoothstep(0.03, 0.14, max(c.r, max(c.g, c.b)));
    gl_FragColor = vec4(c * uGain, uOpacity * edge * key);
  }
`,tt=`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`,at=`
  uniform sampler2D tMap;
  uniform vec2 uRes;
  uniform float uTime;
  uniform float uAmt;
  uniform float uMono;
  uniform float uTone;
  uniform float uScan; // scanlines and grain; off for the opening cloud
  uniform float uInk;
  uniform float uLift;    // how far the film has scrolled off the top, in screen heights
  uniform float uPageInk; // 1 when the page under the film is light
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
    float ca = 0.007 * uAmt + abs(shift) * 0.16; // none at rest, so the image stays sharp // keep the body white, colour only at the fringes
    vec4 mag = texture2D(tMap, uv + vec2(ca, 0.0));
    vec4 grn = texture2D(tMap, uv - vec2(ca, 0.0));
    float lm = lum(mag.rgb);
    float lg = lum(grn.rgb);
    float gain = mix(1.45, 1.0, uInk);
    // pure black and white. Highlights roll off instead of clipping, so the
    // orb keeps its plasma instead of burning out to a flat disc
    float lv = (lm + lg) * 0.5;
    vec3 mono = vec3(mix(1.22 * (1.0 - exp(-1.7 * lv)), lv * gain, uInk));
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
    col *= 1.0 - uScan * (0.04 - 0.04 * sin(vUv.y * uRes.y * 1.7));
    col += (h2(vUv * uRes + uTime) - 0.5) * 0.04 * a * uScan;

    // below the film's bottom edge the points are over the next section:
    // on a light page they turn to ink so they still show
    col = mix(col, vec3(0.05, 0.06, 0.07) * a, step(vUv.y, uLift) * uPageInk);

    gl_FragColor = vec4(col, a);
  }
`;function ot(){const T="0101010101010101010101{}<>/=;:+#",r=document.createElement("canvas");r.width=64*8,r.height=64*4;const x=r.getContext("2d");x.fillStyle="#fff",x.font=`600 ${64*.8}px "JetBrains Mono", ui-monospace, monospace`,x.textAlign="center",x.textBaseline="middle",[...T].slice(0,32).forEach((l,R)=>{x.fillText(l,R%8*64+64/2,Math.floor(R/8)*64+64/2+2)});const s=new xe(r);return s.minFilter=$e,s.generateMipmaps=!0,s}function lt(T,{mobile:A=!1,reduce:r=!1,light:x=!1,photos:s=null}={}){var ve,pe;const l=new Fe({canvas:T,antialias:!1,alpha:!0,powerPreference:"high-performance"});l.setPixelRatio(Math.min(window.devicePixelRatio||1,2)),l.setClearColor(0,0);const R=new K,f=new Ee(35,1,.1,50);f.position.set(0,0,9);const we=s?A?3e4:11e4:A?14e3:36e3,{pos:oe,col:ye,rnd:Me}=Qe(we,s),w=new Ge;w.setAttribute("position",new W(oe[0],3)),oe.forEach((e,a)=>w.setAttribute(`p${a}`,new W(e,3))),ye.forEach((e,a)=>w.setAttribute(`c${a}`,new W(e,3))),w.setAttribute("aRnd",new W(Me,4)),w.boundingSphere=new Le(new z,12);const n={uTime:{value:0},uStage:{value:r?3:0},uPx:{value:1},uSize:{value:(A?.042:.032)*(s?.56:1)},uStill:{value:r?1:0},uPointer:{value:new X(99,99)},uPointerOn:{value:0},uSlash:{value:new Z(0,0,1,0)},uSlashT:{value:0},uStageA:{value:s?new Z(1,0,0,0):new Z(1,1,1,1)},uFall:{value:0},uFly:{value:1},uLit:{value:s?.1:.33},uGlyphs:{value:ot()},uAlpha:{value:.75},uInk:{value:0}},H=new ee({uniforms:n,vertexShader:Ke,fragmentShader:Xe,transparent:!0,blending:Ie,depthTest:!1,depthWrite:!1}),be=new ze(w,H),C=new Ue({color:16777215,transparent:!0,opacity:0,depthTest:!1}),S=new te(new ae(1,1),C);S.scale.set(.001,.03,1);const h=new ge;h.add(be,S);const F=24;let u=null,m=null;if(s!=null&&s.film){const e=new De().load(r?s.film.last:s.film.first),a=new ee({uniforms:{mapA:{value:e},mapB:{value:e},uMix:{value:0},uOpacity:{value:0},uGain:{value:1}},vertexShader:Ze,fragmentShader:et,transparent:!0,depthTest:!1,depthWrite:!1});u=new te(new ae(j,j*9/16),a),u.renderOrder=-1,u.position.x=Ye,u.visible=!1,h.add(u),m={still:e,pos:0,copies:[]},r||["mapA","mapB"].forEach(t=>{const i=document.createElement("video");i.muted=!0,i.playsInline=!0,i.preload="auto",i.src=A?s.film.video:s.film.videoHd;const d={el:i,tex:null,shown:-1,asked:-1};i.addEventListener("loadeddata",()=>{d.tex=new Oe(i),a.uniforms[t].value=d.tex,d.shown=Math.max(0,Math.round(i.currentTime*F-.5))},{once:!0}),i.addEventListener("seeked",()=>{d.shown=Math.max(0,Math.round(i.currentTime*F-.5))}),i.play().then(()=>i.pause()).catch(()=>{}),m.copies.push(d)})}R.add(h);const ke={},ne=(()=>{const e=document.createElement("canvas");e.width=128,e.height=128;const a=e.getContext("2d"),t=a.createRadialGradient(64,64,0,64,64,64);return t.addColorStop(0,"rgba(255,255,255,1)"),t.addColorStop(.18,"rgba(120,240,255,0.9)"),t.addColorStop(.5,"rgba(40,190,220,0.25)"),t.addColorStop(1,"rgba(0,120,160,0)"),a.fillStyle=t,a.fillRect(0,0,128,128),new xe(e)})(),E=new ge,U=[];Object.entries(ke).forEach(([e,a])=>{a.forEach(([t,i,d,$])=>{const L=new _e({map:ne,blending:Be,depthTest:!1,transparent:!0,opacity:0}),P=new Ve(L);P.position.set(t,i,.15),P.scale.set(d,$,1),E.add(P),U.push({stage:Number(e),m:L})})});const ie=new K;ie.add(E);const D=new We(2,2,{depthBuffer:!1}),y={tMap:{value:D.texture},uRes:{value:new X(1,1)},uTime:n.uTime,uAmt:{value:0},uMono:{value:1},uTone:{value:0},uScan:{value:0},uInk:{value:0},uLift:{value:0},uPageInk:{value:0}},le=new ee({uniforms:y,vertexShader:tt,fragmentShader:at,blending:je,depthTest:!1,depthWrite:!1}),q=new te(new ae(2,2),le);q.frustumCulled=!1;const se=new K;se.add(q);const Te=new He,re=e=>{y.uInk.value=e?1:0,n.uInk.value=e?1:0,n.uAlpha.value=.92,C.color.set(e?1710626:16777215),H.needsUpdate=!0};re(x);let M=1,b=1;const N=()=>{M=T.clientWidth||1,b=T.clientHeight||1,l.setSize(M,b,!1),D.setSize(l.domElement.width,l.domElement.height),y.uRes.value.set(l.domElement.width,l.domElement.height),f.aspect=M/b,f.updateProjectionMatrix();const e=M<900,a=2*Math.tan(f.fov*Math.PI/360)*f.position.z,t=a*f.aspect,i=e?Math.min(1,t/5.6):Math.min(1.15,t/9.5);h.scale.setScalar(i),h.position.set(e?0:t*.2,e?a*.2:0,0),n.uPx.value=l.domElement.height/(2*Math.tan(f.fov*Math.PI/360))*i};N();const o={lift:0,lifted:-1,scrub:0,fall:0,target:n.uStage.value,px:0,py:0,hasPointer:!1,slashT:0},ue=new qe,Se=new Ne(new z(0,0,1),0),ce=new z,O=new X,fe=(e,a)=>{const t=T.getBoundingClientRect();return O.set((e-t.left)/t.width*2-1,-((a-t.top)/t.height*2-1)),ue.setFromCamera(O,f),ue.ray.intersectPlane(Se,ce)?h.worldToLocal(ce.clone()):null},Pe=(e,a)=>{const t=fe(e,a);t&&(n.uPointer.value.set(t.x,t.y),o.px=O.x,o.py=O.y,o.hasPointer=!0)},Ae=()=>{o.hasPointer=!1},Re=(e,a)=>{if(r)return;const t=fe(e,a)||new z,i=(Math.random()<.5?1:-1)*(.5+Math.random()*.5);n.uSlash.value.set(t.x,t.y,Math.cos(i),Math.sin(i)),o.slashT=1,S.position.set(t.x,t.y,.6),S.rotation.z=i};let _=0,G=!1;const c={sum:0,n:0,skip:2,ratio:l.getPixelRatio()},he=new Je,me=()=>{const e=he.getDelta(),a=Math.min(e,.05);if(n.uTime.value+=a,e<.25&&(c.sum+=e,c.n+=1,c.n>=45)){const v=c.sum/c.n;c.sum=0,c.n=0,c.skip>0?c.skip-=1:v>.023&&c.ratio>.7&&(c.ratio=Math.max(.7,c.ratio*.8),l.setPixelRatio(c.ratio),N(),c.skip=1)}const t=n.uStage;t.value+=(o.target-t.value)*Math.min(1,a*(r?60:4.5)),n.uFall.value+=(o.fall-n.uFall.value)*Math.min(1,a*(r?60:7)),n.uPointerOn.value+=((o.hasPointer?1:0)-n.uPointerOn.value)*Math.min(1,a*6);const i=r?0:Math.sin(n.uTime.value*.4)*.06,d=(o.hasPointer?o.px*.32:0)+i,$=o.hasPointer?-o.py*.2:0;if(h.rotation.y+=(d-h.rotation.y)*Math.min(1,a*3),h.rotation.x+=($-h.rotation.x)*Math.min(1,a*3),o.slashT>.001){o.slashT*=Math.exp(-a*2.2);const v=o.slashT;n.uSlashT.value=Math.sin(Math.min(1,(1-v)*9)*1.5708)*v,C.opacity=Math.max(0,v*2-1.2),S.scale.x=.001+(1-v)*60}else n.uSlashT.value!==0&&(n.uSlashT.value=0,C.opacity=0);let L=0;if(!r){const g=n.uTime.value*.23%1,k=g>.9?Math.sin((g-.9)/.1*Math.PI):0,p=t.value<1?Math.min(1,Math.abs(t.value-Math.round(t.value))*2.4):0;L=Math.min(1,.012+k*.18+p*.3+o.slashT*.22+Math.sin(n.uFall.value*Math.PI)*.05*(1-Math.min(1,o.lift*4)))}const P=Math.min(1,Math.max(0,t.value*1.6-.3));if(y.uAmt.value=L*P*(1-Math.min(1,n.uFall.value*2.5)*.85),y.uScan.value=P*(1-Math.min(1,o.lift*3)),o.lift!==o.lifted&&(o.lifted=o.lift,o.lift>0?f.setViewOffset(M,b,0,o.lift*b,M,b):f.clearViewOffset(),y.uLift.value=o.lift),l.setRenderTarget(D),l.clear(),l.render(R,f),l.setRenderTarget(null),l.render(se,Te),u){const v=Math.min(1,Math.max(0,(t.value-.72)/.28)),g=Math.min(1,n.uFall.value/.32),k=v*v*(1-g*g*(3-2*g));u.material.uniforms.uOpacity.value=k,u.visible=k>.003,n.uFly.value=t.value<1?1:0;const[p,V]=m.copies;if(p&&p.el.duration){const de=Math.floor(p.el.duration*F)-1;m.pos+=(o.scrub*de-m.pos)*Math.min(1,a*5.5);const J=Math.min(de-1,Math.max(0,Math.floor(m.pos)));m.copies.forEach((I,Ce)=>{const Y=J%2===Ce?J:J+1;I.tex&&Y!==I.asked&&!I.el.seeking&&(I.asked=Y,I.el.currentTime=(Y+.5)/F)});let Q=0;p.shown>=0&&V.shown>=0&&p.shown!==V.shown?Q=Math.min(1,Math.max(0,(m.pos-p.shown)/(V.shown-p.shown))):p.shown<0&&V.shown>=0&&(Q=1),u.material.uniforms.uMix.value=Q}}if(U.length){E.position.copy(h.position),E.quaternion.copy(h.quaternion),E.scale.copy(h.scale);const v=r?1:.85+.15*Math.sin(n.uTime.value*3.1)*Math.sin(n.uTime.value*1.3),g=n.uInk.value;U.forEach(k=>{const p=Math.max(0,1-Math.abs(t.value-k.stage)*3);k.m.opacity=p*(1-Math.min(1,n.uFall.value*4))*v*(1-g*.6)}),l.autoClear=!1,l.render(ie,f),l.autoClear=!0}G&&(_=requestAnimationFrame(me))},B=new z;return{hitTime:(pe=(ve=s==null?void 0:s.film)==null?void 0:ve.hit)==null?void 0:pe.at,hit:()=>{if(!u||!s.film.hit)return null;const{u:e,v:a}=s.film.hit;B.set((e-.5)*j,(.5-a)*(j*9/16),0),u.localToWorld(B).project(f);const[t]=m.copies,i=t&&t.el.duration?Math.floor(t.el.duration*F)-1:0;return{x:(B.x*.5+.5)*M,y:(-B.y*.5+.5)*b,playhead:i?m.pos/i:o.scrub}},setLift:e=>{o.lift=Math.max(0,e)},setPageLight:e=>{y.uPageInk.value=e?1:0},setScrub:e=>{o.scrub=Math.min(1,Math.max(0,e))},setFall:e=>{o.fall=r?0:e},setStage:e=>{o.target=e},setPointer:Pe,clearPointer:Ae,slash:Re,setLight:re,resize:N,start:()=>{G||(G=!0,he.getDelta(),_=requestAnimationFrame(me))},stop:()=>{G=!1,cancelAnimationFrame(_),l.setRenderTarget(null),l.clear()},dispose:()=>{G=!1,cancelAnimationFrame(_),w.dispose(),H.dispose(),S.geometry.dispose(),C.dispose(),n.uGlyphs.value.dispose(),ne.dispose(),u&&(u.material.dispose(),u.geometry.dispose(),m.still.dispose(),m.copies.forEach(e=>{var a;(a=e.tex)==null||a.dispose(),e.el.removeAttribute("src"),e.el.load()})),U.forEach(e=>e.m.dispose()),D.dispose(),le.dispose(),q.geometry.dispose(),l.dispose()}}}export{lt as createOniScene};

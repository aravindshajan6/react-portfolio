import{W as Ae,S as Q,P as Re,B as Ce,a as B,b as Fe,V,c as Y,d as K,e as X,N as Ee,f as Ge,M as Le,g as Z,h as ee,G as me,T as ze,i as Ie,C as pe,j as Ue,A as Oe,k as De,l as _e,m as Be,n as Ve,R as We,o as je,L as He,p as qe}from"./three-59dbfae1.js";import{buildStages as Ne,PLATE_WIDTH as ve,PLATE_SHIFT as $e}from"./shapes-b7c85b0b.js";const Je=`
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
    // hidden while the footage shows; bright on the way into it and once the
    // points start to fall
    vFade = max(max(mix(pickA(i0), pickA(i1), t), fly * uFly), smoothstep(0.0, 0.15, fd)) * twinkle * lit;
    // dust fades early; the characters last until they have landed
    vFade *= mix(1.0 - smoothstep(0.0, 0.45, fd), 1.0 - smoothstep(0.82, 1.0, fd), isGlyph);
  }
`,Qe=`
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
`,Ye=`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`,Ke=`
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
    float edge = smoothstep(0.04, 0.34, vUv.x) * (1.0 - smoothstep(0.8, 0.93, vUv.x))
      * smoothstep(0.0, 0.14, top) * (1.0 - smoothstep(0.86, 1.0, top));
    float key = smoothstep(0.03, 0.14, max(c.r, max(c.g, c.b)));
    gl_FragColor = vec4(c * uGain, uOpacity * edge * key);
  }
`,Xe=`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`,Ze=`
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
    col *= 1.0 - uScan * (0.04 - 0.04 * sin(vUv.y * uRes.y * 1.7));
    col += (h2(vUv * uRes + uTime) - 0.5) * 0.04 * a * uScan;

    // below the film's bottom edge the points are over the next section:
    // on a light page they turn to ink so they still show
    col = mix(col, vec3(0.05, 0.06, 0.07) * a, step(vUv.y, uLift) * uPageInk);

    gl_FragColor = vec4(col, a);
  }
`;function et(){const b="0101010101010101010101{}<>/=;:+#",s=document.createElement("canvas");s.width=64*8,s.height=64*4;const x=s.getContext("2d");x.fillStyle="#fff",x.font=`600 ${64*.8}px "JetBrains Mono", ui-monospace, monospace`,x.textAlign="center",x.textBaseline="middle",[...b].slice(0,32).forEach((i,R)=>{x.fillText(i,R%8*64+64/2,Math.floor(R/8)*64+64/2+2)});const r=new pe(s);return r.minFilter=He,r.generateMipmaps=!0,r}function ot(b,{mobile:A=!1,reduce:s=!1,light:x=!1,photos:r=null}={}){const i=new Ae({canvas:b,antialias:!1,alpha:!0,powerPreference:"high-performance"});i.setPixelRatio(Math.min(window.devicePixelRatio||1,2)),i.setClearColor(0,0);const R=new Q,f=new Re(35,1,.1,50);f.position.set(0,0,9);const de=r?A?3e4:11e4:A?14e3:36e3,{pos:te,col:ge,rnd:xe}=Ne(de,r),w=new Ce;w.setAttribute("position",new B(te[0],3)),te.forEach((e,a)=>w.setAttribute(`p${a}`,new B(e,3))),ge.forEach((e,a)=>w.setAttribute(`c${a}`,new B(e,3))),w.setAttribute("aRnd",new B(xe,4)),w.boundingSphere=new Fe(new V,12);const n={uTime:{value:0},uStage:{value:s?3:0},uPx:{value:1},uSize:{value:(A?.042:.032)*(r?.56:1)},uStill:{value:s?1:0},uPointer:{value:new Y(99,99)},uPointerOn:{value:0},uSlash:{value:new K(0,0,1,0)},uSlashT:{value:0},uStageA:{value:r?new K(1,0,0,0):new K(1,1,1,1)},uFall:{value:0},uFly:{value:1},uLit:{value:r?.1:.33},uGlyphs:{value:et()},uAlpha:{value:.75},uInk:{value:0}},W=new X({uniforms:n,vertexShader:Je,fragmentShader:Qe,transparent:!0,blending:Ee,depthTest:!1,depthWrite:!1}),we=new Ge(w,W),C=new Le({color:16777215,transparent:!0,opacity:0,depthTest:!1}),k=new Z(new ee(1,1),C);k.scale.set(.001,.03,1);const c=new me;c.add(we,k);const z=24;let h=null,p=null;if(r!=null&&r.film){const e=new ze().load(s?r.film.last:r.film.first),a=new X({uniforms:{mapA:{value:e},mapB:{value:e},uMix:{value:0},uOpacity:{value:0},uGain:{value:1}},vertexShader:Ye,fragmentShader:Ke,transparent:!0,depthTest:!1,depthWrite:!1});h=new Z(new ee(ve,ve*9/16),a),h.renderOrder=-1,h.position.x=$e,h.visible=!1,c.add(h),p={still:e,pos:0,copies:[]},s||["mapA","mapB"].forEach(t=>{const l=document.createElement("video");l.muted=!0,l.playsInline=!0,l.preload="auto",l.src=A?r.film.video:r.film.videoHd;const d={el:l,tex:null,shown:-1,asked:-1};l.addEventListener("loadeddata",()=>{d.tex=new Ie(l),a.uniforms[t].value=d.tex,d.shown=Math.max(0,Math.round(l.currentTime*z-.5))},{once:!0}),l.addEventListener("seeked",()=>{d.shown=Math.max(0,Math.round(l.currentTime*z-.5))}),l.play().then(()=>l.pause()).catch(()=>{}),p.copies.push(d)})}R.add(c);const ye={},ae=(()=>{const e=document.createElement("canvas");e.width=128,e.height=128;const a=e.getContext("2d"),t=a.createRadialGradient(64,64,0,64,64,64);return t.addColorStop(0,"rgba(255,255,255,1)"),t.addColorStop(.18,"rgba(120,240,255,0.9)"),t.addColorStop(.5,"rgba(40,190,220,0.25)"),t.addColorStop(1,"rgba(0,120,160,0)"),a.fillStyle=t,a.fillRect(0,0,128,128),new pe(e)})(),F=new me,I=[];Object.entries(ye).forEach(([e,a])=>{a.forEach(([t,l,d,q])=>{const G=new Ue({map:ae,blending:Oe,depthTest:!1,transparent:!0,opacity:0}),P=new De(G);P.position.set(t,l,.15),P.scale.set(d,q,1),F.add(P),I.push({stage:Number(e),m:G})})});const oe=new Q;oe.add(F);const U=new _e(2,2,{depthBuffer:!1}),y={tMap:{value:U.texture},uRes:{value:new Y(1,1)},uTime:n.uTime,uAmt:{value:0},uMono:{value:1},uTone:{value:0},uScan:{value:0},uInk:{value:0},uLift:{value:0},uPageInk:{value:0}},ne=new X({uniforms:y,vertexShader:Xe,fragmentShader:Ze,blending:Be,depthTest:!1,depthWrite:!1}),j=new Z(new ee(2,2),ne);j.frustumCulled=!1;const ie=new Q;ie.add(j);const Me=new Ve,le=e=>{y.uInk.value=e?1:0,n.uInk.value=e?1:0,n.uAlpha.value=.92,C.color.set(e?1710626:16777215),W.needsUpdate=!0};le(x);let S=1,T=1;const H=()=>{S=b.clientWidth||1,T=b.clientHeight||1,i.setSize(S,T,!1),U.setSize(i.domElement.width,i.domElement.height),y.uRes.value.set(i.domElement.width,i.domElement.height),f.aspect=S/T,f.updateProjectionMatrix();const e=S<900,a=2*Math.tan(f.fov*Math.PI/360)*f.position.z,t=a*f.aspect,l=e?Math.min(1,t/5.6):Math.min(1.15,t/9.5);c.scale.setScalar(l),c.position.set(e?0:t*.2,e?a*.2:0,0),n.uPx.value=i.domElement.height/(2*Math.tan(f.fov*Math.PI/360))*l};H();const o={lift:0,lifted:-1,scrub:0,fall:0,target:n.uStage.value,px:0,py:0,hasPointer:!1,slashT:0},se=new We,be=new je(new V(0,0,1),0),re=new V,O=new Y,ue=(e,a)=>{const t=b.getBoundingClientRect();return O.set((e-t.left)/t.width*2-1,-((a-t.top)/t.height*2-1)),se.setFromCamera(O,f),se.ray.intersectPlane(be,re)?c.worldToLocal(re.clone()):null},ke=(e,a)=>{const t=ue(e,a);t&&(n.uPointer.value.set(t.x,t.y),o.px=O.x,o.py=O.y,o.hasPointer=!0)},Se=()=>{o.hasPointer=!1},Te=(e,a)=>{if(s)return;const t=ue(e,a)||new V,l=(Math.random()<.5?1:-1)*(.5+Math.random()*.5);n.uSlash.value.set(t.x,t.y,Math.cos(l),Math.sin(l)),o.slashT=1,k.position.set(t.x,t.y,.6),k.rotation.z=l};let D=0,E=!1;const u={sum:0,n:0,skip:2,ratio:i.getPixelRatio()},ce=new qe,fe=()=>{const e=ce.getDelta(),a=Math.min(e,.05);if(n.uTime.value+=a,e<.25&&(u.sum+=e,u.n+=1,u.n>=45)){const m=u.sum/u.n;u.sum=0,u.n=0,u.skip>0?u.skip-=1:m>.023&&u.ratio>.7&&(u.ratio=Math.max(.7,u.ratio*.8),i.setPixelRatio(u.ratio),H(),u.skip=1)}const t=n.uStage;t.value+=(o.target-t.value)*Math.min(1,a*(s?60:4.5)),n.uFall.value+=(o.fall-n.uFall.value)*Math.min(1,a*(s?60:7)),n.uPointerOn.value+=((o.hasPointer?1:0)-n.uPointerOn.value)*Math.min(1,a*6);const l=s?0:Math.sin(n.uTime.value*.4)*.06,d=(o.hasPointer?o.px*.32:0)+l,q=o.hasPointer?-o.py*.2:0;if(c.rotation.y+=(d-c.rotation.y)*Math.min(1,a*3),c.rotation.x+=(q-c.rotation.x)*Math.min(1,a*3),o.slashT>.001){o.slashT*=Math.exp(-a*2.2);const m=o.slashT;n.uSlashT.value=Math.sin(Math.min(1,(1-m)*9)*1.5708)*m,C.opacity=Math.max(0,m*2-1.2),k.scale.x=.001+(1-m)*60}else n.uSlashT.value!==0&&(n.uSlashT.value=0,C.opacity=0);let G=0;if(!s){const g=n.uTime.value*.23%1,M=g>.9?Math.sin((g-.9)/.1*Math.PI):0,v=t.value<1?Math.min(1,Math.abs(t.value-Math.round(t.value))*2.4):0;G=Math.min(1,.012+M*.18+v*.3+o.slashT*.22+Math.sin(n.uFall.value*Math.PI)*.05*(1-Math.min(1,o.lift*4)))}const P=Math.min(1,Math.max(0,t.value*1.6-.3));if(y.uAmt.value=G*P*(1-Math.min(1,n.uFall.value*2.5)*.85),y.uScan.value=P*(1-Math.min(1,o.lift*3)),o.lift!==o.lifted&&(o.lifted=o.lift,o.lift>0?f.setViewOffset(S,T,0,o.lift*T,S,T):f.clearViewOffset(),y.uLift.value=o.lift),i.setRenderTarget(U),i.clear(),i.render(R,f),i.setRenderTarget(null),i.render(ie,Me),h){const m=Math.min(1,Math.max(0,(t.value-.72)/.28)),g=Math.min(1,n.uFall.value/.32),M=m*m*(1-g*g*(3-2*g));h.material.uniforms.uOpacity.value=M,h.visible=M>.003,n.uFly.value=t.value<1?1:0;const[v,_]=p.copies;if(v&&v.el.duration){const he=Math.floor(v.el.duration*z)-1;p.pos+=(o.scrub*he-p.pos)*Math.min(1,a*8);const N=Math.min(he-1,Math.max(0,Math.floor(p.pos)));p.copies.forEach((L,Pe)=>{const J=N%2===Pe?N:N+1;L.tex&&J!==L.asked&&!L.el.seeking&&(L.asked=J,L.el.currentTime=(J+.5)/z)});let $=0;v.shown>=0&&_.shown>=0&&v.shown!==_.shown?$=Math.min(1,Math.max(0,(p.pos-v.shown)/(_.shown-v.shown))):v.shown<0&&_.shown>=0&&($=1),h.material.uniforms.uMix.value=$}}if(I.length){F.position.copy(c.position),F.quaternion.copy(c.quaternion),F.scale.copy(c.scale);const m=s?1:.85+.15*Math.sin(n.uTime.value*3.1)*Math.sin(n.uTime.value*1.3),g=n.uInk.value;I.forEach(M=>{const v=Math.max(0,1-Math.abs(t.value-M.stage)*3);M.m.opacity=v*(1-Math.min(1,n.uFall.value*4))*m*(1-g*.6)}),i.autoClear=!1,i.render(oe,f),i.autoClear=!0}E&&(D=requestAnimationFrame(fe))};return{setLift:e=>{o.lift=Math.max(0,e)},setPageLight:e=>{y.uPageInk.value=e?1:0},setScrub:e=>{o.scrub=Math.min(1,Math.max(0,e))},setFall:e=>{o.fall=s?0:e},setStage:e=>{o.target=e},setPointer:ke,clearPointer:Se,slash:Te,setLight:le,resize:H,start:()=>{E||(E=!0,ce.getDelta(),D=requestAnimationFrame(fe))},stop:()=>{E=!1,cancelAnimationFrame(D),i.setRenderTarget(null),i.clear()},dispose:()=>{E=!1,cancelAnimationFrame(D),w.dispose(),W.dispose(),k.geometry.dispose(),C.dispose(),n.uGlyphs.value.dispose(),ae.dispose(),h&&(h.material.dispose(),h.geometry.dispose(),p.still.dispose(),p.copies.forEach(e=>{var a;(a=e.tex)==null||a.dispose(),e.el.removeAttribute("src"),e.el.load()})),I.forEach(e=>e.m.dispose()),U.dispose(),ne.dispose(),j.geometry.dispose(),i.dispose()}}}export{ot as createOniScene};

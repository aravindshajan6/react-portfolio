import{W as we,S as W,P as ye,B as xe,a as L,b as be,V as U,c as j,d as O,e as q,N as Me,f as Se,M as Te,g as N,h as H,G as se,T as ke,i as Pe,C as ie,j as Re,A as Ae,k as Ce,l as Ee,m as Fe,n as Ge,R as ze,o as Ie,L as Le,p as Ue}from"./three-3c20dc20.js";import{buildStages as Oe,PLATE_WIDTH as le}from"./shapes-91fcf200.js";const _e=`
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
    // dim where a stage holds (the footage shows there), bright while travelling
    // between shapes and once the points start to fall
    vFade = max(max(mix(pickA(i0), pickA(i1), t), fly), smoothstep(0.0, 0.15, fd)) * twinkle * lit;
    vFade *= mix(1.0 - smoothstep(0.0, 0.45, fd), 1.0, isGlyph);
  }
`,Be=`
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
`,De=`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`,Ve=`
  uniform sampler2D map;
  uniform float uOpacity;
  uniform float uGain;
  uniform vec4 uCrop; // left, top, right, bottom of the frame
  varying vec2 vUv;
  void main() {
    vec2 uv = vec2(mix(uCrop.x, uCrop.z, vUv.x), 1.0 - mix(uCrop.y, uCrop.w, 1.0 - vUv.y));
    vec3 c = texture2D(map, uv).rgb;
    // fades out on the left, under the copy, and softly at the other edges
    // (keep in step with plateFade in shapes.js)
    float top = 1.0 - vUv.y;
    float edge = smoothstep(0.04, 0.34, vUv.x) * (1.0 - smoothstep(0.8, 0.93, vUv.x))
      * smoothstep(0.0, 0.14, top) * (1.0 - smoothstep(0.86, 1.0, top));
    float key = smoothstep(0.03, 0.14, max(c.r, max(c.g, c.b)));
    gl_FragColor = vec4(c * uGain, uOpacity * edge * key);
  }
`,We=`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`,je=`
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
`;function qe(){const x="0101010101010101010101{}<>/=;:+#",c=document.createElement("canvas");c.width=64*8,c.height=64*4;const g=c.getContext("2d");g.fillStyle="#fff",g.font=`600 ${64*.8}px "JetBrains Mono", ui-monospace, monospace`,g.textAlign="center",g.textBaseline="middle",[...x].slice(0,32).forEach((l,T)=>{g.fillText(l,T%8*64+64/2,Math.floor(T/8)*64+64/2+2)});const f=new ie(c);return f.minFilter=Le,f.generateMipmaps=!1,f}function $e(x,{mobile:C=!1,reduce:c=!1,light:g=!1,photos:f=null}={}){const l=new we({canvas:x,antialias:!1,alpha:!0,powerPreference:"high-performance"});l.setPixelRatio(Math.min(window.devicePixelRatio||1,2)),l.setClearColor(0,0);const T=new W,h=new ye(35,1,.1,50);h.position.set(0,0,9);const re=f?C?3e4:11e4:C?14e3:36e3,{pos:$,col:ce,rnd:ue}=Oe(re,f),w=new xe;w.setAttribute("position",new L($[0],3)),$.forEach((e,t)=>w.setAttribute(`p${t}`,new L(e,3))),ce.forEach((e,t)=>w.setAttribute(`c${t}`,new L(e,3))),w.setAttribute("aRnd",new L(ue,4)),w.boundingSphere=new be(new U,12);const n={uTime:{value:0},uStage:{value:c?3:0},uPx:{value:1},uSize:{value:(C?.042:.032)*(f?.56:1)},uStill:{value:c?1:0},uPointer:{value:new j(99,99)},uPointerOn:{value:0},uSlash:{value:new O(0,0,1,0)},uSlashT:{value:0},uStageA:{value:f?new O(1,.06,.06,.06):new O(1,1,1,1)},uFall:{value:0},uLit:{value:f?.1:.33},uGlyphs:{value:qe()},uAlpha:{value:.75},uInk:{value:0}},_=new q({uniforms:n,vertexShader:_e,fragmentShader:Be,transparent:!0,blending:Me,depthTest:!1,depthWrite:!1}),fe=new Se(w,_),k=new Te({color:16777215,transparent:!0,opacity:0,depthTest:!1}),b=new N(new H(1,1),k);b.scale.set(.001,.03,1);const m=new se;m.add(fe,b);const M=[],y=new Map;if(f!=null&&f.plates){const e=new ke,t=new Map;f.plates.forEach(({stage:a,still:u,video:d,crop:S,loopFrom:v})=>{t.has(u)||t.set(u,e.load(u));const o=new q({uniforms:{map:{value:t.get(u)},uOpacity:{value:0},uCrop:{value:new O(...S)},uGain:{value:1}},vertexShader:De,fragmentShader:Ve,transparent:!0,depthTest:!1,depthWrite:!1}),s=new N(new H(le,le*9/16),o);if(s.renderOrder=-1,s.visible=!1,m.add(s),M.push({stage:a,m:o,plate:s,video:d}),!c&&!y.has(d)){const r=document.createElement("video");r.muted=!0,r.playsInline=!0,r.loop=v===void 0,r.preload="auto",r.src=d;const p={el:r,tex:null,loopFrom:v,wanted:!1};r.addEventListener("loadeddata",()=>{p.tex=new Pe(r),M.filter(V=>V.video===d).forEach(V=>{V.m.uniforms.map.value=p.tex})},{once:!0}),y.set(d,p)}}),M.stills=t}T.add(m);const me={},J=(()=>{const e=document.createElement("canvas");e.width=128,e.height=128;const t=e.getContext("2d"),a=t.createRadialGradient(64,64,0,64,64,64);return a.addColorStop(0,"rgba(255,255,255,1)"),a.addColorStop(.18,"rgba(120,240,255,0.9)"),a.addColorStop(.5,"rgba(40,190,220,0.25)"),a.addColorStop(1,"rgba(0,120,160,0)"),t.fillStyle=a,t.fillRect(0,0,128,128),new ie(e)})(),P=new se,E=[];Object.entries(me).forEach(([e,t])=>{t.forEach(([a,u,d,S])=>{const v=new Re({map:J,blending:Ae,depthTest:!1,transparent:!0,opacity:0}),o=new Ce(v);o.position.set(a,u,.15),o.scale.set(d,S,1),P.add(o),E.push({stage:Number(e),m:v})})});const Q=new W;Q.add(P);const F=new Ee(2,2,{depthBuffer:!1}),R={tMap:{value:F.texture},uRes:{value:new j(1,1)},uTime:n.uTime,uAmt:{value:0},uMono:{value:1},uTone:{value:1},uScan:{value:0},uInk:{value:0}},Y=new q({uniforms:R,vertexShader:We,fragmentShader:je,blending:Fe,depthTest:!1,depthWrite:!1}),B=new N(new H(2,2),Y);B.frustumCulled=!1;const K=new W;K.add(B);const he=new Ge,X=e=>{R.uInk.value=e?1:0,n.uInk.value=e?1:0,n.uAlpha.value=.92,k.color.set(e?1710626:16777215),_.needsUpdate=!0};X(g);let G=1,D=1;const Z=()=>{G=x.clientWidth||1,D=x.clientHeight||1,l.setSize(G,D,!1),F.setSize(l.domElement.width,l.domElement.height),R.uRes.value.set(l.domElement.width,l.domElement.height),h.aspect=G/D,h.updateProjectionMatrix();const e=G<900,t=2*Math.tan(h.fov*Math.PI/360)*h.position.z,a=t*h.aspect,u=e?Math.min(1,a/5.6):Math.min(1.15,a/9.5);m.scale.setScalar(u),m.position.set(e?0:a*.2,e?t*.2:0,0),n.uPx.value=l.domElement.height/(2*Math.tan(h.fov*Math.PI/360))*u};Z();const i={fall:0,target:n.uStage.value,px:0,py:0,hasPointer:!1,slashT:0},ee=new ze,pe=new Ie(new U(0,0,1),0),te=new U,z=new j,ae=(e,t)=>{const a=x.getBoundingClientRect();return z.set((e-a.left)/a.width*2-1,-((t-a.top)/a.height*2-1)),ee.setFromCamera(z,h),ee.ray.intersectPlane(pe,te)?m.worldToLocal(te.clone()):null},de=(e,t)=>{const a=ae(e,t);a&&(n.uPointer.value.set(a.x,a.y),i.px=z.x,i.py=z.y,i.hasPointer=!0)},ve=()=>{i.hasPointer=!1},ge=(e,t)=>{if(c)return;const a=ae(e,t)||new U,u=(Math.random()<.5?1:-1)*(.5+Math.random()*.5);n.uSlash.value.set(a.x,a.y,Math.cos(u),Math.sin(u)),i.slashT=1,b.position.set(a.x,a.y,.6),b.rotation.z=u};let I=0,A=!1;const oe=new Ue,ne=()=>{const e=Math.min(oe.getDelta(),.05);n.uTime.value+=e;const t=n.uStage;t.value+=(i.target-t.value)*Math.min(1,e*(c?60:4.5)),n.uFall.value+=(i.fall-n.uFall.value)*Math.min(1,e*(c?60:7)),n.uPointerOn.value+=((i.hasPointer?1:0)-n.uPointerOn.value)*Math.min(1,e*6);const a=c?0:Math.sin(n.uTime.value*.4)*.06,u=(i.hasPointer?i.px*.32:0)+a,d=i.hasPointer?-i.py*.2:0;if(m.rotation.y+=(u-m.rotation.y)*Math.min(1,e*3),m.rotation.x+=(d-m.rotation.x)*Math.min(1,e*3),i.slashT>.001){i.slashT*=Math.exp(-e*2.2);const o=i.slashT;n.uSlashT.value=Math.sin(Math.min(1,(1-o)*9)*1.5708)*o,k.opacity=Math.max(0,o*2-1.2),b.scale.x=.001+(1-o)*60}else n.uSlashT.value!==0&&(n.uSlashT.value=0,k.opacity=0);let S=0;if(!c){const s=n.uTime.value*.23%1,r=s>.9?Math.sin((s-.9)/.1*Math.PI):0,p=Math.min(1,Math.abs(t.value-Math.round(t.value))*2.4);S=Math.min(1,.04+r*.55+p*.7+i.slashT*.4+Math.sin(n.uFall.value*Math.PI)*.5)}const v=Math.min(1,Math.max(0,t.value*1.6-.3));if(R.uAmt.value=S*v,R.uScan.value=v,l.setRenderTarget(F),l.clear(),l.render(T,h),l.setRenderTarget(null),l.render(K,he),y.forEach(o=>{o.wanted=!1}),M.forEach(o=>{const s=Math.max(0,1-Math.abs(t.value-o.stage)*3.2),r=s*s*(1-Math.min(1,n.uFall.value*3.5));o.m.uniforms.uOpacity.value=r,o.plate.visible=r>.003;const p=y.get(o.video);p&&r>.02&&(p.wanted=!0)}),y.forEach(o=>{const{el:s}=o;o.wanted&&s.paused?(o.loopFrom!==void 0&&(s.currentTime=0),s.play().catch(()=>{})):!o.wanted&&!s.paused&&s.pause(),o.loopFrom!==void 0&&s.duration&&s.currentTime>s.duration-.09&&(s.currentTime=o.loopFrom,o.wanted&&s.play().catch(()=>{}))}),E.length){P.position.copy(m.position),P.quaternion.copy(m.quaternion),P.scale.copy(m.scale);const o=c?1:.85+.15*Math.sin(n.uTime.value*3.1)*Math.sin(n.uTime.value*1.3),s=n.uInk.value;E.forEach(r=>{const p=Math.max(0,1-Math.abs(t.value-r.stage)*3);r.m.opacity=p*(1-Math.min(1,n.uFall.value*4))*o*(1-s*.6)}),l.autoClear=!1,l.render(Q,h),l.autoClear=!0}A&&(I=requestAnimationFrame(ne))};return{setFall:e=>{i.fall=c?0:e},setStage:e=>{i.target=e},setPointer:de,clearPointer:ve,slash:ge,setLight:X,resize:Z,start:()=>{A||(A=!0,oe.getDelta(),I=requestAnimationFrame(ne))},stop:()=>{A=!1,cancelAnimationFrame(I),y.forEach(e=>e.el.pause())},dispose:()=>{var e;A=!1,cancelAnimationFrame(I),w.dispose(),_.dispose(),b.geometry.dispose(),k.dispose(),n.uGlyphs.value.dispose(),J.dispose(),M.forEach(t=>{t.m.dispose(),t.plate.geometry.dispose()}),(e=M.stills)==null||e.forEach(t=>t.dispose()),y.forEach(t=>{var a;t.el.pause(),t.el.removeAttribute("src"),t.el.load(),(a=t.tex)==null||a.dispose()}),E.forEach(t=>t.m.dispose()),F.dispose(),Y.dispose(),B.geometry.dispose(),l.dispose()}}}export{$e as createOniScene};

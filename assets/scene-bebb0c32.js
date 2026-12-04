import{W as ge,S as D,P as ye,B as we,a as I,b as xe,V as L,c as V,d as W,e as j,N as be,f as Me,M as Se,g as q,h as H,G as ne,T as Te,i as ke,C as ie,j as Pe,A as Ae,k as Re,l as Ce,m as Fe,n as Ge,R as Ee,o as ze,L as Ie,p as Le}from"./three-3c20dc20.js";import{buildStages as _e,PLATE_WIDTH as le,PLATE_SHIFT as Oe}from"./shapes-56355ecc.js";const Ue=`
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
  varying vec2 vUv;
  void main() {
    vec3 c = texture2D(map, vUv).rgb;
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
`;function qe(){const y="0101010101010101010101{}<>/=;:+#",i=document.createElement("canvas");i.width=64*8,i.height=64*4;const p=i.getContext("2d");p.fillStyle="#fff",p.font=`600 ${64*.8}px "JetBrains Mono", ui-monospace, monospace`,p.textAlign="center",p.textBaseline="middle",[...y].slice(0,32).forEach((l,x)=>{p.fillText(l,x%8*64+64/2,Math.floor(x/8)*64+64/2+2)});const s=new ie(i);return s.minFilter=Ie,s.generateMipmaps=!1,s}function $e(y,{mobile:A=!1,reduce:i=!1,light:p=!1,photos:s=null}={}){const l=new ge({canvas:y,antialias:!1,alpha:!0,powerPreference:"high-performance"});l.setPixelRatio(Math.min(window.devicePixelRatio||1,2)),l.setClearColor(0,0);const x=new D,h=new ye(35,1,.1,50);h.position.set(0,0,9);const se=s?A?3e4:11e4:A?14e3:36e3,{pos:N,col:re,rnd:ue}=_e(se,s),d=new we;d.setAttribute("position",new I(N[0],3)),N.forEach((e,a)=>d.setAttribute(`p${a}`,new I(e,3))),re.forEach((e,a)=>d.setAttribute(`c${a}`,new I(e,3))),d.setAttribute("aRnd",new I(ue,4)),d.boundingSphere=new xe(new L,12);const o={uTime:{value:0},uStage:{value:i?3:0},uPx:{value:1},uSize:{value:(A?.042:.032)*(s?.56:1)},uStill:{value:i?1:0},uPointer:{value:new V(99,99)},uPointerOn:{value:0},uSlash:{value:new W(0,0,1,0)},uSlashT:{value:0},uStageA:{value:s?new W(1,0,0,0):new W(1,1,1,1)},uFall:{value:0},uFly:{value:1},uLit:{value:s?.1:.33},uGlyphs:{value:qe()},uAlpha:{value:.75},uInk:{value:0}},_=new j({uniforms:o,vertexShader:Ue,fragmentShader:Be,transparent:!0,blending:be,depthTest:!1,depthWrite:!1}),ce=new Me(d,_),b=new Se({color:16777215,transparent:!0,opacity:0,depthTest:!1}),w=new q(new H(1,1),b);w.scale.set(.001,.03,1);const c=new ne;c.add(ce,w);let m=null,r=null;if(s!=null&&s.film){const e=new Te().load(i?s.film.last:s.film.first),a=new j({uniforms:{map:{value:e},uOpacity:{value:0},uGain:{value:1}},vertexShader:De,fragmentShader:Ve,transparent:!0,depthTest:!1,depthWrite:!1});if(m=new q(new H(le,le*9/16),a),m.renderOrder=-1,m.position.x=Oe,m.visible=!1,c.add(m),r={el:null,tex:null,still:e,time:0},!i){const t=document.createElement("video");t.muted=!0,t.playsInline=!0,t.preload="auto",t.src=s.film.video,t.addEventListener("loadeddata",()=>{r.tex=new ke(t),a.uniforms.map.value=r.tex},{once:!0}),t.play().then(()=>t.pause()).catch(()=>{}),r.el=t}}x.add(c);const me={},$=(()=>{const e=document.createElement("canvas");e.width=128,e.height=128;const a=e.getContext("2d"),t=a.createRadialGradient(64,64,0,64,64,64);return t.addColorStop(0,"rgba(255,255,255,1)"),t.addColorStop(.18,"rgba(120,240,255,0.9)"),t.addColorStop(.5,"rgba(40,190,220,0.25)"),t.addColorStop(1,"rgba(0,120,160,0)"),a.fillStyle=t,a.fillRect(0,0,128,128),new ie(e)})(),M=new ne,R=[];Object.entries(me).forEach(([e,a])=>{a.forEach(([t,v,B,z])=>{const k=new Pe({map:$,blending:Ae,depthTest:!1,transparent:!0,opacity:0}),u=new Re(k);u.position.set(t,v,.15),u.scale.set(B,z,1),M.add(u),R.push({stage:Number(e),m:k})})});const J=new D;J.add(M);const C=new Ce(2,2,{depthBuffer:!1}),S={tMap:{value:C.texture},uRes:{value:new V(1,1)},uTime:o.uTime,uAmt:{value:0},uMono:{value:1},uTone:{value:0},uScan:{value:0},uInk:{value:0}},Q=new j({uniforms:S,vertexShader:We,fragmentShader:je,blending:Fe,depthTest:!1,depthWrite:!1}),O=new q(new H(2,2),Q);O.frustumCulled=!1;const Y=new D;Y.add(O);const fe=new Ge,K=e=>{S.uInk.value=e?1:0,o.uInk.value=e?1:0,o.uAlpha.value=.92,b.color.set(e?1710626:16777215),_.needsUpdate=!0};K(p);let F=1,U=1;const X=()=>{F=y.clientWidth||1,U=y.clientHeight||1,l.setSize(F,U,!1),C.setSize(l.domElement.width,l.domElement.height),S.uRes.value.set(l.domElement.width,l.domElement.height),h.aspect=F/U,h.updateProjectionMatrix();const e=F<900,a=2*Math.tan(h.fov*Math.PI/360)*h.position.z,t=a*h.aspect,v=e?Math.min(1,t/5.6):Math.min(1.15,t/9.5);c.scale.setScalar(v),c.position.set(e?0:t*.2,e?a*.2:0,0),o.uPx.value=l.domElement.height/(2*Math.tan(h.fov*Math.PI/360))*v};X();const n={scrub:0,fall:0,target:o.uStage.value,px:0,py:0,hasPointer:!1,slashT:0},Z=new Ee,he=new ze(new L(0,0,1),0),ee=new L,G=new V,te=(e,a)=>{const t=y.getBoundingClientRect();return G.set((e-t.left)/t.width*2-1,-((a-t.top)/t.height*2-1)),Z.setFromCamera(G,h),Z.ray.intersectPlane(he,ee)?c.worldToLocal(ee.clone()):null},ve=(e,a)=>{const t=te(e,a);t&&(o.uPointer.value.set(t.x,t.y),n.px=G.x,n.py=G.y,n.hasPointer=!0)},pe=()=>{n.hasPointer=!1},de=(e,a)=>{if(i)return;const t=te(e,a)||new L,v=(Math.random()<.5?1:-1)*(.5+Math.random()*.5);o.uSlash.value.set(t.x,t.y,Math.cos(v),Math.sin(v)),n.slashT=1,w.position.set(t.x,t.y,.6),w.rotation.z=v};let E=0,T=!1;const ae=new Le,oe=()=>{const e=Math.min(ae.getDelta(),.05);o.uTime.value+=e;const a=o.uStage;a.value+=(n.target-a.value)*Math.min(1,e*(i?60:4.5)),o.uFall.value+=(n.fall-o.uFall.value)*Math.min(1,e*(i?60:7)),o.uPointerOn.value+=((n.hasPointer?1:0)-o.uPointerOn.value)*Math.min(1,e*6);const t=i?0:Math.sin(o.uTime.value*.4)*.06,v=(n.hasPointer?n.px*.32:0)+t,B=n.hasPointer?-n.py*.2:0;if(c.rotation.y+=(v-c.rotation.y)*Math.min(1,e*3),c.rotation.x+=(B-c.rotation.x)*Math.min(1,e*3),n.slashT>.001){n.slashT*=Math.exp(-e*2.2);const u=n.slashT;o.uSlashT.value=Math.sin(Math.min(1,(1-u)*9)*1.5708)*u,b.opacity=Math.max(0,u*2-1.2),w.scale.x=.001+(1-u)*60}else o.uSlashT.value!==0&&(o.uSlashT.value=0,b.opacity=0);let z=0;if(!i){const g=o.uTime.value*.23%1,f=g>.9?Math.sin((g-.9)/.1*Math.PI):0,P=a.value<1?Math.min(1,Math.abs(a.value-Math.round(a.value))*2.4):0;z=Math.min(1,.012+f*.18+P*.3+n.slashT*.22+Math.sin(o.uFall.value*Math.PI)*.22)}const k=Math.min(1,Math.max(0,a.value*1.6-.3));if(S.uAmt.value=z*k,S.uScan.value=k,l.setRenderTarget(C),l.clear(),l.render(x,h),l.setRenderTarget(null),l.render(Y,fe),m){const u=Math.min(1,Math.max(0,(a.value-.72)/.28)),g=u*u*(1-Math.min(1,o.uFall.value*3.5));m.material.uniforms.uOpacity.value=g,m.visible=g>.003,o.uFly.value=a.value<1?1:0;const{el:f}=r;if(f&&f.duration){const P=n.scrub*(f.duration-.05);r.time+=(P-r.time)*Math.min(1,e*9),!f.seeking&&Math.abs(f.currentTime-r.time)>.02&&(f.currentTime=r.time)}}if(R.length){M.position.copy(c.position),M.quaternion.copy(c.quaternion),M.scale.copy(c.scale);const u=i?1:.85+.15*Math.sin(o.uTime.value*3.1)*Math.sin(o.uTime.value*1.3),g=o.uInk.value;R.forEach(f=>{const P=Math.max(0,1-Math.abs(a.value-f.stage)*3);f.m.opacity=P*(1-Math.min(1,o.uFall.value*4))*u*(1-g*.6)}),l.autoClear=!1,l.render(J,h),l.autoClear=!0}T&&(E=requestAnimationFrame(oe))};return{setScrub:e=>{n.scrub=Math.min(1,Math.max(0,e))},setFall:e=>{n.fall=i?0:e},setStage:e=>{n.target=e},setPointer:ve,clearPointer:pe,slash:de,setLight:K,resize:X,start:()=>{T||(T=!0,ae.getDelta(),E=requestAnimationFrame(oe))},stop:()=>{T=!1,cancelAnimationFrame(E)},dispose:()=>{var e;T=!1,cancelAnimationFrame(E),d.dispose(),_.dispose(),w.geometry.dispose(),b.dispose(),o.uGlyphs.value.dispose(),$.dispose(),m&&(m.material.dispose(),m.geometry.dispose(),r.still.dispose(),(e=r.tex)==null||e.dispose(),r.el&&(r.el.removeAttribute("src"),r.el.load())),R.forEach(a=>a.m.dispose()),C.dispose(),Q.dispose(),O.geometry.dispose(),l.dispose()}}}export{$e as createOniScene};

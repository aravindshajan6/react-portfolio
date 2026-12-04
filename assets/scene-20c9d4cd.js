import{W as ge,S as B,P as ye,B as xe,a as U,b as we,V as I,c as V,d as W,e as j,N as be,f as Me,M as Se,g as H,h as q,G as ne,T as Te,i as ke,C as ie,j as Pe,A as Ae,k as Re,l as Ce,m as Fe,n as Ge,R as Ee,o as ze,L as Ue,p as Ie}from"./three-3c20dc20.js";import{buildStages as Le,PLATE_WIDTH as le,PLATE_SHIFT as _e}from"./shapes-b7c85b0b.js";const Oe=`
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
`,De=`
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
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`,Ve=`
  uniform sampler2D map;
  uniform float uOpacity;
  uniform float uGain;
  varying vec2 vUv;
  void main() {
    vec3 c = texture2D(map, vUv).rgb;
    // a light sharpen: push each pixel away from the average of its neighbours
    vec2 px = vec2(1.0 / 1280.0, 1.0 / 720.0);
    vec3 around = (texture2D(map, vUv + vec2(px.x, 0.0)).rgb + texture2D(map, vUv - vec2(px.x, 0.0)).rgb
      + texture2D(map, vUv + vec2(0.0, px.y)).rgb + texture2D(map, vUv - vec2(0.0, px.y)).rgb) * 0.25;
    c = max(c + (c - around) * 0.6, 0.0);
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

    gl_FragColor = vec4(col, a);
  }
`;function He(){const y="0101010101010101010101{}<>/=;:+#",i=document.createElement("canvas");i.width=64*8,i.height=64*4;const p=i.getContext("2d");p.fillStyle="#fff",p.font=`600 ${64*.8}px "JetBrains Mono", ui-monospace, monospace`,p.textAlign="center",p.textBaseline="middle",[...y].slice(0,32).forEach((l,b)=>{p.fillText(l,b%8*64+64/2,Math.floor(b/8)*64+64/2+2)});const s=new ie(i);return s.minFilter=Ue,s.generateMipmaps=!1,s}function $e(y,{mobile:w=!1,reduce:i=!1,light:p=!1,photos:s=null}={}){const l=new ge({canvas:y,antialias:!1,alpha:!0,powerPreference:"high-performance"});l.setPixelRatio(Math.min(window.devicePixelRatio||1,2)),l.setClearColor(0,0);const b=new B,f=new ye(35,1,.1,50);f.position.set(0,0,9);const se=s?w?3e4:11e4:w?14e3:36e3,{pos:N,col:re,rnd:ce}=Le(se,s),d=new xe;d.setAttribute("position",new U(N[0],3)),N.forEach((e,a)=>d.setAttribute(`p${a}`,new U(e,3))),re.forEach((e,a)=>d.setAttribute(`c${a}`,new U(e,3))),d.setAttribute("aRnd",new U(ce,4)),d.boundingSphere=new we(new I,12);const o={uTime:{value:0},uStage:{value:i?3:0},uPx:{value:1},uSize:{value:(w?.042:.032)*(s?.56:1)},uStill:{value:i?1:0},uPointer:{value:new V(99,99)},uPointerOn:{value:0},uSlash:{value:new W(0,0,1,0)},uSlashT:{value:0},uStageA:{value:s?new W(1,0,0,0):new W(1,1,1,1)},uFall:{value:0},uFly:{value:1},uLit:{value:s?.1:.33},uGlyphs:{value:He()},uAlpha:{value:.75},uInk:{value:0}},L=new j({uniforms:o,vertexShader:Oe,fragmentShader:De,transparent:!0,blending:be,depthTest:!1,depthWrite:!1}),ue=new Me(d,L),M=new Se({color:16777215,transparent:!0,opacity:0,depthTest:!1}),x=new H(new q(1,1),M);x.scale.set(.001,.03,1);const u=new ne;u.add(ue,x);let m=null,r=null;if(s!=null&&s.film){const e=new Te().load(i?s.film.last:s.film.first),a=new j({uniforms:{map:{value:e},uOpacity:{value:0},uGain:{value:1}},vertexShader:Be,fragmentShader:Ve,transparent:!0,depthTest:!1,depthWrite:!1});if(m=new H(new q(le,le*9/16),a),m.renderOrder=-1,m.position.x=_e,m.visible=!1,u.add(m),r={el:null,tex:null,still:e,time:0},!i){const t=document.createElement("video");t.muted=!0,t.playsInline=!0,t.preload="auto",t.src=w?s.film.video:s.film.videoHd,t.addEventListener("loadeddata",()=>{r.tex=new ke(t),a.uniforms.map.value=r.tex},{once:!0}),t.play().then(()=>t.pause()).catch(()=>{}),r.el=t}}b.add(u);const me={},$=(()=>{const e=document.createElement("canvas");e.width=128,e.height=128;const a=e.getContext("2d"),t=a.createRadialGradient(64,64,0,64,64,64);return t.addColorStop(0,"rgba(255,255,255,1)"),t.addColorStop(.18,"rgba(120,240,255,0.9)"),t.addColorStop(.5,"rgba(40,190,220,0.25)"),t.addColorStop(1,"rgba(0,120,160,0)"),a.fillStyle=t,a.fillRect(0,0,128,128),new ie(e)})(),S=new ne,R=[];Object.entries(me).forEach(([e,a])=>{a.forEach(([t,v,D,z])=>{const P=new Pe({map:$,blending:Ae,depthTest:!1,transparent:!0,opacity:0}),c=new Re(P);c.position.set(t,v,.15),c.scale.set(D,z,1),S.add(c),R.push({stage:Number(e),m:P})})});const J=new B;J.add(S);const C=new Ce(2,2,{depthBuffer:!1}),T={tMap:{value:C.texture},uRes:{value:new V(1,1)},uTime:o.uTime,uAmt:{value:0},uMono:{value:1},uTone:{value:0},uScan:{value:0},uInk:{value:0}},Q=new j({uniforms:T,vertexShader:We,fragmentShader:je,blending:Fe,depthTest:!1,depthWrite:!1}),_=new H(new q(2,2),Q);_.frustumCulled=!1;const Y=new B;Y.add(_);const he=new Ge,K=e=>{T.uInk.value=e?1:0,o.uInk.value=e?1:0,o.uAlpha.value=.92,M.color.set(e?1710626:16777215),L.needsUpdate=!0};K(p);let F=1,O=1;const X=()=>{F=y.clientWidth||1,O=y.clientHeight||1,l.setSize(F,O,!1),C.setSize(l.domElement.width,l.domElement.height),T.uRes.value.set(l.domElement.width,l.domElement.height),f.aspect=F/O,f.updateProjectionMatrix();const e=F<900,a=2*Math.tan(f.fov*Math.PI/360)*f.position.z,t=a*f.aspect,v=e?Math.min(1,t/5.6):Math.min(1.15,t/9.5);u.scale.setScalar(v),u.position.set(e?0:t*.2,e?a*.2:0,0),o.uPx.value=l.domElement.height/(2*Math.tan(f.fov*Math.PI/360))*v};X();const n={scrub:0,fall:0,target:o.uStage.value,px:0,py:0,hasPointer:!1,slashT:0},Z=new Ee,fe=new ze(new I(0,0,1),0),ee=new I,G=new V,te=(e,a)=>{const t=y.getBoundingClientRect();return G.set((e-t.left)/t.width*2-1,-((a-t.top)/t.height*2-1)),Z.setFromCamera(G,f),Z.ray.intersectPlane(fe,ee)?u.worldToLocal(ee.clone()):null},ve=(e,a)=>{const t=te(e,a);t&&(o.uPointer.value.set(t.x,t.y),n.px=G.x,n.py=G.y,n.hasPointer=!0)},pe=()=>{n.hasPointer=!1},de=(e,a)=>{if(i)return;const t=te(e,a)||new I,v=(Math.random()<.5?1:-1)*(.5+Math.random()*.5);o.uSlash.value.set(t.x,t.y,Math.cos(v),Math.sin(v)),n.slashT=1,x.position.set(t.x,t.y,.6),x.rotation.z=v};let E=0,k=!1;const ae=new Ie,oe=()=>{const e=Math.min(ae.getDelta(),.05);o.uTime.value+=e;const a=o.uStage;a.value+=(n.target-a.value)*Math.min(1,e*(i?60:4.5)),o.uFall.value+=(n.fall-o.uFall.value)*Math.min(1,e*(i?60:7)),o.uPointerOn.value+=((n.hasPointer?1:0)-o.uPointerOn.value)*Math.min(1,e*6);const t=i?0:Math.sin(o.uTime.value*.4)*.06,v=(n.hasPointer?n.px*.32:0)+t,D=n.hasPointer?-n.py*.2:0;if(u.rotation.y+=(v-u.rotation.y)*Math.min(1,e*3),u.rotation.x+=(D-u.rotation.x)*Math.min(1,e*3),n.slashT>.001){n.slashT*=Math.exp(-e*2.2);const c=n.slashT;o.uSlashT.value=Math.sin(Math.min(1,(1-c)*9)*1.5708)*c,M.opacity=Math.max(0,c*2-1.2),x.scale.x=.001+(1-c)*60}else o.uSlashT.value!==0&&(o.uSlashT.value=0,M.opacity=0);let z=0;if(!i){const g=o.uTime.value*.23%1,h=g>.9?Math.sin((g-.9)/.1*Math.PI):0,A=a.value<1?Math.min(1,Math.abs(a.value-Math.round(a.value))*2.4):0;z=Math.min(1,.012+h*.18+A*.3+n.slashT*.22+Math.sin(o.uFall.value*Math.PI)*.22)}const P=Math.min(1,Math.max(0,a.value*1.6-.3));if(T.uAmt.value=z*P,T.uScan.value=P,l.setRenderTarget(C),l.clear(),l.render(b,f),l.setRenderTarget(null),l.render(Y,he),m){const c=Math.min(1,Math.max(0,(a.value-.72)/.28)),g=c*c*(1-Math.min(1,o.uFall.value*3.5));m.material.uniforms.uOpacity.value=g,m.visible=g>.003,o.uFly.value=a.value<1?1:0;const{el:h}=r;if(h&&h.duration){const A=n.scrub*(h.duration-.05);r.time+=(A-r.time)*Math.min(1,e*9),!h.seeking&&Math.abs(h.currentTime-r.time)>.02&&(h.currentTime=r.time)}}if(R.length){S.position.copy(u.position),S.quaternion.copy(u.quaternion),S.scale.copy(u.scale);const c=i?1:.85+.15*Math.sin(o.uTime.value*3.1)*Math.sin(o.uTime.value*1.3),g=o.uInk.value;R.forEach(h=>{const A=Math.max(0,1-Math.abs(a.value-h.stage)*3);h.m.opacity=A*(1-Math.min(1,o.uFall.value*4))*c*(1-g*.6)}),l.autoClear=!1,l.render(J,f),l.autoClear=!0}k&&(E=requestAnimationFrame(oe))};return{setScrub:e=>{n.scrub=Math.min(1,Math.max(0,e))},setFall:e=>{n.fall=i?0:e},setStage:e=>{n.target=e},setPointer:ve,clearPointer:pe,slash:de,setLight:K,resize:X,start:()=>{k||(k=!0,ae.getDelta(),E=requestAnimationFrame(oe))},stop:()=>{k=!1,cancelAnimationFrame(E)},dispose:()=>{var e;k=!1,cancelAnimationFrame(E),d.dispose(),L.dispose(),x.geometry.dispose(),M.dispose(),o.uGlyphs.value.dispose(),$.dispose(),m&&(m.material.dispose(),m.geometry.dispose(),r.still.dispose(),(e=r.tex)==null||e.dispose(),r.el&&(r.el.removeAttribute("src"),r.el.load())),R.forEach(a=>a.m.dispose()),C.dispose(),Q.dispose(),_.geometry.dispose(),l.dispose()}}}export{$e as createOniScene};

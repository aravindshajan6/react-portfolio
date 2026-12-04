import{W as Le,S as X,P as Ie,B as ze,a as H,b as Ue,V as B,c as Z,d as ee,e as te,N as De,f as Be,M as Oe,g as ae,h as oe,G as xe,T as ye,i as _e,C as be,j as Ve,A as We,k as je,l as He,m as qe,n as Ne,R as $e,o as Je,L as Qe,p as Ye}from"./three-59dbfae1.js";import{buildStages as Ke,PLATE_WIDTH as q,PLATE_SHIFT as Xe}from"./shapes-60abc33e.js";const Ze=`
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
`,et=`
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
`,tt=`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`,at=`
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
`,ot=`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`,lt=`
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
`;function nt(){const C="0101010101010101010101{}<>/=;:+#",f=document.createElement("canvas");f.width=64*8,f.height=64*4;const M=f.getContext("2d");M.fillStyle="#fff",M.font=`600 ${64*.8}px "JetBrains Mono", ui-monospace, monospace`,M.textAlign="center",M.textBaseline="middle",[...C].slice(0,32).forEach((i,G)=>{M.fillText(i,G%8*64+64/2,Math.floor(G/8)*64+64/2+2)});const s=new be(f);return s.minFilter=Qe,s.generateMipmaps=!0,s}function rt(C,{mobile:E=!1,reduce:f=!1,light:M=!1,photos:s=null}={}){var ve,de;const i=new Le({canvas:C,antialias:!1,alpha:!0,powerPreference:"high-performance"});i.setPixelRatio(Math.min(window.devicePixelRatio||1,2)),i.setClearColor(0,0);const G=new X,d=new Ie(35,1,.1,50);d.position.set(0,0,9);const Me=s?E?3e4:11e4:E?14e3:36e3,{pos:le,col:ke,rnd:Se}=Ke(Me,s),k=new ze;k.setAttribute("position",new H(le[0],3)),le.forEach((e,a)=>k.setAttribute(`p${a}`,new H(e,3))),ke.forEach((e,a)=>k.setAttribute(`c${a}`,new H(e,3))),k.setAttribute("aRnd",new H(Se,4)),k.boundingSphere=new Ue(new B,12);const n={uTime:{value:0},uStage:{value:f?3:0},uPx:{value:1},uSize:{value:(E?.042:.032)*(s?.56:1)},uStill:{value:f?1:0},uPointer:{value:new Z(99,99)},uPointerOn:{value:0},uSlash:{value:new ee(0,0,1,0)},uSlashT:{value:0},uStageA:{value:s?new ee(1,0,0,0):new ee(1,1,1,1)},uFall:{value:0},uFly:{value:1},uLit:{value:s?.1:.33},uGlyphs:{value:nt()},uAlpha:{value:.75},uInk:{value:0}},N=new te({uniforms:n,vertexShader:Ze,fragmentShader:et,transparent:!0,blending:De,depthTest:!1,depthWrite:!1}),Te=new Be(k,N),L=new Oe({color:16777215,transparent:!0,opacity:0,depthTest:!1}),F=new ae(new oe(1,1),L);F.scale.set(.001,.03,1);const g=new xe;g.add(Te,F);const I=24;let r=null,l=null;if(s!=null&&s.film){const e=new ye().load(f?s.film.last:s.film.first),a=new te({uniforms:{mapA:{value:e},mapB:{value:e},uMix:{value:0},uOpacity:{value:0},uGain:{value:1}},vertexShader:tt,fragmentShader:at,transparent:!0,depthTest:!1,depthWrite:!1});r=new ae(new oe(q,q*9/16),a),r.renderOrder=-1,r.position.x=Xe,r.visible=!1,g.add(r),l={still:e,pos:0,copies:[],placed:!1,seen:1,born:performance.now(),failed:!1,lastStill:null};const t=document.createElement("canvas");t.width=16,t.height=9,f||["mapA","mapB"].forEach(m=>{const c=document.createElement("video");c.muted=!0,c.playsInline=!0,c.preload="auto",c.src=E?s.film.video:s.film.videoHd;const p={el:c,tex:null,shown:-1,asked:-1,probes:0};c.addEventListener("loadeddata",()=>{p.tex=new _e(c),l.failed||(a.uniforms[m].value=p.tex),p.shown=Math.max(0,Math.round(c.currentTime*I-.5))},{once:!0}),c.addEventListener("error",()=>{l.failed=!0}),c.addEventListener("seeked",()=>{if(p.shown=Math.max(0,Math.round(c.currentTime*I-.5)),p.probes<3&&!l.failed){p.probes+=1;try{const y=t.getContext("2d",{willReadFrequently:!0});y.clearRect(0,0,16,9),y.drawImage(c,0,0,16,9);const x=y.getImageData(0,0,16,9).data;let h=0;for(let v=0;v<x.length;v+=4)h+=x[v]+x[v+1]+x[v+2];h>0?p.probes=99:p.probes===3&&(l.failed=!0,a.uniforms.mapA.value=e,a.uniforms.mapB.value=e)}catch{p.probes=99}}}),c.play().then(()=>c.pause()).catch(()=>{}),l.copies.push(p)})}G.add(g);const Pe={},ne=(()=>{const e=document.createElement("canvas");e.width=128,e.height=128;const a=e.getContext("2d"),t=a.createRadialGradient(64,64,0,64,64,64);return t.addColorStop(0,"rgba(255,255,255,1)"),t.addColorStop(.18,"rgba(120,240,255,0.9)"),t.addColorStop(.5,"rgba(40,190,220,0.25)"),t.addColorStop(1,"rgba(0,120,160,0)"),a.fillStyle=t,a.fillRect(0,0,128,128),new be(e)})(),z=new xe,O=[];Object.entries(Pe).forEach(([e,a])=>{a.forEach(([t,m,c,p])=>{const y=new Ve({map:ne,blending:We,depthTest:!1,transparent:!0,opacity:0}),x=new je(y);x.position.set(t,m,.15),x.scale.set(c,p,1),z.add(x),O.push({stage:Number(e),m:y})})});const ie=new X;ie.add(z);const _=new He(2,2,{depthBuffer:!1}),S={tMap:{value:_.texture},uRes:{value:new Z(1,1)},uTime:n.uTime,uAmt:{value:0},uMono:{value:1},uTone:{value:0},uScan:{value:0},uInk:{value:0},uLift:{value:0},uPageInk:{value:0}},se=new te({uniforms:S,vertexShader:ot,fragmentShader:lt,blending:qe,depthTest:!1,depthWrite:!1}),$=new ae(new oe(2,2),se);$.frustumCulled=!1;const re=new X;re.add($);const Ae=new Ne,ue=e=>{S.uInk.value=e?1:0,n.uInk.value=e?1:0,n.uAlpha.value=.92,L.color.set(e?1710626:16777215),N.needsUpdate=!0};ue(M);let T=1,P=1;const J=()=>{T=C.clientWidth||1,P=C.clientHeight||1,i.setSize(T,P,!1),_.setSize(i.domElement.width,i.domElement.height),S.uRes.value.set(i.domElement.width,i.domElement.height),d.aspect=T/P,d.updateProjectionMatrix();const e=T<900,a=2*Math.tan(d.fov*Math.PI/360)*d.position.z,t=a*d.aspect,m=e?Math.min(1,t/5.6):Math.min(1.15,t/9.5);g.scale.setScalar(m),g.position.set(e?0:t*.2,e?a*.2:0,0),n.uPx.value=i.domElement.height/(2*Math.tan(d.fov*Math.PI/360))*m};J();const o={fresh:!0,lift:0,lifted:-1,scrub:0,fall:0,target:n.uStage.value,px:0,py:0,hasPointer:!1,slashT:0},ce=new $e,Re=new Je(new B(0,0,1),0),fe=new B,V=new Z,me=(e,a)=>{const t=C.getBoundingClientRect();return V.set((e-t.left)/t.width*2-1,-((a-t.top)/t.height*2-1)),ce.setFromCamera(V,d),ce.ray.intersectPlane(Re,fe)?g.worldToLocal(fe.clone()):null},Ce=(e,a)=>{const t=me(e,a);t&&(n.uPointer.value.set(t.x,t.y),o.px=V.x,o.py=V.y,o.hasPointer=!0)},Fe=()=>{o.hasPointer=!1},Ee=(e,a)=>{if(f)return;const t=me(e,a)||new B,m=(Math.random()<.5?1:-1)*(.5+Math.random()*.5);n.uSlash.value.set(t.x,t.y,Math.cos(m),Math.sin(m)),o.slashT=1,F.position.set(t.x,t.y,.6),F.rotation.z=m};let W=0,U=!1;const u={sum:0,n:0,skip:5,slow:0,ratio:i.getPixelRatio()},he=new Ye,pe=()=>{const e=he.getDelta(),a=Math.min(e,.05);if(n.uTime.value+=a,e<.25&&(u.sum+=e,u.n+=1,u.n>=45)){const h=u.sum/u.n;u.sum=0,u.n=0,u.skip>0?u.skip-=1:h>.023&&u.ratio>.7?(u.slow+=1,u.slow>=2&&(u.slow=0,u.ratio=Math.max(.7,u.ratio*.8),i.setPixelRatio(u.ratio),J(),u.skip=1)):u.slow=0}o.fresh&&(o.fresh=!1,n.uStage.value=o.target,n.uFall.value=o.fall);const t=n.uStage;t.value+=(o.target-t.value)*Math.min(1,a*(f?60:4.5)),n.uFall.value+=(o.fall-n.uFall.value)*Math.min(1,a*(f?60:7)),n.uPointerOn.value+=((o.hasPointer?1:0)-n.uPointerOn.value)*Math.min(1,a*6);const m=f?0:Math.sin(n.uTime.value*.4)*.06,c=(o.hasPointer?o.px*.32:0)+m,p=o.hasPointer?-o.py*.2:0;if(g.rotation.y+=(c-g.rotation.y)*Math.min(1,a*3),g.rotation.x+=(p-g.rotation.x)*Math.min(1,a*3),o.slashT>.001){o.slashT*=Math.exp(-a*2.2);const h=o.slashT;n.uSlashT.value=Math.sin(Math.min(1,(1-h)*9)*1.5708)*h,L.opacity=Math.max(0,h*2-1.2),F.scale.x=.001+(1-h)*60}else n.uSlashT.value!==0&&(n.uSlashT.value=0,L.opacity=0);let y=0;if(!f){const v=n.uTime.value*.23%1,A=v>.9?Math.sin((v-.9)/.1*Math.PI):0,w=t.value<1?Math.min(1,Math.abs(t.value-Math.round(t.value))*2.4):0;y=Math.min(1,.012+A*.18+w*.3+o.slashT*.22+Math.sin(n.uFall.value*Math.PI)*.05*(1-Math.min(1,o.lift*4)))}const x=Math.min(1,Math.max(0,t.value*1.6-.3));if(S.uAmt.value=y*x*(1-Math.min(1,n.uFall.value*2.5)*.85),S.uScan.value=x*(1-Math.min(1,o.lift*3)),o.lift!==o.lifted&&(o.lifted=o.lift,o.lift>0?d.setViewOffset(T,P,0,o.lift*P,T,P):d.clearViewOffset(),S.uLift.value=o.lift),i.setRenderTarget(_),i.clear(),i.render(G,d),i.setRenderTarget(null),i.render(re,Ae),r){const h=Math.min(1,Math.max(0,(t.value-.72)/.28)),v=Math.min(1,n.uFall.value/.32),A=h*h*(1-v*v*(3-2*v));r.material.uniforms.uOpacity.value=A,r.visible=A>.003,n.uFly.value=t.value<1?1:0;const[w,D]=l.copies;if(w&&w.el.duration&&!l.failed){const R=Math.floor(w.el.duration*I)-1;l.placed||(l.placed=!0,l.pos=o.scrub*R),l.pos+=(o.scrub*R-l.pos)*Math.min(1,a*5.5);const Q=Math.min(R-1,Math.max(0,Math.floor(l.pos)));l.copies.forEach((b,Ge)=>{const K=Q%2===Ge?Q:Q+1;b.tex&&K!==b.asked&&!b.el.seeking&&(b.asked=K,b.el.currentTime=(K+.5)/I)});let Y=0;w.shown>=0&&D.shown>=0&&w.shown!==D.shown?Y=Math.min(1,Math.max(0,(l.pos-w.shown)/(D.shown-w.shown))):w.shown<0&&D.shown>=0&&(Y=1),r.material.uniforms.uMix.value=Y;const ge=b=>b.shown>=0&&Math.abs(b.shown-l.pos)<4,we=l.pos<3||ge(w)||ge(D);l.seen+=((we?1:0)-l.seen)*Math.min(1,a*(we?5:30))}else if(!f)if(l.failed||performance.now()-l.born>6e3){l.lastStill||(l.lastStill=new ye().load(s.film.last),r.material.uniforms.mapA.value=l.still,r.material.uniforms.mapB.value=l.lastStill);const R=Math.min(1,Math.max(0,o.scrub));r.material.uniforms.uMix.value=R*R*(3-2*R),l.seen=1}else l.seen=o.scrub<.02?1:0;r.material.uniforms.uOpacity.value*=l.seen}if(O.length){z.position.copy(g.position),z.quaternion.copy(g.quaternion),z.scale.copy(g.scale);const h=f?1:.85+.15*Math.sin(n.uTime.value*3.1)*Math.sin(n.uTime.value*1.3),v=n.uInk.value;O.forEach(A=>{const w=Math.max(0,1-Math.abs(t.value-A.stage)*3);A.m.opacity=w*(1-Math.min(1,n.uFall.value*4))*h*(1-v*.6)}),i.autoClear=!1,i.render(ie,d),i.autoClear=!0}U&&(W=requestAnimationFrame(pe))},j=new B;return{hitTime:(de=(ve=s==null?void 0:s.film)==null?void 0:ve.hit)==null?void 0:de.at,hit:()=>{if(!r||!s.film.hit)return null;const{u:e,v:a}=s.film.hit;j.set((e-.5)*q,(.5-a)*(q*9/16),0),r.localToWorld(j).project(d);const[t]=l.copies,m=t&&t.el.duration?Math.floor(t.el.duration*I)-1:0;return{x:(j.x*.5+.5)*T,y:(-j.y*.5+.5)*P,playhead:m&&!l.failed?l.pos/m:o.scrub}},setLift:e=>{o.lift=Math.max(0,e)},setPageLight:e=>{S.uPageInk.value=e?1:0},setScrub:e=>{o.scrub=Math.min(1,Math.max(0,e))},setFall:e=>{o.fall=f?0:e},setStage:e=>{o.target=e},setPointer:Ce,clearPointer:Fe,slash:Ee,setLight:ue,resize:J,start:()=>{U||(U=!0,he.getDelta(),W=requestAnimationFrame(pe))},stop:()=>{U=!1,cancelAnimationFrame(W),i.setRenderTarget(null),i.clear()},dispose:()=>{var e;U=!1,cancelAnimationFrame(W),k.dispose(),N.dispose(),F.geometry.dispose(),L.dispose(),n.uGlyphs.value.dispose(),ne.dispose(),r&&(r.material.dispose(),r.geometry.dispose(),l.still.dispose(),(e=l.lastStill)==null||e.dispose(),l.copies.forEach(a=>{var t;(t=a.tex)==null||t.dispose(),a.el.removeAttribute("src"),a.el.load()})),O.forEach(a=>a.m.dispose()),_.dispose(),se.dispose(),$.geometry.dispose(),i.dispose()}}}export{rt as createOniScene};

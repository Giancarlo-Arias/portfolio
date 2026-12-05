/** Combina el ciclo del casco con la estela de una mascara de fluido. */
export function createHeroCasco(root: HTMLElement, _hero: HTMLElement, media: HTMLElement, canvas: HTMLCanvasElement) {
  const context = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true });
  const source = canvas.dataset.casco, meshSource = canvas.dataset.malla;
  if (!context || !source || !meshSource) return () => {};
  const gl: WebGLRenderingContext = context;
  const abort = new AbortController();
  const vertex = `attribute vec2 p; varying vec2 uv; void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
  const maskShader = `precision mediump float; varying vec2 uv; uniform sampler2D previous; uniform vec2 a,b; uniform float radius,dt,time,stamp;
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float noise(vec2 p){vec2 i=floor(p), f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
    void main(){vec2 flow=vec2(noise(uv*8.+time*.15)-.5,noise(uv*8.+17.-time*.12)-.5); float old=texture2D(previous,uv-flow*dt*.055).r*exp(-dt*1.7);
    vec2 q=uv*vec2(1.,1.333333), x=a*vec2(1.,1.333333), y=b*vec2(1.,1.333333); vec2 v=y-x; float h=clamp(dot(q-x,v)/max(dot(v,v),.00001),0.,1.); float d=length(q-x-v*h); float n=noise(uv*36.+time*.4)-.5; float ink=1.-smoothstep(radius*.55,radius, d+n*radius*.28); gl_FragColor=vec4(max(old,ink*stamp),0.,0.,1.);}`;
  const finalShader = `precision mediump float; varying vec2 uv; uniform sampler2D mask,helmet,mesh; uniform float cycle;
    float stripe(float d, float width) { return 1.-smoothstep(width,width+.0015,abs(d)); }
    float noise(vec2 p) {
      return sin(p.x*13.+sin(p.y*9.))*.5 + sin(p.x*23.-p.y*7.)*.25;
    }
    vec4 sampleImage(sampler2D image, vec2 point) {
      if (point.x<0. || point.x>1. || point.y<0. || point.y>1.) return vec4(0.);
      return texture2D(image,point);
    }
    void main(){
      float x=uv.x, y=1.-uv.y, t=mod(cycle,10.8);
      vec2 cascoUV=vec2(.47+(x-.47)/.90,uv.y);
      if(cascoUV.x<0. || cascoUV.x>1.) { gl_FragColor=vec4(0.); return; }
      vec4 solid=sampleImage(helmet,cascoUV), wire=sampleImage(mesh,cascoUV);
      float ghost=0.;
      if(t<5.2){
        float phase=mod(t,2.6);
        float p=clamp(phase/1.7,0.,1.);
        p=p*p*(3.-2.*p);
        float front=mix(-.04,1.04,p)+.16*(x-.47)*(x-.47);
        float reveal=1.-smoothstep(front-.02,front+.02,y);
        ghost=reveal*(1.-smoothstep(1.8,2.6,phase));
      }
      float alphaEdge=0.;
      vec2 px=vec2(.002, .0015);
      alphaEdge=max(alphaEdge,abs(solid.a-sampleImage(helmet,cascoUV+vec2(px.x,0.)).a));
      alphaEdge=max(alphaEdge,abs(solid.a-sampleImage(helmet,cascoUV-vec2(px.x,0.)).a));
      alphaEdge=max(alphaEdge,abs(solid.a-sampleImage(helmet,cascoUV+vec2(0.,px.y)).a));
      alphaEdge=max(alphaEdge,abs(solid.a-sampleImage(helmet,cascoUV-vec2(0.,px.y)).a));
      vec3 gris=vec3(.299,.587,.114);
      float detalle=abs(dot(sampleImage(helmet,cascoUV+vec2(px.x,0.)).rgb-sampleImage(helmet,cascoUV-vec2(px.x,0.)).rgb,gris))
        +abs(dot(sampleImage(helmet,cascoUV+vec2(0.,px.y)).rgb-sampleImage(helmet,cascoUV-vec2(0.,px.y)).rgb,gris));
      detalle=smoothstep(.05,.3,detalle)*solid.a;
      float glassA=ghost*clamp(wire.a*.18+solid.a*.03+alphaEdge*.08+detalle*.015,0.,.22);
      vec3 glass=vec3(.55);
      float bands=0., edge=0.;
      if(t>=5.2 && t<10.3){
        float localTime=t-5.2;
        bool second=localTime>=2.7;
        float passTime=second ? localTime-2.7 : localTime;
        if(passTime<2.4){
          float p=clamp(passTime/2.4,0.,1.);
          float direction=second ? -1. : 1.;
          float head=mix(-.12,1.12,second ? 1.-p : p);
          float along=(head-x)*direction;
          float lengthFade=1.-smoothstep(.12,.20,along);
          float width=.013*sqrt(clamp(along/.035,0.,1.))*lengthFade;
          float center=(second ? .245 : .215) + (second ? -.025 : .025)*(x-.47)
            + .006*(x-.47)*(x-.47) + .001*noise(vec2(x*3.,p));
          float fade=smoothstep(0.,.12,p)*(1.-smoothstep(.88,1.,p));
          float front=smoothstep(-.006,.006,along);
          float d=y-center;
          bands=stripe(d,width)*front*lengthFade*fade;
          float companion=stripe(d-.022,.0015)*front*lengthFade*fade;
          bands=max(bands,companion);
          edge=stripe(abs(d)-width,.0006)*front*lengthFade*fade*.12;
        }
      }
      float m=texture2D(mask,uv).r, trail=smoothstep(.265,.29,m);
      float rim=(smoothstep(.248,.265,m)-smoothstep(.29,.308,m))*.32;
      float sa=solid.a*max(trail,bands);
      float ra=solid.a*max(rim,edge)*(1.-sa);
      float alpha=sa+ra; vec3 rgb=solid.rgb*sa+vec3(.72)*ra;
      gl_FragColor=vec4(rgb+glass*glassA*(1.-alpha),alpha+glassA*(1.-alpha));
    }`;
  const compile = (type: number, text: string) => { const shader = gl.createShader(type); if (!shader) throw new Error("shader"); gl.shaderSource(shader, text); gl.compileShader(shader); if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) { gl.deleteShader(shader); throw new Error("shader"); } return shader; };
  const shaders: WebGLShader[] = [];
  const programs: WebGLProgram[] = [];
  const textures: WebGLTexture[] = [];
  const buffers: WebGLFramebuffer[] = [];
  let quad: WebGLBuffer | null = null;
  try {
    const vs = compile(gl.VERTEX_SHADER, vertex); shaders.push(vs);
    const program = (fragment: string) => { const fs = compile(gl.FRAGMENT_SHADER, fragment); shaders.push(fs); const p = gl.createProgram(); if (!p) throw new Error("program"); programs.push(p); gl.attachShader(p, vs); gl.attachShader(p, fs); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("program"); return p; };
    const maskProgram = program(maskShader), finalProgram = program(finalShader);
    quad = gl.createBuffer(); if (!quad) throw new Error("buffer"); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,1,1]), gl.STATIC_DRAW);
    const texture = () => { const t = gl.createTexture(); if (!t) throw new Error("texture"); textures.push(t); gl.bindTexture(gl.TEXTURE_2D,t); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE); return t; };
    const masks = [texture(), texture()], helmet = texture(), mesh = texture();
    for (const t of masks) { const f = gl.createFramebuffer(); if (!f) throw new Error("framebuffer"); buffers.push(f); gl.bindTexture(gl.TEXTURE_2D,t); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,342,0,gl.RGBA,gl.UNSIGNED_BYTE,null); gl.bindFramebuffer(gl.FRAMEBUFFER,f); gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error("framebuffer"); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT); }
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    let loaded = 0, visible = true, disposed = false, lost = false, frame = 0, last = 0, index = 0;
    let cycle = 0, lastTrail = 0, maskActive = false;
    let pending: { a: [number, number]; b: [number, number]; radius: number } | null = null;
    let pointer: [number, number] | null = null;
    const images = [new Image(), new Image()];
    const allowed = () => visible && root.dataset.heroEffects !== "off" && !document.hidden && document.documentElement.dataset.intro !== "play" && !lost && !disposed;
    const schedule = () => { if (!frame && allowed() && loaded === 2) frame = requestAnimationFrame(render); };
    const stop = () => { cancelAnimationFrame(frame); frame = 0; last = 0; pointer = null; pending = null; };
    const maskAttr = gl.getAttribLocation(maskProgram,"p"), finalAttr = gl.getAttribLocation(finalProgram,"p");
    const mu = { previous: gl.getUniformLocation(maskProgram,"previous"), a: gl.getUniformLocation(maskProgram,"a"), b: gl.getUniformLocation(maskProgram,"b"), radius: gl.getUniformLocation(maskProgram,"radius"), stamp: gl.getUniformLocation(maskProgram,"stamp"), dt: gl.getUniformLocation(maskProgram,"dt"), time: gl.getUniformLocation(maskProgram,"time") };
    const fu = { mask: gl.getUniformLocation(finalProgram,"mask"), helmet: gl.getUniformLocation(finalProgram,"helmet"), mesh: gl.getUniformLocation(finalProgram,"mesh"), cycle: gl.getUniformLocation(finalProgram,"cycle") };
    const setup = (p: WebGLProgram, loc: number) => { gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER,quad); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0); };
    const bind = (loc: WebGLUniformLocation | null, t: WebGLTexture, unit: number) => { gl.activeTexture(gl.TEXTURE0+unit); gl.bindTexture(gl.TEXTURE_2D,t); gl.uniform1i(loc,unit); };
    function render(now: number) {
      frame = 0; if (!allowed()) return;
      if (last && now-last < 25) { schedule(); return; }
      const dt = last ? Math.min((now-last)/1000,.1) : 0; last=now; cycle=(cycle+dt)%10.8;
      const mark=pending; pending=null;
      if (mark) { lastTrail=now; maskActive=true; }
      if (maskActive && now-lastTrail <= 1500) {
        const next=1-index;
        gl.bindFramebuffer(gl.FRAMEBUFFER,buffers[next]); gl.viewport(0,0,256,342); setup(maskProgram,maskAttr); bind(mu.previous,masks[index],0);
        gl.uniform2fv(mu.a,mark?.a ?? [0,0]); gl.uniform2fv(mu.b,mark?.b ?? [0,0]); gl.uniform1f(mu.radius,mark?.radius ?? .01); gl.uniform1f(mu.stamp,mark ? 1 : 0); gl.uniform1f(mu.dt,dt); gl.uniform1f(mu.time,now/1000); gl.drawArrays(gl.TRIANGLE_STRIP,0,4); index=next;
      } else if (maskActive) {
        // Se vacia la mascara antes de suspender la simulacion para evitar estelas antiguas.
        for (const buffer of buffers) { gl.bindFramebuffer(gl.FRAMEBUFFER,buffer); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT); }
        maskActive=false;
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER,null); gl.viewport(0,0,canvas.width,canvas.height); setup(finalProgram,finalAttr); bind(fu.mask,masks[index],0); bind(fu.helmet,helmet,1); bind(fu.mesh,mesh,2); gl.uniform1f(fu.cycle,cycle); gl.drawArrays(gl.TRIANGLE_STRIP,0,4); schedule();
    }
    [helmet, mesh].forEach((texture, i) => {
      const image = images[i];
      image.onload = () => { if (disposed || lost) return; gl.bindTexture(gl.TEXTURE_2D,texture); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,1); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,0); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image); loaded++; schedule(); };
      image.src = i === 0 ? source : meshSource;
    });
    const resize = () => { const dpr=Math.min(devicePixelRatio || 1,1.5); canvas.width=Math.max(1,Math.round(media.clientWidth*dpr)); canvas.height=Math.max(1,Math.round(media.clientHeight*dpr)); };
    const sizes = new ResizeObserver(resize); sizes.observe(media); resize();
    const views = new IntersectionObserver((entries) => { visible=entries.some((e) => e.isIntersecting); if (visible) schedule(); else stop(); }); views.observe(root);
    const intro = new MutationObserver(() => { if (document.documentElement.dataset.intro === "play") cycle=0; if (allowed()) schedule(); else stop(); }); intro.observe(document.documentElement,{attributes:true,attributeFilter:["data-intro"]});
    const state = new MutationObserver(() => { if (allowed()) schedule(); else stop(); }); state.observe(root,{attributes:true,attributeFilter:["data-hero-effects"]});
    media.addEventListener("pointermove",(event) => { const rect=media.getBoundingClientRect(); if (!rect.width || !rect.height) return; const next: [number,number]=[(event.clientX-rect.left)/rect.width,1-(event.clientY-rect.top)/rect.height]; if (pointer) { const speed=Math.hypot(next[0]-pointer[0],next[1]-pointer[1]); pending={a:pointer,b:next,radius:Math.min(.095,.048+speed*.45)}; } pointer=next; schedule(); },{signal:abort.signal});
    media.addEventListener("pointerleave",() => { pointer=null; },{signal:abort.signal});
    media.addEventListener("pointerup",() => { pointer=null; },{signal:abort.signal});
    document.addEventListener("visibilitychange",() => { if (allowed()) schedule(); else stop(); },{signal:abort.signal});
    canvas.addEventListener("webglcontextlost",(event) => { event.preventDefault(); lost=true; stop(); },{signal:abort.signal});
    let replacement: (() => void) | null = null;
    const cleanup = () => { if (disposed) return; disposed=true; abort.abort(); stop(); sizes.disconnect(); views.disconnect(); intro.disconnect(); state.disconnect(); images.forEach((image) => { image.onload=null; }); textures.forEach((t) => gl.deleteTexture(t)); buffers.forEach((f) => gl.deleteFramebuffer(f)); programs.forEach((p) => gl.deleteProgram(p)); shaders.forEach((s) => gl.deleteShader(s)); gl.deleteBuffer(quad); };
    canvas.addEventListener("webglcontextrestored",() => { cleanup(); replacement = createHeroCasco(root, _hero, media, canvas); },{signal:abort.signal});
    return () => { cleanup(); replacement?.(); };
  } catch {
    textures.forEach((t) => gl.deleteTexture(t)); buffers.forEach((f) => gl.deleteFramebuffer(f)); programs.forEach((p) => gl.deleteProgram(p)); shaders.forEach((s) => gl.deleteShader(s)); if (quad) gl.deleteBuffer(quad); return () => {};
  }
}

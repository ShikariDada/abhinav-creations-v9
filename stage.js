window.createStage=h=>{"use strict";const e=h.getContext("webgl2",{antialias:!0,alpha:!1,powerPreference:"high-performance"});if(!e)return null;const I=matchMedia("(pointer: coarse)").matches,Z=I?9:13,N=.34,w=`#version 300 es
precision highp float;precision highp int;
`,$=w+`
  layout(location=0) in vec2 g;
  uniform mat4 vp; uniform sampler2D aux; uniform vec4 dims; uniform vec3 pos; uniform float shells,rise,turn,first;
  out vec2 uv; out float shell; out vec3 wp;
  void main(){
    uv=g; shell=(float(gl_InstanceID)+first)/max(1.,shells-1.);
    float d=textureLod(aux,vec2(g.x,1.-g.y),0.).r;
    vec3 p=vec3((g.x-.5)*dims.x,g.y*dims.y,mix(d*dims.z,-dims.w,shell));
    float c=cos(turn),s=sin(turn); p=vec3(p.x*c+p.z*s,p.y,p.z*c-p.x*s);
    p.y=p.y*rise-(1.-rise)*.12; p+=pos; wp=p; gl_Position=vp*vec4(p,1.);
  }`,j=w+`
  in vec2 uv; in float shell; in vec3 wp; out vec4 o;
  uniform sampler2D tex,aux; uniform vec3 light; uniform float night,relight,paint,solid,lamp,haze; uniform vec3 hazeCol,plaster;
  float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){
    vec2 t=vec2(uv.x,1.-uv.y); vec4 c=texture(tex,t); float a=solid>.5?1.:c.a;
    a=solid>.5?1.:clamp((a-.5)/max(fwidth(a),.004)+.5,0.,1.); if(a<.02) discard;
    /* The sides need only a dim, soft colour. */
    if(shell>.001){
      vec4 s=textureLod(tex,t,2.); float go=smoothstep(-.012,.012,paint*1.24-.1-uv.x);
      vec3 w=plaster*(.60+.44*smoothstep(.02,.62,dot(s.rgb,vec3(.3,.59,.11)))); vec3 b=mix(w,s.rgb,go)*mix(.62,.26,shell);
      vec3 lit=b*(vec3(1.35,1.04,.72)*(.52+.72*exp(-uv.y*1.5))*.8); o=vec4(mix(b,mix(b*vec3(.20,.17,.27),lit,lamp),night),a); return;
    }
    vec3 q=texture(aux,t).rgb; vec3 n=normalize(vec3(q.gb*2.-1.,.55)); vec3 L=normalize(light);
    float k=dot(n,L)-dot(normalize(vec3(0.,0.,1.)),L); float shade=clamp(1.+k*1.35*relight,.42,1.75);
    vec3 col=c.rgb;
    /* Unpainted plaster, then colour arriving from the left. */
    float lum=dot(c.rgb,vec3(.3,.59,.11)); float edge=uv.x+.05*sin(uv.y*17.)+.035*sin(uv.y*41.+uv.x*30.);
    float done=smoothstep(-.012,.012,paint*1.24-.1-edge);
    vec3 white=plaster*(.60+.44*smoothstep(.02,.62,lum));
    col=mix(white,col,done);
    vec3 day=col*shade;
    float bright=smoothstep(.30,.92,max(col.r,max(col.g,col.b)));
    float foot=exp(-uv.y*1.5);
    vec3 dark=col*vec3(.20,.17,.27)*mix(1.,shade,.7);
    vec3 lit=col*mix(vec3(1.35,1.04,.72),vec3(1.12,1.02,.94),smoothstep(0.,.8,uv.y))*mix(.34,1.18,bright)*(.52+.72*foot)*mix(1.,shade,.8);
    col=mix(day,mix(dark,lit,lamp),night);
    col=mix(col,hazeCol,haze);
    o=vec4(col+(hash(gl_FragCoord.xy)-.5)/255.,a);
  }`,K=w+`
  layout(location=0) in vec2 g; uniform mat4 vp; uniform vec4 rect; uniform float kind,z0,z1,y; out vec3 wp;
  void main(){ wp=kind<.5?vec3(mix(rect.x,rect.z,g.x),mix(rect.y,rect.w,g.y),z0):vec3(mix(rect.x,rect.z,g.x),y,mix(z0,z1,g.y)); gl_Position=vp*vec4(wp,1.); }`,Q=w+`
  in vec3 wp; out vec4 o;
  uniform float kind,z0,z1,y,night,hasItem,hasWord,wordOn,lamp,front,haze,solid; uniform vec3 base,floorCol,wordCol,light,cam,hazeCol; uniform sampler2D tex,word;
  uniform vec4 item,wordRect,door; uniform float arch,itemRise,itemZ;
  float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  float alphaAt(vec2 p,float l){ vec2 t=(p-vec2(item.x-item.z*.5,item.y))/vec2(item.z,item.w*max(itemRise,.001)); vec2 e=smoothstep(vec2(-.05),vec2(.05),t)*smoothstep(vec2(1.05),vec2(.95),t); return (solid>.5?1.:textureLod(tex,vec2(t.x,1.-t.y),l).a)*e.x*e.y; }
  void main(){
    vec3 col=base; float pool=0.,sh=0.,sign=0.;
    if(kind<.5){
      if(door.z>0.){ vec2 p=wp.xy-door.xy; float spring=door.w-arch*door.z; bool in1=abs(p.x)<door.z&&p.y<spring; bool in2=arch>0.&&p.y>=spring&&length(vec2(p.x/door.z,(p.y-spring)/max(.001,door.w-spring)))<1.; if(p.y>=-.5&&(in1||in2)) discard; }
      if(hasWord>.5){ vec2 t=(wp.xy-wordRect.xy)/wordRect.zw; if(t.x>0.&&t.x<1.&&t.y>0.&&t.y<1.) sign=texture(word,vec2(t.x,1.-t.y)).r*wordOn; col=mix(col,wordCol,sign); }
      if(hasItem>.5){ vec2 off=vec2(-light.x*.34,-.10-light.y*.16); sh=max(alphaAt(wp.xy-off,3.2)*.62,alphaAt(wp.xy-off*2.2,5.)*.5); pool=exp(-dot((wp.xy-vec2(item.x,item.y+item.w*.45))/vec2(item.z*.62,item.w*.95),(wp.xy-vec2(item.x,item.y+item.w*.45))/vec2(item.z*.62,item.w*.95))); }
      float cove=exp(-max(0.,wp.y-y)*1.7); col*=1.+.05*pool-.10*cove;
      col*=1.-.42*sh*mix(1.,.7,night);
    } else {
      float d=(wp.z-z0); col=floorCol; col*=mix(1.,.90,exp(-d*.9));
      if(hasItem>.5){ float gz=abs(wp.z-itemZ); float s=alphaAt(vec2(wp.x,item.y+.05),4.); sh=s*exp(-gz*2.6); pool=exp(-pow((wp.x-item.x)/(item.z*.7),2.)-gz*.45); }
      col*=1.-.46*sh; col=mix(col,floorCol,smoothstep(front*.35,front,d));
    }
    vec3 nt=col*(vec3(.13,.105,.17)+lamp*pool*vec3(.62,.56,.50)); nt=mix(nt,wordCol*(.40+.3*pool)*(1.-.5*sh),sign);
    col=mix(col,nt,night); col=mix(col,hazeCol,haze);
    o=vec4(col+(hash(gl_FragCoord.xy)-.5)/200.,1.);
  }`,X=(t,i)=>{const o=e.createProgram();for(const[r,n]of[[e.VERTEX_SHADER,t],[e.FRAGMENT_SHADER,i]]){const a=e.createShader(r);e.shaderSource(a,n),e.compileShader(a),e.attachShader(o,a)}return e.linkProgram(o),o},B=t=>{!e.getProgramParameter(t,e.LINK_STATUS)&&!e.isContextLost()&&(console.error(e.getProgramInfoLog(t)),k=!0);const i={},o=e.getProgramParameter(t,e.ACTIVE_UNIFORMS)||0;for(let r=0;r<o;r++){const n=e.getActiveUniform(t,r);i[n.name]=e.getUniformLocation(t,n.name)}return{p:t,u:i}};let M,L,P,U,G,T,k=!1;const u=new Map;function O(){const t=X($,j),i=X(K,Q);M=B(t),L=B(i);const o=(n,a)=>{const c=[],l=[];for(let m=0;m<=a;m++)for(let s=0;s<=n;s++)c.push(s/n,m/a);for(let m=0;m<a;m++)for(let s=0;s<n;s++){const g=m*(n+1)+s,E=g+n+1;l.push(g,g+1,E,g+1,E+1,E)}return{vao:r(c,l),count:l.length}},r=(n,a)=>{const c=e.createVertexArray();return e.bindVertexArray(c),e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,new Float32Array(n),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0),a&&(e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ELEMENT_ARRAY_BUFFER,new Uint16Array(a),e.STATIC_DRAW)),c};P=o(96,72),U=o(28,22),G=r([0,0,1,0,0,1,1,1]),T=e.createTexture(),e.bindTexture(e.TEXTURE_2D,T),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,new Uint8Array([0,0,0,0])),e.enable(e.DEPTH_TEST),e.depthFunc(e.LEQUAL)}if(O(),k)return null;const D=(t,i=!0,o=!1)=>{const r=e.createTexture();if(e.bindTexture(e.TEXTURE_2D,r),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),o?e.texImage2D(e.TEXTURE_2D,0,e.R8,e.RED,e.UNSIGNED_BYTE,t):e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,t),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,i?e.LINEAR_MIPMAP_LINEAR:e.LINEAR),i){e.generateMipmap(e.TEXTURE_2D);const n=e.getExtension("EXT_texture_filter_anisotropic");n&&e.texParameterf(e.TEXTURE_2D,n.TEXTURE_MAX_ANISOTROPY_EXT,4)}return r},y=async t=>{const i=await fetch(t);if(!i.ok)throw new Error(t+" "+i.status);return createImageBitmap(await i.blob(),{premultiplyAlpha:"none",colorSpaceConversion:"none"})};let V="avif";const J=t=>V==="webp"?y(t+".webp"):y(t+".avif").catch(()=>(V="webp",y(t+".webp")));let W=Promise.resolve();const H=t=>W=W.then(()=>new Promise(i=>setTimeout(()=>{try{i(t())}catch{i()}},12))),ee=I?5:10;let R=0;function te(){const t=[...u].filter(([i,o])=>i.endsWith("l")&&o.ready).sort((i,o)=>i[1].used-o[1].used);for(;t.length>ee;){const[i,o]=t.shift();if(o.used>=R-1)break;e.deleteTexture(o.tex),e.deleteTexture(o.aux),u.delete(i)}}function Y(t,i="s"){const o=t+i;let r=u.get(o);return r||(r={ready:!1,used:R},u.set(o,r),r.promise=Promise.all([J(`assets/set/${t}-${i}`),y(`assets/set/${t}-d.webp`)]).then(async([n,a])=>{u.get(o)===r&&(await H(()=>{r.tex=D(n),n.close()}),await H(()=>{r.aux=D(a,!1),a.close()}),u.get(o)===r&&(r.ready=!0,i==="l"&&te(),S.onload(t)))}).catch(()=>{u.delete(o)}),r)}const C=t=>{const i=u.get(t+"l"),o=u.get(t+"s");return i?.ready?i:o?.ready?o:null},x=new Map;function oe(t,i){const o=x.get(t);o&&e.deleteTexture(o),x.set(t,D(i,!0,!0))}const d=new Float32Array(16);let v={x:0,y:1,z:10,fov:.6};function re(t,i){const o=1/Math.tan(t.fov/2),r=.03,n=220,a=Math.cos(t.yaw||0),c=Math.sin(t.yaw||0),l=Math.cos(t.pitch||0),m=Math.sin(t.pitch||0),s=[a,0,c,m*c,l,-m*a,-l*c,m,l*a],g=-(s[0]*t.x+s[1]*t.y+s[2]*t.z),E=-(s[3]*t.x+s[4]*t.y+s[5]*t.z),le=-(s[6]*t.x+s[7]*t.y+s[8]*t.z),se=o/i,fe=(n+r)/(r-n),ce=2*n*r/(r-n),me=t.shift||0,ue=t.slide||0,F=f=>[s[f*3],s[f*3+1],s[f*3+2],[g,E,le][f]],he=F(0),de=F(1),b=F(2);for(let f=0;f<4;f++)d[f*4]=se*he[f]-ue*b[f],d[f*4+1]=o*de[f]-me*b[f],d[f*4+2]=fe*b[f]+(f===3?ce:0),d[f*4+3]=-b[f];return d}let A=0,_=0,p=Math.min(Math.max(devicePixelRatio||1,I?1:1.25),2);function q(t,i){A=t,_=i;const o=Math.round(t*p),r=Math.round(i*p);(h.width!==o||h.height!==r)&&(h.width=o,h.height=r)}const z=(t,i)=>{e.activeTexture(e.TEXTURE0+t),e.bindTexture(e.TEXTURE_2D,i||T)};function ie(t,i){Y(t.name,t.size);const o=C(t.name);if(!o)return;o.used=R;const r=M.u;e.useProgram(M.p),e.uniformMatrix4fv(r.vp,!1,d),z(0,o.tex),z(1,o.aux),e.uniform1i(r.tex,0),e.uniform1i(r.aux,1);const n=t.deep||N,a=Math.max(.02,v.z-t.z),c=Math.max(Math.abs(t.x-v.x)+t.w*.5,t.h-v.y)/a+Math.abs(Math.tan(t.turn||0)),l=Math.max(3,Math.min(Z,Math.ceil(n*c/a*_*p*.5/Math.tan(v.fov/2)/3)));e.uniform4f(r.dims,t.w,t.h,t.relief,n),e.uniform3f(r.pos,t.x,t.y,t.z),e.uniform1f(r.shells,l),e.uniform1f(r.rise,t.rise??1),e.uniform1f(r.turn,t.turn||0),e.uniform3fv(r.light,i.light),e.uniform1f(r.night,i.night),e.uniform1f(r.relight,i.relight??1),e.uniform1f(r.lamp,t.lamp??1),e.uniform1f(r.paint,t.paint??1),e.uniform1f(r.solid,t.solid?1:0),e.uniform1f(r.haze,t.haze||0),e.uniform3fv(r.hazeCol,t.hazeCol||[0,0,0]),e.uniform3f(r.plaster,.97,.95,.91),t.solid||e.enable(e.SAMPLE_ALPHA_TO_COVERAGE),e.uniform1f(r.first,0),e.bindVertexArray(P.vao),e.drawElements(e.TRIANGLES,P.count,e.UNSIGNED_SHORT,0),e.uniform1f(r.first,1),e.bindVertexArray(U.vao),e.drawElementsInstanced(e.TRIANGLES,U.count,e.UNSIGNED_SHORT,0,l-1),e.disable(e.SAMPLE_ALPHA_TO_COVERAGE)}function ne(t,i){const o=L.u,r=t.item,n=r&&C(r.name);e.useProgram(L.p),e.bindVertexArray(G),e.uniformMatrix4fv(o.vp,!1,d),e.uniform1f(o.night,i.night),e.uniform3fv(o.light,i.light),e.uniform3fv(o.base,t.color),e.uniform3fv(o.floorCol,t.floor||t.color),e.uniform1f(o.lamp,t.lamp??1);const a=n;z(0,a?n.tex:T),e.uniform1i(o.tex,0),e.uniform1f(o.hasItem,a?1:0),e.uniform1f(o.solid,r&&r.solid?1:0),r&&(e.uniform4f(o.item,r.x,r.y,r.w,r.h),e.uniform1f(o.itemRise,r.rise??1),e.uniform1f(o.itemZ,r.z));const c=t.word&&x.get(t.word);z(1,c),e.uniform1i(o.word,1),e.uniform1f(o.hasWord,c?1:0),c&&(e.uniform4fv(o.wordRect,t.wordRect),e.uniform3fv(o.wordCol,t.wordCol),e.uniform1f(o.wordOn,t.wordOn??1));const l=t.door;l&&l.open>.001?e.uniform4f(o.door,l.x,l.y,l.hw*l.open,l.h*(l.open<1?.3+.7*l.open:1)):e.uniform4f(o.door,0,0,0,0),e.uniform1f(o.arch,l?l.arch:0),e.uniform1f(o.haze,t.haze||0),e.uniform3fv(o.hazeCol,t.hazeCol||[0,0,0]),e.uniform1f(o.front,t.length),e.uniform1f(o.y,t.y),e.uniform1f(o.kind,0),e.uniform1f(o.z0,t.z),e.uniform1f(o.z1,t.z),e.uniform4f(o.rect,t.x0,t.y-.02,t.x1,t.y+60),e.drawArrays(e.TRIANGLE_STRIP,0,4),e.uniform1f(o.kind,1),e.uniform1f(o.z1,t.z+t.length),e.uniform4f(o.rect,t.x0,0,t.x1,0),e.drawArrays(e.TRIANGLE_STRIP,0,4)}function ae(t){if(e.isContextLost()||!A)return;R++,e.viewport(0,0,h.width,h.height);const i=t.night,o=t.clear;e.clearColor(o[0]*(1-i*.88),o[1]*(1-i*.9),o[2]*(1-i*.84),1),e.clear(e.COLOR_BUFFER_BIT|e.DEPTH_BUFFER_BIT),v=t.camera,re(v,A/_);for(const r of t.cloths)r.item&&ie(r.item,t),ne(r,t)}h.addEventListener("webglcontextlost",t=>t.preventDefault()),h.addEventListener("webglcontextrestored",()=>{u.clear(),x.clear(),O(),S.onrestore()});const S={render:ae,resize:q,load:Y,setWord:oe,thickness:N,onload(){},onrestore(){},ready:t=>!!C(t),dropWords:()=>{x.forEach(t=>e.deleteTexture(t)),x.clear()},ease(){return p>1?(p=Math.max(1,p*.8),q(A,_),!0):!1},get scale(){return p}};return S};

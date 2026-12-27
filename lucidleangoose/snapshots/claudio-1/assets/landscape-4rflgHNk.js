import{S as I}from"./SimplexNoise-CP3rPkJS.js";import{r as L}from"./nature-uY2sBdKR.js";import{V as j,G as N,C as m,n as U,D as Z,L as k,S as T,b as W,A as q,P as E,a3 as H,c as J}from"./three.core-D198Xm33.js";function R(v,t=!1){const s=L(t?918:147),g=new I({random:s}),l=new j(...v).normalize(),c=new N,a=new m(t?"#fffdfa":"#ffac66"),M=new m(t?"#354f6a":"#151626"),B=new m(t?"#74879a":"#633634"),G=new m(t?"#91c3da":"#d48069"),V=new m(t?"#ffdfba":"#ffb261"),X=new U({uniforms:{light:{value:l},haze:{value:G},glow:{value:V}},vertexColors:!0,vertexShader:`
    varying vec3 wp,vColor;
    void main(){
      wp=(modelMatrix*vec4(position,1.)).xyz; vColor=color;
      gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
    }`,fragmentShader:`
    uniform vec3 light,haze,glow;
    varying vec3 wp,vColor;
    void main(){
      vec3 ray=wp-cameraPosition;
      float s=max(dot(normalize(ray),light),0.);
      float d=length(ray);
      float mist=1.-exp(-.0043*d*(.48+.69*exp(-.045*max(0.,wp.y))));
      vec3 rgb=mix(vColor,haze*(.31+.27*pow(s,5.)),mist*mist);
      rgb+=glow*(.45*pow(s,45.)+1.2*pow(s,290.))*mist;
      gl_FragColor=vec4(rgb,1.);
      #include <colorspace_fragment>
    }`});function o(n,p,x,b,S,C){const d=new E(x*2,b*2,C,C).rotateX(-Math.PI/2).translate(n,0,p),{position:r,normal:Y}=d.attributes,A=new H(new Float32Array(r.count*3),3);for(let e=0;e<r.count;e++){const w=r.getX(e),f=r.getZ(e),u=Math.max(0,1-Math.hypot((w-n)/x,(f-p)/b));let y=2.15/x,P=.51,z=0;for(let F=0;F<7;F++){const D=1-Math.abs(g.noise(w*y,f*y));z+=D*P,y*=2.05,P*=.465}const _=(z+.08)*S*u**.77;r.setY(e,_-1.5)}d.computeVertexNormals();const h=new j,i=new m;for(let e=0;e<r.count;e++){h.fromBufferAttribute(Y,e);const w=r.getY(e),f=Math.max(0,h.dot(l)),u=t&&w/S+h.y*.21+s()*.04>.44;i.copy(M).lerp(u?a:B,Math.min(1,(.065+.12*h.y+f*f*.58)*(u?1.6:1))),t||i.lerp(a,f**4*.27),i.multiplyScalar((.8+s()*.32)*(.45+.55*Math.min(1,w/9))),A.setXYZ(e,i.r,i.g,i.b)}d.setAttribute("color",A),c.add(new J(d,X))}for(let n=0;n<14;n++){const p=n*2*Math.PI/14;o(295*Math.sin(p),-295*Math.cos(p),165,146,n===0?20:32+s()*29,54)}return t?(o(-69,-81,50,93,39,145),o(82,-108,71,115,42,158)):(o(-99,-93,85,65,48,118),o(98,-91,79,95,22,100),o(56,-15,29,48,19,110),o(-49,12,27,49,24,115),o(-33,37,18,26,14,96),o(21,52,15,25,9,80)),c}function $(v,t,s=t){const g=new Uint8Array(65536);for(let a=0;a<128**2;a++){const M=Math.hypot(a%128-63.5,Math.floor(a/128)-63.5)/64;g.set([255,255,255,255*Math.max(0,1-M)**3],4*a)}const l=new Z(g,128,128);l.magFilter=k,l.needsUpdate=!0;const c=new T(new W({color:v,map:l,blending:q,depthWrite:!1,transparent:!0,fog:!1}));return c.scale.set(t,s,1),c}export{$ as g,R as m};

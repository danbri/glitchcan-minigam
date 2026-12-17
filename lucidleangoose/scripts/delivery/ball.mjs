// A stitched high-visibility training ball. Paint in local coordinates
// so that the seams reveal the spin. One mesh, no maps or lighting pass.
import * as T from 'three'

export function trainingBall(stage,radius){
  const compression={value:new T.Vector4()}
  const ball=new T.Mesh(new T.SphereGeometry(radius,40,24),new T.ShaderMaterial({
    uniforms:{compression},
    vertexShader:`
      varying vec3 local,N,P;
      uniform vec4 compression;
      void main(){
        local=normal;
        vec3 axis=compression.xyz;
        float squeeze=1.-compression.w;
        float widen=inversesqrt(squeeze);
        vec3 n=mat3(modelMatrix)*normal;
        vec3 r=mat3(modelMatrix)*position;
        r=widen*r+(squeeze-widen)*dot(r,axis)*axis;
        N=n/widen+(1./squeeze-1./widen)*dot(n,axis)*axis;
        P=modelMatrix[3].xyz+r;
        gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
      }`,
    fragmentShader:`
      varying vec3 local,N,P;
      void main(){
        vec3 p=normalize(local);
        float u=abs(p.y+.29*(p.z*p.z-p.x*p.x));
        float fw=clamp(fwidth(u),.001,.1);
        float seam=1.-smoothstep(.016-fw,.016+fw,abs(u-.27));
        float trim=1.-smoothstep(.033-fw,.033+fw,abs(u-.162));
        vec3 dye=mix(vec3(.012,.026,.074),vec3(1.,.56,.018),smoothstep(.27-fw,.27+fw,u));
        dye=mix(dye,vec3(.065,.98,.79),trim);
        dye=mix(dye,vec3(1.,.96,.67),smoothstep(.88-fw,.88+fw,u));
        float circle=length(p.yz);
        dye=mix(dye,vec3(.98,.68,.16),1.-smoothstep(.124-fw,.124+fw,circle));
        dye*=1.-.76*seam;
        vec3 n=normalize(N),v=normalize(cameraPosition-P),k=normalize(vec3(.5,.86,.32));
        float rim=pow(1.-clamp(dot(v,n),0.,1.),3.);
        float reflectance=pow(max(0.,dot(reflect(-v,n),k)),52.);
        vec3 c=dye*(vec3(.41,.30,.38)+.24*n.y+vec3(1.2,1.,.7)*max(0.,dot(n,k)));
        c+=vec3(.4,.72,1.)*rim*.52+vec3(.46,.39,.27)*reflectance;
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  }))
  ball.onBeforeRender=()=>{
    const {axis,amount}=ball.userData
    compression.value.set(axis[2],axis[1],-axis[0],amount)
  }
  stage.add(ball)
  return ball
}

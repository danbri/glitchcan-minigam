// Offline plate pass for the three primitives in this study. The scene is
// compiled by Lucid Goose. Compare distances to its JS sampler with --check.
// This runs outside the app. No new runtime path or dependency for players.
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <fstream>
#include <stdexcept>
#include <vector>
using std::min;
using std::max;

struct V {
  float x=0,y=0,z=0;
  V operator+(V b)const{return {x+b.x,y+b.y,z+b.z};}
  V operator-(V b)const{return {x-b.x,y-b.y,z-b.z};}
  V operator*(V b)const{return {x*b.x,y*b.y,z*b.z};}
  V operator*(float t)const{return {x*t,y*t,z*t};}
  float dot(V b)const{return x*b.x+y*b.y+z*b.z;}
  float sq()const{return dot(*this);}
  V unit()const{return *this*(1.f/sqrtf(max(1e-15f,sq())));}
  V cross(V b)const{return {y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x};}
  V abs()const{return {fabsf(x),fabsf(y),fabsf(z)};}
  V positive()const{return {max(0.f,x),max(0.f,y),max(0.f,z)};}
};
float sat(float x){return min(1.f,max(0.f,x));}
float smooth(float x){x=sat(x);return x*x*(3-2*x);}
float sq(float x){return x*x;}
float eighth(float x){return sq(sq(sq(x)));}
float fract(float x){return x-floorf(x);}
template<class T> T mix(T a,T b,float f){return a+(b-a)*f;}
float noise(int x,int y) {
  unsigned u=unsigned(x)*1310711u+unsigned(y)*0x9e3779b9u;
  u=(u^(u>>16))*0x7feb352du;u=(u^(u>>15))*0x846ca68bu;
  return (u^(u>>16))*2.3283064e-10f;
}
float velvet(float x,float y){
  const int i=int(floorf(x)), j=int(floorf(y));
  float a=smooth(x-i),b=smooth(y-j);
  return mix(mix(noise(i,j),noise(i+1,j),a),mix(noise(i,j+1),noise(i+1,j+1),a),b);
}
struct Stroke {
  int kind, finish, slot;
  float round;
  V c, r, paint, x, y, z, inv;
  float slope=0, co=0;
  V local(V p) const {
    V v=p-c;
    return {x.dot(v),y.dot(v),z.dot(v)};
  }
  float sample(V p) const {
    V q=local(p);
    if (kind==0) {
      V a=q*inv;
      float k=sqrtf(a.sq());
      return k>0 ? k*(k-1)/sqrtf((a*inv).sq()) : -min(r.x,min(r.y,r.z));
    }
    if(kind==1) {
      float rho=sqrtf(q.x*q.x+q.z*q.z), h=q.y+r.y;
      if (co==0) return sqrtf(rho*rho+sq(r.x>=r.z?h:q.y-r.y))-max(r.x,r.z);
      float a=co*h-slope*rho;
      return a<=0 ? sqrtf(rho*rho+h*h)-r.x : a>=2*r.y*co ?
        sqrtf(rho*rho+sq(q.y-r.y))-r.z : co*rho+slope*h-r.x;
    }
    V d=q.abs()-r+V{round,round,round};
    return sqrtf(d.positive().sq())+min(0.f,max(d.x,max(d.y,d.z)))-round;
  }
  float extent(V axis)const {
    if (kind==1) return fabsf(axis.dot(y))*r.y+max(r.x,r.z);
    V s=V{x.dot(axis),y.dot(axis),z.dot(axis)}*r;
    if(kind==0)return sqrtf(s.sq());
    s=s.abs();return s.x+s.y+s.z;
  }
};
struct Group {
  float k;
  std::vector<Stroke> items;
  template<bool material=false>
  float sample(V p,V* albedo=nullptr, const Stroke** nearest=nullptr)const {
    float d=1e3f, r=k>0 ? .25f/k : 0;
    for (const Stroke& s:items){
      float b=s.sample(p);
      if(material){
        if(b<d)*nearest=&s;
        *albedo=mix(*albedo,s.paint,k>0?sat(.5f+2*r*(d-b)):float(b<d));
      }
      if(k>0)d=min(d,b)-sq(max(0.f,k-fabsf(d-b)))*r;
      else d=min(d,b);
    }
    return d;
  }
  V normal(V p,float e)const {
    const V a={e,-e,-e},b={-e,-e,e},c={-e,e,-e},d={e,e,e};
    return (a*sample(p+a)+b*sample(p+b)+c*sample(p+c)+d*sample(p+d)).unit();
  }
};
struct Pad {V p;bool loaded;};
Pad pads[4];
std::vector<Group> groups;
void readPose(const char* file){
  std::ifstream in(file,std::ios::binary);
  auto f=[&](){float v;if(!in.read((char*)&v,4))throw std::runtime_error("Incomplete pose");return v;};
  auto v=[&](){return V{f(),f(),f()};};
  for(auto& pad:pads){pad.p=v();pad.loaded=f()!=0;}
  int n=int(f());
  if(n!=13)throw std::runtime_error("Expected the twelve Crumb regions and a weight");
  for(int i=0;i<n;i++){
    int count=int(f());Group g;g.k=f();
    if(count<1||count>128)throw std::runtime_error("Invalid field region");
    for(int j=0;j<count;j++){
      Stroke s;
      s.kind=int(f());s.finish=int(f());s.round=f();s.slot=j;
      s.c=v();s.r=v();s.paint=v();s.x=v();s.y=v();s.z=v();
      s.inv={1/s.r.x,1/s.r.y,1/s.r.z};
      if (s.kind==1){
        s.slope=(s.r.x-s.r.z)/max(.000001f,2*s.r.y);
        s.co=sqrtf(max(0.f,1-sq(s.slope)));
      }
      g.items.push_back(s);
    }
    groups.push_back(g);
  }
}
struct Hit {float depth=-10;int id=-1;};
struct View {
  int w,h;
  float unit;
  V u,v,n,center;
  std::vector<Hit> hits;
  View(int w,int h,V target,V towardsEye,float span,float offset=0):
    w(w),h(h),unit(span/h),n(towardsEye.unit()),hits(w*h){
    u=V{0,1,0}.cross(n).unit(); v=n.cross(u);
    center=target-u*(offset*w*unit);
  }
  V pixel(float x,float y)const {
    return center+u*((x+.5f-w*.5f)*unit)+v*((h*.5f-y-.5f)*unit);
  }
  // Trace one hard-union region at a time, clipped by its projected bounds.
  void cast(){
    for(int index=0;index<(int)groups.size();index++){
      auto &g=groups[index];
      float left=1e4f,right=-left,low=left,high=-left,start=-left,end=left;
      for(const auto &s:g.items){
        V a=s.c-center;
        float dx=s.extent(u),dy=s.extent(v),dz=s.extent(n);
        left=min(left,u.dot(a)-dx); right=max(right,u.dot(a)+dx);
        low=min(low,v.dot(a)-dy); high=max(high,v.dot(a)+dy);
        start=max(start,n.dot(a)+dz);end=min(end,n.dot(a)-dz);
      }
      float slack=g.k+.002f;
      int x0=max(0,int(w*.5f+(left-slack)/unit)),x1=min(w,int(w*.5f+(right+slack)/unit)+1);
      int y0=max(0,int(h*.5f-(high+slack)/unit)),y1=min(h,int(h*.5f-(low-slack)/unit)+1);
      for(int y=y0;y<y1;y++)for(int x=x0;x<x1;x++){
        auto &hit=hits[y*w+x];
        const float stop=max(hit.depth,end-slack);
        V origin=pixel(x,y);
        float t=start+slack;
        for(int j=0;j<56 && t>stop;j++){
          float d=g.sample(origin+n*t);
          if(d<=unit*.17f){
            hit={t,index};break;
          }
          t-=d*.93f;
        }
      }
    }
  }
  float light(V p,float radius)const{
    V d=p-center;
    float a=.5f*w+u.dot(d)/unit,b=.5f*h-v.dot(d)/unit,c=n.dot(d);
    float blocked=0;
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
      int x=int(a+i*radius),y=int(b+j*radius);
      if(x<0||y<0||x>=w||y>=h)continue;
      blocked+=smooth((hits[y*w+x].depth-c-.012f)*35.f);
    }
    return 1-blocked/9;
  }
};

// A blue hour lighting study. The backdrop is a procedural cyclorama,
// independent of the authored field. All pad lights use solved reactions.
const V amber={1,.46f,.13f}, sea={.10f,.84f,.78f};
V sky(float x,float y){
  float halo=1/(1+sq((x-.58f)*1.6f)+sq((y-.48f)*2.7f));
  V fog=mix(V{.007f,.021f,.044f},V{.14f,.29f,.32f},halo);
  V col=fog+V{.14f,.074f,.028f}*eighth(halo);
  for(int layer=0;layer<2;layer++){
    float scale=layer?4.1f:8,tx=x*scale+32.7f*layer;
    int b=int(floorf(tx));float pos=fract(tx),rnd=noise(b,layer);
    float top=(layer?.66f:.95f)+rnd*(layer?.42f:.7f);
    float cover=smooth((top-y)*43)*smooth((min(pos,1-pos)-.035f)*13);
    float wx=(pos-.5f)*(layer?7:5),wy=y*19;
    float glow=noise(b*50+int(floorf(wx)),int(floorf(wy)));
    float dots=sq(sat(1-2.65f*(sq(fract(wx)-.5f)+sq(fract(wy)-.5f))))*eighth(glow);
    V wall=fog*(layer?.24f:.65f)+V{.014f,.021f,.027f}*(.26f+.7f*rnd);
    wall=wall+mix(amber,sea,noise(b,5)*.68f)*(dots*(layer?.50f:.22f));
    col=mix(col,wall,cover);
  }
  float beam=fract((x+.21f)*1.52f);
  col=col*(.28f+.72f*smooth((min(beam,1-beam)-.012f)*35));
  return col+fog*.098f;
}
float line(float x,float r,float blur){return sat(.5f+(r-fabsf(x))/blur);}
V ground(V p,V eye,float unit,const View& light) {
  float rad=sqrtf(sq(p.x)+sq(p.z-.1f));
  float blur=unit*min(6.f,1/max(.025f,eye.y));
  float a=atan2f(p.x,p.z-.1f);
  float brush=velvet(rad*474,a*3);
  float shade=light.light(p,2.2f);
  V c=V{.013f,.036f,.046f}*(.55f+.65f*brush);
  c=c+V{.15f,.155f,.135f}*(.06f+.22f*shade)*sq(sat(.5f+.49f*cosf(a*2+.8f)));
  float rim=line(rad-1.16f,.005f,blur)+.46f*line(rad-1.108f,.0025f,blur);
  float dial=line(fract(a*22.91831f+.5f)-.5f,.065f,blur*22);
  rim+=line(rad-1.132f,.012f,blur)*dial*.5f;
  c=c+amber*(rim*.9f)+V{.28f,.49f,.55f}*line(rad-.83f,.002f,blur)*.095f;
  c=c*(.48f+.52f*shade);
  for(int j=0;j<4;j++){
    auto pad=pads[j];
    if(pad.p.y>.2f)continue;
    float r=sqrtf(sq(p.x-pad.p.x)+sq(p.z-pad.p.z));
    bool on=pad.loaded;
    V lamp=on?sea:amber;
    c=c*(1-.92f*sat(1-sq(r/.18f))*sat(1.5f-pad.p.y*5));
    float band=line(r-.136f,.007f,blur);
    c=c+lamp*((on?1.25f:.61f)*band+.15f/(1+sq((r-.136f)*41)));
  }
  return c;
}

V surface(const View& camera,const View& light,V p,int group){
  const auto& g=groups[group];
  V n=g.normal(p,max(.00018f,camera.unit*.37f));
  const Stroke* s=nullptr;
  V col;g.sample<true>(p,&col,&s);
  V q=s->local(p), view=camera.n;
  float fres=sq(1-sat(n.dot(view))), metal=(group==12);
  float key=sat(n.dot(light.n)), catchlight=sat(n.dot((light.n+view).unit()));
  float shadow=light.light(p+n*.004f,1);
  float skyLight=sat(.48f+.52f*n.y);
  V fill={.42f,.72f,1.13f}, sun={1,.68f,.42f};
  float rim=sat(n.dot(V{.61f,.47f,-.65f}.unit()));
  float fibers=1,grain=1,gloss=.07f;
  if(s->finish==9){
    // Fine, anisotropic variations in the stroke frame follow the tissue.
    float arc=atan2f(q.x,q.z)*.17f;
    float wave=velvet(arc*42,q.y*10);
    float comb=arc+.018f*wave+.031f*q.y+.005f*velvet(arc*97,q.y*34);
    float t=velvet(comb*436,q.y*48);
    grain=velvet(comb*157,q.y*22);
    fibers=.51f+.28f*grain+.44f*t;
    col=col*fibers;
    gloss=.025f+.058f*t;
    fres=fres*(.63f+.74f*t);
  }else if(metal){
    float w=q.x+.45f*q.z;
    float scuff=velvet(w*90+q.y*21,q.y*800);
    float wire=velvet(w*40,(q.y-.24f*w)*390);
    float cut=smooth((wire-.865f)*9);
    col=mix(col*(.86f+.25f*scuff),V{.47f,.4f,.27f},cut*(col.x>.1f?.49f:.13f));
    gloss=.11f+.21f*scuff+.31f*cut;
  }else if(s->finish==0||s->finish==6)gloss=.06f;
  else {
    float fine=velvet(q.x*272+q.z*105,q.y*263);
    float crease=velvet(q.x*45+q.z*18,q.y*204+.72f*sinf(q.x*110));
    col=col*(.74f+.26f*fine+.31f*crease);
  }
  V diffuse=fill*(.28f+.75f*skyLight)+sun*((.3f+3.55f*shadow)*key)+V{.43f,.83f,1.05f}*(.48f*rim);
  V spec=sun*(gloss*shadow*sq(eighth(catchlight)));
  V edge=mix(V{.19f,.48f,.66f},V{1,.53f,.22f},sat(-n.x*2))*
       ((.09f+.51f*rim+.27f*key)*fres*grain);
  V out=col*diffuse+spec+edge+V{.16f,.32f,.46f}*(.21f*eighth(rim)*fibers);
  if(group==3 && (s->slot==6||s->slot==12))
    out=out+V{1,.90f,.72f}*(1.8f*sq(eighth(sq(sat(n.dot((view+V{-.16f,.32f,.08f}).unit()))))));
  float near=sat((.23f-p.y)*4.5f);
  if(near>0){
    out=out*(1-.42f*near);
    for(auto &pad:pads)if(pad.p.y<.20f){
      float d=sq(p.x-pad.p.x)+sq(p.z-pad.p.z);
      out=out+(pad.loaded?sea:amber)*(.083f*near*sat(.3f-n.y)/(1+28*d));
    }
  }
  return out;
}
unsigned char tone(float x,float grain){
  float y=sqrtf(max(0.f,x)/(1.f+max(0.f,x)));
  return (unsigned char)(sat(1.145f*y-.025f+grain)*255.f+.5f);
}
// Stable roots distributed on the compiled ellipsoids and swept spheres.
// Lift to the union surface, lay the fibres along the body and depth-test
// their tips. Roots move with the region even when the camera turns.
void coat(const View& cam,std::vector<V>& rgb){
  for(int gi=0;gi<12;gi++){
    const auto& group=groups[gi];
    for(const auto& s:group.items){
      if(s.finish!=9)continue;
      float a=s.r.x,b=s.r.y,c=s.r.z;
      int count=std::clamp(int(30000.f*(a*b+b*c+c*a)*4.19f),300,48000);
      for(int i=0;i<count;i++){
        float f=noise(i,153+s.slot*133),k=noise(i+125,gi*47+s.slot),angle=6.2831853f*k;
        float u=cosf(angle),w=sinf(angle),v=2*f-1;
        V root,n;
        if(!s.kind){
          float h=sqrtf(1-v*v);
          root=s.c+s.x*(u*h*a)+s.y*(v*b)+s.z*(w*h*c);
          n=(s.x*(u*h/a)+s.y*(v/b)+s.z*(w*h/c)).unit();
        }else{
          n=s.x*u+s.z*w;root=s.c+s.y*(v*b)+n*mix(a,c,f);
        }
        if(n.dot(cam.n)<-.18f)continue;
        float d=group.sample(root);
        if(d<-.035f)continue;
        V p=root-n*d;
        V t=p-cam.center;
        float x=cam.w*.5f+cam.u.dot(t)/cam.unit, y=cam.h*.5f-cam.v.dot(t)/cam.unit;
        if(x<1||x>=cam.w-1||y<1||y>=cam.h-1)continue;
        int id=int(y)*cam.w+int(x);
        float depth=t.dot(cam.n);
        if(cam.hits[id].id!=gi||fabsf(cam.hits[id].depth-depth)>.022f)continue;
        float j=noise(i+4321,55+gi),l=noise(i+789,112+s.slot);
        V comb={.15f*n.x+.5f*(j-.5f),-1,gi==0?-.7f:gi==1?-.53f:-.19f};
        comb=comb+n*(.34f-comb.dot(n))+V{.23f*(l-.5f),0,.46f*(k-.5f)};
        float fade=sat(1+d/.035f)*sat(1-fabsf(cam.hits[id].depth-depth)/.022f);
        V delta=comb.unit()*((.012f+.032f*j)*(gi==1?.64f:1.f));
        float dx=cam.u.dot(delta)/cam.unit,dy=-cam.v.dot(delta)/cam.unit,dz=cam.n.dot(delta);
        float steps=min(18.f,max(fabsf(dx),fabsf(dy)));
        float edge=sq(1-sat(n.dot(cam.n)));
        V pigment=rgb[id]*(.44f+1.25f*l)+V{.28f,.19f,.095f}*((.04f+.54f*edge)*eighth(j));
        for(int h=1;h<=int(steps);h++){
          float r=h/steps;
          int xx=int(x+dx*r),yy=int(y+dy*r+1.1f*r*r);
          if(xx<0||xx>=cam.w||yy<0||yy>=cam.h)break;
          int dst=yy*cam.w+xx;
          if(cam.hits[dst].depth>depth+dz*r+.007f)continue;
          rgb[dst]=mix(rgb[dst],pigment,(.62f-.47f*r)*fade);
        }
      }
    }
  }
}
// Orthographic view up through a glass contact plate. Leave the readings
// to the compositor. A fine metric grid stays fixed in the floor plane.
void glass(View& cam, std::vector<V>& rgb){
  for(int y=0;y<cam.h;y++)for(int x=0;x<cam.w;x++){
    int index=y*cam.w+x;
    V ray=cam.pixel(x,y);
    V p=ray-cam.n*(ray.y/cam.n.y);
    float u=p.x,v=p.z;
    float g=min(fabsf(fract(10*u+.5f)-.5f),fabsf(fract(10*v+.5f)-.5f));
    float m=max(fabsf(fract(5*u+.5f)-.5f),fabsf(fract(5*v+.5f)-.5f));
    float tick=.09f*line(g,.003f,12*cam.unit)+.19f*line(m,.011f,6*cam.unit);
    float streak=.5f+.5f*cosf(5.3f*u-2.1f*v+.2f);
    V tint=V{.021f,.098f,.134f}*(.10f+.13f*streak+tick);
    V c=rgb[index];
    if(cam.hits[index].id>=0) {
      float height=(ray+cam.n*cam.hits[index].depth).y;
      float far=sat((height-.1f)*1.6f);
      c=c*(1.26f-.93f*far);
    }
    rgb[index]=c+tint;
  }
}
void paint(View& cam){
  View light(296,296,{0,.65f,.12f},{-.9f,1.35f,.71f},2.9f);
  bool below=cam.n.y<0;
  if(below)light=View(296,296,{0,.65f,.12f},{-.83f,-.94f,1.11f},2.9f);
  light.cast();cam.cast();
  std::vector<V> rgb(cam.w*cam.h);
  for(int y=0;y<cam.h;y++){
    for(int x=0;x<cam.w;x++){
      V origin=cam.pixel(x,y);
      const Hit hit=cam.hits[y*cam.w+x];
      V c, p=origin+cam.n*hit.depth;
      if(below)c=hit.id>=0 ? surface(cam,light,p,hit.id) : V{.001f,.006f,.013f};
      else if(hit.id>=0 && p.y>=0)c=surface(cam,light,p,hit.id);
      else{
        V floor=origin-cam.n*(origin.y/cam.n.y);
        float r=sqrtf(sq(floor.x)+sq(floor.z-.1f));
        if(r<1.19f)c=ground(floor,cam.n,cam.unit,light);
        else{
          float u=origin.dot(cam.u),v=origin.y;
          c=sky(u,v);
          float water=smooth((.19f-v)*95);
          float streak=velvet(21*u,181*v);
          c=mix(c,V{.004f,.014f,.023f}+sky(u,v*.1f+.46f)*(.12f+.5f*sq(streak)),water);
          float z=floor.x*cam.u.x+(floor.z-.1f)*cam.u.z;
          float edge=(floor.x*cam.n.x+(floor.z-.1f)*cam.n.z)/sqrtf(1-sq(cam.n.y));
          if(fabsf(z)<1.19f && edge>0){
            float d=(edge-sqrtf(sq(1.19f)-sq(z)))*cam.n.y;
            if(d>=0 && d<.116f)c=V{.011f,.023f,.033f}*(.6f+.3f*cosf(5*z))+
                amber*(.54f*line(d-.032f,.003f,cam.unit))+
                V{.21f,.32f,.33f}*(.45f*line(d,.006f,cam.unit));
          }
        }
      }
      float vig=1-.31f*(sq(2.f*x/cam.w-1)+sq(2.f*y/cam.h-1));
      c=c*max(.37f,vig);
      rgb[y*cam.w+x]=c;
    }
  }
  coat(cam,rgb);
  if(below)glass(cam,rgb);
  std::vector<unsigned char> row(cam.w*4);
  for(int y=0;y<cam.h;y++){
    for(int x=0;x<cam.w;x++){
      V c=rgb[y*cam.w+x];
      float grain=(noise(x,y)-.5f)*.012f;
      row[4*x]=tone(c.x,grain);row[4*x+1]=tone(c.y,grain);row[4*x+2]=tone(c.z,grain);row[4*x+3]=255;
    }
    if(fwrite(row.data(),4,cam.w,stdout)!=size_t(cam.w))throw std::runtime_error("Output error");
  }
}
int main(int argc,char** argv){
  if(argc!=11 && argc!=4)return 2;
  readPose(argv[1]);
  if(argc==4 && !strcmp(argv[2],"--check")){
    std::ifstream in(argv[3]);V p;float d,maxError=0;int i,count=0;
    while(in>>i>>p.x>>p.y>>p.z>>d){
      maxError=max(maxError,fabsf(groups.at(i).sample(p)-d));count++;
    }
    printf("%d probes. Maximum absolute difference %g m\n",count,maxError);
    return count==366 && maxError<.00001f ? 0:1;
  }
  if(argc!=11)return 2;
  auto arg=[&](int i){return float(atof(argv[i]));};
  float yaw=arg(4)*.017453293f, tilt=arg(5)*.017453293f;
  V axis={sinf(yaw)*cosf(tilt),sinf(tilt),cosf(yaw)*cosf(tilt)};
  View cam(atoi(argv[2]),atoi(argv[3]),{arg(6),arg(7),arg(8)},axis,arg(9),arg(10));
  paint(cam);
}

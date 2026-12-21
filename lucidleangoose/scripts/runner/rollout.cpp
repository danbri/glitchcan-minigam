// Offline sagittal rollout for training only. Keep this in step with avbd-run.js.
// Build and evaluate with train.py. Here link 11 is the head, pads are 12..15.
// The browser uses a different packing and single precision. Recheck on WebGPU.


#include <cmath>
#include <algorithm>
#include <cstdlib>
using namespace std;
struct V{
 double x=0,y=0,w=0;
 V operator+(V a)const{return{x+a.x,y+a.y,w+a.w};}
 V operator-(V a)const{return{x-a.x,y-a.y,w-a.w};}
 V operator*(double s)const{return{x*s,y*s,w*s};}
 V xy() const{return{x,y};}
 V cw() const{return{y,-x};}
 V rot(double a)const{return (*this)*cos(a)+cw()*sin(a);}
 double dot(V a)const{return x*a.x+y*a.y;}
 double norm()const{return sqrt(dot(*this));}
};
constexpr double hz=120,dt=1/hz;
struct Link{int p; double m,r; V c,j; double k,b,peak,lo,hi;};
struct Body{
 Link l[12];V q[12],v[12],old[12],guess[12],dual[16],bias[16],rotc[12];
 double mass,friction,capScale,pace,disturbance;
 int at,t=0; const double *policy,*examples;
 int count; double future[2][6]={};
 double tension[12]={},reverse[12]={},stored[12]={},next[12]={};
 double prev[12]={};int age=0;
 int support=0,sweeps=24;
 double now[12]={},dg[12]={},g[12]={};
 void turn(int i){
   double s=sin(q[i].w),c=cos(q[i].w);
   rotc[i]=l[i].c*(-c)-l[i].c.cw()*s;

 }
 V near(int i){return q[i].xy()+rotc[i];}

 V gap(int i){int p=l[i].p;return near(i)-q[p].xy()-(l[i].j-l[p].c).rot(q[p].w);}
 V sole(int j){int i=j<14?5:6;return q[i].xy()+(V{j%2?.16:-.055,-.082}-l[i].c).rot(q[i].w);}
 V ground(int j){V f=dual[j]+(sole(j)-bias[j])*dual[j].w;f.y=min(0.,f.y);f.x=clamp(f.x,friction*f.y,-friction*f.y);return f;}
 V mean(V *a){V x;for(int i=0;i<12;i++)x=x+a[i]*l[i].m;return x;}
 void reset(double kg,double rise,double reach,double mic){
   mass=kg;friction=mic;capScale=pow(kg/80,.7);
   l[0]={0,.498,.177,{0,.23+.45*rise},{}};
   for(int s=0;s<2;s++){
    l[1+s]={0,.1,.132,{-.003,-.2},{},1700,76,340,-2.,.65};
    l[3+s]={1+s,.046,.124,{.003,-.19},{-.00554,-.45278},1150,52,300,-.045,2.5};
    l[5+s]={3+s,.014,.067,{.047,-.033},{.00554,-.42722},800,28,240,-.75,1.1};
    l[7+s]={0,.027,.088*reach,{-.006,-.135*reach},{-.009,.466+rise},100,5,58,-2.5,1.6};
    l[9+s]={7+s,.023,.112*reach,{.005,-.156*reach},{-.012,-.291*reach},62,3,42,-2.6,.02};
   }
   l[11]={0,.082,.092,{.012,.107},{0,.552+rise},130,6,42,-.73,.8};
   double init[]={.41255,.033649,-.662892,.859351,.612076,.39861,.201761,.79,-.42,-.45,-1.77,.17};
   for(int i=0;i<12;i++){
     int p=l[i].p;
     V a=l[i].c.rot(init[i]),b=(l[i].j-l[p].c).rot(init[p]);
     q[i]=(i?q[p].xy()+b:V{})+a;q[i].w=init[i];
     turn(i);
   }
   double dy=-min(sole(12).y,sole(13).y);
   for(int i=0;i<12;i++)q[i].y+=dy;
 }
 void muscle(int i){
   auto a=l[i];int p=a.p;double rel=q[i].w-q[p].w,vel=(rel-(old[i].w-old[p].w))*hz;
   double s=mass/80,cap=a.peak*capScale;
   double f=s*(a.k*(g[i]-rel)-a.b*vel);
   double k=s*(a.k+a.b*hz);
   double preload=min(.055*cap,max(0.,cap-abs(f)));
   tension[i]=clamp(preload+max(0.,f),0.,cap);
   reverse[i]=clamp(preload+max(0.,-f),0.,cap);
   if(i==5||i==6){
     // Implicit series spring and a contractile element with viscous loss.
     constexpr double kt=1450,kc=1785,d=90;
     double x=(kc*(g[i]-rel)+hz*d*(stored[i]-rel))/(kt+kc+hz*d);
     tension[i]=clamp(kt*s*x,0.,cap);
     next[i]=rel+tension[i]/(kt*s);
     reverse[i]=clamp(-f,0.,cap);
   }
   double e=clamp(rel,a.lo,a.hi)-rel;
   now[i]=tension[i]-reverse[i]+e*4000;
   dg[i]=k+(e?4000:0);
 }
 void solve(int i){
   double m=mass*l[i].m*hz*hz,r=l[i].r;
   V grad=(q[i]-guess[i])*m;grad.w*=r*r;
   V z;double d=m,f=m*r*r;
   auto add=[&](V p,V a,double k){
      V b=p.cw();
      grad=grad+a.xy();grad.w+=a.dot(b);
      d+=k;f+=k*b.dot(b);z=z+b*k;
   };
   auto joint=[&](int j,bool child){
     int p=l[j].p; V arm=(l[j].j-l[p].c).rot(q[p].w);
     V err=near(j)-q[p].xy()-arm-bias[j];double sign=child?1:-1;
     auto a=dual[j];add(child?rotc[j]:arm,(a+err*a.w)*sign,a.w);
     muscle(j);grad.w-=sign*now[j];f+=dg[j];
   };
   if(i)joint(i,true);
   if(!i)for(int j:{1,2,7,8,11})joint(j,false);
   else if(i<5||i==7||i==8)joint(i+2,false);
   else if(i==5||i==6)for(int j=i*2+2;j<i*2+4;j++){
       auto a=ground(j);if(a.y<0)add(sole(j)-q[i].xy(),a,a.w);
   }
   double w=(grad.w-grad.dot(z)/d)/(f-z.dot(z)/d);
   q[i]=q[i]-(grad.xy()-z*w)*(1/d); q[i].w-=w;turn(i);
 }
 double weight(int s){return -(dual[12+2*s].y+dual[13+2*s].y)/(mass*9.81);}
 // Conditional empirical diffusion over 2- and 4-frame targets. Each
 // example is a current observation followed by two future leg/arm triples.
 void plan(int side,double vx){
   double context[6]={q[3+side].w-q[1+side].w,-q[1+side].w,q[7+side].w-q[9+side].w,
     (v[3+side].w-v[1+side].w)*.06,-v[1+side].w*.08,
     clamp((pace-2.4)*2+.45*(pace-vx),0.,1.)};
   double scale[]={2.3,3.1,1.,1.9,2.1,1.7};
   double *x=future[side];
   for(int l=0;l<6;l++)x[l]=0;
   for(int k=0;k<3;k++){
     double average[6]={},sum=0;
     for(int i=0;i<count;i++){
       auto row=examples+i*12;
       double err=0;
       for(int l=0;l<6;l++){
         double d=(context[l]-row[l])*scale[l],gap=x[l]-row[l+6];
         err+=d*d+gap*gap*(k==0?0.:k==1?4.:16.);
       }
       double w=exp(-.5*min(60.,err));
       for(int l=0;l<6;l++)average[l]+=w*row[l+6];
       sum+=w;
     }
     // Zero initial noise. Sigma infinity -> .50 -> .25 -> 0.
     for(int l=0;l<6;l++)x[l]=k==1?.5*(x[l]+average[l]/sum):average[l]/sum;
   }
 }
 void ctrl();
 void tick(){
   ctrl();
   if(t==at){
     double dv=disturbance/(mass*l[0].m);
     v[0].x+=dv;
     v[0].w+=dv*(l[7].j-l[0].c).rot(q[0].w).y/(l[0].r*l[0].r);
   }
   if(!t)for(int i:{5,6})stored[i]=q[i].w-q[i-2].w;

   for(int i=1;i<16;i++){
     if(i<12)bias[i]=gap(i)*.75;
     else{V a=sole(i);bias[i]={a.x,min(0.,a.y)*.75};}
     dual[i]=dual[i]*.82;dual[i].w=max(85000.,dual[i].w);
   }
   for(int i=0;i<12;i++){
     old[i]=q[i];q[i]=guess[i]=q[i]+v[i]*dt-V{0,9.81*dt*dt};turn(i);
   }
   for(int k=0;k<sweeps;k++){
     for(int i:{0,3,4,9,10,1,2,5,6,7,8,11})solve(i);
     for(int j=1;j<16;j++){
       double c=dual[j].w;
       if(j<12){V a=gap(j)-bias[j];dual[j]=dual[j]+a*c;dual[j].w=min(440000.,c+1.2e6*a.norm());}
       else{dual[j]=ground(j);dual[j].w=min(300000.,c+1.2e6*max(0.,bias[j].y-sole(j).y));}
     }
   }
   for(int i=0;i<12;i++){v[i]=(q[i]-old[i])*hz;if(i)muscle(i);}
   for(int i:{5,6})stored[i]=next[i];
   t++;
 }
};
double sat(double x){return clamp(x,0.,1.);}
double mix(double x,double y,double a){return x+(y-x)*sat(a);}

constexpr double P[]={.7833705,.2605224,-.3250803,.4536165,.0851798,.0922615,.1841602,.325739,
 .2278003,-1.1033938,-.1253628,.2657954,.1792936,.1344227,.4796693,1.9115343,.4466836,
 .235274,.164108,.4525567,.0634265,.0933692,1378.64,164.2285,.2180163,.6100384,.0139781,-.5566732,4.5220923};
constexpr double L[]={0,0,0,0,0,0,0,.038169,.204297,.00915,-.070536,-.115047};
void Body::ctrl(){
 if(age>24&&weight(1-support)>.08){age=0;support=1-support;}
 double elapsed=age*dt;
 double vx=mean(v).x;double ramp=sat((2.53-vx)/.93);
 for(int s=0;s<2;s++){
  bool st=s==support;
  double a=st?elapsed:elapsed+P[7];
  double pa=(a-P[26])*(3.14159265/P[7]);
  g[7+s]=P[24]+P[25]*cos(pa);
  g[9+s]=-1.35+.18*cos(pa+.5);
  if(a<P[6]){
    g[3+s]=mix(P[0]+L[10]*ramp,P[1],(a-P[4])/.12);
    g[5+s]=mix(P[2]+L[9]*ramp,P[3],(a-P[5])/.14);
    g[1+s]=P[27]+P[28]*a;
  }else{
    double u=a-P[6];
    double thigh=mix(P[8],P[9],(u-.012)/.24)+mix(0,P[10]-P[9],(u-P[11])/P[12]);
    g[1+s]=thigh-.13-L[7]*sat((2.53-vx)/.93)-P[13]*(vx-2.65)*sat((u-.15)/.15);
    g[3+s]=mix(P[14],P[15],(u-.005)/.135)+mix(0,P[16]-P[15],(u-P[17])/P[18]);
    g[5+s]=mix(P[19],P[20]+ramp*L[11],(u-.06)/.21);
  }
 }
 g[11]=-.08-.55*(q[0].w-.13);
 if(elapsed<P[6]&&weight(support)>.03){
   int j=1+support;
   double tor=P[22]*(q[0].w-P[21]-L[8]*sat((2.53-vx)/.93))+P[23]*v[0].w;
   for(int k:{2-support,7,8,11})tor-=now[k]*80/mass;
   g[j]=q[j].w-q[0].w+(tor+l[j].b*(v[j].w-v[0].w))/l[j].k;
 }
 double run=sat((t-80.)/100.);
 double speed=run*clamp((pace-2.65)*3.,-1.,1.);
 double error=run*clamp((pace-vx)*2.,-1.,1.);
 for(int side=0;side<2;side++){
   if(t%4==0)plan(side,vx);
   const auto m=future[side];
   auto W=policy;
   double a=elapsed+(side==support?0:P[7]);
   double c=sat((a-.08)/.15),launch=1.-run;
   double mid=c*sat((.39-a)/.2),end=sat((a-.19)/.2);
   double sweep=sat((a-.24)/.22);
   double aheadKnee=.65*m[0]+.35*m[3],aheadHip=.65*m[1]+.35*m[4];
   double elbow=.65*m[2]+.35*m[5];
   double stretch=sat((a-.17)/.09);
   g[5+side]+=(W[0]+W[6]*launch)*(1-c)+(W[1]+W[7]*speed+W[8]*error)*mid+W[2]*end;
   g[3+side]+=(W[3]+W[9]*launch)*(1-c)+W[4]*mid+
       run*stretch*(W[10]*(aheadKnee-g[3+side])+W[11]*end);
   g[1+side]+=(W[5]+W[12]*speed+W[13]*error)*sweep+
       run*stretch*W[14]*(-aheadHip-q[0].w-g[1+side]);
   if(side==support&&a<.1841602&&weight(side)>.03)
     g[1+side]+=W[15]*speed+W[16]*error;
   g[7+side]+=run*(W[17]+W[18]*aheadHip+W[19]*speed*aheadHip);
   g[9+side]+=run*(W[20]*(-elbow-g[9+side])+W[21]);
 }
 for(int j=1;j<12;j++){
   if(j==5||j==6)g[j]=clamp(g[j],-.6,.65);
   if(t)g[j]=mix(prev[j],g[j],j==support+1?.72:(j==5||j==6)?.32:.45);
   prev[j]=g[j];
 }
 age++;
}

extern "C" void rollout(const double *policy,const double *examples,int count,int n,double kg,double rise,double reach,double friction,double pace,double disturbance,int at,int cue,double *out){
 Body b{};
 b.policy=policy;b.examples=examples;b.count=count;b.pace=pace;b.at=at;b.disturbance=disturbance;
 b.reset(kg,rise,reach,friction);
 for(int t=0;t<n;t++){
   // Optional request reversal for the second stage of training.
   if(cue>0&&t>=cue)b.pace+=clamp((5.3-pace)-b.pace,-.0025,.0025);
   V pads[4];bool loaded[4];
   for(int j=0;j<4;j++){
     loaded[j]=b.dual[j+12].y<-20;pads[j]=b.sole(j+12);
   }
   b.tick();
   double slip=0;
   for(int j=0;j<4;j++)if(loaded[j]&&b.dual[j+12].y<-20)slip=max(slip,abs(b.sole(j+12).x-pads[j].x));
   V vel=b.mean(b.v);
   double *o=out+t*24;
   for(int s=0;s<2;s++){
     o[s]=b.q[3+s].w-b.q[1+s].w;
     o[2+s]=-b.q[1+s].w;
     o[4+s]=b.q[7+s].w-b.q[9+s].w;
     o[6+s]=b.weight(s);
   }
   o[8]=vel.x;o[9]=vel.y;o[10]=b.q[0].w;o[11]=b.q[11].w;o[12]=slip*1000;
   for(int j=1;j<=6;j++){
     double work=(b.tension[j]-b.reverse[j])*(b.v[j].w-b.v[b.l[j].p].w)*dt/kg;
     o[13+(j-1)/2]+=max(0.,work);
     o[16+(j-1)/2]+=min(0.,work);
   }
   o[19]=b.v[0].w;o[20]=b.v[11].w;o[21]=b.near(0).y;o[22]=b.age;o[23]=b.support;
   if(!isfinite(vel.x)||b.q[0].y<.76||abs(b.q[0].w)>.91||b.age>72)return;
 }
}

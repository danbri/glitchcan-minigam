var Sr=0,Ar=1,Er=2,Tr=3,Rr=4,Cr=5,Pr=6,Ir=7;var Lr=300;var hr=1e3,ci=1001,fr=1002;var Ho=1006;var qo=1008;var Wo=1009;var Xo=1015;var jo=1023;var ui=2300,ji=2301,Wi=2302,dr=2400,pr=2401,mr=2402;var Dr="",at="srgb",gr="srgb-linear",yr="linear",Xi="srgb";var xr=35044;var Un=2e3,cn=2001;var Fn=class{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[e]===void 0&&(n[e]=[]),n[e].indexOf(t)===-1&&n[e].push(t)}hasEventListener(e,t){let n=this._listeners;return n===void 0?!1:n[e]!==void 0&&n[e].indexOf(t)!==-1}removeEventListener(e,t){let n=this._listeners;if(n===void 0)return;let s=n[e];if(s!==void 0){let r=s.indexOf(t);r!==-1&&s.splice(r,1)}}dispatchEvent(e){let t=this._listeners;if(t===void 0)return;let n=t[e.type];if(n!==void 0){e.target=this;let s=n.slice(0);for(let r=0,o=s.length;r<o;r++)s[r].call(this,e);e.target=null}}},qe=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"];var qs=Math.PI/180,vr=180/Math.PI;function cs(){let i=Math.random()*4294967295|0,e=Math.random()*4294967295|0,t=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(qe[i&255]+qe[i>>8&255]+qe[i>>16&255]+qe[i>>24&255]+"-"+qe[e&255]+qe[e>>8&255]+"-"+qe[e>>16&15|64]+qe[e>>24&255]+"-"+qe[t&63|128]+qe[t>>8&255]+"-"+qe[t>>16&255]+qe[t>>24&255]+qe[n&255]+qe[n>>8&255]+qe[n>>16&255]+qe[n>>24&255]).toLowerCase()}function pe(i,e,t){return Math.max(e,Math.min(t,i))}function Zl(i,e){return(i%e+e)%e}function Ws(i,e,t){return(1-t)*i+t*e}function si(i,e){switch(e.constructor){case Float32Array:return i;case Uint32Array:return i/4294967295;case Uint16Array:return i/65535;case Uint8Array:return i/255;case Int32Array:return Math.max(i/2147483647,-1);case Int16Array:return Math.max(i/32767,-1);case Int8Array:return Math.max(i/127,-1);default:throw new Error("Invalid component type.")}}function Je(i,e){switch(e.constructor){case Float32Array:return i;case Uint32Array:return Math.round(i*4294967295);case Uint16Array:return Math.round(i*65535);case Uint8Array:return Math.round(i*255);case Int32Array:return Math.round(i*2147483647);case Int16Array:return Math.round(i*32767);case Int8Array:return Math.round(i*127);default:throw new Error("Invalid component type.")}}var Ue=class i{constructor(e=0,t=0){i.prototype.isVector2=!0,this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw new Error("index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw new Error("index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){let t=this.x,n=this.y,s=e.elements;return this.x=s[0]*t+s[3]*n+s[6],this.y=s[1]*t+s[4]*n+s[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=pe(this.x,e.x,t.x),this.y=pe(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=pe(this.x,e,t),this.y=pe(this.y,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(pe(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(pe(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y;return t*t+n*n}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){let n=Math.cos(t),s=Math.sin(t),r=this.x-e.x,o=this.y-e.y;return this.x=r*n-o*s+e.x,this.y=r*s+o*n+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},Me=class{constructor(e=0,t=0,n=0,s=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=n,this._w=s}static slerpFlat(e,t,n,s,r,o,c){let l=n[s+0],a=n[s+1],u=n[s+2],h=n[s+3],f=r[o+0],d=r[o+1],p=r[o+2],y=r[o+3];if(c===0){e[t+0]=l,e[t+1]=a,e[t+2]=u,e[t+3]=h;return}if(c===1){e[t+0]=f,e[t+1]=d,e[t+2]=p,e[t+3]=y;return}if(h!==y||l!==f||a!==d||u!==p){let _=1-c,w=l*f+a*d+u*p+h*y,R=w>=0?1:-1,L=1-w*w;if(L>Number.EPSILON){let M=Math.sqrt(L),b=Math.atan2(M,w*R);_=Math.sin(_*b)/M,c=Math.sin(c*b)/M}let A=c*R;if(l=l*_+f*A,a=a*_+d*A,u=u*_+p*A,h=h*_+y*A,_===1-c){let M=1/Math.sqrt(l*l+a*a+u*u+h*h);l*=M,a*=M,u*=M,h*=M}}e[t]=l,e[t+1]=a,e[t+2]=u,e[t+3]=h}static multiplyQuaternionsFlat(e,t,n,s,r,o){let c=n[s],l=n[s+1],a=n[s+2],u=n[s+3],h=r[o],f=r[o+1],d=r[o+2],p=r[o+3];return e[t]=c*p+u*h+l*d-a*f,e[t+1]=l*p+u*f+a*h-c*d,e[t+2]=a*p+u*d+c*f-l*h,e[t+3]=u*p-c*h-l*f-a*d,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,n,s){return this._x=e,this._y=t,this._z=n,this._w=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){let n=e._x,s=e._y,r=e._z,o=e._order,c=Math.cos,l=Math.sin,a=c(n/2),u=c(s/2),h=c(r/2),f=l(n/2),d=l(s/2),p=l(r/2);switch(o){case"XYZ":this._x=f*u*h+a*d*p,this._y=a*d*h-f*u*p,this._z=a*u*p+f*d*h,this._w=a*u*h-f*d*p;break;case"YXZ":this._x=f*u*h+a*d*p,this._y=a*d*h-f*u*p,this._z=a*u*p-f*d*h,this._w=a*u*h+f*d*p;break;case"ZXY":this._x=f*u*h-a*d*p,this._y=a*d*h+f*u*p,this._z=a*u*p+f*d*h,this._w=a*u*h-f*d*p;break;case"ZYX":this._x=f*u*h-a*d*p,this._y=a*d*h+f*u*p,this._z=a*u*p-f*d*h,this._w=a*u*h+f*d*p;break;case"YZX":this._x=f*u*h+a*d*p,this._y=a*d*h+f*u*p,this._z=a*u*p-f*d*h,this._w=a*u*h-f*d*p;break;case"XZY":this._x=f*u*h-a*d*p,this._y=a*d*h-f*u*p,this._z=a*u*p+f*d*h,this._w=a*u*h+f*d*p;break;default:console.warn("THREE.Quaternion: .setFromEuler() encountered an unknown order: "+o)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){let n=t/2,s=Math.sin(n);return this._x=e.x*s,this._y=e.y*s,this._z=e.z*s,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(e){let t=e.elements,n=t[0],s=t[4],r=t[8],o=t[1],c=t[5],l=t[9],a=t[2],u=t[6],h=t[10],f=n+c+h;if(f>0){let d=.5/Math.sqrt(f+1);this._w=.25/d,this._x=(u-l)*d,this._y=(r-a)*d,this._z=(o-s)*d}else if(n>c&&n>h){let d=2*Math.sqrt(1+n-c-h);this._w=(u-l)/d,this._x=.25*d,this._y=(s+o)/d,this._z=(r+a)/d}else if(c>h){let d=2*Math.sqrt(1+c-n-h);this._w=(r-a)/d,this._x=(s+o)/d,this._y=.25*d,this._z=(l+u)/d}else{let d=2*Math.sqrt(1+h-n-c);this._w=(o-s)/d,this._x=(r+a)/d,this._y=(l+u)/d,this._z=.25*d}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let n=e.dot(t)+1;return n<1e-8?(n=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=n):(this._x=0,this._y=-e.z,this._z=e.y,this._w=n)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=n),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(pe(this.dot(e),-1,1)))}rotateTowards(e,t){let n=this.angleTo(e);if(n===0)return this;let s=Math.min(1,t/n);return this.slerp(e,s),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x=this._x*e,this._y=this._y*e,this._z=this._z*e,this._w=this._w*e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){let n=e._x,s=e._y,r=e._z,o=e._w,c=t._x,l=t._y,a=t._z,u=t._w;return this._x=n*u+o*c+s*a-r*l,this._y=s*u+o*l+r*c-n*a,this._z=r*u+o*a+n*l-s*c,this._w=o*u-n*c-s*l-r*a,this._onChangeCallback(),this}slerp(e,t){if(t===0)return this;if(t===1)return this.copy(e);let n=this._x,s=this._y,r=this._z,o=this._w,c=o*e._w+n*e._x+s*e._y+r*e._z;if(c<0?(this._w=-e._w,this._x=-e._x,this._y=-e._y,this._z=-e._z,c=-c):this.copy(e),c>=1)return this._w=o,this._x=n,this._y=s,this._z=r,this;let l=1-c*c;if(l<=Number.EPSILON){let d=1-t;return this._w=d*o+t*this._w,this._x=d*n+t*this._x,this._y=d*s+t*this._y,this._z=d*r+t*this._z,this.normalize(),this}let a=Math.sqrt(l),u=Math.atan2(a,c),h=Math.sin((1-t)*u)/a,f=Math.sin(t*u)/a;return this._w=o*h+this._w*f,this._x=n*h+this._x*f,this._y=s*h+this._y*f,this._z=r*h+this._z*f,this._onChangeCallback(),this}slerpQuaternions(e,t,n){return this.copy(e).slerp(t,n)}random(){let e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),n=Math.random(),s=Math.sqrt(1-n),r=Math.sqrt(n);return this.set(s*Math.sin(e),s*Math.cos(e),r*Math.sin(t),r*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},O=class i{constructor(e=0,t=0,n=0){i.prototype.isVector3=!0,this.x=e,this.y=t,this.z=n}set(e,t,n){return n===void 0&&(n=this.z),this.x=e,this.y=t,this.z=n,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw new Error("index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(To.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(To.setFromAxisAngle(e,t))}applyMatrix3(e){let t=this.x,n=this.y,s=this.z,r=e.elements;return this.x=r[0]*t+r[3]*n+r[6]*s,this.y=r[1]*t+r[4]*n+r[7]*s,this.z=r[2]*t+r[5]*n+r[8]*s,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){let t=this.x,n=this.y,s=this.z,r=e.elements,o=1/(r[3]*t+r[7]*n+r[11]*s+r[15]);return this.x=(r[0]*t+r[4]*n+r[8]*s+r[12])*o,this.y=(r[1]*t+r[5]*n+r[9]*s+r[13])*o,this.z=(r[2]*t+r[6]*n+r[10]*s+r[14])*o,this}applyQuaternion(e){let t=this.x,n=this.y,s=this.z,r=e.x,o=e.y,c=e.z,l=e.w,a=2*(o*s-c*n),u=2*(c*t-r*s),h=2*(r*n-o*t);return this.x=t+l*a+o*h-c*u,this.y=n+l*u+c*a-r*h,this.z=s+l*h+r*u-o*a,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){let t=this.x,n=this.y,s=this.z,r=e.elements;return this.x=r[0]*t+r[4]*n+r[8]*s,this.y=r[1]*t+r[5]*n+r[9]*s,this.z=r[2]*t+r[6]*n+r[10]*s,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=pe(this.x,e.x,t.x),this.y=pe(this.y,e.y,t.y),this.z=pe(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=pe(this.x,e,t),this.y=pe(this.y,e,t),this.z=pe(this.z,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(pe(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){let n=e.x,s=e.y,r=e.z,o=t.x,c=t.y,l=t.z;return this.x=s*l-r*c,this.y=r*o-n*l,this.z=n*c-s*o,this}projectOnVector(e){let t=e.lengthSq();if(t===0)return this.set(0,0,0);let n=e.dot(this)/t;return this.copy(e).multiplyScalar(n)}projectOnPlane(e){return Xs.copy(this).projectOnVector(e),this.sub(Xs)}reflect(e){return this.sub(Xs.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(pe(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y,s=this.z-e.z;return t*t+n*n+s*s}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,n){let s=Math.sin(t)*e;return this.x=s*Math.sin(n),this.y=Math.cos(t)*e,this.z=s*Math.cos(n),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,n){return this.x=e*Math.sin(t),this.y=n,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){let t=this.setFromMatrixColumn(e,0).length(),n=this.setFromMatrixColumn(e,1).length(),s=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=n,this.z=s,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let e=Math.random()*Math.PI*2,t=Math.random()*2-1,n=Math.sqrt(1-t*t);return this.x=n*Math.cos(e),this.y=t,this.z=n*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},Xs=new O,To=new Me,ue=class i{constructor(e,t,n,s,r,o,c,l,a){i.prototype.isMatrix3=!0,this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,n,s,r,o,c,l,a)}set(e,t,n,s,r,o,c,l,a){let u=this.elements;return u[0]=e,u[1]=s,u[2]=c,u[3]=t,u[4]=r,u[5]=l,u[6]=n,u[7]=o,u[8]=a,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],this}extractBasis(e,t,n){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(e){let t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,s=t.elements,r=this.elements,o=n[0],c=n[3],l=n[6],a=n[1],u=n[4],h=n[7],f=n[2],d=n[5],p=n[8],y=s[0],_=s[3],w=s[6],R=s[1],L=s[4],A=s[7],M=s[2],b=s[5],T=s[8];return r[0]=o*y+c*R+l*M,r[3]=o*_+c*L+l*b,r[6]=o*w+c*A+l*T,r[1]=a*y+u*R+h*M,r[4]=a*_+u*L+h*b,r[7]=a*w+u*A+h*T,r[2]=f*y+d*R+p*M,r[5]=f*_+d*L+p*b,r[8]=f*w+d*A+p*T,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[1],s=e[2],r=e[3],o=e[4],c=e[5],l=e[6],a=e[7],u=e[8];return t*o*u-t*c*a-n*r*u+n*c*l+s*r*a-s*o*l}invert(){let e=this.elements,t=e[0],n=e[1],s=e[2],r=e[3],o=e[4],c=e[5],l=e[6],a=e[7],u=e[8],h=u*o-c*a,f=c*l-u*r,d=a*r-o*l,p=t*h+n*f+s*d;if(p===0)return this.set(0,0,0,0,0,0,0,0,0);let y=1/p;return e[0]=h*y,e[1]=(s*a-u*n)*y,e[2]=(c*n-s*o)*y,e[3]=f*y,e[4]=(u*t-s*l)*y,e[5]=(s*r-c*t)*y,e[6]=d*y,e[7]=(n*l-a*t)*y,e[8]=(o*t-n*r)*y,this}transpose(){let e,t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){let t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,n,s,r,o,c){let l=Math.cos(r),a=Math.sin(r);return this.set(n*l,n*a,-n*(l*o+a*c)+o+e,-s*a,s*l,-s*(-a*o+l*c)+c+t,0,0,1),this}scale(e,t){return this.premultiply(js.makeScale(e,t)),this}rotate(e){return this.premultiply(js.makeRotation(-e)),this}translate(e,t){return this.premultiply(js.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,n,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){let t=this.elements,n=e.elements;for(let s=0;s<9;s++)if(t[s]!==n[s])return!1;return!0}fromArray(e,t=0){for(let n=0;n<9;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e}clone(){return new this.constructor().fromArray(this.elements)}},js=new ue;function $o(i){for(let e=i.length-1;e>=0;--e)if(i[e]>=65535)return!0;return!1}function _r(i){return document.createElementNS("http://www.w3.org/1999/xhtml",i)}var Ro={};function br(i){i in Ro||(Ro[i]=!0,console.warn(i))}var Co=new ue().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),Po=new ue().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function Ql(){let i={enabled:!0,workingColorSpace:gr,spaces:{},convert:function(s,r,o){return this.enabled===!1||r===o||!r||!o||(this.spaces[r].transfer===Xi&&(s.r=Ct(s.r),s.g=Ct(s.g),s.b=Ct(s.b)),this.spaces[r].primaries!==this.spaces[o].primaries&&(s.applyMatrix3(this.spaces[r].toXYZ),s.applyMatrix3(this.spaces[o].fromXYZ)),this.spaces[o].transfer===Xi&&(s.r=On(s.r),s.g=On(s.g),s.b=On(s.b))),s},workingToColorSpace:function(s,r){return this.convert(s,this.workingColorSpace,r)},colorSpaceToWorking:function(s,r){return this.convert(s,r,this.workingColorSpace)},getPrimaries:function(s){return this.spaces[s].primaries},getTransfer:function(s){return s===Dr?yr:this.spaces[s].transfer},getToneMappingMode:function(s){return this.spaces[s].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(s,r=this.workingColorSpace){return s.fromArray(this.spaces[r].luminanceCoefficients)},define:function(s){Object.assign(this.spaces,s)},_getMatrix:function(s,r,o){return s.copy(this.spaces[r].toXYZ).multiply(this.spaces[o].fromXYZ)},_getDrawingBufferColorSpace:function(s){return this.spaces[s].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(s=this.workingColorSpace){return this.spaces[s].workingColorSpaceConfig.unpackColorSpace},fromWorkingColorSpace:function(s,r){return br("THREE.ColorManagement: .fromWorkingColorSpace() has been renamed to .workingToColorSpace()."),i.workingToColorSpace(s,r)},toWorkingColorSpace:function(s,r){return br("THREE.ColorManagement: .toWorkingColorSpace() has been renamed to .colorSpaceToWorking()."),i.colorSpaceToWorking(s,r)}},e=[.64,.33,.3,.6,.15,.06],t=[.2126,.7152,.0722],n=[.3127,.329];return i.define({[gr]:{primaries:e,whitePoint:n,transfer:yr,toXYZ:Co,fromXYZ:Po,luminanceCoefficients:t,workingColorSpaceConfig:{unpackColorSpace:at},outputColorSpaceConfig:{drawingBufferColorSpace:at}},[at]:{primaries:e,whitePoint:n,transfer:Xi,toXYZ:Co,fromXYZ:Po,luminanceCoefficients:t,outputColorSpaceConfig:{drawingBufferColorSpace:at}}}),i}var ot=Ql();function Ct(i){return i<.04045?i*.0773993808:Math.pow(i*.9478672986+.0521327014,2.4)}function On(i){return i<.0031308?i*12.92:1.055*Math.pow(i,.41666)-.055}var An,$i=class{static getDataURL(e,t="image/png"){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>"u")return e.src;let n;if(e instanceof HTMLCanvasElement)n=e;else{An===void 0&&(An=_r("canvas")),An.width=e.width,An.height=e.height;let s=An.getContext("2d");e instanceof ImageData?s.putImageData(e,0,0):s.drawImage(e,0,0,e.width,e.height),n=An}return n.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<"u"&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&e instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&e instanceof ImageBitmap){let t=_r("canvas");t.width=e.width,t.height=e.height;let n=t.getContext("2d");n.drawImage(e,0,0,e.width,e.height);let s=n.getImageData(0,0,e.width,e.height),r=s.data;for(let o=0;o<r.length;o++)r[o]=Ct(r[o]/255)*255;return n.putImageData(s,0,0),t}else if(e.data){let t=e.data.slice(0);for(let n=0;n<t.length;n++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[n]=Math.floor(Ct(t[n]/255)*255):t[n]=Ct(t[n]);return{data:t,width:e.width,height:e.height}}else return console.warn("THREE.ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),e}},ec=0,Yi=class{constructor(e=null){this.isSource=!0,Object.defineProperty(this,"id",{value:ec++}),this.uuid=cs(),this.data=e,this.dataReady=!0,this.version=0}getSize(e){let t=this.data;return typeof HTMLVideoElement<"u"&&t instanceof HTMLVideoElement?e.set(t.videoWidth,t.videoHeight,0):t instanceof VideoFrame?e.set(t.displayHeight,t.displayWidth,0):t!==null?e.set(t.width,t.height,t.depth||0):e.set(0,0,0),e}set needsUpdate(e){e===!0&&this.version++}toJSON(e){let t=e===void 0||typeof e=="string";if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];let n={uuid:this.uuid,url:""},s=this.data;if(s!==null){let r;if(Array.isArray(s)){r=[];for(let o=0,c=s.length;o<c;o++)s[o].isDataTexture?r.push($s(s[o].image)):r.push($s(s[o]))}else r=$s(s);n.url=r}return t||(e.images[this.uuid]=n),n}};function $s(i){return typeof HTMLImageElement<"u"&&i instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&i instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&i instanceof ImageBitmap?$i.getDataURL(i):i.data?{data:Array.from(i.data),width:i.width,height:i.height,type:i.data.constructor.name}:(console.warn("THREE.Texture: Unable to serialize Texture."),{})}var tc=0,Ys=new O,kn=class i extends Fn{constructor(e=i.DEFAULT_IMAGE,t=i.DEFAULT_MAPPING,n=ci,s=ci,r=Ho,o=qo,c=jo,l=Wo,a=i.DEFAULT_ANISOTROPY,u=Dr){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:tc++}),this.uuid=cs(),this.name="",this.source=new Yi(e),this.mipmaps=[],this.mapping=t,this.channel=0,this.wrapS=n,this.wrapT=s,this.magFilter=r,this.minFilter=o,this.anisotropy=a,this.format=c,this.internalFormat=null,this.type=l,this.offset=new Ue(0,0),this.repeat=new Ue(1,1),this.center=new Ue(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new ue,this.generateMipmaps=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=u,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(e&&e.depth&&e.depth>1),this.pmremVersion=0}get width(){return this.source.getSize(Ys).x}get height(){return this.source.getSize(Ys).y}get depth(){return this.source.getSize(Ys).z}get image(){return this.source.data}set image(e=null){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.isArrayTexture=e.isArrayTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}setValues(e){for(let t in e){let n=e[t];if(n===void 0){console.warn(`THREE.Texture.setValues(): parameter '${t}' has value of undefined.`);continue}let s=this[t];if(s===void 0){console.warn(`THREE.Texture.setValues(): property '${t}' does not exist.`);continue}s&&n&&s.isVector2&&n.isVector2||s&&n&&s.isVector3&&n.isVector3||s&&n&&s.isMatrix3&&n.isMatrix3?s.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e=="string";if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];let n={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),t||(e.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(e){if(this.mapping!==Lr)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case hr:e.x=e.x-Math.floor(e.x);break;case ci:e.x=e.x<0?0:1;break;case fr:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x=e.x-Math.floor(e.x);break}if(e.y<0||e.y>1)switch(this.wrapT){case hr:e.y=e.y-Math.floor(e.y);break;case ci:e.y=e.y<0?0:1;break;case fr:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y=e.y-Math.floor(e.y);break}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}};kn.DEFAULT_IMAGE=null;kn.DEFAULT_MAPPING=Lr;kn.DEFAULT_ANISOTROPY=1;var zn=class i{constructor(e=0,t=0,n=0,s=1){i.prototype.isVector4=!0,this.x=e,this.y=t,this.z=n,this.w=s}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,n,s){return this.x=e,this.y=t,this.z=n,this.w=s,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw new Error("index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w!==void 0?e.w:1,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){let t=this.x,n=this.y,s=this.z,r=this.w,o=e.elements;return this.x=o[0]*t+o[4]*n+o[8]*s+o[12]*r,this.y=o[1]*t+o[5]*n+o[9]*s+o[13]*r,this.z=o[2]*t+o[6]*n+o[10]*s+o[14]*r,this.w=o[3]*t+o[7]*n+o[11]*s+o[15]*r,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){this.w=2*Math.acos(e.w);let t=Math.sqrt(1-e.w*e.w);return t<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/t,this.y=e.y/t,this.z=e.z/t),this}setAxisAngleFromRotationMatrix(e){let t,n,s,r,l=e.elements,a=l[0],u=l[4],h=l[8],f=l[1],d=l[5],p=l[9],y=l[2],_=l[6],w=l[10];if(Math.abs(u-f)<.01&&Math.abs(h-y)<.01&&Math.abs(p-_)<.01){if(Math.abs(u+f)<.1&&Math.abs(h+y)<.1&&Math.abs(p+_)<.1&&Math.abs(a+d+w-3)<.1)return this.set(1,0,0,0),this;t=Math.PI;let L=(a+1)/2,A=(d+1)/2,M=(w+1)/2,b=(u+f)/4,T=(h+y)/4,S=(p+_)/4;return L>A&&L>M?L<.01?(n=0,s=.707106781,r=.707106781):(n=Math.sqrt(L),s=b/n,r=T/n):A>M?A<.01?(n=.707106781,s=0,r=.707106781):(s=Math.sqrt(A),n=b/s,r=S/s):M<.01?(n=.707106781,s=.707106781,r=0):(r=Math.sqrt(M),n=T/r,s=S/r),this.set(n,s,r,t),this}let R=Math.sqrt((_-p)*(_-p)+(h-y)*(h-y)+(f-u)*(f-u));return Math.abs(R)<.001&&(R=1),this.x=(_-p)/R,this.y=(h-y)/R,this.z=(f-u)/R,this.w=Math.acos((a+d+w-1)/2),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=pe(this.x,e.x,t.x),this.y=pe(this.y,e.y,t.y),this.z=pe(this.z,e.z,t.z),this.w=pe(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=pe(this.x,e,t),this.y=pe(this.y,e,t),this.z=pe(this.z,e,t),this.w=pe(this.w,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(pe(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this.w=e.w+(t.w-e.w)*n,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}};var lt=class{constructor(e=new O(1/0,1/0,1/0),t=new O(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t+=3)this.expandByPoint(ft.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,n=e.count;t<n;t++)this.expandByPoint(ft.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){let n=ft.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(n),this.max.copy(e).add(n),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);let n=e.geometry;if(n!==void 0){let r=n.getAttribute("position");if(t===!0&&r!==void 0&&e.isInstancedMesh!==!0)for(let o=0,c=r.count;o<c;o++)e.isMesh===!0?e.getVertexPosition(o,ft):ft.fromBufferAttribute(r,o),ft.applyMatrix4(e.matrixWorld),this.expandByPoint(ft);else e.boundingBox!==void 0?(e.boundingBox===null&&e.computeBoundingBox(),Ui.copy(e.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),Ui.copy(n.boundingBox)),Ui.applyMatrix4(e.matrixWorld),this.union(Ui)}let s=e.children;for(let r=0,o=s.length;r<o;r++)this.expandByObject(s[r],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return this.clampPoint(e.center,ft),ft.distanceToSquared(e.center)<=e.radius*e.radius}intersectsPlane(e){let t,n;return e.normal.x>0?(t=e.normal.x*this.min.x,n=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,n=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,n+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,n+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,n+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,n+=e.normal.z*this.min.z),t<=-e.constant&&n>=-e.constant}intersectsTriangle(e){if(this.isEmpty())return!1;this.getCenter(ri),Oi.subVectors(this.max,ri),En.subVectors(e.a,ri),Tn.subVectors(e.b,ri),Rn.subVectors(e.c,ri),Gt.subVectors(Tn,En),Ht.subVectors(Rn,Tn),an.subVectors(En,Rn);let t=[0,-Gt.z,Gt.y,0,-Ht.z,Ht.y,0,-an.z,an.y,Gt.z,0,-Gt.x,Ht.z,0,-Ht.x,an.z,0,-an.x,-Gt.y,Gt.x,0,-Ht.y,Ht.x,0,-an.y,an.x,0];return!Ks(t,En,Tn,Rn,Oi)||(t=[1,0,0,0,1,0,0,0,1],!Ks(t,En,Tn,Rn,Oi))?!1:(Fi.crossVectors(Gt,Ht),t=[Fi.x,Fi.y,Fi.z],Ks(t,En,Tn,Rn,Oi))}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,ft).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(ft).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()?this:(wt[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),wt[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),wt[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),wt[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),wt[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),wt[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),wt[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),wt[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(wt),this)}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(e){return this.min.fromArray(e.min),this.max.fromArray(e.max),this}},wt=[new O,new O,new O,new O,new O,new O,new O,new O],ft=new O,Ui=new lt,En=new O,Tn=new O,Rn=new O,Gt=new O,Ht=new O,an=new O,ri=new O,Oi=new O,Fi=new O,ln=new O;function Ks(i,e,t,n,s){for(let r=0,o=i.length-3;r<=o;r+=3){ln.fromArray(i,r);let c=s.x*Math.abs(ln.x)+s.y*Math.abs(ln.y)+s.z*Math.abs(ln.z),l=e.dot(ln),a=t.dot(ln),u=n.dot(ln);if(Math.max(-Math.max(l,a,u),Math.min(l,a,u))>c)return!1}return!0}var nc=new lt,oi=new O,Js=new O,Ki=class{constructor(e=new O,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){let n=this.center;t!==void 0?n.copy(t):nc.setFromPoints(e).getCenter(n);let s=0;for(let r=0,o=e.length;r<o;r++)s=Math.max(s,n.distanceToSquared(e[r]));return this.radius=Math.sqrt(s),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){let t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){let n=this.center.distanceToSquared(e);return t.copy(e),n>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius=this.radius*e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;oi.subVectors(e,this.center);let t=oi.lengthSq();if(t>this.radius*this.radius){let n=Math.sqrt(t),s=(n-this.radius)*.5;this.center.addScaledVector(oi,s/n),this.radius+=s}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(Js.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(oi.copy(e.center).add(Js)),this.expandByPoint(oi.copy(e.center).sub(Js))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(e){return this.radius=e.radius,this.center.fromArray(e.center),this}},St=new O,Zs=new O,ki=new O,qt=new O,Qs=new O,zi=new O,er=new O,Ji=class{constructor(e=new O,t=new O(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,St)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);let n=t.dot(this.direction);return n<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){let t=St.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(St.copy(this.origin).addScaledVector(this.direction,t),St.distanceToSquared(e))}distanceSqToSegment(e,t,n,s){Zs.copy(e).add(t).multiplyScalar(.5),ki.copy(t).sub(e).normalize(),qt.copy(this.origin).sub(Zs);let r=e.distanceTo(t)*.5,o=-this.direction.dot(ki),c=qt.dot(this.direction),l=-qt.dot(ki),a=qt.lengthSq(),u=Math.abs(1-o*o),h,f,d,p;if(u>0)if(h=o*l-c,f=o*c-l,p=r*u,h>=0)if(f>=-p)if(f<=p){let y=1/u;h*=y,f*=y,d=h*(h+o*f+2*c)+f*(o*h+f+2*l)+a}else f=r,h=Math.max(0,-(o*f+c)),d=-h*h+f*(f+2*l)+a;else f=-r,h=Math.max(0,-(o*f+c)),d=-h*h+f*(f+2*l)+a;else f<=-p?(h=Math.max(0,-(-o*r+c)),f=h>0?-r:Math.min(Math.max(-r,-l),r),d=-h*h+f*(f+2*l)+a):f<=p?(h=0,f=Math.min(Math.max(-r,-l),r),d=f*(f+2*l)+a):(h=Math.max(0,-(o*r+c)),f=h>0?r:Math.min(Math.max(-r,-l),r),d=-h*h+f*(f+2*l)+a);else f=o>0?-r:r,h=Math.max(0,-(o*f+c)),d=-h*h+f*(f+2*l)+a;return n&&n.copy(this.origin).addScaledVector(this.direction,h),s&&s.copy(Zs).addScaledVector(ki,f),d}intersectSphere(e,t){St.subVectors(e.center,this.origin);let n=St.dot(this.direction),s=St.dot(St)-n*n,r=e.radius*e.radius;if(s>r)return null;let o=Math.sqrt(r-s),c=n-o,l=n+o;return l<0?null:c<0?this.at(l,t):this.at(c,t)}intersectsSphere(e){return e.radius<0?!1:this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){let t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;let n=-(this.origin.dot(e.normal)+e.constant)/t;return n>=0?n:null}intersectPlane(e,t){let n=this.distanceToPlane(e);return n===null?null:this.at(n,t)}intersectsPlane(e){let t=e.distanceToPoint(this.origin);return t===0||e.normal.dot(this.direction)*t<0}intersectBox(e,t){let n,s,r,o,c,l,a=1/this.direction.x,u=1/this.direction.y,h=1/this.direction.z,f=this.origin;return a>=0?(n=(e.min.x-f.x)*a,s=(e.max.x-f.x)*a):(n=(e.max.x-f.x)*a,s=(e.min.x-f.x)*a),u>=0?(r=(e.min.y-f.y)*u,o=(e.max.y-f.y)*u):(r=(e.max.y-f.y)*u,o=(e.min.y-f.y)*u),n>o||r>s||((r>n||isNaN(n))&&(n=r),(o<s||isNaN(s))&&(s=o),h>=0?(c=(e.min.z-f.z)*h,l=(e.max.z-f.z)*h):(c=(e.max.z-f.z)*h,l=(e.min.z-f.z)*h),n>l||c>s)||((c>n||n!==n)&&(n=c),(l<s||s!==s)&&(s=l),s<0)?null:this.at(n>=0?n:s,t)}intersectsBox(e){return this.intersectBox(e,St)!==null}intersectTriangle(e,t,n,s,r){Qs.subVectors(t,e),zi.subVectors(n,e),er.crossVectors(Qs,zi);let o=this.direction.dot(er),c;if(o>0){if(s)return null;c=1}else if(o<0)c=-1,o=-o;else return null;qt.subVectors(this.origin,e);let l=c*this.direction.dot(zi.crossVectors(qt,zi));if(l<0)return null;let a=c*this.direction.dot(Qs.cross(qt));if(a<0||l+a>o)return null;let u=-c*qt.dot(er);return u<0?null:this.at(u/o,r)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},ce=class i{constructor(e,t,n,s,r,o,c,l,a,u,h,f,d,p,y,_){i.prototype.isMatrix4=!0,this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,n,s,r,o,c,l,a,u,h,f,d,p,y,_)}set(e,t,n,s,r,o,c,l,a,u,h,f,d,p,y,_){let w=this.elements;return w[0]=e,w[4]=t,w[8]=n,w[12]=s,w[1]=r,w[5]=o,w[9]=c,w[13]=l,w[2]=a,w[6]=u,w[10]=h,w[14]=f,w[3]=d,w[7]=p,w[11]=y,w[15]=_,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new i().fromArray(this.elements)}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],t[9]=n[9],t[10]=n[10],t[11]=n[11],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15],this}copyPosition(e){let t=this.elements,n=e.elements;return t[12]=n[12],t[13]=n[13],t[14]=n[14],this}setFromMatrix3(e){let t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,n){return e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this}makeBasis(e,t,n){return this.set(e.x,t.x,n.x,0,e.y,t.y,n.y,0,e.z,t.z,n.z,0,0,0,0,1),this}extractRotation(e){let t=this.elements,n=e.elements,s=1/Cn.setFromMatrixColumn(e,0).length(),r=1/Cn.setFromMatrixColumn(e,1).length(),o=1/Cn.setFromMatrixColumn(e,2).length();return t[0]=n[0]*s,t[1]=n[1]*s,t[2]=n[2]*s,t[3]=0,t[4]=n[4]*r,t[5]=n[5]*r,t[6]=n[6]*r,t[7]=0,t[8]=n[8]*o,t[9]=n[9]*o,t[10]=n[10]*o,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){let t=this.elements,n=e.x,s=e.y,r=e.z,o=Math.cos(n),c=Math.sin(n),l=Math.cos(s),a=Math.sin(s),u=Math.cos(r),h=Math.sin(r);if(e.order==="XYZ"){let f=o*u,d=o*h,p=c*u,y=c*h;t[0]=l*u,t[4]=-l*h,t[8]=a,t[1]=d+p*a,t[5]=f-y*a,t[9]=-c*l,t[2]=y-f*a,t[6]=p+d*a,t[10]=o*l}else if(e.order==="YXZ"){let f=l*u,d=l*h,p=a*u,y=a*h;t[0]=f+y*c,t[4]=p*c-d,t[8]=o*a,t[1]=o*h,t[5]=o*u,t[9]=-c,t[2]=d*c-p,t[6]=y+f*c,t[10]=o*l}else if(e.order==="ZXY"){let f=l*u,d=l*h,p=a*u,y=a*h;t[0]=f-y*c,t[4]=-o*h,t[8]=p+d*c,t[1]=d+p*c,t[5]=o*u,t[9]=y-f*c,t[2]=-o*a,t[6]=c,t[10]=o*l}else if(e.order==="ZYX"){let f=o*u,d=o*h,p=c*u,y=c*h;t[0]=l*u,t[4]=p*a-d,t[8]=f*a+y,t[1]=l*h,t[5]=y*a+f,t[9]=d*a-p,t[2]=-a,t[6]=c*l,t[10]=o*l}else if(e.order==="YZX"){let f=o*l,d=o*a,p=c*l,y=c*a;t[0]=l*u,t[4]=y-f*h,t[8]=p*h+d,t[1]=h,t[5]=o*u,t[9]=-c*u,t[2]=-a*u,t[6]=d*h+p,t[10]=f-y*h}else if(e.order==="XZY"){let f=o*l,d=o*a,p=c*l,y=c*a;t[0]=l*u,t[4]=-h,t[8]=a*u,t[1]=f*h+y,t[5]=o*u,t[9]=d*h-p,t[2]=p*h-d,t[6]=c*u,t[10]=y*h+f}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(ic,e,sc)}lookAt(e,t,n){let s=this.elements;return et.subVectors(e,t),et.lengthSq()===0&&(et.z=1),et.normalize(),Wt.crossVectors(n,et),Wt.lengthSq()===0&&(Math.abs(n.z)===1?et.x+=1e-4:et.z+=1e-4,et.normalize(),Wt.crossVectors(n,et)),Wt.normalize(),Bi.crossVectors(et,Wt),s[0]=Wt.x,s[4]=Bi.x,s[8]=et.x,s[1]=Wt.y,s[5]=Bi.y,s[9]=et.y,s[2]=Wt.z,s[6]=Bi.z,s[10]=et.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,s=t.elements,r=this.elements,o=n[0],c=n[4],l=n[8],a=n[12],u=n[1],h=n[5],f=n[9],d=n[13],p=n[2],y=n[6],_=n[10],w=n[14],R=n[3],L=n[7],A=n[11],M=n[15],b=s[0],T=s[4],S=s[8],g=s[12],x=s[1],m=s[5],v=s[9],C=s[13],E=s[2],I=s[6],D=s[10],U=s[14],B=s[3],F=s[7],P=s[11],N=s[15];return r[0]=o*b+c*x+l*E+a*B,r[4]=o*T+c*m+l*I+a*F,r[8]=o*S+c*v+l*D+a*P,r[12]=o*g+c*C+l*U+a*N,r[1]=u*b+h*x+f*E+d*B,r[5]=u*T+h*m+f*I+d*F,r[9]=u*S+h*v+f*D+d*P,r[13]=u*g+h*C+f*U+d*N,r[2]=p*b+y*x+_*E+w*B,r[6]=p*T+y*m+_*I+w*F,r[10]=p*S+y*v+_*D+w*P,r[14]=p*g+y*C+_*U+w*N,r[3]=R*b+L*x+A*E+M*B,r[7]=R*T+L*m+A*I+M*F,r[11]=R*S+L*v+A*D+M*P,r[15]=R*g+L*C+A*U+M*N,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[4],s=e[8],r=e[12],o=e[1],c=e[5],l=e[9],a=e[13],u=e[2],h=e[6],f=e[10],d=e[14],p=e[3],y=e[7],_=e[11],w=e[15];return p*(+r*l*h-s*a*h-r*c*f+n*a*f+s*c*d-n*l*d)+y*(+t*l*d-t*a*f+r*o*f-s*o*d+s*a*u-r*l*u)+_*(+t*a*h-t*c*d-r*o*h+n*o*d+r*c*u-n*a*u)+w*(-s*c*u-t*l*h+t*c*f+s*o*h-n*o*f+n*l*u)}transpose(){let e=this.elements,t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,n){let s=this.elements;return e.isVector3?(s[12]=e.x,s[13]=e.y,s[14]=e.z):(s[12]=e,s[13]=t,s[14]=n),this}invert(){let e=this.elements,t=e[0],n=e[1],s=e[2],r=e[3],o=e[4],c=e[5],l=e[6],a=e[7],u=e[8],h=e[9],f=e[10],d=e[11],p=e[12],y=e[13],_=e[14],w=e[15],R=h*_*a-y*f*a+y*l*d-c*_*d-h*l*w+c*f*w,L=p*f*a-u*_*a-p*l*d+o*_*d+u*l*w-o*f*w,A=u*y*a-p*h*a+p*c*d-o*y*d-u*c*w+o*h*w,M=p*h*l-u*y*l-p*c*f+o*y*f+u*c*_-o*h*_,b=t*R+n*L+s*A+r*M;if(b===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let T=1/b;return e[0]=R*T,e[1]=(y*f*r-h*_*r-y*s*d+n*_*d+h*s*w-n*f*w)*T,e[2]=(c*_*r-y*l*r+y*s*a-n*_*a-c*s*w+n*l*w)*T,e[3]=(h*l*r-c*f*r-h*s*a+n*f*a+c*s*d-n*l*d)*T,e[4]=L*T,e[5]=(u*_*r-p*f*r+p*s*d-t*_*d-u*s*w+t*f*w)*T,e[6]=(p*l*r-o*_*r-p*s*a+t*_*a+o*s*w-t*l*w)*T,e[7]=(o*f*r-u*l*r+u*s*a-t*f*a-o*s*d+t*l*d)*T,e[8]=A*T,e[9]=(p*h*r-u*y*r-p*n*d+t*y*d+u*n*w-t*h*w)*T,e[10]=(o*y*r-p*c*r+p*n*a-t*y*a-o*n*w+t*c*w)*T,e[11]=(u*c*r-o*h*r-u*n*a+t*h*a+o*n*d-t*c*d)*T,e[12]=M*T,e[13]=(u*y*s-p*h*s+p*n*f-t*y*f-u*n*_+t*h*_)*T,e[14]=(p*c*s-o*y*s-p*n*l+t*y*l+o*n*_-t*c*_)*T,e[15]=(o*h*s-u*c*s+u*n*l-t*h*l-o*n*f+t*c*f)*T,this}scale(e){let t=this.elements,n=e.x,s=e.y,r=e.z;return t[0]*=n,t[4]*=s,t[8]*=r,t[1]*=n,t[5]*=s,t[9]*=r,t[2]*=n,t[6]*=s,t[10]*=r,t[3]*=n,t[7]*=s,t[11]*=r,this}getMaxScaleOnAxis(){let e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],n=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],s=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,n,s))}makeTranslation(e,t,n){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,n,0,0,0,1),this}makeRotationX(e){let t=Math.cos(e),n=Math.sin(e);return this.set(1,0,0,0,0,t,-n,0,0,n,t,0,0,0,0,1),this}makeRotationY(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,0,n,0,0,1,0,0,-n,0,t,0,0,0,0,1),this}makeRotationZ(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,0,n,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){let n=Math.cos(t),s=Math.sin(t),r=1-n,o=e.x,c=e.y,l=e.z,a=r*o,u=r*c;return this.set(a*o+n,a*c-s*l,a*l+s*c,0,a*c+s*l,u*c+n,u*l-s*o,0,a*l-s*c,u*l+s*o,r*l*l+n,0,0,0,0,1),this}makeScale(e,t,n){return this.set(e,0,0,0,0,t,0,0,0,0,n,0,0,0,0,1),this}makeShear(e,t,n,s,r,o){return this.set(1,n,r,0,e,1,o,0,t,s,1,0,0,0,0,1),this}compose(e,t,n){let s=this.elements,r=t._x,o=t._y,c=t._z,l=t._w,a=r+r,u=o+o,h=c+c,f=r*a,d=r*u,p=r*h,y=o*u,_=o*h,w=c*h,R=l*a,L=l*u,A=l*h,M=n.x,b=n.y,T=n.z;return s[0]=(1-(y+w))*M,s[1]=(d+A)*M,s[2]=(p-L)*M,s[3]=0,s[4]=(d-A)*b,s[5]=(1-(f+w))*b,s[6]=(_+R)*b,s[7]=0,s[8]=(p+L)*T,s[9]=(_-R)*T,s[10]=(1-(f+y))*T,s[11]=0,s[12]=e.x,s[13]=e.y,s[14]=e.z,s[15]=1,this}decompose(e,t,n){let s=this.elements,r=Cn.set(s[0],s[1],s[2]).length(),o=Cn.set(s[4],s[5],s[6]).length(),c=Cn.set(s[8],s[9],s[10]).length();this.determinant()<0&&(r=-r),e.x=s[12],e.y=s[13],e.z=s[14],dt.copy(this);let a=1/r,u=1/o,h=1/c;return dt.elements[0]*=a,dt.elements[1]*=a,dt.elements[2]*=a,dt.elements[4]*=u,dt.elements[5]*=u,dt.elements[6]*=u,dt.elements[8]*=h,dt.elements[9]*=h,dt.elements[10]*=h,t.setFromRotationMatrix(dt),n.x=r,n.y=o,n.z=c,this}makePerspective(e,t,n,s,r,o,c=Un,l=!1){let a=this.elements,u=2*r/(t-e),h=2*r/(n-s),f=(t+e)/(t-e),d=(n+s)/(n-s),p,y;if(l)p=r/(o-r),y=o*r/(o-r);else if(c===Un)p=-(o+r)/(o-r),y=-2*o*r/(o-r);else if(c===cn)p=-o/(o-r),y=-o*r/(o-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+c);return a[0]=u,a[4]=0,a[8]=f,a[12]=0,a[1]=0,a[5]=h,a[9]=d,a[13]=0,a[2]=0,a[6]=0,a[10]=p,a[14]=y,a[3]=0,a[7]=0,a[11]=-1,a[15]=0,this}makeOrthographic(e,t,n,s,r,o,c=Un,l=!1){let a=this.elements,u=2/(t-e),h=2/(n-s),f=-(t+e)/(t-e),d=-(n+s)/(n-s),p,y;if(l)p=1/(o-r),y=o/(o-r);else if(c===Un)p=-2/(o-r),y=-(o+r)/(o-r);else if(c===cn)p=-1/(o-r),y=-r/(o-r);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+c);return a[0]=u,a[4]=0,a[8]=0,a[12]=f,a[1]=0,a[5]=h,a[9]=0,a[13]=d,a[2]=0,a[6]=0,a[10]=p,a[14]=y,a[3]=0,a[7]=0,a[11]=0,a[15]=1,this}equals(e){let t=this.elements,n=e.elements;for(let s=0;s<16;s++)if(t[s]!==n[s])return!1;return!0}fromArray(e,t=0){for(let n=0;n<16;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e[t+9]=n[9],e[t+10]=n[10],e[t+11]=n[11],e[t+12]=n[12],e[t+13]=n[13],e[t+14]=n[14],e[t+15]=n[15],e}},Cn=new O,dt=new ce,ic=new O(0,0,0),sc=new O(1,1,1),Wt=new O,Bi=new O,et=new O,Io=new ce,Lo=new Me,un=class i{constructor(e=0,t=0,n=0,s=i.DEFAULT_ORDER){this.isEuler=!0,this._x=e,this._y=t,this._z=n,this._order=s}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,n,s=this._order){return this._x=e,this._y=t,this._z=n,this._order=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,n=!0){let s=e.elements,r=s[0],o=s[4],c=s[8],l=s[1],a=s[5],u=s[9],h=s[2],f=s[6],d=s[10];switch(t){case"XYZ":this._y=Math.asin(pe(c,-1,1)),Math.abs(c)<.9999999?(this._x=Math.atan2(-u,d),this._z=Math.atan2(-o,r)):(this._x=Math.atan2(f,a),this._z=0);break;case"YXZ":this._x=Math.asin(-pe(u,-1,1)),Math.abs(u)<.9999999?(this._y=Math.atan2(c,d),this._z=Math.atan2(l,a)):(this._y=Math.atan2(-h,r),this._z=0);break;case"ZXY":this._x=Math.asin(pe(f,-1,1)),Math.abs(f)<.9999999?(this._y=Math.atan2(-h,d),this._z=Math.atan2(-o,a)):(this._y=0,this._z=Math.atan2(l,r));break;case"ZYX":this._y=Math.asin(-pe(h,-1,1)),Math.abs(h)<.9999999?(this._x=Math.atan2(f,d),this._z=Math.atan2(l,r)):(this._x=0,this._z=Math.atan2(-o,a));break;case"YZX":this._z=Math.asin(pe(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-u,a),this._y=Math.atan2(-h,r)):(this._x=0,this._y=Math.atan2(c,d));break;case"XZY":this._z=Math.asin(-pe(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(f,a),this._y=Math.atan2(c,r)):(this._x=Math.atan2(-u,d),this._y=0);break;default:console.warn("THREE.Euler: .setFromRotationMatrix() encountered an unknown order: "+t)}return this._order=t,n===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,n){return Io.makeRotationFromQuaternion(e),this.setFromRotationMatrix(Io,t,n)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return Lo.setFromEuler(this),this.setFromQuaternion(Lo,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};un.DEFAULT_ORDER="XYZ";var hi=class{constructor(){this.mask=1}set(e){this.mask=(1<<e|0)>>>0}enable(e){this.mask|=1<<e|0}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e|0}disable(e){this.mask&=~(1<<e|0)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return(this.mask&(1<<e|0))!==0}},rc=0,Do=new O,Pn=new Me,At=new ce,Vi=new O,ai=new O,oc=new O,ac=new Me,No=new O(1,0,0),Uo=new O(0,1,0),Oo=new O(0,0,1),Fo={type:"added"},lc={type:"removed"},In={type:"childadded",child:null},tr={type:"childremoved",child:null},$t=class i extends Fn{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:rc++}),this.uuid=cs(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=i.DEFAULT_UP.clone();let e=new O,t=new un,n=new Me,s=new O(1,1,1);function r(){n.setFromEuler(t,!1)}function o(){t.setFromQuaternion(n,void 0,!1)}t._onChange(r),n._onChange(o),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:e},rotation:{configurable:!0,enumerable:!0,value:t},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:s},modelViewMatrix:{value:new ce},normalMatrix:{value:new ue}}),this.matrix=new ce,this.matrixWorld=new ce,this.matrixAutoUpdate=i.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=i.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new hi,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.userData={}}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return Pn.setFromAxisAngle(e,t),this.quaternion.multiply(Pn),this}rotateOnWorldAxis(e,t){return Pn.setFromAxisAngle(e,t),this.quaternion.premultiply(Pn),this}rotateX(e){return this.rotateOnAxis(No,e)}rotateY(e){return this.rotateOnAxis(Uo,e)}rotateZ(e){return this.rotateOnAxis(Oo,e)}translateOnAxis(e,t){return Do.copy(e).applyQuaternion(this.quaternion),this.position.add(Do.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(No,e)}translateY(e){return this.translateOnAxis(Uo,e)}translateZ(e){return this.translateOnAxis(Oo,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(At.copy(this.matrixWorld).invert())}lookAt(e,t,n){e.isVector3?Vi.copy(e):Vi.set(e,t,n);let s=this.parent;this.updateWorldMatrix(!0,!1),ai.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?At.lookAt(ai,Vi,this.up):At.lookAt(Vi,ai,this.up),this.quaternion.setFromRotationMatrix(At),s&&(At.extractRotation(s.matrixWorld),Pn.setFromRotationMatrix(At),this.quaternion.premultiply(Pn.invert()))}add(e){if(arguments.length>1){for(let t=0;t<arguments.length;t++)this.add(arguments[t]);return this}return e===this?(console.error("THREE.Object3D.add: object can't be added as a child of itself.",e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(Fo),In.child=e,this.dispatchEvent(In),In.child=null):console.error("THREE.Object3D.add: object not an instance of THREE.Object3D.",e),this)}remove(e){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}let t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(lc),tr.child=e,this.dispatchEvent(tr),tr.child=null),this}removeFromParent(){let e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),At.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),At.multiply(e.parent.matrixWorld)),e.applyMatrix4(At),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(Fo),In.child=e,this.dispatchEvent(In),In.child=null,this}getObjectById(e){return this.getObjectByProperty("id",e)}getObjectByName(e){return this.getObjectByProperty("name",e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let n=0,s=this.children.length;n<s;n++){let o=this.children[n].getObjectByProperty(e,t);if(o!==void 0)return o}}getObjectsByProperty(e,t,n=[]){this[e]===t&&n.push(this);let s=this.children;for(let r=0,o=s.length;r<o;r++)s[r].getObjectsByProperty(e,t,n);return n}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(ai,e,oc),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(ai,ac,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);let t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}traverse(e){e(this);let t=this.children;for(let n=0,s=t.length;n<s;n++)t[n].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);let t=this.children;for(let n=0,s=t.length;n<s;n++)t[n].traverseVisible(e)}traverseAncestors(e){let t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale),this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);let t=this.children;for(let n=0,s=t.length;n<s;n++)t[n].updateMatrixWorld(e)}updateWorldMatrix(e,t){let n=this.parent;if(e===!0&&n!==null&&n.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),t===!0){let s=this.children;for(let r=0,o=s.length;r<o;r++)s[r].updateWorldMatrix(!1,!0)}}toJSON(e){let t=e===void 0||typeof e=="string",n={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let s={};s.uuid=this.uuid,s.type=this.type,this.name!==""&&(s.name=this.name),this.castShadow===!0&&(s.castShadow=!0),this.receiveShadow===!0&&(s.receiveShadow=!0),this.visible===!1&&(s.visible=!1),this.frustumCulled===!1&&(s.frustumCulled=!1),this.renderOrder!==0&&(s.renderOrder=this.renderOrder),Object.keys(this.userData).length>0&&(s.userData=this.userData),s.layers=this.layers.mask,s.matrix=this.matrix.toArray(),s.up=this.up.toArray(),this.matrixAutoUpdate===!1&&(s.matrixAutoUpdate=!1),this.isInstancedMesh&&(s.type="InstancedMesh",s.count=this.count,s.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(s.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(s.type="BatchedMesh",s.perObjectFrustumCulled=this.perObjectFrustumCulled,s.sortObjects=this.sortObjects,s.drawRanges=this._drawRanges,s.reservedRanges=this._reservedRanges,s.geometryInfo=this._geometryInfo.map(c=>({...c,boundingBox:c.boundingBox?c.boundingBox.toJSON():void 0,boundingSphere:c.boundingSphere?c.boundingSphere.toJSON():void 0})),s.instanceInfo=this._instanceInfo.map(c=>({...c})),s.availableInstanceIds=this._availableInstanceIds.slice(),s.availableGeometryIds=this._availableGeometryIds.slice(),s.nextIndexStart=this._nextIndexStart,s.nextVertexStart=this._nextVertexStart,s.geometryCount=this._geometryCount,s.maxInstanceCount=this._maxInstanceCount,s.maxVertexCount=this._maxVertexCount,s.maxIndexCount=this._maxIndexCount,s.geometryInitialized=this._geometryInitialized,s.matricesTexture=this._matricesTexture.toJSON(e),s.indirectTexture=this._indirectTexture.toJSON(e),this._colorsTexture!==null&&(s.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(s.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(s.boundingBox=this.boundingBox.toJSON()));function r(c,l){return c[l.uuid]===void 0&&(c[l.uuid]=l.toJSON(e)),l.uuid}if(this.isScene)this.background&&(this.background.isColor?s.background=this.background.toJSON():this.background.isTexture&&(s.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(s.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){s.geometry=r(e.geometries,this.geometry);let c=this.geometry.parameters;if(c!==void 0&&c.shapes!==void 0){let l=c.shapes;if(Array.isArray(l))for(let a=0,u=l.length;a<u;a++){let h=l[a];r(e.shapes,h)}else r(e.shapes,l)}}if(this.isSkinnedMesh&&(s.bindMode=this.bindMode,s.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(e.skeletons,this.skeleton),s.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let c=[];for(let l=0,a=this.material.length;l<a;l++)c.push(r(e.materials,this.material[l]));s.material=c}else s.material=r(e.materials,this.material);if(this.children.length>0){s.children=[];for(let c=0;c<this.children.length;c++)s.children.push(this.children[c].toJSON(e).object)}if(this.animations.length>0){s.animations=[];for(let c=0;c<this.animations.length;c++){let l=this.animations[c];s.animations.push(r(e.animations,l))}}if(t){let c=o(e.geometries),l=o(e.materials),a=o(e.textures),u=o(e.images),h=o(e.shapes),f=o(e.skeletons),d=o(e.animations),p=o(e.nodes);c.length>0&&(n.geometries=c),l.length>0&&(n.materials=l),a.length>0&&(n.textures=a),u.length>0&&(n.images=u),h.length>0&&(n.shapes=h),f.length>0&&(n.skeletons=f),d.length>0&&(n.animations=d),p.length>0&&(n.nodes=p)}return n.object=s,n;function o(c){let l=[];for(let a in c){let u=c[a];delete u.metadata,l.push(u)}return l}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let n=0;n<e.children.length;n++){let s=e.children[n];this.add(s.clone())}return this}};$t.DEFAULT_UP=new O(0,1,0);$t.DEFAULT_MATRIX_AUTO_UPDATE=!0;$t.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var pt=new O,Et=new O,nr=new O,Tt=new O,Ln=new O,Dn=new O,ko=new O,ir=new O,sr=new O,rr=new O,or=new zn,ar=new zn,lr=new zn,fi=class i{constructor(e=new O,t=new O,n=new O){this.a=e,this.b=t,this.c=n}static getNormal(e,t,n,s){s.subVectors(n,t),pt.subVectors(e,t),s.cross(pt);let r=s.lengthSq();return r>0?s.multiplyScalar(1/Math.sqrt(r)):s.set(0,0,0)}static getBarycoord(e,t,n,s,r){pt.subVectors(s,t),Et.subVectors(n,t),nr.subVectors(e,t);let o=pt.dot(pt),c=pt.dot(Et),l=pt.dot(nr),a=Et.dot(Et),u=Et.dot(nr),h=o*a-c*c;if(h===0)return r.set(0,0,0),null;let f=1/h,d=(a*l-c*u)*f,p=(o*u-c*l)*f;return r.set(1-d-p,p,d)}static containsPoint(e,t,n,s){return this.getBarycoord(e,t,n,s,Tt)===null?!1:Tt.x>=0&&Tt.y>=0&&Tt.x+Tt.y<=1}static getInterpolation(e,t,n,s,r,o,c,l){return this.getBarycoord(e,t,n,s,Tt)===null?(l.x=0,l.y=0,"z"in l&&(l.z=0),"w"in l&&(l.w=0),null):(l.setScalar(0),l.addScaledVector(r,Tt.x),l.addScaledVector(o,Tt.y),l.addScaledVector(c,Tt.z),l)}static getInterpolatedAttribute(e,t,n,s,r,o){return or.setScalar(0),ar.setScalar(0),lr.setScalar(0),or.fromBufferAttribute(e,t),ar.fromBufferAttribute(e,n),lr.fromBufferAttribute(e,s),o.setScalar(0),o.addScaledVector(or,r.x),o.addScaledVector(ar,r.y),o.addScaledVector(lr,r.z),o}static isFrontFacing(e,t,n,s){return pt.subVectors(n,t),Et.subVectors(e,t),pt.cross(Et).dot(s)<0}set(e,t,n){return this.a.copy(e),this.b.copy(t),this.c.copy(n),this}setFromPointsAndIndices(e,t,n,s){return this.a.copy(e[t]),this.b.copy(e[n]),this.c.copy(e[s]),this}setFromAttributeAndIndices(e,t,n,s){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,n),this.c.fromBufferAttribute(e,s),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return pt.subVectors(this.c,this.b),Et.subVectors(this.a,this.b),pt.cross(Et).length()*.5}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(e){return i.getNormal(this.a,this.b,this.c,e)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(e,t){return i.getBarycoord(e,this.a,this.b,this.c,t)}getInterpolation(e,t,n,s,r){return i.getInterpolation(e,this.a,this.b,this.c,t,n,s,r)}containsPoint(e){return i.containsPoint(e,this.a,this.b,this.c)}isFrontFacing(e){return i.isFrontFacing(this.a,this.b,this.c,e)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){let n=this.a,s=this.b,r=this.c,o,c;Ln.subVectors(s,n),Dn.subVectors(r,n),ir.subVectors(e,n);let l=Ln.dot(ir),a=Dn.dot(ir);if(l<=0&&a<=0)return t.copy(n);sr.subVectors(e,s);let u=Ln.dot(sr),h=Dn.dot(sr);if(u>=0&&h<=u)return t.copy(s);let f=l*h-u*a;if(f<=0&&l>=0&&u<=0)return o=l/(l-u),t.copy(n).addScaledVector(Ln,o);rr.subVectors(e,r);let d=Ln.dot(rr),p=Dn.dot(rr);if(p>=0&&d<=p)return t.copy(r);let y=d*a-l*p;if(y<=0&&a>=0&&p<=0)return c=a/(a-p),t.copy(n).addScaledVector(Dn,c);let _=u*p-d*h;if(_<=0&&h-u>=0&&d-p>=0)return ko.subVectors(r,s),c=(h-u)/(h-u+(d-p)),t.copy(s).addScaledVector(ko,c);let w=1/(_+y+f);return o=y*w,c=f*w,t.copy(n).addScaledVector(Ln,o).addScaledVector(Dn,c)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}},Yo={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},Xt={h:0,s:0,l:0},Gi={h:0,s:0,l:0};function cr(i,e,t){return t<0&&(t+=1),t>1&&(t-=1),t<1/6?i+(e-i)*6*t:t<1/2?e:t<2/3?i+(e-i)*6*(2/3-t):i}var Pe=class{constructor(e,t,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,n)}set(e,t,n){if(t===void 0&&n===void 0){let s=e;s&&s.isColor?this.copy(s):typeof s=="number"?this.setHex(s):typeof s=="string"&&this.setStyle(s)}else this.setRGB(e,t,n);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=at){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,ot.colorSpaceToWorking(this,t),this}setRGB(e,t,n,s=ot.workingColorSpace){return this.r=e,this.g=t,this.b=n,ot.colorSpaceToWorking(this,s),this}setHSL(e,t,n,s=ot.workingColorSpace){if(e=Zl(e,1),t=pe(t,0,1),n=pe(n,0,1),t===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+t):n+t-n*t,o=2*n-r;this.r=cr(o,r,e+1/3),this.g=cr(o,r,e),this.b=cr(o,r,e-1/3)}return ot.colorSpaceToWorking(this,s),this}setStyle(e,t=at){function n(r){r!==void 0&&parseFloat(r)<1&&console.warn("THREE.Color: Alpha component of "+e+" will be ignored.")}let s;if(s=/^(\w+)\(([^\)]*)\)/.exec(e)){let r,o=s[1],c=s[2];switch(o){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(c))return n(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,t);if(r=/^\s*(\d+)\%\s*,\s*(\d+)\%\s*,\s*(\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(c))return n(r[4]),this.setRGB(Math.min(100,parseInt(r[1],10))/100,Math.min(100,parseInt(r[2],10))/100,Math.min(100,parseInt(r[3],10))/100,t);break;case"hsl":case"hsla":if(r=/^\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\%\s*,\s*(\d*\.?\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(c))return n(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,t);break;default:console.warn("THREE.Color: Unknown color model "+e)}}else if(s=/^\#([A-Fa-f\d]+)$/.exec(e)){let r=s[1],o=r.length;if(o===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,t);if(o===6)return this.setHex(parseInt(r,16),t);console.warn("THREE.Color: Invalid hex color "+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=at){let n=Yo[e.toLowerCase()];return n!==void 0?this.setHex(n,t):console.warn("THREE.Color: Unknown color "+e),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=Ct(e.r),this.g=Ct(e.g),this.b=Ct(e.b),this}copyLinearToSRGB(e){return this.r=On(e.r),this.g=On(e.g),this.b=On(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=at){return ot.workingToColorSpace(We.copy(this),e),Math.round(pe(We.r*255,0,255))*65536+Math.round(pe(We.g*255,0,255))*256+Math.round(pe(We.b*255,0,255))}getHexString(e=at){return("000000"+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=ot.workingColorSpace){ot.workingToColorSpace(We.copy(this),t);let n=We.r,s=We.g,r=We.b,o=Math.max(n,s,r),c=Math.min(n,s,r),l,a,u=(c+o)/2;if(c===o)l=0,a=0;else{let h=o-c;switch(a=u<=.5?h/(o+c):h/(2-o-c),o){case n:l=(s-r)/h+(s<r?6:0);break;case s:l=(r-n)/h+2;break;case r:l=(n-s)/h+4;break}l/=6}return e.h=l,e.s=a,e.l=u,e}getRGB(e,t=ot.workingColorSpace){return ot.workingToColorSpace(We.copy(this),t),e.r=We.r,e.g=We.g,e.b=We.b,e}getStyle(e=at){ot.workingToColorSpace(We.copy(this),e);let t=We.r,n=We.g,s=We.b;return e!==at?`color(${e} ${t.toFixed(3)} ${n.toFixed(3)} ${s.toFixed(3)})`:`rgb(${Math.round(t*255)},${Math.round(n*255)},${Math.round(s*255)})`}offsetHSL(e,t,n){return this.getHSL(Xt),this.setHSL(Xt.h+e,Xt.s+t,Xt.l+n)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,n){return this.r=e.r+(t.r-e.r)*n,this.g=e.g+(t.g-e.g)*n,this.b=e.b+(t.b-e.b)*n,this}lerpHSL(e,t){this.getHSL(Xt),e.getHSL(Gi);let n=Ws(Xt.h,Gi.h,t),s=Ws(Xt.s,Gi.s,t),r=Ws(Xt.l,Gi.l,t);return this.setHSL(n,s,r),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){let t=this.r,n=this.g,s=this.b,r=e.elements;return this.r=r[0]*t+r[3]*n+r[6]*s,this.g=r[1]*t+r[4]*n+r[7]*s,this.b=r[2]*t+r[5]*n+r[8]*s,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},We=new Pe;Pe.NAMES=Yo;var Rt=cc();function cc(){let i=new ArrayBuffer(4),e=new Float32Array(i),t=new Uint32Array(i),n=new Uint32Array(512),s=new Uint32Array(512);for(let l=0;l<256;++l){let a=l-127;a<-27?(n[l]=0,n[l|256]=32768,s[l]=24,s[l|256]=24):a<-14?(n[l]=1024>>-a-14,n[l|256]=1024>>-a-14|32768,s[l]=-a-1,s[l|256]=-a-1):a<=15?(n[l]=a+15<<10,n[l|256]=a+15<<10|32768,s[l]=13,s[l|256]=13):a<128?(n[l]=31744,n[l|256]=64512,s[l]=24,s[l|256]=24):(n[l]=31744,n[l|256]=64512,s[l]=13,s[l|256]=13)}let r=new Uint32Array(2048),o=new Uint32Array(64),c=new Uint32Array(64);for(let l=1;l<1024;++l){let a=l<<13,u=0;for(;(a&8388608)===0;)a<<=1,u-=8388608;a&=-8388609,u+=947912704,r[l]=a|u}for(let l=1024;l<2048;++l)r[l]=939524096+(l-1024<<13);for(let l=1;l<31;++l)o[l]=l<<23;o[31]=1199570944,o[32]=2147483648;for(let l=33;l<63;++l)o[l]=2147483648+(l-32<<23);o[63]=3347054592;for(let l=1;l<64;++l)l!==32&&(c[l]=1024);return{floatView:e,uint32View:t,baseTable:n,shiftTable:s,mantissaTable:r,exponentTable:o,offsetTable:c}}function uc(i){Math.abs(i)>65504&&console.warn("THREE.DataUtils.toHalfFloat(): Value out of range."),i=pe(i,-65504,65504),Rt.floatView[0]=i;let e=Rt.uint32View[0],t=e>>23&511;return Rt.baseTable[t]+((e&8388607)>>Rt.shiftTable[t])}function hc(i){let e=i>>10;return Rt.uint32View[0]=Rt.mantissaTable[Rt.offsetTable[e]+(i&1023)]+Rt.exponentTable[e],Rt.floatView[0]}var Bn=class{static toHalfFloat(e){return uc(e)}static fromHalfFloat(e){return hc(e)}},Le=new O,Hi=new Ue,fc=0,Pt=class{constructor(e,t,n=!1){if(Array.isArray(e))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:fc++}),this.name="",this.array=e,this.itemSize=t,this.count=e!==void 0?e.length/t:0,this.normalized=n,this.usage=xr,this.updateRanges=[],this.gpuType=Xo,this.version=0}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this}copyAt(e,t,n){e*=this.itemSize,n*=t.itemSize;for(let s=0,r=this.itemSize;s<r;s++)this.array[e+s]=t.array[n+s];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,n=this.count;t<n;t++)Hi.fromBufferAttribute(this,t),Hi.applyMatrix3(e),this.setXY(t,Hi.x,Hi.y);else if(this.itemSize===3)for(let t=0,n=this.count;t<n;t++)Le.fromBufferAttribute(this,t),Le.applyMatrix3(e),this.setXYZ(t,Le.x,Le.y,Le.z);return this}applyMatrix4(e){for(let t=0,n=this.count;t<n;t++)Le.fromBufferAttribute(this,t),Le.applyMatrix4(e),this.setXYZ(t,Le.x,Le.y,Le.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)Le.fromBufferAttribute(this,t),Le.applyNormalMatrix(e),this.setXYZ(t,Le.x,Le.y,Le.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)Le.fromBufferAttribute(this,t),Le.transformDirection(e),this.setXYZ(t,Le.x,Le.y,Le.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let n=this.array[e*this.itemSize+t];return this.normalized&&(n=si(n,this.array)),n}setComponent(e,t,n){return this.normalized&&(n=Je(n,this.array)),this.array[e*this.itemSize+t]=n,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=si(t,this.array)),t}setX(e,t){return this.normalized&&(t=Je(t,this.array)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=si(t,this.array)),t}setY(e,t){return this.normalized&&(t=Je(t,this.array)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=si(t,this.array)),t}setZ(e,t){return this.normalized&&(t=Je(t,this.array)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=si(t,this.array)),t}setW(e,t){return this.normalized&&(t=Je(t,this.array)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,n){return e*=this.itemSize,this.normalized&&(t=Je(t,this.array),n=Je(n,this.array)),this.array[e+0]=t,this.array[e+1]=n,this}setXYZ(e,t,n,s){return e*=this.itemSize,this.normalized&&(t=Je(t,this.array),n=Je(n,this.array),s=Je(s,this.array)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=s,this}setXYZW(e,t,n,s,r){return e*=this.itemSize,this.normalized&&(t=Je(t,this.array),n=Je(n,this.array),s=Je(s,this.array),r=Je(r,this.array)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=s,this.array[e+3]=r,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return this.name!==""&&(e.name=this.name),this.usage!==xr&&(e.usage=this.usage),e}};var Zi=class extends Pt{constructor(e,t,n){super(new Uint16Array(e),t,n)}};var Qi=class extends Pt{constructor(e,t,n){super(new Uint32Array(e),t,n)}};var vt=class extends Pt{constructor(e,t,n){super(new Float32Array(e),t,n)}},dc=0,rt=new ce,ur=new $t,Nn=new O,tt=new lt,li=new lt,ze=new O,di=class i extends Fn{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:dc++}),this.uuid=cs(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={}}getIndex(){return this.index}setIndex(e){return Array.isArray(e)?this.index=new($o(e)?Qi:Zi)(e,1):this.index=e,this}setIndirect(e){return this.indirect=e,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,n=0){this.groups.push({start:e,count:t,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){let t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let r=new ue().getNormalMatrix(e);n.applyNormalMatrix(r),n.needsUpdate=!0}let s=this.attributes.tangent;return s!==void 0&&(s.transformDirection(e),s.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this}applyQuaternion(e){return rt.makeRotationFromQuaternion(e),this.applyMatrix4(rt),this}rotateX(e){return rt.makeRotationX(e),this.applyMatrix4(rt),this}rotateY(e){return rt.makeRotationY(e),this.applyMatrix4(rt),this}rotateZ(e){return rt.makeRotationZ(e),this.applyMatrix4(rt),this}translate(e,t,n){return rt.makeTranslation(e,t,n),this.applyMatrix4(rt),this}scale(e,t,n){return rt.makeScale(e,t,n),this.applyMatrix4(rt),this}lookAt(e){return ur.lookAt(e),ur.updateMatrix(),this.applyMatrix4(ur.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(Nn).negate(),this.translate(Nn.x,Nn.y,Nn.z),this}setFromPoints(e){let t=this.getAttribute("position");if(t===void 0){let n=[];for(let s=0,r=e.length;s<r;s++){let o=e[s];n.push(o.x,o.y,o.z||0)}this.setAttribute("position",new vt(n,3))}else{let n=Math.min(e.length,t.count);for(let s=0;s<n;s++){let r=e[s];t.setXYZ(s,r.x,r.y,r.z||0)}e.length>t.count&&console.warn("THREE.BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new lt);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new O(-1/0,-1/0,-1/0),new O(1/0,1/0,1/0));return}if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let n=0,s=t.length;n<s;n++){let r=t[n];tt.setFromBufferAttribute(r),this.morphTargetsRelative?(ze.addVectors(this.boundingBox.min,tt.min),this.boundingBox.expandByPoint(ze),ze.addVectors(this.boundingBox.max,tt.max),this.boundingBox.expandByPoint(ze)):(this.boundingBox.expandByPoint(tt.min),this.boundingBox.expandByPoint(tt.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&console.error('THREE.BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new Ki);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new O,1/0);return}if(e){let n=this.boundingSphere.center;if(tt.setFromBufferAttribute(e),t)for(let r=0,o=t.length;r<o;r++){let c=t[r];li.setFromBufferAttribute(c),this.morphTargetsRelative?(ze.addVectors(tt.min,li.min),tt.expandByPoint(ze),ze.addVectors(tt.max,li.max),tt.expandByPoint(ze)):(tt.expandByPoint(li.min),tt.expandByPoint(li.max))}tt.getCenter(n);let s=0;for(let r=0,o=e.count;r<o;r++)ze.fromBufferAttribute(e,r),s=Math.max(s,n.distanceToSquared(ze));if(t)for(let r=0,o=t.length;r<o;r++){let c=t[r],l=this.morphTargetsRelative;for(let a=0,u=c.count;a<u;a++)ze.fromBufferAttribute(c,a),l&&(Nn.fromBufferAttribute(e,a),ze.add(Nn)),s=Math.max(s,n.distanceToSquared(ze))}this.boundingSphere.radius=Math.sqrt(s),isNaN(this.boundingSphere.radius)&&console.error('THREE.BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0){console.error("THREE.BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let n=t.position,s=t.normal,r=t.uv;this.hasAttribute("tangent")===!1&&this.setAttribute("tangent",new Pt(new Float32Array(4*n.count),4));let o=this.getAttribute("tangent"),c=[],l=[];for(let S=0;S<n.count;S++)c[S]=new O,l[S]=new O;let a=new O,u=new O,h=new O,f=new Ue,d=new Ue,p=new Ue,y=new O,_=new O;function w(S,g,x){a.fromBufferAttribute(n,S),u.fromBufferAttribute(n,g),h.fromBufferAttribute(n,x),f.fromBufferAttribute(r,S),d.fromBufferAttribute(r,g),p.fromBufferAttribute(r,x),u.sub(a),h.sub(a),d.sub(f),p.sub(f);let m=1/(d.x*p.y-p.x*d.y);isFinite(m)&&(y.copy(u).multiplyScalar(p.y).addScaledVector(h,-d.y).multiplyScalar(m),_.copy(h).multiplyScalar(d.x).addScaledVector(u,-p.x).multiplyScalar(m),c[S].add(y),c[g].add(y),c[x].add(y),l[S].add(_),l[g].add(_),l[x].add(_))}let R=this.groups;R.length===0&&(R=[{start:0,count:e.count}]);for(let S=0,g=R.length;S<g;++S){let x=R[S],m=x.start,v=x.count;for(let C=m,E=m+v;C<E;C+=3)w(e.getX(C+0),e.getX(C+1),e.getX(C+2))}let L=new O,A=new O,M=new O,b=new O;function T(S){M.fromBufferAttribute(s,S),b.copy(M);let g=c[S];L.copy(g),L.sub(M.multiplyScalar(M.dot(g))).normalize(),A.crossVectors(b,g);let m=A.dot(l[S])<0?-1:1;o.setXYZW(S,L.x,L.y,L.z,m)}for(let S=0,g=R.length;S<g;++S){let x=R[S],m=x.start,v=x.count;for(let C=m,E=m+v;C<E;C+=3)T(e.getX(C+0)),T(e.getX(C+1)),T(e.getX(C+2))}}computeVertexNormals(){let e=this.index,t=this.getAttribute("position");if(t!==void 0){let n=this.getAttribute("normal");if(n===void 0)n=new Pt(new Float32Array(t.count*3),3),this.setAttribute("normal",n);else for(let f=0,d=n.count;f<d;f++)n.setXYZ(f,0,0,0);let s=new O,r=new O,o=new O,c=new O,l=new O,a=new O,u=new O,h=new O;if(e)for(let f=0,d=e.count;f<d;f+=3){let p=e.getX(f+0),y=e.getX(f+1),_=e.getX(f+2);s.fromBufferAttribute(t,p),r.fromBufferAttribute(t,y),o.fromBufferAttribute(t,_),u.subVectors(o,r),h.subVectors(s,r),u.cross(h),c.fromBufferAttribute(n,p),l.fromBufferAttribute(n,y),a.fromBufferAttribute(n,_),c.add(u),l.add(u),a.add(u),n.setXYZ(p,c.x,c.y,c.z),n.setXYZ(y,l.x,l.y,l.z),n.setXYZ(_,a.x,a.y,a.z)}else for(let f=0,d=t.count;f<d;f+=3)s.fromBufferAttribute(t,f+0),r.fromBufferAttribute(t,f+1),o.fromBufferAttribute(t,f+2),u.subVectors(o,r),h.subVectors(s,r),u.cross(h),n.setXYZ(f+0,u.x,u.y,u.z),n.setXYZ(f+1,u.x,u.y,u.z),n.setXYZ(f+2,u.x,u.y,u.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let e=this.attributes.normal;for(let t=0,n=e.count;t<n;t++)ze.fromBufferAttribute(e,t),ze.normalize(),e.setXYZ(t,ze.x,ze.y,ze.z)}toNonIndexed(){function e(c,l){let a=c.array,u=c.itemSize,h=c.normalized,f=new a.constructor(l.length*u),d=0,p=0;for(let y=0,_=l.length;y<_;y++){c.isInterleavedBufferAttribute?d=l[y]*c.data.stride+c.offset:d=l[y]*u;for(let w=0;w<u;w++)f[p++]=a[d++]}return new Pt(f,u,h)}if(this.index===null)return console.warn("THREE.BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let t=new i,n=this.index.array,s=this.attributes;for(let c in s){let l=s[c],a=e(l,n);t.setAttribute(c,a)}let r=this.morphAttributes;for(let c in r){let l=[],a=r[c];for(let u=0,h=a.length;u<h;u++){let f=a[u],d=e(f,n);l.push(d)}t.morphAttributes[c]=l}t.morphTargetsRelative=this.morphTargetsRelative;let o=this.groups;for(let c=0,l=o.length;c<l;c++){let a=o[c];t.addGroup(a.start,a.count,a.materialIndex)}return t}toJSON(){let e={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(e.uuid=this.uuid,e.type=this.type,this.name!==""&&(e.name=this.name),Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0){let l=this.parameters;for(let a in l)l[a]!==void 0&&(e[a]=l[a]);return e}e.data={attributes:{}};let t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});let n=this.attributes;for(let l in n){let a=n[l];e.data.attributes[l]=a.toJSON(e.data)}let s={},r=!1;for(let l in this.morphAttributes){let a=this.morphAttributes[l],u=[];for(let h=0,f=a.length;h<f;h++){let d=a[h];u.push(d.toJSON(e.data))}u.length>0&&(s[l]=u,r=!0)}r&&(e.data.morphAttributes=s,e.data.morphTargetsRelative=this.morphTargetsRelative);let o=this.groups;o.length>0&&(e.data.groups=JSON.parse(JSON.stringify(o)));let c=this.boundingSphere;return c!==null&&(e.data.boundingSphere=c.toJSON()),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let t={};this.name=e.name;let n=e.index;n!==null&&this.setIndex(n.clone());let s=e.attributes;for(let a in s){let u=s[a];this.setAttribute(a,u.clone(t))}let r=e.morphAttributes;for(let a in r){let u=[],h=r[a];for(let f=0,d=h.length;f<d;f++)u.push(h[f].clone(t));this.morphAttributes[a]=u}this.morphTargetsRelative=e.morphTargetsRelative;let o=e.groups;for(let a=0,u=o.length;a<u;a++){let h=o[a];this.addGroup(h.start,h.count,h.materialIndex)}let c=e.boundingBox;c!==null&&(this.boundingBox=c.clone());let l=e.boundingSphere;return l!==null&&(this.boundingSphere=l.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this}dispose(){this.dispatchEvent({type:"dispose"})}};var pi=class i extends di{constructor(e=1,t=1,n=1,s=1,r=1,o=1){super(),this.type="BoxGeometry",this.parameters={width:e,height:t,depth:n,widthSegments:s,heightSegments:r,depthSegments:o};let c=this;s=Math.floor(s),r=Math.floor(r),o=Math.floor(o);let l=[],a=[],u=[],h=[],f=0,d=0;p("z","y","x",-1,-1,n,t,e,o,r,0),p("z","y","x",1,-1,n,t,-e,o,r,1),p("x","z","y",1,1,e,n,t,s,o,2),p("x","z","y",1,-1,e,n,-t,s,o,3),p("x","y","z",1,-1,e,t,n,s,r,4),p("x","y","z",-1,-1,e,t,-n,s,r,5),this.setIndex(l),this.setAttribute("position",new vt(a,3)),this.setAttribute("normal",new vt(u,3)),this.setAttribute("uv",new vt(h,2));function p(y,_,w,R,L,A,M,b,T,S,g){let x=A/T,m=M/S,v=A/2,C=M/2,E=b/2,I=T+1,D=S+1,U=0,B=0,F=new O;for(let P=0;P<D;P++){let N=P*m-C;for(let V=0;V<I;V++){let G=V*x-v;F[y]=G*R,F[_]=N*L,F[w]=E,a.push(F.x,F.y,F.z),F[y]=0,F[_]=0,F[w]=b>0?1:-1,u.push(F.x,F.y,F.z),h.push(V/T),h.push(1-P/S),U+=1}}for(let P=0;P<S;P++)for(let N=0;N<T;N++){let V=f+N+I*P,G=f+N+I*(P+1),q=f+(N+1)+I*(P+1),k=f+(N+1)+I*P;l.push(V,G,k),l.push(G,q,k),B+=6}c.addGroup(d,B,g),d+=B,f+=U}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.width,e.height,e.depth,e.widthSegments,e.heightSegments,e.depthSegments)}};function Ko(i){let e={};for(let t in i){e[t]={};for(let n in i[t]){let s=i[t][n];s&&(s.isColor||s.isMatrix3||s.isMatrix4||s.isVector2||s.isVector3||s.isVector4||s.isTexture||s.isQuaternion)?s.isRenderTargetTexture?(console.warn("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),e[t][n]=null):e[t][n]=s.clone():Array.isArray(s)?e[t][n]=s.slice():e[t][n]=s}}return e}function je(i){let e={};for(let t=0;t<i.length;t++){let n=Ko(i[t]);for(let s in n)e[s]=n[s]}return e}var mi=class extends $t{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new ce,this.projectionMatrix=new ce,this.projectionMatrixInverse=new ce,this.coordinateSystem=Un,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorldInverse.copy(this.matrixWorld).invert()}updateWorldMatrix(e,t){super.updateWorldMatrix(e,t),this.matrixWorldInverse.copy(this.matrixWorld).invert()}clone(){return new this.constructor().copy(this)}},jt=new O,zo=new Ue,Bo=new Ue,gi=class extends mi{constructor(e=50,t=1,n=.1,s=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=e,this.zoom=1,this.near=n,this.far=s,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){let t=.5*this.getFilmHeight()/e;this.fov=vr*2*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){let e=Math.tan(qs*.5*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return vr*2*Math.atan(Math.tan(qs*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,n){jt.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set(jt.x,jt.y).multiplyScalar(-e/jt.z),jt.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(jt.x,jt.y).multiplyScalar(-e/jt.z)}getViewSize(e,t){return this.getViewBounds(e,zo,Bo),t.subVectors(Bo,zo)}setViewOffset(e,t,n,s,r,o){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=this.near,t=e*Math.tan(qs*.5*this.fov)/this.zoom,n=2*t,s=this.aspect*n,r=-.5*s,o=this.view;if(this.view!==null&&this.view.enabled){let l=o.fullWidth,a=o.fullHeight;r+=o.offsetX*s/l,t-=o.offsetY*n/a,s*=o.width/l,n*=o.height/a}let c=this.filmOffset;c!==0&&(r+=e*c/this.getFilmWidth()),this.projectionMatrix.makePerspective(r,r+s,t,t-n,e,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}};var Yt=class i extends di{constructor(e=1,t=32,n=16,s=0,r=Math.PI*2,o=0,c=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:e,widthSegments:t,heightSegments:n,phiStart:s,phiLength:r,thetaStart:o,thetaLength:c},t=Math.max(3,Math.floor(t)),n=Math.max(2,Math.floor(n));let l=Math.min(o+c,Math.PI),a=0,u=[],h=new O,f=new O,d=[],p=[],y=[],_=[];for(let w=0;w<=n;w++){let R=[],L=w/n,A=0;w===0&&o===0?A=.5/t:w===n&&l===Math.PI&&(A=-.5/t);for(let M=0;M<=t;M++){let b=M/t;h.x=-e*Math.cos(s+b*r)*Math.sin(o+L*c),h.y=e*Math.cos(o+L*c),h.z=e*Math.sin(s+b*r)*Math.sin(o+L*c),p.push(h.x,h.y,h.z),f.copy(h).normalize(),y.push(f.x,f.y,f.z),_.push(b+A,1-L),R.push(a++)}u.push(R)}for(let w=0;w<n;w++)for(let R=0;R<t;R++){let L=u[w][R+1],A=u[w][R],M=u[w+1][R],b=u[w+1][R+1];(w!==0||o>0)&&d.push(L,A,b),(w!==n-1||l<Math.PI)&&d.push(A,M,b)}this.setIndex(d),this.setAttribute("position",new vt(p,3)),this.setAttribute("normal",new vt(y,3)),this.setAttribute("uv",new vt(_,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.radius,e.widthSegments,e.heightSegments,e.phiStart,e.phiLength,e.thetaStart,e.thetaLength)}};function qi(i,e){return!i||i.constructor===e?i:typeof e.BYTES_PER_ELEMENT=="number"?new e(i):Array.prototype.slice.call(i)}function pc(i){return ArrayBuffer.isView(i)&&!(i instanceof DataView)}var hn=class{constructor(e,t,n,s){this.parameterPositions=e,this._cachedIndex=0,this.resultBuffer=s!==void 0?s:new t.constructor(n),this.sampleValues=t,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(e){let t=this.parameterPositions,n=this._cachedIndex,s=t[n],r=t[n-1];n:{e:{let o;t:{i:if(!(e<s)){for(let c=n+2;;){if(s===void 0){if(e<r)break i;return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===c)break;if(r=s,s=t[++n],e<s)break e}o=t.length;break t}if(!(e>=r)){let c=t[1];e<c&&(n=2,r=c);for(let l=n-2;;){if(r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===l)break;if(s=r,r=t[--n-1],e>=r)break e}o=n,n=0;break t}break n}for(;n<o;){let c=n+o>>>1;e<t[c]?o=c:n=c+1}if(s=t[n],r=t[n-1],r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(s===void 0)return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,r,s)}return this.interpolate_(n,r,e,s)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(e){let t=this.resultBuffer,n=this.sampleValues,s=this.valueSize,r=e*s;for(let o=0;o!==s;++o)t[o]=n[r+o];return t}interpolate_(){throw new Error("call to abstract method")}intervalChanged_(){}},es=class extends hn{constructor(e,t,n,s){super(e,t,n,s),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:dr,endingEnd:dr}}intervalChanged_(e,t,n){let s=this.parameterPositions,r=e-2,o=e+1,c=s[r],l=s[o];if(c===void 0)switch(this.getSettings_().endingStart){case pr:r=e,c=2*t-n;break;case mr:r=s.length-2,c=t+s[r]-s[r+1];break;default:r=e,c=n}if(l===void 0)switch(this.getSettings_().endingEnd){case pr:o=e,l=2*n-t;break;case mr:o=1,l=n+s[1]-s[0];break;default:o=e-1,l=t}let a=(n-t)*.5,u=this.valueSize;this._weightPrev=a/(t-c),this._weightNext=a/(l-n),this._offsetPrev=r*u,this._offsetNext=o*u}interpolate_(e,t,n,s){let r=this.resultBuffer,o=this.sampleValues,c=this.valueSize,l=e*c,a=l-c,u=this._offsetPrev,h=this._offsetNext,f=this._weightPrev,d=this._weightNext,p=(n-t)/(s-t),y=p*p,_=y*p,w=-f*_+2*f*y-f*p,R=(1+f)*_+(-1.5-2*f)*y+(-.5+f)*p+1,L=(-1-d)*_+(1.5+d)*y+.5*p,A=d*_-d*y;for(let M=0;M!==c;++M)r[M]=w*o[u+M]+R*o[a+M]+L*o[l+M]+A*o[h+M];return r}},ts=class extends hn{constructor(e,t,n,s){super(e,t,n,s)}interpolate_(e,t,n,s){let r=this.resultBuffer,o=this.sampleValues,c=this.valueSize,l=e*c,a=l-c,u=(n-t)/(s-t),h=1-u;for(let f=0;f!==c;++f)r[f]=o[a+f]*h+o[l+f]*u;return r}},ns=class extends hn{constructor(e,t,n,s){super(e,t,n,s)}interpolate_(e){return this.copySampleValue_(e-1)}},nt=class{constructor(e,t,n,s){if(e===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(t===void 0||t.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+e);this.name=e,this.times=qi(t,this.TimeBufferType),this.values=qi(n,this.ValueBufferType),this.setInterpolation(s||this.DefaultInterpolation)}static toJSON(e){let t=e.constructor,n;if(t.toJSON!==this.toJSON)n=t.toJSON(e);else{n={name:e.name,times:qi(e.times,Array),values:qi(e.values,Array)};let s=e.getInterpolation();s!==e.DefaultInterpolation&&(n.interpolation=s)}return n.type=e.ValueTypeName,n}InterpolantFactoryMethodDiscrete(e){return new ns(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodLinear(e){return new ts(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodSmooth(e){return new es(this.times,this.values,this.getValueSize(),e)}setInterpolation(e){let t;switch(e){case ui:t=this.InterpolantFactoryMethodDiscrete;break;case ji:t=this.InterpolantFactoryMethodLinear;break;case Wi:t=this.InterpolantFactoryMethodSmooth;break}if(t===void 0){let n="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(e!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(n);return console.warn("THREE.KeyframeTrack:",n),this}return this.createInterpolant=t,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return ui;case this.InterpolantFactoryMethodLinear:return ji;case this.InterpolantFactoryMethodSmooth:return Wi}}getValueSize(){return this.values.length/this.times.length}shift(e){if(e!==0){let t=this.times;for(let n=0,s=t.length;n!==s;++n)t[n]+=e}return this}scale(e){if(e!==1){let t=this.times;for(let n=0,s=t.length;n!==s;++n)t[n]*=e}return this}trim(e,t){let n=this.times,s=n.length,r=0,o=s-1;for(;r!==s&&n[r]<e;)++r;for(;o!==-1&&n[o]>t;)--o;if(++o,r!==0||o!==s){r>=o&&(o=Math.max(o,1),r=o-1);let c=this.getValueSize();this.times=n.slice(r,o),this.values=this.values.slice(r*c,o*c)}return this}validate(){let e=!0,t=this.getValueSize();t-Math.floor(t)!==0&&(console.error("THREE.KeyframeTrack: Invalid value size in track.",this),e=!1);let n=this.times,s=this.values,r=n.length;r===0&&(console.error("THREE.KeyframeTrack: Track is empty.",this),e=!1);let o=null;for(let c=0;c!==r;c++){let l=n[c];if(typeof l=="number"&&isNaN(l)){console.error("THREE.KeyframeTrack: Time is not a valid number.",this,c,l),e=!1;break}if(o!==null&&o>l){console.error("THREE.KeyframeTrack: Out of order keys.",this,c,l,o),e=!1;break}o=l}if(s!==void 0&&pc(s))for(let c=0,l=s.length;c!==l;++c){let a=s[c];if(isNaN(a)){console.error("THREE.KeyframeTrack: Value is not a valid number.",this,c,a),e=!1;break}}return e}optimize(){let e=this.times.slice(),t=this.values.slice(),n=this.getValueSize(),s=this.getInterpolation()===Wi,r=e.length-1,o=1;for(let c=1;c<r;++c){let l=!1,a=e[c],u=e[c+1];if(a!==u&&(c!==1||a!==e[0]))if(s)l=!0;else{let h=c*n,f=h-n,d=h+n;for(let p=0;p!==n;++p){let y=t[h+p];if(y!==t[f+p]||y!==t[d+p]){l=!0;break}}}if(l){if(c!==o){e[o]=e[c];let h=c*n,f=o*n;for(let d=0;d!==n;++d)t[f+d]=t[h+d]}++o}}if(r>0){e[o]=e[r];for(let c=r*n,l=o*n,a=0;a!==n;++a)t[l+a]=t[c+a];++o}return o!==e.length?(this.times=e.slice(0,o),this.values=t.slice(0,o*n)):(this.times=e,this.values=t),this}clone(){let e=this.times.slice(),t=this.values.slice(),n=this.constructor,s=new n(this.name,e,t);return s.createInterpolant=this.createInterpolant,s}};nt.prototype.ValueTypeName="";nt.prototype.TimeBufferType=Float32Array;nt.prototype.ValueBufferType=Float32Array;nt.prototype.DefaultInterpolation=ji;var Kt=class extends nt{constructor(e,t,n){super(e,t,n)}};Kt.prototype.ValueTypeName="bool";Kt.prototype.ValueBufferType=Array;Kt.prototype.DefaultInterpolation=ui;Kt.prototype.InterpolantFactoryMethodLinear=void 0;Kt.prototype.InterpolantFactoryMethodSmooth=void 0;var is=class extends nt{constructor(e,t,n,s){super(e,t,n,s)}};is.prototype.ValueTypeName="color";var ss=class extends nt{constructor(e,t,n,s){super(e,t,n,s)}};ss.prototype.ValueTypeName="number";var rs=class extends hn{constructor(e,t,n,s){super(e,t,n,s)}interpolate_(e,t,n,s){let r=this.resultBuffer,o=this.sampleValues,c=this.valueSize,l=(n-t)/(s-t),a=e*c;for(let u=a+c;a!==u;a+=4)Me.slerpFlat(r,0,o,a-c,o,a,l);return r}},yi=class extends nt{constructor(e,t,n,s){super(e,t,n,s)}InterpolantFactoryMethodLinear(e){return new rs(this.times,this.values,this.getValueSize(),e)}};yi.prototype.ValueTypeName="quaternion";yi.prototype.InterpolantFactoryMethodSmooth=void 0;var Jt=class extends nt{constructor(e,t,n){super(e,t,n)}};Jt.prototype.ValueTypeName="string";Jt.prototype.ValueBufferType=Array;Jt.prototype.DefaultInterpolation=ui;Jt.prototype.InterpolantFactoryMethodLinear=void 0;Jt.prototype.InterpolantFactoryMethodSmooth=void 0;var os=class extends nt{constructor(e,t,n,s){super(e,t,n,s)}};os.prototype.ValueTypeName="vector";var as=class{constructor(e,t,n){let s=this,r=!1,o=0,c=0,l,a=[];this.onStart=void 0,this.onLoad=e,this.onProgress=t,this.onError=n,this.abortController=new AbortController,this.itemStart=function(u){c++,r===!1&&s.onStart!==void 0&&s.onStart(u,o,c),r=!0},this.itemEnd=function(u){o++,s.onProgress!==void 0&&s.onProgress(u,o,c),o===c&&(r=!1,s.onLoad!==void 0&&s.onLoad())},this.itemError=function(u){s.onError!==void 0&&s.onError(u)},this.resolveURL=function(u){return l?l(u):u},this.setURLModifier=function(u){return l=u,this},this.addHandler=function(u,h){return a.push(u,h),this},this.removeHandler=function(u){let h=a.indexOf(u);return h!==-1&&a.splice(h,2),this},this.getHandler=function(u){for(let h=0,f=a.length;h<f;h+=2){let d=a[h],p=a[h+1];if(d.global&&(d.lastIndex=0),d.test(u))return p}return null},this.abort=function(){return this.abortController.abort(),this.abortController=new AbortController,this}}},Jo=new as,ls=class{constructor(e){this.manager=e!==void 0?e:Jo,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={}}load(){}loadAsync(e,t){let n=this;return new Promise(function(s,r){n.load(e,s,t,r)})}parse(){}setCrossOrigin(e){return this.crossOrigin=e,this}setWithCredentials(e){return this.withCredentials=e,this}setPath(e){return this.path=e,this}setResourcePath(e){return this.resourcePath=e,this}setRequestHeader(e){return this.requestHeader=e,this}abort(){return this}};ls.DEFAULT_MATERIAL_NAME="__DEFAULT";var xi=class extends mi{constructor(e=-1,t=1,n=1,s=-1,r=.1,o=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=n,this.bottom=s,this.near=r,this.far=o,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,n,s,r,o){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,s=(this.top+this.bottom)/2,r=n-e,o=n+e,c=s+t,l=s-t;if(this.view!==null&&this.view.enabled){let a=(this.right-this.left)/this.view.fullWidth/this.zoom,u=(this.top-this.bottom)/this.view.fullHeight/this.zoom;r+=a*this.view.offsetX,o=r+a*this.view.width,c-=u*this.view.offsetY,l=c-u*this.view.height}this.projectionMatrix.makeOrthographic(r,o,c,l,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}};var Nr="\\[\\]\\.:\\/",mc=new RegExp("["+Nr+"]","g"),Ur="[^"+Nr+"]",gc="[^"+Nr.replace("\\.","")+"]",yc=/((?:WC+[\/:])*)/.source.replace("WC",Ur),xc=/(WCOD+)?/.source.replace("WCOD",gc),vc=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",Ur),_c=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",Ur),bc=new RegExp("^"+yc+xc+vc+_c+"$"),Mc=["material","materials","bones","map"],Mr=class{constructor(e,t,n){let s=n||be.parseTrackName(t);this._targetGroup=e,this._bindings=e.subscribe_(t,s)}getValue(e,t){this.bind();let n=this._targetGroup.nCachedObjects_,s=this._bindings[n];s!==void 0&&s.getValue(e,t)}setValue(e,t){let n=this._bindings;for(let s=this._targetGroup.nCachedObjects_,r=n.length;s!==r;++s)n[s].setValue(e,t)}bind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].bind()}unbind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].unbind()}},be=class i{constructor(e,t,n){this.path=t,this.parsedPath=n||i.parseTrackName(t),this.node=i.findNode(e,this.parsedPath.nodeName),this.rootNode=e,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(e,t,n){return e&&e.isAnimationObjectGroup?new i.Composite(e,t,n):new i(e,t,n)}static sanitizeNodeName(e){return e.replace(/\s/g,"_").replace(mc,"")}static parseTrackName(e){let t=bc.exec(e);if(t===null)throw new Error("PropertyBinding: Cannot parse trackName: "+e);let n={nodeName:t[2],objectName:t[3],objectIndex:t[4],propertyName:t[5],propertyIndex:t[6]},s=n.nodeName&&n.nodeName.lastIndexOf(".");if(s!==void 0&&s!==-1){let r=n.nodeName.substring(s+1);Mc.indexOf(r)!==-1&&(n.nodeName=n.nodeName.substring(0,s),n.objectName=r)}if(n.propertyName===null||n.propertyName.length===0)throw new Error("PropertyBinding: can not parse propertyName from trackName: "+e);return n}static findNode(e,t){if(t===void 0||t===""||t==="."||t===-1||t===e.name||t===e.uuid)return e;if(e.skeleton){let n=e.skeleton.getBoneByName(t);if(n!==void 0)return n}if(e.children){let n=function(r){for(let o=0;o<r.length;o++){let c=r[o];if(c.name===t||c.uuid===t)return c;let l=n(c.children);if(l)return l}return null},s=n(e.children);if(s)return s}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(e,t){e[t]=this.targetObject[this.propertyName]}_getValue_array(e,t){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)e[t++]=n[s]}_getValue_arrayElement(e,t){e[t]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(e,t){this.resolvedProperty.toArray(e,t)}_setValue_direct(e,t){this.targetObject[this.propertyName]=e[t]}_setValue_direct_setNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(e,t){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=e[t++]}_setValue_array_setNeedsUpdate(e,t){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=e[t++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(e,t){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=e[t++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(e,t){this.resolvedProperty[this.propertyIndex]=e[t]}_setValue_arrayElement_setNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(e,t){this.resolvedProperty.fromArray(e,t)}_setValue_fromArray_setNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(e,t){this.bind(),this.getValue(e,t)}_setValue_unbound(e,t){this.bind(),this.setValue(e,t)}bind(){let e=this.node,t=this.parsedPath,n=t.objectName,s=t.propertyName,r=t.propertyIndex;if(e||(e=i.findNode(this.rootNode,t.nodeName),this.node=e),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!e){console.warn("THREE.PropertyBinding: No target node found for track: "+this.path+".");return}if(n){let a=t.objectIndex;switch(n){case"materials":if(!e.material){console.error("THREE.PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!e.material.materials){console.error("THREE.PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}e=e.material.materials;break;case"bones":if(!e.skeleton){console.error("THREE.PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}e=e.skeleton.bones;for(let u=0;u<e.length;u++)if(e[u].name===a){a=u;break}break;case"map":if("map"in e){e=e.map;break}if(!e.material){console.error("THREE.PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!e.material.map){console.error("THREE.PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}e=e.material.map;break;default:if(e[n]===void 0){console.error("THREE.PropertyBinding: Can not bind to objectName of node undefined.",this);return}e=e[n]}if(a!==void 0){if(e[a]===void 0){console.error("THREE.PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,e);return}e=e[a]}}let o=e[s];if(o===void 0){let a=t.nodeName;console.error("THREE.PropertyBinding: Trying to update property for track: "+a+"."+s+" but it wasn't found.",e);return}let c=this.Versioning.None;this.targetObject=e,e.isMaterial===!0?c=this.Versioning.NeedsUpdate:e.isObject3D===!0&&(c=this.Versioning.MatrixWorldNeedsUpdate);let l=this.BindingType.Direct;if(r!==void 0){if(s==="morphTargetInfluences"){if(!e.geometry){console.error("THREE.PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!e.geometry.morphAttributes){console.error("THREE.PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}e.morphTargetDictionary[r]!==void 0&&(r=e.morphTargetDictionary[r])}l=this.BindingType.ArrayElement,this.resolvedProperty=o,this.propertyIndex=r}else o.fromArray!==void 0&&o.toArray!==void 0?(l=this.BindingType.HasFromToArray,this.resolvedProperty=o):Array.isArray(o)?(l=this.BindingType.EntireArray,this.resolvedProperty=o):this.propertyName=s;this.getValue=this.GetterByBindingType[l],this.setValue=this.SetterByBindingTypeAndVersioning[l][c]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};be.Composite=Mr;be.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};be.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};be.prototype.GetterByBindingType=[be.prototype._getValue_direct,be.prototype._getValue_array,be.prototype._getValue_arrayElement,be.prototype._getValue_toArray];be.prototype.SetterByBindingTypeAndVersioning=[[be.prototype._setValue_direct,be.prototype._setValue_direct_setNeedsUpdate,be.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[be.prototype._setValue_array,be.prototype._setValue_array_setNeedsUpdate,be.prototype._setValue_array_setMatrixWorldNeedsUpdate],[be.prototype._setValue_arrayElement,be.prototype._setValue_arrayElement_setNeedsUpdate,be.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[be.prototype._setValue_fromArray,be.prototype._setValue_fromArray_setNeedsUpdate,be.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var Rp=new Float32Array(1);var Vo=new ce,vi=class{constructor(e,t,n=0,s=1/0){this.ray=new Ji(e,t),this.near=n,this.far=s,this.camera=null,this.layers=new hi,this.params={Mesh:{},Line:{threshold:1},LOD:{},Points:{threshold:1},Sprite:{}}}set(e,t){this.ray.set(e,t)}setFromCamera(e,t){t.isPerspectiveCamera?(this.ray.origin.setFromMatrixPosition(t.matrixWorld),this.ray.direction.set(e.x,e.y,.5).unproject(t).sub(this.ray.origin).normalize(),this.camera=t):t.isOrthographicCamera?(this.ray.origin.set(e.x,e.y,(t.near+t.far)/(t.near-t.far)).unproject(t),this.ray.direction.set(0,0,-1).transformDirection(t.matrixWorld),this.camera=t):console.error("THREE.Raycaster: Unsupported camera type: "+t.type)}setFromXRController(e){return Vo.identity().extractRotation(e.matrixWorld),this.ray.origin.setFromMatrixPosition(e.matrixWorld),this.ray.direction.set(0,0,-1).applyMatrix4(Vo),this}intersectObject(e,t=!0,n=[]){return wr(e,this,n,t),n.sort(Go),n}intersectObjects(e,t=!0,n=[]){for(let s=0,r=e.length;s<r;s++)wr(e[s],this,n,t);return n.sort(Go),n}};function Go(i,e){return i.distance-e.distance}function wr(i,e,t,n){let s=!0;if(i.layers.test(e.layers)&&i.raycast(e,t)===!1&&(s=!1),s===!0&&n===!0){let r=i.children;for(let o=0,c=r.length;o<c;o++)wr(r[o],e,t,!0)}}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"180"}}));typeof window<"u"&&(window.__THREE__?console.warn("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="180");var wc=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,Sc=`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,Ac=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,Ec=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,Tc=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,Rc=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,Cc=`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT )
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN )
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,Pc=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,Ic=`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec3 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 ).rgb;
	}
#endif`,Lc=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,Dc=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,Nc=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,Uc=`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,Oc=`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,Fc=`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,kc=`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,zc=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,Bc=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,Vc=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,Gc=`#if defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#elif defined( USE_COLOR )
	diffuseColor.rgb *= vColor;
#endif`,Hc=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR )
	varying vec3 vColor;
#endif`,qc=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec3 vColor;
#endif`,Wc=`#if defined( USE_COLOR_ALPHA )
	vColor = vec4( 1.0 );
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec3( 1.0 );
#endif
#ifdef USE_COLOR
	vColor *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.xyz *= instanceColor.xyz;
#endif
#ifdef USE_BATCHING_COLOR
	vec3 batchingColor = getBatchingColor( getIndirectIndex( gl_DrawID ) );
	vColor.xyz *= batchingColor.xyz;
#endif`,Xc=`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
vec3 inverseTransformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( vec4( dir, 0.0 ) * matrix ).xyz );
}
mat3 transposeMat3( const in mat3 m ) {
	mat3 tmp;
	tmp[ 0 ] = vec3( m[ 0 ].x, m[ 1 ].x, m[ 2 ].x );
	tmp[ 1 ] = vec3( m[ 0 ].y, m[ 1 ].y, m[ 2 ].y );
	tmp[ 2 ] = vec3( m[ 0 ].z, m[ 1 ].z, m[ 2 ].z );
	return tmp;
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,jc=`#ifdef ENVMAP_TYPE_CUBE_UV
	#define cubeUV_minMipLevel 4.0
	#define cubeUV_minTileSize 16.0
	float getFace( vec3 direction ) {
		vec3 absDirection = abs( direction );
		float face = - 1.0;
		if ( absDirection.x > absDirection.z ) {
			if ( absDirection.x > absDirection.y )
				face = direction.x > 0.0 ? 0.0 : 3.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		} else {
			if ( absDirection.z > absDirection.y )
				face = direction.z > 0.0 ? 2.0 : 5.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		}
		return face;
	}
	vec2 getUV( vec3 direction, float face ) {
		vec2 uv;
		if ( face == 0.0 ) {
			uv = vec2( direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 1.0 ) {
			uv = vec2( - direction.x, - direction.z ) / abs( direction.y );
		} else if ( face == 2.0 ) {
			uv = vec2( - direction.x, direction.y ) / abs( direction.z );
		} else if ( face == 3.0 ) {
			uv = vec2( - direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 4.0 ) {
			uv = vec2( - direction.x, direction.z ) / abs( direction.y );
		} else {
			uv = vec2( direction.x, direction.y ) / abs( direction.z );
		}
		return 0.5 * ( uv + 1.0 );
	}
	vec3 bilinearCubeUV( sampler2D envMap, vec3 direction, float mipInt ) {
		float face = getFace( direction );
		float filterInt = max( cubeUV_minMipLevel - mipInt, 0.0 );
		mipInt = max( mipInt, cubeUV_minMipLevel );
		float faceSize = exp2( mipInt );
		highp vec2 uv = getUV( direction, face ) * ( faceSize - 2.0 ) + 1.0;
		if ( face > 2.0 ) {
			uv.y += faceSize;
			face -= 3.0;
		}
		uv.x += face * faceSize;
		uv.x += filterInt * 3.0 * cubeUV_minTileSize;
		uv.y += 4.0 * ( exp2( CUBEUV_MAX_MIP ) - faceSize );
		uv.x *= CUBEUV_TEXEL_WIDTH;
		uv.y *= CUBEUV_TEXEL_HEIGHT;
		#ifdef texture2DGradEXT
			return texture2DGradEXT( envMap, uv, vec2( 0.0 ), vec2( 0.0 ) ).rgb;
		#else
			return texture2D( envMap, uv ).rgb;
		#endif
	}
	#define cubeUV_r0 1.0
	#define cubeUV_m0 - 2.0
	#define cubeUV_r1 0.8
	#define cubeUV_m1 - 1.0
	#define cubeUV_r4 0.4
	#define cubeUV_m4 2.0
	#define cubeUV_r5 0.305
	#define cubeUV_m5 3.0
	#define cubeUV_r6 0.21
	#define cubeUV_m6 4.0
	float roughnessToMip( float roughness ) {
		float mip = 0.0;
		if ( roughness >= cubeUV_r1 ) {
			mip = ( cubeUV_r0 - roughness ) * ( cubeUV_m1 - cubeUV_m0 ) / ( cubeUV_r0 - cubeUV_r1 ) + cubeUV_m0;
		} else if ( roughness >= cubeUV_r4 ) {
			mip = ( cubeUV_r1 - roughness ) * ( cubeUV_m4 - cubeUV_m1 ) / ( cubeUV_r1 - cubeUV_r4 ) + cubeUV_m1;
		} else if ( roughness >= cubeUV_r5 ) {
			mip = ( cubeUV_r4 - roughness ) * ( cubeUV_m5 - cubeUV_m4 ) / ( cubeUV_r4 - cubeUV_r5 ) + cubeUV_m4;
		} else if ( roughness >= cubeUV_r6 ) {
			mip = ( cubeUV_r5 - roughness ) * ( cubeUV_m6 - cubeUV_m5 ) / ( cubeUV_r5 - cubeUV_r6 ) + cubeUV_m5;
		} else {
			mip = - 2.0 * log2( 1.16 * roughness );		}
		return mip;
	}
	vec4 textureCubeUV( sampler2D envMap, vec3 sampleDir, float roughness ) {
		float mip = clamp( roughnessToMip( roughness ), cubeUV_m0, CUBEUV_MAX_MIP );
		float mipF = fract( mip );
		float mipInt = floor( mip );
		vec3 color0 = bilinearCubeUV( envMap, sampleDir, mipInt );
		if ( mipF == 0.0 ) {
			return vec4( color0, 1.0 );
		} else {
			vec3 color1 = bilinearCubeUV( envMap, sampleDir, mipInt + 1.0 );
			return vec4( mix( color0, color1, mipF ), 1.0 );
		}
	}
#endif`,$c=`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
	#ifdef FLIP_SIDED
		transformedTangent = - transformedTangent;
	#endif
#endif`,Yc=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,Kc=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,Jc=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,Zc=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,Qc="gl_FragColor = linearToOutputTexel( gl_FragColor );",eu=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,tu=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * vec3( flipEnvMap * reflectVec.x, reflectVec.yz ) );
	#else
		vec4 envColor = vec4( 0.0 );
	#endif
	#ifdef ENVMAP_BLENDING_MULTIPLY
		outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_MIX )
		outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_ADD )
		outgoingLight += envColor.xyz * specularStrength * reflectivity;
	#endif
#endif`,nu=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform float flipEnvMap;
	uniform mat3 envMapRotation;
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
	#endif

#endif`,iu=`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,su=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS

		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,ru=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,ou=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,au=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,lu=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,cu=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,uu=`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,hu=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,fu=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,du=`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,pu=`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif`,mu=`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * worldNormal, 1.0 );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, roughness * roughness) );
			reflectVec = inverseTransformDirection( reflectVec, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_CUBE_UV
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
#endif`,gu=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,yu=`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,xu=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,vu=`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,_u=`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb * ( 1.0 - metalnessFactor );
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.0525 );material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = mix( min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = mix( vec3( 0.04 ), diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.0525 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.07, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,bu=`struct PhysicalMaterial {
	vec3 diffuseColor;
	float roughness;
	vec3 specularColor;
	float specularF90;
	float dispersion;
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		float v = 0.5 / ( gv + gl );
		return saturate(v);
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = material.clearcoatRoughness;
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColor;
	float f90 = material.specularF90;
	float roughness = material.roughness;
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float V = V_GGX_SmithCorrelated_Anisotropic( material.alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( material.alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transposeMat3( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float a = roughness < 0.25 ? -339.2 * r2 + 161.4 * roughness - 25.9 : -8.48 * r2 + 14.3 * roughness - 9.95;
	float b = roughness < 0.25 ? 44.0 * r2 - 23.7 * roughness + 3.26 : 1.97 * r2 - 3.27 * roughness + 0.72;
	float DG = exp( a * dotNV + b ) + ( roughness < 0.25 ? 0.0 : 0.1 * ( roughness - 0.25 ) );
	return saturate( DG * RECIPROCAL_PI );
}
vec2 DFGApprox( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	const vec4 c0 = vec4( - 1, - 0.0275, - 0.572, 0.022 );
	const vec4 c1 = vec4( 1, 0.0425, 1.04, - 0.04 );
	vec4 r = roughness * c0 + c1;
	float a004 = min( r.x * r.x, exp2( - 9.28 * dotNV ) ) * r.x + r.y;
	vec2 fab = vec2( - 1.04, 1.04 ) * a004 + r.zw;
	return fab;
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColor * t2.x + ( vec3( 1.0 ) - material.specularColor ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseColor * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
	#endif
	reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
	#endif
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.iridescence, material.iridescenceFresnel, material.roughness, singleScattering, multiScattering );
	#else
		computeMultiscattering( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.roughness, singleScattering, multiScattering );
	#endif
	vec3 totalScattering = singleScattering + multiScattering;
	vec3 diffuse = material.diffuseColor * ( 1.0 - max( max( totalScattering.r, totalScattering.g ), totalScattering.b ) );
	reflectedLight.indirectSpecular += radiance * singleScattering;
	reflectedLight.indirectSpecular += multiScattering * cosineWeightedIrradiance;
	reflectedLight.indirectDiffuse += diffuse * cosineWeightedIrradiance;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,Mu=`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		material.iridescenceFresnel = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		material.iridescenceF0 = Schlick_to_F0( material.iridescenceFresnel, 1.0, dotNVi );
	}
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,wu=`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD ) && defined( ENVMAP_TYPE_CUBE_UV )
		iblIrradiance += getIBLIrradiance( geometryNormal );
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		radiance += getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,Su=`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,Au=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,Eu=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Tu=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Ru=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,Cu=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,Pu=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,Iu=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,Lu=`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,Du=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,Nu=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,Uu=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,Ou=`#if defined( USE_MORPHCOLORS )
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,Fu=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,ku=`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,zu=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Bu=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,Vu=`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,Gu=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Hu=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,qu=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
	#endif
#endif`,Wu=`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,Xu=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,ju=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,$u=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,Yu=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,Ku=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,Ju=`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return depth * ( near - far ) - near;
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return ( near * far ) / ( ( far - near ) * depth - far );
}`,Zu=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,Qu=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,eh=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,th=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,nh=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,ih=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,sh=`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform sampler2D pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	float texture2DCompare( sampler2D depths, vec2 uv, float compare ) {
		float depth = unpackRGBAToDepth( texture2D( depths, uv ) );
		#ifdef USE_REVERSED_DEPTH_BUFFER
			return step( depth, compare );
		#else
			return step( compare, depth );
		#endif
	}
	vec2 texture2DDistribution( sampler2D shadow, vec2 uv ) {
		return unpackRGBATo2Half( texture2D( shadow, uv ) );
	}
	float VSMShadow( sampler2D shadow, vec2 uv, float compare ) {
		float occlusion = 1.0;
		vec2 distribution = texture2DDistribution( shadow, uv );
		#ifdef USE_REVERSED_DEPTH_BUFFER
			float hard_shadow = step( distribution.x, compare );
		#else
			float hard_shadow = step( compare, distribution.x );
		#endif
		if ( hard_shadow != 1.0 ) {
			float distance = compare - distribution.x;
			float variance = max( 0.00000, distribution.y * distribution.y );
			float softness_probability = variance / (variance + distance * distance );			softness_probability = clamp( ( softness_probability - 0.3 ) / ( 0.95 - 0.3 ), 0.0, 1.0 );			occlusion = clamp( max( hard_shadow, softness_probability ), 0.0, 1.0 );
		}
		return occlusion;
	}
	float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
		float shadow = 1.0;
		shadowCoord.xyz /= shadowCoord.w;
		shadowCoord.z += shadowBias;
		bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
		bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
		if ( frustumTest ) {
		#if defined( SHADOWMAP_TYPE_PCF )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx0 = - texelSize.x * shadowRadius;
			float dy0 = - texelSize.y * shadowRadius;
			float dx1 = + texelSize.x * shadowRadius;
			float dy1 = + texelSize.y * shadowRadius;
			float dx2 = dx0 / 2.0;
			float dy2 = dy0 / 2.0;
			float dx3 = dx1 / 2.0;
			float dy3 = dy1 / 2.0;
			shadow = (
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy1 ), shadowCoord.z )
			) * ( 1.0 / 17.0 );
		#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx = texelSize.x;
			float dy = texelSize.y;
			vec2 uv = shadowCoord.xy;
			vec2 f = fract( uv * shadowMapSize + 0.5 );
			uv -= f * texelSize;
			shadow = (
				texture2DCompare( shadowMap, uv, shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( dx, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( 0.0, dy ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + texelSize, shadowCoord.z ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, 0.0 ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 0.0 ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, dy ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( 0.0, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 0.0, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( texture2DCompare( shadowMap, uv + vec2( dx, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( dx, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( mix( texture2DCompare( shadowMap, uv + vec2( -dx, -dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, -dy ), shadowCoord.z ),
						  f.x ),
					 mix( texture2DCompare( shadowMap, uv + vec2( -dx, 2.0 * dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 2.0 * dy ), shadowCoord.z ),
						  f.x ),
					 f.y )
			) * ( 1.0 / 9.0 );
		#elif defined( SHADOWMAP_TYPE_VSM )
			shadow = VSMShadow( shadowMap, shadowCoord.xy, shadowCoord.z );
		#else
			shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );
		#endif
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	vec2 cubeToUV( vec3 v, float texelSizeY ) {
		vec3 absV = abs( v );
		float scaleToCube = 1.0 / max( absV.x, max( absV.y, absV.z ) );
		absV *= scaleToCube;
		v *= scaleToCube * ( 1.0 - 2.0 * texelSizeY );
		vec2 planar = v.xy;
		float almostATexel = 1.5 * texelSizeY;
		float almostOne = 1.0 - almostATexel;
		if ( absV.z >= almostOne ) {
			if ( v.z > 0.0 )
				planar.x = 4.0 - v.x;
		} else if ( absV.x >= almostOne ) {
			float signX = sign( v.x );
			planar.x = v.z * signX + 2.0 * signX;
		} else if ( absV.y >= almostOne ) {
			float signY = sign( v.y );
			planar.x = v.x + 2.0 * signY + 2.0;
			planar.y = v.z * signY - 2.0;
		}
		return vec2( 0.125, 0.25 ) * planar + vec2( 0.375, 0.75 );
	}
	float getPointShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;

		float lightToPositionLength = length( lightToPosition );
		if ( lightToPositionLength - shadowCameraFar <= 0.0 && lightToPositionLength - shadowCameraNear >= 0.0 ) {
			float dp = ( lightToPositionLength - shadowCameraNear ) / ( shadowCameraFar - shadowCameraNear );			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			vec2 texelSize = vec2( 1.0 ) / ( shadowMapSize * vec2( 4.0, 2.0 ) );
			#if defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_PCF_SOFT ) || defined( SHADOWMAP_TYPE_VSM )
				vec2 offset = vec2( - 1, 1 ) * shadowRadius * texelSize.y;
				shadow = (
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxx, texelSize.y ), dp )
				) * ( 1.0 / 9.0 );
			#else
				shadow = texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp );
			#endif
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
#endif`,rh=`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,oh=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	vec3 shadowWorldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,ah=`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,lh=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,ch=`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,uh=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,hh=`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,fh=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,dh=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,ph=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,mh=`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,gh=`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = inverseTransformDirection( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseColor, material.specularColor, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,yh=`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,xh=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,vh=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,_h=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,bh=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,Mh=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,wh=`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Sh=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Ah=`#ifdef ENVMAP_TYPE_CUBE
	uniform samplerCube envMap;
#elif defined( ENVMAP_TYPE_CUBE_UV )
	uniform sampler2D envMap;
#endif
uniform float flipEnvMap;
uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <cube_uv_reflection_fragment>
void main() {
	#ifdef ENVMAP_TYPE_CUBE
		vec4 texColor = textureCube( envMap, backgroundRotation * vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) );
	#elif defined( ENVMAP_TYPE_CUBE_UV )
		vec4 texColor = textureCubeUV( envMap, backgroundRotation * vWorldDirection, backgroundBlurriness );
	#else
		vec4 texColor = vec4( 0.0, 0.0, 0.0, 1.0 );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Eh=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Th=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Rh=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,Ch=`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,Ph=`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,Ih=`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main () {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = packDepthToRGBA( dist );
}`,Lh=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,Dh=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Nh=`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,Uh=`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,Oh=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,Fh=`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,kh=`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,zh=`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Bh=`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,Vh=`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Gh=`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,Hh=`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <packing>
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( packNormalToRGB( normal ), diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,qh=`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Wh=`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Xh=`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,jh=`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <cube_uv_reflection_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
		float sheenEnergyComp = 1.0 - 0.157 * max3( material.sheenColor );
		outgoingLight = outgoingLight * sheenEnergyComp + sheenSpecularDirect + sheenSpecularIndirect;
	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,$h=`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Yh=`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Kh=`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,Jh=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,Zh=`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Qh=`uniform vec3 color;
uniform float opacity;
#include <common>
#include <packing>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,ef=`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,tf=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,me={alphahash_fragment:wc,alphahash_pars_fragment:Sc,alphamap_fragment:Ac,alphamap_pars_fragment:Ec,alphatest_fragment:Tc,alphatest_pars_fragment:Rc,aomap_fragment:Cc,aomap_pars_fragment:Pc,batching_pars_vertex:Ic,batching_vertex:Lc,begin_vertex:Dc,beginnormal_vertex:Nc,bsdfs:Uc,iridescence_fragment:Oc,bumpmap_pars_fragment:Fc,clipping_planes_fragment:kc,clipping_planes_pars_fragment:zc,clipping_planes_pars_vertex:Bc,clipping_planes_vertex:Vc,color_fragment:Gc,color_pars_fragment:Hc,color_pars_vertex:qc,color_vertex:Wc,common:Xc,cube_uv_reflection_fragment:jc,defaultnormal_vertex:$c,displacementmap_pars_vertex:Yc,displacementmap_vertex:Kc,emissivemap_fragment:Jc,emissivemap_pars_fragment:Zc,colorspace_fragment:Qc,colorspace_pars_fragment:eu,envmap_fragment:tu,envmap_common_pars_fragment:nu,envmap_pars_fragment:iu,envmap_pars_vertex:su,envmap_physical_pars_fragment:mu,envmap_vertex:ru,fog_vertex:ou,fog_pars_vertex:au,fog_fragment:lu,fog_pars_fragment:cu,gradientmap_pars_fragment:uu,lightmap_pars_fragment:hu,lights_lambert_fragment:fu,lights_lambert_pars_fragment:du,lights_pars_begin:pu,lights_toon_fragment:gu,lights_toon_pars_fragment:yu,lights_phong_fragment:xu,lights_phong_pars_fragment:vu,lights_physical_fragment:_u,lights_physical_pars_fragment:bu,lights_fragment_begin:Mu,lights_fragment_maps:wu,lights_fragment_end:Su,logdepthbuf_fragment:Au,logdepthbuf_pars_fragment:Eu,logdepthbuf_pars_vertex:Tu,logdepthbuf_vertex:Ru,map_fragment:Cu,map_pars_fragment:Pu,map_particle_fragment:Iu,map_particle_pars_fragment:Lu,metalnessmap_fragment:Du,metalnessmap_pars_fragment:Nu,morphinstance_vertex:Uu,morphcolor_vertex:Ou,morphnormal_vertex:Fu,morphtarget_pars_vertex:ku,morphtarget_vertex:zu,normal_fragment_begin:Bu,normal_fragment_maps:Vu,normal_pars_fragment:Gu,normal_pars_vertex:Hu,normal_vertex:qu,normalmap_pars_fragment:Wu,clearcoat_normal_fragment_begin:Xu,clearcoat_normal_fragment_maps:ju,clearcoat_pars_fragment:$u,iridescence_pars_fragment:Yu,opaque_fragment:Ku,packing:Ju,premultiplied_alpha_fragment:Zu,project_vertex:Qu,dithering_fragment:eh,dithering_pars_fragment:th,roughnessmap_fragment:nh,roughnessmap_pars_fragment:ih,shadowmap_pars_fragment:sh,shadowmap_pars_vertex:rh,shadowmap_vertex:oh,shadowmask_pars_fragment:ah,skinbase_vertex:lh,skinning_pars_vertex:ch,skinning_vertex:uh,skinnormal_vertex:hh,specularmap_fragment:fh,specularmap_pars_fragment:dh,tonemapping_fragment:ph,tonemapping_pars_fragment:mh,transmission_fragment:gh,transmission_pars_fragment:yh,uv_pars_fragment:xh,uv_pars_vertex:vh,uv_vertex:_h,worldpos_vertex:bh,background_vert:Mh,background_frag:wh,backgroundCube_vert:Sh,backgroundCube_frag:Ah,cube_vert:Eh,cube_frag:Th,depth_vert:Rh,depth_frag:Ch,distanceRGBA_vert:Ph,distanceRGBA_frag:Ih,equirect_vert:Lh,equirect_frag:Dh,linedashed_vert:Nh,linedashed_frag:Uh,meshbasic_vert:Oh,meshbasic_frag:Fh,meshlambert_vert:kh,meshlambert_frag:zh,meshmatcap_vert:Bh,meshmatcap_frag:Vh,meshnormal_vert:Gh,meshnormal_frag:Hh,meshphong_vert:qh,meshphong_frag:Wh,meshphysical_vert:Xh,meshphysical_frag:jh,meshtoon_vert:$h,meshtoon_frag:Yh,points_vert:Kh,points_frag:Jh,shadow_vert:Zh,shadow_frag:Qh,sprite_vert:ef,sprite_frag:tf},Y={common:{diffuse:{value:new Pe(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new ue},alphaMap:{value:null},alphaMapTransform:{value:new ue},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new ue}},envmap:{envMap:{value:null},envMapRotation:{value:new ue},flipEnvMap:{value:-1},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new ue}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new ue}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new ue},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new ue},normalScale:{value:new Ue(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new ue},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new ue}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new ue}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new ue}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new Pe(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMap:{value:[]},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotShadowMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMap:{value:[]},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null}},points:{diffuse:{value:new Pe(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new ue},alphaTest:{value:0},uvTransform:{value:new ue}},sprite:{diffuse:{value:new Pe(16777215)},opacity:{value:1},center:{value:new Ue(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new ue},alphaMap:{value:null},alphaMapTransform:{value:new ue},alphaTest:{value:0}}},Zo={basic:{uniforms:je([Y.common,Y.specularmap,Y.envmap,Y.aomap,Y.lightmap,Y.fog]),vertexShader:me.meshbasic_vert,fragmentShader:me.meshbasic_frag},lambert:{uniforms:je([Y.common,Y.specularmap,Y.envmap,Y.aomap,Y.lightmap,Y.emissivemap,Y.bumpmap,Y.normalmap,Y.displacementmap,Y.fog,Y.lights,{emissive:{value:new Pe(0)}}]),vertexShader:me.meshlambert_vert,fragmentShader:me.meshlambert_frag},phong:{uniforms:je([Y.common,Y.specularmap,Y.envmap,Y.aomap,Y.lightmap,Y.emissivemap,Y.bumpmap,Y.normalmap,Y.displacementmap,Y.fog,Y.lights,{emissive:{value:new Pe(0)},specular:{value:new Pe(1118481)},shininess:{value:30}}]),vertexShader:me.meshphong_vert,fragmentShader:me.meshphong_frag},standard:{uniforms:je([Y.common,Y.envmap,Y.aomap,Y.lightmap,Y.emissivemap,Y.bumpmap,Y.normalmap,Y.displacementmap,Y.roughnessmap,Y.metalnessmap,Y.fog,Y.lights,{emissive:{value:new Pe(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:me.meshphysical_vert,fragmentShader:me.meshphysical_frag},toon:{uniforms:je([Y.common,Y.aomap,Y.lightmap,Y.emissivemap,Y.bumpmap,Y.normalmap,Y.displacementmap,Y.gradientmap,Y.fog,Y.lights,{emissive:{value:new Pe(0)}}]),vertexShader:me.meshtoon_vert,fragmentShader:me.meshtoon_frag},matcap:{uniforms:je([Y.common,Y.bumpmap,Y.normalmap,Y.displacementmap,Y.fog,{matcap:{value:null}}]),vertexShader:me.meshmatcap_vert,fragmentShader:me.meshmatcap_frag},points:{uniforms:je([Y.points,Y.fog]),vertexShader:me.points_vert,fragmentShader:me.points_frag},dashed:{uniforms:je([Y.common,Y.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:me.linedashed_vert,fragmentShader:me.linedashed_frag},depth:{uniforms:je([Y.common,Y.displacementmap]),vertexShader:me.depth_vert,fragmentShader:me.depth_frag},normal:{uniforms:je([Y.common,Y.bumpmap,Y.normalmap,Y.displacementmap,{opacity:{value:1}}]),vertexShader:me.meshnormal_vert,fragmentShader:me.meshnormal_frag},sprite:{uniforms:je([Y.sprite,Y.fog]),vertexShader:me.sprite_vert,fragmentShader:me.sprite_frag},background:{uniforms:{uvTransform:{value:new ue},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:me.background_vert,fragmentShader:me.background_frag},backgroundCube:{uniforms:{envMap:{value:null},flipEnvMap:{value:-1},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new ue}},vertexShader:me.backgroundCube_vert,fragmentShader:me.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:me.cube_vert,fragmentShader:me.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:me.equirect_vert,fragmentShader:me.equirect_frag},distanceRGBA:{uniforms:je([Y.common,Y.displacementmap,{referencePosition:{value:new O},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:me.distanceRGBA_vert,fragmentShader:me.distanceRGBA_frag},shadow:{uniforms:je([Y.lights,Y.fog,{color:{value:new Pe(0)},opacity:{value:1}}]),vertexShader:me.shadow_vert,fragmentShader:me.shadow_frag}};Zo.physical={uniforms:je([Zo.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new ue},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new ue},clearcoatNormalScale:{value:new Ue(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new ue},dispersion:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new ue},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new ue},sheen:{value:0},sheenColor:{value:new Pe(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new ue},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new ue},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new ue},transmissionSamplerSize:{value:new Ue},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new ue},attenuationDistance:{value:0},attenuationColor:{value:new Pe(0)},specularColor:{value:new Pe(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new ue},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new ue},anisotropyVector:{value:new Ue},anisotropyMap:{value:null},anisotropyMapTransform:{value:new ue}}]),vertexShader:me.meshphysical_vert,fragmentShader:me.meshphysical_frag};var fn=(1+Math.sqrt(5))/2,Vn=1/fn,$x=[new O(-fn,Vn,0),new O(fn,Vn,0),new O(-Vn,0,fn),new O(Vn,0,fn),new O(0,fn,-Vn),new O(0,fn,Vn),new O(-1,1,-1),new O(1,1,-1),new O(-1,1,1),new O(1,1,1)];var Yx=new Float32Array(16),Kx=new Float32Array(9),Jx=new Float32Array(4);var Zx={[Sr]:Ar,[Er]:Pr,[Rr]:Ir,[Tr]:Cr,[Ar]:Sr,[Pr]:Er,[Ir]:Rr,[Cr]:Tr};var we=Object.freeze({ROT:.006,TAP_PX:10,TAP_MS:350,DOUBLE_MS:320,DOUBLE_PX:30,HOLD_MS:550,SAMPLE_MS:80,STOPPED_MS:60,TAU:.35,T_END:3,FLY_MS:800,WHEEL:.0015,PINCH_WHEEL:.01,WHEEL_GAP_MS:250,KEY_PX:40,KEY_TURN:.06,KEY_ZOOM:1.18,PINCH_ON:.12,TWIST_ON:.22,RELEASE_PX:24}),_i=(i,e,t)=>Math.max(e,Math.min(t,i));function Or(i,e){let t=(i-e)%(2*Math.PI);return t>Math.PI&&(t-=2*Math.PI),t<=-Math.PI&&(t+=2*Math.PI),t}function Fr(i,e){return{x:(i.x+e.x)/2,y:(i.y+e.y)/2,d:Math.hypot(e.x-i.x,e.y-i.y),a:Math.atan2(e.y-i.y,e.x-i.x)}}function Qo(i,e=we.TAU){let t=Math.exp(-i/e);return{k:e*(1-t),e:t}}function ea(i){if(i.ctrlKey)return"pinch";if(i.deltaMode)return"wheel";if(i.deltaX)return"pan";let e=Math.abs(i.deltaY);if(!e)return"pan";if(e>=50&&Number.isInteger(e))return"wheel";let t=e/4.000244140625;return Math.abs(t-Math.round(t))<1e-6?"wheel":"pan"}function ta(i,e,t,n){let s={yaw:n.yaw,pitch:n.pitch,far:n.far},r={...s,on:"body"},o=n.home??"all",c=new i.Vector3,l=new i.Vector3,a=new i.Vector3,u=new i.Vector3,h=new i.Vector3,f=new i.Vector3,d=new i.Raycaster;o==="face"&&Object.assign(r,{on:"head",far:n.face??.75});let p={yaw:r.yaw,pitch:r.pitch,far:r.far},y=n.near??.16,_=n.most??9,w=n.up??0,R=n.floor??.05,L=matchMedia("(prefers-reduced-motion: reduce)"),A=1,M=1,b=!0,T=n.far,S=0,g=()=>n.fit?.(A/M)??1,x=()=>Math.max(n.face??.75,Math.max(.29/Math.max(.2,1-2*w/M),.24*M/A)/Math.tan(t.fov*Math.PI/360)/g()),m=(z,W)=>{p.yaw=r.yaw+=z,p.pitch=r.pitch=_i(r.pitch+W,-1.3,1.5),S=0},v=()=>2*r.far*g()*Math.tan(t.fov*Math.PI/360)/M,C=()=>{c.clampLength(0,n.reach??2.5),l.copy(c),p.far=r.far,S=0},E=(z,W)=>{let K=v();c.addScaledVector(h,-z*K).addScaledVector(f,W*K),C()},I=(z,W,K)=>{let de=r.far;r.far=_i(de*z,y,_),z=r.far/de;let ae=e.getBoundingClientRect(),oe=v()/z,$=W===void 0?0:W-ae.left-ae.width/2,ie=K===void 0?0:K-ae.top-ae.height/2+w;c.addScaledVector(h,$*oe*(1-z)).addScaledVector(f,-ie*oe*(1-z)),C()},D=z=>{r.on!==z&&(r.on=z,j.on?.(z))},U=()=>r.on==="head"?n.head():n.body();function B(z){q=null;let W=u.clone();D(z==="face"&&n.head?"head":"body"),a.copy(U()),c.copy(W).sub(a),l.set(0,0,0),Object.assign(p,z==="face"?{yaw:r.yaw,pitch:_i(r.pitch,-.15,.25),far:x()}:{...s,yaw:s.yaw+2*Math.PI*Math.round((r.yaw-s.yaw)/(2*Math.PI))}),S=1}function F(z,W){let K=e.getBoundingClientRect();d.setFromCamera(new i.Vector2((z-K.left)/K.width*2-1,1-(W-K.top)/K.height*2),t);let de=n.pick?.().filter(Boolean)??[];for(let ge of de)ge.geometry?.computeBoundingSphere?.();let oe=d.intersectObjects(de,!1)[0]?.point,$=n.head?.(),ie=n.headSize??.2;if($&&(!oe||oe.distanceTo($)>ie)){let ge=d.ray.closestPointToPoint($,new i.Vector3);ge.distanceTo($)<.14&&(!oe||ge.distanceTo(t.position)<oe.distanceTo(t.position))&&(oe=ge)}if(!oe)return B(o);let le=u.clone();D($&&oe.distanceTo($)<ie?"head":"body"),a.copy(U()),c.copy(le).sub(a),l.copy(oe).sub(a),Object.assign(p,{yaw:r.yaw,pitch:r.pitch,far:Math.min(r.far,r.on==="head"?x():1.6)}),S=1}let P=new Map,N=null,V=null,G=0,q=null,k={t:-1e9},X=z=>{let W=e.getBoundingClientRect();return{x:z.clientX,y:z.clientY,r:W}},H=()=>{q=null},J=(z,W,K,de=0)=>{N.samples.push({t:z,k:W,x:K,y:de}),N.samples.length>40&&N.samples.shift()};function Q(z){let W=N.samples,K=W.at(-1);if(L.matches||W.length<2||z-K.t>we.STOPPED_MS)return;let de=W.filter(ie=>ie.t>=K.t-we.SAMPLE_MS),ae=Math.max(16,K.t-de[0].t+16)/1e3,oe={turn:[0,0],move:[0,0],zoom:[0,0],twist:[0,0],t:0};for(let ie of de)oe[ie.k][0]+=ie.x/ae,oe[ie.k][1]+=ie.y/ae;let $=(ie,le,ge)=>{let Ee=Math.hypot(...oe[ie]);oe[ie]=Ee<le?[0,0]:oe[ie].map(Ce=>Ce*Math.min(1,ge/Ee))};$("turn",.3,5),$("move",60,2400),$("zoom",.4,3),$("twist",.3,4),oe.at=[N.x,N.y],q=oe}function Re(){let[z,W]=[...P.values()],K=Fr(z,W);N={mode:"two",t:K,first:K,d:K.d,a:K.a,zoom:!1,twist:!1,samples:[]}}e.addEventListener("pointerdown",z=>{if(z.pointerType==="mouse"&&z.button>2)return;H(),S=0,p.yaw=r.yaw,e.setPointerCapture(z.pointerId);let W=X(z);P.set(z.pointerId,{x:W.x,y:W.y,x0:W.x,y0:W.y,t:z.timeStamp,slides:z.pointerType==="mouse"&&(z.button>0||z.shiftKey||z.ctrlKey)}),P.size===1?N={mode:"wait",samples:[]}:P.size===2&&Re()}),e.addEventListener("pointermove",z=>{let W=P.get(z.pointerId);if(!W||!N)return;let K=z.clientX-W.x,de=z.clientY-W.y;if(W.x=z.clientX,W.y=z.clientY,N.mode==="wait"){if(Math.hypot(W.x-W.x0,W.y-W.y0)<we.TAP_PX)return;N.mode=W.slides?"move":z.pointerType==="mouse"||(n.one?.()??!0)?"turn":"page",K=W.x-W.x0,de=W.y-W.y0}if(N.mode==="turn"?(m(-K*we.ROT,de*we.ROT),J(z.timeStamp,"turn",-K*we.ROT,de*we.ROT)):N.mode==="move"&&(E(K,de),J(z.timeStamp,"move",K,de)),N.mode!=="two"||P.size!==2)return;let[ae,oe]=[...P.values()],$=Fr(ae,oe);if(E($.x-N.t.x,$.y-N.t.y),J(z.timeStamp,"move",$.x-N.t.x,$.y-N.t.y),Math.abs(Math.log(Math.max(1,$.d)/Math.max(1,N.first.d)))>we.PINCH_ON&&(N.zoom=!0),Math.abs(Or($.a,N.first.a))>we.TWIST_ON&&(N.twist=!0),N.zoom){let ie=N.d/Math.max(1,$.d);I(ie,$.x,$.y),J(z.timeStamp,"zoom",Math.log(ie)),N.d=$.d}if(N.twist){let ie=Or($.a,N.a);m(ie,0),J(z.timeStamp,"twist",ie),N.a=$.a}N.t=$,N.x=$.x,N.y=$.y});let ee=z=>{let W=P.get(z.pointerId);if(!W||(P.delete(z.pointerId),!N))return;if(P.size){N.mode==="two"&&(Q(z.timeStamp),N.kept=q,q=null,N.mode="done",N.t1=z.timeStamp);return}let K=N;if(N=null,z.type!=="pointerup")return;if(K.mode==="done"){z.timeStamp-K.t1<120&&(q=K.kept??null);return}if(K.mode==="turn"||K.mode==="move"){N=K,Q(z.timeStamp),N=null;return}if(K.mode!=="wait"||z.button>0||z.timeStamp-W.t>we.HOLD_MS){V=null;return}let de=z.clientX,ae=z.clientY;V&&z.timeStamp-V.t<we.DOUBLE_MS&&Math.hypot(de-V.x,ae-V.y)<we.DOUBLE_PX?(clearTimeout(G),V=null,F(de,ae)):(V={t:z.timeStamp,x:de,y:ae},n.tap&&(clearTimeout(G),G=setTimeout(()=>n.tap(de,ae),we.DOUBLE_MS+10)))};e.addEventListener("pointerup",ee),e.addEventListener("pointercancel",ee),e.addEventListener("contextmenu",z=>z.preventDefault()),e.addEventListener("wheel",z=>{z.preventDefault(),H();let W=performance.now(),K=z.deltaMode===1?33:z.deltaMode===2?800:1;W-k.t>we.WHEEL_GAP_MS?k.kind=ea(z):z.ctrlKey&&(k.kind="pinch"),k.t=W,k.kind==="pan"?E(-z.deltaX*K,-z.deltaY*K):I(Math.exp(_i(z.deltaY*K*(k.kind==="pinch"?we.PINCH_WHEEL:we.WHEEL),-.4,.4)),z.clientX,z.clientY)},{passive:!1});let se=null;e.addEventListener("gesturestart",z=>{z.preventDefault(),P.size||(se={k:1,a:0})}),e.addEventListener("gesturechange",z=>{z.preventDefault(),!(!se||P.size)&&(I(se.k/Math.max(.01,z.scale),z.clientX,z.clientY),m((z.rotation-se.a)*Math.PI/180,0),se={k:z.scale,a:z.rotation})}),e.addEventListener("gestureend",()=>{se=null}),e.tabIndex=0,e.addEventListener("keydown",z=>{if(z.ctrlKey||z.metaKey||z.altKey)return;let W=z.key.length===1?z.key.toLowerCase():z.key,K={ArrowUp:[0,1],w:[0,1],ArrowDown:[0,-1],s:[0,-1],ArrowLeft:[1,0],a:[1,0],ArrowRight:[-1,0],d:[-1,0]}[W];if(H(),K&&z.shiftKey)m(K[0]*we.KEY_TURN*2,K[1]*we.KEY_TURN*2);else if(K)E(K[0]*we.KEY_PX,K[1]*we.KEY_PX);else if(W==="q"||W==="e")m((W==="q"?1:-1)*we.KEY_TURN*2,0);else if(W==="+"||W==="=")I(1/we.KEY_ZOOM);else if(W==="-"||W==="_")I(we.KEY_ZOOM);else if(W==="0")B(o);else if(W==="f"&&n.head)B("face");else return W==="Escape"?(S=0,e.blur()):void 0;z.preventDefault()});function ne(z,W,K){A=W,M=K;let de=U(),ae=b?1:1-Math.exp(-z*(r.on==="head"?9:4));if(a.lerp(de,ae),b=!1,q){let{k:$,e:ie}=Qo(z),le=q;m((le.turn[0]+le.twist[0])*$,le.turn[1]*$),(le.move[0]||le.move[1])&&E(le.move[0]*$,le.move[1]*$),le.zoom[0]&&I(Math.exp(le.zoom[0]*$),...le.at);for(let ge of["turn","move","zoom","twist"])le[ge]=le[ge].map(Ee=>Ee*ie);(le.t+=z)>1.6&&(q=null)}if(S){let $=L.matches?1:1-Math.exp(-z*7);c.lerp(l,$);for(let ie of["yaw","pitch","far"])r[ie]+=(p[ie]-r[ie])*$;c.distanceTo(l)<.001&&Math.abs(p.far-r.far)<.001&&(c.copy(l),S=0)}u.copy(a).add(c),u.y=Math.max(.02,u.y),T=r.far*g();let oe=Math.cos(r.pitch);t.position.set(u.x+T*oe*Math.cos(r.yaw),u.y+T*Math.sin(r.pitch),u.z-T*oe*Math.sin(r.yaw)),t.position.y<R&&(t.position.y=R),t.lookAt(u),w&&t.setViewOffset(A,M,0,w,A,M),t.updateMatrixWorld(),h.setFromMatrixColumn(t.matrixWorld,0),f.setFromMatrixColumn(t.matrixWorld,1)}let j={view:r,draw:ne,show:B,pivot:u,setView({yaw:z,pitch:W,far:K}){q=null,S=0,D("body"),c.set(0,0,0),l.set(0,0,0),Object.assign(p,{yaw:z,pitch:W,far:K}),Object.assign(r,p),b=!0},get many(){return P.size>1},again(){b=!0}};return j}var ye=(i,e)=>[i[0]+e[0],i[1]+e[1],i[2]+e[2]],$e=(i,e)=>[i[0]-e[0],i[1]-e[1],i[2]-e[2]],ve=(i,e)=>[i[0]*e,i[1]*e,i[2]*e],xe=(i,e)=>i[0]*e[0]+i[1]*e[1]+i[2]*e[2],Oe=(i,e)=>[i[1]*e[2]-i[2]*e[1],i[2]*e[0]-i[0]*e[2],i[0]*e[1]-i[1]*e[0]],us=i=>Math.sqrt(xe(i,i)),Zt=i=>{let e=us(i);return e>1e-12?ve(i,1/e):[0,1,0]},Gn=(i,e)=>[xe(i[0],e),xe(i[1],e),xe(i[2],e)],na=(i,e)=>ye(ye(ve(i[0],e[0]),ve(i[1],e[1])),ve(i[2],e[2])),Te=(i,e,t)=>i<e?e:i>t?t:i,bi=[[1,0,0],[0,1,0],[0,0,1]];function Hn(i,e,t){let n=Math.sin(t),s=Math.cos(t),r=(e+1)%3,o=(e+2)%3;return i.map(c=>{let l=[...c];return l[r]=s*c[r]+n*c[o],l[o]=s*c[o]-n*c[r],l})}var ia=([i,e,t,n])=>[[1-2*(t*t+n*n),2*(e*t-i*n),2*(e*n+i*t)],[2*(e*t+i*n),1-2*(e*e+n*n),2*(t*n-i*e)],[2*(e*n-i*t),2*(t*n+i*e),1-2*(e*e+t*t)]];function kr(i,e,t,n){let s=$e(e,i),r=$e(n,t),o=$e(i,t),c=xe(s,s),l=xe(r,r),a=xe(r,o),u=xe(s,o),h=xe(s,r),f=c*l-h*h,d=f>1e-10*c*l+1e-18?Te((h*a-u*l)/f,0,1):.5,p=l>1e-14?(h*d+a)/l:0;return p>=0&&p<=1||(p=Te(p,0,1),d=c>1e-14?Te((h*p-u)/c,0,1):0),[ye(i,ve(s,d)),ye(t,ve(r,p))]}var Se=17,Ze=31,Ve=Ze+6,Ie=2*Ze,dn=Object.freeze({pelvis:0,chest:1,upper:2,fore:3,palm:4,finger:5,finger2:6,thumb:7,upperLeft:8,foreLeft:9,thigh:10,shank:11,foot:12,thighLeft:13,shankLeft:14,footLeft:15,head:16}),Mi=Object.freeze({spine:0,arm:3,hand:10,armLeft:13,leg:17,legLeft:23,neck:29}),gt=.082,Xn=.88+gt,Lt=[-.055,.16],jn=.044,mt=74,hs=-.049,sf=.957,It=180/Math.PI,qn=i=>i/It,sa=[[-60,175],[-50,130],[-130,130],[0,145]],ra=[[-20,125],[-28,45],[-45,40],[-3,142],[-50,30],[-18,30]],rf=[[-25,75],[-32,32],[-35,35],...sa,[-85,80],[-65,75],[-30,20],[-50,60],[-50,60],[-50,60],...sa,...ra,...ra,[-45,55],[-65,65]],Br=[["right upper arm",2,[-.006,-.16,.025],[-.012,-.2785,.041],.04],["right forearm",3,[0,-.03,0],[.003,-.216,.008],.031],["right hand",4,[-.008,-.03,.004],[-.01,-.074,.004],.016],["right hand",5,[0,0,0],[0,-.065,-.01],.0085],["right hand",6,[0,0,0],[0,-.065,-.01],.0085],["left upper arm",8,[-.006,-.16,-.025],[-.012,-.2785,-.041],.04],["left forearm",9,[0,-.03,0],[.003,-.216,-.008],.031],["left hand",9,[-.005,-.265,-.01],[-.005,-.385,-.004],.016],["trunk",1,[0,.03,-.06],[0,.03,.06],.105],["trunk",1,[.01,.25,-.09],[.01,.25,.09],.1],["trunk",0,[0,.02,-.07],[0,.02,.07],.11],["head",16,[.005,.09,0],[.015,.16,0],.09],["right thigh",10,[0,-.1,0],[-.00554,-.45278,0],.066],["right shank",11,[0,-.03,0],[.00554,-.36,0],.048],["right foot",12,[-.02,-.045,0],[.12,-.055,0],.03],["left thigh",13,[0,-.1,0],[-.00554,-.45278,0],.066],["left shank",14,[0,-.03,0],[.00554,-.36,0],.048],["left foot",15,[-.02,-.045,0],[.12,-.055,0],.03]],Wn=(i,e)=>[Math.cos(e)*Math.sin(i),-Math.cos(e)*Math.cos(i),Math.sin(e)],of=[[.17,.95,.25],[-.15,.62,.77],[-.45,.05,.89],[-.62,-.62,.35],[-.45,-.88,-.05],[0,-.98,-.21],[.52,-.6,-.61],[.71,0,-.7],[.65,.65,-.39]],af=[[0,5,-65,75],[0,45,-78,72],[0,88,-88,65],[45,0,-58,75],[90,0,-45,70],[90,-35,-36,60],[90,45,-65,65],[120,25,-55,55],[165,0,-46,49],[-45,10,-45,78],[0,120,-88,40]],zr=i=>i-2*Math.PI*Math.round(i/(2*Math.PI));function lf(i,e){let t=Oe(i,e),n=1/Math.max(1+xe(i,e),1e-6),s=[[0,-t[2],t[1]],[t[2],0,-t[0]],[-t[1],t[0],0]],r=xe(t,t);return[0,1,2].map(o=>[0,1,2].map(c=>+(o===c)+s[o][c]+n*(t[o]*t[c]-(o===c?r:0))))}function cf(){let i=Wn(50/It,30/It),e=Zt($e([0,1,0],ve(i,i[1]))),t=Oe(i,e),n=a=>[Math.atan2(xe(a,t),xe(a,e)),Math.acos(Te(xe(a,i),-1,1))],s=(a,u,h)=>{let f=Hn(Hn(Hn(bi,2,a),0,-u),1,h),d=[-f[0][1],-f[1][1],-f[2][1]],p=Gn(lf(i,d),e),y=[f[0][0],f[1][0],f[2][0]];return Math.atan2(xe(Oe(p,y),ve(d,-1)),xe(p,y))},r=of.map(a=>n(Zt(a))).sort((a,u)=>a[0]-u[0]),o=af.map(([a,u,h,f])=>{let d=s(a/It,u/It,0);return{way:Wn(a/It,u/It),lo:d+h/It,hi:d+f/It}}),c=o[0].lo,l=a=>{let u=Wn(a[0],a[1]),[h,f]=n(u),d=r.length,p=Math.max(0,r.findIndex(g=>g[0]>h)),y=r[(p+d-1)%d],_=r[p],w=2*Math.PI,R=g=>(g%w+w)%w,L=y[1]+Te(R(h-y[0])/R(_[0]-y[0]),0,1)*(_[1]-y[1]),A=1e-12,M=0,b=0;for(let g of o){let x=Math.exp((xe(u,g.way)-1)/.1),m=zr(g.lo-c);A+=x,M+=x*m,b+=x*(m+g.hi-g.lo)}M/=A,b/=A;let T=zr(s(a[0],a[1],a[2])-c-.5*(M+b)),S=.5*(b-M);return[f-L,-S-T,T-S]};return{mid:i,e1:e,e2:t,edge:r,base:c,ways:o.map(a=>{let u=zr(a.lo-c);return{way:a.way,lo:u,hi:u+a.hi-a.lo}}),past:l}}function oa(){let i=sf,e=[],t=[],n=[],s=S=>S+gt,r=(S,g,x)=>[S[0]+x,S[1]-g,S[2]],o=(S,g,x,m,v)=>{let C=x*mt;e.push({parent:S,rest:g,at:S<0?g:$e(g,e[S].rest),m:C,c:$e(m,g),i:v.map(E=>C*E*E)})},c=[0,s(.88),0],l=S=>[-.009,s(1.346+hs),S*.184],a=S=>[-.021,s(1.346+hs-.291*i),S*.225],u=[-.018,s(1.346+hs-.538*i),.235];o(-1,c,.142,r(c,-.03,-.005),[.09,.1,.09]),o(0,[-.02,s(1),0],.356,r(c,-.279,.002),[.151,.115,.151]),o(1,l(1),.027,r(l(1),.135*i,-.006),[.088*i,.03,.088*i]),o(2,a(1),.0172,r(a(1),.0965,.003),[.064,.025,.064]),o(3,u,.0058-3*9e-4,r(u,.05,-.012),[.03,.028,.036]);for(let S of[[u[0]+.006,u[1]-.08,u[2]+.004],[u[0]-.03,u[1]-.078,u[2]+.004],[u[0]-.011,u[1]-.066,u[2]-.042]])o(4,S,9e-4,r(S,.034,0),[.022,.01,.022]);o(1,l(-1),.027,r(l(-1),.135*i,-.006),[.088*i,.03,.088*i]),o(8,a(-1),.023,r(a(-1),.156*i,.005),[.112*i,.025,.112*i]);for(let S of[1,-1]){let g=e.length,x=[0,s(.88),S*.09353],m=[-.00554,s(.42722),S*.086],v=[0,s(0),S*.0772];o(0,x,.1,r(x,.2,-.003),[.132,.055,.132]),o(g,m,.046,r(m,.19,.003),[.124,.035,.124]),o(g+1,v,.014,r(v,.033,.047),[.035,.067,.067])}let h=[0,s(.88+.552+hs),0];o(1,h,.082,r(h,-.107,.012),[.092,.075,.092]);let f=(mt/80)**.7,d=(S,g,x,m,v,C,E,I,D)=>{let U=qn(v),B=qn(C),F=rf[n.length];t.push({name:S,body:g,axis:x,sign:m}),n.push({lo:U,hi:B,lim:[qn(F[0]),qn(F[1])],r0:I,best:[U+.45*(B-U),U+.55*(B-U)],peak:E.map((P,N)=>P*f/I[N]),damp:D,stop:15*Math.max(...E)})},p=(S,g)=>{d("shoulder flexion",g,2,1,-45,165,[75,70],[.036,.036],.5),d("shoulder abduction",g,0,-S,-35,100,[60,60],[.036,.036],.5),d("shoulder rotation in",g,1,S,-70,80,[40,30],[.025,.022],.3),d("elbow flexion",g+1,2,1,2,145,[62,48],[.032,.025],.3)};d("spine flexion",1,2,-1,-20,70,[150,320],[.07,.06],6),d("spine side bend right",1,0,1,-30,30,[150,150],[.08,.08],5),d("spine twist left",1,1,1,-40,40,[90,90],[.06,.06],4),p(1,2),d("forearm pronation",3,1,1,-85,85,[9,9],[.01,.01],.08),d("wrist flexion",4,0,1,-65,75,[11,8],[.015,.013],.06),d("wrist to thumb side",4,2,1,-30,22,[10,10],[.018,.018],.06),d("index flexion",5,0,1,-50,60,[2.4,.9],[.01,.008],.006),d("middle flexion",6,0,1,-50,60,[2.4,.9],[.01,.008],.006),d("thumb flexion",7,0,-1,-50,60,[4,1.5],[.011,.009],.008),p(-1,8);for(let[S,g]of[[1,10],[-1,13]])d("hip flexion",g,2,1,-25,125,[240,340],[.052,.062],4),d("hip abduction",g,0,-S,-28,45,[150,150],[.052,.052],3),d("hip rotation in",g,1,S,-45,40,[60,60],[.03,.03],1.5),d("knee flexion",g+1,2,-1,-3,145,[170,300],[.036,.044],2),d("ankle toes up",g+2,2,1,-50,35,[90,240],[.038,.047],1.5),d("ankle sole in",g+2,0,S,-28,28,[55,55],[.03,.03],.8);d("neck flexion",16,2,-1,-45,55,[25,42],[.035,.035],.6),d("neck twist left",16,1,1,-65,65,[15,15],[.03,.03],.4);let y=[],_=(S,g,x,m,v)=>y.push({body:S,a:g,b:x,r:m,zone:v});for(let[S,g,x]of[[0,5,-1],[1,6,-1],[2,7,1]]){let m=g===7?.048:.042,v=.036,C=Math.cos(qn(38)),E=Math.sin(qn(38)),I=[0,-m,0];_(g,[0,-.004,0],I,.0085,2*S),_(g,I,[0,-m-v*C,x*v*E],.0085,2*S+1)}_(4,[.01,-.018,.004],[.004,-.074,.004],.013,6),_(4,[-.026,-.018,.004],[-.03,-.072,.004],.013,6),_(3,[0,-.03,0],[.003,-.216,.008],.031,7),_(2,[0,-.05,.01],[-.012,-.2785,.041],.04,8),_(1,[0,.03,-.06],[0,.03,.06],.105,9),_(1,[.01,.25,-.09],[.01,.25,.09],.1,9),_(0,[0,.02,-.07],[0,.02,.07],.11,9);for(let S of[10,13])_(S,[0,-.05,0],[-.00554,-.45278,0],.066,10),_(S+1,[0,0,0],[.00554,-.36,0],.048,10);_(16,[.005,.09,0],[.015,.16,0],.09,9),_(8,[0,-.05,-.01],[-.012,-.2785,-.041],.04,11),_(9,[0,-.03,0],[.003,-.216,-.008],.031,11),_(9,[-.005,-.265,-.01],[-.005,-.385,-.004],.016,11);let w=S=>/^left.*(arm|hand)/.test(S)?11:/hand/.test(S)?6:/forearm/.test(S)?7:/upper/.test(S)?8:/trunk|head/.test(S)?9:10,R=Br.map(([S,g,x,m,v])=>({body:g,a:x,b:m,r:v,zone:w(S)})),L=-1,A=Array(Se).fill(0),M=Array(Se).fill(0),b=Array(Ve).fill(L);for(let S=1;S<6;S++)b[S]=S-1;M[0]=6,t.forEach((S,g)=>{let x=g+6;if(M[S.body])b[x]=x-1;else{A[S.body]=x;let m=e[S.body].parent;b[x]=A[m]+M[m]-1}M[S.body]++});let T=b.map((S,g)=>{let x=[];for(let m=b[g];m>=0;m=b[m])x.push(m);return x});return{links:e,hinges:t,pairs:n,caps:y,parts:R,own:uf(R,e),first:A,count:M,parent:b,up:T,size:1,weight:1,slow:1,couple:[[1,0,.4],[2,0,.4],[2,1,.3],[9,8,.5],[30,29,.3]],shoulder:cf(),tissue:[.008,.21,.02],armStop:[1e3,500]}}function uf(i,e){let t=[],n=r=>/upper/.test(r)?1:/fore/.test(r)?2:/hand/.test(r)?3:r==="trunk"?4:r==="head"?5:/thigh/.test(r)?6:/shank/.test(r)?7:8,s=r=>/^right/.test(r)?1:/^left/.test(r)?2:0;for(let r=0;r<i.length;r++)for(let o=r+1;o<i.length;o++){let c=Br[r][0],l=Br[o][0],a=n(c),u=n(l),h=s(c)&&s(c)===s(l);if(c===l||h&&a<=3&&u<=3&&!(a===1&&u===3)||a===4&&(u===5||u===6)||h&&a>=6&&u>=6&&!(a===6&&u===8))continue;let f=(w,R)=>ye(e[w.body].rest,w[R]),d=i[r],p=i[o],[y,_]=kr(f(d,"a"),f(d,"b"),f(p,"a"),f(p,"b"));t.push([r,o,Math.min(us($e(y,_))-d.r-p.r-.004,0)])}return t}var hf={},aa=(i,e)=>hf[i.split("?")[0].split("/").pop()]??new URL(i,e);var ff=import.meta.url;var gs=32;var Hr=(i,e=0,t=1)=>Math.min(t,Math.max(e,i)),Dt,df=async i=>{let e=await fetch(aa(i,ff));if(!e.ok)throw Error("hands");return e},ha=async()=>{Dt??=await(await df("hand-frames.json?v=1")).json()};var wi=i=>new O(...i),ps=new ce().makeScale(1,1,-1),Vr=[],la=new ce,fs=new ce,ds=new Me,ca=new Me,pf=new O(1,1,1),ua=new O;function Gr(i,e,t){let n=t.elements;for(let s=0;s<3;s++)i.set([n[s],n[4+s],n[8+s],n[12+s]],e+4*s)}function fa(i,e,t,n,s,r){for(let o=0;o<16;o++){let c=Vr[o+16*n]??=new ce,l=Dt[o-1];if(!o)c.identity();else{let a=l.r;c.set(a[0],a[1],a[2],l.at[0]*r,a[3],a[4],a[5],l.at[1]*r,a[6],a[7],a[8],l.at[2]*r,0,0,0,1),n&&c.premultiply(ps).multiply(ps)}c.elements[12]+=s[0],c.elements[13]+=s[1],c.elements[14]+=s[2]}for(let o=0;o<16;o++){let c=Vr[o+16*n],l=la.copy(c).invert();if(Gr(i,e+12*o,fs.multiplyMatrices(t[o],l)),!o){Gr(i,e+192,fs);continue}let a=o%3===1?0:o-1,u=new ce().multiplyMatrices(t[a],la.copy(Vr[a+16*n]).invert());ds.setFromRotationMatrix(u),ca.setFromRotationMatrix(fs),ds.slerp(ca,.5),ua.setFromMatrixPosition(c).negate().applyQuaternion(ds).add(wi([t[o].elements[12],t[o].elements[13],t[o].elements[14]])),Gr(i,e+192+12*o,fs.compose(ua,ds,pf))}}var pn=Math.PI/180,mf=(i,e)=>i.multiply(new ce().makeRotationX(e)),gf=new ce,yf=(i,e)=>{let{at:t,r:n}=Dt[i];return new ce().set(n[0],n[1],n[2],t[0]*e,n[3],n[4],n[5],t[1]*e,n[6],n[7],n[8],t[2]*e,0,0,0,1)};function ms(i,e,t,n=0){let s=[],r=gf;for(let o=0;o<3;o++){let c=yf(3*i+o,e);r=r.clone().multiply(o?new ce().makeTranslation(0,-Dt[3*i+o-1].long*e,0):c),!o&&n&&r.multiply(new ce().makeRotationZ(n)),mf(r,t[o]),s.push(r)}return s}var xf=i=>{let e=26*pn+.3*Math.max(0,i-17.5*pn),t=.6*e;return[i-.495*e-.2*t,e,t]},da=[0,1,2,3].map(i=>[24+5*i,31+3*i,11+i].map(e=>e*pn)),$n=[18,8,10].map(i=>i*pn),qr=-9*pn,vf=[-25,-40,-8].map(i=>i*pn),_f=[60,40,75].map(i=>i*pn),Xr=(i,[e,t,n])=>ms(4,i,[e,$n[1]+.7*n,$n[2]+n],t),Wr=(i,e)=>new O(0,-e,0).applyMatrix4(i);function bf(i,e,t){let n=[0,1,2,3].flatMap(s=>[{a:wi(Dt[3*s].at).multiplyScalar(.1*t),b:wi(Dt[3*s].at).multiplyScalar(t),n:new O(0,0,-1),x:new O(1,0,0),r:.012*t},...[1,2,3].map(r=>{let o=e[3*s+r],c=Dt[3*s+r-1];return{a:Wr(o,0),b:Wr(o,c.long*t),n:new O(0,0,-1).transformDirection(o),x:new O(1,0,0).transformDirection(o),r:c.thick*t}})]);for(let s=0;s<3;s++){let r=1e9,o=null;for(let l of n){let a=l.b.clone().sub(l.a),u=Hr(i.clone().sub(l.a).dot(a)/a.lengthSq()),h=i.clone().sub(l.a).addScaledVector(a,-u),f=h.length()-l.r;f<r&&Math.abs(h.dot(l.x))<l.r+.012*t&&(r=f,o={l,w:h})}if(!o)break;let c=o.l.r+Dt[14].thick*t-o.w.dot(o.l.n);if(c<=0)break;i.addScaledVector(o.l.n,c)}return i}function Mf(i,e){let t=[$n[0],0,0],n=s=>Wr(Xr(e,s)[2],Dt[14].long*e);for(let s=0;s<7;s++){let r=n(t),o=i.clone().sub(r);if(o.lengthSq()<1e-8)break;let c=[0,1,2].map(h=>{let f=[...t];return f[h]+=.02,n(f).sub(r).multiplyScalar(50)}),l=1e-5*e*e,a=new ue().set(...c.flatMap((h,f)=>c.map((d,p)=>h.dot(d)+(f===p?l:0)))),u=wi(c.map(h=>h.dot(o))).applyMatrix3(a.invert());t.forEach((h,f)=>{t[f]=Hr(h+Hr(u.getComponent(f),-.6,.6),vf[f],_f[f])})}return t}function pa(i,e,t,n,s,r=1){let o=(a,u)=>a+(u-a)*r,c=[new ce],l=[new ce];for(let a=0;a<4;a++){let u=xf(a?t:e);c.push(...ms(a,i,da[a].map((h,f)=>o(h,u[f])))),l.push(...ms(a,i,u))}c.push(...Xr(i,r>0?Mf(bf(wi(n).sub(s),l,i),i).map((a,u)=>o([$n[0],qr,0][u],a)):[$n[0],qr,0]));for(let a of c)a.elements[12]+=r*s.x,a.elements[13]+=r*s.y,a.elements[14]+=r*s.z;return c}var ma=(i,e=0)=>[new ce,...da.flatMap((t,n)=>ms(n,i,[t[0]+e,t[1],t[2]])),...Xr(i,[$n[0]+e,qr,0])],ga=i=>i.map(e=>e.clone().premultiply(ps).multiply(ps));var ya=Bn.toHalfFloat,xa=Bn.fromHalfFloat,va=.9,_a=32e3,ba={pos:[Int16Array,3,(i,e)=>Math.round((i-(e===1?va:0))*_a),(i,e)=>i/_a+(e===1?va:0),Float32Array],nor:[Int8Array,3,i=>Math.round(i*127),i=>i/127,Float32Array],uv:[Uint16Array,2,ya,xa,Float32Array],tint:[Uint16Array,3,ya,xa,Float32Array],bone:[Uint8Array,6,i=>i,i=>i,Uint8Array],wt:[Uint16Array,6,i=>Math.round(i*65535),i=>i/65535,Float32Array],flesh:[Uint8Array,1,i=>Math.round(i*250),i=>i/250,Float32Array],part:[Uint8Array,1,i=>i,i=>i,Uint8Array],dye:[Uint8Array,1,i=>i,i=>i,Uint8Array],hem:[Float32Array,1,i=>i,i=>i,Float32Array],way:[Int8Array,4,i=>i,i=>i,Int8Array]},wf=["pos","nor","bone","wt"],Sf=(i,e)=>{let n=i.length/7,s=new Int16Array(i.length);for(let r=0;r<7;r++)for(let o=0;o<n;o++)e?s[7*o+r]=i[r*n+o]:s[r*n+o]=i[7*o+r];return s};function Ma(i){let e=new DataView(i).getUint32(0,!0),{arrays:t,...n}=JSON.parse(new TextDecoder().decode(new Uint8Array(i,4,e))),s=4+(e+3&-4),r={Int8Array,Uint8Array,Int16Array,Uint16Array,Float32Array};return{...n,...Object.fromEntries(t.map(([o,c,l,a])=>{let u=new r[c](i,s+l,a);if(c!=="Float32Array"&&o!=="picture")for(let h=1;h<a;h++)u[h]+=u[h-1];return[o,u]}))}}function wa(i,e){let{n:t,sewn:n}=i,s={n:t,sewn:n,real:e,headless:!0},r=Uint32Array.from(i.index);for(let[c,[,l,,a,u]]of Object.entries(ba)){let h=s[c]=new u(l*t),f=i[c];for(let d=0;d<l;d++)for(let p=0,y=d*t;p<t;p++)h[l*p+d]=a(f[y+p],d)}if(e){let{moved:c,turned:l}=i,a=c.length;for(let u of wf){let[,h,,f]=ba[u],d=i["real "+u];for(let p=0;p<h;p++)for(let y=0;y<a;y++)s[u][h*c[y]+p]=f(d[p*a+y],p)}for(let u of l){let h=r[3*u+1];r[3*u+1]=r[3*u+2],r[3*u+2]=h}}s.meet=Sf(i[e?"real meet":"meet"],!0);let o=0;return s.lists=i.lists.map(([c,l])=>[c,r.subarray(o,o+=l)]),s}var Ge=(i,e=0,t=1)=>Math.min(t,Math.max(e,i)),yt=(i,e)=>Ge((i-e)/(1-e)),Af={arousal:.3,danger:0,effort:0,tired:0,breath:0,vent:.1,gaze:null,busy:0,dry:.15,cold:0,mouth:null},ys=class{constructor(e,t=1){this.face=e,this.signal={...Af},this.extra={},this.resting={},this.film=.2,this.mean=0,this.blinks=[],this.shock=null,this.shut=0,this.long=.09,this.t=0,this.seed=t*7919%2147483647||1,this.low={effort:0,arousal:.3,danger:0,tired:0},this.drives={},this.last=[0,0],this.pupil=.15,this.next=.8,this.heat=0,this.sweat=0,this.red=0}random(){return(this.seed=this.seed*16807%2147483647)/2147483647}push(e){this.shock={t:0,size:Ge(e*(.7+.5*this.low.danger))}}blink(e){this.shut<=-.1&&(this.shut=this.long=e??.09,this.blinks.push(this.t),this.blinks.length>60&&this.blinks.shift())}get rate(){let e=this.blinks.filter(t=>t>this.t-60).length;return Math.round(e*60/Math.min(60,Math.max(10,this.t)))}step(e){let t=this.signal,n=this.face,s=this.low,r={};this.t+=e;for(let g in s)s[g]+=(t[g]-s[g])*(1-Math.exp(-e/(g==="tired"?1:.25)));let o=(g,x)=>{r[g]=(r[g]??0)+x},{effort:c,arousal:l,danger:a}=s,u=n.openLook?s.tired*s.tired:s.tired;o("levatorPalpebrae",Ge(.5+.16*(l-.3)+.32*a-.27*u*(1-.7*a),.08,1)),o("corrugator",.75*c**1.3),o("procerus",.3*c*c),o("oculiOrbital",.6*yt(c,.25)),o("risorius",.55*yt(c,.5)),o("platysma",.5*yt(c,.6)),o("levatorLabii",.35*yt(c,.55));let h=yt(c,.3)*(1-yt(t.vent,.5));o("masseter",.22*h),o("temporalis",.22*h),o("frontalisInner",.22*u),o("depressorAnguli",.16*u),o("openers",.05*yt(u,.4)),o("frontalisInner",.55*a),o("frontalisOuter",.3*a),o("corrugator",.35*a),o("risorius",.3*a),o("platysma",.22*a);let f=(1-yt(a,.05))*(1-c)*(1-.7*u);o("zygomaticusMajor",.1*f),o("oculiOrbital",.03*f),o("corrugator",.1*t.busy);let d=yt(t.vent,.35),p=Ge(t.breath),y=Ge(-t.breath);o("levatorAlaeque",(.1+.25*t.vent)*p),o("openers",d*(.3+.1*p)),o("orisOuter",.22*d*y),o("platysma",.15*d*p);let _=t.mouth?1:0,w=17*(1+.55*_)*(1-.72*t.busy*(1-.5*u))*(1+1.1*t.dry)*(1+.5*u)*(1+.3*(l-.3))/1.165;this.film-=e*w/60/(this.mean||=.35+1.3*this.random()),this.film<=0&&(this.blink(.085+.13*u*u+.03*this.random()),this.film=1,this.mean=0);let R=n.eyes[0],L=n.wanted?.(0)??[R.yaw,R.pitch];if(Math.hypot(L[0]-R.yaw,L[1]-R.pitch)>.5&&this.random()<e*9&&this.blink(),(this.next-=e)<=0){let g=1-t.busy,x=!t.busy&&(!t.gaze||t.free)&&this.random()<.16*(1-a),m=x?.06+.13*this.random():(.005+.021*this.random())*(.4+.6*g),v=this.random()*6.283;n.wander=[m*Math.cos(v),m*Math.sin(v)*(x?.4:.8)],this.next=.5+1.9*this.random()}if(this.shut-=e,this.shut>0&&(o("oculiLid",1),r.levatorPalpebrae=0),this.shock){let g=this.shock,x=g.t+=e,m=g.size,v=(I,D,U)=>Ge((x-I)/.02)*(1-Ge((x-D)/U));v(.04,.12,.05)>.1&&(o("oculiLid",m*1.4),o("oculiOrbital",.8*m));let C=v(.06,.16,.12);o("platysma",.8*m*C),o("risorius",.6*m*C),o("corrugator",.5*m*C),o("masseter",.15*m*C);let E=v(.25,.7+.5*m,.7);o("frontalisInner",.8*m*E),o("frontalisOuter",.75*m*E),this.shut<=0&&o("levatorPalpebrae",.3*m*E),o("openers",.2*m*E),x>2.6&&(this.shock=null)}let M=t.mouth;if(n.jaw.held=M?.jaw??null,M){let g=M.shut??0,x=M.open??0,m=M.round??0;o("orisInner",g),o("orisOuter",m),o("mentalis",.55*g),o("depressorLabii",x),o("levatorLabii",.55*x)}let b=Ge(.75*c+.45*yt(t.vent,.2));this.heat+=(b-this.heat)*(1-Math.exp(-e/(b>this.heat?14:45))),this.red+=(Ge(.35*c+.75*this.heat)-this.red)*(1-Math.exp(-e/3)),this.sweat+=(Ge(1.5*(this.heat-.3))-this.sweat)*(1-Math.exp(-e/(this.heat>.3?16:60)));let T=Object.keys(this.extra).length?this.extra:this.resting,S=T===this.extra?1:(1-.8*a)*(1-.6*c);for(let g in T){let x=Array.isArray(T[g])?T[g].map(m=>m*S):T[g]*S;r[g]=Array.isArray(x)?[(r[g]??0)+x[0],(r[g]??0)+x[1]]:(r[g]??0)+x}n.drive.fill(0);for(let g in r)Array.isArray(r[g])?(n.set(g,r[g][0],0),n.set(g,r[g][1],1)):n.set(g,r[g]);this.drives=r,n.gaze=t.gaze,this.pupil+=((this.face.openLook?.175:.115)+.075*l+.04*a-.02*u-this.pupil)*(1-Math.exp(-e/.4))}settle(){let e=this.signal;for(let t in this.low)this.low[t]=e[t];this.heat=Ge(.75*e.effort+.45*yt(e.vent,.2)),this.red=Ge(.35*e.effort+.75*this.heat),this.sweat=Ge(1.5*(this.heat-.3))}look(e){let t=this.low,n=this.signal;e.pupil.value=this.pupil,e.flush.value=this.red,e.sweat&&(e.sweat.value=this.sweat,e.cold.value=n.cold??0,e.dry.value=Ge(n.dry-.1)),e.pale.value=Ge(t.danger-.3*t.effort),e.tired.value=t.tired,e.sore.value=Ge(.55*t.tired+.5*(n.dry-.3)),e.wet.value=Ge(1-n.dry*1.1)}};var jr={Ana:{zygomaticusMajor:[.09,.125],orisInner:.03,orisOuter:.2,mentalis:.14,buccinator:.03,oculiOrbital:[.02,.03],frontalisOuter:.04,levatorPalpebrae:.15}},fv={Rest:{},Relaxed:jr.Ana,Puzzled:{frontalisInner:[.38,0],frontalisOuter:[.95,0],corrugator:[.22,.75],procerus:[0,.15],oculiOrbital:[0,.16],orisInner:.16,mentalis:.2,buccinator:[0,.5],depressorAnguli:[.04,.2]},Smile:{zygomaticusMajor:.75,oculiOrbital:.26,levatorLabii:.1},"Open smile":{zygomaticusMajor:1,oculiOrbital:.4,levatorLabii:.35,openers:.22},"One-sided smile":{zygomaticusMajor:[.1,.8],buccinator:[0,.3]},Frown:{corrugator:.9,procerus:.4,depressorAnguli:.25},"Raised brows":{frontalisInner:.8,frontalisOuter:.8,levatorPalpebrae:.8},"Worried brows":{frontalisInner:.9,corrugator:.6,depressorAnguli:.4},"Wrinkled nose":{levatorAlaeque:.9,levatorLabii:.5,corrugator:.5,procerus:.7,oculiOrbital:.4},"Round lips":{orisOuter:.8,openers:.06},"Pressed lips":{orisInner:.8,mentalis:.3,buccinator:.4},"Pushed-up chin":{mentalis:.9,depressorAnguli:.5},"Tight shut eyes":{oculiLid:1,oculiOrbital:.9,corrugator:.5},Wink:{oculiLid:[1,0],oculiOrbital:[.6,0],zygomaticusMajor:[.3,0]},"Wide open mouth":{openers:1}};var Fe=(i,e,t)=>{let n=Math.min(1,Math.max(0,(t-i)/(e-i)));return n*n*(3-2*n)},Ef=i=>{let e=i>>>0||1;return()=>{e=e+1831565813|0;let t=Math.imul(e^e>>>15,1|e);return t=t+Math.imul(t^t>>>7,61|t)^t,((t^t>>>14)>>>0)/4294967296}},Sa=i=>{let e=2166136261;for(let t of[...i.at,...i.move,...i.eyes.flatMap(n=>[n.r,n.gap])])e=Math.imul(e^Math.round(t*1e6),16777619);return e>>>0},$r={chin:3.4,nose:2.4,bridge:1.3,eye:1.3,brow:2.9,corner:2.3,cheek:2.6,jaw:2.8,ear:3,lid:.12,lump:.8,fold:1.3};function Tf(i){let e=(s,r,o)=>{let c=Math.imul(s,374761393)^Math.imul(r,668265263)^Math.imul(o,1274126177)^i;return c=Math.imul(c^c>>>13,1274126177),((c^c>>>16)>>>0)/4294967296*2-1},t=s=>s*s*(3-2*s),n=(s,r,o)=>s+(r-s)*o;return(s,r,o)=>{let c=Math.floor(s),l=Math.floor(r),a=Math.floor(o),u=t(s-c),h=t(r-l),f=t(o-a),d=(p,y,_)=>e(c+p,l+y,a+_);return n(n(n(d(0,0,0),d(1,0,0),u),n(d(0,1,0),d(1,1,0),u),h),n(n(d(0,0,1),d(1,0,1),u),n(d(0,1,1),d(1,1,1),u),h),f)}}function Rf(i,e,t){let n=(-3.9-e)/3.6;if(n<-.3||n>1.3)return 0;let s=i-(2+1.45*n+.25*Math.sin(3.1*n)),r=Fe(-.3,.15,n)*Fe(1.3,.6,n);return t*r*(-Math.exp(-((s/.28)**2))+.75*Math.exp(-(((s-.75)/.6)**2)))}function Aa(i,e=1,t=.3){let n=Ef(Sa(i)),s=m=>{let v=n()*2-1;return e*$r[m]*Math.sign(v)*(.5+.5*Math.abs(v))},r=m=>{let v=s(m);return[v*.5,-v*.5]},[o,c]=i.eyes,l=(o.at[1]+c.at[1])/2,a=(o.at[2]+c.at[2])/2,u=i.size,h=.001,f=Math.abs(o.at[2]-c.at[2])/2/u,d=o.at[0],p=s("chin"),y=s("nose"),_=s("bridge"),w=r("eye"),R=r("brow"),L=r("corner"),A=r("cheek"),M=r("jaw"),b=r("ear"),T=r("lid"),S=r("fold"),g=Tf(Sa(i)),x=(m,v)=>Math.exp(-m*m-v*v);return{eye:w.map(m=>m*h),lid:T,move(m,v,C,E){let I=-(C-a)/u,D=(v-l)/u,U=(m-d)/u,B=I>0?0:1,F=Math.abs(I),P=Math.hypot(F-f,D),N=1-Fe(2.3,3.9,P),V=Fe(0,.8,F),G=Fe(-7,-3,U),q=p*Fe(-2,-11,D)*G+y*x(I/1.7,(D+3.6)/1.7)*Fe(-.5,1.5,U)-_*x(I/1.1,(D+.6)/1.3)*Fe(-1.5,.5,U),k=0,X=0;q*=1-N,k+=w[B]*N+(R[B]*x((F-3.4)/2.4,(D-2.7)/1.3)*Fe(1.5,2.7,P)+L[B]*x((F-2.7)/1.4,(D+6.9)/1.4)+b[B]*Fe(-3.5,-6,U)*Fe(6.2,7.6,F)*Fe(-9,-5,D)*Fe(5,2,D))*V;let H=(A[B]*x((F-4.6)/2.2,(D+4.2)/2.4)+M[B]*x((F-6)/2.2,(D+7.6)/2.6))*V*(1-N)*G;return q+=(B?-1:1)*H*.75,X+=H*.5,E[0]=X*h,E[1]=k*h,E[2]=-q*h,E},lump(m,v,C){let E=-(C-a)/u,I=(v-l)/u,D=(m-d)/u,U=Math.abs(E),B=Fe(2.3,3.6,Math.hypot((U-f)*.9,I))*Math.max(Fe(2.7,3.7,U),Fe(1.1,2.1,Math.abs(I+6.8)))*Fe(-9,-5,D)*Fe(9,6.5,I),F=Rf(U,I,($r.fold*(.35+.75*t)*e+S[E>0?0:1]*.45)*h)*Fe(-5,-2,D);if(!B)return F;let P=1/(u*100);return F+$r.lump*e*h*B*(.75+.7*t)*(.75*g(m*P*34+5,v*P*34,C*P*34)+.6*g(m*P*62,v*P*62,C*P*62)+.42*g(m*P*128+9,v*P*128,C*P*128))}}}var Cf={u1:Uint8Array,i1:Int8Array,u2:Uint16Array,i2:Int16Array,f4:Float32Array};function vs(i){let e=new DataView(i),t=e.getUint32(4,!0),n=JSON.parse(new TextDecoder().decode(new Uint8Array(i,8,t))),s={...n,a:{}};if(String.fromCharCode(...new Uint8Array(i,0,4))!=="LGF1")throw Error("not a face file");for(let[r,o]of Object.entries(n.a))s.a[r]=new Cf[o.t](i,8+t+o.at,o.n),s.a[r].k=o.k??1;return s}var He=(i,e=0,t=1)=>Math.min(t,Math.max(e,i)),Yn=(i,e,t,n)=>i+(e-i)*(1-Math.exp(-t/n)),Pf=.015,If=.05,Lf=.035,Df=.77,Nf={inertia:.0011,stiff:6.2,damp:.055,arm:{masseter:.034,temporalis:.031,openers:.04},force:{masseter:190,temporalis:140,openers:48},most:.56,slide:[.012,-.004],thrust:.007,side:.008},xs=class{constructor(e,t,{uneven:n=1,age:s=.3,wide:r=1,soft:o=0}={}){let c=this.common=e,l=c.a,a=t.a,u=this.n=c.points,h=this.all=u+c.extra;this.person=t,this.size=t.size,this.ids=c.muscles.map(x=>x.id),this.at=Object.fromEntries(this.ids.map((x,m)=>[x,m]));let f=this.M=c.muscles.length;this.openLook=!1,this.wander=[0,0],this.drive=new Float32Array(2*f),this.act=new Float32Array(2*f),this.force=new Float32Array(2*f),this.pull=c.muscles.filter(x=>l["u_"+x.id]).map((x,m)=>({m:x,i:m,k:this.at[x.id],ids:l["i_"+x.id],u:l["u_"+x.id]}));let d=this.pull.length;this.q=new Float32Array(2*d),this.short=new Float32Array(2*d),this.rest=new Float32Array(3*u);for(let x=0;x<3*u;x++)this.rest[x]=a.p[x]*a.p.k+t.at[x%3];r!==1&&this.widen(t.eyes,r),o&&this.soften(t.eyes,o);let p=this.uneven=Aa(t,n,s),y=[0,0,0];n&&this.bend(p,y,l),this.lid=a.lid,this.grow=r,this.hold=a.hold,this.pos=new Float32Array(3*h),this.nor=new Float32Array(3*h),this.d=new Float32Array(3*u),this.fold=new Float32Array(2*h),this.W=Float32Array.from(l.jaw,x=>x/65535),this.lidded=[];for(let x=0;x<u;x++)this.hold[x]&&this.lidded.push(x);this.jaw={open:0,speed:0,thrust:0,side:0,bite:0,held:null,R:new Float32Array([1,0,0,0,1,0,0,0,1]),t:new Float32Array(3)};let[,_,w]=c.condyle,R=this.size,L=t.move;this.condyle=[w*R+L[0],_*R+L[1],L[2]],this.eyes=t.eyes.map((x,m)=>({...x,r:x.r*r,at:[x.at[0]-(r-1)*x.r,x.at[1]+p.eye[m],x.at[2]],droop:p.lid[m],yaw:0,pitch:0,up:0,low:0,side:m?-1:1})),this.gaze=null,this.look=[0,0],this.water=0,this.contact=new Float32Array(9),this.time=0;let A=this.pair=Array.from(l.lipU,(x,m)=>[x,l.lipL[m]]),M=this.press=[...Array(9).keys()].map(x=>({ids:l["i_c"+x],u:l["u_c"+x]})),b=new Map;M.forEach((x,m)=>x.ids.forEach((v,C)=>b.set(m*65536+v,x.u[3*C+1]*x.u.k))),this.A=[...Array(9).keys()].map(x=>[...Array(9).keys()].map(m=>{let[v,C]=A[2*x+1];return(b.get(m*65536+v)??0)-(b.get(m*65536+C)??0)}));let T=new Uint8Array(u);for(let x of this.pull)x.ids.forEach((m,v)=>{let C=3*v;(Math.abs(x.u[C])+Math.abs(x.u[C+1])+Math.abs(x.u[C+2]))*x.u.k>.02&&(T[m]=T[l.mirror[m]]=1)});for(let x=0;x<u;x++)(this.W[x]>.004||this.hold[x])&&(T[x]=1);let S=[];for(let x=0;x<l.tri.length;x+=3){let m=[0,1,2].map(v=>l.tri[x+v]<u?l.tri[x+v]:l.dup[l.tri[x+v]-u]);m.some(v=>T[v])&&S.push(3*m[0],3*m[1],3*m[2])}this.near=Uint32Array.from(S);let g=new Uint8Array(u);for(let x of this.near)g[x/3]=1;this.live=Uint32Array.from([...Array(u).keys()].filter(x=>g[x])),this.first=null;for(let[x,m]of this.eyes.entries()){let v=C=>Array.from(C,E=>x?this.common.a.mirror[E]:E).map(E=>Math.atan2(this.rest[3*E+1]-m.at[1],this.rest[3*E]-m.at[0]));m.top=Math.max(...v(this.common.a.lashU)),m.base=Math.min(...v(this.common.a.lashL))}this.L0=[l.foldA,l.foldB].map(x=>{let m=new Float32Array(u);for(let v=0;v<u;v++)m[v]=this.gap(this.rest,x[2*v],x[2*v+1]);return m}),this.shut0=A.map(([x,m])=>Math.min(0,this.rest[3*x+1]-this.rest[3*m+1])),this.pose()}widen(e,t){let{rest:n,n:s}=this;for(let r=0,o=0;r<s;r++,o+=3)for(let c of e){let l=n[o]-c.at[0]-c.r,a=n[o+1]-c.at[1],u=n[o+2]-c.at[2],h=He((Math.hypot(l+c.r,a,u)-.016)/.014),f=(t-1)*(1-h*h*(3-2*h));f>0&&(n[o]+=f*l,n[o+1]+=f*a,n[o+2]+=f*u)}}soften(e,t){let{rest:n,n:s}=this,r=e[0].at[0],o=(e[0].at[1]+e[1].at[1])/2,c=(e[0].at[2]+e[1].at[2])/2,l=(h,f,d)=>{let p=He((d-h)/(f-h));return p*p*(3-2*p)},a=(h,f)=>Math.exp(-h*h/(f*f)),u=this.pairY??(this.pairY=(()=>{let h=this.common.a.lipU,f=h[h.length>>1];return(n[3*f+1]-o)*1e3})());for(let h=0,f=0;h<s;h++,f+=3){let d=(n[f]-r)*1e3,p=(n[f+1]-o)*1e3,y=(n[f+2]-c)*1e3,_=Math.abs(y),w=0,R=0,L=0,A=l(-20,-92,p)*l(-155,-112,p)*l(-110,-30,d);L-=y*.018*A;let M=l(u+14,u-34,p)*l(-155,-112,p)*l(-75,0,d);L-=y*.02*M,R-=2.2*M,w+=.8*M,w+=(-.5-.9*a(_,12))*a(p-19,11)*a(_,40)*l(-20,5,d)+1.2*a(p-18,7)*a(_-34,16)*l(-30,-5,d)-.8*a(p-10.5,3.5)*a(_-27,14)*l(-30,-5,d);let b=Math.exp(-((_/21)**4))*l(-60,-44,p)*l(14,-6,p)*l(-10,10,d);L-=y*.13*b;let T=b*a(p+36,16);w-=.3*T,R-=.9*T,L+=y*.05*b;let S=a(p+9,13);w+=1.5*S*a(_,5)*l(-15,5,d),L-=Math.sign(y)*.7*S*a(_-9,5)*l(-15,5,d);let g=(p-u)/7,x=Math.exp(-((_/24)**4))*l(0,14,d);R-=(g>0?.25:.3)*g*Math.exp(.5*(1-g*g))*x*Math.exp(-((_/22)**4)),w-=.4*a(g,1.25)*x;let m=a(p+23,11)*a(_-50,17)*l(-60,-20,d),v=a(p+56,17)*a(_-46,17)*l(-60,-20,d);w+=1.3*m-1.8*v,L+=Math.sign(y)*(.7*m-1.5*v),w-=1.5*a(p+40,13)*a(_-34,11)*l(-40,-10,d);let C=-108+36*Math.min(1.1,_/58)**1.5,E=l(3,-9,p-C)*l(-40,-14,p-C)*l(-85,-55,d)*l(6,18,_);R+=1.8*E,L-=Math.sign(y)*.8*E;let I=a(p+74,13)*a(d+58,17)*l(35,50,_);L+=Math.sign(y)*3*I;let D=He((-38-p)/(-38-u),-.3,1.3),U=a(_-19-12*D,5.5)*l(-.15,.5,D)*l(1.05,.6,D)*l(-20,5,d);w-=2.2*U-.8*a(_-27-12*D,6)*l(-.1,.5,D)*l(1,.6,D)*l(-20,5,d);let B=He((u+3-p)/16,-.3,1.3);w-=.55*a(_-27-2*B,5)*l(-.2,.15,B)*l(1.15,.6,B)*l(-30,-5,d);let F=p-u+1.4+.32*(_-20);w+=2.5*a(F,F>0?2.2:3.2)*a(_-23.8,4)*l(17.6,20,_)*l(-30,-5,d);let P=He((_-13)/22),N=a(Math.hypot(_-13-22*P,p+10+11*P**1.4),4)*l(-30,-5,d);w-=.9*N,w-=.5*a(p+21,6)*a(_-25,10)*l(-20,5,d),L-=Math.sign(y)*.8*a(p-24,16)*a(_-64,12),L+=Math.sign(y)*2.2*a(_-21,11)*a(p-u+34,15)*l(-60,-25,d),R-=1.2*l(-15,-42,p)*l(-155,-112,p)*l(-75,0,d),R-=2.8*l(-46,-78,p)*l(-155,-112,p)*l(-75,0,d)*(1-M);let V=Math.min(80,79.5+.13*p),G=l(0,11,_-V)*l(-132,-122,d)*l(-52,-62,d)*l(-80,-70,p)*l(10,0,p);L-=Math.sign(y)*.36*(_-V)*G,R+=.06*(p+34)*G;let q=l(-112,-134,p)*l(-158,-138,p);L+=y*.05*q;let k=He((-66-p)/104),X=a(_-60+46*k,8-2*k)*l(-62,-90,p)*l(-158,-138,p)*l(-95,-70,d);w+=1.8*X,L+=Math.sign(y)*1.2*X*(1-k),w-=1.1*a(_-38+40*k,7)*l(-105,-125,p)*l(-158,-138,p)*l(-75,-60,d),w+=1.9*a(p+132,9)*a(_,9)*l(-70,-55,d);let H=l(-150,-100,p)*l(-60,-30,d);L+=(.9*a(p-u+36,22)+.5*a(p+30,14)*a(_,16))*H,R+=(.7*a(p-21,6)*y/40-.25*a(p-u,9)*y/25)*a(_,60)*H,w+=.5*(y/45)*a(p+38,11)*H,n[f]+=w*t/1e3,n[f+1]+=R*t/1e3,n[f+2]+=L*t/1e3}}bend(e,t,n){let{rest:s,n:r}=this,o=new Float32Array(3*r),c=n.tri,l=a=>3*(a<r?a:n.dup[a-r]);for(let a=0;a<c.length;a+=3){let u=l(c[a]),h=l(c[a+1]),f=l(c[a+2]),d=[0,1,2].map(_=>s[h+_]-s[u+_]),p=[0,1,2].map(_=>s[f+_]-s[u+_]),y=[d[1]*p[2]-d[2]*p[1],d[2]*p[0]-d[0]*p[2],d[0]*p[1]-d[1]*p[0]];for(let _ of[u,h,f])for(let w=0;w<3;w++)o[_+w]+=y[w]}for(let a=0,u=0;a<r;a++,u+=3){let h=n.part[a]||this.person.a.hold[a]?0:e.lump(s[u],s[u+1],s[u+2])/(Math.hypot(o[u],o[u+1],o[u+2])||1);e.move(s[u],s[u+1],s[u+2],t);for(let f=0;f<3;f++)s[u+f]+=t[f]+h*o[u+f]}}gap(e,t,n){return Math.hypot(e[3*t]-e[3*n],e[3*t+1]-e[3*n+1],e[3*t+2]-e[3*n+2])}set(e,t,n){let s=2*this.at[e];n!==1&&(this.drive[s]=He(t)),n!==0&&(this.drive[s+1]=He(t))}get(e,t){return this.act[2*this.at[e]+t]}step(e){e=Math.min(e,.05),this.time+=e;let{act:t,drive:n,pull:s,q:r,short:o,force:c}=this,l=s.length,a=this.common.a.link;for(let u=0;u<t.length;u++)t[u]=Yn(t[u],n[u],e,n[u]>t[u]?Pf:If);for(let{m:u,i:h,k:f}of s)for(let d of[0,1]){let p=t[2*f+d]*u.F*He(1-o[2*h+d]/u.run,0,1.3);c[2*f+d]=p,r[2*h+d]=Yn(r[2*h+d],p,e,Lf)}for(let u=0;u<l;u++)for(let h of[0,1]){let f=0;for(let d=0;d<l;d++)f+=a[u*l+d]*r[2*d+h]+a[l*l+u*l+d]*r[2*d+1-h];o[2*u+h]=f}this.stepJaw(e),this.stepEyes(e)}stepJaw(e){let t=Nf,n=this.jaw,s=(A,M)=>r[2*this.at[A]+M],r=this.act,o=A=>s(A,0)+s(A,1),c=Math.max(1,Math.ceil(e*480)),l=e/c,a=o("masseter")*t.arm.masseter*t.force.masseter+o("temporalis")*t.arm.temporalis*t.force.temporalis,u=o("openers")*t.arm.openers*t.force.openers;for(let A of["masseter","temporalis","openers"])for(let M of[0,1])this.force[2*this.at[A]+M]=s(A,M)*t.force[A];if(n.held!==null){let A=He(n.held,0,t.most);n.speed=(A-n.open)/Math.max(e,.001),n.open=A,n.bite=0}else for(let A=0;A<c;A++){let M=Math.max(0,n.open-t.most),b=t.stiff+60*(M>0),T=u-a-t.stiff*n.open-60*M;n.speed=(n.speed+l*T/t.inertia)/(1+l*t.damp/t.inertia+l*l*b/t.inertia),n.open+=l*n.speed,n.bite=0,n.open<0&&(n.open=0,n.speed=0,n.bite=Math.max(0,a-u)/.07)}let h=s("pterygoid",0),f=s("pterygoid",1);n.thrust=Yn(n.thrust,t.thrust*(h+f)/2,e,.05),n.side=Yn(n.side,t.side*(f-h),e,.05);let d=Math.cos(n.open),p=Math.sin(n.open),y=n.side/.1,_=n.open/t.most,w=n.R;w.set([d,p,y,-p,d,0,-y*d,-y*p,1]);let R=this.condyle,L=[Math.min(.015,_*t.slide[0]+n.thrust),_*t.slide[1]-.25*n.thrust,-.25*n.side];for(let A=0;A<3;A++)n.t[A]=R[A]+L[A]-w[3*A]*R[0]-w[3*A+1]*R[1]-w[3*A+2]*R[2]}wanted(e){let t=this.gaze,n=this.eyes[e],s=.07*Math.sign(n.at[2]-this.eyes[1-e].at[2]),r=this.wander[0]+s,o=this.wander[1];if(!t)return[r,o];let c=Math.max(.05,t[0]-n.at[0]),l=t[1]-n.at[1],a=t[2]-n.at[2];return[He(Math.atan2(a,c)+r,-.75,.75),He(Math.atan2(l,Math.hypot(c,a))+o,-.7,.5)]}sense(e,t){let n=this.at[e],s=this.pull.find(o=>o.k===n),r=s?this.short[2*s.i+t]/s.m.run:0;return{active:this.act[2*n+t],force:this.force[2*n+t],shorter:r,left:Math.max(0,1-r)}}stepEyes(e){for(let[t,n]of this.eyes.entries()){let[s,r]=this.wanted(t),o=s-n.yaw,c=r-n.pitch,l=Math.hypot(o,c),a=l>1e-6?Math.min(1,e*Math.min(8.7,25*l+.3)/l):0;n.yaw+=o*a,n.pitch+=c*a;let u=this.act[2*this.at.levatorPalpebrae+t],h=this.act[2*this.at.oculiLid+t],f=this.act[2*this.at.oculiOrbital+t],d=-n.pitch*(n.pitch>0?1.05:.85)/n.gap,p=this.openLook?.19:He((n.top-.335)/n.gap,.1,.34)+n.droop,y=this.openLook?.055:He((-.43-n.base)/n.gap,0,.2),_=He(p+(u>.5?-.32:.85)*Math.abs(u/.5-1)+1.6*h+.25*f+d*(1-Math.min(1,1.6*h)),-.68,1),w=He(y+.55*h+.28*f+n.pitch*(n.pitch>0?.95:.62)/n.gap,-.25,this.openLook?.3+.15*h:.42);n.up=Yn(n.up,_,e,_>n.up?this.openLook?.018:.026:.042),n.low=Yn(n.low,w,e,.03);let R=this.openLook?Df:1;n.closed=n.up+n.low>=R,n.closed&&(n.up=R-n.low)}}pose(){let{d:e,pos:t,rest:n,W:s,n:r,size:o,common:{a:c}}=this,l=c.mirror;e.fill(0);let a=(A,M,b,T)=>{let S=b*M.k;if(!(Math.abs(S)*127<2e-4))if(T)for(let g=0,x=0;g<A.length;g++,x+=3){let m=3*l[A[g]];e[m]-=S*M[x],e[m+1]+=S*M[x+1],e[m+2]+=S*M[x+2]}else for(let g=0,x=0;g<A.length;g++,x+=3){let m=3*A[g];e[m]+=S*M[x],e[m+1]+=S*M[x+1],e[m+2]+=S*M[x+2]}};for(let{m:A,i:M,ids:b,u:T}of this.pull)for(let S of[0,1])a(b,T,this.q[2*M+S]/A.Fu,S);let u=this.jaw,h=u.R,f=u.t,d=A=>{let M=3*A,b=n[M]+o*e[M+2],T=n[M+1]+o*e[M+1],S=n[M+2]-o*e[M];return T+s[A]*(h[3]*b+h[4]*T+h[5]*S+f[1]-T)},p=this.pair.map(([A,M],b)=>d(A)-d(M)-this.shut0[b]),y=this.contact.fill(0),_=!1;for(let A=0;A<12;A++)for(let M=0;M<9;M++){let b=p[2*M+1]/o;for(let T=0;T<9;T++)b+=this.A[M][T]*y[T];this.A[M][M]>1e-4&&(y[M]=Math.max(0,y[M]-b/this.A[M][M]))}for(let A=0;A<9;A++)y[A]>0&&(_=!0,a(this.press[A].ids,this.press[A].u,y[A],0));this.touch=_;for(let A=0,M=0;A<r;A++,M+=3){let b=n[M]+o*e[M+2],T=n[M+1]+o*e[M+1],S=n[M+2]-o*e[M],g=s[A];g<1e-4?(t[M]=b,t[M+1]=T,t[M+2]=S):(t[M]=b+g*(h[0]*b+h[1]*T+h[2]*S+f[0]-b),t[M+1]=T+g*(h[3]*b+h[4]*T+h[5]*S+f[1]-T),t[M+2]=S+g*(h[6]*b+h[7]*T+h[8]*S+f[2]-S))}if(this.openLook)for(let[A,M]of this.pair){let b=t[3*A+1]-t[3*M+1];if(b<=0||b>.0014)continue;let T=He((.0014-b)/8e-4),S=.5*b*T*T*(3-2*T);t[3*A+1]-=S,t[3*M+1]+=S}let[w,R]=this.eyes,L=.5*(w.at[2]+R.at[2]);for(let A of this.lidded){let M=3*A,b=n[M+2]<L?w:R,T=-b.up*this.lid[2*A]*this.lid.k+b.low*this.lid[2*A+1]*this.lid.k,S=Math.cos(T),g=Math.sin(T),x=n[M]-b.at[0],m=n[M+1]-b.at[1],v=n[M+2]-b.at[2],C=1-this.hold[A]/255,E=x*S-m*g+C*(t[M]-n[M]),I=x*g+m*S+C*(t[M+1]-n[M+1]),D=v+C*(t[M+2]-n[M+2]),U=Math.hypot(E,I,D),B=Math.hypot(x,m,v);U<B&&(E*=B/U,I*=B/U,D*=B/U),t[M]=b.at[0]+E,t[M+1]=b.at[1]+I,t[M+2]=b.at[2]+D}this.finish()}finish(){let{pos:e,nor:t,n,fold:s,L0:r,common:{a:o}}=this,c=o.dup,l=!this.first,a=(w,R)=>{for(let L=0;L<w.length;L+=3){let A=R(w[L]),M=R(w[L+1]),b=R(w[L+2]),T=e[M]-e[A],S=e[M+1]-e[A+1],g=e[M+2]-e[A+2],x=e[b]-e[A],m=e[b+1]-e[A+1],v=e[b+2]-e[A+2],C=S*v-g*m,E=g*x-T*v,I=T*m-S*x;t[A]+=C,t[A+1]+=E,t[A+2]+=I,t[M]+=C,t[M+1]+=E,t[M+2]+=I,t[b]+=C,t[b+1]+=E,t[b+2]+=I}},u=this.live,h=this.near;if(l){t.fill(0),a(h,R=>R),this.first=new Float32Array(3*n);let w=t.slice(0,3*n);t.fill(0),a(o.tri,R=>3*(R<n?R:c[R-n]));for(let R=0;R<3*n;R++)this.first[R]=t[R]-w[R]}else{for(let w=0;w<u.length;w++){let R=3*u[w];t[R]=this.first[R],t[R+1]=this.first[R+1],t[R+2]=this.first[R+2]}for(let w=0;w<h.length;w+=3){let R=h[w],L=h[w+1],A=h[w+2],M=e[L]-e[R],b=e[L+1]-e[R+1],T=e[L+2]-e[R+2],S=e[A]-e[R],g=e[A+1]-e[R+1],x=e[A+2]-e[R+2],m=b*x-T*g,v=T*S-M*x,C=M*g-b*S;t[R]+=m,t[R+1]+=v,t[R+2]+=C,t[L]+=m,t[L+1]+=v,t[L+2]+=C,t[A]+=m,t[A+1]+=v,t[A+2]+=C}}let f=l?n:u.length,d=o.foldA,p=o.foldB,y=r[0],_=r[1];for(let w=0;w<f;w++){let R=l?w:u[w],L=3*R,A=t[L],M=t[L+1],b=t[L+2],T=1/(Math.sqrt(A*A+M*M+b*b)||1);t[L]=A*T,t[L+1]=M*T,t[L+2]=b*T;let S=3*d[2*R],g=3*d[2*R+1],x=e[S]-e[g],m=e[S+1]-e[g+1],v=e[S+2]-e[g+2];s[2*R]=y[R]>1e-6?1-Math.sqrt(x*x+m*m+v*v)/y[R]:0,S=3*p[2*R],g=3*p[2*R+1],x=e[S]-e[g],m=e[S+1]-e[g+1],v=e[S+2]-e[g+2],s[2*R+1]=_[R]>1e-6?1-Math.sqrt(x*x+m*m+v*v)/_[R]:0}for(let w=0;w<c.length;w++){let R=3*(n+w),L=3*c[w];e[R]=e[L],e[R+1]=e[L+1],e[R+2]=e[L+2],t[R]=t[L],t[R+1]=t[L+1],t[R+2]=t[L+2],s[2*(n+w)]=s[2*c[w]],s[2*(n+w)+1]=s[2*c[w]+1]}}};var Ea={Ana:{long:!0,seed:11,draw:3,rag:.55,pale:1,flow:"part",part:2.9,parted:1,melanin:[1.35,.95],grey:0,line:{lift:0,temple:0,soft:1,ear:1.1,close:.8},top:46,side:38,back:38,blur:.8,dome:.8,slim:9.3,flare:[1.36,1.28,1.1,.94],cut:{y:-14.5,front:1.2,layer:7.5,rag:3,hang:10.6,low:-10.6},land:-12,thick:2.2,lift:1,crown:.15,sweep:.35,move:{inner:5.6},mess:.06,wave:[14,130,.28,18],sync:.85,clump:[14,.78],fuzz:.08,fly:0,lone:14,turn:1,count:1,ends:"thin",bend:40,still:1,loose:440},Anya:{long:!0,seed:23,flow:"part",part:0,melanin:[.28,.62],grey:0,line:{lift:.1,temple:.3,soft:.6},top:44,side:42,back:42,cut:{y:-22,front:.5},thick:1.7,lift:.6,wave:[9,74,.12],clump:[12,.82],fuzz:1,fly:.06,turn:0,count:1},Nell:{seed:31,flow:"out",melanin:[7,.3],grey:0,line:{lift:-.1,temple:.1,soft:.4},form:{at:[0,7.4,-1.4],r:[13,13,13.8]},top:9,side:7,back:8,thick:1,lift:1,wave:[2.3,6.5,0],clump:[5,.3],fuzz:1.3,fly:.05,window:.22,count:1.5},Jules:{long:!0,seed:43,flow:"part",part:3.4,melanin:[1.9,.45],grey:.16,line:{lift:0,temple:.3,soft:.5},top:27,side:22,back:22,cut:{y:-7.6,front:-1.4},thick:1.6,lift:.55,wave:[1.2,130,.5],clump:[6,.5],fuzz:.7,fly:.04,turn:.9,count:1},Ruth:{seed:59,flow:"swept",order:.3,mess:.7,part:3.2,melanin:[3.2,.3],grey:.62,line:{lift:.3,temple:.5,soft:.6},top:8,side:6.5,back:7.5,cut:{y:-4.5,front:3},thick:2.6,lift:.85,wave:[5.2,21,.05],clump:[9,.8],fuzz:1.1,fly:.07,window:.5,count:1.25},Alma:{seed:67,flow:"out",melanin:[4,.2],grey:.9,line:{lift:.5,temple:.8,soft:.9},form:{at:[0,6,-1.2],r:[10.2,11,11.6]},top:4,side:3,back:3,thick:1,lift:1,wave:[1.9,5.2,0],clump:[4,.3],fuzz:1,fly:.06,window:.36,count:1.1},Eli:{seed:71,mess:.4,flow:"whorl",melanin:[5.5,.5],grey:0,line:{lift:0,temple:.1,soft:.4},top:6.6,side:1.1,back:1.6,fade:[4.6,8],thick:2.4,lift:.9,wave:[5,17,.08],clump:[8,.84],fuzz:.8,fly:.04,forward:.75,window:.5,count:1.25},Leon:{seed:83,flow:"swept",part:3.6,melanin:[1.5,.5],grey:0,line:{lift:0,temple:.4,soft:.5},top:6.2,side:2.2,back:2.6,fade:[3.5,9.5],thick:1.5,lift:.7,wave:[2.2,48,.2],clump:[6,.66],fuzz:.7,fly:.04,count:1},Omar:{seed:97,flow:"whorl",melanin:[6.5,.4],grey:.06,line:{lift:.4,temple:1.2,soft:.5},top:1.5,side:.7,back:.8,fade:[2,9],thick:.8,lift:.75,wave:[.6,14,0],clump:[4,.3],fuzz:.4,fly:.02,forward:.6,count:1.1},Robin:{seed:101,flow:"whorl",melanin:[1.9,.4],grey:.42,line:{lift:1.5,temple:2.6,peak:.8,soft:1,crown:[4.2,.72]},top:3,side:1.8,back:2.2,fade:[2,9],thick:.8,lift:.6,wave:[1,40,.2],clump:[5,.6],fuzz:.6,fly:.04,forward:.7,thin:.7,count:.85},Ian:{seed:113,flow:"swept",part:4.2,melanin:[1.2,.3],grey:.86,line:{lift:.9,temple:2,soft:.9,crown:[3.4,.4]},top:8.5,side:3.2,back:4,fade:[1,8],thick:1.3,lift:.6,wave:[2,70,.3],clump:[7,.7],fuzz:.8,fly:.06,thin:.8,count:.95},Finn:{seed:127,flow:"whorl",melanin:[1,.3],grey:.96,line:{lift:1.5,temple:3,soft:1.2,bald:[9.6,.985]},top:2.6,side:2.4,back:2.8,fade:[0,7],thick:.9,lift:.65,wave:[2.5,26,.1],clump:[6,.65],fuzz:1,fly:.1,thin:.7,count:.7}};var Ut=17,Ta=22e3;var Ft=(i,e=0,t=1)=>Math.min(t,Math.max(e,i)),he=(i,e,t)=>i+(e-i)*t,Z=(i,e,t)=>{let n=Ft((t-i)/(e-i));return n*n*(3-2*n)},ct=(i,e)=>i[0]*e[0]+i[1]*e[1]+i[2]*e[2],Ot=i=>Math.hypot(i[0],i[1],i[2]),_e=i=>{let e=Ot(i)||1;return[i[0]/e,i[1]/e,i[2]/e]},mn=(i,e)=>[i[1]*e[2]-i[2]*e[1],i[2]*e[0]-i[0]*e[2],i[0]*e[1]-i[1]*e[0]],re=(i,e,t)=>[i[0]+e[0]*t,i[1]+e[1]*t,i[2]+e[2]*t],Qt=(i,e)=>_e(re(i,e,-ct(i,e))),Ra=i=>{let e=i*2654435761>>>0;return()=>{e=e+1831565813|0;let t=Math.imul(e^e>>>15,1|e);return t=t+Math.imul(t^t>>>7,61|t)^t,((t^t>>>14)>>>0)/4294967296}},Si=(i,e,t)=>{let n=0;if(i<=e[0])return t[0];for(;n<e.length-2&&i>e[n+1];)n++;return he(t[n],t[n+1],Ft((i-e[n])/(e[n+1]-e[n])))},Ai=(i,e,t)=>{let n=Math.sin(i*127.1+e*311.7+t*74.7)*43758.5453;return n-Math.floor(n)};function Be(i,e,t){let n=Math.floor(i),s=Math.floor(e),r=Math.floor(t),o=h=>h*h*(3-2*h),c=o(i-n),l=o(e-s),a=o(t-r),u=(h,f,d)=>Ai(n+h,s+f,r+d);return he(he(he(u(0,0,0),u(1,0,0),c),he(u(0,1,0),u(1,1,0),c),l),he(he(u(0,0,1),u(1,0,1),c),he(u(0,1,1),u(1,1,1),c),l),a)*2-1}var _s=class{constructor({lo:e,h:t,n},s){Object.assign(this,{lo:e,h:t,n,v:s,x0:e[0],y0:e[1],z0:e[2],k:1/t,n0:n[0],n1:n[1],n2:n[2]})}at(e,t,n,s){let{x0:r,y0:o,z0:c,k:l,n0:a,n1:u,n2:h,v:f}=this,d=(e-r)*l,p=(t-o)*l,y=(n-c)*l;if(d<-1||p<-1||y<-1||d>a||p>u||y>h)return s&&(s[0]=s[2]=0,s[1]=1),.032;d=d<0?0:d>a-1.001?a-1.001:d,p=p<0?0:p>u-1.001?u-1.001:p,y=y<0?0:y>h-1.001?h-1.001:y;let _=d|0,w=p|0,R=y|0,L=d-_,A=p-w,M=y-R,b=1,T=a,S=a*u,g=_+T*w+S*R,x=f[g],m=f[g+b],v=f[g+T],C=f[g+b+T],E=f[g+S],I=f[g+b+S],D=f[g+T+S],U=f[g+b+T+S],B=x+(m-x)*L,F=v+(C-v)*L,P=E+(I-E)*L,N=D+(U-D)*L,V=B+(F-B)*A,G=P+(N-P)*A;if(s){let q=((m-x)*(1-A)+(C-v)*A)*(1-M)+((I-E)*(1-A)+(U-D)*A)*M,k=(F-B)*(1-M)+(N-P)*M,X=G-V,H=Math.sqrt(q*q+k*k+X*X)||1;s[0]=q/H,s[1]=k/H,s[2]=X/H}return(V+(G-V)*M)/4e3}},Uf=[-6,-4,-2,0,1.6,2.2,3.4,5.2,6.6,7.8,8.8,9.6,10.6],Of=[-4,-2.8,-2.6,-2.6,3.5,4.2,4.5,5,6.2,7,8.2,9.4,11.5],Kn=[.9,13,-4.6];function Kr(i,e,t,n,s,r=0){let{line:o}=i,c=r&&r*Z(-5.4,-2.5,t)*Z(3.6,1.8,t),l=Math.abs(e),a=Z(0,4,n),u=i.seed,h=(o.lift??0)*a*Z(6,9,t),f=.22*Be(e*.9+u,t*.9,n*.9)+.12*Be(e*2.3,t*2.3+u,n*2.3)+.1*Be(u,e*.35,t*.3),d=(o.temple??0)*Math.exp(-(((l-5.2)/2)**2))*Z(5.5,8,t)*a,p=(o.peak??.25)*Math.exp(-((e/1.3)**2))*a,y=Si(t,Uf,Of)+c-n-1.3*h-1.5*d+p+f,_=Math.hypot((t-1.4)/4.4,(n-.1)/2.7)-1;if(l>5.5&&(s||!o.ear)&&(y=Math.min(y,_*3.2)),n>-2&&t<3.2&&(y=Math.min(y,t-1.9+f)),y=Math.min(y,(t+5.4-.7*Math.exp(-((l/2.2)**2))+.14*l+1.6*f)*.42),s)return y;let w=Z(-.4*(o.soft??.5),o.soft??.5,y)*Z(9.6,8.2,n+(o.lift??0)*0-2*Z(8.6,9.6,t));if(o.ear&&l>5.5&&(w*=Z(-.1,o.ear,(Math.hypot((t-1.5)/(3.75-(t>1.5?r:0)),(n-.1)/(2.2-(n<.1?r:0)))-1)*2.9+1.6*f+.35*Be(e*3.1,t*3.1,n*3.1+u))),o.crown){let R=Math.hypot(e-Kn[0],t-Kn[1],n-Kn[2]);w*=1-o.crown[1]*(1-Z(o.crown[0]*.45,o.crown[0]*1.3,R+1.2*f))}return o.bald&&(w*=1-o.bald[1]*Z(o.bald[0]-2.4,o.bald[0]+.6,t+.22*n*Z(-6,6,n)+1.4*f)),w*(i.thin?he(i.thin,1,Z(11,6,t)):1)}var Ff=i=>{let e=i.size,t=i.move;return{s:e,cm:n=>[-(n[2]-t[2])/e,(n[1]-t[1])/e,(n[0]-t[0])/e],m:n=>[t[0]+e*n[2],t[1]+e*n[1],t[2]-e*n[0]],dir:n=>[n[2],n[1],-n[0]],back:n=>[-n[2],n[1],n[0]]}};function Yr(i,e,t,n){let[s,r,o]=t,c=[0,-1,0],l;if(i.flow==="out")return _e(re(n,[0,.75,-.15],Z(2,8,o)));if(e===2)return Qt([i.fringe.sweep+(i.fringe.fan??0)*s,-.5,1],n);let a=[s-Kn[0],r-Kn[1],o-Kn[2]],u=Ot(a),h=Qt(a,n),f=mn(n,h),d=1.1*Math.exp(-u/3.2),p=_e([0,1,2].map(_=>h[_]*Math.cos(d)+f[_]*Math.sin(d)));if(i.flow==="part"){let _=e>=3?Ft(s/3,-1,1):e?1:-1,w=Z(-1,-6,o),R=Z(6,12,r);return l=Qt([_*he(1,.06,w),-.55,he(-.42,-.1,w)*R],n),_e(re(l,p,.6*w*R))}let y=Z(5,7.6,Math.abs(s));if(i.flow==="swept"){let _=-Math.sign(i.part),w=Z(-6,-2,o),R=i.order?1-Z(-2.5,3,s*-_-Math.abs(i.part)):e?0:1,L=Z(6,9,r);return l=_e(re(p,Qt([_*he(-1,1,R),he(-.8,.1,R),he(-.5,-.12,R)],n),3*w*L*(i.order??1))),_e(re(l,Qt([0,-1,-.55],n),1.6*y*(R?1-L*Z(4,0,s*_):1)))}return _e(re(re(p,Qt([0,-.2,1],n),(i.forward??0)*Z(9,12.5,r)*Z(-5,0,o)),Qt([0,-1,-.35],n),1.4*y))}var Ua=(i,e)=>i.tuck===2?Math.sign(e):i.tuck&&e*i.tuck>0?i.tuck:0,Oa=(i,e,t,n)=>Ua(i,e)&&t<5.4&&n>-2.6,Fa=[[.17,.55,1.3],[.1,1.6,.4],[.035,3.9,2.1]],Nt=[.042,[.014,2.7,1],[.01,6.1,0]],Jr=[-1.2,5],ka=(i,e)=>Fa.reduce((t,[n,s,r])=>t+n*Math.sin(s*e+r),i.part),kf=i=>(Nt[0]+Nt[1][0]*Math.sin(Nt[1][1]*i+Nt[1][2])+Nt[2][0]*Math.sin(Nt[2][1]*i+Nt[2][2]))*Z(...Jr,i),Ca=([i,e,t])=>`${i.toFixed(4)}*sin(${e.toFixed(3)}*z+${t.toFixed(3)})`,_v=`fn partLine(z:f32)->vec2f{ return vec2f(${Fa.map(Ca).join("+")},(${Nt[0].toFixed(4)}+${Nt.slice(1).map(Ca).join("+")})*smoothstep(${Jr[0].toFixed(2)},${Jr[1].toFixed(2)},z)); }`,Pa=(i,e,t,n)=>Oa(i,e,t,n)?4:i.fringe&&n>i.fringe.deep+.24*Math.abs(e)+1.1*Be(e*.9,n*.7,i.seed)&&Math.abs(e-.4)<i.fringe.half&&t>7.6?2:i.flow==="part"?n<-5.2||t<7&&n<-1?3:+(e>(i.parted?ka(i,n):i.part+.25*Math.sin(n*.7+i.seed)+.7*Be(e*1.7,n*1.7,i.seed))):i.flow==="swept"&&!i.order&&t>6&&n>-3.5?+(e*Math.sign(i.part)>Math.abs(i.part)+.2*Math.sin(n*.8+i.seed)+.7*Be(e*1.7,n*1.7,i.seed)):i.flow==="swept"?3:0;function zf(i,e,t,n){let s=Z(6.5,10.5,t),r=Z(1,-4,n),o=he(he(i.side,i.back,r),i.top,s);if(i.fade){let c=Z(i.fade[0]-5,i.fade[1],t);o=he(.22,o,.12+.88*c)}return o}function Ia(i,e,t,n,s,r,o,c){let l=e.cm(s),[a,u,h]=l,f=e.back(r),d=e.s,p=(i.crown??0)*Z(8,11.5,u)*Z(4.5,1,h),y=[0,0,0],_=.25,w=[s],R=Ft((u+4)/18),L=i.thick*he(.22,1,R)*he(.75,1.15,c())*(o===2?i.fringe.thick??.55:1)*(1+p),A=zf(i,a,u,h)*he(.94,1.04,c());if(o===2&&(A=12),i.form){let{at:F,r:P}=i.form,N=0,V=Yr(i,0,l,f);for(let G=0;G<16;G++){let q=re(l,V,N),k=Math.hypot((q[0]-F[0])/P[0],(q[1]-F[1])/P[1],(q[2]-F[2])/P[2]);N+=(1-k)*P[0]*.6,N<0&&(N=0)}A=Math.max(.5,N)*he(.93,1.05,c())*(1+.05*Be(a*.5,u*.5,h*.5+i.seed))}let M=_e(re(Yr(i,o,l,f),f,i.flow==="out"?0:i.lift*1.6*(1+p))),b=s;{let F=i.mess??.12;M=_e(re(M,[c()-.5,c()-.5,c()-.5],2*F))}let T=.1*Be(a,u,h+i.seed),S=.1*Be(a+9,u,h),g=A<14,x=.09*Z(0,6,A)*(i.roam??1),m=[.36+.2*c(),0,.3+.2*c()],v=[6.3*Be(a*.22,h*.22,i.seed),0,6.3*Be(a*.22,i.seed,h*.22)],C=Ua(i,a),E=C&&o!==2&&h>-2.6?1:0,I=[8*C,6.3+.9*c()+.1*Math.max(0,u-6),-3.1-.5*c()];o===4&&(E=0,A=h>.8?.5+.8*c():.3);let D=.5+.5*Be(a*1.7,h*1.7,i.seed+3),U=.3+1.1*c(),B=(i.cut?.layer??0)*c()**1.5;for(let F=0;F<A;F+=_){let P=e.cm(b),N=t.at(b[0],b[1],b[2],y)/d,V=e.back(y),G=n?n.at(b[0],b[1],b[2])/d:9,q=!1;if(G<N&&(q=!!i.land,n.at(b[0],b[1],b[2],y),N=G,V=e.back(y)),i.flow==="out")M=_e([M[0]+.02*(T+c()-.5),M[1]-.01*F*_,M[2]+.02*(S+c()-.5)]);else{let J=Z(4,1.6,N),Q=J*(o===2?1:g?.5:Z(-1,5,P[1])*.55+0),Re=Yr(i,o,P,V),ee=g?.05+.02*F:o===2?.3:.1+.3*Z(9,1,P[1])+.02*Math.min(F,10);M=[0,1,2].map(j=>M[j]+_*(Q*1.6*Re[j]+(j===1?-ee*2:0)+(j===0?T*.5:j===2?S*.5:0)+(g||j===1?0:x*Math.sin(F*m[j]+v[j]))));let se=Math.min(L*Z(0,o<2&&i.flow==="part"?6.5:2.2+L,F+.5),L)*(q?.2:1)*he(1,i.dome??1,Z(0,12.5,P[1])),ne=se-N;if(ne>0){let j=ct(M,V);M=re(M,V,Math.max(0,-j)*.8+ne*(g?.5:1.1)*_*2)}else i.dome&&P[1]>3?M=re(M,V,Math.max(-.6,ne)*_*1.6):P[1]>-1&&!g&&(M=N<3.15?re(M,V,ne*.35*_):re(_e(M),_e([-P[0],-9,-1.5-P[2]]),1.2*_));if(E)if(P[2]<-2.7)E=0;else{let j=re(I,P,-1),z=Ot(j);M=re(_e(M),Qt(j,V),_*he(2.6,.5,Z(3,10,z)))}else C&&o!==2&&P[0]*C>3&&P[1]<6&&P[1]>-3&&(M=re(M,[0,0,-1],_*1.4*Z(-3.6,-2,P[2])));if(C&&o!==2&&o!==4&&P[1]<0&&(M=re(M,[C*.55,0,i.cut.fore??0],_*.36*Z(0,-4,P[1])*Z(4.5,1,P[2])*Z(2,5,P[0]*C))),i.cut?.hang&&o!==2&&o!==4&&P[1]<3){let j=[P[0],0,P[2]+1.5],z=Ot(j);M=re(M,_e(j),_*1.2*Z(i.cut.hang,i.cut.hang-2,z))}if(o===2&&i.fringe.open){let j=P[0]-i.part,z=a<i.part?-1:1,W=i.fringe.open*Si(P[1],[-3,1,4.4,6,8,9.5],[7,6,1.4,.6,.2,0])+.35*Math.abs(a-i.part)*Z(8,5,P[1]);j*z<W&&(M=re(M,[z,0,0],Math.min(1.5,W-j*z)*_*.8))}if(i.sweep&&P[1]<9&&(M=re(M,[0,0,-1],_*i.sweep*Z(9,5,P[1])*Z(0,3.5,P[2]))),i.sweep&&o<2&&P[2]>2&&P[1]<11.5&&P[1]>-4){let j=o?1:-1,z=Si(P[1],[-4,5,8,10,11.5],[6.8,6.8,6.2,4,0])-P[0]*j;z>0&&(M=re(M,[j,.3,-.6],Math.min(1.6,.5+z)*_*2.2))}if(i.slim&&o!==2&&P[1]<8){let j=Math.abs(P[0])-i.slim*Si(P[1],[-10,-3,2,8],i.flare??[1,1,.98,.9])*he(.9,1,R);j>0&&(M=re(_e(M),[-Math.sign(P[0]),0,0],Math.min(1.2,1.1*j)*Z(8,6,P[1])*_*2))}if(i.turn&&P[1]<-3){let j=_e([-P[0],0,-1.5-P[2]]);M=re(M,j,i.turn*_*.16*Z(-4,-9,P[1]))}M=_e(M)}b=re(b,e.dir(M),_*d);let k=t.at(b[0],b[1],b[2],y),X=Math.min(.0012*F+4e-4,.003)+(G<9,0);if(k<X&&(b=re(b,y,X-k)),n){let J=n.at(b[0],b[1],b[2],y);J<.004&&(b=re(b,y,.004-J))}w.push(b);let H=e.cm(b);if(i.land&&o!==2&&H[1]<i.land+3*D**2&&n&&n.at(b[0],b[1],b[2])<.0055||o===2&&H[1]<i.fringe.cut-(i.fringe.tilt??0)*H[0]-(i.fringe.drop??0)*Z(i.fringe.from??3,6,Math.abs(H[0]))*(i.fringe.rag?1:U)+.1*Math.abs(H[0])*-1+(i.fringe.rag??.35)*Be(a*1.3,i.seed,u)+.2||i.cut&&o!==2&&H[1]<i.cut.y+B-i.cut.front*Ft(H[2]/6,-1,1)+(i.cut.rag??.7)*Be(a*.8,h*.8,i.seed))break}return Qr(w)}function Qr(i){let e=[0];for(let s=1;s<i.length;s++)e.push(e[s-1]+Ot(re(i[s],i[s-1],-1)));let t=e.at(-1),n=new Float32Array(3*Ut);for(let s=0,r=0;s<Ut;s++){let o=t*s/(Ut-1);for(;r<i.length-2&&e[r+1]<o;)r++;let c=i.length<2?0:Ft((o-e[r])/(e[r+1]-e[r]||1));for(let l=0;l<3;l++)n[3*s+l]=he(i[r][l],(i[r+1]??i[r])[l],c)}return{p:n,long:t}}function Bf(i,e,t=38){let n=r=>[i.p[3*r],i.p[3*r+1],i.p[3*r+2]],s=r=>_e(re(n(r+1),n(r),-1));for(let r=2;r<Ut-1;r++)if(e.cm(n(r))[1]<-5&&(ct(s(r-1),s(r))<Math.cos(t/57.3)||r<Ut-2&&ct(s(r-1),s(r+1))<Math.cos(1.6*t/57.3)))return Qr(Array.from({length:r+1},(o,c)=>n(c)));return i}function Vf(i,e,t,n=34){let s=Array.from({length:Ut},(l,a)=>[i.p[3*a],i.p[3*a+1],i.p[3*a+2]]),r=[0,0,0],o=Math.cos(n/57.3),c=!1;for(let l=0;l<12;l++)for(let a=2;a<Ut-1;a++){let u=e.cm(s[a])[1];if(u>9||u<-3)continue;let h=_e(re(s[a],s[a-1],-1)),f=_e(re(s[a+1],s[a],-1));if(ct(h,f)>o)continue;c=!0,s[a]=s[a].map((p,y)=>he(p,(s[a-1][y]+s[a+1][y])/2,.5));let d=t.at(...s[a],r);d<.003&&(s[a]=re(s[a],r,.003-d))}return c?Qr(s):i}function La(i,e,t,n,s=r=>!0){let{rest:r,nor:o,n:c}=i,l=i.common.a,a=new Float32Array(c),u=y=>y<c?y:l.dup[y-c];for(let y=0;y<c;y++)!l.part[y]&&s(y)&&(a[y]=t(...e.cm([r[3*y],r[3*y+1],r[3*y+2]])));let h=[],f=[],d=0,p=0;for(let y=0;y<l.tri.length;y+=3){let _=[u(l.tri[y]),u(l.tri[y+1]),u(l.tri[y+2])];if(Math.max(a[_[0]],a[_[1]],a[_[2]])<=.003||l.part[_[0]]||l.part[_[1]]||l.part[_[2]])continue;let[R,L,A]=_.map(b=>[r[3*b],r[3*b+1],r[3*b+2]]),M=Ot(mn(re(L,R,-1),re(A,R,-1)))/2;p+=M*(a[_[0]]+a[_[1]]+a[_[2]])/3,d+=M,h.push(_),f.push(d)}return{w:a,area:p,next(){for(let y=0;y<200;y++){let _=n()*d,w=0,R=f.length-1;for(;w<R;){let m=w+R>>1;f[m]<_?w=m+1:R=m}let L=h[w],A=n(),M=n();A+M>1&&(A=1-A,M=1-M);let b=[1-A-M,A,M],T=m=>[0,1,2].map(v=>b[0]*m[3*L[0]+v]+b[1]*m[3*L[1]+v]+b[2]*m[3*L[2]+v]),S=T(r),x=Math.min(a[L[0]],a[L[1]],a[L[2]])>.985?1:t(...e.cm(S));if(n()<x)return{w:x,p:S,n:_e(T(o)),q:L,b}}return null}}}var Zr=(i,e,t)=>(i+512)*1048576+(e+512)*1024+t+512;function Da(i,e,t,n){let s=[],r=new Map,o=e*e;for(let c=0;c<t&&s.length<n;c++){let l=i.next();if(!l)break;let[a,u,h]=l.p,f=Math.floor(a/e),d=Math.floor(u/e),p=Math.floor(h/e),y=!0;for(let _=f-1;_<f+2&&y;_++)for(let w=d-1;w<d+2&&y;w++)for(let R=p-1;R<p+2&&y;R++){let L=r.get(Zr(_,w,R));if(L){for(let A of L)if((A[0]-a)**2+(A[1]-u)**2+(A[2]-h)**2<o){y=!1;break}}}if(y){s.push(l);let _=Zr(f,d,p),w=r.get(_);w?w.push(l.p):r.set(_,[l.p])}}return s}function za({person:i,common:{a:e},n:t,rest:n,size:s}){let r=i.a.hair,o=d=>d<t?d:e.dup[d-t],c=new Float32Array(3*t),l=new Uint16Array(t),a=new Float32Array(t);for(let d=0;d<t;d++)a[d]=!e.part[d]&&(r[d]>2||(n[3*d+1]-i.move[1])/s>6.4)?1:0;let u=[];for(let d=0;d<e.tri.length;d+=3)for(let p=0;p<3;p++){let y=o(e.tri[d+p]),_=o(e.tri[d+(p+1)%3]);(a[y]||a[_])&&(u.push(3*y,3*_),l[y]++,l[_]++)}let h=Uint32Array.from(u),f=[...a.keys()].filter(d=>a[d]);for(let d=0;d<44;d++){c.fill(0);for(let y=0;y<h.length;y+=2){let _=h[y],w=h[y+1];c[_]+=n[w],c[_+1]+=n[w+1],c[_+2]+=n[w+2],c[w]+=n[_],c[w+1]+=n[_+1],c[w+2]+=n[_+2]}let p=d%2?-.52:.5;for(let y of f)for(let _=0;_<3;_++)n[3*y+_]+=p*(c[3*y+_]/l[y]-n[3*y+_])}}function Ba(i){let{n:e,rest:t}=i,n=i.common.a;!i.person.a.hair||i.healed||(i.healed=!0,za(i),i.L0=[n.foldA,n.foldB].map(s=>{let r=new Float32Array(e);for(let o=0;o<e;o++)r[o]=i.gap(t,s[2*o],s[2*o+1]);return r}),i.first=null,i.pose())}var Na=new WeakMap;function Gf(i,e){if(!i.still)return e;let{person:t,common:n,n:s,size:r}=e,o=n.a,c=Na.get(t);if(c)return c;let l=new Float32Array(t.a.p.subarray(0,3*s)).map((f,d)=>f*t.a.p.k+t.at[d%3]),a=new Float32Array(3*s),u={person:t,common:n,n:s,size:r,rest:l,nor:a},h=Uint32Array.from(o.tri,f=>3*(f<s?f:o.dup[f-s]));t.a.hair&&za(u);for(let f=0;f<h.length;f+=3){let d=h[f],p=h[f+1],y=h[f+2],_=l[d],w=l[d+1],R=l[d+2],L=l[p]-_,A=l[p+1]-w,M=l[p+2]-R,b=l[y]-_,T=l[y+1]-w,S=l[y+2]-R,g=A*S-M*T,x=M*b-L*S,m=L*T-A*b;for(let v=0;v<3;v++){let C=h[f+v];a[C]+=g,a[C+1]+=x,a[C+2]+=m}}for(let f=0;f<3*s;f+=3){let d=Math.hypot(a[f],a[f+1],a[f+2])||1;for(let p=0;p<3;p++)a[f+p]/=d}return Na.set(t,u),u}function en(i,e,t){let{S:n}=i,s=Ut,r=i.a[4*e+3],o=16*r,c=i.clumps,l=[0,1,2].map(D=>i.b[8*e+D]/255),a=i.b[8*e+3]/255,u=n.clump[1],h=n.wave[1]/1e3,f=[0,0,0],d=[0,0,0],p=[c[o],c[o+1],c[o+2]],y=0,_=Ft(t)*(s-1),w=Math.min(_|0,s-2);_-=w;for(let D=0;D<3;D++){let U=c[o+8+D];if(U<.01)continue;let B=3*c[o+4+D]*s;for(let F=0;F<3;F++)p[F]-=U*i.rest[B+F],f[F]+=U*i.rest[B+3*w+F],d[F]+=U*i.rest[B+3*w+3+F];y+=U*i.long[c[o+4+D]]}let R=_e(re(d,f,-1)),L=[c[o+12],c[o+13],c[o+14]],A=_e(re(L,R,-ct(R,L))),M=mn(R,A),b=t*y,T=a>.75?(a-.75)*4:0,S=u*Math.abs(c[o+11])*(1-.7*T),g=1-S*Z(0,.05,b)*Z(0,.5,t),x=6.2832*l[0],m=Math.sqrt(l[1])*n.clump[0]/2e3*(n.ends?he(.6,1.5,r*.618034%1):1)*Z(0,.035,b)*(1+.5*T)*he(1-.35*S,.5-.42*S,t*t),v=n.wave[0]/1e3*Z(n.wave[2]-.02,n.wave[2]+.4,t)*(.7+.6*c[o+3]),C=6.2832*(b/(h*(.8+.45*c[o+15]))+c[o+15]*7)*Math.sign(c[o+11])+(l[2]-.5)*he(2.2,.7,u),E=m*Math.cos(x)+v*Math.cos(C),I=m*Math.sin(x)+v*Math.sin(C);return{p:p.map((D,U)=>D+he(f[U],d[U],_)+i.a[4*e+U]*g+E*A[U]+I*M[U]),s:b,loose:T,c:r}}function Hf(i){let t=[0,0,0];for(let n=0;n<i.N;n++){let s=i.b[8*n+7];if(s>=87)continue;let r=s/255*i.clumps[16*i.a[4*n+3]+7],o=null,c=null;for(let l=0;l<=16;l++){let{p:a,s:u}=en(i,n,l/16*r),h=i.head.at(...a,t),f=Math.min(2e-4+.05*u,.0011);h<f&&h>-.02&&(a=re(a,t,(f-h)*Z(-.012,-.004,h)));let d=o&&_e(re(a,o,-1));if(c&&l>2&&ct(c,d)<.906){i.b[8*n+7]=Math.max(6,s*(l-1)/16);break}o=a,c=d}}}function qf(i,e=50){let n=[[.64,0,.77],[1,0,0],[.75,.3,.59],[.94,.3,.17]],s=Math.cos(e/57.3),r=new Map,o=[],c=[],l=(u,h,f)=>{let d=ct(h,u),p=ct(f,u),y=ct(h,h)-d*d,_=ct(f,f)-p*p,w=ct(h,f)-d*p;return y>.0625&&_>.0625&&w<s*Math.sqrt(y*_)},a=0;for(let u=0;u<i.N;u++){let h=i.b[8*u+7],f=h/255*i.clumps[16*i.a[4*u+3]+7];if(f*i.long[0]<.05)continue;let d=i.a[4*u+3];if(r.has(d)||r.set(d,[.5,.65,.8,1].some(y=>{let[_,w,R]=i.frame.cm(en(i,u,y*f).p);return R>-1.5&&w<-1&&w>-13&&Math.abs(_)>2})),!r.get(d))continue;let p=17;do p--,o[p]=i.frame.cm(en(i,u,p/16*f).p),p<16&&(c[p+1]=re(o[p+1],o[p],-1));while(p>2&&o[p][1]<-1.4);for(let y=p+1;y<16;y++){if(o[y][1]>-2||o[y][2]<-.5)continue;let _=Math.sign(o[y][0]);if(n.some(([w,R,L])=>l([w*_,R,L],c[y],c[y+1]))){i.b[8*u+7]=Math.max(6,Math.round(h*y/16)),a++;break}}}return a}function Wf(i,e,t=.003){for(let s=0;s<i.N;s++){let r=i.b[8*s+7],o=r/255*i.clumps[16*i.a[4*s+3]+7];{let c=en(i,s,o).p;if(c[1]>1.56&&i.frame.cm(c)[1]>-2.6)continue}for(let c=12;c<=32;c++){let{p:l}=en(i,s,c/32*o),[a,u,h]=i.frame.cm(l);if(u<-2.6-3.2*(i.b[8*s]/255)**2&&(Math.abs(a)<7&&h>-4.5&&h<1||Math.abs(a)<8.6&&h>-6&&h<-1.5)){i.b[8*s+7]=Math.floor(r*(c-1)/32);break}let f=Math.abs(a)>8.8;if(l[1]<1.56&&(f?i.chest.at(...l)<.007:e.at(...l)<t)){i.b[8*s+7]=Math.floor(r*(c-1)/32);break}}}}function Xf(i,e){let o=new Uint16Array(2097152),c=new Int32Array(128**3).fill(-1),l=new Int32Array(i.N*9),a=new Uint8Array(i.N);for(let h=0;h<i.N;h++)for(let f=0;f<9;f++){let{p:d,s:p}=en(i,h,(f+1)/9*i.b[8*h+7]/255*i.clumps[16*i.a[4*h+3]+7]),y=d.map((w,R)=>Math.floor((w-i.centre[R])/.004)+(R===1?84:64)),_=p<.025||y.some(w=>w<2||w>=126)?-1:y[0]+128*(y[1]+128*y[2]);if(l[h*9+f]=_,p>.03){let[w,R,L]=i.frame.cm(d);L>4&&R>-2&&Math.abs(w)<Si(R,[-2,5,8,10],[6.7,6.8,5.7,0])&&(a[h]=1)}_>=0&&c[_]!==h&&(c[_]=h,o[_]++)}let u=0;for(let h=0;h<i.N;h++){let f=a[h]>0;for(let d=0;d<9&&!f;d++){let p=l[h*9+d];if(p<0)continue;let y=0;for(let _=-1;_<2;_++)for(let w=-1;w<2;w++)for(let R=-1;R<2;R++)y+=o[p+_+128*(w+128*R)];f=y<=e}f||(i.cut.kept[h]=1,Va(i,u++,h))}return Ga(i,u)}var Va=(i,e,t)=>{i.a.copyWithin(4*e,4*t,4*t+4),i.b.copyWithin(8*e,8*t,8*t+8),i.rim[e]=i.rim[t],i.off?.copyWithin(3*e,3*t,3*t+3)},Ga=(i,e)=>(i.N=e,i.a=i.a.subarray(0,4*e),i.b=i.b.subarray(0,8*e),i);function Ha(i){let e=2166136261,t=n=>{e=Math.imul(e^n,16777619)};for(let n of JSON.stringify(i.S))t(n.charCodeAt(0));for(let n=0;n<8*i.N;n++)t(i.b[n]);for(let n=0;n<i.N;n++)t(i.a[4*n+3]);for(let n of i.rest)t(Math.round(n*1e4));return e>>>0}var qa=i=>({head:new _s(i.head,i.a.head),chest:i.chest?new _s(i.chest,i.a.chest):null,cuts:Object.fromEntries(Object.entries(i.a).filter(([e])=>e.startsWith("cuts")).map(([e,t])=>[e.slice(4),t]))});function jf(i,e){let[t,n,s]=new Uint32Array(e.slice(0,12).buffer);if(n!==i.N||t!==Ha(i))return!1;let r=e.subarray(12),o=8*(n+7>>3),c=0;for(let a=0;a<n;a++)r[a>>3]>>(a&7)&1&&Va(i,c++,a);let l=e.length-3*(s+3>>2);for(let a=0,u=0;a<c;a++)if(r[o+a>>3]>>(a&7)&1){let h=l+3*(u>>2),f=e[h]|e[h+1]<<8|e[h+2]<<16;i.b[8*a+7]=(f>>6*(u++&3)&63)<<2}return Ga(i,c),!0}function $f(i,e,t,n){let s=e.cm(t.p);if(s[1]<7||s[2]<-5.2)return 9;let r=s[0]-ka(i,s[2]),o=kf(s[2])*he(.3,1.9,Ai(n,3,i.seed)),c=r>0,l=Math.abs(r)<.35&&Ai(n,5,i.seed)<.32;return Math.abs(r)<2*o&&!l&&(t.p=e.m([s[0]+(c?1:-1)*(o-Math.abs(r)/2),s[1],s[2]])),+(c!==l)}function Wa(i,e,t,n=Ta){let s=Ea[i.name],r=Gf(s,e),o=r===e?null:k=>[0,1,2].map(X=>k.q.reduce((H,J,Q)=>H+k.b[Q]*(e.rest[3*J+X]-r.rest[3*J+X]),0)),c=Ra(s.draw??s.seed),l=c,a=Ff(r.person),u=(k,X,H)=>Kr(s,k,X,H),h=La(r,a,u,l),{head:f,chest:d}=t,p=Da(h,s.long?.0155:.0135,6e3,400),y=p.length,_=Ut,w=new Float32Array(3*y*_),R=new Float32Array(y),L=new Uint8Array(y);p.forEach((k,X)=>{L[X]=Pa(s,...a.cm(k.p));let H=s.bend?Vf(Bf(Ia(s,a,f,d,k.p,k.n,L[X],l),a),a,f):Ia(s,a,f,d,k.p,k.n,L[X],l);w.set(H.p,3*_*X),R[X]=H.long});let A=(k,X)=>s.wave[3]?((.7+.6*k)*Z(s.wave[3]/3,s.wave[3],100*X)-.7)/.6:k,M=Da(h,s.clump[0]/1e3,14e3,4e3),b=M.length,T=new Float32Array(16*b),S=new Uint8Array(b);M.forEach((k,X)=>{let H=a.cm(k.p),J=s.blur??0,Q=Pa(s,H[0]+(l()-.5)*(s.parted?0:.6)*J,H[1],H[2]+(l()-.5)*2.4*J),Re=Oa(s,...H)?4:Q===4?0:Q,ee=[[9,0],[9,0],[9,0]];S[X]=Re;for(let $=0;$<y;$++){let ie=p[$],le=Ot(re(ie.p,k.p,-1))+(L[$]===Re?0:L[$]===4||Re===4||L[$]<3&&Re<3?1:.012);le<ee[2][0]&&(ee[2]=[le,$],ee.sort((ge,Ee)=>ge[0]-Ee[0]))}let se=ee.map(([$])=>$>.9?0:1/($*$+2e-5)),ne=se[0]+se[1]+se[2]||1;se[0]||(se[0]=ne);let j=3*_*ee[0][1],z=$=>[w[j+3*$],w[j+3*$+1],w[j+3*$+2]],W=_e(re(z(_>>2),z(0),-1)),K=_e(re(z(_-1),z(_>>2),-1)),de=mn(W,K);Ot(de)<.15&&(de=re(mn(k.n,K),mn([0,1,0],K),.3)),Ot(de)<.1&&(de=mn([.3,.2,1],K)),de=_e(de);let ae=s.cut?.low===void 0?0:Math.max(0,s.cut.low-ee.reduce(($,[,ie],le)=>$+se[le]*a.cm([0,1,2].map(ge=>w[3*(_*ie+_-1)+ge]))[1],0)/ne),oe=ee.reduce(($,[,ie],le)=>$+se[le]*R[ie],0)/ne;T.set([...k.p,A(l(),ee.reduce(($,[,ie],le)=>$+se[le]*R[ie],0)/ne),ee[0][1],ee[1][1],ee[2][1],1+(s.rag??1)*he(-.14,ae?0:.04,l())-1.2*ae/Math.max(5,100*oe),se[0]/ne,se[1]/ne,se[2]/ne,(Re===2?s.fringe.pull??.55:s.ends?he(.45,1.15,Ai(X,7,s.seed)):1)*(s.sync||l()>.5?1:-1),...de,he(l(),Ft(.5+.6*Be(H[0]*.16,H[1]*.16,H[2]*.16+s.seed)),s.sync??0)],16*X)});let g=Math.round(n*s.count*Ft(h.area/.052,.25,1.15)),x=new Map,m=.009,v=Zr;M.forEach((k,X)=>{let H=v(...k.p.map(J=>Math.floor(J/m)));x.has(H)?x.get(H).push(X):x.set(H,[X])});let C=s.line.close??0,E=Ra((s.draw??s.seed)+7),I=C?La(r,a,(k,X,H)=>Math.abs(k)>4.4&&H<1?Math.max(0,Kr(s,k,X,H,!1,C)-u(k,X,H)):0,E):{area:0},D=Math.round(g*I.area/(h.area+I.area)),U=D?Math.floor(g/D):0,B=new Float32Array(4*g),F=new Uint8Array(8*g),P=new Uint8Array(g),N=o&&new Float32Array(3*g),V=0;for(let k=0;k<g;k++){let X=U&&k%U===U-1,H=(X?I:h).next();if(!H)break;let J=X?E:c,Q=s.parted?$f(s,a,H,k):9,Re=H.p.map(ae=>Math.floor(ae/m)),ee=9,se=0;for(let ae=-1;ae<2;ae++)for(let oe=-1;oe<2;oe++)for(let $=-1;$<2;$++){let ie=x.get(v(Re[0]+ae,Re[1]+oe,Re[2]+$));if(ie)for(let le of ie){let ge=M[le].p,Ee=(ge[0]-H.p[0])**2+(ge[1]-H.p[1])**2+(ge[2]-H.p[2])**2+(Q<2&&S[le]<2&&S[le]!==Q?3e-4:0);Ee<ee&&(ee=Ee,se=le)}}if(ee>4e-4)continue;B.set([...re(H.p,M[se].p,-1),se],4*V);let ne=s.window??1,j=he(2.2,s.window<.3?.8:1.15,Z(.2,.95,H.w)),z=J()<s.grey*he(.75,1.25,Z(8,0,Math.abs(a.cm(H.p)[2]-2))),W=1-(s.rag??1)*(.32*J()**2.2+(J()<.07?.4*J():0)),K=J()<s.fly&&!(s.sweep&&a.cm(H.p)[2]>0)?1:0,de=X?he(.05,.45,H.w*J()):s.long?he(.04,1,Z(.05,.75,H.w)):he(.3,1,Z(.02,.6,H.w));F.set([255*J(),255*J(),255*J(),K?205+50*J():180*J(),255*(1-ne)*J()**j,255*ne,z?255*he(.4,.95,J()**(s.grey<.3?2:s.grey<.7?1:.4)):s.pale&&!s.grey&&a.cm(H.p)[2]>0?190*Z(.97,.5,H.w):0,255*W*de],8*V),N&&N.set(o(H),3*V),P[V]=X?255:255*Z(.995,.8,H.w),!(s.ends&&!X&&H.w<.98&&Ai(k,11,s.seed)>Z(-.12,.3,H.w-.5-.55*Be(a.cm(H.p)[0]*1.3+7,a.cm(H.p)[1]*1.3,s.seed)-.2*Be(a.cm(H.p)[0]*3.4,a.cm(H.p)[1]*3.4,s.seed))&&a.cm(H.p)[1]>3&&a.cm(H.p)[2]>1)&&V++}let G={who:i,S:s,frame:a,centre:a.m([0,5,0]),G:y,C:b,N:V,rest:w,long:R,zone:L,clumps:T,a:B.subarray(0,4*V),b:F.subarray(0,8*V),rim:P,head:f,chest:d,share:C?h.w.map((k,X)=>(k=Math.min(1,k+.8*I.w[X]),s.ends&&r.rest[3*X+1]-a.m([0,3,0])[1]>0&&r.rest[3*X]-a.m([0,0,1])[0]>0?k**1.5:k)):h.w,area:h.area,roots:p,off:N},q=t.cuts?.[n];if(q&&jf(G,q))G.stored=!0;else{if(G.cut=s.lone&&{key:Ha(G),long:Uint8Array.from({length:V},(k,X)=>F[8*X+7]),kept:new Uint8Array(V)},s.bend&&(Hf(G),qf(G),t.cloth&&Wf(G,t.cloth)),G.cut)for(let k=0;k<V;k++){let X=8*k+7;F[X]!==G.cut.long[k]&&(F[X]&=252)}s.lone&&Xf(G,s.lone*n/(2*Ta))}if(N){let k=M.map(o);k.forEach((X,H)=>X.forEach((J,Q)=>{T[16*H+Q]+=J}));for(let X=0;X<G.N;X++)for(let H=0;H<3;H++)G.a[4*X+H]+=N[3*X+H]-k[G.a[4*X+3]][H]}return G}var Xa=({S:i,frame:e})=>t=>Kr(i,...e.cm(t),!1,i.line.close??0);var ja=16,Yf=1,Kf=[.03,.042,.075],Jf=[.105,.098,.092],Jn=(i,e,t)=>i+(e-i)*t;function kt(i,e,t){let n=Math.min(1,Math.max(0,(t-i)/(e-i)));return n*n*(3-2*n)}async function Ei(i,e,t=!1){let n=await fetch(new URL(i,e));if(!n.ok)throw Error("Could not load "+i);return t?new Response(n.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer():n.arrayBuffer()}async function Zf(i,e){let t=f=>createImageBitmap(new Blob([f],{type:"image/jpeg"})),[n,s]=await Promise.all([t(i),t(e)]),r=n.width,o=new OffscreenCanvas(r,r*1.5),c=o.getContext("2d",{willReadFrequently:!0});c.drawImage(n,0,0),c.drawImage(s,0,r,r,r/2),n.close(),s.close();let l=c.getImageData(0,0,r,o.height),a=l.data,u=f=>255*(1.055*f**(1/2.4)-.055),h=4*r*r;for(let f=0;f<h;f+=4){let d=.3*a[f]+.6*a[f+1]+.1*a[f+2];a[f]=a[f+1]=a[f+2]=Math.min(244,Math.max(136,d))}for(let f=h;f<a.length;f+=4){let d=.5+a[f]/255,p=a[f+1]/255,y=.9*a[f+2]/255,_=Math.max(0,p-.16)*Jn(.35,1,kt(.4,.62,p)),w=kt(.34,.84,p);a[f]=u(Jn(.58*d,.03,y)),a[f+1]=u(Jn(.335*d*(1-.47*_)*(1-.45*w),.016,y)),a[f+2]=u(Jn(.24*d*(1-.5*_)*(1-.3*w),.01,y))}return c.putImageData(l,0,0),o.transferToImageBitmap()}function Qf(i){let e=new Float32Array(2*gs*12),t=new O(...i[4]),n=Math.atan2(.0222,.0704),s=new O(...i[7]).sub(t).add(new O(0,-.0764,.0222));return[pa(1,n,n,s.toArray(),new O(-.008,0,0)),ga(ma(1,.035))].forEach((o,c)=>{let l=[t.x,t.y,c?-t.z:t.z],a=new ce().makeTranslation(...l);fa(e,12*c*gs,o.map(u=>u.premultiply(a)),c,l,1)}),e}function ed(i,e){let t=Qf(e);for(let n=0;n<i.pos.length/3;n++){let s=i.pos.subarray(3*n,3*n+3),r=i.nor.subarray(3*n,3*n+3),o,c;for(let l=6*n;l<6*n+6;l++){let a=i.bone[l]-45,u=i.wt[l];if(!(!u||a<0||a>=2*gs)){o??=[...s],c??=[...r];for(let h=0;h<3;h++){let f=a*12+h*4;o[h]+=u*(t[f]*s[0]+t[f+1]*s[1]+t[f+2]*s[2]+t[f+3]-s[h]),c[h]+=u*(t[f]*r[0]+t[f+1]*r[1]+t[f+2]*r[2]-r[h])}}}o&&(s.set(o),r.set(c))}}function td(i,e){let t=new Map;function n(s,r){t.set(s,(t.get(s)??0)+r)}for(let s=6*e;s<6*e+6;s++){let r=i.bone[s],o=i.wt[s];if(o)if(r<17)n(r,o);else if(r<45)n([2,8,3,9][Math.floor((r-17)/7)],o);else if(r<77){let c=(r-45)%16,l=c===0?4:c<=3?5:c<=12?6:7,a=r>=61&&c%3===1;a&&n(4,.5*o),n(l,a?.5*o:o)}else if(r<110)n(9,o);else{let c=[2,8,0][r-110];n(c,o/2),n(c+1,o/2)}}return[...t].sort((s,r)=>r[1]-s[1]).slice(0,4)}function nd(i,e){for(let[t,n]of e.lists){let s=new Map;for(let r of n){if(!s.has(r)){let o=e.part[r],c=e.pos.subarray(3*r,3*r+3),l=e.tint.subarray(3*r,3*r+3),a;if(o===1&&(l=[.55,.315,.225]),o===2||o===3){let h=o===2?Kf:Jf,f=o===2?.6:.72,d=.3*l[0]+.6*l[1]+.1*l[2],p=t<0?(d/f)**(o===2?1.5:1.6):1/f;l=h.map(y=>y*p),t>=0&&(a=[e.uv[2*r],e.uv[2*r+1]*2/3])}let u=i.point(c,e.nor.subarray(3*r,3*r+3),l,td(e,r),a);o===2&&i.shirt(u),s.set(r,u)}i.index.push(s.get(r))}}}function id(i,e,t){let{pos:n,nor:s,common:{a:r}}=e,o=Xa(t),c=new Uint32Array(e.all),l=e.eyes[0].at,a=l[1]-15.5*e.size,u=l[1]-6*e.size;for(let f of new Set(r.tri)){let d=f<e.n?f:r.dup[f-e.n],p=n.subarray(3*f,3*f+3),y=(1-kt(a,u,p[1]))*(1-kt(l[0]-.052,l[0]-.022,p[0])*kt(a-.02,a+.02,p[1]))*(1-e.W[d]),_=(.26+.74*r.shade[d]/255)*(1-.94*o(p)),w=r.part[d]===1?[.12,.04,.045]:r.part[d]===2?[.68,.38,.36]:[_,_,_],R=[r.uv[2*f]/65535,(2+r.uv[2*f+1]/65535)/3];c[f]=i.point(p,s.subarray(3*f,3*f+3),w,[[ja,1-y],[Yf,y]],R)}for(let f of r.tri)i.index.push(c[f]);let h=new Yt(1,36,24).rotateZ(-Math.PI/2);for(let f of e.eyes){let d=i.count(),p=h.attributes.normal;for(let y=0;y<p.count;y++){let _=new O().fromBufferAttribute(p,y),w=new O(...f.at).addScaledVector(_,f.r*.992),R=_.x>.983?[.006,.005,.003]:_.x>.915?[.06,.072,.039]:[.56,.49,.44],L=(1-.73*kt(.05,.38,_.y))*(1-.65*kt(.24,.7,Math.abs(_.z))),A=.88*Math.exp(-((_.y-.14)**2+(_.z-.11)**2)/.002);i.point(w.toArray(),_.toArray(),R.map(M=>M*L+A))}for(let y of h.index.array)i.index.push(d+y)}h.dispose()}function sd(i,e){let t=new O(...e.frame.m([0,3,0]));for(let n=0;n<e.N;n++){let s=e.b[8*n+7]/255*e.clumps[16*e.a[4*n+3]+7];if(s<.03)continue;let r=Math.ceil(12*s),o=[];for(let u=0;u<=r;u++)o.push(new O(...en(e,n,s*u/r).p));let c=o.map((u,h)=>h===0||h===r?u:u.clone().multiplyScalar(.6).addScaledVector(o[h-1],.2).addScaledVector(o[h+1],.2)),l=.62+.86*e.b[8*n]/255,a;for(let u=0;u<=r;u++){let h=c[u],f=u/r,d=c[Math.min(u+1,r)].clone().sub(c[Math.max(0,u-1)]).normalize(),p=h.clone().sub(t);p.y=Math.max(p.y,-.02);let y=d.clone().cross(p).normalize();a&&y.dot(a)<0&&y.negate(),a=y;let _=.0032*Jn(.08,1,kt(0,.16,f))*(1-.94*kt(.68,1,f)),w=l*Jn(.7,1.25,f),R=[.039*w,.02*w,.012*w],L=i.count();for(let A of[-1,1])i.point(h.clone().addScaledVector(y,A*_).toArray(),p.clone().normalize().addScaledVector(y,A*.23).normalize().toArray(),R);u&&i.index.push(L-2,L-1,L,L,L-1,L+1)}}}async function $a(i,e=document.baseURI){let[t,n,s,r,o]=await Promise.all([Ei("ana-clothes-mesh.bin",e,!0),Ei("face.bin",e),Ei("ana.bin",e),Ei("ana.hair.bin",e),Ei("skin.jpg",e),ha()]),c=Ma(t);if(i.length!==17||c.rests[0].some((b,T)=>b.some((S,g)=>Math.abs(S-i[T][g])>1e-6)))throw Error("Ana needs the 17-link rest pose");let l=Zf(c.picture,o),a=new xs(vs(n),vs(s),{uneven:0,age:.06,wide:.955,soft:1});a.openLook=!0;let u=new ys(a,31);u.resting=jr.Ana,u.step(1/60);for(let b=0;b<16;b++)a.step(1/60);Ba(a);let h=Wa({name:"Ana"},a,qa(vs(r)),1050),f=[],d=[],p=[],y=[],_=[],w=[],R=[],L=[],A={index:L,count:()=>R.length,shirt:b=>{R[b]+=10},point(b,T,S,g=[[ja,1]],x){f.push(...b),d.push(...T),p.push(...S),w.push(...x??[0,0]);let m=g.reduce((v,C)=>v+C[1],0);for(let v=0;v<4;v++)y.push(g[v]?.[0]??0),_.push((g[v]?.[1]??0)/m);return R.push(+!!x)-1}},M=wa(c,!1);return ed(M,i),nd(A,M),id(A,a,h),sd(A,h),{position:Float32Array.from(f),normal:Float32Array.from(d),color:Float32Array.from(p),joints:Uint8Array.from(y),weights:Float32Array.from(_),uv:Float32Array.from(w),layer:Uint8Array.from(R),index:Uint32Array.from(L),picture:await l}}var Ya=16,eo={arrayStride:56,attributes:[["float32x3",0],["float32x3",12],["float32x3",24],["float32x2",36],["float32",44],["uint8x4",48],["unorm8x4",52]].map(([i,e],t)=>({format:i,offset:e,shaderLocation:t}))};function bs({position:i,normal:e,color:t,uv:n,layer:s,joints:r,weights:o,index:c}){let l=i.length/3,a=new ArrayBuffer(eo.arrayStride*l),u=new Float32Array(a),h=new Uint8Array(a);if(!Number.isInteger(l)||e.length!==i.length||t.length!==i.length)throw Error("Invalid surface");for(let f=0;f<l;f++){let d=f*14;for(let _=0;_<3;_++)u[d+_]=i[f*3+_],u[d+_+3]=e[f*3+_],u[d+_+6]=t[f*3+_];u[d+9]=n?.[2*f]??0,u[d+10]=n?.[2*f+1]??0,u[d+11]=s?.[f]??0;let p=0,y=0;for(let _=0;_<4;_++){let w=r?.[4*f+_]??0,R=o?.[4*f+_]??(_===0?1:0);if(!(w>=0&&w<Se&&R>=0&&R<=1.001))throw Error("Out of range joint or weight");let L=d*4+48+_;h[L]=w,h[L+4]=Math.round(255*R),h[L+4]>h[d*4+52+y]&&(y=_),p+=h[L+4]}if(Math.abs(p-255)>2)throw Error("Unnormalised skin");h[d*4+52+y]+=255-p}return{vertices:h,indices:Uint32Array.from(c)}}var Ms=`
struct Actor {
  loc:vec4f,   // metres xyz and heading
  motion:vec4f,// ground velocity xz, stride phase, activity
  body:vec4f,  // body type, envelope radius, individual speed and seed
  sense:vec4f  // neck turn, alertness, interest and time
}
const LINKS=${Se}u;
fn forward(yaw:f32)->vec2f{return vec2f(sin(yaw),cos(yaw));}
`;function Ja(i,e,t,n,s){i.min.x=-Math.max(Math.max(-e.x+s.x,-n.x+s.z),(-t.x+s.y+Math.max(-e.x+s.x,-n.x+s.z))/2),i.max.x=Math.max(Math.max(e.x+s.x,n.x+s.z),(t.x+s.y+Math.max(e.x+s.x,n.x+s.z))/2),i.min.y=-Math.max(Math.max(-e.y+s.x,-n.y+s.z),(-t.y+s.y+Math.max(-e.y+s.x,-n.y+s.z))/2),i.max.y=Math.max(Math.max(e.y+s.x,n.y+s.z),(t.y+s.y+Math.max(e.y+s.x,n.y+s.z))/2),i.min.z=-Math.max(Math.max(-e.z+s.x,-n.z+s.z),(-t.z+s.y+Math.max(-e.z+s.x,-n.z+s.z))/2),i.max.z=Math.max(Math.max(e.z+s.x,n.z+s.z),(t.z+s.y+Math.max(e.z+s.x,n.z+s.z))/2)}var Ka=[0,0,262144,409600,506944,576888,629934,671720,705581,733630,757279,777510,795029,810356,823886,835923,846705,856422,865226,873241,880571,887301,893503,899237,904555,909501,914113,918424,922463,926255,929823,933186,936361,939364,942208,944906,947469,949907,952229,954443,956556,958575,960507,962357,964130,965831,967464,969033,970542,971994,973393,974741,976041,977296,978508,979679,980811,981906,982966,983993,984988,985953,986888,987796,988677,989533,990365,991173,991959,992724,993468,994193,994899,995586,996256,996909,997546,998167,998773,999365,999943,1000507,1001058,1001597,1002124,1002639,1003143,1003636,1004118,1004590,1005052,1005504,1005947,1006381,1006806,1007222,1007630,1008030,1008422,1008807,1009185,1009555,1009919,1010276,1010626,1010970,1011308,1011640,1011966,1012286,1012600,1012909,1013213,1013512,1013806,1014095,1014379,1014658,1014933,1015203,1015469,1015731,1015989,1016243,1016493,1016739,1016981,1017219,1017454,1017685,1017913,1018138,1018359,1018577,1018792,1019004,1019213,1019419,1019622,1019822,1020020,1020215,1020407,1020597,1020784,1020969,1021151,1021331,1021508,1021683,1021856,1022027,1022196,1022362,1022526,1022688,1022848,1023006,1023162,1023316,1023469,1023620,1023769,1023916,1024061,1024205,1024347,1024487,1024626,1024763,1024899,1025033,1025166,1025297,1025427,1025555,1025682,1025807,1025931,1026054,1026175,1026295,1026414,1026532,1026648,1026763,1026877,1026990,1027102,1027212,1027321,1027429,1027536,1027642,1027747,1027851,1027954,1028056,1028157,1028257,1028356,1028454,1028551,1028647,1028742,1028836,1028929,1029022,1029114,1029205,1029295,1029384,1029472,1029560,1029647,1029733,1029818,1029902,1029986,1030069,1030151,1030232,1030313,1030393,1030472,1030551,1030629,1030706,1030783,1030859,1030934,1031009,1031083,1031156,1031229,1031301,1031373,1031444,1031514,1031584,1031653,1031722,1031790,1031858,1031925,1031992,1032058,1032124,1032189,1032254,1032318,1032382,1032445,1032508,1032570,1032632,1032693];function Za(i){return i<Ka.length?Ka[i]/1048576:1}function Qa(i){if(!i?.root?.type)throw Error("Expected a Lucid document with a root node");let e=i.fieldVersion===1?24e4:48e3;function t(n,s){if(--e<0||s>100)throw Error("Lucid document exceeds the complexity limit");if(typeof n=="number"&&!Number.isFinite(n))throw Error("Expected a finite Lucid number");if(n&&typeof n=="object")for(let[r,o]of Object.entries(n)){if(r==="__proto__"||r==="constructor"||r==="prototype")throw Error("Invalid Lucid key");t(o,s+1)}}t(i,0)}var Xe=(i,e=-1/0,t=1/0)=>{if(!Number.isFinite(i)||i<e||i>t)throw Error("Invalid Lucid physics value");return i};function Zn(i){if(!Array.isArray(i)||i.length!==3||!i.every(Number.isFinite))throw Error("Expected a Lucid physics vector");return i}var to=(i,e)=>Math.hypot(e[0]-i[0],e[1]-i[1],e[2]-i[2]);function rd(i,e){let t=[];function n(r){return Array.isArray(r)?r.map(n):r?.var?e[r.var]:r}function s(r,o){if(!(!r||typeof r!="object")){if(o>128)throw Error("Lucid physics tree too deep");r.physics&&t.push({name:r.id||"body_"+t.length,pos:n(r.transform?.translate),radius:n(r.params?.r)??.5,radiusVar:r.params?.r?.var,mass:r.physics.type==="static"?0:r.physics.mass,restitution:r.physics.restitution}),r.child&&s(r.child,o+1);for(let c of r.children??[])s(c,o+1)}}return s(i,0),t}function el(i,e){let t=i.physics,n=Xe(t.dt??1/60,.001,1),s=Xe(t.iterations??4,1,100);if(!Number.isInteger(s))throw Error("Expected whole Lucid iteration count");let r=Xe(t.damping??.99,0,1),o=Zn(t.gravity??[0,-9.8,0]),c=t.bounds??{},l=[c.minX??-1/0,Xe(t.groundY??-2),c.minZ??-1/0],a=[c.maxX??1/0,1/0,c.maxZ??1/0];for(let v of[0,2])l[v]!==-1/0&&Xe(l[v]),a[v]!==1/0&&Xe(a[v],l[v]);let u=new Map,h=new Map,f=t.bodies??rd(i.root,e);if(!Array.isArray(f)||f.length>128)throw Error("Invalid Lucid body count");let d=f.map((v,C)=>{let E=v.name??"body_"+C;if(typeof E!="string"||u.has(E))throw Error("Invalid or duplicate Lucid body "+E);let I=Xe(v.mass??1,0),U={point:Zn(v.pos??[0,0,0]).slice(),correction:[0,0,0],velocity:Zn(v.velocity??[0,0,0]).slice(),name:E,w:I===0?0:Xe(1/I),radius:Xe(v.radius??.3,0),radiusVar:v.radiusVar,bounce:Xe(v.restitution??.7,0,1)};return u.set(E,U),U}),p=d.map(v=>v.bounce),y=p.reduce((v,C)=>v+C,0)/Math.max(1,d.length);function _(v){Xe(v,0,1);for(let[C,E]of d.entries()){let I=p[C];v<y?E.bounce=I*v/y:v>y?E.bounce=I+(1-I)*(v-y)/(1-y):E.bounce=I}}e.restitution!==void 0&&_(e.restitution);function w(v){if(!u.has(v))throw Error("Unknown Lucid physics body "+v);return u.get(v)}for(let[v,C]of Object.entries(i.params??{})){if(C?.physics?.property!=="position")continue;let E=w(C.physics.body);h.set(v,E),E.point.splice(0,3,...Zn(e[v]))}let R=v=>Xe(v,0)/(n*n),L=(t.distanceConstraints??[]).map(v=>{let C=w(v.bodyA),E=w(v.bodyB);return{a:C,b:E,length:Xe(v.length??to(C.point,E.point),0),alpha:R(v.compliance??0)}}),A=(t.positionConstraints??[]).map(v=>{let C=w(v.body),E=["x","y","z"].indexOf(v.axis??"y");if(E<0)throw Error("Invalid Lucid target axis");let I=Xe([v.baseX,v.baseY,v.baseZ][E]??C.point[E]);return{body:C,axis:E,base:I,driver:v.rigTarget,alpha:R(v.compliance??.01)}});if(L.length+A.length>1024)throw Error("Too many Lucid constraints");let M=new Map;for(let v of A){if(!v.driver||v.axis===1)continue;let C=v.driver+":"+v.axis,E=M.get(C);E||M.set(C,E={min:-1/0,max:1/0}),E.min=Math.max(E.min,l[v.axis]+v.body.radius-v.base),E.max=Math.min(E.max,a[v.axis]-v.body.radius-v.base),v.range=E}let b=d.filter(v=>A.some(C=>C.body===v&&C.axis===1&&C.driver));for(let v of b)v.pin=[0,2].filter(C=>!A.some(E=>E.body===v&&E.axis===C)),v.origin=v.point.slice();function T(v,C){let E=v.w+C.w;if(!E)return;let I=to(v.point,C.point),D=v.radius+C.radius-I;if(D<=0)return;let U=0;for(let F=0;F<3;F++){let P=I?(C.point[F]-v.point[F])/I:+(F===0);U+=P*(v.velocity[F]-C.velocity[F])}let B=Math.max(0,U)*(1+Math.min(v.bounce,C.bounce))/E;for(let F=0;F<3;F++){let P=I?(C.point[F]-v.point[F])/I:+(F===0);v.point[F]-=P*D*(v.w/E),C.point[F]+=P*D*(C.w/E),v.velocity[F]-=P*B*v.w,C.velocity[F]+=P*B*C.w}}function S(v){let C=Array.isArray(e.gravity)?e.gravity:o;for(let E of d)if(E.w)for(let I=0;I<3;I++)E.correction[I]=0,E.velocity[I]+=C[I]*n,E.point[I]+=E.velocity[I]*n,E.velocity[I]*=r;for(let E of A){E.lambda=0;let I=E.driver?Xe(v[E.driver]):0;E.range&&(I=Math.min(E.range.max,Math.max(E.range.min,I))),E.target=E.base+I}for(let E of L)E.lambda=0;for(let E=0;E<s;E++){for(let I of A){let{body:D,axis:U,target:B,alpha:F}=I;if(!D.w)continue;let P=(B-D.point[U]-F*I.lambda)/(D.w+F);I.lambda+=P,D.correction[U]+=P*D.w,D.point[U]+=P*D.w}for(let I of L){let{a:D,b:U,length:B,alpha:F}=I,P=to(D.point,U.point);if(P<1e-6||!(D.w+U.w))continue;let N=(P-B-F*I.lambda)/(D.w+U.w+F);I.lambda+=N;let V=N/P;for(let G=0;G<3;G++){let q=(U.point[G]-D.point[G])*V;D.correction[G]+=D.w*q,U.correction[G]-=U.w*q,D.point[G]+=D.w*q,U.point[G]-=U.w*q}}for(let I of b)for(let D of I.pin)I.point[D]=I.origin[D],I.velocity[D]=0,I.correction[D]=0;for(let I of d)if(I.w)for(let D=0;D<3;D++){let U=l[D]+I.radius,B=a[D]-I.radius;I.point[D]<U?(I.point[D]=U,I.velocity[D]<0&&(I.velocity[D]*=-I.bounce),D===1&&Math.abs(I.velocity[D])<.1&&(I.velocity[D]=0)):I.point[D]>B&&(I.point[D]=B,I.velocity[D]>0&&(I.velocity[D]*=-I.bounce))}for(let I=0;I<d.length;I++)for(let D=I+1;D<d.length;D++)T(d[I],d[D])}for(let E of d)for(let I=0;I<3;I++)E.velocity[I]+=E.correction[I]/n}function g(v,C){let E=h.get(v);E&&(E.point.splice(0,3,...Zn(C)),E.velocity.fill(0));for(let I of d)I.radiusVar===v&&(I.radius=Xe(C,0));v==="restitution"&&_(C)}function x(v){for(let C of d)v["phys_"+C.name]=C.point;for(let[C,E]of h)v[C]=E.point}function m(v,C){let E=w(v);Zn(C);for(let I=0;I<3;I++)E.velocity[I]+=C[I]*E.w}return{dt:n,advance:S,publish:x,edit:g,impulse:m}}var nl=2*Math.PI,As=i=>i-Math.floor(i),Ti=(i,e,t)=>i+(e-i)*t,Es=(i,e=0,t=1)=>Math.max(e,Math.min(i,t)),il=(i,e)=>+(e>=i);function ws(i,e,t){if(i===e)return il(i,t);let n=Es((t-i)/(e-i));return n*n*(3-2*n)}var io=i=>As(Math.sin(i)*43758.5453123);function sl(i,e=0,t=0){let n=Math.floor(i)+57*Math.floor(e)+113*Math.floor(t),[s,r,o]=[i,e,t].map(a=>ws(0,1,As(a))),c=a=>Ti(io(a),io(a+1),s),l=a=>Ti(c(a),c(a+57),r);return Ti(l(n),l(n+113),o)}function tl(i,e,t=0,n=0,s=4){let r=0;for(let o=0;o<Es(Math.floor(s),0,6);o++){let c=2**o,l=sl(e*c,t*c,n*c);r+=(i?Math.abs(l*2-1):l)*.5/c}return r}var Ss={add:(...i)=>i.reduce((e,t)=>e+t,0),sub:(i,e=0)=>i-e,mul:(...i)=>i.reduce((e,t)=>e*t,1),div:(i,e)=>e===0?0:i/e,mod:(i,e)=>e===0?0:i-e*Math.floor(i/e),neg:i=>-i,atan:(i,e)=>e===void 0?Math.atan(i):Math.atan2(i,e),sqrt:i=>Math.sqrt(Math.max(0,i)),step:il,smoothstep:ws,fract:As,mix:Ti,lerp:Ti,hash:io,noise:sl,clamp:Es,fbm:(...i)=>tl(!1,...i),turbulence:(...i)=>tl(!0,...i)};for(let i of["min","max","abs","sin","cos","tan","asin","acos","log","exp","pow","floor","ceil","round"])Ss[i]=Math[i];function _t(i,e){if(!Number.isFinite(i))throw Error("Invalid Lucid scalar "+e);return i}function no(i,e){return Array.isArray(i)&&i.length===3?i.map(t=>_t(t,e)):_t(i,e)}function zt(i,e,t,n=0){if(n>64)throw Error("Lucid expression too deep");if(typeof i=="number")return()=>i;let s=typeof i=="string"?i:i?.var??(i?.type==="var"?i.name:null);if(s)return t?.(s),()=>_t(e[s],s);if(i&&typeof i.expr=="object")return zt(i.expr,e,t,n+1);if(i?.value!==void 0)return zt(i.value,e,t,n+1);let r=i?.expr??i?.op;if(!Object.hasOwn(Ss,r)||!Array.isArray(i.args)||i.args.length>128)throw Error("Invalid Lucid rig operator "+r);let o=i.args.map(c=>zt(c,e,t,n+1));return()=>_t(Ss[r](...o.map(c=>c())),r)}function od(i,e,t){let n=As(e/nl);switch(i){case"step":return ws(0,.3,n)-ws(.5,.8,n);case"linear":return t;case"triangle":return 1-4*Math.abs(n-.5);case"cos":return Math.cos(e);case"sin":return Math.sin(e);default:throw Error("Unsupported Lucid waveform "+i)}}function ad(i){let e=/^when (\w+) > ([\d.]+), (\w+)\.max = ([\d.]+) - \((\w+) - ([\d.]+)\) \* ([\d.]+)$/.exec(i.rule);if(!e||e[1]!==i.driver||e[5]!==i.driver||e[3]!==i.follower)return;let[t,n,s,r]=[e[2],e[4],e[6],e[7]].map(o=>_t(Number(o),"coupling"));return o=>{let c=_t(o[i.driver],i.driver);c>t&&(o[i.follower]=Math.min(o[i.follower],n-(c-s)*r))}}function ld(i,e,t){let n=[],s=[],r=new Set,o=new Set;function c(l){if(o.has(l)||!Object.hasOwn(i.derived??{},l))return;if(r.has(l)||r.size>=128)throw Error("Cyclic or too deep Lucid derivation "+l);r.add(l);let a=zt(i.derived[l],e,c);r.delete(l),o.add(l),n.push(()=>{e[l]=a()})}for(let[l,a]of Object.entries({...i.bounds,...i.constraints}))if(a.type==="coupled"){let u=ad(a);u&&n.push(()=>u(e))}else s.push(()=>{let u=e[l];(u<a.min||u>a.max)&&t.push({param:l,value:u,severity:a.severity??"warning",reason:a.reason})});for(let l of Object.keys(i.derived??{}))c(l);for(let[l,a]of Object.entries({...i.animation,...i.phase})){let u=zt(a.driver,e),h=Object.entries(a.followers??a.coupling??{}).map(([f,d])=>{let p=zt(d.phase??0,e),y=zt(d.amplitude??1,e),_=zt(d.offset??0,e);return w=>{e[l+"_"+f]=_t(_()+y()*od(d.waveform??"sin",w+nl*p(),w),f)}});n.push(()=>{let f=u();for(let d of h)d(f)})}for(let[l,a]of Object.entries(i.chains??{})){let{maxBend:u=1/0,taper:h=1}=a.constraints??{},f=a.bend===void 0?null:zt(a.bend,e);for(let[d]of(a.joints??[]).entries()){let p=l+"_joint"+d;n.push(()=>{let y=_t((f?f():e[p]??0)*h**d,p);e[p]=Es(y,-u,u),y!==e[p]&&t.push({param:p,value:y,severity:"clamped"})})}}for(let[l,a]of Object.entries(i.conserved??{})){let u=a.params??[],h=a.target??1;u.length<2||n.push(()=>{let f=u.includes(a.adjust)?a.adjust:null,d=u.reduce((p,y)=>y===f?p:p*_t(e[y],y),1);f&&d!==0?e[f]=_t(h/d,l):a.warn&&Math.abs(d-h)>(a.tolerance??0)*(Math.abs(h)||1)&&t.push({param:l,value:d,severity:"warning"})})}return()=>{t.length=0;for(let l of n)l();for(let l of s)l()}}function cd(i){let e=i.rig??{},t=new Map(Object.entries(e.derived??{}));for(let[r,o]of Object.entries({...e.animation,...e.phase}))for(let[c,l]of Object.entries(o.followers??o.coupling??{}))t.set(r+"_"+c,[o.driver,l.phase,l.amplitude,l.offset]);for(let[r,o]of Object.entries(e.chains??{}))if(o.bend!==void 0)for(let[c]of(o.joints??[]).entries())t.set(r+"_joint"+c,o.bend);let n=new Set;function s(r,o=0){if(o>256)throw Error("Lucid tree too deep");return typeof r=="string"?r==="time"?!0:t.has(r)&&s(t.get(r),o+1):!r||typeof r!="object"||n.has(r)?!1:(n.add(r),r.animate===!0||r.type==="customExpr"||r.type==="ref"&&Object.hasOwn(i.defs??{},r.id)&&s(i.defs[r.id],o+1)?!0:Object.values(r).some(c=>s(c,o+1)))}return s(i.root)}function rl(i,e={}){let t=Object.create(null),n=Object.create(null),s=[],r=Object.create(null);for(let[w,R]of Object.entries(i.params??{}))R?.value!==void 0&&(r[w]=no(R.value,w));function o(w,R){if(!Object.hasOwn(r,w)||Array.isArray(r[w])!==Array.isArray(R))throw Error("Invalid Lucid parameter "+w);return no(R,w)}for(let[w,R]of Object.entries(e))r[w]=o(w,R);let c=ld(i.rig??{},t,s),l=!!i.physics?.enabled||cd(i),a,u,h;function f(w){Object.assign(t,n),t.time=w,a?.publish(t),c()}function d(){u=h=0;for(let[w,R]of Object.entries(r))n[w]=no(R,w);return a=i.physics?.enabled?el(i,n):null,f(0),t}function p(w,R){let L=o(w,R);return a?.edit(w,L),n[w]=L,f(u),t}function y(w){if(!Number.isFinite(w)||w<0)throw Error("Invalid Lucid timestep");if(u+=w,a){let R=a.dt;for(h+=Math.min(256*R,w);h+1e-10>=R;)h-=R,f(u-h),a.advance(t)}return f(u),t}function _(w,R){if(!a)throw Error("No Lucid physics scene");a.impulse(w,R)}return d(),{params:n,values:t,violations:s,step:y,set:p,reset:d,impulse:_,animated:l}}var Ts=Object.freeze(Ss);function tn(i,e){let t;for(let n of e)n?.sources&&(t?t!==n.sources&&(t=[...new Set([...t,...n.sources])]):t=n.sources);return t&&(i.sources=t),i}function ud(i,e){if(Array.isArray(e)){if(i.length===e.length&&Object.is(i.value[0],e[0])&&Object.is(i.value[1],e[1])&&Object.is(i.value[2],e[2]))return!1;if(i.length=e.length,e.length===3){let t=i.vector??=[0,0,0];t[0]=e[0],t[1]=e[1],t[2]=e[2],i.value=t}else i.value=e}else{if(i.length===-1&&Object.is(i.value,e))return!1;i.length=-1,i.value=e}return!0}function ol(i){let e=new Map,t=[],n=[],s=0,r=!0;function o(a){let u=e.get(a);if(!u){let h={name:a,stamp:0,length:-2,value:0,vector:null};t.push(h),u=()=>h.value,u.sources=[h],e.set(a,u)}return u}function c(a,u,h){let f=tn({run:u,stamp:0},a);if(!f.sources){u();return}n.push(f),h&&(h.sources=[f])}function l(){let a=r;s++;let u=a;for(let h of t)ud(h,i[h.name])&&(h.stamp=s,u=!0);if(!u)return!1;r=!0;for(let h of n){if(!a){let f=h.sources,d=0;for(;d<f.length&&f[d].stamp!==s;)d++;if(d===f.length)continue}h.run(),h.stamp=s}return r=!1,!0}return{channel:o,schedule:c,update:l}}var hl={f32:1,vec2:2,vec3:3,vec4:4},hd={f32:"f32",vec2:"vec2f",vec3:"vec3f",vec4:"vec4f",bool:"bool"},fd={f32:"float",vec2:"vec2",vec3:"vec3",vec4:"vec4",bool:"bool"},Ri=i=>i===1?"f32":"vec"+i,gn=i=>hl[i]??0,fl=["sin","cos","tan","exp","log","sqrt","abs","floor","fract","sign","inverseSqrt"],dl=["min","max","clamp","mix","step","smoothstep","pow","atan2"],al=Object.freeze([...fl,...dl,"dot","length","distance","cross","reflect"]),ll={wgsl:{},glsl:{inverseSqrt:"inversesqrt",atan2:"atan"}},so={add:"+",sub:"-",mul:"*",div:"/"},ro={lt:"<",gt:">",le:"<=",ge:">=",eq:"==",ne:"!="},dd=new Set(["do","let","var","set","when","return"]),Rs=new Set([..."fn let var const struct return if else for while loop break continue switch case default discard true false".split(" "),..."in out inout uniform layout flat smooth sample input output filter common partition active texture buffer shared".split(" "),..."float int uint bool vec2 vec3 vec4 mat2 mat3 mat4 f32 i32 u32 vec2f vec3f vec4f highp mediump lowp precision".split(" "),..."self ref mod noise half fixed long short double unsigned enable requires diagnostic alias override select".split(" "),...Object.keys(so),...Object.keys(ro),..."and or not neg if sum at do set when".split(" ")]),yn=/^[a-zA-Z_][a-zA-Z0-9_]*$/,oo=class extends Error{},te=(i,e)=>{throw new oo((i?i+": ":"")+e)},cl=i=>i!==null&&typeof i=="object"&&!Array.isArray(i)&&typeof i.expr=="string",ul=i=>Array.isArray(i.args)?i.args:[];function xn(i,e){Number.isFinite(i)||te("","non-finite number "+i);let t=String(Math.abs(i));return/[.e]/.test(t)?t.includes("e")&&!t.includes(".")&&(t=t.replace("e",".0e")):t+=".0",i<0||Object.is(i,-0)?"(-"+t+")":t}function ao(i,e){e!=="wgsl"&&e!=="glsl"&&te("","unknown language "+e);let t=e==="wgsl"?hd:fd,n=i.structs??{},s=i.consts??{},r=new Map,o=b=>{let T=n[b];if(!T)return null;let S={};for(let g=0;g<T.length;g+=2)S[T[g]]=T[g+1];return S},c=(b,T)=>{if(t[b])return t[b];if(n[b])return b;te(T,"unknown type "+b)},l=[];for(let[b,T]of Object.entries(n)){yn.test(b)||te(b,"bad struct name");let S=[];for(let g=0;g<T.length;g+=2){let[x,m]=[T[g],T[g+1]];(!yn.test(x)||Rs.has(x))&&te(b,"bad field name "+x),S.push(e==="wgsl"?x+":"+c(m,b):c(m,b)+" "+x+";")}l.push(e==="wgsl"?"struct "+b+"{"+S.join(",")+"}":"struct "+b+"{"+S.join("")+"};")}let a=new Map;for(let[b,T]of Object.entries(s)){if(yn.test(b)||te(b,"bad const name"),typeof T=="number")a.set(b,"f32");else if(Array.isArray(T)&&T.every(x=>typeof x=="number")&&T.length>=2&&T.length<=4)a.set(b,Ri(T.length));else if(Array.isArray(T)){a.set(b,"list");continue}else te(b,"bad const value");let S=a.get(b),g=typeof T=="number"?xn(T):t[S]+"("+T.map(x=>xn(x)).join(",")+")";l.push(e==="wgsl"?`const m_${b}:${t[S]}=${g};`:`const ${t[S]} m_${b}=${g};`)}let u=(b,T,S)=>{let g=T.args??[];g.length%2&&te(S,"args are name type pairs");let x=[];for(let m=0;m<g.length;m+=2)(!yn.test(g[m])||Rs.has(g[m]))&&te(S,"bad argument name "+g[m]),c(g[m+1],S),x.push([g[m],g[m+1]]);return c(T.type,S),{name:b,params:x,type:T.type}},h=b=>e==="wgsl"?`fn m_${b.name}(${b.params.map(([T,S])=>T+":"+c(S)).join(",")})->${c(b.type)}`:`${c(b.type)} m_${b.name}(${b.params.map(([T,S])=>c(S)+" "+T).join(",")})`;for(let[b,T]of Object.entries(i.externs??{}))r.set(b,u(b,T,"extern "+b));if(e==="glsl")for(let b of Object.keys(i.externs??{}))l.push(h(r.get(b))+";");function f(b,T){let S="function "+b;(!yn.test(b)||Rs.has(b)||al.includes(b))&&te(S,"bad function name"),r.has(b)&&te(S,"defined twice");let g=u(b,T,S);r.set(b,g);let x=new Map(g.params.map(([C,E])=>[C,{type:E,mutable:!1}])),m=[],v=!1;d(T.body,x,m,1,g,S,()=>v=!0),v||te(S,"no (return ...)"),l.push(h(g)+`{
`+m.join(`
`)+`
}`)}function d(b,T,S,g,x,m,v){(!cl(b)||!dd.has(b.expr))&&te(m,"expected a statement, got "+JSON.stringify(b)?.slice(0,60));let C=ul(b),E=" ".repeat(g),I=D=>{let[U,B]=C;(C.length!==2||typeof U!="string"||!yn.test(U))&&te(m,"("+b.expr+" name value)"),(Rs.has(U)||al.includes(U)||r.has(U)||U in s)&&te(m,"the name "+U+" is taken"),T.has(U)&&te(m,U+" is already defined (use a new name)");let F=w(B,T,m);F.type==="list"&&te(m,"a list is not a value"),T.set(U,{type:F.type,mutable:D}),S.push(E+(e==="wgsl"?`${D?"var":"let"} ${U}=${F.code};`:`${c(F.type)} ${U}=${F.code};`))};switch(b.expr){case"do":for(let D of C)d(D,T,S,g,x,m,v);return;case"let":return I(!1);case"var":return I(!0);case"set":{let[D,U]=C;(C.length!==2||typeof D!="string")&&te(m,"(set name value)");let B=D.split(".")[0];T.get(B)?.mutable||te(m,"set "+D+": "+B+" is not a (var ...)");let P=w(D,T,m),N=p(w(U,T,m),P.type,m,"set "+D);S.push(E+`${D}=${N};`);return}case"when":{let[D,...U]=C,B=w(D,T,m);B.type!=="bool"&&te(m,"(when ...) needs a bool condition");let F=[],P=new Map(T);for(let N of U)d(N,P,F,g+1,x,m,()=>{});S.push(E+`if(${B.code}){`,...F,E+"}");return}case"return":{C.length!==1&&te(m,"(return value)");let D=p(w(C[0],T,m),x.type,m,"return");S.push(E+`return ${D};`),v();return}}}function p(b,T,S,g){if(b.type===T)return b.code;if(b.type==="f32"&&gn(T)>1)return`${t[T]}(${b.code})`;te(S,`${g}: expected ${T}, got ${b.type}`)}function y(b,T,S){let g=b.split("."),x,m=g[0];if(T.has(m)){let v=T.get(m);if(v.value!==void 0)return g.length>1&&te(S,"a loop index has no fields"),{code:xn(v.value),type:"f32"};x=v.type}else if(a.has(m)){if(x=a.get(m),x==="list")return{code:null,type:"list",name:m};g[0]="m_"+m}else te(S,"unknown name "+m);for(let v of g.slice(1)){let C=o(x);if(C)v in C||te(S,x+" has no field "+v),x=C[v];else if(gn(x)>1&&/^([xyzw]{1,4}|[rgba]{1,4})$/.test(v)){let E=gn(x);[...v].map(D=>"xyzw".indexOf(D)>=0?"xyzw".indexOf(D):"rgba".indexOf(D)).some(D=>D>=E)&&te(S,`${b}: no such component of ${x}`),x=Ri(v.length)}else te(S,`${b}: ${x} has no part ${v}`)}return{code:g.join("."),type:x}}function _(b,T,S){let g=1;for(let x of b){let m=gn(x.type);m||te(T,`${S}: ${x.type} is not a number or vector`),m>1&&g>1&&m!==g&&te(T,`${S}: mixes vec${g} and vec${m}`),g=Math.max(g,m)}return Ri(g)}function w(b,T,S){if(typeof b=="number")return{code:xn(b),type:"f32"};if(typeof b=="boolean")return{code:String(b),type:"bool"};if(typeof b=="string")return y(b,T,S);b?.var&&te(S,"$"+b.var+": material parameters are not supported yet; use a number"),cl(b)||te(S,"not an expression: "+JSON.stringify(b)?.slice(0,60));let g=b.expr,x=ul(b);if(g==="sum"){let[E,I,D]=x;(typeof E!="string"||!yn.test(E)||!Number.isInteger(I)||I<1||I>16)&&te(S,"(sum index count expression), count 1..16");let U=[],B=null;for(let F=0;F<I;F++){let P=new Map(T);P.set(E,{type:"f32",value:F});let N=w(D,P,S);B??=N.type,N.type!==B&&te(S,"sum: terms differ in type"),U.push("("+N.code+")")}return{code:"("+U.join("+")+")",type:B}}if(g==="at"){let[E,I]=x,D=typeof E=="string"?s[E]:null,U=w(I,T,S),B=T.get(I)?.value;(!Array.isArray(D)||a.get(E)!=="list")&&te(S,"(at LIST i): LIST is a const list"),(B===void 0||U.type!=="f32")&&te(S,"(at LIST i): i is a (sum ...) index");let F=D[B];if(typeof F=="number")return{code:xn(F),type:"f32"};if(Array.isArray(F)&&F.length>=2&&F.length<=4)return{code:t[Ri(F.length)]+"("+F.map(P=>xn(P)).join(",")+")",type:Ri(F.length)};te(S,"at: bad list element")}let m=x.map(E=>w(E,T,S));if(m.some(E=>E.type==="list")&&te(S,g+": a list is only read by (at LIST i)"),g in so){(m.length<2||(g==="sub"||g==="div")&&m.length!==2)&&te(S,`(${g} ...) arity`);let E=_(m,S,g);return{code:"("+m.map(I=>I.code).join(so[g])+")",type:E}}if(g==="neg")return m.length!==1&&te(S,"(neg a)"),_(m,S,g),{code:"(-"+m[0].code+")",type:m[0].type};if(g in ro)return(m.length!==2||m.some(E=>E.type!=="f32"))&&te(S,`(${g} a b) compares two scalars`),{code:`(${m[0].code}${ro[g]}${m[1].code})`,type:"bool"};if(g==="and"||g==="or")return(m.length<2||m.some(E=>E.type!=="bool"))&&te(S,`(${g} ...) of bools`),{code:"("+m.map(E=>E.code).join(g==="and"?"&&":"||")+")",type:"bool"};if(g==="not")return(m.length!==1||m[0].type!=="bool")&&te(S,"(not bool)"),{code:"(!"+m[0].code+")",type:"bool"};if(g==="if"){(m.length!==3||m[0].type!=="bool")&&te(S,"(if bool a b)");let[E,I,D]=m,U=I.type===D.type?I.type:_([I,D],S,"if"),B=p(I,U,S,"if"),F=p(D,U,S,"if");return{code:e==="wgsl"?`select(${F},${B},${E.code})`:`((${E.code})?(${B}):(${F}))`,type:U}}if(g in hl&&g!=="f32"){let E=gn(g),I=m.reduce((D,U)=>D+gn(U.type),0);return(m.some(D=>!gn(D.type))||!(I===E||m.length===1&&I===1))&&te(S,`(${g} ...) needs ${E} components`),{code:`${t[g]}(${m.map(D=>D.code).join(",")})`,type:g}}if(n[g]){let E=n[g];m.length*2!==E.length&&te(S,`(${g} ...) takes ${E.length/2} values`);let I=m.map((D,U)=>p(D,E[2*U+1],S,g+"."+E[2*U]));return{code:`${g}(${I.join(",")})`,type:g}}if(fl.includes(g))return m.length!==1&&te(S,`(${g} a)`),_(m,S,g),{code:`${ll[e][g]??g}(${m[0].code})`,type:m[0].type};if(dl.includes(g)){let E={min:2,max:2,clamp:3,mix:3,step:2,smoothstep:3,pow:2,atan2:2}[g];m.length!==E&&te(S,`(${g} ...) takes ${E} values`);let I=_(m,S,g);return{code:`${ll[e][g]??g}(${m.map(D=>p(D,I,S,g)).join(",")})`,type:I}}if(g==="dot"||g==="distance")return(m.length!==2||m[0].type!==m[1].type)&&te(S,`(${g} a b) of one type`),{code:`${g}(${m[0].code},${m[1].code})`,type:"f32"};if(g==="length")return m.length!==1&&te(S,"(length a)"),{code:`length(${m[0].code})`,type:"f32"};if(g==="cross")return(m.length!==2||m.some(E=>E.type!=="vec3"))&&te(S,"(cross vec3 vec3)"),{code:`cross(${m[0].code},${m[1].code})`,type:"vec3"};if(g==="reflect")return(m.length!==2||m[0].type!==m[1].type)&&te(S,"(reflect i n)"),{code:`reflect(${m[0].code},${m[1].code})`,type:m[0].type};let v=r.get(g);v||te(S,"unknown function "+g),v.params.length!==m.length&&te(S,`(${g} ...) takes ${v.params.length} values`);let C=m.map((E,I)=>p(E,v.params[I][1],S,g+" "+v.params[I][0]));return{code:`m_${g}(${C.join(",")})`,type:v.type}}for(let[b,T]of Object.entries(i.functions??{}))f(b,T);let R=Object.entries(i.materials??{}).sort((b,T)=>b[1].id-T[1].id),L=new Set,A=i.contract;for(let[b,T]of R){(!Number.isInteger(T.id)||T.id<0||T.id>255||L.has(T.id))&&te("material "+b,"needs a unique :id 0..255"),L.add(T.id),A.models.includes(T.model)||te("material "+b,":model is one of "+A.models.join(", "));let S=g=>({expr:"return",args:[g]});f("surface_"+b,{args:A.surface.args,type:A.surface.type,body:{expr:"do",args:[{expr:"var",args:["s",A.surface.input]},T.surface??{expr:"do",args:[]},S("s")]}}),T.shade&&f("shade_"+b,{args:A.shade.args,type:A.shade.type,body:{expr:"do",args:[{expr:"var",args:["rgb",A.shade.input]},T.shade,S("rgb")]}})}let M=(b,T,S,g)=>{let x=u(b,{args:["id","f32",...S.args],type:S.type},b),m=S.args.filter((C,E)=>E%2===0),v=R.filter(([,C])=>T==="surface"||C.shade).map(([C,E])=>` if(id==${xn(E.id)}){return m_${T}_${C}(${m.join(",")});}`);r.set(b,x),l.push(h(x)+`{
`+v.join(`
`)+`
 return `+g+`;
}`)};A&&(M("surface","surface",A.surface,A.surface.fallback),M("shade","shade",A.shade,A.shade.fallback));for(let[b,T]of Object.entries(i.models??{}))f(b,T);return l.join(`
`)}var lo=new Set(["__proto__","prototype","constructor"]),pd=/^[a-zA-Z_][\w.-]*$/,md=/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/,pl=new Map([["true",!0],["false",!1],["nil",null]]),gd=new Set(["translate","rotate","rotate-q","rotate-axis","mat4","scale"]),yd=new Set(["union","intersect","subtract","smoothUnion","smoothSubtract","smoothIntersect","group"]),xd=new Set(["transform","material","repeat","mirror","radial","round","shell","displace"]),vd=new Set(["comment","notes","id","material","physics","exposeId","glsl","axis","k","count","period","thickness","octaves","noiseType","animate","amount","cond"]),co=i=>i!==null&&typeof i=="object"&&!Array.isArray(i),_d=i=>co(i)&&typeof i.type=="string"&&i.type.length>0;function bd(i){let e=i?.fieldVersion===1?24e4:6e4;function t(n,s){if(s>96||--e<0)throw Error("Lucid S-expression complexity limit exceeded");if(!(n===null||typeof n=="string"||typeof n=="boolean"||Number.isFinite(n))){if(!Array.isArray(n)&&!(co(n)&&[Object.prototype,null].includes(Object.getPrototypeOf(n))))throw Error("Expected a finite JSON value");for(let[r,o]of Object.entries(n)){if(lo.has(r))throw Error("Invalid Lucid key "+r);t(o,s+1)}}}if(t(i,0),!_d(i?.root))throw Error("Expected a Lucid scene with a root node")}function Md(i,e){return e==="params"||e==="transform"?[null,e]:e.startsWith("node.")?[null,e.slice(5)]:i==="round"&&e==="radius"?[null,"r"]:i==="displace"&&e==="freq"?[null,"scale"]:i==="displace"&&e==="strength"?[null,"amount"]:gd.has(e)?["transform",e==="rotate-q"?"rotateQ":e==="rotate-axis"?"rotateAxis":e]:vd.has(e)?[null,e]:["params",e]}function ml(i){return wd(i,null,"library")}function wd(i,e,t="scene"){if(typeof i!="string"||i.length>2097152)throw Error("Expected Lucid text of at most 2 MiB");let n=0,s=0,r=36e4;function o(A){let M=i.slice(0,n).split(`
`);throw new SyntaxError("Lucid S-expression at "+M.length+":"+(M.at(-1).length+1)+" \u2014 "+A)}function c(){for(;n<i.length;)if(/\s/.test(i[n]))n++;else if(i[n]===";"){let A=i.indexOf(`
`,n);n=A<0?i.length:A+1}else break;return i[n]}function l(A){c()!==A&&o("Expected "+A),n++,A==="("||A==="["?++s>96&&o("Nesting limit exceeded"):(A===")"||A==="]")&&s--}function a(){--r<0&&o("Token limit exceeded")}function u(){let A=n++;for(;n<i.length;){let M=i[n++];if(M==="\\")n++;else if(M==='"')try{return JSON.parse(i.slice(A,n))}catch{o("Invalid string escape")}}o("Unterminated string")}function h(){c(),a();let A=n;for(;n<i.length&&!/[\s()\[\]{}"$:;,]/.test(i[n]);)n++;return n===A&&o("Expected a symbol"),i.slice(A,n)}function f(){let A=c()==='"'?u():h();return lo.has(A)&&o("Invalid Lucid key "+A),A}function d(A,M,b){lo.has(M)&&o("Invalid Lucid key "+M),Object.hasOwn(A,M)&&o("Duplicate field "+M),A[M]=b}function p(){a();let A=c();if(A==='"')return u();if(A==="$")return n++,{var:f()};if(A==="["){l("[");let b=[];for(;c()!=="]";)b.push(p());return l("]"),b}if(A==="("){l("(");let b=f(),T;if(b==="map")T=y();else{let S=[];for(;c()!==")";)S.push(p());T={expr:b,args:S}}return l(")"),T}let M=h();if(pl.has(M))return pl.get(M);if(md.test(M)){let b=Number(M);if(Number.isFinite(b)||o("Non-finite number"),e){let T=Symbol();return e.set(T,{start:n-M.length,end:n,value:b}),T}return b}return(!pd.test(M)||["NaN","Infinity"].includes(M))&&o("Invalid atom "+M),M}function y(A=!1){let M={};for(;c()===":";){l(":");let b=f();d(M,A&&b==="desc"?"description":b,p())}return M}function _(A){let M=n,b=0;for(;n<i.length;){let T=i[n];if(T==='"'){u();continue}if(n++,(T==="{"||T==="[")&&++b+s>96&&o("Legacy JSON nesting limit exceeded"),(T==="}"||T==="]")&&--b===0){let S;try{S=JSON.parse(i.slice(M,n))}catch{o("Invalid legacy JSON")}return S.type!==A&&o("Legacy JSON node type mismatch"),S}}o("Unterminated legacy JSON")}function w(){l("(");let A=f();if(c()==="{"){let T=_(A);return l(")"),T}let M={type:A};A==="ref"&&c()!==":"&&c()!==")"&&(M.id=f());let b=[];for(;c()!==")";){if(c()==="("){b.push(w());continue}l(":");let T=f(),[S,g]=Md(A,T),x=p();T==="rotate-axis"&&((!Array.isArray(x)||!(x.length===4||x.length===2))&&o("Expected [axis angle] or [x y z angle]"),x={axis:x.length===2?x[0]:x.slice(0,3),angle:x.at(-1)}),S?(Object.hasOwn(M,S)||(M[S]={}),co(M[S])||o("Expected "+S+" record"),d(M[S],g,x)):d(M,g,x)}return l(")"),yd.has(A)?b.length&&d(M,"children",b):A==="select"&&b.length===2?(d(M,"a",b[0]),d(M,"b",b[1])):xd.has(A)&&b.length===1?d(M,"child",b[0]):b.length&&o("Unexpected child count for "+A),M}function R(A){let M={};for(;c()==="(";){l("(");let b=f();A==="defs"?d(M,b,w()):d(M,b,c()===":"||c()===")"?y(!0):p()),l(")")}return M}if(l("("),t==="library"){h()!=="library"&&o("Expected (library ...)");let A={};for(;c()!==")";){l("(");let M=f();["structs","consts","functions","externs","materials","models"].includes(M)||o("Unknown library section "+M),d(A,M,R(M)),l(")")}return l(")"),c()!==void 0&&o("Trailing input after library"),A}h()!=="scene"&&o("Expected (scene ...)");let L={};for(c()==='"'&&(L.title=u());c()!==")";)if(c()===":")l(":"),d(L,f(),p());else{l("(");let A=f();A==="root"?d(L,A,w()):A==="params"||A==="defs"||A==="materials"?d(L,A,R(A)):["rig","physics","camera"].includes(A)?d(L,A,y()):o("Unknown scene section "+A),l(")")}if(l(")"),c()!==void 0&&o("Trailing input after scene"),e){let A=function(M,b){if(typeof M=="symbol"){let T=e.get(M);return T.pointer=b,T.value}if(M&&typeof M=="object")for(let T of Object.keys(M)){let S=T.replaceAll("~","~0").replaceAll("/","~1");M[T]=A(M[T],b+"/"+S)}return M};A(L,"")}return bd(L),L}var Sd=`
(library
 (structs
  (Ctx :fields [p vec3 loc vec3 q vec3 turn vec4 view vec3 ng vec3 sun vec3 fur f32 footprint f32 species f32 wear f32 env f32 along f32 rest vec3 bend vec4])
  (Surface :fields [albedo vec3 n vec3 spec f32 rough f32 scatter vec3 cavity f32 sheen vec3 diffuse f32 glow f32 rim vec3 emitColor vec3 emit f32 blend f32 opacity f32])
  (Light :fields [flame vec4 beacon vec4 accent vec4 control vec4 lamp f32])
  (HardTerms :fields [albedo vec3 diffuse vec3 fresnel f32 sky vec3 horizon vec3 glint vec3 key vec3 nh f32 ndl f32 fill vec3]))
 (consts
  ; Hair (docs/crumble-c-anatomy-20261215.md): inward displacement depth (also the field shader's hairRelief),
  ; the Turing wavenumber k_c (scripts/fields/turing-kc.mjs), its six fixed directions and phases, the locks.
  (HAIR_DEPTH 0.035)
  (TURING_K 7)
  (TURING_DIRS [[0.894 0.447 0] [-0.276 0.447 0.851] [-0.276 0.447 -0.851] [0.724 -0.447 0.526] [0.724 -0.447 -0.526] [0 1 0]])
  (TURING_PHASE [0.3 1.9 4.1 2.6 5.2 0.8])
  (LOCK_DEPTH 0.04)
  (LOCK_SCALE [7 1.4 7])
  ; A medusa's bell (finish jelly), in the bell's frame (metres; y the axis, the apex at 0): the gonads' ring
  ; centre and ring radius, the ring canal's radius; for the jellyfish of worlds/jellyfish.js (1.2 m bell).
  (GONAD_R 0.42)
  (GONAD_W 0.2)
  (RING_R 1.02))
 (functions
  (unit :args [p vec3] :type vec3 :body (return (mul p (inverseSqrt (max 1e-18 (dot p p))))))
  (spin :args [q vec4 v vec3] :type vec3
   :body (return (add v (mul 2 (cross q.xyz (add (cross q.xyz v) (mul q.w v)))))))
  (hash3 :args [p vec3] :type f32
   :body (do (let q (fract (mul p 0.1031)))
             (let r (add q (vec3 (dot q (add q.yzx (vec3 33.33))))))
             (return (fract (mul (add r.x r.y) r.z)))))
  (noise3 :desc "Value noise in 0..1." :args [p vec3] :type f32
   :body (do (let i (floor p)) (let f (fract p)) (let u (mul f f (sub (vec3 3) (mul 2 f))))
             (let a (mix (mix (hash3 i) (hash3 (add i (vec3 1 0 0))) u.x) (mix (hash3 (add i (vec3 0 1 0))) (hash3 (add i (vec3 1 1 0))) u.x) u.y))
             (let b (mix (mix (hash3 (add i (vec3 0 0 1))) (hash3 (add i (vec3 1 0 1))) u.x) (mix (hash3 (add i (vec3 0 1 1))) (hash3 (add i (vec3 1 1 1))) u.x) u.y))
             (return (mix a b u.z))))
  (grad3 :args [i vec3] :type vec3
   :body (do (let h (mul (hash3 i) 6.2832)) (let z (sub (mul (hash3 (add i (vec3 17.1))) 2) 1))
             (let r (sqrt (max 0 (sub 1 (mul z z))))) (return (vec3 (mul r (cos h)) (mul r (sin h)) z))))
  (corner :args [i vec3 f vec3 o vec3] :type f32 :body (return (dot (grad3 (add i o)) (sub f o))))
  (perlin3 :desc "Perlin gradient noise, about -1..1." :args [p vec3] :type f32
   :body (do (let i (floor p)) (let f (fract p))
             (let u (mul f f f (add (mul f (sub (mul f 6) (vec3 15))) (vec3 10))))
             (let x0 (mix (corner i f (vec3 0 0 0)) (corner i f (vec3 1 0 0)) u.x))
             (let x1 (mix (corner i f (vec3 0 1 0)) (corner i f (vec3 1 1 0)) u.x))
             (let x2 (mix (corner i f (vec3 0 0 1)) (corner i f (vec3 1 0 1)) u.x))
             (let x3 (mix (corner i f (vec3 0 1 1)) (corner i f (vec3 1 1 1)) u.x))
             (return (mul 1.6 (mix (mix x0 x1 u.y) (mix x2 x3 u.y) u.z)))))
  (cell :args [p vec2] :type f32
   :body (do (let u (fract (mul p.xyx 0.1031))) (let v (add u (vec3 (dot u (add u.yzx (vec3 33.33))))))
             (return (fract (mul (add v.x v.y) v.z)))))
  (scour :desc "One pass of wire wool. The two channels hold scuffed lacquer and deeper cuts. Coordinates in mm."
   :args [uv vec2 extent vec2 fw f32] :type vec2
   :body (do
     (let grid (div uv extent))
     (let h (cell (floor grid)))
     (let d (sub (fract grid) (vec2 0.5)))
     (let k (sub (fract (mul h 19.7)) 0.5))
     (let j (sub (fract (mul h 6.13)) 0.5))
     (let x (add d.x (mul 0.47 j)))
     (let slope (add (mul k 2.8) (mul x 2.9 (sub (fract (mul h 13.8)) 0.5))))
     (let y (mul extent.y (add d.y (mul 0.59 (sub h 0.5)) (mul x slope))))
     (let tail (sub 1 (smoothstep 0.065 (add 0.425 (mul k 0.22)) (abs x))))
     (let fade (mul tail (sub 1 (smoothstep 0.37 0.5 (max (abs d.y) (abs d.x))))))
     (let band (sub 1 (smoothstep 0 (add 12 (mul j 12)) (abs y))))
     (let freq (add 0.39 (mul 0.49 h) (mul x k 0.34)))
     (let fibre (mul y freq))
     (let wire (abs (sub (fract fibre) 0.5)))
     (let scale (mul freq fw))
     (let width (clamp scale 0.15 0.5))
     (let rake (fract (add (mul (floor fibre) 0.382) (mul 9 h))))
     (let strand (mul (sub 1 (smoothstep 0 width wire)) (div 0.19 width) (add 0.045 (mul 0.94 rake))))
     (let wool (mul band (mix strand 0.1 (smoothstep 0.26 0.75 scale)) (smoothstep 0.07 0.38 (fract (mul h 5.4)))))
     (let edge (max 0.84 (mul fw 1.13)))
     (let core (mul (sub 1 (smoothstep 0 edge (abs y))) (div 0.84 edge) (smoothstep 0.46 0.8 (fract (mul h 4.91)))))
     (let pressure (add 0.64 (mul 0.36 (smoothstep 0.04 0.49 (abs (sub (fract (add (mul x 4) (mul h 8))) 0.5))))))
     (return (mul (vec2 wool (mul core pressure)) fade))))
  (abrasion :desc "Crossing strokes on a rigid part. Filter in part metres and skip beyond the detail range."
   :args [q vec3 footprint f32] :type vec2
   :body (do
     (when (ge footprint 0.002) (return (vec2 0)))
     (let p (mul q 1000))
     (let fw (mul 4300 footprint))
     (let a (vec2 (dot p (vec3 0.92 -0.39 0.52)) (dot p (vec3 0.39 0.92 -0.41))))
     (let b (vec2 (dot p (vec3 -0.77 -0.64 0.73)) (dot p (vec3 0.64 -0.77 0.47))))
     (let first (scour a (vec2 164 37) fw))
     (let second (scour b (vec2 69 21) fw))
     (return (mul (max first second) (sub 1 (smoothstep 0.00045 0.002 footprint))))))
  (pigment :desc "2D value noise in 0..1 (the pattern of most finishes)." :args [p vec2] :type f32
   :body (do (let i (floor p)) (let s (fract p)) (let a (mul s s (sub (vec2 3) (mul 2 s))))
             (return (mix (mix (cell i) (cell (add i (vec2 1 0))) a.x) (mix (cell (add i (vec2 0 1))) (cell (add i (vec2 1 1))) a.x) a.y))))
  (hairWarp :desc "Value-noise warp of the hair pattern (slope <= 1.5 per cell, .3 cells/m)." :args [q vec3] :type vec3
   :body (do (let s (mul q 0.3))
             (return (sub (vec3 (noise3 s) (noise3 (add s (vec3 19.7 3.1 7.3))) (noise3 (add s (vec3 5.2 23.9 11.4)))) (vec3 0.5)))))
  (turing :desc "The Turing field T (w, -1..1) and its gradient (xyz): six plane waves at k_c, warped." :args [q vec3] :type vec4
   :body (do (let w (add q (hairWarp q)))
             (let t (sum i 6 (cos (add (mul TURING_K (dot (at TURING_DIRS i) w)) (at TURING_PHASE i)))))
             (let g (neg (sum i 6 (mul (sin (add (mul TURING_K (dot (at TURING_DIRS i) w)) (at TURING_PHASE i))) TURING_K (at TURING_DIRS i)))))
             (return (mul (vec4 (div g 6) (div t 6)) (vec4 1.6 1.6 1.6 1.6)))))
  (caustic :desc "Caustics: a moving web of bright lines on surfaces under water, 0..1 (two drifting value noises)." :args [p vec2 t f32] :type f32
   :body (do (let a (add (mul p 1.9) (vec2 (mul t 0.31) (mul t -0.23))))
             (let b (add (mul p 2.7) (vec2 (mul t -0.27) (mul t 0.19)) (vec2 5.3 1.7)))
             (let n (add (pigment a) (pigment b)))
             (return (pow (sub 1 (abs (sub n 1))) 6))))
  (gelOpacity :desc "Opacity of clear gel: Beer-Lambert over the path through it (k per metre), a floor and a Fresnel rim." :args [thick f32 k f32 floor f32 rim f32] :type f32
   :body (return (clamp (add floor (mul (sub 1 floor) (sub 1 (exp (mul (neg k) thick)))) (mul 0.45 rim)) 0 1)))
  (locks :desc "Hair locks: value noise stretched along the bone (local y)." :args [q vec3] :type f32
   :body (return (noise3 (mul q LOCK_SCALE))))
  (tone :desc "The field pass's roll-off to display levels (linear knee at .6, then 1/2.2)." :args [rgb vec3] :type vec3
   :body (do (let highlight (max (vec3 0) (sub rgb (vec3 0.6))))
             (return (pow (clamp (add (min rgb (vec3 0.6)) (mul 0.4 (sub (vec3 1) (exp (mul (neg highlight) 2.5))))) (vec3 0) (vec3 1)) (vec3 0.454545)))))
  (srgbDecode :desc "sRGB levels to linear light (scene-output.js sceneDecode)." :args [x vec3] :type vec3
   :body (do (let c (max x (vec3 0)))
             (return (mix (div c 12.92) (pow (div (add c 0.055) 1.055) (vec3 2.4)) (step (vec3 0.04045) c)))))
  (srgbEncode :desc "Linear light to sRGB levels, over 1 where the light is (scene-output.js sceneEncode)." :args [x vec3] :type vec3
   :body (do (let c (max x (vec3 0)))
             (return (mix (mul c 12.92) (sub (mul 1.055 (pow (max c (vec3 1e-9)) (vec3 0.416667))) 0.055) (step (vec3 0.0031308) c)))))
  (emitOver :desc "Emission in linear light (HDR: no roll-off, no clamp) over a toned surface in display levels."
   :args [display vec3 light vec3] :type vec3
   :body (do (when (le (max light.r (max light.g light.b)) 0) (return display))
             (return (srgbEncode (add (srgbDecode display) light)))))
  (shadeDefault :desc "The hard-surface mix of a finish with no :shade." :args [t HardTerms s Surface] :type vec3
   :body (return (add t.diffuse (add (mul t.sky t.fresnel 0.1) (mul t.key (pow t.nh 30) 0.05))))))
 (externs
  (occlusion :args [p vec3 n vec3] :type f32)
  (thickness :args [p vec3 d vec3] :type f32))
 (materials
  (plain :id 0 :model character :desc "Paint as it is.")
  (scale :id 1 :model character :desc "Soft imbricated skin: staggered ridges, not cells."
   :surface (do (let a (add c.loc.xy (mul c.loc.z (vec2 0.63 0.73))))
     (let wave (pigment (mul a 4)))
     (let uv (add (mul a (vec2 37 47)) (mul wave 2)))
     (let scallop (sin (add uv.y (mul 1.6 (cos (mul uv.x 0.5))) (mul 0.32 (sin (mul uv.x 1.5))))))
     (let grain (pigment (mul a 43)))
     (let pore (pow (add 0.5 (mul 0.5 scallop)) 4))
     (set s.n (unit (add s.n (vec3 (mul 0.065 (sin uv.x) scallop) (mul 0.06 scallop) (mul 0.065 (sub grain 0.5))))))
     (set s.albedo (mul s.albedo (sub (add 0.57 (mul 0.33 wave) (mul 0.18 grain)) (mul 0.145 pore))))
     (set s.spec (add 0.1 (mul 0.066 wave)))
     (set s.rough 51)))
  (horn :id 2 :model character :desc "Banded horn with a fine grain."
   :surface (do (let a (add c.loc.xy (mul c.loc.z (vec2 0.63 0.73))))
     (let grain (pigment (mul a (vec2 62 14))))
     (let band (add 0.5 (mul 0.5 (sin (add (mul c.loc.y 49) (mul c.loc.x 4) (mul grain 2))))))
     (set s.albedo (mul s.albedo (add 0.8 (mul 0.053 band) (mul 0.16 grain))))
     (set s.n (unit (add s.n (vec3 0.008 (mul band 0.021) 0))))
     (set s.spec 0.104)))
  (belly :id 3 :model character :desc "Soft skin; under a character light (env 4) bare skin: matte, a faint rim."
   :surface (do (let a (add c.loc.xy (mul c.loc.z (vec2 0.63 0.73))))
     (set s.albedo (mul s.albedo (add 0.9 (mul 0.08 (pigment (mul a 19))) (mul 0.04 (pigment (mul a 51))))))
     (set s.rim (vec3 0.25))
     (when (eq c.env 4) (set s.spec 0.012) (set s.rough 14))))
  (wing :id 4 :model character :desc "A thin membrane: striae, veins and light through it."
   :surface (do (let uv c.loc.xy)
     (let face (clamp (dot c.ng c.view) 0 1))
     (let grain (pigment (mul uv (vec2 4.3 9))))
     (let stria (add (mul uv.x 40) (mul (sin (add (mul uv.y 4) grain)) 1.6)))
     (let veins (pow (add 0.5 (mul 0.5 (sin (add stria (mul 2.3 grain))))) 10))
     (let density (sub (add 0.76 (mul grain 0.33) (mul 0.13 (sin (mul stria 0.36)))) (mul veins 0.21)))
     (set s.albedo (mul s.albedo density))
     (set s.scatter (mul s.albedo (vec3 1.35 0.7 0.33) (add 0.24 (mul 0.55 face)) (add 0.55 (mul 0.55 (max c.ng.z 0)))))
     (set s.spec 0.018)))
  (flesh :id 5 :model character :desc "Wet flesh: a broad sheen." :surface (do (set s.spec 0.22) (set s.rough 65)))
  (gem :id 6 :model character :desc "A hard bright glint (eyes, gems)." :surface (do (set s.spec 0.88) (set s.rough 105)))
  (fur :id 7 :model character :desc "Short fur: grain along the body; finer on small animals (species > 0)."
   :surface (do (let a (add c.loc.xy (mul c.loc.z (vec2 0.63 0.73))))
     (let uv (mul a (if (gt c.species 0) 4.2 1)))
     (let grain (add (mul 0.7 (pigment (mul (add uv (vec2 (mul (sin (mul uv.y 11)) 0.013) 0)) (vec2 82 18)))) (mul 0.3 (pigment (mul uv 113)))))
     (set s.albedo (mul s.albedo (add 0.89 (mul 0.15 grain))))
     (set s.n (unit (add s.n (vec3 (mul 0.07 (sub grain 0.5)) 0.01 0))))
     (set s.spec 0.018)))
  (toasted :id 8 :model character :desc "Baked sugar: a gradual caramel edge, fine pores and a warm rim."
   :surface (do (let a (add c.loc.xy (mul c.loc.z (vec2 0.63 0.73))))
     (let rim (pow (sub 1 (clamp (dot c.ng c.view) 0 1)) 3))
     (let crust (add (mul 0.63 (pigment (mul a 0.72))) (mul 0.25 (pigment (mul a 2.2))) (mul 0.12 (pigment (mul a 6.1)))))
     (let grain (pigment (mul a 12.5)))
     (let pore (smoothstep 0.72 0.96 grain))
     (let toasted (smoothstep 0.46 0.82 (add crust (mul 0.065 pore) (mul 0.085 (max 0 s.n.y)))))
     (set s.albedo (mul s.albedo (mix (vec3 1 0.995 0.98) (vec3 0.79 0.292 0.076) toasted)))
     (set s.albedo (mul s.albedo (sub 1 (mul 0.18 pore))))
     (set s.scatter (mul (vec3 0.125 0.053 0.019) (add 0.28 rim) (sub 1 toasted)))
     (set s.spec (add 0.024 (mul 0.068 toasted)))))
  (hair :id 9 :model character
   :desc "Hair (Crumble, the loris, any furred character): stripes of a Turing field, locks along a combed flow fixed to the body (down and back in the rest pose, turned with each part; Perlin swirl), two Marschner-like highlights along the strands (R white, TRT tinted) and light through the hair from behind (TT), roots darker than tips, grime by rest height, tips that let the background through at grazing angles near the eye. All patterns are in the rest pose (c.q, c.rest), scaled by the body's height (c.species in env 4; 12.7 m, Crumble's, if 0). Fine strands fade with distance (c.fur, c.footprint); stripes and sheen stay."
   :surface (do
     (let size (if (gt c.species 0) c.species 12.7))
     (let k (div 12.7 size))
     (let q (mul c.q k)) (let n0 s.n)
     (let tz (turing q))
     (let stripe (add 0.5 (mul 0.5 (clamp tz.w -1 1))))
     (let gW (spin c.turn tz.xyz))
     ; the comb: down and back in the rest pose (down the limbs, back along the trunk), turned with the part
     (var comb (spin c.bend (vec3 0 -1 -0.6)))
     (set comb (sub comb (mul n0 (dot n0 comb))))
     (when (lt (dot comb comb) 1e-6) (set comb (cross n0 (vec3 1 0 0))))
     (set comb (unit comb))
     (var tang (cross n0 gW))
     (let strength (clamp (div (length tang) (mul 1.6 TURING_K)) 0 1))
     (set tang (unit (add tang (mul comb 1e-4))))
     (set tang (if (lt (dot tang comb) 0) (neg tang) tang))
     (var flow (unit (mix comb tang (mul 0.75 strength (abs (dot tang comb))))))
     (let swirl (mul 0.8 (perlin3 (mul q 0.45))))
     (set flow (unit (add (mul flow (cos swirl)) (mul (cross n0 flow) (sin swirl)))))
     (let across (cross n0 flow))
     (let sw (add q (mul 1.2 (hairWarp q)) (vec3 (mul 0.12 tz.w) 0 (mul 0.12 tz.w))))
     (let fine (noise3 (add (mul sw (vec3 18 3 18)) (vec3 4.1))))
     (let strand (smoothstep 0.2 0.8 (add (mul 0.5 (locks sw)) (mul 0.5 fine))))
     (let clump (noise3 (add (mul q (vec3 2.4 0.5 2.4)) (vec3 9.3))))
     ; locks are 1/7 (of Crumble's metres) wide: fade them where a pixel covers more than half of one
     (let detail (mul (mix 0.6 1 c.fur) (clamp (sub 1 (sub (mul c.footprint k 12) 0.5)) 0 1)))
     (let lk (locks q))
     (let e 0.05)
     (let lg (sub (vec3 (locks (add q (vec3 e 0 0))) (locks (add q (vec3 0 e 0))) (locks (add q (vec3 0 0 e)))) (vec3 lk)))
     (let lockN (mul (spin c.turn (div lg e)) LOCK_DEPTH 1.6))
     (let n (unit (sub (add n0 (mul lockN (mix 0.5 1 c.fur)) (mul across (mul (sub strand 0.5) 0.7 detail))) (mul gW (mul HAIR_DEPTH 0.12 c.fur)))))
     (set s.n n)
     ; root (0) to tip (1) within a lock: the gaps between locks are roots
     (let tip (mix 0.6 (smoothstep 0.15 0.85 strand) detail))
     ; colour: stripes, clumps, grime by rest height (more on the lower limbs), grubby specks
     (let r (mul c.rest k))
     (let dirt (add (mul 0.6 (noise3 (add (mul r 0.7) (vec3 3.1)))) (mul 0.4 (noise3 (mul r 2.3)))))
     (let low (sub 1 (smoothstep 0.5 6 r.y)))
     (let grime (clamp (sub (add (mul 0.3 dirt) (mul 0.6 low)) 0.1) 0 0.8))
     (var albedo (mul s.albedo (mul (add 0.88 (mul 0.18 stripe)) (add 0.9 (mul 0.2 clump)) (mix 1 (add 0.45 (mul 1 strand)) detail) (add 0.62 (mul 0.55 lk)))))
     (set albedo (mix albedo (mul albedo (vec3 1.5 1.3 1.1)) (mul 0.5 strand detail stripe)))
     (set albedo (mix albedo (vec3 0.105 0.08 0.055) (mul grime 0.7)))
     (set albedo (mul albedo (sub 1 (mul 0.35 (step 0.86 (hash3 (floor (mul q 7)))) grime detail))))
     (set s.albedo albedo)
     ; along the strands (Kajiya-Kay lobes shifted as Marschner's): R toward the root, white; TRT toward the tip, tinted
     (let L c.sun)
     (let H (unit (add L c.view)))
     (let t1 (unit (add flow (mul n 0.12))))
     (let t2 (unit (sub flow (mul n 0.2))))
     (let s1 (pow (sqrt (max 0 (sub 1 (mul (dot t1 H) (dot t1 H))))) 60))
     (let s2 (pow (sqrt (max 0 (sub 1 (mul (dot t2 H) (dot t2 H))))) 22))
     ; TT: light through the hair from behind, at the silhouette, more through the tips
     (let tt (mul (pow (clamp (neg (dot c.view L)) 0 1) 3) (pow (sub 1 (abs (dot n0 c.view))) 2) (add 0.4 (mul 0.6 tip))))
     (let tl (dot flow L))
     (set s.diffuse (mix (max (dot n L) 0) (div (mul (sqrt (max 0 (sub 1 (mul tl tl)))) (max 0 (add (dot n L) 0.25))) 1.25) 0.6))
     (set s.sheen (add (mul (add (mul (vec3 0.05 0.047 0.043) s1) (mul albedo 1.1 s2)) (add 0.6 (mul 0.4 stripe)) (mix 1 (add 0.6 (mul 0.8 strand)) detail)) (mul albedo 1.6 tt)))
     (set s.glow (mul (add 0.6 (mul 0.4 (smoothstep 0.2 0.9 stripe))) (add 0.6 (mul 0.4 strand))))
     (set s.cavity (mul (clamp (occlusion c.p n) 0.35 1) (add 0.6 (mul 0.4 (smoothstep 0 2.4 r.y))) (add 0.92 (mul 0.08 stripe)) (mix 0.8 1 tip)))
     (set s.spec 0)
     (set s.rough 12)
     (set s.rim (mul albedo 5))
     (set s.emitColor (mul (vec3 1 0.62 0.3) 0.5))
     ; at grazing angles near the eye the tips of the locks let what is behind through: a soft, hairy edge
     (let graze (smoothstep 0.75 0.97 (sub 1 (abs (dot c.ng c.view)))))
     (set s.opacity (sub 1 (mul 0.9 graze c.fur detail (smoothstep 0.35 0.8 (sub 1 fine)))))))
  (jelly :id 10 :model character
   :desc "A medusa's bell (Chrysaora, the compass jellyfish): clear gel whose opacity follows the path through it, a soft Fresnel rim, light scattered inside; seen through the gel, in the bell's own frame (c.q): four gonads between the radial canals (drawn a few centimetres deeper: parallax), sixteen radial canals, the ring canal, sixteen brown V marks and the brown centre; thirty-two lappets cut at the margin (c.along: the bell's profile parameter); the margin glows (emit, bioluminescence) at night in water (env 7)."
   :surface (do
     (let face (clamp (dot c.ng c.view) 0 1))
     (let rim (pow (sub 1 face) 3))
     (let thick (thickness c.p (neg c.view)))
     (let vq (spin (vec4 (neg c.turn.xyz) c.turn.w) c.view))
     (let deep (sub c.q (mul vq 0.07)))
     (let r (length (vec2 deep.x deep.z)))
     (let phi (atan2 deep.z deep.x))
     (let ang (mul (sub (fract (div (add phi 0.7854) 1.5708)) 0.5) 1.5708))
     (let w (vec2 (sub (mul r (cos ang)) GONAD_R) (mul r (sin ang))))
     (let fold (add 0.6 (mul 0.4 (sin (mul (atan2 w.y w.x) 11)))))
     (let gonad (mul (smoothstep 0.075 0.03 (abs (sub (length w) GONAD_W))) (smoothstep 0.2 0.05 w.x) fold))
     (let rs (length (vec2 c.q.x c.q.z)))
     (let ps (atan2 c.q.z c.q.x))
     (let canals (mul (smoothstep 0.93 1 (cos (mul ps 16))) (smoothstep 0.3 0.5 rs)))
     (let ring (smoothstep 0.04 0.01 (abs (sub rs RING_R))))
     (let s16 (mul (sub (fract (div ps 0.3927)) 0.5) 0.3927))
     (let vx (mul rs (cos s16)))
     (let vy (abs (mul rs (sin s16))))
     (let vee (mul (smoothstep 0.045 0.015 (abs (sub vy (mul (sub vx 0.22) 0.3)))) (smoothstep 0.2 0.28 vx) (smoothstep 0.98 0.8 vx)))
     (let brown (max (mul vee 0.85) (smoothstep 0.2 0.1 rs)))
     (let lobe (sub 0.9 (mul 0.08 (sqrt (abs (sin (mul ps 16)))))))
     (let cut (smoothstep lobe (add lobe 0.025) c.along))
     (var albedo (mix s.albedo (vec3 0.86 0.5 0.62) (mul gonad 0.8)))
     (set albedo (mix albedo (vec3 0.42 0.22 0.1) brown))
     (set albedo (add albedo (mul (vec3 0.08 0.08 0.07) (max canals ring))))
     (set s.albedo albedo)
     (var opacity (gelOpacity thick 5 0.1 rim))
     (set opacity (max opacity (max (mul 0.72 gonad) (mul 0.78 brown))))
     (set opacity (max opacity (mul 0.3 (max canals ring))))
     (set s.opacity (mul opacity (sub 1 cut)))
     (set s.scatter (mul (vec3 0.42 0.58 0.72) (add 0.3 (mul 0.7 (sub 1 (exp (mul -5 thick)))))))
     (set s.spec 0.6)
     (set s.rough 70)
     (set s.rim (vec3 0.75 0.92 1))
     (set s.emitColor (vec3 0.2 0.85 1))
     (set s.emit (add (mul 2.2 (smoothstep 0.78 0.92 c.along)) (mul 0.06 gonad)))))
  (frill :id 11 :model character
   :desc "An oral arm's frilled curtain: thin translucent gel, folds in the normal, a paler edge, light through it, a night glow on the edges of the folds."
   :surface (do
     (let face (clamp (dot c.ng c.view) 0 1))
     (let rim (pow (sub 1 face) 3))
     (let thick (thickness c.p (neg c.view)))
     (let fold (sub (pigment (vec2 (mul (add c.p.x c.p.z) 7) (mul c.p.y 2.5))) 0.5))
     (let crimp (sin (add (mul c.p.y 23) (mul fold 4))))
     (set s.n (unit (add s.n (mul (vec3 fold (mul crimp 0.35) (neg fold)) 0.5))))
     (set s.albedo (mul s.albedo (add 0.85 (mul 0.3 (add 0.5 (mul 0.5 crimp))))))
     (set s.opacity (gelOpacity thick 14 0.3 rim))
     (set s.scatter (mul s.albedo (vec3 0.55 0.5 0.48) (add 0.4 (mul 0.6 face))))
     (set s.spec 0.4)
     (set s.rough 55)
     (set s.rim (vec3 0.9 0.85 0.85))
     (set s.emitColor (vec3 0.2 0.8 1))
     (set s.emit (add 0.04 (mul 0.32 rim)))))
  (gel :id 12 :model character
   :desc "Fine clear gel (tentacles): mostly see-through, a rim, light scattered inside, a faint glow at night."
   :surface (do
     (let face (clamp (dot c.ng c.view) 0 1))
     (let rim (pow (sub 1 face) 2))
     (let thick (thickness c.p (neg c.view)))
     (let bead (add 0.5 (mul 0.5 (sin (mul (add c.p.x c.p.y c.p.z) 41)))))
     (set s.albedo (mul s.albedo (add 0.85 (mul 0.25 bead))))
     (set s.opacity (gelOpacity thick 30 0.35 rim))
     (set s.scatter (mul s.albedo 0.6))
     (set s.spec 0.35)
     (set s.rough 45)
     (set s.rim (vec3 0.9 0.8 0.75))
     (set s.emitColor (vec3 0.2 0.8 1))
     (set s.emit 0.25)))
  (scoria :id 13 :model character
   :desc "Scoria and ash in metres (Squibb's crater and cave): dark pitted rock in reddish oxidised blotches, paler ash on what faces up, pits that tilt the normal. Colour and normal only: no displacement, so the march is unchanged."
   :surface (do (let a (add c.p.xz (mul c.p.y (vec2 0.71 0.37))))
     (let blot (add (mul 0.6 (pigment (mul a 0.13))) (mul 0.4 (pigment (mul a 0.41)))))
     (let grain (pigment (mul a 3.7)))
     (let pit (smoothstep 0.7 0.92 (pigment (add (mul a 9.1) (vec2 3 1)))))
     (let red (clamp (mul 2.2 (sub blot 0.45)) 0 1))
     (let ash (mul (smoothstep 0.55 0.95 s.n.y) (smoothstep 0.35 0.7 (pigment (add (mul a 0.9) (vec2 11 7))))))
     (let tinted (mix s.albedo (mul s.albedo (vec3 1.45 0.9 0.72)) red))
     (set s.albedo (mul (mix tinted (vec3 0.15 0.14 0.13) (mul 0.6 ash)) (add 0.75 (mul 0.4 grain)) (sub 1 (mul 0.5 pit))))
     (let tilt (vec3 grain (pigment (add (mul a 3.1) (vec2 5 2))) (pigment (add (mul a 2.9) (vec2 9 4)))))
     (set s.n (unit (add s.n (mul 0.3 (sub tilt 0.5)))))))
  (eye :id 14 :model character
   :desc "A nocturnal animal's eye (the slow loris): a dark wet cornea with a sharp glint and a sky rim; behind it the tapetum lucidum sends a lamp's light back towards the lamp, so the eye shines amber when the light is near the viewer. The shine's level is the paint's emission (the caller sets it from the angle between the lamp, the eye and the viewer); the disc fades towards the eye's edge (the pupil looks at the viewer)."
   :surface (do
     (let facing (clamp (dot c.ng c.view) 0 1))
     (set s.albedo (mul s.albedo (add 0.55 (mul 0.45 (smoothstep 0.55 0.95 facing)))))
     (set s.spec 0.9)
     (set s.rough 220)
     (set s.cavity 1)
     (set s.rim (vec3 0.35 0.4 0.5))
     (set s.emitColor (vec3 1 0.52 0.12))
     (set s.glow (pow facing 6))))
  (paint :id 16 :model hard :desc "A clear coat over paint: Schlick's Fresnel reflects the sky, a sharp sun glint."
   :shade (set rgb (add (mul t.diffuse (sub 1 (mul t.fresnel 0.5))) (mul t.fresnel t.sky 0.9) t.glint (mul t.key (pow t.nh 40) 0.08))))
  (glass :id 17 :model hard :desc "Tinted glass that mostly reflects."
   :shade (set rgb (add (mul t.albedo t.fill 0.35) (mul (mix 0.06 1 t.fresnel) t.sky (add 0.55 (div (mul 0.45 t.albedo) (max 0.001 (max t.albedo.r (max t.albedo.g t.albedo.b)))))) t.glint)))
  (chrome :id 18 :model hard :desc "Chrome: the sky in the paint's colour."
   :shade (set rgb (add (mul t.albedo (mix t.sky t.horizon 0.3) (mix 0.75 1 t.fresnel)) (mul t.albedo t.key t.ndl 0.2) (mul t.glint 1.4))))
  (rubber :id 19 :model hard :desc "Rubber: matte, a broad faint sheen."
   :shade (set rgb (add (mul t.diffuse 0.9) (mul t.sky t.fresnel 0.12) (mul t.key (pow t.nh 18) 0.03))))
  (lamp :id 20 :model hard :desc "A lamp lens; it glows by the lamps' level (Light.lamp) times its emission."
   :shade (set rgb (add (mul t.diffuse 0.5) (mul t.fresnel t.sky 0.5) t.glint)))
  (rust :id 21 :model hard
   :desc "Paint that rusts from the ground up (the rest pose's metres, c.rest: the patches stay on a moving limb; most below 1.3 m), in blotches and streaks that run down, with dark pits that also tilt the normal. A gradient, so it shows at phone size. c.wear adds to it (a unit's wear; Parkie)."
   :surface (do (let r c.rest) (let a (add r.xy (mul r.z (vec2 0.63 0.73))))
     (let blot (add (mul 0.6 (pigment (mul a 2.7))) (mul 0.4 (pigment (mul a 7.3)))))
     (let drip (pigment (vec2 (mul (add r.x r.z) 13) (mul r.y 1.1))))
     (let rust (clamp (add (mul 0.9 (smoothstep 1.4 0.1 r.y)) (mul 1.7 (sub blot 0.5)) (mul 0.6 (sub drip 0.45)) c.wear) 0 1))
     (let grain (pigment (mul a 41)))
     (let pit (mul (smoothstep 0.68 0.93 grain) rust))
     (set s.albedo (mul (mix s.albedo (mix (vec3 0.46 0.16 0.045) (vec3 0.15 0.055 0.025) (pigment (mul a 11))) rust) (sub 1 (mul 0.55 pit))))
     (set s.n (unit (add s.n (mul 0.45 rust (sub (vec3 grain (pigment (add (mul a 37) 7)) (pigment (add (mul a 29) 3))) 0.5)))))
     (set s.blend rust))
   :shade (set rgb (mix (add (mul t.diffuse (sub 1 (mul t.fresnel 0.3))) (mul t.fresnel t.sky 0.3) (mul t.glint 0.4)) (add (mul t.diffuse 0.92) (mul t.key (pow t.nh 10) 0.025)) s.blend)))
  ; ---- People (characters/person-field.js), drawn as a fleet in env 5: Drift City's walkers' materials
  ; (drift-city/src/scene.wgsl surface() case 24, parts 1-8; propPerson's 20-27), values copied, not restyled.
  ; Patterns use the part's own frame (c.q: the frame of the region's first primitive), so they do not slide over
  ; a person who walks; c.species is the night level (0 day .. 1 night; field-fleet.js fleetState); fine detail
  ; fades to its mean where a pixel is larger than it (c.footprint). Emission is added after the roll-off and
  ; scaled by the lamps' level (Light.lamp = 0.3 + 0.7 x night for people, body.js lampLevel): a finish that
  ; copies Drift's (k0 + k1 x windows) divides by it.
  (suit :id 22 :model hard
   :desc "Drift's workwear suit, upper body (case 24, part 1): quilted insulation in bands, a stitched seam, wear in the weave, mottling; a soft broad sheen."
   :surface (do
     (let q c.q)
     (let fine (clamp (sub 2 (mul c.footprint 110)) 0 1))
     (var wv 0.5)
     (when (gt fine 0) (set wv (mix 0.5 (noise3 (mul q 55)) fine)))
     (let mo (noise3 (add (mul q 6) (vec3 3.1 7.7 1.3))))
     (let fq (clamp (sub 1.6 (mul c.footprint 120)) 0 1))
     (let groove (mix 0.225 (pow (abs (sin (mul c.rest.y 26))) 12) fq))
     (let quilt (sub 1 (mul 0.22 groove)))
     (let u (add (mul q.x 3) (mul q.z 3)))
     (let fw (max 0.002 (mul c.footprint 4.3)))
     (let seam (mul (smoothstep (add 0.0075 fw) (sub 0.0075 fw) (abs (sub (fract u) 0.5))) (clamp (div 0.0075 fw) 0 1) (step -0.15 q.y)))
     (var a (mul s.albedo quilt (add 0.82 (mul 0.26 wv)) (add 0.85 (mul 0.25 mo))))
     (set a (mix a (add (mul a 0.55) (vec3 0.03)) seam))
     (set s.albedo a)
     (set s.n (unit (add s.n (vec3 0 (mul 0.16 fq (sin (mul c.rest.y 52))) 0))))
     (set s.blend mo))
   :shade (set rgb (add (mul t.diffuse 0.95) (mul t.fresnel t.sky 0.12) (mul t.key (pow t.nh 12) (add 0.22 (mul 0.2 s.blend)) 0.12))))
  (suitLeg :id 23 :model hard
   :desc "Drift's suit on the legs (case 24, part 1): the weave and mottling, and tholin dust climbing from the boots (Drift: to 0.35 m, 0.7 m on lopers; here by the distance down the leg in the thigh's frame, c.q.y, about 0.71 m less it above the ground of a 1.7 m person)."
   :surface (do
     (let q c.q)
     (let fine (clamp (sub 2 (mul c.footprint 110)) 0 1))
     (var wv 0.5)
     (when (gt fine 0) (set wv (mix 0.5 (noise3 (mul q 55)) fine)))
     (let mo (noise3 (add (mul q 6) (vec3 3.1 7.7 1.3))))
     (var a (mul s.albedo (add 0.82 (mul 0.26 wv)) (add 0.85 (mul 0.25 mo))))
     (let high (sub 0.71 q.y))
     (let dustH (add 0.5 (mul 0.2 mo)))
     (set a (mix a (mul (vec3 0.32 0.2 0.1) (add 0.8 (mul 0.3 wv))) (mul (smoothstep dustH 0.05 high) 0.85)))
     (set s.albedo a)
     (set s.blend mo))
   :shade (set rgb (add (mul t.diffuse 0.95) (mul t.fresnel t.sky 0.12) (mul t.key (pow t.nh 12) (add 0.22 (mul 0.2 s.blend)) 0.12))))
  (boot :id 24 :model hard
   :desc "Boots and gloves (case 24, part 2): scuffed rubber, caked with tholin at the soles (what faces down)."
   :surface (do
     (let fine (clamp (sub 2 (mul c.footprint 80)) 0 1))
     (var sc 0.5)
     (when (gt fine 0) (set sc (mix 0.5 (noise3 (mul c.q 40)) fine)))
     (let cake (clamp (add (mul 0.9 (smoothstep 0.35 -0.45 c.ng.y)) (mul 0.25 (sub sc 0.5))) 0 0.9))
     (set s.albedo (mix (mul s.albedo (add 0.8 (mul 0.5 sc))) (vec3 0.28 0.17 0.09) cake))
     (set s.blend sc))
   :shade (set rgb (add (mul t.diffuse 0.95) (mul t.fresnel t.sky 0.2) (mul t.key (pow t.nh (add 8 (mul 10 s.blend))) 0.5 0.1))))
  (visor :id 25 :model hard
   :desc "Visors and bubble helmets (case 24, part 3): black glass with the sky in it (0.3 + 0.6 Fresnel), a sharp glint, tinted by the paint (gold for gliders), the face faintly lit inside, more at night (half Drift's 0.03 + 0.18: here it is added after the tone transform; it fades to the rim as the square of n.v)."
   :surface (do
     (let night c.species)
     (set s.emitColor (vec3 1 0.7 0.45))
     ; the glow is inside the glass: full where the visor faces you, none at the rim (where the sky is)
     (let face (clamp (dot s.n c.view) 0 1))
     (set s.emit (div (mul (add 0.015 (mul 0.09 night)) face face) (add 0.3 (mul 0.7 night)))))
   :shade (do
     (let tint (div t.albedo (max 0.001 (max t.albedo.r (max t.albedo.g t.albedo.b)))))
     (set rgb (add (mul t.albedo t.fill 0.04) (mul t.sky (add 0.3 (mul 0.6 t.fresnel)) (mix (vec3 1) tint 0.7)) (mul t.glint 1.6) (mul t.key (pow t.nh 200) 0.6)))))
  (shell :id 26 :model hard
   :desc "Android shells (case 24, part 7): black lacquer, brass, porcelain or chrome; hard and polished (spec 1.3, rough 0.12), the sky in it (0.2 + 0.6 Fresnel). Fine scratches scatter its glints."
   :surface (do
     (let wear (abrasion c.q c.footprint))
     (set s.blend (max wear.x wear.y))
     (set s.albedo (mix s.albedo (vec3 0.28 0.3 0.32) (mul 0.62 s.blend))))
   :shade (set rgb (add (mul t.diffuse (sub 1 (mul 0.5 t.fresnel))) (mul t.sky (add 0.2 (mul 0.6 t.fresnel)) (mix (vec3 1) t.albedo 0.5)) (mul (add (mul t.key (pow t.nh 60) 0.4) t.glint) (sub 1 (mul 0.7 s.blend))))))
  (mask :id 27 :model hard
   :desc "An android's masked face (the shell, part 7) with plates: a brow line over the lit slit, seams down the cheeks, a grille at the mouth and a ridge for the nose, in the head's frame (c.q, +z the face; metres of a 0.115 m head). Lines fade where a pixel is wider than them."
   :surface (do
     (let q c.q)
     (let fw (max 0.0015 c.footprint))
     (let front (smoothstep 0.02 0.07 q.z))
     (let brow (smoothstep (add 0.003 fw) 0 (abs (sub q.y 0.035))))
     (let cheek (mul (smoothstep (add 0.003 fw) 0 (abs (sub (abs q.x) 0.05))) (smoothstep 0.01 -0.01 q.y) (smoothstep -0.09 -0.06 q.y)))
     (let grilleBox (mul (smoothstep 0.034 0.028 (abs q.x)) (smoothstep -0.085 -0.08 q.y) (smoothstep -0.045 -0.05 q.y)))
     (let grille (mul grilleBox (smoothstep 0.35 0.7 (abs (sin (mul q.y 520)))) (clamp (div 0.004 fw) 0 1)))
     (let lines (mul front (max (max brow cheek) grille) (clamp (div 0.006 fw) 0 1)))
     (set s.albedo (mul s.albedo (sub 1 (mul 0.6 lines))))
     (let ridge (mul front (smoothstep 0.012 0 (abs q.x)) (smoothstep 0.03 0.0 q.y) (smoothstep -0.05 -0.03 q.y)))
     (set s.n (unit (add s.n (mul (spin c.turn (vec3 (mul (sign q.x) 0.35 ridge) (mul 0.5 brow front) 0)) 1)))))
   :shade (set rgb (add (mul t.diffuse (sub 1 (mul 0.5 t.fresnel))) (mul t.sky (add 0.2 (mul 0.6 t.fresnel)) (mix (vec3 1) t.albedo 0.5)) (mul t.key (pow t.nh 60) 0.4) t.glint)))
  (band :id 28 :model hard
   :desc "Retroreflective bands (case 24, part 1: albedo 0.6, 0.62, 0.58): they flare where they face the viewer, 0.9 x pow(n.v, 4) x (0.04 + 0.35 x night), in (0.9, 0.95, 0.85)."
   :surface (do
     (let night c.species)
     (let face (clamp (dot c.ng c.view) 0 1))
     (set s.emitColor (vec3 0.9 0.95 0.85))
     (set s.emit (div (mul 0.9 (pow face 4) (add 0.04 (mul 0.35 night))) (add 0.3 (mul 0.7 night))))))
  (cape :id 29 :model hard
   :desc "A glider's wing-cape (case 24, part 5): neon cloth (the paint, Drift's neon x 0.6), light through it from behind (0.45), a glow of its own (0.05 + 0.4 x night), a sheen at grazing angles."
   :surface (do
     (let night c.species)
     (set s.emit (div (add 0.05 (mul 0.4 night)) (mul 0.6 (add 0.3 (mul 0.7 night)))))
     (set s.n (unit (add s.n (mul 0.12 (sub (vec3 (noise3 (mul c.p 7)) 0.5 (noise3 (add (mul c.p 7) (vec3 5.1)))) (vec3 0.5)))))))
   :shade (set rgb (add (mul t.diffuse 0.9) (mul t.albedo t.key (max 0 (neg t.ndl)) 0.45) (mul t.albedo (add t.key t.fill) 0.4 (pow (div (max 0 (sub t.fresnel 0.04)) 0.96) 0.6)))))
  (fitting :id 30 :model hard
   :desc "Packs, belts and fittings (case 24, parts 4 and 10). Wire wool dulls the enamel. A cut shows blue-green primer and sometimes bright metal."
   :surface (do
     (let wear (abrasion c.q c.footprint))
     (let lacquer (mul s.albedo (add 0.8 (mul 0.3 (noise3 (add (mul c.q 7) (vec3 2.3)))))))
     (let scourTint (mix lacquer (vec3 0.48 0.34 0.245) (mul 0.78 wear.x)))
     (let groove (mix (vec3 0.016 0.185 0.19) (vec3 0.55 0.56 0.58) (smoothstep 0.73 0.97 wear.y)))
     (set s.albedo (mix scourTint groove wear.y))
     (set s.blend (max wear.x wear.y)))
   :shade (set rgb (add (mul t.diffuse (sub 1 (mul 0.4 t.fresnel))) (mul t.fresnel t.sky (add 0.5 (mul 0.4 s.blend))) (mul t.key (pow t.nh (sub 18 (mul 7 s.blend))) (sub 0.15 (mul 0.082 s.blend))) (mul t.glint (sub 0.5 (mul 0.42 s.blend))))))
  (cloth :id 31 :model hard
   :desc "Wool and cotton (propPerson case 20: albedo x 0.78 + 0.34 wool noise, a tweed fleck 0.05; spec 0.06): matte with a fabric sheen at grazing angles (the key and fill along the rim)."
   :surface (do
     (let q c.q)
     (let fine (clamp (sub 2 (mul c.footprint 90)) 0 1))
     (var wool 0.5)
     (when (gt fine 0) (set wool (mix 0.5 (noise3 (mul q 38)) fine)))
     (let fleck (mul (step 0.93 (hash3 (floor (mul q 180)))) (clamp (sub 2 (mul c.footprint 400)) 0 1)))
     (set s.albedo (add (mul s.albedo (add 0.78 (mul 0.34 wool))) (mul (vec3 0.05) fleck))))
   :shade (set rgb (add (mul t.diffuse 0.97) (mul t.albedo (add t.key t.fill) 0.35 (pow (div (max 0 (sub t.fresnel 0.04)) 0.96) 0.6)) (mul t.key (pow t.nh 8) 0.012)))))
 (models
  (shadeCharacter :desc "Envs 0-4: the dragon worlds' fire and gem light (0-3) and a character under the world's sun, sky and a lantern (4)."
   :args [c Ctx s Surface L Light] :type vec3
   :body (do
     (let env c.env) (let n s.n) (let albedo s.albedo) (let p c.p) (let view c.view)
     (let rim (pow (sub 1 (clamp (dot c.ng view) 0 1)) 3))
     (let yaw L.control.z)
     (let day (if (eq env 1) 0 1))
     (let localSun (vec3 (add (mul 0.77 (cos yaw)) (mul 0.67 (sin yaw))) 0.43 (sub (mul 0.77 (sin yaw)) (mul 0.67 (cos yaw)))))
     (let key (unit (if (eq env 2) localSun (mix (vec3 0.55 0.85 0.55) (vec3 -0.6 0.88 0.67) day))))
     (let sun (unit (vec3 -0.79 0.45 -0.57)))
     (let sky (mix (vec3 0.29 0.19 0.147) (vec3 0.41 0.55 0.8) (add (mul n.y 0.5) 0.5)))
     (let warm (vec3 1 0.445 0.16))
     (let diffuse (max 0 (dot key n)))
     (let bounce (max 0 (dot sun n)))
     (let occ (if (eq env 1) (add 0.32 (mul 0.68 (smoothstep 0.02 1.32 p.y))) 1))
     (let front (mix (vec3 0.49 0.72 1.12) (vec3 1.18 1.01 0.82) day))
     (let base (mul albedo (add (mul sky (mix 0.39 0.61 day)) (mul diffuse front) (mul warm bounce 2.12))))
     (let glint (mul s.spec (pow (max 0 (dot (unit (add view key)) n)) s.rough)))
     (let border (mul (add 0.011 (mul 0.64 rim)) (add 0.18 (mul 1.55 bounce))))
     (var rgb (mul occ (add base s.scatter (mul front glint) (mul warm border) (mul (vec3 0.26 0.52 0.95) rim diffuse 0.33))))
     (when (eq env 2)
       (let ambient (mix (vec3 0.26 0.24 0.216) (vec3 0.59 0.77 1) (add 0.5 (mul 0.5 n.y))))
       (let foot (if (eq c.species 2) 1 (add 0.37 (mul 0.63 (smoothstep 0 (if (eq c.species 1) 0.16 1.2) p.y)))))
       (let skyGloss (mul (vec3 0.13 0.2 0.29) rim (add 0.4 (mul 0.6 (max n.y 0)))))
       (set rgb (mul foot (add (mul albedo (add ambient (mul (vec3 1.08 1 0.83) diffuse))) (mul s.scatter 0.6) skyGloss glint))))
     (when (eq env 3)
       ; warm backlight and cool sky fill in the clearing, in each fox's own frame
       (let toLight (unit (vec3 (add (mul -0.32 (cos yaw)) (mul 0.85 (sin yaw))) 0.48 (sub (mul -0.32 (sin yaw)) (mul 0.85 (cos yaw))))))
       (let fill (mix (vec3 0.35 0.3 0.29) (vec3 0.6 0.68 0.78) (add 0.5 (mul 0.5 n.y))))
       (let sunlit (max 0 (dot n toLight)))
       (let edgeLight (mul (vec3 1 0.62 0.23) rim (add 0.09 (mul 0.78 sunlit))))
       (let gleam (add (mul 0.82 s.spec (pow (max 0 (dot (unit (add view toLight)) n)) s.rough)) (mul 0.54 glint)))
       (let shadow (add 0.34 (mul 0.66 (smoothstep 0 0.165 p.y))))
       (set rgb (mul shadow (add (mul albedo (add fill (mul (vec3 0.9 0.67 0.39) sunlit))) edgeLight (vec3 gleam) s.scatter))))
     (when (eq env 4)
       ; wrapped diffuse with a warm band where light enters the fur, a back-lit halo, field AO, a lantern
       (let sunDir c.sun)
       (let keyLight L.accent.xyz)
       (let skyLight (mul (mix (vec3 0.3 0.28 0.26) (vec3 0.56 0.66 0.86) (add 0.5 (mul 0.5 n.y))) L.accent.w))
       (let ndl (dot n sunDir))
       (let wrapped (max 0 (div (add ndl 0.45) 1.45)))
       (let enter (mul (vec3 1 0.6 0.4) (max 0 (sub wrapped (max ndl 0)))))
       (let halo (mul rim (add (mul skyLight 0.55) (mul keyLight 0.9 (pow (max 0 (dot (neg view) sunDir)) 2))) s.rim))
       (let gloss (mul s.spec (pow (max 0 (dot (unit (add view sunDir)) n)) s.rough) keyLight))
       (let toLamp (sub L.flame.xyz p))
       (let lampFall (div L.flame.w (add 1 (mul 0.09 (dot toLamp toLamp)))))
       (let lamp (mul (vec3 1 0.6 0.28) lampFall (add 0.25 (mul 0.75 (max 0 (div (add (dot n (unit toLamp)) 0.3) 1.3))))))
       (let direct (if (ge s.diffuse 0) (add s.diffuse (mul 0.3 enter)) (add (max ndl 0) (mul 0.55 enter))))
       (set rgb (add (mul s.cavity (add (mul albedo (add skyLight (mul keyLight direct) lamp)) halo (mul s.sheen keyLight))) gloss))
       (set rgb (add rgb (mul (if (lt s.emitColor.x 0) albedo s.emitColor) s.emit s.glow))))
     (when (eq env 6)
       ; a cave (worlds/placed.js fieldLight, field-actors.js caveState; docs/squibb-chamber-20261215.md): daylight
       ; comes in by the opening only. L.accent: the opening's centre on the ground (xyz) and its radius (w);
       ; L.control.z, w: the sun's azimuth and the sine of its elevation, all in the field's own frame (y up).
       ; The sun lights a point when the ray to it leaves by the opening; the sky by the share of it the opening
       ; covers; under them a faint warm bounce. The flame and the beacon (the lava) below add their light.
       (let opening L.accent.xyz)
       (let mouth L.accent.w)
       (let depth (max 0 (sub opening.y p.y)))
       (let rise L.control.w)
       (let level (sqrt (max 0 (sub 1 (mul rise rise)))))
       (let toSun (vec3 (mul level (sin L.control.z)) rise (mul level (cos L.control.z))))
       (let daylight (smoothstep -0.06 0.1 rise))
       (let across (length (sub (vec2 p.x p.z) (vec2 opening.x opening.z))))
       (let skyShare (mul (sub 1 (div depth (sqrt (add (mul depth depth) (mul mouth mouth))))) (smoothstep (mul 2.5 mouth) mouth across)))
       (let reach (div depth (max rise 0.02)))
       (let exit (length (sub (add (vec2 p.x p.z) (mul (vec2 toSun.x toSun.z) reach)) (vec2 opening.x opening.z))))
       (let sunSeen (if (gt depth 0) (smoothstep mouth (mul 0.85 mouth) exit) 1))
       (let skyLight (mul (vec3 0.33 0.42 0.58) skyShare (add 0.55 (mul 0.45 n.y))))
       (let sunLight (mul (vec3 1.18 1.01 0.82) sunSeen (max 0 (dot n toSun))))
       (let warmth (mul (vec3 0.05 0.032 0.024) (add 0.6 (mul 0.4 (max n.y 0)))))
       (set rgb (mul albedo (add warmth (mul daylight (add skyLight sunLight))))))
     (when (eq env 7)
       ; a body in water (field-water.js; c.sun, the world's sun in the actor's frame): L.flame.xyz the water's
       ; extinction per metre, L.flame.w the surface's height; L.accent the sun's light (rgb) and the sky's (w);
       ; L.beacon.w the time (s) for caustics; c.species the night level (the glow). The sun and sky fall off
       ; with the water above the point (Beer-Lambert); gel takes a wrapped diffuse, light through it from
       ; behind, its scatter and a rim of the sky; the colour comes back premultiplied by s.opacity.
       (let under (max 0 (sub L.flame.w p.y)))
       (let dim (exp (mul (neg L.flame.xyz) under)))
       (let sunDir c.sun)
       (let keyLight (mul L.accent.xyz dim))
       (let skyLight (mul (mix (vec3 0.16 0.26 0.27) (vec3 0.36 0.52 0.56) (add 0.5 (mul 0.5 n.y))) L.accent.w dim))
       (let ndl (dot n sunDir))
       (let wrap (max 0 (div (add ndl 0.6) 1.6)))
       (let through (pow (max 0 (dot (neg view) sunDir)) 3))
       (let caust (mul (caustic (vec2 p.x p.z) L.beacon.w) (smoothstep 0 0.3 under) (max 0 ndl)))
       (let lit (add skyLight (mul keyLight (add wrap (mul 1.6 caust)))))
       (let inner (mul s.scatter (add skyLight (mul keyLight (add (mul 0.6 wrap) (mul 1.4 through))))))
       (let gloss (mul s.spec (pow (max 0 (dot (unit (add view sunDir)) n)) s.rough) keyLight))
       (let sheen (mul rim (add skyLight (mul keyLight 0.3)) s.rim))
       (let glow (mul s.emitColor s.emit c.species))
       (set rgb (add (mul (add (mul albedo lit) inner) s.opacity) gloss sheen glow)))
     (when (and (ne env 4) (ne env 7))
       (set rgb (add rgb (mul albedo s.emit)))
       ; a cave light's own colours (env 6; field-actors.js caveState; a Drift room's two lamps, titan-rooms.js):
       ; L.control.y packs the beacon's and the flame's r g b at 4 bits each, beacon 4096 + flame; 0 for none
       (let packed (if (eq env 6) L.control.y 0))
       (let hiB (floor (div packed 4096)))
       (let loF (sub packed (mul hiB 4096)))
       (let bR (floor (div hiB 256)))
       (let bG (floor (div (sub hiB (mul bR 256)) 16)))
       (let ownGem (div (vec3 bR bG (sub hiB (add (mul bR 256) (mul bG 16)))) 15))
       (let fR (floor (div loF 256)))
       (let fG (floor (div (sub loF (mul fR 256)) 16)))
       (let ownFire (div (vec3 fR fG (sub loF (add (mul fR 256) (mul fG 16)))) 15))
       (let toFire (sub L.flame.xyz p))
       (let heat (div L.flame.w (add 0.2 (dot toFire toFire))))
       (let fire (if (gt loF 0.5) ownFire (vec3 1 0.23 0.026)))
       (set rgb (add rgb (mul fire heat (add albedo 0.12) (add 0.29 (mul 0.71 (max 0 (dot n (unit toFire))))))))
       (let toGem (sub L.beacon.xyz p))
       ; the beacon's colour: L.accent (the gem's), or in a cave (env 6, where L.accent is the opening) the lava's or
       ; the light's own
       (let gem (if (eq env 6) (if (gt hiB 0.5) ownGem (vec3 1 0.42 0.12)) L.accent.xyz))
       (set rgb (add rgb (div (mul gem L.beacon.w (add 0.018 albedo) (max 0 (dot n (unit toGem)))) (add 0.16 (dot toGem toGem))))))
     (return rgb)))
  (shadeHard :desc "Env 5: hard surfaces (vehicles, Parkie) under the world's sun and sky (world frame), then the finish's own mix (:shade); its emission is added after the roll-off (surfaceColor)."
   :args [c Ctx s Surface L Light id f32] :type vec3
   :body (do
     (let n s.n) (let v c.view) (let albedo s.albedo)
     (let sun c.sun) (let key L.accent.xyz) (let amb L.accent.w) (let zenith L.flame.xyz)
     (let horizon (mix zenith (mul (vec3 0.86 0.88 0.9) amb) 0.55))
     (let r (reflect (neg v) n))
     (let ground (add (mul (vec3 0.05 0.05 0.052) amb) (mul key 0.02)))
     (let sky (if (lt r.y -0.02) ground (mix horizon zenith (smoothstep 0 0.6 r.y))))
     (let face (clamp (dot n v) 0 1))
     (let fresnel (add 0.04 (mul 0.96 (pow (sub 1 face) 5))))
     (let ndl (max (dot n sun) 0))
     (let fill (mul (mix (vec3 0.36 0.34 0.31) (vec3 0.62 0.7 0.82) (add 0.5 (mul 0.5 n.y))) amb))
     ; the car's own shade underneath (actor metres, ground at y=0)
     (let under (add 0.45 (mul 0.55 (smoothstep 0.05 0.55 c.p.y))))
     (let diffuse (mul albedo (add (mul key ndl) (mul fill under))))
     (let hv (unit (add v sun)))
     (let nh (max (dot n hv) 0))
     (let glint (mul key (pow nh 420) 6 (step 0 ndl)))
     (return (shade id (HardTerms albedo diffuse fresnel sky horizon glint key nh ndl fill) s))))
  (surfaceColor :desc "The whole surface: the finish (by id) on the paint, the lighting model of the env, the roll-off; rgb premultiplied by the opacity (w)."
   :args [c Ctx paint vec4 id f32 L Light] :type vec4
   :body (do
     (let s (surface id c (Surface (max paint.xyz (vec3 0)) c.ng 0.055 30 (vec3 0) 1 (vec3 0) -1 1 (vec3 1) (vec3 -1) paint.w 0 1)))
     ; a hard surface's lamps (L.lamp: the emitter's radiance, emissive.js) are light, not paint: after the roll-off,
     ; in the finish's emission colour (emitColor; below 0: the albedo)
     (when (eq c.env 5) (return (vec4 (emitOver (tone (shadeHard c s L id)) (mul (if (lt s.emitColor.x 0) s.albedo s.emitColor) s.emit L.lamp)) 1)))
     (when (eq c.env 7) (return (vec4 (tone (shadeCharacter c s L)) s.opacity)))
     (return (vec4 (mul (tone (shadeCharacter c s L)) s.opacity) s.opacity))))))
`,Ad=Object.freeze({models:["character","hard"],surface:{args:["c","Ctx","s0","Surface"],type:"Surface",input:"s0",fallback:"s0"},shade:{args:["t","HardTerms","s","Surface"],type:"vec3",input:"t.diffuse",fallback:"m_shadeDefault(t,s)"}});function Ed(i){return{structs:Object.fromEntries(Object.entries(i.structs??{}).map(([e,t])=>[e,t.fields])),consts:i.consts??{},functions:i.functions??{},externs:i.externs??{},materials:i.materials??{},models:i.models??{},contract:Ad}}var Td=Object.freeze(Ed(ml(Sd))),Qn=Td,Rd=0;var uo=i=>Object.entries(Qn.materials).filter(([,e])=>e.model===i).sort((e,t)=>e[1].id-t[1].id).map(([e])=>e),gl=i=>Object.hasOwn(Qn.materials,i)?Qn.materials[i].id:-1;function yl(i){if(!i||typeof i!="object")return[];let e={...Qn,materials:{...Qn.materials}},t=[];for(let[n,s]of Object.entries(i)){let r=e.materials[n],o=s.model??r?.model??"character",c=s.id??r?.id;if(c===void 0){let a=new Set(Object.values(e.materials).map(u=>u.id));for(c=o==="hard"?16:0;a.has(c);)c++;if(o==="character"&&c>15)throw Error("No free character finish id for "+n)}let l={...s,id:c,model:o};r&&JSON.stringify(r)===JSON.stringify(l)||(e.materials[n]=l,t.push(n))}return t.length&&(ao(e,"wgsl"),ao(e,"glsl"),Qn=Object.freeze(e),Rd++),t}var Cd=[new O,new O,new O],[Wv,Xv,jv]=Cd,$v=new O,Yv=new O(0,1,0),Kv=new O(1,0,0);var i_=new O,s_=new Me,r_=new fi,o_=new O,a_=new O;var l_=new Float32Array(24),c_=new O;var u_={a:new O,b:new O,c:new O,size:null},h_=new O;var f_=new O,d_=new O,p_=new O,m_=new Me;var Pd=new ce,Cs=new O,ho=new O,xl=new O;function vl(i,e,t,n){let s=Math.sqrt(Math.max(0,1-e*e));return s>1e-4?Cs.set((1-e*e)/s,-e*t/s,-e*n/s):(s=Math.sqrt(Math.max(1e-12,1-n*n)),Cs.set(-n*e/s,-n*t/s,(1-n*n)/s)),ho.set(e,t,n),xl.crossVectors(Cs,ho),i.setFromRotationMatrix(Pd.makeBasis(Cs,ho,xl))}var Id=i=>i.type==="ellipsoid"||i.type==="taper"||i.type==="box"||i.type==="torus"||i.type==="cone"||i.type==="bell",Ld=new Me,Dd=new O;function _l(i){for(let e of i)for(let t of e.shapes){let n=t.rest??=new Float32Array(8),s=Id(t);(s?t.center:Dd).toArray(n,0),n[3]=t.soft?0:1,(s?t.quat:Ld).toArray(n,4)}}var __=new Me,b_=new Me,M_=new Me,w_=new O;var S_=new Me,A_=new Me;var Nd=Math.PI/180,bl=new O(0,1,0),Ae=i=>{if(!Number.isFinite(i)||Math.abs(i)>1e9)throw Error("Expected a finite field value");return i},Qe=i=>Math.max(1e-5,Math.abs(Ae(i))),De=(i,e)=>Array.isArray(e)&&e.length===3?i.set(Ae(e[0]),Ae(e[1]),Ae(e[2])):i.setScalar(Ae(e));function Ml(i){let e=()=>i;return e.constant=!0,e}var Ci=(i,e)=>Array.isArray(i)?i[e]:i,Ud=(i,e)=>0+i+e,Od=(i,e)=>i*e;function fo(i,e,t){let n=[0,0,0];return()=>{let s=e(),r=t();if(!Array.isArray(s)&&!Array.isArray(r))return Ae(i(s,r));for(let o=0;o<3;o++)n[o]=Ae(i(Ci(s,o),Ci(r,o)));return n}}function Fd(i,e,t){let n=Ts.mix,s=[0,0,0];return()=>{let r=i(),o=e(),c=t();if(!Array.isArray(r)&&!Array.isArray(o)&&!Array.isArray(c))return Ae(n(r,o,c));for(let l=0;l<3;l++)s[l]=Ae(n(Ci(r,l),Ci(o,l),Ci(c,l)));return s}}var kd=new Set(["sphere","box","ellipsoid","taper","capsule","torus","roundCone","cone","cylinder","membrane","sweep","bell"]),po=new Set(["smoothUnion","subtract","smoothSubtract","intersect","smoothIntersect"]);var zd=Object.freeze(uo("character")),Bd=Object.freeze(uo("hard")),O_=Object.freeze([...zd,...Bd]),wl=gl;function Sl(i,e=[]){let t=new lt;return{op:i,shapes:e,k:0,bounds:t,min:t.min,max:t.max,margin:0,boundsVersion:0,offset:0,version:0,dirty:!1}}var Vd=new lt,Al=new O;function El(i){let e=i.bounds.makeEmpty();i.boundsVersion++;let t=i.op==="smoothUnion"?i.k*Za(i.shapes.length):0;i.margin=.002+t;let n=!0,s=i.op==="subtract"||i.op==="smoothSubtract";for(let r of i.shapes){if(t>0&&r.type==="ellipsoid"){let{size:o,bounds:c}=r,l=Math.min(o.x,o.y,o.z);c.getSize(Al).multiplyScalar(.5/l).subScalar(1).clampScalar(0,1/0).multiplyScalar(t),e.union(Vd.copy(c).expandByVector(Al))}else(!s||r===i.shapes[0])&&e.union(r.bounds);r.a||(n=!1)}i.strokeSlack=n?0:null,e.expandByScalar(i.margin)}function Gd(i){let e={id:"",children:[]},t=new Map,n=null;function s(l,a){let u=l+"/"+String(a).replaceAll("~","~0").replaceAll("/","~1");if(!t.has(u)){let h=l===""?e:t.get(l),f={id:u,name:a,children:[],visible:!0,effectiveVisible:!0,cutterOnly:!0};t.set(u,f),h.children.push(f)}return u}function r(l){for(;l&&t.get(l).cutterOnly;)t.get(l).cutterOnly=!1,l=l.slice(0,l.lastIndexOf("/"))}function o(){let l=new Set;function a(u,h,f){let d=h&&u.visible,p=f||u.id===n;u.effectiveVisible=d&&(p||n.startsWith(u.id+"/")),d&&p&&l.add(u.id);for(let y of u.children)a(y,d,p)}n===null&&l.add(e.id);for(let u of e.children)a(u,!0,n===null);return i?.(u=>l.has(u)),!0}function c(l){let a=!1;for(let[u,h]of l){let f=t.get(u);!f||f.visible===!!h||(f.visible=!!h,a=!0)}return a&&o()}return{ref:s,solid:r,layerTree:e.children,setLayerVisibility:c,setLayerVisible(l,a){return c([[l,a]])},get soloLayer(){return n},setLayerSolo(l){return l===n||l!==null&&t.get(l)?.cutterOnly!==!1?!1:(n=l,o())}}}function mo(i,{samples:e,onLayerChange:t}={}){if(Qa(i),i.fieldVersion!==1)throw Error("Expected Lucid fieldVersion 1");i.materials&&yl(i.materials);let n={...rl(i).values,...i.channels},s=Object.assign(Object.create(null),n),r=[],o=[],c=new Set,{channel:l,schedule:a,update:u}=ol(s),h=Gd(g);function f(m){m.dirty||(m.dirty=!0,o.push(m))}let d=0,p=19e4,y=(m=1)=>{if(p-=m,p<0)throw Error("Field expansion budget exceeded")};function _(m,v){if(y(),typeof m=="number")return Ml(Ae(m));if(Array.isArray(m)){if(m.length!==3)throw Error("Field vectors have three components");if(m.every(V=>typeof V=="number"))return y(3),Ml(m.map(Ae));let P=m.map(V=>_(V,v)),N=[0,0,0];return tn(()=>{for(let V=0;V<3;V++)N[V]=Ae(P[V]());return N},P)}let C=typeof m=="string"?m:m?.var??(m?.type==="var"?m.name:null);if(C){if(v.has(C))return v.get(C);if(!Object.hasOwn(s,C))throw Error("Unknown field variable "+C);return l(C)}let E=m?.expr??m?.op;if(!Object.hasOwn(Ts,E)||!Array.isArray(m.args)||!m.args.length||m.args.length>32)throw Error("Invalid field expression "+E);let I=Ts[E],D=m.args.map(P=>_(P,v));if(D.length===2){if(E==="add")return tn(fo(Ud,D[0],D[1]),D);if(E==="mul")return tn(fo(Od,D[0],D[1]),D);if(E==="sub")return tn(fo(I,D[0],D[1]),D)}if(D.length===3&&(E==="mix"||E==="lerp"))return tn(Fd(D[0],D[1],D[2]),D);let U=[],B=[],F=[0,0,0];return tn(()=>{let P=!1;for(let N=0;N<D.length;N++){let V=U[N]=D[N]();Array.isArray(V)&&(P=!0)}if(!P)return Ae(I(...U));for(let N=0;N<3;N++){for(let V=0;V<D.length;V++)B[V]=Array.isArray(U[V])?U[V][N]:U[V];F[N]=Ae(I(...B))}return F},D)}function w(m,v,C,E){if(!v&&!E)return m;if(v?.rotateAxis||v?.rotateQ||v?.mat4)throw Error("Bounded fields use Euler rotation in degrees");let I=_(v?.translate??0,C),D=_(v?.rotate??0,C),U=_(v?.scale??1,C),B=new ce,F=new O,P=new O,N=new O,V=new Me,G=new un;function q(){if(De(F,I()),De(P,D()).multiplyScalar(Nd),De(N,U()),E&&N.multiply(E),Math.abs(N.x*N.y*N.z)<1e-15)throw Error("Degenerate field transform");return V.setFromEuler(G.set(P.x,P.y,P.z,"YXZ")),B.compose(F,V,N)}if(I.constant&&D.constant&&U.constant){let k=q().clone();a([m],()=>B.multiplyMatrices(m,k),B)}else a([m,I,D,U],()=>q().premultiply(m),B);return B}function R(m,v){let C=typeof m.finish=="string"&&wl(m.finish)>=0,E=m.finish!=null&&!C&&typeof m.finish!="string"?_(m.finish,v):null,I=E?0:wl(m.finish??"plain");if(I<0)throw Error("Unknown surface finish "+m.finish);return{finish:I,pick:E,tip:m.endColor==null?null:_(m.endColor,v),tint:_(m.color??[.55,.65,.77],v),emit:_(m.emit??m.emission??0,v)}}function L(m,v,C){let E=Sl(m);return E.offset=d,r.push(E),v&&a([C,v],()=>{E.k=Math.max(0,Ae(v()))*C.getMaxScaleOnAxis(),f(E)}),E}function A(m,v,C,E,I,D){let U=m.type,B=m.params??{};if(++d>8192)throw Error("Too many field instances");if(I.shapes.length>=24)throw Error("A blended or cut region supports up to 24 primitives");let{finish:F,pick:P,tint:N,emit:V,tip:G}=E??R({...B,...m.material},v),q=new O,k=new O,X=new Me,H=new O,J=new lt,Q={type:U,center:q,size:k,quat:X,color:H,finish:F,emit:0,bounds:J,layerId:D,id:m.id??null,version:0};(!I.shapes.length||I.op!=="subtract"&&I.op!=="smoothSubtract")&&h.solid(D),I.shapes.push(Q);let Re=[C],ee=(ae,oe)=>{let $=_(B[ae]??oe,v);return Re.push($),$},se=new O,ne=new O,j=new O,z=new O,W=new O,K;if(U==="sweep"){Q.a=se,Q.b=ne,Q.c=j,G&&(Q.endColor=new O);let ae=ee("start"),oe=ee("control"),$=ee("end"),ie=ee("radii",[.25,.14,.02]);K=()=>{De(se,ae()).applyMatrix4(C),De(ne,oe()).applyMatrix4(C),De(j,$()).applyMatrix4(C),De(k,ie()).multiplyScalar(C.getMaxScaleOnAxis()),k.set(Qe(k.x),Qe(k.y),Qe(k.z)),Ja(J,se,ne,j,k),q.copy(se).addScaledVector(ne,2).add(j).multiplyScalar(.25)}}else if(U==="bell"){let ae=ee("apex"),oe=ee("b"),$=ee("c"),ie=ee("d"),le=ee("radii",[.08,.05,.015]),ge=ee("bulge",1.1);Q.profile=new O;let Ee=new O,Ce=new O;K=()=>{De(q,ae()).applyMatrix4(C),De(se,oe()).applyMatrix4(C),De(ne,$()).applyMatrix4(C),De(j,ie()).applyMatrix4(C),Ee.addVectors(se,j).multiplyScalar(.5),W.subVectors(q,Ee);let st=W.length();st>1e-8?W.multiplyScalar(1/st):W.copy(bl),Ce.subVectors(ne,Ee);let Sn=.5*(.5*se.distanceTo(j)+Ce.addScaledVector(W,-Ce.dot(W)).length());X.setFromUnitVectors(bl,W);let ii=C.getMaxScaleOnAxis();De(Q.profile,le()).multiplyScalar(ii),Q.profile.set(Qe(Q.profile.x),Qe(Q.profile.y),Qe(Q.profile.z)),k.set(Sn,st,Math.max(0,Ae(ge())));let Jl=Sn*Math.max(1,k.z)+Math.max(Q.profile.x,Q.profile.y,Q.profile.z),Eo=Math.hypot(Jl,.5*st+Q.profile.x);Ce.copy(q).addScaledVector(W,-.5*st),J.min.copy(Ce).addScalar(-Eo),J.max.copy(Ce).addScalar(Eo)}}else if(U==="membrane"){Q.a=se,Q.b=ne,Q.c=j;let ae=ee("a"),oe=ee("b"),$=ee("c"),ie=ee("thickness",.035),le=B.ruffle!=null?ee("ruffle"):null,ge=B.ruffle!=null?ee("folds",3):null;K=()=>{De(se,ae()).applyMatrix4(C),De(ne,oe()).applyMatrix4(C),De(j,$()).applyMatrix4(C);let Ee=C.getMaxScaleOnAxis();Q.thickness=Qe(ie())*Ee,Q.ruffle=le?Ae(le())*Ee:0,Q.folds=ge?Math.max(1,Math.round(Ae(ge()))):0,k.setScalar(Q.thickness+Math.abs(Q.ruffle)),J.makeEmpty().expandByPoint(se).expandByPoint(ne).expandByPoint(j).expandByScalar(k.x),J.getCenter(q)}}else if(["taper","capsule","roundCone","cone","cylinder"].includes(U)){let ae=U==="cone"||U==="cylinder";Q.type=ae?"cone":"taper",Q.a=se,Q.b=ne;let oe=ee("h",1),$=ee("r1",B.r??.25),ie=U==="cylinder"?$:ee("r2",B.r??.25),le=U==="taper"||ae,ge=le?ee("start"):null,Ee=le?ee("end"):null;K=()=>{ge?(De(se,ge()),De(ne,Ee())):(se.set(0,U==="capsule"?-oe():0,0),ne.set(0,oe(),0)),se.applyMatrix4(C),ne.applyMatrix4(C),q.lerpVectors(se,ne,.5),W.subVectors(ne,se);let Ce=W.length(),st=C.getMaxScaleOnAxis();k.set(Qe($())*st,Ce*.5,Qe(ie())*st),Ce<1e-8?X.identity():vl(X,W.x/Ce,W.y/Ce,W.z/Ce),J.min.copy(se).addScalar(-k.x).min(W.copy(ne).addScalar(-k.z)),J.max.copy(se).addScalar(k.x).max(W.copy(ne).addScalar(k.z))}}else{U==="sphere"&&(Q.type="ellipsoid");let ae=U==="sphere"?ee("r",1):U==="box"?ee("size",[1,1,1]):ee("radii",[1,.5,.5]),oe=ee("major",1),$=ee("minor",.3),ie=U==="box"?ee("round",0):null,le=new ce,ge=new O;K=()=>{C.decompose(q,X,z),z.set(Math.abs(z.x),Math.abs(z.y),Math.abs(z.z)),U==="torus"?(k.set(Qe(oe())*z.x,Qe($())*z.x,0),ge.set(k.x+k.y,k.y,k.x+k.y)):(De(k,ae()).multiply(z),k.set(Qe(k.x),Qe(k.y),Qe(k.z)),ge.copy(k),ie&&(Q.round=Math.min(Math.max(0,Ae(ie()))*Math.min(z.x,z.y,z.z),k.x,k.y,k.z))),le.makeRotationFromQuaternion(X);let Ee=le.elements;for(let Ce=0;Ce<3;Ce++){let st=Ee[Ce]*ge.x,Sn=Ee[Ce+4]*ge.y,ii=Ee[Ce+8]*ge.z;W.setComponent(Ce,Q.type==="ellipsoid"?Math.sqrt(st*st+Sn*Sn+ii*ii):Math.abs(st)+Math.abs(Sn)+Math.abs(ii))}J.min.subVectors(q,W),J.max.addVectors(q,W)}}a([N,V,Q.endColor&&G,P],()=>{De(H,N()),Q.endColor&&De(Q.endColor,G()),Q.emit=Ae(V()),P&&(Q.finish=Math.max(0,Math.round(Ae(P())))),Q.version++,I.version++});let de=B.reach!=null?ee("reach"):null;Q.soft=de!=null,a(Re,()=>{if(K(),de){let ae=Ae(de());ae>0&&J.expandByScalar(ae)}Ae(q.lengthSq()**.5),Q.version++,I.version++,f(I)})}function M(m,v,C,E,I,D,U){if(y(),!m||D>96)throw Error("Invalid or excessively deep field");let B=w(C,m.transform,v),F=(N,V={})=>M(N,V.scope??v,V.frame??B,V.paint??E,V.group??I,D+1,V.layer??U),P=m.type;if(kd.has(P))A(m,v,B,E,I??L("union"),U);else if(P==="ref"){let N=m.id;if(!Object.hasOwn(i.defs??{},N))throw Error("Missing field definition "+N);if(c.has(N))throw Error("Cycle in field definitions at "+N);let V=new Map(v);for(let[G,q]of Object.entries(m.params??{})){let k=_(q,v);if(k.constant){V.set(G,k);continue}let X,H=()=>X;a([k],()=>{X=k()},H),V.set(G,H)}e&&!e.has(N)&&e.set(N,()=>Object.fromEntries(Object.keys(m.params??{}).map(G=>{let q=V.get(G)();return[G,Array.isArray(q)?q.slice():q]}))),c.add(N),F(i.defs[N],{scope:V,layer:h.ref(U,N)}),c.delete(N)}else if(P==="mirror"){let N=m.axis??"x";if(!/^[xyz]{1,3}$/.test(N))throw Error("Invalid mirror axis");let V=[new O(1,1,1)];for(let G of new Set(N))V=V.concat(V.map(q=>{let k=q.clone();return k[G]=-1,k}));for(let G of V){let q=new Map(v);for(let k of new Set(N))q.set("side"+k.toUpperCase(),()=>G[k]);F(m.child,{frame:w(B,null,v,G),scope:q})}}else if(P==="material")F(m.child,{paint:E??R(m.params??{},v)});else if(P==="transform")F(m.child);else if(P==="union"||P==="group"||po.has(P)){if(!m.children?.length)throw Error("Empty "+P);if(I&&(po.has(P)||I.op!=="smoothUnion"))throw Error("Blended and cut regions require primitive operands");let N=po.has(P)?L(P,_(m.k??m.params?.k??.1,v),B):null;for(let V of m.children)F(V,{group:N})}else throw Error("Unsupported bounded field "+P)}M(i.root,new Map,new ce,null,null,0,"");let b=r.slice(),T=[];function S(){for(let{source:m,view:v}of T)v.version=m.version,v.boundsVersion!==m.boundsVersion&&(v.k=m.k,El(v),v.boundsVersion=m.boundsVersion)}function g(m){b.length=0,T.length=0;let v=C=>m(C.layerId);for(let C of r){let{op:E,shapes:I}=C;if((E==="subtract"||E==="smoothSubtract")&&!v(I[0]))continue;if(I.every(v)){b.push(C);continue}let D=I.filter(v);if(!D.length)continue;let U=Sl(E,D);U.offset=C.offset,T.push({source:C,view:U}),b.push(U)}S(),t?.()}let x=Object.assign(h,{groups:r,visibleGroups:b,minPixels:Math.max(0,Number(i.lod?.minPixels)||0),count:d,signals:s,update(m={}){if(Object.assign(s,m),u()){for(let v of o)El(v),v.dirty=!1;o.length=0,S()}return x}});return x.update(),_l(r),x}var Ye=[[1,0,0,0,.4],[1,-.84,.17,0,.4],[1,1.94,-1.28,0,.4],[2,-1.59,.85,1.12,.47],[2,1.6,.15,-.91,.47],[3,.7,1.25,-1.35,.4],[3,-2.62,.44,.65,.4],[4,-.49,1.77,-.65,.22],[4,2.33,.8,-1.3,.22],[4,-1.96,1.62,1.66,.22]],Pi=Ye.filter(i=>i[0]===1).length,Bt={x:-.203,y:1.034,z:.417,r:.036,mass:.165};function Tl(){let i=[],e=new Set,t=[],n=238,s=()=>(n=Math.imul(1664525,n)+1013904223>>>0)/4294967296;function r(g,x,m,v,C,E,I){let D="part"+i.length;I&&e.add(D),t.push(C),i.push({type:g,id:D,params:g==="box"?{size:m}:{radii:m},material:{color:new Pe(v).toArray()},transform:{translate:x,rotate:E}})}let o=(g,x,m,v,C,E,I,D=0,U=[0,0,0],B=!1)=>r("box",[g,x,m],[v/2,C/2,E/2],I,D,U,B),c=(g,x,m,v,C,E,I,D=0,U=[0,0,0])=>r("ellipsoid",[g,x,m],[v,C,E],I,D,U,!1),l=(g,x,m,v,C,E,I,D=0)=>o(g,x,m,v,C,E,I,D,[0,0,0],!0),a=2377544,u=3436906,h=1060146,f=14062664,d=15912598,p=11295035,y=8668458;l(0,-.1,4,11.4,.2,17,8291451,2);let{x:_,y:w,z:R,r:L}=Bt;l(_,w-L-.02,R+.158,.34,.04,.36,y,7),l(_,.469,R+.158,.084,.938,.084,u),l(_,.029,R+.158,.3,.058,.3,a),o(_,.947,R+.158,.348,.013,.368,f,6),o(_,.083,R+.158,.103,.044,.103,f,6),l(0,.32,-4.2,11.4,.64,.38,a,3),l(0,2.6,12.4,11.4,5.2,.2,p,4);for(let g of[-1,1])l(5.6*g,1.6,4,.28,3.2,17,p,4);let A=(g,x,m,v,C,E,I=0)=>{let D=x[0]-g[0],U=x[1]-g[1];o((g[0]+x[0])/2,(g[1]+x[1])/2,m,Math.hypot(D,U)+.012,v,C,E,I,[0,0,Math.atan2(U,D)*180/Math.PI])};for(let g of[-3.6,0,3.6]){let x=(m,v)=>[g+Math.cos(m)*v,2.78+Math.sin(m)*v];for(let m=0;m<24;m++){let v=m*Math.PI/24,C=v+Math.PI/24;for(let[D,U,B,F]of[[1.65,.24,-4,p],[1.49,.1,-3.95,a],[1.56,.04,-3.86,d],[.66,.046,-4,a]])A(x(v,D),x(C,D),B,U,.145,F);m%3===0&&A(x(v,.03),x(v,1.5),-4,.037,.09,h);let[E,I]=x((v+C)/2,1.66);o(E,(I+5.15)/2,-4.18,.25,5.25-I,.26,p,4)}for(let m=-3;m<=3;m++)o(g+m*.49,1.73,-4,.044,2.2,.1,a);for(let m of[.7,1.47,2.78])o(g,m,-4,3.5,.083,.14,a);o(g,.66,-4,3.6,.065,.65,f)}for(let g of[-5.4,-1.8,1.8,5.4]){o(g,2.55,-3.94,.43,5.1,.45,p,4),o(g,1.83,-3.67,.23,3.66,.17,u);for(let x of[.18,.56,.67,2.7,2.81,3.65])o(g,x,-3.66,x===.18?.5:.36,x===.18?.36:.062,.25,x===.18?h:f);o(g,1.7,-3.575,.033,1.89,.022,d)}for(let g of[-1,1]){o(5.39*g,.42,3,.18,.84,16,a,3),o(5.32*g,.88,3,.25,.06,16,f);for(let x=0;x<12;x++)o(g*(x+.45)*.47,5.54-.123*x,3,.059,.13,16,a);for(let x=-3.8;x<12;x+=2.9){let m=5.26*g;o(m,2.1,x,.28,4.2,.35,a),A([0,5.58],[m,4.17],x,.22,.22,a),A([m,2.8],[g*3.3,4.66],x,.16,.16,u),o(m,3,x,.38,.1,.47,f),o(m/2,4.25,x,5.3,.115,.128,a);for(let C=0;C<5;C++)A([C*g,4.26],[(C+1)*g,5.55-(C+1)*.26],x,.061,.065,u);let v=g*2.56;o(v,3.92,x,.021,1.85,.021,h),c(v,3,x,.163,.225,.163,16764533,5),c(v,3.18,x,.258,.084,.258,f,6),c(v,2.8,x,.086,.048,.086,a)}for(let x of[-2.05,2.34,6.73]){let m=g*4.68;l(m,.245,x,.68,.49,2.65,h);for(let v=0;v<5;v++)o(m+g*(v-2)*.131,.51,x,.119,.056,2.65,y,7);for(let v=0;v<4;v++)o(m+g*(.29+v*.024),.61+v*.128,x,.075,.113,2.65,y,7,[0,0,-g*10]);for(let v of[-1.14,1.14])o(m,.37,x+v,.72,.72,.055,a)}for(let[x,m]of[[3.7,-3.12],[4.54,.11],[4.51,4.49]]){l(g*x,.37,m,.77,.74,.77,u,3);for(let v of[.1,.66,.75])o(g*x,v,m,.81,.045,.81,f,6);for(let v=0;v<44;v++){let C=360*s(),E=.38+s()*.65,I=.13+s()*.32;c(g*x+I*Math.cos(C*.01745),.75+E*.61,m-I*Math.sin(C*.01745),.095,E*.64,.041,[3306578,8491585,3564619,1528130,6854740][v%5],8,[0,C,-18-s()*32])}}}o(0,4.15,-3.47,.047,2,.051,a);for(let[g,x,m]of[[-3.47,.5,h],[-3.4,.465,f],[-3.35,.421,d]])c(0,3.31,g,x,x,.055,m,0);for(let g=0;g<12;g++){let x=Math.PI*g/6;o(.355*Math.sin(x),3.31+.355*Math.cos(x),-3.3,.021,.075,.022,a,0,[0,0,-g*30])}A([0,3.31],[.15,3.5],-3.275,.031,.012,h),A([0,3.31],[-.28,3.45],-3.275,.025,.012,h),o(0,-.16,-31,160,.1,54,6330264,9);for(let g=-48;g<=48;g++){let x=1+Math.pow(s(),3)*8;o(g*1.3,x/2,-23-s()*8,1.2+s(),x,1.6,5798276,10)}let M={fieldVersion:1,root:{type:"union",children:i}},b=mo(M),T=b.groups.flatMap(g=>g.shapes);if(T.length!==i.length)throw Error("Hall field changed");let S=T.filter(g=>e.has(g.id)).map(g=>({kind:"box",at:g.center.toArray(),half:g.size.toArray()}));if(S.length!==e.size)throw Error("Missing a solid in the hall");return{document:M,program:b,shapes:T,solids:S,materials:t}}function go({shapes:i,materials:e}){let t=new pi,n=new Yt(1,14,10),s=new Yt(1,48,20),r=[],o=[],c=[],l=[],a=[],u=new O,h=new O;for(let f of i){let d=e[+f.id.slice(4)],p=f.type==="box",y=p?t:f.size.x>.4?s:n,_=f.size.clone().multiplyScalar(p?2:1),w=a.length;for(let R=0;R<y.attributes.position.count;R++)u.fromBufferAttribute(y.attributes.position,R).multiply(_).applyQuaternion(f.quat).add(f.center),h.fromBufferAttribute(y.attributes.normal,R).divide(_).normalize().applyQuaternion(f.quat),r.push(u.x,u.y,u.z),o.push(h.x,h.y,h.z),c.push(f.color.x,f.color.y,f.color.z),a.push(d);for(let R of y.index.array)l.push(w+R)}return{position:r,normal:o,color:c,index:l,layer:a}}function Rl(){let{r:i}=Bt,e=[[[0,0,0],[i,i,i],12917003,0],[[.002,i+.004,0],[.002,.011,.002],5448970,-.31],[[.014,i+.007,.002],[.015,.002,.007],5405716,.35]].map(([n,s,r,o],c)=>({type:"ellipsoid",id:"part"+c,params:{radii:s},material:{color:new Pe(r).toArray()},transform:{translate:n,rotate:[0,0,o*180/Math.PI]}})),t=mo({fieldVersion:1,root:{type:"union",children:e}}).groups.flatMap(n=>n.shapes);return go({shapes:t,materials:[6,0,8]})}var{sin:_n,cos:Ii,sqrt:Hd,exp:W_,atan2:wn,asin:qd,abs:X_,min:sn,max:ht,hypot:Wd,PI:Ps}=Math,j_=1/240,xt=9.81,Dl=14;var{spine:ei,arm:ut,hand:Xd,armLeft:Li,leg:Nl,legLeft:jd,neck:ti}=Mi,vn=[dn.foot,dn.footLeft],Ni=[Nl,jd],$d=[1,-1],bn=[.1,.2,.1],yo=[.4234,1.0004,.6246,16.5,69.6,154.8,23.5,13.5,132.9,16.3,24.9,75.8,46.5,2.043,15,92.4,.0477],xo=[.0128,.3091,.0573,.0181,1.6074,3372.4157,260.1349,41.1514,4.155,1985.5919,394.0025,82.7099,35.1279,.8088,.5629,.0416,.4363,51.8916,.0139,115.7003,.7947,.0743],Yd=Object.freeze({quiet:0,swing:1,double:2,shift:3}),{quiet:vo,swing:Kd,double:$_,shift:Cl}=Yd;var Jd=.8;var Zd=[7e3,900],Qd=.25;var ep=Lt[0]+.012,tp=Lt[1]-.02,Di=jn-.008,nn=.045;var np=[[140,14],[22,2.2],[45,4],[30,2.5],[4,.35],[.6,.03],[130,13],[90,9],[30,2.5]],ip=.16,sp=.02;var Ke=i=>new Float64Array(i),Ne=(i,e,t)=>i+(e-i)*t;function Ul(i,{strength:e=1,firm:t=!0,at:n=[0,0],heading:s=0,step:r=!0,hang:o=[.05,.08,.1,.3],nod:c=.06}={}){let l={model:i,strength:e,know:e,firm:t,x:[0,Xn,0],quat:[1,0,0,0],q:Ke(Ze),qd:Ke(Ve),act:Ke(Ie).fill(.02),force:Ke(Ie),len:Ke(Ie).fill(1),speed:Ke(Ie),arm:Ke(Ie),fl:Ke(Ie).fill(1),l0:Ke(Ie),trig:[],reflex:[...yo],wish:[0,0,0],nod:.52,ext:[0,0,0],stepper:null,tumble:null,steps:0,kin:null,touch:[],hang:o};i.pairs.forEach((a,u)=>{for(let h=0;h<2;h++){let f=d=>a.r0[h]*(.6*d+.4*_n(d-a.best[h]));l.trig[2*u+h]=[_n(a.best[h]),Ii(a.best[h]),.6*a.lo+.4*_n(a.lo-a.best[h])],l.l0[2*u+h]=(f(a.hi)-f(a.lo))/.76}});for(let a of Ni)l.q[a]=bn[0],l.q[a+3]=bn[1],l.q[a+4]=bn[2];for(let a of[ut,Li])l.q[a+3]=.25,l.q[a+1]=.05;for(let a=0;a<4;a++)l.q[ut+a]=o[a];for(let a=0;a<3;a++)l.q[Xd+a]=-.2;return l.q[ti]=c,r&&(l.stepper=rp()),op(l),(n[0]||n[1]||s)&&(l.home={at:n,heading:s}),l}var rp=()=>({g:xo,phase:vo,t:0,leg:0,from:[0,0,0],to:[0,0,0],time:.3,steps:0,tidy:!1,up:!1,tall:Xn-.012,calm:0,free:!1,led:!1,ask:[0,0,0],yaw:0,yaw0:0});function op(i){Ns(i);let e=1/0;for(let n=0;n<8;n++)e=sn(e,ap(i,n)[1][1]);let t=Ol(i);i.x=[i.x[0]+.02-t[0],i.x[1]-e,i.x[2]-t[2]],Ns(i),up(i),i.act.set(pp(i,Ke(Ze)))}var Ds=(i,e,t)=>ye(i.kin.p[e],Gn(i.kin.r[e],t)),ap=(i,e)=>{let t=e<4?dn.foot:dn.footLeft,n=e<4?1:-1;return[t,Ds(i,t,[Lt[e%4>>1],-gt,n*(e%2?jn:-jn)])]},Ol=i=>ve(ye(Ds(i,dn.foot,[.045,-gt,0]),Ds(i,dn.footLeft,[.045,-gt,0])),.5),lp=(i,e,t)=>{let n=i.kin.vel[e];return ye(n.v,Oe(n.w,$e(t,i.x)))},cp=(i,e)=>wn(-i.kin.r[e][2][0],i.kin.r[e][0][0]),Is=(i,e,t)=>({w:ye(i.w,ve(e.w,t)),v:ye(i.v,ve(e.v,t))}),Pl=(i,e)=>({w:Oe(i.w,e.w),v:ye(Oe(i.w,e.v),Oe(i.v,e.w))}),Mn=(i,e)=>xe(i.w,e.n)+xe(i.v,e.f),Ls=(i,{w:e,v:t})=>{let n=i.i;return{n:ye([n[0]*e[0]+n[1]*e[1]+n[2]*e[2],n[1]*e[0]+n[3]*e[1]+n[4]*e[2],n[2]*e[0]+n[4]*e[1]+n[5]*e[2]],Oe(i.c,t)),f:ye(ve(t,i.m),Oe(e,i.c))}};function Ns(i){let e=i.model,t={r:[],p:[],s:[],vel:[],comp:[],M:Array.from({length:Ve},()=>Ke(Ve)),bias:Ke(Ve)},n=i.x,s=[],r=[];for(let a=0;a<Se;a++){let u=e.links[a],h,f,d,p;if(a){let A=u.parent;p=ye($e(t.p[A],n),Gn(t.r[A],u.at)),h=t.r[A],f=t.vel[A],d=s[A];for(let M=e.first[a];M<e.first[a]+e.count[a];M++){let b=e.hinges[M-6],T=[0,1,2].map(g=>h[g][b.axis]*b.sign),S={w:T,v:Oe(p,T)};d=Is(d,Pl(f,S),i.qd[M]),f=Is(f,S,i.qd[M]),t.s[M]=S,h=Hn(h,b.axis,i.q[M-6]*b.sign)}}else{h=ia(i.quat),p=[0,0,0],f={w:[0,0,0],v:[i.qd[0],i.qd[1],i.qd[2]]},d={w:[0,0,0],v:[0,xt,0]};let A=f;for(let M=0;M<3;M++)t.s[M]={w:[0,0,0],v:[...bi[M]]},t.s[3+M]={w:[...bi[M]],v:[0,0,0]},d=Is(d,Pl(A,t.s[3+M]),i.qd[3+M]),f=Is(f,t.s[3+M],i.qd[3+M])}t.r[a]=h,t.p[a]=ye(n,p),t.vel[a]=f,s[a]=d;let y=ye(p,Gn(h,u.c)),_=u.i,w=(A,M)=>h[A][0]*h[M][0]*_[0]+h[A][1]*h[M][1]*_[1]+h[A][2]*h[M][2]*_[2],R=xe(y,y),L=u.m;r[a]={m:L,c:ve(y,L),i:[w(0,0)+L*(R-y[0]*y[0]),w(0,1)-L*y[0]*y[1],w(0,2)-L*y[0]*y[2],w(1,1)+L*(R-y[1]*y[1]),w(1,2)-L*y[1]*y[2],w(2,2)+L*(R-y[2]*y[2])]}}let o=r.map((a,u)=>{let h=Ls(a,t.vel[u]),f=Ls(a,s[u]),d=t.vel[u];return{n:ye(f.n,ye(Oe(d.w,h.n),Oe(d.v,h.f))),f:ye(f.f,Oe(d.w,h.f))}}),c=[0,0,0];r.forEach((a,u)=>{c=ye(c,Ls(a,t.vel[u]).f)}),t.comp=r.map(a=>({m:a.m,c:[...a.c],i:[...a.i]}));for(let a=Se-1;a>=0;a--){for(let h=e.first[a];h<e.first[a]+e.count[a];h++){t.bias[h]=Mn(t.s[h],o[a]);let f=Ls(t.comp[a],t.s[h]);t.M[h][h]=Mn(t.s[h],f);for(let d of e.up[h])t.M[h][d]=Mn(t.s[d],f)}let u=e.links[a].parent;if(u>=0){let h=t.comp[a],f=t.comp[u];f.m+=h.m,f.c=ye(f.c,h.c),f.i=f.i.map((d,p)=>d+h.i[p]),o[u]={n:ye(o[u].n,o[a].n),f:ye(o[u].f,o[a].f)}}}let l=t.comp[0];t.com=ye(n,ve(l.c,1/l.m)),t.vcom=ve(c,1/l.m),i.kin=t}function up(i){i.model.pairs.forEach((e,t)=>{let n=i.q[t],s=_n(n),r=Ii(n);for(let o=0;o<2;o++){let c=2*t+o,[l,a,u]=i.trig[c],h=e.r0[o]*(.6+.4*(r*a+s*l)),f=e.r0[o]*(.6*n+.4*(s*a-r*l)-u)/i.l0[c];i.arm[c]=h,i.len[c]=o?.62+f:1.38-f;let d=(i.len[c]-1)/.62;i.fl[c]=ht(1-d*d,.05),i.speed[c]=i.qd[t+6]*h/i.l0[c]*(o?1:-1)}})}var hp=i=>{let e=i.kin.r[1];return[Te(i.nod-wn(e[0][1],e[1][1]),-.7,.9),Te(-wn(-e[2][0],e[0][0]),-1,1)]},fp=i=>{let e=i.kin.r[1];return Te(.6*wn(e[0][1],e[1][1]),0,.9)},Il=[6,6,2,3,.4,.3,.3,.012,.012,.015];function dp(i){if(i.tumble)return vp(i);let e=i.reflex,t=i.kin,n=i.model,s=Ke(Ze),r=i.x;for(let g=6;g<Ve;g++){let x=t.comp[n.hinges[g-6].body];s[g-6]=-Mn(t.s[g],{n:Oe(x.c,[0,-xt,0]),f:[0,-xt*x.m,0]})}let o=Ol(i),c=vn.map(g=>Ds(i,g,[0,-gt,0])),l=ht(t.com[1]-o[1],.4),a=[0,2].map((g,x)=>{let m=t.com[g]+e[0]*t.vcom[g],v=o[g]+(g?i.wish[0]:e[16]-.045);return m+e[1+x]*(m-v)}),u=ht(c[0][0],c[1][0])+Lt[0]+.01,h=sn(c[0][0],c[1][0])+Lt[1]-.015;a[0]=Te(a[0],sn(u,h),ht(u,h));let f=c[0][2],d=c[1][2],p=Te((a[1]-d)/ht(f-d,.05),0,1),y=Te(a[1]-(d+p*(f-d)),-Di,Di),_=d+p*(f-d)+y,w=[mt*xt/l*(t.com[0]-a[0]),mt*xt,mt*xt/l*(t.com[2]-_)],R=[t.r[0][0][1],t.r[0][1][1],t.r[0][2][1]],L=t.vel[0].w,A=wn(-t.r[0][2][0],t.r[0][0][0]),M=[-e[4]*R[2]-e[6]*L[0],-e[5]*A-e[6]*L[1],e[3]*R[0]-e[6]*L[2]],b=i.stepper;if(b&&(b.free||b.phase!==vo))xp(i,b,s);else for(let g=0;g<2;g++){let x=Ni[g],m=g?1-p:p,v=[a[0],c[g][1],c[g][2]+y],C=ve(w,m),E={n:Oe($e(v,r),C),f:C};for(let P=x;P<x+6;P++)s[P]-=Mn(t.s[P+6],E);for(let P=x;P<x+3;P++)s[P]-=m*xe(t.s[P+6].w,M);let I=i.wish[1],D=i.wish[2],U=[bn[0]+.5*I,D,0,bn[1]+I,bn[2]+.5*I,D],B=[e[7],e[8],e[8]*.4,e[15],15,15],F=[1.6,1,.4,1.6,1,.4];for(let P=0;P<6;P++)s[x+P]+=B[P]*(U[P]-i.q[x+P])-e[9]*F[P]*i.qd[x+P+6]}for(let g=0;g<3;g++)s[ei+g]+=-(g?e[11]:e[10])*i.q[ei+g]-e[12]*i.qd[6+ei+g];let T=[fp(i),.05,0,.25];for(let g=0;g<10;g++)s[ut+g]-=e[13]*Il[g]*i.qd[6+ut+g],g<4&&(s[Li+g]-=e[13]*Il[g]*i.qd[6+Li+g]+8*(i.q[Li+g]-T[g]));let S=hp(i);for(let g=0;g<2;g++)s[ti+g]+=-e[14]*(i.q[ti+g]-S[g])-1.5*i.qd[6+ti+g];return s}function pp(i,e){let t=dp(i),n=Ke(Ie);for(let s=0;s<Ie;s++){let r=s>>1,o=s&1,c=(t[r]+e[r])*(o?-1:1);n[s]=sn(.02+ht(c,0)/(i.arm[s]*i.fl[s]*i.model.pairs[r].peak[o]*ht(i.know,.3)),1)}return n}var ni=(i,e)=>i.kin.p[vn[e]],Fl=i=>Hd(xt/ht(i.kin.com[1]-sn(ni(i,0)[1],ni(i,1)[1])+gt,.5)),mp=i=>{let e=Fl(i),t=i.kin;return[t.com[0]+t.vcom[0]/e,t.com[2]+t.vcom[2]/e]};function gp(i,e,t,n=0,s=0){s=sn(s,Di);let r=ni(i,0),o=ni(i,1),c=[r[0]+nn,r[2]],l=[o[0]+nn,o[2]],a=[c[0]-l[0],c[1]-l[1]],u=t[0]&&t[1]?Te(((e[0]-l[0])*a[0]+(e[1]-l[1])*a[1])/ht(a[0]*a[0]+a[1]*a[1],1e-4),0,1):t[0]?1:0,h=[l[0]+u*a[0],l[1]+u*a[1]];return[[h[0]+Te(e[0]-h[0],ep-nn+n,tp-nn-n),h[1]+Te(e[1]-h[1],-Di+s,Di-s)],u]}function yp(i,e){let t=i.touch.filter(o=>o.foot===e&&o.load>0),n=0,s=0,r=0;for(let o of t)n+=o.load,s+=o.load*o.at[0],r+=o.load*o.at[2];return n>0?t.reduce((o,c)=>o+c.rub*c.load*Wd(c.at[0]-s/n,c.at[2]-r/n),0):0}function xp(i,e,t){let n=e.g,s=i.kin,r=i.x,o=Fl(i),c=mp(i),l=e.phase===Kd,a=l?[e.leg===1,e.leg===0]:[!0,!0],u=[ni(i,0),ni(i,1)],h=[.5*(u[0][0]+u[1][0])+nn,.5*(u[0][2]+u[1][2])],f=[h[0],h[1]+(e.free&&e.phase===vo?i.wish[0]:0)];if(l||e.phase===Cl){let m=u[1-e.leg];f=[m[0]+nn,m[2]+(l&&!e.tidy?0:$d[e.leg]*(e.led?-.01:.016))]}if(e.phase===Cl){let m=sn(e.t/(e.led?.15:1),1);f=[Ne(h[0],f[0],m),Ne(h[1],f[1],m)]}let[d,p]=gp(i,[c[0]+n[4]*(c[0]-f[0]),c[1]+n[4]*(c[1]-f[1])],a),y=bn[1],_=e.tall-(e.led||e.free?.79*(Ii(.5*y)-Ii(.5*(y+ht(i.wish[1],0)))):0),[w,R]=e.free?Zd:[n[9],n[10]],L=Te(mt*xt+w*(_-r[1])-R*i.qd[1],.3*mt*xt,1.8*mt*xt),A=xt/(o*o),M=[L/A*(s.com[0]-d[0]),L,L/A*(s.com[2]-d[1])],b=[s.r[0][0][1],s.r[0][1][1],s.r[0][2][1]],T=s.vel[0].w,S=wn(-s.r[0][2][0],s.r[0][0][0]),g=[-n[11]*b[2]-n[12]*T[0],-n[11]*S-n[12]*T[1],n[11]*b[0]-n[12]*T[2]];if(l){let m=e.leg,v=sn(e.t/e.time,1),C=e.led?Qd:0,E=(1-C)*e.time,I=ht((v-C)/(1-C),0),D=I*I*I*(10-15*I+6*I*I),U=30*I*I*(1-I)*(1-I)/E,B=v<1?60*I*(1-I)*(1-2*I)/(E*E):0,F=$e(e.to,e.from),P=ht(e.t-e.time,0),N=ye(e.from,ve(F,D)),V=ve(F,U),G=ve(F,B),q=Ps/e.time;N[1]+=n[2]*_n(Ps*v)-.02*D-.5*P,V[1]+=v<1?n[2]*q*Ii(Ps*v):-.4,G[1]-=n[2]*q*q*_n(Ps*v);let k=lp(i,vn[m],u[m]),X=[0,1,2].map(j=>Te(n[5]*(N[j]-u[m][j])+n[6]*(V[j]-k[j])+n[16]*8*G[j],-500,500)),H=s.r[vn[m]],J=s.vel[vn[m]].w,Q=e.yaw0+D*(e.yaw-e.yaw0)-cp(i,vn[m]),Re=[-n[7]*H[2][1]-n[8]*J[0],n[7]*(e.led?_n(Q):H[2][0])-n[8]*J[1],n[7]*H[0][1]-n[8]*J[2]],ee=Oe($e(u[m],r),X),se={n:ee,f:X},ne=Ni[m];for(let j=ne;j<ne+6;j++)t[j]+=Mn(s.s[j+6],se)+(j-ne>3?xe(s.s[j+6].w,Re):0);t[ne+2]+=(e.led?n[17]*Q*s.s[ne+8].w[1]:-n[17]*i.q[ne+2])-3*i.qd[ne+8],v<.6&&(t[ne+3]+=n[19]*(1-v/.6)*Te(1.1-i.q[ne+3],0,1));for(let j=0;j<3;j++)g[j]+=n[14]*ee[j]}let x=e.free?Jd:i.firm?1:0;if(l&&x>0){let m=x*yp(i,1-e.leg);g[1]=Te(g[1],-m,m)}for(let m=0;m<2;m++){if(!a[m])continue;let v=Ni[m],C=m?1-p:p,E=[u[1][0]+nn+p*(u[0][0]-u[1][0]),u[1][2]+p*(u[0][2]-u[1][2])],I=[u[m][0]+nn+d[0]-E[0],u[m][1]-gt,u[m][2]+d[1]-E[1]],D=ve(M,C),U={n:Oe($e(I,r),D),f:D};for(let B=v;B<v+6;B++)t[B]-=Mn(s.s[B+6],U);for(let B=v;B<v+3;B++)t[B]-=C*xe(s.s[B+6].w,g);e.led||(t[v+2]+=-n[17]*i.q[v+2]);for(let B=0;B<6;B++)t[v+B]-=[4,4,3,5,3,2][B]*i.qd[v+B+6];if(C<.3){let B=s.r[vn[m]],F=[B[2][1],0,-B[0][1]];t[v+4]-=25*xe(s.s[v+10].w,F),t[v+5]-=25*xe(s.s[v+11].w,F)}}}var Ll=i=>[wn(i[0],-i[1]),qd(Te(i[2],-1,1))];function vp(i){let e=i.tumble,t=i.kin.r[1],n=Zt([t[0][0],0,t[2][0]]),s=Te(.5-.9*xe(e.dir,n),0,1),r=e.rest,o=Ke(Ze),c=new Uint8Array(Ze).fill(5),l=(a,u,h)=>{o[a]=u,c[a]=h};l(ei,Ne(Ne(.1,.55,s),.2,r),0),l(ei+1,0,0),l(ei+2,0,0),l(ti,Ne(Ne(-.35,.75,s),.15,r),1),l(ti+1,0,1);for(let[a,u]of[[ut,1],[Li,-1]]){let h=Zt(ye(ye(e.dir,[0,-.75,0]),ve([t[0][2]*u,t[1][2]*u,t[2][2]*u],.45))),f=na(t,h);f[2]*=u;for(let y=0;y<8;y++){let[_,w]=Ll(f);if(i.model.shoulder.past([_,w,0])[0]<-.15)break;f=Zt(ye(ve(f,.8),ve(Wn(.87,.52),.2)))}let[d,p]=Ll(Zt(ye(ve(f,1-r),ve(Wn(.45,.45),r))));l(a,d,2),l(a+1,p,2),l(a+2,Ne(0,.2,r),2),l(a+3,Ne(.4,.45,r),3)}l(ut+4,Ne(.5,.2,r),4),l(ut+5,Ne(-.6,-.15,r),4),l(ut+6,0,4),l(ut+7,Ne(-.1,.45,r),5),l(ut+8,Ne(-.1,.5,r),5),l(ut+9,Ne(-.1,.25,r),5);for(let a of Ni)l(a,Ne(Ne(.35,1,s),.55,r),6),l(a+1,.08,7),l(a+2,0,7),l(a+3,Ne(Ne(.6,1.3,s),.75,r),6),l(a+4,Ne(0,-.3,r),8),l(a+5,0,8);return o.map((a,u)=>{let[h,f]=np[c[u]];return Ne(1,u>=ut&&u<Nl?sp:ip,r)*h*(a-i.q[u])-Ne(1,.5,r)*f*i.qd[u+6]})}var _p=Object.freeze({ground:0,box:1,capsule:2}),rn=20,Us=(i,e=0)=>`
struct Shape{ at:vec3f, kind:u32, turn:vec4f, half:vec3f, round:f32, speed:vec3f, rub:f32, spin:vec3f, on:f32 } // turn: x y z w; ground: turn takes +y to its normal; capsule: along y, half.y long
@group(${e}) @binding(${i}) var<storage,read> shapes:array<Shape>;
fn turned(q:vec4f,v:vec3f)->vec3f{ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }
// Outward normal and distance (negative: inside).
fn outOf(s:Shape,p:vec3f)->vec4f{ let back=vec4f(-s.turn.xyz,s.turn.w); let q=turned(back,p-s.at); if(s.kind==0u){ return vec4f(turned(s.turn,vec3f(0.,1.,0.)),q.y); }
 if(s.kind==2u){ let d=q-vec3f(0.,clamp(q.y,-s.half.y,s.half.y),0.); let l=length(d); return vec4f(turned(s.turn,select(vec3f(1.,0.,0.),d/l,l>1e-9)),l-s.round); }
 let a=abs(q)-s.half; let sg=select(vec3f(-1.),vec3f(1.),q>=vec3f(0.)); let o=max(a,vec3f(0.)); let l=length(o); if(l>1e-9){ return vec4f(turned(s.turn,sg*o/l),l-s.round); }
 let m=max(a.x,max(a.y,a.z)); let n=select(select(vec3f(0.,0.,1.),vec3f(0.,1.,0.),a.y==m),vec3f(1.,0.,0.),a.x==m); return vec4f(turned(s.turn,sg*n),m-s.round); }
`;function _o(i,e=new Float32Array(rn),t=0){return e.set([...i.at??[0,0,0],0,...i.turn??[0,0,0,1],...i.half??[0,0,0],i.round??0,...i.speed??[0,0,0],i.rub??.8,...i.spin??[0,0,0],1],t),new Uint32Array(e.buffer,e.byteOffset+4*t+12,1)[0]=_p[i.kind],e}function kl(i,e=64){let t=i.createBuffer({label:"Surroundings",size:4*rn*e,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});return{buffer:t,most:e,set(n){if(n.length>e)throw Error("Too many shapes: "+n.length);let s=new Float32Array(rn*e);n.forEach((r,o)=>_o(r,s,rn*o)),i.queue.writeBuffer(t,0,s)},destroy:()=>t.destroy()}}var wo="fn qmat(q:vec4f)->mat3x3f{ let w=q.x; let x=q.y; let y=q.z; let z=q.w; return mat3x3f(1.-2.*(y*y+z*z),2.*(x*y+w*z),2.*(x*z-w*y), 2.*(x*y-w*z),1.-2.*(x*x+z*z),2.*(y*z+w*x), 2.*(x*z+w*y),2.*(y*z-w*x),1.-2.*(x*x+y*y)); }",bp={f32:[4,4],u32:[4,4],vec3f:[16,12],vec4f:[16,16],mat3x3f:[16,48],Sv:[16,32],Mass:[16,48]},bo=(i,e)=>Math.ceil(i/e)*e;function Bs(i,e){let t=0,n={},s=e.map(([r,o,c])=>{let[l,a]=bp[o];return t=bo(t,l),n[r]=t/4,t+=c?bo(a,l)*c:a,` ${r}:${c?`array<${o},${c}>`:o},`}).join(`
`);return{wgsl:`struct ${i}{
${s}
}
`,at:n,floats:bo(t,16)/4}}var Mt=23,ks=18,zs=128,zl=11,Os=9,it=Bs("Person",[["x","vec3f"],["know","f32"],["quat","vec4f"],["wish","vec3f"],["nod","f32"],["ext","vec3f"],["strength","f32"],["hang","vec4f"],["model","u32"],["firm","u32"],["ease","u32"],["steps","u32"],["stepper","u32"],["phase","u32"],["leg","u32"],["tidy","u32"],["up","u32"],["easy","u32"],["led","u32"],["taken","u32"],["t","f32"],["time","f32"],["tall","f32"],["calm","f32"],["yaw","f32"],["yaw0","f32"],["start","vec3f"],["goal","vec3f"],["ask","vec3f"],["down","u32"],["downDir","vec3f"],["downT","f32"],["downLow","f32"],["rest","f32"],["load","vec4f"],["twist","vec4f"],["reflex","f32",17],["q","f32",Ze],["qd","f32",Ve],["act","f32",Ie],["force","f32",Ie],["drive","f32",Ie],["shove","u32"]]),on=Bs("Body",[["com","vec3f"],["vcom","vec3f"],["r","mat3x3f",Se],["p","vec3f",Se],["s","Sv",Ve],["vel","Sv",Se],["comp","Mass",Se],["M","f32",Ve*Ve],["bias","f32",Ve],["di","f32",Ve],["arm","f32",Ie],["fl","f32",Ie],["speed","f32",Ie],["u","f32",Ie],["capA","vec4f",Mt],["capB","vec4f",Mt],["partA","vec4f",ks],["partB","vec4f",ks]]),bt=Bs("Thing",[["x","vec3f"],["m","f32"],["q","vec4f"],["v","vec3f"],["count","u32"],["w","vec3f"],["i","vec3f"],["a","vec4f",4],["b","vec4f",4]]),Mo=Bs("Contact",[["pt","vec3f"],["a","u32"],["n","vec3f"],["b","u32"],["t0","vec3f"],["gap","f32"],["t1","vec3f"],["rub","f32"],["lam","vec3f"],["k","f32"],["d","f32"],["key","u32"],["foot","u32"],["e0","u32"],["size","vec3f"],["e1","u32"],["drift","vec3f"]]),fe={};{let i=0;for(let[e,t]of Object.entries({link:3*Se,hinge:Ze,dof:Ve,pair:4*Ze,cap:2*Mt,part:2*ks,own:zs,couple:5,cone:3,edge:Os,way:2*zl}))fe[e]=i,i+=t;fe.size=i}function Mp(i){let e=new Float32Array(4*fe.size),t=(l,a,...u)=>e.set(u,4*(fe[l]+a)),{sin:n,cos:s}=Math;i.links.forEach((l,a)=>{t("link",3*a,...l.at,l.m),t("link",3*a+1,...l.c,l.parent),t("link",3*a+2,...l.i,a?i.first[a]+64*i.count[a]:384)}),i.hinges.forEach((l,a)=>t("hinge",a,l.body,l.axis,l.sign,0)),i.parent.forEach((l,a)=>t("dof",a,l,0,0,0)),i.pairs.forEach((l,a)=>{t("pair",4*a,...l.r0,...l.peak),t("pair",4*a+3,...l.lim,l.damp,l.stop);for(let u=0;u<2;u++){let h=f=>l.r0[u]*(.6*f+.4*n(f-l.best[u]));t("pair",4*a+1+u,n(l.best[u]),s(l.best[u]),.6*l.lo+.4*n(l.lo-l.best[u]),(h(l.hi)-h(l.lo))/.76)}});let r=i.parts.filter(l=>l.body===12||l.body===15),o=[...i.caps,...r.map(l=>({...l,zone:10}))];if(o.length!==Mt||i.own.length>zs)throw Error("This person has another number of shapes");o.forEach((l,a)=>{t("cap",2*a,...l.a,l.r),t("cap",2*a+1,...l.b,l.body+32*l.zone)}),i.parts.forEach((l,a)=>{t("part",2*a,...l.a,l.r),t("part",2*a+1,...l.b,l.body)});for(let l=0;l<zs;l++)t("own",l,...i.own[l]??[-1,0,0],0);i.couple.forEach((l,a)=>t("couple",a,...l,0));let c=i.shoulder;return t("cone",0,...c.mid,c.base),t("cone",1,...c.e1,0),t("cone",2,...c.e2,0),c.edge.forEach((l,a)=>t("edge",a,...l,0,0)),c.ways.forEach((l,a)=>{t("way",2*a,...l.way,0),t("way",2*a+1,l.lo,l.hi,0,0)}),e}var Fs=i=>{let e=String(i);return/[.e]/.test(e)?e:e+"."},wp=i=>i.map(Fs).join(),Sp=({people:i,things:e,shapes:t,most:n})=>Us(6)+`
const PI=3.14159265; const DT=${Fs(1/240)}; const GR=9.81; const NP=${i}u; const NT=${e}u; const NS=${t}u; const NB=${Se}u; const NJ=${Ze}u; const ND=${Ve}u; const NM=${Ie}u; const MOST=${n}u; const MARGIN=.015;
const FLOOR=${gt}; const HIP=${Fs(Xn)}; const MASS=${Fs(mt)}; const SOLE0=${Lt[0]}; const SOLE1=${Lt[1]}; const SOLEH=${jn};
const BACK=SOLE0+.012; const FRONT=SOLE1-.02; const HALF=SOLEH-.008; const MIDX=.045; const GAP=.13; const STANCE=.172;
const SPINE=0u; const ARM=3u; const HAND=10u; const LARM=13u; const RLEG=17u; const LLEG=23u; const NECK=29u; const THING=4096u; const SOLID=8192u;
const QUIET=0u; const SWING=1u; const DOUBLE=2u; const SHIFT=3u;
const g=array<f32,22>(${wp(xo)});
struct Sv{ w:vec3f, v:vec3f } struct Sf{ n:vec3f, f:vec3f } struct Mass{ c:vec3f, m:f32, i:vec3f, k:f32, j:vec3f } // i: xx xy xz, j: yy yz zz
${it.wgsl}${on.wgsl}${bt.wgsl}${Mo.wgsl}
struct Room{ n:u32, was:u32, flip:u32, lost:u32, list:array<Contact,${2*n}> }
@group(0) @binding(0) var<storage,read> T:array<vec4f>;
@group(0) @binding(1) var<storage,read_write> P:array<Person>;
@group(0) @binding(2) var<storage,read_write> K:array<Body>;
@group(0) @binding(3) var<storage,read_write> C:array<Room>;
@group(0) @binding(4) var<storage,read_write> R:array<vec4f>; // rows: 3 for each contact, 2 sides, 10 vec4f
@group(0) @binding(5) var<storage,read_write> V:array<vec4f>; // speeds in the scaled coordinates: 10 vec4f for each person, then for each thing
@group(0) @binding(7) var<storage,read_write> O:array<Thing>;
var<private> me:u32; var<private> base:u32; var<private> t:array<f32,31>;
fn tb(at:u32,i:u32)->vec4f{ return T[base+at+i]; }
fn who(p:u32){ me=p; base=P[p].model*${fe.size}u; }
fn parentOf(d:u32)->i32{ return i32(tb(${fe.dof}u,d).x); }
// The angle of (x, y): atan2 of a zero is wrong in some drivers, and its error (0.001) is large for the slope of a limit.
fn angle(y:f32,x:f32)->f32{ let u=abs(x); let v=abs(y); let m=max(u,v); if(m<1e-20){ return 0.; } let q=min(u,v)/m; let z=q*q; var r=q*(0.999999984+z*(-0.333330668+z*(0.199924836+z*(-0.142025705+z*(0.106367541+z*(-0.0749544544+z*(0.0425876075+z*(-0.0160050305+z*0.0028340643)))))))); if(v>u){ r=.5*PI-r; } if(x<0.){ r=PI-r; } return select(r,-r,y<0.); }
// Sine and cosine: WebGPU permits an error of 0.0005 in its own, which moves a hand by 0.2 mm.
fn turnOf(a:f32)->vec2f{ let k=round(a*.63661977); let x=(a-k*1.5707964)+k*4.371139e-8; let z=x*x; let s=x+x*z*(-1.6666655e-1+z*(8.3321609e-3-z*1.9515296e-4)); let c=1.-.5*z+z*z*(4.1666646e-2+z*(-1.3887316e-3+z*2.4433157e-5)); let n=i32(k)&3; let o=select(vec2f(s,c),vec2f(c,-s),(n&1)==1); return select(o,-o,n>1); }
fn sat(x:f32)->f32{ return clamp(x,0.,1.); }
fn unit3(a:vec3f)->vec3f{ let l=length(a); return select(vec3f(0.,1.,0.),a/max(l,1e-12),l>1e-9); }
${wo}
fn qturn(q:vec4f,d:vec3f)->vec4f{ let l=length(d); let s=select(.5,sin(l*.5)/max(l,1e-9),l>1e-6); let w=select(1.,cos(l*.5),l>1e-6); let v=d*s; let u=q.yzw; return normalize(vec4f(w*q.x-dot(v,u),w*u+q.x*v+cross(v,u))); }
fn turnBy(r:mat3x3f,k:u32,q:f32)->mat3x3f{ let sc=turnOf(q); let s=sc.x; let c=sc.y; let i=(k+1u)%3u; let j=(k+2u)%3u; var o=r; o[i]=c*r[i]+s*r[j]; o[j]=c*r[j]-s*r[i]; return o; }
fn onMass(o:Mass,s:Sv)->Sf{ return Sf(vec3f(dot(o.i,s.w),dot(vec3f(o.i.y,o.j.x,o.j.y),s.w),dot(vec3f(o.i.z,o.j.y,o.j.z),s.w))+cross(o.c,s.v),s.v*o.m+cross(s.w,o.c)); }
fn power(s:Sv,w:Sf)->f32{ return dot(s.w,w.n)+dot(s.v,w.f); }
fn place(b:u32,p:vec3f)->vec3f{ return K[me].p[b]+K[me].r[b]*p; }
fn midFeet()->vec3f{ return .5*(place(12u,vec3f(.045,-FLOOR,0.))+place(15u,vec3f(.045,-FLOOR,0.))); }
fn yawOf(b:u32)->f32{ let x=K[me].r[b][0]; return angle(-x.z,x.x); }
fn footOf(n:u32)->u32{ return 12u+3u*n; } fn legOf(n:u32)->u32{ return 17u+6u*n; } fn sideOf(n:u32)->f32{ return 1.-2.*f32(n); }

// ---------- places, speeds, mass matrix, muscles' arms
var<private> acc:array<Sv,17>; var<private> frc:array<Sf,17>;
fn carry(a:Sv,s:Sv)->Sv{ return Sv(cross(a.w,s.w),cross(a.w,s.v)+cross(a.v,s.w)); }
fn kinematics(){
 let o=P[me].x; var mom=vec3f(0.);
 for(var b=0u;b<NB;b++){ let l0=tb(${fe.link}u,3u*b); let l1=tb(${fe.link}u,3u*b+1u); let l2=tb(${fe.link}u,3u*b+2u); var r:mat3x3f; var v:Sv; var a:Sv; var p=vec3f(0.);
  if(b==0u){ r=qmat(P[me].quat); let lin=vec3f(P[me].qd[0],P[me].qd[1],P[me].qd[2]); let w=vec3f(P[me].qd[3],P[me].qd[4],P[me].qd[5]);
   for(var n=0u;n<3u;n++){ var e=vec3f(0.); e[n]=1.; K[me].s[n]=Sv(vec3f(0.),e); K[me].s[3u+n]=Sv(e,vec3f(0.)); }
   v=Sv(w,lin); a=Sv(vec3f(0.),vec3f(0.,GR,0.)+cross(lin,w)); }
  else { let u=u32(l1.w); p=K[me].p[u]-o+K[me].r[u]*l0.xyz; r=K[me].r[u]; v=K[me].vel[u]; a=acc[u]; let fc=u32(l2.w); let first=fc%64u; let count=fc/64u;
   for(var d=first;d<first+count;d++){ let h=tb(${fe.hinge}u,d-6u); let ax=u32(h.y); let w=r[ax]*h.z; let s=Sv(w,cross(p,w)); let qd=P[me].qd[d]; let c=carry(v,s); a=Sv(a.w+c.w*qd,a.v+c.v*qd); v=Sv(v.w+s.w*qd,v.v+s.v*qd); K[me].s[d]=s; r=turnBy(r,ax,P[me].q[d-6u]*h.z); } }
  K[me].r[b]=r; K[me].p[b]=o+p; K[me].vel[b]=v; acc[b]=a;
  let c=p+r*l1.xyz; let m=l0.w; let rx=vec3f(r[0].x,r[1].x,r[2].x); let ry=vec3f(r[0].y,r[1].y,r[2].y); let rz=vec3f(r[0].z,r[1].z,r[2].z); let i=l2.xyz; let cc=dot(c,c);
  let own=Mass(c*m,m,vec3f(dot(rx*rx,i)+m*(cc-c.x*c.x),dot(rx*ry,i)-m*c.x*c.y,dot(rx*rz,i)-m*c.x*c.z),0.,vec3f(dot(ry*ry,i)+m*(cc-c.y*c.y),dot(ry*rz,i)-m*c.y*c.z,dot(rz*rz,i)+m*(cc-c.z*c.z)));
  K[me].comp[b]=own; let h=onMass(own,v); let q=onMass(own,a); frc[b]=Sf(q.n+cross(v.w,h.n)+cross(v.v,h.f),q.f+cross(v.w,h.f)); mom+=h.f; }
 for(var bb=NB;bb>0u;bb--){ let b=bb-1u; let fc=u32(tb(${fe.link}u,3u*b+2u).w); let first=fc%64u; let count=fc/64u; let comp=K[me].comp[b];
  for(var d=first;d<first+count;d++){ let s=K[me].s[d]; K[me].bias[d]=power(s,frc[b]); let q=onMass(comp,s); K[me].M[d*ND+d]=power(s,q); for(var a=parentOf(d);a>=0;a=parentOf(u32(a))){ K[me].M[d*ND+u32(a)]=power(K[me].s[a],q); } }
  if(b>0u){ let u=u32(tb(${fe.link}u,3u*b+1u).w); let c=K[me].comp[u]; K[me].comp[u]=Mass(c.c+comp.c,c.m+comp.m,c.i+comp.i,0.,c.j+comp.j); frc[u]=Sf(frc[u].n+frc[b].n,frc[u].f+frc[b].f); } }
 let c=K[me].comp[0]; K[me].com=o+c.c/c.m; K[me].vcom=mom/c.m;
}
fn lengths(){ for(var j=0u;j<NJ;j++){ let q=P[me].q[j]; let sc=turnOf(q); let sn=sc.x; let cs=sc.y; let r0=tb(${fe.pair}u,4u*j);
 for(var k=0u;k<2u;k++){ let m=2u*j+k; let e=tb(${fe.pair}u,4u*j+1u+k); let r=r0[k]*(.6+.4*(cs*e.y+sn*e.x)); let path=r0[k]*(.6*q+.4*(sn*e.y-cs*e.x)-e.z)/e.w; let l=select(1.38-path,.62+path,k==1u); let z=(l-1.)/.62;
  K[me].arm[m]=r; K[me].fl[m]=max(1.-z*z,.05); K[me].speed[m]=P[me].qd[j+6u]*r/e.w*select(-1.,1.,k==1u); } } }
fn shapesOf(){ for(var i=0u;i<${Mt}u;i++){ let a=tb(${fe.cap}u,2u*i); let b=tb(${fe.cap}u,2u*i+1u); let l=u32(b.w)%32u; K[me].capA[i]=vec4f(place(l,a.xyz),a.w); K[me].capB[i]=vec4f(place(l,b.xyz),b.w); }
 for(var i=0u;i<${ks}u;i++){ let a=tb(${fe.part}u,2u*i); let b=tb(${fe.part}u,2u*i+1u); let l=u32(b.w); K[me].partA[i]=vec4f(place(l,a.xyz),a.w); K[me].partB[i]=vec4f(place(l,b.xyz),b.w); } }

// ---------- the reach of a shoulder
fn armWay(q:f32,a:f32)->vec3f{ return vec3f(cos(a)*sin(q),-cos(a)*cos(q),sin(a)); }
fn wrap(x:f32)->f32{ return x-2.*PI*round(x/(2.*PI)); }
fn round2(x:f32)->f32{ return x-2.*PI*floor(x/(2.*PI)); }
fn past(q:vec3f)->vec3f{ let c0=tb(${fe.cone}u,0u); let c1=tb(${fe.cone}u,1u).xyz; let c2=tb(${fe.cone}u,2u).xyz; let mid=c0.xyz; let d=armWay(q.x,q.y); let z=angle(dot(d,c2),dot(d,c1)); let r=angle(length(cross(d,mid)),dot(d,mid));
 var i=0u; for(var k=0u;k<${Os}u;k++){ if(tb(${fe.edge}u,k).x>z){ i=k; break; } } let p=tb(${fe.edge}u,(i+${Os-1}u)%${Os}u); let n=tb(${fe.edge}u,i); let limit=p.y+sat(round2(z-p.x)/round2(n.x-p.x))*(n.y-p.y);
 var s=1e-12; var lo=0.; var hi=0.; for(var k=0u;k<${zl}u;k++){ let w=exp((dot(d,tb(${fe.way}u,2u*k).xyz)-1.)/.1); let e=tb(${fe.way}u,2u*k+1u); s+=w; lo+=w*e.x; hi+=w*e.y; } lo/=s; hi/=s;
 let m=turnBy(turnBy(turnBy(mat3x3f(1.,0.,0.,0.,1.,0.,0.,0.,1.),2u,q.x),0u,-q.y),1u,q.z); let v=cross(mid,d); let e=c1+cross(v,c1)+cross(v,cross(v,c1))/max(1.+dot(mid,d),1e-6); let x=m[0]; let tw=angle(-dot(cross(e,x),d),dot(e,x));
 let u=wrap(tw-c0.w-.5*(lo+hi)); let h=.5*(hi-lo); return vec3f(r-limit,-h-u,u-h); }

// ---------- reflexes
fn neckAim()->vec2f{ let r=K[me].r[1]; return vec2f(clamp(P[me].nod-angle(r[1].x,r[1].y),-.7,.9),clamp(-angle(-r[0].z,r[0].x),-1.,1.)); }
fn freeArm()->f32{ let c=K[me].r[1]; return clamp(.6*angle(c[1].x,c[1].y),0.,.9); }
fn ankle(n:u32)->vec3f{ return K[me].p[footOf(n)]; }
fn omega()->f32{ return sqrt(GR/max(K[me].com.y-min(ankle(0u).y,ankle(1u).y)+FLOOR,.5)); }
fn capture()->vec2f{ return K[me].com.xz+K[me].vcom.xz/omega(); }
/** Nearest point to c that the feet (bit 0 right, bit 1 left) can press on, and the share of the right foot. */
fn press(c:vec2f,feet:u32,ix:f32,iz0:f32)->vec3f{ let iz=min(iz0,HALF); let r=ankle(0u).xz+vec2f(MIDX,0.); let l=ankle(1u).xz+vec2f(MIDX,0.); let d=r-l; let w=select(select(0.,1.,(feet&1u)!=0u),sat(dot(c-l,d)/max(dot(d,d),1e-4)),feet==3u);
 let b=l+w*d; let e=c-b; return vec3f(b+vec2f(clamp(e.x,BACK-MIDX+ix,FRONT-MIDX-ix),clamp(e.y,-HALF+iz,HALF-iz)),w); }
fn outside(feet:u32,ix:f32,iz:f32)->f32{ let xi=capture(); return length(xi-press(xi,feet,ix,iz).xy); }
fn away(v:f32,lo:f32,hi:f32)->f32{ return select(select(0.,v-hi,v>hi),v-lo,v<lo); }
fn share(n:u32)->f32{ return P[me].load[n]/(1.+P[me].load.z); }
/** Where foot n must land, and how bad that place is. */
fn landing(n:u32,left:f32,tidy:bool)->vec4f{ let o=1u-n; let xi=capture(); let a=ankle(o); let ft=ankle(n); let a2=a.xz; let cop=press(xi+.5*(xi-a2-vec2f(MIDX,0.)),1u<<o,0.,0.).xy; let d=(xi-cop)*exp(omega()*left); let l=max(length(d),1e-6); let sd=sideOf(n);
 let reach=(cop.y+d.y-a.z)*sd; if(tidy&&reach>=-.05&&reach<STANCE+.03&&abs(cop.x+d.x-a.x-MIDX)<.1){ return vec4f(a.x,FLOOR,a.z+sd*STANCE,0.); }
 let ideal=vec2f(cop.x+d.x*(1.+g[3]/l)-MIDX,cop.y+d.y*(1.+g[21]/l)); var x=vec2f(ideal.x,select(max(ideal.y,a.z+GAP),min(ideal.y,a.z-GAP),n==1u)); let r=x-a2; let far=length(r); if(far>g[13]){ x=a2+r*g[13]/far; }
 let miss=length(vec2f(away(ideal.x-x.x,BACK-MIDX,FRONT-MIDX),away(ideal.y-x.y,-HALF,HALF))); return vec4f(x.x,FLOOR,x.y,miss+.15*length(x-ft.xz)+.4*max(share(n)-.75,0.)); }
fn lift(n:u32,tidy:bool,time:f32){ P[me].phase=SWING; P[me].t=0.; P[me].leg=n; P[me].start=ankle(n); P[me].time=time; P[me].tidy=u32(tidy); P[me].led=0u; P[me].taken++; P[me].up=0u; P[me].goal=landing(n,time,tidy).xyz; }
fn save(){ lift(select(1u,0u,landing(0u,g[1],false).w<=landing(1u,g[1],false).w),false,g[1]); }
fn tallOn(feet:u32,leg:f32)->f32{ var high=HIP-.012; for(var n=0u;n<2u;n++){ if((feet&(1u<<n))!=0u){ let h=K[me].p[10u+3u*n]; let q=ankle(n); let d=h.xz-q.xz; high=min(high,q.y+sqrt(max(leg*leg-dot(d,d),.36))); } } return high; }
fn plan(){ if(P[me].stepper==0u){ return; } P[me].t+=DT; let time=P[me].t; let out=outside(3u,0.,0.); let near=outside(3u,g[0],g[18]); let n=P[me].leg; let ph=P[me].phase; let easy=P[me].easy!=0u;
 if(ph==QUIET){ if(near>.002){ save(); } }
 else if(ph==SWING){ let whole=P[me].time; let left=whole-time; if(P[me].led!=0u&&outside(1u<<(1u-n),0.,0.)>.045){ P[me].led=0u; } if(P[me].led==0u&&left>.22*whole){ P[me].goal=landing(n,left,P[me].tidy!=0u).xyz; }
  let load=P[me].load[n]; if(load<10.&&ankle(n).y>FLOOR+.004){ P[me].up=1u; } if((P[me].up!=0u&&time>.6*whole&&load>30.)||time>whole+.3){ P[me].phase=DOUBLE; P[me].t=0.; P[me].calm=0.; } }
 else if(ph==DOUBLE&&P[me].led!=0u){ if(out>.002&&time>g[15]){ save(); } else if(time>.06){ P[me].phase=QUIET; P[me].led=0u; } }
 else if(ph==DOUBLE&&easy&&out<=.002&&time>.1){ P[me].phase=QUIET; P[me].taken=0u; }
 else if(ph==DOUBLE){ P[me].calm=select(0.,P[me].calm+DT,length(K[me].vcom)<.06&&out<.001); if(out>.002&&time>g[15]){ save(); }
  else if(P[me].calm>.35){ let d=ankle(0u)-ankle(1u); if(abs(d.x)<.05&&abs(d.z-STANCE)<.05){ P[me].phase=QUIET; P[me].taken=0u; } else { P[me].phase=SHIFT; P[me].t=0.; let c=K[me].com; let a=ankle(0u); let b=ankle(1u); P[me].leg=select(1u,0u,abs(c.x-a.x-MIDX)+abs(c.z-a.z)>abs(c.x-b.x-MIDX)+abs(c.z-b.z)); } } }
 else { let a=ankle(1u-n); let xi=capture(); let inner=(xi.y-a.z)*sideOf(n); let front=abs(xi.x-a.x-MIDX);
  if(P[me].led!=0u){ if(out>.004){ save(); }
   else if(front<.075&&inner>-.02&&inner<.05){ let yaw=yawOf(footOf(1u-n)); let ask=P[me].ask; P[me].phase=SWING; P[me].time=clamp(.42-time,.2,.36); P[me].t=0.; P[me].start=ankle(n); P[me].tidy=0u; P[me].up=0u; P[me].yaw=yaw+ask.z; P[me].yaw0=yawOf(footOf(n)); let w=.5*ask.z+yaw; let z=sideOf(n)*(.23+ask.y); P[me].goal=vec3f(a.x+cos(w)*ask.x+sin(w)*z,FLOOR,a.z+cos(w)*z-sin(w)*ask.x); }
   else if(time>.5){ P[me].phase=QUIET; P[me].led=0u; } }
  else if(out>.002){ save(); } else if(front<.075&&inner>-.004&&inner<select(.045,.11,time>.7)){ lift(n,true,.32); } else if(time>3.){ P[me].phase=DOUBLE; P[me].t=0.; P[me].calm=0.; } }
 let now=P[me].phase; let feet=select(3u,1u<<(1u-P[me].leg),now==SWING||now==SHIFT); let own=P[me].led!=0u||easy; let high=tallOn(feet,select(g[20],.877,own));
 P[me].tall=min(high,select(min(P[me].tall,P[me].x.y+.03)+select(.8,.12,P[me].tidy!=0u||now==SHIFT)*DT,P[me].tall+2.*DT,own)); }
const EASE=array<f32,6>(4.,4.,3.,5.,3.,2.);
fn stepLegs(){ let ph=P[me].phase; let leg=P[me].leg; let led=P[me].led!=0u; let easy=P[me].easy!=0u; let o=P[me].x; let w=omega(); let xi=capture(); let swing=ph==SWING; let feet=select(3u,1u<<(1u-leg),swing); let f0=ankle(0u); let f1=ankle(1u); let mid=.5*(f0.xz+f1.xz)+vec2f(MIDX,0.);
 var aim=mid+vec2f(0.,select(0.,P[me].wish.x,easy&&ph==QUIET)); if(swing||ph==SHIFT){ let a=ankle(1u-leg); aim=vec2f(a.x+MIDX,a.z+select(sideOf(leg)*select(.016,-.01,led),0.,swing&&P[me].tidy==0u)); } if(ph==SHIFT){ aim=mix(mid,aim,min(P[me].t/select(1.,.15,led),1.)); }
 let pr=press(xi+g[4]*(xi-aim),feet,0.,0.); let cop=pr.xy; let part0=pr.z; let high=P[me].tall-select(0.,.79*(cos(.1)-cos(.5*(.2+max(P[me].wish.y,0.)))),led||easy); let stiff=select(vec2f(g[9],g[10]),vec2f(7000.,900.),easy);
 let com=K[me].com; let fy=clamp(MASS*GR+stiff.x*(high-o.y)-stiff.y*P[me].qd[1],.3*MASS*GR,1.8*MASS*GR); let h=GR/(w*w); let force=vec3f(fy/h*(com.x-cop.x),fy,fy/h*(com.z-cop.y));
 let up=K[me].r[0][1]; let om=K[me].vel[0].w; var mw=vec3f(-g[11]*up.z-g[12]*om.x,-g[11]*yawOf(0u)-g[12]*om.y,g[11]*up.x-g[12]*om.z);
 if(swing){ let n=leg; let whole=P[me].time; let time=P[me].t; let a=min(time/whole,1.); let late=select(0.,.25,led); let span=(1.-late)*whole; let c=max((a-late)/(1.-late),0.); let e=c*c*c*(10.-15.*c+6.*c*c); let de=30.*c*c*(1.-c)*(1.-c)/span; let dde=select(0.,60.*c*(1.-c)*(1.-2.*c)/(span*span),a<1.);
  let way=P[me].goal-P[me].start; let over=max(time-whole,0.); var p=P[me].start+way*e; var v=way*de; var ac=way*dde; let beat=PI/whole; p.y+=g[2]*sin(PI*a)-.02*e-.5*over; v.y+=select(-.4,g[2]*beat*cos(PI*a),a<1.); ac.y-=g[2]*beat*beat*sin(PI*a);
  let b=footOf(n); let q=ankle(n); let sv=K[me].vel[b]; let vf=sv.v+cross(sv.w,q-o); let pull=clamp(g[5]*(p-q)+g[6]*(v-vf)+g[16]*8.*ac,vec3f(-500.),vec3f(500.)); let r=K[me].r[b]; let y=P[me].yaw0+e*(P[me].yaw-P[me].yaw0)-yawOf(b);
  let turning=vec3f(-g[7]*r[1].z-g[8]*sv.w.x,g[7]*select(r[0].z,sin(y),led)-g[8]*sv.w.y,g[7]*r[1].x-g[8]*sv.w.z); let bk=cross(q-o,pull); let wr=Sf(bk,pull); let l=legOf(n);
  for(var j=l;j<l+6u;j++){ t[j]+=power(K[me].s[j+6u],wr)+select(0.,dot(K[me].s[j+6u].w,turning),j-l>3u); }
  t[l+2u]+=select(-g[17]*P[me].q[l+2u],g[17]*y*K[me].s[l+8u].w.y,led)-3.*P[me].qd[l+8u]; if(a<.6){ t[l+3u]+=g[19]*(1.-a/.6)*sat(1.1-P[me].q[l+3u]); } mw+=g[14]*bk; }
 let grip=select(select(0.,1.,P[me].firm!=0u),.8,easy); if(swing&&grip>0.){ let top=grip*P[me].twist[1u-leg]; mw.y=clamp(mw.y,-top,top); }
 for(var n=0u;n<2u;n++){ if((feet&(1u<<n))==0u){ continue; } let l=legOf(n); let part=select(part0,1.-part0,n==1u); let bs=mix(f1.xz,f0.xz,part0)+vec2f(MIDX,0.); let q=ankle(n); let at=vec3f(q.x+MIDX+cop.x-bs.x,q.y-FLOOR,q.z+cop.y-bs.y); let gr=force*part; let wr=Sf(cross(at-o,gr),gr);
  for(var j=0u;j<6u;j++){ t[l+j]-=power(K[me].s[l+j+6u],wr)+EASE[j]*P[me].qd[l+j+6u]; if(j<3u){ t[l+j]-=part*dot(K[me].s[l+j+6u].w,mw); } } if(!led){ t[l+2u]-=g[17]*P[me].q[l+2u]; }
  if(part<.3){ let u=K[me].r[footOf(n)][1]; let e=vec3f(u.z,0.,-u.x); t[l+4u]-=25.*dot(K[me].s[l+10u].w,e); t[l+5u]-=25.*dot(K[me].s[l+11u].w,e); } } }
const TONEK=array<f32,9>(140.,22.,45.,30.,4.,.6,130.,90.,30.); const TONED=array<f32,9>(14.,2.2,4.,2.5,.35,.03,13.,9.,2.5);
fn abduct(d:vec3f)->vec2f{ return vec2f(angle(d.x,-d.y),angle(d.z,length(d.xy))); }
fn tone(j:u32,want:f32,k:u32){ let rest=P[me].rest; let s=mix(1.,select(.16,.02,j>=ARM&&j<RLEG),rest); t[j]=s*TONEK[k]*(want-P[me].q[j])-mix(1.,.5,rest)*TONED[k]*P[me].qd[j+6u]; }
fn protect(){ let r=K[me].r[1]; let dir=P[me].downDir; let rest=P[me].rest; let bk=sat(.5-.9*dot(dir,unit3(vec3f(r[0].x,0.,r[0].z)))); tone(0u,mix(mix(.1,.55,bk),.2,rest),0u); tone(1u,0.,0u); tone(2u,0.,0u); tone(NECK,mix(mix(-.35,.75,bk),.15,rest),1u); tone(NECK+1u,0.,1u);
 for(var n=0u;n<2u;n++){ let a=select(ARM,LARM,n==1u); let side=sideOf(n); var d=unit3(dir+vec3f(0.,-.75,0.)+r[2]*side*.45)*r; d.z*=side; for(var i=0;i<8;i++){ let q=abduct(d); if(past(vec3f(q,0.)).x< -.15){ break; } d=unit3(d*.8+armWay(.87,.52)*.2); } let q=abduct(unit3(mix(d,armWay(.45,.45),rest))); tone(a,q.x,2u); tone(a+1u,q.y,2u); tone(a+2u,.2*rest,2u); tone(a+3u,mix(.4,.45,rest),3u); }
 tone(7u,mix(.5,.2,rest),4u); tone(8u,mix(-.6,-.15,rest),4u); tone(9u,0.,4u); tone(10u,mix(-.1,.45,rest),5u); tone(11u,mix(-.1,.5,rest),5u); tone(12u,mix(-.1,.25,rest),5u);
 for(var n=0u;n<2u;n++){ let l=legOf(n); tone(l,mix(mix(.35,1.,bk),.55,rest),6u); tone(l+1u,.08,7u); tone(l+2u,0.,7u); tone(l+3u,mix(mix(.6,1.3,bk),.75,rest),6u); tone(l+4u,-.3*rest,8u); tone(l+5u,0.,8u); } }
const DAMP=array<f32,10>(6.,6.,2.,3.,.4,.3,.3,.012,.012,.015); const KDL=array<f32,6>(1.6,1.,.4,1.6,1.,.4);
fn balance(){ if(P[me].down!=0u){ protect(); return; }
 let o=P[me].x; for(var d=6u;d<ND;d++){ let c=K[me].comp[u32(tb(${fe.hinge}u,d-6u).x)]; t[d-6u]=-power(K[me].s[d],Sf(cross(c.c,vec3f(0.,-GR,0.)),vec3f(0.,-GR*c.m,0.))); }
 if(P[me].stepper!=0u&&(P[me].easy!=0u||P[me].phase!=QUIET)){ stepLegs(); } else { let com=K[me].com; let vc=K[me].vcom; let m=midFeet(); let f0=place(12u,vec3f(0.,-FLOOR,0.)); let f1=place(15u,vec3f(0.,-FLOOR,0.)); let h=max(com.y-m.y,.4);
  let xi=com.xz+P[me].reflex[0]*vc.xz; let aim=m.xz+vec2f(P[me].reflex[16]-.045,P[me].wish.x); var cop=xi+vec2f(P[me].reflex[1],P[me].reflex[2])*(xi-aim); let lo=max(f0.x,f1.x)+SOLE0+.01; let hi=min(f0.x,f1.x)+SOLE1-.015; cop.x=clamp(cop.x,min(lo,hi),max(lo,hi));
  let w=sat((cop.y-f1.z)/max(f0.z-f1.z,.05)); let line=f1.z+w*(f0.z-f1.z); let over=clamp(cop.y-line,-HALF,HALF); let force=MASS*GR/h*vec3f(com.x-cop.x,h,com.z-line-over);
  let up=K[me].r[0][1]; let om=K[me].vel[0].w; let p4=P[me].reflex[4]; let p6=P[me].reflex[6]; let mw=vec3f(-p4*up.z-p6*om.x,-P[me].reflex[5]*yawOf(0u)-p6*om.y,P[me].reflex[3]*up.x-p6*om.z); let c=P[me].wish.y; let wide=P[me].wish.z;
  let want=array<f32,6>(.1+.5*c,wide,0.,.2+c,.1+.5*c,wide); let kp=array<f32,6>(P[me].reflex[7],P[me].reflex[8],P[me].reflex[8]*.4,P[me].reflex[15],15.,15.);
  for(var n=0u;n<2u;n++){ let l=legOf(n); let part=select(w,1.-w,n==1u); let fp=select(f0,f1,n==1u); let gr=force*part; let wr=Sf(cross(vec3f(cop.x,fp.y,fp.z+over)-o,gr),gr);
   for(var j=0u;j<6u;j++){ t[l+j]+=kp[j]*(want[j]-P[me].q[l+j])-P[me].reflex[9]*KDL[j]*P[me].qd[l+j+6u]-power(K[me].s[l+j+6u],wr); if(j<3u){ t[l+j]-=part*dot(K[me].s[l+j+6u].w,mw); } } } }
 for(var j=0u;j<3u;j++){ t[j]-=P[me].reflex[select(11u,10u,j==0u)]*P[me].q[j]+P[me].reflex[12]*P[me].qd[6u+j]; } let hang=vec4f(freeArm(),.05,0.,.25); let p13=P[me].reflex[13];
 for(var j=0u;j<10u;j++){ t[ARM+j]-=p13*DAMP[j]*P[me].qd[6u+ARM+j]; if(j<4u){ t[LARM+j]-=p13*DAMP[j]*P[me].qd[6u+LARM+j]+8.*(P[me].q[LARM+j]-hang[j]); } }
 let look=neckAim(); for(var j=0u;j<2u;j++){ t[NECK+j]-=P[me].reflex[14]*(P[me].q[NECK+j]-look[j])+1.5*P[me].qd[6u+NECK+j]; } }
fn hold(j:u32,k:f32,q:f32){ t[j]+=k*(q-P[me].q[j])-.06*k*P[me].qd[j+6u]; }
/** A level head, arms that hang and an open relaxed hand. */
fn upright(){ if(P[me].down!=0u||P[me].ease==0u){ return; } let r=K[me].r[1]; t[NECK]+=P[me].reflex[14]*(clamp(.06-angle(r[1].x,r[1].y),-.7,.9)-neckAim().x); let h=P[me].hang; let side=vec4f(freeArm(),.05,0.,.25);
 for(var i=0u;i<4u;i++){ t[ARM+i]+=8.*(h[i]-P[me].q[ARM+i]); t[LARM+i]+=8.*(h[i]-side[i]); } hold(7u,1.5,.1); hold(8u,.9,0.); hold(9u,.9,0.); hold(10u,.15,.42); hold(11u,.15,.55); hold(12u,.15,.2); }
@compute @workgroup_size(1) fn think(@builtin(global_invocation_id) id:vec3u){ who(id.x); P[me].know+=(P[me].strength-P[me].know)*DT/.4;
 if(P[me].down!=0u){ P[me].downT+=DT; if(K[me].com.y<.4){ P[me].downLow+=DT; } let x=sat((P[me].downLow-.5)/1.5); P[me].rest=x*x*(3.-2.*x); }
 plan(); balance(); upright(); for(var m=0u;m<NM;m++){ let want=t[m/2u]*select(1.,-1.,(m&1u)==1u); let peak=tb(${fe.pair}u,4u*(m/2u))[2u+(m&1u)]; K[me].u[m]=sat(min(.02+max(want,0.)/(K[me].arm[m]*K[me].fl[m]*peak*max(P[me].know,.3)),1.)+P[me].drive[m]); } }

// ---------- muscles, tissue, weight; the factor of the mass matrix
fn tissue(x:f32,stop:f32,span:f32)->vec2f{ let w=min(.21,.2*span); if(x<=-w){ return vec2f(0.); } if(x<0.){ let u=(x+w)/w; let m=.008*stop; return vec2f(m*u*u,2.*m*u/w); } return vec2f(.008*stop+stop*x,stop); }
fn rangeOf(j:u32)->vec2f{ var k=1.; for(var i=0u;i<5u;i++){ let c=tb(${fe.couple}u,i); if(u32(c.x)==j){ let b=u32(c.y); let l=tb(${fe.pair}u,4u*b+3u); let q=P[me].q[b]; let x=min(q/select(l.y,l.x,q<0.),1.); k*=1.-c.z*x*x; } } return tb(${fe.pair}u,4u*j+3u).xy*k; }
@compute @workgroup_size(1) fn factor(@builtin(global_invocation_id) id:vec3u){ who(id.x); var b:array<f32,40>; let bs=10u*(me/NP*(NP+NT)+me%NP);
 for(var d=0u;d<6u;d++){ b[d]=-DT*K[me].bias[d]; }
 for(var j=0u;j<NJ;j++){ let d=j+6u; let qd=P[me].qd[d]; let q=P[me].q[j]; let p0=tb(${fe.pair}u,4u*j); let p3=tb(${fe.pair}u,4u*j+3u); var tq=0.; var k=0.;
  for(var i=0u;i<2u;i++){ let m=2u*j+i; let u=K[me].u[m]; var act=P[me].act[m]; act=min(act+(u-act)*DT/(select(.05,.025,u>act)+DT),1.); P[me].act[m]=act; let v=clamp(-K[me].speed[m]/10.,-1.,1.); let e=select(1.-7.56*v,1.+4.*v,v>=0.); let fv=select(1.4-.4*(1.+v)/e,(1.-v)/e,v>=0.); let df=select(3.424,5.,v>=0.)/(e*e);
   let peak=p0[2u+i]; let gf=peak*P[me].strength*K[me].fl[m]*act; let r=K[me].arm[m]; P[me].force[m]=gf*fv/peak; tq+=gf*fv*r*select(1.,-1.,i==1u); k+=gf*r*r*df/(10.*tb(${fe.pair}u,4u*j+1u+i).w); }
  k+=p3.z*.25; tq-=p3.z*.25*qd; let lim=rangeOf(j); let upper=q>.5*(lim.x+lim.y); let e=tissue(select(lim.x-q,q-lim.y,upper),p3.w,lim.y-lim.x); if(e.y>0.){ let c=e.y*(.02+DT); tq-=select(-e.x,e.x,upper)+c*qd; k+=c; }
  b[d]=DT*(tq-K[me].bias[d]); K[me].M[d*ND+d]+=DT*k; }
 for(var n=0u;n<2u;n++){ let a=select(ARM,LARM,n==1u); let q=vec3f(P[me].q[a],P[me].q[a+1u],P[me].q[a+2u]); let w=vec3f(P[me].qd[a+6u],P[me].qd[a+7u],P[me].qd[a+8u]); let x=past(q); if(all(x<=vec3f(-.21))){ continue; } let h=1e-3; let gx=(past(q+vec3f(h,0.,0.))-x)/h; let gy=(past(q+vec3f(0.,h,0.))-x)/h; let gz=(past(q+vec3f(0.,0.,h))-x)/h;
  for(var i=0u;i<3u;i++){ let e=tissue(x[i],select(500.,1000.,i==0u),2.); if(e.y<=0.){ continue; } let gd=clamp(vec3f(gx[i],gy[i],gz[i]),vec3f(-3.),vec3f(3.)); let c=e.y*(.02+DT); let v=e.x+c*dot(gd,w); for(var r=0u;r<3u;r++){ b[a+6u+r]-=DT*v*gd[r]; for(var s=0u;s<=r;s++){ K[me].M[(a+6u+r)*ND+a+6u+s]+=DT*c*gd[r]*gd[s]; } } } }
 let ext=P[me].ext; if(any(ext!=vec3f(0.))){ let wr=Sf(cross(place(1u,vec3f(0.,.25,0.))-P[me].x,ext),ext); for(var d=8;d>=0;d=parentOf(u32(d))){ b[d]+=power(K[me].s[d],wr); } }
 for(var ii=ND;ii>0u;ii--){ let i=ii-1u; let e=1./K[me].M[i*ND+i]; for(var j=parentOf(i);j>=0;j=parentOf(u32(j))){ let own=K[me].M[i*ND+u32(j)]; let a=own*e; for(var m=j;m>=0;m=parentOf(u32(m))){ K[me].M[u32(j)*ND+u32(m)]-=a*K[me].M[i*ND+u32(m)]; } K[me].M[i*ND+u32(j)]=a; } K[me].di[i]=sqrt(e); }
 for(var ii=ND;ii>0u;ii--){ let i=ii-1u; let v=b[i]; for(var j=parentOf(i);j>=0;j=parentOf(u32(j))){ b[j]-=K[me].M[i*ND+u32(j)]*v; } }
 for(var i=0u;i<ND;i++){ var v=P[me].qd[i]; for(var j=parentOf(i);j>=0;j=parentOf(u32(j))){ v+=K[me].M[i*ND+u32(j)]*P[me].qd[j]; } b[i]=v/K[me].di[i]+b[i]*K[me].di[i]; }
 for(var i=0u;i<10u;i++){ V[bs+i]=vec4f(b[4u*i],b[4u*i+1u],b[4u*i+2u],b[4u*i+3u]); } }

// ---------- contacts of a room. A side is 32 person + link (person: its number in the room), THING + n or SOLID + n.
var<private> rm:u32; var<private> now0:u32; var<private> old0:u32;
fn mixKey(a:u32,b:u32)->u32{ var h=(a^(b*0x9E3779B1u))*0x85EBCA77u; h^=h>>15u; h*=0xC2B2AE3Du; return h^(h>>13u); }
fn touch(key:u32,a:u32,b:u32,pt:vec3f,n:vec3f,gap:f32,rub:f32,k:f32,d:f32,foot:u32){ let i=C[rm].n; if(i>=MOST){ C[rm].lost++; return; } let t0=unit3(cross(n,select(vec3f(0.,1.,0.),vec3f(0.,0.,1.),abs(n.y)>.7))); let t1=cross(n,t0); var lam=vec3f(0.);
 if(gap<=.002){ for(var j=0u;j<C[rm].was;j++){ if(C[rm].list[old0+j].key==key){ let o=C[rm].list[old0+j]; let w=o.t0*o.lam.y+o.t1*o.lam.z; lam=vec3f(o.lam.x,dot(w,t0),dot(w,t1))*select(.95,1.,foot<2u&&b>=SOLID&&P[rm*NP+a/32u].firm!=0u); break; } } }
 var c:Contact; c.pt=pt; c.a=a; c.n=n; c.b=b; c.t0=t0; c.gap=gap; c.t1=t1; c.rub=rub; c.lam=lam; c.k=k; c.d=d; c.key=key; c.foot=foot; C[rm].list[now0+i]=c; C[rm].n=i+1u; }
struct Two{ a:vec3f, b:vec3f }
fn nearest(p1:vec3f,q1:vec3f,p2:vec3f,q2:vec3f)->Two{ let d1=q1-p1; let d2=q2-p2; let r=p1-p2; let a=dot(d1,d1); let e=dot(d2,d2); let q=dot(d2,r); let c=dot(d1,r); let b=dot(d1,d2); let den=a*e-b*b; var s=.5; if(den>1e-6*a*e+1e-18){ s=sat((b*q-c*e)/den); } var u=0.; if(e>1e-14){ u=(b*s+q)/e; } if(u<0.||u>1.){ u=sat(u); s=0.; if(a>1e-14){ s=sat((b*u-c)/a); } } return Two(p1+d1*s,p2+d2*u); }
fn caps(key:u32,a:u32,b:u32,pa:vec4f,pb:vec3f,qa:vec4f,qb:vec3f,rub:f32,k:f32,d:f32){ let m=pa.w+qa.w+MARGIN; if(any(min(pa.xyz,pb)>max(qa.xyz,qb)+m)||any(min(qa.xyz,qb)>max(pa.xyz,pb)+m)){ return; }
 let c=nearest(pa.xyz,pb,qa.xyz,qb); let e=c.a-c.b; let l=length(e); if(l>m||l<1e-6){ return; } let n=e/l; let gap=l-pa.w-qa.w; touch(key,a,b,c.b+n*(qa.w+.5*gap),n,gap,rub,k,d,9u); }
fn put(key:u32,a:u32,c:u32,x:vec3f,r:f32,rub:f32,k:f32,d:f32,foot:u32){ let o=outOf(shapes[c],x); if(o.w<r+MARGIN){ touch(key,a,SOLID+c,x-o.xyz*o.w,o.xyz,o.w-r,rub,k,d,foot); } }
fn lies(key:u32,a:u32,c:u32,p:vec4f,q:vec3f,rub:f32,k:f32,d:f32,foot:u32){ let dir=q-p.xyz; let ball=length(dir)<1e-6; let sh=shapes[c]; if(sh.kind==0u||ball){ put(key,a,c,p.xyz,p.w,rub,k,d,foot); if(!ball){ put(key+1u,a,c,q,p.w,rub,k,d,foot); } return; }
 var u=0.; if(dot(outOf(sh,p.xyz).xyz,dir)<0.){ if(dot(outOf(sh,q).xyz,dir)<=0.){ u=1.; } else { var lo=0.; var hi=1.; for(var i=0;i<12;i++){ let m=.5*(lo+hi); if(dot(outOf(sh,p.xyz+dir*m).xyz,dir)>0.){ hi=m; } else { lo=m; } } u=.5*(lo+hi); } }
 put(key,a,c,p.xyz+dir*u,p.w,rub,k,d,foot); if(u>.3){ put(key+1u,a,c,p.xyz,p.w,rub,k,d,foot); } if(1.-u>.3){ put(key+2u,a,c,q,p.w,rub,k,d,foot); } }
fn thingAt(n:u32,p:vec3f)->vec3f{ return O[n].x+qmat(O[n].q)*p; }
fn find(){ C[rm].was=C[rm].n; C[rm].n=0u; C[rm].flip^=1u; now0=C[rm].flip*MOST; old0=MOST-now0; let first=rm*NP;
 for(var i=0u;i<NP;i++){ who(first+i); let s=32u*i;
  for(var k=0u;k<8u;k++){ let b=select(12u,15u,k>3u); let p=place(b,vec3f(select(SOLE0,SOLE1,(k&2u)!=0u),-FLOOR,select(1.,-1.,k>3u)*select(-SOLEH,SOLEH,(k&1u)!=0u))); for(var c=0u;c<NS;c++){ if(shapes[c].on==0.){ continue; } let o=outOf(shapes[c],p); if(o.w<MARGIN&&(shapes[c].kind==0u||o.w>-.05)){ touch(mixKey(s+b,(1u<<24u)|(k<<12u)|c),s+b,SOLID+c,p-o.xyz*o.w,o.xyz,o.w,shapes[c].rub,2e5,2500.,k/4u); } } }
  for(var j=0u;j<${Mt}u;j++){ let a=K[me].capA[j]; let b=K[me].capB[j]; let l=u32(b.w)%32u; for(var c=0u;c<NS;c++){ if(shapes[c].on==0.){ continue; } lies(mixKey(s+l,(2u<<24u)|(j<<12u)|c)&~3u,s+l,c,a,b.xyz,.6,6e4,1500.,select(9u,select(0u,1u,l==15u),j>=${Mt-2}u)); } }
  for(var x=0u;x<4u;x++){ for(var y=4u;y<6u;y++){ let a=K[me].capB[x]; let b=K[me].capB[y]; caps(mixKey(s,(3u<<24u)|(x<<12u)|y),s+u32(a.w)%32u,s+u32(b.w)%32u,K[me].capA[x],a.xyz,K[me].capA[y],b.xyz,.8,1e4,25.); } }
  for(var j=0u;j<${zs}u;j++){ let e=tb(${fe.own}u,j); if(e.x<0.){ break; } let x=u32(e.x); let y=u32(e.y); let a=K[me].partB[x]; let b=K[me].partB[y]; caps(mixKey(s,(4u<<24u)|j),s+u32(a.w),s+u32(b.w),K[me].partA[x]+vec4f(0.,0.,0.,e.z),a.xyz,K[me].partA[y],b.xyz,.4,2e4,300.); } }
 for(var i=0u;i<NP;i++){ for(var j=i+1u;j<NP;j++){ let p=first+i; let q=first+j; if(distance(K[p].com,K[q].com)>2.4){ continue; } for(var x=0u;x<${Mt}u;x++){ let a=K[p].capB[x]; let aa=K[p].capA[x]; for(var y=0u;y<${Mt}u;y++){ let b=K[q].capB[y]; caps(mixKey(32u*i+j,(5u<<24u)|(x<<12u)|y),32u*i+u32(a.w)%32u,32u*j+u32(b.w)%32u,aa,a.xyz,K[q].capA[y],b.xyz,.5,2e4,300.); } } } }
 for(var n=0u;n<NT;n++){ let o=rm*NT+n; for(var e=0u;e<O[o].count;e++){ let r=O[o].a[e].w; let ca=thingAt(o,O[o].a[e].xyz); let cb=thingAt(o,O[o].b[e].xyz);
  for(var i=0u;i<NP;i++){ let p=first+i; for(var x=0u;x<${Mt}u;x++){ let b=K[p].capB[x]; let zl=u32(b.w); caps(mixKey(THING+n,(6u<<24u)|(e<<20u)|(i<<8u)|x),32u*i+zl%32u,THING+n,K[p].capA[x],b.xyz,vec4f(ca,r),cb,select(.5,.8,zl/32u<9u),1e4,25.); } }
  for(var c=0u;c<NS;c++){ if(shapes[c].on!=0.){ lies(mixKey(THING+n,(7u<<24u)|(e<<12u)|c)&~3u,THING+n,c,vec4f(ca,r),cb,.5,3e4,30.,9u); } }
  for(var u=n+1u;u<NT;u++){ let q=rm*NT+u; for(var w=0u;w<O[q].count;w++){ caps(mixKey(THING+n,(8u<<24u)|(e<<16u)|(w<<12u)|u),THING+n,THING+u,vec4f(ca,r),cb,vec4f(thingAt(q,O[q].a[w].xyz),O[q].a[w].w),thingAt(q,O[q].b[w].xyz),.4,2e4,25.); } } } } }
fn slot(b:u32)->u32{ return select(b/32u,NP+b-THING,b>=THING); }
var<private> z:array<f32,40>;
fn addLink(p:u32,l:u32,w:Sf,sg:f32){ who(p); let fc=u32(tb(${fe.link}u,3u*l+2u).w); for(var d=i32(fc%64u+fc/64u)-1;d>=0;d=parentOf(u32(d))){ z[d]+=sg*power(K[p].s[d],w); } }
fn store(at:u32,p:u32)->f32{ var a=0.; for(var ii=ND;ii>0u;ii--){ let i=ii-1u; let v=z[i]; if(v!=0.){ for(var j=parentOf(i);j>=0;j=parentOf(u32(j))){ z[j]-=K[p].M[i*ND+u32(j)]*v; } } } for(var i=0u;i<ND;i++){ z[i]*=K[p].di[i]; } for(var i=0u;i<10u;i++){ let v=vec4f(z[4u*i],z[4u*i+1u],z[4u*i+2u],z[4u*i+3u]); R[at+i]=v; a+=dot(v,v); } return a; }
fn side(at:u32,s:u32,other:u32,pt:vec3f,dir:vec3f,sg:f32)->f32{ if(s>=SOLID){ return 0.; } if(s>=THING){ let o=rm*NT+s-THING; let w=cross(pt-O[o].x,dir)*qmat(O[o].q); let l=sg*dir/sqrt(O[o].m); let r=sg*w/sqrt(O[o].i); R[at]=vec4f(l,r.x); R[at+1u]=vec4f(r.yz,0.,0.); return dot(l,l)+dot(r,r); }
 let p=rm*NP+s/32u; for(var i=0u;i<40u;i++){ z[i]=0.; } let wr=Sf(cross(pt-P[p].x,dir),dir); addLink(p,s%32u,wr,sg); if(other<THING&&other/32u==s/32u){ addLink(p,other%32u,wr,-sg); } return store(at,p); }
fn give(at:u32,e:u32,l:f32){ if(e==99u){ return; } let v=10u*(rm*(NP+NT)+e); let n=select(10u,2u,e>=NP); for(var i=0u;i<n;i++){ V[v+i]+=R[at+i]*l; } }
fn pace(at:u32,e:u32)->f32{ if(e==99u){ return 0.; } let v=10u*(rm*(NP+NT)+e); let n=select(10u,2u,e>=NP); var s=0.; for(var i=0u;i<n;i++){ s+=dot(V[v+i],R[at+i]); } return s; }
@compute @workgroup_size(1) fn solve(@builtin(global_invocation_id) id:vec3u){ rm=id.x; find(); let count=C[rm].n;
 for(var n=0u;n<NT;n++){ let o=rm*NT+n; O[o].v.y-=GR*DT; let l=(O[o].w*qmat(O[o].q))*sqrt(O[o].i); let v=10u*(rm*(NP+NT)+NP+n); V[v]=vec4f(O[o].v*sqrt(O[o].m),l.x); V[v+1u]=vec4f(l.yz,0.,0.); }
 for(var i=0u;i<count;i++){ let c=C[rm].list[now0+i]; let one=c.b<THING&&c.a/32u==c.b/32u; let e0=slot(c.a); let e1=select(slot(c.b),99u,one||c.b>=SOLID); var size=vec3f(0.); var drift=vec3f(0.); let dirs=array<vec3f,3>(c.n,c.t0,c.t1);
  for(var k=0u;k<3u;k++){ let at=60u*(rm*MOST+i)+20u*k; var a=side(at,c.a,c.b,c.pt,dirs[k],1.); if(e1!=99u){ a+=side(at+10u,c.b,c.a,c.pt,dirs[k],-1.); } size[k]=max(a,1e-9); if(c.b>=SOLID){ let sh=shapes[c.b-SOLID]; drift[k]=dot(sh.speed+cross(sh.spin,c.pt-sh.at),dirs[k]); } if(c.lam[k]!=0.){ give(at,e0,c.lam[k]); give(at+10u,e1,c.lam[k]); } }
  C[rm].list[now0+i].size=size; C[rm].list[now0+i].drift=drift; C[rm].list[now0+i].e0=e0; C[rm].list[now0+i].e1=e1; }
 for(var round=0;round<${Dl};round++){ for(var i=0u;i<count;i++){ let c=C[rm].list[now0+i]; let at=60u*(rm*MOST+i); let e=c.d+DT*c.k; let opened=c.gap>0.; let soft=select(1./(DT*e),0.,opened&&c.b>=THING); let bias=select(c.gap*c.k/e,c.gap/DT,opened);
   let v0=pace(at,c.e0)+pace(at+10u,c.e1)-c.drift.x; let l0=max(c.lam.x-(v0+bias+soft*c.lam.x)/(c.size.x+soft),0.); if(l0!=c.lam.x){ give(at,c.e0,l0-c.lam.x); give(at+10u,c.e1,l0-c.lam.x); }
   let cap=c.rub*l0; if(cap==0.&&c.lam.y==0.&&c.lam.z==0.){ C[rm].list[now0+i].lam=vec3f(l0,0.,0.); continue; }
   let a=max(c.size.y,c.size.z); var x=c.lam.yz-(vec2f(pace(at+20u,c.e0)+pace(at+30u,c.e1),pace(at+40u,c.e0)+pace(at+50u,c.e1))-c.drift.yz)/a; let l=length(x); if(l>cap){ x*=cap/l; } let dx=x-c.lam.yz; give(at+20u,c.e0,dx.x); give(at+30u,c.e1,dx.x); give(at+40u,c.e0,dx.y); give(at+50u,c.e1,dx.y); C[rm].list[now0+i].lam=vec3f(l0,x); } }
 for(var n=0u;n<NT;n++){ let o=rm*NT+n; let v=10u*(rm*(NP+NT)+NP+n); let r=qmat(O[o].q); let l=vec3f(V[v].w,V[v+1u].xy)/sqrt(O[o].i); let big=r*(l*O[o].i); O[o].v=V[v].xyz/sqrt(O[o].m); O[o].x+=O[o].v*DT; O[o].q=qturn(O[o].q,(r*l)*DT); let r2=qmat(O[o].q); O[o].w=r2*((big*r2)/O[o].i); }
 // What each foot feels: load and the moment that its friction can hold.
 for(var i=0u;i<NP;i++){ var load=vec4f(0.); var m0=vec2f(0.); var m1=vec2f(0.); for(var pass_=0;pass_<2;pass_++){ var tw=vec4f(0.); for(var j=0u;j<count;j++){ let a=C[rm].list[now0+j].a; if(a/32u!=i||a>=THING||C[rm].list[now0+j].b<SOLID||C[rm].list[now0+j].n.y<=.5){ continue; } let l=C[rm].list[now0+j].lam.x/DT; let ft=C[rm].list[now0+j].foot; let x=C[rm].list[now0+j].pt.xz;
   if(pass_==0){ load.z+=l; if(ft==0u){ load.x+=l; m0+=l*x; } if(ft==1u){ load.y+=l; m1+=l*x; } } else { if(ft==0u){ tw.x+=C[rm].list[now0+j].rub*l*distance(x,m0/max(load.x,1e-9)); } if(ft==1u){ tw.y+=C[rm].list[now0+j].rub*l*distance(x,m1/max(load.y,1e-9)); } } } P[rm*NP+i].twist=tw; } P[rm*NP+i].load=load; } }

// ---------- move
fn fallen()->bool{ let c=K[me].com; let m=midFeet(); return c.y<.58||(P[me].stepper==0u&&(abs(c.x-m.x)>.32||abs(c.z-m.z)>.36))||P[me].x.y<.55||K[me].p[1].y<.5||K[me].p[11].y<.12||K[me].p[14].y<.12; }
@compute @workgroup_size(1) fn go(@builtin(global_invocation_id) id:vec3u){ who(id.x); let bs=10u*(me/NP*(NP+NT)+me%NP);
 for(var i=0u;i<ND;i++){ var v=V[bs+i/4u][i&3u]*K[me].di[i]; for(var j=parentOf(i);j>=0;j=parentOf(u32(j))){ v-=K[me].M[i*ND+u32(j)]*P[me].qd[j]; } P[me].qd[i]=v; }
 for(var j=0u;j<NJ;j++){ P[me].q[j]+=DT*P[me].qd[j+6u]; } P[me].x+=DT*vec3f(P[me].qd[0],P[me].qd[1],P[me].qd[2]); P[me].quat=qturn(P[me].quat,DT*vec3f(P[me].qd[3],P[me].qd[4],P[me].qd[5])); P[me].steps++; if(P[me].shove>1u){ P[me].shove--; } else { P[me].shove=0u; P[me].ext=vec3f(0.); } kinematics(); lengths(); shapesOf();
 if(P[me].down==0u&&fallen()){ let m=midFeet(); let c=K[me].com; let v=K[me].vcom; P[me].stepper=0u; P[me].down=1u; P[me].downT=0.; P[me].downLow=0.; P[me].rest=0.; P[me].downDir=unit3(vec3f((c.x-m.x)/.3+v.x,0.,(c.z-m.z)/.3+v.z)); } }
@compute @workgroup_size(1) fn ready(@builtin(global_invocation_id) id:vec3u){ who(id.x); kinematics(); lengths(); shapesOf(); }
`;async function Bl(i,{people:e,things:t=[],shapes:n=[{kind:"ground"}],rooms:s=1}){let r=e.length,o=t.length,c=48*r+12*o,l=GPUBufferUsage,a=[...new Set(e.map(P=>P.model))],u=r*s,h=Sp({people:r,things:o,shapes:n.length,most:c}),f=i.createShaderModule({label:"Muscle body",code:h}),d=(await f.getCompilationInfo()).messages.find(P=>P.type==="error");if(d)throw Error(`Muscle body: line ${d.lineNum}, ${d.message}
${h.split(`
`)[d.lineNum-1]?.slice(Math.max(0,d.linePos-80),d.linePos+80)}`);let p=(P,N,V=0)=>i.createBuffer({label:"Muscle body \xB7 "+P,size:4*N,usage:l.STORAGE|l.COPY_DST|l.COPY_SRC|V}),y=p("tables",4*fe.size*a.length),_=p("people",it.floats*u),w=p("bodies",on.floats*u),R=p("contacts",(4+2*c*Mo.floats)*s),L=p("rows",240*c*s),A=p("speeds",40*(r+o)*s),M=p("shapes",rn*n.length),b=p("things",bt.floats*Math.max(o,1)*s);a.forEach((P,N)=>i.queue.writeBuffer(y,16*fe.size*N,Mp(P)));let T=P=>{let N=new Float32Array(it.floats),V=new Uint32Array(N.buffer),G=it.at,q=(H,J)=>N.set(J,G[H]),k=P.stepper,X=P.tumble;if(q("x",P.x),q("know",[P.know]),q("quat",P.quat),q("wish",P.wish),q("nod",[P.nod]),q("ext",P.ext),q("strength",[P.strength]),q("hang",P.hang),V[G.model]=a.indexOf(P.model),V[G.firm]=+P.firm,V[G.ease]=1,V[G.steps]=P.steps,q("reflex",P.reflex??yo),q("q",P.q),q("qd",P.qd),q("act",P.act),q("tall",[Xn-.012]),q("time",[.3]),k){V[G.stepper]=1;for(let[H,J]of[["phase",k.phase],["leg",k.leg],["tidy",+k.tidy],["up",+k.up],["easy",+k.free],["led",+k.led],["taken",k.steps]])V[G[H]]=J;for(let H of["t","time","tall","calm","yaw","yaw0"])N[G[H]]=k[H];q("start",k.from),q("goal",k.to),q("ask",k.ask)}return X&&(V[G.down]=1,q("downDir",X.dir),N[G.downT]=X.t,N[G.downLow]=X.down,N[G.rest]=X.rest),N},S=P=>{let N=new Float32Array(bt.floats),V=bt.at,G=(q,k)=>N.set(k,V[q]);return G("x",P.x??P.at),N[V.m]=P.m??P.mass,G("q",P.q??P.turn??[1,0,0,0]),G("v",P.v??P.speed??[0,0,0]),G("w",P.w??P.spin??[0,0,0]),G("i",P.i??P.inertia),new Uint32Array(N.buffer)[V.count]=P.caps.length,P.caps.forEach((q,k)=>{N.set([...q[0],q[2]],V.a+4*k),N.set([...q[1],0],V.b+4*k)}),N},g=i.createBindGroupLayout({entries:["read-only-storage",...Array(5).fill("storage"),"read-only-storage","storage"].map((P,N)=>({binding:N,visibility:GPUShaderStage.COMPUTE,buffer:{type:P}}))}),x=i.createBindGroup({layout:g,entries:[y,_,w,R,L,A,M,b].map((P,N)=>({binding:N,resource:{buffer:P}}))}),m=i.createPipelineLayout({bindGroupLayouts:[g]}),[v,C,E,I,D]=await Promise.all(["ready","think","factor","solve","go"].map(P=>i.createComputePipelineAsync({layout:m,compute:{module:f,entryPoint:P}}))),U=(P,N)=>{let V=P.beginComputePass({label:"Muscle body"});V.setBindGroup(0,x);for(let[G,q]of N)V.setPipeline(G),V.dispatchWorkgroups(q);V.end()},B={people:_,bodies:w,things:b,layout:{personWGSL:it.wgsl,thing:bt.at,thingFloats:bt.floats,person:it.at,body:on.at,personFloats:it.floats,bodyFloats:on.floats},total:u,resetThings(){for(let P=0;P<s;P++)t.forEach((N,V)=>i.queue.writeBuffer(b,4*bt.floats*(P*o+V),S(N)))},set(P,N){i.queue.writeBuffer(_,4*it.floats*P,T(N));let V=i.createCommandEncoder();U(V,[[v,u]]),i.queue.submit([V.finish()])},write(P,N,V,G=!1){i.queue.writeBuffer(_,4*(it.floats*P+it.at[N]),G?new Uint32Array(V):new Float32Array(V))},push(P,N,V=24){B.write(P,"ext",N.map(G=>G/V)),B.write(P,"shove",[V],!0)},shapes(P){let N=new Float32Array(rn*n.length);P.forEach((V,G)=>_o(V,N,rn*G)),i.queue.writeBuffer(M,0,N)},encode(P,N=1){let V=[];for(let G=0;G<N;G++)V.push([C,u],[E,u],[I,s],[D,u]);U(P,V)},async read(P=0){let N=[[_,it.floats,P],[w,8+12*Se+4*Se,P,on.floats],[R,4+2*c*Mo.floats,Math.floor(P/r)],[b,bt.floats*Math.max(o,1),Math.floor(P/r)]],V=i.createBuffer({size:4*N.reduce((j,z)=>j+z[1],0),usage:l.MAP_READ|l.COPY_DST}),G=i.createCommandEncoder(),q=0;for(let[j,z,W,K=z]of N)G.copyBufferToBuffer(j,4*K*W,V,4*q,4*z),q+=z;i.queue.submit([G.finish()]),await V.mapAsync(GPUMapMode.READ);let k=new Float32Array(V.getMappedRange().slice(0)),X=new Uint32Array(k.buffer);V.destroy();let H=it.at,J=it.floats,Q=J+N[1][1],Re=Q+N[2][1],ee=(j,z)=>k.slice(H[j],H[j]+z),se=j=>[0,1,2].flatMap(z=>[0,1,2].map(W=>k[j+4*W+z])),ne=new Float32Array(12*Se);for(let j=0;j<Se;j++)ne.set(k.subarray(J+on.at.p+4*j,J+on.at.p+4*j+3),12*j),ne.set(se(J+on.at.r+12*j),12*j+3);return{x:ee("x",3),q:ee("q",Ze),qd:ee("qd",Ve),act:ee("act",Ie),force:ee("force",Ie),phase:X[H.phase],stepper:X[H.stepper],down:X[H.down],com:k.slice(J,J+3),links:ne,contacts:X[Q],lost:X[Q+3],things:t.map((j,z)=>({x:k.slice(Re+z*bt.floats,Re+z*bt.floats+3)}))}},destroy(){for(let P of[y,_,w,R,L,A,M,b])P.destroy()}};B.shapes(n),B.resetThings();for(let P=0;P<s;P++)e.forEach((N,V)=>i.queue.writeBuffer(_,4*it.floats*(P*r+V),T(N)));let F=i.createCommandEncoder();return U(F,[[v,u]]),i.queue.submit([F.finish()]),B}var So=i=>i.map(([e,t,n])=>[-e,t,n]),Vl=[[.07652,.42438,.24227],[.07652,.27969,.16828],[.07652,.1038,.2229]],Gl=[[.07294,.4414,-.33649],[.07294,.27457,-.25223],[.07294,.15388,-.42614]],Hl=[[.03,.138,-.049],[.03,.09364,-.067],[.03,.01064,-.043]],ql=[[Vl,So(Vl),Gl,So(Gl)],[[[.066,.337,.182],[.068,.21264,.13153],[.059,.07747,.205]],[[-.066,.337,.182],[-.068,.21922,.11574],[-.059,.07633,.173]],[[.068,.34,-.186],[.076,.24094,-.0786],[.062,.13177,-.24608]],[[-.068,.34,-.186],[-.076,.22452,-.0963],[-.062,.13289,-.27392]]],[null,null,Hl,So(Hl)]];var Wl=`
struct Pad{now:vec4f,start:vec4f,goal:vec4f,step:vec4f}
@group(0) @binding(8) var<storage,read_write> feet:array<Pad>;
fn diagonal(j:u32)->u32{return select(0u,1u,j==4u||j==5u);}
fn plant(x:vec2f,angle:f32,c:vec3f)->vec4f{
  let p=x+(yaw(angle)*c).xz;
  return vec4f(p.x,0.,p.y,angle);
}
fn walk(i:u32,a:Actor,x:vec2f,angle:f32)->f32{
  let gull=a.body.x==4.;let dog=a.body.x==2.;let dt=frame.x;
  let k=(u32(a.body.x)-1u)*LINKS;
  let first=select(3u,5u,gull);
  let reach=select(select(.086,.103,dog),.028,gull);
  let travelled=x-a.loc.xz;let turn=angle-a.loc.w;
  let travel=(length(travelled)+abs(turn)*select(select(.235,.36,dog),.054,gull))/dt;
  let duration=clamp(.96*reach/max(.01,travel),.064,.19);
  var strain=vec2f(0);var busy=false;var up=0.;
  for(var j=first;j<=6u;j++){
    let n=i*4u+j-3u;var pad=feet[n];let rest=origins[k+j+10u].xyz;
    if(pad.step.w==0.){
      pad.now=plant(a.loc.xz,a.loc.w,rest);pad.step.w=1.;
    }
    if(pad.step.x>0.){
      pad.step.x=max(0.,pad.step.x-dt);
      let s=1.-pad.step.x/pad.step.y;
      pad.now=mix(pad.start,pad.goal,s*s*(3.-2.*s));
      pad.now.y=4.*s*(1.-s)*pad.step.z;
      if(pad.step.x==0.){pad.now=pad.goal;}
      busy=busy||pad.step.x>0.;
      up=max(up,4.*s*(1.-s));
    }
    feet[n]=pad;
    let strainAt=length(plant(x,angle,rest).xz-pad.now.xz);
    let groupId=diagonal(j);
    strain[groupId]=max(strain[groupId],strainAt);
  }
  if(!busy && max(strain.x,strain.y)>reach*select(.35,.72,travel>.05)){
    let next=select(0u,1u,strain.y>strain.x);
    for(var j=first;j<=6u;j++){
      if(diagonal(j)!=next){continue;}
      let n=i*4u+j-3u;let c=origins[k+j+10u].xyz;
      let ahead=min(duration*1.38,1.35*reach/max(travel,.01))/dt;
      let end=plant(x+travelled*ahead,angle+turn*ahead,c);
      let stride=length(end.xz-feet[n].now.xz);
      feet[n].start=feet[n].now;feet[n].goal=end;
      feet[n].step=vec4f(duration,duration,min(reach*.57,stride*.25),1.);
    }
  }
  // Compression at load acceptance. Keep the line from shoulder to wrist
  // inside the two-link reach during ordinary weight transfer.
  return -reach*(.068+.087*(1.-up))*smoothstep(.0,.23,travel);
}
// Shortest rotation plus axial strain only when the chain reaches its
// extension limit. Both ends coincide exactly, even after a hard shove.
fn mapSegment(u:vec3f,v:vec3f)->mat3x3f{
  let a=normalize(u);let b=normalize(v);let axis=cross(a,b);
  let k=mat3x3f(vec3f(0,axis.z,-axis.y),vec3f(-axis.z,0,axis.x),vec3f(axis.y,-axis.x,0));
  let delta=b*(length(v)/length(u)-1.);
  return yaw(0.)+k+(k*k)*(1./max(.0001,1.+dot(a,b)))+mat3x3f(delta*a.x,delta*a.y,delta*a.z);
}
fn limb(i:u32,j:u32,a:Actor,root:mat3x3f){
  let base=select(select(j,j-6u,j>=9u),j-10u,j>=13u);
  let k=(u32(a.body.x)-1u)*LINKS+base;
  let A=origins[k].xyz;let B=origins[k+6u].xyz;let C=origins[k+10u].xyz;
  if(C.y==0.){return;}
  let pad=feet[i*4u+base-3u].now;
  if(j>=13u){
    let r=yaw(pad.w);
    put(i,j,r,pad.xyz-r*vec3f(C.x,0.,C.z));return;
  }
  let ankle=transpose(root)*(pad.xyz+vec3f(0,C.y,0)-a.loc.xyz);
  let l1=length(B-A);let l2=length(C-B);
  let dist=length(ankle-A);let dir=(ankle-A)/max(.0001,dist);
  let along=select(clamp((l1*l1-l2*l2+dist*dist)/max(.0001,2.*dist),-l1,l1),dist*l1/(l1+l2),dist>l1+l2);
  let bend=vec3f(0,0,select(-1.,1.,base>=5u && a.body.x!=4.));
  let joint=A+dir*along+normalize(bend-dir*dot(bend,dir))*sqrt(max(0.,l1*l1-along*along));
  if(j<=6u){
    let r=root*mapSegment(B-A,joint-A);
    put(i,j,r,a.loc.xyz+root*A-r*A);
  }else{
    let r=root*mapSegment(C-B,ankle-joint);
    put(i,j,r,a.loc.xyz+root*joint-r*B);
  }
}
`;
;(() => {
const createRoomsGpu=Bl, quaternionWGSL=wo, createPerson=Ul, kinematics=Ns, GROUP=Mi, LINKS=Se, createSurroundings=kl, surroundingsWGSL=Us, castWGSL=Ms, words=Ya, chains=ql, tractionWGSL=Wl, actors=Ye, humans=Pi, fruit=Bt, Matrix4=ce, OrthographicCamera=xi, WebGPUCoordinateSystem=cn, vertexFormat=eo, PerspectiveCamera=gi, Raycaster=vi, Vector2=Ue, Vector3=O, orbit=ta, person=oa, anaMesh=$a, surface=bs, hall=Tl, architecture=go, appleSurface=Rl;
// One command bit is a fresh request. The second bit stays high until Stop.
// Humans own motion.zw (mode and elapsed seconds). Animals use it for gait.

const intentWGSL=({body,bodyFloats,thing})=>/* wgsl */ `
const WATCH=0.;
const REACH=1.;
const HOLD=2.;
const OPEN_HAND=3.;
const TRACK=4.;
const APPROACH=5.;
const counter=vec3f(${fruit.x},${fruit.y},${fruit.z});

fn grip(p:vec3f)->bool{
  // First six capsules in person(): two per digit. Check signed clearance
  // to the actual thumb and at least one opposing finger, in solver axes.
  var finger=false;
  var thumb=false;
  let centre=transpose(hall)*p;
  for(var k=0u;k<6u;k++){
    let a=bodies[${body.capA/4}u+k];
    let d=bodies[${body.capB/4}u+k].xyz-a.xyz;
    let q=centre-a.xyz;
    let gap=length(q-d*clamp(dot(q,d)/max(1e-9,dot(d,d)),0.,1.))-a.w-${fruit.r};
    if(gap<=.004){
      if(k>=4u){thumb=true;}else{finger=true;}
    }
  }
  return thumb && finger;
}

fn readyForCounter(p:vec3f)->bool{
  let d=abs(p-counter);
  let mid=.5*(link(0u,12u)+link(0u,15u));
  let speed=length(things[${thing.v/4}u].xyz);
  return d.y<=.012 && max(d.x,d.z)<=.016 && speed<=.08 &&
    length(mid.xz+vec2f(0,.025))<=.025 && people[0].phase==0u && people[0].down==0u;
}

fn stepRequest(i:u32,leg:u32,ask:vec3f)->bool{
  if(people[i].down!=0u || people[i].stepper==0u || people[i].phase!=0u){return false;}
  let support=12u+3u*(1u-leg);
  let column=bodies[i*${bodyFloats/4}u+${body.r/4}u+3u*support].xyz;
  let angle=atan2(-column.z,column.x)+.5*ask.z;
  let lateral=(1.-2.*f32(leg))*(.23+ask.y);
  let landingXZ=link(i,support).xz+forward(angle)*ask.x-vec2f(cos(angle),-sin(angle))*lateral;
  let fromFoot=link(i,12u+3u*leg).xz;
  // Sample the prospective swept shoe. The muscle solver still owns
  // unloading, the actual landing and any intervening recovery step.
  for(var k=1u;k<=3u;k++){
    let point=mix(fromFoot,landingXZ,f32(k)/3.);
    let toe=point+.072*forward(angle);
    for(var j=1u;j<arrayLength(&shapes);j++){
      if(outOf(shapes[j],vec3f(toe.x,.074,toe.y)).w<.10){return false;}
    }
    for(var j=0u;j<N;j++){
      if(j==i){continue;}
      let other=old[j];
      let next=other.loc.xz+other.motion.xy*.10*f32(k);
      if(distance(next,toe)<other.body.y+.115){return false;}
    }
  }
  people[i].easy=1u;
  people[i].leg=leg;
  people[i].ask=ask;
  people[i].led=1u;
  people[i].t=0.;
  people[i].phase=3u;
  return true;
}

// Track once per request, with a possible second placement of the
// trailing foot. A low fruit is outside the existing arm skill.
fn tryApple(previous:vec2f,p:vec3f,dt:f32,fresh:bool)->vec2f{
  var mode=previous.x;
  var age=previous.y+dt;
  let low=p.y<.33;
  let ready=readyForCounter(p);
  if(low && (fresh || mode==REACH || mode==HOLD)){
    mode=TRACK;
    if(fresh){age=0.;}else{age=2.;}
  }else if(fresh){
    if(mode==HOLD || mode==REACH){mode=OPEN_HAND;}
    else{mode=select(WATCH,REACH,ready);}
    age=0.;
  }else if(mode==REACH){
    if(p.y>counter.y+.025 && grip(p)){mode=HOLD;}
    else if(age>2.85 || (age<1.20 && !ready)){mode=WATCH;}
  }else if(mode==HOLD && !grip(p)){mode=WATCH;}
  if(mode==OPEN_HAND && age>=.60){mode=WATCH;}
  let mid=.5*(link(0u,12u)+link(0u,15u));
  let delta=p.xz-mid.xz;
  if(mode==TRACK && low && age>=.32 && age<.86 && delta.y>.18 && length(delta)<.83){
    let leg=select(0u,1u,delta.x>0.);
    let ask=vec3f(clamp(delta.y-.19,.045,.15),min(abs(delta.x)*.20,.05),clamp(.38*delta.x,-.10,.10));
    if(stepRequest(0u,leg,ask)){mode=APPROACH;age=0.;}
  }else if(mode==APPROACH && age>=.75){
    let leg=select(1u,0u,link(0u,12u).z<link(0u,15u).z);
    if(age>1.50 || stepRequest(0u,leg,vec3f(0.,-.055,0.))){mode=TRACK;age=2.;}
  }
  var time=0.;
  if(mode==REACH || mode==HOLD){time=age;}
  if(mode==OPEN_HAND){time=-1.;}
  reach(time);
  let down=mode==TRACK || mode==APPROACH;
  let watch=smoothstep(0.,.55,time);
  // A positive neck twist moves solver +X towards -Z, which is Hall +X.
  let turn=clamp(.37*delta.x,-.13,.13);
  people[0].drive[58]=.085*frame.z+select(.068*watch,.14,down);
  people[0].drive[60]=select(0.,max(0.,turn),down);
  people[0].drive[61]=select(.034*watch,max(0.,-turn),down);
  return vec2f(mode,age);
}

fn aisle(i:u32,elapsed:f32)->f32{
  let r=link(i,12u).z;
  let l=link(i,15u).z;
  let remaining=1.32-max(r,l);
  if(elapsed>=.59 && remaining>.025 && stepRequest(i,select(0u,1u,r>l),vec3f(min(.115,remaining),-.01,0.))){
    return 0.;
  }
  return elapsed;
}
`

// All per-tick state, proprioception and pose generation stay on the device.

const compute=({body,personWGSL,thing,bodyFloats})=>castWGSL+quaternionWGSL+surroundingsWGSL(5)+/* wgsl */`
${tractionWGSL}
${personWGSL}
const N=${actors.length}u;
const H=${humans}u;
@group(0) @binding(0) var<storage,read_write> agents:array<Actor>;
@group(0) @binding(1) var<storage,read_write> pose:array<mat4x4f>;
@group(0) @binding(2) var<storage,read> bodies:array<vec4f>;
@group(0) @binding(3) var<storage,read_write> people:array<Person>;
@group(0) @binding(4) var<storage,read> origins:array<vec4f>;
@group(0) @binding(6) var<uniform> frame:vec4f;
@group(0) @binding(7) var<storage,read> things:array<vec4f>;
const hall=mat3x3f(vec3f(0,0,1),vec3f(0,1,0),vec3f(-1,0,0));
fn link(i:u32,j:u32)->vec3f{return hall*bodies[i*${bodyFloats/4}u+${body.p/4}u+j].xyz;}
fn vector(d:vec2f)->vec2f{return d/max(.00001,length(d));}
fn yaw(a:f32)->mat3x3f{let c=cos(a);let s=sin(a);return mat3x3f(vec3f(c,0,-s),vec3f(0,1,0),vec3f(s,0,c));}
fn pitch(a:f32)->mat3x3f{let c=cos(a);let s=sin(a);return mat3x3f(vec3f(1,0,0),vec3f(0,c,s),vec3f(0,-s,c));}
fn roll(a:f32)->mat3x3f{let c=cos(a);let s=sin(a);return mat3x3f(vec3f(c,s,0),vec3f(-s,c,0),vec3f(0,0,1));}
fn put(i:u32,j:u32,r:mat3x3f,p:vec3f){
  pose[i*LINKS+j]=mat4x4f(vec4f(r[0],0),vec4f(r[1],0),vec4f(r[2],0),vec4f(p,1));
}
fn apple()->vec3f{return hall*things[${thing.x/4}u].xyz;}
// Three muscle commands, no hand or fruit pose tracks. Reach palm open, close,
// flex the elbow under load. The opposing muscles have consecutive slots.
fn recruit(pair:u32,amount:f32){
  people[0].drive[pair]=max(amount,0.);
  people[0].drive[pair+1u]=max(-amount,0.);
}
fn reach(time:f32){
  const keys=array(
    vec4f(.30,0,0,0),vec4f(.50,-.06,.39,-.82),vec4f(.90,-.06,.39,-.82),
    vec4f(1.10,.15,.085,-.82),vec4f(1.38,.15,.025,-.82),vec4f(1.49,.06,.06,-.04),
    vec4f(1.60,.06,.09,.03),vec4f(1.75,.04,.28,.03),vec4f(2.35,-.19,.39,.03),
    vec4f(2.70,-.09,.34,.03),vec4f(3.05,-.035,.32,.03));
  var d=vec3f(0);
  for(var k=1u;k<11u;k++){
    let a=keys[k-1u];let b=keys[k];
    d+=clamp((time-a.x)/(b.x-a.x),0.,1.)*(b.yzw-a.yzw);
  }
  if(time<0.){d=vec3f(-.035,.32,-.75);}
  recruit(6u,d.x);recruit(12u,d.y);
  recruit(20u,d.z);recruit(22u,d.z);recruit(24u,.89*d.z);
}
// One workgroup snapshots the small company before anyone reacts.
var<workgroup> old:array<Actor,N>;
${intentWGSL({body,bodyFloats,thing})}
@compute @workgroup_size(16) fn sense(@builtin(local_invocation_index) i:u32) {
  if(i<N){old[i]=agents[i];}
  workgroupBarrier();
  if(i>=N){return;}
  var a=old[i];let dt=frame.x;let call=frame.y;let gust=frame.z;
  let fruitPos=apple();let dropped=fruitPos.y<.33;
  let signal=vec2f(0,2.11);
  let t=a.sense.w+dt;let seed=a.body.w;let r=a.body.y;
  var x=a.loc.xz;var v=a.motion.xy;
  let f=forward(a.loc.w);
  var away=vec2f(0);var near=vec2f(0,1);var best=100.;var fear=0.;
  for(var j=0u;j<N;j++){
    if(j==i){continue;}
    let b=old[j];let d=b.loc.xz-x;let l=length(d);let gap=l-r-b.body.y;
    let closing=dot(v-b.motion.xy,vector(d));
    let ahead=gap-.36*max(0.,closing);
    if(ahead<.48){away-=vector(d)*clamp((.48-ahead)*2.5,0.,3.5);}
    if(l<best && (j>=H || i>=H)){near=d;best=l;}
    if(a.body.x>=3. && b.body.x==2.){fear=max(fear,1.-smoothstep(.05,.9,gap));}
  }
  let side=vec2f(f.y,-f.x);
  if(i==1u && (abs(fruitPos.y-${fruit.y})>.01||distance(link(0u,4u),fruitPos)<.26)){near=fruitPos.xz-x;best=length(near);}
  if(a.body.x==2. && call>0.){near=signal-x;}
  let look=clamp(atan2(dot(side,near),max(.2,dot(f,near))),-.76,.76);
  a.sense.x=mix(a.sense.x,look,1.-exp(-dt*4.));
  let interestInFruit=select(0.,.85,i==1u && abs(fruitPos.y-${fruit.y})>.03);
  a.sense.y=max(max(gust,interestInFruit),max(call,max(fear,a.sense.y-1.1*dt)));
  a.sense.z=select(call,gust,i==0u);
  a.sense.w=t;
  if(i<H){
    // Only muscle recruitment, equilibrium and arm reflex inputs are writable here.
    let attentive=1.-smoothstep(.7,2.6,best);let impulse=clamp(a.sense.x*.225,-.155,.155);
    let alert=a.sense.y;
    if(i==0u){
      let action=tryApple(a.motion.zw,fruitPos,dt,(u32(frame.w)&1u)!=0u);
      a.motion.z=action.x;
      a.motion.w=action.y;
    }else{
      if(i==2u){
        a.motion.w+=dt;
        if((u32(frame.w)&2u)!=0u){a.motion.w=aisle(i,a.motion.w);}
      }
      // The second Ana watches her counter and reaches with the near
      // arm if the fruit moves. Inspect the physical prop, never a UI flag.
      let missing=select(0.,smoothstep(.027,.10,distance(fruitPos,vec3f(${fruit.x},${fruit.y},${fruit.z}))),i==1u);
      let arm=${GROUP.armLeft*2}u;let u=${GROUP.neck*2}u;
      people[i].drive[arm]=.056*missing;
      people[i].drive[arm+2u]=.038*missing;
      people[i].drive[arm+6u]=.113*missing;
      people[i].drive[u]=.045*attentive+.02*alert+.045*missing;
      people[i].drive[u+2u]=max(0.,impulse);people[i].drive[u+3u]=max(0.,-impulse);
      people[i].wish.x=.016*sin(t*1.7+seed)+.008*a.sense.x;
      people[i].wish.y=.13*attentive+.09*alert;
      people[i].hang.x=.04+.23*attentive+.55*alert;
      people[i].hang.y=.12+.35*alert;
      people[i].hang.w=.25+.27*attentive+.23*(1.+sin(seed+t*1.1));
    }
  }else{
    // Sample the same signed solids that constrain Ana. Avoid the nearest actor,
    // investigate a call, or forage. Phase follows distance actually travelled.
    for(var j=1u;j<arrayLength(&shapes);j++){
      let h=outOf(shapes[j],vec3f(x.x+v.x*.32,.30,x.y+v.y*.32));
      if(h.w<r+.52){away+=h.xz*max(0.,(r+.52-h.w)*3.);}
    }
    let dog=a.body.x==2.;let gull=a.body.x==4.;
    let k=t*(.42+seed*.011);
    let interest=sin(k*1.75+seed)+.6*cos(t*.71+seed);
    let energy=smoothstep(-.63,.42,interest);
    let roam=f*.88+side*(sin(k*2.+seed)*.78)+vector(-x)*smoothstep(1.65,3.6,length(x))*2.;
    // A whistle draws only the two dogs. Each has space to stop and turn.
    // The others startle away from the sound and from approaching dogs.
    let fetch=dog && dropped && call==0.;
    let goal=select(signal+vec2f(select(-.60,.60,i==H+1u),0.),fruitPos.xz,fetch);
    let range=max(0.,length(goal-x)-select(.0,.55,fetch));
    let rush=select(call,1.,fetch);
    let startle=select(0.,call*(1.-smoothstep(.5,2.8,length(signal-x))),!dog);
    let arrive=smoothstep(.045,.68,range);
    let stopFacing=select(signal+vec2f(0,2),fruitPos.xz,fetch);
    let seek=select(vector(x-signal),mix(vector(stopFacing-x),vector(goal-x),smoothstep(.07,.24,range)),dog);
    let response=select(startle,rush,dog);
    let wanted=mix(roam,seek,response)+away*(1.2+fear);
    let turn=clamp(atan2(dot(side,wanted),dot(f,wanted)+.00001),-1.,1.);
    let angle=a.loc.w+turn*dt*select(2.6,4.1,gull)*max(.08,max(energy,max(fear,response)));
    let pace=select(max(energy,max(startle,fear))*(1.+.5*startle),mix(energy,arrive*1.49,rush),dog);
    let speed=a.body.z*pace*mix(1.,.12,abs(turn));
    let desired=forward(angle)*speed+away*.19;
    // External wind then traction limited to the available friction impulse.
    v+=vec2f(1.,-.28)*gust*dt*select(select(8.5,8.7,dog),7.1,gull);
    let mu=select(select(.62,.70,dog),.47,gull);
    let dv=desired-v;
    v+=dv*min(1.,mu*9.81*dt/max(.00001,length(dv)));
    x+=v*dt;
    // Resolve penetrations after the steering step, including unplanned edits.
    for(var j=1u;j<arrayLength(&shapes);j++){
      let h=outOf(shapes[j],vec3f(x.x,.3,x.y));
      x+=h.xz*max(r-h.w,0.);
    }
    for(var j=0u;j<N;j++){
      if(i==j){continue;}
      let d=x-old[j].loc.xz;
      x+=vector(d)*max(0.,r+old[j].body.y-length(d))*select(.5,1.,j<H);
    }
    let stride=select(select(.36,.42,dog),.128,gull);
    let bob=walk(i,a,x,angle);
    a.motion=vec4f(v,a.motion.z+length(x-a.loc.xz)*6.283/stride,min(1.,length(v)*2.1));
    a.loc=vec4f(x.x,bob,x.y,angle);
  }
  agents[i]=a;
}
@compute @workgroup_size(32) fn dress(@builtin(global_invocation_id) id:vec3u){
  let i=id.x/LINKS;let j=id.x%LINKS;
  if(i>=N){
    if(i==N && j==0u){put(i,0u,hall*qmat(things[${thing.q/4}u])*transpose(hall),apple());}
    return;
  }
  if(i<H){
    let o=i*${bodyFloats/4}u+${body.r/4}u+j*3u;
    let rotation=hall*mat3x3f(bodies[o].xyz,bodies[o+1u].xyz,bodies[o+2u].xyz);
    put(i,j,rotation,link(i,j)-rotation*origins[j].xyz);
    if(j==0u){agents[i].loc=vec4f(link(i,j),0.);}
    return;
  }
  let a=agents[i];let gull=a.body.x==4.;let dog=a.body.x==2.;
  let root=yaw(a.loc.w);let phase=a.motion.z;let effort=a.motion.w;
  let t=a.sense.w;let alert=a.sense.y;let h=a.sense.x;
  var r=yaw(0.);
  let pivot=origins[(u32(a.body.x)-1u)*LINKS+j].xyz;
  if(j==1u){
    r=yaw(.8*h)*pitch((.5+.5*sin(2.4*t+a.body.w))*.21*(1.-alert)+.11*effort*cos(phase*2.)-.16*alert);
  }else if(j==2u){
    r=yaw(sin(t*select(3.,8.+5.*alert,dog)+a.body.w)*select(.19,.49,dog))*pitch(.05*sin(phase));
  }else if(j==7u||j==8u){
    r=roll(alert*select(-1.,1.,j==7u)*(.66+.5*sin(t*27.)));
  }else if(j>=3u){
    limb(i,j,a,root);return;
  }
  put(i,j,root*r,a.loc.xyz+root*(pivot-r*pivot));
}
`
const pivots=[
  [[0,.53,.30],[0,.487,-.39]],
  [[0,.445,.253],[0,.365,-.215]],
  [[0,.255,.1],[0,.201,-.135],[.042,.214,.047]]
]
function initialCast(){
  return new Float32Array(actors.flatMap(([kind,x,z,yaw,r],i)=>[
    x,0,z,yaw,0,0,i<humans?0:i*.77,0,kind,r,[0,0,.80,.61,.32][kind],i*2.42,0,0,0,0
  ]))
}
async function motion(device,model,solids,floorApple=false){
  if(actors.length>16||actors.some(([kind],i)=>(kind===1)!==(i<humans)))throw Error('Expected a single group with human slots first')
  const people=actors.slice(0,humans).map(([,x,z],i)=>{
    const hang=[[.05,.08,.10,.30],[.27,.15,.16,.84],[.10,.09,-.12,.32]][i]
    const a=createPerson(model,{strength:[1,.94,1.06][i],hang})
    a.x[0]+=z;a.x[2]-=x;kinematics(a);return a
  })
  const shapes=solids.map(({at:[x,y,z],half:[w,h,d]})=>({kind:'box',at:[z,y,-x],half:[d,h,w]}))
  const {x,y,z,r,mass}=fruit
  const apple={at:floorApple?[.354,r,.35]:[z,y,-x],mass,inertia:Array(3).fill(.4*mass*r*r),caps:[[[0,0,0],[0,0,0],r]]}
  const g=await createRoomsGpu(device,{people,shapes,things:[apple]})
  const world=createSurroundings(device,solids.length);world.set(solids)
  const buf=(label,size,usage=GPUBufferUsage.STORAGE)=>device.createBuffer({label,size,usage:usage|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC})
  const cast=buf('Cast',actors.length*words*4),pose=buf('Pose',(actors.length+1)*LINKS*64)
  const feet=buf('Stance anchors',actors.length*4*64)
  const bind=buf('Joint origins',4*LINKS*16),frame=buf('Interval',16,GPUBufferUsage.UNIFORM)
  const origins=new Float32Array(4*LINKS*4)
  model.links.forEach((l,j)=>origins.set(l.rest,j*4))
  pivots.forEach(([head,tail,wing],i)=>{
    const o=(1+i)*LINKS*4
    origins.set(head,o+4);origins.set(tail,o+8)
    if(wing){origins.set(wing,o+28);origins.set([-wing[0],wing[1],wing[2]],o+32)}
    chains[i].forEach((leg,k)=>leg?.forEach((point,j)=>origins.set(point,o+4*(k+[3,9,13][j]))))
  })
  device.queue.writeBuffer(bind,0,origins)
  device.queue.writeBuffer(cast,0,initialCast())
  const module=device.createShaderModule({label:'Estuary · behaviour and skin binding',code:compute(g.layout)})
  for(const m of (await module.getCompilationInfo()).messages)if(m.type==='error')throw Error('Estuary WGSL '+m.lineNum+' · '+m.message)
  const stage=GPUShaderStage.COMPUTE
  const layout=device.createBindGroupLayout({entries:['storage','storage','read-only-storage','storage','read-only-storage','read-only-storage','uniform','read-only-storage','storage'].map((type,binding)=>({binding,visibility:stage,buffer:{type}}))})
  const group=device.createBindGroup({layout,entries:[cast,pose,g.bodies,g.people,bind,world.buffer,frame,g.things,feet].map((buffer,binding)=>({binding,resource:{buffer}}))})
  const pipes=await Promise.all(['sense','dress'].map(entryPoint=>device.createComputePipelineAsync({layout:device.createPipelineLayout({bindGroupLayouts:[layout]}),compute:{module,entryPoint}})))
  function dispatch(cmd,k,count){
    const pass=cmd.beginComputePass()
    pass.setPipeline(pipes[k]);pass.setBindGroup(0,group);pass.dispatchWorkgroups(count);pass.end()
  }
  return {cast,pose,g,feet,
    step(cmd,ticks,call=0,gust=0,pick=false,walking=false){
      if(ticks){
        device.queue.writeBuffer(frame,0,new Float32Array([ticks/240,call,gust,(pick?1:0)+(walking?2:0)]))
        dispatch(cmd,0,1);g.encode(cmd,ticks)
      }
      dispatch(cmd,1,Math.ceil((actors.length*LINKS+1)/32))
    },
    gust(){for(let i=0;i<humans;i++)g.push(i,[-5,0,-14-i*3])},
    reset(){device.queue.writeBuffer(feet,0,new Uint8Array(feet.size));g.resetThings();people.forEach((a,i)=>g.set(i,a));device.queue.writeBuffer(cast,0,initialCast())}
  }
}


// A surface is shaded once for the room and the cast. Camera and sun depth
// use the same pose buffer, without another tick or a trip through JS.
const light=castWGSL+/* wgsl */ `
struct Frame{vp:mat4x4f,light:mat4x4f,eye:vec4f,sun:vec4f,screen:vec4f}
@group(0) @binding(0) var<uniform> f:Frame;
@group(0) @binding(1) var<storage,read> pose:array<mat4x4f>;
@group(0) @binding(2) var<storage,read> agents:array<Actor>;
@group(0) @binding(3) var atlas:texture_2d<f32>;
@group(0) @binding(4) var samp:sampler;
@group(0) @binding(5) var map:texture_depth_2d;
@group(0) @binding(6) var compare:sampler_comparison;
@group(0) @binding(7) var<storage,read> pads:array<vec4f>;
@group(0) @binding(8) var labels:texture_2d<f32>;
struct Vertex{
  @builtin(instance_index) instance:u32,
  @location(0) p:vec3f,@location(1) n:vec3f,@location(2) c:vec3f,
  @location(3) uv:vec2f,@location(4) mat:f32,@location(5) joint:vec4u,@location(6) w:vec4f
}
struct Frag{
  @builtin(position) clip:vec4f,@location(0) p:vec3f,@location(1) n:vec3f,@location(2) c:vec3f,
  @location(3) uv:vec2f,@location(4) @interpolate(flat) mat:u32,@location(5) @interpolate(flat) actor:u32
}
fn model(v:Vertex)->mat4x4f{
  if(v.instance==0u){return mat4x4f(vec4f(1,0,0,0),vec4f(0,1,0,0),vec4f(0,0,1,0),vec4f(0,0,0,1));}
  let k=(v.instance-1u)*LINKS;
  return pose[k+v.joint.x]*v.w.x+pose[k+v.joint.y]*v.w.y+pose[k+v.joint.z]*v.w.z+pose[k+v.joint.w]*v.w.w;
}
// The same gust bends foliage in both the shadow and colour passes.
// Anchor at the rim of the tub. Only decorative fronds deform.
fn world(v:Vertex,m:mat4x4f)->vec4f{
  var p=m*vec4f(v.p,1);
  if(v.instance==0u && v.mat==8.){
    let wind=agents[0].sense;
    let lever=max(0.,p.y-.75);
    let bend=lever*lever*wind.z*(.26+.064*sin(13.*wind.w-p.z*3.-p.x*1.5));
    p+=vec4f(bend,-.24*bend,-.28*bend,0.);
  }
  return p;
}
@vertex fn shadow(v:Vertex)->@builtin(position) vec4f{return f.light*world(v,model(v));}
@vertex fn surface(v:Vertex)->Frag{
  let m=model(v);let p=world(v,m).xyz;
  return Frag(f.vp*vec4f(p,1),p,(m*vec4f(v.n,0)).xyz,v.c,v.uv,u32(v.mat),v.instance);
}
fn hash(p:vec2f)->f32{
  var q=fract(vec3f(p.xyx)*vec3f(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
}
fn noise(p:vec2f)->f32{
  let i=floor(p);let b=fract(p);let a=b*b*(3.-2.*b);
  return mix(mix(hash(i),hash(i+vec2f(1,0)),a.x),mix(hash(i+vec2f(0,1)),hash(i+1.),a.x),a.y);
}
fn display(c:vec3f)->vec3f{
  let h=max(c,vec3f(.0));
  return pow(clamp((h*(2.51*h+.03))/(h*(2.43*h+.59)+.14),vec3f(.0),vec3f(1.)),vec3f(.45455));
}
fn sunlit(p:vec3f,n:vec3f)->f32{
  let q=f.light*vec4f(p+n*.0065,1);
  let uv=q.xy*vec2f(.5,-.5)+.5;
  let inv=1./f.screen.z;
  var sum=0.;
  for(var i=-1;i<=1;i++){
    for(var j=-1;j<=1;j++){
      sum+=textureSampleCompareLevel(map,compare,uv+vec2f(f32(i),f32(j))*inv,q.z-.00042);
    }
  }
  return select(sum/9.,1.,any(uv<vec2f(.001))||any(uv>vec2f(.999)));
}
fn grout(uv:vec2f,w:f32,aa:f32)->f32{
  let d=abs(fract(uv+.5)-.5);return 1.-smoothstep(w-aa,w+aa,min(d.x,d.y));
}
fn ring(r:f32,size:f32,w:f32,aa:f32)->f32{return 1.-smoothstep(w-aa,w+aa,abs(r-size));}
fn pave(p:vec2f,aa:f32)->vec3f{
  let q=vec2f(p.x+p.y,p.y-p.x)*1.32;
  let h=hash(floor(q));
  var c=mix(vec3f(.19,.27,.26),vec3f(.39,.38,.30),h);
  let d=length(p);let u=abs(p.x);
  let rim=abs(u-3.32);
  let sep=grout(q,.007,aa*1.4);
  if(d<2.92 || rim<.18){c=mix(vec3f(.047,.123,.132),vec3f(.102,.162,.153),h);}
  let a=atan2(p.x,p.y+.000001);
  let ray=abs(fract(a*1.27324+.5)-.5)*2.;
  let star=1.-smoothstep(.7-aa,.7+aa,d*(.39+ray));
  if(d<2.58){c=mix(vec3f(.19,.258,.239),vec3f(.29,.365,.326),h);
    c=mix(c,mix(vec3f(.172,.171,.127),vec3f(.308,.263,.156),step(.5,fract(a*1.27324+.5))),star);}
  c*=1.-sep*.5;
  let gold=vec3f(.61,.379,.112);
  let line=max(max(ring(d,2.91,.021,aa),ring(d,2.58,.019,aa)),max(ring(d,2.82,.007,aa),ring(rim,.16,.011,aa)));
  let fleck=ring(d,2.699,.066,aa)*smoothstep(.92,.99,cos(a*96.));
  c=mix(c,gold,max(line,fleck));
  return c*(.77+.19*noise(p*4.)+.14*noise(p*32.)+.135*noise(p*142.));
}
fn base(v:Frag)->vec3f{
  let p=v.p;let k=v.mat;
  var n=normalize(v.n);
  let eye=f.eye.xyz;let view=normalize(eye-p);
  if(dot(n,view)<-.05){n=-n;}
  let L=f.sun.xyz;let h=normalize(view+L);let sun=sunlit(p,n);
  let ndl=dot(n,L);
  let aa=clamp(length(eye-p)*f.screen.w,.0005,.052);
  var c=v.c;
  var polish=.03;
  if(v.actor!=0u && k>=10u){
    if(v.actor==2u){c*=vec3f(6.7,1.62,.53);}
    if(v.actor==3u){c*=vec3f(.7,2.36,1.11);}
  }
  if(k==1u||k==11u){c*=textureSampleLevel(atlas,samp,v.uv,0.).rgb;}
  if(k==2u){
    c=pave(p.xz,aa);polish=.009;
    let time=agents[0].sense.w;
    let call=agents[3].sense.z;
    let wave=fract(time*1.61);
    let trace=ring(length(p.xz-vec2f(0,2.11)),.08+.9*wave,.018,aa);
    c+=vec3f(.81,.48,.13)*trace*call*(1.-wave);
    let wind=agents[0].sense.z;
    let stream=noise(vec2f(p.x*.86-time*5.,(p.z+.28*p.x)*46.));
    c+=vec3f(1.,.87,.56)*wind*smoothstep(.72,.94,stream)*.43;
  }
  if(k==3u||k==4u){
    var q=vec2f(select(p.x,p.z,abs(n.x)>.5),p.y)*vec2f(2.5,5.);
    q.x+=.5*(floor(q.y)-2.*floor(q.y*.5));
    let seam=grout(q,.024,aa*3.);
    c=mix(c*(.81+.33*hash(floor(q))),vec3f(.34,.30,.221),seam*.63);
    polish=select(.29,.018,k==4u);
  }
  if(k==5u){return vec3f(3.9,2.11,.7);}
  if(k==6u){polish=.64;}
  if(k==7u){c*=.86+.27*noise(p.xz*vec2f(177.,4.));}
  if(k==8u){c*=.97+.63*max(0.,-ndl);}
  if(k==9u){return mix(vec3f(.23,.46,.52),vec3f(1.,.7,.4),noise(p.xz*vec2f(1.,12.))*.71);}
  if(k==10u && v.actor==0u){
    let glass=step(.51,fract(p.y*3.))*step(.44,fract(p.x*3.));
    return mix(vec3f(.125,.267,.331),vec3f(.63,.67,.62),.26*glass*hash(floor(p.xy*3.))+.24*max(0.,n.y)+.24*max(0.,n.x)+.28*exp(-.9*max(p.y,0.)));
  }
  var ao=.66+.32*smoothstep(.0,.60,p.y);
  if(k==7u || k==2u){
    let fruit=pose[arrayLength(&agents)*LINKS][3].xyz;
    let delta=p.xz-fruit.xz;
    if(fruit.y<.33 && agents[0].motion.z>=4.){
      let highlight=1.-smoothstep(.002,.009,abs(length(delta)-.085));
      c=mix(c,vec3f(1.,.54,.08),highlight);
    }
    ao*=1.-.82*exp(-dot(delta,delta)*840.-abs(fruit.y-p.y-.036)*28.);
  }
  if(k==2u){
    ao=.93-.38*smoothstep(3.5,4.87,abs(p.x))-.28*smoothstep(3.12,4.17,-p.z);
    for(var i=0u;i<arrayLength(&agents);i++){
      let s=agents[i];let d=p.xz-s.loc.xz;let r=s.body.y;
      let u=dot(d,forward(s.loc.w));
      let dist=max(.0,dot(d,d)-.60*u*u);
      let animal=s.body.x>1.;
      ao*=1.-select(.55,.72,animal)*exp(-dist/(r*r*select(1.23,.70,animal)));
      if(animal && dist<.38){
        for(var j=select(0u,2u,s.body.x==4.);j<4u;j++){
          let pad=pads[16u*i+4u*j];
          let rel=p.xz-pad.xz-forward(pad.w)*.029;
          ao*=1.-.79*exp(-dot(rel,rel)*select(185.,490.,s.body.x==4.)-pad.y*26.);
        }
      }else if(!animal){
        for(var j=12u;j<=15u;j+=3u){
          let sole=pose[i*LINKS+j]*vec4f(.06,.0,select(.086,-.086,j==15u),1.);
          let rel=p.xz-sole.xz;ao*=1.-.68*exp(-rel.x*rel.x*86.-rel.y*rel.y*37.-max(0.,sole.y)*21.);
        }
      }
    }
  }
  let sky=mix(vec3f(.16,.13,.105),vec3f(.45,.61,.79),n.y*.5+.5);
  let key=vec3f(2.35,1.58,.91)*sun*max(0.,ndl);
  let fill=vec3f(.48,.371,.294)*max(0.,dot(n,normalize(vec3f(-.4,.37,.7))));
  let edge=pow(1.-max(0.,dot(n,view)),3.);
  var result=c*(sky+fill+key)*ao;
  result+=polish*pow(max(0.,dot(n,h)),32.)*sun*vec3f(1.,.8,.43);
  if(v.actor!=0u){result+=edge*vec3f(.127,.138,.15)*(.5+sun)+.01*c;}
  let mist=1.-exp(-max(0.,length(eye-p)-max(4.,length(eye)-.8))*.011);
  return mix(result,vec3f(.81,.689,.51),mist);
}
@fragment fn paint(v:Frag)->@location(0) vec4f{
  let rgb=base(v);
  let uv=v.clip.xy/f.screen.xy;
  let mode=i32(agents[0].motion.z);
  let wh=vec2f(180.,32.)*clamp(f.screen.y/700.,1.,1.65);
  let corner=f.screen.x>1.12*f.screen.y;
  let top=select(vec2f((f.screen.x-wh.x)*.5,.135*f.screen.y),vec2f(f.screen.x*.975-wh.x,.053*f.screen.y),corner);
  let pos=(v.clip.xy-top)/wh;
  if(mode>0 && all(pos>=vec2f(0)) && all(pos<vec2f(1))){
    let at=vec2i(pos*vec2f(360,64))+vec2i(0,64*mode);
    return textureLoad(labels,at,0);
  }
  let falloff=1.-.68*dot(uv-.5,uv-.5);
  return vec4f(display(rgb*falloff)+vec3f((hash(v.clip.xy)-.5)*.016),1);
}
`


async function drawHall(device,format,sim,assets,picture){
  const module=device.createShaderModule({label:'Estuary · window light',code:light})
  for(const m of (await module.getCompilationInfo()).messages)if(m.type==='error')throw Error('Lighting WGSL '+m.lineNum+' · '+m.message)
  const vp=new Matrix4(),sun=new OrthographicCamera(-7,7,7,-7,.1,33)
  sun.coordinateSystem=WebGPUCoordinateSystem
  sun.position.set(-6,9,-5);sun.lookAt(0,0,0);sun.updateMatrixWorld();sun.updateProjectionMatrix()
  const extent=innerWidth<650?1024:1536, data=new Float32Array(44)
  new Matrix4().multiplyMatrices(sun.projectionMatrix,sun.matrixWorldInverse).toArray(data,16)
  sun.position.clone().normalize().toArray(data,36)
  const U=GPUBufferUsage,T=GPUTextureUsage
  const frame=device.createBuffer({size:data.byteLength,usage:U.UNIFORM|U.COPY_DST})
  const skin=device.createTexture({size:[picture.width,picture.height],format:'rgba8unorm-srgb',usage:T.TEXTURE_BINDING|T.COPY_DST|T.RENDER_ATTACHMENT})
  device.queue.copyExternalImageToTexture({source:picture},{texture:skin},[picture.width,picture.height]);picture.close()
  // Upload once. The GPU chooses the caption from actual grip/step state.
  const captions=['Waiting','Reaching','Gripping','Releasing','Too low to grasp','Adjusting stance']
  const canvas=document.createElement('canvas')
  canvas.width=360;canvas.height=64*captions.length
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#0a2225';ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.font='600 27px system-ui';ctx.textAlign='center';ctx.fillStyle='#ffda97'
  captions.forEach((text,i)=>ctx.fillText(text,180,42+i*64))
  const labels=device.createTexture({size:[360,canvas.height],format:'rgba8unorm',usage:T.TEXTURE_BINDING|T.COPY_DST|T.RENDER_ATTACHMENT})
  device.queue.copyExternalImageToTexture({source:canvas},{texture:labels},[360,canvas.height])
  const tex=(w,h,format,sampleCount=1)=>device.createTexture({size:[w,h],format,sampleCount,usage:T.RENDER_ATTACHMENT|T.TEXTURE_BINDING})
  const map=tex(extent,extent,'depth24plus')
  const sampler=device.createSampler({minFilter:'linear',magFilter:'linear'})
  const compare=device.createSampler({minFilter:'linear',magFilter:'linear',compare:'less-equal'})
  const pipes=await Promise.all([['shadow'],['surface','paint',format]].map(([entryPoint,pixel,out])=>
    device.createRenderPipelineAsync({layout:'auto',vertex:{module,entryPoint,buffers:[vertexFormat]},
      fragment:pixel?{module,entryPoint:pixel,targets:[{format:out}]}:undefined,
      multisample:{count:pixel==='paint'?4:1},
      depthStencil:{format:'depth24plus',depthCompare:'less',depthWriteEnabled:true,depthBias:pixel?0:2,depthBiasSlopeScale:pixel?0:1.5}
    })))
  function bind(i){
    const entries=[{buffer:frame},{buffer:sim.pose},{buffer:sim.cast},skin.createView(),sampler,map.createView(),compare,{buffer:sim.feet},labels.createView()]
      .slice(0,[3,9][i]).map((resource,binding)=>({binding,resource}))
    return device.createBindGroup({layout:pipes[i].getBindGroupLayout(0),entries})
  }
  const batches=assets.map(({vertices,indices},kind)=>{
    const upload=(a,usage)=>{
      const buffer=device.createBuffer({size:a.byteLength,usage:usage|U.COPY_DST})
      device.queue.writeBuffer(buffer,0,a);return buffer
    }
    const prop=kind===5
    const first=prop?1+actors.length:kind?1+actors.findIndex(a=>a[0]===kind):0
    const count=kind&&!prop?actors.filter(a=>a[0]===kind).length:1
    return {first,count,n:indices.length,v:upload(vertices,U.VERTEX),idx:upload(indices,U.INDEX)}
  })
  let size='',depth,colour
  const sets=[bind(0),bind(1)]
  return (cmd,view,camera,w,h)=>{
    if(size!==w+'x'+h){
      size=w+'x'+h
      for(const a of [depth,colour])a?.destroy()
      depth=tex(w,h,'depth24plus',4);colour=tex(w,h,format,4)
    }
    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).toArray(data)
    camera.position.toArray(data,32)
    data.set([w,h,extent,.55/h],40)
    device.queue.writeBuffer(frame,0,data)
    for(let i=0;i<2;i++){
      const pass=cmd.beginRenderPass({label:['Sun','Hall'][i],colorAttachments:i===0?[]:[{
        view:colour.createView(),resolveTarget:view,
        clearValue:[.96,.897,.743,1],loadOp:'clear',storeOp:'discard'
      }],depthStencilAttachment:{view:[map,depth][i].createView(),depthClearValue:1,depthLoadOp:'clear',depthStoreOp:i===0?'store':'discard'}})
      pass.setPipeline(pipes[i]);pass.setBindGroup(0,sets[i])
      for(const {first,count,n,v,idx} of batches){
        pass.setVertexBuffer(0,v);pass.setIndexBuffer(idx,'uint32')
        pass.drawIndexed(n,count,0,0,first)
      }
      pass.end()
    }
  }
}

async function cachedSpecies(){
  const r=await fetch('wildlife.bin')
  if(!r.ok)throw Error('Missing wildlife surfaces')
  const b=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  let offset=0
  return [0,1,2].map(()=>{
    const [nv,ni]=new Uint32Array(b,offset,2)
    offset+=8
    const vertices=new Uint8Array(b,offset,nv)
    offset+=nv
    const indices=new Uint32Array(b,offset,ni)
    offset+=4*ni
    return {vertices,indices}
  })
}


const $=id=>document.getElementById(id), canvas=$('stage'),message=$('message')
const params=new URLSearchParams(location.search)
let stopped=false
function fail(error){
  stopped=true
  message.hidden=false;message.textContent=error.message||String(error)
  $('tools').hidden=true
  console.error(error)
}
async function start(){
  const adapter=await navigator.gpu?.requestAdapter()
  if(!adapter)throw Error('Estuary Hall needs WebGPU. Open this link in an up-to-date browser with hardware acceleration enabled.')
  const device=await adapter.requestDevice()
  device.lost.then(info=>fail(Error('The graphics device closed. Reload to restart. '+info.message)))
  device.onuncapturederror=e=>fail(e.error)
  const context=canvas.getContext('webgpu'),format=navigator.gpu.getPreferredCanvasFormat()
  context.configure({device,format,alphaMode:'opaque'})
  const model=person(),room=hall()
  const [sim,ana,animals]=await Promise.all([motion(device,model,room.solids,params.get('fruit')==='floor'),anaMesh(model.links.map(l=>l.rest)),cachedSpecies()])
  const draw=await drawHall(device,format,sim,[surface(architecture(room)),surface(ana),...animals,surface(appleSurface())],ana.picture)
  const camera=new PerspectiveCamera(40,1,.055,85)
  camera.coordinateSystem=WebGPUCoordinateSystem
  const pivot=new Vector3(0,1.03,.25),head=new Vector3(-.1,1.41,.1)
  const floorView=params.get('view')==='floor'
  let viewName
  const cam=orbit({Vector3,Raycaster,Vector2,Matrix4},canvas,camera,{
    yaw:floorView?-1.97:-1.46,pitch:floorView?.023:.131,far:floorView?4.6:5.78,
    near:.56,most:9.6,up:0,body:()=>pivot,head:()=>head,face:2.12,
    fit:a=>viewName==='apple'?Math.max(.90,Math.min(1,a*1.28)):viewName==='walk'?1:Math.min(2.03,Math.max(1,1.42/a)),
    home:params.get('view')==='ana'?'face':'all'
  })
  const views={hall:[-1.46,.131,5.78,1.03,.25],floor:[-1.97,.023,4.6,.72,.42],ana:[-1.36,.04,2.1,1.41,.1],apple:[-2.12,.15,3.67,.78,.30],walk:[-1.06,.155,5.10,.705,.0]}
  if(floorView)pivot.set(0,.72,.42)
  let paused=params.has('paused'),now=0,previous=0,carry=0,call=0,gust=0,pick=false,walking=false,busy=0,first=true
  let moved=true
  const last=new Matrix4()
  function show(name){
    viewName=name
    const [yaw,pitch,far,y,z]=views[name]
    pivot.set(name==='apple'?-.36:name==='walk'?1.94:0,y,z)
    cam.setView({yaw,pitch,far})
    for(const key of Object.keys(views))$(key)?.setAttribute('aria-pressed',key===name)
    moved=true
  }
  for(const key of Object.keys(views))if($(key))$(key).onclick=()=>show(key)
  const pause=()=>{ $('pause').textContent=paused?'Play':'Pause';$('pause').setAttribute('aria-pressed',paused) }
  $('pause').onclick=()=>{paused=!paused;pause()}
  const play=()=>{paused=false;pause()}
  const actions=()=>{
    $('call').setAttribute('aria-pressed',call>0)
    $('gust').setAttribute('aria-pressed',gust>0)
    $('travel').setAttribute('aria-pressed',walking)
    $('travel').textContent=walking?'Stop':'Walk'
  }
  $('gust').onclick=()=>{sim.gust();gust=240;play();actions()}
  $('call').onclick=()=>{call=6*240;show('hall');play();actions()}
  $('pick').onclick=()=>{
    pick=true
    show('apple')
    play()
  }
  $('travel').onclick=()=>{
    walking=!walking
    if(walking)show('walk')
    play();actions()
  }
  $('reset').onclick=()=>{
    sim.reset();show('hall');now=call=gust=carry=0;pick=walking=false;first=true;moved=true;actions()
  }
  $('about').onclick=()=>$('info').showModal()
  const name=params.get('view')
  show(Object.hasOwn(views,name)?name:'hall')
  if(name==='apple' && !paused)pick=true
  if(name==='walk' && !paused)walking=true
  pause();actions()
  function animate(time){
    if(stopped)return
    requestAnimationFrame(animate)
    if(document.hidden||busy>=2)return
    const dt=Math.min(.067,(time-previous)*.001)
    previous=time
    const width=canvas.clientWidth,height=canvas.clientHeight
    if(!width||!height)return
    const ratio=Math.min(devicePixelRatio,1.75,Math.sqrt(1760000/(width*height)))
    const w=Math.round(width*ratio),h=Math.round(height*ratio)
    if(w!==canvas.width||h!==canvas.height){
      canvas.width=w;canvas.height=h;camera.aspect=w/h;camera.fov=360/Math.PI*Math.atan(Math.tan(Math.PI/9)*Math.max(1,.78/camera.aspect));camera.updateProjectionMatrix();moved=true
    }
    cam.draw(dt,width,height)
    // Keep the observer inside the arcades even at the longest portrait zoom.
    const eye=camera.position
    const offset=eye.clone().sub(cam.pivot)
    const fit=Math.min(1, ((offset.x<0?-5.20:5.20)-cam.pivot.x)/(offset.x||1e-12),
      ((offset.z<0?-3.57:12.05)-cam.pivot.z)/(offset.z||1e-12), (4.84-cam.pivot.y)/Math.max(offset.y,1e-9))
    if(fit>0 && fit<1){
      eye.copy(cam.pivot).addScaledVector(offset,fit);camera.updateMatrixWorld()
    }
    if(paused&&!moved&&last.equals(camera.matrixWorld))return
    moved=false;last.copy(camera.matrixWorld)
    carry+=paused?0:dt*240
    const ticks=first?1:Math.min(8,Math.floor(carry))
    if(!first)carry-=Math.floor(carry)
    const cmd=device.createCommandEncoder({label:'Estuary · one frame'})
    sim.step(cmd,ticks,Math.min(1,call/120),Math.min(1,gust/236),pick,walking)
    now+=ticks
    call=Math.max(0,call-ticks);gust=Math.max(0,gust-ticks)
    if(ticks)pick=false
    actions()
    draw(cmd,context.getCurrentTexture().createView(),camera,w,h)
    device.queue.submit([cmd.finish()])
    busy++
    device.queue.onSubmittedWorkDone().then(()=>{
      busy--
      if(stopped)return
      if(message.hidden===false){message.hidden=true;$('tools').hidden=false}
      canvas.dataset.ticks=String(now)
    },fail)
    first=false
  }
  requestAnimationFrame(animate)
}
start().catch(fail)

})();
/*! Bundled license information:

three/build/three.core.js:
three/build/three.module.js:
  (**
   * @license
   * Copyright 2010-2025 Three.js Authors
   * SPDX-License-Identifier: MIT
   *)
*/

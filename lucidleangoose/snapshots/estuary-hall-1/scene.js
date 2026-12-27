var dr=0,pr=1,mr=2,gr=3,yr=4,xr=5,vr=6,_r=7;var br=300;var er=1e3,ri=1001,tr=1002;var wo=1006;var So=1008;var Ao=1009;var Eo=1015;var To=1023;var oi=2300,Vi=2301,zi=2302,nr=2400,ir=2401,sr=2402;var Mr="",at="srgb",rr="srgb-linear",or="linear",Bi="srgb";var ar=35044;var Ln=2e3,an=2001;var Nn=class{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[e]===void 0&&(n[e]=[]),n[e].indexOf(t)===-1&&n[e].push(t)}hasEventListener(e,t){let n=this._listeners;return n===void 0?!1:n[e]!==void 0&&n[e].indexOf(t)!==-1}removeEventListener(e,t){let n=this._listeners;if(n===void 0)return;let s=n[e];if(s!==void 0){let r=s.indexOf(t);r!==-1&&s.splice(r,1)}}dispatchEvent(e){let t=this._listeners;if(t===void 0)return;let n=t[e.type];if(n!==void 0){e.target=this;let s=n.slice(0);for(let r=0,o=s.length;r<o;r++)s[r].call(this,e);e.target=null}}},He=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"];var Ds=Math.PI/180,lr=180/Math.PI;function is(){let i=Math.random()*4294967295|0,e=Math.random()*4294967295|0,t=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(He[i&255]+He[i>>8&255]+He[i>>16&255]+He[i>>24&255]+"-"+He[e&255]+He[e>>8&255]+"-"+He[e>>16&15|64]+He[e>>24&255]+"-"+He[t&63|128]+He[t>>8&255]+"-"+He[t>>16&255]+He[t>>24&255]+He[n&255]+He[n>>8&255]+He[n>>16&255]+He[n>>24&255]).toLowerCase()}function de(i,e,t){return Math.max(e,Math.min(t,i))}function xl(i,e){return(i%e+e)%e}function Ns(i,e,t){return(1-t)*i+t*e}function ei(i,e){switch(e.constructor){case Float32Array:return i;case Uint32Array:return i/4294967295;case Uint16Array:return i/65535;case Uint8Array:return i/255;case Int32Array:return Math.max(i/2147483647,-1);case Int16Array:return Math.max(i/32767,-1);case Int8Array:return Math.max(i/127,-1);default:throw new Error("Invalid component type.")}}function Ke(i,e){switch(e.constructor){case Float32Array:return i;case Uint32Array:return Math.round(i*4294967295);case Uint16Array:return Math.round(i*65535);case Uint8Array:return Math.round(i*255);case Int32Array:return Math.round(i*2147483647);case Int16Array:return Math.round(i*32767);case Int8Array:return Math.round(i*127);default:throw new Error("Invalid component type.")}}var Ue=class i{constructor(e=0,t=0){i.prototype.isVector2=!0,this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw new Error("index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw new Error("index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){let t=this.x,n=this.y,s=e.elements;return this.x=s[0]*t+s[3]*n+s[6],this.y=s[1]*t+s[4]*n+s[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=de(this.x,e.x,t.x),this.y=de(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=de(this.x,e,t),this.y=de(this.y,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(de(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(de(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y;return t*t+n*n}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){let n=Math.cos(t),s=Math.sin(t),r=this.x-e.x,o=this.y-e.y;return this.x=r*n-o*s+e.x,this.y=r*s+o*n+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},Ee=class{constructor(e=0,t=0,n=0,s=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=n,this._w=s}static slerpFlat(e,t,n,s,r,o,c){let l=n[s+0],a=n[s+1],u=n[s+2],h=n[s+3],f=r[o+0],d=r[o+1],p=r[o+2],x=r[o+3];if(c===0){e[t+0]=l,e[t+1]=a,e[t+2]=u,e[t+3]=h;return}if(c===1){e[t+0]=f,e[t+1]=d,e[t+2]=p,e[t+3]=x;return}if(h!==x||l!==f||a!==d||u!==p){let _=1-c,M=l*f+a*d+u*p+h*x,T=M>=0?1:-1,I=1-M*M;if(I>Number.EPSILON){let g=Math.sqrt(I),y=Math.atan2(g,M*T);_=Math.sin(_*y)/g,c=Math.sin(c*y)/g}let S=c*T;if(l=l*_+f*S,a=a*_+d*S,u=u*_+p*S,h=h*_+x*S,_===1-c){let g=1/Math.sqrt(l*l+a*a+u*u+h*h);l*=g,a*=g,u*=g,h*=g}}e[t]=l,e[t+1]=a,e[t+2]=u,e[t+3]=h}static multiplyQuaternionsFlat(e,t,n,s,r,o){let c=n[s],l=n[s+1],a=n[s+2],u=n[s+3],h=r[o],f=r[o+1],d=r[o+2],p=r[o+3];return e[t]=c*p+u*h+l*d-a*f,e[t+1]=l*p+u*f+a*h-c*d,e[t+2]=a*p+u*d+c*f-l*h,e[t+3]=u*p-c*h-l*f-a*d,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,n,s){return this._x=e,this._y=t,this._z=n,this._w=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){let n=e._x,s=e._y,r=e._z,o=e._order,c=Math.cos,l=Math.sin,a=c(n/2),u=c(s/2),h=c(r/2),f=l(n/2),d=l(s/2),p=l(r/2);switch(o){case"XYZ":this._x=f*u*h+a*d*p,this._y=a*d*h-f*u*p,this._z=a*u*p+f*d*h,this._w=a*u*h-f*d*p;break;case"YXZ":this._x=f*u*h+a*d*p,this._y=a*d*h-f*u*p,this._z=a*u*p-f*d*h,this._w=a*u*h+f*d*p;break;case"ZXY":this._x=f*u*h-a*d*p,this._y=a*d*h+f*u*p,this._z=a*u*p+f*d*h,this._w=a*u*h-f*d*p;break;case"ZYX":this._x=f*u*h-a*d*p,this._y=a*d*h+f*u*p,this._z=a*u*p-f*d*h,this._w=a*u*h+f*d*p;break;case"YZX":this._x=f*u*h+a*d*p,this._y=a*d*h+f*u*p,this._z=a*u*p-f*d*h,this._w=a*u*h-f*d*p;break;case"XZY":this._x=f*u*h-a*d*p,this._y=a*d*h-f*u*p,this._z=a*u*p+f*d*h,this._w=a*u*h+f*d*p;break;default:console.warn("THREE.Quaternion: .setFromEuler() encountered an unknown order: "+o)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){let n=t/2,s=Math.sin(n);return this._x=e.x*s,this._y=e.y*s,this._z=e.z*s,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(e){let t=e.elements,n=t[0],s=t[4],r=t[8],o=t[1],c=t[5],l=t[9],a=t[2],u=t[6],h=t[10],f=n+c+h;if(f>0){let d=.5/Math.sqrt(f+1);this._w=.25/d,this._x=(u-l)*d,this._y=(r-a)*d,this._z=(o-s)*d}else if(n>c&&n>h){let d=2*Math.sqrt(1+n-c-h);this._w=(u-l)/d,this._x=.25*d,this._y=(s+o)/d,this._z=(r+a)/d}else if(c>h){let d=2*Math.sqrt(1+c-n-h);this._w=(r-a)/d,this._x=(s+o)/d,this._y=.25*d,this._z=(l+u)/d}else{let d=2*Math.sqrt(1+h-n-c);this._w=(o-s)/d,this._x=(r+a)/d,this._y=(l+u)/d,this._z=.25*d}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let n=e.dot(t)+1;return n<1e-8?(n=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=n):(this._x=0,this._y=-e.z,this._z=e.y,this._w=n)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=n),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(de(this.dot(e),-1,1)))}rotateTowards(e,t){let n=this.angleTo(e);if(n===0)return this;let s=Math.min(1,t/n);return this.slerp(e,s),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x=this._x*e,this._y=this._y*e,this._z=this._z*e,this._w=this._w*e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){let n=e._x,s=e._y,r=e._z,o=e._w,c=t._x,l=t._y,a=t._z,u=t._w;return this._x=n*u+o*c+s*a-r*l,this._y=s*u+o*l+r*c-n*a,this._z=r*u+o*a+n*l-s*c,this._w=o*u-n*c-s*l-r*a,this._onChangeCallback(),this}slerp(e,t){if(t===0)return this;if(t===1)return this.copy(e);let n=this._x,s=this._y,r=this._z,o=this._w,c=o*e._w+n*e._x+s*e._y+r*e._z;if(c<0?(this._w=-e._w,this._x=-e._x,this._y=-e._y,this._z=-e._z,c=-c):this.copy(e),c>=1)return this._w=o,this._x=n,this._y=s,this._z=r,this;let l=1-c*c;if(l<=Number.EPSILON){let d=1-t;return this._w=d*o+t*this._w,this._x=d*n+t*this._x,this._y=d*s+t*this._y,this._z=d*r+t*this._z,this.normalize(),this}let a=Math.sqrt(l),u=Math.atan2(a,c),h=Math.sin((1-t)*u)/a,f=Math.sin(t*u)/a;return this._w=o*h+this._w*f,this._x=n*h+this._x*f,this._y=s*h+this._y*f,this._z=r*h+this._z*f,this._onChangeCallback(),this}slerpQuaternions(e,t,n){return this.copy(e).slerp(t,n)}random(){let e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),n=Math.random(),s=Math.sqrt(1-n),r=Math.sqrt(n);return this.set(s*Math.sin(e),s*Math.cos(e),r*Math.sin(t),r*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},O=class i{constructor(e=0,t=0,n=0){i.prototype.isVector3=!0,this.x=e,this.y=t,this.z=n}set(e,t,n){return n===void 0&&(n=this.z),this.x=e,this.y=t,this.z=n,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw new Error("index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(oo.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(oo.setFromAxisAngle(e,t))}applyMatrix3(e){let t=this.x,n=this.y,s=this.z,r=e.elements;return this.x=r[0]*t+r[3]*n+r[6]*s,this.y=r[1]*t+r[4]*n+r[7]*s,this.z=r[2]*t+r[5]*n+r[8]*s,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){let t=this.x,n=this.y,s=this.z,r=e.elements,o=1/(r[3]*t+r[7]*n+r[11]*s+r[15]);return this.x=(r[0]*t+r[4]*n+r[8]*s+r[12])*o,this.y=(r[1]*t+r[5]*n+r[9]*s+r[13])*o,this.z=(r[2]*t+r[6]*n+r[10]*s+r[14])*o,this}applyQuaternion(e){let t=this.x,n=this.y,s=this.z,r=e.x,o=e.y,c=e.z,l=e.w,a=2*(o*s-c*n),u=2*(c*t-r*s),h=2*(r*n-o*t);return this.x=t+l*a+o*h-c*u,this.y=n+l*u+c*a-r*h,this.z=s+l*h+r*u-o*a,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){let t=this.x,n=this.y,s=this.z,r=e.elements;return this.x=r[0]*t+r[4]*n+r[8]*s,this.y=r[1]*t+r[5]*n+r[9]*s,this.z=r[2]*t+r[6]*n+r[10]*s,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=de(this.x,e.x,t.x),this.y=de(this.y,e.y,t.y),this.z=de(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=de(this.x,e,t),this.y=de(this.y,e,t),this.z=de(this.z,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(de(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){let n=e.x,s=e.y,r=e.z,o=t.x,c=t.y,l=t.z;return this.x=s*l-r*c,this.y=r*o-n*l,this.z=n*c-s*o,this}projectOnVector(e){let t=e.lengthSq();if(t===0)return this.set(0,0,0);let n=e.dot(this)/t;return this.copy(e).multiplyScalar(n)}projectOnPlane(e){return Us.copy(this).projectOnVector(e),this.sub(Us)}reflect(e){return this.sub(Us.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(de(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y,s=this.z-e.z;return t*t+n*n+s*s}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,n){let s=Math.sin(t)*e;return this.x=s*Math.sin(n),this.y=Math.cos(t)*e,this.z=s*Math.cos(n),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,n){return this.x=e*Math.sin(t),this.y=n,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){let t=this.setFromMatrixColumn(e,0).length(),n=this.setFromMatrixColumn(e,1).length(),s=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=n,this.z=s,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let e=Math.random()*Math.PI*2,t=Math.random()*2-1,n=Math.sqrt(1-t*t);return this.x=n*Math.cos(e),this.y=t,this.z=n*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},Us=new O,oo=new Ee,ue=class i{constructor(e,t,n,s,r,o,c,l,a){i.prototype.isMatrix3=!0,this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,n,s,r,o,c,l,a)}set(e,t,n,s,r,o,c,l,a){let u=this.elements;return u[0]=e,u[1]=s,u[2]=c,u[3]=t,u[4]=r,u[5]=l,u[6]=n,u[7]=o,u[8]=a,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],this}extractBasis(e,t,n){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(e){let t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,s=t.elements,r=this.elements,o=n[0],c=n[3],l=n[6],a=n[1],u=n[4],h=n[7],f=n[2],d=n[5],p=n[8],x=s[0],_=s[3],M=s[6],T=s[1],I=s[4],S=s[7],g=s[2],y=s[5],A=s[8];return r[0]=o*x+c*T+l*g,r[3]=o*_+c*I+l*y,r[6]=o*M+c*S+l*A,r[1]=a*x+u*T+h*g,r[4]=a*_+u*I+h*y,r[7]=a*M+u*S+h*A,r[2]=f*x+d*T+p*g,r[5]=f*_+d*I+p*y,r[8]=f*M+d*S+p*A,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[1],s=e[2],r=e[3],o=e[4],c=e[5],l=e[6],a=e[7],u=e[8];return t*o*u-t*c*a-n*r*u+n*c*l+s*r*a-s*o*l}invert(){let e=this.elements,t=e[0],n=e[1],s=e[2],r=e[3],o=e[4],c=e[5],l=e[6],a=e[7],u=e[8],h=u*o-c*a,f=c*l-u*r,d=a*r-o*l,p=t*h+n*f+s*d;if(p===0)return this.set(0,0,0,0,0,0,0,0,0);let x=1/p;return e[0]=h*x,e[1]=(s*a-u*n)*x,e[2]=(c*n-s*o)*x,e[3]=f*x,e[4]=(u*t-s*l)*x,e[5]=(s*r-c*t)*x,e[6]=d*x,e[7]=(n*l-a*t)*x,e[8]=(o*t-n*r)*x,this}transpose(){let e,t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){let t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,n,s,r,o,c){let l=Math.cos(r),a=Math.sin(r);return this.set(n*l,n*a,-n*(l*o+a*c)+o+e,-s*a,s*l,-s*(-a*o+l*c)+c+t,0,0,1),this}scale(e,t){return this.premultiply(Os.makeScale(e,t)),this}rotate(e){return this.premultiply(Os.makeRotation(-e)),this}translate(e,t){return this.premultiply(Os.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,n,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){let t=this.elements,n=e.elements;for(let s=0;s<9;s++)if(t[s]!==n[s])return!1;return!0}fromArray(e,t=0){for(let n=0;n<9;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e}clone(){return new this.constructor().fromArray(this.elements)}},Os=new ue;function Ro(i){for(let e=i.length-1;e>=0;--e)if(i[e]>=65535)return!0;return!1}function cr(i){return document.createElementNS("http://www.w3.org/1999/xhtml",i)}var ao={};function ur(i){i in ao||(ao[i]=!0,console.warn(i))}var lo=new ue().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),co=new ue().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function vl(){let i={enabled:!0,workingColorSpace:rr,spaces:{},convert:function(s,r,o){return this.enabled===!1||r===o||!r||!o||(this.spaces[r].transfer===Bi&&(s.r=Rt(s.r),s.g=Rt(s.g),s.b=Rt(s.b)),this.spaces[r].primaries!==this.spaces[o].primaries&&(s.applyMatrix3(this.spaces[r].toXYZ),s.applyMatrix3(this.spaces[o].fromXYZ)),this.spaces[o].transfer===Bi&&(s.r=Dn(s.r),s.g=Dn(s.g),s.b=Dn(s.b))),s},workingToColorSpace:function(s,r){return this.convert(s,this.workingColorSpace,r)},colorSpaceToWorking:function(s,r){return this.convert(s,r,this.workingColorSpace)},getPrimaries:function(s){return this.spaces[s].primaries},getTransfer:function(s){return s===Mr?or:this.spaces[s].transfer},getToneMappingMode:function(s){return this.spaces[s].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(s,r=this.workingColorSpace){return s.fromArray(this.spaces[r].luminanceCoefficients)},define:function(s){Object.assign(this.spaces,s)},_getMatrix:function(s,r,o){return s.copy(this.spaces[r].toXYZ).multiply(this.spaces[o].fromXYZ)},_getDrawingBufferColorSpace:function(s){return this.spaces[s].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(s=this.workingColorSpace){return this.spaces[s].workingColorSpaceConfig.unpackColorSpace},fromWorkingColorSpace:function(s,r){return ur("THREE.ColorManagement: .fromWorkingColorSpace() has been renamed to .workingToColorSpace()."),i.workingToColorSpace(s,r)},toWorkingColorSpace:function(s,r){return ur("THREE.ColorManagement: .toWorkingColorSpace() has been renamed to .colorSpaceToWorking()."),i.colorSpaceToWorking(s,r)}},e=[.64,.33,.3,.6,.15,.06],t=[.2126,.7152,.0722],n=[.3127,.329];return i.define({[rr]:{primaries:e,whitePoint:n,transfer:or,toXYZ:lo,fromXYZ:co,luminanceCoefficients:t,workingColorSpaceConfig:{unpackColorSpace:at},outputColorSpaceConfig:{drawingBufferColorSpace:at}},[at]:{primaries:e,whitePoint:n,transfer:Bi,toXYZ:lo,fromXYZ:co,luminanceCoefficients:t,outputColorSpaceConfig:{drawingBufferColorSpace:at}}}),i}var ot=vl();function Rt(i){return i<.04045?i*.0773993808:Math.pow(i*.9478672986+.0521327014,2.4)}function Dn(i){return i<.0031308?i*12.92:1.055*Math.pow(i,.41666)-.055}var Mn,Gi=class{static getDataURL(e,t="image/png"){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>"u")return e.src;let n;if(e instanceof HTMLCanvasElement)n=e;else{Mn===void 0&&(Mn=cr("canvas")),Mn.width=e.width,Mn.height=e.height;let s=Mn.getContext("2d");e instanceof ImageData?s.putImageData(e,0,0):s.drawImage(e,0,0,e.width,e.height),n=Mn}return n.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<"u"&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&e instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&e instanceof ImageBitmap){let t=cr("canvas");t.width=e.width,t.height=e.height;let n=t.getContext("2d");n.drawImage(e,0,0,e.width,e.height);let s=n.getImageData(0,0,e.width,e.height),r=s.data;for(let o=0;o<r.length;o++)r[o]=Rt(r[o]/255)*255;return n.putImageData(s,0,0),t}else if(e.data){let t=e.data.slice(0);for(let n=0;n<t.length;n++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[n]=Math.floor(Rt(t[n]/255)*255):t[n]=Rt(t[n]);return{data:t,width:e.width,height:e.height}}else return console.warn("THREE.ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),e}},_l=0,Hi=class{constructor(e=null){this.isSource=!0,Object.defineProperty(this,"id",{value:_l++}),this.uuid=is(),this.data=e,this.dataReady=!0,this.version=0}getSize(e){let t=this.data;return typeof HTMLVideoElement<"u"&&t instanceof HTMLVideoElement?e.set(t.videoWidth,t.videoHeight,0):t instanceof VideoFrame?e.set(t.displayHeight,t.displayWidth,0):t!==null?e.set(t.width,t.height,t.depth||0):e.set(0,0,0),e}set needsUpdate(e){e===!0&&this.version++}toJSON(e){let t=e===void 0||typeof e=="string";if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];let n={uuid:this.uuid,url:""},s=this.data;if(s!==null){let r;if(Array.isArray(s)){r=[];for(let o=0,c=s.length;o<c;o++)s[o].isDataTexture?r.push(Fs(s[o].image)):r.push(Fs(s[o]))}else r=Fs(s);n.url=r}return t||(e.images[this.uuid]=n),n}};function Fs(i){return typeof HTMLImageElement<"u"&&i instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&i instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&i instanceof ImageBitmap?Gi.getDataURL(i):i.data?{data:Array.from(i.data),width:i.width,height:i.height,type:i.data.constructor.name}:(console.warn("THREE.Texture: Unable to serialize Texture."),{})}var bl=0,ks=new O,Un=class i extends Nn{constructor(e=i.DEFAULT_IMAGE,t=i.DEFAULT_MAPPING,n=ri,s=ri,r=wo,o=So,c=To,l=Ao,a=i.DEFAULT_ANISOTROPY,u=Mr){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:bl++}),this.uuid=is(),this.name="",this.source=new Hi(e),this.mipmaps=[],this.mapping=t,this.channel=0,this.wrapS=n,this.wrapT=s,this.magFilter=r,this.minFilter=o,this.anisotropy=a,this.format=c,this.internalFormat=null,this.type=l,this.offset=new Ue(0,0),this.repeat=new Ue(1,1),this.center=new Ue(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new ue,this.generateMipmaps=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=u,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(e&&e.depth&&e.depth>1),this.pmremVersion=0}get width(){return this.source.getSize(ks).x}get height(){return this.source.getSize(ks).y}get depth(){return this.source.getSize(ks).z}get image(){return this.source.data}set image(e=null){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.isArrayTexture=e.isArrayTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}setValues(e){for(let t in e){let n=e[t];if(n===void 0){console.warn(`THREE.Texture.setValues(): parameter '${t}' has value of undefined.`);continue}let s=this[t];if(s===void 0){console.warn(`THREE.Texture.setValues(): property '${t}' does not exist.`);continue}s&&n&&s.isVector2&&n.isVector2||s&&n&&s.isVector3&&n.isVector3||s&&n&&s.isMatrix3&&n.isMatrix3?s.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e=="string";if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];let n={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),t||(e.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(e){if(this.mapping!==br)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case er:e.x=e.x-Math.floor(e.x);break;case ri:e.x=e.x<0?0:1;break;case tr:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x=e.x-Math.floor(e.x);break}if(e.y<0||e.y>1)switch(this.wrapT){case er:e.y=e.y-Math.floor(e.y);break;case ri:e.y=e.y<0?0:1;break;case tr:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y=e.y-Math.floor(e.y);break}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}};Un.DEFAULT_IMAGE=null;Un.DEFAULT_MAPPING=br;Un.DEFAULT_ANISOTROPY=1;var On=class i{constructor(e=0,t=0,n=0,s=1){i.prototype.isVector4=!0,this.x=e,this.y=t,this.z=n,this.w=s}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,n,s){return this.x=e,this.y=t,this.z=n,this.w=s,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw new Error("index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w!==void 0?e.w:1,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){let t=this.x,n=this.y,s=this.z,r=this.w,o=e.elements;return this.x=o[0]*t+o[4]*n+o[8]*s+o[12]*r,this.y=o[1]*t+o[5]*n+o[9]*s+o[13]*r,this.z=o[2]*t+o[6]*n+o[10]*s+o[14]*r,this.w=o[3]*t+o[7]*n+o[11]*s+o[15]*r,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){this.w=2*Math.acos(e.w);let t=Math.sqrt(1-e.w*e.w);return t<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/t,this.y=e.y/t,this.z=e.z/t),this}setAxisAngleFromRotationMatrix(e){let t,n,s,r,l=e.elements,a=l[0],u=l[4],h=l[8],f=l[1],d=l[5],p=l[9],x=l[2],_=l[6],M=l[10];if(Math.abs(u-f)<.01&&Math.abs(h-x)<.01&&Math.abs(p-_)<.01){if(Math.abs(u+f)<.1&&Math.abs(h+x)<.1&&Math.abs(p+_)<.1&&Math.abs(a+d+M-3)<.1)return this.set(1,0,0,0),this;t=Math.PI;let I=(a+1)/2,S=(d+1)/2,g=(M+1)/2,y=(u+f)/4,A=(h+x)/4,b=(p+_)/4;return I>S&&I>g?I<.01?(n=0,s=.707106781,r=.707106781):(n=Math.sqrt(I),s=y/n,r=A/n):S>g?S<.01?(n=.707106781,s=0,r=.707106781):(s=Math.sqrt(S),n=y/s,r=b/s):g<.01?(n=.707106781,s=.707106781,r=0):(r=Math.sqrt(g),n=A/r,s=b/r),this.set(n,s,r,t),this}let T=Math.sqrt((_-p)*(_-p)+(h-x)*(h-x)+(f-u)*(f-u));return Math.abs(T)<.001&&(T=1),this.x=(_-p)/T,this.y=(h-x)/T,this.z=(f-u)/T,this.w=Math.acos((a+d+M-1)/2),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=de(this.x,e.x,t.x),this.y=de(this.y,e.y,t.y),this.z=de(this.z,e.z,t.z),this.w=de(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=de(this.x,e,t),this.y=de(this.y,e,t),this.z=de(this.z,e,t),this.w=de(this.w,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(de(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this.w=e.w+(t.w-e.w)*n,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}};var lt=class{constructor(e=new O(1/0,1/0,1/0),t=new O(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t+=3)this.expandByPoint(ft.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,n=e.count;t<n;t++)this.expandByPoint(ft.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){let n=ft.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(n),this.max.copy(e).add(n),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);let n=e.geometry;if(n!==void 0){let r=n.getAttribute("position");if(t===!0&&r!==void 0&&e.isInstancedMesh!==!0)for(let o=0,c=r.count;o<c;o++)e.isMesh===!0?e.getVertexPosition(o,ft):ft.fromBufferAttribute(r,o),ft.applyMatrix4(e.matrixWorld),this.expandByPoint(ft);else e.boundingBox!==void 0?(e.boundingBox===null&&e.computeBoundingBox(),Ci.copy(e.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),Ci.copy(n.boundingBox)),Ci.applyMatrix4(e.matrixWorld),this.union(Ci)}let s=e.children;for(let r=0,o=s.length;r<o;r++)this.expandByObject(s[r],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return this.clampPoint(e.center,ft),ft.distanceToSquared(e.center)<=e.radius*e.radius}intersectsPlane(e){let t,n;return e.normal.x>0?(t=e.normal.x*this.min.x,n=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,n=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,n+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,n+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,n+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,n+=e.normal.z*this.min.z),t<=-e.constant&&n>=-e.constant}intersectsTriangle(e){if(this.isEmpty())return!1;this.getCenter(ti),Pi.subVectors(this.max,ti),wn.subVectors(e.a,ti),Sn.subVectors(e.b,ti),An.subVectors(e.c,ti),zt.subVectors(Sn,wn),Bt.subVectors(An,Sn),rn.subVectors(wn,An);let t=[0,-zt.z,zt.y,0,-Bt.z,Bt.y,0,-rn.z,rn.y,zt.z,0,-zt.x,Bt.z,0,-Bt.x,rn.z,0,-rn.x,-zt.y,zt.x,0,-Bt.y,Bt.x,0,-rn.y,rn.x,0];return!zs(t,wn,Sn,An,Pi)||(t=[1,0,0,0,1,0,0,0,1],!zs(t,wn,Sn,An,Pi))?!1:(Ii.crossVectors(zt,Bt),t=[Ii.x,Ii.y,Ii.z],zs(t,wn,Sn,An,Pi))}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,ft).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(ft).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()?this:(Mt[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),Mt[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),Mt[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),Mt[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),Mt[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),Mt[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),Mt[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),Mt[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(Mt),this)}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(e){return this.min.fromArray(e.min),this.max.fromArray(e.max),this}},Mt=[new O,new O,new O,new O,new O,new O,new O,new O],ft=new O,Ci=new lt,wn=new O,Sn=new O,An=new O,zt=new O,Bt=new O,rn=new O,ti=new O,Pi=new O,Ii=new O,on=new O;function zs(i,e,t,n,s){for(let r=0,o=i.length-3;r<=o;r+=3){on.fromArray(i,r);let c=s.x*Math.abs(on.x)+s.y*Math.abs(on.y)+s.z*Math.abs(on.z),l=e.dot(on),a=t.dot(on),u=n.dot(on);if(Math.max(-Math.max(l,a,u),Math.min(l,a,u))>c)return!1}return!0}var Ml=new lt,ni=new O,Bs=new O,qi=class{constructor(e=new O,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){let n=this.center;t!==void 0?n.copy(t):Ml.setFromPoints(e).getCenter(n);let s=0;for(let r=0,o=e.length;r<o;r++)s=Math.max(s,n.distanceToSquared(e[r]));return this.radius=Math.sqrt(s),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){let t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){let n=this.center.distanceToSquared(e);return t.copy(e),n>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius=this.radius*e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;ni.subVectors(e,this.center);let t=ni.lengthSq();if(t>this.radius*this.radius){let n=Math.sqrt(t),s=(n-this.radius)*.5;this.center.addScaledVector(ni,s/n),this.radius+=s}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(Bs.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(ni.copy(e.center).add(Bs)),this.expandByPoint(ni.copy(e.center).sub(Bs))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(e){return this.radius=e.radius,this.center.fromArray(e.center),this}},wt=new O,Vs=new O,Li=new O,Vt=new O,Gs=new O,Di=new O,Hs=new O,Wi=class{constructor(e=new O,t=new O(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,wt)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);let n=t.dot(this.direction);return n<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){let t=wt.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(wt.copy(this.origin).addScaledVector(this.direction,t),wt.distanceToSquared(e))}distanceSqToSegment(e,t,n,s){Vs.copy(e).add(t).multiplyScalar(.5),Li.copy(t).sub(e).normalize(),Vt.copy(this.origin).sub(Vs);let r=e.distanceTo(t)*.5,o=-this.direction.dot(Li),c=Vt.dot(this.direction),l=-Vt.dot(Li),a=Vt.lengthSq(),u=Math.abs(1-o*o),h,f,d,p;if(u>0)if(h=o*l-c,f=o*c-l,p=r*u,h>=0)if(f>=-p)if(f<=p){let x=1/u;h*=x,f*=x,d=h*(h+o*f+2*c)+f*(o*h+f+2*l)+a}else f=r,h=Math.max(0,-(o*f+c)),d=-h*h+f*(f+2*l)+a;else f=-r,h=Math.max(0,-(o*f+c)),d=-h*h+f*(f+2*l)+a;else f<=-p?(h=Math.max(0,-(-o*r+c)),f=h>0?-r:Math.min(Math.max(-r,-l),r),d=-h*h+f*(f+2*l)+a):f<=p?(h=0,f=Math.min(Math.max(-r,-l),r),d=f*(f+2*l)+a):(h=Math.max(0,-(o*r+c)),f=h>0?r:Math.min(Math.max(-r,-l),r),d=-h*h+f*(f+2*l)+a);else f=o>0?-r:r,h=Math.max(0,-(o*f+c)),d=-h*h+f*(f+2*l)+a;return n&&n.copy(this.origin).addScaledVector(this.direction,h),s&&s.copy(Vs).addScaledVector(Li,f),d}intersectSphere(e,t){wt.subVectors(e.center,this.origin);let n=wt.dot(this.direction),s=wt.dot(wt)-n*n,r=e.radius*e.radius;if(s>r)return null;let o=Math.sqrt(r-s),c=n-o,l=n+o;return l<0?null:c<0?this.at(l,t):this.at(c,t)}intersectsSphere(e){return e.radius<0?!1:this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){let t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;let n=-(this.origin.dot(e.normal)+e.constant)/t;return n>=0?n:null}intersectPlane(e,t){let n=this.distanceToPlane(e);return n===null?null:this.at(n,t)}intersectsPlane(e){let t=e.distanceToPoint(this.origin);return t===0||e.normal.dot(this.direction)*t<0}intersectBox(e,t){let n,s,r,o,c,l,a=1/this.direction.x,u=1/this.direction.y,h=1/this.direction.z,f=this.origin;return a>=0?(n=(e.min.x-f.x)*a,s=(e.max.x-f.x)*a):(n=(e.max.x-f.x)*a,s=(e.min.x-f.x)*a),u>=0?(r=(e.min.y-f.y)*u,o=(e.max.y-f.y)*u):(r=(e.max.y-f.y)*u,o=(e.min.y-f.y)*u),n>o||r>s||((r>n||isNaN(n))&&(n=r),(o<s||isNaN(s))&&(s=o),h>=0?(c=(e.min.z-f.z)*h,l=(e.max.z-f.z)*h):(c=(e.max.z-f.z)*h,l=(e.min.z-f.z)*h),n>l||c>s)||((c>n||n!==n)&&(n=c),(l<s||s!==s)&&(s=l),s<0)?null:this.at(n>=0?n:s,t)}intersectsBox(e){return this.intersectBox(e,wt)!==null}intersectTriangle(e,t,n,s,r){Gs.subVectors(t,e),Di.subVectors(n,e),Hs.crossVectors(Gs,Di);let o=this.direction.dot(Hs),c;if(o>0){if(s)return null;c=1}else if(o<0)c=-1,o=-o;else return null;Vt.subVectors(this.origin,e);let l=c*this.direction.dot(Di.crossVectors(Vt,Di));if(l<0)return null;let a=c*this.direction.dot(Gs.cross(Vt));if(a<0||l+a>o)return null;let u=-c*Vt.dot(Hs);return u<0?null:this.at(u/o,r)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},_e=class i{constructor(e,t,n,s,r,o,c,l,a,u,h,f,d,p,x,_){i.prototype.isMatrix4=!0,this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,n,s,r,o,c,l,a,u,h,f,d,p,x,_)}set(e,t,n,s,r,o,c,l,a,u,h,f,d,p,x,_){let M=this.elements;return M[0]=e,M[4]=t,M[8]=n,M[12]=s,M[1]=r,M[5]=o,M[9]=c,M[13]=l,M[2]=a,M[6]=u,M[10]=h,M[14]=f,M[3]=d,M[7]=p,M[11]=x,M[15]=_,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new i().fromArray(this.elements)}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],t[9]=n[9],t[10]=n[10],t[11]=n[11],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15],this}copyPosition(e){let t=this.elements,n=e.elements;return t[12]=n[12],t[13]=n[13],t[14]=n[14],this}setFromMatrix3(e){let t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,n){return e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this}makeBasis(e,t,n){return this.set(e.x,t.x,n.x,0,e.y,t.y,n.y,0,e.z,t.z,n.z,0,0,0,0,1),this}extractRotation(e){let t=this.elements,n=e.elements,s=1/En.setFromMatrixColumn(e,0).length(),r=1/En.setFromMatrixColumn(e,1).length(),o=1/En.setFromMatrixColumn(e,2).length();return t[0]=n[0]*s,t[1]=n[1]*s,t[2]=n[2]*s,t[3]=0,t[4]=n[4]*r,t[5]=n[5]*r,t[6]=n[6]*r,t[7]=0,t[8]=n[8]*o,t[9]=n[9]*o,t[10]=n[10]*o,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){let t=this.elements,n=e.x,s=e.y,r=e.z,o=Math.cos(n),c=Math.sin(n),l=Math.cos(s),a=Math.sin(s),u=Math.cos(r),h=Math.sin(r);if(e.order==="XYZ"){let f=o*u,d=o*h,p=c*u,x=c*h;t[0]=l*u,t[4]=-l*h,t[8]=a,t[1]=d+p*a,t[5]=f-x*a,t[9]=-c*l,t[2]=x-f*a,t[6]=p+d*a,t[10]=o*l}else if(e.order==="YXZ"){let f=l*u,d=l*h,p=a*u,x=a*h;t[0]=f+x*c,t[4]=p*c-d,t[8]=o*a,t[1]=o*h,t[5]=o*u,t[9]=-c,t[2]=d*c-p,t[6]=x+f*c,t[10]=o*l}else if(e.order==="ZXY"){let f=l*u,d=l*h,p=a*u,x=a*h;t[0]=f-x*c,t[4]=-o*h,t[8]=p+d*c,t[1]=d+p*c,t[5]=o*u,t[9]=x-f*c,t[2]=-o*a,t[6]=c,t[10]=o*l}else if(e.order==="ZYX"){let f=o*u,d=o*h,p=c*u,x=c*h;t[0]=l*u,t[4]=p*a-d,t[8]=f*a+x,t[1]=l*h,t[5]=x*a+f,t[9]=d*a-p,t[2]=-a,t[6]=c*l,t[10]=o*l}else if(e.order==="YZX"){let f=o*l,d=o*a,p=c*l,x=c*a;t[0]=l*u,t[4]=x-f*h,t[8]=p*h+d,t[1]=h,t[5]=o*u,t[9]=-c*u,t[2]=-a*u,t[6]=d*h+p,t[10]=f-x*h}else if(e.order==="XZY"){let f=o*l,d=o*a,p=c*l,x=c*a;t[0]=l*u,t[4]=-h,t[8]=a*u,t[1]=f*h+x,t[5]=o*u,t[9]=d*h-p,t[2]=p*h-d,t[6]=c*u,t[10]=x*h+f}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(wl,e,Sl)}lookAt(e,t,n){let s=this.elements;return Qe.subVectors(e,t),Qe.lengthSq()===0&&(Qe.z=1),Qe.normalize(),Gt.crossVectors(n,Qe),Gt.lengthSq()===0&&(Math.abs(n.z)===1?Qe.x+=1e-4:Qe.z+=1e-4,Qe.normalize(),Gt.crossVectors(n,Qe)),Gt.normalize(),Ni.crossVectors(Qe,Gt),s[0]=Gt.x,s[4]=Ni.x,s[8]=Qe.x,s[1]=Gt.y,s[5]=Ni.y,s[9]=Qe.y,s[2]=Gt.z,s[6]=Ni.z,s[10]=Qe.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,s=t.elements,r=this.elements,o=n[0],c=n[4],l=n[8],a=n[12],u=n[1],h=n[5],f=n[9],d=n[13],p=n[2],x=n[6],_=n[10],M=n[14],T=n[3],I=n[7],S=n[11],g=n[15],y=s[0],A=s[4],b=s[8],v=s[12],E=s[1],m=s[5],w=s[9],R=s[13],C=s[2],L=s[6],D=s[10],U=s[14],V=s[3],F=s[7],P=s[11],N=s[15];return r[0]=o*y+c*E+l*C+a*V,r[4]=o*A+c*m+l*L+a*F,r[8]=o*b+c*w+l*D+a*P,r[12]=o*v+c*R+l*U+a*N,r[1]=u*y+h*E+f*C+d*V,r[5]=u*A+h*m+f*L+d*F,r[9]=u*b+h*w+f*D+d*P,r[13]=u*v+h*R+f*U+d*N,r[2]=p*y+x*E+_*C+M*V,r[6]=p*A+x*m+_*L+M*F,r[10]=p*b+x*w+_*D+M*P,r[14]=p*v+x*R+_*U+M*N,r[3]=T*y+I*E+S*C+g*V,r[7]=T*A+I*m+S*L+g*F,r[11]=T*b+I*w+S*D+g*P,r[15]=T*v+I*R+S*U+g*N,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[4],s=e[8],r=e[12],o=e[1],c=e[5],l=e[9],a=e[13],u=e[2],h=e[6],f=e[10],d=e[14],p=e[3],x=e[7],_=e[11],M=e[15];return p*(+r*l*h-s*a*h-r*c*f+n*a*f+s*c*d-n*l*d)+x*(+t*l*d-t*a*f+r*o*f-s*o*d+s*a*u-r*l*u)+_*(+t*a*h-t*c*d-r*o*h+n*o*d+r*c*u-n*a*u)+M*(-s*c*u-t*l*h+t*c*f+s*o*h-n*o*f+n*l*u)}transpose(){let e=this.elements,t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,n){let s=this.elements;return e.isVector3?(s[12]=e.x,s[13]=e.y,s[14]=e.z):(s[12]=e,s[13]=t,s[14]=n),this}invert(){let e=this.elements,t=e[0],n=e[1],s=e[2],r=e[3],o=e[4],c=e[5],l=e[6],a=e[7],u=e[8],h=e[9],f=e[10],d=e[11],p=e[12],x=e[13],_=e[14],M=e[15],T=h*_*a-x*f*a+x*l*d-c*_*d-h*l*M+c*f*M,I=p*f*a-u*_*a-p*l*d+o*_*d+u*l*M-o*f*M,S=u*x*a-p*h*a+p*c*d-o*x*d-u*c*M+o*h*M,g=p*h*l-u*x*l-p*c*f+o*x*f+u*c*_-o*h*_,y=t*T+n*I+s*S+r*g;if(y===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let A=1/y;return e[0]=T*A,e[1]=(x*f*r-h*_*r-x*s*d+n*_*d+h*s*M-n*f*M)*A,e[2]=(c*_*r-x*l*r+x*s*a-n*_*a-c*s*M+n*l*M)*A,e[3]=(h*l*r-c*f*r-h*s*a+n*f*a+c*s*d-n*l*d)*A,e[4]=I*A,e[5]=(u*_*r-p*f*r+p*s*d-t*_*d-u*s*M+t*f*M)*A,e[6]=(p*l*r-o*_*r-p*s*a+t*_*a+o*s*M-t*l*M)*A,e[7]=(o*f*r-u*l*r+u*s*a-t*f*a-o*s*d+t*l*d)*A,e[8]=S*A,e[9]=(p*h*r-u*x*r-p*n*d+t*x*d+u*n*M-t*h*M)*A,e[10]=(o*x*r-p*c*r+p*n*a-t*x*a-o*n*M+t*c*M)*A,e[11]=(u*c*r-o*h*r-u*n*a+t*h*a+o*n*d-t*c*d)*A,e[12]=g*A,e[13]=(u*x*s-p*h*s+p*n*f-t*x*f-u*n*_+t*h*_)*A,e[14]=(p*c*s-o*x*s-p*n*l+t*x*l+o*n*_-t*c*_)*A,e[15]=(o*h*s-u*c*s+u*n*l-t*h*l-o*n*f+t*c*f)*A,this}scale(e){let t=this.elements,n=e.x,s=e.y,r=e.z;return t[0]*=n,t[4]*=s,t[8]*=r,t[1]*=n,t[5]*=s,t[9]*=r,t[2]*=n,t[6]*=s,t[10]*=r,t[3]*=n,t[7]*=s,t[11]*=r,this}getMaxScaleOnAxis(){let e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],n=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],s=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,n,s))}makeTranslation(e,t,n){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,n,0,0,0,1),this}makeRotationX(e){let t=Math.cos(e),n=Math.sin(e);return this.set(1,0,0,0,0,t,-n,0,0,n,t,0,0,0,0,1),this}makeRotationY(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,0,n,0,0,1,0,0,-n,0,t,0,0,0,0,1),this}makeRotationZ(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,0,n,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){let n=Math.cos(t),s=Math.sin(t),r=1-n,o=e.x,c=e.y,l=e.z,a=r*o,u=r*c;return this.set(a*o+n,a*c-s*l,a*l+s*c,0,a*c+s*l,u*c+n,u*l-s*o,0,a*l-s*c,u*l+s*o,r*l*l+n,0,0,0,0,1),this}makeScale(e,t,n){return this.set(e,0,0,0,0,t,0,0,0,0,n,0,0,0,0,1),this}makeShear(e,t,n,s,r,o){return this.set(1,n,r,0,e,1,o,0,t,s,1,0,0,0,0,1),this}compose(e,t,n){let s=this.elements,r=t._x,o=t._y,c=t._z,l=t._w,a=r+r,u=o+o,h=c+c,f=r*a,d=r*u,p=r*h,x=o*u,_=o*h,M=c*h,T=l*a,I=l*u,S=l*h,g=n.x,y=n.y,A=n.z;return s[0]=(1-(x+M))*g,s[1]=(d+S)*g,s[2]=(p-I)*g,s[3]=0,s[4]=(d-S)*y,s[5]=(1-(f+M))*y,s[6]=(_+T)*y,s[7]=0,s[8]=(p+I)*A,s[9]=(_-T)*A,s[10]=(1-(f+x))*A,s[11]=0,s[12]=e.x,s[13]=e.y,s[14]=e.z,s[15]=1,this}decompose(e,t,n){let s=this.elements,r=En.set(s[0],s[1],s[2]).length(),o=En.set(s[4],s[5],s[6]).length(),c=En.set(s[8],s[9],s[10]).length();this.determinant()<0&&(r=-r),e.x=s[12],e.y=s[13],e.z=s[14],dt.copy(this);let a=1/r,u=1/o,h=1/c;return dt.elements[0]*=a,dt.elements[1]*=a,dt.elements[2]*=a,dt.elements[4]*=u,dt.elements[5]*=u,dt.elements[6]*=u,dt.elements[8]*=h,dt.elements[9]*=h,dt.elements[10]*=h,t.setFromRotationMatrix(dt),n.x=r,n.y=o,n.z=c,this}makePerspective(e,t,n,s,r,o,c=Ln,l=!1){let a=this.elements,u=2*r/(t-e),h=2*r/(n-s),f=(t+e)/(t-e),d=(n+s)/(n-s),p,x;if(l)p=r/(o-r),x=o*r/(o-r);else if(c===Ln)p=-(o+r)/(o-r),x=-2*o*r/(o-r);else if(c===an)p=-o/(o-r),x=-o*r/(o-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+c);return a[0]=u,a[4]=0,a[8]=f,a[12]=0,a[1]=0,a[5]=h,a[9]=d,a[13]=0,a[2]=0,a[6]=0,a[10]=p,a[14]=x,a[3]=0,a[7]=0,a[11]=-1,a[15]=0,this}makeOrthographic(e,t,n,s,r,o,c=Ln,l=!1){let a=this.elements,u=2/(t-e),h=2/(n-s),f=-(t+e)/(t-e),d=-(n+s)/(n-s),p,x;if(l)p=1/(o-r),x=o/(o-r);else if(c===Ln)p=-2/(o-r),x=-(o+r)/(o-r);else if(c===an)p=-1/(o-r),x=-r/(o-r);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+c);return a[0]=u,a[4]=0,a[8]=0,a[12]=f,a[1]=0,a[5]=h,a[9]=0,a[13]=d,a[2]=0,a[6]=0,a[10]=p,a[14]=x,a[3]=0,a[7]=0,a[11]=0,a[15]=1,this}equals(e){let t=this.elements,n=e.elements;for(let s=0;s<16;s++)if(t[s]!==n[s])return!1;return!0}fromArray(e,t=0){for(let n=0;n<16;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e[t+9]=n[9],e[t+10]=n[10],e[t+11]=n[11],e[t+12]=n[12],e[t+13]=n[13],e[t+14]=n[14],e[t+15]=n[15],e}},En=new O,dt=new _e,wl=new O(0,0,0),Sl=new O(1,1,1),Gt=new O,Ni=new O,Qe=new O,uo=new _e,ho=new Ee,ln=class i{constructor(e=0,t=0,n=0,s=i.DEFAULT_ORDER){this.isEuler=!0,this._x=e,this._y=t,this._z=n,this._order=s}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,n,s=this._order){return this._x=e,this._y=t,this._z=n,this._order=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,n=!0){let s=e.elements,r=s[0],o=s[4],c=s[8],l=s[1],a=s[5],u=s[9],h=s[2],f=s[6],d=s[10];switch(t){case"XYZ":this._y=Math.asin(de(c,-1,1)),Math.abs(c)<.9999999?(this._x=Math.atan2(-u,d),this._z=Math.atan2(-o,r)):(this._x=Math.atan2(f,a),this._z=0);break;case"YXZ":this._x=Math.asin(-de(u,-1,1)),Math.abs(u)<.9999999?(this._y=Math.atan2(c,d),this._z=Math.atan2(l,a)):(this._y=Math.atan2(-h,r),this._z=0);break;case"ZXY":this._x=Math.asin(de(f,-1,1)),Math.abs(f)<.9999999?(this._y=Math.atan2(-h,d),this._z=Math.atan2(-o,a)):(this._y=0,this._z=Math.atan2(l,r));break;case"ZYX":this._y=Math.asin(-de(h,-1,1)),Math.abs(h)<.9999999?(this._x=Math.atan2(f,d),this._z=Math.atan2(l,r)):(this._x=0,this._z=Math.atan2(-o,a));break;case"YZX":this._z=Math.asin(de(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-u,a),this._y=Math.atan2(-h,r)):(this._x=0,this._y=Math.atan2(c,d));break;case"XZY":this._z=Math.asin(-de(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(f,a),this._y=Math.atan2(c,r)):(this._x=Math.atan2(-u,d),this._y=0);break;default:console.warn("THREE.Euler: .setFromRotationMatrix() encountered an unknown order: "+t)}return this._order=t,n===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,n){return uo.makeRotationFromQuaternion(e),this.setFromRotationMatrix(uo,t,n)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return ho.setFromEuler(this),this.setFromQuaternion(ho,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};ln.DEFAULT_ORDER="XYZ";var ai=class{constructor(){this.mask=1}set(e){this.mask=(1<<e|0)>>>0}enable(e){this.mask|=1<<e|0}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e|0}disable(e){this.mask&=~(1<<e|0)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return(this.mask&(1<<e|0))!==0}},Al=0,fo=new O,Tn=new Ee,St=new _e,Ui=new O,ii=new O,El=new O,Tl=new Ee,po=new O(1,0,0),mo=new O(0,1,0),go=new O(0,0,1),yo={type:"added"},Rl={type:"removed"},Rn={type:"childadded",child:null},qs={type:"childremoved",child:null},Wt=class i extends Nn{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:Al++}),this.uuid=is(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=i.DEFAULT_UP.clone();let e=new O,t=new ln,n=new Ee,s=new O(1,1,1);function r(){n.setFromEuler(t,!1)}function o(){t.setFromQuaternion(n,void 0,!1)}t._onChange(r),n._onChange(o),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:e},rotation:{configurable:!0,enumerable:!0,value:t},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:s},modelViewMatrix:{value:new _e},normalMatrix:{value:new ue}}),this.matrix=new _e,this.matrixWorld=new _e,this.matrixAutoUpdate=i.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=i.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new ai,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.userData={}}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return Tn.setFromAxisAngle(e,t),this.quaternion.multiply(Tn),this}rotateOnWorldAxis(e,t){return Tn.setFromAxisAngle(e,t),this.quaternion.premultiply(Tn),this}rotateX(e){return this.rotateOnAxis(po,e)}rotateY(e){return this.rotateOnAxis(mo,e)}rotateZ(e){return this.rotateOnAxis(go,e)}translateOnAxis(e,t){return fo.copy(e).applyQuaternion(this.quaternion),this.position.add(fo.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(po,e)}translateY(e){return this.translateOnAxis(mo,e)}translateZ(e){return this.translateOnAxis(go,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(St.copy(this.matrixWorld).invert())}lookAt(e,t,n){e.isVector3?Ui.copy(e):Ui.set(e,t,n);let s=this.parent;this.updateWorldMatrix(!0,!1),ii.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?St.lookAt(ii,Ui,this.up):St.lookAt(Ui,ii,this.up),this.quaternion.setFromRotationMatrix(St),s&&(St.extractRotation(s.matrixWorld),Tn.setFromRotationMatrix(St),this.quaternion.premultiply(Tn.invert()))}add(e){if(arguments.length>1){for(let t=0;t<arguments.length;t++)this.add(arguments[t]);return this}return e===this?(console.error("THREE.Object3D.add: object can't be added as a child of itself.",e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(yo),Rn.child=e,this.dispatchEvent(Rn),Rn.child=null):console.error("THREE.Object3D.add: object not an instance of THREE.Object3D.",e),this)}remove(e){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}let t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(Rl),qs.child=e,this.dispatchEvent(qs),qs.child=null),this}removeFromParent(){let e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),St.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),St.multiply(e.parent.matrixWorld)),e.applyMatrix4(St),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(yo),Rn.child=e,this.dispatchEvent(Rn),Rn.child=null,this}getObjectById(e){return this.getObjectByProperty("id",e)}getObjectByName(e){return this.getObjectByProperty("name",e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let n=0,s=this.children.length;n<s;n++){let o=this.children[n].getObjectByProperty(e,t);if(o!==void 0)return o}}getObjectsByProperty(e,t,n=[]){this[e]===t&&n.push(this);let s=this.children;for(let r=0,o=s.length;r<o;r++)s[r].getObjectsByProperty(e,t,n);return n}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(ii,e,El),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(ii,Tl,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);let t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}traverse(e){e(this);let t=this.children;for(let n=0,s=t.length;n<s;n++)t[n].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);let t=this.children;for(let n=0,s=t.length;n<s;n++)t[n].traverseVisible(e)}traverseAncestors(e){let t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale),this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);let t=this.children;for(let n=0,s=t.length;n<s;n++)t[n].updateMatrixWorld(e)}updateWorldMatrix(e,t){let n=this.parent;if(e===!0&&n!==null&&n.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),t===!0){let s=this.children;for(let r=0,o=s.length;r<o;r++)s[r].updateWorldMatrix(!1,!0)}}toJSON(e){let t=e===void 0||typeof e=="string",n={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let s={};s.uuid=this.uuid,s.type=this.type,this.name!==""&&(s.name=this.name),this.castShadow===!0&&(s.castShadow=!0),this.receiveShadow===!0&&(s.receiveShadow=!0),this.visible===!1&&(s.visible=!1),this.frustumCulled===!1&&(s.frustumCulled=!1),this.renderOrder!==0&&(s.renderOrder=this.renderOrder),Object.keys(this.userData).length>0&&(s.userData=this.userData),s.layers=this.layers.mask,s.matrix=this.matrix.toArray(),s.up=this.up.toArray(),this.matrixAutoUpdate===!1&&(s.matrixAutoUpdate=!1),this.isInstancedMesh&&(s.type="InstancedMesh",s.count=this.count,s.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(s.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(s.type="BatchedMesh",s.perObjectFrustumCulled=this.perObjectFrustumCulled,s.sortObjects=this.sortObjects,s.drawRanges=this._drawRanges,s.reservedRanges=this._reservedRanges,s.geometryInfo=this._geometryInfo.map(c=>({...c,boundingBox:c.boundingBox?c.boundingBox.toJSON():void 0,boundingSphere:c.boundingSphere?c.boundingSphere.toJSON():void 0})),s.instanceInfo=this._instanceInfo.map(c=>({...c})),s.availableInstanceIds=this._availableInstanceIds.slice(),s.availableGeometryIds=this._availableGeometryIds.slice(),s.nextIndexStart=this._nextIndexStart,s.nextVertexStart=this._nextVertexStart,s.geometryCount=this._geometryCount,s.maxInstanceCount=this._maxInstanceCount,s.maxVertexCount=this._maxVertexCount,s.maxIndexCount=this._maxIndexCount,s.geometryInitialized=this._geometryInitialized,s.matricesTexture=this._matricesTexture.toJSON(e),s.indirectTexture=this._indirectTexture.toJSON(e),this._colorsTexture!==null&&(s.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(s.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(s.boundingBox=this.boundingBox.toJSON()));function r(c,l){return c[l.uuid]===void 0&&(c[l.uuid]=l.toJSON(e)),l.uuid}if(this.isScene)this.background&&(this.background.isColor?s.background=this.background.toJSON():this.background.isTexture&&(s.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(s.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){s.geometry=r(e.geometries,this.geometry);let c=this.geometry.parameters;if(c!==void 0&&c.shapes!==void 0){let l=c.shapes;if(Array.isArray(l))for(let a=0,u=l.length;a<u;a++){let h=l[a];r(e.shapes,h)}else r(e.shapes,l)}}if(this.isSkinnedMesh&&(s.bindMode=this.bindMode,s.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(e.skeletons,this.skeleton),s.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let c=[];for(let l=0,a=this.material.length;l<a;l++)c.push(r(e.materials,this.material[l]));s.material=c}else s.material=r(e.materials,this.material);if(this.children.length>0){s.children=[];for(let c=0;c<this.children.length;c++)s.children.push(this.children[c].toJSON(e).object)}if(this.animations.length>0){s.animations=[];for(let c=0;c<this.animations.length;c++){let l=this.animations[c];s.animations.push(r(e.animations,l))}}if(t){let c=o(e.geometries),l=o(e.materials),a=o(e.textures),u=o(e.images),h=o(e.shapes),f=o(e.skeletons),d=o(e.animations),p=o(e.nodes);c.length>0&&(n.geometries=c),l.length>0&&(n.materials=l),a.length>0&&(n.textures=a),u.length>0&&(n.images=u),h.length>0&&(n.shapes=h),f.length>0&&(n.skeletons=f),d.length>0&&(n.animations=d),p.length>0&&(n.nodes=p)}return n.object=s,n;function o(c){let l=[];for(let a in c){let u=c[a];delete u.metadata,l.push(u)}return l}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let n=0;n<e.children.length;n++){let s=e.children[n];this.add(s.clone())}return this}};Wt.DEFAULT_UP=new O(0,1,0);Wt.DEFAULT_MATRIX_AUTO_UPDATE=!0;Wt.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var pt=new O,At=new O,Ws=new O,Et=new O,Cn=new O,Pn=new O,xo=new O,Xs=new O,js=new O,$s=new O,Ys=new On,Ks=new On,Js=new On,li=class i{constructor(e=new O,t=new O,n=new O){this.a=e,this.b=t,this.c=n}static getNormal(e,t,n,s){s.subVectors(n,t),pt.subVectors(e,t),s.cross(pt);let r=s.lengthSq();return r>0?s.multiplyScalar(1/Math.sqrt(r)):s.set(0,0,0)}static getBarycoord(e,t,n,s,r){pt.subVectors(s,t),At.subVectors(n,t),Ws.subVectors(e,t);let o=pt.dot(pt),c=pt.dot(At),l=pt.dot(Ws),a=At.dot(At),u=At.dot(Ws),h=o*a-c*c;if(h===0)return r.set(0,0,0),null;let f=1/h,d=(a*l-c*u)*f,p=(o*u-c*l)*f;return r.set(1-d-p,p,d)}static containsPoint(e,t,n,s){return this.getBarycoord(e,t,n,s,Et)===null?!1:Et.x>=0&&Et.y>=0&&Et.x+Et.y<=1}static getInterpolation(e,t,n,s,r,o,c,l){return this.getBarycoord(e,t,n,s,Et)===null?(l.x=0,l.y=0,"z"in l&&(l.z=0),"w"in l&&(l.w=0),null):(l.setScalar(0),l.addScaledVector(r,Et.x),l.addScaledVector(o,Et.y),l.addScaledVector(c,Et.z),l)}static getInterpolatedAttribute(e,t,n,s,r,o){return Ys.setScalar(0),Ks.setScalar(0),Js.setScalar(0),Ys.fromBufferAttribute(e,t),Ks.fromBufferAttribute(e,n),Js.fromBufferAttribute(e,s),o.setScalar(0),o.addScaledVector(Ys,r.x),o.addScaledVector(Ks,r.y),o.addScaledVector(Js,r.z),o}static isFrontFacing(e,t,n,s){return pt.subVectors(n,t),At.subVectors(e,t),pt.cross(At).dot(s)<0}set(e,t,n){return this.a.copy(e),this.b.copy(t),this.c.copy(n),this}setFromPointsAndIndices(e,t,n,s){return this.a.copy(e[t]),this.b.copy(e[n]),this.c.copy(e[s]),this}setFromAttributeAndIndices(e,t,n,s){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,n),this.c.fromBufferAttribute(e,s),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return pt.subVectors(this.c,this.b),At.subVectors(this.a,this.b),pt.cross(At).length()*.5}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(e){return i.getNormal(this.a,this.b,this.c,e)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(e,t){return i.getBarycoord(e,this.a,this.b,this.c,t)}getInterpolation(e,t,n,s,r){return i.getInterpolation(e,this.a,this.b,this.c,t,n,s,r)}containsPoint(e){return i.containsPoint(e,this.a,this.b,this.c)}isFrontFacing(e){return i.isFrontFacing(this.a,this.b,this.c,e)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){let n=this.a,s=this.b,r=this.c,o,c;Cn.subVectors(s,n),Pn.subVectors(r,n),Xs.subVectors(e,n);let l=Cn.dot(Xs),a=Pn.dot(Xs);if(l<=0&&a<=0)return t.copy(n);js.subVectors(e,s);let u=Cn.dot(js),h=Pn.dot(js);if(u>=0&&h<=u)return t.copy(s);let f=l*h-u*a;if(f<=0&&l>=0&&u<=0)return o=l/(l-u),t.copy(n).addScaledVector(Cn,o);$s.subVectors(e,r);let d=Cn.dot($s),p=Pn.dot($s);if(p>=0&&d<=p)return t.copy(r);let x=d*a-l*p;if(x<=0&&a>=0&&p<=0)return c=a/(a-p),t.copy(n).addScaledVector(Pn,c);let _=u*p-d*h;if(_<=0&&h-u>=0&&d-p>=0)return xo.subVectors(r,s),c=(h-u)/(h-u+(d-p)),t.copy(s).addScaledVector(xo,c);let M=1/(_+x+f);return o=x*M,c=f*M,t.copy(n).addScaledVector(Cn,o).addScaledVector(Pn,c)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}},Co={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},Ht={h:0,s:0,l:0},Oi={h:0,s:0,l:0};function Zs(i,e,t){return t<0&&(t+=1),t>1&&(t-=1),t<1/6?i+(e-i)*6*t:t<1/2?e:t<2/3?i+(e-i)*6*(2/3-t):i}var Le=class{constructor(e,t,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,n)}set(e,t,n){if(t===void 0&&n===void 0){let s=e;s&&s.isColor?this.copy(s):typeof s=="number"?this.setHex(s):typeof s=="string"&&this.setStyle(s)}else this.setRGB(e,t,n);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=at){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,ot.colorSpaceToWorking(this,t),this}setRGB(e,t,n,s=ot.workingColorSpace){return this.r=e,this.g=t,this.b=n,ot.colorSpaceToWorking(this,s),this}setHSL(e,t,n,s=ot.workingColorSpace){if(e=xl(e,1),t=de(t,0,1),n=de(n,0,1),t===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+t):n+t-n*t,o=2*n-r;this.r=Zs(o,r,e+1/3),this.g=Zs(o,r,e),this.b=Zs(o,r,e-1/3)}return ot.colorSpaceToWorking(this,s),this}setStyle(e,t=at){function n(r){r!==void 0&&parseFloat(r)<1&&console.warn("THREE.Color: Alpha component of "+e+" will be ignored.")}let s;if(s=/^(\w+)\(([^\)]*)\)/.exec(e)){let r,o=s[1],c=s[2];switch(o){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(c))return n(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,t);if(r=/^\s*(\d+)\%\s*,\s*(\d+)\%\s*,\s*(\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(c))return n(r[4]),this.setRGB(Math.min(100,parseInt(r[1],10))/100,Math.min(100,parseInt(r[2],10))/100,Math.min(100,parseInt(r[3],10))/100,t);break;case"hsl":case"hsla":if(r=/^\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\%\s*,\s*(\d*\.?\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(c))return n(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,t);break;default:console.warn("THREE.Color: Unknown color model "+e)}}else if(s=/^\#([A-Fa-f\d]+)$/.exec(e)){let r=s[1],o=r.length;if(o===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,t);if(o===6)return this.setHex(parseInt(r,16),t);console.warn("THREE.Color: Invalid hex color "+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=at){let n=Co[e.toLowerCase()];return n!==void 0?this.setHex(n,t):console.warn("THREE.Color: Unknown color "+e),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=Rt(e.r),this.g=Rt(e.g),this.b=Rt(e.b),this}copyLinearToSRGB(e){return this.r=Dn(e.r),this.g=Dn(e.g),this.b=Dn(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=at){return ot.workingToColorSpace(qe.copy(this),e),Math.round(de(qe.r*255,0,255))*65536+Math.round(de(qe.g*255,0,255))*256+Math.round(de(qe.b*255,0,255))}getHexString(e=at){return("000000"+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=ot.workingColorSpace){ot.workingToColorSpace(qe.copy(this),t);let n=qe.r,s=qe.g,r=qe.b,o=Math.max(n,s,r),c=Math.min(n,s,r),l,a,u=(c+o)/2;if(c===o)l=0,a=0;else{let h=o-c;switch(a=u<=.5?h/(o+c):h/(2-o-c),o){case n:l=(s-r)/h+(s<r?6:0);break;case s:l=(r-n)/h+2;break;case r:l=(n-s)/h+4;break}l/=6}return e.h=l,e.s=a,e.l=u,e}getRGB(e,t=ot.workingColorSpace){return ot.workingToColorSpace(qe.copy(this),t),e.r=qe.r,e.g=qe.g,e.b=qe.b,e}getStyle(e=at){ot.workingToColorSpace(qe.copy(this),e);let t=qe.r,n=qe.g,s=qe.b;return e!==at?`color(${e} ${t.toFixed(3)} ${n.toFixed(3)} ${s.toFixed(3)})`:`rgb(${Math.round(t*255)},${Math.round(n*255)},${Math.round(s*255)})`}offsetHSL(e,t,n){return this.getHSL(Ht),this.setHSL(Ht.h+e,Ht.s+t,Ht.l+n)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,n){return this.r=e.r+(t.r-e.r)*n,this.g=e.g+(t.g-e.g)*n,this.b=e.b+(t.b-e.b)*n,this}lerpHSL(e,t){this.getHSL(Ht),e.getHSL(Oi);let n=Ns(Ht.h,Oi.h,t),s=Ns(Ht.s,Oi.s,t),r=Ns(Ht.l,Oi.l,t);return this.setHSL(n,s,r),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){let t=this.r,n=this.g,s=this.b,r=e.elements;return this.r=r[0]*t+r[3]*n+r[6]*s,this.g=r[1]*t+r[4]*n+r[7]*s,this.b=r[2]*t+r[5]*n+r[8]*s,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},qe=new Le;Le.NAMES=Co;var Tt=Cl();function Cl(){let i=new ArrayBuffer(4),e=new Float32Array(i),t=new Uint32Array(i),n=new Uint32Array(512),s=new Uint32Array(512);for(let l=0;l<256;++l){let a=l-127;a<-27?(n[l]=0,n[l|256]=32768,s[l]=24,s[l|256]=24):a<-14?(n[l]=1024>>-a-14,n[l|256]=1024>>-a-14|32768,s[l]=-a-1,s[l|256]=-a-1):a<=15?(n[l]=a+15<<10,n[l|256]=a+15<<10|32768,s[l]=13,s[l|256]=13):a<128?(n[l]=31744,n[l|256]=64512,s[l]=24,s[l|256]=24):(n[l]=31744,n[l|256]=64512,s[l]=13,s[l|256]=13)}let r=new Uint32Array(2048),o=new Uint32Array(64),c=new Uint32Array(64);for(let l=1;l<1024;++l){let a=l<<13,u=0;for(;(a&8388608)===0;)a<<=1,u-=8388608;a&=-8388609,u+=947912704,r[l]=a|u}for(let l=1024;l<2048;++l)r[l]=939524096+(l-1024<<13);for(let l=1;l<31;++l)o[l]=l<<23;o[31]=1199570944,o[32]=2147483648;for(let l=33;l<63;++l)o[l]=2147483648+(l-32<<23);o[63]=3347054592;for(let l=1;l<64;++l)l!==32&&(c[l]=1024);return{floatView:e,uint32View:t,baseTable:n,shiftTable:s,mantissaTable:r,exponentTable:o,offsetTable:c}}function Pl(i){Math.abs(i)>65504&&console.warn("THREE.DataUtils.toHalfFloat(): Value out of range."),i=de(i,-65504,65504),Tt.floatView[0]=i;let e=Tt.uint32View[0],t=e>>23&511;return Tt.baseTable[t]+((e&8388607)>>Tt.shiftTable[t])}function Il(i){let e=i>>10;return Tt.uint32View[0]=Tt.mantissaTable[Tt.offsetTable[e]+(i&1023)]+Tt.exponentTable[e],Tt.floatView[0]}var Fn=class{static toHalfFloat(e){return Pl(e)}static fromHalfFloat(e){return Il(e)}},Ie=new O,Fi=new Ue,Ll=0,Ct=class{constructor(e,t,n=!1){if(Array.isArray(e))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:Ll++}),this.name="",this.array=e,this.itemSize=t,this.count=e!==void 0?e.length/t:0,this.normalized=n,this.usage=ar,this.updateRanges=[],this.gpuType=Eo,this.version=0}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this}copyAt(e,t,n){e*=this.itemSize,n*=t.itemSize;for(let s=0,r=this.itemSize;s<r;s++)this.array[e+s]=t.array[n+s];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,n=this.count;t<n;t++)Fi.fromBufferAttribute(this,t),Fi.applyMatrix3(e),this.setXY(t,Fi.x,Fi.y);else if(this.itemSize===3)for(let t=0,n=this.count;t<n;t++)Ie.fromBufferAttribute(this,t),Ie.applyMatrix3(e),this.setXYZ(t,Ie.x,Ie.y,Ie.z);return this}applyMatrix4(e){for(let t=0,n=this.count;t<n;t++)Ie.fromBufferAttribute(this,t),Ie.applyMatrix4(e),this.setXYZ(t,Ie.x,Ie.y,Ie.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)Ie.fromBufferAttribute(this,t),Ie.applyNormalMatrix(e),this.setXYZ(t,Ie.x,Ie.y,Ie.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)Ie.fromBufferAttribute(this,t),Ie.transformDirection(e),this.setXYZ(t,Ie.x,Ie.y,Ie.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let n=this.array[e*this.itemSize+t];return this.normalized&&(n=ei(n,this.array)),n}setComponent(e,t,n){return this.normalized&&(n=Ke(n,this.array)),this.array[e*this.itemSize+t]=n,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=ei(t,this.array)),t}setX(e,t){return this.normalized&&(t=Ke(t,this.array)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=ei(t,this.array)),t}setY(e,t){return this.normalized&&(t=Ke(t,this.array)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=ei(t,this.array)),t}setZ(e,t){return this.normalized&&(t=Ke(t,this.array)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=ei(t,this.array)),t}setW(e,t){return this.normalized&&(t=Ke(t,this.array)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,n){return e*=this.itemSize,this.normalized&&(t=Ke(t,this.array),n=Ke(n,this.array)),this.array[e+0]=t,this.array[e+1]=n,this}setXYZ(e,t,n,s){return e*=this.itemSize,this.normalized&&(t=Ke(t,this.array),n=Ke(n,this.array),s=Ke(s,this.array)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=s,this}setXYZW(e,t,n,s,r){return e*=this.itemSize,this.normalized&&(t=Ke(t,this.array),n=Ke(n,this.array),s=Ke(s,this.array),r=Ke(r,this.array)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=s,this.array[e+3]=r,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return this.name!==""&&(e.name=this.name),this.usage!==ar&&(e.usage=this.usage),e}};var Xi=class extends Ct{constructor(e,t,n){super(new Uint16Array(e),t,n)}};var ji=class extends Ct{constructor(e,t,n){super(new Uint32Array(e),t,n)}};var vt=class extends Ct{constructor(e,t,n){super(new Float32Array(e),t,n)}},Dl=0,rt=new _e,Qs=new Wt,In=new O,et=new lt,si=new lt,ke=new O,ci=class i extends Nn{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:Dl++}),this.uuid=is(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={}}getIndex(){return this.index}setIndex(e){return Array.isArray(e)?this.index=new(Ro(e)?ji:Xi)(e,1):this.index=e,this}setIndirect(e){return this.indirect=e,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,n=0){this.groups.push({start:e,count:t,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){let t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let r=new ue().getNormalMatrix(e);n.applyNormalMatrix(r),n.needsUpdate=!0}let s=this.attributes.tangent;return s!==void 0&&(s.transformDirection(e),s.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this}applyQuaternion(e){return rt.makeRotationFromQuaternion(e),this.applyMatrix4(rt),this}rotateX(e){return rt.makeRotationX(e),this.applyMatrix4(rt),this}rotateY(e){return rt.makeRotationY(e),this.applyMatrix4(rt),this}rotateZ(e){return rt.makeRotationZ(e),this.applyMatrix4(rt),this}translate(e,t,n){return rt.makeTranslation(e,t,n),this.applyMatrix4(rt),this}scale(e,t,n){return rt.makeScale(e,t,n),this.applyMatrix4(rt),this}lookAt(e){return Qs.lookAt(e),Qs.updateMatrix(),this.applyMatrix4(Qs.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(In).negate(),this.translate(In.x,In.y,In.z),this}setFromPoints(e){let t=this.getAttribute("position");if(t===void 0){let n=[];for(let s=0,r=e.length;s<r;s++){let o=e[s];n.push(o.x,o.y,o.z||0)}this.setAttribute("position",new vt(n,3))}else{let n=Math.min(e.length,t.count);for(let s=0;s<n;s++){let r=e[s];t.setXYZ(s,r.x,r.y,r.z||0)}e.length>t.count&&console.warn("THREE.BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new lt);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new O(-1/0,-1/0,-1/0),new O(1/0,1/0,1/0));return}if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let n=0,s=t.length;n<s;n++){let r=t[n];et.setFromBufferAttribute(r),this.morphTargetsRelative?(ke.addVectors(this.boundingBox.min,et.min),this.boundingBox.expandByPoint(ke),ke.addVectors(this.boundingBox.max,et.max),this.boundingBox.expandByPoint(ke)):(this.boundingBox.expandByPoint(et.min),this.boundingBox.expandByPoint(et.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&console.error('THREE.BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new qi);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new O,1/0);return}if(e){let n=this.boundingSphere.center;if(et.setFromBufferAttribute(e),t)for(let r=0,o=t.length;r<o;r++){let c=t[r];si.setFromBufferAttribute(c),this.morphTargetsRelative?(ke.addVectors(et.min,si.min),et.expandByPoint(ke),ke.addVectors(et.max,si.max),et.expandByPoint(ke)):(et.expandByPoint(si.min),et.expandByPoint(si.max))}et.getCenter(n);let s=0;for(let r=0,o=e.count;r<o;r++)ke.fromBufferAttribute(e,r),s=Math.max(s,n.distanceToSquared(ke));if(t)for(let r=0,o=t.length;r<o;r++){let c=t[r],l=this.morphTargetsRelative;for(let a=0,u=c.count;a<u;a++)ke.fromBufferAttribute(c,a),l&&(In.fromBufferAttribute(e,a),ke.add(In)),s=Math.max(s,n.distanceToSquared(ke))}this.boundingSphere.radius=Math.sqrt(s),isNaN(this.boundingSphere.radius)&&console.error('THREE.BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0){console.error("THREE.BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let n=t.position,s=t.normal,r=t.uv;this.hasAttribute("tangent")===!1&&this.setAttribute("tangent",new Ct(new Float32Array(4*n.count),4));let o=this.getAttribute("tangent"),c=[],l=[];for(let b=0;b<n.count;b++)c[b]=new O,l[b]=new O;let a=new O,u=new O,h=new O,f=new Ue,d=new Ue,p=new Ue,x=new O,_=new O;function M(b,v,E){a.fromBufferAttribute(n,b),u.fromBufferAttribute(n,v),h.fromBufferAttribute(n,E),f.fromBufferAttribute(r,b),d.fromBufferAttribute(r,v),p.fromBufferAttribute(r,E),u.sub(a),h.sub(a),d.sub(f),p.sub(f);let m=1/(d.x*p.y-p.x*d.y);isFinite(m)&&(x.copy(u).multiplyScalar(p.y).addScaledVector(h,-d.y).multiplyScalar(m),_.copy(h).multiplyScalar(d.x).addScaledVector(u,-p.x).multiplyScalar(m),c[b].add(x),c[v].add(x),c[E].add(x),l[b].add(_),l[v].add(_),l[E].add(_))}let T=this.groups;T.length===0&&(T=[{start:0,count:e.count}]);for(let b=0,v=T.length;b<v;++b){let E=T[b],m=E.start,w=E.count;for(let R=m,C=m+w;R<C;R+=3)M(e.getX(R+0),e.getX(R+1),e.getX(R+2))}let I=new O,S=new O,g=new O,y=new O;function A(b){g.fromBufferAttribute(s,b),y.copy(g);let v=c[b];I.copy(v),I.sub(g.multiplyScalar(g.dot(v))).normalize(),S.crossVectors(y,v);let m=S.dot(l[b])<0?-1:1;o.setXYZW(b,I.x,I.y,I.z,m)}for(let b=0,v=T.length;b<v;++b){let E=T[b],m=E.start,w=E.count;for(let R=m,C=m+w;R<C;R+=3)A(e.getX(R+0)),A(e.getX(R+1)),A(e.getX(R+2))}}computeVertexNormals(){let e=this.index,t=this.getAttribute("position");if(t!==void 0){let n=this.getAttribute("normal");if(n===void 0)n=new Ct(new Float32Array(t.count*3),3),this.setAttribute("normal",n);else for(let f=0,d=n.count;f<d;f++)n.setXYZ(f,0,0,0);let s=new O,r=new O,o=new O,c=new O,l=new O,a=new O,u=new O,h=new O;if(e)for(let f=0,d=e.count;f<d;f+=3){let p=e.getX(f+0),x=e.getX(f+1),_=e.getX(f+2);s.fromBufferAttribute(t,p),r.fromBufferAttribute(t,x),o.fromBufferAttribute(t,_),u.subVectors(o,r),h.subVectors(s,r),u.cross(h),c.fromBufferAttribute(n,p),l.fromBufferAttribute(n,x),a.fromBufferAttribute(n,_),c.add(u),l.add(u),a.add(u),n.setXYZ(p,c.x,c.y,c.z),n.setXYZ(x,l.x,l.y,l.z),n.setXYZ(_,a.x,a.y,a.z)}else for(let f=0,d=t.count;f<d;f+=3)s.fromBufferAttribute(t,f+0),r.fromBufferAttribute(t,f+1),o.fromBufferAttribute(t,f+2),u.subVectors(o,r),h.subVectors(s,r),u.cross(h),n.setXYZ(f+0,u.x,u.y,u.z),n.setXYZ(f+1,u.x,u.y,u.z),n.setXYZ(f+2,u.x,u.y,u.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let e=this.attributes.normal;for(let t=0,n=e.count;t<n;t++)ke.fromBufferAttribute(e,t),ke.normalize(),e.setXYZ(t,ke.x,ke.y,ke.z)}toNonIndexed(){function e(c,l){let a=c.array,u=c.itemSize,h=c.normalized,f=new a.constructor(l.length*u),d=0,p=0;for(let x=0,_=l.length;x<_;x++){c.isInterleavedBufferAttribute?d=l[x]*c.data.stride+c.offset:d=l[x]*u;for(let M=0;M<u;M++)f[p++]=a[d++]}return new Ct(f,u,h)}if(this.index===null)return console.warn("THREE.BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let t=new i,n=this.index.array,s=this.attributes;for(let c in s){let l=s[c],a=e(l,n);t.setAttribute(c,a)}let r=this.morphAttributes;for(let c in r){let l=[],a=r[c];for(let u=0,h=a.length;u<h;u++){let f=a[u],d=e(f,n);l.push(d)}t.morphAttributes[c]=l}t.morphTargetsRelative=this.morphTargetsRelative;let o=this.groups;for(let c=0,l=o.length;c<l;c++){let a=o[c];t.addGroup(a.start,a.count,a.materialIndex)}return t}toJSON(){let e={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(e.uuid=this.uuid,e.type=this.type,this.name!==""&&(e.name=this.name),Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0){let l=this.parameters;for(let a in l)l[a]!==void 0&&(e[a]=l[a]);return e}e.data={attributes:{}};let t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});let n=this.attributes;for(let l in n){let a=n[l];e.data.attributes[l]=a.toJSON(e.data)}let s={},r=!1;for(let l in this.morphAttributes){let a=this.morphAttributes[l],u=[];for(let h=0,f=a.length;h<f;h++){let d=a[h];u.push(d.toJSON(e.data))}u.length>0&&(s[l]=u,r=!0)}r&&(e.data.morphAttributes=s,e.data.morphTargetsRelative=this.morphTargetsRelative);let o=this.groups;o.length>0&&(e.data.groups=JSON.parse(JSON.stringify(o)));let c=this.boundingSphere;return c!==null&&(e.data.boundingSphere=c.toJSON()),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let t={};this.name=e.name;let n=e.index;n!==null&&this.setIndex(n.clone());let s=e.attributes;for(let a in s){let u=s[a];this.setAttribute(a,u.clone(t))}let r=e.morphAttributes;for(let a in r){let u=[],h=r[a];for(let f=0,d=h.length;f<d;f++)u.push(h[f].clone(t));this.morphAttributes[a]=u}this.morphTargetsRelative=e.morphTargetsRelative;let o=e.groups;for(let a=0,u=o.length;a<u;a++){let h=o[a];this.addGroup(h.start,h.count,h.materialIndex)}let c=e.boundingBox;c!==null&&(this.boundingBox=c.clone());let l=e.boundingSphere;return l!==null&&(this.boundingSphere=l.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this}dispose(){this.dispatchEvent({type:"dispose"})}};var ui=class i extends ci{constructor(e=1,t=1,n=1,s=1,r=1,o=1){super(),this.type="BoxGeometry",this.parameters={width:e,height:t,depth:n,widthSegments:s,heightSegments:r,depthSegments:o};let c=this;s=Math.floor(s),r=Math.floor(r),o=Math.floor(o);let l=[],a=[],u=[],h=[],f=0,d=0;p("z","y","x",-1,-1,n,t,e,o,r,0),p("z","y","x",1,-1,n,t,-e,o,r,1),p("x","z","y",1,1,e,n,t,s,o,2),p("x","z","y",1,-1,e,n,-t,s,o,3),p("x","y","z",1,-1,e,t,n,s,r,4),p("x","y","z",-1,-1,e,t,-n,s,r,5),this.setIndex(l),this.setAttribute("position",new vt(a,3)),this.setAttribute("normal",new vt(u,3)),this.setAttribute("uv",new vt(h,2));function p(x,_,M,T,I,S,g,y,A,b,v){let E=S/A,m=g/b,w=S/2,R=g/2,C=y/2,L=A+1,D=b+1,U=0,V=0,F=new O;for(let P=0;P<D;P++){let N=P*m-R;for(let z=0;z<L;z++){let G=z*E-w;F[x]=G*T,F[_]=N*I,F[M]=C,a.push(F.x,F.y,F.z),F[x]=0,F[_]=0,F[M]=y>0?1:-1,u.push(F.x,F.y,F.z),h.push(z/A),h.push(1-P/b),U+=1}}for(let P=0;P<b;P++)for(let N=0;N<A;N++){let z=f+N+L*P,G=f+N+L*(P+1),q=f+(N+1)+L*(P+1),B=f+(N+1)+L*P;l.push(z,G,B),l.push(G,q,B),V+=6}c.addGroup(d,V,v),d+=V,f+=U}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.width,e.height,e.depth,e.widthSegments,e.heightSegments,e.depthSegments)}};function Po(i){let e={};for(let t in i){e[t]={};for(let n in i[t]){let s=i[t][n];s&&(s.isColor||s.isMatrix3||s.isMatrix4||s.isVector2||s.isVector3||s.isVector4||s.isTexture||s.isQuaternion)?s.isRenderTargetTexture?(console.warn("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),e[t][n]=null):e[t][n]=s.clone():Array.isArray(s)?e[t][n]=s.slice():e[t][n]=s}}return e}function Xe(i){let e={};for(let t=0;t<i.length;t++){let n=Po(i[t]);for(let s in n)e[s]=n[s]}return e}var hi=class extends Wt{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new _e,this.projectionMatrix=new _e,this.projectionMatrixInverse=new _e,this.coordinateSystem=Ln,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorldInverse.copy(this.matrixWorld).invert()}updateWorldMatrix(e,t){super.updateWorldMatrix(e,t),this.matrixWorldInverse.copy(this.matrixWorld).invert()}clone(){return new this.constructor().copy(this)}},qt=new O,vo=new Ue,_o=new Ue,fi=class extends hi{constructor(e=50,t=1,n=.1,s=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=e,this.zoom=1,this.near=n,this.far=s,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){let t=.5*this.getFilmHeight()/e;this.fov=lr*2*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){let e=Math.tan(Ds*.5*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return lr*2*Math.atan(Math.tan(Ds*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,n){qt.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set(qt.x,qt.y).multiplyScalar(-e/qt.z),qt.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(qt.x,qt.y).multiplyScalar(-e/qt.z)}getViewSize(e,t){return this.getViewBounds(e,vo,_o),t.subVectors(_o,vo)}setViewOffset(e,t,n,s,r,o){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=this.near,t=e*Math.tan(Ds*.5*this.fov)/this.zoom,n=2*t,s=this.aspect*n,r=-.5*s,o=this.view;if(this.view!==null&&this.view.enabled){let l=o.fullWidth,a=o.fullHeight;r+=o.offsetX*s/l,t-=o.offsetY*n/a,s*=o.width/l,n*=o.height/a}let c=this.filmOffset;c!==0&&(r+=e*c/this.getFilmWidth()),this.projectionMatrix.makePerspective(r,r+s,t,t-n,e,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}};var Xt=class i extends ci{constructor(e=1,t=32,n=16,s=0,r=Math.PI*2,o=0,c=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:e,widthSegments:t,heightSegments:n,phiStart:s,phiLength:r,thetaStart:o,thetaLength:c},t=Math.max(3,Math.floor(t)),n=Math.max(2,Math.floor(n));let l=Math.min(o+c,Math.PI),a=0,u=[],h=new O,f=new O,d=[],p=[],x=[],_=[];for(let M=0;M<=n;M++){let T=[],I=M/n,S=0;M===0&&o===0?S=.5/t:M===n&&l===Math.PI&&(S=-.5/t);for(let g=0;g<=t;g++){let y=g/t;h.x=-e*Math.cos(s+y*r)*Math.sin(o+I*c),h.y=e*Math.cos(o+I*c),h.z=e*Math.sin(s+y*r)*Math.sin(o+I*c),p.push(h.x,h.y,h.z),f.copy(h).normalize(),x.push(f.x,f.y,f.z),_.push(y+S,1-I),T.push(a++)}u.push(T)}for(let M=0;M<n;M++)for(let T=0;T<t;T++){let I=u[M][T+1],S=u[M][T],g=u[M+1][T],y=u[M+1][T+1];(M!==0||o>0)&&d.push(I,S,y),(M!==n-1||l<Math.PI)&&d.push(S,g,y)}this.setIndex(d),this.setAttribute("position",new vt(p,3)),this.setAttribute("normal",new vt(x,3)),this.setAttribute("uv",new vt(_,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new i(e.radius,e.widthSegments,e.heightSegments,e.phiStart,e.phiLength,e.thetaStart,e.thetaLength)}};function ki(i,e){return!i||i.constructor===e?i:typeof e.BYTES_PER_ELEMENT=="number"?new e(i):Array.prototype.slice.call(i)}function Nl(i){return ArrayBuffer.isView(i)&&!(i instanceof DataView)}var cn=class{constructor(e,t,n,s){this.parameterPositions=e,this._cachedIndex=0,this.resultBuffer=s!==void 0?s:new t.constructor(n),this.sampleValues=t,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(e){let t=this.parameterPositions,n=this._cachedIndex,s=t[n],r=t[n-1];n:{e:{let o;t:{i:if(!(e<s)){for(let c=n+2;;){if(s===void 0){if(e<r)break i;return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===c)break;if(r=s,s=t[++n],e<s)break e}o=t.length;break t}if(!(e>=r)){let c=t[1];e<c&&(n=2,r=c);for(let l=n-2;;){if(r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===l)break;if(s=r,r=t[--n-1],e>=r)break e}o=n,n=0;break t}break n}for(;n<o;){let c=n+o>>>1;e<t[c]?o=c:n=c+1}if(s=t[n],r=t[n-1],r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(s===void 0)return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,r,s)}return this.interpolate_(n,r,e,s)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(e){let t=this.resultBuffer,n=this.sampleValues,s=this.valueSize,r=e*s;for(let o=0;o!==s;++o)t[o]=n[r+o];return t}interpolate_(){throw new Error("call to abstract method")}intervalChanged_(){}},$i=class extends cn{constructor(e,t,n,s){super(e,t,n,s),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:nr,endingEnd:nr}}intervalChanged_(e,t,n){let s=this.parameterPositions,r=e-2,o=e+1,c=s[r],l=s[o];if(c===void 0)switch(this.getSettings_().endingStart){case ir:r=e,c=2*t-n;break;case sr:r=s.length-2,c=t+s[r]-s[r+1];break;default:r=e,c=n}if(l===void 0)switch(this.getSettings_().endingEnd){case ir:o=e,l=2*n-t;break;case sr:o=1,l=n+s[1]-s[0];break;default:o=e-1,l=t}let a=(n-t)*.5,u=this.valueSize;this._weightPrev=a/(t-c),this._weightNext=a/(l-n),this._offsetPrev=r*u,this._offsetNext=o*u}interpolate_(e,t,n,s){let r=this.resultBuffer,o=this.sampleValues,c=this.valueSize,l=e*c,a=l-c,u=this._offsetPrev,h=this._offsetNext,f=this._weightPrev,d=this._weightNext,p=(n-t)/(s-t),x=p*p,_=x*p,M=-f*_+2*f*x-f*p,T=(1+f)*_+(-1.5-2*f)*x+(-.5+f)*p+1,I=(-1-d)*_+(1.5+d)*x+.5*p,S=d*_-d*x;for(let g=0;g!==c;++g)r[g]=M*o[u+g]+T*o[a+g]+I*o[l+g]+S*o[h+g];return r}},Yi=class extends cn{constructor(e,t,n,s){super(e,t,n,s)}interpolate_(e,t,n,s){let r=this.resultBuffer,o=this.sampleValues,c=this.valueSize,l=e*c,a=l-c,u=(n-t)/(s-t),h=1-u;for(let f=0;f!==c;++f)r[f]=o[a+f]*h+o[l+f]*u;return r}},Ki=class extends cn{constructor(e,t,n,s){super(e,t,n,s)}interpolate_(e){return this.copySampleValue_(e-1)}},tt=class{constructor(e,t,n,s){if(e===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(t===void 0||t.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+e);this.name=e,this.times=ki(t,this.TimeBufferType),this.values=ki(n,this.ValueBufferType),this.setInterpolation(s||this.DefaultInterpolation)}static toJSON(e){let t=e.constructor,n;if(t.toJSON!==this.toJSON)n=t.toJSON(e);else{n={name:e.name,times:ki(e.times,Array),values:ki(e.values,Array)};let s=e.getInterpolation();s!==e.DefaultInterpolation&&(n.interpolation=s)}return n.type=e.ValueTypeName,n}InterpolantFactoryMethodDiscrete(e){return new Ki(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodLinear(e){return new Yi(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodSmooth(e){return new $i(this.times,this.values,this.getValueSize(),e)}setInterpolation(e){let t;switch(e){case oi:t=this.InterpolantFactoryMethodDiscrete;break;case Vi:t=this.InterpolantFactoryMethodLinear;break;case zi:t=this.InterpolantFactoryMethodSmooth;break}if(t===void 0){let n="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(e!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(n);return console.warn("THREE.KeyframeTrack:",n),this}return this.createInterpolant=t,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return oi;case this.InterpolantFactoryMethodLinear:return Vi;case this.InterpolantFactoryMethodSmooth:return zi}}getValueSize(){return this.values.length/this.times.length}shift(e){if(e!==0){let t=this.times;for(let n=0,s=t.length;n!==s;++n)t[n]+=e}return this}scale(e){if(e!==1){let t=this.times;for(let n=0,s=t.length;n!==s;++n)t[n]*=e}return this}trim(e,t){let n=this.times,s=n.length,r=0,o=s-1;for(;r!==s&&n[r]<e;)++r;for(;o!==-1&&n[o]>t;)--o;if(++o,r!==0||o!==s){r>=o&&(o=Math.max(o,1),r=o-1);let c=this.getValueSize();this.times=n.slice(r,o),this.values=this.values.slice(r*c,o*c)}return this}validate(){let e=!0,t=this.getValueSize();t-Math.floor(t)!==0&&(console.error("THREE.KeyframeTrack: Invalid value size in track.",this),e=!1);let n=this.times,s=this.values,r=n.length;r===0&&(console.error("THREE.KeyframeTrack: Track is empty.",this),e=!1);let o=null;for(let c=0;c!==r;c++){let l=n[c];if(typeof l=="number"&&isNaN(l)){console.error("THREE.KeyframeTrack: Time is not a valid number.",this,c,l),e=!1;break}if(o!==null&&o>l){console.error("THREE.KeyframeTrack: Out of order keys.",this,c,l,o),e=!1;break}o=l}if(s!==void 0&&Nl(s))for(let c=0,l=s.length;c!==l;++c){let a=s[c];if(isNaN(a)){console.error("THREE.KeyframeTrack: Value is not a valid number.",this,c,a),e=!1;break}}return e}optimize(){let e=this.times.slice(),t=this.values.slice(),n=this.getValueSize(),s=this.getInterpolation()===zi,r=e.length-1,o=1;for(let c=1;c<r;++c){let l=!1,a=e[c],u=e[c+1];if(a!==u&&(c!==1||a!==e[0]))if(s)l=!0;else{let h=c*n,f=h-n,d=h+n;for(let p=0;p!==n;++p){let x=t[h+p];if(x!==t[f+p]||x!==t[d+p]){l=!0;break}}}if(l){if(c!==o){e[o]=e[c];let h=c*n,f=o*n;for(let d=0;d!==n;++d)t[f+d]=t[h+d]}++o}}if(r>0){e[o]=e[r];for(let c=r*n,l=o*n,a=0;a!==n;++a)t[l+a]=t[c+a];++o}return o!==e.length?(this.times=e.slice(0,o),this.values=t.slice(0,o*n)):(this.times=e,this.values=t),this}clone(){let e=this.times.slice(),t=this.values.slice(),n=this.constructor,s=new n(this.name,e,t);return s.createInterpolant=this.createInterpolant,s}};tt.prototype.ValueTypeName="";tt.prototype.TimeBufferType=Float32Array;tt.prototype.ValueBufferType=Float32Array;tt.prototype.DefaultInterpolation=Vi;var jt=class extends tt{constructor(e,t,n){super(e,t,n)}};jt.prototype.ValueTypeName="bool";jt.prototype.ValueBufferType=Array;jt.prototype.DefaultInterpolation=oi;jt.prototype.InterpolantFactoryMethodLinear=void 0;jt.prototype.InterpolantFactoryMethodSmooth=void 0;var Ji=class extends tt{constructor(e,t,n,s){super(e,t,n,s)}};Ji.prototype.ValueTypeName="color";var Zi=class extends tt{constructor(e,t,n,s){super(e,t,n,s)}};Zi.prototype.ValueTypeName="number";var Qi=class extends cn{constructor(e,t,n,s){super(e,t,n,s)}interpolate_(e,t,n,s){let r=this.resultBuffer,o=this.sampleValues,c=this.valueSize,l=(n-t)/(s-t),a=e*c;for(let u=a+c;a!==u;a+=4)Ee.slerpFlat(r,0,o,a-c,o,a,l);return r}},di=class extends tt{constructor(e,t,n,s){super(e,t,n,s)}InterpolantFactoryMethodLinear(e){return new Qi(this.times,this.values,this.getValueSize(),e)}};di.prototype.ValueTypeName="quaternion";di.prototype.InterpolantFactoryMethodSmooth=void 0;var $t=class extends tt{constructor(e,t,n){super(e,t,n)}};$t.prototype.ValueTypeName="string";$t.prototype.ValueBufferType=Array;$t.prototype.DefaultInterpolation=oi;$t.prototype.InterpolantFactoryMethodLinear=void 0;$t.prototype.InterpolantFactoryMethodSmooth=void 0;var es=class extends tt{constructor(e,t,n,s){super(e,t,n,s)}};es.prototype.ValueTypeName="vector";var ts=class{constructor(e,t,n){let s=this,r=!1,o=0,c=0,l,a=[];this.onStart=void 0,this.onLoad=e,this.onProgress=t,this.onError=n,this.abortController=new AbortController,this.itemStart=function(u){c++,r===!1&&s.onStart!==void 0&&s.onStart(u,o,c),r=!0},this.itemEnd=function(u){o++,s.onProgress!==void 0&&s.onProgress(u,o,c),o===c&&(r=!1,s.onLoad!==void 0&&s.onLoad())},this.itemError=function(u){s.onError!==void 0&&s.onError(u)},this.resolveURL=function(u){return l?l(u):u},this.setURLModifier=function(u){return l=u,this},this.addHandler=function(u,h){return a.push(u,h),this},this.removeHandler=function(u){let h=a.indexOf(u);return h!==-1&&a.splice(h,2),this},this.getHandler=function(u){for(let h=0,f=a.length;h<f;h+=2){let d=a[h],p=a[h+1];if(d.global&&(d.lastIndex=0),d.test(u))return p}return null},this.abort=function(){return this.abortController.abort(),this.abortController=new AbortController,this}}},Io=new ts,ns=class{constructor(e){this.manager=e!==void 0?e:Io,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={}}load(){}loadAsync(e,t){let n=this;return new Promise(function(s,r){n.load(e,s,t,r)})}parse(){}setCrossOrigin(e){return this.crossOrigin=e,this}setWithCredentials(e){return this.withCredentials=e,this}setPath(e){return this.path=e,this}setResourcePath(e){return this.resourcePath=e,this}setRequestHeader(e){return this.requestHeader=e,this}abort(){return this}};ns.DEFAULT_MATERIAL_NAME="__DEFAULT";var pi=class extends hi{constructor(e=-1,t=1,n=1,s=-1,r=.1,o=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=n,this.bottom=s,this.near=r,this.far=o,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,n,s,r,o){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,s=(this.top+this.bottom)/2,r=n-e,o=n+e,c=s+t,l=s-t;if(this.view!==null&&this.view.enabled){let a=(this.right-this.left)/this.view.fullWidth/this.zoom,u=(this.top-this.bottom)/this.view.fullHeight/this.zoom;r+=a*this.view.offsetX,o=r+a*this.view.width,c-=u*this.view.offsetY,l=c-u*this.view.height}this.projectionMatrix.makeOrthographic(r,o,c,l,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}};var wr="\\[\\]\\.:\\/",Ul=new RegExp("["+wr+"]","g"),Sr="[^"+wr+"]",Ol="[^"+wr.replace("\\.","")+"]",Fl=/((?:WC+[\/:])*)/.source.replace("WC",Sr),kl=/(WCOD+)?/.source.replace("WCOD",Ol),zl=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",Sr),Bl=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",Sr),Vl=new RegExp("^"+Fl+kl+zl+Bl+"$"),Gl=["material","materials","bones","map"],hr=class{constructor(e,t,n){let s=n||be.parseTrackName(t);this._targetGroup=e,this._bindings=e.subscribe_(t,s)}getValue(e,t){this.bind();let n=this._targetGroup.nCachedObjects_,s=this._bindings[n];s!==void 0&&s.getValue(e,t)}setValue(e,t){let n=this._bindings;for(let s=this._targetGroup.nCachedObjects_,r=n.length;s!==r;++s)n[s].setValue(e,t)}bind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].bind()}unbind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].unbind()}},be=class i{constructor(e,t,n){this.path=t,this.parsedPath=n||i.parseTrackName(t),this.node=i.findNode(e,this.parsedPath.nodeName),this.rootNode=e,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(e,t,n){return e&&e.isAnimationObjectGroup?new i.Composite(e,t,n):new i(e,t,n)}static sanitizeNodeName(e){return e.replace(/\s/g,"_").replace(Ul,"")}static parseTrackName(e){let t=Vl.exec(e);if(t===null)throw new Error("PropertyBinding: Cannot parse trackName: "+e);let n={nodeName:t[2],objectName:t[3],objectIndex:t[4],propertyName:t[5],propertyIndex:t[6]},s=n.nodeName&&n.nodeName.lastIndexOf(".");if(s!==void 0&&s!==-1){let r=n.nodeName.substring(s+1);Gl.indexOf(r)!==-1&&(n.nodeName=n.nodeName.substring(0,s),n.objectName=r)}if(n.propertyName===null||n.propertyName.length===0)throw new Error("PropertyBinding: can not parse propertyName from trackName: "+e);return n}static findNode(e,t){if(t===void 0||t===""||t==="."||t===-1||t===e.name||t===e.uuid)return e;if(e.skeleton){let n=e.skeleton.getBoneByName(t);if(n!==void 0)return n}if(e.children){let n=function(r){for(let o=0;o<r.length;o++){let c=r[o];if(c.name===t||c.uuid===t)return c;let l=n(c.children);if(l)return l}return null},s=n(e.children);if(s)return s}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(e,t){e[t]=this.targetObject[this.propertyName]}_getValue_array(e,t){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)e[t++]=n[s]}_getValue_arrayElement(e,t){e[t]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(e,t){this.resolvedProperty.toArray(e,t)}_setValue_direct(e,t){this.targetObject[this.propertyName]=e[t]}_setValue_direct_setNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(e,t){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=e[t++]}_setValue_array_setNeedsUpdate(e,t){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=e[t++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(e,t){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=e[t++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(e,t){this.resolvedProperty[this.propertyIndex]=e[t]}_setValue_arrayElement_setNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(e,t){this.resolvedProperty.fromArray(e,t)}_setValue_fromArray_setNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(e,t){this.bind(),this.getValue(e,t)}_setValue_unbound(e,t){this.bind(),this.setValue(e,t)}bind(){let e=this.node,t=this.parsedPath,n=t.objectName,s=t.propertyName,r=t.propertyIndex;if(e||(e=i.findNode(this.rootNode,t.nodeName),this.node=e),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!e){console.warn("THREE.PropertyBinding: No target node found for track: "+this.path+".");return}if(n){let a=t.objectIndex;switch(n){case"materials":if(!e.material){console.error("THREE.PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!e.material.materials){console.error("THREE.PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}e=e.material.materials;break;case"bones":if(!e.skeleton){console.error("THREE.PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}e=e.skeleton.bones;for(let u=0;u<e.length;u++)if(e[u].name===a){a=u;break}break;case"map":if("map"in e){e=e.map;break}if(!e.material){console.error("THREE.PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!e.material.map){console.error("THREE.PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}e=e.material.map;break;default:if(e[n]===void 0){console.error("THREE.PropertyBinding: Can not bind to objectName of node undefined.",this);return}e=e[n]}if(a!==void 0){if(e[a]===void 0){console.error("THREE.PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,e);return}e=e[a]}}let o=e[s];if(o===void 0){let a=t.nodeName;console.error("THREE.PropertyBinding: Trying to update property for track: "+a+"."+s+" but it wasn't found.",e);return}let c=this.Versioning.None;this.targetObject=e,e.isMaterial===!0?c=this.Versioning.NeedsUpdate:e.isObject3D===!0&&(c=this.Versioning.MatrixWorldNeedsUpdate);let l=this.BindingType.Direct;if(r!==void 0){if(s==="morphTargetInfluences"){if(!e.geometry){console.error("THREE.PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!e.geometry.morphAttributes){console.error("THREE.PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}e.morphTargetDictionary[r]!==void 0&&(r=e.morphTargetDictionary[r])}l=this.BindingType.ArrayElement,this.resolvedProperty=o,this.propertyIndex=r}else o.fromArray!==void 0&&o.toArray!==void 0?(l=this.BindingType.HasFromToArray,this.resolvedProperty=o):Array.isArray(o)?(l=this.BindingType.EntireArray,this.resolvedProperty=o):this.propertyName=s;this.getValue=this.GetterByBindingType[l],this.setValue=this.SetterByBindingTypeAndVersioning[l][c]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};be.Composite=hr;be.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};be.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};be.prototype.GetterByBindingType=[be.prototype._getValue_direct,be.prototype._getValue_array,be.prototype._getValue_arrayElement,be.prototype._getValue_toArray];be.prototype.SetterByBindingTypeAndVersioning=[[be.prototype._setValue_direct,be.prototype._setValue_direct_setNeedsUpdate,be.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[be.prototype._setValue_array,be.prototype._setValue_array_setNeedsUpdate,be.prototype._setValue_array_setMatrixWorldNeedsUpdate],[be.prototype._setValue_arrayElement,be.prototype._setValue_arrayElement_setNeedsUpdate,be.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[be.prototype._setValue_fromArray,be.prototype._setValue_fromArray_setNeedsUpdate,be.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var Dd=new Float32Array(1);var bo=new _e,mi=class{constructor(e,t,n=0,s=1/0){this.ray=new Wi(e,t),this.near=n,this.far=s,this.camera=null,this.layers=new ai,this.params={Mesh:{},Line:{threshold:1},LOD:{},Points:{threshold:1},Sprite:{}}}set(e,t){this.ray.set(e,t)}setFromCamera(e,t){t.isPerspectiveCamera?(this.ray.origin.setFromMatrixPosition(t.matrixWorld),this.ray.direction.set(e.x,e.y,.5).unproject(t).sub(this.ray.origin).normalize(),this.camera=t):t.isOrthographicCamera?(this.ray.origin.set(e.x,e.y,(t.near+t.far)/(t.near-t.far)).unproject(t),this.ray.direction.set(0,0,-1).transformDirection(t.matrixWorld),this.camera=t):console.error("THREE.Raycaster: Unsupported camera type: "+t.type)}setFromXRController(e){return bo.identity().extractRotation(e.matrixWorld),this.ray.origin.setFromMatrixPosition(e.matrixWorld),this.ray.direction.set(0,0,-1).applyMatrix4(bo),this}intersectObject(e,t=!0,n=[]){return fr(e,this,n,t),n.sort(Mo),n}intersectObjects(e,t=!0,n=[]){for(let s=0,r=e.length;s<r;s++)fr(e[s],this,n,t);return n.sort(Mo),n}};function Mo(i,e){return i.distance-e.distance}function fr(i,e,t,n){let s=!0;if(i.layers.test(e.layers)&&i.raycast(e,t)===!1&&(s=!1),s===!0&&n===!0){let r=i.children;for(let o=0,c=r.length;o<c;o++)fr(r[o],e,t,!0)}}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"180"}}));typeof window<"u"&&(window.__THREE__?console.warn("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="180");var Hl=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,ql=`#ifdef USE_ALPHAHASH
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
#endif`,Wl=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,Xl=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,jl=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,$l=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,Yl=`#ifdef USE_AOMAP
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
#endif`,Kl=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,Jl=`#ifdef USE_BATCHING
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
#endif`,Zl=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,Ql=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,ec=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,tc=`float G_BlinnPhong_Implicit( ) {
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
} // validated`,nc=`#ifdef USE_IRIDESCENCE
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
#endif`,ic=`#ifdef USE_BUMPMAP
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
#endif`,sc=`#if NUM_CLIPPING_PLANES > 0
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
#endif`,rc=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,oc=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,ac=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,lc=`#if defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#elif defined( USE_COLOR )
	diffuseColor.rgb *= vColor;
#endif`,cc=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR )
	varying vec3 vColor;
#endif`,uc=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec3 vColor;
#endif`,hc=`#if defined( USE_COLOR_ALPHA )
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
#endif`,fc=`#define PI 3.141592653589793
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
} // validated`,dc=`#ifdef ENVMAP_TYPE_CUBE_UV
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
#endif`,pc=`vec3 transformedNormal = objectNormal;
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
#endif`,mc=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,gc=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,yc=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,xc=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,vc="gl_FragColor = linearToOutputTexel( gl_FragColor );",_c=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,bc=`#ifdef USE_ENVMAP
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
#endif`,Mc=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform float flipEnvMap;
	uniform mat3 envMapRotation;
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
	#endif

#endif`,wc=`#ifdef USE_ENVMAP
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
#endif`,Sc=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS

		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,Ac=`#ifdef USE_ENVMAP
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
#endif`,Ec=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,Tc=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,Rc=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,Cc=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,Pc=`#ifdef USE_GRADIENTMAP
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
}`,Ic=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,Lc=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,Dc=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,Nc=`uniform bool receiveShadow;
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
#endif`,Uc=`#ifdef USE_ENVMAP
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
#endif`,Oc=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,Fc=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,kc=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,zc=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,Bc=`PhysicalMaterial material;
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
#endif`,Vc=`struct PhysicalMaterial {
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
}`,Gc=`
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
#endif`,Hc=`#if defined( RE_IndirectDiffuse )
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
#endif`,qc=`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,Wc=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,Xc=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,jc=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,$c=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,Yc=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,Kc=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,Jc=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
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
#endif`,Zc=`#if defined( USE_POINTS_UV )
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
#endif`,Qc=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,eu=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,tu=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,nu=`#if defined( USE_MORPHCOLORS )
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,iu=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,su=`#ifdef USE_MORPHTARGETS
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
#endif`,ru=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,ou=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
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
vec3 nonPerturbedNormal = normal;`,au=`#ifdef USE_NORMALMAP_OBJECTSPACE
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
#endif`,lu=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,cu=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,uu=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
	#endif
#endif`,hu=`#ifdef USE_NORMALMAP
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
#endif`,fu=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,du=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,pu=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,mu=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,gu=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,yu=`vec3 packNormalToRGB( const in vec3 normal ) {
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
}`,xu=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,vu=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,_u=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,bu=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,Mu=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,wu=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,Su=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,Au=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,Eu=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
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
#endif`,Tu=`float getShadowMask() {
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
}`,Ru=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,Cu=`#ifdef USE_SKINNING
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
#endif`,Pu=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,Iu=`#ifdef USE_SKINNING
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
#endif`,Lu=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,Du=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,Nu=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,Uu=`#ifndef saturate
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
vec3 CustomToneMapping( vec3 color ) { return color; }`,Ou=`#ifdef USE_TRANSMISSION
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
#endif`,Fu=`#ifdef USE_TRANSMISSION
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
#endif`,ku=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,zu=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Bu=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Vu=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,Gu=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,Hu=`uniform sampler2D t2D;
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
}`,qu=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Wu=`#ifdef ENVMAP_TYPE_CUBE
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
}`,Xu=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,ju=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,$u=`#include <common>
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
}`,Yu=`#if DEPTH_PACKING == 3200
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
}`,Ku=`#define DISTANCE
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
}`,Ju=`#define DISTANCE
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
}`,Zu=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,Qu=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,eh=`uniform float scale;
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
}`,th=`uniform vec3 diffuse;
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
}`,nh=`#include <common>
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
}`,ih=`uniform vec3 diffuse;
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
}`,sh=`#define LAMBERT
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
}`,rh=`#define LAMBERT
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
}`,oh=`#define MATCAP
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
}`,ah=`#define MATCAP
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
}`,lh=`#define NORMAL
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
}`,ch=`#define NORMAL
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
}`,uh=`#define PHONG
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
}`,hh=`#define PHONG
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
}`,fh=`#define STANDARD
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
}`,dh=`#define STANDARD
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
}`,ph=`#define TOON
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
}`,mh=`#define TOON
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
}`,gh=`uniform float size;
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
}`,yh=`uniform vec3 diffuse;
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
}`,xh=`#include <common>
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
}`,vh=`uniform vec3 color;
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
}`,_h=`uniform float rotation;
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
}`,bh=`uniform vec3 diffuse;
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
}`,pe={alphahash_fragment:Hl,alphahash_pars_fragment:ql,alphamap_fragment:Wl,alphamap_pars_fragment:Xl,alphatest_fragment:jl,alphatest_pars_fragment:$l,aomap_fragment:Yl,aomap_pars_fragment:Kl,batching_pars_vertex:Jl,batching_vertex:Zl,begin_vertex:Ql,beginnormal_vertex:ec,bsdfs:tc,iridescence_fragment:nc,bumpmap_pars_fragment:ic,clipping_planes_fragment:sc,clipping_planes_pars_fragment:rc,clipping_planes_pars_vertex:oc,clipping_planes_vertex:ac,color_fragment:lc,color_pars_fragment:cc,color_pars_vertex:uc,color_vertex:hc,common:fc,cube_uv_reflection_fragment:dc,defaultnormal_vertex:pc,displacementmap_pars_vertex:mc,displacementmap_vertex:gc,emissivemap_fragment:yc,emissivemap_pars_fragment:xc,colorspace_fragment:vc,colorspace_pars_fragment:_c,envmap_fragment:bc,envmap_common_pars_fragment:Mc,envmap_pars_fragment:wc,envmap_pars_vertex:Sc,envmap_physical_pars_fragment:Uc,envmap_vertex:Ac,fog_vertex:Ec,fog_pars_vertex:Tc,fog_fragment:Rc,fog_pars_fragment:Cc,gradientmap_pars_fragment:Pc,lightmap_pars_fragment:Ic,lights_lambert_fragment:Lc,lights_lambert_pars_fragment:Dc,lights_pars_begin:Nc,lights_toon_fragment:Oc,lights_toon_pars_fragment:Fc,lights_phong_fragment:kc,lights_phong_pars_fragment:zc,lights_physical_fragment:Bc,lights_physical_pars_fragment:Vc,lights_fragment_begin:Gc,lights_fragment_maps:Hc,lights_fragment_end:qc,logdepthbuf_fragment:Wc,logdepthbuf_pars_fragment:Xc,logdepthbuf_pars_vertex:jc,logdepthbuf_vertex:$c,map_fragment:Yc,map_pars_fragment:Kc,map_particle_fragment:Jc,map_particle_pars_fragment:Zc,metalnessmap_fragment:Qc,metalnessmap_pars_fragment:eu,morphinstance_vertex:tu,morphcolor_vertex:nu,morphnormal_vertex:iu,morphtarget_pars_vertex:su,morphtarget_vertex:ru,normal_fragment_begin:ou,normal_fragment_maps:au,normal_pars_fragment:lu,normal_pars_vertex:cu,normal_vertex:uu,normalmap_pars_fragment:hu,clearcoat_normal_fragment_begin:fu,clearcoat_normal_fragment_maps:du,clearcoat_pars_fragment:pu,iridescence_pars_fragment:mu,opaque_fragment:gu,packing:yu,premultiplied_alpha_fragment:xu,project_vertex:vu,dithering_fragment:_u,dithering_pars_fragment:bu,roughnessmap_fragment:Mu,roughnessmap_pars_fragment:wu,shadowmap_pars_fragment:Su,shadowmap_pars_vertex:Au,shadowmap_vertex:Eu,shadowmask_pars_fragment:Tu,skinbase_vertex:Ru,skinning_pars_vertex:Cu,skinning_vertex:Pu,skinnormal_vertex:Iu,specularmap_fragment:Lu,specularmap_pars_fragment:Du,tonemapping_fragment:Nu,tonemapping_pars_fragment:Uu,transmission_fragment:Ou,transmission_pars_fragment:Fu,uv_pars_fragment:ku,uv_pars_vertex:zu,uv_vertex:Bu,worldpos_vertex:Vu,background_vert:Gu,background_frag:Hu,backgroundCube_vert:qu,backgroundCube_frag:Wu,cube_vert:Xu,cube_frag:ju,depth_vert:$u,depth_frag:Yu,distanceRGBA_vert:Ku,distanceRGBA_frag:Ju,equirect_vert:Zu,equirect_frag:Qu,linedashed_vert:eh,linedashed_frag:th,meshbasic_vert:nh,meshbasic_frag:ih,meshlambert_vert:sh,meshlambert_frag:rh,meshmatcap_vert:oh,meshmatcap_frag:ah,meshnormal_vert:lh,meshnormal_frag:ch,meshphong_vert:uh,meshphong_frag:hh,meshphysical_vert:fh,meshphysical_frag:dh,meshtoon_vert:ph,meshtoon_frag:mh,points_vert:gh,points_frag:yh,shadow_vert:xh,shadow_frag:vh,sprite_vert:_h,sprite_frag:bh},Y={common:{diffuse:{value:new Le(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new ue},alphaMap:{value:null},alphaMapTransform:{value:new ue},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new ue}},envmap:{envMap:{value:null},envMapRotation:{value:new ue},flipEnvMap:{value:-1},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new ue}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new ue}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new ue},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new ue},normalScale:{value:new Ue(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new ue},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new ue}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new ue}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new ue}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new Le(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMap:{value:[]},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotShadowMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMap:{value:[]},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null}},points:{diffuse:{value:new Le(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new ue},alphaTest:{value:0},uvTransform:{value:new ue}},sprite:{diffuse:{value:new Le(16777215)},opacity:{value:1},center:{value:new Ue(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new ue},alphaMap:{value:null},alphaMapTransform:{value:new ue},alphaTest:{value:0}}},Lo={basic:{uniforms:Xe([Y.common,Y.specularmap,Y.envmap,Y.aomap,Y.lightmap,Y.fog]),vertexShader:pe.meshbasic_vert,fragmentShader:pe.meshbasic_frag},lambert:{uniforms:Xe([Y.common,Y.specularmap,Y.envmap,Y.aomap,Y.lightmap,Y.emissivemap,Y.bumpmap,Y.normalmap,Y.displacementmap,Y.fog,Y.lights,{emissive:{value:new Le(0)}}]),vertexShader:pe.meshlambert_vert,fragmentShader:pe.meshlambert_frag},phong:{uniforms:Xe([Y.common,Y.specularmap,Y.envmap,Y.aomap,Y.lightmap,Y.emissivemap,Y.bumpmap,Y.normalmap,Y.displacementmap,Y.fog,Y.lights,{emissive:{value:new Le(0)},specular:{value:new Le(1118481)},shininess:{value:30}}]),vertexShader:pe.meshphong_vert,fragmentShader:pe.meshphong_frag},standard:{uniforms:Xe([Y.common,Y.envmap,Y.aomap,Y.lightmap,Y.emissivemap,Y.bumpmap,Y.normalmap,Y.displacementmap,Y.roughnessmap,Y.metalnessmap,Y.fog,Y.lights,{emissive:{value:new Le(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:pe.meshphysical_vert,fragmentShader:pe.meshphysical_frag},toon:{uniforms:Xe([Y.common,Y.aomap,Y.lightmap,Y.emissivemap,Y.bumpmap,Y.normalmap,Y.displacementmap,Y.gradientmap,Y.fog,Y.lights,{emissive:{value:new Le(0)}}]),vertexShader:pe.meshtoon_vert,fragmentShader:pe.meshtoon_frag},matcap:{uniforms:Xe([Y.common,Y.bumpmap,Y.normalmap,Y.displacementmap,Y.fog,{matcap:{value:null}}]),vertexShader:pe.meshmatcap_vert,fragmentShader:pe.meshmatcap_frag},points:{uniforms:Xe([Y.points,Y.fog]),vertexShader:pe.points_vert,fragmentShader:pe.points_frag},dashed:{uniforms:Xe([Y.common,Y.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:pe.linedashed_vert,fragmentShader:pe.linedashed_frag},depth:{uniforms:Xe([Y.common,Y.displacementmap]),vertexShader:pe.depth_vert,fragmentShader:pe.depth_frag},normal:{uniforms:Xe([Y.common,Y.bumpmap,Y.normalmap,Y.displacementmap,{opacity:{value:1}}]),vertexShader:pe.meshnormal_vert,fragmentShader:pe.meshnormal_frag},sprite:{uniforms:Xe([Y.sprite,Y.fog]),vertexShader:pe.sprite_vert,fragmentShader:pe.sprite_frag},background:{uniforms:{uvTransform:{value:new ue},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:pe.background_vert,fragmentShader:pe.background_frag},backgroundCube:{uniforms:{envMap:{value:null},flipEnvMap:{value:-1},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new ue}},vertexShader:pe.backgroundCube_vert,fragmentShader:pe.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:pe.cube_vert,fragmentShader:pe.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:pe.equirect_vert,fragmentShader:pe.equirect_frag},distanceRGBA:{uniforms:Xe([Y.common,Y.displacementmap,{referencePosition:{value:new O},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:pe.distanceRGBA_vert,fragmentShader:pe.distanceRGBA_frag},shadow:{uniforms:Xe([Y.lights,Y.fog,{color:{value:new Le(0)},opacity:{value:1}}]),vertexShader:pe.shadow_vert,fragmentShader:pe.shadow_frag}};Lo.physical={uniforms:Xe([Lo.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new ue},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new ue},clearcoatNormalScale:{value:new Ue(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new ue},dispersion:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new ue},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new ue},sheen:{value:0},sheenColor:{value:new Le(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new ue},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new ue},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new ue},transmissionSamplerSize:{value:new Ue},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new ue},attenuationDistance:{value:0},attenuationColor:{value:new Le(0)},specularColor:{value:new Le(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new ue},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new ue},anisotropyVector:{value:new Ue},anisotropyMap:{value:null},anisotropyMapTransform:{value:new ue}}]),vertexShader:pe.meshphysical_vert,fragmentShader:pe.meshphysical_frag};var un=(1+Math.sqrt(5))/2,kn=1/un,Qy=[new O(-un,kn,0),new O(un,kn,0),new O(-kn,0,un),new O(kn,0,un),new O(0,un,-kn),new O(0,un,kn),new O(-1,1,-1),new O(1,1,-1),new O(-1,1,1),new O(1,1,1)];var ex=new Float32Array(16),tx=new Float32Array(9),nx=new Float32Array(4);var ix={[dr]:pr,[mr]:vr,[yr]:_r,[gr]:xr,[pr]:dr,[vr]:mr,[_r]:yr,[xr]:gr};var Me=Object.freeze({ROT:.006,TAP_PX:10,TAP_MS:350,DOUBLE_MS:320,DOUBLE_PX:30,HOLD_MS:550,SAMPLE_MS:80,STOPPED_MS:60,TAU:.35,T_END:3,FLY_MS:800,WHEEL:.0015,PINCH_WHEEL:.01,WHEEL_GAP_MS:250,KEY_PX:40,KEY_TURN:.06,KEY_ZOOM:1.18,PINCH_ON:.12,TWIST_ON:.22,RELEASE_PX:24}),gi=(i,e,t)=>Math.max(e,Math.min(t,i));function Ar(i,e){let t=(i-e)%(2*Math.PI);return t>Math.PI&&(t-=2*Math.PI),t<=-Math.PI&&(t+=2*Math.PI),t}function Er(i,e){return{x:(i.x+e.x)/2,y:(i.y+e.y)/2,d:Math.hypot(e.x-i.x,e.y-i.y),a:Math.atan2(e.y-i.y,e.x-i.x)}}function Do(i,e=Me.TAU){let t=Math.exp(-i/e);return{k:e*(1-t),e:t}}function No(i){if(i.ctrlKey)return"pinch";if(i.deltaMode)return"wheel";if(i.deltaX)return"pan";let e=Math.abs(i.deltaY);if(!e)return"pan";if(e>=50&&Number.isInteger(e))return"wheel";let t=e/4.000244140625;return Math.abs(t-Math.round(t))<1e-6?"wheel":"pan"}function Uo(i,e,t,n){let s={yaw:n.yaw,pitch:n.pitch,far:n.far},r={...s,on:"body"},o=n.home??"all",c=new i.Vector3,l=new i.Vector3,a=new i.Vector3,u=new i.Vector3,h=new i.Vector3,f=new i.Vector3,d=new i.Raycaster;o==="face"&&Object.assign(r,{on:"head",far:n.face??.75});let p={yaw:r.yaw,pitch:r.pitch,far:r.far},x=n.near??.16,_=n.most??9,M=n.up??0,T=n.floor??.05,I=matchMedia("(prefers-reduced-motion: reduce)"),S=1,g=1,y=!0,A=n.far,b=0,v=()=>n.fit?.(S/g)??1,E=()=>Math.max(n.face??.75,Math.max(.29/Math.max(.2,1-2*M/g),.24*g/S)/Math.tan(t.fov*Math.PI/360)/v()),m=(k,W)=>{p.yaw=r.yaw+=k,p.pitch=r.pitch=gi(r.pitch+W,-1.3,1.5),b=0},w=()=>2*r.far*v()*Math.tan(t.fov*Math.PI/360)/g,R=()=>{c.clampLength(0,n.reach??2.5),l.copy(c),p.far=r.far,b=0},C=(k,W)=>{let K=w();c.addScaledVector(h,-k*K).addScaledVector(f,W*K),R()},L=(k,W,K)=>{let fe=r.far;r.far=gi(fe*k,x,_),k=r.far/fe;let ae=e.getBoundingClientRect(),oe=w()/k,$=W===void 0?0:W-ae.left-ae.width/2,ie=K===void 0?0:K-ae.top-ae.height/2+M;c.addScaledVector(h,$*oe*(1-k)).addScaledVector(f,-ie*oe*(1-k)),R()},D=k=>{r.on!==k&&(r.on=k,j.on?.(k))},U=()=>r.on==="head"?n.head():n.body();function V(k){q=null;let W=u.clone();D(k==="face"&&n.head?"head":"body"),a.copy(U()),c.copy(W).sub(a),l.set(0,0,0),Object.assign(p,k==="face"?{yaw:r.yaw,pitch:gi(r.pitch,-.15,.25),far:E()}:{...s,yaw:s.yaw+2*Math.PI*Math.round((r.yaw-s.yaw)/(2*Math.PI))}),b=1}function F(k,W){let K=e.getBoundingClientRect();d.setFromCamera(new i.Vector2((k-K.left)/K.width*2-1,1-(W-K.top)/K.height*2),t);let fe=n.pick?.().filter(Boolean)??[];for(let me of fe)me.geometry?.computeBoundingSphere?.();let oe=d.intersectObjects(fe,!1)[0]?.point,$=n.head?.(),ie=n.headSize??.2;if($&&(!oe||oe.distanceTo($)>ie)){let me=d.ray.closestPointToPoint($,new i.Vector3);me.distanceTo($)<.14&&(!oe||me.distanceTo(t.position)<oe.distanceTo(t.position))&&(oe=me)}if(!oe)return V(o);let le=u.clone();D($&&oe.distanceTo($)<ie?"head":"body"),a.copy(U()),c.copy(le).sub(a),l.copy(oe).sub(a),Object.assign(p,{yaw:r.yaw,pitch:r.pitch,far:Math.min(r.far,r.on==="head"?E():1.6)}),b=1}let P=new Map,N=null,z=null,G=0,q=null,B={t:-1e9},X=k=>{let W=e.getBoundingClientRect();return{x:k.clientX,y:k.clientY,r:W}},H=()=>{q=null},J=(k,W,K,fe=0)=>{N.samples.push({t:k,k:W,x:K,y:fe}),N.samples.length>40&&N.samples.shift()};function Q(k){let W=N.samples,K=W.at(-1);if(I.matches||W.length<2||k-K.t>Me.STOPPED_MS)return;let fe=W.filter(ie=>ie.t>=K.t-Me.SAMPLE_MS),ae=Math.max(16,K.t-fe[0].t+16)/1e3,oe={turn:[0,0],move:[0,0],zoom:[0,0],twist:[0,0],t:0};for(let ie of fe)oe[ie.k][0]+=ie.x/ae,oe[ie.k][1]+=ie.y/ae;let $=(ie,le,me)=>{let Ae=Math.hypot(...oe[ie]);oe[ie]=Ae<le?[0,0]:oe[ie].map(Ce=>Ce*Math.min(1,me/Ae))};$("turn",.3,5),$("move",60,2400),$("zoom",.4,3),$("twist",.3,4),oe.at=[N.x,N.y],q=oe}function Re(){let[k,W]=[...P.values()],K=Er(k,W);N={mode:"two",t:K,first:K,d:K.d,a:K.a,zoom:!1,twist:!1,samples:[]}}e.addEventListener("pointerdown",k=>{if(k.pointerType==="mouse"&&k.button>2)return;H(),b=0,p.yaw=r.yaw,e.setPointerCapture(k.pointerId);let W=X(k);P.set(k.pointerId,{x:W.x,y:W.y,x0:W.x,y0:W.y,t:k.timeStamp,slides:k.pointerType==="mouse"&&(k.button>0||k.shiftKey||k.ctrlKey)}),P.size===1?N={mode:"wait",samples:[]}:P.size===2&&Re()}),e.addEventListener("pointermove",k=>{let W=P.get(k.pointerId);if(!W||!N)return;let K=k.clientX-W.x,fe=k.clientY-W.y;if(W.x=k.clientX,W.y=k.clientY,N.mode==="wait"){if(Math.hypot(W.x-W.x0,W.y-W.y0)<Me.TAP_PX)return;N.mode=W.slides?"move":k.pointerType==="mouse"||(n.one?.()??!0)?"turn":"page",K=W.x-W.x0,fe=W.y-W.y0}if(N.mode==="turn"?(m(-K*Me.ROT,fe*Me.ROT),J(k.timeStamp,"turn",-K*Me.ROT,fe*Me.ROT)):N.mode==="move"&&(C(K,fe),J(k.timeStamp,"move",K,fe)),N.mode!=="two"||P.size!==2)return;let[ae,oe]=[...P.values()],$=Er(ae,oe);if(C($.x-N.t.x,$.y-N.t.y),J(k.timeStamp,"move",$.x-N.t.x,$.y-N.t.y),Math.abs(Math.log(Math.max(1,$.d)/Math.max(1,N.first.d)))>Me.PINCH_ON&&(N.zoom=!0),Math.abs(Ar($.a,N.first.a))>Me.TWIST_ON&&(N.twist=!0),N.zoom){let ie=N.d/Math.max(1,$.d);L(ie,$.x,$.y),J(k.timeStamp,"zoom",Math.log(ie)),N.d=$.d}if(N.twist){let ie=Ar($.a,N.a);m(ie,0),J(k.timeStamp,"twist",ie),N.a=$.a}N.t=$,N.x=$.x,N.y=$.y});let ee=k=>{let W=P.get(k.pointerId);if(!W||(P.delete(k.pointerId),!N))return;if(P.size){N.mode==="two"&&(Q(k.timeStamp),N.kept=q,q=null,N.mode="done",N.t1=k.timeStamp);return}let K=N;if(N=null,k.type!=="pointerup")return;if(K.mode==="done"){k.timeStamp-K.t1<120&&(q=K.kept??null);return}if(K.mode==="turn"||K.mode==="move"){N=K,Q(k.timeStamp),N=null;return}if(K.mode!=="wait"||k.button>0||k.timeStamp-W.t>Me.HOLD_MS){z=null;return}let fe=k.clientX,ae=k.clientY;z&&k.timeStamp-z.t<Me.DOUBLE_MS&&Math.hypot(fe-z.x,ae-z.y)<Me.DOUBLE_PX?(clearTimeout(G),z=null,F(fe,ae)):(z={t:k.timeStamp,x:fe,y:ae},n.tap&&(clearTimeout(G),G=setTimeout(()=>n.tap(fe,ae),Me.DOUBLE_MS+10)))};e.addEventListener("pointerup",ee),e.addEventListener("pointercancel",ee),e.addEventListener("contextmenu",k=>k.preventDefault()),e.addEventListener("wheel",k=>{k.preventDefault(),H();let W=performance.now(),K=k.deltaMode===1?33:k.deltaMode===2?800:1;W-B.t>Me.WHEEL_GAP_MS?B.kind=No(k):k.ctrlKey&&(B.kind="pinch"),B.t=W,B.kind==="pan"?C(-k.deltaX*K,-k.deltaY*K):L(Math.exp(gi(k.deltaY*K*(B.kind==="pinch"?Me.PINCH_WHEEL:Me.WHEEL),-.4,.4)),k.clientX,k.clientY)},{passive:!1});let se=null;e.addEventListener("gesturestart",k=>{k.preventDefault(),P.size||(se={k:1,a:0})}),e.addEventListener("gesturechange",k=>{k.preventDefault(),!(!se||P.size)&&(L(se.k/Math.max(.01,k.scale),k.clientX,k.clientY),m((k.rotation-se.a)*Math.PI/180,0),se={k:k.scale,a:k.rotation})}),e.addEventListener("gestureend",()=>{se=null}),e.tabIndex=0,e.addEventListener("keydown",k=>{if(k.ctrlKey||k.metaKey||k.altKey)return;let W=k.key.length===1?k.key.toLowerCase():k.key,K={ArrowUp:[0,1],w:[0,1],ArrowDown:[0,-1],s:[0,-1],ArrowLeft:[1,0],a:[1,0],ArrowRight:[-1,0],d:[-1,0]}[W];if(H(),K&&k.shiftKey)m(K[0]*Me.KEY_TURN*2,K[1]*Me.KEY_TURN*2);else if(K)C(K[0]*Me.KEY_PX,K[1]*Me.KEY_PX);else if(W==="q"||W==="e")m((W==="q"?1:-1)*Me.KEY_TURN*2,0);else if(W==="+"||W==="=")L(1/Me.KEY_ZOOM);else if(W==="-"||W==="_")L(Me.KEY_ZOOM);else if(W==="0")V(o);else if(W==="f"&&n.head)V("face");else return W==="Escape"?(b=0,e.blur()):void 0;k.preventDefault()});function ne(k,W,K){S=W,g=K;let fe=U(),ae=y?1:1-Math.exp(-k*(r.on==="head"?9:4));if(a.lerp(fe,ae),y=!1,q){let{k:$,e:ie}=Do(k),le=q;m((le.turn[0]+le.twist[0])*$,le.turn[1]*$),(le.move[0]||le.move[1])&&C(le.move[0]*$,le.move[1]*$),le.zoom[0]&&L(Math.exp(le.zoom[0]*$),...le.at);for(let me of["turn","move","zoom","twist"])le[me]=le[me].map(Ae=>Ae*ie);(le.t+=k)>1.6&&(q=null)}if(b){let $=I.matches?1:1-Math.exp(-k*7);c.lerp(l,$);for(let ie of["yaw","pitch","far"])r[ie]+=(p[ie]-r[ie])*$;c.distanceTo(l)<.001&&Math.abs(p.far-r.far)<.001&&(c.copy(l),b=0)}u.copy(a).add(c),u.y=Math.max(.02,u.y),A=r.far*v();let oe=Math.cos(r.pitch);t.position.set(u.x+A*oe*Math.cos(r.yaw),u.y+A*Math.sin(r.pitch),u.z-A*oe*Math.sin(r.yaw)),t.position.y<T&&(t.position.y=T),t.lookAt(u),M&&t.setViewOffset(S,g,0,M,S,g),t.updateMatrixWorld(),h.setFromMatrixColumn(t.matrixWorld,0),f.setFromMatrixColumn(t.matrixWorld,1)}let j={view:r,draw:ne,show:V,pivot:u,setView({yaw:k,pitch:W,far:K}){q=null,b=0,D("body"),c.set(0,0,0),l.set(0,0,0),Object.assign(p,{yaw:k,pitch:W,far:K}),Object.assign(r,p),y=!0},get many(){return P.size>1},again(){y=!0}};return j}var ge=(i,e)=>[i[0]+e[0],i[1]+e[1],i[2]+e[2]],je=(i,e)=>[i[0]-e[0],i[1]-e[1],i[2]-e[2]],xe=(i,e)=>[i[0]*e,i[1]*e,i[2]*e],ye=(i,e)=>i[0]*e[0]+i[1]*e[1]+i[2]*e[2],Oe=(i,e)=>[i[1]*e[2]-i[2]*e[1],i[2]*e[0]-i[0]*e[2],i[0]*e[1]-i[1]*e[0]],ss=i=>Math.sqrt(ye(i,i)),Yt=i=>{let e=ss(i);return e>1e-12?xe(i,1/e):[0,1,0]},zn=(i,e)=>[ye(i[0],e),ye(i[1],e),ye(i[2],e)],Oo=(i,e)=>ge(ge(xe(i[0],e[0]),xe(i[1],e[1])),xe(i[2],e[2])),Te=(i,e,t)=>i<e?e:i>t?t:i,yi=[[1,0,0],[0,1,0],[0,0,1]];function Bn(i,e,t){let n=Math.sin(t),s=Math.cos(t),r=(e+1)%3,o=(e+2)%3;return i.map(c=>{let l=[...c];return l[r]=s*c[r]+n*c[o],l[o]=s*c[o]-n*c[r],l})}var Fo=([i,e,t,n])=>[[1-2*(t*t+n*n),2*(e*t-i*n),2*(e*n+i*t)],[2*(e*t+i*n),1-2*(e*e+n*n),2*(t*n-i*e)],[2*(e*n-i*t),2*(t*n+i*e),1-2*(e*e+t*t)]];function Tr(i,e,t,n){let s=je(e,i),r=je(n,t),o=je(i,t),c=ye(s,s),l=ye(r,r),a=ye(r,o),u=ye(s,o),h=ye(s,r),f=c*l-h*h,d=f>1e-10*c*l+1e-18?Te((h*a-u*l)/f,0,1):.5,p=l>1e-14?(h*d+a)/l:0;return p>=0&&p<=1||(p=Te(p,0,1),d=c>1e-14?Te((h*p-u)/c,0,1):0),[ge(i,xe(s,d)),ge(t,xe(r,p))]}var we=17,Je=31,Be=Je+6,Pe=2*Je,hn=Object.freeze({pelvis:0,chest:1,upper:2,fore:3,palm:4,finger:5,finger2:6,thumb:7,upperLeft:8,foreLeft:9,thigh:10,shank:11,foot:12,thighLeft:13,shankLeft:14,footLeft:15,head:16}),os=Object.freeze({spine:0,arm:3,hand:10,armLeft:13,leg:17,legLeft:23,neck:29}),gt=.082,Hn=.88+gt,It=[-.055,.16],qn=.044,mt=74,rs=-.049,Mh=.957,Pt=180/Math.PI,Vn=i=>i/Pt,ko=[[-60,175],[-50,130],[-130,130],[0,145]],zo=[[-20,125],[-28,45],[-45,40],[-3,142],[-50,30],[-18,30]],wh=[[-25,75],[-32,32],[-35,35],...ko,[-85,80],[-65,75],[-30,20],[-50,60],[-50,60],[-50,60],...ko,...zo,...zo,[-45,55],[-65,65]],Cr=[["right upper arm",2,[-.006,-.16,.025],[-.012,-.2785,.041],.04],["right forearm",3,[0,-.03,0],[.003,-.216,.008],.031],["right hand",4,[-.008,-.03,.004],[-.01,-.074,.004],.016],["right hand",5,[0,0,0],[0,-.065,-.01],.0085],["right hand",6,[0,0,0],[0,-.065,-.01],.0085],["left upper arm",8,[-.006,-.16,-.025],[-.012,-.2785,-.041],.04],["left forearm",9,[0,-.03,0],[.003,-.216,-.008],.031],["left hand",9,[-.005,-.265,-.01],[-.005,-.385,-.004],.016],["trunk",1,[0,.03,-.06],[0,.03,.06],.105],["trunk",1,[.01,.25,-.09],[.01,.25,.09],.1],["trunk",0,[0,.02,-.07],[0,.02,.07],.11],["head",16,[.005,.09,0],[.015,.16,0],.09],["right thigh",10,[0,-.1,0],[-.00554,-.45278,0],.066],["right shank",11,[0,-.03,0],[.00554,-.36,0],.048],["right foot",12,[-.02,-.045,0],[.12,-.055,0],.03],["left thigh",13,[0,-.1,0],[-.00554,-.45278,0],.066],["left shank",14,[0,-.03,0],[.00554,-.36,0],.048],["left foot",15,[-.02,-.045,0],[.12,-.055,0],.03]],Gn=(i,e)=>[Math.cos(e)*Math.sin(i),-Math.cos(e)*Math.cos(i),Math.sin(e)],Sh=[[.17,.95,.25],[-.15,.62,.77],[-.45,.05,.89],[-.62,-.62,.35],[-.45,-.88,-.05],[0,-.98,-.21],[.52,-.6,-.61],[.71,0,-.7],[.65,.65,-.39]],Ah=[[0,5,-65,75],[0,45,-78,72],[0,88,-88,65],[45,0,-58,75],[90,0,-45,70],[90,-35,-36,60],[90,45,-65,65],[120,25,-55,55],[165,0,-46,49],[-45,10,-45,78],[0,120,-88,40]],Rr=i=>i-2*Math.PI*Math.round(i/(2*Math.PI));function Eh(i,e){let t=Oe(i,e),n=1/Math.max(1+ye(i,e),1e-6),s=[[0,-t[2],t[1]],[t[2],0,-t[0]],[-t[1],t[0],0]],r=ye(t,t);return[0,1,2].map(o=>[0,1,2].map(c=>+(o===c)+s[o][c]+n*(t[o]*t[c]-(o===c?r:0))))}function Th(){let i=Gn(50/Pt,30/Pt),e=Yt(je([0,1,0],xe(i,i[1]))),t=Oe(i,e),n=a=>[Math.atan2(ye(a,t),ye(a,e)),Math.acos(Te(ye(a,i),-1,1))],s=(a,u,h)=>{let f=Bn(Bn(Bn(yi,2,a),0,-u),1,h),d=[-f[0][1],-f[1][1],-f[2][1]],p=zn(Eh(i,d),e),x=[f[0][0],f[1][0],f[2][0]];return Math.atan2(ye(Oe(p,x),xe(d,-1)),ye(p,x))},r=Sh.map(a=>n(Yt(a))).sort((a,u)=>a[0]-u[0]),o=Ah.map(([a,u,h,f])=>{let d=s(a/Pt,u/Pt,0);return{way:Gn(a/Pt,u/Pt),lo:d+h/Pt,hi:d+f/Pt}}),c=o[0].lo,l=a=>{let u=Gn(a[0],a[1]),[h,f]=n(u),d=r.length,p=Math.max(0,r.findIndex(v=>v[0]>h)),x=r[(p+d-1)%d],_=r[p],M=2*Math.PI,T=v=>(v%M+M)%M,I=x[1]+Te(T(h-x[0])/T(_[0]-x[0]),0,1)*(_[1]-x[1]),S=1e-12,g=0,y=0;for(let v of o){let E=Math.exp((ye(u,v.way)-1)/.1),m=Rr(v.lo-c);S+=E,g+=E*m,y+=E*(m+v.hi-v.lo)}g/=S,y/=S;let A=Rr(s(a[0],a[1],a[2])-c-.5*(g+y)),b=.5*(y-g);return[f-I,-b-A,A-b]};return{mid:i,e1:e,e2:t,edge:r,base:c,ways:o.map(a=>{let u=Rr(a.lo-c);return{way:a.way,lo:u,hi:u+a.hi-a.lo}}),past:l}}function Bo(){let i=Mh,e=[],t=[],n=[],s=b=>b+gt,r=(b,v,E)=>[b[0]+E,b[1]-v,b[2]],o=(b,v,E,m,w)=>{let R=E*mt;e.push({parent:b,rest:v,at:b<0?v:je(v,e[b].rest),m:R,c:je(m,v),i:w.map(C=>R*C*C)})},c=[0,s(.88),0],l=b=>[-.009,s(1.346+rs),b*.184],a=b=>[-.021,s(1.346+rs-.291*i),b*.225],u=[-.018,s(1.346+rs-.538*i),.235];o(-1,c,.142,r(c,-.03,-.005),[.09,.1,.09]),o(0,[-.02,s(1),0],.356,r(c,-.279,.002),[.151,.115,.151]),o(1,l(1),.027,r(l(1),.135*i,-.006),[.088*i,.03,.088*i]),o(2,a(1),.0172,r(a(1),.0965,.003),[.064,.025,.064]),o(3,u,.0058-3*9e-4,r(u,.05,-.012),[.03,.028,.036]);for(let b of[[u[0]+.006,u[1]-.08,u[2]+.004],[u[0]-.03,u[1]-.078,u[2]+.004],[u[0]-.011,u[1]-.066,u[2]-.042]])o(4,b,9e-4,r(b,.034,0),[.022,.01,.022]);o(1,l(-1),.027,r(l(-1),.135*i,-.006),[.088*i,.03,.088*i]),o(8,a(-1),.023,r(a(-1),.156*i,.005),[.112*i,.025,.112*i]);for(let b of[1,-1]){let v=e.length,E=[0,s(.88),b*.09353],m=[-.00554,s(.42722),b*.086],w=[0,s(0),b*.0772];o(0,E,.1,r(E,.2,-.003),[.132,.055,.132]),o(v,m,.046,r(m,.19,.003),[.124,.035,.124]),o(v+1,w,.014,r(w,.033,.047),[.035,.067,.067])}let h=[0,s(.88+.552+rs),0];o(1,h,.082,r(h,-.107,.012),[.092,.075,.092]);let f=(mt/80)**.7,d=(b,v,E,m,w,R,C,L,D)=>{let U=Vn(w),V=Vn(R),F=wh[n.length];t.push({name:b,body:v,axis:E,sign:m}),n.push({lo:U,hi:V,lim:[Vn(F[0]),Vn(F[1])],r0:L,best:[U+.45*(V-U),U+.55*(V-U)],peak:C.map((P,N)=>P*f/L[N]),damp:D,stop:15*Math.max(...C)})},p=(b,v)=>{d("shoulder flexion",v,2,1,-45,165,[75,70],[.036,.036],.5),d("shoulder abduction",v,0,-b,-35,100,[60,60],[.036,.036],.5),d("shoulder rotation in",v,1,b,-70,80,[40,30],[.025,.022],.3),d("elbow flexion",v+1,2,1,2,145,[62,48],[.032,.025],.3)};d("spine flexion",1,2,-1,-20,70,[150,320],[.07,.06],6),d("spine side bend right",1,0,1,-30,30,[150,150],[.08,.08],5),d("spine twist left",1,1,1,-40,40,[90,90],[.06,.06],4),p(1,2),d("forearm pronation",3,1,1,-85,85,[9,9],[.01,.01],.08),d("wrist flexion",4,0,1,-65,75,[11,8],[.015,.013],.06),d("wrist to thumb side",4,2,1,-30,22,[10,10],[.018,.018],.06),d("index flexion",5,0,1,-50,60,[2.4,.9],[.01,.008],.006),d("middle flexion",6,0,1,-50,60,[2.4,.9],[.01,.008],.006),d("thumb flexion",7,0,-1,-50,60,[4,1.5],[.011,.009],.008),p(-1,8);for(let[b,v]of[[1,10],[-1,13]])d("hip flexion",v,2,1,-25,125,[240,340],[.052,.062],4),d("hip abduction",v,0,-b,-28,45,[150,150],[.052,.052],3),d("hip rotation in",v,1,b,-45,40,[60,60],[.03,.03],1.5),d("knee flexion",v+1,2,-1,-3,145,[170,300],[.036,.044],2),d("ankle toes up",v+2,2,1,-50,35,[90,240],[.038,.047],1.5),d("ankle sole in",v+2,0,b,-28,28,[55,55],[.03,.03],.8);d("neck flexion",16,2,-1,-45,55,[25,42],[.035,.035],.6),d("neck twist left",16,1,1,-65,65,[15,15],[.03,.03],.4);let x=[],_=(b,v,E,m,w)=>x.push({body:b,a:v,b:E,r:m,zone:w});for(let[b,v,E]of[[0,5,-1],[1,6,-1],[2,7,1]]){let m=v===7?.048:.042,w=.036,R=Math.cos(Vn(38)),C=Math.sin(Vn(38)),L=[0,-m,0];_(v,[0,-.004,0],L,.0085,2*b),_(v,L,[0,-m-w*R,E*w*C],.0085,2*b+1)}_(4,[.01,-.018,.004],[.004,-.074,.004],.013,6),_(4,[-.026,-.018,.004],[-.03,-.072,.004],.013,6),_(3,[0,-.03,0],[.003,-.216,.008],.031,7),_(2,[0,-.05,.01],[-.012,-.2785,.041],.04,8),_(1,[0,.03,-.06],[0,.03,.06],.105,9),_(1,[.01,.25,-.09],[.01,.25,.09],.1,9),_(0,[0,.02,-.07],[0,.02,.07],.11,9);for(let b of[10,13])_(b,[0,-.05,0],[-.00554,-.45278,0],.066,10),_(b+1,[0,0,0],[.00554,-.36,0],.048,10);_(16,[.005,.09,0],[.015,.16,0],.09,9),_(8,[0,-.05,-.01],[-.012,-.2785,-.041],.04,11),_(9,[0,-.03,0],[.003,-.216,-.008],.031,11),_(9,[-.005,-.265,-.01],[-.005,-.385,-.004],.016,11);let M=b=>/^left.*(arm|hand)/.test(b)?11:/hand/.test(b)?6:/forearm/.test(b)?7:/upper/.test(b)?8:/trunk|head/.test(b)?9:10,T=Cr.map(([b,v,E,m,w])=>({body:v,a:E,b:m,r:w,zone:M(b)})),I=-1,S=Array(we).fill(0),g=Array(we).fill(0),y=Array(Be).fill(I);for(let b=1;b<6;b++)y[b]=b-1;g[0]=6,t.forEach((b,v)=>{let E=v+6;if(g[b.body])y[E]=E-1;else{S[b.body]=E;let m=e[b.body].parent;y[E]=S[m]+g[m]-1}g[b.body]++});let A=y.map((b,v)=>{let E=[];for(let m=y[v];m>=0;m=y[m])E.push(m);return E});return{links:e,hinges:t,pairs:n,caps:x,parts:T,own:Rh(T,e),first:S,count:g,parent:y,up:A,size:1,weight:1,slow:1,couple:[[1,0,.4],[2,0,.4],[2,1,.3],[9,8,.5],[30,29,.3]],shoulder:Th(),tissue:[.008,.21,.02],armStop:[1e3,500]}}function Rh(i,e){let t=[],n=r=>/upper/.test(r)?1:/fore/.test(r)?2:/hand/.test(r)?3:r==="trunk"?4:r==="head"?5:/thigh/.test(r)?6:/shank/.test(r)?7:8,s=r=>/^right/.test(r)?1:/^left/.test(r)?2:0;for(let r=0;r<i.length;r++)for(let o=r+1;o<i.length;o++){let c=Cr[r][0],l=Cr[o][0],a=n(c),u=n(l),h=s(c)&&s(c)===s(l);if(c===l||h&&a<=3&&u<=3&&!(a===1&&u===3)||a===4&&(u===5||u===6)||h&&a>=6&&u>=6&&!(a===6&&u===8))continue;let f=(M,T)=>ge(e[M.body].rest,M[T]),d=i[r],p=i[o],[x,_]=Tr(f(d,"a"),f(d,"b"),f(p,"a"),f(p,"b"));t.push([r,o,Math.min(ss(je(x,_))-d.r-p.r-.004,0)])}return t}var Vo=Fn.toHalfFloat,Go=Fn.fromHalfFloat,Ho=.9,qo=32e3,Wo={pos:[Int16Array,3,(i,e)=>Math.round((i-(e===1?Ho:0))*qo),(i,e)=>i/qo+(e===1?Ho:0),Float32Array],nor:[Int8Array,3,i=>Math.round(i*127),i=>i/127,Float32Array],uv:[Uint16Array,2,Vo,Go,Float32Array],tint:[Uint16Array,3,Vo,Go,Float32Array],bone:[Uint8Array,6,i=>i,i=>i,Uint8Array],wt:[Uint16Array,6,i=>Math.round(i*65535),i=>i/65535,Float32Array],flesh:[Uint8Array,1,i=>Math.round(i*250),i=>i/250,Float32Array],part:[Uint8Array,1,i=>i,i=>i,Uint8Array],dye:[Uint8Array,1,i=>i,i=>i,Uint8Array],hem:[Float32Array,1,i=>i,i=>i,Float32Array],way:[Int8Array,4,i=>i,i=>i,Int8Array]},Ch=["pos","nor","bone","wt"],Ph=(i,e)=>{let n=i.length/7,s=new Int16Array(i.length);for(let r=0;r<7;r++)for(let o=0;o<n;o++)e?s[7*o+r]=i[r*n+o]:s[r*n+o]=i[7*o+r];return s};function Xo(i){let e=new DataView(i).getUint32(0,!0),{arrays:t,...n}=JSON.parse(new TextDecoder().decode(new Uint8Array(i,4,e))),s=4+(e+3&-4),r={Int8Array,Uint8Array,Int16Array,Uint16Array,Float32Array};return{...n,...Object.fromEntries(t.map(([o,c,l,a])=>{let u=new r[c](i,s+l,a);if(c!=="Float32Array"&&o!=="picture")for(let h=1;h<a;h++)u[h]+=u[h-1];return[o,u]}))}}function jo(i,e){let{n:t,sewn:n}=i,s={n:t,sewn:n,real:e,headless:!0},r=Uint32Array.from(i.index);for(let[c,[,l,,a,u]]of Object.entries(Wo)){let h=s[c]=new u(l*t),f=i[c];for(let d=0;d<l;d++)for(let p=0,x=d*t;p<t;p++)h[l*p+d]=a(f[x+p],d)}if(e){let{moved:c,turned:l}=i,a=c.length;for(let u of Ch){let[,h,,f]=Wo[u],d=i["real "+u];for(let p=0;p<h;p++)for(let x=0;x<a;x++)s[u][h*c[x]+p]=f(d[p*a+x],p)}for(let u of l){let h=r[3*u+1];r[3*u+1]=r[3*u+2],r[3*u+2]=h}}s.meet=Ph(i[e?"real meet":"meet"],!0);let o=0;return s.lists=i.lists.map(([c,l])=>[c,r.subarray(o,o+=l)]),s}var Ve=(i,e=0,t=1)=>Math.min(t,Math.max(e,i)),yt=(i,e)=>Ve((i-e)/(1-e)),Ih={arousal:.3,danger:0,effort:0,tired:0,breath:0,vent:.1,gaze:null,busy:0,dry:.15,cold:0,mouth:null},as=class{constructor(e,t=1){this.face=e,this.signal={...Ih},this.extra={},this.resting={},this.film=.2,this.mean=0,this.blinks=[],this.shock=null,this.shut=0,this.long=.09,this.t=0,this.seed=t*7919%2147483647||1,this.low={effort:0,arousal:.3,danger:0,tired:0},this.drives={},this.last=[0,0],this.pupil=.15,this.next=.8,this.heat=0,this.sweat=0,this.red=0}random(){return(this.seed=this.seed*16807%2147483647)/2147483647}push(e){this.shock={t:0,size:Ve(e*(.7+.5*this.low.danger))}}blink(e){this.shut<=-.1&&(this.shut=this.long=e??.09,this.blinks.push(this.t),this.blinks.length>60&&this.blinks.shift())}get rate(){let e=this.blinks.filter(t=>t>this.t-60).length;return Math.round(e*60/Math.min(60,Math.max(10,this.t)))}step(e){let t=this.signal,n=this.face,s=this.low,r={};this.t+=e;for(let v in s)s[v]+=(t[v]-s[v])*(1-Math.exp(-e/(v==="tired"?1:.25)));let o=(v,E)=>{r[v]=(r[v]??0)+E},{effort:c,arousal:l,danger:a}=s,u=n.openLook?s.tired*s.tired:s.tired;o("levatorPalpebrae",Ve(.5+.16*(l-.3)+.32*a-.27*u*(1-.7*a),.08,1)),o("corrugator",.75*c**1.3),o("procerus",.3*c*c),o("oculiOrbital",.6*yt(c,.25)),o("risorius",.55*yt(c,.5)),o("platysma",.5*yt(c,.6)),o("levatorLabii",.35*yt(c,.55));let h=yt(c,.3)*(1-yt(t.vent,.5));o("masseter",.22*h),o("temporalis",.22*h),o("frontalisInner",.22*u),o("depressorAnguli",.16*u),o("openers",.05*yt(u,.4)),o("frontalisInner",.55*a),o("frontalisOuter",.3*a),o("corrugator",.35*a),o("risorius",.3*a),o("platysma",.22*a);let f=(1-yt(a,.05))*(1-c)*(1-.7*u);o("zygomaticusMajor",.1*f),o("oculiOrbital",.03*f),o("corrugator",.1*t.busy);let d=yt(t.vent,.35),p=Ve(t.breath),x=Ve(-t.breath);o("levatorAlaeque",(.1+.25*t.vent)*p),o("openers",d*(.3+.1*p)),o("orisOuter",.22*d*x),o("platysma",.15*d*p);let _=t.mouth?1:0,M=17*(1+.55*_)*(1-.72*t.busy*(1-.5*u))*(1+1.1*t.dry)*(1+.5*u)*(1+.3*(l-.3))/1.165;this.film-=e*M/60/(this.mean||=.35+1.3*this.random()),this.film<=0&&(this.blink(.085+.13*u*u+.03*this.random()),this.film=1,this.mean=0);let T=n.eyes[0],I=n.wanted?.(0)??[T.yaw,T.pitch];if(Math.hypot(I[0]-T.yaw,I[1]-T.pitch)>.5&&this.random()<e*9&&this.blink(),(this.next-=e)<=0){let v=1-t.busy,E=!t.busy&&(!t.gaze||t.free)&&this.random()<.16*(1-a),m=E?.06+.13*this.random():(.005+.021*this.random())*(.4+.6*v),w=this.random()*6.283;n.wander=[m*Math.cos(w),m*Math.sin(w)*(E?.4:.8)],this.next=.5+1.9*this.random()}if(this.shut-=e,this.shut>0&&(o("oculiLid",1),r.levatorPalpebrae=0),this.shock){let v=this.shock,E=v.t+=e,m=v.size,w=(L,D,U)=>Ve((E-L)/.02)*(1-Ve((E-D)/U));w(.04,.12,.05)>.1&&(o("oculiLid",m*1.4),o("oculiOrbital",.8*m));let R=w(.06,.16,.12);o("platysma",.8*m*R),o("risorius",.6*m*R),o("corrugator",.5*m*R),o("masseter",.15*m*R);let C=w(.25,.7+.5*m,.7);o("frontalisInner",.8*m*C),o("frontalisOuter",.75*m*C),this.shut<=0&&o("levatorPalpebrae",.3*m*C),o("openers",.2*m*C),E>2.6&&(this.shock=null)}let g=t.mouth;if(n.jaw.held=g?.jaw??null,g){let v=g.shut??0,E=g.open??0,m=g.round??0;o("orisInner",v),o("orisOuter",m),o("mentalis",.55*v),o("depressorLabii",E),o("levatorLabii",.55*E)}let y=Ve(.75*c+.45*yt(t.vent,.2));this.heat+=(y-this.heat)*(1-Math.exp(-e/(y>this.heat?14:45))),this.red+=(Ve(.35*c+.75*this.heat)-this.red)*(1-Math.exp(-e/3)),this.sweat+=(Ve(1.5*(this.heat-.3))-this.sweat)*(1-Math.exp(-e/(this.heat>.3?16:60)));let A=Object.keys(this.extra).length?this.extra:this.resting,b=A===this.extra?1:(1-.8*a)*(1-.6*c);for(let v in A){let E=Array.isArray(A[v])?A[v].map(m=>m*b):A[v]*b;r[v]=Array.isArray(E)?[(r[v]??0)+E[0],(r[v]??0)+E[1]]:(r[v]??0)+E}n.drive.fill(0);for(let v in r)Array.isArray(r[v])?(n.set(v,r[v][0],0),n.set(v,r[v][1],1)):n.set(v,r[v]);this.drives=r,n.gaze=t.gaze,this.pupil+=((this.face.openLook?.175:.115)+.075*l+.04*a-.02*u-this.pupil)*(1-Math.exp(-e/.4))}settle(){let e=this.signal;for(let t in this.low)this.low[t]=e[t];this.heat=Ve(.75*e.effort+.45*yt(e.vent,.2)),this.red=Ve(.35*e.effort+.75*this.heat),this.sweat=Ve(1.5*(this.heat-.3))}look(e){let t=this.low,n=this.signal;e.pupil.value=this.pupil,e.flush.value=this.red,e.sweat&&(e.sweat.value=this.sweat,e.cold.value=n.cold??0,e.dry.value=Ve(n.dry-.1)),e.pale.value=Ve(t.danger-.3*t.effort),e.tired.value=t.tired,e.sore.value=Ve(.55*t.tired+.5*(n.dry-.3)),e.wet.value=Ve(1-n.dry*1.1)}};var Pr={Ana:{zygomaticusMajor:[.09,.125],orisInner:.03,orisOuter:.2,mentalis:.14,buccinator:.03,oculiOrbital:[.02,.03],frontalisOuter:.04,levatorPalpebrae:.15}},mx={Rest:{},Relaxed:Pr.Ana,Puzzled:{frontalisInner:[.38,0],frontalisOuter:[.95,0],corrugator:[.22,.75],procerus:[0,.15],oculiOrbital:[0,.16],orisInner:.16,mentalis:.2,buccinator:[0,.5],depressorAnguli:[.04,.2]},Smile:{zygomaticusMajor:.75,oculiOrbital:.26,levatorLabii:.1},"Open smile":{zygomaticusMajor:1,oculiOrbital:.4,levatorLabii:.35,openers:.22},"One-sided smile":{zygomaticusMajor:[.1,.8],buccinator:[0,.3]},Frown:{corrugator:.9,procerus:.4,depressorAnguli:.25},"Raised brows":{frontalisInner:.8,frontalisOuter:.8,levatorPalpebrae:.8},"Worried brows":{frontalisInner:.9,corrugator:.6,depressorAnguli:.4},"Wrinkled nose":{levatorAlaeque:.9,levatorLabii:.5,corrugator:.5,procerus:.7,oculiOrbital:.4},"Round lips":{orisOuter:.8,openers:.06},"Pressed lips":{orisInner:.8,mentalis:.3,buccinator:.4},"Pushed-up chin":{mentalis:.9,depressorAnguli:.5},"Tight shut eyes":{oculiLid:1,oculiOrbital:.9,corrugator:.5},Wink:{oculiLid:[1,0],oculiOrbital:[.6,0],zygomaticusMajor:[.3,0]},"Wide open mouth":{openers:1}};var Fe=(i,e,t)=>{let n=Math.min(1,Math.max(0,(t-i)/(e-i)));return n*n*(3-2*n)},Lh=i=>{let e=i>>>0||1;return()=>{e=e+1831565813|0;let t=Math.imul(e^e>>>15,1|e);return t=t+Math.imul(t^t>>>7,61|t)^t,((t^t>>>14)>>>0)/4294967296}},$o=i=>{let e=2166136261;for(let t of[...i.at,...i.move,...i.eyes.flatMap(n=>[n.r,n.gap])])e=Math.imul(e^Math.round(t*1e6),16777619);return e>>>0},Ir={chin:3.4,nose:2.4,bridge:1.3,eye:1.3,brow:2.9,corner:2.3,cheek:2.6,jaw:2.8,ear:3,lid:.12,lump:.8,fold:1.3};function Dh(i){let e=(s,r,o)=>{let c=Math.imul(s,374761393)^Math.imul(r,668265263)^Math.imul(o,1274126177)^i;return c=Math.imul(c^c>>>13,1274126177),((c^c>>>16)>>>0)/4294967296*2-1},t=s=>s*s*(3-2*s),n=(s,r,o)=>s+(r-s)*o;return(s,r,o)=>{let c=Math.floor(s),l=Math.floor(r),a=Math.floor(o),u=t(s-c),h=t(r-l),f=t(o-a),d=(p,x,_)=>e(c+p,l+x,a+_);return n(n(n(d(0,0,0),d(1,0,0),u),n(d(0,1,0),d(1,1,0),u),h),n(n(d(0,0,1),d(1,0,1),u),n(d(0,1,1),d(1,1,1),u),h),f)}}function Nh(i,e,t){let n=(-3.9-e)/3.6;if(n<-.3||n>1.3)return 0;let s=i-(2+1.45*n+.25*Math.sin(3.1*n)),r=Fe(-.3,.15,n)*Fe(1.3,.6,n);return t*r*(-Math.exp(-((s/.28)**2))+.75*Math.exp(-(((s-.75)/.6)**2)))}function Yo(i,e=1,t=.3){let n=Lh($o(i)),s=m=>{let w=n()*2-1;return e*Ir[m]*Math.sign(w)*(.5+.5*Math.abs(w))},r=m=>{let w=s(m);return[w*.5,-w*.5]},[o,c]=i.eyes,l=(o.at[1]+c.at[1])/2,a=(o.at[2]+c.at[2])/2,u=i.size,h=.001,f=Math.abs(o.at[2]-c.at[2])/2/u,d=o.at[0],p=s("chin"),x=s("nose"),_=s("bridge"),M=r("eye"),T=r("brow"),I=r("corner"),S=r("cheek"),g=r("jaw"),y=r("ear"),A=r("lid"),b=r("fold"),v=Dh($o(i)),E=(m,w)=>Math.exp(-m*m-w*w);return{eye:M.map(m=>m*h),lid:A,move(m,w,R,C){let L=-(R-a)/u,D=(w-l)/u,U=(m-d)/u,V=L>0?0:1,F=Math.abs(L),P=Math.hypot(F-f,D),N=1-Fe(2.3,3.9,P),z=Fe(0,.8,F),G=Fe(-7,-3,U),q=p*Fe(-2,-11,D)*G+x*E(L/1.7,(D+3.6)/1.7)*Fe(-.5,1.5,U)-_*E(L/1.1,(D+.6)/1.3)*Fe(-1.5,.5,U),B=0,X=0;q*=1-N,B+=M[V]*N+(T[V]*E((F-3.4)/2.4,(D-2.7)/1.3)*Fe(1.5,2.7,P)+I[V]*E((F-2.7)/1.4,(D+6.9)/1.4)+y[V]*Fe(-3.5,-6,U)*Fe(6.2,7.6,F)*Fe(-9,-5,D)*Fe(5,2,D))*z;let H=(S[V]*E((F-4.6)/2.2,(D+4.2)/2.4)+g[V]*E((F-6)/2.2,(D+7.6)/2.6))*z*(1-N)*G;return q+=(V?-1:1)*H*.75,X+=H*.5,C[0]=X*h,C[1]=B*h,C[2]=-q*h,C},lump(m,w,R){let C=-(R-a)/u,L=(w-l)/u,D=(m-d)/u,U=Math.abs(C),V=Fe(2.3,3.6,Math.hypot((U-f)*.9,L))*Math.max(Fe(2.7,3.7,U),Fe(1.1,2.1,Math.abs(L+6.8)))*Fe(-9,-5,D)*Fe(9,6.5,L),F=Nh(U,L,(Ir.fold*(.35+.75*t)*e+b[C>0?0:1]*.45)*h)*Fe(-5,-2,D);if(!V)return F;let P=1/(u*100);return F+Ir.lump*e*h*V*(.75+.7*t)*(.75*v(m*P*34+5,w*P*34,R*P*34)+.6*v(m*P*62,w*P*62,R*P*62)+.42*v(m*P*128+9,w*P*128,R*P*128))}}}var Uh={u1:Uint8Array,i1:Int8Array,u2:Uint16Array,i2:Int16Array,f4:Float32Array};function cs(i){let e=new DataView(i),t=e.getUint32(4,!0),n=JSON.parse(new TextDecoder().decode(new Uint8Array(i,8,t))),s={...n,a:{}};if(String.fromCharCode(...new Uint8Array(i,0,4))!=="LGF1")throw Error("not a face file");for(let[r,o]of Object.entries(n.a))s.a[r]=new Uh[o.t](i,8+t+o.at,o.n),s.a[r].k=o.k??1;return s}var Ge=(i,e=0,t=1)=>Math.min(t,Math.max(e,i)),Wn=(i,e,t,n)=>i+(e-i)*(1-Math.exp(-t/n)),Oh=.015,Fh=.05,kh=.035,zh=.77,Bh={inertia:.0011,stiff:6.2,damp:.055,arm:{masseter:.034,temporalis:.031,openers:.04},force:{masseter:190,temporalis:140,openers:48},most:.56,slide:[.012,-.004],thrust:.007,side:.008},ls=class{constructor(e,t,{uneven:n=1,age:s=.3,wide:r=1,soft:o=0}={}){let c=this.common=e,l=c.a,a=t.a,u=this.n=c.points,h=this.all=u+c.extra;this.person=t,this.size=t.size,this.ids=c.muscles.map(E=>E.id),this.at=Object.fromEntries(this.ids.map((E,m)=>[E,m]));let f=this.M=c.muscles.length;this.openLook=!1,this.wander=[0,0],this.drive=new Float32Array(2*f),this.act=new Float32Array(2*f),this.force=new Float32Array(2*f),this.pull=c.muscles.filter(E=>l["u_"+E.id]).map((E,m)=>({m:E,i:m,k:this.at[E.id],ids:l["i_"+E.id],u:l["u_"+E.id]}));let d=this.pull.length;this.q=new Float32Array(2*d),this.short=new Float32Array(2*d),this.rest=new Float32Array(3*u);for(let E=0;E<3*u;E++)this.rest[E]=a.p[E]*a.p.k+t.at[E%3];r!==1&&this.widen(t.eyes,r),o&&this.soften(t.eyes,o);let p=this.uneven=Yo(t,n,s),x=[0,0,0];n&&this.bend(p,x,l),this.lid=a.lid,this.grow=r,this.hold=a.hold,this.pos=new Float32Array(3*h),this.nor=new Float32Array(3*h),this.d=new Float32Array(3*u),this.fold=new Float32Array(2*h),this.W=Float32Array.from(l.jaw,E=>E/65535),this.lidded=[];for(let E=0;E<u;E++)this.hold[E]&&this.lidded.push(E);this.jaw={open:0,speed:0,thrust:0,side:0,bite:0,held:null,R:new Float32Array([1,0,0,0,1,0,0,0,1]),t:new Float32Array(3)};let[,_,M]=c.condyle,T=this.size,I=t.move;this.condyle=[M*T+I[0],_*T+I[1],I[2]],this.eyes=t.eyes.map((E,m)=>({...E,r:E.r*r,at:[E.at[0]-(r-1)*E.r,E.at[1]+p.eye[m],E.at[2]],droop:p.lid[m],yaw:0,pitch:0,up:0,low:0,side:m?-1:1})),this.gaze=null,this.look=[0,0],this.water=0,this.contact=new Float32Array(9),this.time=0;let S=this.pair=Array.from(l.lipU,(E,m)=>[E,l.lipL[m]]),g=this.press=[...Array(9).keys()].map(E=>({ids:l["i_c"+E],u:l["u_c"+E]})),y=new Map;g.forEach((E,m)=>E.ids.forEach((w,R)=>y.set(m*65536+w,E.u[3*R+1]*E.u.k))),this.A=[...Array(9).keys()].map(E=>[...Array(9).keys()].map(m=>{let[w,R]=S[2*E+1];return(y.get(m*65536+w)??0)-(y.get(m*65536+R)??0)}));let A=new Uint8Array(u);for(let E of this.pull)E.ids.forEach((m,w)=>{let R=3*w;(Math.abs(E.u[R])+Math.abs(E.u[R+1])+Math.abs(E.u[R+2]))*E.u.k>.02&&(A[m]=A[l.mirror[m]]=1)});for(let E=0;E<u;E++)(this.W[E]>.004||this.hold[E])&&(A[E]=1);let b=[];for(let E=0;E<l.tri.length;E+=3){let m=[0,1,2].map(w=>l.tri[E+w]<u?l.tri[E+w]:l.dup[l.tri[E+w]-u]);m.some(w=>A[w])&&b.push(3*m[0],3*m[1],3*m[2])}this.near=Uint32Array.from(b);let v=new Uint8Array(u);for(let E of this.near)v[E/3]=1;this.live=Uint32Array.from([...Array(u).keys()].filter(E=>v[E])),this.first=null;for(let[E,m]of this.eyes.entries()){let w=R=>Array.from(R,C=>E?this.common.a.mirror[C]:C).map(C=>Math.atan2(this.rest[3*C+1]-m.at[1],this.rest[3*C]-m.at[0]));m.top=Math.max(...w(this.common.a.lashU)),m.base=Math.min(...w(this.common.a.lashL))}this.L0=[l.foldA,l.foldB].map(E=>{let m=new Float32Array(u);for(let w=0;w<u;w++)m[w]=this.gap(this.rest,E[2*w],E[2*w+1]);return m}),this.shut0=S.map(([E,m])=>Math.min(0,this.rest[3*E+1]-this.rest[3*m+1])),this.pose()}widen(e,t){let{rest:n,n:s}=this;for(let r=0,o=0;r<s;r++,o+=3)for(let c of e){let l=n[o]-c.at[0]-c.r,a=n[o+1]-c.at[1],u=n[o+2]-c.at[2],h=Ge((Math.hypot(l+c.r,a,u)-.016)/.014),f=(t-1)*(1-h*h*(3-2*h));f>0&&(n[o]+=f*l,n[o+1]+=f*a,n[o+2]+=f*u)}}soften(e,t){let{rest:n,n:s}=this,r=e[0].at[0],o=(e[0].at[1]+e[1].at[1])/2,c=(e[0].at[2]+e[1].at[2])/2,l=(h,f,d)=>{let p=Ge((d-h)/(f-h));return p*p*(3-2*p)},a=(h,f)=>Math.exp(-h*h/(f*f)),u=this.pairY??(this.pairY=(()=>{let h=this.common.a.lipU,f=h[h.length>>1];return(n[3*f+1]-o)*1e3})());for(let h=0,f=0;h<s;h++,f+=3){let d=(n[f]-r)*1e3,p=(n[f+1]-o)*1e3,x=(n[f+2]-c)*1e3,_=Math.abs(x),M=0,T=0,I=0,S=l(-20,-92,p)*l(-155,-112,p)*l(-110,-30,d);I-=x*.018*S;let g=l(u+14,u-34,p)*l(-155,-112,p)*l(-75,0,d);I-=x*.02*g,T-=2.2*g,M+=.8*g,M+=(-.5-.9*a(_,12))*a(p-19,11)*a(_,40)*l(-20,5,d)+1.2*a(p-18,7)*a(_-34,16)*l(-30,-5,d)-.8*a(p-10.5,3.5)*a(_-27,14)*l(-30,-5,d);let y=Math.exp(-((_/21)**4))*l(-60,-44,p)*l(14,-6,p)*l(-10,10,d);I-=x*.13*y;let A=y*a(p+36,16);M-=.3*A,T-=.9*A,I+=x*.05*y;let b=a(p+9,13);M+=1.5*b*a(_,5)*l(-15,5,d),I-=Math.sign(x)*.7*b*a(_-9,5)*l(-15,5,d);let v=(p-u)/7,E=Math.exp(-((_/24)**4))*l(0,14,d);T-=(v>0?.25:.3)*v*Math.exp(.5*(1-v*v))*E*Math.exp(-((_/22)**4)),M-=.4*a(v,1.25)*E;let m=a(p+23,11)*a(_-50,17)*l(-60,-20,d),w=a(p+56,17)*a(_-46,17)*l(-60,-20,d);M+=1.3*m-1.8*w,I+=Math.sign(x)*(.7*m-1.5*w),M-=1.5*a(p+40,13)*a(_-34,11)*l(-40,-10,d);let R=-108+36*Math.min(1.1,_/58)**1.5,C=l(3,-9,p-R)*l(-40,-14,p-R)*l(-85,-55,d)*l(6,18,_);T+=1.8*C,I-=Math.sign(x)*.8*C;let L=a(p+74,13)*a(d+58,17)*l(35,50,_);I+=Math.sign(x)*3*L;let D=Ge((-38-p)/(-38-u),-.3,1.3),U=a(_-19-12*D,5.5)*l(-.15,.5,D)*l(1.05,.6,D)*l(-20,5,d);M-=2.2*U-.8*a(_-27-12*D,6)*l(-.1,.5,D)*l(1,.6,D)*l(-20,5,d);let V=Ge((u+3-p)/16,-.3,1.3);M-=.55*a(_-27-2*V,5)*l(-.2,.15,V)*l(1.15,.6,V)*l(-30,-5,d);let F=p-u+1.4+.32*(_-20);M+=2.5*a(F,F>0?2.2:3.2)*a(_-23.8,4)*l(17.6,20,_)*l(-30,-5,d);let P=Ge((_-13)/22),N=a(Math.hypot(_-13-22*P,p+10+11*P**1.4),4)*l(-30,-5,d);M-=.9*N,M-=.5*a(p+21,6)*a(_-25,10)*l(-20,5,d),I-=Math.sign(x)*.8*a(p-24,16)*a(_-64,12),I+=Math.sign(x)*2.2*a(_-21,11)*a(p-u+34,15)*l(-60,-25,d),T-=1.2*l(-15,-42,p)*l(-155,-112,p)*l(-75,0,d),T-=2.8*l(-46,-78,p)*l(-155,-112,p)*l(-75,0,d)*(1-g);let z=Math.min(80,79.5+.13*p),G=l(0,11,_-z)*l(-132,-122,d)*l(-52,-62,d)*l(-80,-70,p)*l(10,0,p);I-=Math.sign(x)*.36*(_-z)*G,T+=.06*(p+34)*G;let q=l(-112,-134,p)*l(-158,-138,p);I+=x*.05*q;let B=Ge((-66-p)/104),X=a(_-60+46*B,8-2*B)*l(-62,-90,p)*l(-158,-138,p)*l(-95,-70,d);M+=1.8*X,I+=Math.sign(x)*1.2*X*(1-B),M-=1.1*a(_-38+40*B,7)*l(-105,-125,p)*l(-158,-138,p)*l(-75,-60,d),M+=1.9*a(p+132,9)*a(_,9)*l(-70,-55,d);let H=l(-150,-100,p)*l(-60,-30,d);I+=(.9*a(p-u+36,22)+.5*a(p+30,14)*a(_,16))*H,T+=(.7*a(p-21,6)*x/40-.25*a(p-u,9)*x/25)*a(_,60)*H,M+=.5*(x/45)*a(p+38,11)*H,n[f]+=M*t/1e3,n[f+1]+=T*t/1e3,n[f+2]+=I*t/1e3}}bend(e,t,n){let{rest:s,n:r}=this,o=new Float32Array(3*r),c=n.tri,l=a=>3*(a<r?a:n.dup[a-r]);for(let a=0;a<c.length;a+=3){let u=l(c[a]),h=l(c[a+1]),f=l(c[a+2]),d=[0,1,2].map(_=>s[h+_]-s[u+_]),p=[0,1,2].map(_=>s[f+_]-s[u+_]),x=[d[1]*p[2]-d[2]*p[1],d[2]*p[0]-d[0]*p[2],d[0]*p[1]-d[1]*p[0]];for(let _ of[u,h,f])for(let M=0;M<3;M++)o[_+M]+=x[M]}for(let a=0,u=0;a<r;a++,u+=3){let h=n.part[a]||this.person.a.hold[a]?0:e.lump(s[u],s[u+1],s[u+2])/(Math.hypot(o[u],o[u+1],o[u+2])||1);e.move(s[u],s[u+1],s[u+2],t);for(let f=0;f<3;f++)s[u+f]+=t[f]+h*o[u+f]}}gap(e,t,n){return Math.hypot(e[3*t]-e[3*n],e[3*t+1]-e[3*n+1],e[3*t+2]-e[3*n+2])}set(e,t,n){let s=2*this.at[e];n!==1&&(this.drive[s]=Ge(t)),n!==0&&(this.drive[s+1]=Ge(t))}get(e,t){return this.act[2*this.at[e]+t]}step(e){e=Math.min(e,.05),this.time+=e;let{act:t,drive:n,pull:s,q:r,short:o,force:c}=this,l=s.length,a=this.common.a.link;for(let u=0;u<t.length;u++)t[u]=Wn(t[u],n[u],e,n[u]>t[u]?Oh:Fh);for(let{m:u,i:h,k:f}of s)for(let d of[0,1]){let p=t[2*f+d]*u.F*Ge(1-o[2*h+d]/u.run,0,1.3);c[2*f+d]=p,r[2*h+d]=Wn(r[2*h+d],p,e,kh)}for(let u=0;u<l;u++)for(let h of[0,1]){let f=0;for(let d=0;d<l;d++)f+=a[u*l+d]*r[2*d+h]+a[l*l+u*l+d]*r[2*d+1-h];o[2*u+h]=f}this.stepJaw(e),this.stepEyes(e)}stepJaw(e){let t=Bh,n=this.jaw,s=(S,g)=>r[2*this.at[S]+g],r=this.act,o=S=>s(S,0)+s(S,1),c=Math.max(1,Math.ceil(e*480)),l=e/c,a=o("masseter")*t.arm.masseter*t.force.masseter+o("temporalis")*t.arm.temporalis*t.force.temporalis,u=o("openers")*t.arm.openers*t.force.openers;for(let S of["masseter","temporalis","openers"])for(let g of[0,1])this.force[2*this.at[S]+g]=s(S,g)*t.force[S];if(n.held!==null){let S=Ge(n.held,0,t.most);n.speed=(S-n.open)/Math.max(e,.001),n.open=S,n.bite=0}else for(let S=0;S<c;S++){let g=Math.max(0,n.open-t.most),y=t.stiff+60*(g>0),A=u-a-t.stiff*n.open-60*g;n.speed=(n.speed+l*A/t.inertia)/(1+l*t.damp/t.inertia+l*l*y/t.inertia),n.open+=l*n.speed,n.bite=0,n.open<0&&(n.open=0,n.speed=0,n.bite=Math.max(0,a-u)/.07)}let h=s("pterygoid",0),f=s("pterygoid",1);n.thrust=Wn(n.thrust,t.thrust*(h+f)/2,e,.05),n.side=Wn(n.side,t.side*(f-h),e,.05);let d=Math.cos(n.open),p=Math.sin(n.open),x=n.side/.1,_=n.open/t.most,M=n.R;M.set([d,p,x,-p,d,0,-x*d,-x*p,1]);let T=this.condyle,I=[Math.min(.015,_*t.slide[0]+n.thrust),_*t.slide[1]-.25*n.thrust,-.25*n.side];for(let S=0;S<3;S++)n.t[S]=T[S]+I[S]-M[3*S]*T[0]-M[3*S+1]*T[1]-M[3*S+2]*T[2]}wanted(e){let t=this.gaze,n=this.eyes[e],s=.07*Math.sign(n.at[2]-this.eyes[1-e].at[2]),r=this.wander[0]+s,o=this.wander[1];if(!t)return[r,o];let c=Math.max(.05,t[0]-n.at[0]),l=t[1]-n.at[1],a=t[2]-n.at[2];return[Ge(Math.atan2(a,c)+r,-.75,.75),Ge(Math.atan2(l,Math.hypot(c,a))+o,-.7,.5)]}sense(e,t){let n=this.at[e],s=this.pull.find(o=>o.k===n),r=s?this.short[2*s.i+t]/s.m.run:0;return{active:this.act[2*n+t],force:this.force[2*n+t],shorter:r,left:Math.max(0,1-r)}}stepEyes(e){for(let[t,n]of this.eyes.entries()){let[s,r]=this.wanted(t),o=s-n.yaw,c=r-n.pitch,l=Math.hypot(o,c),a=l>1e-6?Math.min(1,e*Math.min(8.7,25*l+.3)/l):0;n.yaw+=o*a,n.pitch+=c*a;let u=this.act[2*this.at.levatorPalpebrae+t],h=this.act[2*this.at.oculiLid+t],f=this.act[2*this.at.oculiOrbital+t],d=-n.pitch*(n.pitch>0?1.05:.85)/n.gap,p=this.openLook?.19:Ge((n.top-.335)/n.gap,.1,.34)+n.droop,x=this.openLook?.055:Ge((-.43-n.base)/n.gap,0,.2),_=Ge(p+(u>.5?-.32:.85)*Math.abs(u/.5-1)+1.6*h+.25*f+d*(1-Math.min(1,1.6*h)),-.68,1),M=Ge(x+.55*h+.28*f+n.pitch*(n.pitch>0?.95:.62)/n.gap,-.25,this.openLook?.3+.15*h:.42);n.up=Wn(n.up,_,e,_>n.up?this.openLook?.018:.026:.042),n.low=Wn(n.low,M,e,.03);let T=this.openLook?zh:1;n.closed=n.up+n.low>=T,n.closed&&(n.up=T-n.low)}}pose(){let{d:e,pos:t,rest:n,W:s,n:r,size:o,common:{a:c}}=this,l=c.mirror;e.fill(0);let a=(S,g,y,A)=>{let b=y*g.k;if(!(Math.abs(b)*127<2e-4))if(A)for(let v=0,E=0;v<S.length;v++,E+=3){let m=3*l[S[v]];e[m]-=b*g[E],e[m+1]+=b*g[E+1],e[m+2]+=b*g[E+2]}else for(let v=0,E=0;v<S.length;v++,E+=3){let m=3*S[v];e[m]+=b*g[E],e[m+1]+=b*g[E+1],e[m+2]+=b*g[E+2]}};for(let{m:S,i:g,ids:y,u:A}of this.pull)for(let b of[0,1])a(y,A,this.q[2*g+b]/S.Fu,b);let u=this.jaw,h=u.R,f=u.t,d=S=>{let g=3*S,y=n[g]+o*e[g+2],A=n[g+1]+o*e[g+1],b=n[g+2]-o*e[g];return A+s[S]*(h[3]*y+h[4]*A+h[5]*b+f[1]-A)},p=this.pair.map(([S,g],y)=>d(S)-d(g)-this.shut0[y]),x=this.contact.fill(0),_=!1;for(let S=0;S<12;S++)for(let g=0;g<9;g++){let y=p[2*g+1]/o;for(let A=0;A<9;A++)y+=this.A[g][A]*x[A];this.A[g][g]>1e-4&&(x[g]=Math.max(0,x[g]-y/this.A[g][g]))}for(let S=0;S<9;S++)x[S]>0&&(_=!0,a(this.press[S].ids,this.press[S].u,x[S],0));this.touch=_;for(let S=0,g=0;S<r;S++,g+=3){let y=n[g]+o*e[g+2],A=n[g+1]+o*e[g+1],b=n[g+2]-o*e[g],v=s[S];v<1e-4?(t[g]=y,t[g+1]=A,t[g+2]=b):(t[g]=y+v*(h[0]*y+h[1]*A+h[2]*b+f[0]-y),t[g+1]=A+v*(h[3]*y+h[4]*A+h[5]*b+f[1]-A),t[g+2]=b+v*(h[6]*y+h[7]*A+h[8]*b+f[2]-b))}if(this.openLook)for(let[S,g]of this.pair){let y=t[3*S+1]-t[3*g+1];if(y<=0||y>.0014)continue;let A=Ge((.0014-y)/8e-4),b=.5*y*A*A*(3-2*A);t[3*S+1]-=b,t[3*g+1]+=b}let[M,T]=this.eyes,I=.5*(M.at[2]+T.at[2]);for(let S of this.lidded){let g=3*S,y=n[g+2]<I?M:T,A=-y.up*this.lid[2*S]*this.lid.k+y.low*this.lid[2*S+1]*this.lid.k,b=Math.cos(A),v=Math.sin(A),E=n[g]-y.at[0],m=n[g+1]-y.at[1],w=n[g+2]-y.at[2],R=1-this.hold[S]/255,C=E*b-m*v+R*(t[g]-n[g]),L=E*v+m*b+R*(t[g+1]-n[g+1]),D=w+R*(t[g+2]-n[g+2]),U=Math.hypot(C,L,D),V=Math.hypot(E,m,w);U<V&&(C*=V/U,L*=V/U,D*=V/U),t[g]=y.at[0]+C,t[g+1]=y.at[1]+L,t[g+2]=y.at[2]+D}this.finish()}finish(){let{pos:e,nor:t,n,fold:s,L0:r,common:{a:o}}=this,c=o.dup,l=!this.first,a=(M,T)=>{for(let I=0;I<M.length;I+=3){let S=T(M[I]),g=T(M[I+1]),y=T(M[I+2]),A=e[g]-e[S],b=e[g+1]-e[S+1],v=e[g+2]-e[S+2],E=e[y]-e[S],m=e[y+1]-e[S+1],w=e[y+2]-e[S+2],R=b*w-v*m,C=v*E-A*w,L=A*m-b*E;t[S]+=R,t[S+1]+=C,t[S+2]+=L,t[g]+=R,t[g+1]+=C,t[g+2]+=L,t[y]+=R,t[y+1]+=C,t[y+2]+=L}},u=this.live,h=this.near;if(l){t.fill(0),a(h,T=>T),this.first=new Float32Array(3*n);let M=t.slice(0,3*n);t.fill(0),a(o.tri,T=>3*(T<n?T:c[T-n]));for(let T=0;T<3*n;T++)this.first[T]=t[T]-M[T]}else{for(let M=0;M<u.length;M++){let T=3*u[M];t[T]=this.first[T],t[T+1]=this.first[T+1],t[T+2]=this.first[T+2]}for(let M=0;M<h.length;M+=3){let T=h[M],I=h[M+1],S=h[M+2],g=e[I]-e[T],y=e[I+1]-e[T+1],A=e[I+2]-e[T+2],b=e[S]-e[T],v=e[S+1]-e[T+1],E=e[S+2]-e[T+2],m=y*E-A*v,w=A*b-g*E,R=g*v-y*b;t[T]+=m,t[T+1]+=w,t[T+2]+=R,t[I]+=m,t[I+1]+=w,t[I+2]+=R,t[S]+=m,t[S+1]+=w,t[S+2]+=R}}let f=l?n:u.length,d=o.foldA,p=o.foldB,x=r[0],_=r[1];for(let M=0;M<f;M++){let T=l?M:u[M],I=3*T,S=t[I],g=t[I+1],y=t[I+2],A=1/(Math.sqrt(S*S+g*g+y*y)||1);t[I]=S*A,t[I+1]=g*A,t[I+2]=y*A;let b=3*d[2*T],v=3*d[2*T+1],E=e[b]-e[v],m=e[b+1]-e[v+1],w=e[b+2]-e[v+2];s[2*T]=x[T]>1e-6?1-Math.sqrt(E*E+m*m+w*w)/x[T]:0,b=3*p[2*T],v=3*p[2*T+1],E=e[b]-e[v],m=e[b+1]-e[v+1],w=e[b+2]-e[v+2],s[2*T+1]=_[T]>1e-6?1-Math.sqrt(E*E+m*m+w*w)/_[T]:0}for(let M=0;M<c.length;M++){let T=3*(n+M),I=3*c[M];e[T]=e[I],e[T+1]=e[I+1],e[T+2]=e[I+2],t[T]=t[I],t[T+1]=t[I+1],t[T+2]=t[I+2],s[2*(n+M)]=s[2*c[M]],s[2*(n+M)+1]=s[2*c[M]+1]}}};var Ko={Ana:{long:!0,seed:11,draw:3,rag:.55,pale:1,flow:"part",part:2.9,parted:1,melanin:[1.35,.95],grey:0,line:{lift:0,temple:0,soft:1,ear:1.1,close:.8},top:46,side:38,back:38,blur:.8,dome:.8,slim:9.3,flare:[1.36,1.28,1.1,.94],cut:{y:-14.5,front:1.2,layer:7.5,rag:3,hang:10.6,low:-10.6},land:-12,thick:2.2,lift:1,crown:.15,sweep:.35,move:{inner:5.6},mess:.06,wave:[14,130,.28,18],sync:.85,clump:[14,.78],fuzz:.08,fly:0,lone:14,turn:1,count:1,ends:"thin",bend:40,still:1,loose:440},Anya:{long:!0,seed:23,flow:"part",part:0,melanin:[.28,.62],grey:0,line:{lift:.1,temple:.3,soft:.6},top:44,side:42,back:42,cut:{y:-22,front:.5},thick:1.7,lift:.6,wave:[9,74,.12],clump:[12,.82],fuzz:1,fly:.06,turn:0,count:1},Nell:{seed:31,flow:"out",melanin:[7,.3],grey:0,line:{lift:-.1,temple:.1,soft:.4},form:{at:[0,7.4,-1.4],r:[13,13,13.8]},top:9,side:7,back:8,thick:1,lift:1,wave:[2.3,6.5,0],clump:[5,.3],fuzz:1.3,fly:.05,window:.22,count:1.5},Jules:{long:!0,seed:43,flow:"part",part:3.4,melanin:[1.9,.45],grey:.16,line:{lift:0,temple:.3,soft:.5},top:27,side:22,back:22,cut:{y:-7.6,front:-1.4},thick:1.6,lift:.55,wave:[1.2,130,.5],clump:[6,.5],fuzz:.7,fly:.04,turn:.9,count:1},Ruth:{seed:59,flow:"swept",order:.3,mess:.7,part:3.2,melanin:[3.2,.3],grey:.62,line:{lift:.3,temple:.5,soft:.6},top:8,side:6.5,back:7.5,cut:{y:-4.5,front:3},thick:2.6,lift:.85,wave:[5.2,21,.05],clump:[9,.8],fuzz:1.1,fly:.07,window:.5,count:1.25},Alma:{seed:67,flow:"out",melanin:[4,.2],grey:.9,line:{lift:.5,temple:.8,soft:.9},form:{at:[0,6,-1.2],r:[10.2,11,11.6]},top:4,side:3,back:3,thick:1,lift:1,wave:[1.9,5.2,0],clump:[4,.3],fuzz:1,fly:.06,window:.36,count:1.1},Eli:{seed:71,mess:.4,flow:"whorl",melanin:[5.5,.5],grey:0,line:{lift:0,temple:.1,soft:.4},top:6.6,side:1.1,back:1.6,fade:[4.6,8],thick:2.4,lift:.9,wave:[5,17,.08],clump:[8,.84],fuzz:.8,fly:.04,forward:.75,window:.5,count:1.25},Leon:{seed:83,flow:"swept",part:3.6,melanin:[1.5,.5],grey:0,line:{lift:0,temple:.4,soft:.5},top:6.2,side:2.2,back:2.6,fade:[3.5,9.5],thick:1.5,lift:.7,wave:[2.2,48,.2],clump:[6,.66],fuzz:.7,fly:.04,count:1},Omar:{seed:97,flow:"whorl",melanin:[6.5,.4],grey:.06,line:{lift:.4,temple:1.2,soft:.5},top:1.5,side:.7,back:.8,fade:[2,9],thick:.8,lift:.75,wave:[.6,14,0],clump:[4,.3],fuzz:.4,fly:.02,forward:.6,count:1.1},Robin:{seed:101,flow:"whorl",melanin:[1.9,.4],grey:.42,line:{lift:1.5,temple:2.6,peak:.8,soft:1,crown:[4.2,.72]},top:3,side:1.8,back:2.2,fade:[2,9],thick:.8,lift:.6,wave:[1,40,.2],clump:[5,.6],fuzz:.6,fly:.04,forward:.7,thin:.7,count:.85},Ian:{seed:113,flow:"swept",part:4.2,melanin:[1.2,.3],grey:.86,line:{lift:.9,temple:2,soft:.9,crown:[3.4,.4]},top:8.5,side:3.2,back:4,fade:[1,8],thick:1.3,lift:.6,wave:[2,70,.3],clump:[7,.7],fuzz:.8,fly:.06,thin:.8,count:.95},Finn:{seed:127,flow:"whorl",melanin:[1,.3],grey:.96,line:{lift:1.5,temple:3,soft:1.2,bald:[9.6,.985]},top:2.6,side:2.4,back:2.8,fade:[0,7],thick:.9,lift:.65,wave:[2.5,26,.1],clump:[6,.65],fuzz:1,fly:.1,thin:.7,count:.7}};var Dt=17,Jo=22e3;var Ut=(i,e=0,t=1)=>Math.min(t,Math.max(e,i)),ce=(i,e,t)=>i+(e-i)*t,Z=(i,e,t)=>{let n=Ut((t-i)/(e-i));return n*n*(3-2*n)},ct=(i,e)=>i[0]*e[0]+i[1]*e[1]+i[2]*e[2],Nt=i=>Math.hypot(i[0],i[1],i[2]),ve=i=>{let e=Nt(i)||1;return[i[0]/e,i[1]/e,i[2]/e]},fn=(i,e)=>[i[1]*e[2]-i[2]*e[1],i[2]*e[0]-i[0]*e[2],i[0]*e[1]-i[1]*e[0]],re=(i,e,t)=>[i[0]+e[0]*t,i[1]+e[1]*t,i[2]+e[2]*t],Kt=(i,e)=>ve(re(i,e,-ct(i,e))),Zo=i=>{let e=i*2654435761>>>0;return()=>{e=e+1831565813|0;let t=Math.imul(e^e>>>15,1|e);return t=t+Math.imul(t^t>>>7,61|t)^t,((t^t>>>14)>>>0)/4294967296}},xi=(i,e,t)=>{let n=0;if(i<=e[0])return t[0];for(;n<e.length-2&&i>e[n+1];)n++;return ce(t[n],t[n+1],Ut((i-e[n])/(e[n+1]-e[n])))},vi=(i,e,t)=>{let n=Math.sin(i*127.1+e*311.7+t*74.7)*43758.5453;return n-Math.floor(n)};function ze(i,e,t){let n=Math.floor(i),s=Math.floor(e),r=Math.floor(t),o=h=>h*h*(3-2*h),c=o(i-n),l=o(e-s),a=o(t-r),u=(h,f,d)=>vi(n+h,s+f,r+d);return ce(ce(ce(u(0,0,0),u(1,0,0),c),ce(u(0,1,0),u(1,1,0),c),l),ce(ce(u(0,0,1),u(1,0,1),c),ce(u(0,1,1),u(1,1,1),c),l),a)*2-1}var us=class{constructor({lo:e,h:t,n},s){Object.assign(this,{lo:e,h:t,n,v:s,x0:e[0],y0:e[1],z0:e[2],k:1/t,n0:n[0],n1:n[1],n2:n[2]})}at(e,t,n,s){let{x0:r,y0:o,z0:c,k:l,n0:a,n1:u,n2:h,v:f}=this,d=(e-r)*l,p=(t-o)*l,x=(n-c)*l;if(d<-1||p<-1||x<-1||d>a||p>u||x>h)return s&&(s[0]=s[2]=0,s[1]=1),.032;d=d<0?0:d>a-1.001?a-1.001:d,p=p<0?0:p>u-1.001?u-1.001:p,x=x<0?0:x>h-1.001?h-1.001:x;let _=d|0,M=p|0,T=x|0,I=d-_,S=p-M,g=x-T,y=1,A=a,b=a*u,v=_+A*M+b*T,E=f[v],m=f[v+y],w=f[v+A],R=f[v+y+A],C=f[v+b],L=f[v+y+b],D=f[v+A+b],U=f[v+y+A+b],V=E+(m-E)*I,F=w+(R-w)*I,P=C+(L-C)*I,N=D+(U-D)*I,z=V+(F-V)*S,G=P+(N-P)*S;if(s){let q=((m-E)*(1-S)+(R-w)*S)*(1-g)+((L-C)*(1-S)+(U-D)*S)*g,B=(F-V)*(1-g)+(N-P)*g,X=G-z,H=Math.sqrt(q*q+B*B+X*X)||1;s[0]=q/H,s[1]=B/H,s[2]=X/H}return(z+(G-z)*g)/4e3}},Vh=[-6,-4,-2,0,1.6,2.2,3.4,5.2,6.6,7.8,8.8,9.6,10.6],Gh=[-4,-2.8,-2.6,-2.6,3.5,4.2,4.5,5,6.2,7,8.2,9.4,11.5],Xn=[.9,13,-4.6];function Dr(i,e,t,n,s,r=0){let{line:o}=i,c=r&&r*Z(-5.4,-2.5,t)*Z(3.6,1.8,t),l=Math.abs(e),a=Z(0,4,n),u=i.seed,h=(o.lift??0)*a*Z(6,9,t),f=.22*ze(e*.9+u,t*.9,n*.9)+.12*ze(e*2.3,t*2.3+u,n*2.3)+.1*ze(u,e*.35,t*.3),d=(o.temple??0)*Math.exp(-(((l-5.2)/2)**2))*Z(5.5,8,t)*a,p=(o.peak??.25)*Math.exp(-((e/1.3)**2))*a,x=xi(t,Vh,Gh)+c-n-1.3*h-1.5*d+p+f,_=Math.hypot((t-1.4)/4.4,(n-.1)/2.7)-1;if(l>5.5&&(s||!o.ear)&&(x=Math.min(x,_*3.2)),n>-2&&t<3.2&&(x=Math.min(x,t-1.9+f)),x=Math.min(x,(t+5.4-.7*Math.exp(-((l/2.2)**2))+.14*l+1.6*f)*.42),s)return x;let M=Z(-.4*(o.soft??.5),o.soft??.5,x)*Z(9.6,8.2,n+(o.lift??0)*0-2*Z(8.6,9.6,t));if(o.ear&&l>5.5&&(M*=Z(-.1,o.ear,(Math.hypot((t-1.5)/(3.75-(t>1.5?r:0)),(n-.1)/(2.2-(n<.1?r:0)))-1)*2.9+1.6*f+.35*ze(e*3.1,t*3.1,n*3.1+u))),o.crown){let T=Math.hypot(e-Xn[0],t-Xn[1],n-Xn[2]);M*=1-o.crown[1]*(1-Z(o.crown[0]*.45,o.crown[0]*1.3,T+1.2*f))}return o.bald&&(M*=1-o.bald[1]*Z(o.bald[0]-2.4,o.bald[0]+.6,t+.22*n*Z(-6,6,n)+1.4*f)),M*(i.thin?ce(i.thin,1,Z(11,6,t)):1)}var Hh=i=>{let e=i.size,t=i.move;return{s:e,cm:n=>[-(n[2]-t[2])/e,(n[1]-t[1])/e,(n[0]-t[0])/e],m:n=>[t[0]+e*n[2],t[1]+e*n[1],t[2]-e*n[0]],dir:n=>[n[2],n[1],-n[0]],back:n=>[-n[2],n[1],n[0]]}};function Lr(i,e,t,n){let[s,r,o]=t,c=[0,-1,0],l;if(i.flow==="out")return ve(re(n,[0,.75,-.15],Z(2,8,o)));if(e===2)return Kt([i.fringe.sweep+(i.fringe.fan??0)*s,-.5,1],n);let a=[s-Xn[0],r-Xn[1],o-Xn[2]],u=Nt(a),h=Kt(a,n),f=fn(n,h),d=1.1*Math.exp(-u/3.2),p=ve([0,1,2].map(_=>h[_]*Math.cos(d)+f[_]*Math.sin(d)));if(i.flow==="part"){let _=e>=3?Ut(s/3,-1,1):e?1:-1,M=Z(-1,-6,o),T=Z(6,12,r);return l=Kt([_*ce(1,.06,M),-.55,ce(-.42,-.1,M)*T],n),ve(re(l,p,.6*M*T))}let x=Z(5,7.6,Math.abs(s));if(i.flow==="swept"){let _=-Math.sign(i.part),M=Z(-6,-2,o),T=i.order?1-Z(-2.5,3,s*-_-Math.abs(i.part)):e?0:1,I=Z(6,9,r);return l=ve(re(p,Kt([_*ce(-1,1,T),ce(-.8,.1,T),ce(-.5,-.12,T)],n),3*M*I*(i.order??1))),ve(re(l,Kt([0,-1,-.55],n),1.6*x*(T?1-I*Z(4,0,s*_):1)))}return ve(re(re(p,Kt([0,-.2,1],n),(i.forward??0)*Z(9,12.5,r)*Z(-5,0,o)),Kt([0,-1,-.35],n),1.4*x))}var ra=(i,e)=>i.tuck===2?Math.sign(e):i.tuck&&e*i.tuck>0?i.tuck:0,oa=(i,e,t,n)=>ra(i,e)&&t<5.4&&n>-2.6,aa=[[.17,.55,1.3],[.1,1.6,.4],[.035,3.9,2.1]],Lt=[.042,[.014,2.7,1],[.01,6.1,0]],Nr=[-1.2,5],la=(i,e)=>aa.reduce((t,[n,s,r])=>t+n*Math.sin(s*e+r),i.part),qh=i=>(Lt[0]+Lt[1][0]*Math.sin(Lt[1][1]*i+Lt[1][2])+Lt[2][0]*Math.sin(Lt[2][1]*i+Lt[2][2]))*Z(...Nr,i),Qo=([i,e,t])=>`${i.toFixed(4)}*sin(${e.toFixed(3)}*z+${t.toFixed(3)})`,wx=`fn partLine(z:f32)->vec2f{ return vec2f(${aa.map(Qo).join("+")},(${Lt[0].toFixed(4)}+${Lt.slice(1).map(Qo).join("+")})*smoothstep(${Nr[0].toFixed(2)},${Nr[1].toFixed(2)},z)); }`,ea=(i,e,t,n)=>oa(i,e,t,n)?4:i.fringe&&n>i.fringe.deep+.24*Math.abs(e)+1.1*ze(e*.9,n*.7,i.seed)&&Math.abs(e-.4)<i.fringe.half&&t>7.6?2:i.flow==="part"?n<-5.2||t<7&&n<-1?3:+(e>(i.parted?la(i,n):i.part+.25*Math.sin(n*.7+i.seed)+.7*ze(e*1.7,n*1.7,i.seed))):i.flow==="swept"&&!i.order&&t>6&&n>-3.5?+(e*Math.sign(i.part)>Math.abs(i.part)+.2*Math.sin(n*.8+i.seed)+.7*ze(e*1.7,n*1.7,i.seed)):i.flow==="swept"?3:0;function Wh(i,e,t,n){let s=Z(6.5,10.5,t),r=Z(1,-4,n),o=ce(ce(i.side,i.back,r),i.top,s);if(i.fade){let c=Z(i.fade[0]-5,i.fade[1],t);o=ce(.22,o,.12+.88*c)}return o}function ta(i,e,t,n,s,r,o,c){let l=e.cm(s),[a,u,h]=l,f=e.back(r),d=e.s,p=(i.crown??0)*Z(8,11.5,u)*Z(4.5,1,h),x=[0,0,0],_=.25,M=[s],T=Ut((u+4)/18),I=i.thick*ce(.22,1,T)*ce(.75,1.15,c())*(o===2?i.fringe.thick??.55:1)*(1+p),S=Wh(i,a,u,h)*ce(.94,1.04,c());if(o===2&&(S=12),i.form){let{at:F,r:P}=i.form,N=0,z=Lr(i,0,l,f);for(let G=0;G<16;G++){let q=re(l,z,N),B=Math.hypot((q[0]-F[0])/P[0],(q[1]-F[1])/P[1],(q[2]-F[2])/P[2]);N+=(1-B)*P[0]*.6,N<0&&(N=0)}S=Math.max(.5,N)*ce(.93,1.05,c())*(1+.05*ze(a*.5,u*.5,h*.5+i.seed))}let g=ve(re(Lr(i,o,l,f),f,i.flow==="out"?0:i.lift*1.6*(1+p))),y=s;{let F=i.mess??.12;g=ve(re(g,[c()-.5,c()-.5,c()-.5],2*F))}let A=.1*ze(a,u,h+i.seed),b=.1*ze(a+9,u,h),v=S<14,E=.09*Z(0,6,S)*(i.roam??1),m=[.36+.2*c(),0,.3+.2*c()],w=[6.3*ze(a*.22,h*.22,i.seed),0,6.3*ze(a*.22,i.seed,h*.22)],R=ra(i,a),C=R&&o!==2&&h>-2.6?1:0,L=[8*R,6.3+.9*c()+.1*Math.max(0,u-6),-3.1-.5*c()];o===4&&(C=0,S=h>.8?.5+.8*c():.3);let D=.5+.5*ze(a*1.7,h*1.7,i.seed+3),U=.3+1.1*c(),V=(i.cut?.layer??0)*c()**1.5;for(let F=0;F<S;F+=_){let P=e.cm(y),N=t.at(y[0],y[1],y[2],x)/d,z=e.back(x),G=n?n.at(y[0],y[1],y[2])/d:9,q=!1;if(G<N&&(q=!!i.land,n.at(y[0],y[1],y[2],x),N=G,z=e.back(x)),i.flow==="out")g=ve([g[0]+.02*(A+c()-.5),g[1]-.01*F*_,g[2]+.02*(b+c()-.5)]);else{let J=Z(4,1.6,N),Q=J*(o===2?1:v?.5:Z(-1,5,P[1])*.55+0),Re=Lr(i,o,P,z),ee=v?.05+.02*F:o===2?.3:.1+.3*Z(9,1,P[1])+.02*Math.min(F,10);g=[0,1,2].map(j=>g[j]+_*(Q*1.6*Re[j]+(j===1?-ee*2:0)+(j===0?A*.5:j===2?b*.5:0)+(v||j===1?0:E*Math.sin(F*m[j]+w[j]))));let se=Math.min(I*Z(0,o<2&&i.flow==="part"?6.5:2.2+I,F+.5),I)*(q?.2:1)*ce(1,i.dome??1,Z(0,12.5,P[1])),ne=se-N;if(ne>0){let j=ct(g,z);g=re(g,z,Math.max(0,-j)*.8+ne*(v?.5:1.1)*_*2)}else i.dome&&P[1]>3?g=re(g,z,Math.max(-.6,ne)*_*1.6):P[1]>-1&&!v&&(g=N<3.15?re(g,z,ne*.35*_):re(ve(g),ve([-P[0],-9,-1.5-P[2]]),1.2*_));if(C)if(P[2]<-2.7)C=0;else{let j=re(L,P,-1),k=Nt(j);g=re(ve(g),Kt(j,z),_*ce(2.6,.5,Z(3,10,k)))}else R&&o!==2&&P[0]*R>3&&P[1]<6&&P[1]>-3&&(g=re(g,[0,0,-1],_*1.4*Z(-3.6,-2,P[2])));if(R&&o!==2&&o!==4&&P[1]<0&&(g=re(g,[R*.55,0,i.cut.fore??0],_*.36*Z(0,-4,P[1])*Z(4.5,1,P[2])*Z(2,5,P[0]*R))),i.cut?.hang&&o!==2&&o!==4&&P[1]<3){let j=[P[0],0,P[2]+1.5],k=Nt(j);g=re(g,ve(j),_*1.2*Z(i.cut.hang,i.cut.hang-2,k))}if(o===2&&i.fringe.open){let j=P[0]-i.part,k=a<i.part?-1:1,W=i.fringe.open*xi(P[1],[-3,1,4.4,6,8,9.5],[7,6,1.4,.6,.2,0])+.35*Math.abs(a-i.part)*Z(8,5,P[1]);j*k<W&&(g=re(g,[k,0,0],Math.min(1.5,W-j*k)*_*.8))}if(i.sweep&&P[1]<9&&(g=re(g,[0,0,-1],_*i.sweep*Z(9,5,P[1])*Z(0,3.5,P[2]))),i.sweep&&o<2&&P[2]>2&&P[1]<11.5&&P[1]>-4){let j=o?1:-1,k=xi(P[1],[-4,5,8,10,11.5],[6.8,6.8,6.2,4,0])-P[0]*j;k>0&&(g=re(g,[j,.3,-.6],Math.min(1.6,.5+k)*_*2.2))}if(i.slim&&o!==2&&P[1]<8){let j=Math.abs(P[0])-i.slim*xi(P[1],[-10,-3,2,8],i.flare??[1,1,.98,.9])*ce(.9,1,T);j>0&&(g=re(ve(g),[-Math.sign(P[0]),0,0],Math.min(1.2,1.1*j)*Z(8,6,P[1])*_*2))}if(i.turn&&P[1]<-3){let j=ve([-P[0],0,-1.5-P[2]]);g=re(g,j,i.turn*_*.16*Z(-4,-9,P[1]))}g=ve(g)}y=re(y,e.dir(g),_*d);let B=t.at(y[0],y[1],y[2],x),X=Math.min(.0012*F+4e-4,.003)+(G<9,0);if(B<X&&(y=re(y,x,X-B)),n){let J=n.at(y[0],y[1],y[2],x);J<.004&&(y=re(y,x,.004-J))}M.push(y);let H=e.cm(y);if(i.land&&o!==2&&H[1]<i.land+3*D**2&&n&&n.at(y[0],y[1],y[2])<.0055||o===2&&H[1]<i.fringe.cut-(i.fringe.tilt??0)*H[0]-(i.fringe.drop??0)*Z(i.fringe.from??3,6,Math.abs(H[0]))*(i.fringe.rag?1:U)+.1*Math.abs(H[0])*-1+(i.fringe.rag??.35)*ze(a*1.3,i.seed,u)+.2||i.cut&&o!==2&&H[1]<i.cut.y+V-i.cut.front*Ut(H[2]/6,-1,1)+(i.cut.rag??.7)*ze(a*.8,h*.8,i.seed))break}return Or(M)}function Or(i){let e=[0];for(let s=1;s<i.length;s++)e.push(e[s-1]+Nt(re(i[s],i[s-1],-1)));let t=e.at(-1),n=new Float32Array(3*Dt);for(let s=0,r=0;s<Dt;s++){let o=t*s/(Dt-1);for(;r<i.length-2&&e[r+1]<o;)r++;let c=i.length<2?0:Ut((o-e[r])/(e[r+1]-e[r]||1));for(let l=0;l<3;l++)n[3*s+l]=ce(i[r][l],(i[r+1]??i[r])[l],c)}return{p:n,long:t}}function Xh(i,e,t=38){let n=r=>[i.p[3*r],i.p[3*r+1],i.p[3*r+2]],s=r=>ve(re(n(r+1),n(r),-1));for(let r=2;r<Dt-1;r++)if(e.cm(n(r))[1]<-5&&(ct(s(r-1),s(r))<Math.cos(t/57.3)||r<Dt-2&&ct(s(r-1),s(r+1))<Math.cos(1.6*t/57.3)))return Or(Array.from({length:r+1},(o,c)=>n(c)));return i}function jh(i,e,t,n=34){let s=Array.from({length:Dt},(l,a)=>[i.p[3*a],i.p[3*a+1],i.p[3*a+2]]),r=[0,0,0],o=Math.cos(n/57.3),c=!1;for(let l=0;l<12;l++)for(let a=2;a<Dt-1;a++){let u=e.cm(s[a])[1];if(u>9||u<-3)continue;let h=ve(re(s[a],s[a-1],-1)),f=ve(re(s[a+1],s[a],-1));if(ct(h,f)>o)continue;c=!0,s[a]=s[a].map((p,x)=>ce(p,(s[a-1][x]+s[a+1][x])/2,.5));let d=t.at(...s[a],r);d<.003&&(s[a]=re(s[a],r,.003-d))}return c?Or(s):i}function na(i,e,t,n,s=r=>!0){let{rest:r,nor:o,n:c}=i,l=i.common.a,a=new Float32Array(c),u=x=>x<c?x:l.dup[x-c];for(let x=0;x<c;x++)!l.part[x]&&s(x)&&(a[x]=t(...e.cm([r[3*x],r[3*x+1],r[3*x+2]])));let h=[],f=[],d=0,p=0;for(let x=0;x<l.tri.length;x+=3){let _=[u(l.tri[x]),u(l.tri[x+1]),u(l.tri[x+2])];if(Math.max(a[_[0]],a[_[1]],a[_[2]])<=.003||l.part[_[0]]||l.part[_[1]]||l.part[_[2]])continue;let[T,I,S]=_.map(y=>[r[3*y],r[3*y+1],r[3*y+2]]),g=Nt(fn(re(I,T,-1),re(S,T,-1)))/2;p+=g*(a[_[0]]+a[_[1]]+a[_[2]])/3,d+=g,h.push(_),f.push(d)}return{w:a,area:p,next(){for(let x=0;x<200;x++){let _=n()*d,M=0,T=f.length-1;for(;M<T;){let m=M+T>>1;f[m]<_?M=m+1:T=m}let I=h[M],S=n(),g=n();S+g>1&&(S=1-S,g=1-g);let y=[1-S-g,S,g],A=m=>[0,1,2].map(w=>y[0]*m[3*I[0]+w]+y[1]*m[3*I[1]+w]+y[2]*m[3*I[2]+w]),b=A(r),E=Math.min(a[I[0]],a[I[1]],a[I[2]])>.985?1:t(...e.cm(b));if(n()<E)return{w:E,p:b,n:ve(A(o)),q:I,b:y}}return null}}}var Ur=(i,e,t)=>(i+512)*1048576+(e+512)*1024+t+512;function ia(i,e,t,n){let s=[],r=new Map,o=e*e;for(let c=0;c<t&&s.length<n;c++){let l=i.next();if(!l)break;let[a,u,h]=l.p,f=Math.floor(a/e),d=Math.floor(u/e),p=Math.floor(h/e),x=!0;for(let _=f-1;_<f+2&&x;_++)for(let M=d-1;M<d+2&&x;M++)for(let T=p-1;T<p+2&&x;T++){let I=r.get(Ur(_,M,T));if(I){for(let S of I)if((S[0]-a)**2+(S[1]-u)**2+(S[2]-h)**2<o){x=!1;break}}}if(x){s.push(l);let _=Ur(f,d,p),M=r.get(_);M?M.push(l.p):r.set(_,[l.p])}}return s}function ca({person:i,common:{a:e},n:t,rest:n,size:s}){let r=i.a.hair,o=d=>d<t?d:e.dup[d-t],c=new Float32Array(3*t),l=new Uint16Array(t),a=new Float32Array(t);for(let d=0;d<t;d++)a[d]=!e.part[d]&&(r[d]>2||(n[3*d+1]-i.move[1])/s>6.4)?1:0;let u=[];for(let d=0;d<e.tri.length;d+=3)for(let p=0;p<3;p++){let x=o(e.tri[d+p]),_=o(e.tri[d+(p+1)%3]);(a[x]||a[_])&&(u.push(3*x,3*_),l[x]++,l[_]++)}let h=Uint32Array.from(u),f=[...a.keys()].filter(d=>a[d]);for(let d=0;d<44;d++){c.fill(0);for(let x=0;x<h.length;x+=2){let _=h[x],M=h[x+1];c[_]+=n[M],c[_+1]+=n[M+1],c[_+2]+=n[M+2],c[M]+=n[_],c[M+1]+=n[_+1],c[M+2]+=n[_+2]}let p=d%2?-.52:.5;for(let x of f)for(let _=0;_<3;_++)n[3*x+_]+=p*(c[3*x+_]/l[x]-n[3*x+_])}}function ua(i){let{n:e,rest:t}=i,n=i.common.a;!i.person.a.hair||i.healed||(i.healed=!0,ca(i),i.L0=[n.foldA,n.foldB].map(s=>{let r=new Float32Array(e);for(let o=0;o<e;o++)r[o]=i.gap(t,s[2*o],s[2*o+1]);return r}),i.first=null,i.pose())}var sa=new WeakMap;function $h(i,e){if(!i.still)return e;let{person:t,common:n,n:s,size:r}=e,o=n.a,c=sa.get(t);if(c)return c;let l=new Float32Array(t.a.p.subarray(0,3*s)).map((f,d)=>f*t.a.p.k+t.at[d%3]),a=new Float32Array(3*s),u={person:t,common:n,n:s,size:r,rest:l,nor:a},h=Uint32Array.from(o.tri,f=>3*(f<s?f:o.dup[f-s]));t.a.hair&&ca(u);for(let f=0;f<h.length;f+=3){let d=h[f],p=h[f+1],x=h[f+2],_=l[d],M=l[d+1],T=l[d+2],I=l[p]-_,S=l[p+1]-M,g=l[p+2]-T,y=l[x]-_,A=l[x+1]-M,b=l[x+2]-T,v=S*b-g*A,E=g*y-I*b,m=I*A-S*y;for(let w=0;w<3;w++){let R=h[f+w];a[R]+=v,a[R+1]+=E,a[R+2]+=m}}for(let f=0;f<3*s;f+=3){let d=Math.hypot(a[f],a[f+1],a[f+2])||1;for(let p=0;p<3;p++)a[f+p]/=d}return sa.set(t,u),u}function Jt(i,e,t){let{S:n}=i,s=Dt,r=i.a[4*e+3],o=16*r,c=i.clumps,l=[0,1,2].map(D=>i.b[8*e+D]/255),a=i.b[8*e+3]/255,u=n.clump[1],h=n.wave[1]/1e3,f=[0,0,0],d=[0,0,0],p=[c[o],c[o+1],c[o+2]],x=0,_=Ut(t)*(s-1),M=Math.min(_|0,s-2);_-=M;for(let D=0;D<3;D++){let U=c[o+8+D];if(U<.01)continue;let V=3*c[o+4+D]*s;for(let F=0;F<3;F++)p[F]-=U*i.rest[V+F],f[F]+=U*i.rest[V+3*M+F],d[F]+=U*i.rest[V+3*M+3+F];x+=U*i.long[c[o+4+D]]}let T=ve(re(d,f,-1)),I=[c[o+12],c[o+13],c[o+14]],S=ve(re(I,T,-ct(T,I))),g=fn(T,S),y=t*x,A=a>.75?(a-.75)*4:0,b=u*Math.abs(c[o+11])*(1-.7*A),v=1-b*Z(0,.05,y)*Z(0,.5,t),E=6.2832*l[0],m=Math.sqrt(l[1])*n.clump[0]/2e3*(n.ends?ce(.6,1.5,r*.618034%1):1)*Z(0,.035,y)*(1+.5*A)*ce(1-.35*b,.5-.42*b,t*t),w=n.wave[0]/1e3*Z(n.wave[2]-.02,n.wave[2]+.4,t)*(.7+.6*c[o+3]),R=6.2832*(y/(h*(.8+.45*c[o+15]))+c[o+15]*7)*Math.sign(c[o+11])+(l[2]-.5)*ce(2.2,.7,u),C=m*Math.cos(E)+w*Math.cos(R),L=m*Math.sin(E)+w*Math.sin(R);return{p:p.map((D,U)=>D+ce(f[U],d[U],_)+i.a[4*e+U]*v+C*S[U]+L*g[U]),s:y,loose:A,c:r}}function Yh(i){let t=[0,0,0];for(let n=0;n<i.N;n++){let s=i.b[8*n+7];if(s>=87)continue;let r=s/255*i.clumps[16*i.a[4*n+3]+7],o=null,c=null;for(let l=0;l<=16;l++){let{p:a,s:u}=Jt(i,n,l/16*r),h=i.head.at(...a,t),f=Math.min(2e-4+.05*u,.0011);h<f&&h>-.02&&(a=re(a,t,(f-h)*Z(-.012,-.004,h)));let d=o&&ve(re(a,o,-1));if(c&&l>2&&ct(c,d)<.906){i.b[8*n+7]=Math.max(6,s*(l-1)/16);break}o=a,c=d}}}function Kh(i,e=50){let n=[[.64,0,.77],[1,0,0],[.75,.3,.59],[.94,.3,.17]],s=Math.cos(e/57.3),r=new Map,o=[],c=[],l=(u,h,f)=>{let d=ct(h,u),p=ct(f,u),x=ct(h,h)-d*d,_=ct(f,f)-p*p,M=ct(h,f)-d*p;return x>.0625&&_>.0625&&M<s*Math.sqrt(x*_)},a=0;for(let u=0;u<i.N;u++){let h=i.b[8*u+7],f=h/255*i.clumps[16*i.a[4*u+3]+7];if(f*i.long[0]<.05)continue;let d=i.a[4*u+3];if(r.has(d)||r.set(d,[.5,.65,.8,1].some(x=>{let[_,M,T]=i.frame.cm(Jt(i,u,x*f).p);return T>-1.5&&M<-1&&M>-13&&Math.abs(_)>2})),!r.get(d))continue;let p=17;do p--,o[p]=i.frame.cm(Jt(i,u,p/16*f).p),p<16&&(c[p+1]=re(o[p+1],o[p],-1));while(p>2&&o[p][1]<-1.4);for(let x=p+1;x<16;x++){if(o[x][1]>-2||o[x][2]<-.5)continue;let _=Math.sign(o[x][0]);if(n.some(([M,T,I])=>l([M*_,T,I],c[x],c[x+1]))){i.b[8*u+7]=Math.max(6,Math.round(h*x/16)),a++;break}}}return a}function Jh(i,e,t=.003){for(let s=0;s<i.N;s++){let r=i.b[8*s+7],o=r/255*i.clumps[16*i.a[4*s+3]+7];{let c=Jt(i,s,o).p;if(c[1]>1.56&&i.frame.cm(c)[1]>-2.6)continue}for(let c=12;c<=32;c++){let{p:l}=Jt(i,s,c/32*o),[a,u,h]=i.frame.cm(l);if(u<-2.6-3.2*(i.b[8*s]/255)**2&&(Math.abs(a)<7&&h>-4.5&&h<1||Math.abs(a)<8.6&&h>-6&&h<-1.5)){i.b[8*s+7]=Math.floor(r*(c-1)/32);break}let f=Math.abs(a)>8.8;if(l[1]<1.56&&(f?i.chest.at(...l)<.007:e.at(...l)<t)){i.b[8*s+7]=Math.floor(r*(c-1)/32);break}}}}function Zh(i,e){let o=new Uint16Array(2097152),c=new Int32Array(128**3).fill(-1),l=new Int32Array(i.N*9),a=new Uint8Array(i.N);for(let h=0;h<i.N;h++)for(let f=0;f<9;f++){let{p:d,s:p}=Jt(i,h,(f+1)/9*i.b[8*h+7]/255*i.clumps[16*i.a[4*h+3]+7]),x=d.map((M,T)=>Math.floor((M-i.centre[T])/.004)+(T===1?84:64)),_=p<.025||x.some(M=>M<2||M>=126)?-1:x[0]+128*(x[1]+128*x[2]);if(l[h*9+f]=_,p>.03){let[M,T,I]=i.frame.cm(d);I>4&&T>-2&&Math.abs(M)<xi(T,[-2,5,8,10],[6.7,6.8,5.7,0])&&(a[h]=1)}_>=0&&c[_]!==h&&(c[_]=h,o[_]++)}let u=0;for(let h=0;h<i.N;h++){let f=a[h]>0;for(let d=0;d<9&&!f;d++){let p=l[h*9+d];if(p<0)continue;let x=0;for(let _=-1;_<2;_++)for(let M=-1;M<2;M++)for(let T=-1;T<2;T++)x+=o[p+_+128*(M+128*T)];f=x<=e}f||(i.cut.kept[h]=1,ha(i,u++,h))}return fa(i,u)}var ha=(i,e,t)=>{i.a.copyWithin(4*e,4*t,4*t+4),i.b.copyWithin(8*e,8*t,8*t+8),i.rim[e]=i.rim[t],i.off?.copyWithin(3*e,3*t,3*t+3)},fa=(i,e)=>(i.N=e,i.a=i.a.subarray(0,4*e),i.b=i.b.subarray(0,8*e),i);function da(i){let e=2166136261,t=n=>{e=Math.imul(e^n,16777619)};for(let n of JSON.stringify(i.S))t(n.charCodeAt(0));for(let n=0;n<8*i.N;n++)t(i.b[n]);for(let n=0;n<i.N;n++)t(i.a[4*n+3]);for(let n of i.rest)t(Math.round(n*1e4));return e>>>0}var pa=i=>({head:new us(i.head,i.a.head),chest:i.chest?new us(i.chest,i.a.chest):null,cuts:Object.fromEntries(Object.entries(i.a).filter(([e])=>e.startsWith("cuts")).map(([e,t])=>[e.slice(4),t]))});function Qh(i,e){let[t,n,s]=new Uint32Array(e.slice(0,12).buffer);if(n!==i.N||t!==da(i))return!1;let r=e.subarray(12),o=8*(n+7>>3),c=0;for(let a=0;a<n;a++)r[a>>3]>>(a&7)&1&&ha(i,c++,a);let l=e.length-3*(s+3>>2);for(let a=0,u=0;a<c;a++)if(r[o+a>>3]>>(a&7)&1){let h=l+3*(u>>2),f=e[h]|e[h+1]<<8|e[h+2]<<16;i.b[8*a+7]=(f>>6*(u++&3)&63)<<2}return fa(i,c),!0}function ef(i,e,t,n){let s=e.cm(t.p);if(s[1]<7||s[2]<-5.2)return 9;let r=s[0]-la(i,s[2]),o=qh(s[2])*ce(.3,1.9,vi(n,3,i.seed)),c=r>0,l=Math.abs(r)<.35&&vi(n,5,i.seed)<.32;return Math.abs(r)<2*o&&!l&&(t.p=e.m([s[0]+(c?1:-1)*(o-Math.abs(r)/2),s[1],s[2]])),+(c!==l)}function ma(i,e,t,n=Jo){let s=Ko[i.name],r=$h(s,e),o=r===e?null:B=>[0,1,2].map(X=>B.q.reduce((H,J,Q)=>H+B.b[Q]*(e.rest[3*J+X]-r.rest[3*J+X]),0)),c=Zo(s.draw??s.seed),l=c,a=Hh(r.person),u=(B,X,H)=>Dr(s,B,X,H),h=na(r,a,u,l),{head:f,chest:d}=t,p=ia(h,s.long?.0155:.0135,6e3,400),x=p.length,_=Dt,M=new Float32Array(3*x*_),T=new Float32Array(x),I=new Uint8Array(x);p.forEach((B,X)=>{I[X]=ea(s,...a.cm(B.p));let H=s.bend?jh(Xh(ta(s,a,f,d,B.p,B.n,I[X],l),a),a,f):ta(s,a,f,d,B.p,B.n,I[X],l);M.set(H.p,3*_*X),T[X]=H.long});let S=(B,X)=>s.wave[3]?((.7+.6*B)*Z(s.wave[3]/3,s.wave[3],100*X)-.7)/.6:B,g=ia(h,s.clump[0]/1e3,14e3,4e3),y=g.length,A=new Float32Array(16*y),b=new Uint8Array(y);g.forEach((B,X)=>{let H=a.cm(B.p),J=s.blur??0,Q=ea(s,H[0]+(l()-.5)*(s.parted?0:.6)*J,H[1],H[2]+(l()-.5)*2.4*J),Re=oa(s,...H)?4:Q===4?0:Q,ee=[[9,0],[9,0],[9,0]];b[X]=Re;for(let $=0;$<x;$++){let ie=p[$],le=Nt(re(ie.p,B.p,-1))+(I[$]===Re?0:I[$]===4||Re===4||I[$]<3&&Re<3?1:.012);le<ee[2][0]&&(ee[2]=[le,$],ee.sort((me,Ae)=>me[0]-Ae[0]))}let se=ee.map(([$])=>$>.9?0:1/($*$+2e-5)),ne=se[0]+se[1]+se[2]||1;se[0]||(se[0]=ne);let j=3*_*ee[0][1],k=$=>[M[j+3*$],M[j+3*$+1],M[j+3*$+2]],W=ve(re(k(_>>2),k(0),-1)),K=ve(re(k(_-1),k(_>>2),-1)),fe=fn(W,K);Nt(fe)<.15&&(fe=re(fn(B.n,K),fn([0,1,0],K),.3)),Nt(fe)<.1&&(fe=fn([.3,.2,1],K)),fe=ve(fe);let ae=s.cut?.low===void 0?0:Math.max(0,s.cut.low-ee.reduce(($,[,ie],le)=>$+se[le]*a.cm([0,1,2].map(me=>M[3*(_*ie+_-1)+me]))[1],0)/ne),oe=ee.reduce(($,[,ie],le)=>$+se[le]*T[ie],0)/ne;A.set([...B.p,S(l(),ee.reduce(($,[,ie],le)=>$+se[le]*T[ie],0)/ne),ee[0][1],ee[1][1],ee[2][1],1+(s.rag??1)*ce(-.14,ae?0:.04,l())-1.2*ae/Math.max(5,100*oe),se[0]/ne,se[1]/ne,se[2]/ne,(Re===2?s.fringe.pull??.55:s.ends?ce(.45,1.15,vi(X,7,s.seed)):1)*(s.sync||l()>.5?1:-1),...fe,ce(l(),Ut(.5+.6*ze(H[0]*.16,H[1]*.16,H[2]*.16+s.seed)),s.sync??0)],16*X)});let v=Math.round(n*s.count*Ut(h.area/.052,.25,1.15)),E=new Map,m=.009,w=Ur;g.forEach((B,X)=>{let H=w(...B.p.map(J=>Math.floor(J/m)));E.has(H)?E.get(H).push(X):E.set(H,[X])});let R=s.line.close??0,C=Zo((s.draw??s.seed)+7),L=R?na(r,a,(B,X,H)=>Math.abs(B)>4.4&&H<1?Math.max(0,Dr(s,B,X,H,!1,R)-u(B,X,H)):0,C):{area:0},D=Math.round(v*L.area/(h.area+L.area)),U=D?Math.floor(v/D):0,V=new Float32Array(4*v),F=new Uint8Array(8*v),P=new Uint8Array(v),N=o&&new Float32Array(3*v),z=0;for(let B=0;B<v;B++){let X=U&&B%U===U-1,H=(X?L:h).next();if(!H)break;let J=X?C:c,Q=s.parted?ef(s,a,H,B):9,Re=H.p.map(ae=>Math.floor(ae/m)),ee=9,se=0;for(let ae=-1;ae<2;ae++)for(let oe=-1;oe<2;oe++)for(let $=-1;$<2;$++){let ie=E.get(w(Re[0]+ae,Re[1]+oe,Re[2]+$));if(ie)for(let le of ie){let me=g[le].p,Ae=(me[0]-H.p[0])**2+(me[1]-H.p[1])**2+(me[2]-H.p[2])**2+(Q<2&&b[le]<2&&b[le]!==Q?3e-4:0);Ae<ee&&(ee=Ae,se=le)}}if(ee>4e-4)continue;V.set([...re(H.p,g[se].p,-1),se],4*z);let ne=s.window??1,j=ce(2.2,s.window<.3?.8:1.15,Z(.2,.95,H.w)),k=J()<s.grey*ce(.75,1.25,Z(8,0,Math.abs(a.cm(H.p)[2]-2))),W=1-(s.rag??1)*(.32*J()**2.2+(J()<.07?.4*J():0)),K=J()<s.fly&&!(s.sweep&&a.cm(H.p)[2]>0)?1:0,fe=X?ce(.05,.45,H.w*J()):s.long?ce(.04,1,Z(.05,.75,H.w)):ce(.3,1,Z(.02,.6,H.w));F.set([255*J(),255*J(),255*J(),K?205+50*J():180*J(),255*(1-ne)*J()**j,255*ne,k?255*ce(.4,.95,J()**(s.grey<.3?2:s.grey<.7?1:.4)):s.pale&&!s.grey&&a.cm(H.p)[2]>0?190*Z(.97,.5,H.w):0,255*W*fe],8*z),N&&N.set(o(H),3*z),P[z]=X?255:255*Z(.995,.8,H.w),!(s.ends&&!X&&H.w<.98&&vi(B,11,s.seed)>Z(-.12,.3,H.w-.5-.55*ze(a.cm(H.p)[0]*1.3+7,a.cm(H.p)[1]*1.3,s.seed)-.2*ze(a.cm(H.p)[0]*3.4,a.cm(H.p)[1]*3.4,s.seed))&&a.cm(H.p)[1]>3&&a.cm(H.p)[2]>1)&&z++}let G={who:i,S:s,frame:a,centre:a.m([0,5,0]),G:x,C:y,N:z,rest:M,long:T,zone:I,clumps:A,a:V.subarray(0,4*z),b:F.subarray(0,8*z),rim:P,head:f,chest:d,share:R?h.w.map((B,X)=>(B=Math.min(1,B+.8*L.w[X]),s.ends&&r.rest[3*X+1]-a.m([0,3,0])[1]>0&&r.rest[3*X]-a.m([0,0,1])[0]>0?B**1.5:B)):h.w,area:h.area,roots:p,off:N},q=t.cuts?.[n];if(q&&Qh(G,q))G.stored=!0;else{if(G.cut=s.lone&&{key:da(G),long:Uint8Array.from({length:z},(B,X)=>F[8*X+7]),kept:new Uint8Array(z)},s.bend&&(Yh(G),Kh(G),t.cloth&&Jh(G,t.cloth)),G.cut)for(let B=0;B<z;B++){let X=8*B+7;F[X]!==G.cut.long[B]&&(F[X]&=252)}s.lone&&Zh(G,s.lone*n/(2*Jo))}if(N){let B=g.map(o);B.forEach((X,H)=>X.forEach((J,Q)=>{A[16*H+Q]+=J}));for(let X=0;X<G.N;X++)for(let H=0;H<3;H++)G.a[4*X+H]+=N[3*X+H]-B[G.a[4*X+3]][H]}return G}var ga=({S:i,frame:e})=>t=>Dr(i,...e.cm(t),!1,i.line.close??0);var ya=16,tf=1,nf=[.03,.042,.075],sf=[.105,.098,.092],jn=(i,e,t)=>i+(e-i)*t;function Ot(i,e,t){let n=Math.min(1,Math.max(0,(t-i)/(e-i)));return n*n*(3-2*n)}async function _i(i,e,t=!1){let n=await fetch(new URL(i,e));if(!n.ok)throw Error("Could not load "+i);return t?new Response(n.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer():n.arrayBuffer()}async function rf(i,e){let t=f=>createImageBitmap(new Blob([f],{type:"image/jpeg"})),[n,s]=await Promise.all([t(i),t(e)]),r=n.width,o=new OffscreenCanvas(r,r*1.5),c=o.getContext("2d",{willReadFrequently:!0});c.drawImage(n,0,0),c.drawImage(s,0,r,r,r/2),n.close(),s.close();let l=c.getImageData(0,0,r,o.height),a=l.data,u=f=>255*(1.055*f**(1/2.4)-.055),h=4*r*r;for(let f=0;f<h;f+=4){let d=.3*a[f]+.6*a[f+1]+.1*a[f+2];a[f]=a[f+1]=a[f+2]=Math.min(244,Math.max(136,d))}for(let f=h;f<a.length;f+=4){let d=.5+a[f]/255,p=a[f+1]/255,x=.9*a[f+2]/255,_=Math.max(0,p-.16)*jn(.35,1,Ot(.4,.62,p)),M=Ot(.34,.84,p);a[f]=u(jn(.58*d,.03,x)),a[f+1]=u(jn(.335*d*(1-.47*_)*(1-.45*M),.016,x)),a[f+2]=u(jn(.24*d*(1-.5*_)*(1-.3*M),.01,x))}return c.putImageData(l,0,0),o.transferToImageBitmap()}function of(i,e){let t=new Map;function n(s,r){t.set(s,(t.get(s)??0)+r)}for(let s=6*e;s<6*e+6;s++){let r=i.bone[s],o=i.wt[s];if(o)if(r<17)n(r,o);else if(r<45)n([2,8,3,9][Math.floor((r-17)/7)],o);else if(r<110)n(r<77?4:9,o);else{let c=[2,8,0][r-110];n(c,o/2),n(c+1,o/2)}}return[...t].sort((s,r)=>r[1]-s[1]).slice(0,4)}function af(i,e){for(let[t,n]of e.lists){let s=new Map;for(let r of n){if(!s.has(r)){let o=e.part[r],c=e.pos.subarray(3*r,3*r+3),l=e.tint.subarray(3*r,3*r+3),a;if(o===1&&(l=[.55,.315,.225]),o===2||o===3){let h=o===2?nf:sf,f=o===2?.6:.72,d=.3*l[0]+.6*l[1]+.1*l[2],p=t<0?(d/f)**(o===2?1.5:1.6):1/f;l=h.map(x=>x*p),t>=0&&(a=[e.uv[2*r],e.uv[2*r+1]*2/3])}let u=i.point(c,e.nor.subarray(3*r,3*r+3),l,of(e,r),a);o===2&&i.shirt(u),s.set(r,u)}i.index.push(s.get(r))}}}function lf(i,e,t){let{pos:n,nor:s,common:{a:r}}=e,o=ga(t),c=new Uint32Array(e.all),l=e.eyes[0].at,a=l[1]-15.5*e.size,u=l[1]-6*e.size;for(let f of new Set(r.tri)){let d=f<e.n?f:r.dup[f-e.n],p=n.subarray(3*f,3*f+3),x=(1-Ot(a,u,p[1]))*(1-Ot(l[0]-.052,l[0]-.022,p[0])*Ot(a-.02,a+.02,p[1]))*(1-e.W[d]),_=(.26+.74*r.shade[d]/255)*(1-.94*o(p)),M=r.part[d]===1?[.12,.04,.045]:r.part[d]===2?[.68,.38,.36]:[_,_,_],T=[r.uv[2*f]/65535,(2+r.uv[2*f+1]/65535)/3];c[f]=i.point(p,s.subarray(3*f,3*f+3),M,[[ya,1-x],[tf,x]],T)}for(let f of r.tri)i.index.push(c[f]);let h=new Xt(1,36,24).rotateZ(-Math.PI/2);for(let f of e.eyes){let d=i.count(),p=h.attributes.normal;for(let x=0;x<p.count;x++){let _=new O().fromBufferAttribute(p,x),M=new O(...f.at).addScaledVector(_,f.r*.992),T=_.x>.983?[.006,.005,.003]:_.x>.915?[.06,.072,.039]:[.56,.49,.44],I=(1-.73*Ot(.05,.38,_.y))*(1-.65*Ot(.24,.7,Math.abs(_.z))),S=.88*Math.exp(-((_.y-.14)**2+(_.z-.11)**2)/.002);i.point(M.toArray(),_.toArray(),T.map(g=>g*I+S))}for(let x of h.index.array)i.index.push(d+x)}h.dispose()}function cf(i,e){let t=new O(...e.frame.m([0,3,0]));for(let n=0;n<e.N;n++){let s=e.b[8*n+7]/255*e.clumps[16*e.a[4*n+3]+7];if(s<.03)continue;let r=Math.ceil(12*s),o=[];for(let u=0;u<=r;u++)o.push(new O(...Jt(e,n,s*u/r).p));let c=o.map((u,h)=>h===0||h===r?u:u.clone().multiplyScalar(.6).addScaledVector(o[h-1],.2).addScaledVector(o[h+1],.2)),l=.62+.86*e.b[8*n]/255,a;for(let u=0;u<=r;u++){let h=c[u],f=u/r,d=c[Math.min(u+1,r)].clone().sub(c[Math.max(0,u-1)]).normalize(),p=h.clone().sub(t);p.y=Math.max(p.y,-.02);let x=d.clone().cross(p).normalize();a&&x.dot(a)<0&&x.negate(),a=x;let _=.0032*jn(.08,1,Ot(0,.16,f))*(1-.94*Ot(.68,1,f)),M=l*jn(.7,1.25,f),T=[.039*M,.02*M,.012*M],I=i.count();for(let S of[-1,1])i.point(h.clone().addScaledVector(x,S*_).toArray(),p.clone().normalize().addScaledVector(x,S*.23).normalize().toArray(),T);u&&i.index.push(I-2,I-1,I,I,I-1,I+1)}}}async function xa(i,e=document.baseURI){let[t,n,s,r,o]=await Promise.all([_i("ana-clothes-mesh.bin",e,!0),_i("face.bin",e),_i("ana.bin",e),_i("ana.hair.bin",e),_i("skin.jpg",e)]),c=Xo(t);if(i.length!==17||c.rests[0].some((g,y)=>g.some((A,b)=>Math.abs(A-i[y][b])>1e-6)))throw Error("Ana needs the 17-link rest pose");let l=rf(c.picture,o),a=new ls(cs(n),cs(s),{uneven:0,age:.06,wide:.955,soft:1});a.openLook=!0;let u=new as(a,31);u.resting=Pr.Ana,u.step(1/60);for(let g=0;g<16;g++)a.step(1/60);ua(a);let h=ma({name:"Ana"},a,pa(cs(r)),1050),f=[],d=[],p=[],x=[],_=[],M=[],T=[],I=[],S={index:I,count:()=>T.length,shirt:g=>{T[g]+=10},point(g,y,A,b=[[ya,1]],v){f.push(...g),d.push(...y),p.push(...A),M.push(...v??[0,0]);let E=b.reduce((m,w)=>m+w[1],0);for(let m=0;m<4;m++)x.push(b[m]?.[0]??0),_.push((b[m]?.[1]??0)/E);return T.push(+!!v)-1}};return af(S,jo(c,!1)),lf(S,a,h),cf(S,h),{position:Float32Array.from(f),normal:Float32Array.from(d),color:Float32Array.from(p),joints:Uint8Array.from(x),weights:Float32Array.from(_),uv:Float32Array.from(M),layer:Uint8Array.from(T),index:Uint32Array.from(I),picture:await l}}var va=16,Fr={arrayStride:56,attributes:[["float32x3",0],["float32x3",12],["float32x3",24],["float32x2",36],["float32",44],["uint8x4",48],["unorm8x4",52]].map(([i,e],t)=>({format:i,offset:e,shaderLocation:t}))};function kr({position:i,normal:e,color:t,uv:n,layer:s,joints:r,weights:o,index:c}){let l=i.length/3,a=new ArrayBuffer(Fr.arrayStride*l),u=new Float32Array(a),h=new Uint8Array(a);if(!Number.isInteger(l)||e.length!==i.length||t.length!==i.length)throw Error("Invalid surface");for(let f=0;f<l;f++){let d=f*14;for(let _=0;_<3;_++)u[d+_]=i[f*3+_],u[d+_+3]=e[f*3+_],u[d+_+6]=t[f*3+_];u[d+9]=n?.[2*f]??0,u[d+10]=n?.[2*f+1]??0,u[d+11]=s?.[f]??0;let p=0,x=0;for(let _=0;_<4;_++){let M=r?.[4*f+_]??0,T=o?.[4*f+_]??(_===0?1:0);if(!(M>=0&&M<we&&T>=0&&T<=1.001))throw Error("Out of range joint or weight");let I=d*4+48+_;h[I]=M,h[I+4]=Math.round(255*T),h[I+4]>h[d*4+52+x]&&(x=_),p+=h[I+4]}if(Math.abs(p-255)>2)throw Error("Unnormalised skin");h[d*4+52+x]+=255-p}return{vertices:h,indices:Uint32Array.from(c)}}var hs=`
struct Actor {
  loc:vec4f,   // metres xyz and heading
  motion:vec4f,// ground velocity xz, stride phase, activity
  body:vec4f,  // body type, envelope radius, individual speed and seed
  sense:vec4f  // neck turn, alertness, interest and time
}
const LINKS=${we}u;
fn forward(yaw:f32)->vec2f{return vec2f(sin(yaw),cos(yaw));}
`;function ba(i,e,t,n,s){i.min.x=-Math.max(Math.max(-e.x+s.x,-n.x+s.z),(-t.x+s.y+Math.max(-e.x+s.x,-n.x+s.z))/2),i.max.x=Math.max(Math.max(e.x+s.x,n.x+s.z),(t.x+s.y+Math.max(e.x+s.x,n.x+s.z))/2),i.min.y=-Math.max(Math.max(-e.y+s.x,-n.y+s.z),(-t.y+s.y+Math.max(-e.y+s.x,-n.y+s.z))/2),i.max.y=Math.max(Math.max(e.y+s.x,n.y+s.z),(t.y+s.y+Math.max(e.y+s.x,n.y+s.z))/2),i.min.z=-Math.max(Math.max(-e.z+s.x,-n.z+s.z),(-t.z+s.y+Math.max(-e.z+s.x,-n.z+s.z))/2),i.max.z=Math.max(Math.max(e.z+s.x,n.z+s.z),(t.z+s.y+Math.max(e.z+s.x,n.z+s.z))/2)}var _a=[0,0,262144,409600,506944,576888,629934,671720,705581,733630,757279,777510,795029,810356,823886,835923,846705,856422,865226,873241,880571,887301,893503,899237,904555,909501,914113,918424,922463,926255,929823,933186,936361,939364,942208,944906,947469,949907,952229,954443,956556,958575,960507,962357,964130,965831,967464,969033,970542,971994,973393,974741,976041,977296,978508,979679,980811,981906,982966,983993,984988,985953,986888,987796,988677,989533,990365,991173,991959,992724,993468,994193,994899,995586,996256,996909,997546,998167,998773,999365,999943,1000507,1001058,1001597,1002124,1002639,1003143,1003636,1004118,1004590,1005052,1005504,1005947,1006381,1006806,1007222,1007630,1008030,1008422,1008807,1009185,1009555,1009919,1010276,1010626,1010970,1011308,1011640,1011966,1012286,1012600,1012909,1013213,1013512,1013806,1014095,1014379,1014658,1014933,1015203,1015469,1015731,1015989,1016243,1016493,1016739,1016981,1017219,1017454,1017685,1017913,1018138,1018359,1018577,1018792,1019004,1019213,1019419,1019622,1019822,1020020,1020215,1020407,1020597,1020784,1020969,1021151,1021331,1021508,1021683,1021856,1022027,1022196,1022362,1022526,1022688,1022848,1023006,1023162,1023316,1023469,1023620,1023769,1023916,1024061,1024205,1024347,1024487,1024626,1024763,1024899,1025033,1025166,1025297,1025427,1025555,1025682,1025807,1025931,1026054,1026175,1026295,1026414,1026532,1026648,1026763,1026877,1026990,1027102,1027212,1027321,1027429,1027536,1027642,1027747,1027851,1027954,1028056,1028157,1028257,1028356,1028454,1028551,1028647,1028742,1028836,1028929,1029022,1029114,1029205,1029295,1029384,1029472,1029560,1029647,1029733,1029818,1029902,1029986,1030069,1030151,1030232,1030313,1030393,1030472,1030551,1030629,1030706,1030783,1030859,1030934,1031009,1031083,1031156,1031229,1031301,1031373,1031444,1031514,1031584,1031653,1031722,1031790,1031858,1031925,1031992,1032058,1032124,1032189,1032254,1032318,1032382,1032445,1032508,1032570,1032632,1032693];function Ma(i){return i<_a.length?_a[i]/1048576:1}function wa(i){if(!i?.root?.type)throw Error("Expected a Lucid document with a root node");let e=i.fieldVersion===1?24e4:48e3;function t(n,s){if(--e<0||s>100)throw Error("Lucid document exceeds the complexity limit");if(typeof n=="number"&&!Number.isFinite(n))throw Error("Expected a finite Lucid number");if(n&&typeof n=="object")for(let[r,o]of Object.entries(n)){if(r==="__proto__"||r==="constructor"||r==="prototype")throw Error("Invalid Lucid key");t(o,s+1)}}t(i,0)}var We=(i,e=-1/0,t=1/0)=>{if(!Number.isFinite(i)||i<e||i>t)throw Error("Invalid Lucid physics value");return i};function $n(i){if(!Array.isArray(i)||i.length!==3||!i.every(Number.isFinite))throw Error("Expected a Lucid physics vector");return i}var zr=(i,e)=>Math.hypot(e[0]-i[0],e[1]-i[1],e[2]-i[2]);function uf(i,e){let t=[];function n(r){return Array.isArray(r)?r.map(n):r?.var?e[r.var]:r}function s(r,o){if(!(!r||typeof r!="object")){if(o>128)throw Error("Lucid physics tree too deep");r.physics&&t.push({name:r.id||"body_"+t.length,pos:n(r.transform?.translate),radius:n(r.params?.r)??.5,radiusVar:r.params?.r?.var,mass:r.physics.type==="static"?0:r.physics.mass,restitution:r.physics.restitution}),r.child&&s(r.child,o+1);for(let c of r.children??[])s(c,o+1)}}return s(i,0),t}function Sa(i,e){let t=i.physics,n=We(t.dt??1/60,.001,1),s=We(t.iterations??4,1,100);if(!Number.isInteger(s))throw Error("Expected whole Lucid iteration count");let r=We(t.damping??.99,0,1),o=$n(t.gravity??[0,-9.8,0]),c=t.bounds??{},l=[c.minX??-1/0,We(t.groundY??-2),c.minZ??-1/0],a=[c.maxX??1/0,1/0,c.maxZ??1/0];for(let w of[0,2])l[w]!==-1/0&&We(l[w]),a[w]!==1/0&&We(a[w],l[w]);let u=new Map,h=new Map,f=t.bodies??uf(i.root,e);if(!Array.isArray(f)||f.length>128)throw Error("Invalid Lucid body count");let d=f.map((w,R)=>{let C=w.name??"body_"+R;if(typeof C!="string"||u.has(C))throw Error("Invalid or duplicate Lucid body "+C);let L=We(w.mass??1,0),U={point:$n(w.pos??[0,0,0]).slice(),correction:[0,0,0],velocity:$n(w.velocity??[0,0,0]).slice(),name:C,w:L===0?0:We(1/L),radius:We(w.radius??.3,0),radiusVar:w.radiusVar,bounce:We(w.restitution??.7,0,1)};return u.set(C,U),U}),p=d.map(w=>w.bounce),x=p.reduce((w,R)=>w+R,0)/Math.max(1,d.length);function _(w){We(w,0,1);for(let[R,C]of d.entries()){let L=p[R];w<x?C.bounce=L*w/x:w>x?C.bounce=L+(1-L)*(w-x)/(1-x):C.bounce=L}}e.restitution!==void 0&&_(e.restitution);function M(w){if(!u.has(w))throw Error("Unknown Lucid physics body "+w);return u.get(w)}for(let[w,R]of Object.entries(i.params??{})){if(R?.physics?.property!=="position")continue;let C=M(R.physics.body);h.set(w,C),C.point.splice(0,3,...$n(e[w]))}let T=w=>We(w,0)/(n*n),I=(t.distanceConstraints??[]).map(w=>{let R=M(w.bodyA),C=M(w.bodyB);return{a:R,b:C,length:We(w.length??zr(R.point,C.point),0),alpha:T(w.compliance??0)}}),S=(t.positionConstraints??[]).map(w=>{let R=M(w.body),C=["x","y","z"].indexOf(w.axis??"y");if(C<0)throw Error("Invalid Lucid target axis");let L=We([w.baseX,w.baseY,w.baseZ][C]??R.point[C]);return{body:R,axis:C,base:L,driver:w.rigTarget,alpha:T(w.compliance??.01)}});if(I.length+S.length>1024)throw Error("Too many Lucid constraints");let g=new Map;for(let w of S){if(!w.driver||w.axis===1)continue;let R=w.driver+":"+w.axis,C=g.get(R);C||g.set(R,C={min:-1/0,max:1/0}),C.min=Math.max(C.min,l[w.axis]+w.body.radius-w.base),C.max=Math.min(C.max,a[w.axis]-w.body.radius-w.base),w.range=C}let y=d.filter(w=>S.some(R=>R.body===w&&R.axis===1&&R.driver));for(let w of y)w.pin=[0,2].filter(R=>!S.some(C=>C.body===w&&C.axis===R)),w.origin=w.point.slice();function A(w,R){let C=w.w+R.w;if(!C)return;let L=zr(w.point,R.point),D=w.radius+R.radius-L;if(D<=0)return;let U=0;for(let F=0;F<3;F++){let P=L?(R.point[F]-w.point[F])/L:+(F===0);U+=P*(w.velocity[F]-R.velocity[F])}let V=Math.max(0,U)*(1+Math.min(w.bounce,R.bounce))/C;for(let F=0;F<3;F++){let P=L?(R.point[F]-w.point[F])/L:+(F===0);w.point[F]-=P*D*(w.w/C),R.point[F]+=P*D*(R.w/C),w.velocity[F]-=P*V*w.w,R.velocity[F]+=P*V*R.w}}function b(w){let R=Array.isArray(e.gravity)?e.gravity:o;for(let C of d)if(C.w)for(let L=0;L<3;L++)C.correction[L]=0,C.velocity[L]+=R[L]*n,C.point[L]+=C.velocity[L]*n,C.velocity[L]*=r;for(let C of S){C.lambda=0;let L=C.driver?We(w[C.driver]):0;C.range&&(L=Math.min(C.range.max,Math.max(C.range.min,L))),C.target=C.base+L}for(let C of I)C.lambda=0;for(let C=0;C<s;C++){for(let L of S){let{body:D,axis:U,target:V,alpha:F}=L;if(!D.w)continue;let P=(V-D.point[U]-F*L.lambda)/(D.w+F);L.lambda+=P,D.correction[U]+=P*D.w,D.point[U]+=P*D.w}for(let L of I){let{a:D,b:U,length:V,alpha:F}=L,P=zr(D.point,U.point);if(P<1e-6||!(D.w+U.w))continue;let N=(P-V-F*L.lambda)/(D.w+U.w+F);L.lambda+=N;let z=N/P;for(let G=0;G<3;G++){let q=(U.point[G]-D.point[G])*z;D.correction[G]+=D.w*q,U.correction[G]-=U.w*q,D.point[G]+=D.w*q,U.point[G]-=U.w*q}}for(let L of y)for(let D of L.pin)L.point[D]=L.origin[D],L.velocity[D]=0,L.correction[D]=0;for(let L of d)if(L.w)for(let D=0;D<3;D++){let U=l[D]+L.radius,V=a[D]-L.radius;L.point[D]<U?(L.point[D]=U,L.velocity[D]<0&&(L.velocity[D]*=-L.bounce),D===1&&Math.abs(L.velocity[D])<.1&&(L.velocity[D]=0)):L.point[D]>V&&(L.point[D]=V,L.velocity[D]>0&&(L.velocity[D]*=-L.bounce))}for(let L=0;L<d.length;L++)for(let D=L+1;D<d.length;D++)A(d[L],d[D])}for(let C of d)for(let L=0;L<3;L++)C.velocity[L]+=C.correction[L]/n}function v(w,R){let C=h.get(w);C&&(C.point.splice(0,3,...$n(R)),C.velocity.fill(0));for(let L of d)L.radiusVar===w&&(L.radius=We(R,0));w==="restitution"&&_(R)}function E(w){for(let R of d)w["phys_"+R.name]=R.point;for(let[R,C]of h)w[R]=C.point}function m(w,R){let C=M(w);$n(R);for(let L=0;L<3;L++)C.velocity[L]+=R[L]*C.w}return{dt:n,advance:b,publish:E,edit:v,impulse:m}}var Ea=2*Math.PI,ps=i=>i-Math.floor(i),bi=(i,e,t)=>i+(e-i)*t,ms=(i,e=0,t=1)=>Math.max(e,Math.min(i,t)),Ta=(i,e)=>+(e>=i);function fs(i,e,t){if(i===e)return Ta(i,t);let n=ms((t-i)/(e-i));return n*n*(3-2*n)}var Vr=i=>ps(Math.sin(i)*43758.5453123);function Ra(i,e=0,t=0){let n=Math.floor(i)+57*Math.floor(e)+113*Math.floor(t),[s,r,o]=[i,e,t].map(a=>fs(0,1,ps(a))),c=a=>bi(Vr(a),Vr(a+1),s),l=a=>bi(c(a),c(a+57),r);return bi(l(n),l(n+113),o)}function Aa(i,e,t=0,n=0,s=4){let r=0;for(let o=0;o<ms(Math.floor(s),0,6);o++){let c=2**o,l=Ra(e*c,t*c,n*c);r+=(i?Math.abs(l*2-1):l)*.5/c}return r}var ds={add:(...i)=>i.reduce((e,t)=>e+t,0),sub:(i,e=0)=>i-e,mul:(...i)=>i.reduce((e,t)=>e*t,1),div:(i,e)=>e===0?0:i/e,mod:(i,e)=>e===0?0:i-e*Math.floor(i/e),neg:i=>-i,atan:(i,e)=>e===void 0?Math.atan(i):Math.atan2(i,e),sqrt:i=>Math.sqrt(Math.max(0,i)),step:Ta,smoothstep:fs,fract:ps,mix:bi,lerp:bi,hash:Vr,noise:Ra,clamp:ms,fbm:(...i)=>Aa(!1,...i),turbulence:(...i)=>Aa(!0,...i)};for(let i of["min","max","abs","sin","cos","tan","asin","acos","log","exp","pow","floor","ceil","round"])ds[i]=Math[i];function _t(i,e){if(!Number.isFinite(i))throw Error("Invalid Lucid scalar "+e);return i}function Br(i,e){return Array.isArray(i)&&i.length===3?i.map(t=>_t(t,e)):_t(i,e)}function Ft(i,e,t,n=0){if(n>64)throw Error("Lucid expression too deep");if(typeof i=="number")return()=>i;let s=typeof i=="string"?i:i?.var??(i?.type==="var"?i.name:null);if(s)return t?.(s),()=>_t(e[s],s);if(i&&typeof i.expr=="object")return Ft(i.expr,e,t,n+1);if(i?.value!==void 0)return Ft(i.value,e,t,n+1);let r=i?.expr??i?.op;if(!Object.hasOwn(ds,r)||!Array.isArray(i.args)||i.args.length>128)throw Error("Invalid Lucid rig operator "+r);let o=i.args.map(c=>Ft(c,e,t,n+1));return()=>_t(ds[r](...o.map(c=>c())),r)}function hf(i,e,t){let n=ps(e/Ea);switch(i){case"step":return fs(0,.3,n)-fs(.5,.8,n);case"linear":return t;case"triangle":return 1-4*Math.abs(n-.5);case"cos":return Math.cos(e);case"sin":return Math.sin(e);default:throw Error("Unsupported Lucid waveform "+i)}}function ff(i){let e=/^when (\w+) > ([\d.]+), (\w+)\.max = ([\d.]+) - \((\w+) - ([\d.]+)\) \* ([\d.]+)$/.exec(i.rule);if(!e||e[1]!==i.driver||e[5]!==i.driver||e[3]!==i.follower)return;let[t,n,s,r]=[e[2],e[4],e[6],e[7]].map(o=>_t(Number(o),"coupling"));return o=>{let c=_t(o[i.driver],i.driver);c>t&&(o[i.follower]=Math.min(o[i.follower],n-(c-s)*r))}}function df(i,e,t){let n=[],s=[],r=new Set,o=new Set;function c(l){if(o.has(l)||!Object.hasOwn(i.derived??{},l))return;if(r.has(l)||r.size>=128)throw Error("Cyclic or too deep Lucid derivation "+l);r.add(l);let a=Ft(i.derived[l],e,c);r.delete(l),o.add(l),n.push(()=>{e[l]=a()})}for(let[l,a]of Object.entries({...i.bounds,...i.constraints}))if(a.type==="coupled"){let u=ff(a);u&&n.push(()=>u(e))}else s.push(()=>{let u=e[l];(u<a.min||u>a.max)&&t.push({param:l,value:u,severity:a.severity??"warning",reason:a.reason})});for(let l of Object.keys(i.derived??{}))c(l);for(let[l,a]of Object.entries({...i.animation,...i.phase})){let u=Ft(a.driver,e),h=Object.entries(a.followers??a.coupling??{}).map(([f,d])=>{let p=Ft(d.phase??0,e),x=Ft(d.amplitude??1,e),_=Ft(d.offset??0,e);return M=>{e[l+"_"+f]=_t(_()+x()*hf(d.waveform??"sin",M+Ea*p(),M),f)}});n.push(()=>{let f=u();for(let d of h)d(f)})}for(let[l,a]of Object.entries(i.chains??{})){let{maxBend:u=1/0,taper:h=1}=a.constraints??{},f=a.bend===void 0?null:Ft(a.bend,e);for(let[d]of(a.joints??[]).entries()){let p=l+"_joint"+d;n.push(()=>{let x=_t((f?f():e[p]??0)*h**d,p);e[p]=ms(x,-u,u),x!==e[p]&&t.push({param:p,value:x,severity:"clamped"})})}}for(let[l,a]of Object.entries(i.conserved??{})){let u=a.params??[],h=a.target??1;u.length<2||n.push(()=>{let f=u.includes(a.adjust)?a.adjust:null,d=u.reduce((p,x)=>x===f?p:p*_t(e[x],x),1);f&&d!==0?e[f]=_t(h/d,l):a.warn&&Math.abs(d-h)>(a.tolerance??0)*(Math.abs(h)||1)&&t.push({param:l,value:d,severity:"warning"})})}return()=>{t.length=0;for(let l of n)l();for(let l of s)l()}}function pf(i){let e=i.rig??{},t=new Map(Object.entries(e.derived??{}));for(let[r,o]of Object.entries({...e.animation,...e.phase}))for(let[c,l]of Object.entries(o.followers??o.coupling??{}))t.set(r+"_"+c,[o.driver,l.phase,l.amplitude,l.offset]);for(let[r,o]of Object.entries(e.chains??{}))if(o.bend!==void 0)for(let[c]of(o.joints??[]).entries())t.set(r+"_joint"+c,o.bend);let n=new Set;function s(r,o=0){if(o>256)throw Error("Lucid tree too deep");return typeof r=="string"?r==="time"?!0:t.has(r)&&s(t.get(r),o+1):!r||typeof r!="object"||n.has(r)?!1:(n.add(r),r.animate===!0||r.type==="customExpr"||r.type==="ref"&&Object.hasOwn(i.defs??{},r.id)&&s(i.defs[r.id],o+1)?!0:Object.values(r).some(c=>s(c,o+1)))}return s(i.root)}function Ca(i,e={}){let t=Object.create(null),n=Object.create(null),s=[],r=Object.create(null);for(let[M,T]of Object.entries(i.params??{}))T?.value!==void 0&&(r[M]=Br(T.value,M));function o(M,T){if(!Object.hasOwn(r,M)||Array.isArray(r[M])!==Array.isArray(T))throw Error("Invalid Lucid parameter "+M);return Br(T,M)}for(let[M,T]of Object.entries(e))r[M]=o(M,T);let c=df(i.rig??{},t,s),l=!!i.physics?.enabled||pf(i),a,u,h;function f(M){Object.assign(t,n),t.time=M,a?.publish(t),c()}function d(){u=h=0;for(let[M,T]of Object.entries(r))n[M]=Br(T,M);return a=i.physics?.enabled?Sa(i,n):null,f(0),t}function p(M,T){let I=o(M,T);return a?.edit(M,I),n[M]=I,f(u),t}function x(M){if(!Number.isFinite(M)||M<0)throw Error("Invalid Lucid timestep");if(u+=M,a){let T=a.dt;for(h+=Math.min(256*T,M);h+1e-10>=T;)h-=T,f(u-h),a.advance(t)}return f(u),t}function _(M,T){if(!a)throw Error("No Lucid physics scene");a.impulse(M,T)}return d(),{params:n,values:t,violations:s,step:x,set:p,reset:d,impulse:_,animated:l}}var gs=Object.freeze(ds);function Zt(i,e){let t;for(let n of e)n?.sources&&(t?t!==n.sources&&(t=[...new Set([...t,...n.sources])]):t=n.sources);return t&&(i.sources=t),i}function mf(i,e){if(Array.isArray(e)){if(i.length===e.length&&Object.is(i.value[0],e[0])&&Object.is(i.value[1],e[1])&&Object.is(i.value[2],e[2]))return!1;if(i.length=e.length,e.length===3){let t=i.vector??=[0,0,0];t[0]=e[0],t[1]=e[1],t[2]=e[2],i.value=t}else i.value=e}else{if(i.length===-1&&Object.is(i.value,e))return!1;i.length=-1,i.value=e}return!0}function Pa(i){let e=new Map,t=[],n=[],s=0,r=!0;function o(a){let u=e.get(a);if(!u){let h={name:a,stamp:0,length:-2,value:0,vector:null};t.push(h),u=()=>h.value,u.sources=[h],e.set(a,u)}return u}function c(a,u,h){let f=Zt({run:u,stamp:0},a);if(!f.sources){u();return}n.push(f),h&&(h.sources=[f])}function l(){let a=r;s++;let u=a;for(let h of t)mf(h,i[h.name])&&(h.stamp=s,u=!0);if(!u)return!1;r=!0;for(let h of n){if(!a){let f=h.sources,d=0;for(;d<f.length&&f[d].stamp!==s;)d++;if(d===f.length)continue}h.run(),h.stamp=s}return r=!1,!0}return{channel:o,schedule:c,update:l}}var Ua={f32:1,vec2:2,vec3:3,vec4:4},gf={f32:"f32",vec2:"vec2f",vec3:"vec3f",vec4:"vec4f",bool:"bool"},yf={f32:"float",vec2:"vec2",vec3:"vec3",vec4:"vec4",bool:"bool"},Mi=i=>i===1?"f32":"vec"+i,dn=i=>Ua[i]??0,Oa=["sin","cos","tan","exp","log","sqrt","abs","floor","fract","sign","inverseSqrt"],Fa=["min","max","clamp","mix","step","smoothstep","pow","atan2"],Ia=Object.freeze([...Oa,...Fa,"dot","length","distance","cross","reflect"]),La={wgsl:{},glsl:{inverseSqrt:"inversesqrt",atan2:"atan"}},Gr={add:"+",sub:"-",mul:"*",div:"/"},Hr={lt:"<",gt:">",le:"<=",ge:">=",eq:"==",ne:"!="},xf=new Set(["do","let","var","set","when","return"]),ys=new Set([..."fn let var const struct return if else for while loop break continue switch case default discard true false".split(" "),..."in out inout uniform layout flat smooth sample input output filter common partition active texture buffer shared".split(" "),..."float int uint bool vec2 vec3 vec4 mat2 mat3 mat4 f32 i32 u32 vec2f vec3f vec4f highp mediump lowp precision".split(" "),..."self ref mod noise half fixed long short double unsigned enable requires diagnostic alias override select".split(" "),...Object.keys(Gr),...Object.keys(Hr),..."and or not neg if sum at do set when".split(" ")]),pn=/^[a-zA-Z_][a-zA-Z0-9_]*$/,qr=class extends Error{},te=(i,e)=>{throw new qr((i?i+": ":"")+e)},Da=i=>i!==null&&typeof i=="object"&&!Array.isArray(i)&&typeof i.expr=="string",Na=i=>Array.isArray(i.args)?i.args:[];function mn(i,e){Number.isFinite(i)||te("","non-finite number "+i);let t=String(Math.abs(i));return/[.e]/.test(t)?t.includes("e")&&!t.includes(".")&&(t=t.replace("e",".0e")):t+=".0",i<0||Object.is(i,-0)?"(-"+t+")":t}function Wr(i,e){e!=="wgsl"&&e!=="glsl"&&te("","unknown language "+e);let t=e==="wgsl"?gf:yf,n=i.structs??{},s=i.consts??{},r=new Map,o=y=>{let A=n[y];if(!A)return null;let b={};for(let v=0;v<A.length;v+=2)b[A[v]]=A[v+1];return b},c=(y,A)=>{if(t[y])return t[y];if(n[y])return y;te(A,"unknown type "+y)},l=[];for(let[y,A]of Object.entries(n)){pn.test(y)||te(y,"bad struct name");let b=[];for(let v=0;v<A.length;v+=2){let[E,m]=[A[v],A[v+1]];(!pn.test(E)||ys.has(E))&&te(y,"bad field name "+E),b.push(e==="wgsl"?E+":"+c(m,y):c(m,y)+" "+E+";")}l.push(e==="wgsl"?"struct "+y+"{"+b.join(",")+"}":"struct "+y+"{"+b.join("")+"};")}let a=new Map;for(let[y,A]of Object.entries(s)){if(pn.test(y)||te(y,"bad const name"),typeof A=="number")a.set(y,"f32");else if(Array.isArray(A)&&A.every(E=>typeof E=="number")&&A.length>=2&&A.length<=4)a.set(y,Mi(A.length));else if(Array.isArray(A)){a.set(y,"list");continue}else te(y,"bad const value");let b=a.get(y),v=typeof A=="number"?mn(A):t[b]+"("+A.map(E=>mn(E)).join(",")+")";l.push(e==="wgsl"?`const m_${y}:${t[b]}=${v};`:`const ${t[b]} m_${y}=${v};`)}let u=(y,A,b)=>{let v=A.args??[];v.length%2&&te(b,"args are name type pairs");let E=[];for(let m=0;m<v.length;m+=2)(!pn.test(v[m])||ys.has(v[m]))&&te(b,"bad argument name "+v[m]),c(v[m+1],b),E.push([v[m],v[m+1]]);return c(A.type,b),{name:y,params:E,type:A.type}},h=y=>e==="wgsl"?`fn m_${y.name}(${y.params.map(([A,b])=>A+":"+c(b)).join(",")})->${c(y.type)}`:`${c(y.type)} m_${y.name}(${y.params.map(([A,b])=>c(b)+" "+A).join(",")})`;for(let[y,A]of Object.entries(i.externs??{}))r.set(y,u(y,A,"extern "+y));if(e==="glsl")for(let y of Object.keys(i.externs??{}))l.push(h(r.get(y))+";");function f(y,A){let b="function "+y;(!pn.test(y)||ys.has(y)||Ia.includes(y))&&te(b,"bad function name"),r.has(y)&&te(b,"defined twice");let v=u(y,A,b);r.set(y,v);let E=new Map(v.params.map(([R,C])=>[R,{type:C,mutable:!1}])),m=[],w=!1;d(A.body,E,m,1,v,b,()=>w=!0),w||te(b,"no (return ...)"),l.push(h(v)+`{
`+m.join(`
`)+`
}`)}function d(y,A,b,v,E,m,w){(!Da(y)||!xf.has(y.expr))&&te(m,"expected a statement, got "+JSON.stringify(y)?.slice(0,60));let R=Na(y),C=" ".repeat(v),L=D=>{let[U,V]=R;(R.length!==2||typeof U!="string"||!pn.test(U))&&te(m,"("+y.expr+" name value)"),(ys.has(U)||Ia.includes(U)||r.has(U)||U in s)&&te(m,"the name "+U+" is taken"),A.has(U)&&te(m,U+" is already defined (use a new name)");let F=M(V,A,m);F.type==="list"&&te(m,"a list is not a value"),A.set(U,{type:F.type,mutable:D}),b.push(C+(e==="wgsl"?`${D?"var":"let"} ${U}=${F.code};`:`${c(F.type)} ${U}=${F.code};`))};switch(y.expr){case"do":for(let D of R)d(D,A,b,v,E,m,w);return;case"let":return L(!1);case"var":return L(!0);case"set":{let[D,U]=R;(R.length!==2||typeof D!="string")&&te(m,"(set name value)");let V=D.split(".")[0];A.get(V)?.mutable||te(m,"set "+D+": "+V+" is not a (var ...)");let P=M(D,A,m),N=p(M(U,A,m),P.type,m,"set "+D);b.push(C+`${D}=${N};`);return}case"when":{let[D,...U]=R,V=M(D,A,m);V.type!=="bool"&&te(m,"(when ...) needs a bool condition");let F=[],P=new Map(A);for(let N of U)d(N,P,F,v+1,E,m,()=>{});b.push(C+`if(${V.code}){`,...F,C+"}");return}case"return":{R.length!==1&&te(m,"(return value)");let D=p(M(R[0],A,m),E.type,m,"return");b.push(C+`return ${D};`),w();return}}}function p(y,A,b,v){if(y.type===A)return y.code;if(y.type==="f32"&&dn(A)>1)return`${t[A]}(${y.code})`;te(b,`${v}: expected ${A}, got ${y.type}`)}function x(y,A,b){let v=y.split("."),E,m=v[0];if(A.has(m)){let w=A.get(m);if(w.value!==void 0)return v.length>1&&te(b,"a loop index has no fields"),{code:mn(w.value),type:"f32"};E=w.type}else if(a.has(m)){if(E=a.get(m),E==="list")return{code:null,type:"list",name:m};v[0]="m_"+m}else te(b,"unknown name "+m);for(let w of v.slice(1)){let R=o(E);if(R)w in R||te(b,E+" has no field "+w),E=R[w];else if(dn(E)>1&&/^([xyzw]{1,4}|[rgba]{1,4})$/.test(w)){let C=dn(E);[...w].map(D=>"xyzw".indexOf(D)>=0?"xyzw".indexOf(D):"rgba".indexOf(D)).some(D=>D>=C)&&te(b,`${y}: no such component of ${E}`),E=Mi(w.length)}else te(b,`${y}: ${E} has no part ${w}`)}return{code:v.join("."),type:E}}function _(y,A,b){let v=1;for(let E of y){let m=dn(E.type);m||te(A,`${b}: ${E.type} is not a number or vector`),m>1&&v>1&&m!==v&&te(A,`${b}: mixes vec${v} and vec${m}`),v=Math.max(v,m)}return Mi(v)}function M(y,A,b){if(typeof y=="number")return{code:mn(y),type:"f32"};if(typeof y=="boolean")return{code:String(y),type:"bool"};if(typeof y=="string")return x(y,A,b);y?.var&&te(b,"$"+y.var+": material parameters are not supported yet; use a number"),Da(y)||te(b,"not an expression: "+JSON.stringify(y)?.slice(0,60));let v=y.expr,E=Na(y);if(v==="sum"){let[C,L,D]=E;(typeof C!="string"||!pn.test(C)||!Number.isInteger(L)||L<1||L>16)&&te(b,"(sum index count expression), count 1..16");let U=[],V=null;for(let F=0;F<L;F++){let P=new Map(A);P.set(C,{type:"f32",value:F});let N=M(D,P,b);V??=N.type,N.type!==V&&te(b,"sum: terms differ in type"),U.push("("+N.code+")")}return{code:"("+U.join("+")+")",type:V}}if(v==="at"){let[C,L]=E,D=typeof C=="string"?s[C]:null,U=M(L,A,b),V=A.get(L)?.value;(!Array.isArray(D)||a.get(C)!=="list")&&te(b,"(at LIST i): LIST is a const list"),(V===void 0||U.type!=="f32")&&te(b,"(at LIST i): i is a (sum ...) index");let F=D[V];if(typeof F=="number")return{code:mn(F),type:"f32"};if(Array.isArray(F)&&F.length>=2&&F.length<=4)return{code:t[Mi(F.length)]+"("+F.map(P=>mn(P)).join(",")+")",type:Mi(F.length)};te(b,"at: bad list element")}let m=E.map(C=>M(C,A,b));if(m.some(C=>C.type==="list")&&te(b,v+": a list is only read by (at LIST i)"),v in Gr){(m.length<2||(v==="sub"||v==="div")&&m.length!==2)&&te(b,`(${v} ...) arity`);let C=_(m,b,v);return{code:"("+m.map(L=>L.code).join(Gr[v])+")",type:C}}if(v==="neg")return m.length!==1&&te(b,"(neg a)"),_(m,b,v),{code:"(-"+m[0].code+")",type:m[0].type};if(v in Hr)return(m.length!==2||m.some(C=>C.type!=="f32"))&&te(b,`(${v} a b) compares two scalars`),{code:`(${m[0].code}${Hr[v]}${m[1].code})`,type:"bool"};if(v==="and"||v==="or")return(m.length<2||m.some(C=>C.type!=="bool"))&&te(b,`(${v} ...) of bools`),{code:"("+m.map(C=>C.code).join(v==="and"?"&&":"||")+")",type:"bool"};if(v==="not")return(m.length!==1||m[0].type!=="bool")&&te(b,"(not bool)"),{code:"(!"+m[0].code+")",type:"bool"};if(v==="if"){(m.length!==3||m[0].type!=="bool")&&te(b,"(if bool a b)");let[C,L,D]=m,U=L.type===D.type?L.type:_([L,D],b,"if"),V=p(L,U,b,"if"),F=p(D,U,b,"if");return{code:e==="wgsl"?`select(${F},${V},${C.code})`:`((${C.code})?(${V}):(${F}))`,type:U}}if(v in Ua&&v!=="f32"){let C=dn(v),L=m.reduce((D,U)=>D+dn(U.type),0);return(m.some(D=>!dn(D.type))||!(L===C||m.length===1&&L===1))&&te(b,`(${v} ...) needs ${C} components`),{code:`${t[v]}(${m.map(D=>D.code).join(",")})`,type:v}}if(n[v]){let C=n[v];m.length*2!==C.length&&te(b,`(${v} ...) takes ${C.length/2} values`);let L=m.map((D,U)=>p(D,C[2*U+1],b,v+"."+C[2*U]));return{code:`${v}(${L.join(",")})`,type:v}}if(Oa.includes(v))return m.length!==1&&te(b,`(${v} a)`),_(m,b,v),{code:`${La[e][v]??v}(${m[0].code})`,type:m[0].type};if(Fa.includes(v)){let C={min:2,max:2,clamp:3,mix:3,step:2,smoothstep:3,pow:2,atan2:2}[v];m.length!==C&&te(b,`(${v} ...) takes ${C} values`);let L=_(m,b,v);return{code:`${La[e][v]??v}(${m.map(D=>p(D,L,b,v)).join(",")})`,type:L}}if(v==="dot"||v==="distance")return(m.length!==2||m[0].type!==m[1].type)&&te(b,`(${v} a b) of one type`),{code:`${v}(${m[0].code},${m[1].code})`,type:"f32"};if(v==="length")return m.length!==1&&te(b,"(length a)"),{code:`length(${m[0].code})`,type:"f32"};if(v==="cross")return(m.length!==2||m.some(C=>C.type!=="vec3"))&&te(b,"(cross vec3 vec3)"),{code:`cross(${m[0].code},${m[1].code})`,type:"vec3"};if(v==="reflect")return(m.length!==2||m[0].type!==m[1].type)&&te(b,"(reflect i n)"),{code:`reflect(${m[0].code},${m[1].code})`,type:m[0].type};let w=r.get(v);w||te(b,"unknown function "+v),w.params.length!==m.length&&te(b,`(${v} ...) takes ${w.params.length} values`);let R=m.map((C,L)=>p(C,w.params[L][1],b,v+" "+w.params[L][0]));return{code:`m_${v}(${R.join(",")})`,type:w.type}}for(let[y,A]of Object.entries(i.functions??{}))f(y,A);let T=Object.entries(i.materials??{}).sort((y,A)=>y[1].id-A[1].id),I=new Set,S=i.contract;for(let[y,A]of T){(!Number.isInteger(A.id)||A.id<0||A.id>255||I.has(A.id))&&te("material "+y,"needs a unique :id 0..255"),I.add(A.id),S.models.includes(A.model)||te("material "+y,":model is one of "+S.models.join(", "));let b=v=>({expr:"return",args:[v]});f("surface_"+y,{args:S.surface.args,type:S.surface.type,body:{expr:"do",args:[{expr:"var",args:["s",S.surface.input]},A.surface??{expr:"do",args:[]},b("s")]}}),A.shade&&f("shade_"+y,{args:S.shade.args,type:S.shade.type,body:{expr:"do",args:[{expr:"var",args:["rgb",S.shade.input]},A.shade,b("rgb")]}})}let g=(y,A,b,v)=>{let E=u(y,{args:["id","f32",...b.args],type:b.type},y),m=b.args.filter((R,C)=>C%2===0),w=T.filter(([,R])=>A==="surface"||R.shade).map(([R,C])=>` if(id==${mn(C.id)}){return m_${A}_${R}(${m.join(",")});}`);r.set(y,E),l.push(h(E)+`{
`+w.join(`
`)+`
 return `+v+`;
}`)};S&&(g("surface","surface",S.surface,S.surface.fallback),g("shade","shade",S.shade,S.shade.fallback));for(let[y,A]of Object.entries(i.models??{}))f(y,A);return l.join(`
`)}var Xr=new Set(["__proto__","prototype","constructor"]),vf=/^[a-zA-Z_][\w.-]*$/,_f=/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/,ka=new Map([["true",!0],["false",!1],["nil",null]]),bf=new Set(["translate","rotate","rotate-q","rotate-axis","mat4","scale"]),Mf=new Set(["union","intersect","subtract","smoothUnion","smoothSubtract","smoothIntersect","group"]),wf=new Set(["transform","material","repeat","mirror","radial","round","shell","displace"]),Sf=new Set(["comment","notes","id","material","physics","exposeId","glsl","axis","k","count","period","thickness","octaves","noiseType","animate","amount","cond"]),jr=i=>i!==null&&typeof i=="object"&&!Array.isArray(i),Af=i=>jr(i)&&typeof i.type=="string"&&i.type.length>0;function Ef(i){let e=i?.fieldVersion===1?24e4:6e4;function t(n,s){if(s>96||--e<0)throw Error("Lucid S-expression complexity limit exceeded");if(!(n===null||typeof n=="string"||typeof n=="boolean"||Number.isFinite(n))){if(!Array.isArray(n)&&!(jr(n)&&[Object.prototype,null].includes(Object.getPrototypeOf(n))))throw Error("Expected a finite JSON value");for(let[r,o]of Object.entries(n)){if(Xr.has(r))throw Error("Invalid Lucid key "+r);t(o,s+1)}}}if(t(i,0),!Af(i?.root))throw Error("Expected a Lucid scene with a root node")}function Tf(i,e){return e==="params"||e==="transform"?[null,e]:e.startsWith("node.")?[null,e.slice(5)]:i==="round"&&e==="radius"?[null,"r"]:i==="displace"&&e==="freq"?[null,"scale"]:i==="displace"&&e==="strength"?[null,"amount"]:bf.has(e)?["transform",e==="rotate-q"?"rotateQ":e==="rotate-axis"?"rotateAxis":e]:Sf.has(e)?[null,e]:["params",e]}function za(i){return Rf(i,null,"library")}function Rf(i,e,t="scene"){if(typeof i!="string"||i.length>2097152)throw Error("Expected Lucid text of at most 2 MiB");let n=0,s=0,r=36e4;function o(S){let g=i.slice(0,n).split(`
`);throw new SyntaxError("Lucid S-expression at "+g.length+":"+(g.at(-1).length+1)+" \u2014 "+S)}function c(){for(;n<i.length;)if(/\s/.test(i[n]))n++;else if(i[n]===";"){let S=i.indexOf(`
`,n);n=S<0?i.length:S+1}else break;return i[n]}function l(S){c()!==S&&o("Expected "+S),n++,S==="("||S==="["?++s>96&&o("Nesting limit exceeded"):(S===")"||S==="]")&&s--}function a(){--r<0&&o("Token limit exceeded")}function u(){let S=n++;for(;n<i.length;){let g=i[n++];if(g==="\\")n++;else if(g==='"')try{return JSON.parse(i.slice(S,n))}catch{o("Invalid string escape")}}o("Unterminated string")}function h(){c(),a();let S=n;for(;n<i.length&&!/[\s()\[\]{}"$:;,]/.test(i[n]);)n++;return n===S&&o("Expected a symbol"),i.slice(S,n)}function f(){let S=c()==='"'?u():h();return Xr.has(S)&&o("Invalid Lucid key "+S),S}function d(S,g,y){Xr.has(g)&&o("Invalid Lucid key "+g),Object.hasOwn(S,g)&&o("Duplicate field "+g),S[g]=y}function p(){a();let S=c();if(S==='"')return u();if(S==="$")return n++,{var:f()};if(S==="["){l("[");let y=[];for(;c()!=="]";)y.push(p());return l("]"),y}if(S==="("){l("(");let y=f(),A;if(y==="map")A=x();else{let b=[];for(;c()!==")";)b.push(p());A={expr:y,args:b}}return l(")"),A}let g=h();if(ka.has(g))return ka.get(g);if(_f.test(g)){let y=Number(g);if(Number.isFinite(y)||o("Non-finite number"),e){let A=Symbol();return e.set(A,{start:n-g.length,end:n,value:y}),A}return y}return(!vf.test(g)||["NaN","Infinity"].includes(g))&&o("Invalid atom "+g),g}function x(S=!1){let g={};for(;c()===":";){l(":");let y=f();d(g,S&&y==="desc"?"description":y,p())}return g}function _(S){let g=n,y=0;for(;n<i.length;){let A=i[n];if(A==='"'){u();continue}if(n++,(A==="{"||A==="[")&&++y+s>96&&o("Legacy JSON nesting limit exceeded"),(A==="}"||A==="]")&&--y===0){let b;try{b=JSON.parse(i.slice(g,n))}catch{o("Invalid legacy JSON")}return b.type!==S&&o("Legacy JSON node type mismatch"),b}}o("Unterminated legacy JSON")}function M(){l("(");let S=f();if(c()==="{"){let A=_(S);return l(")"),A}let g={type:S};S==="ref"&&c()!==":"&&c()!==")"&&(g.id=f());let y=[];for(;c()!==")";){if(c()==="("){y.push(M());continue}l(":");let A=f(),[b,v]=Tf(S,A),E=p();A==="rotate-axis"&&((!Array.isArray(E)||!(E.length===4||E.length===2))&&o("Expected [axis angle] or [x y z angle]"),E={axis:E.length===2?E[0]:E.slice(0,3),angle:E.at(-1)}),b?(Object.hasOwn(g,b)||(g[b]={}),jr(g[b])||o("Expected "+b+" record"),d(g[b],v,E)):d(g,v,E)}return l(")"),Mf.has(S)?y.length&&d(g,"children",y):S==="select"&&y.length===2?(d(g,"a",y[0]),d(g,"b",y[1])):wf.has(S)&&y.length===1?d(g,"child",y[0]):y.length&&o("Unexpected child count for "+S),g}function T(S){let g={};for(;c()==="(";){l("(");let y=f();S==="defs"?d(g,y,M()):d(g,y,c()===":"||c()===")"?x(!0):p()),l(")")}return g}if(l("("),t==="library"){h()!=="library"&&o("Expected (library ...)");let S={};for(;c()!==")";){l("(");let g=f();["structs","consts","functions","externs","materials","models"].includes(g)||o("Unknown library section "+g),d(S,g,T(g)),l(")")}return l(")"),c()!==void 0&&o("Trailing input after library"),S}h()!=="scene"&&o("Expected (scene ...)");let I={};for(c()==='"'&&(I.title=u());c()!==")";)if(c()===":")l(":"),d(I,f(),p());else{l("(");let S=f();S==="root"?d(I,S,M()):S==="params"||S==="defs"||S==="materials"?d(I,S,T(S)):["rig","physics","camera"].includes(S)?d(I,S,x()):o("Unknown scene section "+S),l(")")}if(l(")"),c()!==void 0&&o("Trailing input after scene"),e){let S=function(g,y){if(typeof g=="symbol"){let A=e.get(g);return A.pointer=y,A.value}if(g&&typeof g=="object")for(let A of Object.keys(g)){let b=A.replaceAll("~","~0").replaceAll("/","~1");g[A]=S(g[A],y+"/"+b)}return g};S(I,"")}return Ef(I),I}var Cf=`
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
`,Pf=Object.freeze({models:["character","hard"],surface:{args:["c","Ctx","s0","Surface"],type:"Surface",input:"s0",fallback:"s0"},shade:{args:["t","HardTerms","s","Surface"],type:"vec3",input:"t.diffuse",fallback:"m_shadeDefault(t,s)"}});function If(i){return{structs:Object.fromEntries(Object.entries(i.structs??{}).map(([e,t])=>[e,t.fields])),consts:i.consts??{},functions:i.functions??{},externs:i.externs??{},materials:i.materials??{},models:i.models??{},contract:Pf}}var Lf=Object.freeze(If(za(Cf))),Yn=Lf,Df=0;var $r=i=>Object.entries(Yn.materials).filter(([,e])=>e.model===i).sort((e,t)=>e[1].id-t[1].id).map(([e])=>e),Ba=i=>Object.hasOwn(Yn.materials,i)?Yn.materials[i].id:-1;function Va(i){if(!i||typeof i!="object")return[];let e={...Yn,materials:{...Yn.materials}},t=[];for(let[n,s]of Object.entries(i)){let r=e.materials[n],o=s.model??r?.model??"character",c=s.id??r?.id;if(c===void 0){let a=new Set(Object.values(e.materials).map(u=>u.id));for(c=o==="hard"?16:0;a.has(c);)c++;if(o==="character"&&c>15)throw Error("No free character finish id for "+n)}let l={...s,id:c,model:o};r&&JSON.stringify(r)===JSON.stringify(l)||(e.materials[n]=l,t.push(n))}return t.length&&(Wr(e,"wgsl"),Wr(e,"glsl"),Yn=Object.freeze(e),Df++),t}var Nf=[new O,new O,new O],[jx,$x,Yx]=Nf,Kx=new O,Jx=new O(0,1,0),Zx=new O(1,0,0);var rv=new O,ov=new Ee,av=new li,lv=new O,cv=new O;var uv=new Float32Array(24),hv=new O;var fv={a:new O,b:new O,c:new O,size:null},dv=new O;var pv=new O,mv=new O,gv=new O,yv=new Ee;var Uf=new _e,xs=new O,Yr=new O,Ga=new O;function Ha(i,e,t,n){let s=Math.sqrt(Math.max(0,1-e*e));return s>1e-4?xs.set((1-e*e)/s,-e*t/s,-e*n/s):(s=Math.sqrt(Math.max(1e-12,1-n*n)),xs.set(-n*e/s,-n*t/s,(1-n*n)/s)),Yr.set(e,t,n),Ga.crossVectors(xs,Yr),i.setFromRotationMatrix(Uf.makeBasis(xs,Yr,Ga))}var Of=i=>i.type==="ellipsoid"||i.type==="taper"||i.type==="box"||i.type==="torus"||i.type==="cone"||i.type==="bell",Ff=new Ee,kf=new O;function qa(i){for(let e of i)for(let t of e.shapes){let n=t.rest??=new Float32Array(8),s=Of(t);(s?t.center:kf).toArray(n,0),n[3]=t.soft?0:1,(s?t.quat:Ff).toArray(n,4)}}var Mv=new Ee,wv=new Ee,Sv=new Ee,Av=new O;var Ev=new Ee,Tv=new Ee;var zf=Math.PI/180,Wa=new O(0,1,0),Se=i=>{if(!Number.isFinite(i)||Math.abs(i)>1e9)throw Error("Expected a finite field value");return i},Ze=i=>Math.max(1e-5,Math.abs(Se(i))),De=(i,e)=>Array.isArray(e)&&e.length===3?i.set(Se(e[0]),Se(e[1]),Se(e[2])):i.setScalar(Se(e));function Xa(i){let e=()=>i;return e.constant=!0,e}var wi=(i,e)=>Array.isArray(i)?i[e]:i,Bf=(i,e)=>0+i+e,Vf=(i,e)=>i*e;function Kr(i,e,t){let n=[0,0,0];return()=>{let s=e(),r=t();if(!Array.isArray(s)&&!Array.isArray(r))return Se(i(s,r));for(let o=0;o<3;o++)n[o]=Se(i(wi(s,o),wi(r,o)));return n}}function Gf(i,e,t){let n=gs.mix,s=[0,0,0];return()=>{let r=i(),o=e(),c=t();if(!Array.isArray(r)&&!Array.isArray(o)&&!Array.isArray(c))return Se(n(r,o,c));for(let l=0;l<3;l++)s[l]=Se(n(wi(r,l),wi(o,l),wi(c,l)));return s}}var Hf=new Set(["sphere","box","ellipsoid","taper","capsule","torus","roundCone","cone","cylinder","membrane","sweep","bell"]),Jr=new Set(["smoothUnion","subtract","smoothSubtract","intersect","smoothIntersect"]);var qf=Object.freeze($r("character")),Wf=Object.freeze($r("hard")),kv=Object.freeze([...qf,...Wf]),ja=Ba;function $a(i,e=[]){let t=new lt;return{op:i,shapes:e,k:0,bounds:t,min:t.min,max:t.max,margin:0,boundsVersion:0,offset:0,version:0,dirty:!1}}var Xf=new lt,Ya=new O;function Ka(i){let e=i.bounds.makeEmpty();i.boundsVersion++;let t=i.op==="smoothUnion"?i.k*Ma(i.shapes.length):0;i.margin=.002+t;let n=!0,s=i.op==="subtract"||i.op==="smoothSubtract";for(let r of i.shapes){if(t>0&&r.type==="ellipsoid"){let{size:o,bounds:c}=r,l=Math.min(o.x,o.y,o.z);c.getSize(Ya).multiplyScalar(.5/l).subScalar(1).clampScalar(0,1/0).multiplyScalar(t),e.union(Xf.copy(c).expandByVector(Ya))}else(!s||r===i.shapes[0])&&e.union(r.bounds);r.a||(n=!1)}i.strokeSlack=n?0:null,e.expandByScalar(i.margin)}function jf(i){let e={id:"",children:[]},t=new Map,n=null;function s(l,a){let u=l+"/"+String(a).replaceAll("~","~0").replaceAll("/","~1");if(!t.has(u)){let h=l===""?e:t.get(l),f={id:u,name:a,children:[],visible:!0,effectiveVisible:!0,cutterOnly:!0};t.set(u,f),h.children.push(f)}return u}function r(l){for(;l&&t.get(l).cutterOnly;)t.get(l).cutterOnly=!1,l=l.slice(0,l.lastIndexOf("/"))}function o(){let l=new Set;function a(u,h,f){let d=h&&u.visible,p=f||u.id===n;u.effectiveVisible=d&&(p||n.startsWith(u.id+"/")),d&&p&&l.add(u.id);for(let x of u.children)a(x,d,p)}n===null&&l.add(e.id);for(let u of e.children)a(u,!0,n===null);return i?.(u=>l.has(u)),!0}function c(l){let a=!1;for(let[u,h]of l){let f=t.get(u);!f||f.visible===!!h||(f.visible=!!h,a=!0)}return a&&o()}return{ref:s,solid:r,layerTree:e.children,setLayerVisibility:c,setLayerVisible(l,a){return c([[l,a]])},get soloLayer(){return n},setLayerSolo(l){return l===n||l!==null&&t.get(l)?.cutterOnly!==!1?!1:(n=l,o())}}}function Ja(i,{samples:e,onLayerChange:t}={}){if(wa(i),i.fieldVersion!==1)throw Error("Expected Lucid fieldVersion 1");i.materials&&Va(i.materials);let n={...Ca(i).values,...i.channels},s=Object.assign(Object.create(null),n),r=[],o=[],c=new Set,{channel:l,schedule:a,update:u}=Pa(s),h=jf(v);function f(m){m.dirty||(m.dirty=!0,o.push(m))}let d=0,p=19e4,x=(m=1)=>{if(p-=m,p<0)throw Error("Field expansion budget exceeded")};function _(m,w){if(x(),typeof m=="number")return Xa(Se(m));if(Array.isArray(m)){if(m.length!==3)throw Error("Field vectors have three components");if(m.every(z=>typeof z=="number"))return x(3),Xa(m.map(Se));let P=m.map(z=>_(z,w)),N=[0,0,0];return Zt(()=>{for(let z=0;z<3;z++)N[z]=Se(P[z]());return N},P)}let R=typeof m=="string"?m:m?.var??(m?.type==="var"?m.name:null);if(R){if(w.has(R))return w.get(R);if(!Object.hasOwn(s,R))throw Error("Unknown field variable "+R);return l(R)}let C=m?.expr??m?.op;if(!Object.hasOwn(gs,C)||!Array.isArray(m.args)||!m.args.length||m.args.length>32)throw Error("Invalid field expression "+C);let L=gs[C],D=m.args.map(P=>_(P,w));if(D.length===2){if(C==="add")return Zt(Kr(Bf,D[0],D[1]),D);if(C==="mul")return Zt(Kr(Vf,D[0],D[1]),D);if(C==="sub")return Zt(Kr(L,D[0],D[1]),D)}if(D.length===3&&(C==="mix"||C==="lerp"))return Zt(Gf(D[0],D[1],D[2]),D);let U=[],V=[],F=[0,0,0];return Zt(()=>{let P=!1;for(let N=0;N<D.length;N++){let z=U[N]=D[N]();Array.isArray(z)&&(P=!0)}if(!P)return Se(L(...U));for(let N=0;N<3;N++){for(let z=0;z<D.length;z++)V[z]=Array.isArray(U[z])?U[z][N]:U[z];F[N]=Se(L(...V))}return F},D)}function M(m,w,R,C){if(!w&&!C)return m;if(w?.rotateAxis||w?.rotateQ||w?.mat4)throw Error("Bounded fields use Euler rotation in degrees");let L=_(w?.translate??0,R),D=_(w?.rotate??0,R),U=_(w?.scale??1,R),V=new _e,F=new O,P=new O,N=new O,z=new Ee,G=new ln;function q(){if(De(F,L()),De(P,D()).multiplyScalar(zf),De(N,U()),C&&N.multiply(C),Math.abs(N.x*N.y*N.z)<1e-15)throw Error("Degenerate field transform");return z.setFromEuler(G.set(P.x,P.y,P.z,"YXZ")),V.compose(F,z,N)}if(L.constant&&D.constant&&U.constant){let B=q().clone();a([m],()=>V.multiplyMatrices(m,B),V)}else a([m,L,D,U],()=>q().premultiply(m),V);return V}function T(m,w){let R=typeof m.finish=="string"&&ja(m.finish)>=0,C=m.finish!=null&&!R&&typeof m.finish!="string"?_(m.finish,w):null,L=C?0:ja(m.finish??"plain");if(L<0)throw Error("Unknown surface finish "+m.finish);return{finish:L,pick:C,tip:m.endColor==null?null:_(m.endColor,w),tint:_(m.color??[.55,.65,.77],w),emit:_(m.emit??m.emission??0,w)}}function I(m,w,R){let C=$a(m);return C.offset=d,r.push(C),w&&a([R,w],()=>{C.k=Math.max(0,Se(w()))*R.getMaxScaleOnAxis(),f(C)}),C}function S(m,w,R,C,L,D){let U=m.type,V=m.params??{};if(++d>8192)throw Error("Too many field instances");if(L.shapes.length>=24)throw Error("A blended or cut region supports up to 24 primitives");let{finish:F,pick:P,tint:N,emit:z,tip:G}=C??T({...V,...m.material},w),q=new O,B=new O,X=new Ee,H=new O,J=new lt,Q={type:U,center:q,size:B,quat:X,color:H,finish:F,emit:0,bounds:J,layerId:D,id:m.id??null,version:0};(!L.shapes.length||L.op!=="subtract"&&L.op!=="smoothSubtract")&&h.solid(D),L.shapes.push(Q);let Re=[R],ee=(ae,oe)=>{let $=_(V[ae]??oe,w);return Re.push($),$},se=new O,ne=new O,j=new O,k=new O,W=new O,K;if(U==="sweep"){Q.a=se,Q.b=ne,Q.c=j,G&&(Q.endColor=new O);let ae=ee("start"),oe=ee("control"),$=ee("end"),ie=ee("radii",[.25,.14,.02]);K=()=>{De(se,ae()).applyMatrix4(R),De(ne,oe()).applyMatrix4(R),De(j,$()).applyMatrix4(R),De(B,ie()).multiplyScalar(R.getMaxScaleOnAxis()),B.set(Ze(B.x),Ze(B.y),Ze(B.z)),ba(J,se,ne,j,B),q.copy(se).addScaledVector(ne,2).add(j).multiplyScalar(.25)}}else if(U==="bell"){let ae=ee("apex"),oe=ee("b"),$=ee("c"),ie=ee("d"),le=ee("radii",[.08,.05,.015]),me=ee("bulge",1.1);Q.profile=new O;let Ae=new O,Ce=new O;K=()=>{De(q,ae()).applyMatrix4(R),De(se,oe()).applyMatrix4(R),De(ne,$()).applyMatrix4(R),De(j,ie()).applyMatrix4(R),Ae.addVectors(se,j).multiplyScalar(.5),W.subVectors(q,Ae);let st=W.length();st>1e-8?W.multiplyScalar(1/st):W.copy(Wa),Ce.subVectors(ne,Ae);let bn=.5*(.5*se.distanceTo(j)+Ce.addScaledVector(W,-Ce.dot(W)).length());X.setFromUnitVectors(Wa,W);let Qn=R.getMaxScaleOnAxis();De(Q.profile,le()).multiplyScalar(Qn),Q.profile.set(Ze(Q.profile.x),Ze(Q.profile.y),Ze(Q.profile.z)),B.set(bn,st,Math.max(0,Se(me())));let yl=bn*Math.max(1,B.z)+Math.max(Q.profile.x,Q.profile.y,Q.profile.z),ro=Math.hypot(yl,.5*st+Q.profile.x);Ce.copy(q).addScaledVector(W,-.5*st),J.min.copy(Ce).addScalar(-ro),J.max.copy(Ce).addScalar(ro)}}else if(U==="membrane"){Q.a=se,Q.b=ne,Q.c=j;let ae=ee("a"),oe=ee("b"),$=ee("c"),ie=ee("thickness",.035),le=V.ruffle!=null?ee("ruffle"):null,me=V.ruffle!=null?ee("folds",3):null;K=()=>{De(se,ae()).applyMatrix4(R),De(ne,oe()).applyMatrix4(R),De(j,$()).applyMatrix4(R);let Ae=R.getMaxScaleOnAxis();Q.thickness=Ze(ie())*Ae,Q.ruffle=le?Se(le())*Ae:0,Q.folds=me?Math.max(1,Math.round(Se(me()))):0,B.setScalar(Q.thickness+Math.abs(Q.ruffle)),J.makeEmpty().expandByPoint(se).expandByPoint(ne).expandByPoint(j).expandByScalar(B.x),J.getCenter(q)}}else if(["taper","capsule","roundCone","cone","cylinder"].includes(U)){let ae=U==="cone"||U==="cylinder";Q.type=ae?"cone":"taper",Q.a=se,Q.b=ne;let oe=ee("h",1),$=ee("r1",V.r??.25),ie=U==="cylinder"?$:ee("r2",V.r??.25),le=U==="taper"||ae,me=le?ee("start"):null,Ae=le?ee("end"):null;K=()=>{me?(De(se,me()),De(ne,Ae())):(se.set(0,U==="capsule"?-oe():0,0),ne.set(0,oe(),0)),se.applyMatrix4(R),ne.applyMatrix4(R),q.lerpVectors(se,ne,.5),W.subVectors(ne,se);let Ce=W.length(),st=R.getMaxScaleOnAxis();B.set(Ze($())*st,Ce*.5,Ze(ie())*st),Ce<1e-8?X.identity():Ha(X,W.x/Ce,W.y/Ce,W.z/Ce),J.min.copy(se).addScalar(-B.x).min(W.copy(ne).addScalar(-B.z)),J.max.copy(se).addScalar(B.x).max(W.copy(ne).addScalar(B.z))}}else{U==="sphere"&&(Q.type="ellipsoid");let ae=U==="sphere"?ee("r",1):U==="box"?ee("size",[1,1,1]):ee("radii",[1,.5,.5]),oe=ee("major",1),$=ee("minor",.3),ie=U==="box"?ee("round",0):null,le=new _e,me=new O;K=()=>{R.decompose(q,X,k),k.set(Math.abs(k.x),Math.abs(k.y),Math.abs(k.z)),U==="torus"?(B.set(Ze(oe())*k.x,Ze($())*k.x,0),me.set(B.x+B.y,B.y,B.x+B.y)):(De(B,ae()).multiply(k),B.set(Ze(B.x),Ze(B.y),Ze(B.z)),me.copy(B),ie&&(Q.round=Math.min(Math.max(0,Se(ie()))*Math.min(k.x,k.y,k.z),B.x,B.y,B.z))),le.makeRotationFromQuaternion(X);let Ae=le.elements;for(let Ce=0;Ce<3;Ce++){let st=Ae[Ce]*me.x,bn=Ae[Ce+4]*me.y,Qn=Ae[Ce+8]*me.z;W.setComponent(Ce,Q.type==="ellipsoid"?Math.sqrt(st*st+bn*bn+Qn*Qn):Math.abs(st)+Math.abs(bn)+Math.abs(Qn))}J.min.subVectors(q,W),J.max.addVectors(q,W)}}a([N,z,Q.endColor&&G,P],()=>{De(H,N()),Q.endColor&&De(Q.endColor,G()),Q.emit=Se(z()),P&&(Q.finish=Math.max(0,Math.round(Se(P())))),Q.version++,L.version++});let fe=V.reach!=null?ee("reach"):null;Q.soft=fe!=null,a(Re,()=>{if(K(),fe){let ae=Se(fe());ae>0&&J.expandByScalar(ae)}Se(q.lengthSq()**.5),Q.version++,L.version++,f(L)})}function g(m,w,R,C,L,D,U){if(x(),!m||D>96)throw Error("Invalid or excessively deep field");let V=M(R,m.transform,w),F=(N,z={})=>g(N,z.scope??w,z.frame??V,z.paint??C,z.group??L,D+1,z.layer??U),P=m.type;if(Hf.has(P))S(m,w,V,C,L??I("union"),U);else if(P==="ref"){let N=m.id;if(!Object.hasOwn(i.defs??{},N))throw Error("Missing field definition "+N);if(c.has(N))throw Error("Cycle in field definitions at "+N);let z=new Map(w);for(let[G,q]of Object.entries(m.params??{})){let B=_(q,w);if(B.constant){z.set(G,B);continue}let X,H=()=>X;a([B],()=>{X=B()},H),z.set(G,H)}e&&!e.has(N)&&e.set(N,()=>Object.fromEntries(Object.keys(m.params??{}).map(G=>{let q=z.get(G)();return[G,Array.isArray(q)?q.slice():q]}))),c.add(N),F(i.defs[N],{scope:z,layer:h.ref(U,N)}),c.delete(N)}else if(P==="mirror"){let N=m.axis??"x";if(!/^[xyz]{1,3}$/.test(N))throw Error("Invalid mirror axis");let z=[new O(1,1,1)];for(let G of new Set(N))z=z.concat(z.map(q=>{let B=q.clone();return B[G]=-1,B}));for(let G of z){let q=new Map(w);for(let B of new Set(N))q.set("side"+B.toUpperCase(),()=>G[B]);F(m.child,{frame:M(V,null,w,G),scope:q})}}else if(P==="material")F(m.child,{paint:C??T(m.params??{},w)});else if(P==="transform")F(m.child);else if(P==="union"||P==="group"||Jr.has(P)){if(!m.children?.length)throw Error("Empty "+P);if(L&&(Jr.has(P)||L.op!=="smoothUnion"))throw Error("Blended and cut regions require primitive operands");let N=Jr.has(P)?I(P,_(m.k??m.params?.k??.1,w),V):null;for(let z of m.children)F(z,{group:N})}else throw Error("Unsupported bounded field "+P)}g(i.root,new Map,new _e,null,null,0,"");let y=r.slice(),A=[];function b(){for(let{source:m,view:w}of A)w.version=m.version,w.boundsVersion!==m.boundsVersion&&(w.k=m.k,Ka(w),w.boundsVersion=m.boundsVersion)}function v(m){y.length=0,A.length=0;let w=R=>m(R.layerId);for(let R of r){let{op:C,shapes:L}=R;if((C==="subtract"||C==="smoothSubtract")&&!w(L[0]))continue;if(L.every(w)){y.push(R);continue}let D=L.filter(w);if(!D.length)continue;let U=$a(C,D);U.offset=R.offset,A.push({source:R,view:U}),y.push(U)}b(),t?.()}let E=Object.assign(h,{groups:r,visibleGroups:y,minPixels:Math.max(0,Number(i.lod?.minPixels)||0),count:d,signals:s,update(m={}){if(Object.assign(s,m),u()){for(let w of o)Ka(w),w.dirty=!1;o.length=0,b()}return E}});return E.update(),qa(r),E}var nt=[[1,-.1,.07,0,.4],[1,-2.05,-.96,0,.4],[1,1.94,-1.28,0,.4],[2,-1.13,.62,1.12,.47],[2,1.6,.15,-.91,.47],[3,.7,1.25,-1.35,.4],[3,-2.62,.44,.65,.4],[4,-.49,1.77,-.65,.22],[4,2.33,.8,-1.3,.22],[4,-1.85,1.4,1.66,.22]],Si=nt.filter(i=>i[0]===1).length;function Za(){let i=[],e=new Set,t=[],n=238,s=()=>(n=Math.imul(1664525,n)+1013904223>>>0)/4294967296;function r(g,y,A,b,v,E,m){let w="part"+i.length;m&&e.add(w),t.push(v),i.push({type:g,id:w,params:g==="box"?{size:A}:{radii:A},material:{color:new Le(b).toArray()},transform:{translate:y,rotate:E}})}let o=(g,y,A,b,v,E,m,w=0,R=[0,0,0],C=!1)=>r("box",[g,y,A],[b/2,v/2,E/2],m,w,R,C),c=(g,y,A,b,v,E,m,w=0,R=[0,0,0])=>r("ellipsoid",[g,y,A],[b,v,E],m,w,R,!1),l=(g,y,A,b,v,E,m,w=0)=>o(g,y,A,b,v,E,m,w,[0,0,0],!0),a=2377544,u=3436906,h=1060146,f=14062664,d=15912598,p=11295035,x=8668458;l(0,-.1,4,11.4,.2,17,8291451,2),l(0,.32,-4.2,11.4,.64,.38,a,3),l(0,2.6,12.4,11.4,5.2,.2,p,4);for(let g of[-1,1])l(5.6*g,1.6,4,.28,3.2,17,p,4);let _=(g,y,A,b,v,E,m=0)=>{let w=y[0]-g[0],R=y[1]-g[1];o((g[0]+y[0])/2,(g[1]+y[1])/2,A,Math.hypot(w,R)+.012,b,v,E,m,[0,0,Math.atan2(R,w)*180/Math.PI])};for(let g of[-3.6,0,3.6]){let y=(A,b)=>[g+Math.cos(A)*b,2.78+Math.sin(A)*b];for(let A=0;A<24;A++){let b=A*Math.PI/24,v=b+Math.PI/24;for(let[w,R,C,L]of[[1.65,.24,-4,p],[1.49,.1,-3.95,a],[1.56,.04,-3.86,d],[.66,.046,-4,a]])_(y(b,w),y(v,w),C,R,.145,L);A%3===0&&_(y(b,.03),y(b,1.5),-4,.037,.09,h);let[E,m]=y((b+v)/2,1.66);o(E,(m+5.15)/2,-4.18,.25,5.25-m,.26,p,4)}for(let A=-3;A<=3;A++)o(g+A*.49,1.73,-4,.044,2.2,.1,a);for(let A of[.7,1.47,2.78])o(g,A,-4,3.5,.083,.14,a);o(g,.66,-4,3.6,.065,.65,f)}for(let g of[-5.4,-1.8,1.8,5.4]){o(g,2.55,-3.94,.43,5.1,.45,p,4),o(g,1.83,-3.67,.23,3.66,.17,u);for(let y of[.18,.56,.67,2.7,2.81,3.65])o(g,y,-3.66,y===.18?.5:.36,y===.18?.36:.062,.25,y===.18?h:f);o(g,1.7,-3.575,.033,1.89,.022,d)}for(let g of[-1,1]){o(5.39*g,.42,3,.18,.84,16,a,3),o(5.32*g,.88,3,.25,.06,16,f);for(let y=0;y<12;y++)o(g*(y+.45)*.47,5.54-.123*y,3,.059,.13,16,a);for(let y=-3.8;y<12;y+=2.9){let A=5.26*g;o(A,2.1,y,.28,4.2,.35,a),_([0,5.58],[A,4.17],y,.22,.22,a),_([A,2.8],[g*3.3,4.66],y,.16,.16,u),o(A,3,y,.38,.1,.47,f),o(A/2,4.25,y,5.3,.115,.128,a);for(let v=0;v<5;v++)_([v*g,4.26],[(v+1)*g,5.55-(v+1)*.26],y,.061,.065,u);let b=g*2.56;o(b,3.92,y,.021,1.85,.021,h),c(b,3,y,.163,.225,.163,16764533,5),c(b,3.18,y,.258,.084,.258,f,6),c(b,2.8,y,.086,.048,.086,a)}for(let y of[-2.05,2.34,6.73]){let A=g*4.68;l(A,.245,y,.68,.49,2.65,h);for(let b=0;b<5;b++)o(A+g*(b-2)*.131,.51,y,.119,.056,2.65,x,7);for(let b=0;b<4;b++)o(A+g*(.29+b*.024),.61+b*.128,y,.075,.113,2.65,x,7,[0,0,-g*10]);for(let b of[-1.14,1.14])o(A,.37,y+b,.72,.72,.055,a)}for(let[y,A]of[[3.7,-3.12],[4.54,.11],[4.51,4.49]]){l(g*y,.37,A,.77,.74,.77,u,3);for(let b of[.1,.66,.75])o(g*y,b,A,.81,.045,.81,f,6);for(let b=0;b<44;b++){let v=360*s(),E=.38+s()*.65,m=.13+s()*.32;c(g*y+m*Math.cos(v*.01745),.75+E*.61,A-m*Math.sin(v*.01745),.095,E*.64,.041,[3306578,8491585,3564619,1528130,6854740][b%5],8,[0,v,-18-s()*32])}}}o(0,4.15,-3.47,.047,2,.051,a);for(let[g,y,A]of[[-3.47,.5,h],[-3.4,.465,f],[-3.35,.421,d]])c(0,3.31,g,y,y,.055,A,0);for(let g=0;g<12;g++){let y=Math.PI*g/6;o(.355*Math.sin(y),3.31+.355*Math.cos(y),-3.3,.021,.075,.022,a,0,[0,0,-g*30])}_([0,3.31],[.15,3.5],-3.275,.031,.012,h),_([0,3.31],[-.28,3.45],-3.275,.025,.012,h),o(0,-.16,-31,160,.1,54,6330264,9);for(let g=-48;g<=48;g++){let y=1+Math.pow(s(),3)*8;o(g*1.3,y/2,-23-s()*8,1.2+s(),y,1.6,5798276,10)}let M={fieldVersion:1,root:{type:"union",children:i}},T=Ja(M),I=T.groups.flatMap(g=>g.shapes);if(I.length!==i.length)throw Error("Hall field changed");let S=I.filter(g=>e.has(g.id)).map(g=>({kind:"box",at:g.center.toArray(),half:g.size.toArray()}));if(S.length!==e.size)throw Error("Missing a solid in the hall");return{document:M,program:T,shapes:I,solids:S,materials:t}}function Qa({shapes:i,materials:e}){let t=new ui,n=new Xt(1,14,10),s=new Xt(1,48,20),r=[],o=[],c=[],l=[],a=[],u=new O,h=new O;for(let f of i){let d=e[+f.id.slice(4)],p=f.type==="box",x=p?t:f.size.x>.4?s:n,_=f.size.clone().multiplyScalar(p?2:1),M=a.length;for(let T=0;T<x.attributes.position.count;T++)u.fromBufferAttribute(x.attributes.position,T).multiply(_).applyQuaternion(f.quat).add(f.center),h.fromBufferAttribute(x.attributes.normal,T).divide(_).normalize().applyQuaternion(f.quat),r.push(u.x,u.y,u.z),o.push(h.x,h.y,h.z),c.push(f.color.x,f.color.y,f.color.z),a.push(d);for(let T of x.index.array)l.push(M+T)}return{position:r,normal:o,color:c,index:l,layer:a}}var{sin:yn,cos:Ai,sqrt:$f,exp:jv,atan2:_n,asin:Yf,abs:$v,min:en,max:ht,hypot:Kf,PI:vs}=Math,Yv=1/240,xt=9.81,sl=14;var{spine:Kn,arm:ut,hand:Jf,armLeft:Ei,leg:rl,legLeft:Zf,neck:Jn}=os,gn=[hn.foot,hn.footLeft],Ri=[rl,Zf],Qf=[1,-1],xn=[.1,.2,.1],Zr=[.4234,1.0004,.6246,16.5,69.6,154.8,23.5,13.5,132.9,16.3,24.9,75.8,46.5,2.043,15,92.4,.0477],Qr=[.0128,.3091,.0573,.0181,1.6074,3372.4157,260.1349,41.1514,4.155,1985.5919,394.0025,82.7099,35.1279,.8088,.5629,.0416,.4363,51.8916,.0139,115.7003,.7947,.0743],ed=Object.freeze({quiet:0,swing:1,double:2,shift:3}),{quiet:eo,swing:td,double:Kv,shift:el}=ed;var nd=.8;var id=[7e3,900],sd=.25;var rd=It[0]+.012,od=It[1]-.02,Ti=qn-.008,Qt=.045;var ad=[[140,14],[22,2.2],[45,4],[30,2.5],[4,.35],[.6,.03],[130,13],[90,9],[30,2.5]],ld=.16,cd=.02;var $e=i=>new Float64Array(i),Ne=(i,e,t)=>i+(e-i)*t;function ol(i,{strength:e=1,firm:t=!0,at:n=[0,0],heading:s=0,step:r=!0,hang:o=[.05,.08,.1,.3],nod:c=.06}={}){let l={model:i,strength:e,know:e,firm:t,x:[0,Hn,0],quat:[1,0,0,0],q:$e(Je),qd:$e(Be),act:$e(Pe).fill(.02),force:$e(Pe),len:$e(Pe).fill(1),speed:$e(Pe),arm:$e(Pe),fl:$e(Pe).fill(1),l0:$e(Pe),trig:[],reflex:[...Zr],wish:[0,0,0],nod:.52,ext:[0,0,0],stepper:null,tumble:null,steps:0,kin:null,touch:[],hang:o};i.pairs.forEach((a,u)=>{for(let h=0;h<2;h++){let f=d=>a.r0[h]*(.6*d+.4*yn(d-a.best[h]));l.trig[2*u+h]=[yn(a.best[h]),Ai(a.best[h]),.6*a.lo+.4*yn(a.lo-a.best[h])],l.l0[2*u+h]=(f(a.hi)-f(a.lo))/.76}});for(let a of Ri)l.q[a]=xn[0],l.q[a+3]=xn[1],l.q[a+4]=xn[2];for(let a of[ut,Ei])l.q[a+3]=.25,l.q[a+1]=.05;for(let a=0;a<4;a++)l.q[ut+a]=o[a];for(let a=0;a<3;a++)l.q[Jf+a]=-.2;return l.q[Jn]=c,r&&(l.stepper=ud()),hd(l),(n[0]||n[1]||s)&&(l.home={at:n,heading:s}),l}var ud=()=>({g:Qr,phase:eo,t:0,leg:0,from:[0,0,0],to:[0,0,0],time:.3,steps:0,tidy:!1,up:!1,tall:Hn-.012,calm:0,free:!1,led:!1,ask:[0,0,0],yaw:0,yaw0:0});function hd(i){ws(i);let e=1/0;for(let n=0;n<8;n++)e=en(e,fd(i,n)[1][1]);let t=al(i);i.x=[i.x[0]+.02-t[0],i.x[1]-e,i.x[2]-t[2]],ws(i),md(i),i.act.set(vd(i,$e(Je)))}var Ms=(i,e,t)=>ge(i.kin.p[e],zn(i.kin.r[e],t)),fd=(i,e)=>{let t=e<4?hn.foot:hn.footLeft,n=e<4?1:-1;return[t,Ms(i,t,[It[e%4>>1],-gt,n*(e%2?qn:-qn)])]},al=i=>xe(ge(Ms(i,hn.foot,[.045,-gt,0]),Ms(i,hn.footLeft,[.045,-gt,0])),.5),dd=(i,e,t)=>{let n=i.kin.vel[e];return ge(n.v,Oe(n.w,je(t,i.x)))},pd=(i,e)=>_n(-i.kin.r[e][2][0],i.kin.r[e][0][0]),_s=(i,e,t)=>({w:ge(i.w,xe(e.w,t)),v:ge(i.v,xe(e.v,t))}),tl=(i,e)=>({w:Oe(i.w,e.w),v:ge(Oe(i.w,e.v),Oe(i.v,e.w))}),vn=(i,e)=>ye(i.w,e.n)+ye(i.v,e.f),bs=(i,{w:e,v:t})=>{let n=i.i;return{n:ge([n[0]*e[0]+n[1]*e[1]+n[2]*e[2],n[1]*e[0]+n[3]*e[1]+n[4]*e[2],n[2]*e[0]+n[4]*e[1]+n[5]*e[2]],Oe(i.c,t)),f:ge(xe(t,i.m),Oe(e,i.c))}};function ws(i){let e=i.model,t={r:[],p:[],s:[],vel:[],comp:[],M:Array.from({length:Be},()=>$e(Be)),bias:$e(Be)},n=i.x,s=[],r=[];for(let a=0;a<we;a++){let u=e.links[a],h,f,d,p;if(a){let S=u.parent;p=ge(je(t.p[S],n),zn(t.r[S],u.at)),h=t.r[S],f=t.vel[S],d=s[S];for(let g=e.first[a];g<e.first[a]+e.count[a];g++){let y=e.hinges[g-6],A=[0,1,2].map(v=>h[v][y.axis]*y.sign),b={w:A,v:Oe(p,A)};d=_s(d,tl(f,b),i.qd[g]),f=_s(f,b,i.qd[g]),t.s[g]=b,h=Bn(h,y.axis,i.q[g-6]*y.sign)}}else{h=Fo(i.quat),p=[0,0,0],f={w:[0,0,0],v:[i.qd[0],i.qd[1],i.qd[2]]},d={w:[0,0,0],v:[0,xt,0]};let S=f;for(let g=0;g<3;g++)t.s[g]={w:[0,0,0],v:[...yi[g]]},t.s[3+g]={w:[...yi[g]],v:[0,0,0]},d=_s(d,tl(S,t.s[3+g]),i.qd[3+g]),f=_s(f,t.s[3+g],i.qd[3+g])}t.r[a]=h,t.p[a]=ge(n,p),t.vel[a]=f,s[a]=d;let x=ge(p,zn(h,u.c)),_=u.i,M=(S,g)=>h[S][0]*h[g][0]*_[0]+h[S][1]*h[g][1]*_[1]+h[S][2]*h[g][2]*_[2],T=ye(x,x),I=u.m;r[a]={m:I,c:xe(x,I),i:[M(0,0)+I*(T-x[0]*x[0]),M(0,1)-I*x[0]*x[1],M(0,2)-I*x[0]*x[2],M(1,1)+I*(T-x[1]*x[1]),M(1,2)-I*x[1]*x[2],M(2,2)+I*(T-x[2]*x[2])]}}let o=r.map((a,u)=>{let h=bs(a,t.vel[u]),f=bs(a,s[u]),d=t.vel[u];return{n:ge(f.n,ge(Oe(d.w,h.n),Oe(d.v,h.f))),f:ge(f.f,Oe(d.w,h.f))}}),c=[0,0,0];r.forEach((a,u)=>{c=ge(c,bs(a,t.vel[u]).f)}),t.comp=r.map(a=>({m:a.m,c:[...a.c],i:[...a.i]}));for(let a=we-1;a>=0;a--){for(let h=e.first[a];h<e.first[a]+e.count[a];h++){t.bias[h]=vn(t.s[h],o[a]);let f=bs(t.comp[a],t.s[h]);t.M[h][h]=vn(t.s[h],f);for(let d of e.up[h])t.M[h][d]=vn(t.s[d],f)}let u=e.links[a].parent;if(u>=0){let h=t.comp[a],f=t.comp[u];f.m+=h.m,f.c=ge(f.c,h.c),f.i=f.i.map((d,p)=>d+h.i[p]),o[u]={n:ge(o[u].n,o[a].n),f:ge(o[u].f,o[a].f)}}}let l=t.comp[0];t.com=ge(n,xe(l.c,1/l.m)),t.vcom=xe(c,1/l.m),i.kin=t}function md(i){i.model.pairs.forEach((e,t)=>{let n=i.q[t],s=yn(n),r=Ai(n);for(let o=0;o<2;o++){let c=2*t+o,[l,a,u]=i.trig[c],h=e.r0[o]*(.6+.4*(r*a+s*l)),f=e.r0[o]*(.6*n+.4*(s*a-r*l)-u)/i.l0[c];i.arm[c]=h,i.len[c]=o?.62+f:1.38-f;let d=(i.len[c]-1)/.62;i.fl[c]=ht(1-d*d,.05),i.speed[c]=i.qd[t+6]*h/i.l0[c]*(o?1:-1)}})}var gd=i=>{let e=i.kin.r[1];return[Te(i.nod-_n(e[0][1],e[1][1]),-.7,.9),Te(-_n(-e[2][0],e[0][0]),-1,1)]},yd=i=>{let e=i.kin.r[1];return Te(.6*_n(e[0][1],e[1][1]),0,.9)},nl=[6,6,2,3,.4,.3,.3,.012,.012,.015];function xd(i){if(i.tumble)return Sd(i);let e=i.reflex,t=i.kin,n=i.model,s=$e(Je),r=i.x;for(let v=6;v<Be;v++){let E=t.comp[n.hinges[v-6].body];s[v-6]=-vn(t.s[v],{n:Oe(E.c,[0,-xt,0]),f:[0,-xt*E.m,0]})}let o=al(i),c=gn.map(v=>Ms(i,v,[0,-gt,0])),l=ht(t.com[1]-o[1],.4),a=[0,2].map((v,E)=>{let m=t.com[v]+e[0]*t.vcom[v],w=o[v]+(v?i.wish[0]:e[16]-.045);return m+e[1+E]*(m-w)}),u=ht(c[0][0],c[1][0])+It[0]+.01,h=en(c[0][0],c[1][0])+It[1]-.015;a[0]=Te(a[0],en(u,h),ht(u,h));let f=c[0][2],d=c[1][2],p=Te((a[1]-d)/ht(f-d,.05),0,1),x=Te(a[1]-(d+p*(f-d)),-Ti,Ti),_=d+p*(f-d)+x,M=[mt*xt/l*(t.com[0]-a[0]),mt*xt,mt*xt/l*(t.com[2]-_)],T=[t.r[0][0][1],t.r[0][1][1],t.r[0][2][1]],I=t.vel[0].w,S=_n(-t.r[0][2][0],t.r[0][0][0]),g=[-e[4]*T[2]-e[6]*I[0],-e[5]*S-e[6]*I[1],e[3]*T[0]-e[6]*I[2]],y=i.stepper;if(y&&(y.free||y.phase!==eo))wd(i,y,s);else for(let v=0;v<2;v++){let E=Ri[v],m=v?1-p:p,w=[a[0],c[v][1],c[v][2]+x],R=xe(M,m),C={n:Oe(je(w,r),R),f:R};for(let P=E;P<E+6;P++)s[P]-=vn(t.s[P+6],C);for(let P=E;P<E+3;P++)s[P]-=m*ye(t.s[P+6].w,g);let L=i.wish[1],D=i.wish[2],U=[xn[0]+.5*L,D,0,xn[1]+L,xn[2]+.5*L,D],V=[e[7],e[8],e[8]*.4,e[15],15,15],F=[1.6,1,.4,1.6,1,.4];for(let P=0;P<6;P++)s[E+P]+=V[P]*(U[P]-i.q[E+P])-e[9]*F[P]*i.qd[E+P+6]}for(let v=0;v<3;v++)s[Kn+v]+=-(v?e[11]:e[10])*i.q[Kn+v]-e[12]*i.qd[6+Kn+v];let A=[yd(i),.05,0,.25];for(let v=0;v<10;v++)s[ut+v]-=e[13]*nl[v]*i.qd[6+ut+v],v<4&&(s[Ei+v]-=e[13]*nl[v]*i.qd[6+Ei+v]+8*(i.q[Ei+v]-A[v]));let b=gd(i);for(let v=0;v<2;v++)s[Jn+v]+=-e[14]*(i.q[Jn+v]-b[v])-1.5*i.qd[6+Jn+v];return s}function vd(i,e){let t=xd(i),n=$e(Pe);for(let s=0;s<Pe;s++){let r=s>>1,o=s&1,c=(t[r]+e[r])*(o?-1:1);n[s]=en(.02+ht(c,0)/(i.arm[s]*i.fl[s]*i.model.pairs[r].peak[o]*ht(i.know,.3)),1)}return n}var Zn=(i,e)=>i.kin.p[gn[e]],ll=i=>$f(xt/ht(i.kin.com[1]-en(Zn(i,0)[1],Zn(i,1)[1])+gt,.5)),_d=i=>{let e=ll(i),t=i.kin;return[t.com[0]+t.vcom[0]/e,t.com[2]+t.vcom[2]/e]};function bd(i,e,t,n=0,s=0){s=en(s,Ti);let r=Zn(i,0),o=Zn(i,1),c=[r[0]+Qt,r[2]],l=[o[0]+Qt,o[2]],a=[c[0]-l[0],c[1]-l[1]],u=t[0]&&t[1]?Te(((e[0]-l[0])*a[0]+(e[1]-l[1])*a[1])/ht(a[0]*a[0]+a[1]*a[1],1e-4),0,1):t[0]?1:0,h=[l[0]+u*a[0],l[1]+u*a[1]];return[[h[0]+Te(e[0]-h[0],rd-Qt+n,od-Qt-n),h[1]+Te(e[1]-h[1],-Ti+s,Ti-s)],u]}function Md(i,e){let t=i.touch.filter(o=>o.foot===e&&o.load>0),n=0,s=0,r=0;for(let o of t)n+=o.load,s+=o.load*o.at[0],r+=o.load*o.at[2];return n>0?t.reduce((o,c)=>o+c.rub*c.load*Kf(c.at[0]-s/n,c.at[2]-r/n),0):0}function wd(i,e,t){let n=e.g,s=i.kin,r=i.x,o=ll(i),c=_d(i),l=e.phase===td,a=l?[e.leg===1,e.leg===0]:[!0,!0],u=[Zn(i,0),Zn(i,1)],h=[.5*(u[0][0]+u[1][0])+Qt,.5*(u[0][2]+u[1][2])],f=[h[0],h[1]+(e.free&&e.phase===eo?i.wish[0]:0)];if(l||e.phase===el){let m=u[1-e.leg];f=[m[0]+Qt,m[2]+(l&&!e.tidy?0:Qf[e.leg]*(e.led?-.01:.016))]}if(e.phase===el){let m=en(e.t/(e.led?.15:1),1);f=[Ne(h[0],f[0],m),Ne(h[1],f[1],m)]}let[d,p]=bd(i,[c[0]+n[4]*(c[0]-f[0]),c[1]+n[4]*(c[1]-f[1])],a),x=xn[1],_=e.tall-(e.led||e.free?.79*(Ai(.5*x)-Ai(.5*(x+ht(i.wish[1],0)))):0),[M,T]=e.free?id:[n[9],n[10]],I=Te(mt*xt+M*(_-r[1])-T*i.qd[1],.3*mt*xt,1.8*mt*xt),S=xt/(o*o),g=[I/S*(s.com[0]-d[0]),I,I/S*(s.com[2]-d[1])],y=[s.r[0][0][1],s.r[0][1][1],s.r[0][2][1]],A=s.vel[0].w,b=_n(-s.r[0][2][0],s.r[0][0][0]),v=[-n[11]*y[2]-n[12]*A[0],-n[11]*b-n[12]*A[1],n[11]*y[0]-n[12]*A[2]];if(l){let m=e.leg,w=en(e.t/e.time,1),R=e.led?sd:0,C=(1-R)*e.time,L=ht((w-R)/(1-R),0),D=L*L*L*(10-15*L+6*L*L),U=30*L*L*(1-L)*(1-L)/C,V=w<1?60*L*(1-L)*(1-2*L)/(C*C):0,F=je(e.to,e.from),P=ht(e.t-e.time,0),N=ge(e.from,xe(F,D)),z=xe(F,U),G=xe(F,V),q=vs/e.time;N[1]+=n[2]*yn(vs*w)-.02*D-.5*P,z[1]+=w<1?n[2]*q*Ai(vs*w):-.4,G[1]-=n[2]*q*q*yn(vs*w);let B=dd(i,gn[m],u[m]),X=[0,1,2].map(j=>Te(n[5]*(N[j]-u[m][j])+n[6]*(z[j]-B[j])+n[16]*8*G[j],-500,500)),H=s.r[gn[m]],J=s.vel[gn[m]].w,Q=e.yaw0+D*(e.yaw-e.yaw0)-pd(i,gn[m]),Re=[-n[7]*H[2][1]-n[8]*J[0],n[7]*(e.led?yn(Q):H[2][0])-n[8]*J[1],n[7]*H[0][1]-n[8]*J[2]],ee=Oe(je(u[m],r),X),se={n:ee,f:X},ne=Ri[m];for(let j=ne;j<ne+6;j++)t[j]+=vn(s.s[j+6],se)+(j-ne>3?ye(s.s[j+6].w,Re):0);t[ne+2]+=(e.led?n[17]*Q*s.s[ne+8].w[1]:-n[17]*i.q[ne+2])-3*i.qd[ne+8],w<.6&&(t[ne+3]+=n[19]*(1-w/.6)*Te(1.1-i.q[ne+3],0,1));for(let j=0;j<3;j++)v[j]+=n[14]*ee[j]}let E=e.free?nd:i.firm?1:0;if(l&&E>0){let m=E*Md(i,1-e.leg);v[1]=Te(v[1],-m,m)}for(let m=0;m<2;m++){if(!a[m])continue;let w=Ri[m],R=m?1-p:p,C=[u[1][0]+Qt+p*(u[0][0]-u[1][0]),u[1][2]+p*(u[0][2]-u[1][2])],L=[u[m][0]+Qt+d[0]-C[0],u[m][1]-gt,u[m][2]+d[1]-C[1]],D=xe(g,R),U={n:Oe(je(L,r),D),f:D};for(let V=w;V<w+6;V++)t[V]-=vn(s.s[V+6],U);for(let V=w;V<w+3;V++)t[V]-=R*ye(s.s[V+6].w,v);e.led||(t[w+2]+=-n[17]*i.q[w+2]);for(let V=0;V<6;V++)t[w+V]-=[4,4,3,5,3,2][V]*i.qd[w+V+6];if(R<.3){let V=s.r[gn[m]],F=[V[2][1],0,-V[0][1]];t[w+4]-=25*ye(s.s[w+10].w,F),t[w+5]-=25*ye(s.s[w+11].w,F)}}}var il=i=>[_n(i[0],-i[1]),Yf(Te(i[2],-1,1))];function Sd(i){let e=i.tumble,t=i.kin.r[1],n=Yt([t[0][0],0,t[2][0]]),s=Te(.5-.9*ye(e.dir,n),0,1),r=e.rest,o=$e(Je),c=new Uint8Array(Je).fill(5),l=(a,u,h)=>{o[a]=u,c[a]=h};l(Kn,Ne(Ne(.1,.55,s),.2,r),0),l(Kn+1,0,0),l(Kn+2,0,0),l(Jn,Ne(Ne(-.35,.75,s),.15,r),1),l(Jn+1,0,1);for(let[a,u]of[[ut,1],[Ei,-1]]){let h=Yt(ge(ge(e.dir,[0,-.75,0]),xe([t[0][2]*u,t[1][2]*u,t[2][2]*u],.45))),f=Oo(t,h);f[2]*=u;for(let x=0;x<8;x++){let[_,M]=il(f);if(i.model.shoulder.past([_,M,0])[0]<-.15)break;f=Yt(ge(xe(f,.8),xe(Gn(.87,.52),.2)))}let[d,p]=il(Yt(ge(xe(f,1-r),xe(Gn(.45,.45),r))));l(a,d,2),l(a+1,p,2),l(a+2,Ne(0,.2,r),2),l(a+3,Ne(.4,.45,r),3)}l(ut+4,Ne(.5,.2,r),4),l(ut+5,Ne(-.6,-.15,r),4),l(ut+6,0,4),l(ut+7,Ne(-.1,.45,r),5),l(ut+8,Ne(-.1,.5,r),5),l(ut+9,Ne(-.1,.25,r),5);for(let a of Ri)l(a,Ne(Ne(.35,1,s),.55,r),6),l(a+1,.08,7),l(a+2,0,7),l(a+3,Ne(Ne(.6,1.3,s),.75,r),6),l(a+4,Ne(0,-.3,r),8),l(a+5,0,8);return o.map((a,u)=>{let[h,f]=ad[c[u]];return Ne(1,u>=ut&&u<rl?cd:ld,r)*h*(a-i.q[u])-Ne(1,.5,r)*f*i.qd[u+6]})}var Ad=Object.freeze({ground:0,box:1,capsule:2}),tn=20,Ss=(i,e=0)=>`
struct Shape{ at:vec3f, kind:u32, turn:vec4f, half:vec3f, round:f32, speed:vec3f, rub:f32, spin:vec3f, on:f32 } // turn: x y z w; ground: turn takes +y to its normal; capsule: along y, half.y long
@group(${e}) @binding(${i}) var<storage,read> shapes:array<Shape>;
fn turned(q:vec4f,v:vec3f)->vec3f{ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }
// Outward normal and distance (negative: inside).
fn outOf(s:Shape,p:vec3f)->vec4f{ let back=vec4f(-s.turn.xyz,s.turn.w); let q=turned(back,p-s.at); if(s.kind==0u){ return vec4f(turned(s.turn,vec3f(0.,1.,0.)),q.y); }
 if(s.kind==2u){ let d=q-vec3f(0.,clamp(q.y,-s.half.y,s.half.y),0.); let l=length(d); return vec4f(turned(s.turn,select(vec3f(1.,0.,0.),d/l,l>1e-9)),l-s.round); }
 let a=abs(q)-s.half; let sg=select(vec3f(-1.),vec3f(1.),q>=vec3f(0.)); let o=max(a,vec3f(0.)); let l=length(o); if(l>1e-9){ return vec4f(turned(s.turn,sg*o/l),l-s.round); }
 let m=max(a.x,max(a.y,a.z)); let n=select(select(vec3f(0.,0.,1.),vec3f(0.,1.,0.),a.y==m),vec3f(1.,0.,0.),a.x==m); return vec4f(turned(s.turn,sg*n),m-s.round); }
`;function to(i,e=new Float32Array(tn),t=0){return e.set([...i.at??[0,0,0],0,...i.turn??[0,0,0,1],...i.half??[0,0,0],i.round??0,...i.speed??[0,0,0],i.rub??.8,...i.spin??[0,0,0],1],t),new Uint32Array(e.buffer,e.byteOffset+4*t+12,1)[0]=Ad[i.kind],e}function cl(i,e=64){let t=i.createBuffer({label:"Surroundings",size:4*tn*e,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});return{buffer:t,most:e,set(n){if(n.length>e)throw Error("Too many shapes: "+n.length);let s=new Float32Array(tn*e);n.forEach((r,o)=>to(r,s,tn*o)),i.queue.writeBuffer(t,0,s)},destroy:()=>t.destroy()}}var Ed={f32:[4,4],u32:[4,4],vec3f:[16,12],vec4f:[16,16],mat3x3f:[16,48],Sv:[16,32],Mass:[16,48]},no=(i,e)=>Math.ceil(i/e)*e;function Cs(i,e){let t=0,n={},s=e.map(([r,o,c])=>{let[l,a]=Ed[o];return t=no(t,l),n[r]=t/4,t+=c?no(a,l)*c:a,` ${r}:${c?`array<${o},${c}>`:o},`}).join(`
`);return{wgsl:`struct ${i}{
${s}
}
`,at:n,floats:no(t,16)/4}}var bt=23,Ts=18,Rs=128,ul=11,As=9,it=Cs("Person",[["x","vec3f"],["know","f32"],["quat","vec4f"],["wish","vec3f"],["nod","f32"],["ext","vec3f"],["strength","f32"],["hang","vec4f"],["model","u32"],["firm","u32"],["ease","u32"],["steps","u32"],["stepper","u32"],["phase","u32"],["leg","u32"],["tidy","u32"],["up","u32"],["easy","u32"],["led","u32"],["taken","u32"],["t","f32"],["time","f32"],["tall","f32"],["calm","f32"],["yaw","f32"],["yaw0","f32"],["start","vec3f"],["goal","vec3f"],["ask","vec3f"],["down","u32"],["downDir","vec3f"],["downT","f32"],["downLow","f32"],["rest","f32"],["load","vec4f"],["twist","vec4f"],["reflex","f32",17],["q","f32",Je],["qd","f32",Be],["act","f32",Pe],["force","f32",Pe],["drive","f32",Pe],["shove","u32"]]),nn=Cs("Body",[["com","vec3f"],["vcom","vec3f"],["r","mat3x3f",we],["p","vec3f",we],["s","Sv",Be],["vel","Sv",we],["comp","Mass",we],["M","f32",Be*Be],["bias","f32",Be],["di","f32",Be],["arm","f32",Pe],["fl","f32",Pe],["speed","f32",Pe],["u","f32",Pe],["capA","vec4f",bt],["capB","vec4f",bt],["partA","vec4f",Ts],["partB","vec4f",Ts]]),sn=Cs("Thing",[["x","vec3f"],["m","f32"],["q","vec4f"],["v","vec3f"],["count","u32"],["w","vec3f"],["i","vec3f"],["a","vec4f",4],["b","vec4f",4]]),io=Cs("Contact",[["pt","vec3f"],["a","u32"],["n","vec3f"],["b","u32"],["t0","vec3f"],["gap","f32"],["t1","vec3f"],["rub","f32"],["lam","vec3f"],["k","f32"],["d","f32"],["key","u32"],["foot","u32"],["e0","u32"],["size","vec3f"],["e1","u32"],["drift","vec3f"]]),he={};{let i=0;for(let[e,t]of Object.entries({link:3*we,hinge:Je,dof:Be,pair:4*Je,cap:2*bt,part:2*Ts,own:Rs,couple:5,cone:3,edge:As,way:2*ul}))he[e]=i,i+=t;he.size=i}function Td(i){let e=new Float32Array(4*he.size),t=(l,a,...u)=>e.set(u,4*(he[l]+a)),{sin:n,cos:s}=Math;i.links.forEach((l,a)=>{t("link",3*a,...l.at,l.m),t("link",3*a+1,...l.c,l.parent),t("link",3*a+2,...l.i,a?i.first[a]+64*i.count[a]:384)}),i.hinges.forEach((l,a)=>t("hinge",a,l.body,l.axis,l.sign,0)),i.parent.forEach((l,a)=>t("dof",a,l,0,0,0)),i.pairs.forEach((l,a)=>{t("pair",4*a,...l.r0,...l.peak),t("pair",4*a+3,...l.lim,l.damp,l.stop);for(let u=0;u<2;u++){let h=f=>l.r0[u]*(.6*f+.4*n(f-l.best[u]));t("pair",4*a+1+u,n(l.best[u]),s(l.best[u]),.6*l.lo+.4*n(l.lo-l.best[u]),(h(l.hi)-h(l.lo))/.76)}});let r=i.parts.filter(l=>l.body===12||l.body===15),o=[...i.caps,...r.map(l=>({...l,zone:10}))];if(o.length!==bt||i.own.length>Rs)throw Error("This person has another number of shapes");o.forEach((l,a)=>{t("cap",2*a,...l.a,l.r),t("cap",2*a+1,...l.b,l.body+32*l.zone)}),i.parts.forEach((l,a)=>{t("part",2*a,...l.a,l.r),t("part",2*a+1,...l.b,l.body)});for(let l=0;l<Rs;l++)t("own",l,...i.own[l]??[-1,0,0],0);i.couple.forEach((l,a)=>t("couple",a,...l,0));let c=i.shoulder;return t("cone",0,...c.mid,c.base),t("cone",1,...c.e1,0),t("cone",2,...c.e2,0),c.edge.forEach((l,a)=>t("edge",a,...l,0,0)),c.ways.forEach((l,a)=>{t("way",2*a,...l.way,0),t("way",2*a+1,l.lo,l.hi,0,0)}),e}var Es=i=>{let e=String(i);return/[.e]/.test(e)?e:e+"."},Rd=i=>i.map(Es).join(),Cd=({people:i,things:e,shapes:t,most:n})=>Ss(6)+`
const PI=3.14159265; const DT=${Es(1/240)}; const GR=9.81; const NP=${i}u; const NT=${e}u; const NS=${t}u; const NB=${we}u; const NJ=${Je}u; const ND=${Be}u; const NM=${Pe}u; const MOST=${n}u; const MARGIN=.015;
const FLOOR=${gt}; const HIP=${Es(Hn)}; const MASS=${Es(mt)}; const SOLE0=${It[0]}; const SOLE1=${It[1]}; const SOLEH=${qn};
const BACK=SOLE0+.012; const FRONT=SOLE1-.02; const HALF=SOLEH-.008; const MIDX=.045; const GAP=.13; const STANCE=.172;
const SPINE=0u; const ARM=3u; const HAND=10u; const LARM=13u; const RLEG=17u; const LLEG=23u; const NECK=29u; const THING=4096u; const SOLID=8192u;
const QUIET=0u; const SWING=1u; const DOUBLE=2u; const SHIFT=3u;
const g=array<f32,22>(${Rd(Qr)});
struct Sv{ w:vec3f, v:vec3f } struct Sf{ n:vec3f, f:vec3f } struct Mass{ c:vec3f, m:f32, i:vec3f, k:f32, j:vec3f } // i: xx xy xz, j: yy yz zz
${it.wgsl}${nn.wgsl}${sn.wgsl}${io.wgsl}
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
fn who(p:u32){ me=p; base=P[p].model*${he.size}u; }
fn parentOf(d:u32)->i32{ return i32(tb(${he.dof}u,d).x); }
// The angle of (x, y): atan2 of a zero is wrong in some drivers, and its error (0.001) is large for the slope of a limit.
fn angle(y:f32,x:f32)->f32{ let u=abs(x); let v=abs(y); let m=max(u,v); if(m<1e-20){ return 0.; } let q=min(u,v)/m; let z=q*q; var r=q*(0.999999984+z*(-0.333330668+z*(0.199924836+z*(-0.142025705+z*(0.106367541+z*(-0.0749544544+z*(0.0425876075+z*(-0.0160050305+z*0.0028340643)))))))); if(v>u){ r=.5*PI-r; } if(x<0.){ r=PI-r; } return select(r,-r,y<0.); }
// Sine and cosine: WebGPU permits an error of 0.0005 in its own, which moves a hand by 0.2 mm.
fn turnOf(a:f32)->vec2f{ let k=round(a*.63661977); let x=(a-k*1.5707964)+k*4.371139e-8; let z=x*x; let s=x+x*z*(-1.6666655e-1+z*(8.3321609e-3-z*1.9515296e-4)); let c=1.-.5*z+z*z*(4.1666646e-2+z*(-1.3887316e-3+z*2.4433157e-5)); let n=i32(k)&3; let o=select(vec2f(s,c),vec2f(c,-s),(n&1)==1); return select(o,-o,n>1); }
fn sat(x:f32)->f32{ return clamp(x,0.,1.); }
fn unit3(a:vec3f)->vec3f{ let l=length(a); return select(vec3f(0.,1.,0.),a/max(l,1e-12),l>1e-9); }
fn qmat(q:vec4f)->mat3x3f{ let w=q.x; let x=q.y; let y=q.z; let z=q.w; return mat3x3f(1.-2.*(y*y+z*z),2.*(x*y+w*z),2.*(x*z-w*y), 2.*(x*y-w*z),1.-2.*(x*x+z*z),2.*(y*z+w*x), 2.*(x*z+w*y),2.*(y*z-w*x),1.-2.*(x*x+y*y)); }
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
 for(var b=0u;b<NB;b++){ let l0=tb(${he.link}u,3u*b); let l1=tb(${he.link}u,3u*b+1u); let l2=tb(${he.link}u,3u*b+2u); var r:mat3x3f; var v:Sv; var a:Sv; var p=vec3f(0.);
  if(b==0u){ r=qmat(P[me].quat); let lin=vec3f(P[me].qd[0],P[me].qd[1],P[me].qd[2]); let w=vec3f(P[me].qd[3],P[me].qd[4],P[me].qd[5]);
   for(var n=0u;n<3u;n++){ var e=vec3f(0.); e[n]=1.; K[me].s[n]=Sv(vec3f(0.),e); K[me].s[3u+n]=Sv(e,vec3f(0.)); }
   v=Sv(w,lin); a=Sv(vec3f(0.),vec3f(0.,GR,0.)+cross(lin,w)); }
  else { let u=u32(l1.w); p=K[me].p[u]-o+K[me].r[u]*l0.xyz; r=K[me].r[u]; v=K[me].vel[u]; a=acc[u]; let fc=u32(l2.w); let first=fc%64u; let count=fc/64u;
   for(var d=first;d<first+count;d++){ let h=tb(${he.hinge}u,d-6u); let ax=u32(h.y); let w=r[ax]*h.z; let s=Sv(w,cross(p,w)); let qd=P[me].qd[d]; let c=carry(v,s); a=Sv(a.w+c.w*qd,a.v+c.v*qd); v=Sv(v.w+s.w*qd,v.v+s.v*qd); K[me].s[d]=s; r=turnBy(r,ax,P[me].q[d-6u]*h.z); } }
  K[me].r[b]=r; K[me].p[b]=o+p; K[me].vel[b]=v; acc[b]=a;
  let c=p+r*l1.xyz; let m=l0.w; let rx=vec3f(r[0].x,r[1].x,r[2].x); let ry=vec3f(r[0].y,r[1].y,r[2].y); let rz=vec3f(r[0].z,r[1].z,r[2].z); let i=l2.xyz; let cc=dot(c,c);
  let own=Mass(c*m,m,vec3f(dot(rx*rx,i)+m*(cc-c.x*c.x),dot(rx*ry,i)-m*c.x*c.y,dot(rx*rz,i)-m*c.x*c.z),0.,vec3f(dot(ry*ry,i)+m*(cc-c.y*c.y),dot(ry*rz,i)-m*c.y*c.z,dot(rz*rz,i)+m*(cc-c.z*c.z)));
  K[me].comp[b]=own; let h=onMass(own,v); let q=onMass(own,a); frc[b]=Sf(q.n+cross(v.w,h.n)+cross(v.v,h.f),q.f+cross(v.w,h.f)); mom+=h.f; }
 for(var bb=NB;bb>0u;bb--){ let b=bb-1u; let fc=u32(tb(${he.link}u,3u*b+2u).w); let first=fc%64u; let count=fc/64u; let comp=K[me].comp[b];
  for(var d=first;d<first+count;d++){ let s=K[me].s[d]; K[me].bias[d]=power(s,frc[b]); let q=onMass(comp,s); K[me].M[d*ND+d]=power(s,q); for(var a=parentOf(d);a>=0;a=parentOf(u32(a))){ K[me].M[d*ND+u32(a)]=power(K[me].s[a],q); } }
  if(b>0u){ let u=u32(tb(${he.link}u,3u*b+1u).w); let c=K[me].comp[u]; K[me].comp[u]=Mass(c.c+comp.c,c.m+comp.m,c.i+comp.i,0.,c.j+comp.j); frc[u]=Sf(frc[u].n+frc[b].n,frc[u].f+frc[b].f); } }
 let c=K[me].comp[0]; K[me].com=o+c.c/c.m; K[me].vcom=mom/c.m;
}
fn lengths(){ for(var j=0u;j<NJ;j++){ let q=P[me].q[j]; let sc=turnOf(q); let sn=sc.x; let cs=sc.y; let r0=tb(${he.pair}u,4u*j);
 for(var k=0u;k<2u;k++){ let m=2u*j+k; let e=tb(${he.pair}u,4u*j+1u+k); let r=r0[k]*(.6+.4*(cs*e.y+sn*e.x)); let path=r0[k]*(.6*q+.4*(sn*e.y-cs*e.x)-e.z)/e.w; let l=select(1.38-path,.62+path,k==1u); let z=(l-1.)/.62;
  K[me].arm[m]=r; K[me].fl[m]=max(1.-z*z,.05); K[me].speed[m]=P[me].qd[j+6u]*r/e.w*select(-1.,1.,k==1u); } } }
fn shapesOf(){ for(var i=0u;i<${bt}u;i++){ let a=tb(${he.cap}u,2u*i); let b=tb(${he.cap}u,2u*i+1u); let l=u32(b.w)%32u; K[me].capA[i]=vec4f(place(l,a.xyz),a.w); K[me].capB[i]=vec4f(place(l,b.xyz),b.w); }
 for(var i=0u;i<${Ts}u;i++){ let a=tb(${he.part}u,2u*i); let b=tb(${he.part}u,2u*i+1u); let l=u32(b.w); K[me].partA[i]=vec4f(place(l,a.xyz),a.w); K[me].partB[i]=vec4f(place(l,b.xyz),b.w); } }

// ---------- the reach of a shoulder
fn armWay(q:f32,a:f32)->vec3f{ return vec3f(cos(a)*sin(q),-cos(a)*cos(q),sin(a)); }
fn wrap(x:f32)->f32{ return x-2.*PI*round(x/(2.*PI)); }
fn round2(x:f32)->f32{ return x-2.*PI*floor(x/(2.*PI)); }
fn past(q:vec3f)->vec3f{ let c0=tb(${he.cone}u,0u); let c1=tb(${he.cone}u,1u).xyz; let c2=tb(${he.cone}u,2u).xyz; let mid=c0.xyz; let d=armWay(q.x,q.y); let z=angle(dot(d,c2),dot(d,c1)); let r=angle(length(cross(d,mid)),dot(d,mid));
 var i=0u; for(var k=0u;k<${As}u;k++){ if(tb(${he.edge}u,k).x>z){ i=k; break; } } let p=tb(${he.edge}u,(i+${As-1}u)%${As}u); let n=tb(${he.edge}u,i); let limit=p.y+sat(round2(z-p.x)/round2(n.x-p.x))*(n.y-p.y);
 var s=1e-12; var lo=0.; var hi=0.; for(var k=0u;k<${ul}u;k++){ let w=exp((dot(d,tb(${he.way}u,2u*k).xyz)-1.)/.1); let e=tb(${he.way}u,2u*k+1u); s+=w; lo+=w*e.x; hi+=w*e.y; } lo/=s; hi/=s;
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
 let o=P[me].x; for(var d=6u;d<ND;d++){ let c=K[me].comp[u32(tb(${he.hinge}u,d-6u).x)]; t[d-6u]=-power(K[me].s[d],Sf(cross(c.c,vec3f(0.,-GR,0.)),vec3f(0.,-GR*c.m,0.))); }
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
 plan(); balance(); upright(); for(var m=0u;m<NM;m++){ let want=t[m/2u]*select(1.,-1.,(m&1u)==1u); let peak=tb(${he.pair}u,4u*(m/2u))[2u+(m&1u)]; K[me].u[m]=sat(min(.02+max(want,0.)/(K[me].arm[m]*K[me].fl[m]*peak*max(P[me].know,.3)),1.)+P[me].drive[m]); } }

// ---------- muscles, tissue, weight; the factor of the mass matrix
fn tissue(x:f32,stop:f32,span:f32)->vec2f{ let w=min(.21,.2*span); if(x<=-w){ return vec2f(0.); } if(x<0.){ let u=(x+w)/w; let m=.008*stop; return vec2f(m*u*u,2.*m*u/w); } return vec2f(.008*stop+stop*x,stop); }
fn rangeOf(j:u32)->vec2f{ var k=1.; for(var i=0u;i<5u;i++){ let c=tb(${he.couple}u,i); if(u32(c.x)==j){ let b=u32(c.y); let l=tb(${he.pair}u,4u*b+3u); let q=P[me].q[b]; let x=min(q/select(l.y,l.x,q<0.),1.); k*=1.-c.z*x*x; } } return tb(${he.pair}u,4u*j+3u).xy*k; }
@compute @workgroup_size(1) fn factor(@builtin(global_invocation_id) id:vec3u){ who(id.x); var b:array<f32,40>; let bs=10u*(me/NP*(NP+NT)+me%NP);
 for(var d=0u;d<6u;d++){ b[d]=-DT*K[me].bias[d]; }
 for(var j=0u;j<NJ;j++){ let d=j+6u; let qd=P[me].qd[d]; let q=P[me].q[j]; let p0=tb(${he.pair}u,4u*j); let p3=tb(${he.pair}u,4u*j+3u); var tq=0.; var k=0.;
  for(var i=0u;i<2u;i++){ let m=2u*j+i; let u=K[me].u[m]; var act=P[me].act[m]; act=min(act+(u-act)*DT/(select(.05,.025,u>act)+DT),1.); P[me].act[m]=act; let v=clamp(-K[me].speed[m]/10.,-1.,1.); let e=select(1.-7.56*v,1.+4.*v,v>=0.); let fv=select(1.4-.4*(1.+v)/e,(1.-v)/e,v>=0.); let df=select(3.424,5.,v>=0.)/(e*e);
   let peak=p0[2u+i]; let gf=peak*P[me].strength*K[me].fl[m]*act; let r=K[me].arm[m]; P[me].force[m]=gf*fv/peak; tq+=gf*fv*r*select(1.,-1.,i==1u); k+=gf*r*r*df/(10.*tb(${he.pair}u,4u*j+1u+i).w); }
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
  for(var j=0u;j<${bt}u;j++){ let a=K[me].capA[j]; let b=K[me].capB[j]; let l=u32(b.w)%32u; for(var c=0u;c<NS;c++){ if(shapes[c].on==0.){ continue; } lies(mixKey(s+l,(2u<<24u)|(j<<12u)|c)&~3u,s+l,c,a,b.xyz,.6,6e4,1500.,select(9u,select(0u,1u,l==15u),j>=${bt-2}u)); } }
  for(var x=0u;x<4u;x++){ for(var y=4u;y<6u;y++){ let a=K[me].capB[x]; let b=K[me].capB[y]; caps(mixKey(s,(3u<<24u)|(x<<12u)|y),s+u32(a.w)%32u,s+u32(b.w)%32u,K[me].capA[x],a.xyz,K[me].capA[y],b.xyz,.8,1e4,25.); } }
  for(var j=0u;j<${Rs}u;j++){ let e=tb(${he.own}u,j); if(e.x<0.){ break; } let x=u32(e.x); let y=u32(e.y); let a=K[me].partB[x]; let b=K[me].partB[y]; caps(mixKey(s,(4u<<24u)|j),s+u32(a.w),s+u32(b.w),K[me].partA[x]+vec4f(0.,0.,0.,e.z),a.xyz,K[me].partA[y],b.xyz,.4,2e4,300.); } }
 for(var i=0u;i<NP;i++){ for(var j=i+1u;j<NP;j++){ let p=first+i; let q=first+j; if(distance(K[p].com,K[q].com)>2.4){ continue; } for(var x=0u;x<${bt}u;x++){ let a=K[p].capB[x]; let aa=K[p].capA[x]; for(var y=0u;y<${bt}u;y++){ let b=K[q].capB[y]; caps(mixKey(32u*i+j,(5u<<24u)|(x<<12u)|y),32u*i+u32(a.w)%32u,32u*j+u32(b.w)%32u,aa,a.xyz,K[q].capA[y],b.xyz,.5,2e4,300.); } } } }
 for(var n=0u;n<NT;n++){ let o=rm*NT+n; for(var e=0u;e<O[o].count;e++){ let r=O[o].a[e].w; let ca=thingAt(o,O[o].a[e].xyz); let cb=thingAt(o,O[o].b[e].xyz);
  for(var i=0u;i<NP;i++){ let p=first+i; for(var x=0u;x<${bt}u;x++){ let b=K[p].capB[x]; let zl=u32(b.w); caps(mixKey(THING+n,(6u<<24u)|(e<<20u)|(i<<8u)|x),32u*i+zl%32u,THING+n,K[p].capA[x],b.xyz,vec4f(ca,r),cb,select(.5,.8,zl/32u<9u),1e4,25.); } }
  for(var c=0u;c<NS;c++){ if(shapes[c].on!=0.){ lies(mixKey(THING+n,(7u<<24u)|(e<<12u)|c)&~3u,THING+n,c,vec4f(ca,r),cb,.5,3e4,30.,9u); } }
  for(var u=n+1u;u<NT;u++){ let q=rm*NT+u; for(var w=0u;w<O[q].count;w++){ caps(mixKey(THING+n,(8u<<24u)|(e<<16u)|(w<<12u)|u),THING+n,THING+u,vec4f(ca,r),cb,vec4f(thingAt(q,O[q].a[w].xyz),O[q].a[w].w),thingAt(q,O[q].b[w].xyz),.4,2e4,25.); } } } } }
fn slot(b:u32)->u32{ return select(b/32u,NP+b-THING,b>=THING); }
var<private> z:array<f32,40>;
fn addLink(p:u32,l:u32,w:Sf,sg:f32){ who(p); let fc=u32(tb(${he.link}u,3u*l+2u).w); for(var d=i32(fc%64u+fc/64u)-1;d>=0;d=parentOf(u32(d))){ z[d]+=sg*power(K[p].s[d],w); } }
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
 for(var round=0;round<${sl};round++){ for(var i=0u;i<count;i++){ let c=C[rm].list[now0+i]; let at=60u*(rm*MOST+i); let e=c.d+DT*c.k; let opened=c.gap>0.; let soft=select(1./(DT*e),0.,opened&&c.b>=THING); let bias=select(c.gap*c.k/e,c.gap/DT,opened);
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
`;async function hl(i,{people:e,things:t=[],shapes:n=[{kind:"ground"}],rooms:s=1}){let r=e.length,o=t.length,c=48*r+12*o,l=GPUBufferUsage,a=[...new Set(e.map(P=>P.model))],u=r*s,h=Cd({people:r,things:o,shapes:n.length,most:c}),f=i.createShaderModule({label:"Muscle body",code:h}),d=(await f.getCompilationInfo()).messages.find(P=>P.type==="error");if(d)throw Error(`Muscle body: line ${d.lineNum}, ${d.message}
${h.split(`
`)[d.lineNum-1]?.slice(Math.max(0,d.linePos-80),d.linePos+80)}`);let p=(P,N,z=0)=>i.createBuffer({label:"Muscle body \xB7 "+P,size:4*N,usage:l.STORAGE|l.COPY_DST|l.COPY_SRC|z}),x=p("tables",4*he.size*a.length),_=p("people",it.floats*u),M=p("bodies",nn.floats*u),T=p("contacts",(4+2*c*io.floats)*s),I=p("rows",240*c*s),S=p("speeds",40*(r+o)*s),g=p("shapes",tn*n.length),y=p("things",sn.floats*Math.max(o,1)*s);a.forEach((P,N)=>i.queue.writeBuffer(x,16*he.size*N,Td(P)));let A=P=>{let N=new Float32Array(it.floats),z=new Uint32Array(N.buffer),G=it.at,q=(H,J)=>N.set(J,G[H]),B=P.stepper,X=P.tumble;if(q("x",P.x),q("know",[P.know]),q("quat",P.quat),q("wish",P.wish),q("nod",[P.nod]),q("ext",P.ext),q("strength",[P.strength]),q("hang",P.hang),z[G.model]=a.indexOf(P.model),z[G.firm]=+P.firm,z[G.ease]=1,z[G.steps]=P.steps,q("reflex",P.reflex??Zr),q("q",P.q),q("qd",P.qd),q("act",P.act),q("tall",[Hn-.012]),q("time",[.3]),B){z[G.stepper]=1;for(let[H,J]of[["phase",B.phase],["leg",B.leg],["tidy",+B.tidy],["up",+B.up],["easy",+B.free],["led",+B.led],["taken",B.steps]])z[G[H]]=J;for(let H of["t","time","tall","calm","yaw","yaw0"])N[G[H]]=B[H];q("start",B.from),q("goal",B.to),q("ask",B.ask)}return X&&(z[G.down]=1,q("downDir",X.dir),N[G.downT]=X.t,N[G.downLow]=X.down,N[G.rest]=X.rest),N},b=P=>{let N=new Float32Array(sn.floats),z=sn.at,G=(q,B)=>N.set(B,z[q]);return G("x",P.x??P.at),N[z.m]=P.m??P.mass,G("q",P.q??P.turn??[1,0,0,0]),G("v",P.v??P.speed??[0,0,0]),G("w",P.w??P.spin??[0,0,0]),G("i",P.i??P.inertia),new Uint32Array(N.buffer)[z.count]=P.caps.length,P.caps.forEach((q,B)=>{N.set([...q[0],q[2]],z.a+4*B),N.set([...q[1],0],z.b+4*B)}),N},v=i.createBindGroupLayout({entries:["read-only-storage",...Array(5).fill("storage"),"read-only-storage","storage"].map((P,N)=>({binding:N,visibility:GPUShaderStage.COMPUTE,buffer:{type:P}}))}),E=i.createBindGroup({layout:v,entries:[x,_,M,T,I,S,g,y].map((P,N)=>({binding:N,resource:{buffer:P}}))}),m=i.createPipelineLayout({bindGroupLayouts:[v]}),[w,R,C,L,D]=await Promise.all(["ready","think","factor","solve","go"].map(P=>i.createComputePipelineAsync({layout:m,compute:{module:f,entryPoint:P}}))),U=(P,N)=>{let z=P.beginComputePass({label:"Muscle body"});z.setBindGroup(0,E);for(let[G,q]of N)z.setPipeline(G),z.dispatchWorkgroups(q);z.end()},V={people:_,bodies:M,layout:{person:it.at,body:nn.at,personFloats:it.floats,bodyFloats:nn.floats},total:u,set(P,N){i.queue.writeBuffer(_,4*it.floats*P,A(N));let z=i.createCommandEncoder();U(z,[[w,u]]),i.queue.submit([z.finish()])},write(P,N,z,G=!1){i.queue.writeBuffer(_,4*(it.floats*P+it.at[N]),G?new Uint32Array(z):new Float32Array(z))},push(P,N,z=24){V.write(P,"ext",N.map(G=>G/z)),V.write(P,"shove",[z],!0)},shapes(P){let N=new Float32Array(tn*n.length);P.forEach((z,G)=>to(z,N,tn*G)),i.queue.writeBuffer(g,0,N)},encode(P,N=1){let z=[];for(let G=0;G<N;G++)z.push([R,u],[C,u],[L,s],[D,u]);U(P,z)},async read(P=0){let N=[[_,it.floats,P],[M,8+12*we+4*we,P,nn.floats],[T,4+2*c*io.floats,Math.floor(P/r)],[y,sn.floats*Math.max(o,1),Math.floor(P/r)]],z=i.createBuffer({size:4*N.reduce((j,k)=>j+k[1],0),usage:l.MAP_READ|l.COPY_DST}),G=i.createCommandEncoder(),q=0;for(let[j,k,W,K=k]of N)G.copyBufferToBuffer(j,4*K*W,z,4*q,4*k),q+=k;i.queue.submit([G.finish()]),await z.mapAsync(GPUMapMode.READ);let B=new Float32Array(z.getMappedRange().slice(0)),X=new Uint32Array(B.buffer);z.destroy();let H=it.at,J=it.floats,Q=J+N[1][1],Re=Q+N[2][1],ee=(j,k)=>B.slice(H[j],H[j]+k),se=j=>[0,1,2].flatMap(k=>[0,1,2].map(W=>B[j+4*W+k])),ne=new Float32Array(12*we);for(let j=0;j<we;j++)ne.set(B.subarray(J+nn.at.p+4*j,J+nn.at.p+4*j+3),12*j),ne.set(se(J+nn.at.r+12*j),12*j+3);return{x:ee("x",3),q:ee("q",Je),qd:ee("qd",Be),act:ee("act",Pe),force:ee("force",Pe),phase:X[H.phase],stepper:X[H.stepper],down:X[H.down],com:B.slice(J,J+3),links:ne,contacts:X[Q],lost:X[Q+3],things:t.map((j,k)=>({x:B.slice(Re+k*sn.floats,Re+k*sn.floats+3)}))}},destroy(){for(let P of[x,_,M,T,I,S,g,y])P.destroy()}};V.shapes(n);for(let P=0;P<s;P++)e.forEach((N,z)=>i.queue.writeBuffer(_,4*it.floats*(P*r+z),A(N))),t.forEach((N,z)=>i.queue.writeBuffer(y,4*sn.floats*(P*o+z),b(N)));let F=i.createCommandEncoder();return U(F,[[w,u]]),i.queue.submit([F.finish()]),V}var Pd=({body:i,person:e,bodyFloats:t,personFloats:n})=>hs+Ss(5)+`
const N=${nt.length}u;
const H=${Si}u;
@group(0) @binding(0) var<storage,read_write> agents:array<Actor>;
@group(0) @binding(1) var<storage,read_write> pose:array<mat4x4f>;
@group(0) @binding(2) var<storage,read> bodies:array<vec4f>;
@group(0) @binding(3) var<storage,read_write> people:array<f32>;
@group(0) @binding(4) var<storage,read> origins:array<vec4f>;
@group(0) @binding(6) var<uniform> frame:vec4f;
const hall=mat3x3f(vec3f(0,0,1),vec3f(0,1,0),vec3f(-1,0,0));
fn link(i:u32,j:u32)->vec3f{return hall*bodies[i*${t/4}u+${i.p/4}u+j].xyz;}
fn vector(d:vec2f)->vec2f{return d/max(.00001,length(d));}
fn yaw(a:f32)->mat3x3f{let c=cos(a);let s=sin(a);return mat3x3f(vec3f(c,0,-s),vec3f(0,1,0),vec3f(s,0,c));}
fn pitch(a:f32)->mat3x3f{let c=cos(a);let s=sin(a);return mat3x3f(vec3f(1,0,0),vec3f(0,c,s),vec3f(0,-s,c));}
fn roll(a:f32)->mat3x3f{let c=cos(a);let s=sin(a);return mat3x3f(vec3f(c,s,0),vec3f(-s,c,0),vec3f(0,0,1));}
fn put(i:u32,j:u32,r:mat3x3f,p:vec3f){
  pose[i*LINKS+j]=mat4x4f(vec4f(r[0],0),vec4f(r[1],0),vec4f(r[2],0),vec4f(p,1));
}
// One workgroup snapshots the small company before anyone reacts.
var<workgroup> old:array<Actor,N>;
@compute @workgroup_size(16) fn sense(@builtin(local_invocation_index) i:u32) {
  if(i<N){old[i]=agents[i];}
  workgroupBarrier();
  if(i>=N){return;}
  var a=old[i];let dt=frame.x;let call=frame.y;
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
  let look=clamp(atan2(dot(side,near),max(.2,dot(f,near))),-.76,.76);
  a.sense.x=mix(a.sense.x,look,1.-exp(-dt*4.));
  a.sense.y=max(call,max(fear,a.sense.y-1.1*dt));
  a.sense.w=t;
  if(i<H){
    // Only muscle recruitment, equilibrium and arm reflex inputs are writable here.
    let p=i*${n}u;let u=p+${e.drive+os.neck*2}u;
    let attentive=1.-smoothstep(.7,2.6,best);let impulse=clamp(a.sense.x*.225,-.155,.155);
    let alert=a.sense.y;
    people[u]=.045*attentive+.02*alert;
    people[u+2u]=max(0.,impulse);people[u+3u]=max(0.,-impulse);
    people[p+${e.wish}u]=.016*sin(t*1.7+seed)+.008*a.sense.x;
    people[p+${e.wish+1}u]=.13*attentive+.09*alert;
    people[p+${e.hang}u]=.04+.23*attentive+.55*alert;
    people[p+${e.hang+1}u]=.12+.35*alert;
    people[p+${e.hang+3}u]=.25+.27*attentive+.23*(1.+sin(seed+t*1.1));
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
    let energy=mix(.06,1.,smoothstep(-.70,.4,interest));
    let roam=f*.84+side*(sin(k*2.+seed)*.8)+vector(-x)*smoothstep(1.65,3.6,length(x))*2.;
    let gather=vector(vec2f(.0,1.72)-x);
    let rush=select(0.,call,dog);
    let wanted=mix(roam,gather,call)+away*(1.6+fear);
    let turn=clamp(atan2(dot(side,wanted),dot(f,wanted)+.00001),-1.,1.);
    let angle=a.loc.w+turn*dt*select(3.4,5.,gull);
    let speed=a.body.z*max(energy,max(fear,rush))*mix(1.,.24,abs(turn))*(1.+.7*rush);
    v=mix(v,forward(angle)*speed+away*.28,1.-exp(-dt*6.));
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
    let stride=select(select(.8,1.,dog),.36,gull);
    a.motion=vec4f(v,a.motion.z+length(x-a.loc.xz)*6.283/stride,min(1.,length(v)*2.1));
    a.loc=vec4f(x.x,0.,x.y,angle);
  }
  agents[i]=a;
}
@compute @workgroup_size(32) fn dress(@builtin(global_invocation_id) id:vec3u){
  let i=id.x/LINKS;let j=id.x%LINKS;if(i>=N){return;}
  if(i<H){
    let o=i*${t/4}u+${i.r/4}u+j*3u;
    let rotation=hall*mat3x3f(bodies[o].xyz,bodies[o+1u].xyz,bodies[o+2u].xyz);
    put(i,j,rotation,link(i,j)-rotation*origins[j].xyz);
    if(j==0u){agents[i].loc=vec4f(link(i,j),0.);}
    return;
  }
  let a=agents[i];let gull=a.body.x==4.;let dog=a.body.x==2.;
  let root=yaw(a.loc.w);let phase=a.motion.z;let effort=a.motion.w;
  let t=a.sense.w;let alert=a.sense.y;let h=a.sense.x;
  var r=yaw(0.);var lift=0.;
  let pivot=origins[(u32(a.body.x)-1u)*LINKS+j].xyz;
  if(j==1u){
    r=yaw(.8*h)*pitch((.5+.5*sin(2.4*t+a.body.w))*.21*(1.-alert)+.11*effort*cos(phase*2.)-.16*alert);
  }else if(j==2u){
    r=yaw(sin(t*select(3.,8.+5.*alert,dog)+a.body.w)*select(.19,.49,dog))*pitch(.05*sin(phase));
  }else if(j>=3u && j<=6u){
    let f=select(1.,-1.,j==4u||j==5u);
    let angle=.36*effort*sin(phase)*f;r=pitch(angle);
    lift=max(0.,cos(phase)*f)*effort*select(.068,.042,gull)-pivot.y*(1.-cos(angle));
  }else if(j==7u||j==8u){r=roll(alert*select(-1.,1.,j==7u)*.53);}
  put(i,j,root*r,a.loc.xyz+root*(pivot-r*pivot)+vec3f(0,lift,0));
}
`,Id=[[[0,.53,.3],[0,.487,-.39],[.077,.424,.242],[.073,.441,-.336]],[[0,.445,.253],[0,.365,-.215],[.066,.337,.182],[.068,.34,-.186]],[[0,.255,.1],[0,.201,-.135],[0,0,0],[.03,.138,-.049],[.042,.214,.047]]];function fl(){return new Float32Array(nt.flatMap(([i,e,t,n,s],r)=>[e,0,t,n,0,0,r*.77,0,i,s,[0,0,.8,.61,.32][i],r*2.42,0,0,0,0]))}async function dl(i,e,t){if(nt.length>16||nt.some(([I],S)=>I===1!=S<Si))throw Error("Expected a single group with human slots first");let n=nt.slice(0,Si).map(([,I,S],g)=>{let y=[[.04,.1,.1,.42],[.27,.15,.16,.84],[.1,.09,-.12,.32]][g],A=ol(e,{strength:[1,.94,1.06][g],hang:y});return A.x[0]+=S,A.x[2]-=I,ws(A),A}),s=t.map(({at:[I,S,g],half:[y,A,b]})=>({kind:"box",at:[g,S,-I],half:[b,A,y]})),r=await hl(i,{people:n,shapes:s}),o=cl(i,t.length);o.set(t);let c=(I,S,g=GPUBufferUsage.STORAGE)=>i.createBuffer({label:I,size:S,usage:g|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC}),l=c("Cast",nt.length*va*4),a=c("Pose",nt.length*we*64),u=c("Joint origins",4*we*16),h=c("Interval",16,GPUBufferUsage.UNIFORM),f=new Float32Array(4*we*4);e.links.forEach((I,S)=>f.set(I.rest,S*4)),Id.forEach(([I,S,...g],y)=>{let A=(1+y)*we*4;f.set(I,A+4),f.set(S,A+8),g.forEach(([b,v,E],m)=>{f.set([b,v,E],A+12+8*m),f.set([-b,v,E],A+16+8*m)})}),i.queue.writeBuffer(u,0,f),i.queue.writeBuffer(l,0,fl());let d=i.createShaderModule({label:"Estuary \xB7 behaviour and skin binding",code:Pd(r.layout)}),p=GPUShaderStage.COMPUTE,x=i.createBindGroupLayout({entries:["storage","storage","read-only-storage","storage","read-only-storage","read-only-storage","uniform"].map((I,S)=>({binding:S,visibility:p,buffer:{type:I}}))}),_=i.createBindGroup({layout:x,entries:[l,a,r.bodies,r.people,u,o.buffer,h].map((I,S)=>({binding:S,resource:{buffer:I}}))}),M=await Promise.all(["sense","dress"].map(I=>i.createComputePipelineAsync({layout:i.createPipelineLayout({bindGroupLayouts:[x]}),compute:{module:d,entryPoint:I}})));function T(I,S,g){let y=I.beginComputePass();y.setPipeline(M[S]),y.setBindGroup(0,_),y.dispatchWorkgroups(g),y.end()}return{cast:l,pose:a,g:r,step(I,S,g){S&&(i.queue.writeBuffer(h,0,new Float32Array([S/240,g,0,0])),T(I,0,1),r.encode(I,S)),T(I,1,Math.ceil(nt.length*we/32))},gust(){for(let I=0;I<Si;I++)r.push(I,[-6,14+I*5])},reset(){n.forEach((I,S)=>r.set(S,I)),i.queue.writeBuffer(l,0,fl())}}}var pl=hs+`
struct Frame{vp:mat4x4f,light:mat4x4f,eye:vec4f,sun:vec4f,screen:vec4f}
@group(0) @binding(0) var<uniform> f:Frame;
@group(0) @binding(1) var<storage,read> pose:array<mat4x4f>;
@group(0) @binding(2) var<storage,read> agents:array<Actor>;
@group(0) @binding(3) var atlas:texture_2d<f32>;
@group(0) @binding(4) var samp:sampler;
@group(0) @binding(5) var map:texture_depth_2d;
@group(0) @binding(6) var compare:sampler_comparison;
@group(0) @binding(7) var mirror:texture_2d<f32>;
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
@vertex fn shadow(v:Vertex)->@builtin(position) vec4f{return f.light*(model(v)*vec4f(v.p,1));}
fn placed(v:Vertex,signY:f32)->Frag{
  let m=model(v);let p=(m*vec4f(v.p,1)).xyz;
  return Frag(f.vp*vec4f(p.x,p.y*signY,p.z,1),p,(m*vec4f(v.n,0)).xyz,v.c,v.uv,u32(v.mat),v.instance);
}
@vertex fn surface(v:Vertex)->Frag{return placed(v,1.);}
@vertex fn reflected(v:Vertex)->Frag{return placed(v,-1.);}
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
  return c*(.89+.13*noise(p*4.)+.075*noise(p*64.));
}
fn base(v:Frag,front:bool,flip:f32)->vec3f{
  let p=v.p;let k=v.mat;
  var n=normalize(v.n);
  let eye=f.eye.xyz*vec3f(1.,flip,1.);let view=normalize(eye-p);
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
  if(k==2u){c=pave(p.xz,aa);polish=.18;}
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
  if(k==2u){
    ao=.93-.38*smoothstep(3.5,4.87,abs(p.x))-.28*smoothstep(3.12,4.17,-p.z);
    for(var i=0u;i<arrayLength(&agents);i++){
      let s=agents[i];let d=p.xz-s.loc.xz;let r=s.body.y;
      let u=dot(d,forward(s.loc.w));
      let dist=max(.0,dot(d,d)-.60*u*u);
      let animal=s.body.x>1.;
      ao*=1.-select(.55,.72,animal)*exp(-dist/(r*r*select(1.23,.70,animal)));
      if(!animal){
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
@fragment fn reflection(v:Frag,@builtin(front_facing) front:bool)->@location(0) vec4f{
  if(v.mat==2u){discard;}
  return vec4f(base(v,front,-1.),1);
}
@fragment fn paint(v:Frag,@builtin(front_facing) front:bool)->@location(0) vec4f{
  var rgb=base(v,front,1.);
  let uv=v.clip.xy/f.screen.xy;
  if(v.mat==2u && v.n.y>.7){
    let p=v.p.xz;
    let q=uv+(vec2f(noise(p*30.),noise(p*21.))-.5)*vec2f(.003,.008);
    var blur=vec3f(0.);
    for(var i=-2;i<=2;i++){
      blur+=textureSampleLevel(mirror,samp,q+vec2f(.001,.004)*f32(i),0.).rgb*.2;
    }
    let grazing=1.-abs(normalize(f.eye.xyz-v.p).y);
    rgb=mix(rgb,blur,.115+.29*pow(grazing,3.));
  }
  let falloff=1.-.68*dot(uv-.5,uv-.5);
  return vec4f(display(rgb*falloff)+vec3f((hash(v.clip.xy)-.5)*.016),1);
}
`;async function ml(i,e,t,n,s){let r=i.createShaderModule({label:"Estuary \xB7 window light",code:pl});for(let m of(await r.getCompilationInfo()).messages)if(m.type==="error")throw Error("Lighting WGSL "+m.lineNum+" \xB7 "+m.message);let o=new _e,c=new pi(-7,7,7,-7,.1,33);c.coordinateSystem=an,c.position.set(-6,9,-5),c.lookAt(0,0,0),c.updateMatrixWorld(),c.updateProjectionMatrix();let l=innerWidth<650?1024:1536,a=new Float32Array(44);new _e().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse).toArray(a,16),c.position.clone().normalize().toArray(a,36);let u=GPUBufferUsage,h=GPUTextureUsage,f=i.createBuffer({size:a.byteLength,usage:u.UNIFORM|u.COPY_DST}),d=i.createTexture({size:[s.width,s.height],format:"rgba8unorm-srgb",usage:h.TEXTURE_BINDING|h.COPY_DST|h.RENDER_ATTACHMENT});i.queue.copyExternalImageToTexture({source:s},{texture:d},[s.width,s.height]),s.close();let p=(m,w,R,C=1)=>i.createTexture({size:[m,w],format:R,sampleCount:C,usage:h.RENDER_ATTACHMENT|h.TEXTURE_BINDING}),x=p(l,l,"depth24plus"),_=i.createSampler({minFilter:"linear",magFilter:"linear"}),M=i.createSampler({minFilter:"linear",magFilter:"linear",compare:"less-equal"}),T=await Promise.all([["shadow"],["reflected","reflection","rgba8unorm"],["surface","paint",e]].map(([m,w,R])=>i.createRenderPipelineAsync({layout:"auto",vertex:{module:r,entryPoint:m,buffers:[Fr]},fragment:w?{module:r,entryPoint:w,targets:[{format:R}]}:void 0,multisample:{count:w==="paint"?4:1},depthStencil:{format:"depth24plus",depthCompare:"less",depthWriteEnabled:!0,depthBias:w?0:2,depthBiasSlopeScale:w?0:1.5}})));function I(m,w){let R=[{buffer:f},{buffer:t.pose},{buffer:t.cast},d.createView(),_,x.createView(),M,w?.createView()].slice(0,[2,7,8][m]).map((C,L)=>({binding:L,resource:C}));return i.createBindGroup({layout:T[m].getBindGroupLayout(0),entries:R})}let S=n.map(({vertices:m,indices:w},R)=>{let C=(U,V)=>{let F=i.createBuffer({size:U.byteLength,usage:V|u.COPY_DST});return i.queue.writeBuffer(F,0,U),F},L=R?1+nt.findIndex(U=>U[0]===R):0,D=R?nt.filter(U=>U[0]===R).length:1;return{first:L,count:D,n:w.length,v:C(m,u.VERTEX),idx:C(w,u.INDEX)}}),g="",y,A,b,v,E=[I(0),I(1)];return(m,w,R,C,L)=>{if(g!==C+"x"+L){g=C+"x"+L;for(let D of[y,A,b,v])D?.destroy();y=p(C,L,"depth24plus",4),A=p(C,L,e,4),b=p(Math.ceil(C/3),Math.ceil(L/3),"rgba8unorm"),v=p(b.width,b.height,"depth24plus"),E[2]=I(2,b)}o.multiplyMatrices(R.projectionMatrix,R.matrixWorldInverse).toArray(a),R.position.toArray(a,32),a.set([C,L,l,.55/L],40),i.queue.writeBuffer(f,0,a);for(let D=0;D<3;D++){let U=m.beginRenderPass({label:["Sun","Floor","Hall"][D],colorAttachments:D===0?[]:[{view:(D===1?b:A).createView(),resolveTarget:D===2?w:void 0,clearValue:D===1?[.65,.75,.8,1]:[.96,.897,.743,1],loadOp:"clear",storeOp:D===2?"discard":"store"}],depthStencilAttachment:{view:[x,v,y][D].createView(),depthClearValue:1,depthLoadOp:"clear",depthStoreOp:D===0?"store":"discard"}});U.setPipeline(T[D]),U.setBindGroup(0,E[D]);for(let{first:V,count:F,n:P,v:N,idx:z}of S)U.setVertexBuffer(0,N),U.setIndexBuffer(z,"uint32"),U.drawIndexed(P,F,0,0,V);U.end()}}}async function gl(){let i=await fetch("wildlife.bin");if(!i.ok)throw Error("Missing wildlife surfaces");let e=await new Response(i.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(),t=0;return[0,1,2].map(()=>{let[n,s]=new Uint32Array(e,t,2);t+=8;let r=new Uint8Array(e,t,n);t+=n;let o=new Uint32Array(e,t,s);return t+=4*s,{vertices:r,indices:o}})}var Ye=i=>document.getElementById(i),kt=Ye("stage"),Ls=Ye("message"),Ps=new URLSearchParams(location.search),so=!1;function Is(i){so=!0,Ls.hidden=!1,Ls.textContent=i.message||String(i),Ye("tools").hidden=!0,console.error(i)}async function Ld(){let i=await navigator.gpu?.requestAdapter();if(!i)throw Error("Estuary Hall needs WebGPU. Open this link in an up-to-date browser with hardware acceleration enabled.");let e=await i.requestDevice();e.lost.then(R=>Is(Error("The graphics device closed. Reload to restart. "+R.message))),e.onuncapturederror=R=>Is(R.error);let t=kt.getContext("webgpu"),n=navigator.gpu.getPreferredCanvasFormat();t.configure({device:e,format:n,alphaMode:"opaque"});let s=Bo(),r=Za(),[o,c,l]=await Promise.all([dl(e,s,r.solids),xa(s.links.map(R=>R.rest)),gl()]),a=await ml(e,n,o,[kr(Qa(r)),kr(c),...l],c.picture),u=new fi(40,1,.055,85);u.coordinateSystem=an;let h=new O(0,1.03,.25),f=new O(-.1,1.41,.1),d=Ps.get("view")==="floor",p=Uo({Vector3:O,Raycaster:mi,Vector2:Ue,Matrix4:_e},kt,u,{yaw:d?-1.97:-1.46,pitch:d?.023:.131,far:d?4.6:5.78,near:.56,most:9.6,up:0,body:()=>h,head:()=>f,face:2.12,fit:R=>Math.min(2.03,Math.max(1,1.42/R)),home:Ps.get("view")==="ana"?"face":"all"}),x={hall:[-1.46,.131,5.78,1.03,.25],floor:[-1.97,.023,4.6,.72,.42],ana:[-1.36,.04,2.1,1.41,.1]};d&&h.set(0,.72,.42);let _=Ps.has("paused"),M=0,T=0,I=0,S=0,g=0,y=!0,A=!0,b=new _e;function v(R){let[C,L,D,U,V]=x[R];h.set(R==="ana"?-.1:0,U,V),p.setView({yaw:C,pitch:L,far:D});for(let F of Object.keys(x))Ye(F).setAttribute("aria-pressed",F===R);A=!0}for(let R of Object.keys(x))Ye(R).onclick=()=>v(R);let E=()=>{Ye("pause").textContent=_?"Play":"Pause",Ye("pause").setAttribute("aria-pressed",_)};Ye("pause").onclick=()=>{_=!_,E()},Ye("gust").onclick=()=>{o.gust(),_=!1,E()},Ye("call").onclick=()=>{S=1,_=!1,E()},Ye("reset").onclick=()=>{o.reset(),v("hall"),M=0,S=0,I=0,A=!0},Ye("about").onclick=()=>Ye("info").showModal();let m=Ps.get("view");v(Object.hasOwn(x,m)?m:"hall"),E();function w(R){if(so||(requestAnimationFrame(w),document.hidden||g>=2))return;let C=Math.min(.067,(R-T)*.001);T=R;let L=kt.clientWidth,D=kt.clientHeight;if(!L||!D)return;let U=Math.min(devicePixelRatio,1.75,Math.sqrt(176e4/(L*D))),V=Math.round(L*U),F=Math.round(D*U);(V!==kt.width||F!==kt.height)&&(kt.width=V,kt.height=F,u.aspect=V/F,u.fov=360/Math.PI*Math.atan(Math.tan(Math.PI/9)*Math.max(1,.78/u.aspect)),u.updateProjectionMatrix(),A=!0),p.draw(C,L,D);let P=u.position,N=P.clone().sub(p.pivot),z=Math.min(1,((N.x<0?-5.2:5.2)-p.pivot.x)/(N.x||1e-12),((N.z<0?-3.57:12.05)-p.pivot.z)/(N.z||1e-12),(4.84-p.pivot.y)/Math.max(N.y,1e-9));if(z>0&&z<1&&(P.copy(p.pivot).addScaledVector(N,z),u.updateMatrixWorld()),_&&!A&&b.equals(u.matrixWorld))return;A=!1,b.copy(u.matrixWorld),I+=_?0:C*240;let G=y?1:Math.min(8,Math.floor(I));y||(I-=Math.floor(I));let q=e.createCommandEncoder({label:"Estuary \xB7 one frame"});o.step(q,G,S),M+=G,S=Math.max(0,S-G/440),Ye("call").setAttribute("aria-pressed",S>0),a(q,t.getCurrentTexture().createView(),u,V,F),e.queue.submit([q.finish()]),g++,e.queue.onSubmittedWorkDone().then(()=>{g--,!so&&(Ls.hidden===!1&&(Ls.hidden=!0,Ye("tools").hidden=!1),kt.dataset.ticks=String(M))},Is),y=!1}requestAnimationFrame(w)}Ld().catch(Is);
/*! Bundled license information:

three/build/three.core.js:
three/build/three.module.js:
  (**
   * @license
   * Copyright 2010-2025 Three.js Authors
   * SPDX-License-Identifier: MIT
   *)
*/

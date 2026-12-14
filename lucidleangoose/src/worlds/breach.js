// SI units. The breach and the entire swim share one real-time clock.
// The time origin is near the apex so the first view captures the lift.
import * as T from 'three'

export const period = 66
export const gravity = 9.81
export const openingLag = 0.14
export const breachStart = -1.55
export const breachEnd = 1.56
const { sin, cos, exp, hypot } = Math
const { euclideanModulo: mod, smoothstep } = T.MathUtils
export function clock(t) {
  return mod(t - openingLag + 1.7, period) - 1.7
}
export function age(t, birth) {
  return mod(t - birth, period)
}

export function pose(whale, t) {
  // Keep the centre of mass on a gravity arc while the torso pitches
  // and rolls independently. Cross the loop seam well below the surface.
  const angle = Math.min(1.18, 0.64 - 0.77 * t)
  const roll = -0.16 - 1.33 * smoothstep(t, -0.85, 1.04)
  whale.position.set(-0.72 + 4.65 * t, 3.34 - 0.5 * gravity * t * t, -1.03 * t)
  whale.rotation.set(roll, 0.215, angle, 'ZXY')
  whale.animate(1.85 + t, t / 1.7)
  whale.updateMatrix()
}

// The leading wave originates beside the launch cavity. The return wave
// propagates out from the length of the flank just after it strikes the sea.
export function heightAt(x, z, t, active = true, runTime = t) {
  const tau = clock(runTime)
  const departure = age(tau, -0.89)
  const impact = age(tau, 0.605)
  const chop = 0.23 * sin(1.6 * x + z) * cos(1.26 * z) + 0.24 * cos(0.61 * x - 1.16 * z)
  function swell(d, a) {
    const delta = d + chop - 1.4 - a * 5.5
    return (
      smoothstep(a, 0, 0.19) *
      (1 - smoothstep(a, 1.9, 3.55)) *
      exp(-0.72 * a - 0.22 * delta * delta) *
      cos(2.35 * delta)
    )
  }
  const base =
    0.065 * sin(x * 1.04 + z * 0.75 - 2 * t) +
    0.035 * cos(z * 2.36 - x * 0.35 - 2.61 * t) +
    0.024 * sin(3.2 * x - 1.4 * z + 3.21 * t)
  const waves = active
    ? 0.36 * swell(hypot(x + 5, z - 0.5), departure) +
      0.69 * swell(hypot(Math.max(0, Math.abs(x - 2.9) - 3.5), z + 0.72), impact)
    : 0
  return (base + waves) * (1 - smoothstep(hypot(x, z), 17, 29))
}

export function surface(whale, spray, run) {
  const uniforms = {
    breachTime: { value: 0 },
    endAge: { value: 0 },
    startAge: { value: 0 },
    activity: { value: 1 },
    animal: { value: new T.Vector3() },
  }
  return {
    uniforms,
    skipReflection: spray,
    // Sink the far grid spacing into the horizon while keeping 34 cm
    // samples around the origin where waves meet the hull and whale.
    segments: 124,
    extent: 17,
    update(t) {
      const tau = clock(run?.time ?? t)
      uniforms.breachTime.value = tau
      uniforms.endAge.value = age(tau, 0.605)
      uniforms.startAge.value = age(tau, -0.89)
      uniforms.activity.value = whale.visible && spray.visible ? 1 : 0
      uniforms.animal.value.copy(whale.position)
      if (!whale.visible) uniforms.animal.value.y = -100
    },
    common: `
      uniform float breachTime, endAge, startAge, activity;
      uniform vec3 animal;
      vec2 waveDistance(vec2 p){
        float chop=.23*sin(1.6*p.x+p.y)*cos(1.26*p.y)+.24*cos(.61*p.x-1.16*p.y);
        return chop+vec2(length(p-vec2(-5.,.5)), length(vec2(max(0.,abs(p.x-2.9)-3.5),p.y+.72)));
      }
      vec2 waveFront(vec2 d) { return d-1.4-vec2(startAge,endAge)*5.5; }
    `,
    displace: `
      float elevation(vec2 p) {
        vec2 age=vec2(startAge,endAge);
        vec2 delta=waveFront(waveDistance(p));
        vec2 amplitude=smoothstep(0.,.19,age)*(1.-smoothstep(1.9,3.55,age));
        vec2 wave=amplitude*exp(-.72*age-.22*delta*delta)*cos(2.35*delta);
        return (.065*sin(dot(p,vec2(1.04,.75))-2.*time)
               +.035*cos(dot(p,vec2(-.35,2.36))-2.61*time)
               +.024*sin(dot(p,vec2(3.2,-1.4)) + 3.21*time)
               +activity*dot(wave,vec2(.36,.69))) * (1.-smoothstep(17.,29.,length(p)));
      }
    `,
    // Both persistent bubbles in the churn and fine streaks at the
    // advancing crest use world-space noise to keep the surface attached.
    color: `
      vec2 p=wp.xz;
      vec2 d=waveDistance(p);
      vec2 delta=waveFront(d);
      vec2 age=vec2(startAge,endAge);
      float turb=noise(1.27*p+vec2(.13*time,-time*.18));
      vec2 current=p+1.07*n+vec2(turb*.54,.17*time);
      float fizz=noise(current*5.)*.33+noise(current*11.)*.2+.33*turb+.14*noise(current*26.);
      vec2 decay=smoothstep(0.,.12,age)*(1.-smoothstep(.5,3.6,age));
      vec2 surge=exp(-abs(delta+(turb-.5)*1.65)*1.35);
      vec2 pool=(1.-smoothstep(vec2(1.3),vec2(4.8),d-age*.73+turb*1.6));
      vec2 volume=(pool*.8+surge*(.33+turb*.92))*decay;
      float wake=activity*min(1.,dot(volume,vec2(1.,1.24)));
      vec2 local=vec2((p.x-animal.x)/5.,(p.y-animal.z)*.47);
      float shadow=exp(-dot(local,local))*smoothstep(-4.,-.5,animal.y);
      col*=1.-.69*shadow;
      vec3 upwelling=vec3(.032,.24,.31);
      col=mix(col,upwelling,(.19+turb*.24)*wake);
      float foam=smoothstep(.79,1.12,fizz+.54*wake)*min(1.,wake*5.);
      col=mix(col,mix(vec3(.32,.58,.69), vec3(.94,1.,1.),turb),foam);
    `,
  }
}

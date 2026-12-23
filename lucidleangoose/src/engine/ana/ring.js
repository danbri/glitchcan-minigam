// A thin ring on the floor round a dancer that lights up on the beat that she feels.
import { LEVELS } from './look.js'
/** out: the end of the shader, LEVELS or LEVELS_LAYERED of look.js. */
export const ringWGSL = (light, out = LEVELS) => light + out + `
@group(1) @binding(0) var<uniform> beat:vec4f; // middle x and z, radius, light
struct Ring { @builtin(position) pos:vec4f, @location(0) at:vec2f }
@vertex fn ring(@builtin(vertex_index) i:u32)->Ring{ let q=vec2f(f32(i&1u),f32(i>>1u))*2.-1.; let p=vec3f(beat.x+q.x*.7,.003,beat.y+q.y*.7); return Ring(project(p-F.eye.xyz),q*.7); }
@fragment fn ringLight(i:Ring)->Level{ let r=length(i.at); let w=fwidth(r); return level(film(vec3f(1.,.38,.045)),beat.w*smoothstep(-w,w,.015-abs(r-beat.z)),i.pos.xy); }
`
export async function beatRing(device, format, light, make, samples, { out = LEVELS, more = [] } = {}) {
  const buffer = make('Ana · beat', 16, GPUBufferUsage.UNIFORM), layout = device.createBindGroupLayout({ entries: [{ binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: {} }] })
  const group = device.createBindGroup({ layout, entries: [{ binding: 0, resource: { buffer } }] }), module = device.createShaderModule({ label: 'Ana · beat', code: ringWGSL(light.wgsl, out) })
  const over = { srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha' }, pipeline = await device.createRenderPipelineAsync({ label: 'Ana · beat', layout: device.createPipelineLayout({ bindGroupLayouts: [light.layout, layout] }), vertex: { module, entryPoint: 'ring' }, fragment: { module, entryPoint: 'ringLight', targets: [{ format, blend: { color: over, alpha: { srcFactor: 'zero', dstFactor: 'one' } } }, ...more] }, primitive: { topology: 'triangle-strip' }, multisample: { count: samples }, depthStencil: { format: 'depth32float', depthWriteEnabled: false, depthCompare: 'greater' } })
  return {
    update([x, z], { at, sure }) { const glow = Math.exp(-5 * at) * Math.min(1, sure); device.queue.writeBuffer(buffer, 0, new Float32Array([x, z, 0.515 * (1 + 0.06 * glow), 0.1 + 0.8 * glow])) },
    /** After the floor. */
    draw(pass) { pass.setPipeline(pipeline); pass.setBindGroup(0, light.bindGroup); pass.setBindGroup(1, group); pass.draw(4) },
  }
}

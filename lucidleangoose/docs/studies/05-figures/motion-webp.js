// Keep the selected take offline as one animation. Encode one opaque
// frame at a time with the browser, independent of playback speed or
// dropped frames. WebP RIFF layout https://www.rfc-editor.org/rfc/rfc9649
const le=(n,bytes)=>Uint8Array.from({length:bytes},(_,i)=>n>>>(i*8))
function chunk(name,...parts) {
  const data=new Blob(parts)
  return new Blob([name,le(data.size,4),data,new Uint8Array(data.size%2)])
}

async function still(canvas) {
  const file=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.9))
  if(file?.type!=='image/webp')throw Error('WebP encoding is unavailable in this browser.')
  // Only pass the still image bitstream through. Outer headers and any
  // metadata belong to the still file and are invalid inside ANMF.
  const view=new DataView(await file.arrayBuffer())
  for(let at=12;at+8<=file.size;){
    const id=view.getUint32(at),size=view.getUint32(at+4,true)
    const end=at+8+size+size%2
    if(end>file.size)break
    if(id===0x56503820 || id===0x5650384c) return file.slice(at,end) // VP8 or VP8L
    at=end
  }
  throw Error('The browser returned an unreadable WebP frame.')
}

export async function motionWebP({width,height,count,fps,drawing,progress,signal}) {
  const canvas=document.createElement('canvas')
  canvas.width=width
  canvas.height=height
  const context=canvas.getContext('2d',{alpha:false})
  const size=[le(width-1,3),le(height-1,3)]
  const chunks=[chunk('VP8X',le(2,4),...size),chunk('ANIM',new Uint8Array(6))]
  const ms=i=>Math.round(i*1000/fps)
  const img=new Image()
  for(let i=0;i<count;i++){
    signal.throwIfAborted()
    const src=URL.createObjectURL(new Blob([drawing(i)],{type:'image/svg+xml;charset=utf-8'}))
    try {
      img.src=src
      await img.decode()
      context.drawImage(img,0,0,width,height)
    } finally {
      URL.revokeObjectURL(src)
    }
    // Full-canvas replacement. Rounding timestamps, rather than frame
    // durations, keeps even fractional frame rates within one millisecond.
    const data=await still(canvas)
    signal.throwIfAborted()
    chunks.push(chunk('ANMF',new Uint8Array(6),...size,le(ms(i+1)-ms(i),3),le(2,1),data))
    progress(i+1)
  }
  return new Blob([chunk('RIFF','WEBP',...chunks)],{type:'image/webp'})
}

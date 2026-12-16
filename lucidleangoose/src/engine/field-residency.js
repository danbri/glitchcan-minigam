// Each batch owns its versions. A second eye can reuse the first eye's
// buffers on the same queue. A second canvas/device never consumes another
// renderer's dirty flags. Inputs arrive in ascending storage order.
export function residentRecords(count, stride, maxWrites = 4) {
  const records = new Array(count)
  const versions = new Float64Array(count)
  const data = new Float32Array(count * stride)
  const { mark, flush } = dirtySpans(data, stride, maxWrites)
  function needsPack(index, record, version, replaced = false) {
    if (!replaced && records[index] === record && versions[index] === version) return false
    const offset = index * stride
    // A layer switch can replace a sweep with a different primitive in
    // this slot. Also clear any unused padding in the new layout.
    if (records[index] && records[index] !== record) data.fill(0, offset, offset + stride)
    records[index] = record
    versions[index] = version
    mark(offset)
    return true
  }
  return { data, needsPack, flush }
}

// Both live poses and immutable rest frames can have holes. Bridge small
// gaps (up to 512 bytes) and keep the largest gaps when the queue cap is hit.
// Offsets are floats in ascending order within the batch's storage.
export function dirtySpans(data, stride, maxWrites = 4) {
  const starts = new Uint32Array(maxWrites)
  const ends = new Uint32Array(maxWrites)
  let last = -1
  function mark(i) {
    if (last < 0) {
      starts[++last] = i
    } else if (i - ends[last] > 128) {
      if (last === maxWrites - 1) {
        let smallest = i - ends[last]
        let merge = -1
        for (let j = 0; j < last; j++) {
          const gap = starts[j + 1] - ends[j]
          if (gap < smallest) {
            smallest = gap
            merge = j
          }
        }
        if (merge < 0) {
          ends[last] = i + stride
          return
        }
        starts.copyWithin(merge + 1, merge + 2)
        ends.copyWithin(merge, merge + 1)
        last--
      }
      starts[++last] = i
    }
    ends[last] = i + stride
  }
  function flush(queue, buffer) {
    if (last < 0) return false
    for (let i = 0; i <= last; i++) {
      // Destination offsets use bytes; typed-array source offsets and
      // lengths use elements.
      queue.writeBuffer(buffer, starts[i] * 4, data, starts[i], ends[i] - starts[i])
    }
    last = -1
    return true
  }
  return { mark, flush }
}

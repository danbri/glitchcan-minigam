// A small furnished room behind a voice: the echo of the walls, made by a convolver beside the voice. The voice itself keeps its samples.
//   const room = new Room(context)          in the press itself, with the context
//   ... destination: room.input             the voice goes to the loudspeaker and, when `on`, into the room
//   room.on = true / false                  also while the voice speaks: it goes in and out in about 0.1 s, without a click
// After the voice the room is silent in less than 0.3 s, so Stop needs nothing more.
// The response comes from src/polish.js. Why this size and this level: research/small-room-20261231/README.md
import { roomResponse } from './polish.js?v=20261231room1'

export const ROOM = { size: 0.1, dB: -21 } // dB: energy of the response; the echo of our voices is 15 dB under the voice, because its low sounds add up
// size 0.1: 2.8 x 2.3 x 2.4 m, 60 dB in 0.22 s
const made = {}
const responseOf = (rate) => (made[rate] ||= roomResponse(rate, ROOM.size)) // [left, right]

export class Room {
  // The response, before the press (about 10 ms of work).
  static prepare = () => void responseOf(48000)
  constructor(context) {
    const channels = responseOf(context.sampleRate)
    const buffer = context.createBuffer(2, channels[0].length, context.sampleRate)
    channels.forEach((c, k) => buffer.copyToChannel(c, k))
    this.input = context.createGain()
    this.door = context.createGain()
    this.door.gain.value = 0
    const echo = context.createConvolver()
    echo.normalize = false
    echo.buffer = buffer
    const level = context.createGain()
    level.gain.value = 10 ** (ROOM.dB / 20)
    this.input.connect(context.destination)
    this.input.connect(this.door).connect(echo).connect(level).connect(context.destination)
  }
  set on(open) {
    const { gain, context } = this.door
    if (context.state === 'running') gain.setTargetAtTime(open ? 1 : 0, context.currentTime, 0.02)
    else gain.value = open ? 1 : 0
  }
}

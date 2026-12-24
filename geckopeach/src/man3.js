// Man 3 with the interface of ../geckospeach.js, on top of the present player. When geckospeach.js is there, index.html imports that file and this one goes.
import { NetVoice } from './net-player.js?v=20261224b'

export class Geckospeach {
  static preload() {
    return Promise.all(Object.values(NetVoice.preload('man3')))
  }
  static async create({ context, destination, rate = 1.3, pitch = 0.8 }) {
    await Geckospeach.preload()
    return new Geckospeach(await NetVoice.create({ context, destination, voice: 'man3' }), { rate, pitch })
  }
  constructor(player, own) {
    this.player = player
    this.own = own
    this.fault = null
    player.node.onprocessorerror = () => {
      this.fault = new Error('the audio thread stopped')
      player.finish()
    }
  }
  score(text, opts) {
    return this.player.score(text, { ...this.own, ...opts })
  }
  async play(score) {
    await this.player.play(score)
    if (this.fault) throw this.fault
  }
  stop() {
    this.player.stop()
  }
  set onstate(f) {
    this.player.onstate = f
  }
  get ctx() {
    return this.player.ctx
  }
  get load() {
    return this.player.load
  }
}

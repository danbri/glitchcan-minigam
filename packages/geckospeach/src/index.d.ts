export type VoiceId = 'man3' | 'woman2'
export interface Reading {
  /** Speed, 1 = the voice's own. Default 1. */
  rate?: number
  /** Pitch, 1 = the voice's own. Default 1. */
  pitch?: number
  /** Another whole number gives another reading; the same text and seed give the same sound. Default 0. */
  seed?: number
}
export interface Phone {
  phone: string
  /** Seconds. */
  start: number
  end: number
}
export interface Speech {
  /** Mono. */
  samples: Float32Array
  sampleRate: number
  /** Seconds. */
  duration: number
  phones: Phone[]
}
export interface VoiceOptions extends Reading {
  voice?: VoiceId
  /** Your own context; 48000 Hz is the rate of the voice. */
  context?: AudioContext
  /** Default: the destination of the context. */
  destination?: AudioNode
  /** Address of your copy of dist/worklet.js, for a page whose content security policy does not permit blob: scripts. */
  workletUrl?: string | URL
}
export interface Voice {
  rate: number
  pitch: number
  seed: number
  readonly voice: VoiceId
  readonly context: AudioContext
  readonly output: AudioNode
  readonly speaking: boolean
  /** Blocks of 128 samples of silence, put in because the device was too slow. */
  readonly gaps: number
  /** Rejects after close(). */
  speak(text: string, opts?: Reading): Promise<void>
  stop(): void
  setVoice(id: VoiceId): Promise<void>
  close(): Promise<void>
}
export const SAMPLE_RATE: 48000
export const voices: ReadonlyArray<{ readonly id: VoiceId; readonly label: string }>
export function createVoice(opts?: VoiceOptions): Promise<Voice>
export function synthesize(text: string, opts?: Reading & { voice?: VoiceId }): Promise<Speech>
export function preload(voice?: VoiceId): Promise<void>

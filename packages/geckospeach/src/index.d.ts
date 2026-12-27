export type VoiceId = 'man3' | 'woman2'
export interface Reading {
  /** Speed: over 1 is faster, under 1 is slower; 1 = as the network learned it. Default: the start value of the voice (man3 1.3, woman2 1). */
  rate?: number
  /** Pitch: over 1 is higher; a factor for the frequency. Default: the start value of the voice (man3 0.8, woman2 1). */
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
  /** Used by the next speak(). undefined = the start value of the voice, also after setVoice(). */
  get rate(): number
  set rate(v: number | undefined)
  get pitch(): number
  set pitch(v: number | undefined)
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
export const voices: ReadonlyArray<{ readonly id: VoiceId; readonly label: string; readonly rate: number; readonly pitch: number }>
export function createVoice(opts?: VoiceOptions): Promise<Voice>
export function synthesize(text: string, opts?: Reading & { voice?: VoiceId }): Promise<Speech>
export function preload(voice?: VoiceId): Promise<void>

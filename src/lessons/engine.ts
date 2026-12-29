import lessons from './lessons.json'
import type { Instrument, Sample } from '../instruments/keys'
import type { Values, Effect } from '../gestures/effects'

export type Course = Instrument | 'effects'
export type Lesson = (typeof lessons)[number]
export const courseLessons = (course: Course) =>
  lessons.filter((item) => item.course === course)
export type Target = {
  drum?: number
  strum?: number
  note?: number
  volume?: number
  air?: number
  chord?: number
  effect?: Effect
  amount?: number
}

export function targetOf(lesson: Lesson, index: number): Target {
  const step = lesson.steps[index % lesson.steps.length]
  switch (lesson.kind) {
    case 'drum':
      return { drum: step as number }
    case 'strum': {
      const [chord, strum] = step as number[]
      return { chord, strum }
    }
    case 'chord': {
      const [note, chord] = step as number[]
      return { note, chord }
    }
    case 'fx': {
      const [effect, amount] = step as [Effect, number]
      return { effect, amount }
    }
    case 'volume':
      return { volume: step as number }
    case 'air':
      return { air: step as number }
    default:
      return { note: step as number }
  }
}
export function matches(goal: Target, sample: Sample, fx?: Values) {
  if (goal.drum !== undefined) return !!sample.drums?.includes(goal.drum)
  if (goal.strum)
    return sample.strum === goal.strum && sample.chord === goal.chord
  if (goal.effect)
    return !!fx && Math.abs(fx[goal.effect] - goal.amount!) <= 0.13
  if (goal.air !== undefined)
    return (
      sample.air !== undefined &&
      (goal.air ? sample.air > 0.23 : sample.air < 0.07)
    )
  if (goal.volume !== undefined)
    return (
      sample.volume !== undefined &&
      Math.abs(goal.volume - sample.volume) < 0.13
    )
  return (
    sample.notes.includes(goal.note!) &&
    (!goal.chord || goal.chord === sample.chord)
  )
}

export class Exercise {
  private since?: number
  private last = -Infinity
  index = 0
  total: number
  fraction = 0
  constructor(readonly lesson: Lesson) {
    this.total = lesson.steps.length * (lesson.steps.length < 7 ? 4 : 2)
  }
  get done() {
    return this.index >= this.total
  }
  get goal() {
    return targetOf(this.lesson, this.index)
  }
  observe(now: number, sample: Sample, fx?: Values) {
    if (this.done) return
    if (now - this.last > 330) this.since = undefined
    this.last = now
    if (!matches(this.goal, sample, fx)) {
      this.since = undefined
      this.fraction = 0
      return
    }
    this.since ??= now
    this.fraction = this.lesson.hold ? (now - this.since) / this.lesson.hold : 1
    if (this.fraction >= 1) {
      this.index++
      this.fraction = 0
      this.since = undefined
    }
  }
}

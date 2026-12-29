import {
  Exercise,
  courseLessons,
  type Course,
  type Target,
} from '../lessons/engine'
import { nameOf, chordNames, type Sample } from '../instruments/keys'
import type { Values } from '../gestures/effects'
import { percent } from '../visuals/overlay'
import { harmony } from '../instruments/guitar'
import { pads } from '../instruments/drums'
import type it from './it'
import { readLocal, writeLocal } from './storage'

const node = (id: string) => document.getElementById(id)!
const list = node('lesson') as HTMLSelectElement
const progress = node('progress') as HTMLProgressElement
const saved = readLocal('lessons')
const completed = new Set<string>(
  Array.isArray(saved) ? saved.filter((s) => typeof s === 'string') : [],
)
let course: Course = 'theremin',
  t: typeof it,
  lang: 'it' | 'en'
let exercise: Exercise | undefined
let restore: (() => void) | undefined
const open =
  'M25 70L12 46Q9 36 16 39L26 50L22 20Q24 12 30 17L35 36L35 10Q40 4 44 10L44 36L49 15Q54 10 57 17L54 38L61 25Q68 20 68 29L63 56L54 70Z'
const pinch =
  'M25 70L10 39Q9 26 23 29L34 34Q41 39 35 44L24 40L30 50L44 39L37 24L22 28Q14 25 18 19L38 13Q47 14 53 27L61 45L57 62L48 71Z'

export function activeTarget() {
  return exercise && !exercise.done ? exercise.goal : undefined
}
export function endLesson() {
  exercise = undefined
  restore?.()
  restore = undefined
  node('task').hidden = true
  list.disabled = false
  if (t) node('practice').textContent = t.begin
}

function text(goal: Target) {
  if (goal.drum !== undefined) return t[pads[goal.drum]] + ' ↓'
  if (goal.strum)
    return harmony(0, false)[goal.chord!].name + (goal.strum > 0 ? ' ↓' : ' ↑')
  if (goal.note !== undefined)
    return (
      nameOf(goal.note) +
      (goal.chord
        ? ' + ' + chordNames[goal.chord - 1] + ' (' + goal.chord + ')'
        : '')
    )
  if (goal.effect) return t[goal.effect] + ' ' + percent(goal.amount!)
  if (goal.air !== undefined) return goal.air ? t.movement : t.still
  return t.volume + ' ' + percent(goal.volume!)
}

export function lessonsFor(current: Course, strings: typeof it) {
  t = strings
  lang = document.documentElement.lang === 'it' ? 'it' : 'en'
  if (course !== current) {
    endLesson()
    course = current
    list.replaceChildren()
  }
  const selected = list.selectedIndex
  const lessons = courseLessons(course)
  list.replaceChildren(
    ...lessons.map(
      (l, i) =>
        new Option(
          (completed.has(l.en.title + course) ? '✓ ' : '') +
            (i + 1) +
            '. ' +
            l[lang].title,
          String(i),
        ),
    ),
  )
  list.selectedIndex = Math.max(0, selected)
  node('completed').textContent =
    t.completed +
    ' ' +
    lessons.filter((l) => completed.has(l.en.title + course)).length +
    '/3'
  node('practice').textContent = exercise ? t.endLesson : t.begin
  if (exercise) node('instruction').textContent = exercise.lesson[lang].guide
}

export function initLessons(
  prepare: (course: Course, easy: boolean) => () => void,
) {
  node('practice').onclick = () => {
    if (exercise) return endLesson()
    const lesson = courseLessons(course)[list.selectedIndex]
    exercise = new Exercise(lesson)
    restore = prepare(course, lesson.kind !== 'air')
    list.disabled = true
    node('practice').textContent = t.endLesson
    node('task').hidden = false
    node('gestureShape').setAttribute(
      'd',
      course === 'piano' || (course === 'accordion' && lesson.kind !== 'air')
        ? pinch
        : open,
    )
    node('instruction').textContent = lesson[lang].guide
    node('goal').textContent = ''
    progress.max = exercise.total
    progress.value = 0
  }
  node('learn').ontoggle = () => {
    if (!(node('learn') as HTMLDetailsElement).open) endLesson()
  }
}

export function checkLesson(now: number, sample: Sample, fx?: Values) {
  if (!exercise) return
  if (!exercise.done) {
    exercise.observe(now, sample, fx)
    progress.value = exercise.index + exercise.fraction
    if (exercise.done) {
      completed.add(exercise.lesson.en.title + course)
      writeLocal('lessons', [...completed])
      lessonsFor(course, t)
    }
  }
  const line = exercise.done
    ? t.complete
    : course === 'effects' && !fx
      ? t.playingRequired
      : t.goal +
        ' · ' +
        text(exercise.goal) +
        '  ' +
        (exercise.index + 1) +
        '/' +
        exercise.total
  if (node('goal').textContent !== line) node('goal').textContent = line
}

import type { FreeCourse, User } from './types';

export type CourseState = 'new' | 'started' | 'done';
export const stateOf = (u: User | null, id: string): CourseState => {
  const p = u?.progress?.[id];
  return p?.d ? 'done' : p ? 'started' : 'new';
};
export const stateLabel: Record<CourseState, string> = { new: 'Not started', started: 'In progress', done: 'Completed' };

/** The course to continue: the first one in progress, else the first not started. */
export function nextCourse(courses: FreeCourse[], u: User | null) {
  return courses.find((c) => stateOf(u, c.id) === 'started') ?? courses.find((c) => stateOf(u, c.id) === 'new') ?? null;
}
export const doneCount = (courses: FreeCourse[], u: User | null) => courses.filter((c) => stateOf(u, c.id) === 'done').length;

export const firstName = (name?: string) => (name || '').trim().split(/\s+/)[0] || 'there';
export const shortDate = (iso?: string) => {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
};

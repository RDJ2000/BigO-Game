import { classify, meetsOrBeats } from '../lib/classify'

export function scoreRun(points, par) {
  const time = classify(points, 'ops')
  const space = classify(points, 'space')
  const timeMeets = meetsOrBeats(time.best, par.time)
  const spaceMeets = meetsOrBeats(space.best, par.space)

  let stars
  if (timeMeets && spaceMeets) stars = 3
  else if (timeMeets && !spaceMeets) stars = 2
  else stars = 1

  return { time, space, timeMeets, spaceMeets, stars }
}

export function useScoring() {
  return { scoreRun }
}

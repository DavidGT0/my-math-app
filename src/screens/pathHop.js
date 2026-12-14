// The character hops along the path only right after the current stage was finished:
// then the stage it came from is the one just before the new current stage.
export function hopStart(hopFrom, focusIndex) {
  return Number.isInteger(hopFrom) && hopFrom === focusIndex - 1 ? hopFrom : null;
}

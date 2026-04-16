/** Half-open interval overlap: [aStart, aEnd) overlaps [bStart, bEnd). */
export function intervalsOverlap(aStart: Date, aEnd: Date, bStart: Date, bEnd: Date): boolean {
  return aStart < bEnd && bStart < aEnd;
}

export function assertValidInterval(startAt: Date, endAt: Date): boolean {
  return endAt > startAt;
}

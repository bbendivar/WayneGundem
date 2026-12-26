/** Tohumdan üretilen sıra: aynı tohum sayfa yenilenen veriyle bile aynı düzeni verir. */
function random(seed: number) {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function shuffle<T>(items: T[], next: () => number) {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

/** Gruplardan sırayla birer öğe alır; kalabalık grup listeyi doldurmaz. */
export function mix<T>(groups: T[][], count: number, seed: number): T[] {
  const next = random(seed)
  const queues = shuffle(groups, next).map((group) => shuffle(group, next))
  const picked: T[] = []
  while (picked.length < count && queues.some((queue) => queue.length > 0)) {
    for (const queue of queues) {
      const item = queue.shift()
      if (item !== undefined && picked.length < count) picked.push(item)
    }
  }
  return picked
}

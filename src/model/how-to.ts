/**
 * YouTube search for how to do an exercise. A search instead of fixed video links:
 * never breaks, needs no curation, and works for custom exercises by name.
 * "exercise" keeps names like "Good Morning" or "Dip" from finding breakfast videos.
 */
export function howToUrl(exerciseName: string): string {
  const q = `${exerciseName.trim()} exercise proper form`;
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(q).replace(/%20/g, '+')}`;
}

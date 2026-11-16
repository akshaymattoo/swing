export const completionMessages = [
  'You carried the weight. Now carry the confidence.',
  'The hard part called. You answered.',
  'You did not wait for motivation. You moved.',
  'This is what keeping a promise feels like.',
  'The finish line just met your stronger self.',
  'You found another gear and stayed there.',
  'No shortcut. No excuse. Just the work.',
  'You walked in willing. You leave undeniable.',
  'Your comfort zone just got smaller.',
  'That burn was the sound of progress.',
  'You chose the work. The work chose you back.',
  'One session. More proof you can trust yourself.',
  'You made tired negotiate with determined.',
  'The clock stopped. Your momentum did not.',
  'You showed up when easy would have won.',
  'Today has your fingerprints all over it.',
  'You turned resistance into evidence.',
  'Strong was a decision. You made it.',
  'You came for a workout. You earned a victory.',
  'Your future self just got a head start.',
  'The doubt got loud. You got louder.',
  'You bent the day in your direction.',
  'Every round said stop. You wrote the ending.',
  'You put courage on the clock and finished.',
  'You did the thing your excuses feared.',
  'This sweat is proof: you are still becoming.',
  'You made discipline look like motion.',
  'Nothing changed by wishing. This changed by doing.',
  'You earned the calm that comes after the storm.',
  'The weight is down. Your standard is up.'
] as const;

export function completionMessageIndex(sessionId: string) {
  let hash = 2166136261;
  for (const character of sessionId) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) % completionMessages.length;
}

export function completionMessageForSession(sessionId: string) {
  return completionMessages[completionMessageIndex(sessionId)];
}

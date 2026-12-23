export interface SetupInfo { id: string; name: string; tagline: string; idea: string; good: string; bg: string; fg: string; accent: string }

export const SETUPS: SetupInfo[] = [
  { id: 'broadcast', name: 'Broadcast', tagline: 'The TV graphic', idea: 'One scoreboard bar with legs and remaining, the checkout route underneath, this leg’s visits and a keypad with the common scores.', good: 'A screen on the wall, watching together', bg: '#0B1530', fg: '#FFFFFF', accent: '#F5C518' },
  { id: 'scoresheet', name: 'Scoresheet', tagline: 'The chalkboard, written out', idea: 'One row per visit with scored and left for both players. The open cell is where you type, like marking the board by the oche.', good: 'Club nights, checking every visit', bg: '#F7F5EF', fg: '#1F2328', accent: '#B42318' },
  { id: 'duel', name: 'Duel', tagline: 'One device, two halves', idea: 'Each player owns half the screen and a keypad. On a phone the far half is upside down, so the device can lie between you.', good: 'A tablet on the table between two players', bg: '#0E1116', fg: '#FFFFFF', accent: '#2F6FE8' },
  { id: 'quick', name: 'Quick', tagline: 'One thumb, one tap', idea: 'Your remaining score, big, and the usual visits as large tiles in the thumb zone. Anything else opens the number pad.', good: 'Scoring on a phone with the darts in the other hand', bg: '#F4F5F7', fg: '#111827', accent: '#0F766E' },
  { id: 'analyst', name: 'Analyst', tagline: 'The numbers while you play', idea: 'A compact scoreboard and pad, next to the leg as a chart, scoring bands, averages, checkout rate and the legs so far.', good: 'Practice and improving your game', bg: '#F3F4F6', fg: '#111827', accent: '#1D4ED8' },
]

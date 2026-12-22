// Help / FAQ content. Pure data.
// In answers, {trophy}, {crown} and {person} are replaced by the pixel icons.

export interface FaqItem {
  id: string;
  question: string;
  /** Paragraphs. */
  answer: string[];
}

export const FAQ: readonly FaqItem[] = [
  {
    id: 'pr-icons',
    question: 'What do the trophy and crown mean?',
    answer: [
      '{trophy} Best set: your best single set of an exercise up to that day. More weight wins; with the same weight, more reps win. Without added weight (bodyweight) the reps count. Cardio: longest distance. Stretches and holds: longest time.',
      '{crown} Best total: the most you did of an exercise in one workout: the sum of weight × reps of all sets. Bodyweight: total reps. Cardio: total distance. Stretches and holds: total time. So an extra set can earn the crown, too.',
      'You have to beat your earlier best - matching it is not enough. The first time you do an exercise always counts.',
    ],
  },
  {
    id: 'old-pr',
    question: 'Why does an old workout still show a trophy?',
    answer: [
      'Icons show what was a record on the day of that workout, compared with all workouts before it. Looking back, every icon is a step of your progress.',
      'Your current best values are in the menu under HISTORY: tap an exercise.',
    ],
  },
  {
    id: 'progress',
    question: 'How do I see my progress?',
    answer: [
      'Open the menu and tap HISTORY. It lists every exercise you have done. Tap one to see your records, a chart and all sessions.',
      'BEST SET shows your best set per workout, VOLUME the total. {trophy} and {crown} in the chart mark the workouts where you set a record.',
      'Tap or drag on the chart to read a point. Tap a session to open that workout.',
    ],
  },
  {
    id: 'copy-no-pr',
    question: 'Why do I get no trophy after copying a workout?',
    answer: [
      'A copy has exactly the same values as the original, and a record needs to beat your earlier best. Dial the weight or reps up and the icons appear right away.',
    ],
  },
  {
    id: 'dial',
    question: 'How do I change values quickly?',
    answer: [
      'Tap - or + for one step: 0.5 kg, 1 rep, 0.1 km or 15 seconds.',
      'Hold the button to repeat. It gets faster, and after a while it takes bigger steps.',
      'Tap the number itself to type a value.',
    ],
  },
  {
    id: 'add-set',
    question: 'What does + SET do?',
    answer: ['It adds a set with the same values as your last set, so you only need to adjust what changed.'],
  },
  {
    id: 'kg-button',
    question: 'What is the KG | BW switch above the weights?',
    answer: [
      'It switches between normal weight and bodyweight for all sets of this exercise.',
      'KG: the number is the weight you lift, e.g. 60 on a barbell.',
      'BW: the number is the weight you ADD to your body, e.g. +10 on a dip belt. 0 means bodyweight only, a negative value means assisted (e.g. -20 on an assisted pull-up machine).',
      'Bodyweight exercises like pull-ups start on BW automatically.',
    ],
  },
  {
    id: 'how-to',
    question: 'How do I learn the right form?',
    answer: [
      'Open an exercise in your workout and tap the ? below the X. It opens a YouTube search for that exercise, so you can pick a video. This needs internet.',
      'It works for your own exercises too - it searches by their name.',
    ],
  },
  {
    id: 'per-side',
    question: 'What does PER SIDE mean?',
    answer: ['The value is per side: the weight of one dumbbell, or the time for one side of a stretch.'],
  },
  {
    id: 'custom',
    question: 'How do I add my own exercise?',
    answer: [
      'In the exercise list, search for it and tap + CREATE at the end of the list. It is added to your workout right away.',
      'You can manage your exercises in the menu under MY EXERCISES. They are marked with {person}.',
    ],
  },
  {
    id: 'locked',
    question: 'Why can I not change the kind of my exercise?',
    answer: [
      'Once an exercise is used in a workout, its kind (strength, cardio, timed) and PER SIDE are locked. Changing them would make your logged values wrong.',
      'You can still rename it, or create a new exercise instead.',
    ],
  },
  {
    id: 'saved',
    question: 'Is my data saved?',
    answer: [
      'Yes. Every change is saved on this phone right away - there is no save button.',
      'It is also synced to your Google Drive (file gymlog-data.json): when the app starts, when you go back to the workout list, and when the phone is online again. The badge next to the menu shows the status.',
    ],
  },
  {
    id: 'sync-devices',
    question: 'Can I use GymLog on several devices?',
    answer: [
      'Yes. Log in with the same Google account. Workouts from all devices are merged - nothing is overwritten. If the same workout was changed on two devices, the newer change wins.',
      'Drive keeps older versions of the file for 30 days, as a safety net.',
    ],
  },
  {
    id: 'sync-badge',
    question: 'What does the badge next to the menu mean?',
    answer: [
      'SYNCED: everything is in your Drive. SYNCING: in progress. OFFLINE: it syncs when you are back online.',
      'LOGIN: your Google login expired - tap it to log in again. Your data is safe on the phone meanwhile.',
      'UPDATE: another device wrote data with a newer app version. Close and reopen the app to update.',
    ],
  },
  {
    id: 'install',
    question: 'How do I install GymLog?',
    answer: [
      'Android: open the app in Chrome, tap the menu and choose Install app.',
      'iPhone: open the app in Safari, tap Share and choose Add to Home Screen.',
    ],
  },
];

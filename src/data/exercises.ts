// Built-in exercises shipped with the app. Pure data.
// Rules: IDs never change and are never removed (workout history refers to them).
// Names may be corrected. tests/exercises.test.ts guards this.
import type { ExerciseDefinition } from '../model/exercise';

export const BUILT_IN_EXERCISES: readonly ExerciseDefinition[] = [
  // Chest
  { id: 'bench-press', name: 'Bench Press', kind: 'strength', primaryMuscle: 'chest', secondaryMuscles: ['triceps', 'shoulders'], equipment: 'barbell' },
  { id: 'incline-bench-press', name: 'Incline Bench Press', kind: 'strength', primaryMuscle: 'chest', secondaryMuscles: ['shoulders', 'triceps'], equipment: 'barbell' },
  { id: 'dumbbell-bench-press', name: 'Dumbbell Bench Press', kind: 'strength', primaryMuscle: 'chest', secondaryMuscles: ['triceps', 'shoulders'], equipment: 'dumbbell', perSide: true },
  { id: 'incline-dumbbell-press', name: 'Incline Dumbbell Press', kind: 'strength', primaryMuscle: 'chest', secondaryMuscles: ['shoulders', 'triceps'], equipment: 'dumbbell', perSide: true },
  { id: 'dumbbell-fly', name: 'Dumbbell Fly', kind: 'strength', primaryMuscle: 'chest', secondaryMuscles: ['shoulders'], equipment: 'dumbbell', perSide: true },
  { id: 'cable-crossover', name: 'Cable Crossover', kind: 'strength', primaryMuscle: 'chest', secondaryMuscles: ['shoulders'], equipment: 'cable' },
  { id: 'chest-press-machine', name: 'Chest Press Machine', kind: 'strength', primaryMuscle: 'chest', secondaryMuscles: ['triceps'], equipment: 'machine' },
  { id: 'push-up', name: 'Push-Up', kind: 'strength', primaryMuscle: 'chest', secondaryMuscles: ['triceps', 'shoulders'], equipment: 'bodyweight' },

  // Back
  { id: 'pull-up', name: 'Pull-Up', kind: 'strength', primaryMuscle: 'back', secondaryMuscles: ['biceps'], equipment: 'bodyweight' },
  { id: 'chin-up', name: 'Chin-Up', kind: 'strength', primaryMuscle: 'back', secondaryMuscles: ['biceps'], equipment: 'bodyweight' },
  { id: 'lat-pulldown', name: 'Lat Pulldown', kind: 'strength', primaryMuscle: 'back', secondaryMuscles: ['biceps'], equipment: 'cable' },
  { id: 'barbell-row', name: 'Barbell Row', kind: 'strength', primaryMuscle: 'back', secondaryMuscles: ['biceps', 'lower-back'], equipment: 'barbell' },
  { id: 'one-arm-dumbbell-row', name: 'One-Arm Dumbbell Row', kind: 'strength', primaryMuscle: 'back', secondaryMuscles: ['biceps'], equipment: 'dumbbell', perSide: true },
  { id: 'seated-cable-row', name: 'Seated Cable Row', kind: 'strength', primaryMuscle: 'back', secondaryMuscles: ['biceps'], equipment: 'cable' },
  { id: 't-bar-row', name: 'T-Bar Row', kind: 'strength', primaryMuscle: 'back', secondaryMuscles: ['biceps', 'lower-back'], equipment: 'barbell' },

  // Traps
  { id: 'barbell-shrug', name: 'Barbell Shrug', kind: 'strength', primaryMuscle: 'traps', secondaryMuscles: ['forearms'], equipment: 'barbell' },
  { id: 'dumbbell-shrug', name: 'Dumbbell Shrug', kind: 'strength', primaryMuscle: 'traps', secondaryMuscles: ['forearms'], equipment: 'dumbbell', perSide: true },
  { id: 'upright-row', name: 'Upright Row', kind: 'strength', primaryMuscle: 'traps', secondaryMuscles: ['shoulders'], equipment: 'barbell' },

  // Shoulders
  { id: 'overhead-press', name: 'Overhead Press', kind: 'strength', primaryMuscle: 'shoulders', secondaryMuscles: ['triceps'], equipment: 'barbell' },
  { id: 'dumbbell-shoulder-press', name: 'Dumbbell Shoulder Press', kind: 'strength', primaryMuscle: 'shoulders', secondaryMuscles: ['triceps'], equipment: 'dumbbell', perSide: true },
  { id: 'shoulder-press-machine', name: 'Shoulder Press Machine', kind: 'strength', primaryMuscle: 'shoulders', secondaryMuscles: ['triceps'], equipment: 'machine' },
  { id: 'lateral-raise', name: 'Lateral Raise', kind: 'strength', primaryMuscle: 'shoulders', equipment: 'dumbbell', perSide: true },
  { id: 'rear-delt-fly', name: 'Rear Delt Fly', kind: 'strength', primaryMuscle: 'shoulders', secondaryMuscles: ['back'], equipment: 'dumbbell', perSide: true },
  { id: 'face-pull', name: 'Face Pull', kind: 'strength', primaryMuscle: 'shoulders', secondaryMuscles: ['back'], equipment: 'cable' },

  // Biceps
  { id: 'barbell-curl', name: 'Barbell Curl', kind: 'strength', primaryMuscle: 'biceps', equipment: 'barbell' },
  { id: 'dumbbell-curl', name: 'Dumbbell Curl', kind: 'strength', primaryMuscle: 'biceps', equipment: 'dumbbell', perSide: true },
  { id: 'hammer-curl', name: 'Hammer Curl', kind: 'strength', primaryMuscle: 'biceps', secondaryMuscles: ['forearms'], equipment: 'dumbbell', perSide: true },
  { id: 'preacher-curl', name: 'Preacher Curl', kind: 'strength', primaryMuscle: 'biceps', equipment: 'barbell' },
  { id: 'cable-curl', name: 'Cable Curl', kind: 'strength', primaryMuscle: 'biceps', equipment: 'cable' },

  // Triceps
  { id: 'triceps-pushdown', name: 'Triceps Pushdown', kind: 'strength', primaryMuscle: 'triceps', equipment: 'cable' },
  { id: 'overhead-triceps-extension', name: 'Overhead Triceps Extension', kind: 'strength', primaryMuscle: 'triceps', equipment: 'dumbbell' },
  { id: 'skull-crusher', name: 'Skull Crusher', kind: 'strength', primaryMuscle: 'triceps', equipment: 'barbell' },
  { id: 'close-grip-bench-press', name: 'Close-Grip Bench Press', kind: 'strength', primaryMuscle: 'triceps', secondaryMuscles: ['chest'], equipment: 'barbell' },
  { id: 'dip', name: 'Dip', kind: 'strength', primaryMuscle: 'triceps', secondaryMuscles: ['chest', 'shoulders'], equipment: 'bodyweight' },

  // Forearms
  { id: 'wrist-curl', name: 'Wrist Curl', kind: 'strength', primaryMuscle: 'forearms', equipment: 'barbell' },
  { id: 'reverse-wrist-curl', name: 'Reverse Wrist Curl', kind: 'strength', primaryMuscle: 'forearms', equipment: 'barbell' },
  { id: 'reverse-curl', name: 'Reverse Curl', kind: 'strength', primaryMuscle: 'forearms', secondaryMuscles: ['biceps'], equipment: 'barbell' },
  { id: 'dead-hang', name: 'Dead Hang', kind: 'timed', primaryMuscle: 'forearms', secondaryMuscles: ['back'], equipment: 'bodyweight' },

  // Abs
  { id: 'crunch', name: 'Crunch', kind: 'strength', primaryMuscle: 'abs', equipment: 'bodyweight' },
  { id: 'cable-crunch', name: 'Cable Crunch', kind: 'strength', primaryMuscle: 'abs', equipment: 'cable' },
  { id: 'hanging-leg-raise', name: 'Hanging Leg Raise', kind: 'strength', primaryMuscle: 'abs', secondaryMuscles: ['hip-flexors'], equipment: 'bodyweight' },
  { id: 'ab-wheel-rollout', name: 'Ab Wheel Rollout', kind: 'strength', primaryMuscle: 'abs', equipment: 'bodyweight' },
  { id: 'plank', name: 'Plank', kind: 'timed', primaryMuscle: 'abs', equipment: 'bodyweight' },
  { id: 'side-plank', name: 'Side Plank', kind: 'timed', primaryMuscle: 'obliques', secondaryMuscles: ['abs'], equipment: 'bodyweight', perSide: true },

  // Obliques
  { id: 'russian-twist', name: 'Russian Twist', kind: 'strength', primaryMuscle: 'obliques', secondaryMuscles: ['abs'], equipment: 'bodyweight' },
  { id: 'cable-woodchopper', name: 'Cable Woodchopper', kind: 'strength', primaryMuscle: 'obliques', secondaryMuscles: ['abs', 'shoulders'], equipment: 'cable', perSide: true },

  // Lower back
  { id: 'deadlift', name: 'Deadlift', kind: 'strength', primaryMuscle: 'lower-back', secondaryMuscles: ['glutes', 'hamstrings', 'back'], equipment: 'barbell' },
  { id: 'back-extension', name: 'Back Extension', kind: 'strength', primaryMuscle: 'lower-back', secondaryMuscles: ['glutes', 'hamstrings'], equipment: 'bodyweight' },
  { id: 'good-morning', name: 'Good Morning', kind: 'strength', primaryMuscle: 'lower-back', secondaryMuscles: ['hamstrings'], equipment: 'barbell' },

  // Glutes
  { id: 'hip-thrust', name: 'Hip Thrust', kind: 'strength', primaryMuscle: 'glutes', secondaryMuscles: ['hamstrings'], equipment: 'barbell' },
  { id: 'glute-bridge', name: 'Glute Bridge', kind: 'strength', primaryMuscle: 'glutes', secondaryMuscles: ['hamstrings'], equipment: 'bodyweight' },
  { id: 'cable-kickback', name: 'Cable Kickback', kind: 'strength', primaryMuscle: 'glutes', equipment: 'cable', perSide: true },
  { id: 'hip-abduction-machine', name: 'Hip Abduction Machine', kind: 'strength', primaryMuscle: 'glutes', equipment: 'machine' },

  // Hip flexors
  { id: 'lying-leg-raise', name: 'Lying Leg Raise', kind: 'strength', primaryMuscle: 'hip-flexors', secondaryMuscles: ['abs'], equipment: 'bodyweight' },
  { id: 'couch-stretch', name: 'Couch Stretch', kind: 'timed', primaryMuscle: 'hip-flexors', secondaryMuscles: ['quads'], equipment: 'none', perSide: true },

  // Adductors
  { id: 'hip-adduction-machine', name: 'Hip Adduction Machine', kind: 'strength', primaryMuscle: 'adductors', equipment: 'machine' },
  { id: 'copenhagen-plank', name: 'Copenhagen Plank', kind: 'timed', primaryMuscle: 'adductors', secondaryMuscles: ['obliques'], equipment: 'bodyweight', perSide: true },
  { id: 'sumo-squat', name: 'Sumo Squat', kind: 'strength', primaryMuscle: 'adductors', secondaryMuscles: ['quads', 'glutes'], equipment: 'dumbbell' },

  // Quads
  { id: 'back-squat', name: 'Back Squat', kind: 'strength', primaryMuscle: 'quads', secondaryMuscles: ['glutes', 'lower-back'], equipment: 'barbell' },
  { id: 'front-squat', name: 'Front Squat', kind: 'strength', primaryMuscle: 'quads', secondaryMuscles: ['glutes', 'abs'], equipment: 'barbell' },
  { id: 'goblet-squat', name: 'Goblet Squat', kind: 'strength', primaryMuscle: 'quads', secondaryMuscles: ['glutes'], equipment: 'dumbbell' },
  { id: 'leg-press', name: 'Leg Press', kind: 'strength', primaryMuscle: 'quads', secondaryMuscles: ['glutes'], equipment: 'machine' },
  { id: 'leg-extension', name: 'Leg Extension', kind: 'strength', primaryMuscle: 'quads', equipment: 'machine' },
  { id: 'bulgarian-split-squat', name: 'Bulgarian Split Squat', kind: 'strength', primaryMuscle: 'quads', secondaryMuscles: ['glutes'], equipment: 'dumbbell', perSide: true },
  { id: 'dumbbell-lunge', name: 'Dumbbell Lunge', kind: 'strength', primaryMuscle: 'quads', secondaryMuscles: ['glutes'], equipment: 'dumbbell', perSide: true },

  // Hamstrings
  { id: 'romanian-deadlift', name: 'Romanian Deadlift', kind: 'strength', primaryMuscle: 'hamstrings', secondaryMuscles: ['glutes', 'lower-back'], equipment: 'barbell' },
  { id: 'lying-leg-curl', name: 'Lying Leg Curl', kind: 'strength', primaryMuscle: 'hamstrings', equipment: 'machine' },
  { id: 'seated-leg-curl', name: 'Seated Leg Curl', kind: 'strength', primaryMuscle: 'hamstrings', equipment: 'machine' },
  { id: 'nordic-curl', name: 'Nordic Curl', kind: 'strength', primaryMuscle: 'hamstrings', equipment: 'bodyweight' },

  // Calves
  { id: 'standing-calf-raise', name: 'Standing Calf Raise', kind: 'strength', primaryMuscle: 'calves', equipment: 'machine' },
  { id: 'seated-calf-raise', name: 'Seated Calf Raise', kind: 'strength', primaryMuscle: 'calves', equipment: 'machine' },
  { id: 'leg-press-calf-raise', name: 'Leg Press Calf Raise', kind: 'strength', primaryMuscle: 'calves', equipment: 'machine' },

  // Cardio
  { id: 'outdoor-run', name: 'Outdoor Run', kind: 'cardio', equipment: 'none' },
  { id: 'treadmill-run', name: 'Treadmill Run', kind: 'cardio', equipment: 'machine' },
  { id: 'walking', name: 'Walking', kind: 'cardio', equipment: 'none' },
  { id: 'cycling', name: 'Cycling', kind: 'cardio', equipment: 'none' },
  { id: 'stationary-bike', name: 'Stationary Bike', kind: 'cardio', equipment: 'machine' },
  { id: 'rowing-machine', name: 'Rowing Machine', kind: 'cardio', equipment: 'machine' },
  { id: 'elliptical', name: 'Elliptical', kind: 'cardio', equipment: 'machine' },
  { id: 'stair-climber', name: 'Stair Climber', kind: 'cardio', equipment: 'machine' },
  { id: 'swimming', name: 'Swimming', kind: 'cardio', equipment: 'none' },

  // Stretching / mobility
  { id: 'hamstring-stretch', name: 'Hamstring Stretch', kind: 'timed', primaryMuscle: 'hamstrings', equipment: 'none', perSide: true },
  { id: 'quad-stretch', name: 'Quad Stretch', kind: 'timed', primaryMuscle: 'quads', equipment: 'none', perSide: true },
  { id: 'hip-flexor-stretch', name: 'Hip Flexor Stretch', kind: 'timed', primaryMuscle: 'hip-flexors', secondaryMuscles: ['quads'], equipment: 'none', perSide: true },
  { id: 'pigeon-pose', name: 'Pigeon Pose', kind: 'timed', primaryMuscle: 'glutes', equipment: 'none', perSide: true },
  { id: 'chest-doorway-stretch', name: 'Chest Doorway Stretch', kind: 'timed', primaryMuscle: 'chest', secondaryMuscles: ['shoulders'], equipment: 'none' },
  { id: 'cross-body-shoulder-stretch', name: 'Cross-Body Shoulder Stretch', kind: 'timed', primaryMuscle: 'shoulders', equipment: 'none', perSide: true },
  { id: 'childs-pose', name: "Child's Pose", kind: 'timed', primaryMuscle: 'lower-back', secondaryMuscles: ['back'], equipment: 'none' },
  { id: 'cat-cow', name: 'Cat-Cow', kind: 'timed', primaryMuscle: 'lower-back', equipment: 'none' },
  { id: 'worlds-greatest-stretch', name: "World's Greatest Stretch", kind: 'timed', primaryMuscle: 'glutes', secondaryMuscles: ['hamstrings', 'quads'], equipment: 'none', perSide: true },
];

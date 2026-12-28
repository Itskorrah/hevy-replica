import type { BarKind, Equipment, Exercise, ExerciseType, LoadEntry, Muscle } from '@log/core';

/**
 * The built-in library, in our own words. IDs are permanent: workouts point at them, on phones and on the server.
 * Raise CONTENT_VERSION with every change, so phones take it over.
 */
export const CONTENT_VERSION = 1;

interface Entry {
  id: string; slug: string; name: string; aliases: string[]; type: ExerciseType; equipment: Equipment; primary: Muscle; secondary: Muscle[];
  /** The whole body is the load: pull-ups and dips. */
  bodyweight?: true;
  load?: LoadEntry; bar?: BarKind; metric?: 'steps' | 'floors';
  /** Place in the short list shown before anything has been trained. */
  common?: number;
}

const entries: Entry[] = [
  { id: '4d3f6c7f-f560-4132-8b7b-9a7de8e8f7da', slug: 'barbell-bench-press', name: 'Barbell bench press', aliases: ['flat bench', 'chest press'], type: 'weight_reps', equipment: 'barbell', primary: 'chest', secondary: ['triceps', 'shoulders'], bar: 'standard', common: 1 },
  { id: '4a3bf9b3-0bb5-42fe-9d15-dfad47a2022a', slug: 'incline-barbell-bench-press', name: 'Incline barbell bench press', aliases: ['incline bench'], type: 'weight_reps', equipment: 'barbell', primary: 'chest', secondary: ['shoulders', 'triceps'], bar: 'standard' },
  { id: 'b64d31be-5108-493a-9514-1aba3edae567', slug: 'close-grip-bench-press', name: 'Close-grip bench press', aliases: ['narrow bench', 'cgbp'], type: 'weight_reps', equipment: 'barbell', primary: 'triceps', secondary: ['chest', 'shoulders'], bar: 'standard' },
  { id: '7af411cb-80c8-4a67-943e-09f553afd485', slug: 'dumbbell-bench-press', name: 'Dumbbell bench press', aliases: ['flat dumbbell press', 'db bench'], type: 'weight_reps', equipment: 'dumbbell', primary: 'chest', secondary: ['triceps', 'shoulders'], load: 'per_side' },
  { id: 'c36e6205-56a6-480a-8681-389424272b26', slug: 'incline-dumbbell-bench-press', name: 'Incline dumbbell bench press', aliases: ['incline dumbbell press', 'db incline'], type: 'weight_reps', equipment: 'dumbbell', primary: 'chest', secondary: ['shoulders', 'triceps'], load: 'per_side' },
  { id: '218f1210-0a4c-4ec2-9d14-42257dc709ac', slug: 'dumbbell-pullover', name: 'Dumbbell pullover', aliases: ['pull over'], type: 'weight_reps', equipment: 'dumbbell', primary: 'chest', secondary: ['lats', 'triceps'] },
  { id: '1782f3de-1614-4c39-8ce8-7161bd801d55', slug: 'machine-chest-press', name: 'Machine chest press', aliases: ['seated chest press'], type: 'weight_reps', equipment: 'machine', primary: 'chest', secondary: ['triceps', 'shoulders'] },
  { id: 'e90035c2-d33c-4e2f-87a8-f3dedaf4203b', slug: 'push-up', name: 'Push-up', aliases: ['press-up', 'pushups'], type: 'reps_only', equipment: 'none', primary: 'chest', secondary: ['triceps', 'shoulders', 'abdominals'], common: 6 },
  { id: 'fc269353-37e0-4ed1-8589-1f335b445640', slug: 'dip', name: 'Dip', aliases: ['parallel bar dip', 'chest dip', 'triceps dip'], type: 'bodyweight_plus', equipment: 'none', primary: 'chest', secondary: ['triceps', 'shoulders'], bodyweight: true },
  { id: '81cbf0cc-1c7d-4808-bd0d-9ec07a524234', slug: 'deadlift', name: 'Deadlift', aliases: ['conventional deadlift', 'dl'], type: 'weight_reps', equipment: 'barbell', primary: 'lower_back', secondary: ['glutes', 'hamstrings', 'traps', 'forearms'], bar: 'standard', common: 3 },
  { id: '0ba844f9-13da-4ca6-954f-02d8c611a0b3', slug: 'trap-bar-deadlift', name: 'Trap bar deadlift', aliases: ['hex bar deadlift'], type: 'weight_reps', equipment: 'barbell', primary: 'quadriceps', secondary: ['glutes', 'hamstrings', 'lower_back', 'traps'], bar: 'trap' },
  { id: '8f9b07c9-67b7-45e3-b2f0-d9637a4f4d61', slug: 'romanian-deadlift', name: 'Romanian deadlift', aliases: ['rdl', 'stiff-leg deadlift'], type: 'weight_reps', equipment: 'barbell', primary: 'hamstrings', secondary: ['glutes', 'lower_back'], bar: 'standard', common: 10 },
  { id: '344d1f43-b5f0-4cf5-a306-45907da1ed3c', slug: 'bent-over-barbell-row', name: 'Bent-over barbell row', aliases: ['barbell row', 'pendlay row'], type: 'weight_reps', equipment: 'barbell', primary: 'upper_back', secondary: ['lats', 'biceps', 'lower_back'], bar: 'standard', common: 5 },
  { id: '6d9eab9a-d888-4bdf-a55c-2f40a4ae2c26', slug: 'one-arm-dumbbell-row', name: 'One-arm dumbbell row', aliases: ['single-arm row', 'db row'], type: 'weight_reps', equipment: 'dumbbell', primary: 'lats', secondary: ['upper_back', 'biceps'] },
  { id: 'b1a003e4-4b9b-4bdb-8659-0505a751fd92', slug: 'pull-up', name: 'Pull-up', aliases: ['pullup', 'overhand pull-up'], type: 'bodyweight_plus', equipment: 'none', primary: 'lats', secondary: ['biceps', 'upper_back'], bodyweight: true, common: 7 },
  { id: 'd6a04a68-e0a5-438e-b170-255571a4e923', slug: 'chin-up', name: 'Chin-up', aliases: ['chinup', 'underhand pull-up'], type: 'bodyweight_plus', equipment: 'none', primary: 'lats', secondary: ['biceps', 'upper_back'], bodyweight: true },
  { id: '65741b5b-90ed-4bfe-8b45-d026e5da2760', slug: 'assisted-pull-up', name: 'Assisted pull-up', aliases: ['machine pull-up', 'gravitron'], type: 'bodyweight_minus', equipment: 'machine', primary: 'lats', secondary: ['biceps', 'upper_back'], bodyweight: true },
  { id: '76571453-204a-42f4-9b36-17249ce6a652', slug: 'lat-pulldown', name: 'Lat pulldown', aliases: ['cable pulldown', 'pull-down'], type: 'weight_reps', equipment: 'machine', primary: 'lats', secondary: ['biceps', 'upper_back'], common: 8 },
  { id: '0b09f299-9f70-4e08-ab2a-913576551b14', slug: 'seated-cable-row', name: 'Seated cable row', aliases: ['low row', 'cable row'], type: 'weight_reps', equipment: 'machine', primary: 'upper_back', secondary: ['lats', 'biceps'] },
  { id: 'a477fb07-115f-4e90-a6d0-38632d6ae69d', slug: 'inverted-row', name: 'Inverted row', aliases: ['body row', 'australian pull-up'], type: 'reps_only', equipment: 'none', primary: 'upper_back', secondary: ['lats', 'biceps'] },
  { id: '60084510-bafa-40d3-afa5-4eed4e73b594', slug: 'back-extension', name: 'Back extension', aliases: ['hyperextension', 'roman chair'], type: 'bodyweight_plus', equipment: 'none', primary: 'lower_back', secondary: ['glutes', 'hamstrings'] },
  { id: '9ece50a2-4e9f-4aee-a681-2f5573eecb1d', slug: 'barbell-overhead-press', name: 'Barbell overhead press', aliases: ['military press', 'shoulder press', 'ohp'], type: 'weight_reps', equipment: 'barbell', primary: 'shoulders', secondary: ['triceps', 'upper_back'], bar: 'standard', common: 4 },
  { id: '93e660c2-afc7-4823-a8ca-c290485a737d', slug: 'seated-dumbbell-shoulder-press', name: 'Seated dumbbell shoulder press', aliases: ['db shoulder press', 'overhead press'], type: 'weight_reps', equipment: 'dumbbell', primary: 'shoulders', secondary: ['triceps'], load: 'per_side' },
  { id: '6b289c4f-de12-4dab-b930-e5f0da680651', slug: 'dumbbell-front-raise', name: 'Dumbbell front raise', aliases: ['front raise'], type: 'weight_reps', equipment: 'dumbbell', primary: 'shoulders', secondary: ['chest'], load: 'per_side' },
  { id: 'c1e96ba3-9b8b-4596-8137-3a91130412cd', slug: 'face-pull', name: 'Face pull', aliases: ['rope pull to face'], type: 'weight_reps', equipment: 'machine', primary: 'shoulders', secondary: ['upper_back', 'traps'] },
  { id: '1bae9fbf-25ef-4df0-b856-0ef2d62b2366', slug: 'barbell-shrug', name: 'Barbell shrug', aliases: ['shoulder shrug', 'trap shrug'], type: 'weight_reps', equipment: 'barbell', primary: 'traps', secondary: ['forearms'], bar: 'standard' },
  { id: '37b88fea-6e16-44c7-a277-8d57a645c870', slug: 'barbell-curl', name: 'Barbell curl', aliases: ['biceps curl', 'standing curl'], type: 'weight_reps', equipment: 'barbell', primary: 'biceps', secondary: ['forearms'], bar: 'standard' },
  { id: '9d297528-3ef4-4175-b50b-71546514b4c9', slug: 'ez-bar-curl', name: 'EZ-bar curl', aliases: ['curl bar curl'], type: 'weight_reps', equipment: 'barbell', primary: 'biceps', secondary: ['forearms'], bar: 'ez' },
  { id: '4fb62530-dff0-4d11-a407-8fde6dacac26', slug: 'dumbbell-curl', name: 'Dumbbell curl', aliases: ['biceps curl', 'db curl'], type: 'weight_reps', equipment: 'dumbbell', primary: 'biceps', secondary: ['forearms'], load: 'per_side', common: 9 },
  { id: '88da5629-1ce4-44e9-94e0-b73e4f3abfa1', slug: 'hammer-curl', name: 'Hammer curl', aliases: ['neutral grip curl'], type: 'weight_reps', equipment: 'dumbbell', primary: 'biceps', secondary: ['forearms'], load: 'per_side' },
  { id: '07992081-9fa2-45c7-ace4-86048f4e0556', slug: 'triceps-pushdown', name: 'Triceps pushdown', aliases: ['cable pushdown', 'rope pushdown', 'tricep'], type: 'weight_reps', equipment: 'machine', primary: 'triceps', secondary: [], common: 11 },
  { id: 'b120bc7d-0f55-4745-80a1-9b35fac7e603', slug: 'overhead-dumbbell-triceps-extension', name: 'Overhead dumbbell triceps extension', aliases: ['french press', 'tricep extension'], type: 'weight_reps', equipment: 'dumbbell', primary: 'triceps', secondary: [] },
  { id: 'd8025724-391a-4822-a3d3-4ca5b3215166', slug: 'lying-triceps-extension', name: 'Lying triceps extension', aliases: ['skull crusher', 'tricep extension'], type: 'weight_reps', equipment: 'barbell', primary: 'triceps', secondary: [], bar: 'ez' },
  { id: '03c9e811-7ba7-400b-b057-9f6c64a3c458', slug: 'barbell-back-squat', name: 'Barbell back squat', aliases: ['squat', 'high bar squat', 'low bar squat'], type: 'weight_reps', equipment: 'barbell', primary: 'quadriceps', secondary: ['glutes', 'hamstrings', 'lower_back'], bar: 'standard', common: 2 },
  { id: 'ca62e5f0-00c3-487d-8455-1885c4937b78', slug: 'barbell-front-squat', name: 'Barbell front squat', aliases: ['front squat'], type: 'weight_reps', equipment: 'barbell', primary: 'quadriceps', secondary: ['glutes', 'upper_back', 'abdominals'], bar: 'standard' },
  { id: '8e87e04e-4bb7-4c40-bb02-818790edb619', slug: 'goblet-squat', name: 'Goblet squat', aliases: ['dumbbell squat'], type: 'weight_reps', equipment: 'dumbbell', primary: 'quadriceps', secondary: ['glutes', 'abdominals'] },
  { id: 'a9407281-b056-4cc2-897e-772300e0d8ae', slug: 'leg-press', name: 'Leg press', aliases: ['sled press'], type: 'weight_reps', equipment: 'machine', primary: 'quadriceps', secondary: ['glutes', 'hamstrings'], common: 12 },
  { id: 'd63c01cd-eb99-4e12-855a-565bbc2a8b31', slug: 'dumbbell-lunge', name: 'Dumbbell lunge', aliases: ['walking lunge', 'reverse lunge'], type: 'weight_reps', equipment: 'dumbbell', primary: 'quadriceps', secondary: ['glutes', 'hamstrings'], load: 'per_side' },
  { id: 'd902c220-fea5-4797-b9ec-1decc921266b', slug: 'bulgarian-split-squat', name: 'Bulgarian split squat', aliases: ['rear foot elevated split squat'], type: 'weight_reps', equipment: 'dumbbell', primary: 'quadriceps', secondary: ['glutes', 'hamstrings'], load: 'per_side' },
  { id: 'e4589591-5060-4b65-94c2-ace84f8120f8', slug: 'dumbbell-step-up', name: 'Dumbbell step-up', aliases: ['box step-up'], type: 'weight_reps', equipment: 'dumbbell', primary: 'quadriceps', secondary: ['glutes'], load: 'per_side' },
  { id: '7c5e0b42-174c-4426-b737-484ffe293d6c', slug: 'leg-extension', name: 'Leg extension', aliases: ['quad extension', 'knee extension'], type: 'weight_reps', equipment: 'machine', primary: 'quadriceps', secondary: [] },
  { id: '2179d671-afc3-4a19-8aa7-c7476ae6cb46', slug: 'seated-leg-curl', name: 'Seated leg curl', aliases: ['hamstring curl'], type: 'weight_reps', equipment: 'machine', primary: 'hamstrings', secondary: ['calves'] },
  { id: '5d1c0ebd-3b40-4fbd-ad13-9552c71a8fc1', slug: 'barbell-hip-thrust', name: 'Barbell hip thrust', aliases: ['glute thrust'], type: 'weight_reps', equipment: 'barbell', primary: 'glutes', secondary: ['hamstrings'], bar: 'standard' },
  { id: 'b29e9f92-13a1-41a8-b613-681e457b0762', slug: 'glute-bridge', name: 'Glute bridge', aliases: ['hip raise', 'floor bridge'], type: 'reps_only', equipment: 'none', primary: 'glutes', secondary: ['hamstrings'] },
  { id: 'ea7d08bb-b00f-4523-b6ef-b4696bf18c38', slug: 'kettlebell-swing', name: 'Kettlebell swing', aliases: ['kb swing', 'russian swing'], type: 'weight_reps', equipment: 'kettlebell', primary: 'glutes', secondary: ['hamstrings', 'lower_back'] },
  { id: '4ca2119c-2a5e-4a2c-8f53-ca4fddf03998', slug: 'standing-calf-raise', name: 'Standing calf raise', aliases: ['heel raise'], type: 'weight_reps', equipment: 'dumbbell', primary: 'calves', secondary: [], load: 'per_side' },
  { id: 'b318295c-aa1a-4184-982a-5dbe29b0b18c', slug: 'seated-calf-raise', name: 'Seated calf raise', aliases: ['soleus raise'], type: 'weight_reps', equipment: 'machine', primary: 'calves', secondary: [] },
  { id: 'e5de351d-7de5-445f-88b5-94082c177b8d', slug: 'crunch', name: 'Crunch', aliases: ['sit-up', 'abs'], type: 'reps_only', equipment: 'none', primary: 'abdominals', secondary: [] },
  { id: '01ac8501-7e31-4bb2-8343-a4169f73c736', slug: 'hanging-leg-raise', name: 'Hanging leg raise', aliases: ['knee raise', 'leg lift'], type: 'reps_only', equipment: 'none', primary: 'abdominals', secondary: ['forearms'] },
  { id: 'bb6e78f9-f5e0-40f5-b6e9-00df71cfa504', slug: 'plank', name: 'Plank', aliases: ['front plank', 'forearm plank'], type: 'duration', equipment: 'none', primary: 'abdominals', secondary: ['shoulders', 'lower_back'] },
  { id: 'ce504339-716c-4da1-a346-25cd4008ea84', slug: 'wall-sit', name: 'Wall sit', aliases: ['wall squat'], type: 'duration', equipment: 'none', primary: 'quadriceps', secondary: ['glutes'] },
  { id: '4f4a8d4f-e2d1-4b04-9385-6717ca598ae3', slug: 'dead-hang', name: 'Dead hang', aliases: ['bar hang', 'passive hang'], type: 'duration', equipment: 'none', primary: 'forearms', secondary: ['lats'] },
  { id: '3b57fe40-a280-4e68-b806-01300ac1f7ec', slug: 'jump-rope', name: 'Jump rope', aliases: ['skipping', 'skipping rope'], type: 'duration', equipment: 'other', primary: 'cardio', secondary: ['calves'] },
  { id: '253e4ad9-55f1-49d9-aff5-7776796f9e35', slug: 'farmers-carry', name: "Farmer's carry", aliases: ['farmer walk', 'loaded carry'], type: 'weight_distance', equipment: 'dumbbell', primary: 'forearms', secondary: ['traps', 'abdominals'], load: 'per_side' },
  { id: 'b5c886fd-ba66-409d-b98b-4ee0cc02e41c', slug: 'running', name: 'Running', aliases: ['jogging', 'treadmill run'], type: 'distance_duration', equipment: 'none', primary: 'cardio', secondary: ['quadriceps', 'hamstrings', 'calves'] },
  { id: '9e9113df-374b-4ea7-9dea-35f259dc4137', slug: 'walking', name: 'Walking', aliases: ['treadmill walk', 'hike'], type: 'distance_duration', equipment: 'none', primary: 'cardio', secondary: ['calves'] },
  { id: '9fb791b7-cad2-4dd4-b4ef-0fe747f707d1', slug: 'indoor-cycling', name: 'Indoor cycling', aliases: ['stationary bike', 'spinning', 'exercise bike'], type: 'distance_duration', equipment: 'machine', primary: 'cardio', secondary: ['quadriceps', 'calves'] },
  { id: '1a271968-65ee-40e0-9b1e-74d90ef128db', slug: 'rowing-machine', name: 'Rowing machine', aliases: ['ergometer', 'erg', 'indoor rowing'], type: 'distance_duration', equipment: 'machine', primary: 'cardio', secondary: ['upper_back', 'lats', 'quadriceps'] },
  { id: 'a428a466-0325-4e32-8dbd-469c6594570e', slug: 'stair-climber', name: 'Stair climber', aliases: ['stairmaster', 'stepmill'], type: 'custom_metric', equipment: 'machine', primary: 'cardio', secondary: ['quadriceps', 'glutes', 'calves'], metric: 'floors' },
];

export const exercises: Exercise[] = entries.map((e) => ({
  id: e.id, slug: e.slug, name: e.name, aliases: e.aliases, type: e.type, equipment: e.equipment, primaryMuscle: e.primary, secondaryMuscles: e.secondary,
  bodyweightFactor: e.bodyweight ? 1 : 0, loadEntry: e.load ?? 'total', barKind: e.bar ?? null, metric: e.metric ?? null, archivedAt: null,
}));

/** Basics to offer before there is a history. */
export const commonExercises: string[] = entries.filter((e) => e.common).sort((a, b) => a.common! - b.common!).map((e) => e.id);

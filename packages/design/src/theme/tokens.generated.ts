// Generated from replica/design/tokens.json by `pnpm generate`. Do not edit.
export interface Colors {
  bg: string;
  surface: string;
  surfaceRaised: string;
  field: string;
  doneRow: string;
  border: string;
  borderInput: string;
  text: string;
  textMuted: string;
  ink: string;
  onInk: string;
  pencil: string;
  accent: string;
  onAccent: string;
  accentSoft: string;
  focus: string;
  rest: string;
  restDeep: string;
  onRest: string;
  restSoft: string;
  restText: string;
  record: string;
  onRecord: string;
  recordText: string;
  danger: string;
  onDanger: string;
  dangerSoft: string;
  warning: string;
  warningSoft: string;
  success: string;
  data1: string;
  data2: string;
  data3: string;
  data4: string;
  bodyBase: string;
  bodyLine: string;
  muscle1: string;
  muscle2: string;
  muscle3: string;
  muscle4: string;
  plateRed: string;
  plateBlue: string;
  plateYellow: string;
  plateGreen: string;
  plateWhite: string;
  plateBlack: string;
  plateSteel: string;
  onPlateDark: string;
  onPlateLight: string;
}

export const light: Colors = {
  bg: '#EBEEED',
  surface: '#FFFFFF',
  surfaceRaised: '#FFFFFF',
  field: '#EEF1F0',
  doneRow: '#DDE4E1',
  border: '#CFD5D3',
  borderInput: '#6F7976',
  text: '#0E1211',
  textMuted: '#505A57',
  ink: '#0E1211',
  onInk: '#FFFFFF',
  pencil: '#59635F',
  accent: '#1B2220',
  onAccent: '#FFFFFF',
  accentSoft: '#DDE2E0',
  focus: '#0E1211',
  rest: '#005E64',
  restDeep: '#00474C',
  onRest: '#FFFFFF',
  restSoft: '#D2E7E7',
  restText: '#005E64',
  record: '#F2B01E',
  onRecord: '#1A1300',
  recordText: '#775000',
  danger: '#AE2012',
  onDanger: '#FFFFFF',
  dangerSoft: '#FBE4E0',
  warning: '#7D4A00',
  warningSoft: '#FCEBCF',
  success: '#1A6A3A',
  data1: '#BB1F0E',
  data2: '#2B6FD6',
  data3: '#C0851E',
  data4: '#1E997F',
  bodyBase: '#DCE1DF',
  bodyLine: '#7C8783',
  muscle1: '#E09A8B',
  muscle2: '#CC6555',
  muscle3: '#A93A2D',
  muscle4: '#731A13',
  plateRed: '#C0272D',
  plateBlue: '#1F5FBF',
  plateYellow: '#F0B90B',
  plateGreen: '#1E7F43',
  plateWhite: '#F7F9F8',
  plateBlack: '#2A302E',
  plateSteel: '#8D9995',
  onPlateDark: '#FFFFFF',
  onPlateLight: '#14110A',
};

export const dark: Colors = {
  bg: '#000000',
  surface: '#161918',
  surfaceRaised: '#212625',
  field: '#262B2A',
  doneRow: '#303937',
  border: '#343B39',
  borderInput: '#7F8B87',
  text: '#F5F7F6',
  textMuted: '#A9B3B0',
  ink: '#F5F7F6',
  onInk: '#0E1211',
  pencil: '#9BA6A2',
  accent: '#F1F4F3',
  onAccent: '#0E1211',
  accentSoft: '#2E3533',
  focus: '#F5F7F6',
  rest: '#6AD4CE',
  restDeep: '#A5E8E3',
  onRest: '#00201F',
  restSoft: '#0E3638',
  restText: '#6AD4CE',
  record: '#F7BE3B',
  onRecord: '#1A1300',
  recordText: '#F7BE3B',
  danger: '#FF8B7B',
  onDanger: '#2A0500',
  dangerSoft: '#46160F',
  warning: '#F3B562',
  warningSoft: '#3D2A0C',
  success: '#6FD08F',
  data1: '#C94450',
  data2: '#2F72D2',
  data3: '#CB9011',
  data4: '#12B797',
  bodyBase: '#39413F',
  bodyLine: '#87928E',
  muscle1: '#8C3C32',
  muscle2: '#B84E41',
  muscle3: '#E07B6C',
  muscle4: '#FFBDB1',
  plateRed: '#C0272D',
  plateBlue: '#1F5FBF',
  plateYellow: '#F0B90B',
  plateGreen: '#1E7F43',
  plateWhite: '#F7F9F8',
  plateBlack: '#4A5450',
  plateSteel: '#8D9995',
  onPlateDark: '#FFFFFF',
  onPlateLight: '#14110A',
};

export const type = {
  caption: { fontFamily: 'SofiaSans-Regular', fontSize: 13, lineHeight: 18 },
  small: { fontFamily: 'SofiaSans-Regular', fontSize: 15, lineHeight: 20 },
  label: { fontFamily: 'SofiaSans-SemiBold', fontSize: 15, lineHeight: 20 },
  body: { fontFamily: 'SofiaSans-Regular', fontSize: 17, lineHeight: 24 },
  strong: { fontFamily: 'SofiaSans-SemiBold', fontSize: 17, lineHeight: 24 },
  title: { fontFamily: 'SofiaSans-Bold', fontSize: 21, lineHeight: 26 },
  heading: { fontFamily: 'SofiaSans-ExtraBold', fontSize: 28, lineHeight: 32 },
  figureSm: { fontFamily: 'SofiaSansSemiCondensed-Regular', fontSize: 16, lineHeight: 20 },
  figure: { fontFamily: 'SofiaSansSemiCondensed-Bold', fontSize: 22, lineHeight: 28 },
  figurePencil: { fontFamily: 'SofiaSansSemiCondensed-Regular', fontSize: 22, lineHeight: 28 },
  figureNow: { fontFamily: 'SofiaSansSemiCondensed-Bold', fontSize: 34, lineHeight: 42 },
  figureNowPencil: { fontFamily: 'SofiaSansSemiCondensed-Regular', fontSize: 34, lineHeight: 42 },
  figureKey: { fontFamily: 'SofiaSans-Regular', fontSize: 28, lineHeight: 32 },
  figureRest: { fontFamily: 'SofiaSansSemiCondensed-Bold', fontSize: 46, lineHeight: 48 },
  figureHero: { fontFamily: 'SofiaSans-ExtraBold', fontSize: 72, lineHeight: 74 },
} as const;
export type TypeRole = keyof typeof type;

export const space = [0, 4, 8, 12, 16, 24, 32, 48, 64] as const;
export const radius = {
  mark: 2,
  sm: 6,
  md: 10,
  lg: 18,
  pill: 999,
} as const;
export const size = {
  touch: 44,
  gutter: 16,
  button: 52,
  buttonSm: 44,
  tick: 36,
  rowSet: 48,
  rowList: 56,
  key: 54,
  restBar: 72,
  miniBar: 60,
  tabBar: 56,
  readable: 640,
} as const;
export const breakpoint = {
  medium: 600,
  expanded: 840,
} as const;
export const shadow = {
  restBar: '0 -1px 0 rgba(14,18,17,.10), 0 -8px 24px rgba(14,18,17,.10)',
  sheet: '0 -12px 40px rgba(14,18,17,.22)',
} as const;
export const scrim = 'rgba(0,0,0,.52)';
export const motion = {
  instant: 80,
  fast: 140,
  base: 220,
  ease: [0.2, 0.8, 0.2, 1],
} as const;

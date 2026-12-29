import type { ComponentType } from 'react';
import { Actions, Colours, Forms, Lists, States } from './basics';
import { Sorting } from './sorting';
import { Charts, Drawings } from './data';
import { Bars, Keypads, SetRows } from './logging';
import { LoggerStory } from './logger';
import { Money, Social } from './people';

export interface GalleryPage {
  key: string;
  title: string;
  detail: string;
  Component: ComponentType<{ onBack: () => void }>;
  fullScreen?: boolean;
}

export const pages: GalleryPage[] = [
  { key: 'logger', title: 'Logging in context', detail: 'Exercise cards, keypad and rest bar working together', Component: LoggerStory, fullScreen: true },
  { key: 'sets', title: 'Set rows', detail: 'Every exercise type, set type and state', Component: SetRows },
  { key: 'keypad', title: 'Keypad', detail: 'Weight, reps, time, distance and RPE', Component: Keypads },
  { key: 'rest', title: 'Workout bars and strip', detail: 'Figures on top, rest, minimised', Component: Bars },
  { key: 'actions', title: 'Buttons, chips, tabs, header', detail: 'All variants and states', Component: Actions },
  { key: 'lists', title: 'Rows, options, sheets', detail: 'Settings rows, option cards, dialogs', Component: Lists },
  { key: 'sorting', title: 'Sorting', detail: 'Drag by the handle; hold near an edge to scroll', Component: Sorting, fullScreen: true },
  { key: 'forms', title: 'Search and text fields', detail: 'Empty, filled, valid, wrong', Component: Forms },
  { key: 'states', title: 'Banners and empty states', detail: 'Record, offline, error, loading', Component: States },
  { key: 'charts', title: 'Charts and calendar', detail: 'Line, bar, paired, split, radar, calendar', Component: Charts },
  { key: 'drawings', title: 'Drawings', detail: 'Body diagram, exercise figures, plates', Component: Drawings },
  { key: 'social', title: 'Workout post', detail: 'Post, avatar, media, figures', Component: Social },
  { key: 'money', title: 'Share and plan cards', detail: 'Share pictures and paywall plans', Component: Money },
  { key: 'colours', title: 'Colours and type', detail: 'Every role in the current theme', Component: Colours },
];

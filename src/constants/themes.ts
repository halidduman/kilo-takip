import { ThemeId } from '../types/reader';

export interface ReaderTheme {
  id: ThemeId;
  label: string;
  swatchColor: string;
  swatchBorder: string;
  background: string;
  pageUnderlay: string;
  surface: string;
  hudBackground: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentText: string;
  accentSoft: string;
  border: string;
  shadowColor: string;
  statusBarStyle: 'dark' | 'light';
}

export const READER_THEMES: Record<ThemeId, ReaderTheme> = {
  white: {
    id: 'white',
    label: 'Beyaz',
    swatchColor: '#FFFFFF',
    swatchBorder: 'rgba(17, 18, 17, 0.18)',
    background: '#FFFFFF',
    pageUnderlay: '#F4F4F2',
    surface: '#F6F6F4',
    hudBackground: 'rgba(255, 255, 255, 0.94)',
    text: '#111312',
    textSecondary: '#666E6A',
    textMuted: '#9BA39F',
    accent: '#1A5D42',
    accentText: '#FFFFFF',
    accentSoft: 'rgba(26, 93, 66, 0.09)',
    border: 'rgba(17, 19, 18, 0.08)',
    shadowColor: '#000000',
    statusBarStyle: 'dark',
  },
  sage: {
    id: 'sage',
    label: 'Huzur',
    swatchColor: '#E9F1EB',
    swatchBorder: 'rgba(21, 82, 57, 0.25)',
    background: '#F1F6F2',
    pageUnderlay: '#E4ECE6',
    surface: '#E8EFEA',
    hudBackground: 'rgba(241, 246, 242, 0.94)',
    text: '#10231B',
    textSecondary: '#51695E',
    textMuted: '#839A8F',
    accent: '#155239',
    accentText: '#FFFFFF',
    accentSoft: 'rgba(21, 82, 57, 0.11)',
    border: 'rgba(16, 35, 27, 0.09)',
    shadowColor: '#091A12',
    statusBarStyle: 'dark',
  },
  emerald: {
    id: 'emerald',
    label: 'Zümrüt',
    swatchColor: '#0E241A',
    swatchBorder: 'rgba(87, 167, 130, 0.35)',
    background: '#0B1D15',
    pageUnderlay: '#07130D',
    surface: '#11291E',
    hudBackground: 'rgba(11, 29, 21, 0.94)',
    text: '#ECF0EB',
    textSecondary: '#94ACA0',
    textMuted: '#5D7569',
    accent: '#57A782',
    accentText: '#07140E',
    accentSoft: 'rgba(87, 167, 130, 0.15)',
    border: 'rgba(236, 240, 235, 0.09)',
    shadowColor: '#000000',
    statusBarStyle: 'light',
  },
  black: {
    id: 'black',
    label: 'Siyah',
    swatchColor: '#000000',
    swatchBorder: 'rgba(255, 255, 255, 0.22)',
    background: '#000000',
    pageUnderlay: '#0A0A0B',
    surface: '#141416',
    hudBackground: 'rgba(10, 10, 12, 0.94)',
    text: '#F2F2F0',
    textSecondary: '#8C918F',
    textMuted: '#565B59',
    accent: '#4E9F7B',
    accentText: '#04120C',
    accentSoft: 'rgba(78, 159, 123, 0.15)',
    border: 'rgba(255, 255, 255, 0.10)',
    shadowColor: '#000000',
    statusBarStyle: 'light',
  },
};

export const THEME_ORDER: ThemeId[] = ['white', 'sage', 'emerald', 'black'];

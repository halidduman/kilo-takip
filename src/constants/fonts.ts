import { ArabicFontId } from '../types/reader';

export interface ArabicFontOption {
  id: ArabicFontId;
  label: string;
  subtitle: string;
  fontFamily: string;
}

export const ARABIC_FONTS: Record<ArabicFontId, ArabicFontOption> = {
  notoNaskh: {
    id: 'notoNaskh',
    label: 'Nesih',
    subtitle: 'Kolay okunan',
    fontFamily: 'NotoNaskhArabic_400Regular',
  },
  scheherazade: {
    id: 'scheherazade',
    label: 'Şehrazad',
    subtitle: 'Net hareke',
    fontFamily: 'ScheherazadeNew_400Regular',
  },
  amiri: {
    id: 'amiri',
    label: 'Emîrî',
    subtitle: 'Klasik hat',
    fontFamily: 'Amiri_400Regular',
  },
  notoSans: {
    id: 'notoSans',
    label: 'Sade',
    subtitle: 'Modern',
    fontFamily: 'NotoSansArabic_400Regular',
  },
};

export const ARABIC_FONT_ORDER: ArabicFontId[] = [
  'notoNaskh',
  'scheherazade',
  'amiri',
  'notoSans',
];

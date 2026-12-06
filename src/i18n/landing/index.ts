import type { SupportedLanguage } from '../translations';
import type { LandingTranslations } from './types';
import { landingEn } from './en';
import { landingFr } from './fr';
import { landingAr } from './ar';

export type { LandingTranslations } from './types';

export const landingTranslations: Record<SupportedLanguage, LandingTranslations> = {
  en: landingEn,
  fr: landingFr,
  ar: landingAr,
};

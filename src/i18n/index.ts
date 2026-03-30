import { I18n } from 'i18n-js';
import { getLocales } from 'expo-localization';
import fr from './locales/fr';
import en from './locales/en';

const i18n = new I18n({ fr, en });
i18n.defaultLocale = 'en';
i18n.enableFallback = true;

const deviceLocale = getLocales()[0]?.languageCode ?? 'en';
i18n.locale = ['fr', 'en'].includes(deviceLocale) ? deviceLocale : 'en';

export { i18n };

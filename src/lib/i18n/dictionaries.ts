import auth from './messages/auth';
import billing from './messages/billing';
import cabine from './messages/cabine';
import common from './messages/common';
import errors from './messages/errors';
import landing from './messages/landing';
import legal from './messages/legal';
import pauta from './messages/pauta';
import saida from './messages/saida';
import story from './messages/story';

export const AREAS = [auth, billing, cabine, common, errors, landing, legal, pauta, saida, story];

const merge = <L extends 'en' | 'pt-BR' | 'es'>(locale: L) => ({
  ...auth[locale],
  ...billing[locale],
  ...cabine[locale],
  ...common[locale],
  ...errors[locale],
  ...landing[locale],
  ...legal[locale],
  ...pauta[locale],
  ...saida[locale],
  ...story[locale],
});

const en = merge('en');

export type Key = keyof typeof en;

export const DICTIONARIES: Record<'en' | 'pt-BR' | 'es', Record<Key, string>> = {
  en,
  'pt-BR': merge('pt-BR'),
  es: merge('es'),
};

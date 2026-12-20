import type { Account } from '@/types';

// The issuer takes precedence over a nickname such as "Gaji BCA".
export const banks = [
  { label: 'blu', match: /\b(blu|bca digital)\b/, color: '#006994', accent: '#61ebff' },
  { label: 'BCA', match: /\b(bca|bank central asia|tahapan bca)\b/, color: '#03489c', accent: '#5edaff' },
  { label: 'BSI', match: /\b(bsi|bank syariah indonesia)\b/, color: '#006963', accent: '#ffbd47' },
  { label: 'mandiri', match: /\b(mandiri|livin)\b/, color: '#062e61', accent: '#ffbf29' },
  { label: 'BRI', match: /\b(bri|bank rakyat indonesia|brimo|britama|simpedes)\b/, color: '#003e78', accent: '#46c2ff' },
  { label: 'BNI', match: /\b(bni|bank negara indonesia|wondr)\b/, color: '#005768', accent: '#ff812f' },
  { label: 'BTN', match: /\b(btn|bank tabungan negara)\b/, color: '#154580', accent: '#ffca36' },
  { label: 'CIMB Niaga', match: /\b(cimb|niaga)\b/, color: '#991328', accent: '#ff9295' },
  { label: 'Jenius', match: /\bjenius\b/, color: '#006589', accent: '#8feeff' },
  { label: 'Jago', match: /\bjago\b/, color: '#54337b', accent: '#ffce52' },
  { label: 'SeaBank', match: /\bsea ?bank\b/, color: '#b7390a', accent: '#ffbb75' },
  { label: 'Permata', match: /\bpermata(bank)?\b/, color: '#005944', accent: '#7adcab' },
  { label: 'Danamon', match: /\bdanamon\b/, color: '#88371b', accent: '#ffad3b' },
  { label: 'OCBC', match: /\bocbc\b/, color: '#9b1424', accent: '#ffb3a4' },
  { label: 'Bank DKI', match: /\bdki\b/, color: '#8c1735', accent: '#ff9783' },
  { label: 'bjb', match: /\b(bjb|bank jabar banten)\b/, color: '#004878', accent: '#ffce4b' },
];

export const wallets = [
  { label: 'GoPay', match: /\bgo ?pay\b/, color: '#065571', accent: '#30d6ff' },
  { label: 'DANA', match: /\bdana\b/, color: '#0064b0', accent: '#8cdeff' },
  { label: 'OVO', match: /\bovo\b/, color: '#452b82', accent: '#ceafff' },
  { label: 'ShopeePay', match: /\bshopee( ?pay)?\b/, color: '#b83618', accent: '#ffb18b' },
  { label: 'LinkAja', match: /\blink ?aja\b/, color: '#ac152e', accent: '#ffa49c' },
];

export function getIssuer({ type, institution, name }: Account) {
  if (type === 'Tunai') return { label: 'Tunai', color: '#215345', accent: '#add9a3' };
  const issuers = type === 'Bank' ? banks : wallets;
  for (const value of [institution, name]) {
    const normalized = value?.toLowerCase().replace(/[^a-z0-9]+/g, ' ');
    const issuer = issuers.find(({ match }) => match.test(normalized));
    if (issuer) return issuer;
  }
  return { label: institution || type, color: '#28292d', accent: '#c0c9db' };
}

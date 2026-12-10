const UNITS = [
  '', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf',
  'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize',
  'dix-sept', 'dix-huit', 'dix-neuf',
];

const DIZAINES = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante'];

function belowHundred(n: number): string {
  if (n < 20) return UNITS[n];
  const d = Math.floor(n / 10);
  const u = n % 10;

  if (d === 7) {
    const sub = 10 + u;
    return sub === 11 ? 'soixante et onze' : 'soixante-' + UNITS[sub];
  }
  if (d === 8) {
    return u === 0 ? 'quatre-vingts' : 'quatre-vingt-' + UNITS[u];
  }
  if (d === 9) {
    return 'quatre-vingt-' + UNITS[10 + u];
  }

  const link = u === 1 ? ' et ' : u === 0 ? '' : '-';
  return DIZAINES[d] + link + (u === 0 ? '' : UNITS[u]);
}

function belowThousand(n: number): string {
  if (n < 100) return belowHundred(n);
  const c = Math.floor(n / 100);
  const r = n % 100;
  const hundreds = c === 1 ? 'cent' : UNITS[c] + ' cent';
  if (r === 0) return c > 1 ? hundreds + 's' : hundreds;
  return hundreds + ' ' + belowHundred(r);
}

export function nombreEnLettres(n: number): string {
  n = Math.floor(Math.abs(n));
  if (n === 0) return 'zéro';

  const millions  = Math.floor(n / 1_000_000);
  const thousands = Math.floor((n % 1_000_000) / 1000);
  const remainder = n % 1000;

  const parts: string[] = [];

  if (millions > 0) {
    parts.push(belowThousand(millions) + ' million' + (millions > 1 ? 's' : ''));
  }
  if (thousands > 0) {
    parts.push(thousands === 1 ? 'mille' : belowThousand(thousands) + ' mille');
  }
  if (remainder > 0) {
    parts.push(belowThousand(remainder));
  }

  return parts.join(' ');
}

export function montantEnLettresFCFA(montant: number): string {
  return nombreEnLettres(Math.floor(montant)) + ' FRANC CFA';
}

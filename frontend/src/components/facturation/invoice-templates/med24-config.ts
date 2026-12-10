export const MED24_CONFIG = {
  name: 'Cabinet médical MED 24',
  phone: '33 857 26 59 / 78 582 92 29',
  email: 'cabinetmedicalmed24@gmail.com',
  ninea: '001055 MSAS/DGES/DEPrS/DRC',
  logoPath: '/assets/invoices/med24/logo-med24.png',
  watermarkPath: '/assets/invoices/med24/watermark-med24.png',
  footer: 'Cabinet médical MED 24; email: cabinetmedicalmed24@gmail.com ; Contact: 33 857 26 59 / 78 582 92 29',
  currency: 'FCFA',
} as const;

/** Identifie la structure MED 24 par son code ou son nom commercial. */
export function isMed24Structure(code: string, name: string): boolean {
  const c = code.trim().toUpperCase();
  const n = name.trim().toLowerCase();
  return c === 'MED-24' || c === 'MED24' || n.includes('med 24') || n.includes('med24');
}

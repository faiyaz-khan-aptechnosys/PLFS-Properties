import type { ListingType } from '../types';

export const PAISE_PER_RUPEE = 100;
export const PAISE_PER_LAKH = 100_000 * PAISE_PER_RUPEE;
export const PAISE_PER_CRORE = 10_000_000 * PAISE_PER_RUPEE;

export function rupeesToPaise(rupees: number): number {
  if (!Number.isFinite(rupees) || rupees < 0) return 0;
  return Math.round(rupees * PAISE_PER_RUPEE);
}

export function paiseToRupees(paise: number): number {
  if (!Number.isFinite(paise) || paise < 0) return 0;
  return paise / PAISE_PER_RUPEE;
}

/**
 * Formats a monetary amount stored in paise into Indian Rupee notation:
 * - Crores (>= 1 Cr): ₹1.85 Cr
 * - Lakhs (>= 1 L): ₹85.50 L (or ₹85 L when exact)
 * - Monthly rent / smaller amounts: ₹65,000
 */
export function formatInrFromPaise(
  paise: number,
  options?: { listingType?: ListingType; compact?: boolean }
): string {
  const safePaise = Math.max(0, Math.round(paise || 0));
  const rupees = safePaise / PAISE_PER_RUPEE;
  const suffix = options?.listingType === 'rent' ? ' / mo' : '';

  if (rupees === 0) {
    return '₹0';
  }

  if (rupees >= 10_000_000) {
    const crores = rupees / 10_000_000;
    const formatted = Number.isInteger(crores)
      ? crores.toString()
      : crores.toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
    return `₹${formatted} Cr${suffix}`;
  }

  if (rupees >= 100_000 && options?.compact !== false) {
    const lakhs = rupees / 100_000;
    const formatted = Number.isInteger(lakhs)
      ? lakhs.toString()
      : lakhs.toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
    return `₹${formatted} L${suffix}`;
  }

  return `₹${Math.round(rupees).toLocaleString('en-IN')}${suffix}`;
}

export interface BudgetRangeOption {
  id: string;
  label: string;
  minPaise?: number;
  maxPaise?: number;
}

export const BUY_BUDGET_RANGES: BudgetRangeOption[] = [
  { id: 'any', label: 'Any Budget' },
  { id: 'under_1cr', label: 'Under ₹1 Cr', minPaise: 0, maxPaise: 1 * PAISE_PER_CRORE },
  {
    id: '1cr_3cr',
    label: '₹1 Cr – ₹3 Cr',
    minPaise: 1 * PAISE_PER_CRORE,
    maxPaise: 3 * PAISE_PER_CRORE,
  },
  {
    id: '3cr_6cr',
    label: '₹3 Cr – ₹6 Cr',
    minPaise: 3 * PAISE_PER_CRORE,
    maxPaise: 6 * PAISE_PER_CRORE,
  },
  {
    id: 'above_6cr',
    label: 'Above ₹6 Cr',
    minPaise: 6 * PAISE_PER_CRORE,
  },
];

export const RENT_BUDGET_RANGES: BudgetRangeOption[] = [
  { id: 'any', label: 'Any Budget' },
  {
    id: 'under_50k',
    label: 'Under ₹50,000 / mo',
    minPaise: 0,
    maxPaise: rupeesToPaise(50_000),
  },
  {
    id: '50k_1l',
    label: '₹50,000 – ₹1 L / mo',
    minPaise: rupeesToPaise(50_000),
    maxPaise: 1 * PAISE_PER_LAKH,
  },
  {
    id: '1l_2l',
    label: '₹1 L – ₹2 L / mo',
    minPaise: 1 * PAISE_PER_LAKH,
    maxPaise: 2 * PAISE_PER_LAKH,
  },
  {
    id: 'above_2l',
    label: 'Above ₹2 L / mo',
    minPaise: 2 * PAISE_PER_LAKH,
  },
];

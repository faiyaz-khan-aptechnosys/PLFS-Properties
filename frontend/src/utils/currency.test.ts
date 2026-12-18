import test from 'node:test';
import assert from 'node:assert/strict';
import { formatInrFromPaise, paiseToRupees, rupeesToPaise } from './currency';

test('converts rupees to paise and back accurately', () => {
  assert.equal(rupeesToPaise(500), 50000);
  assert.equal(paiseToRupees(1850000000), 18500000);
});

test('formats paise into Indian Rupee Cr, L, and monthly rent', () => {
  // 1.85 Cr = 1,85,00,000 INR = 1,850,000,000 paise
  assert.equal(formatInrFromPaise(1_850_000_000), '₹1.85 Cr');
  // 85 L = 85,00,000 INR = 850,000,000 paise
  assert.equal(formatInrFromPaise(850_000_000), '₹85 L');
  // 65,000 / mo = 6,500,000 paise
  assert.equal(formatInrFromPaise(6_500_000, { listingType: 'rent' }), '₹65,000 / mo');
  // Zero
  assert.equal(formatInrFromPaise(0), '₹0');
});

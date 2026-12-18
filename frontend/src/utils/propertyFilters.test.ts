import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filterAndSortProperties,
  matchPropertiesToRequirement,
  slugifyPropertyTitle,
} from './propertyFilters';
import type { CustomerRequirement, PropertyRecord } from '../types';

const sampleProps: PropertyRecord[] = [
  {
    id: 'prop-1',
    slug: 'skyline-residences-andheri',
    title: 'Skyline Residences',
    listingType: 'buy',
    category: 'residential',
    propertyType: 'Apartment',
    city: 'Mumbai',
    locality: 'Andheri West',
    zone: 'West Zone',
    address: 'Link Road, Andheri West, Mumbai',
    pricePaise: 1_850_000_000, // 1.85 Cr
    carpetAreaSqFt: 1120,
    bedrooms: 2,
    bathrooms: 2,
    bhkLabel: '2 & 3 BHK',
    possessionLabel: 'Dec 2027',
    possessionStatus: 'New Launch',
    badgeText: 'New Launch',
    isFeatured: true,
    isHotDeal: false,
    verified: true,
    archived: false,
    reraId: 'P51800045123',
    amenities: ['Gym', 'Pool'],
    description: 'Modern tower in Andheri West.',
    images: ['/img1.jpg'],
    agentId: 'agent-1',
    createdAt: '2026-10-01T10:00:00Z',
  },
  {
    id: 'prop-2',
    slug: 'bkc-one-commercial',
    title: 'BKC One Business Hub',
    listingType: 'rent',
    category: 'commercial',
    propertyType: 'Office Space',
    city: 'Mumbai',
    locality: 'Bandra Kurla Complex',
    zone: 'West Zone',
    address: 'G Block, BKC, Mumbai',
    pricePaise: 24_000_000, // 2.4 L/mo
    carpetAreaSqFt: 1850,
    bhkLabel: '1,850 Sq. Ft.',
    possessionLabel: 'Ready Now',
    possessionStatus: 'Ready to Move',
    furnishing: 'Fully Furnished',
    badgeText: 'Verified',
    isFeatured: false,
    isHotDeal: true,
    verified: true,
    archived: false,
    reraId: 'P51800051100',
    amenities: ['Parking', 'Security'],
    description: 'Grade A office.',
    images: ['/img2.jpg'],
    agentId: 'agent-1',
    createdAt: '2026-10-12T10:00:00Z',
  },
  {
    id: 'prop-3',
    slug: 'archived-listing',
    title: 'Old Archived Villa',
    listingType: 'buy',
    category: 'residential',
    propertyType: 'Villa',
    city: 'Mumbai',
    locality: 'Powai',
    zone: 'Central Zone',
    address: 'Powai, Mumbai',
    pricePaise: 4_500_000_000,
    carpetAreaSqFt: 2800,
    bedrooms: 4,
    bathrooms: 4,
    bhkLabel: '4 BHK',
    possessionLabel: 'Ready',
    possessionStatus: 'Ready to Move',
    badgeText: 'Verified',
    isFeatured: false,
    isHotDeal: false,
    verified: true,
    archived: true,
    reraId: 'P51800099999',
    amenities: [],
    description: 'Archived item.',
    images: ['/img3.jpg'],
    agentId: 'agent-1',
    createdAt: '2026-09-01T10:00:00Z',
  },
];

test('excludes archived listings by default and filters by listingType & budget', () => {
  const res = filterAndSortProperties(sampleProps, {
    listingType: 'buy',
    minBudgetPaise: 1_000_000_000,
    maxBudgetPaise: 2_500_000_000,
  });
  assert.equal(res.total, 1);
  assert.equal(res.items[0].id, 'prop-1');
});

test('matches properties to customer requirements accurately', () => {
  const req: CustomerRequirement = {
    id: 'req-1',
    customerId: 'cust-1',
    title: '2 BHK in Andheri',
    listingType: 'buy',
    category: 'residential',
    city: 'Mumbai',
    locality: 'Andheri',
    minBudgetPaise: 1_500_000_000,
    maxBudgetPaise: 2_200_000_000,
    minAreaSqFt: 900,
    bedrooms: 2,
    createdAt: '2026-11-01T00:00:00Z',
  };
  const matches = matchPropertiesToRequirement(sampleProps, req);
  assert.equal(matches.length, 1);
  assert.equal(matches[0].id, 'prop-1');
});

test('generates clean SEO slugs', () => {
  assert.equal(slugifyPropertyTitle('Lodha Exceillus — Andheri West!'), 'lodha-exceillus-andheri-west');
});

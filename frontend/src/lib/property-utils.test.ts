import test from "node:test";
import assert from "node:assert/strict";
import {
  formatINRFromPaise,
  sanitizePublicProperty,
  filterAndSortProperties,
  matchRequirementsToProperties,
  type PropertyRecord,
  type RequirementRecord,
} from "./property-utils";

const sampleProperties: PropertyRecord[] = [
  {
    id: "prop-1",
    slug: "skyline-residences-andheri-west",
    title: "Skyline Residences",
    description: "Luxury 3 BHK tower in Andheri West",
    listingType: "buy",
    category: "residential",
    propertyType: "Apartment",
    city: "Mumbai",
    locality: "Andheri West",
    zone: "West Zone",
    address: "Link Road, Andheri West, Mumbai",
    pricePaise: 1850000000, // ₹1.85 Cr
    carpetAreaSqFt: 1180,
    bedrooms: 3,
    bathrooms: 3,
    bhkLabel: "2 & 3 BHK",
    possessionStatus: "New Launch",
    possessionDate: "Dec 2027",
    verified: true,
    amenities: ["Gym", "Swimming Pool"],
    images: ["/images/property-exterior.jpg"],
    status: "published",
    agentName: "Vikram Mehta",
    agentEmail: "vikram.secret@plfsproperties.com",
    agentPhone: "+91 9820011223",
    createdAt: "2026-11-10T10:00:00.000Z",
  },
  {
    id: "prop-2",
    slug: "bandra-seaface-rental",
    title: "Sea Breeze Suites",
    description: "Furnished sea-facing rental",
    listingType: "rent",
    category: "residential",
    propertyType: "Apartment",
    city: "Mumbai",
    locality: "Bandra West",
    zone: "West Zone",
    address: "Carter Road, Bandra West, Mumbai",
    pricePaise: 9500000, // ₹95,000/mo
    carpetAreaSqFt: 1050,
    bedrooms: 2,
    bathrooms: 2,
    bhkLabel: "2 BHK",
    possessionStatus: "Ready to Move",
    possessionDate: "Immediate",
    furnishing: "Fully Furnished",
    preferredTenant: "Family",
    verified: true,
    amenities: ["Sea View", "Parking"],
    images: ["/images/property-interior.jpg"],
    status: "published",
    agentName: "Neha Kapoor",
    agentEmail: "neha.secret@plfsproperties.com",
    agentPhone: "+91 9820099887",
    createdAt: "2026-11-12T10:00:00.000Z",
  },
  {
    id: "prop-3",
    slug: "archived-listing",
    title: "Archived Tower",
    description: "Should never appear publicly",
    listingType: "buy",
    category: "residential",
    propertyType: "Flat",
    city: "Mumbai",
    locality: "Powai",
    zone: "Central Zone",
    address: "Powai, Mumbai",
    pricePaise: 2500000000,
    carpetAreaSqFt: 1400,
    bhkLabel: "3 BHK",
    possessionStatus: "Ready to Move",
    possessionDate: "Ready",
    verified: true,
    amenities: [],
    images: [],
    status: "archived",
    agentName: "Hidden Agent",
    agentEmail: "hidden@plfsproperties.com",
    agentPhone: "+91 9000000000",
    createdAt: "2026-11-01T10:00:00.000Z",
  },
];

test("formatINRFromPaise converts paise accurately to INR Cr, Lakh, and Monthly", () => {
  assert.equal(formatINRFromPaise(4850000000, "buy"), "₹4.85 Cr");
  assert.equal(formatINRFromPaise(850000000, "buy"), "₹85 L");
  assert.equal(formatINRFromPaise(9500000, "rent"), "₹95,000/mo");
});

test("sanitizePublicProperty never leaks agentEmail or agentPhone", () => {
  const sanitized = sanitizePublicProperty(sampleProperties[0]);
  assert.equal("agentEmail" in sanitized, false);
  assert.equal("agentPhone" in sanitized, false);
  assert.equal(sanitized.agentName, "Vikram Mehta");
});

test("filterAndSortProperties excludes archived listings and respects filters", () => {
  const buyResults = filterAndSortProperties(sampleProperties, {
    listingType: "buy",
  });
  assert.equal(buyResults.total, 1);
  assert.equal(buyResults.items[0].id, "prop-1");

  const rentResults = filterAndSortProperties(sampleProperties, {
    listingType: "rent",
    furnishing: ["Fully Furnished"],
    maxBudgetPaise: 10000000,
  });
  assert.equal(rentResults.total, 1);
  assert.equal(rentResults.items[0].id, "prop-2");
});

test("matchRequirementsToProperties scores matching published properties", () => {
  const req: RequirementRecord = {
    id: "req-1",
    userId: "user-1",
    title: "Need 3 BHK in Andheri",
    listingType: "buy",
    category: "residential",
    city: "Mumbai",
    locality: "Andheri",
    minBudgetPaise: 1500000000,
    maxBudgetPaise: 2200000000,
    minAreaSqFt: 1000,
    createdAt: "2026-11-20T10:00:00.000Z",
  };
  const matches = matchRequirementsToProperties(req, sampleProperties);
  assert.equal(matches.length, 1);
  assert.equal(matches[0].property.id, "prop-1");
  assert.ok(matches[0].score >= 85);
});

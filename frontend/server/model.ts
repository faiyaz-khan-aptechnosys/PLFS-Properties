import mongoose, { Schema } from 'mongoose';
import type { StoredUser, SellInquiryRecord, ContactMessageRecord } from './seedData';
import type { ContactUnlockRecord, CustomerRequirement, PropertyRecord } from '../src/types';

const UserSchema = new Schema<StoredUser>(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    phone: { type: String, required: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['customer', 'agent', 'admin'], required: true },
    approvalStatus: { type: String, enum: ['pending', 'approved', 'rejected', 'suspended'] },
    agencyName: String,
    reraNumber: String,
    city: String,
    unlockCredits: { type: Number, default: 2 },
    subscription: {
      planId: { type: String, enum: ['free', 'premium', 'pro'], default: 'free' },
      planName: { type: String, default: 'Free Access' },
      status: { type: String, enum: ['active', 'expired'], default: 'active' },
      startedAt: String,
      expiresAt: { type: String, default: null },
      pricePaidPaise: { type: Number, default: 0 },
    },
    savedPropertyIds: { type: [String], default: [] },
    createdAt: { type: String, required: true },
  },
  { versionKey: false }
);

const PropertySchema = new Schema<PropertyRecord>(
  {
    id: { type: String, required: true, unique: true, index: true },
    slug: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true },
    listingType: { type: String, enum: ['buy', 'rent'], required: true },
    category: { type: String, enum: ['residential', 'commercial', 'land_plots'], required: true },
    propertyType: { type: String, required: true },
    city: { type: String, required: true },
    locality: { type: String, required: true },
    zone: { type: String, required: true },
    address: { type: String, required: true },
    pricePaise: { type: Number, required: true },
    carpetAreaSqFt: { type: Number, required: true },
    bedrooms: Number,
    bathrooms: Number,
    bhkLabel: { type: String, required: true },
    possessionLabel: { type: String, required: true },
    possessionStatus: { type: String, required: true },
    furnishing: String,
    preferredTenant: String,
    badgeText: { type: String, required: true },
    isFeatured: { type: Boolean, default: false },
    isHotDeal: { type: Boolean, default: false },
    verified: { type: Boolean, default: true },
    archived: { type: Boolean, default: false },
    reraId: { type: String, required: true },
    amenities: { type: [String], default: [] },
    description: { type: String, required: true },
    images: { type: [String], default: [] },
    agentId: { type: String, required: true },
    createdAt: { type: String, required: true },
  },
  { versionKey: false }
);

const RequirementSchema = new Schema<CustomerRequirement>(
  {
    id: { type: String, required: true, unique: true },
    customerId: { type: String, required: true, index: true },
    title: { type: String, required: true },
    listingType: { type: String, enum: ['buy', 'rent'], required: true },
    category: { type: String, enum: ['residential', 'commercial', 'land_plots'], required: true },
    city: { type: String, required: true },
    locality: String,
    minBudgetPaise: Number,
    maxBudgetPaise: Number,
    minAreaSqFt: Number,
    maxAreaSqFt: Number,
    bedrooms: Number,
    notes: String,
    createdAt: { type: String, required: true },
  },
  { versionKey: false }
);

const UnlockSchema = new Schema<ContactUnlockRecord>(
  {
    id: { type: String, required: true, unique: true },
    customerId: { type: String, required: true, index: true },
    customerName: String,
    customerEmail: String,
    propertyId: { type: String, required: true },
    propertyTitle: String,
    propertySlug: String,
    locality: String,
    agentId: { type: String, required: true, index: true },
    agentName: String,
    agentPhone: String,
    agentEmail: String,
    creditsUsed: { type: Number, default: 1 },
    unlockedAt: { type: String, required: true },
  },
  { versionKey: false }
);

const SellInquirySchema = new Schema<SellInquiryRecord>(
  {
    id: { type: String, required: true, unique: true },
    propertyType: String,
    propertyCategory: String,
    location: String,
    expectedPriceRupees: Number,
    bedrooms: String,
    bathrooms: String,
    carpetAreaSqFt: Number,
    ownerName: String,
    mobile: String,
    email: String,
    preferredContact: String,
    message: String,
    createdAt: { type: String, required: true },
  },
  { versionKey: false }
);

const ContactMessageSchema = new Schema<ContactMessageRecord>(
  {
    id: { type: String, required: true, unique: true },
    name: String,
    email: String,
    phone: String,
    message: String,
    createdAt: { type: String, required: true },
  },
  { versionKey: false }
);

const SystemConfigSchema = new Schema<{ key: string; adminCredentialHash: string | null; newsletterEmails: string[] }>(
  {
    key: { type: String, required: true, unique: true },
    adminCredentialHash: { type: String, default: null },
    newsletterEmails: { type: [String], default: [] },
  },
  { versionKey: false }
);

export const UserModel = mongoose.models.PlfsUser || mongoose.model('PlfsUser', UserSchema);
export const PropertyModel = mongoose.models.PlfsProperty || mongoose.model('PlfsProperty', PropertySchema);
export const RequirementModel = mongoose.models.PlfsRequirement || mongoose.model('PlfsRequirement', RequirementSchema);
export const UnlockModel = mongoose.models.PlfsUnlock || mongoose.model('PlfsUnlock', UnlockSchema);
export const SellInquiryModel = mongoose.models.PlfsSellInquiry || mongoose.model('PlfsSellInquiry', SellInquirySchema);
export const ContactMessageModel = mongoose.models.PlfsContactMessage || mongoose.model('PlfsContactMessage', ContactMessageSchema);
export const SystemConfigModel = mongoose.models.PlfsSystemConfig || mongoose.model('PlfsSystemConfig', SystemConfigSchema);

export async function connectMongo(): Promise<boolean> {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    throw new Error('MONGODB_URI is missing in .env.local');
  }

  if (mongoose.connection.readyState === 1) {
    return true;
  }

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
  });

  console.log(`✅ MongoDB connected successfully -> DB: "${mongoose.connection.name}"`);
  return true;
}
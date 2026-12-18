import fs from 'node:fs/promises';
import path from 'node:path';
import { createInitialSeedData, type PlfsStoreData } from './seedData';
import {
  connectMongo,
  ContactMessageModel,
  PropertyModel,
  RequirementModel,
  SellInquiryModel,
  SystemConfigModel,
  UnlockModel,
  UserModel,
} from './model';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_FILE = path.join(DATA_DIR, 'plfs-store.json');

let storeCache: PlfsStoreData | null = null;
let writeQueue: Promise<void> = Promise.resolve();

function stripMongoId<T extends Record<string, unknown>>(doc: T): Omit<T, '_id'> {
  const { _id, ...rest } = doc;
  return rest;
}

export async function getStore(): Promise<PlfsStoreData> {
  if (storeCache) return storeCache;

  const hasMongo = await connectMongo();
  if (hasMongo) {
    const userCount = await UserModel.countDocuments();
    if (userCount === 0) {
      const seed = createInitialSeedData();
      await syncToMongo(seed);
      storeCache = seed;
      return storeCache;
    }

    const [users, properties, requirements, unlocks, sellInquiries, contactMessages, config] =
      await Promise.all([
        UserModel.find().select('-_id').lean(),
        PropertyModel.find().select('-_id').lean(),
        RequirementModel.find().select('-_id').lean(),
        UnlockModel.find().select('-_id').lean(),
        SellInquiryModel.find().select('-_id').lean(),
        ContactMessageModel.find().select('-_id').lean(),
        SystemConfigModel.findOne({ key: 'global' }).select('-_id').lean(),
      ]);

    storeCache = {
      adminCredentialHash: config?.adminCredentialHash ?? null,
      users: users as unknown as PlfsStoreData['users'],
      properties: properties as unknown as PlfsStoreData['properties'],
      requirements: requirements as unknown as PlfsStoreData['requirements'],
      unlocks: unlocks as unknown as PlfsStoreData['unlocks'],
      sellInquiries: sellInquiries as unknown as PlfsStoreData['sellInquiries'],
      contactMessages: contactMessages as unknown as PlfsStoreData['contactMessages'],
      newsletterEmails: config?.newsletterEmails ?? [],
    };
    return storeCache;
  }

  // Fallback to local JSON file if MONGODB_URI is not set
  try {
    const raw = await fs.readFile(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as PlfsStoreData;
    if (parsed && Array.isArray(parsed.properties) && Array.isArray(parsed.users)) {
      storeCache = parsed;
      return storeCache;
    }
  } catch {
    // Seed fresh data
  }

  storeCache = createInitialSeedData();
  await persistStore(storeCache);
  return storeCache;
}

async function syncToMongo(data: PlfsStoreData): Promise<void> {
  await Promise.all([
    SystemConfigModel.updateOne(
      { key: 'global' },
      {
        $set: {
          adminCredentialHash: data.adminCredentialHash,
          newsletterEmails: data.newsletterEmails,
        },
      },
      { upsert: true }
    ),
    ...data.users.map((u) =>
      UserModel.updateOne({ id: u.id }, { $set: stripMongoId(u as unknown as Record<string, unknown>) }, { upsert: true })
    ),
    ...data.properties.map((p) =>
      PropertyModel.updateOne({ id: p.id }, { $set: stripMongoId(p as unknown as Record<string, unknown>) }, { upsert: true })
    ),
    ...data.requirements.map((r) =>
      RequirementModel.updateOne({ id: r.id }, { $set: stripMongoId(r as unknown as Record<string, unknown>) }, { upsert: true })
    ),
    ...data.unlocks.map((u) =>
      UnlockModel.updateOne({ id: u.id }, { $set: stripMongoId(u as unknown as Record<string, unknown>) }, { upsert: true })
    ),
    ...data.sellInquiries.map((s) =>
      SellInquiryModel.updateOne({ id: s.id }, { $set: stripMongoId(s as unknown as Record<string, unknown>) }, { upsert: true })
    ),
    ...data.contactMessages.map((c) =>
      ContactMessageModel.updateOne({ id: c.id }, { $set: stripMongoId(c as unknown as Record<string, unknown>) }, { upsert: true })
    ),
    PropertyModel.deleteMany({ id: { $nin: data.properties.map((p) => p.id) } }),
    RequirementModel.deleteMany({ id: { $nin: data.requirements.map((r) => r.id) } }),
  ]);
}

export function persistStore(data: PlfsStoreData): Promise<void> {
  storeCache = data;
  writeQueue = writeQueue.then(async () => {
    const hasMongo = await connectMongo();
    if (hasMongo) {
      await syncToMongo(data);
      return;
    }
    await fs.mkdir(DATA_DIR, { recursive: true });
    const tempFile = `${STORE_FILE}.${process.pid}.tmp`;
    await fs.writeFile(tempFile, JSON.stringify(data, null, 2), 'utf8');
    await fs.rename(tempFile, STORE_FILE);
  });
  return writeQueue;
}
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';
import type {
  AgentApprovalStatus,
  PropertyRecord,
  PublicPropertyDTO,
  SessionUser,
} from './src/types';
import {
  filterAndSortProperties,
  matchPropertiesToRequirement,
  slugifyPropertyTitle,
} from './src/utils/propertyFilters';
import { rupeesToPaise } from './src/utils/currency';
import {
  clearSessionCookie,
  hashPassword,
  parseCookies,
  SESSION_COOKIE_NAME,
  setSessionCookie,
  signSessionToken,
  verifyMutationOrigin,
  verifyPassword,
  verifySessionToken,
} from './server/auth';
import { SUBSCRIPTION_PLANS, type StoredUser } from './server/seedData';
import { getStore, persistStore } from './server/store';

interface AuthedRequest extends Request {
  currentUser?: StoredUser | null;
  isAdminSession?: boolean;
}

function toSessionUser(user: StoredUser): SessionUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    approvalStatus: user.approvalStatus,
    agencyName: user.agencyName,
    reraNumber: user.reraNumber,
    city: user.city,
    unlockCredits: user.unlockCredits,
    subscription: user.subscription,
    savedPropertyIds: user.savedPropertyIds,
    createdAt: user.createdAt,
  };
}

function buildAdminSessionUser(): SessionUser {
  return {
    id: 'admin-root',
    name: 'PLFS Platform Admin',
    email: process.env.ADMIN_EMAIL || 'admin@plfsproperties.com',
    phone: '+91 98765 43210',
    role: 'admin',
    city: 'Mumbai',
    unlockCredits: 999,
    subscription: {
      planId: 'pro',
      planName: 'Admin Console',
      status: 'active',
      startedAt: new Date().toISOString(),
      expiresAt: null,
      pricePaidPaise: 0,
    },
    savedPropertyIds: [],
    createdAt: new Date().toISOString(),
  };
}

/**
 * Strips private agent contact fields (email & phone) from public property responses.
 * Contact details are revealed ONLY if the logged-in customer has unlocked the property
 * (or if the requester is an admin or the assigned agent).
 */
function toPublicPropertyDTO(
  prop: PropertyRecord,
  users: StoredUser[],
  viewer: StoredUser | null,
  isAdmin: boolean,
  unlocks: { customerId: string; propertyId: string; unlockedAt: string }[]
): PublicPropertyDTO {
  const agentUser = users.find((u) => u.id === prop.agentId);
  const { agentId, ...rest } = prop;

  const unlockRecord = viewer
    ? unlocks.find((u) => u.customerId === viewer.id && u.propertyId === prop.id)
    : undefined;

  const canSeePrivateContact =
    isAdmin || Boolean(unlockRecord) || (viewer?.role === 'agent' && viewer.id === agentId);

  const agentPublic = {
    id: agentUser?.id || agentId,
    name: agentUser?.name || 'PLFS Verified Advisor',
    agencyName: agentUser?.agencyName || 'PLFS Partner Network',
    reraNumber: agentUser?.reraNumber,
    city: agentUser?.city || prop.city,
    verified: agentUser?.approvalStatus === 'approved',
  };

  return {
    ...rest,
    agent: agentPublic,
    isUnlocked: Boolean(unlockRecord) || isAdmin,
    unlockedContact:
      canSeePrivateContact && agentUser
        ? {
            ...agentPublic,
            phone: agentUser.phone,
            email: agentUser.email,
            unlockedAt: unlockRecord?.unlockedAt || new Date().toISOString(),
          }
        : null,
    isSaved: viewer ? viewer.savedPropertyIds.includes(prop.id) : false,
  };
}

async function attachAuth(req: AuthedRequest, _res: Response, next: NextFunction) {
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[SESSION_COOKIE_NAME];
  const payload = verifySessionToken(token);
  if (!payload) {
    req.currentUser = null;
    req.isAdminSession = false;
    next();
    return;
  }
  if (payload.role === 'admin' && payload.userId === 'admin-root') {
    req.currentUser = null;
    req.isAdminSession = true;
    next();
    return;
  }
  const store = await getStore();
  const found = store.users.find((u) => u.id === payload.userId) || null;
  req.currentUser = found;
  req.isAdminSession = found?.role === 'admin';
  next();
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  if (!req.currentUser && !req.isAdminSession) {
    res.status(401).json({ error: 'Authentication required. Please log in.' });
    return;
  }
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  if (!req.isAdminSession) {
    res.status(403).json({ error: 'Administrator access required.' });
    return;
  }
  next();
}

function requireAgent(req: AuthedRequest, res: Response, next: NextFunction) {
  if (!req.currentUser || req.currentUser.role !== 'agent') {
    res.status(403).json({ error: 'Agent account required.' });
    return;
  }
  next();
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));
  app.use('/api', verifyMutationOrigin);
  app.use('/api', attachAuth);

  // ---------------- AUTH ROUTES ----------------

  app.get('/api/auth/me', (req: AuthedRequest, res: Response) => {
    if (req.isAdminSession) {
      res.json({ user: buildAdminSessionUser() });
      return;
    }
    res.json({ user: req.currentUser ? toSessionUser(req.currentUser) : null });
  });

  app.get('/api/auth/admin-status', async (_req: Request, res: Response) => {
    const store = await getStore();
    const hasEnvPasscode = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim());
    const isConfigured = hasEnvPasscode || Boolean(store.adminCredentialHash);
    res.json({ isConfigured, usesEnvPasscode: hasEnvPasscode });
  });

  app.post('/api/auth/admin-claim', async (req: Request, res: Response) => {
    const schema = z.object({
      passcode: z.string().min(8, 'Admin passcode must be at least 8 characters').max(128),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid passcode' });
      return;
    }

    const store = await getStore();
    const envPass = process.env.ADMIN_PASSCODE?.trim();
    if (envPass || store.adminCredentialHash) {
      res.status(409).json({ error: 'Admin passcode is already configured. Please sign in.' });
      return;
    }

    store.adminCredentialHash = hashPassword(parsed.data.passcode);
    await persistStore(store);

    const token = signSessionToken({
      userId: 'admin-root',
      role: 'admin',
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    });
    setSessionCookie(req, res, token, true);
    res.status(201).json({ user: buildAdminSessionUser() });
  });

  app.post('/api/auth/admin-login', async (req: Request, res: Response) => {
    const schema = z.object({
      passcode: z.string().min(1, 'Passcode is required'),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Passcode is required' });
      return;
    }

    const store = await getStore();
    const envPass = process.env.ADMIN_PASSCODE?.trim();
    let valid = false;

    if (envPass) {
      const a = Buffer.from(parsed.data.passcode);
      const b = Buffer.from(envPass);
      valid = a.length === b.length && crypto.timingSafeEqual(a, b);
    } else if (store.adminCredentialHash) {
      valid = verifyPassword(parsed.data.passcode, store.adminCredentialHash);
    } else {
      res.status(400).json({ error: 'Admin passcode has not been set up yet.' });
      return;
    }

    if (!valid) {
      res.status(401).json({ error: 'Invalid administrator passcode' });
      return;
    }

    const token = signSessionToken({
      userId: 'admin-root',
      role: 'admin',
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    });
    setSessionCookie(req, res, token, true);
    res.json({ user: buildAdminSessionUser() });
  });

  app.post('/api/auth/signup', async (req: Request, res: Response) => {
    const schema = z.object({
      name: z.string().trim().min(2, 'Full name is required').max(80),
      email: z.string().trim().email('Valid email address is required'),
      phone: z.string().trim().min(8, 'Valid phone number is required').max(20),
      password: z.string().min(6, 'Password must be at least 6 characters').max(128),
      city: z.string().trim().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid signup input' });
      return;
    }

    const store = await getStore();
    const emailLower = parsed.data.email.toLowerCase();
    if (store.users.some((u) => u.email.toLowerCase() === emailLower)) {
      res.status(409).json({ error: 'An account with this email already exists' });
      return;
    }

    const now = new Date().toISOString();
    const newUser: StoredUser = {
      id: `cust-${crypto.randomUUID().slice(0, 8)}`,
      name: parsed.data.name,
      email: emailLower,
      phone: parsed.data.phone,
      passwordHash: hashPassword(parsed.data.password),
      role: 'customer',
      city: parsed.data.city || 'Mumbai',
      unlockCredits: 2,
      subscription: {
        planId: 'free',
        planName: 'Free Access',
        status: 'active',
        startedAt: now,
        expiresAt: null,
        pricePaidPaise: 0,
      },
      savedPropertyIds: [],
      createdAt: now,
    };

    store.users.push(newUser);
    await persistStore(store);

    const token = signSessionToken({
      userId: newUser.id,
      role: newUser.role,
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    });
    setSessionCookie(req, res, token, true);
    res.status(201).json({ user: toSessionUser(newUser) });
  });

  app.post('/api/auth/agent-register', async (req: Request, res: Response) => {
    const schema = z.object({
      name: z.string().trim().min(2, 'Full name is required').max(80),
      email: z.string().trim().email('Valid email address is required'),
      phone: z.string().trim().min(8, 'Valid mobile number is required').max(20),
      password: z.string().min(6, 'Password must be at least 6 characters').max(128),
      agencyName: z.string().trim().min(2, 'Agency name is required').max(100),
      reraNumber: z.string().trim().min(4, 'RERA ID is required').max(40),
      city: z.string().trim().min(2).max(50).default('Mumbai'),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid registration data' });
      return;
    }

    const store = await getStore();
    const emailLower = parsed.data.email.toLowerCase();
    if (store.users.some((u) => u.email.toLowerCase() === emailLower)) {
      res.status(409).json({ error: 'An account with this email already exists' });
      return;
    }

    const now = new Date().toISOString();
    const newAgent: StoredUser = {
      id: `agent-${crypto.randomUUID().slice(0, 8)}`,
      name: parsed.data.name,
      email: emailLower,
      phone: parsed.data.phone,
      passwordHash: hashPassword(parsed.data.password),
      role: 'agent',
      approvalStatus: 'pending',
      agencyName: parsed.data.agencyName,
      reraNumber: parsed.data.reraNumber,
      city: parsed.data.city,
      unlockCredits: 0,
      subscription: {
        planId: 'free',
        planName: 'Agent Partner',
        status: 'active',
        startedAt: now,
        expiresAt: null,
        pricePaidPaise: 0,
      },
      savedPropertyIds: [],
      createdAt: now,
    };

    store.users.push(newAgent);
    await persistStore(store);

    const token = signSessionToken({
      userId: newAgent.id,
      role: 'agent',
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    });
    setSessionCookie(req, res, token, true);
    res.status(201).json({ user: toSessionUser(newAgent) });
  });

  app.post('/api/auth/login', async (req: Request, res: Response) => {
    const schema = z.object({
      identifier: z.string().trim().min(3, 'Email or mobile number is required'),
      password: z.string().min(1, 'Password is required'),
      remember: z.boolean().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid credentials' });
      return;
    }

    const store = await getStore();
    const idClean = parsed.data.identifier.toLowerCase().replace(/\s+/g, '');
    const user = store.users.find(
      (u) =>
        u.email.toLowerCase() === parsed.data.identifier.toLowerCase() ||
        u.phone.replace(/\s+/g, '') === idClean
    );

    if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email/mobile or password' });
      return;
    }

    const token = signSessionToken({
      userId: user.id,
      role: user.role,
      exp: Date.now() + (parsed.data.remember ? 7 : 1) * 24 * 60 * 60 * 1000,
    });
    setSessionCookie(req, res, token, parsed.data.remember ?? true);
    res.json({ user: toSessionUser(user) });
  });

  // Non-privileged demo quick-signin for preview exploration (strictly customer or agent, never admin)
  app.post('/api/auth/demo-login', async (req: Request, res: Response) => {
    const schema = z.object({
      role: z.enum(['customer', 'agent']),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Demo login supports customer or agent only' });
      return;
    }
    const store = await getStore();
    const user =
      parsed.data.role === 'customer'
        ? store.users.find((u) => u.role === 'customer')
        : store.users.find((u) => u.role === 'agent' && u.approvalStatus === 'approved');

    if (!user) {
      res.status(404).json({ error: 'Demo user not found' });
      return;
    }

    const token = signSessionToken({
      userId: user.id,
      role: user.role,
      exp: Date.now() + 24 * 60 * 60 * 1000,
    });
    setSessionCookie(req, res, token, false);
    res.json({ user: toSessionUser(user) });
  });

  app.post('/api/auth/logout', (req: Request, res: Response) => {
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  // ---------------- PUBLIC SUBSCRIPTION PLANS ----------------

  app.get('/api/plans', (_req: Request, res: Response) => {
    res.json({ plans: SUBSCRIPTION_PLANS });
  });

  // ---------------- PUBLIC PROPERTY ROUTES ----------------

  app.get('/api/properties', async (req: AuthedRequest, res: Response) => {
    const store = await getStore();
    const q = req.query;

    const toNum = (v: unknown) => {
      if (typeof v !== 'string' || !v.trim()) return undefined;
      const n = Number(v);
      return Number.isFinite(n) ? n : undefined;
    };

    const toStrArr = (v: unknown) => {
      if (typeof v !== 'string' || !v.trim()) return undefined;
      return v
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    };

    const toNumArr = (v: unknown) => {
      const arr = toStrArr(v);
      if (!arr) return undefined;
      const nums = arr.map((s) => Number(s)).filter((n) => Number.isFinite(n));
      return nums.length ? nums : undefined;
    };

    let source = store.properties;
    if (q.featured === 'true') {
      source = source.filter((p) => p.isFeatured);
    }
    if (q.hotDeal === 'true') {
      source = source.filter((p) => p.isHotDeal);
    }

    const result = filterAndSortProperties(source, {
      listingType: (q.listingType as 'buy' | 'rent' | 'all') || 'all',
      category: (q.category as 'residential' | 'commercial' | 'land_plots' | 'all') || 'all',
      propertyTypes: toStrArr(q.propertyType),
      city: typeof q.city === 'string' ? q.city : undefined,
      locality: typeof q.locality === 'string' ? q.locality : undefined,
      zone: typeof q.zone === 'string' ? (q.zone as PropertyRecord['zone']) : undefined,
      minBudgetPaise: toNum(q.minBudget),
      maxBudgetPaise: toNum(q.maxBudget),
      minAreaSqFt: toNum(q.minArea),
      maxAreaSqFt: toNum(q.maxArea),
      bedrooms: toNumArr(q.bedrooms),
      possessionStatuses: toStrArr(q.possessionStatus) as NonNullable<PropertyRecord['possessionStatus']>[],
      furnishings: toStrArr(q.furnishing) as NonNullable<PropertyRecord['furnishing']>[],
      preferredTenant:
        typeof q.preferredTenant === 'string'
          ? (q.preferredTenant as PropertyRecord['preferredTenant'])
          : undefined,
      q: typeof q.q === 'string' ? q.q : undefined,
      sort: (q.sort as 'newest' | 'price_asc' | 'price_desc' | 'area_desc') || 'newest',
      page: toNum(q.page) ?? 1,
      limit: toNum(q.limit) ?? 12,
    });

    res.json({
      items: result.items.map((prop) =>
        toPublicPropertyDTO(prop, store.users, req.currentUser || null, Boolean(req.isAdminSession), store.unlocks)
      ),
      total: result.total,
      page: result.page,
      totalPages: result.totalPages,
    });
  });

  app.get('/api/properties/:id', async (req: AuthedRequest, res: Response) => {
    const store = await getStore();
    const key = req.params.id;
    const prop = store.properties.find(
      (p) => !p.archived && (p.id === key || p.slug === key)
    );
    if (!prop) {
      res.status(404).json({ error: 'Property not found' });
      return;
    }

    res.json({
      property: toPublicPropertyDTO(
        prop,
        store.users,
        req.currentUser || null,
        Boolean(req.isAdminSession),
        store.unlocks
      ),
    });
  });

  app.post('/api/properties/:id/unlock', requireAuth, async (req: AuthedRequest, res: Response) => {
    if (!req.currentUser || req.currentUser.role !== 'customer') {
      res.status(403).json({ error: 'Customer login required to unlock agent contact' });
      return;
    }

    const store = await getStore();
    const key = req.params.id;
    const prop = store.properties.find(
      (p) => !p.archived && (p.id === key || p.slug === key)
    );
    if (!prop) {
      res.status(404).json({ error: 'Property not found' });
      return;
    }

    const user = store.users.find((u) => u.id === req.currentUser!.id);
    if (!user) {
      res.status(401).json({ error: 'User session invalid' });
      return;
    }

    const existing = store.unlocks.find(
      (u) => u.customerId === user.id && u.propertyId === prop.id
    );
    if (existing) {
      res.json({
        alreadyUnlocked: true,
        unlockCredits: user.unlockCredits,
        contact: {
          id: existing.agentId,
          name: existing.agentName,
          phone: existing.agentPhone,
          email: existing.agentEmail,
          unlockedAt: existing.unlockedAt,
        },
      });
      return;
    }

    if (user.unlockCredits <= 0) {
      res.status(402).json({
        error: 'No contact unlock credits remaining. Upgrade to Premium Plan to receive 12 unlock credits.',
      });
      return;
    }

    const agent = store.users.find((u) => u.id === prop.agentId);
    if (!agent) {
      res.status(404).json({ error: 'Assigned agent not found' });
      return;
    }

    user.unlockCredits -= 1;
    const record = {
      id: `unlock-${crypto.randomUUID().slice(0, 8)}`,
      customerId: user.id,
      customerName: user.name,
      customerEmail: user.email,
      propertyId: prop.id,
      propertyTitle: prop.title,
      propertySlug: prop.slug,
      locality: `${prop.locality}, ${prop.city}`,
      agentId: agent.id,
      agentName: agent.name,
      agentPhone: agent.phone,
      agentEmail: agent.email,
      creditsUsed: 1,
      unlockedAt: new Date().toISOString(),
    };
    store.unlocks.unshift(record);
    await persistStore(store);

    res.json({
      alreadyUnlocked: false,
      unlockCredits: user.unlockCredits,
      contact: {
        id: agent.id,
        name: agent.name,
        agencyName: agent.agencyName || 'PLFS Partner Network',
        reraNumber: agent.reraNumber,
        city: agent.city || prop.city,
        verified: agent.approvalStatus === 'approved',
        phone: agent.phone,
        email: agent.email,
        unlockedAt: record.unlockedAt,
      },
    });
  });

  app.post('/api/properties/:id/save', requireAuth, async (req: AuthedRequest, res: Response) => {
    if (!req.currentUser || req.currentUser.role !== 'customer') {
      res.status(403).json({ error: 'Customer account required to save properties' });
      return;
    }
    const store = await getStore();
    const user = store.users.find((u) => u.id === req.currentUser!.id);
    if (!user) {
      res.status(401).json({ error: 'User not found' });
      return;
    }
    const prop = store.properties.find(
      (p) => !p.archived && (p.id === req.params.id || p.slug === req.params.id)
    );
    if (!prop) {
      res.status(404).json({ error: 'Property not found' });
      return;
    }

    const idx = user.savedPropertyIds.indexOf(prop.id);
    let saved = false;
    if (idx >= 0) {
      user.savedPropertyIds.splice(idx, 1);
      saved = false;
    } else {
      if (user.subscription.planId === 'free' && user.savedPropertyIds.length >= 3) {
        res.status(402).json({
          error: 'Free Access allows saving up to 3 properties. Upgrade to Premium for unlimited saves.',
        });
        return;
      }
      user.savedPropertyIds.push(prop.id);
      saved = true;
    }
    await persistStore(store);
    res.json({ saved, savedPropertyIds: user.savedPropertyIds });
  });

  // ---------------- CUSTOMER REQUIREMENTS & DASHBOARD ----------------

  app.get('/api/requirements', requireAuth, async (req: AuthedRequest, res: Response) => {
    if (!req.currentUser) {
      res.json({ requirements: [], matchedByRequirement: {} });
      return;
    }
    const store = await getStore();
    const userReqs = store.requirements.filter((r) => r.customerId === req.currentUser!.id);
    const activeProps = store.properties.filter((p) => !p.archived);

    const matchedByRequirement: Record<string, PublicPropertyDTO[]> = {};
    for (const r of userReqs) {
      matchedByRequirement[r.id] = matchPropertiesToRequirement(activeProps, r).map((p) =>
        toPublicPropertyDTO(p, store.users, req.currentUser!, false, store.unlocks)
      );
    }

    res.json({ requirements: userReqs, matchedByRequirement });
  });

  app.post('/api/requirements', requireAuth, async (req: AuthedRequest, res: Response) => {
    if (!req.currentUser || req.currentUser.role !== 'customer') {
      res.status(403).json({ error: 'Customer account required' });
      return;
    }
    const schema = z.object({
      title: z.string().trim().min(3, 'Requirement title is required').max(100),
      listingType: z.enum(['buy', 'rent']),
      category: z.enum(['residential', 'commercial', 'land_plots']),
      city: z.string().trim().min(2).max(50).default('Mumbai'),
      locality: z.string().trim().optional(),
      minBudgetRupees: z.number().nonnegative().optional(),
      maxBudgetRupees: z.number().positive().optional(),
      minAreaSqFt: z.number().nonnegative().optional(),
      maxAreaSqFt: z.number().positive().optional(),
      bedrooms: z.number().int().positive().optional(),
      notes: z.string().trim().max(400).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid requirement' });
      return;
    }

    const store = await getStore();
    const newReq = {
      id: `req-${crypto.randomUUID().slice(0, 8)}`,
      customerId: req.currentUser.id,
      title: parsed.data.title,
      listingType: parsed.data.listingType,
      category: parsed.data.category,
      city: parsed.data.city,
      locality: parsed.data.locality || undefined,
      minBudgetPaise: parsed.data.minBudgetRupees ? rupeesToPaise(parsed.data.minBudgetRupees) : undefined,
      maxBudgetPaise: parsed.data.maxBudgetRupees ? rupeesToPaise(parsed.data.maxBudgetRupees) : undefined,
      minAreaSqFt: parsed.data.minAreaSqFt || undefined,
      maxAreaSqFt: parsed.data.maxAreaSqFt || undefined,
      bedrooms: parsed.data.bedrooms || undefined,
      notes: parsed.data.notes || undefined,
      createdAt: new Date().toISOString(),
    };
    store.requirements.unshift(newReq);
    await persistStore(store);

    const matches = matchPropertiesToRequirement(store.properties, newReq).map((p) =>
      toPublicPropertyDTO(p, store.users, req.currentUser!, false, store.unlocks)
    );
    res.status(201).json({ requirement: newReq, matches });
  });

  app.delete('/api/requirements/:id', requireAuth, async (req: AuthedRequest, res: Response) => {
    if (!req.currentUser) {
      res.status(403).json({ error: 'Customer account required' });
      return;
    }
    const store = await getStore();
    const idx = store.requirements.findIndex(
      (r) => r.id === req.params.id && r.customerId === req.currentUser!.id
    );
    if (idx === -1) {
      res.status(404).json({ error: 'Requirement not found' });
      return;
    }
    store.requirements.splice(idx, 1);
    await persistStore(store);
    res.json({ ok: true });
  });

  app.get('/api/customer/dashboard', requireAuth, async (req: AuthedRequest, res: Response) => {
    if (!req.currentUser || req.currentUser.role !== 'customer') {
      res.status(403).json({ error: 'Customer account required' });
      return;
    }
    const store = await getStore();
    const user = store.users.find((u) => u.id === req.currentUser!.id)!;
    const savedProperties = store.properties
      .filter((p) => !p.archived && user.savedPropertyIds.includes(p.id))
      .map((p) => toPublicPropertyDTO(p, store.users, user, false, store.unlocks));

    const requirements = store.requirements.filter((r) => r.customerId === user.id);
    const activeProps = store.properties.filter((p) => !p.archived);
    const matchedMap = new Map<string, PublicPropertyDTO>();
    for (const r of requirements) {
      for (const p of matchPropertiesToRequirement(activeProps, r)) {
        if (!matchedMap.has(p.id)) {
          matchedMap.set(p.id, toPublicPropertyDTO(p, store.users, user, false, store.unlocks));
        }
      }
    }

    const unlockHistory = store.unlocks.filter((u) => u.customerId === user.id);

    res.json({
      profile: toSessionUser(user),
      savedProperties,
      requirements,
      matchingProperties: Array.from(matchedMap.values()),
      unlockHistory,
      plans: SUBSCRIPTION_PLANS,
    });
  });

  app.post('/api/customer/subscription', requireAuth, async (req: AuthedRequest, res: Response) => {
    if (!req.currentUser || req.currentUser.role !== 'customer') {
      res.status(403).json({ error: 'Customer login required' });
      return;
    }
    const schema = z.object({
      planId: z.enum(['free', 'premium', 'pro']),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid subscription plan' });
      return;
    }

    const plan = SUBSCRIPTION_PLANS.find((p) => p.id === parsed.data.planId);
    if (!plan) {
      res.status(404).json({ error: 'Plan not found' });
      return;
    }

    const store = await getStore();
    const user = store.users.find((u) => u.id === req.currentUser!.id);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const now = new Date();
    const expires =
      plan.id === 'free'
        ? null
        : new Date(now.getTime() + plan.validityDays * 24 * 60 * 60 * 1000).toISOString();

    user.subscription = {
      planId: plan.id,
      planName: plan.name,
      status: 'active',
      startedAt: now.toISOString(),
      expiresAt: expires,
      pricePaidPaise: plan.pricePaise,
    };
    user.unlockCredits += plan.unlockCreditsIncluded;
    await persistStore(store);

    res.json({ user: toSessionUser(user), plan });
  });

  // ---------------- AGENT ROUTES ----------------

  app.get('/api/agent/dashboard', requireAuth, requireAgent, async (req: AuthedRequest, res: Response) => {
    const store = await getStore();
    const agent = store.users.find((u) => u.id === req.currentUser!.id)!;
    const assignedProperties = store.properties
      .filter((p) => p.agentId === agent.id)
      .map((p) => toPublicPropertyDTO(p, store.users, agent, false, store.unlocks));

    const unlockCount = store.unlocks.filter((u) => u.agentId === agent.id).length;
    res.json({
      agent: toSessionUser(agent),
      assignedProperties,
      unlockCount,
    });
  });

  app.post('/api/agent/properties', requireAuth, requireAgent, async (req: AuthedRequest, res: Response) => {
    const agent = req.currentUser!;
    if (agent.approvalStatus !== 'approved') {
      res.status(403).json({
        error: 'Your agent account is pending admin approval. Approved agents can publish listings.',
      });
      return;
    }

    const schema = z.object({
      title: z.string().trim().min(3).max(120),
      listingType: z.enum(['buy', 'rent']),
      category: z.enum(['residential', 'commercial', 'land_plots']),
      propertyType: z.string().trim().min(2),
      city: z.string().trim().min(2).default('Mumbai'),
      locality: z.string().trim().min(2),
      zone: z.enum(['West Zone', 'South Zone', 'Central Zone', 'East Zone', 'North Zone']),
      address: z.string().trim().min(4),
      priceRupees: z.number().positive(),
      carpetAreaSqFt: z.number().positive(),
      bedrooms: z.number().int().nonnegative().optional(),
      bathrooms: z.number().int().nonnegative().optional(),
      possessionStatus: z.enum(['New Launch', 'Ready to Move', 'Under Construction']),
      possessionLabel: z.string().trim().default('Dec 2027'),
      furnishing: z.enum(['Fully Furnished', 'Semi Furnished', 'Unfurnished']).optional(),
      reraId: z.string().trim().default('P51800059999'),
      description: z.string().trim().min(10).max(1000),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid property details' });
      return;
    }

    const store = await getStore();
    const id = `prop-${crypto.randomUUID().slice(0, 8)}`;
    const d = parsed.data;
    const defaultImg =
      d.category === 'commercial'
        ? '/src/assets/images/prop_commercial_office_1795609841305.jpg'
        : d.category === 'land_plots'
          ? '/src/assets/images/prop_plot_villa_1795609841209.jpg'
          : '/src/assets/images/prop_apartment_exterior_1795609839689.jpg';

    const newProp: PropertyRecord = {
      id,
      slug: slugifyPropertyTitle(d.title, id),
      title: d.title,
      listingType: d.listingType,
      category: d.category,
      propertyType: d.propertyType as PropertyRecord['propertyType'],
      city: d.city,
      locality: d.locality,
      zone: d.zone,
      address: d.address,
      pricePaise: rupeesToPaise(d.priceRupees),
      carpetAreaSqFt: d.carpetAreaSqFt,
      bedrooms: d.bedrooms || undefined,
      bathrooms: d.bathrooms || undefined,
      bhkLabel: d.bedrooms ? `${d.bedrooms} BHK` : `${d.carpetAreaSqFt.toLocaleString('en-IN')} Sq. Ft.`,
      possessionLabel: d.possessionLabel,
      possessionStatus: d.possessionStatus,
      furnishing: d.furnishing,
      badgeText: d.possessionStatus,
      isFeatured: false,
      isHotDeal: false,
      verified: true,
      archived: false,
      reraId: d.reraId,
      amenities: ['24x7 Security', 'Verified Documentation'],
      description: d.description,
      images: [defaultImg],
      agentId: agent.id,
      createdAt: new Date().toISOString(),
    };

    store.properties.unshift(newProp);
    await persistStore(store);
    res.status(201).json({
      property: toPublicPropertyDTO(newProp, store.users, agent, false, store.unlocks),
    });
  });

  // ---------------- ADMIN ROUTES ----------------

  app.get('/api/admin/overview', requireAuth, requireAdmin, async (_req: AuthedRequest, res: Response) => {
    const store = await getStore();
    const customers = store.users.filter((u) => u.role === 'customer');
    const agents = store.users.filter((u) => u.role === 'agent');
    const activeListings = store.properties.filter((p) => !p.archived);
    const archivedListings = store.properties.filter((p) => p.archived);
    const paidSubscriptions = customers.filter((c) => c.subscription.planId !== 'free');
    const subscriptionRevenuePaise = paidSubscriptions.reduce(
      (sum, c) => sum + (c.subscription.pricePaidPaise || 0),
      0
    );

    res.json({
      stats: {
        totalProperties: store.properties.length,
        activeListings: activeListings.length,
        archivedListings: archivedListings.length,
        totalAgents: agents.length,
        pendingAgents: agents.filter((a) => a.approvalStatus === 'pending').length,
        approvedAgents: agents.filter((a) => a.approvalStatus === 'approved').length,
        totalCustomers: customers.length,
        activePaidSubscriptions: paidSubscriptions.length,
        totalUnlocks: store.unlocks.length,
        subscriptionRevenuePaise,
      },
      unlocks: store.unlocks,
      customers: customers.map(toSessionUser),
      sellInquiries: store.sellInquiries,
      contactMessages: store.contactMessages,
    });
  });

  app.get('/api/admin/properties', requireAuth, requireAdmin, async (_req: AuthedRequest, res: Response) => {
    const store = await getStore();
    res.json({
      properties: store.properties.map((p) =>
        toPublicPropertyDTO(p, store.users, null, true, store.unlocks)
      ),
    });
  });

  app.post('/api/admin/properties', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
    const schema = z.object({
      title: z.string().trim().min(3).max(120),
      listingType: z.enum(['buy', 'rent']),
      category: z.enum(['residential', 'commercial', 'land_plots']),
      propertyType: z.string().trim().min(2),
      city: z.string().trim().default('Mumbai'),
      locality: z.string().trim().min(2),
      zone: z.enum(['West Zone', 'South Zone', 'Central Zone', 'East Zone', 'North Zone']),
      address: z.string().trim().min(3),
      priceRupees: z.number().positive(),
      carpetAreaSqFt: z.number().positive(),
      bedrooms: z.number().int().nonnegative().optional(),
      possessionStatus: z.enum(['New Launch', 'Ready to Move', 'Under Construction']),
      possessionLabel: z.string().trim().default('Dec 2027'),
      agentId: z.string().trim().optional(),
      description: z.string().trim().min(5).max(1000),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid property payload' });
      return;
    }

    const store = await getStore();
    const d = parsed.data;
    const assignedAgent =
      store.users.find((u) => u.id === d.agentId && u.role === 'agent') ||
      store.users.find((u) => u.role === 'agent' && u.approvalStatus === 'approved');

    const id = `prop-${crypto.randomUUID().slice(0, 8)}`;
    const defaultImg =
      d.category === 'commercial'
        ? '/src/assets/images/prop_commercial_office_1795609841305.jpg'
        : d.category === 'land_plots'
          ? '/src/assets/images/prop_plot_villa_1795609841209.jpg'
          : '/src/assets/images/prop_living_interior_1795609840343.jpg';

    const created: PropertyRecord = {
      id,
      slug: slugifyPropertyTitle(d.title, id),
      title: d.title,
      listingType: d.listingType,
      category: d.category,
      propertyType: d.propertyType as PropertyRecord['propertyType'],
      city: d.city,
      locality: d.locality,
      zone: d.zone,
      address: d.address,
      pricePaise: rupeesToPaise(d.priceRupees),
      carpetAreaSqFt: d.carpetAreaSqFt,
      bedrooms: d.bedrooms || undefined,
      bhkLabel: d.bedrooms ? `${d.bedrooms} BHK` : `${d.carpetAreaSqFt.toLocaleString('en-IN')} Sq. Ft.`,
      possessionLabel: d.possessionLabel,
      possessionStatus: d.possessionStatus,
      badgeText: 'Verified',
      isFeatured: false,
      isHotDeal: false,
      verified: true,
      archived: false,
      reraId: 'P51800059001',
      amenities: ['RERA Verified', '24x7 Security', 'Covered Parking'],
      description: d.description,
      images: [defaultImg],
      agentId: assignedAgent?.id || 'agent-1',
      createdAt: new Date().toISOString(),
    };

    store.properties.unshift(created);
    await persistStore(store);
    res.status(201).json({
      property: toPublicPropertyDTO(created, store.users, null, true, store.unlocks),
    });
  });

  app.patch('/api/admin/properties/:id', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
    const schema = z.object({
      archived: z.boolean().optional(),
      verified: z.boolean().optional(),
      isFeatured: z.boolean().optional(),
      isHotDeal: z.boolean().optional(),
      title: z.string().trim().min(3).max(120).optional(),
      priceRupees: z.number().positive().optional(),
      agentId: z.string().trim().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid property update' });
      return;
    }

    const store = await getStore();
    const prop = store.properties.find((p) => p.id === req.params.id);
    if (!prop) {
      res.status(404).json({ error: 'Property not found' });
      return;
    }

    const d = parsed.data;
    if (typeof d.archived === 'boolean') prop.archived = d.archived;
    if (typeof d.verified === 'boolean') prop.verified = d.verified;
    if (typeof d.isFeatured === 'boolean') prop.isFeatured = d.isFeatured;
    if (typeof d.isHotDeal === 'boolean') prop.isHotDeal = d.isHotDeal;
    if (d.title) prop.title = d.title;
    if (typeof d.priceRupees === 'number') prop.pricePaise = rupeesToPaise(d.priceRupees);
    if (d.agentId) prop.agentId = d.agentId;

    await persistStore(store);
    res.json({
      property: toPublicPropertyDTO(prop, store.users, null, true, store.unlocks),
    });
  });

  app.delete('/api/admin/properties/:id', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
    const store = await getStore();
    const idx = store.properties.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Property not found' });
      return;
    }
    store.properties.splice(idx, 1);
    await persistStore(store);
    res.json({ ok: true });
  });

  app.get('/api/admin/agents', requireAuth, requireAdmin, async (_req: AuthedRequest, res: Response) => {
    const store = await getStore();
    const agents = store.users.filter((u) => u.role === 'agent').map(toSessionUser);
    res.json({ agents });
  });

  app.patch('/api/admin/agents/:id', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
    const schema = z.object({
      approvalStatus: z.enum(['pending', 'approved', 'rejected', 'suspended']),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid approval status' });
      return;
    }

    const store = await getStore();
    const agent = store.users.find((u) => u.id === req.params.id && u.role === 'agent');
    if (!agent) {
      res.status(404).json({ error: 'Agent not found' });
      return;
    }
    agent.approvalStatus = parsed.data.approvalStatus as AgentApprovalStatus;
    await persistStore(store);
    res.json({ agent: toSessionUser(agent) });
  });

  app.patch('/api/admin/customers/:id', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
    const schema = z.object({
      unlockCredits: z.number().int().min(0).max(500).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid credit adjustment' });
      return;
    }
    const store = await getStore();
    const customer = store.users.find((u) => u.id === req.params.id && u.role === 'customer');
    if (!customer) {
      res.status(404).json({ error: 'Customer not found' });
      return;
    }
    if (typeof parsed.data.unlockCredits === 'number') {
      customer.unlockCredits = parsed.data.unlockCredits;
    }
    await persistStore(store);
    res.json({ customer: toSessionUser(customer) });
  });

  // ---------------- PUBLIC INQUIRY / SELL / NEWSLETTER ROUTES ----------------

  app.post('/api/sell-inquiries', async (req: Request, res: Response) => {
    const schema = z.object({
      propertyType: z.string().trim().min(2, 'Select property type'),
      propertyCategory: z.string().trim().min(2, 'Select property category'),
      location: z.string().trim().min(2, 'Enter property location'),
      expectedPriceRupees: z.number().positive('Enter expected price'),
      bedrooms: z.string().trim().default('2 BHK'),
      bathrooms: z.string().trim().default('2'),
      carpetAreaSqFt: z.number().positive('Enter carpet area'),
      ownerName: z.string().trim().min(2, 'Enter your name'),
      mobile: z.string().trim().min(8, 'Enter valid mobile number'),
      email: z.string().trim().email('Enter valid email address'),
      preferredContact: z.enum(['Call', 'WhatsApp', 'Email']),
      message: z.string().trim().max(800).optional().default(''),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Please complete all required fields' });
      return;
    }

    const store = await getStore();
    const record = {
      id: `sell-${crypto.randomUUID().slice(0, 8)}`,
      ...parsed.data,
      createdAt: new Date().toISOString(),
    };
    store.sellInquiries.unshift(record);
    await persistStore(store);
    res.status(201).json({ inquiry: record });
  });

  app.post('/api/contact', async (req: Request, res: Response) => {
    const schema = z.object({
      name: z.string().trim().min(2, 'Full name is required'),
      email: z.string().trim().email('Valid email address is required'),
      phone: z.string().trim().min(8, 'Valid mobile number is required'),
      message: z.string().trim().min(5, 'Please enter your message'),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Please fill in all fields' });
      return;
    }
    const store = await getStore();
    const record = {
      id: `msg-${crypto.randomUUID().slice(0, 8)}`,
      ...parsed.data,
      createdAt: new Date().toISOString(),
    };
    store.contactMessages.unshift(record);
    await persistStore(store);
    res.status(201).json({ message: record });
  });

  app.post('/api/newsletter', async (req: Request, res: Response) => {
    const schema = z.object({
      email: z.string().trim().email('Enter a valid email address'),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Valid email required' });
      return;
    }
    const store = await getStore();
    const emailLower = parsed.data.email.toLowerCase();
    if (!store.newsletterEmails.includes(emailLower)) {
      store.newsletterEmails.push(emailLower);
      await persistStore(store);
    }
    res.status(201).json({ subscribed: true, email: emailLower });
  });

  // ---------------- SEO: SITEMAP & ROBOTS ----------------

  app.get('/robots.txt', (req: Request, res: Response) => {
    const baseUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    res.type('text/plain').send(
      `User-agent: *\nAllow: /\nDisallow: /dashboard/\nSitemap: ${baseUrl}/sitemap.xml\n`
    );
  });

  app.get('/sitemap.xml', async (req: Request, res: Response) => {
    const baseUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    const store = await getStore();
    const staticRoutes = [
      '/',
      '/buy',
      '/rent',
      '/commercial',
      '/residential',
      '/land-plots',
      '/properties',
      '/sell-property',
      '/about',
      '/contact',
    ];
    const propertyRoutes = store.properties
      .filter((p) => !p.archived)
      .map((p) => `/properties/${p.slug}`);

    const urls = [...staticRoutes, ...propertyRoutes]
      .map(
        (u) =>
          `  <url>\n    <loc>${baseUrl}${u}</loc>\n    <changefreq>weekly</changefreq>\n  </url>`
      )
      .join('\n');

    res
      .type('application/xml')
      .send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`);
  });

  // ---------------- VITE / STATIC SERVING ----------------

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found');
      }
    });
  }

  const PORT = Number(process.env.PORT) || 3001;

app.listen(PORT, '0.0.0.0', () => {
  console.log(`PLFS Properties frontend running on http://localhost:${PORT}`);
});
}

startServer().catch((err) => {
  console.error('Failed to start PLFS Properties server:', err);
  process.exit(1);
});

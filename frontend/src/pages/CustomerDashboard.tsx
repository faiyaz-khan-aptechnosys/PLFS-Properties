import React, { useCallback, useEffect, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  KeyRound,
  Plus,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import type {
  ContactUnlockRecord,
  CustomerRequirement,
  PublicPropertyDTO,
  SessionUser,
  SubscriptionPlan,
} from '../types';
import { apiRequest } from '../utils/api';
import { formatInrFromPaise } from '../utils/currency';
import { usePageSeo } from '../utils/seo';
import { useAuth } from '../context/AuthContext';
import { PropertyCard } from '../components/PropertyCard';

type CustomerTab = 'overview' | 'requirements' | 'saved' | 'subscription' | 'unlocks';

interface DashboardResponse {
  profile: SessionUser;
  savedProperties: PublicPropertyDTO[];
  requirements: CustomerRequirement[];
  matchingProperties: PublicPropertyDTO[];
  unlockHistory: ContactUnlockRecord[];
  plans: SubscriptionPlan[];
}

export function CustomerDashboard({ navigate }: { navigate: (path: string) => void }) {
  usePageSeo({
    title: 'Customer Dashboard | PLFS Properties',
    description: 'Manage your property requirements, saved listings, subscription plan, and unlocked agent contacts.',
    canonicalPath: '/dashboard/customer',
  });

  const { user, openAuthModal, refreshUser, notify } = useAuth();
  const [tab, setTab] = useState<CustomerTab>('overview');
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);

  // New requirement form
  const [reqTitle, setReqTitle] = useState('');
  const [reqListing, setReqListing] = useState<'buy' | 'rent'>('buy');
  const [reqCategory, setReqCategory] = useState<'residential' | 'commercial' | 'land_plots'>('residential');
  const [reqLocality, setReqLocality] = useState('');
  const [reqMinBudget, setReqMinBudget] = useState('0');
  const [reqMaxBudget, setReqMaxBudget] = useState('');
  const [reqMinArea, setReqMinArea] = useState('');
  const [reqMaxArea, setReqMaxArea] = useState('');
  const [reqBedrooms, setReqBedrooms] = useState('');
  const [creatingReq, setCreatingReq] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<DashboardResponse>('/api/customer/dashboard');
      setData(res);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to load dashboard', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    if (user?.role === 'customer') {
      loadDashboard();
    } else {
      setLoading(false);
    }
  }, [user, loadDashboard]);

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-3xl font-bold text-[#0B4F28]">Customer Dashboard</h1>
        <p className="text-sm text-neutral-600">
          Please sign in with your customer account to view saved properties, requirements, and contact unlock credits.
        </p>
        <button
          type="button"
          onClick={() => openAuthModal('login')}
          className="px-6 py-2.5 rounded-md bg-[#0B4F28] text-white text-sm font-semibold cursor-pointer"
        >
          Sign In / Register
        </button>
      </div>
    );
  }

  if (user.role !== 'customer') {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-3xl font-bold text-[#0B4F28]">Switch to Customer View</h1>
        <p className="text-sm text-neutral-600">
          You are currently signed in as <span className="font-semibold capitalize">{user.role}</span>.
        </p>
        <button
          type="button"
          onClick={() => navigate(user.role === 'admin' ? '/dashboard/admin' : '/dashboard/agent')}
          className="px-6 py-2.5 rounded-md bg-[#0B4F28] text-white text-sm font-semibold cursor-pointer"
        >
          Go to {user.role === 'admin' ? 'Admin' : 'Agent'} Console
        </button>
      </div>
    );
  }

  const handleCreateRequirement = async (e: React.FormEvent) => {
    e.preventDefault();

    const minBudget = Number(reqMinBudget);
    const maxBudget = Number(reqMaxBudget);
    const minArea = Number(reqMinArea);
    const maxArea = Number(reqMaxArea);

    if (!reqTitle.trim() || reqTitle.trim().length < 3) {
      notify('Please enter a requirement title with at least 3 characters.', 'error');
      return;
    }

    if (
      !Number.isFinite(minBudget) ||
      !Number.isFinite(maxBudget) ||
      !Number.isFinite(minArea) ||
      !Number.isFinite(maxArea) ||
      minBudget < 0 ||
      maxBudget <= 0 ||
      minBudget > maxBudget ||
      minArea <= 0 ||
      maxArea <= 0 ||
      minArea > maxArea
    ) {
      notify('Please enter valid minimum and maximum budget and area values.', 'error');
      return;
    }

    setCreatingReq(true);

    try {
      await apiRequest('/api/requirements', {
        method: 'POST',
        body: JSON.stringify({
          title: reqTitle.trim(),
          listingType: reqListing,
          category: reqCategory,
          city: 'Mumbai',
          locality: reqLocality.trim() || undefined,
          minBudgetPaise: Math.round(minBudget * 100),
          maxBudgetPaise: Math.round(maxBudget * 100),
          minAreaSqFt: minArea,
          maxAreaSqFt: maxArea,
          bedrooms: reqBedrooms ? Number(reqBedrooms) : undefined,
        }),
      });

      setReqTitle('');
      setReqLocality('');
      setReqMinBudget('0');
      setReqMaxBudget('');
      setReqMinArea('');
      setReqMaxArea('');
      setReqBedrooms('');

      await loadDashboard();
      notify('Requirement saved successfully!');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save requirement', 'error');
    } finally {
      setCreatingReq(false);
    }
  };

  const handleDeleteReq = async (id: string) => {
    try {
      await apiRequest(`/api/requirements/${id}`, { method: 'DELETE' });
      await loadDashboard();
      notify('Requirement removed', 'info');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to delete requirement', 'error');
    }
  };

  const handleUpgradePlan = async (planId: 'free' | 'premium' | 'pro') => {
    try {
      await apiRequest('/api/customer/subscription', {
        method: 'POST',
        body: JSON.stringify({ planId }),
      });
      await refreshUser();
      await loadDashboard();
      notify('Subscription updated and contact unlock credits added!');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upgrade failed', 'error');
    }
  };

  const tabs: Array<{ id: CustomerTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'overview', label: 'Profile & Matches', icon: User },
    { id: 'requirements', label: 'My Requirements', icon: ClipboardList },
    { id: 'saved', label: 'Saved Properties', icon: Bookmark },
    { id: 'subscription', label: 'Subscription & Credits', icon: CreditCard },
    { id: 'unlocks', label: 'Unlock History', icon: KeyRound },
  ];

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-neutral-200">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#116636]">
            CUSTOMER PORTAL
          </p>
          <h1 className="font-display text-3xl font-bold text-[#0B4F28] mt-1">
            Welcome, {user.name}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="px-4 py-2 rounded-lg bg-[#F3F9F6] border border-[#0B4F28]/20 text-xs">
            <span className="text-neutral-600">Plan:</span>{' '}
            <span className="font-bold text-[#0B4F28]">{user.subscription.planName}</span>
          </div>
          <div className="px-4 py-2 rounded-lg bg-[#0B4F28] text-white text-xs font-semibold tabular-nums">
            Unlock Credits: {data?.profile.unlockCredits ?? user.unlockCredits}
          </div>
        </div>
      </div>

      {/* Tab Bar */}
      <div className="flex flex-wrap gap-2 py-5 border-b border-neutral-200">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              tab === t.id
                ? 'bg-[#0B4F28] text-white'
                : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
            }`}
          >
            <t.icon className="w-3.5 h-3.5" />
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {loading || !data ? (
        <div className="py-12 grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-44 rounded-xl bg-neutral-100 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="py-8 space-y-8">
          {tab === 'overview' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                <div className="rounded-xl border border-neutral-200 bg-white p-5">
                  <p className="text-xs text-neutral-500">Customer Profile</p>
                  <p className="text-base font-bold text-neutral-900 mt-1">{data.profile.name}</p>
                  <p className="text-xs text-neutral-600 mt-0.5">{data.profile.email}</p>
                  <p className="text-xs text-neutral-600 tabular-nums">{data.profile.phone}</p>
                </div>
                <div className="rounded-xl border border-neutral-200 bg-white p-5">
                  <p className="text-xs text-neutral-500">Unlock Credits</p>
                  <p className="text-3xl font-bold text-[#0B4F28] mt-1 tabular-nums">
                    {data.profile.unlockCredits}
                  </p>
                  <p className="text-xs text-neutral-600 mt-1">
                    {data.unlockHistory.length} agent contacts unlocked
                  </p>
                </div>
                <div className="rounded-xl border border-neutral-200 bg-white p-5">
                  <p className="text-xs text-neutral-500">Active Requirements</p>
                  <p className="text-3xl font-bold text-neutral-900 mt-1 tabular-nums">
                    {data.requirements.length}
                  </p>
                  <p className="text-xs text-neutral-600 mt-1">
                    {data.matchingProperties.length} matching properties
                  </p>
                </div>
                <div className="rounded-xl border border-neutral-200 bg-white p-5">
                  <p className="text-xs text-neutral-500">Saved Shortlist</p>
                  <p className="text-3xl font-bold text-neutral-900 mt-1 tabular-nums">
                    {data.savedProperties.length}
                  </p>
                  <p className="text-xs text-neutral-600 mt-1">
                    Active plan: {data.profile.subscription.planName}
                  </p>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-display text-2xl font-bold text-[#0B4F28] flex items-center gap-2">
                    <Sparkles className="w-5 h-5" />
                    <span>Properties Matching Your Requirements</span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => setTab('requirements')}
                    className="text-xs font-semibold text-[#0B4F28] hover:underline cursor-pointer"
                  >
                    Manage Requirements
                  </button>
                </div>

                {data.matchingProperties.length === 0 ? (
                  <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-8 text-center">
                    <p className="text-sm text-neutral-600">
                      Create a property requirement to see personalized matches here.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {data.matchingProperties.map((p) => (
                      <PropertyCard key={p.id} property={p} navigate={navigate} />
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {tab === 'requirements' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <form
                onSubmit={handleCreateRequirement}
                className="lg:col-span-4 rounded-xl border border-neutral-200 bg-white p-6 space-y-4"
              >
                <h2 className="font-display text-xl font-bold text-[#0B4F28] flex items-center gap-2">
                  <Plus className="w-4 h-4" />
                  <span>Add Property Requirement</span>
                </h2>
                <div>
                  <label htmlFor="req-title" className="block text-xs font-semibold text-neutral-700 mb-1">
                    Requirement Title
                  </label>
                  <input
                    id="req-title"
                    type="text"
                    required
                    value={reqTitle}
                    onChange={(e) => setReqTitle(e.target.value)}
                    placeholder="e.g., 2 BHK near Andheri Metro"
                    className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="req-listing" className="block text-xs font-semibold text-neutral-700 mb-1">
                      Purpose
                    </label>
                    <select
                      id="req-listing"
                      value={reqListing}
                      onChange={(e) => setReqListing(e.target.value as 'buy' | 'rent')}
                      className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md bg-white"
                    >
                      <option value="buy">Buy</option>
                      <option value="rent">Rent</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="req-cat" className="block text-xs font-semibold text-neutral-700 mb-1">
                      Category
                    </label>
                    <select
                      id="req-cat"
                      value={reqCategory}
                      onChange={(e) =>
                        setReqCategory(e.target.value as 'residential' | 'commercial' | 'land_plots')
                      }
                      className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md bg-white"
                    >
                      <option value="residential">Residential</option>
                      <option value="commercial">Commercial</option>
                      <option value="land_plots">Land &amp; Plots</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label htmlFor="req-loc" className="block text-xs font-semibold text-neutral-700 mb-1">
                    Preferred Locality (Optional)
                  </label>
                  <input
                    id="req-loc"
                    type="text"
                    value={reqLocality}
                    onChange={(e) => setReqLocality(e.target.value)}
                    placeholder="Andheri West, Bandra, Powai..."
                    className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="req-min-budget" className="block text-xs font-semibold text-neutral-700 mb-1">
                      Minimum Budget (₹)
                    </label>
                    <input
                      id="req-min-budget"
                      type="number"
                      min="0"
                      required
                      value={reqMinBudget}
                      onChange={(e) => setReqMinBudget(e.target.value)}
                      placeholder="e.g. 500000"
                      className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="req-max-budget" className="block text-xs font-semibold text-neutral-700 mb-1">
                      Maximum Budget (₹)
                    </label>
                    <input
                      id="req-max-budget"
                      type="number"
                      min="1"
                      required
                      value={reqMaxBudget}
                      onChange={(e) => setReqMaxBudget(e.target.value)}
                      placeholder="e.g. 25000000"
                      className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md tabular-nums"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="req-min-area" className="block text-xs font-semibold text-neutral-700 mb-1">
                      Minimum Area (sq. ft.)
                    </label>
                    <input
                      id="req-min-area"
                      type="number"
                      min="1"
                      required
                      value={reqMinArea}
                      onChange={(e) => setReqMinArea(e.target.value)}
                      placeholder="e.g. 500"
                      className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="req-max-area" className="block text-xs font-semibold text-neutral-700 mb-1">
                      Maximum Area (sq. ft.)
                    </label>
                    <input
                      id="req-max-area"
                      type="number"
                      min="1"
                      required
                      value={reqMaxArea}
                      onChange={(e) => setReqMaxArea(e.target.value)}
                      placeholder="e.g. 1200"
                      className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md tabular-nums"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="req-bhk" className="block text-xs font-semibold text-neutral-700 mb-1">
                    Bedrooms (Optional)
                  </label>
                  <select
                    id="req-bhk"
                    value={reqBedrooms}
                    onChange={(e) => setReqBedrooms(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md bg-white"
                  >
                    <option value="">Any</option>
                    <option value="1">1 BHK</option>
                    <option value="2">2 BHK</option>
                    <option value="3">3 BHK</option>
                    <option value="4">4 BHK</option>
                  </select>
                </div>
                <button
                  type="submit"
                  disabled={creatingReq}
                  className="w-full py-2.5 rounded-md bg-[#0B4F28] hover:bg-[#083D1E] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
                >
                  {creatingReq ? 'Saving...' : 'Save Requirement'}
                </button>
              </form>

              <div className="lg:col-span-8 space-y-4">
                <h2 className="font-display text-xl font-bold text-[#0B4F28]">
                  My Active Requirements ({data.requirements.length})
                </h2>
                {data.requirements.length === 0 ? (
                  <p className="text-sm text-neutral-600">No requirements posted yet.</p>
                ) : (
                  <div className="space-y-3">
                    {data.requirements.map((r) => (
                      <div
                        key={r.id}
                        className="rounded-xl border border-neutral-200 bg-white p-5 flex items-start justify-between gap-4"
                      >
                        <div>
                          <h3 className="text-base font-bold text-neutral-900">{r.title}</h3>
                          <p className="text-xs text-neutral-600 mt-1">
                            {r.listingType.toUpperCase()} · {r.category.replace('_', ' & ')} ·{' '}
                            {r.locality || r.city}
                            {r.minBudgetPaise !== undefined && r.maxBudgetPaise !== undefined
                              ? ` · ${formatInrFromPaise(r.minBudgetPaise, { listingType: r.listingType })} – ${formatInrFromPaise(r.maxBudgetPaise, { listingType: r.listingType })}`
                              : ''}
                            {r.minAreaSqFt !== undefined && r.maxAreaSqFt !== undefined
                              ? ` · ${r.minAreaSqFt}–${r.maxAreaSqFt} sq. ft.`
                              : ''}
                            {r.bedrooms ? ` · ${r.bedrooms} BHK` : ''}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteReq(r.id)}
                          aria-label={`Delete requirement ${r.title}`}
                          className="p-2 rounded-md text-neutral-500 hover:text-red-700 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'saved' && (
            <div>
              <h2 className="font-display text-2xl font-bold text-[#0B4F28] mb-5">
                Saved Properties ({data.savedProperties.length})
              </h2>
              {data.savedProperties.length === 0 ? (
                <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-10 text-center space-y-3">
                  <p className="text-sm text-neutral-600">You have no saved properties yet.</p>
                  <button
                    type="button"
                    onClick={() => navigate('/buy')}
                    className="px-5 py-2.5 rounded-md bg-[#0B4F28] text-white text-xs font-semibold cursor-pointer"
                  >
                    Browse Properties
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {data.savedProperties.map((p) => (
                    <PropertyCard
                      key={p.id}
                      property={p}
                      navigate={navigate}
                      onSavedChange={() => loadDashboard()}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'subscription' && (
            <div className="space-y-6">
              <div className="rounded-xl border border-[#0B4F28]/30 bg-[#F3F9F6] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#116636]">
                    CURRENT SUBSCRIPTION
                  </p>
                  <h2 className="font-display text-2xl font-bold text-[#0B4F28] mt-1">
                    {data.profile.subscription.planName}
                  </h2>
                  <p className="text-xs text-neutral-700 mt-1">
                    {data.profile.subscription.expiresAt
                      ? `Valid until ${new Date(data.profile.subscription.expiresAt).toLocaleDateString('en-IN')}`
                      : 'Lifetime Free Access'}
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <p className="text-xs text-neutral-600">Remaining Unlock Credits</p>
                  <p className="text-3xl font-bold text-[#0B4F28] tabular-nums">
                    {data.profile.unlockCredits}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {data.plans.map((plan) => (
                  <div
                    key={plan.id}
                    className="rounded-xl border border-neutral-200 bg-white p-6 flex flex-col justify-between"
                  >
                    <div>
                      <h3 className="font-display text-xl font-bold text-[#0B4F28]">{plan.name}</h3>
                      <p className="text-xs text-neutral-500">{plan.subtitle}</p>
                      <p className="font-display text-2xl font-bold text-neutral-900 mt-4 mb-4 tabular-nums">
                        {formatInrFromPaise(plan.pricePaise)}{' '}
                        <span className="text-xs font-sans font-normal text-neutral-500">
                          / {plan.billingLabel}
                        </span>
                      </p>
                      <ul className="space-y-2 mb-6">
                        {plan.features.map((f) => (
                          <li key={f} className="flex items-start gap-2 text-xs text-neutral-700">
                            <CheckCircle2 className="w-4 h-4 text-[#10A352] shrink-0" />
                            <span>{f}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleUpgradePlan(plan.id)}
                      className="w-full py-2.5 rounded-md bg-[#0B4F28] hover:bg-[#083D1E] text-white text-xs font-semibold cursor-pointer"
                    >
                      {data.profile.subscription.planId === plan.id
                        ? `Renew (+${plan.unlockCreditsIncluded} Credits)`
                        : `Activate (+${plan.unlockCreditsIncluded} Credits)`}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'unlocks' && (
            <div className="rounded-xl border border-neutral-200 bg-white overflow-hidden">
              <div className="px-6 py-4 border-b border-neutral-200">
                <h2 className="font-display text-xl font-bold text-[#0B4F28]">
                  Contact Unlock History
                </h2>
              </div>
              {data.unlockHistory.length === 0 ? (
                <div className="p-8 text-center text-sm text-neutral-600">
                  No agent contacts unlocked yet. Open any property listing and click “Unlock Agent Contact”.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-neutral-50 text-neutral-600 border-b border-neutral-200">
                      <tr>
                        <th className="py-3 px-4 font-semibold">Property</th>
                        <th className="py-3 px-4 font-semibold">Locality</th>
                        <th className="py-3 px-4 font-semibold">Agent Name</th>
                        <th className="py-3 px-4 font-semibold">Phone</th>
                        <th className="py-3 px-4 font-semibold">Email</th>
                        <th className="py-3 px-4 font-semibold">Unlocked On</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100">
                      {data.unlockHistory.map((u) => (
                        <tr key={u.id} className="hover:bg-neutral-50">
                          <td className="py-3 px-4 font-semibold text-[#0B4F28]">
                            <button
                              type="button"
                              onClick={() => navigate(`/properties/${u.propertySlug}`)}
                              className="hover:underline cursor-pointer text-left"
                            >
                              {u.propertyTitle}
                            </button>
                          </td>
                          <td className="py-3 px-4 text-neutral-600">{u.locality}</td>
                          <td className="py-3 px-4 font-medium text-neutral-900">{u.agentName}</td>
                          <td className="py-3 px-4 tabular-nums font-medium">{u.agentPhone}</td>
                          <td className="py-3 px-4 text-neutral-700">{u.agentEmail}</td>
                          <td className="py-3 px-4 text-neutral-500 tabular-nums">
                            {new Date(u.unlockedAt).toLocaleDateString('en-IN')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

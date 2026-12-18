import React, { useCallback, useEffect, useState } from 'react';
import { Building2, CheckCircle2, Clock, Plus, ShieldAlert } from 'lucide-react';
import type { MumbaiZone, PossessionStatus, PublicPropertyDTO, SessionUser } from '../types';
import { apiRequest } from '../utils/api';
import { usePageSeo } from '../utils/seo';
import { useAuth } from '../context/AuthContext';
import { PropertyCard } from '../components/PropertyCard';

export function AgentDashboard({ navigate }: { navigate: (path: string) => void }) {
  usePageSeo({
    title: 'Agent Dashboard | PLFS Properties',
    description: 'Manage your PLFS Properties advisor profile, approval status, and assigned listings.',
    canonicalPath: '/dashboard/agent',
  });

  const { user, openAuthModal, notify } = useAuth();
  const [agent, setAgent] = useState<SessionUser | null>(null);
  const [properties, setProperties] = useState<PublicPropertyDTO[]>([]);
  const [unlockCount, setUnlockCount] = useState(0);
  const [loading, setLoading] = useState(true);

  // Publish Property Form
  const [title, setTitle] = useState('');
  const [listingType, setListingType] = useState<'buy' | 'rent'>('buy');
  const [category, setCategory] = useState<'residential' | 'commercial' | 'land_plots'>('residential');
  const [propertyType, setPropertyType] = useState('Apartment');
  const [locality, setLocality] = useState('Andheri West');
  const [zone, setZone] = useState<MumbaiZone>('West Zone');
  const [address, setAddress] = useState('');
  const [priceRupees, setPriceRupees] = useState('');
  const [area, setArea] = useState('');
  const [bedrooms, setBedrooms] = useState('2');
  const [possessionStatus, setPossessionStatus] = useState<PossessionStatus>('Ready to Move');
  const [description, setDescription] = useState('');
  const [publishing, setPublishing] = useState(false);

  const loadAgent = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{
        agent: SessionUser;
        assignedProperties: PublicPropertyDTO[];
        unlockCount: number;
      }>('/api/agent/dashboard');
      setAgent(res.agent);
      setProperties(res.assignedProperties);
      setUnlockCount(res.unlockCount);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to load agent dashboard', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    if (user?.role === 'agent') loadAgent();
    else setLoading(false);
  }, [user, loadAgent]);

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-3xl font-bold text-[#0B4F28]">Agent Partner Portal</h1>
        <p className="text-sm text-neutral-600">
          Sign in or register as a PLFS Properties advisor to view your approval status and assigned listings.
        </p>
        <div className="flex justify-center gap-3">
          <button
            type="button"
            onClick={() => openAuthModal('login')}
            className="px-5 py-2.5 rounded-md bg-[#0B4F28] text-white text-sm font-semibold cursor-pointer"
          >
            Agent Login
          </button>
          <button
            type="button"
            onClick={() => openAuthModal('agent')}
            className="px-5 py-2.5 rounded-md border border-[#0B4F28] text-[#0B4F28] text-sm font-semibold cursor-pointer"
          >
            Register as Agent
          </button>
        </div>
      </div>
    );
  }

  if (user.role !== 'agent') {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-3xl font-bold text-[#0B4F28]">Agent Access Only</h1>
        <p className="text-sm text-neutral-600">
          You are signed in as {user.role}. Switch to an agent account to manage assigned listings.
        </p>
      </div>
    );
  }

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setPublishing(true);
    try {
      await apiRequest('/api/agent/properties', {
        method: 'POST',
        body: JSON.stringify({
          title,
          listingType,
          category,
          propertyType,
          city: 'Mumbai',
          locality,
          zone,
          address,
          priceRupees: Number(priceRupees),
          carpetAreaSqFt: Number(area),
          bedrooms: category === 'residential' ? Number(bedrooms) : undefined,
          possessionStatus,
          description,
        }),
      });
      setTitle('');
      setAddress('');
      setPriceRupees('');
      setArea('');
      setDescription('');
      await loadAgent();
      notify('Property published successfully!');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to publish property', 'error');
    } finally {
      setPublishing(false);
    }
  };

  const approvalStatus = agent?.approvalStatus || user.approvalStatus || 'pending';

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-neutral-200">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#116636]">
            AGENT WORKSPACE
          </p>
          <h1 className="font-display text-3xl font-bold text-[#0B4F28] mt-1">
            {agent?.name || user.name}
          </h1>
          <p className="text-xs text-neutral-600 mt-1 flex items-center gap-2">
            <Building2 className="w-3.5 h-3.5 text-[#0B4F28]" />
            <span>{agent?.agencyName || user.agencyName}</span>
            <span>·</span>
            <span>RERA: {agent?.reraNumber || user.reraNumber}</span>
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-4 py-2 rounded-lg border border-neutral-200 bg-white text-xs">
            <span className="text-neutral-500">Customer Unlocks:</span>{' '}
            <span className="font-bold text-neutral-900 tabular-nums">{unlockCount}</span>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold capitalize ${
              approvalStatus === 'approved'
                ? 'bg-[#E8F5EE] text-[#0B4F28]'
                : approvalStatus === 'pending'
                  ? 'bg-amber-50 text-amber-800 border border-amber-200'
                  : 'bg-red-50 text-red-800 border border-red-200'
            }`}
          >
            {approvalStatus === 'approved' ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : approvalStatus === 'pending' ? (
              <Clock className="w-4 h-4" />
            ) : (
              <ShieldAlert className="w-4 h-4" />
            )}
            <span>Status: {approvalStatus}</span>
          </span>
        </div>
      </div>

      {approvalStatus !== 'approved' && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
          Your agent account is currently <strong>{approvalStatus}</strong>. Admin approval is required before you can publish new properties.
        </div>
      )}

      {loading ? (
        <div className="h-48 rounded-xl bg-neutral-100 animate-pulse" />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Publish New Listing */}
          <form
            onSubmit={handlePublish}
            className="lg:col-span-4 rounded-xl border border-neutral-200 bg-white p-6 space-y-4"
          >
            <h2 className="font-display text-xl font-bold text-[#0B4F28] flex items-center gap-2">
              <Plus className="w-4 h-4" />
              <span>Post Assigned Listing</span>
            </h2>
            <div>
              <label htmlFor="agp-title" className="block text-xs font-semibold text-neutral-700 mb-1">
                Property Title
              </label>
              <input
                id="agp-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Horizon Bay 3 BHK"
                className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="agp-list" className="block text-xs font-semibold text-neutral-700 mb-1">
                  Purpose
                </label>
                <select
                  id="agp-list"
                  value={listingType}
                  onChange={(e) => setListingType(e.target.value as 'buy' | 'rent')}
                  className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md bg-white"
                >
                  <option value="buy">Buy</option>
                  <option value="rent">Rent</option>
                </select>
              </div>
              <div>
                <label htmlFor="agp-cat" className="block text-xs font-semibold text-neutral-700 mb-1">
                  Category
                </label>
                <select
                  id="agp-cat"
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as 'residential' | 'commercial' | 'land_plots')
                  }
                  className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md bg-white"
                >
                  <option value="residential">Residential</option>
                  <option value="commercial">Commercial</option>
                  <option value="land_plots">Land &amp; Plots</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="agp-type" className="block text-xs font-semibold text-neutral-700 mb-1">
                  Type
                </label>
                <input
                  id="agp-type"
                  type="text"
                  required
                  value={propertyType}
                  onChange={(e) => setPropertyType(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md"
                />
              </div>
              <div>
                <label htmlFor="agp-zone" className="block text-xs font-semibold text-neutral-700 mb-1">
                  Zone
                </label>
                <select
                  id="agp-zone"
                  value={zone}
                  onChange={(e) => setZone(e.target.value as MumbaiZone)}
                  className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md bg-white"
                >
                  <option value="West Zone">West Zone</option>
                  <option value="South Zone">South Zone</option>
                  <option value="Central Zone">Central Zone</option>
                  <option value="East Zone">East Zone</option>
                  <option value="North Zone">North Zone</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="agp-loc" className="block text-xs font-semibold text-neutral-700 mb-1">
                  Locality
                </label>
                <input
                  id="agp-loc"
                  type="text"
                  required
                  value={locality}
                  onChange={(e) => setLocality(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md"
                />
              </div>
              <div>
                <label htmlFor="agp-pos" className="block text-xs font-semibold text-neutral-700 mb-1">
                  Possession
                </label>
                <select
                  id="agp-pos"
                  value={possessionStatus}
                  onChange={(e) => setPossessionStatus(e.target.value as PossessionStatus)}
                  className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md bg-white"
                >
                  <option value="Ready to Move">Ready to Move</option>
                  <option value="New Launch">New Launch</option>
                  <option value="Under Construction">Under Construction</option>
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="agp-addr" className="block text-xs font-semibold text-neutral-700 mb-1">
                Street Address
              </label>
              <input
                id="agp-addr"
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Street, Landmark, Mumbai"
                className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label htmlFor="agp-price" className="block text-xs font-semibold text-neutral-700 mb-1">
                  Price (₹)
                </label>
                <input
                  id="agp-price"
                  type="number"
                  required
                  min="1000"
                  value={priceRupees}
                  onChange={(e) => setPriceRupees(e.target.value)}
                  placeholder="18500000"
                  className="w-full px-2.5 py-2 text-xs border border-neutral-300 rounded-md tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="agp-area" className="block text-xs font-semibold text-neutral-700 mb-1">
                  Sq. Ft.
                </label>
                <input
                  id="agp-area"
                  type="number"
                  required
                  min="100"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder="1150"
                  className="w-full px-2.5 py-2 text-xs border border-neutral-300 rounded-md tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="agp-bhk" className="block text-xs font-semibold text-neutral-700 mb-1">
                  BHK
                </label>
                <input
                  id="agp-bhk"
                  type="number"
                  min="0"
                  value={bedrooms}
                  onChange={(e) => setBedrooms(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs border border-neutral-300 rounded-md tabular-nums"
                />
              </div>
            </div>
            <div>
              <label htmlFor="agp-desc" className="block text-xs font-semibold text-neutral-700 mb-1">
                Description
              </label>
              <textarea
                id="agp-desc"
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Key highlights, transit access, amenities..."
                className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md"
              />
            </div>
            <button
              type="submit"
              disabled={publishing || approvalStatus !== 'approved'}
              className="w-full py-2.5 rounded-md bg-[#0B4F28] hover:bg-[#083D1E] text-white text-sm font-semibold cursor-pointer disabled:opacity-50"
            >
              {publishing ? 'Publishing...' : 'Publish Property'}
            </button>
          </form>

          {/* Assigned Properties */}
          <div className="lg:col-span-8 space-y-4">
            <h2 className="font-display text-2xl font-bold text-[#0B4F28]">
              Assigned Properties ({properties.length})
            </h2>
            {properties.length === 0 ? (
              <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-10 text-center text-sm text-neutral-600">
                No properties assigned yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {properties.map((p) => (
                  <PropertyCard key={p.id} property={p} navigate={navigate} />
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

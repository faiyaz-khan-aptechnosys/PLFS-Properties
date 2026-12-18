import React, { useCallback, useEffect, useState } from 'react';
import {
  Archive,
  BarChart3,
  Building2,
  Check,
  KeyRound,
  Plus,
  Shield,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import type {
  AgentApprovalStatus,
  ContactUnlockRecord,
  MumbaiZone,
  PossessionStatus,
  PublicPropertyDTO,
  SessionUser,
} from '../types';
import { apiRequest } from '../utils/api';
import { formatInrFromPaise } from '../utils/currency';
import { usePageSeo } from '../utils/seo';
import { useAuth } from '../context/AuthContext';

type AdminTab = 'analytics' | 'properties' | 'agents' | 'customers' | 'unlocks';

interface AdminOverviewResponse {
  stats: {
    totalProperties: number;
    activeListings: number;
    archivedListings: number;
    totalAgents: number;
    pendingAgents: number;
    approvedAgents: number;
    totalCustomers: number;
    activePaidSubscriptions: number;
    totalUnlocks: number;
    subscriptionRevenuePaise: number;
  };
  unlocks: ContactUnlockRecord[];
  customers: SessionUser[];
}

export function AdminDashboard({ navigate }: { navigate: (path: string) => void }) {
  usePageSeo({
    title: 'Admin Dashboard | PLFS Properties',
    description: 'PLFS Properties management console for properties, agents, approvals, customers, and subscriptions.',
    canonicalPath: '/dashboard/admin',
  });

  const { user, openAuthModal, notify } = useAuth();
  const [tab, setTab] = useState<AdminTab>('analytics');
  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [properties, setProperties] = useState<PublicPropertyDTO[]>([]);
  const [agents, setAgents] = useState<SessionUser[]>([]);
  const [loading, setLoading] = useState(true);

  // Admin Create Property
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newListing, setNewListing] = useState<'buy' | 'rent'>('buy');
  const [newCategory, setNewCategory] = useState<'residential' | 'commercial' | 'land_plots'>('residential');
  const [newType, setNewType] = useState('Apartment');
  const [newLocality, setNewLocality] = useState('Andheri West');
  const [newZone, setNewZone] = useState<MumbaiZone>('West Zone');
  const [newAddress, setNewAddress] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newArea, setNewArea] = useState('');
  const [newBedrooms, setNewBedrooms] = useState('2');
  const [newPossession, setNewPossession] = useState<PossessionStatus>('Ready to Move');
  const [newDesc, setNewDesc] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [ov, propsRes, agentsRes] = await Promise.all([
        apiRequest<AdminOverviewResponse>('/api/admin/overview'),
        apiRequest<{ properties: PublicPropertyDTO[] }>('/api/admin/properties'),
        apiRequest<{ agents: SessionUser[] }>('/api/admin/agents'),
      ]);
      setOverview(ov);
      setProperties(propsRes.properties);
      setAgents(agentsRes.agents);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to load admin console', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    if (user?.role === 'admin') loadAll();
    else setLoading(false);
  }, [user, loadAll]);

  if (!user || user.role !== 'admin') {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
        <Shield className="w-10 h-10 text-[#0B4F28] mx-auto" />
        <h1 className="font-display text-3xl font-bold text-[#0B4F28]">Administrator Console</h1>
        <p className="text-sm text-neutral-600">
          Sign in with your administrator passcode to manage properties, approve agents, and view platform analytics.
        </p>
        <button
          type="button"
          onClick={() => openAuthModal('admin')}
          className="px-6 py-2.5 rounded-md bg-[#0B4F28] text-white text-sm font-semibold cursor-pointer"
        >
          Admin Sign In
        </button>
      </div>
    );
  }

  const handleToggleArchive = async (prop: PublicPropertyDTO) => {
    try {
      await apiRequest(`/api/admin/properties/${prop.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ archived: !prop.archived }),
      });
      await loadAll();
      notify(prop.archived ? 'Property unarchived' : 'Property archived', 'info');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Update failed', 'error');
    }
  };

  const handleDeleteProperty = async (id: string) => {
    try {
      await apiRequest(`/api/admin/properties/${id}`, { method: 'DELETE' });
      await loadAll();
      notify('Property deleted permanently', 'info');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Delete failed', 'error');
    }
  };

  const handleAgentStatus = async (agentId: string, approvalStatus: AgentApprovalStatus) => {
    try {
      await apiRequest(`/api/admin/agents/${agentId}`, {
        method: 'PATCH',
        body: JSON.stringify({ approvalStatus }),
      });
      await loadAll();
      notify(`Agent status updated to ${approvalStatus}`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Agent update failed', 'error');
    }
  };

  const handleGrantCredits = async (customerId: string, currentCredits: number) => {
    try {
      await apiRequest(`/api/admin/customers/${customerId}`, {
        method: 'PATCH',
        body: JSON.stringify({ unlockCredits: currentCredits + 5 }),
      });
      await loadAll();
      notify('Added 5 unlock credits to customer');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Credit update failed', 'error');
    }
  };

  const handleCreateProperty = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/properties', {
        method: 'POST',
        body: JSON.stringify({
          title: newTitle,
          listingType: newListing,
          category: newCategory,
          propertyType: newType,
          city: 'Mumbai',
          locality: newLocality,
          zone: newZone,
          address: newAddress,
          priceRupees: Number(newPrice),
          carpetAreaSqFt: Number(newArea),
          bedrooms: newCategory === 'residential' ? Number(newBedrooms) : undefined,
          possessionStatus: newPossession,
          description: newDesc,
        }),
      });
      setShowCreateForm(false);
      setNewTitle('');
      setNewAddress('');
      setNewPrice('');
      setNewArea('');
      setNewDesc('');
      await loadAll();
      notify('New property published!');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to create property', 'error');
    }
  };

  const tabs: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'analytics', label: 'Reports & Analytics', icon: BarChart3 },
    { id: 'properties', label: 'Property Management', icon: Building2 },
    { id: 'agents', label: 'Agent Approvals', icon: UserCheck },
    { id: 'customers', label: 'Customers & Plans', icon: Users },
    { id: 'unlocks', label: 'Contact Unlocks', icon: KeyRound },
  ];

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-neutral-200">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#116636]">
            ADMINISTRATION
          </p>
          <h1 className="font-display text-3xl font-bold text-[#0B4F28] mt-1">
            PLFS Platform Control Center
          </h1>
        </div>
        <button
          type="button"
          onClick={() => {
            setTab('properties');
            setShowCreateForm(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#0B4F28] hover:bg-[#083D1E] text-white text-xs font-semibold cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Property</span>
        </button>
      </div>

      <div className="flex flex-wrap gap-2 pb-4 border-b border-neutral-200">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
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

      {loading || !overview ? (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-5 py-8">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 rounded-xl bg-neutral-100 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="space-y-8">
          {tab === 'analytics' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                {
                  label: 'Active Listings',
                  value: overview.stats.activeListings,
                  sub: `${overview.stats.archivedListings} archived · ${overview.stats.totalProperties} total`,
                },
                {
                  label: 'Pending Agent Approvals',
                  value: overview.stats.pendingAgents,
                  sub: `${overview.stats.approvedAgents} approved agents`,
                },
                {
                  label: 'Registered Customers',
                  value: overview.stats.totalCustomers,
                  sub: `${overview.stats.activePaidSubscriptions} paid subscribers`,
                },
                {
                  label: 'Contact Unlocks',
                  value: overview.stats.totalUnlocks,
                  sub: `Subscription revenue: ${formatInrFromPaise(overview.stats.subscriptionRevenuePaise)}`,
                },
              ].map((stat) => (
                <div key={stat.label} className="rounded-xl border border-neutral-200 bg-white p-6">
                  <p className="text-xs font-medium text-neutral-500">{stat.label}</p>
                  <p className="text-3xl font-bold text-[#0B4F28] mt-2 tabular-nums">{stat.value}</p>
                  <p className="text-xs text-neutral-600 mt-1">{stat.sub}</p>
                </div>
              ))}
            </div>
          )}

          {tab === 'properties' && (
            <div className="space-y-6">
              {showCreateForm && (
                <form
                  onSubmit={handleCreateProperty}
                  className="rounded-xl border border-[#0B4F28]/30 bg-[#F3F9F6] p-6 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-xl font-bold text-[#0B4F28]">
                      Publish New Property
                    </h2>
                    <button
                      type="button"
                      onClick={() => setShowCreateForm(false)}
                      className="text-xs text-neutral-600 hover:text-neutral-900 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <input
                      type="text"
                      required
                      placeholder="Property Title"
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      className="px-3 py-2 text-sm bg-white border border-neutral-300 rounded-md"
                    />
                    <select
                      value={newListing}
                      onChange={(e) => setNewListing(e.target.value as 'buy' | 'rent')}
                      className="px-3 py-2 text-sm bg-white border border-neutral-300 rounded-md"
                    >
                      <option value="buy">Buy</option>
                      <option value="rent">Rent</option>
                    </select>
                    <select
                      value={newCategory}
                      onChange={(e) =>
                        setNewCategory(e.target.value as 'residential' | 'commercial' | 'land_plots')
                      }
                      className="px-3 py-2 text-sm bg-white border border-neutral-300 rounded-md"
                    >
                      <option value="residential">Residential</option>
                      <option value="commercial">Commercial</option>
                      <option value="land_plots">Land &amp; Plots</option>
                    </select>
                    <input
                      type="text"
                      required
                      placeholder="Type (Apartment, Villa, Office...)"
                      value={newType}
                      onChange={(e) => setNewType(e.target.value)}
                      className="px-3 py-2 text-sm bg-white border border-neutral-300 rounded-md"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Locality"
                      value={newLocality}
                      onChange={(e) => setNewLocality(e.target.value)}
                      className="px-3 py-2 text-sm bg-white border border-neutral-300 rounded-md"
                    />
                    <select
                      value={newZone}
                      onChange={(e) => setNewZone(e.target.value as MumbaiZone)}
                      className="px-3 py-2 text-sm bg-white border border-neutral-300 rounded-md"
                    >
                      <option value="West Zone">West Zone</option>
                      <option value="South Zone">South Zone</option>
                      <option value="Central Zone">Central Zone</option>
                      <option value="East Zone">East Zone</option>
                      <option value="North Zone">North Zone</option>
                    </select>
                    <input
                      type="text"
                      required
                      placeholder="Full Address"
                      value={newAddress}
                      onChange={(e) => setNewAddress(e.target.value)}
                      className="px-3 py-2 text-sm bg-white border border-neutral-300 rounded-md"
                    />
                    <input
                      type="number"
                      required
                      min="1000"
                      placeholder="Price in INR (e.g. 18500000)"
                      value={newPrice}
                      onChange={(e) => setNewPrice(e.target.value)}
                      className="px-3 py-2 text-sm bg-white border border-neutral-300 rounded-md tabular-nums"
                    />
                    <input
                      type="number"
                      required
                      min="100"
                      placeholder="Carpet Area Sq.Ft"
                      value={newArea}
                      onChange={(e) => setNewArea(e.target.value)}
                      className="px-3 py-2 text-sm bg-white border border-neutral-300 rounded-md tabular-nums"
                    />
                    <select
                      value={newPossession}
                      onChange={(e) => setNewPossession(e.target.value as PossessionStatus)}
                      className="px-3 py-2 text-sm bg-white border border-neutral-300 rounded-md"
                    >
                      <option value="Ready to Move">Ready to Move</option>
                      <option value="New Launch">New Launch</option>
                      <option value="Under Construction">Under Construction</option>
                    </select>
                    <input
                      type="number"
                      min="0"
                      placeholder="Bedrooms"
                      value={newBedrooms}
                      onChange={(e) => setNewBedrooms(e.target.value)}
                      className="px-3 py-2 text-sm bg-white border border-neutral-300 rounded-md tabular-nums"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Short description"
                      value={newDesc}
                      onChange={(e) => setNewDesc(e.target.value)}
                      className="px-3 py-2 text-sm bg-white border border-neutral-300 rounded-md"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-md bg-[#0B4F28] text-white text-xs font-semibold cursor-pointer"
                  >
                    Create Property
                  </button>
                </form>
              )}

              <div className="rounded-xl border border-neutral-200 bg-white overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-600">
                      <tr>
                        <th className="py-3 px-4 font-semibold">Property</th>
                        <th className="py-3 px-4 font-semibold">Category</th>
                        <th className="py-3 px-4 font-semibold">Locality</th>
                        <th className="py-3 px-4 font-semibold text-right">Price</th>
                        <th className="py-3 px-4 font-semibold">Agent</th>
                        <th className="py-3 px-4 font-semibold">Status</th>
                        <th className="py-3 px-4 font-semibold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100">
                      {properties.map((p) => (
                        <tr key={p.id} className="hover:bg-neutral-50">
                          <td className="py-3 px-4 font-semibold text-[#0B4F28]">
                            <button
                              type="button"
                              onClick={() => navigate(`/properties/${p.slug}`)}
                              className="hover:underline text-left cursor-pointer"
                            >
                              {p.title}
                            </button>
                          </td>
                          <td className="py-3 px-4 capitalize">
                            {p.listingType} · {p.propertyType}
                          </td>
                          <td className="py-3 px-4 text-neutral-600">{p.locality}</td>
                          <td className="py-3 px-4 text-right font-semibold tabular-nums">
                            {formatInrFromPaise(p.pricePaise, { listingType: p.listingType })}
                          </td>
                          <td className="py-3 px-4 text-neutral-700">{p.agent.name}</td>
                          <td className="py-3 px-4">
                            <span
                              className={`font-semibold ${
                                p.archived ? 'text-amber-700' : 'text-[#0B4F28]'
                              }`}
                            >
                              {p.archived ? 'Archived' : 'Published'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => handleToggleArchive(p)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-neutral-300 hover:bg-neutral-100 cursor-pointer"
                            >
                              <Archive className="w-3 h-3" />
                              <span>{p.archived ? 'Unarchive' : 'Archive'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteProperty(p.id)}
                              aria-label={`Delete ${p.title}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Delete</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {tab === 'agents' && (
            <div className="rounded-xl border border-neutral-200 bg-white overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-600">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Agent</th>
                      <th className="py-3 px-4 font-semibold">Agency &amp; RERA</th>
                      <th className="py-3 px-4 font-semibold">Contact</th>
                      <th className="py-3 px-4 font-semibold">Status</th>
                      <th className="py-3 px-4 font-semibold text-right">Approval Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {agents.map((a) => (
                      <tr key={a.id} className="hover:bg-neutral-50">
                        <td className="py-3 px-4 font-semibold text-neutral-900">{a.name}</td>
                        <td className="py-3 px-4 text-neutral-600">
                          {a.agencyName} · <span className="font-mono">{a.reraNumber}</span>
                        </td>
                        <td className="py-3 px-4 text-neutral-700">
                          {a.email} · {a.phone}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`font-semibold capitalize ${
                              a.approvalStatus === 'approved'
                                ? 'text-[#0B4F28]'
                                : a.approvalStatus === 'pending'
                                  ? 'text-amber-700'
                                  : 'text-red-700'
                            }`}
                          >
                            {a.approvalStatus}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleAgentStatus(a.id, 'approved')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#0B4F28] text-white cursor-pointer"
                          >
                            <Check className="w-3 h-3" />
                            <span>Approve</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAgentStatus(a.id, 'rejected')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                            <span>Reject</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'customers' && (
            <div className="rounded-xl border border-neutral-200 bg-white overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-600">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Customer</th>
                      <th className="py-3 px-4 font-semibold">Contact</th>
                      <th className="py-3 px-4 font-semibold">Subscription</th>
                      <th className="py-3 px-4 font-semibold text-right">Unlock Credits</th>
                      <th className="py-3 px-4 font-semibold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {overview.customers.map((c) => (
                      <tr key={c.id} className="hover:bg-neutral-50">
                        <td className="py-3 px-4 font-semibold text-neutral-900">{c.name}</td>
                        <td className="py-3 px-4 text-neutral-600">
                          {c.email} · {c.phone}
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-semibold text-[#0B4F28]">{c.subscription.planName}</span>
                          {c.subscription.expiresAt && (
                            <span className="text-neutral-500 ml-1.5">
                              (until {new Date(c.subscription.expiresAt).toLocaleDateString('en-IN')})
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right font-bold tabular-nums">
                          {c.unlockCredits}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => handleGrantCredits(c.id, c.unlockCredits)}
                            className="px-3 py-1 rounded border border-[#0B4F28] text-[#0B4F28] hover:bg-[#F3F9F6] font-semibold cursor-pointer"
                          >
                            +5 Credits
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'unlocks' && (
            <div className="rounded-xl border border-neutral-200 bg-white overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-600">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Customer</th>
                      <th className="py-3 px-4 font-semibold">Property</th>
                      <th className="py-3 px-4 font-semibold">Agent Revealed</th>
                      <th className="py-3 px-4 font-semibold">Credits Used</th>
                      <th className="py-3 px-4 font-semibold">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {overview.unlocks.map((u) => (
                      <tr key={u.id}>
                        <td className="py-3 px-4 font-semibold text-neutral-900">
                          {u.customerName} ({u.customerEmail})
                        </td>
                        <td className="py-3 px-4 text-[#0B4F28] font-medium">{u.propertyTitle}</td>
                        <td className="py-3 px-4 text-neutral-700">{u.agentName}</td>
                        <td className="py-3 px-4 tabular-nums">{u.creditsUsed}</td>
                        <td className="py-3 px-4 text-neutral-500 tabular-nums">
                          {new Date(u.unlockedAt).toLocaleDateString('en-IN')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

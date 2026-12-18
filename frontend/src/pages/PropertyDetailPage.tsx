import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Building2,
  CheckCircle2,
  KeyRound,
  Lock,
  Mail,
  MapPin,
  Maximize2,
  Phone,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import type { PublicPropertyDTO, UnlockedAgentContact } from '../types';
import { apiRequest } from '../utils/api';
import { formatInrFromPaise } from '../utils/currency';
import { usePageSeo } from '../utils/seo';
import { useAuth } from '../context/AuthContext';

type PropertyApiRecord = Partial<PublicPropertyDTO> & {
  _id?: string;
  imageUrls?: string[];
  areaSqFt?: number;
  state?: string;
  pincode?: string;
  bedrooms?: number;
  bathrooms?: number;
};

type PropertyDetailResponse = {
  success?: boolean;
  property?: PropertyApiRecord;
};

interface UnlockResponse {
  success: boolean;
  message: string;
  unlock: {
    agentName: string;
    agentPhone: string;
    unlockType: 'free_trial' | 'paid_subscription';
    alreadyUnlocked: boolean;
    remainingFreeCredits: number;
    remainingSubscriptionCredits: number | null;
  };
}

function normalizeProperty(raw: PropertyApiRecord, fallbackId: string): PublicPropertyDTO {
  const id = String(raw.id || raw._id || fallbackId);
  const images = Array.isArray(raw.images)
    ? raw.images.filter((image): image is string => typeof image === 'string' && image.length > 0)
    : Array.isArray(raw.imageUrls)
      ? raw.imageUrls.filter((image): image is string => typeof image === 'string' && image.length > 0)
      : [];

  const locality = raw.locality || '';
  const city = raw.city || '';

  return {
    ...raw,
    id,
    slug: raw.slug || id,
    title: raw.title || 'Property listing',
    description: raw.description || '',
    propertyType: raw.propertyType || 'residential',
    listingType: raw.listingType || 'buy',
    category: raw.category || 'residential',
    city,
    locality,
    zone: raw.zone || 'Central Zone',
    address: raw.address || [locality, city, raw.state, raw.pincode].filter(Boolean).join(', '),
    pricePaise: Number(raw.pricePaise || 0),
    carpetAreaSqFt: Number(raw.carpetAreaSqFt ?? raw.areaSqFt ?? 0),
    bedrooms: raw.bedrooms,
    bathrooms: raw.bathrooms,
    bhkLabel: raw.bhkLabel || (raw.bedrooms ? `${raw.bedrooms} BHK` : 'Details on request'),
    possessionLabel: raw.possessionLabel || 'Details on request',
    possessionStatus: raw.possessionStatus || 'Ready to Move',
    badgeText: raw.badgeText || 'Verified Property',
    isFeatured: Boolean(raw.isFeatured),
    isHotDeal: Boolean(raw.isHotDeal),
    verified: Boolean(raw.verified),
    archived: Boolean(raw.archived),
    reraId: raw.reraId || '',
    amenities: Array.isArray(raw.amenities) ? raw.amenities : [],
    images,
    agent: raw.agent || {
      id: '',
      name: 'Advisor details',
      agencyName: 'PLFS Properties',
      city,
      verified: false,
    },
    createdAt: raw.createdAt || new Date().toISOString(),
    isUnlocked: Boolean(raw.isUnlocked),
    unlockedContact: raw.unlockedContact || null,
    isSaved: Boolean(raw.isSaved),
  } as PublicPropertyDTO;
}

export function PropertyDetailPage({
  slugOrId,
  navigate,
}: {
  slugOrId: string;
  navigate: (path: string | number) => void;
}) {
  const { user, openAuthModal, refreshUser, notify } = useAuth();
  const [property, setProperty] = useState<PublicPropertyDTO | null>(null);
  const [unlockedContact, setUnlockedContact] = useState<UnlockedAgentContact | null>(null);
  const [loading, setLoading] = useState(true);
  const [unlocking, setUnlocking] = useState(false);
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError('');
    setProperty(null);
    setUnlockedContact(null);
    setActiveImgIdx(0);

    apiRequest<PropertyDetailResponse>(`/api/properties/${encodeURIComponent(slugOrId)}`)
      .then((res) => {
        if (!active) return;
        if (!res.property) {
          throw new Error('Property details were not returned by the server.');
        }

        const normalized = normalizeProperty(res.property, slugOrId);
        setProperty(normalized);
        setUnlockedContact(normalized.unlockedContact || null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Property not found');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slugOrId, user?.id]);

  const jsonLd = useMemo(() => {
    if (!property) return null;

    return {
      '@context': 'https://schema.org',
      '@type': 'RealEstateListing',
      name: property.title,
      description: property.description,
      url: `${window.location.origin}/properties/${property.slug}`,
      address: {
        '@type': 'PostalAddress',
        streetAddress: property.address,
        addressLocality: property.locality,
        addressRegion: property.city,
        addressCountry: 'IN',
      },
      offers: {
        '@type': 'Offer',
        priceCurrency: 'INR',
        price: Math.round(property.pricePaise / 100),
      },
    };
  }, [property]);

  usePageSeo({
    title: property
      ? `${property.title} in ${property.locality}, ${property.city} | PLFS Properties`
      : 'Property Details | PLFS Properties',
    description: property
      ? `${property.bhkLabel} ${property.propertyType} for ${property.listingType} in ${property.locality}, ${property.city}. ${formatInrFromPaise(property.pricePaise, { listingType: property.listingType })}.`
      : 'Verified property details on PLFS Properties.',
    canonicalPath: property ? `/properties/${property.slug}` : undefined,
    jsonLd,
  });

 
const handleUnlockContact = async () => {
  if (!property) return;

  if (!user) {
    openAuthModal('login');
    return;
  }

  setUnlocking(true);

  try {
    const res = await apiRequest<UnlockResponse>(
      `/api/properties/${property.id}/unlock`,
      { method: 'POST' }
    );

    const unlock = res.unlock;

    if (!unlock?.agentPhone) {
      throw new Error('Agent contact was not returned by the server.');
    }

    const contact: UnlockedAgentContact = {
      id: property.agent?.id || '',
      name: unlock.agentName || property.agent?.name || 'Property Advisor',
      agencyName: property.agent?.agencyName || '',
      city: property.city,
      verified: property.agent?.verified ?? true,
      phone: unlock.agentPhone,
      email: '',
      unlockedAt: new Date().toISOString(),
    };

    setUnlockedContact(contact);

    setProperty((prev) =>
      prev
        ? {
            ...prev,
            isUnlocked: true,
            unlockedContact: contact,
          }
        : prev
    );

    await refreshUser();

    notify(
      unlock.alreadyUnlocked
        ? 'You have already unlocked this contact.'
        : 'Agent contact unlocked successfully!',
      'success'
    );
  } catch (err) {
    notify(
      err instanceof Error
        ? err.message
        : 'Unable to unlock agent contact.',
      'error'
    );
  } finally {
    setUnlocking(false);
  }
};


  const handleSave = async () => {
    if (!property) return;

    if (!user) {
      openAuthModal('login');
      return;
    }

    try {
      const res = await apiRequest<{
        success: boolean;
        saved: boolean;
        savedIds: string[];
        message?: string;
      }>('/api/saved', {
        method: 'POST',
        body: JSON.stringify({
          propertyId: property.id,
        }),
      });

      // Update the current page immediately; refreshUser syncs account state.
      setProperty((prev) =>
        prev
          ? {
              ...prev,
              isSaved: res.saved,
            }
          : prev,
      );

      await refreshUser();

      notify(
        res.saved ? 'Property saved to shortlist' : 'Removed from saved properties',
        'info',
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save property', 'error');
    }
  };

  if (loading) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <div className="h-8 w-64 bg-neutral-100 rounded animate-pulse" />
        <div className="h-[420px] bg-neutral-100 rounded-2xl animate-pulse" />
      </div>
    );
  }

  if (error || !property) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-3xl font-bold text-[#0B4F28]">
          Property Not Found
        </h1>
        <p className="text-sm text-neutral-600">
          {error || 'This listing may have been archived.'}
        </p>
        <button
          type="button"
          onClick={() => navigate('/properties')}
          className="px-6 py-2.5 rounded-md bg-[#0B4F28] text-white text-sm font-semibold cursor-pointer"
        >
          Browse Active Properties
        </button>
      </div>
    );
  }

  const galleryImages = Array.isArray(property.images) ? property.images : [];
  const amenities = Array.isArray(property.amenities) ? property.amenities : [];
  const isSaved = Boolean(user?.savedPropertyIds?.includes(property.id) || property.isSaved);
  const hasAgentDetails = Boolean(property.agent.name && property.agent.id);

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <button
        type="button"
        onClick={() => {
          if (window.history.length > 1) navigate(-1);
          else navigate('/properties');
        }}
        className="inline-flex items-center gap-2 text-xs font-semibold text-[#0B4F28] hover:underline mb-5 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Properties</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-6">
          <div className="rounded-2xl overflow-hidden border border-neutral-200 bg-neutral-100">
            <div className="relative h-[320px] sm:h-[440px]">
              {galleryImages.length > 0 ? (
                <img
                  src={galleryImages[activeImgIdx] || galleryImages[0]}
                  alt={`${property.title} view ${activeImgIdx + 1}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-sm text-neutral-500">
                  Property image not available
                </div>
              )}

              <span className="absolute top-4 left-4 px-3.5 py-1.5 rounded-full bg-[#0B4F28] text-white text-xs font-semibold">
                {property.badgeText} · {property.listingType === 'buy' ? 'For Sale' : 'For Rent'}
              </span>
            </div>

            {galleryImages.length > 1 && (
              <div className="p-3 bg-white flex gap-3 overflow-x-auto border-t border-neutral-100">
                {galleryImages.map((img, i) => (
                  <button
                    key={`${img}-${i}`}
                    type="button"
                    onClick={() => setActiveImgIdx(i)}
                    className={`w-24 h-16 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer ${
                      activeImgIdx === i
                        ? 'border-[#0B4F28]'
                        : 'border-transparent opacity-75'
                    }`}
                  >
                    <img
                      src={img}
                      alt={`${property.title} photo ${i + 1}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-neutral-200 bg-white p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-[#116636] mb-1">
                  <ShieldCheck className="w-4 h-4" />
                  <span>
                    {property.reraId ? `MahaRERA ID: ${property.reraId}` : 'Property details'}
                  </span>
                </div>
                <h1 className="font-display text-3xl font-bold text-[#0B4F28]">
                  {property.title}
                </h1>
                <p className="text-sm text-neutral-600 flex items-center gap-1.5 mt-1.5">
                  <MapPin className="w-4 h-4 text-[#0B4F28] shrink-0" />
                  <span>{property.address || [property.locality, property.city].filter(Boolean).join(', ')}</span>
                </p>
              </div>

              <div className="sm:text-right">
                <p className="text-xs text-neutral-500">
                  {property.listingType === 'rent' ? 'Monthly Rent' : 'Guide Price'}
                </p>
                <p className="font-display text-3xl font-bold text-neutral-900 tabular-nums">
                  {formatInrFromPaise(property.pricePaise, { listingType: property.listingType })}
                </p>
                <button
                  type="button"
                  onClick={handleSave}
                  className={`mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs font-semibold cursor-pointer ${
                    isSaved
                      ? 'bg-[#E8F5EE] border-[#0B4F28] text-[#0B4F28]'
                      : 'border-neutral-300 text-neutral-700 hover:border-[#0B4F28]'
                  }`}
                >
                  <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
                  <span>{isSaved ? 'Saved' : 'Save Property'}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-neutral-100">
              <div>
                <p className="text-xs text-neutral-500">Configuration</p>
                <p className="text-sm font-semibold text-neutral-900 mt-0.5">{property.bhkLabel}</p>
              </div>
              <div>
                <p className="text-xs text-neutral-500">Carpet Area</p>
                <p className="text-sm font-semibold text-neutral-900 mt-0.5 tabular-nums flex items-center gap-1">
                  <Maximize2 className="w-3.5 h-3.5 text-[#0B4F28]" />
                  <span>{Number(property.carpetAreaSqFt || 0).toLocaleString('en-IN')} sq.ft</span>
                </p>
              </div>
              <div>
                <p className="text-xs text-neutral-500">Possession</p>
                <p className="text-sm font-semibold text-neutral-900 mt-0.5">{property.possessionLabel}</p>
              </div>
              <div>
                <p className="text-xs text-neutral-500">Zone</p>
                <p className="text-sm font-semibold text-neutral-900 mt-0.5">{property.zone}</p>
              </div>
            </div>

            <div>
              <h2 className="text-base font-bold text-neutral-900 mb-2">About This Property</h2>
              <p className="text-sm text-neutral-700 leading-relaxed">
                {property.description || 'No additional description has been provided.'}
              </p>
            </div>

            {amenities.length > 0 && (
              <div>
                <h2 className="text-base font-bold text-neutral-900 mb-3">
                  Amenities &amp; Highlights
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {amenities.map((amenity) => (
                    <div key={amenity} className="flex items-center gap-2 text-xs text-neutral-700">
                      <CheckCircle2 className="w-4 h-4 text-[#10A352] shrink-0" />
                      <span>{amenity}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <aside className="lg:col-span-4 space-y-5">
          <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#116636]">
                  VERIFIED ADVISOR
                </p>
                <h2 className="font-display text-xl font-bold text-[#0B4F28] mt-1">
                  {property.agent.name}
                </h2>
                <p className="text-xs text-neutral-600 flex items-center gap-1.5 mt-1">
                  <Building2 className="w-3.5 h-3.5 text-[#0B4F28]" />
                  <span>{property.agent.agencyName}</span>
                </p>
              </div>

              {property.agent.verified && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#E8F5EE] text-[#0B4F28] text-[11px] font-semibold">
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>Approved</span>
                </span>
              )}
            </div>

            {!hasAgentDetails && (
              <p className="text-xs text-neutral-500">
                Advisor profile details are not included in the current property API response.
              </p>
            )}

            {property.agent.reraNumber && (
              <p className="text-xs text-neutral-500">
                Agent RERA ID:{' '}
                <span className="font-medium text-neutral-800">{property.agent.reraNumber}</span>
              </p>
            )}

            {unlockedContact ? (
              <div className="rounded-xl bg-[#F3F9F6] border border-[#0B4F28]/25 p-4 space-y-3">
                <p className="text-xs font-semibold text-[#0B4F28] flex items-center gap-1.5">
                  <KeyRound className="w-4 h-4" />
                  <span>Agent Contact Unlocked</span>
                </p>
                <div className="space-y-2 text-sm">
                  {unlockedContact.phone && (
                    <a
                      href={`tel:${unlockedContact.phone}`}
                      className="flex items-center gap-2.5 text-neutral-900 font-semibold hover:text-[#0B4F28]"
                    >
                      <Phone className="w-4 h-4 text-[#0B4F28]" />
                      <span className="tabular-nums">{unlockedContact.phone}</span>
                    </a>
                  )}
                  {unlockedContact.email && (
                    <a
                      href={`mailto:${unlockedContact.email}`}
                      className="flex items-center gap-2.5 text-neutral-800 hover:text-[#0B4F28] break-all"
                    >
                      <Mail className="w-4 h-4 text-[#0B4F28] shrink-0" />
                      <span>{unlockedContact.email}</span>
                    </a>
                  )}
                </div>
              </div>
            ) : (
              <div className="rounded-xl bg-neutral-50 border border-neutral-200 p-4 space-y-3">
                <div className="flex items-start gap-2.5 text-xs text-neutral-600">
                  <Lock className="w-4 h-4 text-[#0B4F28] shrink-0 mt-0.5" />
                  <p>
                    Agent phone number and email are protected on public pages. Use 1 Contact
                    Unlock Credit to reveal direct advisor contact details.
                  </p>
                </div>

                {user && user.role === 'customer' && (
                  <p className="text-xs font-semibold text-[#0B4F28] tabular-nums">
                    Available Unlock Credits: {user.unlockCredits}
                  </p>
                )}

                <button
                  type="button"
                  disabled={unlocking}
                  onClick={handleUnlockContact}
                  className="w-full py-3 px-4 rounded-md bg-[#0B4F28] hover:bg-[#083D1E] text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
                >
                  {unlocking
                    ? 'Unlocking Contact...'
                    : user
                      ? 'Unlock Agent Contact (1 Credit)'
                      : 'Sign In to Unlock Contact'}
                </button>
              </div>
            )}

           {user?.role === 'customer' && 
              user.unlockCredits === 0 &&
              !unlockedContact && (
                <button
                  type="button"
                  onClick={() => navigate('/dashboard/user')}
                  className="w-full py-2.5 rounded-md border border-[#0B4F28] text-[#0B4F28] text-xs font-semibold hover:bg-[#F3F9F6] cursor-pointer"
                >
                  Get More Unlock Credits (Subscription Plans)
                </button>
              )}
          </div>
        </aside>
      </div>
    </div>
  );
}

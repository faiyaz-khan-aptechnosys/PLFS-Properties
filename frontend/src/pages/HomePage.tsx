import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Building,
  CheckCircle2,
  Diamond,
  FileCheck,
  Gift,
  Headphones,
  Home as HomeIcon,
  IndianRupee,
  MapPin,
  Search,
  ShieldCheck,
  Star,
} from 'lucide-react';
import type { MumbaiZone, PublicPropertyDTO } from '../types';
import { PLFS_IMAGES } from '../constants/images';
import { apiRequest } from '../utils/api';
import { formatInrFromPaise, BUY_BUDGET_RANGES, RENT_BUDGET_RANGES } from '../utils/currency';
import { usePageSeo } from '../utils/seo';
import { useAuth } from '../context/AuthContext';
import { PropertyCard } from '../components/PropertyCard';


type HomePlan = {
  id: string;
  code: string;
  name: string;
  subtitle: string;
  pricePaise: number;
  billingLabel: string;
  validityDays: number;
  unlockCreditsIncluded: number;
  features: string[];
  mostPopular?: boolean;
};

type ApiProperty = Record<string, unknown> & {
  id?: string;
  _id?: string;
};

type PropertiesApiResponse = {
  properties?: ApiProperty[];
  items?: ApiProperty[];
};

type PlansApiResponse = {
  plans?: Array<{
    _id?: string;
    id?: string;
    code?: string;
    name?: string;
    description?: string;
    pricePaise?: number;
    contactCredits?: number;
    validityDays?: number;
    isActive?: boolean;
  }>;
};

function normalizeProperties(response: PropertiesApiResponse): PublicPropertyDTO[] {
  const rows = Array.isArray(response.properties)
    ? response.properties
    : Array.isArray(response.items)
      ? response.items
      : [];

  return rows.map((row) => {
    const id = String(row.id ?? row._id ?? '');
    const imageUrls = Array.isArray(row.imageUrls) ? row.imageUrls : undefined;

    const propertyType = String(row.propertyType ?? '').toLowerCase();
    const category =
      row.category ??
      (propertyType.includes('commercial')
        ? 'commercial'
        : propertyType.includes('land') || propertyType.includes('plot')
          ? 'land_plots'
          : 'residential');

    return {
      ...row,
      id,
      category,
      images: row.images ?? imageUrls,
      carpetAreaSqFt: row.carpetAreaSqFt ?? row.areaSqFt,
    } as unknown as PublicPropertyDTO;
  }).filter((property) => Boolean(property.id));
}

function normalizePlans(response: PlansApiResponse): HomePlan[] {
  if (!Array.isArray(response.plans)) return [];

  return response.plans
    .filter((plan) => plan.isActive !== false)
    .map((plan, index) => {
      const credits = Number(plan.contactCredits ?? 0);
      const validityDays = Number(plan.validityDays ?? 0);
      const code = String(plan.code ?? '');
      return {
        id: String(plan._id ?? plan.id ?? code),
        code,
        name: String(plan.name ?? 'Subscription Plan'),
        subtitle: String(plan.description ?? `${credits} agent contact unlock credits`),
        pricePaise: Number(plan.pricePaise ?? 0),
        billingLabel: `${validityDays} days`,
        validityDays,
        unlockCreditsIncluded: credits,
        features: [
          `${credits} agent contact unlock credits`,
          `${validityDays} days validity`,
          'One-time payment',
          'Unused credits expire with the plan',
        ],
        mostPopular: code === 'smart' || index === 1,
      };
    });
}

const ZONES: Array<MumbaiZone | 'All'> = [
  'All',
  'West Zone',
  'South Zone',
  'Central Zone',
  'East Zone',
  'North Zone',
];

const TOP_AREAS = [
  { name: 'Andheri', sub: 'Western Mumbai', img: PLFS_IMAGES.apartmentExterior },
  { name: 'Bandra', sub: 'Western Mumbai', img: PLFS_IMAGES.mumbaiSealink },
  { name: 'Thane', sub: 'Thane', img: PLFS_IMAGES.plotVilla },
  { name: 'Powai', sub: 'Central Mumbai', img: PLFS_IMAGES.livingInterior },
  { name: 'Dadar', sub: 'Central Mumbai', img: PLFS_IMAGES.commercialOffice },
];

const TESTIMONIALS = [
  {
    name: 'Rohan & Meera Nair',
    role: 'Homebuyers · Andheri West',
    quote:
      'PLFS Properties connected us directly with a RERA-verified advisor for our 3 BHK in Andheri West. Zero spam calls and transparent paperwork from site visit to registration.',
  },
  {
    name: 'Siddharth Joshi',
    role: 'Founder · BKC Advisory',
    quote:
      'Finding a plug-and-play Grade-A office in BKC usually takes months. Using the commercial filters and contact unlock credits, we shortlisted and closed within two weeks.',
  },
  {
    name: 'Ananya Deshpande',
    role: 'Tenant · Bandra West',
    quote:
      'Every listing matched the photos and carpet area promised. Knowing all agents on the platform are admin-verified gave our family complete peace of mind.',
  },
];

export function HomePage({ navigate }: { navigate: (path: string) => void }) {
  usePageSeo({
    title: 'PLFS Properties – Find Your Perfect Property in Mumbai',
    description:
      'Explore verified residential, commercial, land, and plot properties across Mumbai. Connect directly with approved agents on PLFS Properties.',
    canonicalPath: '/',
  });

  const { user, openAuthModal, notify } = useAuth();
  const [searchMode, setSearchMode] = useState<'buy' | 'rent'>('buy');
  const [locationInput, setLocationInput] = useState('');
  const [propertyTypeInput, setPropertyTypeInput] = useState('');
  const [budgetId, setBudgetId] = useState('any');

  const [featured, setFeatured] = useState<PublicPropertyDTO[]>([]);
  const [hotDeals, setHotDeals] = useState<PublicPropertyDTO[]>([]);
  const [activeZone, setActiveZone] = useState<MumbaiZone | 'All'>('All');
  const [plans, setPlans] = useState<HomePlan[]>([]);
  const [categoryCounts, setCategoryCounts] = useState({
    newLaunch: 0,
    readyToMove: 0,
    underConstruction: 0,
  });
  const [loadingFeatured, setLoadingFeatured] = useState(true);
  const [loadingHot, setLoadingHot] = useState(true);

  useEffect(() => {
    let cancelled = false;

    apiRequest<PropertiesApiResponse>('/api/properties?featured=true&limit=3')
      .then((res) => {
        if (!cancelled) setFeatured(normalizeProperties(res));
      })
      .catch(() => {
        if (!cancelled) setFeatured([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingFeatured(false);
      });

    apiRequest<PropertiesApiResponse>('/api/properties?limit=100')
      .then((res) => {
        if (cancelled) return;
        const properties = normalizeProperties(res);
        setCategoryCounts({
          newLaunch: properties.filter((p) => p.possessionStatus === 'New Launch').length,
          readyToMove: properties.filter((p) => p.possessionStatus === 'Ready to Move').length,
          underConstruction: properties.filter((p) => p.possessionStatus === 'Under Construction').length,
        });
      })
      .catch(() => {
        if (!cancelled) {
          setCategoryCounts({ newLaunch: 0, readyToMove: 0, underConstruction: 0 });
        }
      });

    apiRequest<PlansApiResponse>('/api/plans')
      .then((res) => {
        if (!cancelled) setPlans(normalizePlans(res));
      })
      .catch(() => {
        if (!cancelled) setPlans([]);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoadingHot(true);

    const params = new URLSearchParams({ hotDeal: 'true', limit: '3' });
    if (activeZone !== 'All') params.set('zone', activeZone);

    apiRequest<PropertiesApiResponse>(`/api/properties?${params.toString()}`)
      .then((res) => {
        if (!cancelled) setHotDeals(normalizeProperties(res));
      })
      .catch(() => {
        if (!cancelled) setHotDeals([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingHot(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeZone]);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (locationInput) params.set('locality', locationInput);
    if (propertyTypeInput) params.set('propertyType', propertyTypeInput);

    const ranges = searchMode === 'buy' ? BUY_BUDGET_RANGES : RENT_BUDGET_RANGES;
    const selectedRange = ranges.find((r) => r.id === budgetId);
    if (selectedRange?.minPaise !== undefined) params.set('minBudget', String(selectedRange.minPaise));
    if (selectedRange?.maxPaise !== undefined) params.set('maxBudget', String(selectedRange.maxPaise));

    const base = searchMode === 'buy' ? '/buy' : '/rent';
    const qs = params.toString();
    navigate(qs ? `${base}?${qs}` : base);
  };

  const handlePlanSelect = (plan: HomePlan) => {
    if (!user) {
      openAuthModal('login');
      return;
    }
    if (!['customer', 'user'].includes(String(user.role))) {
      notify('Subscriptions apply to Customer accounts.', 'info');
      return;
    }
    // Paid plans must be activated only after verified payment confirmation.
    // The Razorpay checkout UI is a separate integration step; never activate a plan here.
    notify(`Secure checkout for ${plan.name} is not enabled yet. Please try again shortly.`, 'info');
  };

  const activeBudgetRanges = searchMode === 'buy' ? BUY_BUDGET_RANGES : RENT_BUDGET_RANGES;

  return (
    <div>
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden bg-neutral-900">
        <img
          src={PLFS_IMAGES.heroHome}
          alt="Golden hour Mumbai skyline with miniature home and house key"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/55 via-black/30 to-black/15" />

        <div className="relative max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-16 sm:pt-12 sm:pb-24 min-h-[540px] flex flex-col justify-between">
          <div className="flex justify-end">
            <p className="text-xs sm:text-sm font-medium text-white/95 bg-black/25 backdrop-blur-xs px-3 py-1 rounded">
              Creating Connections Between You and Your Dream Home.
            </p>
          </div>

          <div className="max-w-3xl mt-8 sm:mt-10 space-y-4">
            <p className="text-xs sm:text-sm font-medium tracking-[0.18em] uppercase text-white/90">
              YOUR DREAM HOME AWAITS
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[54px] font-bold text-white leading-[1.1] text-balance drop-shadow-sm">
              Find Your Perfect Property in Mumbai
            </h1>
            <p className="text-base sm:text-lg text-white/95 max-w-xl leading-relaxed">
              Explore verified residential and commercial properties. Discover your dream home with confidence.
            </p>

            {/* Tabbed Search Bar matching home_01.png */}
            <div className="pt-4">
              <div className="inline-flex rounded-t-lg overflow-hidden shadow-md">
                <button
                  type="button"
                  onClick={() => {
                    setSearchMode('buy');
                    setBudgetId('any');
                  }}
                  className={`inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold transition-colors cursor-pointer ${
                    searchMode === 'buy'
                      ? 'bg-[#0B4F28] text-white'
                      : 'bg-[#083D1E]/90 text-white/80 hover:text-white'
                  }`}
                >
                  <HomeIcon className="w-4 h-4" />
                  <span>Buy</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSearchMode('rent');
                    setBudgetId('any');
                  }}
                  className={`inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold transition-colors cursor-pointer ${
                    searchMode === 'rent'
                      ? 'bg-[#0B4F28] text-white'
                      : 'bg-[#083D1E]/90 text-white/80 hover:text-white'
                  }`}
                >
                  <Building className="w-4 h-4" />
                  <span>Rent</span>
                </button>
              </div>

              <form
                onSubmit={handleHeroSearch}
                className="bg-white rounded-b-lg rounded-tr-lg p-3 sm:p-4 shadow-xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center"
              >
                <div className="lg:col-span-3 flex items-center gap-2.5 border border-neutral-200 rounded-md px-3 py-2.5">
                  <MapPin className="w-4 h-4 text-[#0B4F28] shrink-0" />
                  <div className="min-w-0 flex-1">
                    <label htmlFor="hero-location" className="block text-[11px] font-semibold text-neutral-700">
                      Location
                    </label>
                    <select
                      id="hero-location"
                      value={locationInput}
                      onChange={(e) => setLocationInput(e.target.value)}
                      className="w-full text-xs text-neutral-600 bg-transparent focus:outline-none cursor-pointer"
                    >
                      <option value="">Select Location</option>
                      <option value="Andheri West">Andheri West</option>
                      <option value="Bandra West">Bandra West</option>
                      <option value="Powai">Powai</option>
                      <option value="Worli">Worli</option>
                      <option value="Dadar">Dadar</option>
                      <option value="Thane">Thane</option>
                      <option value="Chembur">Chembur</option>
                    </select>
                  </div>
                </div>

                <div className="lg:col-span-3 flex items-center gap-2.5 border border-neutral-200 rounded-md px-3 py-2.5">
                  <HomeIcon className="w-4 h-4 text-[#0B4F28] shrink-0" />
                  <div className="min-w-0 flex-1">
                    <label htmlFor="hero-type" className="block text-[11px] font-semibold text-neutral-700">
                      Property
                    </label>
                    <select
                      id="hero-type"
                      value={propertyTypeInput}
                      onChange={(e) => setPropertyTypeInput(e.target.value)}
                      className="w-full text-xs text-neutral-600 bg-transparent focus:outline-none cursor-pointer"
                    >
                      <option value="">Any Type</option>
                      <option value="Apartment">Apartment</option>
                      <option value="Flat">Flat</option>
                      <option value="Villa">Villa</option>
                      <option value="Office Space">Office Space</option>
                      <option value="Showroom">Showroom</option>
                      <option value="NA Plot">NA Plot</option>
                      <option value="Residential Plot">Residential Plot</option>
                    </select>
                  </div>
                </div>

                <div className="lg:col-span-3 flex items-center gap-2.5 border border-neutral-200 rounded-md px-3 py-2.5">
                  <IndianRupee className="w-4 h-4 text-[#0B4F28] shrink-0" />
                  <div className="min-w-0 flex-1">
                    <label htmlFor="hero-budget" className="block text-[11px] font-semibold text-neutral-700">
                      Budget
                    </label>
                    <select
                      id="hero-budget"
                      value={budgetId}
                      onChange={(e) => setBudgetId(e.target.value)}
                      className="w-full text-xs text-neutral-600 bg-transparent focus:outline-none cursor-pointer"
                    >
                      {activeBudgetRanges.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="lg:col-span-3">
                  <button
                    type="submit"
                    className="w-full py-3.5 px-4 rounded-md bg-[#0B4F28] hover:bg-[#083D1E] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Search className="w-4 h-4" />
                    <span>Search Properties</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* 2. FEATURED PROJECTS */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
          <div>
            <p className="text-xs font-semibold tracking-wider uppercase text-[#116636]">
              FEATURED PROJECTS
            </p>
            <h2 className="font-display text-3xl font-bold text-[#0B4F28] mt-1">
              Trending Projects in Mumbai
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/properties')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B4F28] hover:underline cursor-pointer self-start sm:self-auto"
          >
            <span>See All</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {loadingFeatured ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-80 rounded-xl bg-neutral-100 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featured.map((prop) => (
              <PropertyCard key={prop.id} property={prop} navigate={navigate} />
            ))}
          </div>
        )}
      </section>

      {/* 3. 4-COLUMN VALUE STRIP */}
      <section className="bg-[#F2F7F4] border-y border-[#E1EFE7]">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-9 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              icon: HomeIcon,
              title: 'Wide Range Of Properties',
              desc: 'Explore residential, commercial, and land options for every budget',
            },
            {
              icon: ShieldCheck,
              title: 'Verified Listings',
              desc: 'Every property & advisor is RERA-checked for your peace of mind',
            },
            {
              icon: Headphones,
              title: 'Expert Support',
              desc: 'Connect directly with approved Mumbai property specialists anytime',
            },
            {
              icon: FileCheck,
              title: 'Easy & Secure Process',
              desc: 'Transparent workflow from discovery to site visit and closing',
            },
          ].map((f) => (
            <div key={f.title} className="flex items-start gap-3.5">
              <div className="w-12 h-12 rounded-full bg-[#0B4F28] text-white flex items-center justify-center shrink-0">
                <f.icon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-[#0B4F28]">{f.title}</h3>
                <p className="text-xs text-neutral-600 mt-1 leading-relaxed">{f.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. SUBSCRIPTION PLANS */}
      <section className="max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-3 text-xs font-semibold tracking-widest uppercase text-[#0B4F28]">
            <span className="w-8 h-px bg-[#0B4F28]" />
            <span>SUBSCRIPTION PLANS</span>
            <span className="w-8 h-px bg-[#0B4F28]" />
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#0B4F28] mt-2">
            Choose a Plan That Fits Your Needs
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
          {(plans.length
            ? plans
            : [
                {
                  id: 'free',
                  code: 'free',
                  name: 'Free Access',
                  subtitle: 'Basic Property search',
                  pricePaise: 0,
                  billingLabel: 'Lifetime',
                  validityDays: 3650,
                  unlockCreditsIncluded: 2,
                  features: [
                    'Browse verified properties across Mumbai',
                    'Get general property updates',
                    'Save up to 3 properties & 2 contact unlocks',
                  ],
                },
                {
                  id: 'premium',
                  code: 'premium',
                  name: 'Premium Plan',
                  subtitle: 'Unlock more options',
                  pricePaise: 50_000,
                  billingLabel: 'Month',
                  validityDays: 30,
                  unlockCreditsIncluded: 12,
                  mostPopular: true,
                  features: [
                    'Access to exclusive verified listings',
                    '12 Agent Contact Unlock Credits (30-day validity)',
                    'Get personalized requirement matches',
                    'Priority Customer Support',
                  ],
                },
              ]
          ).map((plan) => (
            <div
              key={plan.id}
              className={`relative rounded-2xl p-8 flex flex-col justify-between transition-shadow ${
                plan.mostPopular
                  ? 'bg-gradient-to-br from-[#F3FAF6] to-white border-2 border-[#0B4F28] shadow-lg'
                  : 'bg-white border border-neutral-200 shadow-sm'
              }`}
            >
              {plan.mostPopular && (
                <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-5 py-1 rounded-full bg-[#0B4F28] text-white text-xs font-semibold">
                  Most Popular
                </span>
              )}

              <div>
                <div className="flex items-center gap-3.5 mb-5">
                  <div
                    className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${
                      plan.mostPopular
                        ? 'bg-[#26A65B]/20 text-[#0B4F28]'
                        : 'bg-emerald-50 text-[#0B4F28]'
                    }`}
                  >
                    {plan.mostPopular ? (
                      <Diamond className="w-5 h-5" />
                    ) : (
                      <Gift className="w-5 h-5" />
                    )}
                  </div>
                  <div>
                    <h3 className="font-display text-xl font-bold text-[#0B4F28]">
                      {plan.name}
                    </h3>
                    <p className="text-xs text-neutral-500">{plan.subtitle}</p>
                  </div>
                </div>

                <p className="font-display text-3xl font-bold text-neutral-900 mb-6 tabular-nums">
                  {formatInrFromPaise(plan.pricePaise)}{' '}
                  <span className="text-base font-sans font-normal text-neutral-600">
                    / {plan.billingLabel}
                  </span>
                </p>

                <ul className="space-y-3 mb-8">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5 text-sm text-neutral-700">
                      <CheckCircle2 className="w-4 h-4 text-[#10A352] shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                disabled={false}
                onClick={() => handlePlanSelect(plan)}
                className={`w-full py-3 rounded-full text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60 ${
                  plan.mostPopular
                    ? 'bg-[#0B4F28] hover:bg-[#083D1E] text-white'
                    : 'bg-white border border-[#0B4F28] text-[#0B4F28] hover:bg-[#F3F9F6]'
                }`}
              >
                {plan.mostPopular ? 'Subscribe Now' : 'View Plan'}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* 5. EXPLORE PROPERTIES BY CATEGORY */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
          <div>
            <p className="text-xs font-semibold tracking-wider uppercase text-[#116636]">
              PROPERTY CATEGORIES
            </p>
            <h2 className="font-display text-3xl font-bold text-[#0B4F28] mt-1">
              Explore Properties by Category
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/properties')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B4F28] hover:underline cursor-pointer self-start sm:self-auto"
          >
            <span>View All Properties</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              title: 'New Launches',
              count: `${categoryCounts.newLaunch} Available Properties`,
              img: PLFS_IMAGES.heroBalcony,
              path: '/properties?possessionStatus=New+Launch',
            },
            {
              title: 'Ready to Move',
              count: `${categoryCounts.readyToMove} Available Properties`,
              img: PLFS_IMAGES.apartmentExterior,
              path: '/properties?possessionStatus=Ready+to+Move',
            },
            {
              title: 'Under Construction',
              count: `${categoryCounts.underConstruction} Available Properties`,
              img: PLFS_IMAGES.plotVilla,
              path: '/properties?possessionStatus=Under+Construction',
            },
          ].map((cat) => (
            <button
              key={cat.title}
              type="button"
              onClick={() => navigate(cat.path)}
              className="group relative h-56 rounded-xl overflow-hidden text-left shadow-sm hover:shadow-md transition-shadow cursor-pointer"
            >
              <img
                src={cat.img}
                alt={cat.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-x-3 bottom-3 bg-white/95 backdrop-blur-xs rounded-lg px-4 py-3 flex items-center justify-between shadow">
                <div>
                  <p className="text-sm font-bold text-neutral-900">{cat.title}</p>
                  <p className="text-xs text-neutral-500">{cat.count}</p>
                </div>
                <span className="w-8 h-8 rounded-full border border-[#0B4F28]/40 text-[#0B4F28] flex items-center justify-center group-hover:bg-[#0B4F28] group-hover:text-white transition-colors">
                  <ArrowRight className="w-4 h-4" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 6. HOT SELLING PROPERTIES IN MUMBAI */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-6">
          <p className="text-xs font-semibold tracking-wider uppercase text-[#116636]">
            HOT DEALS
          </p>
          <h2 className="font-display text-3xl font-bold text-[#0B4F28] mt-1">
            Hot Selling Properties in Mumbai
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 mb-7">
          {ZONES.map((zone) => (
            <button
              key={zone}
              type="button"
              onClick={() => setActiveZone(zone)}
              className={`px-4 py-2 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
                activeZone === zone
                  ? 'bg-[#0B4F28] text-white border-[#0B4F28]'
                  : 'bg-white text-neutral-700 border-neutral-300 hover:border-[#0B4F28]'
              }`}
            >
              {zone}
            </button>
          ))}
        </div>

        {loadingHot ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-80 rounded-xl bg-neutral-100 animate-pulse" />
            ))}
          </div>
        ) : hotDeals.length === 0 ? (
          <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-8 text-center">
            <p className="text-sm text-neutral-600">
              No hot deals currently tagged in {activeZone}. Explore all verified listings instead.
            </p>
            <button
              type="button"
              onClick={() => setActiveZone('All')}
              className="mt-3 px-4 py-2 rounded-md bg-[#0B4F28] text-white text-xs font-semibold cursor-pointer"
            >
              Show All Zones
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {hotDeals.map((prop) => (
              <PropertyCard key={prop.id} property={prop} navigate={navigate} />
            ))}
          </div>
        )}
      </section>

      {/* 7. TOP AREAS IN MUMBAI */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-semibold tracking-wider uppercase text-[#116636]">
              POPULAR LOCALITIES
            </p>
            <h2 className="font-display text-3xl font-bold text-[#0B4F28] mt-1">
              Top Areas in Mumbai
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/properties')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B4F28] hover:underline cursor-pointer self-start sm:self-auto"
          >
            <span>View All Locations</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {TOP_AREAS.map((area) => (
            <button
              key={area.name}
              type="button"
              onClick={() => navigate(`/properties?locality=${encodeURIComponent(area.name)}`)}
              className="flex items-center gap-3 p-3 rounded-xl border border-neutral-200 bg-white hover:border-[#0B4F28] hover:shadow-sm transition-all text-left cursor-pointer"
            >
              <img
                src={area.img}
                alt={`${area.name}, ${area.sub}`}
                referrerPolicy="no-referrer"
                className="w-14 h-12 rounded-md object-cover shrink-0"
              />
              <div className="min-w-0">
                <p className="text-sm font-bold text-neutral-900 truncate">{area.name}</p>
                <p className="text-xs text-neutral-500 truncate">{area.sub}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 8. CLIENT TESTIMONIALS */}
      <section className="bg-[#EEF6F1] py-14">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-4 space-y-3">
            <p className="text-xs font-semibold text-[#116636]">What Our Clients Say</p>
            <h2 className="font-display text-3xl font-bold text-[#0B4F28] leading-tight">
              Trusted by Thousands of Happy Homeowners
            </h2>
            <p className="text-xs font-serif italic text-neutral-600">
              Real Stories, Real Experiences.
            </p>
            <div className="flex items-center gap-1.5 pt-1">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star key={s} className="w-5 h-5 text-[#0B4F28] fill-[#0B4F28]" />
              ))}
              <span className="ml-2 text-base font-bold text-[#0B4F28] tabular-nums">4.8/5</span>
            </div>
            <p className="text-xs text-neutral-600">Based on 1,200+ verified reviews</p>
          </div>

          <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-3 gap-5">
            {TESTIMONIALS.map((t) => (
              <div
                key={t.name}
                className="bg-white rounded-xl p-5 border border-neutral-200/80 shadow-xs flex flex-col justify-between"
              >
                <p className="text-xs text-neutral-700 leading-relaxed">“{t.quote}”</p>
                <div className="mt-4 pt-3 border-t border-neutral-100">
                  <p className="text-sm font-semibold text-[#0B4F28]">{t.name}</p>
                  <p className="text-[11px] text-neutral-500">{t.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 9. LAND, PLOTS & NRI ADVISORY BANNER */}
      <section className="bg-gradient-to-r from-[#DFF1E7] via-[#C3E5D3] to-[#9ED4BA] py-12">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#0B4F28]">
              NEW CATEGORY SPOTLIGHT
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#063B1D] mt-1">
              Explore Clear-Title Land &amp; NA Plots Across Mumbai MMR
            </h2>
            <p className="text-sm text-neutral-800 mt-2">
              Browse CIDCO-sanctioned residential plots in Panvel, coastal villa plots in Alibaug, and commercial land parcels with verified documentation.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/land-plots')}
              className="px-6 py-3 rounded-md bg-[#0B4F28] hover:bg-[#083D1E] text-white text-sm font-semibold cursor-pointer"
            >
              Browse Land &amp; Plots
            </button>
            <button
              type="button"
              onClick={() => navigate('/residential')}
              className="px-6 py-3 rounded-md bg-white hover:bg-neutral-50 text-[#0B4F28] text-sm font-semibold border border-[#0B4F28]/30 cursor-pointer"
            >
              View Residential
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

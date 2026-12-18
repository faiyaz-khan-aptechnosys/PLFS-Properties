import { useEffect, useMemo, useState } from 'react';
import { Filter, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import type {
  FurnishingStatus,
  ListingType,
  PossessionStatus,
  PreferredTenant,
  PropertyCategory,
  PublicPropertyDTO,
} from '../types';
import { PLFS_IMAGES } from '../constants/images';
import { apiRequest } from '../utils/api';
import { BUY_BUDGET_RANGES, RENT_BUDGET_RANGES } from '../utils/currency';
import { usePageSeo } from '../utils/seo';
import { PropertyCard } from '../components/PropertyCard';
import { TrustAndWhySection } from '../components/TrustAndWhySection';

export type ListingsPreset =
  | 'buy'
  | 'rent'
  | 'commercial'
  | 'residential'
  | 'land_plots'
  | 'all';

interface ListingsPageProps {
  preset: ListingsPreset;
  queryString: string;
  navigate: (path: string) => void;
}

const PRESET_CONFIG: Record<
  ListingsPreset,
  {
    eyebrow: string;
    title: string;
    subtitle: string;
    heroImage: string;
    breadcrumb: string;
    defaultListingType: ListingType | 'all';
    defaultCategory: PropertyCategory | 'all';
    propertyTypes: string[];
  }
> = {
  buy: {
    eyebrow: 'FIND YOUR DREAM HOME',
    title: 'Buy Property in Mumbai',
    subtitle: 'Explore verified residential and commercial properties. Discover your dream home with confidence.',
    heroImage: PLFS_IMAGES.heroBalcony,
    breadcrumb: 'Buy Property',
    defaultListingType: 'buy',
    defaultCategory: 'residential',
    propertyTypes: ['Apartment', 'Villa', 'Flat'],
  },
  rent: {
    eyebrow: 'FIND YOUR DREAM HOME',
    title: 'Find Your Perfect Rental Home in Mumbai',
    subtitle: 'Explore verified residential rental homes with transparent lease terms and approved advisors.',
    heroImage: PLFS_IMAGES.aboutHandover,
    breadcrumb: 'Rent Property',
    defaultListingType: 'rent',
    defaultCategory: 'residential',
    propertyTypes: ['Apartment', 'Villa', 'Flat'],
  },
  commercial: {
    eyebrow: 'COMMERCIAL REAL ESTATE',
    title: 'Find Your Perfect Commercial Property in Mumbai',
    subtitle: 'Grade-A office suites, high-street showrooms, retail spaces, and commercial land across BKC, Lower Parel & Andheri.',
    heroImage: PLFS_IMAGES.commercialOffice,
    breadcrumb: 'Commercial',
    defaultListingType: 'all',
    defaultCategory: 'commercial',
    propertyTypes: ['Office Space', 'Retail Shop', 'Showroom', 'Commercial Land', 'Co-Working'],
  },
  residential: {
    eyebrow: 'RESIDENTIAL PORTFOLIO',
    title: 'Verified Residential Properties in Mumbai',
    subtitle: 'Curated apartments, flats, and villas across Mumbai’s prime residential corridors.',
    heroImage: PLFS_IMAGES.apartmentExterior,
    breadcrumb: 'Residential',
    defaultListingType: 'all',
    defaultCategory: 'residential',
    propertyTypes: ['Apartment', 'Villa', 'Flat'],
  },
  land_plots: {
    eyebrow: 'LAND & PLOTS',
    title: 'Verified Land & NA Plots Across Mumbai MMR',
    subtitle: 'Clear-title NA plots, CIDCO residential parcels, and weekend villa land in Panvel and Alibaug.',
    heroImage: PLFS_IMAGES.plotVilla,
    breadcrumb: 'Land & Plots',
    defaultListingType: 'buy',
    defaultCategory: 'land_plots',
    propertyTypes: ['NA Plot', 'Residential Plot', 'Agricultural Land'],
  },
  all: {
    eyebrow: 'PROPERTY DISCOVERY',
    title: 'Explore All Verified Properties',
    subtitle: 'Search across residential homes, rentals, commercial hubs, and clear-title plots.',
    heroImage: PLFS_IMAGES.mumbaiSealink,
    breadcrumb: 'All Properties',
    defaultListingType: 'all',
    defaultCategory: 'all',
    propertyTypes: [
      'Apartment',
      'Villa',
      'Flat',
      'Office Space',
      'Showroom',
      'NA Plot',
      'Residential Plot',
    ],
  },
};


// Convert the backend MongoDB property shape into the frontend card/detail shape.
// The public API intentionally does not expose agent contact information.
interface ApiProperty {
  _id: string;
  title: string;
  description?: string;
  propertyType: 'residential' | 'commercial' | 'Land' | 'Plot';
  listingType: ListingType;
  pricePaise: number;
  depositPaise?: number;
  locality: string;
  city: string;
  state?: string;
  pincode?: string;
  areaSqFt: number;
  bedrooms?: number;
  bathrooms?: number;
  imageUrls?: string[];
  createdAt?: string;
  updatedAt?: string;
}

function mapApiPropertyToDto(property: ApiProperty): PublicPropertyDTO {
  const id = String(property._id);
  const category: PropertyCategory =
    property.propertyType === 'commercial'
      ? 'commercial'
      : property.propertyType === 'Land' || property.propertyType === 'Plot'
        ? 'land_plots'
        : 'residential';

  const frontendPropertyType =
    property.propertyType === 'commercial'
      ? 'Office Space'
      : property.propertyType === 'Land'
        ? 'Agricultural Land'
        : property.propertyType === 'Plot'
          ? 'Residential Plot'
          : 'Apartment';

  const images = Array.isArray(property.imageUrls)
    ? property.imageUrls.filter((url) => typeof url === 'string' && url.trim())
    : [];

  return {
    id,
    // The backend detail endpoint currently accepts MongoDB ObjectIds.
    slug: id,
    title: property.title || 'Property',
    description: property.description || '',
    listingType: property.listingType,
    category,
    propertyType: frontendPropertyType,
    city: property.city || '',
    locality: property.locality || '',
    zone: 'Central Zone',
    address: [property.locality, property.city, property.state, property.pincode]
      .filter(Boolean)
      .join(', '),
    pricePaise: Number(property.pricePaise) || 0,
    carpetAreaSqFt: Number(property.areaSqFt) || 0,
    bedrooms: property.bedrooms,
    bathrooms: property.bathrooms,
    bhkLabel: property.bedrooms ? `${property.bedrooms} BHK` : 'Details on request',
    possessionLabel: 'Contact for possession details',
    possessionStatus: 'Ready to Move',
    badgeText: property.listingType === 'rent' ? 'For Rent' : 'For Sale',
    isFeatured: false,
    isHotDeal: false,
    verified: false,
    archived: false,
    reraId: '',
    amenities: [],
    images: images.length ? images : [PLFS_IMAGES.apartmentExterior],
    agentId: '',
    agent: {
      id: '',
      name: 'PLFS Verified Agent',
      agencyName: 'PLFS Properties',
      city: property.city || '',
      verified: false,
    },
    createdAt: property.createdAt || new Date().toISOString(),
    isUnlocked: false,
    unlockedContact: null,
    isSaved: false,
  } as PublicPropertyDTO;
}

export function ListingsPage({ preset, queryString, navigate }: ListingsPageProps) {
  const cfg = PRESET_CONFIG[preset];

  usePageSeo({
    title: `${cfg.title} | PLFS Properties`,
    description: cfg.subtitle,
    canonicalPath: `/${preset === 'all' ? 'properties' : preset === 'land_plots' ? 'land-plots' : preset}`,
  });

  const urlParams = useMemo(() => new URLSearchParams(queryString), [queryString]);

  const [listingType, setListingType] = useState<ListingType | 'all'>(
    (urlParams.get('listingType') as ListingType | 'all') || cfg.defaultListingType
  );
  const [selectedTypes, setSelectedTypes] = useState<string[]>(() => {
    const t = urlParams.get('propertyType');
    return t ? t.split(',') : [];
  });
  const [cityFilter, setCityFilter] = useState(urlParams.get('city') || '');
  const [localityFilter, setLocalityFilter] = useState(urlParams.get('locality') || '');
  const [budgetPreset, setBudgetPreset] = useState('any');
  const [minBudgetRupees, setMinBudgetRupees] = useState('');
  const [maxBudgetRupees, setMaxBudgetRupees] = useState('');
  const [minArea, setMinArea] = useState('');
  const [maxArea, setMaxArea] = useState('');
  const [bedrooms, setBedrooms] = useState<number[]>([]);
  const [possessionStatuses, setPossessionStatuses] = useState<PossessionStatus[]>(() => {
    const p = urlParams.get('possessionStatus');
    return p ? [p as PossessionStatus] : [];
  });
  const [furnishings, setFurnishings] = useState<FurnishingStatus[]>([]);
  const [preferredTenant, setPreferredTenant] = useState<PreferredTenant | ''>('');
  const [searchText, setSearchText] = useState(urlParams.get('q') || '');
  const [sort, setSort] = useState<'newest' | 'price_asc' | 'price_desc' | 'area_desc'>('newest');
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<PublicPropertyDTO[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Sync preset changes when navigating between Buy / Rent / Commercial / Land
  useEffect(() => {
    setListingType(
      (urlParams.get('listingType') as ListingType | 'all') || cfg.defaultListingType
    );
    const t = urlParams.get('propertyType');
    setSelectedTypes(t ? t.split(',') : []);
    setLocalityFilter(urlParams.get('locality') || '');
    setCityFilter(urlParams.get('city') || '');
    const p = urlParams.get('possessionStatus');
    setPossessionStatuses(p ? [p as PossessionStatus] : []);
    setBudgetPreset('any');
    setMinBudgetRupees('');
    setMaxBudgetRupees('');
    setMinArea('');
    setMaxArea('');
    setBedrooms([]);
    setFurnishings([]);
    setPreferredTenant('');
    setPage(1);
  }, [preset, cfg.defaultListingType, urlParams]);

  useEffect(() => {
    let active = true;
    setLoading(true);

   const params = new URLSearchParams();

if (listingType !== 'all') {
  params.set('listingType', listingType);
}

// Backend accepts only these property types.
if (cfg.defaultCategory === 'residential') {
  params.set('propertyType', 'residential');
} else if (cfg.defaultCategory === 'commercial') {
  params.set('propertyType', 'commercial');
}

// Land and Plot are separate backend types.
// Don't filter them here, so both can be fetched.

if (cityFilter) params.set('city', cityFilter);
if (localityFilter) params.set('locality', localityFilter);

const budgetRanges =
  listingType === 'rent' ? RENT_BUDGET_RANGES : BUY_BUDGET_RANGES;

const presetObj = budgetRanges.find((b) => b.id === budgetPreset);

const urlMin = urlParams.get('minBudget');
const urlMax = urlParams.get('maxBudget');

if (minBudgetRupees) {
  params.set('minPrice', String(Number(minBudgetRupees) * 100));
} else if (presetObj?.minPaise !== undefined) {
  params.set('minPrice', String(presetObj.minPaise));
} else if (urlMin && budgetPreset === 'any') {
  params.set('minPrice', urlMin);
}

if (maxBudgetRupees) {
  params.set('maxPrice', String(Number(maxBudgetRupees) * 100));
} else if (presetObj?.maxPaise !== undefined) {
  params.set('maxPrice', String(presetObj.maxPaise));
} else if (urlMax && budgetPreset === 'any') {
  params.set('maxPrice', urlMax);
}

if (minArea) params.set('minArea', minArea);
if (maxArea) params.set('maxArea', maxArea);

// Map frontend sort values to backend sort values.
const sortMap: Record<string, string> = {
  newest: 'newest',
  price_asc: 'price_low',
  price_desc: 'price_high',
  area_desc: 'area_high',
};

params.set('sortBy', sortMap[sort] || 'newest');
params.set('page', String(page));
params.set('limit', '9');

    apiRequest<{
      success: boolean;
      message?: string;
      pagination: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
        hasNextPage: boolean;
        hasPreviousPage: boolean;
      };
      properties: ApiProperty[];
    }>(`/api/properties?${params.toString()}`)
      .then((res) => {
        if (!active) return;

        const backendProperties = Array.isArray(res.properties) ? res.properties : [];
        setItems(backendProperties.map(mapApiPropertyToDto));
        setTotal(Number(res.pagination?.total) || 0);
        setTotalPages(Math.max(1, Number(res.pagination?.totalPages) || 1));
      })
      .catch((error) => {
        if (!active) return;
        console.error('Failed to fetch properties:', error);
        setItems([]);
        setTotal(0);
        setTotalPages(1);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [
    preset,
    cfg.defaultCategory,
    listingType,
    selectedTypes,
    cityFilter,
    localityFilter,
    budgetPreset,
    minBudgetRupees,
    maxBudgetRupees,
    minArea,
    maxArea,
    bedrooms,
    possessionStatuses,
    furnishings,
    preferredTenant,
    searchText,
    sort,
    page,
    urlParams,
  ]);

  const toggleItem = <T,>(arr: T[], val: T, setter: (next: T[]) => void) => {
    setPage(1);
    setter(arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val]);
  };

  const resetFilters = () => {
    setListingType(cfg.defaultListingType);
    setSelectedTypes([]);
    setCityFilter('');
    setLocalityFilter('');
    setBudgetPreset('any');
    setMinBudgetRupees('');
    setMaxBudgetRupees('');
    setMinArea('');
    setMaxArea('');
    setBedrooms([]);
    setPossessionStatuses([]);
    setFurnishings([]);
    setPreferredTenant('');
    setSearchText('');
    setPage(1);
  };

  const budgetRanges = listingType === 'rent' ? RENT_BUDGET_RANGES : BUY_BUDGET_RANGES;

  return (
    <div>
      {/* HERO BANNER */}
      <section className="relative overflow-hidden bg-neutral-900">
        <img
          src={cfg.heroImage}
          alt={cfg.title}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/45 to-black/25" />
        <div className="relative max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-200">
            {cfg.eyebrow}
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold text-white mt-2 max-w-2xl leading-tight">
            {cfg.title}
          </h1>
          <p className="text-sm sm:text-base text-white/90 mt-3 max-w-xl leading-relaxed">
            {cfg.subtitle}
          </p>
          <a
            href="#listings-grid"
            className="inline-block mt-6 px-6 py-3 rounded-md bg-[#0B4F28] hover:bg-[#083D1E] text-white text-sm font-semibold transition-colors"
          >
            Explore Properties
          </a>
        </div>
      </section>

      {/* BREADCRUMB + MAIN CONTENT */}
      <div id="listings-grid" className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <nav aria-label="Breadcrumb" className="text-xs text-neutral-600 flex items-center gap-2">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                navigate('/');
              }}
              className="hover:text-[#0B4F28]"
            >
              Home
            </a>
            <span>/</span>
            <span className="font-semibold text-neutral-900">{cfg.breadcrumb}</span>
          </nav>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className="lg:hidden inline-flex items-center gap-2 px-3.5 py-2 rounded-md border border-neutral-300 text-xs font-semibold text-neutral-800 cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4 text-[#0B4F28]" />
            <span>{mobileFiltersOpen ? 'Hide Filters' : 'Filter Properties'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* FILTER SIDEBAR */}
          <aside
            className={`lg:col-span-3 border border-neutral-200 rounded-xl bg-white overflow-hidden ${
              mobileFiltersOpen ? 'block' : 'hidden lg:block'
            }`}
          >
            <div className="bg-[#EEF4F0] px-5 py-4 border-b border-neutral-200 flex items-center gap-2.5">
              <Filter className="w-4 h-4 text-[#0B4F28]" />
              <h2 className="text-base font-bold text-[#0B4F28]">Filter Properties</h2>
            </div>

            <div className="p-5 space-y-6 text-sm">
              {/* Keyword Search */}
              <div>
                <label htmlFor="filter-q" className="block text-xs font-bold text-neutral-900 mb-2">
                  Search Keyword
                </label>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="filter-q"
                    type="text"
                    value={searchText}
                    onChange={(e) => {
                      setPage(1);
                      setSearchText(e.target.value);
                    }}
                    placeholder="Project, locality..."
                    className="w-full pl-8 pr-3 py-2 text-xs border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0B4F28]"
                  />
                </div>
              </div>

              {/* Buy / Rent Toggle when preset allows both */}
              {(preset === 'commercial' || preset === 'residential' || preset === 'all') && (
                <div>
                  <p className="text-xs font-bold text-neutral-900 mb-2">Listing Purpose</p>
                  <div className="grid grid-cols-3 gap-1.5 bg-neutral-100 p-1 rounded-md">
                    {(['all', 'buy', 'rent'] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => {
                          setPage(1);
                          setListingType(t);
                        }}
                        className={`py-1.5 rounded text-xs font-semibold capitalize cursor-pointer ${
                          listingType === t
                            ? 'bg-white text-[#0B4F28] shadow-xs'
                            : 'text-neutral-600'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Property Type */}
              <div>
                <p className="text-xs font-bold text-neutral-900 mb-2.5">Property Type</p>
                <div className="space-y-2">
                  {cfg.propertyTypes.map((pt) => (
                    <label key={pt} className="flex items-center gap-2.5 text-xs text-neutral-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedTypes.includes(pt)}
                        onChange={() => toggleItem(selectedTypes, pt, setSelectedTypes)}
                        className="rounded border-neutral-300 text-[#0B4F28] focus:ring-[#0B4F28]"
                      />
                      <span>{pt}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Budget Range */}
              <div>
                <label htmlFor="filter-budget" className="block text-xs font-bold text-neutral-900 mb-2">
                  Budget Range
                </label>
                <select
                  id="filter-budget"
                  value={budgetPreset}
                  onChange={(e) => {
                    setPage(1);
                    setBudgetPreset(e.target.value);
                    setMinBudgetRupees('');
                    setMaxBudgetRupees('');
                  }}
                  className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#0B4F28]"
                >
                  {budgetRanges.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.label}
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  <input
                    type="number"
                    min="0"
                    placeholder="Min ₹"
                    aria-label="Minimum budget in rupees"
                    value={minBudgetRupees}
                    onChange={(e) => {
                      setPage(1);
                      setMinBudgetRupees(e.target.value);
                    }}
                    className="w-full px-2.5 py-1.5 text-xs border border-neutral-300 rounded-md"
                  />
                  <input
                    type="number"
                    min="0"
                    placeholder="Max ₹"
                    aria-label="Maximum budget in rupees"
                    value={maxBudgetRupees}
                    onChange={(e) => {
                      setPage(1);
                      setMaxBudgetRupees(e.target.value);
                    }}
                    className="w-full px-2.5 py-1.5 text-xs border border-neutral-300 rounded-md"
                  />
                </div>
              </div>

              {/* Carpet Area */}
              <div>
                <p className="text-xs font-bold text-neutral-900 mb-2">Carpet Area (Sq. Ft.)</p>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min="0"
                    placeholder="Min Sq.Ft"
                    aria-label="Minimum carpet area"
                    value={minArea}
                    onChange={(e) => {
                      setPage(1);
                      setMinArea(e.target.value);
                    }}
                    className="w-full px-2.5 py-1.5 text-xs border border-neutral-300 rounded-md"
                  />
                  <input
                    type="number"
                    min="0"
                    placeholder="Max Sq.Ft"
                    aria-label="Maximum carpet area"
                    value={maxArea}
                    onChange={(e) => {
                      setPage(1);
                      setMaxArea(e.target.value);
                    }}
                    className="w-full px-2.5 py-1.5 text-xs border border-neutral-300 rounded-md"
                  />
                </div>
              </div>

              {/* Bedrooms */}
              {preset !== 'commercial' && preset !== 'land_plots' && (
                <div>
                  <p className="text-xs font-bold text-neutral-900 mb-2.5">Bedroom</p>
                  <div className="space-y-2">
                    {[1, 2, 3, 4].map((bhk) => (
                      <label key={bhk} className="flex items-center gap-2.5 text-xs text-neutral-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={bedrooms.includes(bhk)}
                          onChange={() => toggleItem(bedrooms, bhk, setBedrooms)}
                          className="rounded border-neutral-300 text-[#0B4F28] focus:ring-[#0B4F28]"
                        />
                        <span>{bhk} BHK</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {/* Furnishing & Tenant (for Rent / All) */}
              {(preset === 'rent' || preset === 'commercial' || preset === 'all') && (
                <div>
                  <p className="text-xs font-bold text-neutral-900 mb-2.5">Furnishing</p>
                  <div className="space-y-2">
                    {(['Fully Furnished', 'Semi Furnished', 'Unfurnished'] as FurnishingStatus[]).map((f) => (
                      <label key={f} className="flex items-center gap-2.5 text-xs text-neutral-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={furnishings.includes(f)}
                          onChange={() => toggleItem(furnishings, f, setFurnishings)}
                          className="rounded border-neutral-300 text-[#0B4F28] focus:ring-[#0B4F28]"
                        />
                        <span>{f}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {preset === 'rent' && (
                <div>
                  <label htmlFor="filter-tenant" className="block text-xs font-bold text-neutral-900 mb-2">
                    Preferred Tenant
                  </label>
                  <select
                    id="filter-tenant"
                    value={preferredTenant}
                    onChange={(e) => {
                      setPage(1);
                      setPreferredTenant(e.target.value as PreferredTenant | '');
                    }}
                    className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-md bg-white"
                  >
                    <option value="">Any Tenant</option>
                    <option value="Family">Family</option>
                    <option value="Bachelors">Bachelors</option>
                  </select>
                </div>
              )}

              {/* City & Locality */}
              <div className="space-y-2.5">
                <div>
                  <label htmlFor="filter-city" className="block text-xs font-bold text-neutral-900 mb-1.5">
                    City
                  </label>
                  <select
                    id="filter-city"
                    value={cityFilter}
                    onChange={(e) => {
                      setPage(1);
                      setCityFilter(e.target.value);
                    }}
                    className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-md bg-white"
                  >
                    <option value="">All Cities</option>
                    <option value="Mumbai">Mumbai</option>
                    <option value="Thane">Thane</option>
                    <option value="Navi Mumbai">Navi Mumbai</option>
                    <option value="Alibaug">Alibaug</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="filter-locality" className="block text-xs font-bold text-neutral-900 mb-1.5">
                    Locality
                  </label>
                  <select
                    id="filter-locality"
                    value={localityFilter}
                    onChange={(e) => {
                      setPage(1);
                      setLocalityFilter(e.target.value);
                    }}
                    className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-md bg-white"
                  >
                    <option value="">Select Location</option>
                    <option value="Andheri West">Andheri West</option>
                    <option value="Bandra">Bandra</option>
                    <option value="Powai">Powai</option>
                    <option value="Worli">Worli</option>
                    <option value="Dadar">Dadar</option>
                    <option value="Thane">Thane</option>
                    <option value="Chembur">Chembur</option>
                    <option value="Lower Parel">Lower Parel</option>
                    <option value="Panvel">Panvel</option>
                    <option value="Mandwa">Alibaug / Mandwa</option>
                  </select>
                </div>
              </div>

              {/* Possession Status */}
              <div>
                <p className="text-xs font-bold text-neutral-900 mb-2.5">Possession Status</p>
                <div className="space-y-2">
                  {(['Ready to Move', 'Under Construction', 'New Launch'] as PossessionStatus[]).map((ps) => (
                    <label key={ps} className="flex items-center gap-2.5 text-xs text-neutral-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={possessionStatuses.includes(ps)}
                        onChange={() => toggleItem(possessionStatuses, ps, setPossessionStatuses)}
                        className="rounded border-neutral-300 text-[#0B4F28] focus:ring-[#0B4F28]"
                      />
                      <span>{ps}</span>
                    </label>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={resetFilters}
                className="w-full py-2.5 rounded-md bg-[#0B4F28] hover:bg-[#083D1E] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Clear All Filters</span>
              </button>
            </div>
          </aside>

          {/* RESULTS GRID */}
          <div className="lg:col-span-9 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-sm font-semibold text-[#0B4F28] tabular-nums">
                {loading
                  ? 'Loading verified properties...'
                  : `Showing ${items.length > 0 ? (page - 1) * 9 + 1 : 0}–${(page - 1) * 9 + items.length} of ${total} Properties`}
              </p>

              <div className="flex items-center gap-2">
                <label htmlFor="sort-select" className="text-xs text-neutral-600">
                  Sort by:
                </label>
                <select
                  id="sort-select"
                  value={sort}
                  onChange={(e) => setSort(e.target.value as typeof sort)}
                  className="px-3 py-1.5 text-xs border border-neutral-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#0B4F28]"
                >
                  <option value="newest">Newest First</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="area_desc">Area: Largest First</option>
                </select>
              </div>
            </div>

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div key={i} className="h-80 rounded-xl bg-neutral-100 animate-pulse" />
                ))}
              </div>
            ) : items.length === 0 ? (
              <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-12 text-center space-y-3">
                <p className="font-display text-xl font-semibold text-neutral-900">
                  No matching properties found
                </p>
                <p className="text-sm text-neutral-600 max-w-md mx-auto">
                  Try clearing one or more filters or broadening your budget and locality selection.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="px-5 py-2.5 rounded-md bg-[#0B4F28] text-white text-xs font-semibold cursor-pointer"
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {items.map((prop) => (
                    <PropertyCard key={prop.id} property={prop} navigate={navigate} />
                  ))}
                </div>

                {totalPages > 1 && (
                  <div className="flex items-center justify-center gap-2 pt-4">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="px-3.5 py-2 rounded-md border border-neutral-300 text-xs font-medium disabled:opacity-40 cursor-pointer"
                    >
                      Previous
                    </button>
                    <span className="text-xs text-neutral-700 px-3 tabular-nums">
                      Page {page} of {totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={page >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      className="px-3.5 py-2 rounded-md border border-neutral-300 text-xs font-medium disabled:opacity-40 cursor-pointer"
                    >
                      Next
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      <TrustAndWhySection navigate={navigate} />
    </div>
  );
}

import type {
  CustomerRequirement,
  PropertyFilterParams,
  PropertyRecord,
} from '../types';

export function slugifyPropertyTitle(title: string, id?: string): string {
  const base = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return id ? `${base}-${id}` : base;
}

export function filterAndSortProperties<T extends PropertyRecord>(
  items: T[],
  filters: PropertyFilterParams,
  options?: { includeArchived?: boolean }
): { items: T[]; total: number; page: number; totalPages: number } {
  const includeArchived = options?.includeArchived ?? false;

  let filtered = items.filter((prop) => {
    if (!includeArchived && prop.archived) return false;

    if (filters.listingType && filters.listingType !== 'all') {
      if (prop.listingType !== filters.listingType) return false;
    }

    if (filters.category && filters.category !== 'all') {
      if (prop.category !== filters.category) return false;
    }

    if (filters.propertyTypes && filters.propertyTypes.length > 0) {
      const normalized = filters.propertyTypes.map((t) => t.toLowerCase());
      if (!normalized.includes(prop.propertyType.toLowerCase())) return false;
    }

    if (filters.city && filters.city.trim()) {
      const cityTarget = filters.city.trim().toLowerCase();
      if (!prop.city.toLowerCase().includes(cityTarget)) return false;
    }

    if (filters.locality && filters.locality.trim() && filters.locality !== 'All') {
      const locTarget = filters.locality.trim().toLowerCase();
      if (
        !prop.locality.toLowerCase().includes(locTarget) &&
        !prop.address.toLowerCase().includes(locTarget)
      ) {
        return false;
      }
    }

    if (filters.zone && filters.zone !== 'All') {
      if (prop.zone !== filters.zone) return false;
    }

    if (typeof filters.minBudgetPaise === 'number' && filters.minBudgetPaise > 0) {
      if (prop.pricePaise < filters.minBudgetPaise) return false;
    }

    if (typeof filters.maxBudgetPaise === 'number' && filters.maxBudgetPaise > 0) {
      if (prop.pricePaise > filters.maxBudgetPaise) return false;
    }

    if (typeof filters.minAreaSqFt === 'number' && filters.minAreaSqFt > 0) {
      if (prop.carpetAreaSqFt < filters.minAreaSqFt) return false;
    }

    if (typeof filters.maxAreaSqFt === 'number' && filters.maxAreaSqFt > 0) {
      if (prop.carpetAreaSqFt > filters.maxAreaSqFt) return false;
    }

    if (filters.bedrooms && filters.bedrooms.length > 0) {
      if (!prop.bedrooms || !filters.bedrooms.includes(prop.bedrooms)) {
        return false;
      }
    }

    if (filters.possessionStatuses && filters.possessionStatuses.length > 0) {
      if (!filters.possessionStatuses.includes(prop.possessionStatus)) {
        return false;
      }
    }

    if (filters.furnishings && filters.furnishings.length > 0) {
      if (!prop.furnishing || !filters.furnishings.includes(prop.furnishing)) {
        return false;
      }
    }

    if (filters.preferredTenant && filters.preferredTenant !== 'Any') {
      if (
        prop.preferredTenant &&
        prop.preferredTenant !== 'Any' &&
        prop.preferredTenant !== filters.preferredTenant
      ) {
        return false;
      }
    }

    if (filters.q && filters.q.trim()) {
      const needle = filters.q.trim().toLowerCase();
      const hay = `${prop.title} ${prop.locality} ${prop.city} ${prop.propertyType} ${prop.description} ${prop.bhkLabel}`.toLowerCase();
      if (!hay.includes(needle)) return false;
    }

    return true;
  });

  const sort = filters.sort ?? 'newest';
  filtered = [...filtered].sort((a, b) => {
    if (sort === 'price_asc') return a.pricePaise - b.pricePaise;
    if (sort === 'price_desc') return b.pricePaise - a.pricePaise;
    if (sort === 'area_desc') return b.carpetAreaSqFt - a.carpetAreaSqFt;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  const total = filtered.length;
  const limit = Math.max(1, Math.min(50, filters.limit ?? 12));
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const page = Math.max(1, Math.min(totalPages, filters.page ?? 1));
  const start = (page - 1) * limit;

  return {
    items: filtered.slice(start, start + limit),
    total,
    page,
    totalPages,
  };
}

export function matchPropertiesToRequirement<T extends PropertyRecord>(
  properties: T[],
  requirement: CustomerRequirement
): T[] {
  return properties.filter((prop) => {
    if (prop.archived) return false;
    if (prop.listingType !== requirement.listingType) return false;
    if (prop.category !== requirement.category) return false;
    if (
      requirement.city &&
      !prop.city.toLowerCase().includes(requirement.city.trim().toLowerCase())
    ) {
      return false;
    }
    if (
      requirement.locality &&
      requirement.locality.trim() &&
      !prop.locality.toLowerCase().includes(requirement.locality.trim().toLowerCase())
    ) {
      return false;
    }
    if (
      typeof requirement.minBudgetPaise === 'number' &&
      requirement.minBudgetPaise > 0 &&
      prop.pricePaise < requirement.minBudgetPaise
    ) {
      return false;
    }
    if (
      typeof requirement.maxBudgetPaise === 'number' &&
      requirement.maxBudgetPaise > 0 &&
      prop.pricePaise > requirement.maxBudgetPaise
    ) {
      return false;
    }
    if (
      typeof requirement.minAreaSqFt === 'number' &&
      requirement.minAreaSqFt > 0 &&
      prop.carpetAreaSqFt < requirement.minAreaSqFt
    ) {
      return false;
    }
    if (
      typeof requirement.maxAreaSqFt === 'number' &&
      requirement.maxAreaSqFt > 0 &&
      prop.carpetAreaSqFt > requirement.maxAreaSqFt
    ) {
      return false;
    }
    if (
      typeof requirement.bedrooms === 'number' &&
      requirement.bedrooms > 0 &&
      prop.bedrooms !== requirement.bedrooms
    ) {
      return false;
    }
    return true;
  });
}

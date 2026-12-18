
import React from 'react';
import { ArrowRight, Bookmark, Home, MapPin } from 'lucide-react';
import type { PublicPropertyDTO } from '../types';
import { formatInrFromPaise } from '../utils/currency';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';

interface PropertyCardProps {
  property: PublicPropertyDTO;
  navigate: (path: string) => void;
  onSavedChange?: (propertyId: string, saved: boolean) => void;
}

export function PropertyCard({
  property,
  navigate,
  onSavedChange,
}: PropertyCardProps) {
  const { user, openAuthModal, refreshUser, notify } = useAuth();

  const isSaved = Boolean(
    user?.savedPropertyIds?.includes(property.id) || property.isSaved
  );

  const handleToggleSave = async (e: React.MouseEvent) => {
    e.stopPropagation();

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

      await refreshUser();

      onSavedChange?.(property.id, res.saved);

      notify(
        res.saved
          ? 'Property saved to your shortlist'
          : 'Removed from saved properties',
        'info'
      );
    } catch (err) {
      notify(
        err instanceof Error ? err.message : 'Unable to save property',
        'error'
      );
    }
  };

  return (
    <article className="bg-white rounded-xl border border-neutral-200 overflow-hidden shadow-xs hover:shadow-md transition-shadow flex flex-col">
      <div className="relative h-48 bg-neutral-100 overflow-hidden">
        <img
          src={property.images[0]}
          alt={`${property.title} in ${property.locality}, ${property.city}`}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />

        <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-[#0B4F28] text-white text-xs font-medium tracking-wide shadow-xs">
          {property.badgeText}
        </span>

        {user?.role !== 'admin' && (
          <button
            type="button"
            onClick={handleToggleSave}
            aria-label={
              isSaved
                ? `Remove ${property.title} from saved`
                : `Save ${property.title}`
            }
            className={`absolute top-3 right-3 p-2 rounded-full backdrop-blur transition-colors cursor-pointer ${
              isSaved
                ? 'bg-[#0B4F28] text-white'
                : 'bg-white/90 text-neutral-700 hover:text-[#0B4F28]'
            }`}
          >
            <Bookmark
              className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`}
            />
          </button>
        )}
      </div>

      <div className="p-4 sm:p-5 flex-1 flex flex-col">
        <h3 className="text-[17px] font-bold text-[#0B4F28] leading-snug line-clamp-1">
          {property.title}
        </h3>

        <div className="mt-2 space-y-1.5 text-xs text-neutral-600">
          <div className="flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-[#0B4F28] shrink-0" />
            <span className="truncate">
              {property.locality}, {property.city}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Home className="w-3.5 h-3.5 text-[#0B4F28] shrink-0" />
            <span className="truncate">
              {property.bhkLabel} · {property.possessionLabel}
            </span>
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-neutral-100 flex items-end justify-between gap-3">
          <div>
            <p className="text-[11px] text-neutral-500 font-medium">
              {property.listingType === 'rent'
                ? 'Monthly Rent'
                : 'Starting from'}
            </p>

            <p className="text-base font-bold text-neutral-900 tabular-nums">
              {formatInrFromPaise(property.pricePaise, {
                listingType: property.listingType,
              })}
              {property.listingType === 'buy' ? '*' : ''}
            </p>
          </div>

          <button
            type="button"
            disabled={!property.id}
            onClick={() => {
              if (!property.id) {
                notify(
                  'Property ID is missing. Please refresh the page.',
                  'error'
                );
                return;
              }

              navigate(`/properties/${encodeURIComponent(property.id)}`);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#0B4F28] hover:bg-[#083D1E] text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            <span>View Details</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </article>
  );
}

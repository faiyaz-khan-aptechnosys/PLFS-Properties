import { Building2, CheckCircle2, FileCheck2, Home, ShieldCheck } from 'lucide-react';
import { PLFS_IMAGES } from '../constants/images';

export function TrustAndWhySection({ navigate }: { navigate: (path: string) => void }) {
  return (
    <div className="space-y-12 py-10">
      {/* Mint Trust Banner */}
      <section className="bg-gradient-to-r from-[#E4F2EB] via-[#D3ECE0] to-[#B7E1CD]">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-center">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-lg bg-[#0B4F28]/10 text-[#0B4F28] flex items-center justify-center shrink-0">
              <Home className="w-6 h-6" />
            </div>
            <p className="text-sm font-semibold text-neutral-900 leading-snug">
              Trusted by 10,000+ Happy Homeowners
            </p>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-lg bg-[#0B4F28]/10 text-[#0B4F28] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <p className="text-sm font-semibold text-neutral-900 leading-snug">
              100% Verified Listings &amp; RERA Compliant
            </p>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-lg bg-[#0B4F28]/10 text-[#0B4F28] flex items-center justify-center shrink-0">
              <FileCheck2 className="w-6 h-6" />
            </div>
            <p className="text-sm font-semibold text-neutral-900 leading-snug">
              Secure &amp; Transparent Agent Connectivity
            </p>
          </div>

          <div className="hidden lg:flex items-center justify-end gap-2 text-[#0B4F28]/80">
            <Building2 className="w-14 h-14 stroke-[1.4]" />
            <span className="text-xs font-medium uppercase tracking-wider text-[#0B4F28]">
              Mumbai MMR Verified Network
            </span>
          </div>
        </div>
      </section>

      {/* Why Choose PLFS Properties Split */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-4 space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-neutral-600">
              Why Choose PLFS PROPERTIES?
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#0B4F28] leading-tight">
              Your Trusted Real Estate Partner in Mumbai
            </h2>
            <p className="text-sm text-neutral-600 leading-relaxed">
              With years of experience, we connect you directly with verified property advisors and RERA-compliant opportunities across Mumbai.
            </p>
            <button
              type="button"
              onClick={() => navigate('/about')}
              className="px-6 py-3 rounded-md bg-[#0B4F28] hover:bg-[#083D1E] text-white text-sm font-medium transition-colors cursor-pointer"
            >
              Know More
            </button>
          </div>

          <div className="lg:col-span-5 flex justify-center">
            <div className="w-full max-w-md aspect-[4/3] overflow-hidden rounded-2xl shadow-md border border-neutral-200">
              <img
                src={PLFS_IMAGES.aboutHandover}
                alt="Happy homeowners receiving keys from a PLFS Properties advisor"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-3 space-y-4">
            {[
              'Transparent Deals',
              'Wide Range of Properties',
              'Dedicated Support',
              'Prime Locations',
            ].map((item) => (
              <div key={item} className="flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#10A352] shrink-0" />
                <span className="text-sm font-medium text-neutral-800">{item}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

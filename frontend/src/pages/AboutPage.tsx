import { ArrowRight, Award, Headphones, ShieldCheck, Users } from 'lucide-react';
import { PLFS_IMAGES } from '../constants/images';
import { usePageSeo } from '../utils/seo';

export function AboutPage({ navigate }: { navigate: (path: string) => void }) {
  usePageSeo({
    title: 'About PLFS Properties – Trusted Mumbai Real Estate Platform',
    description:
      'Learn how PLFS Properties connects Mumbai buyers, renters, and investors with verified RERA-approved advisors.',
    canonicalPath: '/about',
  });

  return (
    <div>
      {/* HERO matching about_us_01.png */}
      <section className="relative overflow-hidden bg-white border-b border-neutral-100">
        <img
          src={PLFS_IMAGES.commercialOffice}
          alt="Mumbai skyline towers"
          referrerPolicy="no-referrer"
          className="absolute right-0 top-0 h-full w-full lg:w-3/5 object-cover opacity-20 lg:opacity-35 pointer-events-none"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-white via-white/95 to-transparent" />
        <div className="relative max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
          <div className="flex items-center gap-3 mb-4">
            <span className="text-xs font-semibold uppercase tracking-widest text-neutral-800">
              ABOUT PLFS PROPERTIES
            </span>
            <span className="w-24 h-px bg-[#10A352]" />
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#0B4F28] leading-tight max-w-xl">
            Building Trust.
            <br />
            Finding <span className="text-[#10A352]">Your Place.</span>
          </h1>
          <p className="text-base text-neutral-700 mt-4 max-w-lg leading-relaxed">
            We are here to help you buy, rent, and invest in Mumbai real estate with complete confidence and verified advisor connectivity.
          </p>
        </div>
      </section>

      {/* OUR STORY matching about_us_02.png */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6">
            <img
              src={PLFS_IMAGES.aboutHandover}
              alt="Advisor handing over home keys to homeowners"
              referrerPolicy="no-referrer"
              className="w-full h-80 sm:h-96 object-cover rounded-2xl shadow-md"
            />
          </div>
          <div className="lg:col-span-6 space-y-4">
            <p className="text-sm font-semibold uppercase tracking-wider text-[#10A352]">
              OUR STORY
            </p>
            <h2 className="font-display text-3xl font-bold text-[#0B4F28] leading-snug">
              Your Trusted Real Estate Partner in Mumbai
            </h2>
            <p className="text-sm text-neutral-700 leading-relaxed">
              PLFS Properties was founded with a simple belief — real estate discovery is more than browsing listings; it is about connecting people, aspirations, and verified expertise without brokerage friction or unverified spam.
            </p>
            <p className="text-sm text-neutral-700 leading-relaxed">
              With deep roots in Mumbai’s dynamic residential, commercial, and land corridors, we vet every agent on our platform and empower customers to match their exact requirements with transparent RERA-compliant opportunities.
            </p>
            <button
              type="button"
              onClick={() => navigate('/properties')}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-md bg-[#0B4F28] hover:bg-[#083D1E] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              <span>Explore Properties</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* OUR VALUES matching about_us_03.png */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-widest text-[#10A352]">
            <span className="w-10 h-px bg-[#0B4F28]" />
            <span>OUR VALUES</span>
            <span className="w-10 h-px bg-[#0B4F28]" />
          </div>
          <h2 className="font-display text-3xl font-semibold text-[#0B4F28] mt-2">
            What Makes Us Different
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              icon: ShieldCheck,
              title: 'Transparency',
              desc: 'Honest and clear dealings at every step.',
            },
            {
              icon: Award,
              title: 'Verified Properties',
              desc: 'Only genuine and RERA-checked listings.',
            },
            {
              icon: Users,
              title: 'Customer First',
              desc: 'Your goals and requirements remain our priority.',
            },
            {
              icon: Headphones,
              title: 'Expert Guidance',
              desc: 'Professional advisor support from discovery to closing.',
            },
          ].map((val) => (
            <div
              key={val.title}
              className="rounded-xl border border-[#10A352]/40 bg-white p-6 text-center space-y-3 hover:shadow-md transition-shadow"
            >
              <div className="w-12 h-12 rounded-full bg-[#E8F5EE] text-[#0B4F28] flex items-center justify-center mx-auto">
                <val.icon className="w-6 h-6" />
              </div>
              <h3 className="font-display text-lg font-bold text-neutral-900">{val.title}</h3>
              <p className="text-xs text-neutral-600 leading-relaxed">{val.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* OUR TEAM matching about_us_04.png */}
      <section className="max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-widest text-[#10A352]">
            <span className="w-10 h-px bg-[#0B4F28]" />
            <span>OUR TEAM</span>
            <span className="w-10 h-px bg-[#0B4F28]" />
          </div>
          <h2 className="font-display text-3xl font-semibold text-[#0B4F28] mt-2">
            Meet Our Experts
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {[
            {
              name: 'Pratik Kulkarni',
              role: 'Co-Founder & Residential Advisory Lead',
              bio: '12+ years guiding Mumbai families across Western & Central Suburbs on RERA-verified primary and resale acquisitions.',
              initials: 'PK',
            },
            {
              name: 'Ashish Deshmukh',
              role: 'Co-Founder & Commercial / Land Head',
              bio: 'Specializes in Grade-A commercial leasing across BKC and Lower Parel alongside clear-title NA plot investments in MMR.',
              initials: 'AD',
            },
          ].map((member) => (
            <div
              key={member.name}
              className="flex flex-col sm:flex-row border border-neutral-200 rounded-xl overflow-hidden bg-white shadow-xs"
            >
              <div className="sm:w-44 h-44 sm:h-auto bg-[#0B4F28] text-white flex items-center justify-center shrink-0">
                <span className="font-display text-4xl font-bold tracking-wider">
                  {member.initials}
                </span>
              </div>
              <div className="p-6 space-y-2">
                <h3 className="font-display text-xl font-bold text-neutral-900">{member.name}</h3>
                <p className="text-xs font-semibold text-[#116636]">{member.role}</p>
                <p className="text-xs text-neutral-600 leading-relaxed pt-1">{member.bio}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

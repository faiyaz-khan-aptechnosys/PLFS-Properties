import React, { useState } from 'react';
import {
  ArrowRight,
  BedDouble,
  Bath,
  CheckCircle2,
  IndianRupee,
  Mail,
  MapPin,
  Phone,
  User,
} from 'lucide-react';
import { PLFS_IMAGES } from '../constants/images';
import { apiRequest } from '../utils/api';
import { usePageSeo } from '../utils/seo';
import { useAuth } from '../context/AuthContext';

export function SellPropertyPage() {
  usePageSeo({
    title: 'Sell or List Your Property in Mumbai | PLFS Properties',
    description:
      'List your residential, commercial, or land property on PLFS Properties and connect with verified buyers across Mumbai.',
    canonicalPath: '/sell-property',
  });

  const { notify } = useAuth();
  const [propertyType, setPropertyType] = useState('');
  const [propertyCategory, setPropertyCategory] = useState('');
  const [location, setLocation] = useState('');
  const [expectedPrice, setExpectedPrice] = useState('');
  const [bedrooms, setBedrooms] = useState('2 BHK');
  const [bathrooms, setBathrooms] = useState('2');
  const [carpetArea, setCarpetArea] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [preferredContact, setPreferredContact] = useState<'Call' | 'WhatsApp' | 'Email'>('Call');
  const [message, setMessage] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreed) {
      notify('Please agree to the Terms & Conditions and Privacy Policy.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await apiRequest('/api/sell-inquiries', {
        method: 'POST',
        body: JSON.stringify({
          propertyType,
          propertyCategory,
          location,
          expectedPriceRupees: Number(expectedPrice),
          bedrooms,
          bathrooms,
          carpetAreaSqFt: Number(carpetArea),
          ownerName,
          mobile,
          email,
          preferredContact,
          message,
        }),
      });
      setSubmitted(true);
      notify('Your property listing request has been submitted!');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to submit listing', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      {/* HERO matching sell_property_01.png */}
      <section className="relative overflow-hidden bg-[#F7FAF8] border-b border-neutral-200">
        <img
          src={PLFS_IMAGES.commercialOffice}
          alt="Mumbai skyline buildings"
          referrerPolicy="no-referrer"
          className="absolute right-0 top-0 h-full w-full lg:w-3/5 object-cover opacity-25 lg:opacity-45 pointer-events-none"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-white via-white/90 to-transparent" />
        <div className="relative max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <div className="max-w-xl space-y-4">
            <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#0B4F28] leading-tight">
              Sell Your Property In Mumbai
            </h1>
            <p className="text-base text-neutral-700 leading-relaxed">
              Get the best value for your property with our expert guidance and wide verified buyer network.
            </p>
            <a
              href="#list-property-form"
              className="inline-flex items-center gap-3 px-6 py-3.5 rounded-md bg-[#0B4F28] hover:bg-[#083D1E] text-white text-sm font-semibold transition-colors"
            >
              <span>List Your Property</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        </div>
      </section>

      {/* FORM SPLIT matching sell_property_02.png - 03.png */}
      <section id="list-property-form" className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Mint Left Sidebar */}
          <div className="lg:col-span-4 rounded-xl bg-gradient-to-b from-[#DDEFE6] to-[#AEDEC6] p-7 flex flex-col justify-between">
            <div className="space-y-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#0B4F28]">
                WHY SELL WITH PLFS PROPERTIES?
              </p>
              <h2 className="font-display text-3xl font-bold text-[#063B1D] leading-tight">
                Your Property, Our Priority
              </h2>
              <p className="text-sm text-neutral-800 leading-relaxed">
                We help you connect with serious buyers faster at the right price, with complete transparency and professional advisor support at every step.
              </p>
              <ul className="space-y-3 pt-2">
                {[
                  'Expert Market Analysis',
                  'Wide Buyer Network',
                  'Professional Marketing',
                  'Hassle-Free Process',
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2.5 text-sm font-medium text-neutral-900">
                    <CheckCircle2 className="w-5 h-5 text-[#10A352] shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8 rounded-2xl overflow-hidden shadow-md">
              <img
                src={PLFS_IMAGES.apartmentExterior}
                alt="Modern residential tower in Mumbai"
                referrerPolicy="no-referrer"
                className="w-full h-56 object-cover"
              />
            </div>
          </div>

          {/* Form Card */}
          <div className="lg:col-span-8 rounded-xl border border-neutral-200 bg-white p-6 sm:p-8 shadow-xs">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-neutral-900">
              List Your Property
            </h2>
            <p className="text-xs text-neutral-500 mt-1 mb-6">
              Fill in the details below and our verified advisor team will get in touch with you soon.
            </p>

            {submitted ? (
              <div className="rounded-xl bg-[#F3F9F6] border border-[#0B4F28]/30 p-8 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-[#0B4F28] mx-auto" />
                <h3 className="font-display text-2xl font-bold text-[#0B4F28]">
                  Listing Inquiry Received
                </h3>
                <p className="text-sm text-neutral-700 max-w-md mx-auto">
                  Thank you, {ownerName}. An approved PLFS advisor will reach out via {preferredContact} shortly to verify documentation and publish your listing.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="px-5 py-2.5 rounded-md bg-[#0B4F28] text-white text-xs font-semibold cursor-pointer"
                >
                  Submit Another Property
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="sell-type" className="block text-xs font-semibold text-neutral-800 mb-1.5">
                      Property Type
                    </label>
                    <select
                      id="sell-type"
                      required
                      value={propertyType}
                      onChange={(e) => setPropertyType(e.target.value)}
                      className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-md bg-white"
                    >
                      <option value="">Select Property Type</option>
                      <option value="Apartment">Apartment</option>
                      <option value="Flat">Flat</option>
                      <option value="Villa">Villa</option>
                      <option value="Office Space">Office Space</option>
                      <option value="Retail Shop">Retail Shop</option>
                      <option value="NA Plot">NA Plot</option>
                      <option value="Residential Plot">Residential Plot</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="sell-cat" className="block text-xs font-semibold text-neutral-800 mb-1.5">
                      Property Category
                    </label>
                    <select
                      id="sell-cat"
                      required
                      value={propertyCategory}
                      onChange={(e) => setPropertyCategory(e.target.value)}
                      className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-md bg-white"
                    >
                      <option value="">Select Category</option>
                      <option value="Residential - Sale">Residential - Sale</option>
                      <option value="Residential - Rent">Residential - Rent</option>
                      <option value="Commercial">Commercial</option>
                      <option value="Land & Plots">Land &amp; Plots</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="sell-loc" className="block text-xs font-semibold text-neutral-800 mb-1.5">
                      Property Location
                    </label>
                    <div className="relative">
                      <MapPin className="w-4 h-4 text-[#0B4F28] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        id="sell-loc"
                        type="text"
                        required
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        placeholder="Enter Location (e.g., Andheri West, Mumbai)"
                        className="w-full pl-9 pr-3 py-2.5 text-sm border border-neutral-300 rounded-md"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="sell-price" className="block text-xs font-semibold text-neutral-800 mb-1.5">
                      Expected Price (INR ₹)
                    </label>
                    <div className="relative">
                      <IndianRupee className="w-4 h-4 text-[#0B4F28] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        id="sell-price"
                        type="number"
                        required
                        min="1000"
                        value={expectedPrice}
                        onChange={(e) => setExpectedPrice(e.target.value)}
                        placeholder="e.g. 18500000"
                        className="w-full pl-9 pr-3 py-2.5 text-sm border border-neutral-300 rounded-md tabular-nums"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <p className="text-xs font-semibold text-neutral-800 mb-1.5">Property Details</p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 border border-neutral-300 rounded-md divide-y sm:divide-y-0 sm:divide-x divide-neutral-300">
                    <div className="flex items-center gap-2.5 px-3 py-2.5">
                      <BedDouble className="w-4 h-4 text-neutral-600 shrink-0" />
                      <div className="flex-1">
                        <label htmlFor="sell-bhk" className="block text-[11px] font-semibold text-neutral-700">
                          Bedroom
                        </label>
                        <select
                          id="sell-bhk"
                          value={bedrooms}
                          onChange={(e) => setBedrooms(e.target.value)}
                          className="w-full text-xs text-neutral-600 bg-transparent focus:outline-none"
                        >
                          <option value="1 BHK">1 BHK</option>
                          <option value="2 BHK">2 BHK</option>
                          <option value="3 BHK">3 BHK</option>
                          <option value="4+ BHK">4+ BHK</option>
                          <option value="N/A">Commercial / Plot</option>
                        </select>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 px-3 py-2.5">
                      <Bath className="w-4 h-4 text-neutral-600 shrink-0" />
                      <div className="flex-1">
                        <label htmlFor="sell-bath" className="block text-[11px] font-semibold text-neutral-700">
                          Bathrooms
                        </label>
                        <select
                          id="sell-bath"
                          value={bathrooms}
                          onChange={(e) => setBathrooms(e.target.value)}
                          className="w-full text-xs text-neutral-600 bg-transparent focus:outline-none"
                        >
                          <option value="1">1</option>
                          <option value="2">2</option>
                          <option value="3">3</option>
                          <option value="4+">4+</option>
                        </select>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 px-3 py-2.5">
                      <MapPin className="w-4 h-4 text-[#0B4F28] shrink-0" />
                      <div className="flex-1">
                        <label htmlFor="sell-area" className="block text-[11px] font-semibold text-neutral-700">
                          Carpet Area (Sq. Ft.)
                        </label>
                        <input
                          id="sell-area"
                          type="number"
                          required
                          min="100"
                          value={carpetArea}
                          onChange={(e) => setCarpetArea(e.target.value)}
                          placeholder="Enter Area (Sq. Ft.)"
                          className="w-full text-xs text-neutral-700 focus:outline-none tabular-nums"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="sell-name" className="block text-xs font-semibold text-neutral-800 mb-1.5">
                      Your Name
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        id="sell-name"
                        type="text"
                        required
                        value={ownerName}
                        onChange={(e) => setOwnerName(e.target.value)}
                        placeholder="Enter Your Name"
                        className="w-full pl-9 pr-3 py-2.5 text-sm border border-neutral-300 rounded-md"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="sell-mobile" className="block text-xs font-semibold text-neutral-800 mb-1.5">
                      Mobile Number
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        id="sell-mobile"
                        type="tel"
                        required
                        value={mobile}
                        onChange={(e) => setMobile(e.target.value)}
                        placeholder="+91 98..."
                        className="w-full pl-9 pr-3 py-2.5 text-sm border border-neutral-300 rounded-md"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                  <div>
                    <label htmlFor="sell-email" className="block text-xs font-semibold text-neutral-800 mb-1.5">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        id="sell-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Enter Your Email"
                        className="w-full pl-9 pr-3 py-2.5 text-sm border border-neutral-300 rounded-md"
                      />
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-neutral-800 mb-2">
                      Preferred Contact Mode
                    </p>
                    <div className="flex items-center gap-5 text-xs text-neutral-700">
                      {(['Call', 'WhatsApp', 'Email'] as const).map((mode) => (
                        <label key={mode} className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="radio"
                            name="preferredContact"
                            checked={preferredContact === mode}
                            onChange={() => setPreferredContact(mode)}
                            className="text-[#0B4F28] focus:ring-[#0B4F28]"
                          />
                          <span>{mode}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <label htmlFor="sell-msg" className="block text-xs font-semibold text-neutral-800 mb-1.5">
                    Additional Message (Optional)
                  </label>
                  <textarea
                    id="sell-msg"
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tell us more about your property..."
                    className="w-full px-3 py-2.5 text-sm border border-neutral-300 rounded-md"
                  />
                </div>

                <label className="inline-flex items-center gap-2 text-xs text-neutral-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={agreed}
                    onChange={(e) => setAgreed(e.target.checked)}
                    className="rounded border-neutral-300 text-[#0B4F28]"
                  />
                  <span>
                    I agree to the{' '}
                    <span className="text-[#10A352] font-medium">Terms &amp; Conditions and Privacy Policy</span>
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-md bg-[#0B4F28] hover:bg-[#083D1E] text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
                >
                  {submitting ? 'Submitting Listing...' : 'Submit Listing'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

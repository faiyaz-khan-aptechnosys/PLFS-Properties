import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Clock, Mail, MapPin, MessageSquare, Phone, User } from 'lucide-react';
import { PLFS_IMAGES } from '../constants/images';
import { apiRequest } from '../utils/api';
import { usePageSeo } from '../utils/seo';
import { useAuth } from '../context/AuthContext';

export function ContactPage() {
  usePageSeo({
    title: 'Contact PLFS Properties – Mumbai Real Estate Support',
    description:
      'Get in touch with PLFS Properties in Mumbai for verified property inquiries, agent onboarding, and customer support.',
    canonicalPath: '/contact',
  });

  const { notify } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreed) {
      notify('Please agree to the Terms & Conditions and Privacy Policy.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await apiRequest('/api/contact', {
        method: 'POST',
        body: JSON.stringify({ name, email, phone, message }),
      });
      setSent(true);
      setName('');
      setEmail('');
      setPhone('');
      setMessage('');
      notify('Message sent! Our team will respond shortly.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to send message', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      {/* HERO matching contact_01.png */}
      <section className="relative overflow-hidden bg-[#F7FAF8]">
        <img
          src={PLFS_IMAGES.mumbaiSealink}
          alt="Mumbai skyline backdrop"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-20"
        />
        <div className="relative max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center space-y-3">
          <p className="text-xs font-bold uppercase tracking-widest text-[#116636]">
            GET IN TOUCH
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#0B4F28]">
            Contact Us
          </h1>
          <p className="text-sm sm:text-base text-neutral-700 max-w-lg mx-auto">
            We’re here to help you with all your real estate needs in Mumbai. Reach out to us anytime.
          </p>
        </div>
      </section>

      {/* 4-ITEM MINT INFO BAR matching contact_01.png */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 -mt-4 relative z-10">
        <div className="rounded-2xl bg-gradient-to-r from-[#DCEFE5] via-[#C3E5D3] to-[#9ED4BA] px-6 py-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 shadow-sm">
          <div className="flex items-center gap-3">
            <Phone className="w-5 h-5 text-[#063B1D] shrink-0" />
            <div>
              <p className="text-xs font-bold text-[#0B4F28]">Call Us Anytime</p>
              <p className="text-xs text-neutral-800 tabular-nums">+91 9876543210</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Mail className="w-5 h-5 text-[#063B1D] shrink-0" />
            <div>
              <p className="text-xs font-bold text-[#0B4F28]">Email Us</p>
              <p className="text-xs text-neutral-800">info@plfsproperties.com</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <MapPin className="w-5 h-5 text-[#063B1D] shrink-0" />
            <div>
              <p className="text-xs font-bold text-[#0B4F28]">Visit Our Office</p>
              <p className="text-xs text-neutral-800">Mumbai, Maharashtra</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Clock className="w-5 h-5 text-[#063B1D] shrink-0" />
            <div>
              <p className="text-xs font-bold text-[#0B4F28]">Our Working Hours</p>
              <p className="text-xs text-neutral-800">Mon – Sat: 9:00 AM – 7:00 PM</p>
            </div>
          </div>
        </div>
      </section>

      {/* FORM + OFFICE DETAILS matching contact_02.png */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left Form Card */}
          <div className="lg:col-span-5 rounded-xl border border-neutral-200 bg-white p-6 sm:p-8 shadow-md">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#116636]">
              SEND US A MESSAGE
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-neutral-900 mt-1">
              We’d Love to Hear From You
            </h2>
            <p className="text-xs text-neutral-600 mt-2 mb-6">
              Fill out the form below and our team will get back to you as soon as possible.
            </p>

            {sent ? (
              <div className="rounded-lg bg-[#F3F9F6] border border-[#0B4F28]/30 p-6 text-center space-y-3">
                <CheckCircle2 className="w-8 h-8 text-[#0B4F28] mx-auto" />
                <p className="text-sm font-semibold text-[#0B4F28]">
                  Thank you! Your message has been sent.
                </p>
                <button
                  type="button"
                  onClick={() => setSent(false)}
                  className="px-4 py-2 rounded-md bg-[#0B4F28] text-white text-xs font-semibold cursor-pointer"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="relative">
                  <User className="w-4 h-4 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    aria-label="Full Name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full Name"
                    className="w-full pl-9 pr-3 py-2.5 text-sm border border-neutral-300 rounded-md"
                  />
                </div>
                <div className="relative">
                  <Mail className="w-4 h-4 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    aria-label="Email Address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email Address"
                    className="w-full pl-9 pr-3 py-2.5 text-sm border border-neutral-300 rounded-md"
                  />
                </div>
                <div className="relative">
                  <Phone className="w-4 h-4 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    required
                    aria-label="Mobile Number"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Mobile Number"
                    className="w-full pl-9 pr-3 py-2.5 text-sm border border-neutral-300 rounded-md"
                  />
                </div>
                <div className="relative">
                  <MessageSquare className="w-4 h-4 text-neutral-500 absolute left-3 top-3" />
                  <textarea
                    rows={4}
                    required
                    aria-label="Your Message"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Your Message"
                    className="w-full pl-9 pr-3 py-2.5 text-sm border border-neutral-300 rounded-md"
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
                    I agree to the <span className="text-[#10A352]">Terms &amp; Conditions</span> and{' '}
                    <span className="text-[#10A352]">Privacy Policy</span>
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-md bg-[#0B4F28] hover:bg-[#083D1E] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                >
                  <span>{submitting ? 'Sending...' : 'Send Message'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}
          </div>

          {/* Right Office Info */}
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-xl overflow-hidden border border-neutral-200">
              <img
                src={PLFS_IMAGES.plotVilla}
                alt="PLFS Properties Mumbai office exterior"
                referrerPolicy="no-referrer"
                className="w-full h-64 object-cover"
              />
            </div>

            <div className="space-y-3">
              <h2 className="font-display text-2xl font-bold text-neutral-900">Our Office</h2>
              <div className="flex items-start gap-2.5 text-sm">
                <MapPin className="w-4 h-4 text-[#0B4F28] shrink-0 mt-1" />
                <div>
                  <p className="font-semibold text-neutral-900">PLFS Properties</p>
                  <p className="text-neutral-600 text-xs mt-0.5">
                    Unit No 302, Elite Business Park, Mira Road, Mumbai - 400045
                  </p>
                </div>
              </div>
              <p className="flex items-center gap-2.5 text-sm text-neutral-800 tabular-nums">
                <Phone className="w-4 h-4 text-[#0B4F28]" />
                <span>+91 9876543210</span>
              </p>
              <p className="flex items-center gap-2.5 text-sm text-neutral-800">
                <Mail className="w-4 h-4 text-[#0B4F28]" />
                <span>info@plfsproperties.com</span>
              </p>
            </div>

            <div className="rounded-xl border border-neutral-200 bg-[#F3F9F6] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-sm font-bold text-[#0B4F28]">Mira Road — Western Express Highway</p>
                <p className="text-xs text-neutral-600 mt-0.5">
                  19.2856° N, 72.8691° E · Open Mon–Sat 9:00 AM – 7:00 PM
                </p>
              </div>
              <a
                href="mailto:info@plfsproperties.com"
                className="px-4 py-2 rounded-md bg-white border border-[#0B4F28]/30 text-[#0B4F28] text-xs font-semibold hover:bg-[#E8F5EE] whitespace-nowrap"
              >
                Schedule Office Visit
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

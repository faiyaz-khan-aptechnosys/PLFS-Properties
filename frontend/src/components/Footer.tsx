import React, { useState } from 'react';
import { Mail, MapPin, Phone } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';
import { PlfsBrandMark } from './Navbar';

interface FooterProps {
  navigate: (path: string) => void;
}

export function Footer({ navigate }: FooterProps) {
  const { notify } = useAuth();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      await apiRequest('/api/newsletter', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setEmail('');
      notify('Subscribed to PLFS Properties updates!');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Subscription failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="bg-[#084C24] text-white">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
          {/* Column 1: Brand + Newsletter */}
          <div className="lg:col-span-4 space-y-5">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                navigate('/');
              }}
              className="inline-block"
            >
              <PlfsBrandMark light />
            </a>
            <div>
              <p className="text-sm font-semibold text-white">
                Your Trusted Real Estate Partner in Mumbai
              </p>
              <p className="text-xs text-emerald-100/85 mt-1.5 leading-relaxed max-w-xs">
                Helping you discover verified residential, commercial, and land opportunities at the right price, with complete transparency and trust.
              </p>
            </div>
            <div className="pt-2">
              <p className="text-sm font-semibold text-white">Subscribe to Our Newsletter</p>
              <p className="text-xs text-emerald-100/80 mt-1 mb-3">
                Get the latest property updates and offers.
              </p>
              <form onSubmit={handleNewsletter} className="flex max-w-sm overflow-hidden rounded-md bg-white">
                <label htmlFor="footer-newsletter-email" className="sr-only">
                  Email address
                </label>
                <input
                  id="footer-newsletter-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Your email address"
                  className="flex-1 min-w-0 px-3.5 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2.5 bg-[#2A8152] hover:bg-[#236D45] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                >
                  {submitting ? 'Sending...' : 'Subscribe'}
                </button>
              </form>
            </div>
          </div>

          {/* Column 2: Quick Links */}
          <div className="lg:col-span-2 lg:border-r lg:border-white/20 lg:pr-6">
            <h3 className="text-base font-semibold text-white mb-4">Quick Links</h3>
            <ul className="space-y-2.5 text-sm text-emerald-50/90">
              {[
                { label: 'Home', path: '/' },
                { label: 'Buy Property', path: '/buy' },
                { label: 'Rent Property', path: '/rent' },
                { label: 'Commercial', path: '/commercial' },
                { label: 'Land & Plots', path: '/land-plots' },
                { label: 'Sell Property', path: '/sell-property' },
                { label: 'About Us', path: '/about' },
                { label: 'Contact', path: '/contact' },
              ].map((link) => (
                <li key={link.path}>
                  <a
                    href={link.path}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(link.path);
                    }}
                    className="hover:text-white hover:underline transition-colors"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Property Categories */}
          <div className="lg:col-span-3 lg:border-r lg:border-white/20 lg:pr-6">
            <h3 className="text-base font-semibold text-white mb-4">Property Categories</h3>
            <ul className="space-y-2.5 text-sm text-emerald-50/90">
              {[
                { label: 'Luxury Homes', path: '/residential' },
                { label: 'Ready to Move', path: '/properties?possessionStatus=Ready+to+Move' },
                { label: 'Under Construction', path: '/properties?possessionStatus=Under+Construction' },
                { label: 'Residential', path: '/residential' },
                { label: 'Commercial', path: '/commercial' },
                { label: 'Land & Plots', path: '/land-plots' },
              ].map((cat) => (
                <li key={cat.label}>
                  <a
                    href={cat.path}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(cat.path);
                    }}
                    className="hover:text-white hover:underline transition-colors"
                  >
                    {cat.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Contact Us */}
          <div className="lg:col-span-3 space-y-4">
            <h3 className="text-base font-semibold text-white">Contact Us</h3>
            <ul className="space-y-3 text-sm text-emerald-50/95">
              <li className="flex items-center gap-3">
                <Phone className="w-4 h-4 shrink-0 text-emerald-200" />
                <span className="tabular-nums">+91 9876543210</span>
              </li>
              <li className="flex items-center gap-3">
                <Mail className="w-4 h-4 shrink-0 text-emerald-200" />
                <span>info@plfsproperties.com</span>
              </li>
              <li className="flex items-center gap-3">
                <MapPin className="w-4 h-4 shrink-0 text-emerald-200" />
                <span>Mumbai, Maharashtra</span>
              </li>
            </ul>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => navigate('/contact')}
                className="w-full max-w-[210px] py-2.5 px-5 rounded-md border border-white/60 hover:bg-white hover:text-[#084C24] text-white text-sm font-medium transition-colors cursor-pointer"
              >
                Get in Touch
              </button>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-5 border-t border-white/25 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-emerald-100/85">
          <p>© {new Date().getFullYear()} PLFS Properties. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <a
              href="/about"
              onClick={(e) => {
                e.preventDefault();
                navigate('/about');
              }}
              className="hover:underline"
            >
              Privacy Policy
            </a>
            <span aria-hidden="true">|</span>
            <a
              href="/contact"
              onClick={(e) => {
                e.preventDefault();
                navigate('/contact');
              }}
              className="hover:underline"
            >
              Terms &amp; Conditions
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}

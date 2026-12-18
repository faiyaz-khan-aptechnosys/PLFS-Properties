import { useState } from 'react';
import { LayoutDashboard, LogOut, Menu, User, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function PlfsBrandMark({ light = false }: { light?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        width="34"
        height="34"
        viewBox="0 0 36 36"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          d="M18 4L4 15.5V31H14V21H22V31H32V15.5L18 4Z"
          fill={light ? '#FFFFFF' : '#0B4F28'}
        />
        <path
          d="M11 26C13.5 21 17.5 17.5 24 15.5C21 19 18 22 15.5 26H11Z"
          fill={light ? '#0B4F28' : '#FFFFFF'}
        />
      </svg>
      <span
        className={`font-display text-[22px] font-semibold tracking-tight ${
          light ? 'text-white' : 'text-[#0B4F28]'
        }`}
      >
        PLFS <span className="ml-1 font-medium">Properties</span>
      </span>
    </span>
  );
}

interface NavbarProps {
  currentPath: string;
  navigate: (path: string) => void;
}

const NAV_ITEMS = [
  { label: 'Home', path: '/' },
  { label: 'Buy', path: '/buy' },
  { label: 'Rent', path: '/rent' },
  { label: 'Commercial', path: '/commercial' },
  { label: 'Sell Property', path: '/sell-property' },
  { label: 'About Us', path: '/about' },
  { label: 'Contact Us', path: '/contact' },
];

export function Navbar({ currentPath, navigate }: NavbarProps) {
  const { user, logout, openAuthModal } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const dashboardPath =
    user?.role === 'admin'
      ? '/dashboard/admin'
      : user?.role === 'agent'
        ? '/dashboard/agent'
        : '/dashboard/customer';

  const handleNav = (path: string) => {
    setMobileOpen(false);
    navigate(path);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-neutral-200/80">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleNav('/');
          }}
          className="focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B4F28] rounded-md"
        >
          <PlfsBrandMark />
        </a>

        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center gap-6 xl:gap-8 text-[14px] font-medium text-neutral-800"
        >
          {NAV_ITEMS.map((item) => {
            const active =
              item.path === '/'
                ? currentPath === '/'
                : currentPath.startsWith(item.path);
            return (
              <a
                key={item.path}
                href={item.path}
                onClick={(e) => {
                  e.preventDefault();
                  handleNav(item.path);
                }}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#0B4F28] py-1 ${
                  active
                    ? 'text-[#0B4F28] font-semibold border-b-2 border-[#0B4F28]'
                    : 'text-neutral-700'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        <div className="hidden lg:flex items-center gap-4 shrink-0">
          <button
            type="button"
            onClick={() => handleNav('/sell-property')}
            className="px-5 py-2.5 rounded-md bg-[#0B4F28] hover:bg-[#083D1E] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Post Property
          </button>

          {user ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleNav(dashboardPath)}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md border border-[#0B4F28]/30 bg-[#F3F9F6] text-[#0B4F28] hover:bg-[#E8F5EE] text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <LayoutDashboard className="w-4 h-4" />
                <span className="max-w-[130px] truncate">{user.name.split(' ')[0]}</span>
              </button>
              <button
                type="button"
                onClick={() => logout()}
                aria-label="Logout"
                className="p-2 rounded-md text-neutral-600 hover:text-red-700 hover:bg-neutral-100 transition-colors cursor-pointer"
                title="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-neutral-800 hover:text-[#0B4F28] transition-colors whitespace-nowrap shrink-0 cursor-pointer px-2 py-2"
            >
              <User className="w-4 h-4" />
              <span>Login</span>
            </button>
          )}
        </div>

        {/* Mobile menu trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          className="lg:hidden p-2.5 rounded-md text-neutral-700 hover:bg-neutral-100 cursor-pointer"
        >
          {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-neutral-200 bg-white px-4 py-4 space-y-2 shadow-lg">
          {NAV_ITEMS.map((item) => {
            const active =
              item.path === '/'
                ? currentPath === '/'
                : currentPath.startsWith(item.path);
            return (
              <a
                key={item.path}
                href={item.path}
                onClick={(e) => {
                  e.preventDefault();
                  handleNav(item.path);
                }}
                className={`block px-3 py-2.5 rounded-md text-sm font-medium ${
                  active
                    ? 'bg-[#E8F5EE] text-[#0B4F28] font-semibold'
                    : 'text-neutral-700 hover:bg-neutral-50'
                }`}
              >
                {item.label}
              </a>
            );
          })}
          <a
            href="/land-plots"
            onClick={(e) => {
              e.preventDefault();
              handleNav('/land-plots');
            }}
            className="block px-3 py-2.5 rounded-md text-sm font-medium text-neutral-700 hover:bg-neutral-50"
          >
            Land & Plots
          </a>
          <div className="pt-3 border-t border-neutral-200 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => handleNav('/sell-property')}
              className="w-full py-2.5 rounded-md bg-[#0B4F28] text-white text-sm font-medium cursor-pointer"
            >
              Post Property
            </button>
            {user ? (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleNav(dashboardPath)}
                  className="flex-1 py-2.5 rounded-md border border-[#0B4F28] text-[#0B4F28] text-sm font-medium cursor-pointer"
                >
                  Dashboard ({user.role})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    logout();
                  }}
                  className="px-4 py-2.5 rounded-md border border-neutral-300 text-neutral-700 text-sm font-medium cursor-pointer"
                >
                  Logout
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  openAuthModal('login');
                }}
                className="w-full py-2.5 rounded-md border border-neutral-300 text-neutral-800 text-sm font-medium cursor-pointer"
              >
                Login / Register
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

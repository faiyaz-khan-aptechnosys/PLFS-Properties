import { useCallback, useEffect, useState } from 'react';
import { AuthProvider } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { AuthModal } from './components/AuthModal';
import { HomePage } from './pages/HomePage';
import { ListingsPage } from './pages/ListingsPage';
import { PropertyDetailPage } from './pages/PropertyDetailPage';
import { SellPropertyPage } from './pages/SellPropertyPage';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';
import { AuthPage } from './pages/AuthPage';
import { CustomerDashboard } from './pages/CustomerDashboard';
import { AgentDashboard } from './pages/AgentDashboard';
import { AdminDashboard } from './pages/AdminDashboard';

function AppRouter() {
  const [locationState, setLocationState] = useState(() => ({
    pathname: window.location.pathname || '/',
    search: window.location.search || '',
  }));

  useEffect(() => {
    const onPopState = () => {
      setLocationState({
        pathname: window.location.pathname || '/',
        search: window.location.search || '',
      });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((to: string | number) => {
    if (typeof to === 'number') {
      window.history.back();
      return;
    }
    const url = new URL(to, window.location.origin);
    window.history.pushState({}, '', `${url.pathname}${url.search}`);
    setLocationState({
      pathname: url.pathname,
      search: url.search,
    });
    window.scrollTo(0, 0);
  }, []);

  const { pathname, search } = locationState;

  let pageNode = <HomePage navigate={navigate} />;

  if (pathname === '/' || pathname === '') {
    pageNode = <HomePage navigate={navigate} />;
  } else if (pathname === '/buy') {
    pageNode = <ListingsPage preset="buy" queryString={search} navigate={navigate} />;
  } else if (pathname === '/rent') {
    pageNode = <ListingsPage preset="rent" queryString={search} navigate={navigate} />;
  } else if (pathname === '/commercial') {
    pageNode = <ListingsPage preset="commercial" queryString={search} navigate={navigate} />;
  } else if (pathname === '/residential') {
    pageNode = <ListingsPage preset="residential" queryString={search} navigate={navigate} />;
  } else if (pathname === '/land-plots') {
    pageNode = <ListingsPage preset="land_plots" queryString={search} navigate={navigate} />;
  } else if (pathname === '/properties') {
    pageNode = <ListingsPage preset="all" queryString={search} navigate={navigate} />;
  } else if (pathname.startsWith('/properties/')) {
    const slug = pathname.replace('/properties/', '').split('/')[0];
    pageNode = <PropertyDetailPage slugOrId={slug} navigate={navigate} />;
  } else if (pathname === '/sell-property') {
    pageNode = <SellPropertyPage />;
  } else if (pathname === '/about') {
    pageNode = <AboutPage navigate={navigate} />;
  } else if (pathname === '/contact') {
    pageNode = <ContactPage />;
  } else if (pathname === '/login') {
    pageNode = <AuthPage mode="login" navigate={navigate} />;
  } else if (pathname === '/signup') {
    pageNode = <AuthPage mode="register" navigate={navigate} />;
  } else if (pathname === '/dashboard/customer') {
    pageNode = <CustomerDashboard navigate={navigate} />;
  } else if (pathname === '/dashboard/agent') {
    pageNode = <AgentDashboard navigate={navigate} />;
  } else if (pathname === '/dashboard/admin') {
    pageNode = <AdminDashboard navigate={navigate} />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-neutral-900">
      <Navbar currentPath={pathname} navigate={navigate} />
      <main className="flex-1">{pageNode}</main>
      <Footer navigate={navigate} />
      <AuthModal navigate={navigate} />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppRouter />
    </AuthProvider>
  );
}

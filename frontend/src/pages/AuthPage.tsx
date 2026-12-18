import { AuthPanel } from '../components/AuthModal';
import { usePageSeo } from '../utils/seo';

export function AuthPage({
  mode,
  navigate,
}: {
  mode: 'login' | 'register';
  navigate: (path: string) => void;
}) {
  usePageSeo({
    title: mode === 'login' ? 'Login | PLFS Properties' : 'Create Account | PLFS Properties',
    description:
      'Sign in or register on PLFS Properties to save Mumbai listings, post property requirements, and unlock verified agent contacts.',
    canonicalPath: mode === 'login' ? '/login' : '/signup',
  });

  return (
    <div className="bg-[#F3F8F5] py-14 px-4">
      <AuthPanel
        initialMode={mode}
        navigate={navigate}
        onSuccess={(user) => {
          if (user.role === 'customer') navigate('/dashboard/customer');
        }}
      />
    </div>
  );
}

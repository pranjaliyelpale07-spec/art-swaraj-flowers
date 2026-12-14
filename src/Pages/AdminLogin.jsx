import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../Context/AuthContext';
import { useToast } from '../Context/ToastContext';
import { usePageTitle } from '../Components/PageMeta';

export default function AdminLogin({ initialBranch = null }) {
  const { adminUser, adminProfile, adminBranch, isAdmin, loginAdmin, isFirebaseConfigured } =
    useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [selectedBranch, setSelectedBranch] = useState(
    initialBranch === 'goa' ? 'goa' : 'sangli'
  );
  const branchTitle = selectedBranch === 'goa' ? 'Goa' : 'Sangli';
  usePageTitle(
    `${branchTitle} Admin Login`,
    `Authorized ${branchTitle} administrator login for ART SWARAJ FLOWERS.`
  );
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialBranch === 'goa' || initialBranch === 'sangli') {
      setSelectedBranch(initialBranch);
    }
  }, [initialBranch]);

  useEffect(() => {
    if (!adminUser || !isAdmin) return;
    if (initialBranch) {
      const assigned = adminProfile?.branch;
      if (assigned === initialBranch || ((!assigned || assigned === 'all') && adminBranch === initialBranch)) {
        navigate(initialBranch === 'goa' ? '/admin/goa' : '/admin/sangli', { replace: true });
      }
      return;
    }
    navigate(adminBranch === 'goa' ? '/admin/goa' : '/admin/sangli', { replace: true });
  }, [adminUser, adminProfile, adminBranch, initialBranch, isAdmin, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!username.trim() || !password) {
      setError('Enter your administrator username or email and password.');
      return;
    }

    setLoading(true);
    try {
      const res = await loginAdmin(username, password, selectedBranch);
      const targetBranch = res?.branch || selectedBranch;
      showToast(`${targetBranch === 'goa' ? 'Goa' : 'Sangli'} Administrator access verified.`);
      navigate(targetBranch === 'goa' ? '/admin/goa' : '/admin/sangli', { replace: true });
    } catch (err) {
      setError(err.message || 'Administrator authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[84vh] bg-gradient-to-br from-[#FFF9F2] via-[#F8DDE5]/35 to-white px-4 py-14 sm:px-6">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="mx-auto max-w-md"
      >
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-1.5 text-xs font-semibold text-[#6E5B5B] hover:text-[#D96C91]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to ART SWARAJ FLOWERS Storefront
        </Link>

        <div className="overflow-hidden rounded-[2rem] border border-[#F0D6DF] bg-white/95 shadow-2xl shadow-[#352A2A]/10 backdrop-blur-md">
          <div className="border-b border-[#F0D6DF] bg-[#352A2A] px-6 py-8 text-center text-white">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#D96C91]/25 text-[#F8DDE5] border border-[#F8DDE5]/20">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h1 className="mt-4 font-display text-3xl font-semibold tracking-wide text-white">
              {initialBranch ? `${branchTitle} Admin Portal` : 'Admin Atelier Portal'}
            </h1>
            <p className="mt-1.5 text-xs text-[#F8DDE5]/85">
              Authorized ART SWARAJ FLOWERS {initialBranch ? `${branchTitle} branch` : ''} administrators only
            </p>
          </div>

          <div className="p-6 sm:p-8">
            {!isFirebaseConfigured && (
              <div className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                <p className="font-semibold">Firebase Admin Setup Required</p>
                <p className="mt-1 leading-relaxed">
                  Configure <code className="rounded bg-amber-100 px-1">.env</code> with your
                  Firebase project keys and grant your admin account custom claims using{' '}
                  <code className="rounded bg-amber-100 px-1">node scripts/set-admin.mjs</code>.
                </p>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs sm:text-sm text-red-700"
              >
                <AlertCircle className="h-4.5 w-4.5 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {!initialBranch && (
                <div>
                  <span className="block text-xs font-semibold text-[#352A2A]">
                    Select Branch Dashboard
                  </span>
                  <div className="mt-1.5 grid grid-cols-2 rounded-full border border-[#F0D6DF] bg-[#FFF9F2] p-1">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedBranch('sangli');
                        setError('');
                      }}
                      className={`rounded-full py-2 text-xs font-semibold transition-all cursor-pointer ${
                        selectedBranch === 'sangli'
                          ? 'bg-[#D96C91] text-white shadow-sm'
                          : 'text-[#6E5B5B] hover:text-[#352A2A]'
                      }`}
                    >
                      Sangli Dashboard
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedBranch('goa');
                        setError('');
                      }}
                      className={`rounded-full py-2 text-xs font-semibold transition-all cursor-pointer ${
                        selectedBranch === 'goa'
                          ? 'bg-[#D96C91] text-white shadow-sm'
                          : 'text-[#6E5B5B] hover:text-[#352A2A]'
                      }`}
                    >
                      Goa Dashboard
                    </button>
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="admin-user" className="block text-xs font-semibold text-[#352A2A]">
                  {selectedBranch === 'goa' ? 'Goa Admin Username or Email' : 'Sangli Admin Username or Email'}
                </label>
                <div className="relative mt-1.5">
                  <UserCheck className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E5B5B]" />
                  <input
                    id="admin-user"
                    type="text"
                    required
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder={
                      selectedBranch === 'goa'
                        ? 'goa_admin or admin@yourdomain.com'
                        : 'sangli_admin or admin@yourdomain.com'
                    }
                    className="w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/60 py-3 pl-10 pr-4 text-sm text-[#352A2A] focus:border-[#D96C91] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F8DDE5]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="admin-pass" className="block text-xs font-semibold text-[#352A2A]">
                  Password
                </label>
                <div className="relative mt-1.5">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E5B5B]" />
                  <input
                    id="admin-pass"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter administrator password"
                    className="w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/60 py-3 pl-10 pr-11 text-sm text-[#352A2A] focus:border-[#D96C91] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F8DDE5]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#6E5B5B] hover:text-[#352A2A] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-[#352A2A] px-6 py-3.5 text-sm font-semibold text-white shadow-lg hover:bg-[#D96C91] disabled:opacity-60 transition-colors cursor-pointer"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>
                  {loading
                    ? 'Verifying Admin Role...'
                    : `Sign In to ${selectedBranch === 'goa' ? 'Goa' : 'Sangli'} Dashboard`}
                </span>
              </button>
            </form>

            <p className="mt-5 text-center text-[11px] leading-relaxed text-[#6E5B5B]">
              Protected by Firebase Authentication &amp; Custom Role Claims. Customer accounts cannot
              access this portal.
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

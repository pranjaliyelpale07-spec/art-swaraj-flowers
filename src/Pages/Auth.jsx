import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Flower2,
  KeyRound,
  Lock,
  Mail,
  Phone,
  Sparkles,
  User,
} from 'lucide-react';
import { useAuth } from '../Context/AuthContext';
import { useToast } from '../Context/ToastContext';
import {
  clearPendingCartItem,
  readPendingCartItem,
  useCart,
} from '../Context/CartContext';
import { usePageTitle } from '../Components/PageMeta';

export default function Auth() {
  const [mode, setMode] = useState('signin'); // 'signin' | 'signup' | 'forgot'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const { user, loginCustomer, registerCustomer, resetPassword, isFirebaseConfigured } = useAuth();
  const { addToCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const redirectTarget = location.state?.from || '/shop';
  const storedPending = readPendingCartItem();
  const selectedProductName =
    location.state?.productName || storedPending?.product?.name || '';
  const handledAuthRef = useRef(false);

  usePageTitle(
    mode === 'signup'
      ? 'Create Customer Account'
      : mode === 'forgot'
        ? 'Reset Password'
        : 'Sign In',
    'Sign in or register at ART SWARAJ FLOWERS to explore bouquets and place orders.'
  );

  const commitPendingCartAndRedirect = useCallback(() => {
    const activePending = location.state?.pendingCartItem || readPendingCartItem();
    let dest = location.state?.from || activePending?.redirectTo || redirectTarget;

    if (activePending?.product) {
      addToCart(
        activePending.product,
        activePending.quantity || 1,
        activePending.giftNote || ''
      );
      if (!location.state?.from) {
        dest = activePending.redirectTo || '/cart';
      }
    }
    clearPendingCartItem();
    navigate(dest, { replace: true });
  }, [addToCart, location.state, navigate, redirectTarget]);

  useEffect(() => {
    if (user && !submitting && !handledAuthRef.current) {
      handledAuthRef.current = true;
      commitPendingCartAndRedirect();
    }
  }, [user, submitting, commitPendingCartAndRedirect]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    if (mode === 'forgot') {
      setSubmitting(true);
      try {
        await resetPassword(email);
        showToast('Password reset link sent! Please check your email inbox.');
        setMode('signin');
      } catch (err) {
        setErrorMsg(err.message || 'Could not send reset email.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }

    if (mode === 'signup' && name.trim().length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'signup') {
        await registerCustomer({ name, email, phone, password });
        showToast(`Welcome to ART SWARAJ FLOWERS, ${name.trim()}!`);
      } else {
        await loginCustomer(email, password);
        showToast('Welcome back to ART SWARAJ FLOWERS!');
      }

      handledAuthRef.current = true;
      commitPendingCartAndRedirect();
    } catch (err) {
      setErrorMsg(err.message || 'Authentication failed. Please verify your details.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[82vh] bg-gradient-to-b from-[#FFF9F2] via-white to-[#FFF9F2] px-4 py-12 sm:px-6 lg:px-8">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="mx-auto max-w-lg"
      >
        <div className="overflow-hidden rounded-[2rem] border border-[#F0D6DF] bg-white/95 shadow-xl shadow-[#D96C91]/10 backdrop-blur-md">
          {/* Header */}
          <div className="border-b border-[#F0D6DF] bg-gradient-to-r from-[#FFF9F2] via-[#F8DDE5]/45 to-[#FFF9F2] px-6 py-8 text-center sm:px-10">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#F8DDE5] text-[#D96C91]">
              <Flower2 className="h-6 w-6" />
            </div>
            <h1 className="mt-4 font-display text-3xl sm:text-4xl font-semibold text-[#352A2A]">
              {mode === 'signup'
                ? 'Join Our Floral Atelier'
                : mode === 'forgot'
                  ? 'Reset Your Password'
                  : 'Welcome Back'}
            </h1>
            <p className="mt-2 text-xs sm:text-sm text-[#6E5B5B]">
              {selectedProductName
                ? `Sign in to view "${selectedProductName}" and add fresh blooms to your bag.`
                : 'Sign in or create a customer account to explore flowers, save orders, and checkout.'}
            </p>
          </div>

          <div className="p-6 sm:p-9">
            {!isFirebaseConfigured && (
              <div className="mb-5 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                <AlertCircle className="h-4.5 w-4.5 shrink-0 text-amber-700 mt-0.5" />
                <div>
                  <p className="font-semibold">Firebase Not Configured Yet</p>
                  <p className="mt-1 leading-relaxed">
                    Add your <code className="rounded bg-amber-100 px-1">VITE_FIREBASE_*</code> keys
                    in <code className="rounded bg-amber-100 px-1">.env</code> (see{' '}
                    <code className="rounded bg-amber-100 px-1">.env.example</code>) to activate
                    customer sign-in and registration.
                  </p>
                </div>
              </div>
            )}

            {/* Mode Tabs */}
            {mode !== 'forgot' && (
              <div className="mb-6 grid grid-cols-2 rounded-full border border-[#F0D6DF] bg-[#FFF9F2] p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin');
                    setErrorMsg('');
                  }}
                  className={`rounded-full py-2.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                    mode === 'signin'
                      ? 'bg-[#D96C91] text-white shadow-sm'
                      : 'text-[#6E5B5B] hover:text-[#352A2A]'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setErrorMsg('');
                  }}
                  className={`rounded-full py-2.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                    mode === 'signup'
                      ? 'bg-[#D96C91] text-white shadow-sm'
                      : 'text-[#6E5B5B] hover:text-[#352A2A]'
                  }`}
                >
                  Create Account
                </button>
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs sm:text-sm text-red-700"
              >
                <AlertCircle className="h-4.5 w-4.5 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'signup' && (
                <>
                  <div>
                    <label htmlFor="auth-name" className="block text-xs font-semibold text-[#352A2A]">
                      Full Name *
                    </label>
                    <div className="relative mt-1.5">
                      <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E5B5B]" />
                      <input
                        id="auth-name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g., Ananya Deshmukh"
                        className="w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/50 py-3 pl-10 pr-4 text-sm text-[#352A2A] focus:border-[#D96C91] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F8DDE5]"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="auth-phone" className="block text-xs font-semibold text-[#352A2A]">
                      Phone Number (Optional)
                    </label>
                    <div className="relative mt-1.5">
                      <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E5B5B]" />
                      <input
                        id="auth-phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="10-digit mobile number"
                        className="w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/50 py-3 pl-10 pr-4 text-sm text-[#352A2A] focus:border-[#D96C91] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F8DDE5]"
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-xs font-semibold text-[#352A2A]">
                  Email Address *
                </label>
                <div className="relative mt-1.5">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E5B5B]" />
                  <input
                    id="auth-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/50 py-3 pl-10 pr-4 text-sm text-[#352A2A] focus:border-[#D96C91] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F8DDE5]"
                  />
                </div>
              </div>

              {mode !== 'forgot' && (
                <div>
                  <div className="flex items-center justify-between">
                    <label htmlFor="auth-password" className="block text-xs font-semibold text-[#352A2A]">
                      Password *
                    </label>
                    {mode === 'signin' && (
                      <button
                        type="button"
                        onClick={() => {
                          setMode('forgot');
                          setErrorMsg('');
                        }}
                        className="text-xs font-medium text-[#D96C91] hover:underline cursor-pointer"
                      >
                        Forgot Password?
                      </button>
                    )}
                  </div>
                  <div className="relative mt-1.5">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E5B5B]" />
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className="w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/50 py-3 pl-10 pr-11 text-sm text-[#352A2A] focus:border-[#D96C91] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F8DDE5]"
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
              )}

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-[#D96C91] px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#D96C91]/25 hover:bg-[#B84D72] disabled:opacity-60 transition-all cursor-pointer"
              >
                {mode === 'forgot' ? <KeyRound className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
                <span>
                  {submitting
                    ? 'Please wait...'
                    : mode === 'signup'
                      ? 'Create Customer Account'
                      : mode === 'forgot'
                        ? 'Send Reset Link'
                        : 'Sign In to Continue'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            {mode === 'forgot' && (
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setErrorMsg('');
                }}
                className="mt-4 w-full text-center text-xs font-semibold text-[#D96C91] hover:underline cursor-pointer"
              >
                Back to Sign In
              </button>
            )}

            <div className="mt-6 border-t border-[#F0D6DF]/80 pt-4 text-center text-xs text-[#6E5B5B]">
              <Link to="/shop" className="hover:text-[#D96C91]">
                Return to Floral Gallery
              </Link>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

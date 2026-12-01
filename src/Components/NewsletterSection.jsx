import { useState } from 'react';
import { Mail, Sparkles, Check } from 'lucide-react';
import { useToast } from '../Context/ToastContext';

export default function NewsletterSection() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const { showToast } = useToast();

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleaned = email.trim();
    if (!cleaned || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      showToast('Please enter a valid email address.', 'error');
      return;
    }
    setSubmitting(true);
    setTimeout(() => {
      setSubmitting(false);
      setSubscribed(true);
      setEmail('');
      showToast('Welcome to the Art Swaraj Floral Club! Check your inbox for 10% off.');
    }, 450);
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="relative overflow-hidden rounded-[2rem] border border-[#F0D6DF] bg-gradient-to-br from-[#FFF9F2] via-[#F8DDE5]/55 to-[#FFF9F2] px-6 py-12 sm:px-12 sm:py-16">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 border border-[#F0D6DF] px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#D96C91]">
            <Sparkles className="h-3.5 w-3.5" />
            Private Floral Circle
          </span>
          <h2 className="mt-4 font-display text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#352A2A]">
            Receive Seasonal Bloom Letters &amp; 10% Off Your First Order
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#6E5B5B]">
            Early access to limited-harvest peonies, anniversary reminders, and bespoke floral care notes.
          </p>

          <form
            onSubmit={handleSubmit}
            className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-center"
          >
            <div className="relative flex-1 max-w-md">
              <Mail className="pointer-events-none absolute left-4 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-[#6E5B5B]" />
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (subscribed) setSubscribed(false);
                }}
                placeholder="Enter your email address"
                aria-label="Email address for newsletter"
                className="w-full rounded-full border border-[#F0D6DF] bg-white py-3.5 pl-11 pr-5 text-sm text-[#352A2A] placeholder:text-[#6E5B5B]/70 focus:border-[#D96C91] focus:outline-none focus:ring-2 focus:ring-[#F8DDE5]"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#D96C91] px-7 py-3.5 text-sm font-semibold text-white shadow-md shadow-[#D96C91]/20 hover:bg-[#B84D72] disabled:opacity-60 transition-all cursor-pointer"
            >
              {subscribed ? (
                <>
                  <Check className="h-4 w-4" />
                  Subscribed
                </>
              ) : submitting ? (
                'Joining...'
              ) : (
                'Subscribe'
              )}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}

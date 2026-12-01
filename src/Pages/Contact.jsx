import { useState } from 'react';
import { Clock, Mail, MapPin, Phone, Send, Sparkles } from 'lucide-react';
import { useToast } from '../Context/ToastContext';
import { useStore } from '../Context/StoreContext';
import { usePageTitle } from '../Components/PageMeta';

const INQUIRY_TYPES = [
  'Bespoke Bouquet Order',
  'Wedding & Bridal Florals',
  'Corporate & Hotel Subscriptions',
  'Order Support & Tracking',
];

export default function Contact() {
  usePageTitle('Contact Us', 'Reach ART SWARAJ FLOWERS concierge for custom bouquets and wedding florals.');
  const { showToast } = useToast();
  const { shopSettings, siteContent } = useStore();

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    topic: INQUIRY_TYPES[0],
    message: '',
  });
  const [submitted, setSubmitted] = useState(false);

  const shopAddressDisplay =
    shopSettings?.shopAddress ||
    'Shop address & GPS coordinates are configured by the administrator in Store Settings.';

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      showToast('Please fill in your name, email, and message.', 'error');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      showToast('Please enter a valid email address.', 'error');
      return;
    }

    setSubmitted(true);
    setForm({
      name: '',
      email: '',
      phone: '',
      topic: INQUIRY_TYPES[0],
      message: '',
    });
    showToast('Your floral concierge inquiry has been received. We reply within 2 hours.');
  };

  return (
    <div className="animate-page-enter">
      <section className="border-b border-[#F0D6DF] bg-[#FFF9F2] py-12 sm:py-16">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F8DDE5] px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.22em] text-[#352A2A]">
            <Sparkles className="h-3.5 w-3.5 text-[#D96C91]" />
            Floral Concierge
          </span>
          <h1 className="mt-4 font-display text-4xl sm:text-5xl font-semibold text-[#352A2A]">
            Speak With Our Master Florists
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#6E5B5B]">
            Planning a luxury wedding, bespoke anniversary installation, or custom gift box? Our
            atelier team is delighted to assist you.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Contact Details */}
          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-3xl border border-[#F0D6DF] bg-[#FFF9F2] p-6 sm:p-8 space-y-6">
              <h2 className="font-display text-2xl font-semibold text-[#352A2A]">
                {shopSettings?.shopName || 'ART SWARAJ FLOWERS'} Atelier
              </h2>

              <div className="flex items-start gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#F8DDE5] text-[#D96C91]">
                  <MapPin className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#352A2A]">Studio Location</p>
                  <p className="mt-0.5 text-sm text-[#6E5B5B]">{shopAddressDisplay}</p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#F8DDE5] text-[#D96C91]">
                  <Phone className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#352A2A]">Delivery Radius</p>
                  <p className="mt-0.5 text-sm text-[#6E5B5B]">
                    Home delivery within {shopSettings?.deliveryRadiusKm || 20} KM of our boutique;
                    in-store visits welcome beyond {shopSettings?.deliveryRadiusKm || 20} KM.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#F8DDE5] text-[#D96C91]">
                  <Mail className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#352A2A]">Email Concierge</p>
                  <a
                    href={`mailto:${siteContent.contactEmail || 'concierge@artswarajflowers.com'}`}
                    className="mt-0.5 block text-sm text-[#6E5B5B] hover:text-[#D96C91]"
                  >
                    {siteContent.contactEmail || 'concierge@artswarajflowers.com'}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#F8DDE5] text-[#D96C91]">
                  <Clock className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#352A2A]">Atelier Hours</p>
                  <p className="mt-0.5 text-sm text-[#6E5B5B]">
                    {siteContent.contactHours}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Inquiry Form */}
          <div className="lg:col-span-7">
            <form
              onSubmit={handleSubmit}
              className="rounded-3xl border border-[#F0D6DF] bg-white p-6 sm:p-8 shadow-sm space-y-5"
            >
              <h2 className="font-display text-2xl font-semibold text-[#352A2A]">
                Send Us A Note
              </h2>

              {submitted && (
                <div className="rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2] p-4 text-sm text-[#352A2A]">
                  Thank you for writing to <strong>ART SWARAJ FLOWERS</strong>. Our senior floral
                  stylist will contact you shortly.
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="contact-name" className="block text-xs font-semibold text-[#352A2A]">
                    Your Name *
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Full name"
                    className="mt-1.5 w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/50 px-4 py-3 text-sm text-[#352A2A] focus:border-[#D96C91] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="contact-email" className="block text-xs font-semibold text-[#352A2A]">
                    Email Address *
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="you@example.com"
                    className="mt-1.5 w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/50 px-4 py-3 text-sm text-[#352A2A] focus:border-[#D96C91] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="contact-phone" className="block text-xs font-semibold text-[#352A2A]">
                    Phone Number
                  </label>
                  <input
                    id="contact-phone"
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="10-digit mobile number"
                    className="mt-1.5 w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/50 px-4 py-3 text-sm text-[#352A2A] focus:border-[#D96C91] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="contact-topic" className="block text-xs font-semibold text-[#352A2A]">
                    Inquiry Type
                  </label>
                  <select
                    id="contact-topic"
                    value={form.topic}
                    onChange={(e) => setForm({ ...form, topic: e.target.value })}
                    className="mt-1.5 w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/50 px-4 py-3 text-sm text-[#352A2A] focus:border-[#D96C91] focus:bg-white focus:outline-none"
                  >
                    {INQUIRY_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="contact-msg" className="block text-xs font-semibold text-[#352A2A]">
                  Message / Floral Preferences *
                </label>
                <textarea
                  id="contact-msg"
                  rows={4}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Share your preferred flower palette, delivery city, or event date..."
                  className="mt-1.5 w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/50 px-4 py-3 text-sm text-[#352A2A] focus:border-[#D96C91] focus:bg-white focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-full bg-[#D96C91] px-7 py-3.5 text-sm font-semibold text-white shadow-md shadow-[#D96C91]/20 hover:bg-[#B84D72] transition-colors cursor-pointer"
              >
                <Send className="h-4 w-4" />
                <span>Send Inquiry</span>
              </button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}

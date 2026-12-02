import { Link } from 'react-router-dom';
import { Flower2, Mail, MapPin, Phone, Clock, ShieldCheck } from 'lucide-react';
import { useStore } from '../Context/StoreContext';

export default function Footer() {
  const year = new Date().getFullYear();
  const { categories, siteContent, shopSettings } = useStore();

  const sangliAddress =
    shopSettings?.sangliAddress || 'Sangli Boutique (Set address in Admin Settings)';
  const goaAddress =
    shopSettings?.shopAddress || 'Goa Boutique (Set address in Admin Settings)';

  return (
    <footer className="border-t border-[#F0D6DF] bg-[#FFF9F2] text-[#352A2A]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="space-y-4">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F8DDE5] text-[#D96C91]">
                <Flower2 className="h-5 w-5" />
              </span>
              <div className="flex flex-col leading-none">
                <span className="font-display text-xl font-semibold tracking-[0.14em]">
                  {siteContent.brandTitle || 'ART SWARAJ'}
                </span>
                <span className="text-[10px] font-medium uppercase tracking-[0.26em] text-[#6E5B5B]">
                  {siteContent.brandSubtitle || 'Flowers'}
                </span>
              </div>
            </Link>
            <p className="text-sm leading-relaxed text-[#6E5B5B]">
              {siteContent.footerTagline}
            </p>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#F0D6DF] bg-white px-3.5 py-1.5 text-xs font-medium text-[#352A2A]">
              <ShieldCheck className="h-4 w-4 text-[#D96C91]" />
              <span>7-Day Freshness Guarantee</span>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="font-display text-xl font-semibold tracking-wide text-[#352A2A] mb-4">
              Atelier Links
            </h3>
            <ul className="space-y-2.5 text-sm text-[#6E5B5B]">
              <li>
                <Link to="/" className="hover:text-[#D96C91] transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/shop" className="hover:text-[#D96C91] transition-colors">
                  Shop All Blooms
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-[#D96C91] transition-colors">
                  About Us &amp; Our Craft
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-[#D96C91] transition-colors">
                  Contact Concierge
                </Link>
              </li>
              <li>
                <Link to="/account" className="hover:text-[#D96C91] transition-colors">
                  My Account &amp; Orders
                </Link>
              </li>
              <li>
                <Link to="/cart" className="hover:text-[#D96C91] transition-colors">
                  Shopping Bag
                </Link>
              </li>
            </ul>
          </div>

          {/* Categories */}
          <div>
            <h3 className="font-display text-xl font-semibold tracking-wide text-[#352A2A] mb-4">
              Collections
            </h3>
            <ul className="space-y-2.5 text-sm text-[#6E5B5B]">
              {categories.map((category) => (
                <li key={category.id}>
                  <Link
                    to={`/shop?category=${encodeURIComponent(category.name)}`}
                    className="hover:text-[#D96C91] transition-colors"
                  >
                    {category.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Concierge Contact */}
          <div>
            <h3 className="font-display text-xl font-semibold tracking-wide text-[#352A2A] mb-4">
              Floral Concierge
            </h3>
            <ul className="space-y-3 text-sm text-[#6E5B5B]">
              <li className="flex items-start gap-2.5">
                <MapPin className="h-4.5 w-4.5 text-[#D96C91] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-[#352A2A]">Sangli:</strong> {sangliAddress}
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="h-4.5 w-4.5 text-[#D96C91] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-[#352A2A]">Goa:</strong> {goaAddress}
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4.5 w-4.5 text-[#D96C91] shrink-0" />
                <span>{shopSettings?.deliveryRadiusKm || 20} KM Chilled Delivery Radius</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4.5 w-4.5 text-[#D96C91] shrink-0" />
                <a
                  href={`mailto:${siteContent.contactEmail || 'concierge@artswarajflowers.com'}`}
                  className="hover:text-[#D96C91] transition-colors"
                >
                  {siteContent.contactEmail || 'concierge@artswarajflowers.com'}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="h-4.5 w-4.5 text-[#D96C91] shrink-0 mt-0.5" />
                <span>{siteContent.contactHours}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-[#F0D6DF] pt-8 text-xs text-[#6E5B5B] sm:flex-row">
          <p>
            &copy; {year} {siteContent.brandTitle || 'ART SWARAJ'} {(siteContent.brandSubtitle || 'FLOWERS').toUpperCase()}. All rights reserved.
          </p>
          <div className="flex items-center gap-3">
            <span className="rounded-full bg-white border border-[#F0D6DF] px-3 py-1 text-[11px] font-medium text-[#352A2A]">
              INR (₹) Pricing
            </span>
            <span className="rounded-full bg-white border border-[#F0D6DF] px-3 py-1 text-[11px] font-medium text-[#352A2A]">
              {shopSettings?.deliveryRadiusKm || 20} KM Express Delivery
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}

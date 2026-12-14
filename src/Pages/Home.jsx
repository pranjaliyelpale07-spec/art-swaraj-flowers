import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  Gift,
  Leaf,
  Lock,
  Quote,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
} from 'lucide-react';
import {
  BRAND_IMAGES,
  TESTIMONIALS,
  WHY_CHOOSE_ITEMS,
} from '../Data/products';
import { useStore } from '../Context/StoreContext';
import CategoryCard from '../Components/CategoryCard';
import ProductCard from '../Components/ProductCard';
import NewsletterSection from '../Components/NewsletterSection';
import { usePageTitle } from '../Components/PageMeta';

const WHY_ICONS = [Leaf, Award, Truck, Gift];

export default function Home() {
  usePageTitle(
    'Luxury Floral Atelier & Bouquets',
    'ART SWARAJ FLOWERS — Handcrafted rose bouquets, orchids, lilies, birthday, anniversary, and wedding flowers delivered within 20 KM.'
  );

  const { products, categories, siteContent } = useStore();
  const bestSellers = products.filter((p) => p.isBestSeller).slice(0, 4);
  const newArrivals = products.filter((p) => p.isNewArrival).slice(0, 4);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.35 }}
    >
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[#FFF9F2]">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <div className="relative overflow-hidden rounded-[2.25rem] border border-[#F0D6DF] bg-[#FFF9F2] shadow-xl shadow-[#D96C91]/10">
            <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
              {/* Left Copy */}
              <div className="relative z-10 p-6 sm:p-12 lg:col-span-6 lg:p-14">
                <span className="inline-flex items-center gap-2 rounded-full bg-[#F8DDE5] px-3.5 py-1.5 text-[11px] sm:text-xs font-semibold uppercase tracking-[0.18em] sm:tracking-[0.22em] text-[#352A2A]">
                  <Sparkles className="h-3.5 w-3.5 text-[#D96C91]" />
                  {siteContent.heroBadge}
                </span>

                <h1 className="mt-5 sm:mt-6 font-display text-3xl font-semibold leading-[1.08] tracking-tight text-[#352A2A] sm:text-5xl lg:text-[3.75rem]">
                  {siteContent.heroHeading}
                </h1>

                <p className="mt-4 text-base sm:text-lg font-medium text-[#6E5B5B] max-w-xl leading-relaxed">
                  {siteContent.heroSubtitle}
                </p>

                <p className="mt-3 text-sm text-[#6E5B5B]/90 max-w-lg leading-relaxed">
                  {siteContent.heroDescription}
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3.5">
                  <Link
                    to="/shop"
                    className="inline-flex items-center gap-2.5 rounded-full bg-[#D96C91] px-7 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#D96C91]/25 hover:bg-[#B84D72] hover:-translate-y-0.5 transition-all duration-200"
                  >
                    <span>{siteContent.heroButtonText || 'Shop Now'}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>

                  <Link
                    to="/shop?category=Premium%20Flower%20Arrangements"
                    className="inline-flex items-center gap-2 rounded-full border border-[#F0D6DF] bg-white px-6 py-3.5 text-sm font-semibold text-[#352A2A] hover:border-[#D96C91] hover:bg-[#F8DDE5]/40 transition-all duration-200"
                  >
                    {siteContent.heroSecondaryButtonText || 'Explore Luxury Editions'}
                  </Link>
                </div>

                {/* Trust Strip */}
                <div className="mt-10 grid grid-cols-3 gap-4 border-t border-[#F0D6DF] pt-6">
                  <div>
                    <p className="font-display text-2xl font-bold text-[#352A2A]">20 KM</p>
                    <p className="text-xs text-[#6E5B5B]">Express Radius</p>
                  </div>
                  <div>
                    <p className="font-display text-2xl font-bold text-[#352A2A]">4.9 ★</p>
                    <p className="text-xs text-[#6E5B5B]">Floral Craft</p>
                  </div>
                  <div>
                    <p className="font-display text-2xl font-bold text-[#352A2A]">Fresh</p>
                    <p className="text-xs text-[#6E5B5B]">Daily Harvest</p>
                  </div>
                </div>
              </div>

              {/* Right Floral Photography */}
              <div className="relative h-80 sm:h-[26rem] lg:col-span-6 lg:h-[38rem] overflow-hidden">
                <img
                  src={siteContent.heroImageUrl || BRAND_IMAGES.heroMain}
                  alt="Art Swaraj Flowers luxury garden rose bouquet"
                  className="h-full w-full object-cover object-center transition-transform duration-1000 hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#352A2A]/30 via-transparent to-transparent lg:bg-gradient-to-r lg:from-[#FFF9F2] lg:via-[#FFF9F2]/15 lg:to-transparent" />

                {/* Floating Editorial Card */}
                <div className="absolute bottom-5 left-5 right-5 sm:left-auto sm:right-6 sm:bottom-6 sm:w-64 rounded-2xl border border-white/60 bg-white/90 p-4 backdrop-blur-md shadow-lg">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D96C91]">
                    {siteContent.heroCardBadge || 'Signature Harvest'}
                  </p>
                  <p className="mt-1 font-display text-lg font-semibold text-[#352A2A]">
                    {siteContent.heroCardTitle || 'Peach Champagne Garden Roses'}
                  </p>
                  <Link
                    to="/shop"
                    className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#D96C91] hover:underline"
                  >
                    Explore Bouquets <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Categories */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-[0.24em] text-[#D96C91]">
              Curated Collections
            </span>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#352A2A]">
              Featured Categories
            </h2>
          </div>
          <Link
            to="/shop"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#D96C91] hover:text-[#B84D72] transition-colors"
          >
            <span>Browse All 8 Collections</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
          {categories.map((category) => (
            <CategoryCard key={category.id} category={category} />
          ))}
        </div>
      </section>

      {/* Best Selling Flowers */}
      <section className="bg-[#FFF9F2]/70 border-y border-[#F0D6DF]/70 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="text-xs font-semibold uppercase tracking-[0.24em] text-[#D96C91]">
                Most Adored
              </span>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#352A2A]">
                Best Selling Flowers
              </h2>
            </div>
            <Link
              to="/shop"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#D96C91] hover:text-[#B84D72] transition-colors"
            >
              <span>Shop All Best Sellers</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {bestSellers.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* New Arrivals */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-[0.24em] text-[#D96C91]">
              Fresh From The Morning Market
            </span>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#352A2A]">
              New Arrivals
            </h2>
          </div>
          <Link
            to="/shop?sort=rating"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#D96C91] hover:text-[#B84D72] transition-colors"
          >
            <span>Explore Latest Stems</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {newArrivals.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* Why Choose Art Swaraj */}
      <section className="bg-[#FFF9F2] border-y border-[#F0D6DF]/70 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-semibold uppercase tracking-[0.24em] text-[#D96C91]">
              The Atelier Standard
            </span>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#352A2A]">
              Why Choose Art Swaraj
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#6E5B5B]">
              Every stem is nurtured, hydrated, and styled with international luxury floristry
              discipline so your sentiment arrives radiant.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {WHY_CHOOSE_ITEMS.map((item, idx) => {
              const Icon = WHY_ICONS[idx % WHY_ICONS.length];
              return (
                <div
                  key={item.title}
                  className="flex flex-col justify-between rounded-3xl border border-[#F0D6DF] bg-white p-6 shadow-sm hover:-translate-y-1 hover:shadow-md transition-all duration-300"
                >
                  <div>
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F8DDE5]/70 text-[#D96C91]">
                      <Icon className="h-6 w-6" />
                    </div>
                    <h3 className="mt-5 font-display text-2xl font-semibold text-[#352A2A]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#6E5B5B]">
                      {item.description}
                    </p>
                  </div>
                  <span className="mt-5 inline-block self-start rounded-full bg-[#FFF9F2] border border-[#F0D6DF] px-3 py-1 text-xs font-semibold text-[#D96C91]">
                    {item.metric}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Customer Testimonials */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-semibold uppercase tracking-[0.24em] text-[#D96C91]">
            Cherished Stories
          </span>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#352A2A]">
            Customer Testimonials
          </h2>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          {TESTIMONIALS.map((review) => (
            <blockquote
              key={review.id}
              className="flex flex-col justify-between rounded-3xl border border-[#F0D6DF]/90 bg-[#FFF9F2]/60 p-6 shadow-sm"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-0.5 text-[#D96C91]">
                    {Array.from({ length: review.rating }).map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-[#D96C91]" />
                    ))}
                  </div>
                  <Quote className="h-5 w-5 text-[#F0D6DF]" />
                </div>
                <p className="mt-4 text-sm leading-relaxed text-[#352A2A]/90">
                  &ldquo;{review.quote}&rdquo;
                </p>
              </div>
              <footer className="mt-5 border-t border-[#F0D6DF]/70 pt-3.5">
                <p className="font-display text-lg font-semibold text-[#352A2A]">{review.name}</p>
                <p className="text-xs text-[#6E5B5B]">
                  {review.city} &bull; {review.occasion}
                </p>
              </footer>
            </blockquote>
          ))}
        </div>
      </section>

      {/* Newsletter Subscription */}
      <NewsletterSection />

      {/* Subtle Bottom Admin Access Icons (Sangli, Goa & Main Admin) */}
      <div className="mx-auto max-w-7xl px-4 pb-8 sm:px-6 lg:px-8 flex flex-wrap justify-end gap-2">
        <Link
          to="/admin/sangli/login"
          aria-label="Sangli Admin Dashboard Login"
          title="Sangli Admin Dashboard Login"
          className="inline-flex items-center gap-1.5 rounded-full border border-[#F0D6DF]/80 bg-[#FFF9F2] px-3.5 py-1.5 text-[11px] font-medium text-[#6E5B5B] hover:border-[#D96C91] hover:text-[#D96C91] transition-colors"
        >
          <ShieldCheck className="h-3.5 w-3.5 text-[#D96C91]" />
          <Lock className="h-3 w-3" />
          <span>Sangli Admin</span>
        </Link>
        <Link
          to="/admin/goa/login"
          aria-label="Goa Admin Dashboard Login"
          title="Goa Admin Dashboard Login"
          className="inline-flex items-center gap-1.5 rounded-full border border-[#F0D6DF]/80 bg-[#FFF9F2] px-3.5 py-1.5 text-[11px] font-medium text-[#6E5B5B] hover:border-[#D96C91] hover:text-[#D96C91] transition-colors"
        >
          <ShieldCheck className="h-3.5 w-3.5 text-[#D96C91]" />
          <Lock className="h-3 w-3" />
          <span>Goa Admin</span>
        </Link>
        <Link
          to="/admin/login"
          aria-label="Main Admin Dashboard Login"
          title="Administrator Login"
          className="inline-flex items-center gap-1.5 rounded-full border border-[#F0D6DF]/80 bg-[#FFF9F2] px-3.5 py-1.5 text-[11px] font-medium text-[#6E5B5B] hover:border-[#D96C91] hover:text-[#D96C91] transition-colors"
        >
          <ShieldCheck className="h-3.5 w-3.5 text-[#D96C91]" />
          <Lock className="h-3 w-3" />
          <span>Admin</span>
        </Link>
      </div>
    </motion.div>
  );
}

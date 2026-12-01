import { Link } from 'react-router-dom';
import { ArrowRight, Flower2, Heart, Leaf, Sparkles } from 'lucide-react';
import { BRAND_IMAGES } from '../Data/products';
import { useStore } from '../Context/StoreContext';
import NewsletterSection from '../Components/NewsletterSection';
import { usePageTitle } from '../Components/PageMeta';

const VALUES = [
  {
    icon: Leaf,
    title: 'Ethically Grown Stems',
    text: 'We partner directly with boutique high-altitude growers in Pune, Bengaluru, and Ooty alongside select Dutch and Ecuadorian harvests.',
  },
  {
    icon: Heart,
    title: 'Composed With Emotion',
    text: 'Each bouquet is treated as a living portrait—balanced in color harmony, fragrance layering, and organic silhouette.',
  },
  {
    icon: Sparkles,
    title: 'Plastic-Free Luxury Wrap',
    text: 'Your flowers travel in breathable cotton linen, pastel botanical tissue, and reusable satin ties with zero single-use cellophane.',
  },
];

export default function About() {
  usePageTitle(
    'About Us',
    'Discover the heritage, artisans, and botanical craftsmanship behind ART SWARAJ FLOWERS.'
  );
  const { siteContent } = useStore();

  return (
    <div className="animate-page-enter">
      {/* Editorial Header */}
      <section className="bg-[#FFF9F2] border-b border-[#F0D6DF] py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <span className="inline-flex items-center gap-2 rounded-full bg-[#F8DDE5] px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.22em] text-[#352A2A]">
                <Flower2 className="h-3.5 w-3.5 text-[#D96C91]" />
                {siteContent.aboutTagline}
              </span>
              <h1 className="mt-5 font-display text-4xl sm:text-5xl font-semibold leading-tight text-[#352A2A]">
                {siteContent.aboutHeading}
              </h1>
              <p className="mt-5 text-sm sm:text-base leading-relaxed text-[#6E5B5B]">
                {siteContent.aboutParagraph1}
              </p>
              <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#6E5B5B]">
                {siteContent.aboutParagraph2}
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  to="/shop"
                  className="inline-flex items-center gap-2 rounded-full bg-[#D96C91] px-7 py-3.5 text-sm font-semibold text-white hover:bg-[#B84D72] transition-colors"
                >
                  <span>Explore Collections</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/contact"
                  className="rounded-full border border-[#F0D6DF] bg-white px-6 py-3.5 text-sm font-semibold text-[#352A2A] hover:border-[#D96C91] transition-colors"
                >
                  Book Bespoke Florals
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative overflow-hidden rounded-[2rem] border border-[#F0D6DF] shadow-xl shadow-[#D96C91]/10">
                <img
                  src={siteContent.aboutImageUrl || BRAND_IMAGES.atelierCraft}
                  alt="Art Swaraj floral artisan presenting freshly tied pink roses"
                  className="aspect-[4/3] w-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Studio Pillars */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-semibold uppercase tracking-[0.24em] text-[#D96C91]">
            Our Philosophy
          </span>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#352A2A]">
            Three Promises In Every Petal
          </h2>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {VALUES.map((val) => {
            const Icon = val.icon;
            return (
              <div
                key={val.title}
                className="rounded-3xl border border-[#F0D6DF] bg-[#FFF9F2]/60 p-7"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F8DDE5] text-[#D96C91]">
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="mt-5 font-display text-2xl font-semibold text-[#352A2A]">
                  {val.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#6E5B5B]">{val.text}</p>
              </div>
            );
          })}
        </div>
      </section>

      <NewsletterSection />
    </div>
  );
}

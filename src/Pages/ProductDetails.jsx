import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Clock,
  Flower2,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Truck,
} from 'lucide-react';
import { formatINR } from '../Data/products';
import { useStore } from '../Context/StoreContext';
import { queuePendingCartItem, useCart } from '../Context/CartContext';
import { useAuth } from '../Context/AuthContext';
import { useToast } from '../Context/ToastContext';
import ProductCard from '../Components/ProductCard';
import { usePageTitle } from '../Components/PageMeta';

export default function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { products } = useStore();
  const { addToCart } = useCart();
  const { user } = useAuth();
  const { showToast } = useToast();

  const product = products.find((item) => item.id === id);

  const [selectedImage, setSelectedImage] = useState(product?.image || '');
  const [quantity, setQuantity] = useState(1);
  const [giftNote, setGiftNote] = useState('');

  useEffect(() => {
    if (product) {
      setSelectedImage(product.image);
      setQuantity(1);
      setGiftNote('');
    }
  }, [product]);

  usePageTitle(
    product ? product.name : 'Arrangement Not Found',
    product?.shortDescription || 'Luxury floral arrangement at ART SWARAJ FLOWERS.'
  );

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center animate-page-enter">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#F8DDE5] text-[#D96C91]">
          <Flower2 className="h-8 w-8" />
        </div>
        <h1 className="mt-5 font-display text-4xl font-semibold text-[#352A2A]">
          Arrangement Not Found
        </h1>
        <p className="mt-3 text-sm text-[#6E5B5B]">
          This seasonal floral piece may have completed its harvest run. Explore our active atelier
          collections below.
        </p>
        <Link
          to="/shop"
          className="mt-7 inline-flex items-center gap-2 rounded-full bg-[#D96C91] px-7 py-3.5 text-sm font-semibold text-white hover:bg-[#B84D72] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Return to Shop
        </Link>
      </div>
    );
  }

  const savings = Math.max(0, product.originalPrice - product.price);
  const outOfStock = product.fromFirestore && Number(product.stock ?? 0) <= 0;
  const relatedProducts = products
    .filter((p) => p.id !== product.id && p.category === product.category)
    .concat(products.filter((p) => p.id !== product.id && p.category !== product.category))
    .slice(0, 4);

  const requireAuthAndAdd = (goCheckout = false) => {
    if (outOfStock) {
      showToast('This arrangement is currently out of stock.', 'error');
      return;
    }
    if (!user) {
      const dest = goCheckout ? '/checkout' : '/cart';
      queuePendingCartItem(product, quantity, giftNote.trim(), dest);
      showToast('Please sign in or create an account to add flowers to your bag.', 'info');
      navigate('/auth', {
        state: {
          from: dest,
          productName: product.name,
          pendingCartItem: { product, quantity, giftNote: giftNote.trim() },
        },
      });
      return;
    }
    addToCart(product, quantity, giftNote.trim());
    if (goCheckout) navigate('/checkout');
  };

  return (
    <div className="animate-page-enter">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-8 flex flex-wrap items-center gap-2 text-xs text-[#6E5B5B]">
          <Link to="/" className="hover:text-[#D96C91]">
            Home
          </Link>
          <span>/</span>
          <Link to="/shop" className="hover:text-[#D96C91]">
            Shop
          </Link>
          <span>/</span>
          <Link
            to={`/shop?category=${encodeURIComponent(product.category)}`}
            className="hover:text-[#D96C91]"
          >
            {product.category}
          </Link>
          <span>/</span>
          <span className="font-medium text-[#352A2A]">{product.name}</span>
        </nav>

        {/* Main Grid */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Gallery */}
          <div className="lg:col-span-6 space-y-4">
            <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[2rem] border border-[#F0D6DF] bg-[#FFF9F2] shadow-sm">
              <img
                src={selectedImage || product.image}
                alt={product.name}
                className="h-full w-full object-cover transition-all duration-500"
              />
              {product.discount > 0 && (
                <span className="absolute left-5 top-5 rounded-full bg-[#D96C91] px-3.5 py-1.5 text-xs font-semibold text-white shadow">
                  Save {product.discount}%
                </span>
              )}
            </div>

            {product.gallery?.length > 1 && (
              <div className="grid grid-cols-3 gap-3">
                {product.gallery.map((imgUrl, index) => {
                  const isSelected = selectedImage === imgUrl;
                  return (
                    <button
                      key={`${imgUrl}-${index}`}
                      type="button"
                      onClick={() => setSelectedImage(imgUrl)}
                      className={`aspect-[4/3] overflow-hidden rounded-2xl border-2 transition-all cursor-pointer ${
                        isSelected
                          ? 'border-[#D96C91] ring-2 ring-[#F8DDE5]'
                          : 'border-[#F0D6DF]/80 opacity-80 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={imgUrl}
                        alt={`${product.name} view ${index + 1}`}
                        className="h-full w-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Info Column */}
          <div className="lg:col-span-6 flex flex-col">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="rounded-full bg-[#F8DDE5] px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-[#352A2A]">
                {product.category}
              </span>
              {product.isBestSeller && (
                <span className="rounded-full border border-[#F0D6DF] bg-[#FFF9F2] px-3 py-1 text-xs font-semibold text-[#D96C91]">
                  Best Seller
                </span>
              )}
              {product.fromFirestore && (
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    outOfStock
                      ? 'bg-red-100 text-red-700'
                      : product.stock <= 5
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-50 text-emerald-700'
                  }`}
                >
                  {outOfStock
                    ? 'Out of Stock'
                    : product.stock <= 5
                      ? `Only ${product.stock} Left`
                      : `In Stock (${product.stock} available)`}
                </span>
              )}
            </div>

            <h1 className="mt-4 font-display text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#352A2A]">
              {product.name}
            </h1>

            <div className="mt-3 flex items-center gap-3 text-sm">
              <div className="flex items-center gap-1 text-[#D96C91]">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <Star key={idx} className="h-4 w-4 fill-[#D96C91]" />
                ))}
              </div>
              <span className="font-semibold text-[#352A2A]">
                {Number(product.rating || 4.9).toFixed(1)}
              </span>
              <span className="text-[#6E5B5B]">({product.reviewCount || 0} verified reviews)</span>
            </div>

            <div className="mt-6 flex flex-wrap items-baseline gap-3 rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2] p-4 sm:p-5">
              <span className="text-3xl font-bold text-[#352A2A]">{formatINR(product.price)}</span>
              {product.originalPrice > product.price && (
                <>
                  <span className="text-lg text-[#6E5B5B] line-through">
                    {formatINR(product.originalPrice)}
                  </span>
                  <span className="rounded-full bg-[#F8DDE5] px-3 py-1 text-xs font-semibold text-[#B84D72]">
                    You save {formatINR(savings)} ({product.discount}%)
                  </span>
                </>
              )}
            </div>

            <p className="mt-6 text-sm sm:text-base leading-relaxed text-[#6E5B5B]">
              {product.description}
            </p>

            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="flex items-center gap-2.5 rounded-2xl border border-[#F0D6DF]/80 bg-white px-3.5 py-3">
                <Sparkles className="h-4.5 w-4.5 text-[#D96C91] shrink-0" />
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#6E5B5B]">Stems</p>
                  <p className="text-xs font-semibold text-[#352A2A]">{product.stemsCount}</p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 rounded-2xl border border-[#F0D6DF]/80 bg-white px-3.5 py-3">
                <Clock className="h-4.5 w-4.5 text-[#D96C91] shrink-0" />
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#6E5B5B]">Longevity</p>
                  <p className="text-xs font-semibold text-[#352A2A]">{product.vaseLife}</p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 rounded-2xl border border-[#F0D6DF]/80 bg-white px-3.5 py-3">
                <Truck className="h-4.5 w-4.5 text-[#D96C91] shrink-0" />
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#6E5B5B]">Delivery</p>
                  <p className="text-xs font-semibold text-[#352A2A]">Within 20 KM Radius</p>
                </div>
              </div>
            </div>

            <div className="mt-6">
              <label
                htmlFor="gift-note"
                className="block text-xs font-semibold uppercase tracking-[0.16em] text-[#352A2A]"
              >
                Complimentary Handwritten Card Message (Optional)
              </label>
              <textarea
                id="gift-note"
                rows={2}
                maxLength={180}
                value={giftNote}
                onChange={(e) => setGiftNote(e.target.value)}
                placeholder="Write a heartfelt message for our calligrapher to pen onto cotton stationery..."
                className="mt-2 w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/60 px-4 py-3 text-sm text-[#352A2A] placeholder:text-[#6E5B5B]/70 focus:border-[#D96C91] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F8DDE5]"
              />
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="inline-flex items-center justify-between rounded-full border border-[#F0D6DF] bg-[#FFF9F2] px-2 py-1.5 sm:w-36">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="flex h-9 w-9 items-center justify-center rounded-full text-[#352A2A] hover:bg-white transition-colors cursor-pointer"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="text-sm font-semibold text-[#352A2A]">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(25, q + 1))}
                  aria-label="Increase quantity"
                  className="flex h-9 w-9 items-center justify-center rounded-full text-[#352A2A] hover:bg-white transition-colors cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={outOfStock}
                onClick={() => requireAuthAndAdd(false)}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-[#D96C91] px-7 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#D96C91]/20 hover:bg-[#B84D72] active:scale-[0.99] disabled:opacity-50 transition-all cursor-pointer"
              >
                <ShoppingBag className="h-4.5 w-4.5" />
                <span>
                  {outOfStock ? 'Out of Stock' : `Add to Cart • ${formatINR(product.price * quantity)}`}
                </span>
              </button>

              <button
                type="button"
                disabled={outOfStock}
                onClick={() => requireAuthAndAdd(true)}
                className="inline-flex items-center justify-center rounded-full border border-[#352A2A] bg-white px-6 py-3.5 text-sm font-semibold text-[#352A2A] hover:bg-[#352A2A] hover:text-white disabled:opacity-50 transition-colors cursor-pointer"
              >
                Order Now
              </button>
            </div>

            <div className="mt-8 rounded-3xl border border-[#F0D6DF] bg-[#FFF9F2] p-5 sm:p-6">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#352A2A]">
                <ShieldCheck className="h-4.5 w-4.5 text-[#D96C91]" />
                <span>Atelier Floral Care Notes</span>
              </div>
              <ul className="mt-3 space-y-2 text-xs sm:text-sm text-[#6E5B5B]">
                {(product.careInstructions || []).map((tip, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <Check className="h-4 w-4 text-[#D96C91] shrink-0 mt-0.5" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex flex-wrap gap-2 pt-3 border-t border-[#F0D6DF]/70">
                <span className="text-xs font-medium text-[#6E5B5B]">Ideal for:</span>
                {(product.occasions || []).map((occ) => (
                  <span
                    key={occ}
                    className="rounded-full bg-white border border-[#F0D6DF] px-2.5 py-0.5 text-[11px] font-medium text-[#352A2A]"
                  >
                    {occ}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Related Products */}
        <section className="mt-20 border-t border-[#F0D6DF] pt-14">
          <div className="flex items-end justify-between">
            <div>
              <span className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D96C91]">
                You May Also Adore
              </span>
              <h2 className="mt-1 font-display text-3xl font-semibold text-[#352A2A]">
                Complementary Blooms
              </h2>
            </div>
            <Link to="/shop" className="text-sm font-semibold text-[#D96C91] hover:underline">
              View All
            </Link>
          </div>
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {relatedProducts.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

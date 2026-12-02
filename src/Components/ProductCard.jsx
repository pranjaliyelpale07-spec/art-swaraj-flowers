import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, ShoppingBag, Star } from 'lucide-react';
import { queuePendingCartItem, useCart } from '../Context/CartContext';
import { useAuth } from '../Context/AuthContext';
import { useToast } from '../Context/ToastContext';
import { formatINR, resolveFloralImage } from '../Data/products';

export default function ProductCard({ product }) {
  const { addToCart } = useCart();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [imgLoaded, setImgLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);

  const primarySrc = resolveFloralImage(product.image, `${product.category} ${product.name}`);
  const activeSrc = hasError ? resolveFloralImage('', product.category) : primarySrc;

  useEffect(() => {
    setHasError(false);
  }, [product.image]);

  const outOfStock = product.fromFirestore && Number(product.stock ?? 0) <= 0;

  const handleOpenProduct = (e) => {
    e.preventDefault();
    const targetUrl = `/product/${product.id}`;
    if (!user) {
      showToast('Please sign in to explore flower details and place an order.', 'info');
      navigate('/auth', {
        state: {
          from: targetUrl,
          productName: product.name,
        },
      });
      return;
    }
    navigate(targetUrl);
  };

  const handleAddToCart = () => {
    if (outOfStock) {
      showToast(`${product.name} is currently out of stock.`, 'error');
      return;
    }
    if (!user) {
      queuePendingCartItem(product, 1, '', '/cart');
      showToast('Please sign in or create an account to add flowers to your bag.', 'info');
      navigate('/auth', {
        state: {
          from: '/cart',
          productName: product.name,
          pendingCartItem: { product, quantity: 1, giftNote: '' },
        },
      });
      return;
    }
    addToCart(product, 1);
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl border border-[#F0D6DF]/80 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl hover:shadow-[#D96C91]/10">
      {/* Image Container */}
      <a
        href={`/product/${product.id}`}
        onClick={handleOpenProduct}
        className="relative aspect-[4/5] w-full overflow-hidden bg-[#FFF9F2] focus:outline-none cursor-pointer"
      >
        {!imgLoaded && <div className="absolute inset-0 skeleton-shimmer" />}
        <img
          src={activeSrc}
          alt={product.name}
          loading="lazy"
          onLoad={() => setImgLoaded(true)}
          onError={() => {
            setHasError(true);
            setImgLoaded(true);
          }}
          className={`h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105 ${
            imgLoaded ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {/* Badges */}
        <div className="absolute left-3.5 top-3.5 flex flex-wrap gap-1.5">
          {product.discount > 0 && (
            <span className="rounded-full bg-[#D96C91] px-2.5 py-1 text-[11px] font-semibold tracking-wide text-white shadow-sm">
              {product.discount}% OFF
            </span>
          )}
          {product.isBestSeller && (
            <span className="rounded-full bg-[#FFF9F2]/95 px-2.5 py-1 text-[11px] font-semibold text-[#352A2A] border border-[#F0D6DF] backdrop-blur-sm">
              Best Seller
            </span>
          )}
          {!product.isBestSeller && product.isNewArrival && (
            <span className="rounded-full bg-[#F8DDE5]/95 px-2.5 py-1 text-[11px] font-semibold text-[#352A2A] backdrop-blur-sm">
              New Arrival
            </span>
          )}
          {outOfStock && (
            <span className="rounded-full bg-[#352A2A]/90 px-2.5 py-1 text-[11px] font-semibold text-white">
              Out of Stock
            </span>
          )}
        </div>
      </a>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2 text-xs text-[#6E5B5B]">
          <span className="font-medium uppercase tracking-[0.14em] text-[#D96C91] truncate">
            {product.category}
          </span>
          <span className="inline-flex items-center gap-1 font-medium text-[#352A2A] shrink-0">
            <Star className="h-3.5 w-3.5 fill-[#D96C91] text-[#D96C91]" />
            {Number(product.rating || 4.9).toFixed(1)}
            <span className="text-[#6E5B5B]">({product.reviewCount || 0})</span>
          </span>
        </div>

        <a href={`/product/${product.id}`} onClick={handleOpenProduct} className="mt-2 block cursor-pointer">
          <h3 className="font-display text-xl font-semibold leading-snug text-[#352A2A] group-hover:text-[#D96C91] transition-colors line-clamp-1">
            {product.name}
          </h3>
        </a>

        <p className="mt-1.5 text-xs leading-relaxed text-[#6E5B5B] line-clamp-2">
          {product.shortDescription}
        </p>

        {/* Pricing */}
        <div className="mt-4 flex items-baseline gap-2.5">
          <span className="text-lg font-bold text-[#352A2A]">{formatINR(product.price)}</span>
          {product.originalPrice > product.price && (
            <span className="text-sm text-[#6E5B5B] line-through">
              {formatINR(product.originalPrice)}
            </span>
          )}
        </div>

        {/* Action Buttons */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 pt-3 border-t border-[#F0D6DF]/60">
          <button
            type="button"
            disabled={outOfStock}
            onClick={handleAddToCart}
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#D96C91] px-3.5 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-[#B84D72] active:scale-[0.98] disabled:opacity-50 transition-all cursor-pointer"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>{outOfStock ? 'Sold Out' : 'Add to Cart'}</span>
          </button>

          <a
            href={`/product/${product.id}`}
            onClick={handleOpenProduct}
            className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#F0D6DF] bg-[#FFF9F2] px-3.5 py-2.5 text-xs font-semibold text-[#352A2A] hover:border-[#D96C91] hover:bg-[#F8DDE5]/50 transition-all cursor-pointer"
          >
            <Eye className="h-3.5 w-3.5 text-[#D96C91]" />
            <span>View Details</span>
          </a>
        </div>
      </div>
    </article>
  );
}

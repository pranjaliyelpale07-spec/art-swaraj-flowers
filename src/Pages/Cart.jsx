import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Trash2,
  Truck,
} from 'lucide-react';
import { useCart } from '../Context/CartContext';
import { formatINR } from '../Data/products';
import { usePageTitle } from '../Components/PageMeta';

const FREE_DELIVERY_THRESHOLD = 1999;

export default function Cart() {
  usePageTitle('Your Floral Shopping Bag', 'Review your selected bouquets and proceed to checkout.');
  const {
    cartItems,
    itemCount,
    subtotal,
    savings,
    deliveryFee,
    grandTotal,
    updateQuantity,
    removeFromCart,
    clearCart,
  } = useCart();

  const amountRemainingForFreeShipping = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);
  const shippingProgress = Math.min(100, Math.round((subtotal / FREE_DELIVERY_THRESHOLD) * 100));

  if (cartItems.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 sm:py-28 text-center animate-page-enter">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#F8DDE5]/80 text-[#D96C91]">
          <ShoppingBag className="h-9 w-9" />
        </div>
        <h1 className="mt-6 font-display text-4xl font-semibold text-[#352A2A]">
          Your Floral Bag Is Empty
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm sm:text-base text-[#6E5B5B]">
          Fill your bag with hand-tied blush roses, fragrant lilies, or exotic orchids crafted fresh
          daily in our atelier.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 rounded-full bg-[#D96C91] px-7 py-3.5 text-sm font-semibold text-white shadow-md shadow-[#D96C91]/20 hover:bg-[#B84D72] transition-colors"
          >
            <span>Explore Bouquets</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/shop?category=Rose%20Bouquets"
            className="rounded-full border border-[#F0D6DF] bg-[#FFF9F2] px-6 py-3.5 text-sm font-semibold text-[#352A2A] hover:border-[#D96C91] transition-colors"
          >
            Shop Rose Bouquets
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-page-enter">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="flex flex-col gap-3 border-b border-[#F0D6DF] pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D96C91]">
              Art Swaraj Checkout Bag
            </span>
            <h1 className="mt-1 font-display text-3xl sm:text-4xl font-semibold text-[#352A2A]">
              Shopping Cart ({itemCount} {itemCount === 1 ? 'item' : 'items'})
            </h1>
          </div>

          <button
            type="button"
            onClick={clearCart}
            className="self-start text-xs font-semibold text-[#6E5B5B] underline hover:text-[#D96C91] transition-colors cursor-pointer"
          >
            Clear Entire Bag
          </button>
        </div>

        {/* Free Shipping Banner */}
        <div className="mt-6 rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2] p-4">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium text-[#352A2A]">
            <Truck className="h-4.5 w-4.5 text-[#D96C91] shrink-0" />
            {amountRemainingForFreeShipping === 0 ? (
              <span>
                Wonderful! You have unlocked <strong>Complimentary Chilled Atelier Delivery</strong>.
              </span>
            ) : (
              <span>
                Add <strong>{formatINR(amountRemainingForFreeShipping)}</strong> more to unlock
                Complimentary Chilled Delivery.
              </span>
            )}
          </div>
          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#F8DDE5]/60">
            <div
              className="h-full rounded-full bg-[#D96C91] transition-all duration-500"
              style={{ width: `${shippingProgress}%` }}
            />
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Items List */}
          <div className="lg:col-span-8 space-y-4">
            {cartItems.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-4 rounded-3xl border border-[#F0D6DF] bg-white p-4 sm:flex-row sm:items-center sm:p-5 shadow-sm"
              >
                <Link
                  to={`/product/${item.id}`}
                  className="h-28 w-24 shrink-0 overflow-hidden rounded-2xl bg-[#FFF9F2]"
                >
                  <img
                    src={item.image}
                    alt={item.name}
                    className="h-full w-full object-cover hover:scale-105 transition-transform"
                  />
                </Link>

                <div className="flex-1 min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#D96C91]">
                    {item.category}
                  </p>
                  <Link
                    to={`/product/${item.id}`}
                    className="mt-0.5 block font-display text-xl font-semibold text-[#352A2A] hover:text-[#D96C91] truncate"
                  >
                    {item.name}
                  </Link>

                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="text-sm font-bold text-[#352A2A]">
                      {formatINR(item.price)}
                    </span>
                    {item.originalPrice > item.price && (
                      <span className="text-xs text-[#6E5B5B] line-through">
                        {formatINR(item.originalPrice)}
                      </span>
                    )}
                  </div>

                  {item.giftNote && (
                    <p className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-[#FFF9F2] border border-[#F0D6DF] px-3 py-1 text-xs text-[#6E5B5B]">
                      <Sparkles className="h-3 w-3 text-[#D96C91] shrink-0" />
                      <span className="truncate max-w-xs">Card Note: &ldquo;{item.giftNote}&rdquo;</span>
                    </p>
                  )}
                </div>

                {/* Quantity & Line Total */}
                <div className="flex items-center justify-between gap-4 border-t border-[#F0D6DF]/60 pt-3 sm:border-t-0 sm:pt-0">
                  <div className="inline-flex items-center rounded-full border border-[#F0D6DF] bg-[#FFF9F2] px-1.5 py-1">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.id, item.quantity - 1)}
                      aria-label={`Decrease quantity of ${item.name}`}
                      className="flex h-7 w-7 items-center justify-center rounded-full text-[#352A2A] hover:bg-white cursor-pointer"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-8 text-center text-xs font-semibold text-[#352A2A]">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.id, item.quantity + 1)}
                      aria-label={`Increase quantity of ${item.name}`}
                      className="flex h-7 w-7 items-center justify-center rounded-full text-[#352A2A] hover:bg-white cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="text-right min-w-[5rem]">
                    <p className="text-sm font-bold text-[#352A2A]">
                      {formatINR(item.price * item.quantity)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeFromCart(item.id)}
                    aria-label={`Remove ${item.name} from cart`}
                    className="rounded-full p-2 text-[#6E5B5B] hover:bg-[#F8DDE5]/60 hover:text-red-600 transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Summary Card */}
          <aside className="lg:col-span-4">
            <div className="sticky top-28 rounded-3xl border border-[#F0D6DF] bg-[#FFF9F2] p-6 shadow-sm">
              <h2 className="font-display text-2xl font-semibold text-[#352A2A]">Order Summary</h2>

              <dl className="mt-5 space-y-3 text-sm">
                <div className="flex justify-between text-[#6E5B5B]">
                  <dt>Subtotal ({itemCount} items)</dt>
                  <dd className="font-medium text-[#352A2A]">{formatINR(subtotal)}</dd>
                </div>

                {savings > 0 && (
                  <div className="flex justify-between text-[#B84D72]">
                    <dt>Atelier Savings</dt>
                    <dd className="font-medium">- {formatINR(savings)}</dd>
                  </div>
                )}

                <div className="flex justify-between text-[#6E5B5B]">
                  <dt>Chilled Delivery</dt>
                  <dd className="font-medium text-[#352A2A]">
                    {deliveryFee === 0 ? 'Complimentary' : formatINR(deliveryFee)}
                  </dd>
                </div>

                <div className="flex justify-between border-t border-[#F0D6DF] pt-4 text-base font-bold text-[#352A2A]">
                  <dt>Total Payable</dt>
                  <dd>{formatINR(grandTotal)}</dd>
                </div>
              </dl>

              <Link
                to="/checkout"
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[#D96C91] px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#D96C91]/20 hover:bg-[#B84D72] transition-all"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="h-4 w-4" />
              </Link>

              <Link
                to="/shop"
                className="mt-3 block text-center text-xs font-semibold text-[#6E5B5B] hover:text-[#D96C91] transition-colors"
              >
                Continue Shopping
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

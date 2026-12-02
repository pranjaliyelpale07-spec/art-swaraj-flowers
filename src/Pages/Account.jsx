import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  LogOut,
  MapPin,
  Package,
  ShoppingBag,
  Store,
  User,
} from 'lucide-react';
import { formatCustomerIdentity, useAuth } from '../Context/AuthContext';
import { fetchCustomerOrders, fetchCustomerShopVisits } from '../Firebase/services';
import { formatINR } from '../Data/products';
import { usePageTitle } from '../Components/PageMeta';

export default function Account() {
  usePageTitle('My Account & Orders', 'View your ART SWARAJ FLOWERS profile, orders, and shop visits.');
  const { user, profile, logout, isFirebaseConfigured } = useAuth();
  const [orders, setOrders] = useState([]);
  const [visits, setVisits] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!user || !isFirebaseConfigured) {
        setLoading(false);
        return;
      }
      try {
        const [userOrders, userVisits] = await Promise.all([
          fetchCustomerOrders(user.uid),
          fetchCustomerShopVisits(user.uid),
        ]);
        if (active) {
          setOrders(userOrders);
          setVisits(userVisits);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [user, isFirebaseConfigured]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 animate-page-enter">
      <div className="flex flex-col gap-4 border-b border-[#F0D6DF] pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#F8DDE5] text-[#D96C91]">
            <User className="h-7 w-7" />
          </div>
          <div>
            <h1 className="font-display text-3xl font-semibold text-[#352A2A]">
              {profile?.name || user?.displayName || 'Valued Guest'}
            </h1>
            <p className="text-sm text-[#6E5B5B]">
              {formatCustomerIdentity(user?.email, profile)}
              {profile?.phone ? ` • ${profile.phone}` : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/shop"
            className="rounded-full bg-[#D96C91] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#B84D72] transition-colors"
          >
            Browse Flowers
          </Link>
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#F0D6DF] bg-[#FFF9F2] px-4 py-2.5 text-xs font-semibold text-[#352A2A] hover:border-[#D96C91] cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5 text-[#D96C91]" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Orders */}
      <section className="mt-10">
        <div className="flex items-center gap-2">
          <Package className="h-5 w-5 text-[#D96C91]" />
          <h2 className="font-display text-2xl font-semibold text-[#352A2A]">Your Flower Orders</h2>
        </div>

        {loading ? (
          <div className="mt-4 h-32 rounded-3xl skeleton-shimmer" />
        ) : orders.length === 0 ? (
          <div className="mt-4 rounded-3xl border border-[#F0D6DF] bg-[#FFF9F2] p-8 text-center">
            <ShoppingBag className="mx-auto h-8 w-8 text-[#D96C91]" />
            <p className="mt-3 text-sm font-medium text-[#352A2A]">No orders placed yet</p>
            <p className="mt-1 text-xs text-[#6E5B5B]">
              Your confirmed floral orders and delivery distances will appear here.
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {orders.map((order) => (
              <div
                key={order.id}
                className="rounded-3xl border border-[#F0D6DF] bg-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F0D6DF]/70 pb-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#D96C91]">
                      Order #{order.orderId || order.id}
                    </p>
                    <p className="mt-0.5 text-xs text-[#6E5B5B] flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {order.deliveryAddress} ({order.distanceKm} km)
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#F8DDE5] px-3 py-1 text-xs font-semibold text-[#352A2A]">
                      Order: {order.orderStatus}
                    </span>
                    <span className="rounded-full border border-[#F0D6DF] bg-[#FFF9F2] px-3 py-1 text-xs font-semibold text-[#352A2A]">
                      Payment: {order.paymentStatus}
                    </span>
                    <span className="text-sm font-bold text-[#352A2A]">
                      {formatINR(order.totalAmount)}
                    </span>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {(order.items || []).map((item, idx) => (
                    <span
                      key={idx}
                      className="rounded-full bg-[#FFF9F2] border border-[#F0D6DF] px-3 py-1 text-xs text-[#352A2A]"
                    >
                      {item.name} &times; {item.quantity}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Shop Visits */}
      <section className="mt-12">
        <div className="flex items-center gap-2">
          <Store className="h-5 w-5 text-[#D96C91]" />
          <h2 className="font-display text-2xl font-semibold text-[#352A2A]">
            Shop Visit Requests
          </h2>
        </div>

        {visits.length === 0 ? (
          <p className="mt-3 text-sm text-[#6E5B5B]">
            No shop visit requests submitted. If your location is outside our 20 KM delivery radius,
            you can book a boutique visit from Checkout.
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {visits.map((visit) => (
              <div
                key={visit.id}
                className="rounded-3xl border border-[#F0D6DF] bg-[#FFF9F2] p-5"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D96C91]">
                    <Calendar className="h-3.5 w-3.5" />
                    Visit Date: {visit.visitDate || 'To be scheduled'}
                  </span>
                  <span className="rounded-full bg-white border border-[#F0D6DF] px-3 py-1 text-xs font-semibold text-[#352A2A]">
                    {visit.visitStatus}
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {(visit.selectedProducts || []).map((item, i) => (
                    <span
                      key={i}
                      className="rounded-full bg-white px-2.5 py-1 text-xs text-[#352A2A]"
                    >
                      {item.name} &times; {item.quantity}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

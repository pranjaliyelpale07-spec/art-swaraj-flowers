import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { BarChart3, TrendingUp } from 'lucide-react';
import { formatINR } from '../../Data/products';

function toDateObj(createdAt) {
  if (!createdAt) return null;
  if (typeof createdAt.toDate === 'function') return createdAt.toDate();
  if (typeof createdAt.seconds === 'number') return new Date(createdAt.seconds * 1000);
  const d = new Date(createdAt);
  return Number.isNaN(d.getTime()) ? null : d;
}

export default function SalesCharts({ orders, products }) {
  const [timeframe, setTimeframe] = useState('weekly'); // 'daily' | 'weekly' | 'monthly'

  const series = useMemo(() => {
    const now = new Date();
    const buckets = [];

    if (timeframe === 'daily') {
      for (let i = 6; i >= 0; i -= 1) {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        const key = d.toISOString().slice(0, 10);
        buckets.push({
          key,
          label: d.toLocaleDateString('en-IN', { weekday: 'short' }),
          revenue: 0,
          orders: 0,
        });
      }
      orders.forEach((order) => {
        if (order.orderStatus === 'Cancelled' || order.orderStatus === 'Rejected') return;
        const d = toDateObj(order.createdAt);
        if (!d) return;
        const key = d.toISOString().slice(0, 10);
        const match = buckets.find((b) => b.key === key);
        if (match) {
          match.revenue += Number(order.totalAmount || 0);
          match.orders += 1;
        }
      });
    } else if (timeframe === 'weekly') {
      for (let i = 3; i >= 0; i -= 1) {
        buckets.push({
          index: i,
          label: i === 0 ? 'This Week' : `${i}w ago`,
          revenue: 0,
          orders: 0,
        });
      }
      orders.forEach((order) => {
        if (order.orderStatus === 'Cancelled' || order.orderStatus === 'Rejected') return;
        const d = toDateObj(order.createdAt);
        if (!d) return;
        const diffDays = Math.floor((now - d) / (1000 * 60 * 60 * 24));
        const weekIdx = Math.floor(diffDays / 7);
        const match = buckets.find((b) => b.index === weekIdx);
        if (match) {
          match.revenue += Number(order.totalAmount || 0);
          match.orders += 1;
        }
      });
    } else {
      for (let i = 5; i >= 0; i -= 1) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        buckets.push({
          key,
          label: d.toLocaleDateString('en-IN', { month: 'short' }),
          revenue: 0,
          orders: 0,
        });
      }
      orders.forEach((order) => {
        if (order.orderStatus === 'Cancelled' || order.orderStatus === 'Rejected') return;
        const d = toDateObj(order.createdAt);
        if (!d) return;
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        const match = buckets.find((b) => b.key === key);
        if (match) {
          match.revenue += Number(order.totalAmount || 0);
          match.orders += 1;
        }
      });
    }

    return buckets;
  }, [orders, timeframe]);

  const maxRev = Math.max(1, ...series.map((s) => s.revenue));
  const maxOrd = Math.max(1, ...series.map((s) => s.orders));

  const productSales = useMemo(() => {
    const map = new Map();
    orders.forEach((order) => {
      if (order.orderStatus === 'Cancelled' || order.orderStatus === 'Rejected') return;
      (order.items || []).forEach((item) => {
        const key = item.productId || item.name;
        const prev = map.get(key) || { name: item.name, qty: 0, revenue: 0 };
        prev.qty += Number(item.quantity || 0);
        prev.revenue += Number(item.lineTotal || item.unitPrice * item.quantity || 0);
        map.set(key, prev);
      });
    });
    if (map.size === 0 && products.length > 0) {
      return products
        .filter((p) => Number(p.soldCount || 0) > 0)
        .map((p) => ({
          name: p.name,
          qty: Number(p.soldCount || 0),
          revenue: Number(p.soldCount || 0) * Number(p.discountPrice || p.price || 0),
        }))
        .sort((a, b) => b.qty - a.qty)
        .slice(0, 6);
    }
    return Array.from(map.values())
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 6);
  }, [orders, products]);

  const periodTotalRevenue = series.reduce((sum, s) => sum + s.revenue, 0);
  const periodTotalOrders = series.reduce((sum, s) => sum + s.orders, 0);

  return (
    <div className="space-y-6">
      {/* Timeframe Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#352A2A]">
            Sales &amp; Order Analytics
          </h2>
          <p className="text-xs text-[#6E5B5B]">
            Computed directly from live Firestore orders (no synthetic estimates).
          </p>
        </div>

        <div className="inline-flex rounded-full border border-[#F0D6DF] bg-white/90 p-1">
          {['daily', 'weekly', 'monthly'].map((tf) => (
            <button
              key={tf}
              type="button"
              onClick={() => setTimeframe(tf)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold capitalize transition-colors cursor-pointer ${
                timeframe === tf
                  ? 'bg-[#D96C91] text-white'
                  : 'text-[#6E5B5B] hover:text-[#352A2A]'
              }`}
            >
              {tf}
            </button>
          ))}
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Revenue Bar Graph */}
        <div className="rounded-3xl border border-[#F0D6DF] bg-white/85 p-6 backdrop-blur-md shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4.5 w-4.5 text-[#D96C91]" />
              <h3 className="font-display text-xl font-semibold text-[#352A2A]">
                Revenue ({timeframe})
              </h3>
            </div>
            <span className="text-sm font-bold text-[#352A2A]">
              {formatINR(periodTotalRevenue)}
            </span>
          </div>

          <div className="mt-6 flex h-44 items-end gap-3">
            {series.map((bar, idx) => {
              const heightPct = bar.revenue > 0 ? Math.max(10, Math.round((bar.revenue / maxRev) * 100)) : 4;
              return (
                <div key={`${bar.label}-${idx}`} className="flex flex-1 flex-col items-center gap-2">
                  <span className="text-[10px] font-medium text-[#6E5B5B]">
                    {bar.revenue > 0 ? formatINR(bar.revenue) : '₹0'}
                  </span>
                  <div className="flex h-32 w-full items-end justify-center rounded-xl bg-[#FFF9F2] p-1">
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${heightPct}%` }}
                      transition={{ duration: 0.5, delay: idx * 0.05 }}
                      className="w-full max-w-[34px] rounded-lg bg-gradient-to-t from-[#D96C91] to-[#F8DDE5]"
                    />
                  </div>
                  <span className="text-[11px] font-medium text-[#352A2A]">{bar.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Order Statistics Graph */}
        <div className="rounded-3xl border border-[#F0D6DF] bg-white/85 p-6 backdrop-blur-md shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4.5 w-4.5 text-[#D96C91]" />
              <h3 className="font-display text-xl font-semibold text-[#352A2A]">
                Order Statistics ({timeframe})
              </h3>
            </div>
            <span className="text-sm font-bold text-[#352A2A]">{periodTotalOrders} Orders</span>
          </div>

          <div className="mt-6 flex h-44 items-end gap-3">
            {series.map((bar, idx) => {
              const heightPct = bar.orders > 0 ? Math.max(12, Math.round((bar.orders / maxOrd) * 100)) : 4;
              return (
                <div key={`${bar.label}-ord-${idx}`} className="flex flex-1 flex-col items-center gap-2">
                  <span className="text-[10px] font-medium text-[#6E5B5B]">{bar.orders}</span>
                  <div className="flex h-32 w-full items-end justify-center rounded-xl bg-[#FFF9F2] p-1">
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${heightPct}%` }}
                      transition={{ duration: 0.5, delay: idx * 0.05 }}
                      className="w-full max-w-[34px] rounded-lg bg-gradient-to-t from-[#352A2A] to-[#D96C91]"
                    />
                  </div>
                  <span className="text-[11px] font-medium text-[#352A2A]">{bar.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Best Selling & Product-wise Sales */}
      <div className="rounded-3xl border border-[#F0D6DF] bg-white/85 p-6 backdrop-blur-md shadow-sm">
        <h3 className="font-display text-xl font-semibold text-[#352A2A]">
          Best Selling Flowers &amp; Product-Wise Sales
        </h3>
        {productSales.length === 0 ? (
          <p className="mt-3 text-sm text-[#6E5B5B]">
            No completed product sales recorded yet. Sales will appear automatically as customer
            orders are placed.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[#F0D6DF] text-[11px] uppercase tracking-wider text-[#6E5B5B]">
                  <th className="py-2.5 pr-4">Flower Arrangement</th>
                  <th className="py-2.5 pr-4">Units Sold</th>
                  <th className="py-2.5">Sales Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0D6DF]/60">
                {productSales.map((row) => (
                  <tr key={row.name}>
                    <td className="py-3 pr-4 font-medium text-[#352A2A]">{row.name}</td>
                    <td className="py-3 pr-4 text-[#6E5B5B]">{row.qty}</td>
                    <td className="py-3 font-semibold text-[#D96C91]">{formatINR(row.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

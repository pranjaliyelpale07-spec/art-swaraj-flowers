import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  Lock,
  MapPin,
  Navigation,
  ShieldCheck,
  ShoppingBag,
  Store,
} from 'lucide-react';
import { useCart } from '../Context/CartContext';
import { isSyntheticCustomerEmail, useAuth } from '../Context/AuthContext';
import { useStore } from '../Context/StoreContext';
import { useToast } from '../Context/ToastContext';
import { formatINR } from '../Data/products';
import { calculateHaversineKm, geocodeAddressQuery, isValidCoordinate } from '../Utils/distance';
import {
  DEFAULT_SHOP_SETTINGS,
  createContactInquiry,
  createOrderSecurely,
} from '../Firebase/services';
import { usePageTitle } from '../Components/PageMeta';

const DELIVERY_CITIES = ['Sangli', 'Goa'];

const DELIVERY_SLOTS = [
  'Morning Express (8:00 AM – 12:00 PM)',
  'Afternoon Atelier (12:00 PM – 4:00 PM)',
  'Evening Twilight (4:00 PM – 8:00 PM)',
  'Midnight Celebration (11:00 PM – 12:00 AM)',
];

export default function Checkout() {
  usePageTitle('Checkout & Delivery', 'Select Sangli or Goa delivery and confirm your floral order.');
  const { cartItems, itemCount, subtotal, savings, deliveryFee, grandTotal, clearCart } = useCart();
  const { user, profile, isFirebaseConfigured } = useAuth();
  const { shopSettings } = useStore();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const rawUserEmail = profile?.email || user?.email || '';
  const [form, setForm] = useState({
    fullName: profile?.name || user?.displayName || '',
    phone: profile?.phone || '',
    email: isSyntheticCustomerEmail(rawUserEmail) ? '' : rawUserEmail,
    address: '',
    city: 'Sangli',
    pincode: '',
    deliverySlot: DELIVERY_SLOTS[0],
    customerLat: '',
    customerLng: '',
  });
  const [detectedPlaceLabel, setDetectedPlaceLabel] = useState('');
  const [showManualCoords, setShowManualCoords] = useState(false);
  const [errors, setErrors] = useState({});
  const [locating, setLocating] = useState(false);
  const [geocoding, setGeocoding] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Outside 20km Modal + Shop Visit Inquiry state (Goa Option B)
  const [outsideModalOpen, setOutsideModalOpen] = useState(false);
  const [showVisitForm, setShowVisitForm] = useState(false);
  const [visitDate, setVisitDate] = useState('');
  const [visitNote, setVisitNote] = useState('');
  const [visitSubmitting, setVisitSubmitting] = useState(false);
  const [visitSaved, setVisitSaved] = useState(null);

  const [createdOrder, setCreatedOrder] = useState(null);

  const isGoaSelected = form.city === 'Goa';

  const goaShopAddress =
    shopSettings?.shopAddress || DEFAULT_SHOP_SETTINGS.shopAddress;
  const goaShopLat = isValidCoordinate(Number(shopSettings?.shopLatitude), Number(shopSettings?.shopLongitude))
    ? Number(shopSettings.shopLatitude)
    : DEFAULT_SHOP_SETTINGS.shopLatitude;
  const goaShopLng = isValidCoordinate(Number(shopSettings?.shopLatitude), Number(shopSettings?.shopLongitude))
    ? Number(shopSettings.shopLongitude)
    : DEFAULT_SHOP_SETTINGS.shopLongitude;
  const goaShopConfigured = isValidCoordinate(goaShopLat, goaShopLng);
  const goaMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${goaShopLat},${goaShopLng}`;

  const maxRadiusKm = Number(shopSettings?.deliveryRadiusKm || DEFAULT_SHOP_SETTINGS.deliveryRadiusKm);

  const distanceEvaluation = useMemo(() => {
    if (!isGoaSelected) return null;
    const lat = Number(form.customerLat);
    const lng = Number(form.customerLng);
    if (!goaShopConfigured || form.customerLat === '' || form.customerLng === '') {
      return null;
    }
    if (!isValidCoordinate(lat, lng)) return null;
    const distanceKm = calculateHaversineKm(goaShopLat, goaShopLng, lat, lng);
    return {
      distanceKm,
      withinRadius: distanceKm <= maxRadiusKm,
    };
  }, [isGoaSelected, form.customerLat, form.customerLng, goaShopConfigured, goaShopLat, goaShopLng, maxRadiusKm]);

  const handleChange = (field, value) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
      ...(field === 'city' && value === 'Sangli' ? { customerLat: '', customerLng: '' } : {}),
    }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
    if (field === 'city') {
      setDetectedPlaceLabel('');
      setErrors((prev) => ({ ...prev, coords: '' }));
    }
    if (field === 'pincode' || field === 'address') {
      setDetectedPlaceLabel('');
    }
  };

  const handleUseBrowserGps = () => {
    if (!navigator.geolocation) {
      showToast('GPS location is not supported on this browser.', 'error');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((prev) => ({
          ...prev,
          customerLat: pos.coords.latitude.toFixed(6),
          customerLng: pos.coords.longitude.toFixed(6),
        }));
        setDetectedPlaceLabel('Current device GPS location detected');
        setErrors((prev) => ({ ...prev, coords: '' }));
        setLocating(false);
        showToast('Your Goa location was detected automatically.');
      },
      (err) => {
        setLocating(false);
        showToast(
          err.message || 'Location permission denied. Try "Check By Goa Address" instead.',
          'error'
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleLookupAddressCoordinates = async (silent = false) => {
    const queryStr = [form.address, 'Goa', form.pincode, 'India'].filter(Boolean).join(', ');
    if (queryStr.trim().length < 5) {
      if (!silent) showToast('Please enter your Goa address or pincode first.', 'error');
      return null;
    }
    setGeocoding(true);
    try {
      const found = await geocodeAddressQuery(queryStr);
      if (found) {
        setForm((prev) => ({
          ...prev,
          customerLat: found.lat.toFixed(6),
          customerLng: found.lng.toFixed(6),
        }));
        setDetectedPlaceLabel(found.label || `Goa ${form.pincode}`);
        setErrors((prev) => ({ ...prev, coords: '' }));
        if (!silent) showToast('Delivery area checked for your Goa address.');
        return found;
      }
      if (form.pincode) {
        const fallback = await geocodeAddressQuery(`Goa, ${form.pincode}, India`);
        if (fallback) {
          setForm((prev) => ({
            ...prev,
            customerLat: fallback.lat.toFixed(6),
            customerLng: fallback.lng.toFixed(6),
          }));
          setDetectedPlaceLabel(fallback.label || `Goa ${form.pincode}`);
          setErrors((prev) => ({ ...prev, coords: '' }));
          if (!silent) showToast('Delivery area checked using your Goa pincode.');
          return fallback;
        }
      }
      if (!silent) {
        showToast('Could not detect area from address. Please tap "Use My Current Location".', 'info');
      }
      return null;
    } catch {
      if (!silent) showToast('Unable to look up address right now. Please use GPS location.', 'info');
      return null;
    } finally {
      setGeocoding(false);
    }
  };

  const validateFields = (latOverride = null, lngOverride = null) => {
    const nextErrors = {};
    if (!form.fullName.trim() || form.fullName.trim().length < 2) {
      nextErrors.fullName = 'Please enter customer full name.';
    }
    const digitsPhone = form.phone.replace(/\D/g, '');
    if (!/^[6-9]\d{9}$/.test(digitsPhone)) {
      nextErrors.phone = 'Enter a valid 10-digit Indian mobile number.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = 'Enter a valid email address.';
    }
    if (!form.address.trim() || form.address.trim().length < 6) {
      nextErrors.address = 'Please provide complete street / house delivery address.';
    }
    if (!form.city) {
      nextErrors.city = 'Select delivery city.';
    }
    if (!/^\d{6}$/.test(form.pincode.trim())) {
      nextErrors.pincode = 'Enter a valid 6-digit Indian pincode.';
    }

    if (isGoaSelected) {
      const latVal = latOverride ?? (form.customerLat === '' ? NaN : Number(form.customerLat));
      const lngVal = lngOverride ?? (form.customerLng === '' ? NaN : Number(form.customerLng));
      if (!isValidCoordinate(latVal, lngVal)) {
        nextErrors.coords =
          'Please tap "Use My Current Location" or "Check By Goa Address" to check delivery.';
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();

    let activeLat = form.customerLat === '' ? null : Number(form.customerLat);
    let activeLng = form.customerLng === '' ? null : Number(form.customerLng);

    if (isGoaSelected && !isValidCoordinate(activeLat, activeLng)) {
      const resolved = await handleLookupAddressCoordinates(true);
      if (resolved) {
        activeLat = resolved.lat;
        activeLng = resolved.lng;
      }
    }

    if (!validateFields(activeLat, activeLng)) {
      showToast('Please complete all required delivery details.', 'error');
      return;
    }

    if (!isFirebaseConfigured) {
      showToast('Firebase backend is not configured yet.', 'error');
      return;
    }

    let computedDistanceKm = 0;

    if (isGoaSelected) {
      if (!goaShopConfigured) {
        showToast(
          'Goa shop location coordinates are not set yet. Admin must save Goa coordinates in Shop Location Settings.',
          'error'
        );
        return;
      }

      computedDistanceKm = calculateHaversineKm(
        goaShopLat,
        goaShopLng,
        activeLat,
        activeLng
      );

      if (computedDistanceKm > maxRadiusKm) {
        setOutsideModalOpen(true);
        return;
      }
    }

    setSubmitting(true);
    try {
      const response = await createOrderSecurely({
        customerName: form.fullName.trim(),
        customerPhone: form.phone.replace(/\D/g, ''),
        customerEmail: form.email.trim(),
        city: form.city,
        deliveryAddress: `${form.address.trim()}, ${form.city} - ${form.pincode.trim()}`,
        customerLat: isGoaSelected ? activeLat : undefined,
        customerLng: isGoaSelected ? activeLng : undefined,
        distanceKm: computedDistanceKm,
        deliverySlot: form.deliverySlot,
        items: cartItems.map((item) => ({
          productId: item.id,
          name: item.name,
          category: item.category,
          imageUrl: item.image,
          unitPrice: item.price,
          quantity: item.quantity,
          giftNote: item.giftNote || '',
        })),
      });

      if (response.eligible === false) {
        setOutsideModalOpen(true);
        return;
      }

      setCreatedOrder(response);
      clearCart();
      showToast(`Order #${response.orderId.slice(0, 8)} placed successfully!`);
    } catch (err) {
      showToast(err.message || 'Unable to place order right now.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveShopVisit = async (e) => {
    e.preventDefault();
    if (!isFirebaseConfigured) {
      showToast('Configure Firebase in .env to submit Shop Visit inquiries.', 'error');
      return;
    }
    const visitorName = form.fullName.trim() || profile?.name || '';
    const fallbackUserEmail = isSyntheticCustomerEmail(user?.email) ? '' : user?.email || '';
    const visitorEmail = form.email.trim() || fallbackUserEmail;
    const visitorPhone = form.phone.replace(/\D/g, '') || profile?.phone || '';

    if (!visitorName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(visitorEmail)) {
      showToast('Please enter your Name and valid Email address.', 'error');
      return;
    }
    if (!visitDate) {
      showToast('Please select a preferred visit date.', 'error');
      return;
    }

    const itemsSummary = cartItems
      .map((item) => `${item.name} (x${item.quantity})`)
      .join(', ');
    const distanceNote = distanceEvaluation?.distanceKm
      ? `${distanceEvaluation.distanceKm} KM away from Goa shop`
      : 'Outside Goa 20 KM delivery radius';
    const customerAddr = `${form.address.trim()}, ${form.city} ${form.pincode.trim()}`.trim();

    setVisitSubmitting(true);
    try {
      await createContactInquiry({
        name: visitorName,
        email: visitorEmail,
        phone: visitorPhone,
        topic: 'Shop Visit Request (Goa > 20 KM)',
        branch: 'goa',
        message: `Preferred Visit Date: ${visitDate}\nDistance: ${distanceNote}\nCustomer Address: ${customerAddr || 'Not entered'}\nInterested Flowers: ${itemsSummary}${
          visitNote.trim() ? `\nNote: ${visitNote.trim()}` : ''
        }`,
      });
      setVisitSaved({ visitDate, name: visitorName });
      showToast('Shop Visit Inquiry sent! Our Goa team will contact you soon.');
    } catch (err) {
      showToast(err.message || 'Could not submit shop visit inquiry.', 'error');
    } finally {
      setVisitSubmitting(false);
    }
  };

  if (createdOrder) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 animate-page-enter">
        <div className="rounded-[2rem] border border-[#F0D6DF] bg-[#FFF9F2] p-8 text-center shadow-lg">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#F8DDE5] text-[#D96C91]">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h1 className="mt-5 font-display text-3xl sm:text-4xl font-semibold text-[#352A2A]">
            Order Placed Successfully
          </h1>
          <p className="mt-3 text-sm text-[#6E5B5B]">
            Order ID: <strong className="text-[#352A2A]">#{createdOrder.orderId}</strong> &bull;
            City: <strong>{form.city}</strong>
            {isGoaSelected && createdOrder.distanceKm ? ` (${createdOrder.distanceKm} km)` : ''}
          </p>
          <p className="mt-2 text-sm font-semibold text-[#352A2A]">
            Order Total: {formatINR(createdOrder.totalAmount)}
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link
              to="/account"
              className="rounded-full bg-[#D96C91] px-7 py-3 text-sm font-semibold text-white hover:bg-[#B84D72]"
            >
              View My Orders
            </Link>
            <Link
              to="/shop"
              className="rounded-full border border-[#F0D6DF] bg-white px-6 py-3 text-sm font-semibold text-[#352A2A]"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center animate-page-enter">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#F8DDE5] text-[#D96C91]">
          <ShoppingBag className="h-8 w-8" />
        </div>
        <h1 className="mt-5 font-display text-4xl font-semibold text-[#352A2A]">
          No Items Ready for Checkout
        </h1>
        <p className="mt-3 text-sm text-[#6E5B5B]">
          Your shopping bag is currently empty. Add fresh floral arrangements before proceeding to
          checkout.
        </p>
        <Link
          to="/shop"
          className="mt-7 inline-flex items-center gap-2 rounded-full bg-[#D96C91] px-7 py-3.5 text-sm font-semibold text-white hover:bg-[#B84D72] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Browse Bouquets
        </Link>
      </div>
    );
  }

  return (
    <div className="animate-page-enter">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="mb-8">
          <Link
            to="/cart"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D96C91] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Shopping Bag
          </Link>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#352A2A]">
            Delivery Details &amp; Checkout
          </h1>
          <p className="mt-1 text-sm text-[#6E5B5B]">
            Serving fresh blooms from our <strong>Sangli</strong> &amp; <strong>Goa</strong>{' '}
            boutiques.
          </p>
        </div>

        {isGoaSelected && isFirebaseConfigured && !goaShopConfigured && (
          <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs sm:text-sm text-amber-900">
            <AlertCircle className="h-5 w-5 shrink-0 text-amber-700 mt-0.5" />
            <div>
              <p className="font-semibold">Goa Shop Location Not Set Yet</p>
              <p className="mt-0.5">
                The store owner must save the Goa shop location in{' '}
                <strong>Admin Dashboard &rarr; Shop Location</strong> before Goa 20 KM checks can
                run.
              </p>
            </div>
          </div>
        )}

        <form onSubmit={handlePlaceOrder} noValidate className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left Form Column */}
          <div className="lg:col-span-7">
            <section className="rounded-3xl border border-[#F0D6DF] bg-white p-6 sm:p-8 shadow-sm">
              <h2 className="font-display text-2xl font-semibold text-[#352A2A]">
                Recipient &amp; Delivery Address
              </h2>

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="fullName" className="block text-xs font-semibold text-[#352A2A]">
                    Customer Name *
                  </label>
                  <input
                    id="fullName"
                    type="text"
                    value={form.fullName}
                    onChange={(e) => handleChange('fullName', e.target.value)}
                    placeholder="e.g., Aarav Sharma"
                    className={`mt-1.5 w-full rounded-2xl border bg-[#FFF9F2]/50 px-4 py-3 text-sm text-[#352A2A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F8DDE5] ${
                      errors.fullName ? 'border-red-400' : 'border-[#F0D6DF] focus:border-[#D96C91]'
                    }`}
                  />
                  {errors.fullName && <p className="mt-1 text-xs text-red-600">{errors.fullName}</p>}
                </div>

                <div>
                  <label htmlFor="phone" className="block text-xs font-semibold text-[#352A2A]">
                    Phone Number *
                  </label>
                  <input
                    id="phone"
                    type="tel"
                    value={form.phone}
                    onChange={(e) => handleChange('phone', e.target.value)}
                    placeholder="10-digit mobile number"
                    className={`mt-1.5 w-full rounded-2xl border bg-[#FFF9F2]/50 px-4 py-3 text-sm text-[#352A2A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F8DDE5] ${
                      errors.phone ? 'border-red-400' : 'border-[#F0D6DF] focus:border-[#D96C91]'
                    }`}
                  />
                  {errors.phone && <p className="mt-1 text-xs text-red-600">{errors.phone}</p>}
                </div>

                <div>
                  <label htmlFor="email" className="block text-xs font-semibold text-[#352A2A]">
                    Email Address *
                  </label>
                  <input
                    id="email"
                    type="email"
                    value={form.email}
                    onChange={(e) => handleChange('email', e.target.value)}
                    placeholder="you@example.com"
                    className={`mt-1.5 w-full rounded-2xl border bg-[#FFF9F2]/50 px-4 py-3 text-sm text-[#352A2A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F8DDE5] ${
                      errors.email ? 'border-red-400' : 'border-[#F0D6DF] focus:border-[#D96C91]'
                    }`}
                  />
                  {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
                </div>

                <div>
                  <label htmlFor="city" className="block text-xs font-semibold text-[#352A2A]">
                    City / State *
                  </label>
                  <select
                    id="city"
                    value={form.city}
                    onChange={(e) => handleChange('city', e.target.value)}
                    className="mt-1.5 w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/50 px-4 py-3 text-sm font-medium text-[#352A2A] focus:border-[#D96C91] focus:bg-white focus:outline-none cursor-pointer"
                  >
                    {DELIVERY_CITIES.map((cityName) => (
                      <option key={cityName} value={cityName}>
                        {cityName}
                      </option>
                    ))}
                  </select>
                  {errors.city && <p className="mt-1 text-xs text-red-600">{errors.city}</p>}
                </div>

                <div>
                  <label htmlFor="pincode" className="block text-xs font-semibold text-[#352A2A]">
                    Pincode *
                  </label>
                  <input
                    id="pincode"
                    type="text"
                    maxLength={6}
                    value={form.pincode}
                    onChange={(e) => handleChange('pincode', e.target.value)}
                    placeholder="6-digit pincode"
                    className={`mt-1.5 w-full rounded-2xl border bg-[#FFF9F2]/50 px-4 py-3 text-sm text-[#352A2A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F8DDE5] ${
                      errors.pincode ? 'border-red-400' : 'border-[#F0D6DF] focus:border-[#D96C91]'
                    }`}
                  />
                  {errors.pincode && <p className="mt-1 text-xs text-red-600">{errors.pincode}</p>}
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="address" className="block text-xs font-semibold text-[#352A2A]">
                    Full Delivery Address *
                  </label>
                  <textarea
                    id="address"
                    rows={2}
                    value={form.address}
                    onChange={(e) => handleChange('address', e.target.value)}
                    placeholder={
                      form.city === 'Sangli'
                        ? 'Enter any delivery address in Sangli (Flat / House No., Area, Landmark)'
                        : 'Flat / House No., Building, Area, Landmark in Goa'
                    }
                    className={`mt-1.5 w-full rounded-2xl border bg-[#FFF9F2]/50 px-4 py-3 text-sm text-[#352A2A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F8DDE5] ${
                      errors.address ? 'border-red-400' : 'border-[#F0D6DF] focus:border-[#D96C91]'
                    }`}
                  />
                  {errors.address && <p className="mt-1 text-xs text-red-600">{errors.address}</p>}
                </div>

                {/* Show Location Check ONLY when Goa is selected */}
                {isGoaSelected && (
                  <div className="sm:col-span-2 rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2] p-4 sm:p-5 space-y-3">
                    <div>
                      <p className="text-sm font-semibold text-[#352A2A]">
                        Goa {maxRadiusKm} KM Delivery Check
                      </p>
                      <p className="text-xs text-[#6E5B5B]">
                        Tap below to check if your Goa location is within {maxRadiusKm} KM of our
                        Goa shop.
                      </p>
                    </div>

                    <div className="flex flex-col gap-2.5 sm:flex-row">
                      <button
                        type="button"
                        onClick={handleUseBrowserGps}
                        disabled={locating}
                        className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-[#D96C91] px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-[#B84D72] disabled:opacity-60 cursor-pointer"
                      >
                        <Navigation className="h-3.5 w-3.5" />
                        <span>{locating ? 'Detecting Location...' : 'Use My Current Location'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleLookupAddressCoordinates(false)}
                        disabled={geocoding}
                        className="flex-1 inline-flex items-center justify-center gap-2 rounded-full border border-[#F0D6DF] bg-white px-4 py-2.5 text-xs font-semibold text-[#352A2A] hover:border-[#D96C91] disabled:opacity-60 cursor-pointer"
                      >
                        <MapPin className="h-3.5 w-3.5 text-[#D96C91]" />
                        <span>{geocoding ? 'Checking Address...' : 'Check By Goa Address'}</span>
                      </button>
                    </div>

                    {detectedPlaceLabel && (
                      <p className="text-[11px] text-[#6E5B5B] truncate">
                        Detected location:{' '}
                        <span className="font-medium text-[#352A2A]">{detectedPlaceLabel}</span>
                      </p>
                    )}

                    {errors.coords && <p className="text-xs text-red-600">{errors.coords}</p>}

                    {distanceEvaluation && (
                      <div
                        className={`flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-3 text-xs sm:text-sm font-semibold ${
                          distanceEvaluation.withinRadius
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-rose-50 text-rose-800 border border-rose-200'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          {distanceEvaluation.withinRadius ? (
                            <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600 shrink-0" />
                          ) : (
                            <AlertCircle className="h-4.5 w-4.5 text-rose-600 shrink-0" />
                          )}
                          {distanceEvaluation.withinRadius
                            ? `Delivery Available! (${distanceEvaluation.distanceKm} KM from our Goa shop)`
                            : `Outside Delivery Area (${distanceEvaluation.distanceKm} KM away)`}
                        </span>
                        {!distanceEvaluation.withinRadius && (
                          <button
                            type="button"
                            onClick={() => setOutsideModalOpen(true)}
                            className="rounded-full bg-[#D96C91] px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer"
                          >
                            Visit Our Shop
                          </button>
                        )}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => setShowManualCoords((prev) => !prev)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#6E5B5B] hover:text-[#D96C91] cursor-pointer"
                    >
                      <ChevronDown
                        className={`h-3.5 w-3.5 transition-transform ${
                          showManualCoords ? 'rotate-180' : ''
                        }`}
                      />
                      <span>Optional: Enter GPS coordinates manually</span>
                    </button>

                    {showManualCoords && (
                      <div className="grid grid-cols-2 gap-3 pt-1">
                        <div>
                          <label className="block text-[11px] font-medium text-[#6E5B5B]">
                            Latitude
                          </label>
                          <input
                            type="number"
                            step="any"
                            value={form.customerLat}
                            onChange={(e) => handleChange('customerLat', e.target.value)}
                            placeholder="e.g., 15.2993"
                            className="mt-1 w-full rounded-xl border border-[#F0D6DF] bg-white px-3 py-2 text-xs text-[#352A2A] focus:border-[#D96C91] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-[#6E5B5B]">
                            Longitude
                          </label>
                          <input
                            type="number"
                            step="any"
                            value={form.customerLng}
                            onChange={(e) => handleChange('customerLng', e.target.value)}
                            placeholder="e.g., 74.1240"
                            className="mt-1 w-full rounded-xl border border-[#F0D6DF] bg-white px-3 py-2 text-xs text-[#352A2A] focus:border-[#D96C91] focus:outline-none"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="sm:col-span-2">
                  <label htmlFor="deliverySlot" className="block text-xs font-semibold text-[#352A2A]">
                    Preferred Chilled Delivery Window
                  </label>
                  <select
                    id="deliverySlot"
                    value={form.deliverySlot}
                    onChange={(e) => handleChange('deliverySlot', e.target.value)}
                    className="mt-1.5 w-full rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2]/50 px-4 py-3 text-sm text-[#352A2A] focus:border-[#D96C91] focus:bg-white focus:outline-none"
                  >
                    {DELIVERY_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </section>
          </div>

          {/* Right Order Summary */}
          <aside className="lg:col-span-5">
            <div className="sticky top-28 rounded-3xl border border-[#F0D6DF] bg-[#FFF9F2] p-6 sm:p-7 shadow-sm">
              <h2 className="font-display text-2xl font-semibold text-[#352A2A]">Order Summary</h2>

              <ul className="mt-5 max-h-72 space-y-3.5 overflow-y-auto pr-1">
                {cartItems.map((item) => (
                  <li key={item.id} className="flex items-center gap-3.5">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-16 w-14 shrink-0 rounded-xl object-cover border border-[#F0D6DF]"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-[#352A2A] truncate">{item.name}</p>
                      <p className="text-xs text-[#6E5B5B]">Qty: {item.quantity}</p>
                    </div>
                    <p className="text-sm font-semibold text-[#352A2A]">
                      {formatINR(item.price * item.quantity)}
                    </p>
                  </li>
                ))}
              </ul>

              <dl className="mt-6 space-y-2.5 border-t border-[#F0D6DF] pt-5 text-sm">
                <div className="flex justify-between text-[#6E5B5B]">
                  <dt>Items Subtotal ({itemCount})</dt>
                  <dd className="font-medium text-[#352A2A]">{formatINR(subtotal)}</dd>
                </div>

                {savings > 0 && (
                  <div className="flex justify-between text-[#B84D72]">
                    <dt>Bouquet Savings</dt>
                    <dd className="font-medium">- {formatINR(savings)}</dd>
                  </div>
                )}

                <div className="flex justify-between text-[#6E5B5B]">
                  <dt>Chilled Delivery ({form.city})</dt>
                  <dd className="font-medium text-[#352A2A]">
                    {deliveryFee === 0 ? 'Complimentary' : formatINR(deliveryFee)}
                  </dd>
                </div>

                <div className="flex justify-between border-t border-[#F0D6DF] pt-4 text-lg font-bold text-[#352A2A]">
                  <dt>Order Total</dt>
                  <dd>{formatINR(grandTotal)}</dd>
                </div>
              </dl>

              <button
                type="submit"
                disabled={submitting || geocoding}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[#D96C91] px-6 py-4 text-sm font-semibold text-white shadow-lg shadow-[#D96C91]/25 hover:bg-[#B84D72] disabled:opacity-60 transition-all cursor-pointer"
              >
                <Lock className="h-4 w-4" />
                <span>
                  {submitting
                    ? 'Placing Order...'
                    : `Confirm & Place Order • ${formatINR(grandTotal)}`}
                </span>
              </button>

              <div className="mt-4 flex items-center justify-center gap-2 text-xs text-[#6E5B5B]">
                <ShieldCheck className="h-4 w-4 text-[#D96C91]" />
                <span>
                  {form.city === 'Sangli'
                    ? 'Direct Sangli Home Delivery'
                    : `Verified ${maxRadiusKm} KM Goa Delivery`}
                </span>
              </div>
            </div>
          </aside>
        </form>
      </div>

      {/* Outside 20 KM Delivery Modal — Option B: Goa Shop Address + Google Maps + Inquiry Request */}
      <AnimatePresence>
        {outsideModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#352A2A]/55 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-[2rem] border border-[#F0D6DF] bg-white p-6 sm:p-8 shadow-2xl"
            >
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#F8DDE5] text-[#D96C91]">
                <Store className="h-7 w-7" />
              </div>

              <h2 className="mt-4 text-center font-display text-2xl sm:text-3xl font-semibold text-[#352A2A]">
                Visit Our Goa Shop
              </h2>

              <div className="mt-3 space-y-2 text-center text-sm leading-relaxed text-[#6E5B5B]">
                <p className="font-medium text-[#352A2A]">
                  {distanceEvaluation?.distanceKm
                    ? `Your location is ${distanceEvaluation.distanceKm} KM away — outside our ${maxRadiusKm} KM Goa home delivery radius.`
                    : `Home delivery in Goa is available only within ${maxRadiusKm} KM of our boutique.`}
                </p>
                <p>
                  Visit our Goa shop directly to pick up fresh blooms or schedule a shop visit below!
                </p>
              </div>

              {/* Goa Shop Location Card + Google Maps Link */}
              <div className="mt-5 rounded-2xl border border-[#F0D6DF] bg-[#FFF9F2] p-4 space-y-3">
                <div className="flex items-start gap-3">
                  <MapPin className="h-5 w-5 shrink-0 text-[#D96C91] mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#D96C91]">
                      ART SWARAJ FLOWERS — GOA BOUTIQUE
                    </p>
                    <p className="mt-1 text-sm font-medium text-[#352A2A]">{goaShopAddress}</p>
                  </div>
                </div>
                <a
                  href={goaMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#D96C91] bg-white px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#D96C91] hover:bg-[#F8DDE5]/40 transition-colors"
                >
                  <ExternalLink className="h-4 w-4" />
                  <span>Open Shop Location in Google Maps</span>
                </a>
              </div>

              {visitSaved ? (
                <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-center text-xs sm:text-sm text-emerald-800">
                  <p className="font-semibold">Shop Visit Inquiry Sent!</p>
                  <p className="mt-1">
                    Preferred Visit Date: <strong>{visitSaved.visitDate}</strong>
                  </p>
                  <p className="mt-1 text-xs">
                    Our Goa boutique team has received your request and will welcome you!
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setOutsideModalOpen(false);
                      setShowVisitForm(false);
                      setVisitSaved(null);
                    }}
                    className="mt-3 rounded-full bg-[#D96C91] px-5 py-2 text-xs font-semibold text-white cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              ) : showVisitForm ? (
                <form onSubmit={handleSaveShopVisit} className="mt-5 space-y-3.5">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-[#352A2A]">Your Name *</label>
                      <input
                        type="text"
                        required
                        value={form.fullName}
                        onChange={(e) => handleChange('fullName', e.target.value)}
                        placeholder="Full name"
                        className="mt-1 w-full rounded-xl border border-[#F0D6DF] bg-[#FFF9F2] px-3 py-2 text-xs sm:text-sm text-[#352A2A] focus:border-[#D96C91] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#352A2A]">Phone</label>
                      <input
                        type="tel"
                        value={form.phone}
                        onChange={(e) => handleChange('phone', e.target.value)}
                        placeholder="Mobile number"
                        className="mt-1 w-full rounded-xl border border-[#F0D6DF] bg-[#FFF9F2] px-3 py-2 text-xs sm:text-sm text-[#352A2A] focus:border-[#D96C91] focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#352A2A]">Email *</label>
                    <input
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => handleChange('email', e.target.value)}
                      placeholder="you@example.com"
                      className="mt-1 w-full rounded-xl border border-[#F0D6DF] bg-[#FFF9F2] px-3 py-2 text-xs sm:text-sm text-[#352A2A] focus:border-[#D96C91] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="flex items-center gap-1.5 text-xs font-semibold text-[#352A2A]">
                      <Calendar className="h-3.5 w-3.5 text-[#D96C91]" />
                      Preferred Shop Visit Date *
                    </label>
                    <input
                      type="date"
                      required
                      min={new Date().toISOString().split('T')[0]}
                      value={visitDate}
                      onChange={(e) => setVisitDate(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#F0D6DF] bg-[#FFF9F2] px-3 py-2 text-xs sm:text-sm text-[#352A2A] focus:border-[#D96C91] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#352A2A]">
                      Message / Timing (Optional)
                    </label>
                    <input
                      type="text"
                      value={visitNote}
                      onChange={(e) => setVisitNote(e.target.value)}
                      placeholder="e.g., Will visit around 5 PM for bouquet pickup"
                      className="mt-1 w-full rounded-xl border border-[#F0D6DF] bg-[#FFF9F2] px-3 py-2 text-xs sm:text-sm text-[#352A2A] focus:border-[#D96C91] focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-wrap gap-3 pt-1">
                    <button
                      type="submit"
                      disabled={visitSubmitting}
                      className="flex-1 rounded-full bg-[#D96C91] px-5 py-3 text-sm font-semibold text-white hover:bg-[#B84D72] disabled:opacity-60 cursor-pointer"
                    >
                      {visitSubmitting ? 'Sending Inquiry...' : 'Send Visit Request'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowVisitForm(false)}
                      className="rounded-full border border-[#F0D6DF] px-5 py-3 text-sm font-semibold text-[#6E5B5B] cursor-pointer"
                    >
                      Back
                    </button>
                  </div>
                </form>
              ) : (
                <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => setShowVisitForm(true)}
                    className="flex-1 rounded-full bg-[#D96C91] px-5 py-3.5 text-sm font-semibold text-white shadow-md hover:bg-[#B84D72] transition-colors cursor-pointer"
                  >
                    Request Shop Visit
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOutsideModalOpen(false);
                      navigate('/shop');
                    }}
                    className="flex-1 rounded-full border border-[#F0D6DF] bg-[#FFF9F2] px-5 py-3.5 text-sm font-semibold text-[#352A2A] hover:border-[#D96C91] transition-colors cursor-pointer"
                  >
                    Continue Shopping
                  </button>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

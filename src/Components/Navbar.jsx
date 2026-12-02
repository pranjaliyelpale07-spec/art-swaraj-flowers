import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  ChevronRight,
  Flower2,
  LogOut,
  Menu,
  Package,
  Search,
  ShoppingBag,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { useCart } from '../Context/CartContext';
import { useAuth } from '../Context/AuthContext';
import { useStore } from '../Context/StoreContext';
import { useToast } from '../Context/ToastContext';

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Shop', to: '/shop' },
  { label: 'About Us', to: '/about' },
  { label: 'Contact Us', to: '/contact' },
];

export default function Navbar() {
  const { itemCount } = useCart();
  const { user, profile, isAdmin, logout } = useAuth();
  const { categories, siteContent } = useStore();
  const { showToast } = useToast();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const navigate = useNavigate();

  const displayName =
    profile?.name || user?.displayName || user?.email?.split('@')[0] || 'Account';

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = searchTerm.trim();
    setSearchOpen(false);
    setMobileMenuOpen(false);
    if (trimmed) {
      navigate(`/shop?search=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/shop');
    }
  };

  const handleLogout = async () => {
    await logout();
    setProfileMenuOpen(false);
    setMobileMenuOpen(false);
    showToast('You have signed out cleanly.', 'info');
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-[#F0D6DF]/70">
      {/* Announcement Bar */}
      <div className="bg-[#F8DDE5] text-[#352A2A] px-4 py-2 text-center text-xs sm:text-sm font-medium tracking-wide">
        <div className="mx-auto flex max-w-7xl items-center justify-center gap-2">
          <Sparkles className="h-3.5 w-3.5 text-[#D96C91] shrink-0 hidden sm:inline" />
          <span>{siteContent.announcementText || 'Fresh Daily Blooms'}</span>
          <Sparkles className="h-3.5 w-3.5 text-[#D96C91] shrink-0 hidden sm:inline" />
        </div>
      </div>

      {/* Main Nav */}
      <div className="mx-auto flex h-16 sm:h-18 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6 lg:px-8">
        {/* Mobile Menu Toggle */}
        <div className="flex items-center lg:hidden">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="inline-flex items-center justify-center rounded-full p-2 text-[#352A2A] hover:bg-[#FFF9F2] transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Brand Logo */}
        <Link
          to="/"
          onClick={() => setMobileMenuOpen(false)}
          className="group flex items-center gap-2 sm:gap-2.5 min-w-0 focus:outline-none"
        >
          <span className="flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-full bg-[#F8DDE5] text-[#D96C91] transition-transform duration-300 group-hover:scale-105">
            <Flower2 className="h-4 w-4 sm:h-5 sm:w-5" />
          </span>
          <div className="flex flex-col leading-none">
            <span className="font-display text-base sm:text-2xl font-semibold tracking-[0.1em] sm:tracking-[0.14em] text-[#352A2A] whitespace-nowrap">
              {siteContent.brandTitle || 'ART SWARAJ'}
            </span>
            <span className="text-[9px] sm:text-[10px] font-medium uppercase tracking-[0.18em] sm:tracking-[0.28em] text-[#6E5B5B] whitespace-nowrap">
              {siteContent.brandSubtitle || 'Flowers'}
            </span>
          </div>
        </Link>

        {/* Desktop Nav Links */}
        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-7">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              className={({ isActive }) =>
                `relative py-1 text-sm font-medium tracking-wide transition-colors duration-200 ${
                  isActive ? 'text-[#D96C91]' : 'text-[#352A2A] hover:text-[#D96C91]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {link.label}
                  <span
                    className={`absolute bottom-0 left-0 h-0.5 w-full rounded-full bg-[#D96C91] transition-transform duration-300 origin-left ${
                      isActive ? 'scale-x-100' : 'scale-x-0'
                    }`}
                  />
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen((prev) => !prev)}
            aria-label="Toggle product search"
            aria-expanded={searchOpen}
            className="inline-flex items-center justify-center rounded-full p-2 sm:p-2.5 text-[#352A2A] hover:bg-[#FFF9F2] hover:text-[#D96C91] transition-colors cursor-pointer"
          >
            <Search className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
          </button>

          {/* Customer Profile / Sign In */}
          {user ? (
            <div className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#F0D6DF] bg-[#FFF9F2] px-3 py-2 text-xs font-semibold text-[#352A2A] hover:border-[#D96C91] transition-colors cursor-pointer"
              >
                <User className="h-3.5 w-3.5 text-[#D96C91]" />
                <span className="max-w-[96px] truncate">{displayName}</span>
                <ChevronDown className="h-3.5 w-3.5 text-[#6E5B5B]" />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-52 overflow-hidden rounded-2xl border border-[#F0D6DF] bg-white p-1.5 shadow-xl z-50">
                  <div className="border-b border-[#F0D6DF]/70 px-3 py-2">
                    <p className="text-xs font-semibold text-[#352A2A] truncate">{displayName}</p>
                    <p className="text-[11px] text-[#6E5B5B] truncate">{user.email}</p>
                  </div>
                  <Link
                    to="/account"
                    onClick={() => setProfileMenuOpen(false)}
                    className="mt-1 flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#352A2A] hover:bg-[#FFF9F2]"
                  >
                    <Package className="h-3.5 w-3.5 text-[#D96C91]" />
                    <span>My Orders &amp; Profile</span>
                  </Link>
                  {isAdmin && (
                    <Link
                      to="/admin"
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-[#D96C91] hover:bg-[#FFF9F2]"
                    >
                      <span>Admin Dashboard</span>
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              to="/auth"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#F0D6DF] bg-white px-2.5 py-1.5 sm:px-3.5 sm:py-2 text-xs font-semibold text-[#352A2A] hover:border-[#D96C91] hover:text-[#D96C91] transition-colors"
            >
              <User className="h-3.5 w-3.5 text-[#D96C91]" />
              <span>Sign In</span>
            </Link>
          )}

          <Link
            to="/cart"
            aria-label={`Shopping cart with ${itemCount} items`}
            className="relative inline-flex items-center gap-1.5 sm:gap-2 rounded-full bg-[#FFF9F2] border border-[#F0D6DF] px-2.5 py-1.5 sm:px-3.5 sm:py-2 text-sm font-medium text-[#352A2A] hover:bg-[#F8DDE5]/60 transition-all duration-200"
          >
            <ShoppingBag className="h-4 w-4 sm:h-4.5 sm:w-4.5 text-[#D96C91]" />
            <span className="hidden sm:inline">Bag</span>
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#D96C91] px-1.5 text-[11px] font-semibold text-white">
              {itemCount}
            </span>
          </Link>
        </div>
      </div>

      {/* Expandable Search Bar */}
      {searchOpen && (
        <div className="border-t border-[#F0D6DF]/70 bg-[#FFF9F2] px-4 py-3 animate-page-enter">
          <form onSubmit={handleSearchSubmit} className="mx-auto flex max-w-2xl items-center gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E5B5B]" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search roses, orchids, wedding bouquets, lilies..."
                autoFocus
                className="w-full rounded-full border border-[#F0D6DF] bg-white py-2.5 pl-10 pr-4 text-sm text-[#352A2A] placeholder:text-[#6E5B5B]/70 focus:border-[#D96C91] focus:outline-none focus:ring-2 focus:ring-[#F8DDE5]"
              />
            </div>
            <button
              type="submit"
              className="rounded-full bg-[#D96C91] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#B84D72] transition-colors cursor-pointer"
            >
              Search
            </button>
          </form>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-[#F0D6DF] bg-[#FFF9F2] px-4 py-5 shadow-xl animate-page-enter max-h-[82vh] overflow-y-auto">
          <form onSubmit={handleSearchSubmit} className="mb-4 flex gap-2">
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search bouquets..."
              className="flex-1 rounded-full border border-[#F0D6DF] bg-white px-4 py-2 text-sm text-[#352A2A] focus:border-[#D96C91] focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-full bg-[#D96C91] px-4 py-2 text-sm font-medium text-white"
            >
              Go
            </button>
          </form>

          {/* Mobile Auth Card */}
          <div className="mb-4 rounded-2xl border border-[#F0D6DF] bg-white p-3.5">
            {user ? (
              <div className="flex items-center justify-between gap-2">
                <Link
                  to="/account"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 min-w-0"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F8DDE5] text-[#D96C91]">
                    <User className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#352A2A] truncate">{displayName}</p>
                    <p className="text-[11px] text-[#D96C91]">View My Orders</p>
                  </div>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-full border border-[#F0D6DF] px-3 py-1.5 text-xs font-semibold text-red-600"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <Link
                to="/auth"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between text-sm font-semibold text-[#D96C91]"
              >
                <span className="flex items-center gap-2">
                  <User className="h-4 w-4" />
                  Sign In / Create Account
                </span>
                <ChevronRight className="h-4 w-4" />
              </Link>
            )}
          </div>

          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `flex items-center justify-between rounded-xl px-3.5 py-3 text-base font-medium transition-colors ${
                    isActive ? 'bg-[#F8DDE5] text-[#352A2A]' : 'text-[#352A2A] hover:bg-white'
                  }`
                }
              >
                <span>{link.label}</span>
                <ChevronRight className="h-4 w-4 text-[#D96C91]" />
              </NavLink>
            ))}
          </nav>

          <div className="mt-5 border-t border-[#F0D6DF] pt-4">
            <p className="px-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#6E5B5B] mb-2.5">
              Floral Collections
            </p>
            <div className="grid grid-cols-2 gap-2">
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  to={`/shop?category=${encodeURIComponent(cat.name)}`}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-xl border border-[#F0D6DF]/80 bg-white px-3 py-2 text-xs font-medium text-[#352A2A] hover:border-[#D96C91] hover:text-[#D96C91] transition-colors"
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

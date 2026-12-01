import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X, Flower2 } from 'lucide-react';
import { useStore } from '../Context/StoreContext';
import ProductCard from '../Components/ProductCard';
import { usePageTitle } from '../Components/PageMeta';

const SORT_OPTIONS = [
  { value: 'featured', label: 'Featured Atelier Picks' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'discount', label: 'Highest Discount' },
  { value: 'rating', label: 'Top Customer Rated' },
];

export default function Shop() {
  const { products, categories, storeLoading } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get('category') || 'All';
  const initialSearch = searchParams.get('search') || '';
  const initialSort = searchParams.get('sort') || 'featured';

  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [sortBy, setSortBy] = useState(initialSort);
  const [isLoading, setIsLoading] = useState(false);

  usePageTitle(
    selectedCategory === 'All' ? 'Shop All Luxury Flowers' : selectedCategory,
    `Explore ${selectedCategory === 'All' ? 'our complete collection of luxury flower bouquets' : selectedCategory} at ART SWARAJ FLOWERS.`
  );

  useEffect(() => {
    const urlCat = searchParams.get('category') || 'All';
    const urlSearch = searchParams.get('search') || '';
    const urlSort = searchParams.get('sort') || 'featured';
    setSelectedCategory(urlCat);
    setSearchQuery(urlSearch);
    setSortBy(urlSort);
  }, [searchParams]);

  const updateParams = (nextCategory, nextSearch, nextSort) => {
    setIsLoading(true);
    const params = new URLSearchParams();
    if (nextCategory && nextCategory !== 'All') params.set('category', nextCategory);
    if (nextSearch.trim()) params.set('search', nextSearch.trim());
    if (nextSort && nextSort !== 'featured') params.set('sort', nextSort);
    setSearchParams(params, { replace: true });
    setTimeout(() => setIsLoading(false), 160);
  };

  const handleCategoryChange = (cat) => {
    setSelectedCategory(cat);
    updateParams(cat, searchQuery, sortBy);
  };

  const handleSearchChange = (value) => {
    setSearchQuery(value);
    const params = new URLSearchParams(searchParams);
    if (value.trim()) params.set('search', value.trim());
    else params.delete('search');
    setSearchParams(params, { replace: true });
  };

  const handleSortChange = (nextSort) => {
    setSortBy(nextSort);
    updateParams(selectedCategory, searchQuery, nextSort);
  };

  const resetFilters = () => {
    setSelectedCategory('All');
    setSearchQuery('');
    setSortBy('featured');
    setSearchParams({}, { replace: true });
  };

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = products.filter((product) => {
      const matchesCategory =
        selectedCategory === 'All' ||
        product.category.toLowerCase() === selectedCategory.toLowerCase();

      const matchesSearch =
        !query ||
        product.name.toLowerCase().includes(query) ||
        product.category.toLowerCase().includes(query) ||
        product.shortDescription.toLowerCase().includes(query) ||
        (product.occasions || []).some((occ) => occ.toLowerCase().includes(query));

      return matchesCategory && matchesSearch;
    });

    const sorted = [...list];
    switch (sortBy) {
      case 'price-asc':
        sorted.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        sorted.sort((a, b) => b.price - a.price);
        break;
      case 'discount':
        sorted.sort((a, b) => b.discount - a.discount);
        break;
      case 'rating':
        sorted.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
        break;
      default:
        break;
    }
    return sorted;
  }, [products, selectedCategory, searchQuery, sortBy]);

  const showSkeleton = isLoading || storeLoading;

  return (
    <div className="animate-page-enter">
      {/* Header Banner */}
      <section className="border-b border-[#F0D6DF] bg-gradient-to-b from-[#FFF9F2] to-white py-10 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          <span className="text-xs font-semibold uppercase tracking-[0.25em] text-[#D96C91]">
            Art Swaraj Flowers Catalog
          </span>
          <h1 className="mt-2 font-display text-4xl sm:text-5xl font-semibold text-[#352A2A]">
            {selectedCategory === 'All' ? 'All Floral Creations' : selectedCategory}
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm sm:text-base text-[#6E5B5B]">
            Every stem is selected at dawn and arranged by hand. Filter by occasion, floral variety,
            or price to find your perfect gesture.
          </p>
        </div>
      </section>

      {/* Controls & Grid */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 rounded-3xl border border-[#F0D6DF] bg-[#FFF9F2] p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 max-w-xl">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-[#6E5B5B]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search roses, orchids, wedding, birthday, lilies..."
              aria-label="Search flowers"
              className="w-full rounded-full border border-[#F0D6DF] bg-white py-3 pl-11 pr-10 text-sm text-[#352A2A] placeholder:text-[#6E5B5B]/70 focus:border-[#D96C91] focus:outline-none focus:ring-2 focus:ring-[#F8DDE5]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => handleSearchChange('')}
                aria-label="Clear search"
                className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#6E5B5B] hover:bg-[#F8DDE5]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
            <span className="text-xs font-medium text-[#6E5B5B]">
              Showing <strong className="text-[#352A2A]">{filteredProducts.length}</strong>{' '}
              {filteredProducts.length === 1 ? 'arrangement' : 'arrangements'}
            </span>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <SlidersHorizontal className="h-4 w-4 text-[#D96C91] shrink-0" />
              <label htmlFor="sort-select" className="sr-only">
                Sort products
              </label>
              <select
                id="sort-select"
                value={sortBy}
                onChange={(e) => handleSortChange(e.target.value)}
                className="w-full sm:w-auto rounded-full border border-[#F0D6DF] bg-white px-4 py-2.5 text-xs sm:text-sm font-medium text-[#352A2A] focus:border-[#D96C91] focus:outline-none cursor-pointer"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div
          role="tablist"
          aria-label="Flower categories"
          className="mt-6 flex items-center gap-2 overflow-x-auto md:flex-wrap md:justify-center md:overflow-visible pb-2 no-scrollbar"
        >
          <button
            type="button"
            onClick={() => handleCategoryChange('All')}
            className={`shrink-0 rounded-full px-4 py-2 text-xs sm:text-sm font-medium transition-all cursor-pointer ${
              selectedCategory === 'All'
                ? 'bg-[#D96C91] text-white shadow-sm'
                : 'border border-[#F0D6DF] bg-[#FFF9F2] text-[#352A2A] hover:border-[#D96C91]'
            }`}
          >
            All Collections
          </button>
          {categories.map((cat) => {
            const active = selectedCategory.toLowerCase() === cat.name.toLowerCase();
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleCategoryChange(cat.name)}
                className={`shrink-0 rounded-full px-4 py-2 text-xs sm:text-sm font-medium transition-all cursor-pointer ${
                  active
                    ? 'bg-[#D96C91] text-white shadow-sm'
                    : 'border border-[#F0D6DF] bg-[#FFF9F2] text-[#352A2A] hover:border-[#D96C91]'
                }`}
              >
                {cat.name}
              </button>
            );
          })}
        </div>

        {showSkeleton ? (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="overflow-hidden rounded-3xl border border-[#F0D6DF] bg-white p-4"
              >
                <div className="aspect-[4/5] w-full rounded-2xl skeleton-shimmer" />
                <div className="mt-4 h-4 w-24 rounded skeleton-shimmer" />
                <div className="mt-2 h-6 w-3/4 rounded skeleton-shimmer" />
                <div className="mt-4 h-10 w-full rounded-full skeleton-shimmer" />
              </div>
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="mt-12 rounded-3xl border border-[#F0D6DF] bg-[#FFF9F2] px-6 py-16 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#F8DDE5] text-[#D96C91]">
              <Flower2 className="h-7 w-7" />
            </div>
            <h2 className="mt-4 font-display text-2xl font-semibold text-[#352A2A]">
              No matching bouquets found
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-[#6E5B5B]">
              We could not find arrangements matching &ldquo;{searchQuery || selectedCategory}&rdquo;.
              Try clearing filters to explore all fresh collections.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-6 rounded-full bg-[#D96C91] px-6 py-3 text-sm font-semibold text-white hover:bg-[#B84D72] transition-colors cursor-pointer"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

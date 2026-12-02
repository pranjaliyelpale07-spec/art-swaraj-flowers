import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  CATEGORIES as STATIC_CATEGORIES,
  DEFAULT_SITE_CONTENT,
  PRODUCTS as STATIC_PRODUCTS,
  resolveFloralImage,
} from '../Data/products';
import {
  DEFAULT_SHOP_SETTINGS,
  fetchCategoriesFromFirestore,
  fetchProductsFromFirestore,
  fetchShopSettings,
  fetchSiteContentFromFirestore,
} from '../Firebase/services';
import { isFirebaseConfigured } from '../Firebase/config';

const StoreContext = createContext(null);

function normalizeFirestoreProduct(docData) {
  const basePrice = Number(docData.price || 0);
  const effectivePrice = Number(docData.discountPrice || basePrice);
  const discount =
    docData.discount !== undefined
      ? Number(docData.discount)
      : basePrice > effectivePrice && basePrice > 0
        ? Math.round(((basePrice - effectivePrice) / basePrice) * 100)
        : 0;

  const hint = `${docData.category || ''} ${docData.name || ''}`;
  const resolvedImage = resolveFloralImage(docData.imageUrl || docData.image, hint);
  const rawGallery = Array.isArray(docData.gallery) ? docData.gallery : [];
  const resolvedGallery = rawGallery.length
    ? rawGallery.map((g) => resolveFloralImage(g, hint)).filter(Boolean)
    : [resolvedImage];

  return {
    id: docData.productId || docData.id,
    name: docData.name,
    category: docData.category,
    price: effectivePrice,
    originalPrice: basePrice,
    discount,
    rating: Number(docData.rating || 4.9),
    reviewCount: Number(docData.reviewCount || 0),
    image: resolvedImage,
    gallery: resolvedGallery,
    isBestSeller: Boolean(docData.isBestSeller || docData.isFeatured),
    isNewArrival: Boolean(docData.isNewArrival),
    stemsCount: docData.stemsCount || '20 Luxury Stems',
    vaseLife: docData.vaseLife || '7–10 Days Fresh',
    deliveryBadge: docData.deliveryBadge || 'Same-Day Express',
    shortDescription: docData.shortDescription || docData.description?.slice(0, 120) || '',
    description: docData.description || '',
    careInstructions: docData.careInstructions?.length
      ? docData.careInstructions
      : [
          'Trim stems diagonally by 2 cm under cool water.',
          'Refresh vase water every 48 hours.',
        ],
    occasions: docData.occasions?.length ? docData.occasions : ['Celebration'],
    stock: Number(docData.stock ?? 0),
    soldCount: Number(docData.soldCount ?? 0),
    isActive: docData.isActive !== false,
    fromFirestore: true,
  };
}

function normalizeFirestoreCategory(docData) {
  return {
    id: docData.categoryId || docData.id,
    name: docData.name,
    tagline: docData.tagline || '',
    description: docData.description || '',
    image: resolveFloralImage(docData.imageUrl || docData.image, docData.name),
    order: Number(docData.order ?? 99),
    isActive: docData.isActive !== false,
    fromFirestore: true,
  };
}

export function StoreProvider({ children }) {
  const [products, setProducts] = useState(STATIC_PRODUCTS);
  const [categories, setCategories] = useState(STATIC_CATEGORIES);
  const [siteContent, setSiteContent] = useState(DEFAULT_SITE_CONTENT);
  const [productsFromLiveDb, setProductsFromLiveDb] = useState(false);
  const [categoriesFromLiveDb, setCategoriesFromLiveDb] = useState(false);
  const [shopSettings, setShopSettings] = useState(DEFAULT_SHOP_SETTINGS);
  const [storeLoading, setStoreLoading] = useState(isFirebaseConfigured);

  const refreshStore = useCallback(async () => {
    if (!isFirebaseConfigured) {
      setProducts(STATIC_PRODUCTS);
      setCategories(STATIC_CATEGORIES);
      setSiteContent(DEFAULT_SITE_CONTENT);
      setProductsFromLiveDb(false);
      setCategoriesFromLiveDb(false);
      setShopSettings(DEFAULT_SHOP_SETTINGS);
      setStoreLoading(false);
      return;
    }

    setStoreLoading(true);
    try {
      const [liveProducts, liveCategories, liveSettings, liveContent] = await Promise.all([
        fetchProductsFromFirestore(),
        fetchCategoriesFromFirestore(),
        fetchShopSettings(),
        fetchSiteContentFromFirestore(),
      ]);

      if (Array.isArray(liveProducts) && liveProducts.length > 0) {
        setProducts(
          liveProducts.map(normalizeFirestoreProduct).filter((item) => item.isActive !== false)
        );
        setProductsFromLiveDb(true);
      } else {
        setProducts(STATIC_PRODUCTS);
        setProductsFromLiveDb(false);
      }

      if (Array.isArray(liveCategories) && liveCategories.length > 0) {
        setCategories(
          liveCategories
            .map(normalizeFirestoreCategory)
            .filter((cat) => cat.isActive !== false)
        );
        setCategoriesFromLiveDb(true);
      } else {
        setCategories(STATIC_CATEGORIES);
        setCategoriesFromLiveDb(false);
      }

      if (liveContent) {
        setSiteContent({
          ...DEFAULT_SITE_CONTENT,
          ...liveContent,
          heroImageUrl: resolveFloralImage(liveContent.heroImageUrl, 'birthday'),
          aboutImageUrl: resolveFloralImage(liveContent.aboutImageUrl, 'atelier'),
        });
      } else {
        setSiteContent(DEFAULT_SITE_CONTENT);
      }

      setShopSettings(liveSettings || DEFAULT_SHOP_SETTINGS);
    } catch {
      setProducts(STATIC_PRODUCTS);
      setCategories(STATIC_CATEGORIES);
      setSiteContent(DEFAULT_SITE_CONTENT);
      setProductsFromLiveDb(false);
      setCategoriesFromLiveDb(false);
    } finally {
      setStoreLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshStore();
  }, [refreshStore]);

  return (
    <StoreContext.Provider
      value={{
        products,
        categories,
        siteContent,
        productsFromLiveDb,
        categoriesFromLiveDb,
        shopSettings,
        storeLoading,
        refreshStore,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within a StoreProvider');
  return ctx;
}

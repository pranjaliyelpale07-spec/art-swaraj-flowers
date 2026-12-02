import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { httpsCallable } from 'firebase/functions';
import { db, functions, isFirebaseConfigured, storage } from './config';

function assertConfigured() {
  if (!isFirebaseConfigured || !db) {
    throw new Error(
      'Firebase is not configured. Add your VITE_FIREBASE_* keys to .env to connect live services.'
    );
  }
}

export async function fetchProductsFromFirestore() {
  if (!isFirebaseConfigured || !db) return null;
  const q = query(collection(db, 'products'), orderBy('createdAt', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({
    id: d.id,
    productId: d.id,
    ...d.data(),
  }));
}

export async function fetchCategoriesFromFirestore() {
  if (!isFirebaseConfigured || !db) return null;
  const snap = await getDocs(collection(db, 'categories'));
  return snap.docs
    .map((d) => ({
      id: d.id,
      categoryId: d.id,
      ...d.data(),
    }))
    .sort((a, b) => Number(a.order ?? 99) - Number(b.order ?? 99));
}

export async function fetchSiteContentFromFirestore() {
  if (!isFirebaseConfigured || !db) return null;
  const snap = await getDoc(doc(db, 'siteContent', 'main'));
  return snap.exists() ? snap.data() : null;
}

export async function saveSiteContentInFirestore(contentData) {
  assertConfigured();
  const payload = {
    ...contentData,
    updatedAt: serverTimestamp(),
  };
  await setDoc(doc(db, 'siteContent', 'main'), payload, { merge: true });
  return payload;
}

export async function seedCategoriesToFirestore(staticCategories) {
  assertConfigured();
  const batch = writeBatch(db);
  staticCategories.forEach((cat, idx) => {
    const refDoc = doc(db, 'categories', cat.id);
    batch.set(
      refDoc,
      {
        categoryId: cat.id,
        name: cat.name,
        tagline: cat.tagline || '',
        description: cat.description || '',
        imageUrl: cat.image || '',
        order: idx + 1,
        isActive: true,
        createdAt: serverTimestamp(),
      },
      { merge: true }
    );
  });
  await batch.commit();
}

async function compressImageToDataUrl(file, maxWidth = 640, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file selected.'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

async function uploadOrInlineImage(folderId, file) {
  if (storage) {
    try {
      const url = await Promise.race([
        uploadProductImage(folderId, file),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Storage timeout')), 4500)
        ),
      ]);
      if (url) return url;
    } catch {
      // Fall back cleanly to compressed data URL when Firebase Storage is unavailable on Spark plan
    }
  }
  return compressImageToDataUrl(file);
}

export async function saveCategoryInFirestore(categoryData, imageFile = null) {
  assertConfigured();
  const rawSlug = String(categoryData.name || 'category')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const id = categoryData.id || categoryData.categoryId || `${rawSlug}-${Date.now().toString(36)}`;
  let imageUrl = categoryData.imageUrl || categoryData.image || '';

  if (imageFile) {
    imageUrl = await uploadOrInlineImage(`cat-${id}`, imageFile);
  }

  const payload = {
    categoryId: id,
    name: String(categoryData.name || '').trim(),
    tagline: String(categoryData.tagline || '').trim(),
    description: String(categoryData.description || '').trim(),
    imageUrl,
    order: Number(categoryData.order ?? 99),
    isActive: categoryData.isActive !== false,
    updatedAt: serverTimestamp(),
  };
  if (!categoryData.id && !categoryData.categoryId) {
    payload.createdAt = serverTimestamp();
  }

  await setDoc(doc(db, 'categories', id), payload, { merge: true });
  return { id, ...payload };
}

export async function deleteCategoryFromFirestore(categoryId) {
  assertConfigured();
  await deleteDoc(doc(db, 'categories', categoryId));
}

export async function seedCatalogToFirestore(staticProducts) {
  assertConfigured();
  const batch = writeBatch(db);
  for (const item of staticProducts) {
    const productRef = doc(db, 'products', item.id);
    batch.set(
      productRef,
      {
        productId: item.id,
        name: item.name,
        description: item.description,
        shortDescription: item.shortDescription,
        price: item.originalPrice || item.price,
        discountPrice: item.price,
        discount: item.discount || 0,
        imageUrl: item.image,
        gallery: item.gallery || [item.image],
        category: item.category,
        stock: item.stock ?? 20,
        soldCount: item.soldCount ?? 0,
        rating: item.rating ?? 4.8,
        reviewCount: item.reviewCount ?? 0,
        stemsCount: item.stemsCount || '20 Premium Stems',
        vaseLife: item.vaseLife || '7–9 Days Fresh',
        deliveryBadge: item.deliveryBadge || 'Same-Day Express',
        occasions: item.occasions || ['Celebration'],
        careInstructions: item.careInstructions || [],
        isBestSeller: Boolean(item.isBestSeller),
        isNewArrival: Boolean(item.isNewArrival),
        isFeatured: Boolean(item.isBestSeller || item.isNewArrival),
        isActive: true,
        createdAt: serverTimestamp(),
      },
      { merge: true }
    );
  }
  await batch.commit();
}

export async function syncAllStarterDataToFirestore({
  staticProducts,
  staticCategories,
  defaultSiteContent,
}) {
  assertConfigured();
  await Promise.all([
    seedCategoriesToFirestore(staticCategories),
    seedCatalogToFirestore(staticProducts),
    setDoc(
      doc(db, 'siteContent', 'main'),
      { ...defaultSiteContent, updatedAt: serverTimestamp() },
      { merge: true }
    ),
  ]);
}

export async function uploadProductImage(productId, file) {
  assertConfigured();
  if (!storage) throw new Error('Firebase Storage is not initialized.');
  const safeName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const storageRef = ref(storage, `products/${productId}/${safeName}`);
  await uploadBytes(storageRef, file);
  return getDownloadURL(storageRef);
}

export async function saveProductInFirestore(productData, imageFile = null) {
  assertConfigured();
  const id = productData.id || productData.productId || doc(collection(db, 'products')).id;
  let imageUrl = productData.imageUrl || productData.image || '';

  if (imageFile) {
    imageUrl = await uploadOrInlineImage(id, imageFile);
  }

  const basePrice = Number(productData.price || 0);
  const discountPrice = Number(productData.discountPrice || basePrice);
  const discount =
    basePrice > discountPrice && basePrice > 0
      ? Math.round(((basePrice - discountPrice) / basePrice) * 100)
      : 0;

  const payload = {
    productId: id,
    name: String(productData.name || '').trim(),
    description: String(productData.description || '').trim(),
    shortDescription:
      String(productData.shortDescription || '').trim() ||
      String(productData.description || '').slice(0, 120),
    price: basePrice,
    discountPrice,
    discount,
    imageUrl,
    gallery: productData.gallery?.length ? productData.gallery : imageUrl ? [imageUrl] : [],
    category: productData.category,
    stock: Number(productData.stock ?? 0),
    soldCount: Number(productData.soldCount ?? 0),
    isFeatured: Boolean(productData.isFeatured),
    isBestSeller: Boolean(productData.isFeatured),
    isNewArrival: Boolean(productData.isNewArrival),
    isActive: productData.isActive !== false,
    rating: Number(productData.rating || 4.9),
    reviewCount: Number(productData.reviewCount || 1),
    stemsCount: productData.stemsCount || '20 Luxury Stems',
    vaseLife: productData.vaseLife || '7–10 Days Fresh',
    deliveryBadge: productData.deliveryBadge || 'Same-Day Express',
    occasions: productData.occasions || ['Gifting'],
    careInstructions: productData.careInstructions || [
      'Trim stems diagonally and place in fresh cool water.',
      'Keep away from direct sunlight and warm drafts.',
    ],
    updatedAt: serverTimestamp(),
  };

  if (!productData.id && !productData.productId) {
    payload.createdAt = serverTimestamp();
  }

  await setDoc(doc(db, 'products', id), payload, { merge: true });
  return { id, ...payload };
}

export async function deleteProductFromFirestore(productId) {
  assertConfigured();
  await deleteDoc(doc(db, 'products', productId));
}

export async function fetchShopSettings() {
  if (!isFirebaseConfigured || !db) return null;
  const snap = await getDoc(doc(db, 'adminSettings', 'storeConfig'));
  return snap.exists() ? snap.data() : null;
}

export async function saveShopSettings(settings) {
  assertConfigured();
  const payload = {
    shopName: String(settings.shopName || 'ART SWARAJ FLOWERS').trim(),
    shopAddress: String(settings.shopAddress || '').trim(),
    shopLatitude: Number(settings.shopLatitude),
    shopLongitude: Number(settings.shopLongitude),
    deliveryRadiusKm: Number(settings.deliveryRadiusKm || 20),
    updatedAt: serverTimestamp(),
  };
  await setDoc(doc(db, 'adminSettings', 'storeConfig'), payload, { merge: true });
  return payload;
}

export async function createOrderSecurely(orderPayload) {
  assertConfigured();
  if (!functions) throw new Error('Firebase Functions not initialized.');
  const callable = httpsCallable(functions, 'validateDeliveryAndCreateOrder');
  const res = await callable(orderPayload);
  return res.data;
}

export async function updateOrderStatusSecurely(orderId, nextStatus) {
  assertConfigured();
  if (!functions) throw new Error('Firebase Functions not initialized.');
  const callable = httpsCallable(functions, 'updateOrderStatusWithStock');
  const res = await callable({ orderId, nextStatus });
  return res.data;
}

export async function createShopVisitRequest(visitData) {
  assertConfigured();
  const visitRef = doc(collection(db, 'shopVisits'));
  const payload = {
    visitId: visitRef.id,
    customerId: visitData.customerId,
    customerName: String(visitData.customerName || '').trim(),
    phone: String(visitData.phone || '').trim(),
    email: String(visitData.email || '').trim(),
    selectedProducts: visitData.selectedProducts || [],
    visitDate: String(visitData.visitDate || '').trim(),
    distanceKm: Number(visitData.distanceKm || 0),
    customerAddress: String(visitData.customerAddress || '').trim(),
    visitStatus: 'Pending',
    createdAt: serverTimestamp(),
  };
  await setDoc(visitRef, payload);
  return payload;
}

export async function fetchCustomerOrders(uid) {
  if (!isFirebaseConfigured || !db || !uid) return [];
  const q = query(collection(db, 'orders'), where('customerId', '==', uid));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
}

export async function fetchCustomerShopVisits(uid) {
  if (!isFirebaseConfigured || !db || !uid) return [];
  const q = query(collection(db, 'shopVisits'), where('customerId', '==', uid));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
}

export async function fetchAdminDashboardData() {
  assertConfigured();
  const [ordersSnap, productsSnap, categoriesSnap, usersSnap, visitsSnap, settingsSnap, contentSnap] =
    await Promise.all([
      getDocs(collection(db, 'orders')),
      getDocs(collection(db, 'products')),
      getDocs(collection(db, 'categories')),
      getDocs(collection(db, 'users')),
      getDocs(collection(db, 'shopVisits')),
      getDoc(doc(db, 'adminSettings', 'storeConfig')),
      getDoc(doc(db, 'siteContent', 'main')),
    ]);

  const sortByCreatedDesc = (a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0);

  return {
    orders: ordersSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort(sortByCreatedDesc),
    products: productsSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort(sortByCreatedDesc),
    categories: categoriesSnap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => Number(a.order ?? 99) - Number(b.order ?? 99)),
    users: usersSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort(sortByCreatedDesc),
    shopVisits: visitsSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort(sortByCreatedDesc),
    settings: settingsSnap.exists() ? settingsSnap.data() : null,
    siteContent: contentSnap.exists() ? contentSnap.data() : null,
  };
}

export async function updateShopVisitStatus(visitId, visitStatus) {
  assertConfigured();
  await updateDoc(doc(db, 'shopVisits', visitId), {
    visitStatus,
    updatedAt: serverTimestamp(),
  });
}

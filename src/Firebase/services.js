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
import {
  adminAuth,
  adminDb,
  adminFunctions,
  adminStorage,
  auth,
  db,
  functions,
  isFirebaseConfigured,
  storage,
} from './config';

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
  const targetDb = adminDb || db;
  const payload = {
    ...contentData,
    updatedAt: serverTimestamp(),
  };
  await setDoc(doc(targetDb, 'siteContent', 'main'), payload, { merge: true });
  return payload;
}

export async function seedCategoriesToFirestore(staticCategories) {
  assertConfigured();
  const targetDb = adminDb || db;
  const batch = writeBatch(targetDb);
  staticCategories.forEach((cat, idx) => {
    const refDoc = doc(targetDb, 'categories', cat.id);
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

async function uploadOrInlineImage(folderId, file, targetStorage = adminStorage || storage) {
  if (targetStorage) {
    try {
      const url = await Promise.race([
        uploadProductImage(folderId, file, targetStorage),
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
  const targetDb = adminDb || db;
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
    ...(categoryData.branch ? { branch: categoryData.branch } : {}),
    updatedAt: serverTimestamp(),
  };
  if (!categoryData.id && !categoryData.categoryId) {
    payload.createdAt = serverTimestamp();
  }

  await setDoc(doc(targetDb, 'categories', id), payload, { merge: true });
  return { id, ...payload };
}

export async function deleteCategoryFromFirestore(categoryId) {
  assertConfigured();
  await deleteDoc(doc(adminDb || db, 'categories', categoryId));
}

export async function seedCatalogToFirestore(staticProducts) {
  assertConfigured();
  const targetDb = adminDb || db;
  const batch = writeBatch(targetDb);
  for (const item of staticProducts) {
    const productRef = doc(targetDb, 'products', item.id);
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
      doc(adminDb || db, 'siteContent', 'main'),
      { ...defaultSiteContent, updatedAt: serverTimestamp() },
      { merge: true }
    ),
  ]);
}

export async function uploadProductImage(productId, file, targetStorage = adminStorage || storage) {
  assertConfigured();
  if (!targetStorage) throw new Error('Firebase Storage is not initialized.');
  const safeName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const storageRef = ref(targetStorage, `products/${productId}/${safeName}`);
  await uploadBytes(storageRef, file);
  return getDownloadURL(storageRef);
}

export async function saveProductInFirestore(productData, imageFile = null) {
  assertConfigured();
  const targetDb = adminDb || db;
  const id = productData.id || productData.productId || doc(collection(targetDb, 'products')).id;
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
    ...(productData.branch ? { branch: productData.branch } : {}),
    updatedAt: serverTimestamp(),
  };

  if (!productData.id && !productData.productId) {
    payload.createdAt = serverTimestamp();
  }

  await setDoc(doc(targetDb, 'products', id), payload, { merge: true });
  return { id, ...payload };
}

export async function deleteProductFromFirestore(productId) {
  assertConfigured();
  await deleteDoc(doc(adminDb || db, 'products', productId));
}

export const DEFAULT_SHOP_SETTINGS = {
  shopName: 'ART SWARAJ FLOWERS',
  sangliAddress: '',
  shopAddress:
    'Shop No. 4, Jackfern Appts, opp. Multipurpose School, Borda, Margao, Goa 403601',
  shopLatitude: 15.285,
  shopLongitude: 73.9745,
  deliveryRadiusKm: 20,
};

export function mergeShopSettings(liveSettings) {
  const s = liveSettings || {};
  const lat = Number(s.shopLatitude);
  const lng = Number(s.shopLongitude);
  return {
    ...DEFAULT_SHOP_SETTINGS,
    ...s,
    shopName: String(s.shopName || DEFAULT_SHOP_SETTINGS.shopName).trim(),
    sangliAddress: String(s.sangliAddress || DEFAULT_SHOP_SETTINGS.sangliAddress).trim(),
    shopAddress: String(s.shopAddress || '').trim() || DEFAULT_SHOP_SETTINGS.shopAddress,
    shopLatitude:
      s.shopLatitude !== undefined && s.shopLatitude !== null && s.shopLatitude !== '' && Number.isFinite(lat)
        ? lat
        : DEFAULT_SHOP_SETTINGS.shopLatitude,
    shopLongitude:
      s.shopLongitude !== undefined && s.shopLongitude !== null && s.shopLongitude !== '' && Number.isFinite(lng)
        ? lng
        : DEFAULT_SHOP_SETTINGS.shopLongitude,
    deliveryRadiusKm:
      Number(s.deliveryRadiusKm) > 0
        ? Number(s.deliveryRadiusKm)
        : DEFAULT_SHOP_SETTINGS.deliveryRadiusKm,
  };
}

export async function fetchShopSettings() {
  if (!isFirebaseConfigured || !db) return { ...DEFAULT_SHOP_SETTINGS };
  const snap = await getDoc(doc(db, 'adminSettings', 'storeConfig'));
  return mergeShopSettings(snap.exists() ? snap.data() : null);
}

export async function saveShopSettings(settings) {
  assertConfigured();
  const targetDb = adminDb || db;
  const payload = {
    shopName: String(settings.shopName || 'ART SWARAJ FLOWERS').trim(),
    updatedAt: serverTimestamp(),
  };

  if (settings.branch === 'sangli') {
    payload.sangliAddress = String(settings.sangliAddress || '').trim();
  } else if (settings.branch === 'goa') {
    payload.shopAddress = String(settings.shopAddress || '').trim();
    payload.shopLatitude = settings.shopLatitude !== '' ? Number(settings.shopLatitude) : null;
    payload.shopLongitude = settings.shopLongitude !== '' ? Number(settings.shopLongitude) : null;
    payload.deliveryRadiusKm = Number(settings.deliveryRadiusKm || 20);
  } else {
    payload.sangliAddress = String(settings.sangliAddress || '').trim();
    payload.shopAddress = String(settings.shopAddress || '').trim();
    payload.shopLatitude = settings.shopLatitude !== '' ? Number(settings.shopLatitude) : null;
    payload.shopLongitude = settings.shopLongitude !== '' ? Number(settings.shopLongitude) : null;
    payload.deliveryRadiusKm = Number(settings.deliveryRadiusKm || 20);
  }

  await setDoc(doc(targetDb, 'adminSettings', 'storeConfig'), payload, { merge: true });
  return payload;
}

/**
 * Places an order via Cloud Functions if deployed, and gracefully falls back to
 * Firestore order persistence (strictly validated by firestore.rules) on Spark plan.
 */
export async function createOrderSecurely(orderPayload) {
  assertConfigured();

  // Attempt trusted Cloud Function first if Functions are deployed
  if (functions) {
    try {
      const callable = httpsCallable(functions, 'validateDeliveryAndCreateOrder');
      const res = await callable(orderPayload);
      return res.data;
    } catch (fnErr) {
      const code = String(fnErr?.code || '').toLowerCase();
      const msg = String(fnErr?.message || '').toLowerCase();
      const functionsUnavailable =
        code.includes('not-found') ||
        code.includes('internal') ||
        code.includes('unavailable') ||
        msg.includes('cors') ||
        msg.includes('failed to fetch') ||
        msg.includes('network');
      if (!functionsUnavailable) {
        throw fnErr;
      }
      // Continue to Firestore direct write for Spark plan projects
    }
  }

  const currentUser = auth?.currentUser;
  if (!currentUser) {
    throw new Error('Please sign in before placing an order.');
  }

  // Re-verify authoritative product prices from Firestore
  let subtotal = 0;
  const verifiedItems = [];
  for (const item of orderPayload.items || []) {
    const qty = Number(item.quantity || 0);
    if (!item.productId || qty <= 0) continue;
    let unitPrice = Number(item.unitPrice || 0);
    let name = item.name || 'Floral Arrangement';
    let category = item.category || '';
    let imageUrl = item.imageUrl || '';

    const prodSnap = await getDoc(doc(db, 'products', item.productId));
    if (prodSnap.exists()) {
      const p = prodSnap.data();
      unitPrice = Number(p.discountPrice || p.price || unitPrice);
      name = p.name || name;
      category = p.category || category;
      imageUrl = p.imageUrl || imageUrl;
    }

    subtotal += unitPrice * qty;
    verifiedItems.push({
      productId: item.productId,
      name,
      category,
      imageUrl,
      unitPrice,
      quantity: qty,
      lineTotal: unitPrice * qty,
      giftNote: String(item.giftNote || '').slice(0, 180),
    });
  }

  const deliveryFee = subtotal >= 1999 ? 0 : 149;
  const totalAmount = subtotal + deliveryFee;

  const orderRef = doc(collection(db, 'orders'));
  const orderDoc = {
    orderId: orderRef.id,
    customerId: currentUser.uid,
    customerName: String(orderPayload.customerName || '').trim(),
    customerPhone: String(orderPayload.customerPhone || '').trim(),
    customerEmail: String(orderPayload.customerEmail || currentUser.email || '').trim(),
    city: String(orderPayload.city || '').trim(),
    items: verifiedItems,
    deliveryAddress: String(orderPayload.deliveryAddress || '').trim(),
    deliverySlot: String(orderPayload.deliverySlot || 'Standard Chilled Delivery'),
    distanceKm:
      typeof orderPayload.distanceKm === 'number' ? orderPayload.distanceKm : 0,
    subtotal,
    deliveryFee,
    totalAmount,
    amountPaid: 0,
    remainingAmount: totalAmount,
    paymentStatus: 'Pending',
    orderStatus: 'Pending',
    createdAt: serverTimestamp(),
  };

  await setDoc(orderRef, orderDoc);
  return {
    eligible: true,
    orderId: orderRef.id,
    distanceKm: orderDoc.distanceKm,
    subtotal,
    deliveryFee,
    totalAmount,
  };
}

export async function updateOrderStatusSecurely(orderId, nextStatus) {
  assertConfigured();
  const targetFunctions = adminFunctions || functions;
  const targetDb = adminDb || db;
  if (targetFunctions) {
    try {
      const callable = httpsCallable(targetFunctions, 'updateOrderStatusWithStock');
      const res = await callable({ orderId, nextStatus });
      return res.data;
    } catch {
      // Fall back cleanly to admin-only Firestore update on Spark plan
    }
  }
  await updateDoc(doc(targetDb, 'orders', orderId), {
    orderStatus: nextStatus,
    updatedAt: serverTimestamp(),
  });
  return { success: true, orderId, orderStatus: nextStatus };
}

export async function createAdminOrderInFirestore(orderPayload) {
  assertConfigured();
  const targetDb = adminDb || db;
  const currentAdmin = adminAuth?.currentUser || auth?.currentUser;
  if (!currentAdmin) {
    throw new Error('Administrator sign-in is required to create an order.');
  }

  let subtotal = 0;
  const verifiedItems = [];
  for (const item of orderPayload.items || []) {
    const qty = Number(item.quantity || 0);
    if (!item.productId || qty <= 0) continue;
    const unitPrice = Number(item.unitPrice || 0);
    subtotal += unitPrice * qty;
    verifiedItems.push({
      productId: item.productId,
      name: String(item.name || 'Floral Arrangement').trim(),
      category: String(item.category || '').trim(),
      imageUrl: String(item.imageUrl || '').trim(),
      unitPrice,
      quantity: qty,
      lineTotal: unitPrice * qty,
      giftNote: String(item.giftNote || '').slice(0, 180),
    });
  }

  if (verifiedItems.length === 0 || subtotal <= 0) {
    throw new Error('Select at least one flower item for the order.');
  }

  const isPickup = Boolean(orderPayload.isPickup);
  const deliveryFee = isPickup || subtotal >= 1999 ? 0 : 149;
  const totalAmount = subtotal + deliveryFee;
  const city = String(orderPayload.city || 'Sangli').trim();
  const paymentStatus = orderPayload.paymentStatus || 'Pending';
  const orderStatus = orderPayload.orderStatus || 'Pending';

  const orderRef = doc(collection(targetDb, 'orders'));
  const orderDoc = {
    orderId: orderRef.id,
    customerId: currentAdmin.uid,
    customerName: String(orderPayload.customerName || '').trim(),
    customerPhone: String(orderPayload.customerPhone || '').trim(),
    customerEmail: String(orderPayload.customerEmail || '').trim(),
    city,
    branch: city.toLowerCase(),
    source: 'dashboard',
    items: verifiedItems,
    deliveryAddress: String(orderPayload.deliveryAddress || '').trim(),
    deliverySlot: String(orderPayload.deliverySlot || 'Walk-in / Same-Day'),
    distanceKm: typeof orderPayload.distanceKm === 'number' ? orderPayload.distanceKm : 0,
    subtotal,
    deliveryFee,
    totalAmount,
    amountPaid: paymentStatus === 'Paid' ? totalAmount : 0,
    remainingAmount: paymentStatus === 'Paid' ? 0 : totalAmount,
    paymentStatus,
    orderStatus,
    createdAt: serverTimestamp(),
  };

  await setDoc(orderRef, orderDoc);
  return { orderId: orderRef.id, ...orderDoc };
}

export async function deleteOrderFromFirestore(orderId) {
  assertConfigured();
  await deleteDoc(doc(adminDb || db, 'orders', orderId));
}

export async function clearDocsInBatches(collectionName, ids = []) {
  assertConfigured();
  const targetDb = adminDb || db;
  const cleanIds = ids.filter(Boolean);
  for (let i = 0; i < cleanIds.length; i += 400) {
    const batch = writeBatch(targetDb);
    cleanIds.slice(i, i + 400).forEach((id) => {
      batch.delete(doc(targetDb, collectionName, id));
    });
    await batch.commit();
  }
}

export async function createContactInquiry(inquiryData) {
  assertConfigured();
  const inqRef = doc(collection(db, 'inquiries'));
  const payload = {
    inquiryId: inqRef.id,
    name: String(inquiryData.name || '').trim(),
    email: String(inquiryData.email || '').trim(),
    phone: String(inquiryData.phone || '').trim(),
    topic: String(inquiryData.topic || 'General Inquiry').trim(),
    message: String(inquiryData.message || '').trim(),
    ...(inquiryData.branch ? { branch: String(inquiryData.branch).trim().toLowerCase() } : {}),
    status: 'New',
    createdAt: serverTimestamp(),
  };
  await setDoc(inqRef, payload);
  return payload;
}

export async function updateInquiryStatus(inquiryId, status) {
  assertConfigured();
  await updateDoc(doc(adminDb || db, 'inquiries', inquiryId), {
    status,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteInquiryFromFirestore(inquiryId) {
  assertConfigured();
  await deleteDoc(doc(adminDb || db, 'inquiries', inquiryId));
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
  const targetDb = adminDb || db;
  const [
    ordersSnap,
    productsSnap,
    categoriesSnap,
    usersSnap,
    inquiriesSnap,
    adminsSnap,
    settingsSnap,
    contentSnap,
  ] = await Promise.all([
    getDocs(collection(targetDb, 'orders')),
    getDocs(collection(targetDb, 'products')),
    getDocs(collection(targetDb, 'categories')),
    getDocs(collection(targetDb, 'users')),
    getDocs(collection(targetDb, 'inquiries')),
    getDocs(collection(targetDb, 'admins')).catch(() => ({ docs: [] })),
    getDoc(doc(targetDb, 'adminSettings', 'storeConfig')),
    getDoc(doc(targetDb, 'siteContent', 'main')),
  ]);

  const sortByCreatedDesc = (a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0);

  return {
    orders: ordersSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort(sortByCreatedDesc),
    products: productsSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort(sortByCreatedDesc),
    categories: categoriesSnap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => Number(a.order ?? 99) - Number(b.order ?? 99)),
    users: usersSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort(sortByCreatedDesc),
    inquiries: inquiriesSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort(sortByCreatedDesc),
    admins: adminsSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    settings: mergeShopSettings(settingsSnap.exists() ? settingsSnap.data() : null),
    siteContent: contentSnap.exists() ? contentSnap.data() : null,
  };
}

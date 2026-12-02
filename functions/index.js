const crypto = require('crypto');
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');

initializeApp();
const db = getFirestore();

function calculateHaversineKm(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}

async function assertAdmin(auth) {
  if (!auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }
  if (auth.token?.admin === true) return true;
  const adminDoc = await db.collection('admins').doc(auth.uid).get();
  if (adminDoc.exists) return true;
  throw new HttpsError('permission-denied', 'Administrator privileges required.');
}

/**
 * Verifies delivery distance (<= 20 KM), validates authoritative product prices and stock
 * inside an atomic Firestore transaction, deducts inventory, and creates the order.
 */
exports.validateDeliveryAndCreateOrder = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Please sign in before placing an order.');
  }

  const {
    customerName,
    customerPhone,
    customerEmail,
    city,
    deliveryAddress,
    customerLat,
    customerLng,
    deliverySlot,
    items,
    paymentMethod,
  } = request.data || {};

  if (!customerName || !customerPhone || !deliveryAddress) {
    throw new HttpsError('invalid-argument', 'Customer name, phone, and delivery address are required.');
  }
  if (!Array.isArray(items) || items.length === 0) {
    throw new HttpsError('invalid-argument', 'At least one flower item is required.');
  }

  const isSangliOrder = String(city || '').trim().toLowerCase() === 'sangli';
  let distanceKm = 0;

  if (!isSangliOrder) {
    if (
      typeof customerLat !== 'number' ||
      typeof customerLng !== 'number' ||
      !Number.isFinite(customerLat) ||
      !Number.isFinite(customerLng)
    ) {
      throw new HttpsError('invalid-argument', 'Valid delivery coordinates are required for Goa.');
    }

    const settingsSnap = await db.collection('adminSettings').doc('storeConfig').get();
    const settings = settingsSnap.exists ? settingsSnap.data() : {};
    const parsedLat = Number(settings.shopLatitude);
    const parsedLng = Number(settings.shopLongitude);
    const shopLat =
      settings.shopLatitude !== undefined && settings.shopLatitude !== null && settings.shopLatitude !== '' && Number.isFinite(parsedLat)
        ? parsedLat
        : 15.285;
    const shopLng =
      settings.shopLongitude !== undefined && settings.shopLongitude !== null && settings.shopLongitude !== '' && Number.isFinite(parsedLng)
        ? parsedLng
        : 73.9745;
    const maxRadius = Number(settings.deliveryRadiusKm || 20);

    distanceKm = calculateHaversineKm(shopLat, shopLng, customerLat, customerLng);
    if (distanceKm > maxRadius) {
      return {
        eligible: false,
        distanceKm,
        maxRadiusKm: maxRadius,
        message: `Delivery location is ${distanceKm} KM away, outside our ${maxRadius} KM radius in Goa.`,
      };
    }
  }

  // 3. Atomic Firestore transaction for prices, stock validation, deduction, and order creation
  const orderRef = db.collection('orders').doc();
  const result = await db.runTransaction(async (tx) => {
    let subtotal = 0;
    const verifiedItems = [];

    for (const rawItem of items) {
      const productId = String(rawItem.productId || '');
      const quantity = Number(rawItem.quantity || 0);
      if (!productId || !Number.isInteger(quantity) || quantity <= 0 || quantity > 25) {
        throw new HttpsError('invalid-argument', 'Invalid item quantity or product ID.');
      }

      const prodRef = db.collection('products').doc(productId);
      const prodSnap = await tx.get(prodRef);
      if (!prodSnap.exists) {
        throw new HttpsError('not-found', `Product ${productId} not found.`);
      }

      const prod = prodSnap.data();
      if (prod.isActive === false) {
        throw new HttpsError('failed-precondition', `${prod.name} is currently unavailable.`);
      }
      const currentStock = Number(prod.stock || 0);
      if (currentStock < quantity) {
        throw new HttpsError(
          'failed-precondition',
          `Insufficient stock for ${prod.name}. Only ${currentStock} left.`
        );
      }

      const unitPrice = Number(prod.discountPrice || prod.price || 0);
      subtotal += unitPrice * quantity;

      tx.update(prodRef, {
        stock: FieldValue.increment(-quantity),
        soldCount: FieldValue.increment(quantity),
      });

      verifiedItems.push({
        productId,
        name: prod.name,
        category: prod.category,
        imageUrl: prod.imageUrl || '',
        unitPrice,
        quantity,
        lineTotal: unitPrice * quantity,
        giftNote: String(rawItem.giftNote || '').slice(0, 180),
      });
    }

    const deliveryFee = subtotal >= 1999 ? 0 : 149;
    const totalAmount = subtotal + deliveryFee;

    const orderDoc = {
      orderId: orderRef.id,
      customerId: request.auth.uid,
      customerName: String(customerName).trim(),
      customerPhone: String(customerPhone).trim(),
      customerEmail: String(customerEmail || request.auth.token.email || '').trim(),
      items: verifiedItems,
      deliveryAddress: String(deliveryAddress).trim(),
      customerCoordinates: { lat: customerLat, lng: customerLng },
      deliverySlot: String(deliverySlot || 'Standard Chilled Delivery'),
      distanceKm,
      subtotal,
      deliveryFee,
      totalAmount,
      amountPaid: 0,
      remainingAmount: totalAmount,
      paymentMethod: String(paymentMethod || 'razorpay'),
      paymentStatus: 'Pending',
      orderStatus: 'Pending',
      stockDeducted: true,
      createdAt: FieldValue.serverTimestamp(),
    };

    tx.set(orderRef, orderDoc);
    return { orderId: orderRef.id, distanceKm, subtotal, deliveryFee, totalAmount };
  });

  return {
    eligible: true,
    ...result,
  };
});

/**
 * Admin-only order status updates with automatic atomic stock restoration on Cancel/Reject.
 */
exports.updateOrderStatusWithStock = onCall(async (request) => {
  await assertAdmin(request.auth);

  const { orderId, nextStatus } = request.data || {};
  const allowed = ['Pending', 'Accepted', 'Processing', 'Shipped', 'Delivered', 'Cancelled', 'Rejected'];
  if (!orderId || !allowed.includes(nextStatus)) {
    throw new HttpsError('invalid-argument', 'Valid orderId and orderStatus are required.');
  }

  const orderRef = db.collection('orders').doc(orderId);
  await db.runTransaction(async (tx) => {
    const orderSnap = await tx.get(orderRef);
    if (!orderSnap.exists) {
      throw new HttpsError('not-found', 'Order not found.');
    }

    const order = orderSnap.data();
    const shouldRestoreStock =
      (nextStatus === 'Cancelled' || nextStatus === 'Rejected') && order.stockDeducted === true;

    if (shouldRestoreStock && Array.isArray(order.items)) {
      for (const item of order.items) {
        const prodRef = db.collection('products').doc(item.productId);
        const prodSnap = await tx.get(prodRef);
        if (prodSnap.exists) {
          tx.update(prodRef, {
            stock: FieldValue.increment(Number(item.quantity || 0)),
            soldCount: FieldValue.increment(-Number(item.quantity || 0)),
          });
        }
      }
      tx.update(orderRef, {
        orderStatus: nextStatus,
        stockDeducted: false,
        updatedAt: FieldValue.serverTimestamp(),
      });
    } else {
      tx.update(orderRef, {
        orderStatus: nextStatus,
        updatedAt: FieldValue.serverTimestamp(),
      });
    }
  });

  return { success: true, orderId, orderStatus: nextStatus };
});

/**
 * Verifies Razorpay HMAC signature on the server before marking an order Paid.
 */
exports.verifyRazorpayPayment = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }

  const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = request.data || {};
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) {
    throw new HttpsError(
      'failed-precondition',
      'RAZORPAY_KEY_SECRET is not configured in Firebase Functions environment.'
    );
  }
  if (!orderId || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
    throw new HttpsError('invalid-argument', 'Incomplete Razorpay payment verification payload.');
  }

  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');

  if (expectedSignature !== razorpaySignature) {
    await db.collection('orders').doc(orderId).update({
      paymentStatus: 'Failed',
      updatedAt: FieldValue.serverTimestamp(),
    });
    throw new HttpsError('permission-denied', 'Invalid Razorpay signature.');
  }

  const orderRef = db.collection('orders').doc(orderId);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(orderRef);
    if (!snap.exists) throw new HttpsError('not-found', 'Order not found.');
    const order = snap.data();
    if (order.customerId !== request.auth.uid && request.auth.token?.admin !== true) {
      throw new HttpsError('permission-denied', 'Cannot verify payment for another user.');
    }
    tx.update(orderRef, {
      paymentStatus: 'Paid',
      amountPaid: order.totalAmount,
      remainingAmount: 0,
      razorpayPaymentId,
      razorpayOrderId,
      verifiedAt: FieldValue.serverTimestamp(),
    });
  });

  return { verified: true, orderId, paymentStatus: 'Paid' };
});

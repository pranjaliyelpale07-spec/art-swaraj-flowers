import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useToast } from './ToastContext';

const CartContext = createContext(null);
const CART_STORAGE_KEY = 'art_swaraj_flowers_cart_v1';
const PENDING_CART_STORAGE_KEY = 'art_swaraj_pending_cart_v1';

export function queuePendingCartItem(product, quantity = 1, giftNote = '', redirectTo = '/cart') {
  try {
    sessionStorage.setItem(
      PENDING_CART_STORAGE_KEY,
      JSON.stringify({ product, quantity, giftNote, redirectTo })
    );
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function readPendingCartItem() {
  try {
    const raw = sessionStorage.getItem(PENDING_CART_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function clearPendingCartItem() {
  try {
    sessionStorage.removeItem(PENDING_CART_STORAGE_KEY);
  } catch {
    // Ignore storage errors cleanly
  }
}

function loadInitialCart() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [cartItems, setCartItems] = useState(loadInitialCart);
  const { showToast } = useToast();

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [cartItems]);

  const addToCart = (product, quantity = 1, note = '') => {
    setCartItems((prev) => {
      const existingIndex = prev.findIndex((item) => item.id === product.id);
      if (existingIndex > -1) {
        const updated = [...prev];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: updated[existingIndex].quantity + quantity,
          giftNote: note || updated[existingIndex].giftNote || '',
        };
        return updated;
      }
      return [
        ...prev,
        {
          id: product.id,
          name: product.name,
          category: product.category,
          price: product.price,
          originalPrice: product.originalPrice,
          discount: product.discount,
          image: product.image,
          quantity,
          giftNote: note,
        },
      ];
    });
    showToast(`Added "${product.name}" to your floral bag.`);
  };

  const removeFromCart = (productId) => {
    const target = cartItems.find((item) => item.id === productId);
    setCartItems((prev) => prev.filter((item) => item.id !== productId));
    if (target) {
      showToast(`Removed "${target.name}" from your bag.`, 'info');
    }
  };

  const updateQuantity = (productId, nextQuantity) => {
    if (nextQuantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCartItems((prev) =>
      prev.map((item) =>
        item.id === productId ? { ...item, quantity: Math.min(nextQuantity, 25) } : item
      )
    );
  };

  const clearCart = () => {
    setCartItems([]);
    showToast('Your floral bag has been cleared.', 'info');
  };

  const totals = useMemo(() => {
    const itemCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const originalTotal = cartItems.reduce(
      (sum, item) => sum + (item.originalPrice || item.price) * item.quantity,
      0
    );
    const savings = Math.max(0, originalTotal - subtotal);
    const deliveryFee = subtotal === 0 || subtotal >= 1999 ? 0 : 149;
    const grandTotal = subtotal + deliveryFee;

    return {
      itemCount,
      subtotal,
      originalTotal,
      savings,
      deliveryFee,
      grandTotal,
    };
  }, [cartItems]);

  return (
    <CartContext.Provider
      value={{
        cartItems,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        ...totals,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}

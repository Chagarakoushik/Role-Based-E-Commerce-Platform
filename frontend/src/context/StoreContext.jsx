import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../api/client';
import { useAuth } from './AuthContext';

const StoreContext = createContext(null);

export const StoreProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [cart, setCart] = useState({ items: [], totalItems: 0, subtotal: 0 });
  const [wishlist, setWishlist] = useState([]);
  const [storeLoading, setStoreLoading] = useState(false);

  const fetchCartAndWishlist = useCallback(async () => {
    if (!isAuthenticated) {
      setCart({ items: [], totalItems: 0, subtotal: 0 });
      setWishlist([]);
      return;
    }
    setStoreLoading(true);
    try {
      const [cartRes, wishlistRes] = await Promise.all([
        api.get('/cart'),
        api.get('/wishlist'),
      ]);
      setCart({
        items: cartRes.data.items || [],
        totalItems: cartRes.data.totalItems || 0,
        subtotal: cartRes.data.subtotal || 0,
      });
      setWishlist(wishlistRes.data.products || []);
    } catch {
      // Ignore silent background sync errors
    } finally {
      setStoreLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchCartAndWishlist();
  }, [fetchCartAndWishlist]);

  const wishlistIds = useMemo(
    () => new Set(wishlist.map((p) => p._id)),
    [wishlist]
  );

  const cartProductIds = useMemo(
    () => new Set(cart.items.map((item) => item.product?._id || item.product)),
    [cart.items]
  );

  const addToCart = async (productId, quantity = 1) => {
    const { data } = await api.post('/cart', { productId, quantity });
    setCart({
      items: data.items || [],
      totalItems: data.totalItems || 0,
      subtotal: data.subtotal || 0,
    });
    toast.success('Added to cart');
  };

  const updateCartQuantity = async (productId, quantity) => {
    const { data } = await api.put(`/cart/${productId}`, { quantity });
    setCart({
      items: data.items || [],
      totalItems: data.totalItems || 0,
      subtotal: data.subtotal || 0,
    });
  };

  const removeFromCart = async (productId) => {
    const { data } = await api.delete(`/cart/${productId}`);
    setCart({
      items: data.items || [],
      totalItems: data.totalItems || 0,
      subtotal: data.subtotal || 0,
    });
    toast.success('Removed from cart');
  };

  const clearCartLocal = () => {
    setCart({ items: [], totalItems: 0, subtotal: 0 });
  };

  const toggleWishlist = async (productId) => {
    if (wishlistIds.has(productId)) {
      const { data } = await api.delete(`/wishlist/${productId}`);
      setWishlist(data.products || []);
      toast.success('Removed from wishlist');
    } else {
      const { data } = await api.post(`/wishlist/${productId}`);
      setWishlist(data.products || []);
      toast.success('Saved to wishlist');
    }
  };

  return (
    <StoreContext.Provider
      value={{
        cart,
        cartProductIds,
        wishlist,
        wishlistIds,
        storeLoading,
        fetchCartAndWishlist,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCartLocal,
        toggleWishlist,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
};

import { Link, useNavigate } from 'react-router-dom';
import { Check, Edit3, Heart, ShoppingCart, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { formatCurrency } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';

export default function ProductCard({ product, onDelete }) {
  const { user, isAuthenticated } = useAuth();
  const { addToCart, toggleWishlist, wishlistIds, cartProductIds } = useStore();
  const navigate = useNavigate();

  const isWishlisted = wishlistIds.has(product._id);
  const isInCart = cartProductIds.has(product._id);
  const sellerId = product.seller?._id || product.seller;
  const canEditOrDelete =
    user && (user.role === 'admin' || (user.role === 'sales' && sellerId === user._id));

  const handleAddToCart = async (e) => {
    e.preventDefault();
    if (isInCart) {
      navigate('/cart');
      return;
    }
    if (!isAuthenticated) {
      toast.error('Please sign in to add items to your cart');
      navigate('/login');
      return;
    }
    try {
      await addToCart(product._id, 1);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add to cart');
    }
  };

  const handleToggleWishlist = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      toast.error('Please sign in to save items to your wishlist');
      navigate('/login');
      return;
    }
    try {
      await toggleWishlist(product._id);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Wishlist update failed');
    }
  };

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <Link to={`/products/${product._id}`} className="relative aspect-[4/3] overflow-hidden bg-slate-100">
        <img
          src={product.imageUrl}
          alt={product.name}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          loading="lazy"
        />
        <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-slate-700 shadow-sm backdrop-blur">
          {product.category}
        </span>
        <button
          onClick={handleToggleWishlist}
          className={`absolute right-3 top-3 rounded-full p-2 shadow-sm transition ${
            isWishlisted
              ? 'bg-rose-500 text-white'
              : 'bg-white/90 text-slate-600 hover:bg-white hover:text-rose-500'
          }`}
          title={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
        >
          <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-current' : ''}`} />
        </button>
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <Link
            to={`/products/${product._id}`}
            className="line-clamp-1 text-base font-semibold text-slate-900 hover:text-indigo-600"
          >
            {product.name}
          </Link>
        </div>

        <p className="mt-1 line-clamp-2 text-xs text-slate-500">{product.description}</p>

        <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
          <span>Seller: {product.seller?.name || 'Verified Seller'}</span>
          <span className={product.stock > 0 ? 'text-emerald-600 font-medium' : 'text-red-600 font-medium'}>
            {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
          </span>
        </div>

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-3 mt-4">
          <span className="text-lg font-bold text-slate-900">{formatCurrency(product.price)}</span>

          <div className="flex items-center gap-1.5">
            {canEditOrDelete && (
              <>
                <Link
                  to={`/products/${product._id}/edit`}
                  className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 hover:text-indigo-600"
                  title="Edit product"
                >
                  <Edit3 className="h-4 w-4" />
                </Link>
                {onDelete && (
                  <button
                    onClick={() => onDelete(product._id)}
                    className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-red-50 hover:text-red-600"
                    title="Delete product"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </>
            )}

            <button
              onClick={handleAddToCart}
              disabled={!isInCart && product.stock < 1}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-white transition disabled:cursor-not-allowed disabled:bg-slate-300 ${
                isInCart
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'bg-indigo-600 hover:bg-indigo-700'
              }`}
            >
              {isInCart ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Added to Cart
                </>
              ) : (
                <>
                  <ShoppingCart className="h-3.5 w-3.5" />
                  Add
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

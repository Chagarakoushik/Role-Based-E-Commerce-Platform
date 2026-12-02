import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Heart, ShoppingCart, Store } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { formatCurrency } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { addToCart, toggleWishlist, wishlistIds, cartProductIds } = useStore();

  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get(`/products/${id}`)
      .then((res) => setProduct(res.data.product))
      .catch((err) => {
        toast.error(err.response?.data?.message || 'Product not found');
        navigate('/');
      })
      .finally(() => setLoading(false));
  }, [id, navigate]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
      </div>
    );
  }

  if (!product) return null;

  const isWishlisted = wishlistIds.has(product._id);
  const isInCart = cartProductIds.has(product._id);

  const handleAdd = async () => {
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
      await addToCart(product._id, quantity);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add to cart');
    }
  };

  const handleWishlist = async () => {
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
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to="/"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Catalog
      </Link>

      <div className="grid grid-cols-1 gap-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm md:grid-cols-2 md:p-8">
        <div className="overflow-hidden rounded-2xl bg-slate-100">
          <img
            src={product.imageUrl}
            alt={product.name}
            className="h-full max-h-[440px] w-full object-cover"
          />
        </div>

        <div className="flex flex-col">
          <span className="inline-block w-fit rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            {product.category}
          </span>
          <h1 className="mt-3 text-2xl font-bold text-slate-900 sm:text-3xl">{product.name}</h1>

          <div className="mt-2 flex items-center gap-2 text-sm text-slate-500">
            <Store className="h-4 w-4" />
            <span>Sold by {product.seller?.name || 'Verified Seller'}</span>
          </div>

          <p className="mt-5 text-3xl font-extrabold text-slate-900">
            {formatCurrency(product.price)}
          </p>

          <p className="mt-4 text-sm leading-relaxed text-slate-600">{product.description}</p>

          <div className="mt-5 text-sm">
            <span className="font-medium text-slate-700">Availability: </span>
            <span className={product.stock > 0 ? 'font-semibold text-emerald-600' : 'font-semibold text-red-600'}>
              {product.stock > 0 ? `${product.stock} units in stock` : 'Out of stock'}
            </span>
          </div>

          <div className="mt-auto flex flex-wrap items-center gap-3 pt-6">
            <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="px-3.5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-200"
              >
                -
              </button>
              <span className="min-w-10 text-center text-sm font-semibold">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(product.stock || 1, q + 1))}
                className="px-3.5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-200"
              >
                +
              </button>
            </div>

            <button
              onClick={handleAdd}
              disabled={!isInCart && product.stock < 1}
              className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white transition disabled:bg-slate-300 ${
                isInCart
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'bg-indigo-600 hover:bg-indigo-700'
              }`}
            >
              {isInCart ? (
                <>
                  <Check className="h-4 w-4" />
                  Added to Cart
                </>
              ) : (
                <>
                  <ShoppingCart className="h-4 w-4" />
                  Add to Cart
                </>
              )}
            </button>

            <button
              onClick={handleWishlist}
              className={`rounded-xl border p-3 transition ${
                isWishlisted
                  ? 'border-rose-200 bg-rose-50 text-rose-600'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
              title="Toggle Wishlist"
            >
              <Heart className={`h-5 w-5 ${isWishlisted ? 'fill-current' : ''}`} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

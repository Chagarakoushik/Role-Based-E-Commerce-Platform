import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CreditCard, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { formatCurrency } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { initiateRazorpayCheckout } from '../utils/razorpay';

export default function CartPage() {
  const { user } = useAuth();
  const { cart, updateCartQuantity, removeFromCart, clearCartLocal } = useStore();
  const navigate = useNavigate();

  const [shippingAddress, setShippingAddress] = useState({
    fullName: '',
    phone: '',
    street: '',
    city: '',
    state: '',
    postalCode: '',
  });
  const [processing, setProcessing] = useState(false);

  const handleQtyChange = async (productId, nextQty) => {
    try {
      await updateCartQuantity(productId, nextQty);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update quantity');
    }
  };

  const handleAddressChange = (e) => {
    const { name, value } = e.target;
    setShippingAddress((prev) => ({ ...prev, [name]: value }));
  };

  const handleProceedToPay = async (e) => {
    e.preventDefault();
    setProcessing(true);
    await initiateRazorpayCheckout({
      user,
      shippingAddress,
      onVerifiedSuccess: () => {
        clearCartLocal();
        toast.success('Payment verified! Order placed successfully.');
        setProcessing(false);
        navigate('/orders');
      },
      onError: (message) => {
        toast.error(message);
        setProcessing(false);
      },
    });
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="mb-6 text-2xl font-bold text-slate-900">Shopping Cart</h1>

      {cart.items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white py-16 text-center">
          <ShoppingBag className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-base font-semibold text-slate-800">Your cart is empty</p>
          <p className="mt-1 text-sm text-slate-500">Add products from the store to get started.</p>
          <Link
            to="/"
            className="mt-5 inline-block rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Browse Products
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          {/* Cart Items */}
          <div className="space-y-4 lg:col-span-2">
            {cart.items.map(({ product, quantity }) => (
              <div
                key={product._id}
                className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center"
              >
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  className="h-24 w-24 rounded-xl bg-slate-100 object-cover"
                />
                <div className="flex-1">
                  <Link
                    to={`/products/${product._id}`}
                    className="font-semibold text-slate-900 hover:text-indigo-600"
                  >
                    {product.name}
                  </Link>
                  <p className="text-xs text-slate-500">{product.category}</p>
                  <p className="mt-1 font-bold text-slate-900">{formatCurrency(product.price)}</p>
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50">
                    <button
                      type="button"
                      onClick={() => handleQtyChange(product._id, quantity - 1)}
                      className="p-2 text-slate-600 hover:bg-slate-200"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="min-w-9 text-center text-sm font-semibold">{quantity}</span>
                    <button
                      type="button"
                      onClick={() => handleQtyChange(product._id, quantity + 1)}
                      disabled={quantity >= product.stock}
                      className="p-2 text-slate-600 hover:bg-slate-200 disabled:opacity-40"
                      aria-label="Increase quantity"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <p className="min-w-20 text-right text-sm font-bold text-slate-900">
                    {formatCurrency(product.price * quantity)}
                  </p>

                  <button
                    type="button"
                    onClick={() => removeFromCart(product._id)}
                    className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    title="Remove item"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Summary & Shipping Form */}
          <form
            onSubmit={handleProceedToPay}
            className="h-fit rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <h2 className="text-lg font-bold text-slate-900">Shipping & Checkout</h2>

            <div className="mt-4 space-y-3">
              <input
                name="fullName"
                required
                placeholder="Full Name"
                value={shippingAddress.fullName}
                onChange={handleAddressChange}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
              <input
                name="phone"
                required
                placeholder="Phone Number"
                value={shippingAddress.phone}
                onChange={handleAddressChange}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
              <input
                name="street"
                required
                placeholder="Street Address"
                value={shippingAddress.street}
                onChange={handleAddressChange}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  name="city"
                  required
                  placeholder="City"
                  value={shippingAddress.city}
                  onChange={handleAddressChange}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
                <input
                  name="state"
                  required
                  placeholder="State"
                  value={shippingAddress.state}
                  onChange={handleAddressChange}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <input
                name="postalCode"
                required
                placeholder="Postal / PIN Code"
                value={shippingAddress.postalCode}
                onChange={handleAddressChange}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Items ({cart.totalItems})</span>
                <span>{formatCurrency(cart.subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Shipping</span>
                <span className="font-medium text-emerald-600">Free</span>
              </div>
              <div className="flex justify-between border-t border-slate-100 pt-2 text-base font-bold text-slate-900">
                <span>Total</span>
                <span>{formatCurrency(cart.subtotal)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={processing}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
            >
              <CreditCard className="h-4 w-4" />
              {processing ? 'Starting Payment...' : 'Pay with Razorpay (Test Mode)'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

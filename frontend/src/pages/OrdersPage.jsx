import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { formatCurrency } from '../api/client';

const STATUS_STYLES = {
  placed: 'bg-blue-100 text-blue-700',
  processing: 'bg-amber-100 text-amber-800',
  shipped: 'bg-indigo-100 text-indigo-700',
  delivered: 'bg-emerald-100 text-emerald-700',
  cancelled: 'bg-red-100 text-red-700',
};

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/orders/my-orders')
      .then((res) => setOrders(res.data.orders || []))
      .catch((err) => toast.error(err.response?.data?.message || 'Failed to load orders'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Order History</h1>
          <p className="text-sm text-slate-500">Track your verified purchases and delivery status.</p>
        </div>
        <Link
          to="/"
          className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Shop More
        </Link>
      </div>

      {orders.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white py-16 text-center">
          <Package className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-base font-semibold text-slate-800">No orders yet</p>
          <p className="mt-1 text-sm text-slate-500">
            Once you complete checkout, your orders will appear here.
          </p>
          <Link
            to="/"
            className="mt-5 inline-block rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {orders.map((order) => (
            <div
              key={order._id}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50 px-5 py-3.5 text-xs text-slate-600">
                <div className="flex flex-wrap items-center gap-4">
                  <span>
                    <strong className="text-slate-800">Order ID:</strong> #{order._id.slice(-8).toUpperCase()}
                  </span>
                  <span>
                    <strong className="text-slate-800">Date:</strong>{' '}
                    {new Date(order.createdAt).toLocaleDateString()}
                  </span>
                  <span>
                    <strong className="text-slate-800">Payment:</strong> {order.razorpayPaymentId}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${
                      STATUS_STYLES[order.status] || 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {order.status}
                  </span>
                  <span className="text-sm font-bold text-slate-900">
                    {formatCurrency(order.totalAmount)}
                  </span>
                </div>
              </div>

              <div className="divide-y divide-slate-100 p-5">
                {order.items.map((item, idx) => (
                  <div key={`${item.product}-${idx}`} className="flex items-center gap-4 py-3 first:pt-0 last:pb-0">
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-16 w-16 rounded-xl bg-slate-100 object-cover"
                    />
                    <div className="flex-1">
                      <p className="font-semibold text-slate-900">{item.name}</p>
                      <p className="text-xs text-slate-500">
                        Qty: {item.quantity} × {formatCurrency(item.price)}
                      </p>
                    </div>
                    <p className="text-sm font-bold text-slate-900">
                      {formatCurrency(item.price * item.quantity)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

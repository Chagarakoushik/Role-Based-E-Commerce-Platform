import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Receipt, Search, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { formatCurrency } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function TransactionsPage() {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState([]);
  const [summary, setSummary] = useState({
    totalCount: 0,
    paidCount: 0,
    failedCount: 0,
    totalVolume: 0,
  });
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchTransactions = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (statusFilter !== 'all') params.status = statusFilter;
      if (appliedSearch) params.search = appliedSearch;

      const { data } = await api.get('/transactions', { params });
      setTransactions(data.transactions || []);
      setSummary(
        data.summary || {
          totalCount: 0,
          paidCount: 0,
          failedCount: 0,
          totalVolume: 0,
        }
      );
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load transaction history');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, appliedSearch]);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setAppliedSearch(search.trim());
  };

  const volumeLabel =
    user?.role === 'admin'
      ? 'Total Platform Volume'
      : user?.role === 'sales'
        ? 'Your Sales Volume'
        : 'Total Paid';

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Transaction History</h1>
          <p className="text-sm text-slate-500">
            {user?.role === 'admin'
              ? 'All verified and failed Razorpay payment transactions across the platform.'
              : user?.role === 'sales'
                ? 'Payment transactions containing your products.'
                : 'Your Razorpay payment receipts and transaction attempts.'}
          </p>
        </div>
        <Link
          to="/orders"
          className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          View Orders
        </Link>
      </div>

      {/* Summary Cards */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Total Transactions
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900">{summary.totalCount}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Successful Payments
          </p>
          <p className="mt-2 text-2xl font-bold text-emerald-600">{summary.paidCount}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Failed Attempts
          </p>
          <p className="mt-2 text-2xl font-bold text-rose-600">{summary.failedCount}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            {volumeLabel}
          </p>
          <p className="mt-2 text-2xl font-bold text-indigo-600">
            {formatCurrency(summary.totalVolume)}
          </p>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <form onSubmit={handleSearchSubmit} className="flex flex-1 gap-2 sm:max-w-md">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Payment ID or Razorpay Order ID..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Search
          </button>
        </form>

        <div className="flex items-center gap-2">
          {['all', 'paid', 'failed'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                statusFilter === st
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex min-h-[40vh] items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
        </div>
      ) : transactions.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white py-16 text-center">
          <Receipt className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-base font-semibold text-slate-800">No transactions found</p>
          <p className="mt-1 text-sm text-slate-500">
            Completed or attempted Razorpay payments will appear here.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Date</th>
                <th className="px-5 py-3.5">Payment ID</th>
                <th className="px-5 py-3.5">Razorpay Order ID</th>
                {(user?.role === 'admin' || user?.role === 'sales') && (
                  <th className="px-5 py-3.5">Customer</th>
                )}
                <th className="px-5 py-3.5">Order</th>
                <th className="px-5 py-3.5">Amount</th>
                <th className="px-5 py-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {transactions.map((tx) => (
                <tr key={tx._id} className="hover:bg-slate-50">
                  <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-600">
                    {new Date(tx.createdAt).toLocaleString()}
                  </td>
                  <td className="px-5 py-3.5 font-mono text-xs font-semibold text-slate-800">
                    {tx.razorpayPaymentId || '—'}
                  </td>
                  <td className="px-5 py-3.5 font-mono text-xs text-slate-600">
                    {tx.razorpayOrderId}
                  </td>
                  {(user?.role === 'admin' || user?.role === 'sales') && (
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-slate-900">{tx.user?.name || 'Unknown'}</p>
                      <p className="text-xs text-slate-500">{tx.user?.email}</p>
                    </td>
                  )}
                  <td className="px-5 py-3.5 text-xs text-slate-600">
                    {tx.orderId ? `#${tx.orderId.slice(-8).toUpperCase()}` : 'Not created'}
                  </td>
                  <td className="px-5 py-3.5 font-bold text-slate-900">
                    {formatCurrency(tx.amount)}
                  </td>
                  <td className="px-5 py-3.5">
                    {tx.status === 'paid' ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Paid
                      </span>
                    ) : (
                      <span
                        className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-1 text-xs font-semibold text-rose-700"
                        title={tx.failureReason || 'Failed'}
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Failed
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

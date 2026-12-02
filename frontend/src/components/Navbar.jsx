import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  PlusCircle,
  Receipt,
  ShoppingBag,
  ShoppingCart,
  Store,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';

const ROLE_LABELS = {
  admin: { label: 'Admin', badge: 'bg-purple-100 text-purple-700 border-purple-200' },
  sales: { label: 'Sales Person', badge: 'bg-amber-100 text-amber-800 border-amber-200' },
  user: { label: 'Customer', badge: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
};

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const { cart, wishlist } = useStore();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const canManageProducts = user && (user.role === 'admin' || user.role === 'sales');
  const roleInfo = user ? ROLE_LABELS[user.role] || ROLE_LABELS.user : null;

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/login');
  };

  const navLinkClass = ({ isActive }) =>
    `inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
      isActive
        ? 'bg-indigo-50 text-indigo-700'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5 text-lg font-bold text-slate-900">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
            <ShoppingBag className="h-5 w-5" />
          </span>
          <span>RoleCart</span>
        </Link>

        {/* Desktop navigation */}
        <nav className="hidden items-center gap-1 md:flex">
          <NavLink to="/" className={navLinkClass} end>
            <Store className="h-4 w-4" />
            Shop
          </NavLink>

          {canManageProducts && (
            <NavLink to="/products/new" className={navLinkClass}>
              <PlusCircle className="h-4 w-4" />
              Add Product
            </NavLink>
          )}

          {user?.role === 'sales' && (
            <NavLink to="/seller/dashboard" className={navLinkClass}>
              <LayoutDashboard className="h-4 w-4" />
              Seller Hub
            </NavLink>
          )}

          {user?.role === 'admin' && (
            <NavLink to="/admin/dashboard" className={navLinkClass}>
              <LayoutDashboard className="h-4 w-4" />
              Admin Panel
            </NavLink>
          )}

          {isAuthenticated && (
            <>
              <NavLink to="/orders" className={navLinkClass}>
                <Package className="h-4 w-4" />
                Orders
              </NavLink>
              <NavLink to="/transactions" className={navLinkClass}>
                <Receipt className="h-4 w-4" />
                Transactions
              </NavLink>
            </>
          )}
        </nav>

        {/* Right actions */}
        <div className="hidden items-center gap-3 md:flex">
          {isAuthenticated ? (
            <>
              <Link
                to="/wishlist"
                className="relative rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 hover:text-rose-600"
                title="Wishlist"
              >
                <Heart className="h-5 w-5" />
                {wishlist.length > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                    {wishlist.length}
                  </span>
                )}
              </Link>

              <Link
                to="/cart"
                className="relative rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 hover:text-indigo-600"
                title="Cart"
              >
                <ShoppingCart className="h-5 w-5" />
                {cart.totalItems > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-indigo-600 px-1 text-[10px] font-bold text-white">
                    {cart.totalItems}
                  </span>
                )}
              </Link>

              <div className="flex items-center gap-2 border-l border-slate-200 pl-3">
                <div className="text-right">
                  <p className="text-xs font-semibold text-slate-800">{user.name}</p>
                  <span
                    className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold ${roleInfo.badge}`}
                  >
                    {roleInfo.label}
                  </span>
                </div>
                <button
                  onClick={handleLogout}
                  className="rounded-lg p-2 text-slate-500 transition hover:bg-red-50 hover:text-red-600"
                  title="Logout"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700"
              >
                Register
              </Link>
            </div>
          )}
        </div>

        {/* Mobile menu toggle */}
        <div className="flex items-center gap-2 md:hidden">
          {isAuthenticated && (
            <Link to="/cart" className="relative p-2 text-slate-700">
              <ShoppingCart className="h-5 w-5" />
              {cart.totalItems > 0 && (
                <span className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-indigo-600 px-1 text-[10px] font-bold text-white">
                  {cart.totalItems}
                </span>
              )}
            </Link>
          )}
          <button
            onClick={() => setMobileOpen((prev) => !prev)}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            <NavLink to="/" className={navLinkClass} onClick={() => setMobileOpen(false)} end>
              <Store className="h-4 w-4" />
              Shop
            </NavLink>
            {canManageProducts && (
              <NavLink
                to="/products/new"
                className={navLinkClass}
                onClick={() => setMobileOpen(false)}
              >
                <PlusCircle className="h-4 w-4" />
                Add Product
              </NavLink>
            )}
            {user?.role === 'sales' && (
              <NavLink
                to="/seller/dashboard"
                className={navLinkClass}
                onClick={() => setMobileOpen(false)}
              >
                <LayoutDashboard className="h-4 w-4" />
                Seller Hub
              </NavLink>
            )}
            {user?.role === 'admin' && (
              <NavLink
                to="/admin/dashboard"
                className={navLinkClass}
                onClick={() => setMobileOpen(false)}
              >
                <LayoutDashboard className="h-4 w-4" />
                Admin Panel
              </NavLink>
            )}
            {isAuthenticated ? (
              <>
                <NavLink
                  to="/wishlist"
                  className={navLinkClass}
                  onClick={() => setMobileOpen(false)}
                >
                  <Heart className="h-4 w-4" />
                  Wishlist ({wishlist.length})
                </NavLink>
                <NavLink
                  to="/orders"
                  className={navLinkClass}
                  onClick={() => setMobileOpen(false)}
                >
                  <Package className="h-4 w-4" />
                  Orders
                </NavLink>
                <NavLink
                  to="/transactions"
                  className={navLinkClass}
                  onClick={() => setMobileOpen(false)}
                >
                  <Receipt className="h-4 w-4" />
                  Transactions
                </NavLink>
                <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-3">
                  <div className="flex items-center gap-2">
                    <UserIcon className="h-4 w-4 text-slate-400" />
                    <span className="text-sm font-medium text-slate-800">{user.name}</span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${roleInfo.badge}`}
                    >
                      {roleInfo.label}
                    </span>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Logout
                  </button>
                </div>
              </>
            ) : (
              <div className="mt-2 flex gap-2 border-t border-slate-100 pt-3">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 rounded-lg border border-slate-200 py-2 text-center text-sm font-medium text-slate-700"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 rounded-lg bg-indigo-600 py-2 text-center text-sm font-medium text-white"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

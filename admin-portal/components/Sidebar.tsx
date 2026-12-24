'use client';

import { useState, useEffect, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase';
import logger from '@/lib/logger';

interface NavItem {
  href: string;
  label: string;
  icon: ReactNode;
}

function isNavActive(itemHref: string, pathname: string): boolean {
  if (itemHref === '/dashboard') return pathname === '/dashboard';
  return pathname === itemHref || pathname.startsWith(`${itemHref}/`);
}

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [signOutLoading, setSignOutLoading] = useState(false);

  useEffect(() => {
    if (window.innerWidth < 1024) setIsCollapsed(true);
  }, []);

  const NAV_ITEMS: NavItem[] = [
    {
      href: '/dashboard',
      label: 'Dashboard',
      icon: (
        <svg viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5 flex-shrink-0">
          <path fillRule="evenodd" d="M4.25 2A2.25 2.25 0 0 0 2 4.25v2.5A2.25 2.25 0 0 0 4.25 9h2.5A2.25 2.25 0 0 0 9 6.75v-2.5A2.25 2.25 0 0 0 6.75 2h-2.5Zm0 9A2.25 2.25 0 0 0 2 13.25v2.5A2.25 2.25 0 0 0 4.25 18h2.5A2.25 2.25 0 0 0 9 15.75v-2.5A2.25 2.25 0 0 0 6.75 11h-2.5Zm6.5-9A2.25 2.25 0 0 0 8.5 4.25v2.5A2.25 2.25 0 0 0 10.75 9h2.5A2.25 2.25 0 0 0 15.5 6.75v-2.5A2.25 2.25 0 0 0 13.25 2h-2.5Zm0 9a2.25 2.25 0 0 0-2.25 2.25v2.5a2.25 2.25 0 0 0 2.25 2.25h2.5a2.25 2.25 0 0 0 2.25-2.25v-2.5a2.25 2.25 0 0 0-2.25-2.25h-2.5Z" clipRule="evenodd" />
        </svg>
      ),
    },
    {
      href: '/boutiques',
      label: 'Boutiques',
      icon: (
        <svg viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5 flex-shrink-0">
          <path d="M2.879 7.121A3 3 0 0 0 7.5 6.66a2.997 2.997 0 0 0 2.5 1.34 2.997 2.997 0 0 0 2.5-1.34 3 3 0 0 0 4.621.461L15.5 4H4.5L2.879 7.121ZM17 9.167a4.5 4.5 0 0 1-2.649-.826A4.48 4.48 0 0 1 12.5 9a4.48 4.48 0 0 1-1.851-1.659 4.497 4.497 0 0 1-5.298 0A4.5 4.5 0 0 1 3 9.167V17a1 1 0 0 0 1 1h4v-4h4v4h4a1 1 0 0 0 1-1V9.167Z" />
        </svg>
      ),
    },
    {
      href: '/vendors',
      label: 'Vendors',
      icon: (
        <svg viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5 flex-shrink-0">
          <path fillRule="evenodd" d="M6 3.75A2.75 2.75 0 0 1 8.75 1h2.5A2.75 2.75 0 0 1 14 3.75v.443c.572.055 1.14.122 1.706.2C17.053 4.582 18 5.75 18 7.07v3.469c0 1.126-.694 2.191-1.83 2.54-1.952.599-4.024.921-6.17.921s-4.218-.322-6.17-.921C2.694 12.73 2 11.665 2 10.539V7.07c0-1.32.947-2.489 2.294-2.676A41.047 41.047 0 0 1 6 4.193V3.75Zm6.5 0v.325a41.622 41.622 0 0 0-5 0V3.75c0-.69.56-1.25 1.25-1.25h2.5c.69 0 1.25.56 1.25 1.25ZM10 10a1 1 0 0 0-1 1v.01a1 1 0 0 0 1 1h.01a1 1 0 0 0 1-1V11a1 1 0 0 0-1-1H10Z" clipRule="evenodd" />
          <path d="M3 15.055v-.684c.261.08.527.155.798.224C5.482 15.036 7.711 15.4 10 15.4c2.29 0 4.518-.364 6.202-.805.27-.07.537-.144.798-.224v.684c0 1.347-.985 2.53-2.362 2.686a41.454 41.454 0 0 1-8.276 0C3.985 17.585 3 16.402 3 15.055Z" />
        </svg>
      ),
    },
    {
      href: '/users',
      label: 'Users',
      icon: (
        <svg viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5 flex-shrink-0">
          <path d="M7 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM14.5 9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM1.615 16.428a1.224 1.224 0 0 1-.569-1.175 6.002 6.002 0 0 1 11.908 0c.058.467-.172.92-.57 1.174A9.953 9.953 0 0 1 7 17a9.953 9.953 0 0 1-5.385-1.572ZM14.5 16h-.106c.07-.297.088-.611.048-.933a7.47 7.47 0 0 0-1.588-3.755 4.502 4.502 0 0 1 5.874 2.636.818.818 0 0 1-.36.98A7.465 7.465 0 0 1 14.5 16Z" />
        </svg>
      ),
    },
    {
      href: '/reviews',
      label: 'Reviews',
      icon: (
        <svg viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5 flex-shrink-0">
          <path fillRule="evenodd" d="M10.868 2.884c-.321-.772-1.415-.772-1.736 0l-1.83 4.401-4.753.381c-.833.067-1.171 1.107-.536 1.651l3.62 3.102-1.106 4.637c-.194.813.691 1.456 1.405 1.02L10 15.591l4.069 2.485c.713.436 1.598-.207 1.404-1.02l-1.106-4.637 3.62-3.102c.635-.544.297-1.584-.536-1.65l-4.752-.382-1.831-4.401Z" clipRule="evenodd" />
        </svg>
      ),
    },
    {
      href: '/most-liked',
      label: 'Most Liked',
      icon: (
        <svg viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5 flex-shrink-0">
          <path d="m9.653 16.915-.005-.003-.019-.01a20.759 20.759 0 0 1-1.162-.682 22.045 22.045 0 0 1-2.582-1.9C4.045 12.733 2 10.352 2 7.5a4.5 4.5 0 0 1 8-2.828A4.5 4.5 0 0 1 18 7.5c0 2.852-2.044 5.233-3.885 6.82a22.049 22.049 0 0 1-3.744 2.582l-.019.01-.005.003h-.002a.739.739 0 0 1-.69.001l-.002-.001Z" />
        </svg>
      ),
    },
    {
      href: '/categories',
      label: 'Categories',
      icon: (
        <svg viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5 flex-shrink-0">
          <path fillRule="evenodd" d="M5.5 3A2.5 2.5 0 0 0 3 5.5v2.879a2.5 2.5 0 0 0 .732 1.767l6.5 6.5a2.5 2.5 0 0 0 3.536 0l2.878-2.878a2.5 2.5 0 0 0 0-3.536l-6.5-6.5A2.5 2.5 0 0 0 8.38 3H5.5ZM6 7a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z" clipRule="evenodd" />
        </svg>
      ),
    },
    {
      href: '/promo-codes',
      label: 'Promo Codes',
      icon: (
        <svg viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5 flex-shrink-0">
          <path fillRule="evenodd" d="M1 6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v3a1 1 0 0 1-1 1 1 1 0 1 0 0 2 1 1 0 0 1 1 1v3a3 3 0 0 1-3 3H4a3 3 0 0 1-3-3v-3a1 1 0 0 1 1-1 1 1 0 1 0 0-2 1 1 0 0 1-1-1V6Z" clipRule="evenodd" />
        </svg>
      ),
    },
    {
      href: '/admin-it',
      label: 'AdminIT',
      icon: (
        <svg viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5 flex-shrink-0">
          <path fillRule="evenodd" d="M8.5 3.528v4.644c0 .729-.29 1.428-.805 1.944l-1.217 1.216a8.75 8.75 0 0 1 3.55.621l.502.201a7.25 7.25 0 0 0 4.178.365l-2.403-2.403a2.75 2.75 0 0 1-.805-1.944V3.528a40.205 40.205 0 0 0-3 0Zm4.5.084.19.015a.75.75 0 1 0 .12-1.495 41.364 41.364 0 0 0-6.62 0 .75.75 0 0 0 .12 1.495L7 3.612v4.56c0 .331-.132.649-.366.883L2.6 13.09c-1.496 1.496-.817 4.15 1.403 4.475C5.961 17.851 7.963 18 10 18s4.039-.149 5.997-.436c2.22-.325 2.9-2.979 1.403-4.475l-4.034-4.034A1.25 1.25 0 0 1 13 8.172v-4.56Z" clipRule="evenodd" />
        </svg>
      ),
    },
  ];

  async function handleSignOut() {
    setSignOutLoading(true);
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        logger.error('Sidebar: signOut failed', error);
        setSignOutLoading(false);
        return;
      }
      router.push('/login');
    } catch (err) {
      logger.error('Sidebar: unexpected error during sign out', err);
      setSignOutLoading(false);
    }
  }

  return (
    <aside
      className={`flex flex-col flex-shrink-0 h-full bg-white border-r border-gray-100 transition-all duration-200 overflow-hidden ${
        isCollapsed ? 'w-16' : 'w-60'
      }`}
    >
      {/* Brand + toggle */}
      <div
        className={`flex items-center h-16 px-4 border-b border-gray-100 flex-shrink-0 ${
          isCollapsed ? 'justify-center' : 'justify-between'
        }`}
      >
        {!isCollapsed && (
          <span className="text-sm font-light tracking-[0.15em] text-gray-800 uppercase whitespace-nowrap">
            Bridee <span className="text-[#C9A96E]">Admin</span>
          </span>
        )}
        <button
          onClick={() => setIsCollapsed((c) => !c)}
          aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition flex-shrink-0"
        >
          {isCollapsed ? (
            <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
              <path fillRule="evenodd" d="M8.22 5.22a.75.75 0 0 1 1.06 0l4.25 4.25a.75.75 0 0 1 0 1.06l-4.25 4.25a.75.75 0 0 1-1.06-1.06L11.94 10 8.22 6.28a.75.75 0 0 1 0-1.06Z" clipRule="evenodd" />
            </svg>
          ) : (
            <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
              <path fillRule="evenodd" d="M11.78 5.22a.75.75 0 0 1 0 1.06L8.06 10l3.72 3.72a.75.75 0 1 1-1.06 1.06l-4.25-4.25a.75.75 0 0 1 0-1.06l4.25-4.25a.75.75 0 0 1 1.06 0Z" clipRule="evenodd" />
            </svg>
          )}
        </button>
      </div>

      {/* Nav items */}
      <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-0.5">
        {NAV_ITEMS.map((item) => {
          const active = isNavActive(item.href, pathname);
          return (
            <Link
              key={item.href}
              href={item.href}
              title={isCollapsed ? item.label : undefined}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition ${
                isCollapsed ? 'justify-center' : ''
              } ${
                active
                  ? 'bg-[#C9A96E]/10 text-[#C9A96E] font-medium'
                  : 'text-gray-500 hover:bg-gray-50 hover:text-gray-800'
              }`}
            >
              {item.icon}
              {!isCollapsed && <span className="flex-1">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Sign out */}
      <div className="px-2 py-4 border-t border-gray-100 flex-shrink-0">
        <button
          onClick={handleSignOut}
          disabled={signOutLoading}
          title={isCollapsed ? 'Sign Out' : undefined}
          className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm w-full text-gray-400 hover:bg-red-50 hover:text-red-400 transition disabled:opacity-50 ${
            isCollapsed ? 'justify-center' : ''
          }`}
        >
          <svg viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5 flex-shrink-0">
            <path fillRule="evenodd" d="M3 4.25A2.25 2.25 0 0 1 5.25 2h5.5A2.25 2.25 0 0 1 13 4.25v2a.75.75 0 0 1-1.5 0v-2a.75.75 0 0 0-.75-.75h-5.5a.75.75 0 0 0-.75.75v11.5c0 .414.336.75.75.75h5.5a.75.75 0 0 0 .75-.75v-2a.75.75 0 0 1 1.5 0v2A2.25 2.25 0 0 1 10.75 18h-5.5A2.25 2.25 0 0 1 3 15.75V4.25Z" clipRule="evenodd" />
            <path fillRule="evenodd" d="M19 10a.75.75 0 0 0-.75-.75H8.704l1.048-.943a.75.75 0 1 0-1.004-1.114l-2.5 2.25a.75.75 0 0 0 0 1.114l2.5 2.25a.75.75 0 1 0 1.004-1.114l-1.048-.943h9.546A.75.75 0 0 0 19 10Z" clipRule="evenodd" />
          </svg>
          {!isCollapsed && (
            <span>{signOutLoading ? 'Signing out…' : 'Log Out'}</span>
          )}
        </button>
      </div>
    </aside>
  );
}

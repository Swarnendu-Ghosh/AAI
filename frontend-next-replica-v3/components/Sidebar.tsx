'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function Sidebar() {
  const pathname = usePathname();
  const [userName, setUserName] = useState('AAI Super Admin');
  const [avatar, setAvatar] = useState(
    'https://lh3.googleusercontent.com/aida-public/AB6AXuA2GesO-YP3f1uzTyVSdDUVpTEQxwdDpd6APuZ5Pg-4I9-r_TTny1j4oiP3R4pKdldmFGyU-IAGdNzHrgTHSGJQdbQh1b1SKxNKdg14pUdaRUHI3XwkWXFDlOMyT5rAAZ8PL1WmbIpc6CciQyHFBwqmHBPgi6Rl5MWmiJgaYdirFOKPsiW5Y1CbLLC_BbaKg3mexsmf-yiP9C-8rjbthogxCvLVivtGoUY5O3fvSSn5DC-cVEE5_L5TNft_ccIWXVzSwliR3Uuis8Ds'
  );

  const updateProfile = () => {
    const savedName = localStorage.getItem('user_profile_name');
    const savedAvatar = localStorage.getItem('user_profile_avatar');
    if (savedName) setUserName(savedName);
    if (savedAvatar) setAvatar(savedAvatar);
  };

  useEffect(() => {
    updateProfile();
    window.addEventListener('user-profile-updated', updateProfile);
    return () => {
      window.removeEventListener('user-profile-updated', updateProfile);
    };
  }, []);

  const navItems = [
    { name: 'Dashboard', href: '/admin/dashboard', icon: 'dashboard' },
    { name: 'Terminals', href: '/admin/terminals', icon: 'domain' },
    { name: 'Incidents', href: '/admin/incidents/active', icon: 'warning' },
    { name: 'Analytics', href: '/admin/analytics', icon: 'bar_chart' },
    { name: 'Users', href: '/admin/users', icon: 'group' },
    { name: 'Audit Logs', href: '/admin/audit-logs', icon: 'history' },
    { name: 'Settings', href: '/admin/settings', icon: 'settings' },
  ];

  return (
    <aside className="h-screen w-[240px] fixed left-0 top-0 bg-surface dark:bg-on-background border-r border-outline-variant dark:border-outline z-50 flex flex-col p-stack-md transition-all duration-300">
      {/* Brand Logo */}
      <div className="flex items-center gap-3 px-2 py-4 mb-8">
        <span className="material-symbols-outlined text-primary text-3xl" style={{ fontVariationSettings: "'FILL' 1" }}>
          account_balance
        </span>
        <div className="flex flex-col">
          <span className="text-title-lg font-headline-md font-bold text-primary leading-tight">AAI SMART</span>
          <span className="text-[10px] font-label-md text-on-surface-variant tracking-widest uppercase">
            Washroom Admin
          </span>
        </div>
      </div>

      {/* Profile Section */}
      <Link
        href="/admin/profile"
        className="bg-surface-container-low dark:bg-surface-container-highest rounded-xl p-3 mb-6 flex items-center gap-3 border border-outline-variant/30 hover:bg-surface-container-high dark:hover:bg-surface-container-highest/80 transition-colors group cursor-pointer"
      >
        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold overflow-hidden">
          <img
            alt="Admin Avatar"
            className="w-full h-full object-cover"
            src={avatar}
          />
        </div>
        <div className="overflow-hidden flex-1">
          <p className="text-body-sm font-bold truncate group-hover:text-primary transition-colors">{userName}</p>
          <p className="text-[11px] text-on-surface-variant flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-secondary inline-block"></span> Active
          </p>
        </div>
      </Link>

      {/* Nav Items */}
      <nav className="flex-1 space-y-1 overflow-y-auto custom-scrollbar">
        {navItems.map((item) => {
          const isActive = pathname.startsWith(item.href);
          return (
            <Link
              key={item.name}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-3 rounded-lg transition-all duration-200 group ${
                isActive
                  ? 'bg-secondary-container dark:bg-secondary-fixed-dim text-on-secondary-container dark:text-on-secondary-fixed font-bold'
                  : 'text-on-surface-variant dark:text-surface-variant hover:bg-surface-variant dark:hover:bg-surface-container-high'
              }`}
            >
              <span
                className="material-symbols-outlined"
                style={{ fontVariationSettings: isActive ? "'FILL' 1" : undefined }}
              >
                {item.icon}
              </span>
              <span className="text-body-md">{item.name}</span>
            </Link>
          );
        })}
      </nav>

      {/* Logout */}
      <div className="mt-auto pt-4 border-t border-outline-variant">
        <Link
          href="/"
          className="flex items-center gap-3 px-3 py-3 text-error hover:bg-error-container rounded-lg transition-colors"
        >
          <span className="material-symbols-outlined">logout</span>
          <span className="text-body-md">Logout</span>
        </Link>
      </div>
    </aside>
  );
}

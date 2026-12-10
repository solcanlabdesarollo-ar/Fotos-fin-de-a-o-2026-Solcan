import React from 'react';
import { Camera, Images, User } from 'lucide-react';

export default function BottomNavPill({ activeTab, onChangeTab, myPhotosCount = 0, maxQuota = 10 }) {
  const remaining = Math.max(0, maxQuota - myPhotosCount);

  const items = [
    {
      id: 'upload',
      label: 'Subir',
      icon: Camera,
      badge: remaining > 0 ? String(remaining) : null
    },
    {
      id: 'gallery',
      label: 'Álbum',
      icon: Images,
      badge: null
    },
    {
      id: 'profile',
      label: 'Mis fotos',
      icon: User,
      badge: myPhotosCount > 0 ? String(myPhotosCount) : null
    }
  ];

  return (
    <nav
      aria-label="Navegación principal"
      className="fixed bottom-0 inset-x-0 z-30 pointer-events-none pb-safe px-4 flex justify-center"
    >
      <div className="glass-dock pointer-events-auto rounded-full p-1.5 flex items-center gap-1.5 sm:gap-2">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeTab(item.id)}
              className={`relative flex items-center gap-1.5 px-4 sm:px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold tracking-wide transition-all active:scale-95 ${
                isActive
                  ? 'btn-glass-crimson text-white font-bold'
                  : 'text-stone-300 hover:text-white hover:bg-white/[0.08]'
              }`}
            >
              <Icon className={`w-4 h-4 sm:w-[18px] sm:h-[18px] ${isActive ? 'text-white' : 'text-[#F8E8B8]/80'}`} />
              <span>{item.label}</span>
              {item.badge && (
                <span
                  className={`text-[11px] leading-none px-1.5 py-0.5 rounded-full font-bold ${
                    isActive
                      ? 'bg-[#F8E8B8] text-[#3B060A] shadow-sm'
                      : 'bg-white/12 text-[#F8E8B8] border border-white/15'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

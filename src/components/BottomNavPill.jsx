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
      <div className="pointer-events-auto bg-white/95 backdrop-blur-md border-2 border-[#E6C7C9] shadow-2xl rounded-full px-3 py-2 flex items-center gap-2 sm:gap-3">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeTab(item.id)}
              className={`relative flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all active:scale-95 ${
                isActive
                  ? 'bg-[#8B0D14] text-white shadow-md'
                  : 'text-stone-700 hover:bg-red-50'
              }`}
            >
              <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
              <span>{item.label}</span>
              {item.badge && (
                <span
                  className={`text-xs px-1.5 py-0.2 rounded-full font-extrabold ${
                    isActive
                      ? 'bg-[#D4A843] text-stone-950'
                      : 'bg-stone-200 text-stone-700'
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

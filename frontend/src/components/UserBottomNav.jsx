import {
  IconHome,
  IconShoppingBag,
  IconTools,
  IconUser,
} from "@tabler/icons-react";

export default function UserBottomNav({
  activePage,
  previousPage = "dashboard",
  cartCount = 0,
  onNavigate,
}) {
  const effectiveActive =
    activePage === "detail" ? previousPage : activePage;

  const items = [
    { id: "dashboard", label: "Beranda", Icon: IconHome },
    { id: "explorer", label: "Kategori", Icon: IconTools },
    {
      id: "cart",
      label: "Keranjang",
      Icon: IconShoppingBag,
      badge: cartCount,
    },
    { id: "account", label: "Akun", Icon: IconUser },
  ];

  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E2E7FF]/70 bg-white/95 shadow-[0_-2px_10px_rgba(0,0,0,0.04)] backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-3xl items-center justify-around px-2">
        {items.map(({ id, label, Icon, badge }) => {
          const isActive = effectiveActive === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onNavigate && onNavigate(id)}
              className={`flex h-12 w-16 flex-col items-center justify-center gap-0.5 text-xs transition-colors ${
                isActive
                  ? "font-bold text-[#0EA5E9]"
                  : "text-[#3E4850] hover:text-[#0EA5E9]"
              }`}
            >
              <span className="relative">
                <Icon size={18} />
                {badge > 0 && (
                  <span className="absolute -right-2 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#BB0112] px-1 text-[9px] font-bold text-white">
                    {badge}
                  </span>
                )}
              </span>
              {label}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

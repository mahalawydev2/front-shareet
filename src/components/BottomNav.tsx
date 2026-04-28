import { NavLink, useLocation } from "react-router-dom";
import { Home } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

const BottomNav = () => {
  const location = useLocation();
  const { hasAccess } = useAuth();

  const navItems = [
    { path: "/", icon: Home, label: "الرئيسية", show: true },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-card/95 backdrop-blur-lg">
      <div className="container">
        <div className="flex items-center justify-around py-2">
          {navItems
            .filter((item) => item.show)
            .map((item) => {
              const isActive = location.pathname === item.path;
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={`flex flex-col items-center gap-1 px-4 py-2 transition-colors ${
                    isActive
                      ? "text-primary"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Icon className={`h-6 w-6 ${isActive ? "fill-primary/20" : ""}`} />
                  <span className="text-xs font-medium">{item.label}</span>
                </NavLink>
              );
            })}
        </div>
      </div>
    </nav>
  );
};

export default BottomNav;

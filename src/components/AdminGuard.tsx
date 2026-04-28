import { useAuth, type Permission } from "@/hooks/useAuth";
import Login from "@/pages/Login";
import { Loader2, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";

interface AdminGuardProps {
  children: React.ReactNode;
  requireAdmin?: boolean;
  requiredPermission?: Permission;
}

const AdminGuard = ({ children, requireAdmin = false, requiredPermission }: AdminGuardProps) => {
  const { user, role, loading, hasAccess, isAdmin, hasPermission, signOut } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  const UnauthorizedScreen = ({ message }: { message: string }) => (
    <div className="min-h-screen flex items-center justify-center bg-background" dir="rtl">
      <div className="text-center space-y-4">
        <h1 className="text-2xl font-bold text-foreground">غير مصرح</h1>
        <p className="text-muted-foreground">{message}</p>
        <Button variant="outline" className="gap-2" onClick={signOut}>
          <LogOut className="h-4 w-4" />
          تسجيل الخروج
        </Button>
      </div>
    </div>
  );

  if (requireAdmin && !isAdmin) {
    return <UnauthorizedScreen message="هذه الصفحة مخصصة للأدمن فقط" />;
  }

  if (!hasAccess) {
    return <UnauthorizedScreen message="ليس لديك صلاحية الوصول لهذه الصفحة" />;
  }

  if (requiredPermission && !hasPermission(requiredPermission)) {
    return <UnauthorizedScreen message="ليس لديك صلاحية الوصول لهذا القسم" />;
  }

  return <>{children}</>;
};

export default AdminGuard;

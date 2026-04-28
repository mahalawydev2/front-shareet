import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";
import { ArrowRight, Plus, Trash2, Users, Pencil, Eye, EyeOff } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { type Permission, ALL_PERMISSIONS } from "@/hooks/useAuth";

const UserManager = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [newEmail, setNewEmail] = useState("");
  const [newRole, setNewRole] = useState<"admin" | "moderator">("moderator");
  const [newPassword, setNewPassword] = useState("");
  const [newPermissions, setNewPermissions] = useState<Permission[]>([]);
  const [showPassword, setShowPassword] = useState(false);

  // Edit state
  const [editingUser, setEditingUser] = useState<any>(null);
  const [editRole, setEditRole] = useState<"admin" | "moderator">("moderator");
  const [editPermissions, setEditPermissions] = useState<Permission[]>([]);
  const [editPassword, setEditPassword] = useState("");
  const [showEditPassword, setShowEditPassword] = useState(false);

  const { data: roles, isLoading } = useQuery({
    queryKey: ["user-roles"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("user_roles")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const addUser = useMutation({
    mutationFn: async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("غير مسجل الدخول");

      const response = await supabase.functions.invoke("create-user", {
        body: { email: newEmail, password: newPassword, role: newRole, permissions: newPermissions },
      });

      if (response.error) throw new Error(response.error.message);
      if (response.data?.error) throw new Error(response.data.error);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user-roles"] });
      toast.success("تم إضافة المستخدم بنجاح");
      setNewEmail("");
      setNewPassword("");
      setNewPermissions([]);
    },
    onError: (error: any) => {
      toast.error("فشل: " + error.message);
    },
  });

  const updateRole = useMutation({
    mutationFn: async () => {
      if (!editingUser) return;
      // Update role
      const { error } = await supabase
        .from("user_roles")
        .update({
          role: editRole,
          permissions: editRole === "moderator" ? editPermissions : [],
        })
        .eq("id", editingUser.id);
      if (error) throw error;

      // Update password if provided
      if (editPassword.trim()) {
        const response = await supabase.functions.invoke("create-user", {
          body: { action: "update_password", user_id: editingUser.user_id, password: editPassword },
        });
        if (response.error) throw new Error(response.error.message);
        if (response.data?.error) throw new Error(response.data.error);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user-roles"] });
      toast.success("تم تحديث البيانات");
      setEditingUser(null);
      setEditPassword("");
    },
    onError: (error: any) => {
      toast.error("فشل: " + error.message);
    },
  });

  const removeRole = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("user_roles")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user-roles"] });
      toast.success("تم إزالة الصلاحية");
    },
    onError: (error: any) => {
      toast.error("فشل: " + error.message);
    },
  });

  const openEditDialog = (r: any) => {
    setEditingUser(r);
    setEditRole(r.role);
    setEditPermissions((r.permissions as Permission[]) || []);
    setEditPassword("");
    setShowEditPassword(false);
  };

  return (
    <div className="min-h-screen bg-background p-4" dir="rtl">
      <div className="container max-w-4xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/admin")}>
            <ArrowRight className="h-5 w-5" />
          </Button>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Users className="h-6 w-6" />
            إدارة المستخدمين
          </h1>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">إضافة مشرف جديد</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row gap-3">
              <Input
                placeholder="البريد الإلكتروني"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                dir="ltr"
                className="flex-1"
              />
              <div className="relative flex-1">
                <Input
                  placeholder="كلمة المرور"
                  type={showPassword ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  dir="ltr"
                  className="ps-10"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-0 top-0 h-full px-3 text-foreground hover:text-foreground"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
              <Select value={newRole} onValueChange={(v) => setNewRole(v as "admin" | "moderator")}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="moderator">مشرف</SelectItem>
                  <SelectItem value="admin">أدمن</SelectItem>
                </SelectContent>
              </Select>
              <Button
                onClick={() => addUser.mutate()}
                disabled={!newEmail || !newPassword || addUser.isPending}
                className="gap-1"
              >
                <Plus className="h-4 w-4" />
                إضافة
              </Button>
            </div>
            {newRole === "moderator" && (
              <div className="mt-4 space-y-2">
                <p className="text-sm font-medium text-muted-foreground">الصلاحيات المخصصة:</p>
                <div className="flex flex-wrap gap-4">
                  {ALL_PERMISSIONS.map((perm) => (
                    <label key={perm} className="flex items-center gap-2 cursor-pointer">
                      <Checkbox
                        checked={newPermissions.includes(perm)}
                        onCheckedChange={(checked) => {
                          setNewPermissions(prev =>
                            checked ? [...prev, perm] : prev.filter(p => p !== perm)
                          );
                        }}
                      />
                      <span className="text-sm">
                        {perm === "banners" ? "البانرات" : perm === "movies" ? "الأفلام" : perm === "cinemas" ? "السينمات" : "أوقات العرض"}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">المستخدمين الحاليين</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-right">معرف المستخدم</TableHead>
                  <TableHead className="text-right">الصلاحية</TableHead>
                  <TableHead className="text-right">الأذونات</TableHead>
                  <TableHead className="text-right">التاريخ</TableHead>
                  <TableHead className="text-right">إجراء</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {roles?.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-mono text-xs">{r.user_id.slice(0, 8)}...</TableCell>
                    <TableCell>{r.role === "admin" ? "أدمن" : "مشرف"}</TableCell>
                    <TableCell>
                      {r.role === "admin" ? (
                        <Badge variant="secondary" className="text-xs">الكل</Badge>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {(r.permissions as string[] || []).length > 0 ? (
                            (r.permissions as string[]).map((p: string) => (
                              <Badge key={p} variant="outline" className="text-xs">
                                {p === "banners" ? "بانرات" : p === "movies" ? "أفلام" : p === "cinemas" ? "سينمات" : "عروض"}
                              </Badge>
                            ))
                          ) : (
                            <span className="text-xs text-muted-foreground">بدون أذونات</span>
                          )}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>{new Date(r.created_at).toLocaleDateString("ar")}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEditDialog(r)}
                          className="text-muted-foreground hover:text-foreground"
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        {r.role === "admin" ? (
                          <span className="text-xs text-muted-foreground">محمي</span>
                        ) : (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => removeRole.mutate(r.id)}
                            className="text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {!roles?.length && (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                      لا يوجد مستخدمين
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      {/* Edit Dialog */}
      <Dialog open={!!editingUser} onOpenChange={(open) => !open && setEditingUser(null)}>
        <DialogContent dir="rtl">
          <DialogHeader>
            <DialogTitle>تعديل صلاحيات المستخدم</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">الدور</label>
              <Select value={editRole} onValueChange={(v) => setEditRole(v as "admin" | "moderator")}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="moderator">مشرف</SelectItem>
                  <SelectItem value="admin">أدمن</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {editRole === "moderator" && (
              <div className="space-y-2">
                <label className="text-sm font-medium">الأذونات</label>
                <div className="flex flex-wrap gap-4">
                  {ALL_PERMISSIONS.map((perm) => (
                    <label key={perm} className="flex items-center gap-2 cursor-pointer">
                      <Checkbox
                        checked={editPermissions.includes(perm)}
                        onCheckedChange={(checked) => {
                          setEditPermissions(prev =>
                            checked ? [...prev, perm] : prev.filter(p => p !== perm)
                          );
                        }}
                      />
                      <span className="text-sm">
                        {perm === "banners" ? "البانرات" : perm === "movies" ? "الأفلام" : perm === "cinemas" ? "السينمات" : "أوقات العرض"}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            )}
            <div className="space-y-2">
              <label className="text-sm font-medium">تغيير كلمة المرور (اختياري)</label>
              <div className="relative">
                <Input
                  placeholder="كلمة مرور جديدة"
                  type={showEditPassword ? "text" : "password"}
                  value={editPassword}
                  onChange={(e) => setEditPassword(e.target.value)}
                  dir="ltr"
                  className="ps-10"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-0 top-0 h-full px-3 text-foreground hover:text-foreground"
                  onClick={() => setShowEditPassword(!showEditPassword)}
                >
                  {showEditPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingUser(null)}>إلغاء</Button>
            <Button onClick={() => updateRole.mutate()} disabled={updateRole.isPending}>
              حفظ التعديلات
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default UserManager;

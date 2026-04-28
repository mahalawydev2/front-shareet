import { useState } from "react";
import { ArrowRight, Plus, Trash2, MapPin, Building2, Check, X, Monitor } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import {
  useCinemasWithStatus,
  useBranches,
  useAddBranch,
  useUpdateBranch,
  useDeleteBranch,
} from "@/hooks/useBranches";
import { cn } from "@/lib/utils";
import CinemaLogoEditor from "@/components/admin/CinemaLogoEditor";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";

const CinemaManager = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [selectedCinema, setSelectedCinema] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [newBranch, setNewBranch] = useState({ name: "", name_en: "", location: "" });

  // Screen types state
  const [screenTypes, setScreenTypes] = useState<string[]>([]);
  const [newScreenType, setNewScreenType] = useState("");
  const [isSavingScreenTypes, setIsSavingScreenTypes] = useState(false);

  const { data: cinemas, isLoading: cinemasLoading } = useCinemasWithStatus();
  const { data: branches, isLoading: branchesLoading } = useBranches(selectedCinema || undefined);
  const addBranch = useAddBranch();
  const updateBranch = useUpdateBranch();
  const deleteBranch = useDeleteBranch();

  const selectedCinemaData = cinemas?.find((c) => c.id === selectedCinema);

  // تحديث أنواع الشاشات عند اختيار سينما
  const handleSelectCinema = (cinemaId: string) => {
    setSelectedCinema(cinemaId);
    const cinema = cinemas?.find((c) => c.id === cinemaId);
    setScreenTypes(cinema?.screen_types || ["Standard"]);
  };

  const handleAddBranch = async () => {
    if (!selectedCinema || !newBranch.name.trim()) {
      toast.error("يرجى إدخال اسم الفرع");
      return;
    }

    try {
      await addBranch.mutateAsync({
        cinema_id: selectedCinema,
        name: newBranch.name.trim(),
        name_en: newBranch.name_en.trim() || undefined,
        location: newBranch.location.trim() || undefined,
      });
      toast.success("تم إضافة الفرع بنجاح");
      setNewBranch({ name: "", name_en: "", location: "" });
      setIsAdding(false);
    } catch (error: any) {
      if (error.message?.includes("duplicate")) {
        toast.error("هذا الفرع موجود بالفعل");
      } else {
        toast.error("فشل إضافة الفرع");
      }
    }
  };

  const handleToggleBranch = async (branchId: string, isActive: boolean) => {
    try {
      await updateBranch.mutateAsync({ id: branchId, is_active: isActive });
      toast.success(isActive ? "تم تفعيل الفرع" : "تم تعطيل الفرع");
    } catch {
      toast.error("فشل تحديث الفرع");
    }
  };

  const handleDeleteBranch = async (branchId: string) => {
    if (!confirm("هل أنت متأكد من حذف هذا الفرع؟")) return;

    try {
      await deleteBranch.mutateAsync(branchId);
      toast.success("تم حذف الفرع");
    } catch {
      toast.error("فشل حذف الفرع");
    }
  };

  // Screen types handlers
  const addScreenType = () => {
    if (newScreenType.trim() && !screenTypes.includes(newScreenType.trim())) {
      setScreenTypes([...screenTypes, newScreenType.trim()]);
      setNewScreenType("");
    }
  };

  const removeScreenType = (index: number) => {
    if (screenTypes.length > 1) {
      setScreenTypes(screenTypes.filter((_, i) => i !== index));
    }
  };

  const handleSaveScreenTypes = async () => {
    if (!selectedCinema) return;

    setIsSavingScreenTypes(true);
    try {
      const { error } = await supabase
        .from("cinemas")
        .update({ screen_types: screenTypes })
        .eq("id", selectedCinema);

      if (error) throw error;

      toast.success("تم حفظ أنواع الشاشات بنجاح");
      queryClient.invalidateQueries({ queryKey: ["cinemas"] });
      queryClient.invalidateQueries({ queryKey: ["cinemas-with-status"] });
    } catch (error) {
      toast.error("حدث خطأ أثناء الحفظ");
      console.error(error);
    } finally {
      setIsSavingScreenTypes(false);
    }
  };

  return (
    <div className="min-h-screen bg-background pb-8">
      {/* الهيدر */}
      <div className="sticky top-0 z-40 bg-background/95 backdrop-blur-sm border-b border-border">
        <div className="container flex items-center gap-4 py-4">
          <button
            onClick={() => navigate("/admin")}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary transition-colors hover:bg-secondary/80"
          >
            <ArrowRight className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2">
            <Building2 className="h-6 w-6 text-primary" />
            <h1 className="text-xl font-bold">إدارة السينمات</h1>
          </div>
        </div>
      </div>

      <div className="container py-6 space-y-6">
        {/* اختيار السينما */}
        <Card className="bg-card border-border">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <Building2 className="h-5 w-5" />
              اختر السينما
            </CardTitle>
          </CardHeader>
          <CardContent>
            {cinemasLoading ? (
              <div className="flex gap-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-16 w-32" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {cinemas?.map((cinema) => (
                  <button
                    key={cinema.id}
                    onClick={() => handleSelectCinema(cinema.id)}
                    className={cn(
                      "p-4 rounded-xl border-2 transition-all text-center",
                      selectedCinema === cinema.id
                        ? "border-primary bg-primary/10"
                        : "border-border hover:border-primary/50 hover:bg-secondary/50"
                    )}
                  >
                    <div className="flex justify-center mb-2">
                      <CinemaLogoEditor
                        cinemaId={cinema.id}
                        cinemaName={cinema.name}
                        currentLogoUrl={cinema.logo_url}
                      />
                    </div>
                    <div className="font-medium text-sm">{cinema.name}</div>
                    <Badge
                      variant={cinema.last_scrape_status === "success" ? "default" : "secondary"}
                      className="mt-2 text-[10px]"
                    >
                      {cinema.last_scrape_status === "success"
                        ? "متصل"
                        : cinema.last_scrape_status === "failed"
                        ? "خطأ"
                        : "في الانتظار"}
                    </Badge>
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* تبويبات الفروع وأنواع الشاشات */}
        {selectedCinema && (
          <Tabs defaultValue="branches" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-4">
              <TabsTrigger value="branches" className="gap-2">
                <MapPin className="h-4 w-4" />
                الفروع
              </TabsTrigger>
              <TabsTrigger value="screen-types" className="gap-2">
                <Monitor className="h-4 w-4" />
                أنواع الشاشات
              </TabsTrigger>
            </TabsList>

            {/* تبويب الفروع */}
            <TabsContent value="branches">
              <Card className="bg-card border-border">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">
                      أفرع {selectedCinemaData?.name}
                    </CardTitle>
                    <Button
                      size="sm"
                      onClick={() => setIsAdding(true)}
                      className="gap-2"
                      disabled={isAdding}
                    >
                      <Plus className="h-4 w-4" />
                      إضافة فرع
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {/* نموذج إضافة فرع جديد */}
                  {isAdding && (
                    <div className="p-4 rounded-lg bg-primary/5 border border-primary/20 space-y-3">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <Input
                          placeholder="اسم الفرع (عربي) *"
                          value={newBranch.name}
                          onChange={(e) => setNewBranch({ ...newBranch, name: e.target.value })}
                          className="bg-background"
                        />
                        <Input
                          placeholder="اسم الفرع (إنجليزي)"
                          value={newBranch.name_en}
                          onChange={(e) => setNewBranch({ ...newBranch, name_en: e.target.value })}
                          className="bg-background"
                        />
                        <Input
                          placeholder="الموقع / المجمع"
                          value={newBranch.location}
                          onChange={(e) => setNewBranch({ ...newBranch, location: e.target.value })}
                          className="bg-background"
                        />
                      </div>
                      <div className="flex gap-2 justify-end">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setIsAdding(false);
                            setNewBranch({ name: "", name_en: "", location: "" });
                          }}
                        >
                          <X className="h-4 w-4 mr-1" />
                          إلغاء
                        </Button>
                        <Button
                          size="sm"
                          onClick={handleAddBranch}
                          disabled={addBranch.isPending}
                        >
                          <Check className="h-4 w-4 mr-1" />
                          حفظ
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* قائمة الأفرع */}
                  {branchesLoading ? (
                    <div className="space-y-2">
                      {Array.from({ length: 3 }).map((_, i) => (
                        <Skeleton key={i} className="h-16 w-full" />
                      ))}
                    </div>
                  ) : branches && branches.length > 0 ? (
                    <div className="space-y-2">
                      {branches.map((branch) => (
                        <div
                          key={branch.id}
                          className={cn(
                            "flex items-center justify-between p-4 rounded-lg border transition-all",
                            branch.is_active
                              ? "bg-secondary/50 border-border"
                              : "bg-muted/30 border-muted opacity-60"
                          )}
                        >
                          <div className="flex items-center gap-4">
                            <MapPin className={cn("h-5 w-5", branch.is_active ? "text-primary" : "text-muted-foreground")} />
                            <div>
                              <div className="font-medium">{branch.name}</div>
                              <div className="text-sm text-muted-foreground flex items-center gap-2">
                                {branch.name_en && <span>{branch.name_en}</span>}
                                {branch.location && (
                                  <>
                                    <span>•</span>
                                    <span>{branch.location}</span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">
                                {branch.is_active ? "مفعّل" : "معطّل"}
                              </span>
                              <Switch
                                checked={branch.is_active}
                                onCheckedChange={(checked) => handleToggleBranch(branch.id, checked)}
                              />
                            </div>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8 text-red-400 hover:text-red-500 hover:bg-red-500/10"
                              onClick={() => handleDeleteBranch(branch.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      <MapPin className="h-12 w-12 mx-auto mb-3 opacity-30" />
                      <p>لا توجد أفرع مسجلة</p>
                      <p className="text-sm">اضغط على "إضافة فرع" لإضافة فرع جديد</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* تبويب أنواع الشاشات */}
            <TabsContent value="screen-types">
              <Card className="bg-card border-border">
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg">
                    أنواع الشاشات - {selectedCinemaData?.name}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* إضافة نوع جديد */}
                  <div className="flex gap-2">
                    <Input
                      value={newScreenType}
                      onChange={(e) => setNewScreenType(e.target.value)}
                      placeholder="نوع شاشة جديد (مثل: IMAX, VIP, 4DX)"
                      onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addScreenType())}
                      className="flex-1"
                    />
                    <Button type="button" onClick={addScreenType} size="icon">
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>

                  {/* قائمة الأنواع الحالية */}
                  <div className="space-y-2">
                    <Label>الأنواع الحالية</Label>
                    <div className="flex flex-wrap gap-2">
                      {screenTypes.map((type, index) => (
                        <Badge
                          key={index}
                          variant="secondary"
                          className="flex items-center gap-1 px-3 py-1.5 text-sm"
                        >
                          <Monitor className="h-3 w-3" />
                          {type}
                          {screenTypes.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeScreenType(index)}
                              className="mr-1 rounded-full p-0.5 hover:bg-destructive/20"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          )}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  {/* زر الحفظ */}
                  <Button
                    onClick={handleSaveScreenTypes}
                    disabled={isSavingScreenTypes}
                    className="w-full gap-2"
                  >
                    <Check className="h-4 w-4" />
                    {isSavingScreenTypes ? "جاري الحفظ..." : "حفظ أنواع الشاشات"}
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        )}

        {!selectedCinema && (
          <div className="text-center py-16 text-muted-foreground">
            <Building2 className="h-16 w-16 mx-auto mb-4 opacity-30" />
            <p className="text-lg">اختر سينما من الأعلى لعرض وإدارة أفرعها وأنواع شاشاتها</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default CinemaManager;

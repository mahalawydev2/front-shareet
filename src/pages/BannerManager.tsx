import { useState, useRef } from "react";
import { useAllBanners, useCreateBanner, useUpdateBanner, useDeleteBanner, uploadBannerImage, useBannerClickStats, Banner } from "@/hooks/useBanners";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Plus, Trash2, Edit, Upload, Calendar, Link, Image as ImageIcon, GripVertical, MousePointerClick, TrendingUp } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { format } from "date-fns";
import { ar } from "date-fns/locale";

const BannerManager = () => {
  const navigate = useNavigate();
  const { data: banners, isLoading } = useAllBanners();
  const { data: clickStats } = useBannerClickStats();
  const createBanner = useCreateBanner();
  const updateBanner = useUpdateBanner();
  const deleteBanner = useDeleteBanner();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState<Banner | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState({
    image_url: "",
    link_url: "",
    title: "",
    description: "",
    start_date: format(new Date(), "yyyy-MM-dd"),
    end_date: format(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), "yyyy-MM-dd"),
    is_active: true,
    display_order: 0,
  });

  const resetForm = () => {
    setFormData({
      image_url: "",
      link_url: "",
      title: "",
      description: "",
      start_date: format(new Date(), "yyyy-MM-dd"),
      end_date: format(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), "yyyy-MM-dd"),
      is_active: true,
      display_order: banners?.length || 0,
    });
    setEditingBanner(null);
  };

  const handleOpenDialog = (banner?: Banner) => {
    if (banner) {
      setEditingBanner(banner);
      setFormData({
        image_url: banner.image_url,
        link_url: banner.link_url || "",
        title: banner.title || "",
        description: banner.description || "",
        start_date: banner.start_date,
        end_date: banner.end_date,
        is_active: banner.is_active,
        display_order: banner.display_order,
      });
    } else {
      resetForm();
    }
    setIsDialogOpen(true);
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("يرجى اختيار ملف صورة");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("حجم الصورة يجب أن يكون أقل من 5 ميجابايت");
      return;
    }

    setIsUploading(true);
    try {
      const url = await uploadBannerImage(file);
      setFormData((prev) => ({ ...prev, image_url: url }));
      toast.success("تم رفع الصورة بنجاح");
    } catch (error) {
      toast.error("فشل في رفع الصورة");
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.image_url) {
      toast.error("يرجى رفع صورة للبانر");
      return;
    }

    if (new Date(formData.end_date) < new Date(formData.start_date)) {
      toast.error("تاريخ الانتهاء يجب أن يكون بعد تاريخ البدء");
      return;
    }

    try {
      if (editingBanner) {
        await updateBanner.mutateAsync({
          id: editingBanner.id,
          ...formData,
          link_url: formData.link_url || null,
          title: formData.title || null,
          description: formData.description || null,
        });
      } else {
        await createBanner.mutateAsync({
          ...formData,
          link_url: formData.link_url || null,
          title: formData.title || null,
          description: formData.description || null,
        });
      }
      setIsDialogOpen(false);
      resetForm();
    } catch (error) {
      // Error handled in mutation
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm("هل أنت متأكد من حذف هذا البانر؟")) {
      await deleteBanner.mutateAsync(id);
    }
  };

  const getBannerStatus = (banner: Banner) => {
    const now = new Date();
    const start = new Date(banner.start_date);
    const end = new Date(banner.end_date);

    if (!banner.is_active) return { label: "معطل", color: "bg-muted text-muted-foreground" };
    if (now < start) return { label: "مجدول", color: "bg-blue-500/20 text-blue-500" };
    if (now > end) return { label: "منتهي", color: "bg-destructive/20 text-destructive" };
    return { label: "نشط", color: "bg-green-600/30 text-green-400" };
  };

  const totalClicks = clickStats 
    ? Object.values(clickStats).reduce((sum, stat) => sum + stat.count, 0) 
    : 0;

  return (
    <div className="min-h-screen bg-background p-4 md:p-8" dir="rtl">
      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate("/admin")}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-2xl font-bold">إدارة البانرات</h1>
              <p className="text-muted-foreground">إضافة وتعديل صور البانر الرئيسي</p>
            </div>
          </div>

          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2" onClick={() => handleOpenDialog()}>
                <Plus className="h-4 w-4" />
                إضافة بانر
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg" dir="rtl">
              <DialogHeader>
                <DialogTitle>{editingBanner ? "تعديل البانر" : "إضافة بانر جديد"}</DialogTitle>
              </DialogHeader>

              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Image Upload */}
                <div className="space-y-2">
                  <Label>صورة البانر *</Label>
                  <div
                    className="relative flex h-40 cursor-pointer items-center justify-center overflow-hidden rounded-lg border-2 border-dashed border-muted-foreground/30 transition-colors hover:border-primary"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {formData.image_url ? (
                      <img
                        src={formData.image_url}
                        alt="Preview"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-2 text-muted-foreground">
                        {isUploading ? (
                          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                        ) : (
                          <>
                            <Upload className="h-8 w-8" />
                            <span>اضغط لرفع صورة</span>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleFileSelect}
                  />
                </div>

                {/* Link URL, Title, Description removed */}

                {/* Dates */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <Calendar className="h-4 w-4" />
                      تاريخ البدء
                    </Label>
                    <Input
                      type="date"
                      value={formData.start_date}
                      onChange={(e) => setFormData((prev) => ({ ...prev, start_date: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <Calendar className="h-4 w-4" />
                      تاريخ الانتهاء
                    </Label>
                    <Input
                      type="date"
                      value={formData.end_date}
                      onChange={(e) => setFormData((prev) => ({ ...prev, end_date: e.target.value }))}
                    />
                  </div>
                </div>

                {/* Display Order */}
                <div className="space-y-2">
                  <Label>ترتيب العرض</Label>
                  <Input
                    type="number"
                    min="0"
                    value={formData.display_order}
                    onChange={(e) => setFormData((prev) => ({ ...prev, display_order: parseInt(e.target.value) || 0 }))}
                  />
                </div>

                {/* Active Toggle */}
                <div className="flex items-center justify-between rounded-lg border p-3">
                  <Label>تفعيل البانر</Label>
                  <Switch
                    checked={formData.is_active}
                    onCheckedChange={(checked) => setFormData((prev) => ({ ...prev, is_active: checked }))}
                  />
                </div>

                <div className="flex gap-2 pt-4">
                  <Button type="submit" className="flex-1" disabled={createBanner.isPending || updateBanner.isPending}>
                    {editingBanner ? "حفظ التغييرات" : "إضافة البانر"}
                  </Button>
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                    إلغاء
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Stats Card */}
        <Card className="mb-6 border-primary/30">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-lg">
              <TrendingUp className="h-5 w-5 text-primary" />
              إحصائيات الضغطات
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <MousePointerClick className="h-8 w-8 text-primary" />
                <div>
                  <p className="text-3xl font-bold text-primary">{totalClicks.toLocaleString("ar-EG")}</p>
                  <p className="text-sm text-muted-foreground">إجمالي الضغطات</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Banners Grid */}
        {isLoading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-64 rounded-xl" />
            ))}
          </div>
        ) : banners?.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <ImageIcon className="mb-4 h-12 w-12 text-muted-foreground" />
              <h3 className="mb-2 text-lg font-medium">لا توجد بانرات</h3>
              <p className="mb-4 text-muted-foreground">أضف أول بانر للعرض في الصفحة الرئيسية</p>
              <Button onClick={() => handleOpenDialog()}>
                <Plus className="mr-2 h-4 w-4" />
                إضافة بانر
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {banners?.map((banner) => {
              const status = getBannerStatus(banner);
              const bannerClicks = clickStats?.[banner.id]?.count || 0;
              return (
                <Card key={banner.id} className="overflow-hidden">
                  <div className="relative aspect-video">
                    <img
                      src={banner.image_url}
                      alt={banner.title || "Banner"}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute left-2 top-2 flex items-center gap-1">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${status.color}`}>
                        {status.label}
                      </span>
                    </div>
                    <div className="absolute right-2 top-2">
                      <GripVertical className="h-5 w-5 text-white/70" />
                    </div>
                  </div>
                  <CardContent className="p-4">
                    <div className="mb-3 flex items-start justify-between">
                      <div>
                        {banner.title && <h3 className="font-medium">{banner.title}</h3>}
                        {banner.link_url && (
                          <p className="truncate text-sm text-muted-foreground max-w-[180px]">{banner.link_url}</p>
                        )}
                      </div>
                      {/* عداد الضغطات البارز */}
                      <div className="flex items-center gap-1.5 rounded-lg bg-primary/10 px-3 py-1.5">
                        <MousePointerClick className="h-4 w-4 text-primary" />
                        <span className="text-lg font-bold text-primary">{bannerClicks.toLocaleString("ar-EG")}</span>
                      </div>
                    </div>
                    <div className="mb-4 flex items-center gap-2 text-xs text-muted-foreground">
                      <Calendar className="h-3 w-3" />
                      <span>
                        {format(new Date(banner.start_date), "d MMM", { locale: ar })} -{" "}
                        {format(new Date(banner.end_date), "d MMM yyyy", { locale: ar })}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={() => handleOpenDialog(banner)}
                      >
                        <Edit className="mr-1 h-3 w-3" />
                        تعديل
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-destructive hover:bg-destructive hover:text-destructive-foreground"
                        onClick={() => handleDelete(banner.id)}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default BannerManager;

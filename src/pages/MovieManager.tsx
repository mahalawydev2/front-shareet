import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Plus, Pencil, Trash2, Film, Clock, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { useAllMovies, useCreateMovie, useUpdateMovie, useDeleteMovie } from "@/hooks/useMovieManager";
import type { Movie } from "@/types/cinema";

const MovieManager = () => {
  const navigate = useNavigate();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingMovie, setEditingMovie] = useState<Movie | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const { data: movies, isLoading } = useAllMovies();
  const createMovie = useCreateMovie();
  const updateMovie = useUpdateMovie();
  const deleteMovie = useDeleteMovie();

  const [formData, setFormData] = useState({
    title: "",
    poster_url: "",
    trailer_url: "",
    genre: "",
    story: "",
    duration_minutes: 0,
    age_rating: "",
    is_now_showing: true,
    is_trending: false,
    language: "",
  });

  const resetForm = () => {
    setFormData({
      title: "",
      poster_url: "",
      trailer_url: "",
      genre: "",
      story: "",
      duration_minutes: 0,
      age_rating: "",
      is_now_showing: true,
      is_trending: false,
      language: "",
    });
    setEditingMovie(null);
  };

  const openEditDialog = (movie: Movie) => {
    setEditingMovie(movie);
    setFormData({
      title: movie.title,
      poster_url: movie.poster_url,
      trailer_url: movie.trailer_url || "",
      genre: movie.genre || "",
      story: movie.story || "",
      duration_minutes: movie.duration_minutes || 0,
      age_rating: movie.age_rating || "",
      is_now_showing: movie.is_now_showing,
      is_trending: movie.is_trending,
      language: (movie as any).language || "",
    });
    setIsDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title || !formData.poster_url) {
      toast.error("يرجى ملء الحقول المطلوبة");
      return;
    }

    try {
      if (editingMovie) {
        await updateMovie.mutateAsync({ id: editingMovie.id, ...formData });
        toast.success("تم تحديث الفيلم بنجاح");
      } else {
        await createMovie.mutateAsync(formData);
        toast.success("تم إضافة الفيلم بنجاح");
      }
      setIsDialogOpen(false);
      resetForm();
    } catch (error) {
      toast.error("حدث خطأ أثناء حفظ الفيلم");
      console.error(error);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteMovie.mutateAsync(id);
      toast.success("تم حذف الفيلم بنجاح");
    } catch (error) {
      toast.error("حدث خطأ أثناء حذف الفيلم");
      console.error(error);
    }
  };

  const filteredMovies = movies?.filter(movie =>
    movie.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-background p-4 md:p-8" dir="rtl">
      {/* الهيدر */}
      <div className="mb-8 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/admin")}
          >
            <ArrowRight className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gradient-gold">إدارة الأفلام</h1>
            <p className="text-sm text-muted-foreground">إضافة وتعديل الأفلام يدوياً</p>
          </div>
        </div>

        <Dialog open={isDialogOpen} onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open) resetForm();
        }}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="h-4 w-4" />
              إضافة فيلم
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg" dir="rtl">
            <DialogHeader>
              <DialogTitle>{editingMovie ? "تعديل الفيلم" : "إضافة فيلم جديد"}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">عنوان الفيلم *</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="مثال: أفاتار 2"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="poster_url">رابط البوستر *</Label>
                <Input
                  id="poster_url"
                  value={formData.poster_url}
                  onChange={(e) => setFormData({ ...formData, poster_url: e.target.value })}
                  placeholder="https://..."
                  required
                />
                {formData.poster_url && (
                  <img src={formData.poster_url} alt="معاينة" className="h-32 w-auto rounded-lg object-cover" />
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="trailer_url">رابط التريلر (يوتيوب)</Label>
                <Input
                  id="trailer_url"
                  value={formData.trailer_url}
                  onChange={(e) => setFormData({ ...formData, trailer_url: e.target.value })}
                  placeholder="https://youtube.com/..."
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="duration">المدة (دقيقة)</Label>
                  <Input
                    id="duration"
                    type="number"
                    value={formData.duration_minutes || ""}
                    onChange={(e) => setFormData({ ...formData, duration_minutes: parseInt(e.target.value) || 0 })}
                    placeholder="120"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="genre">نوع الفيلم</Label>
                  <Select
                    value={formData.genre}
                    onValueChange={(value) => setFormData({ ...formData, genre: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="اختر النوع" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="أكشن">أكشن</SelectItem>
                      <SelectItem value="كوميدي">كوميدي</SelectItem>
                      <SelectItem value="دراما">دراما</SelectItem>
                      <SelectItem value="رعب">رعب</SelectItem>
                      <SelectItem value="رومانسي">رومانسي</SelectItem>
                      <SelectItem value="خيال علمي">خيال علمي</SelectItem>
                      <SelectItem value="مغامرة">مغامرة</SelectItem>
                      <SelectItem value="رسوم متحركة">رسوم متحركة</SelectItem>
                      <SelectItem value="وثائقي">وثائقي</SelectItem>
                      <SelectItem value="إثارة">إثارة</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>الأصل / اللغة</Label>
                  <Select
                    value={formData.language}
                    onValueChange={(value) => setFormData({ ...formData, language: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="اختر الأصل" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="انجليزي">انجليزي</SelectItem>
                      <SelectItem value="مصري">مصري</SelectItem>
                      <SelectItem value="خليجي">خليجي</SelectItem>
                      <SelectItem value="هندي">هندي</SelectItem>
                      <SelectItem value="انميشن">انميشن</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="age_rating">التصنيف العمري</Label>
                  <Select
                    value={formData.age_rating}
                    onValueChange={(value) => setFormData({ ...formData, age_rating: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="اختر التصنيف" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="G">G</SelectItem>
                      <SelectItem value="PG">PG</SelectItem>
                      <SelectItem value="PG 12">PG 12</SelectItem>
                      <SelectItem value="PG 15">PG 15</SelectItem>
                      <SelectItem value="R 15">R 15</SelectItem>
                      <SelectItem value="R 18">R 18</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="story">نبذة عن الفيلم</Label>
                <Textarea
                  id="story"
                  value={formData.story}
                  onChange={(e) => setFormData({ ...formData, story: e.target.value })}
                  placeholder="اكتب نبذة مختصرة عن قصة الفيلم..."
                  rows={3}
                />
              </div>

              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <Switch
                    id="is_now_showing"
                    checked={formData.is_now_showing}
                    onCheckedChange={(checked) => setFormData({ ...formData, is_now_showing: checked })}
                  />
                  <Label htmlFor="is_now_showing">يعرض الآن</Label>
                </div>

                <div className="flex items-center gap-2">
                  <Switch
                    id="is_trending"
                    checked={formData.is_trending}
                    onCheckedChange={(checked) => setFormData({ ...formData, is_trending: checked })}
                  />
                  <Label htmlFor="is_trending">للأطفال</Label>
                </div>
              </div>

              <div className="flex gap-2 pt-4">
                <Button type="submit" className="flex-1" disabled={createMovie.isPending || updateMovie.isPending}>
                  {createMovie.isPending || updateMovie.isPending ? "جاري الحفظ..." : "حفظ"}
                </Button>
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  إلغاء
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* البحث */}
      <div className="mb-6">
        <Input
          placeholder="ابحث عن فيلم..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="max-w-md"
        />
      </div>

      {/* قائمة الأفلام */}
      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-4">
                <Skeleton className="mb-4 aspect-[2/3] w-full rounded-lg" />
                <Skeleton className="mb-2 h-5 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filteredMovies && filteredMovies.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredMovies.map((movie) => (
            <Card key={movie.id} className="overflow-hidden">
              <div className="relative aspect-[2/3]">
                <img
                  src={movie.poster_url}
                  alt={movie.title}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-4">
                  <h3 className="mb-1 font-bold text-white">{movie.title}</h3>
                  <div className="flex flex-wrap gap-2">
                    {movie.is_now_showing && (
                      <Badge variant="default" className="text-xs">يعرض الآن</Badge>
                    )}
                    {movie.is_trending && (
                      <Badge variant="secondary" className="text-xs">للأطفال</Badge>
                    )}
                  </div>
                </div>
              </div>
              <CardContent className="p-4">
                <div className="mb-4 flex flex-wrap gap-2 text-sm text-muted-foreground">
                  {movie.duration_minutes && (
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {movie.duration_minutes} د
                    </span>
                  )}
                  {movie.genre && (
                    <Badge variant="outline" className="text-xs">{movie.genre}</Badge>
                  )}
                  {movie.age_rating && (
                    <Badge variant="outline" className="text-xs">{movie.age_rating}</Badge>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1 gap-1"
                    onClick={() => navigate(`/admin/showtimes?movie=${movie.id}`)}
                  >
                    <Calendar className="h-3 w-3" />
                    الأوقات
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openEditDialog(movie)}
                  >
                    <Pencil className="h-3 w-3" />
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button size="sm" variant="destructive">
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent dir="rtl">
                      <AlertDialogHeader>
                        <AlertDialogTitle>حذف الفيلم</AlertDialogTitle>
                        <AlertDialogDescription>
                          هل أنت متأكد من حذف "{movie.title}"؟ سيتم حذف جميع أوقات العرض المرتبطة.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter className="flex-row-reverse gap-2">
                        <AlertDialogCancel>إلغاء</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => handleDelete(movie.id)}
                          className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                          حذف
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="flex h-64 flex-col items-center justify-center text-center">
          <Film className="mb-4 h-16 w-16 text-muted-foreground/50" />
          <p className="text-lg font-medium text-muted-foreground">لا توجد أفلام</p>
          <p className="text-sm text-muted-foreground">اضغط على "إضافة فيلم" لإضافة فيلم جديد</p>
        </div>
      )}
    </div>
  );
};

export default MovieManager;

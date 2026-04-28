import { useState, useRef } from "react";
import { ImagePlus, Check, X, Loader2, Upload, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";

interface CinemaLogoEditorProps {
  cinemaId: string;
  cinemaName: string;
  currentLogoUrl: string | null;
}

const CinemaLogoEditor = ({
  cinemaId,
  cinemaName,
  currentLogoUrl,
}: CinemaLogoEditorProps) => {
  const [open, setOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(currentLogoUrl);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith("image/")) {
      toast.error("يرجى اختيار ملف صورة");
      return;
    }

    // Validate file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      toast.error("حجم الصورة يجب أن يكون أقل من 2 ميجابايت");
      return;
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSave = async () => {
    if (!selectedFile) {
      toast.error("يرجى اختيار صورة");
      return;
    }

    setIsLoading(true);
    try {
      // Generate unique filename
      const fileExt = selectedFile.name.split(".").pop();
      const fileName = `${cinemaId}.${fileExt}`;

      // Upload to storage
      const { error: uploadError } = await supabase.storage
        .from("cinema-logos")
        .upload(fileName, selectedFile, {
          upsert: true,
        });

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: urlData } = supabase.storage
        .from("cinema-logos")
        .getPublicUrl(fileName);

      // Update cinema record with new logo URL (add timestamp to bust cache)
      const logoUrl = `${urlData.publicUrl}?t=${Date.now()}`;
      const { error: updateError } = await supabase
        .from("cinemas")
        .update({ logo_url: logoUrl })
        .eq("id", cinemaId);

      if (updateError) throw updateError;

      toast.success("تم تحديث الشعار بنجاح");
      queryClient.invalidateQueries({ queryKey: ["cinemas-with-status"] });
      setOpen(false);
      setSelectedFile(null);
    } catch (error) {
      console.error("Error uploading logo:", error);
      toast.error("فشل رفع الشعار");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemoveLogo = async () => {
    setIsLoading(true);
    try {
      // Update cinema record to remove logo
      const { error } = await supabase
        .from("cinemas")
        .update({ logo_url: null })
        .eq("id", cinemaId);

      if (error) throw error;

      toast.success("تم حذف الشعار");
      queryClient.invalidateQueries({ queryKey: ["cinemas-with-status"] });
      setPreviewUrl(null);
      setSelectedFile(null);
    } catch (error) {
      console.error("Error removing logo:", error);
      toast.error("فشل حذف الشعار");
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenChange = (isOpen: boolean) => {
    setOpen(isOpen);
    if (!isOpen) {
      // Reset state when closing
      setSelectedFile(null);
      setPreviewUrl(currentLogoUrl);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <button
          className="relative group rounded-lg overflow-hidden border-2 border-dashed border-border hover:border-primary/50 transition-all p-2 bg-secondary/30 min-h-[48px] min-w-[48px] flex items-center justify-center"
          title="تعديل الشعار"
        >
          {currentLogoUrl ? (
            <img
              src={currentLogoUrl}
              alt={cinemaName}
              className="h-8 w-auto object-contain"
            />
          ) : (
            <ImagePlus className="h-6 w-6 text-muted-foreground" />
          )}
          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <Upload className="h-4 w-4 text-white" />
          </div>
        </button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>تعديل شعار {cinemaName}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          {/* معاينة الشعار */}
          <div
            className="flex justify-center p-6 bg-secondary/50 rounded-lg cursor-pointer hover:bg-secondary/70 transition-colors border-2 border-dashed border-border"
            onClick={() => fileInputRef.current?.click()}
          >
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="معاينة الشعار"
                className="h-20 w-auto object-contain"
              />
            ) : (
              <div className="text-center text-muted-foreground">
                <Upload className="h-10 w-10 mx-auto mb-2" />
                <p className="text-sm">اضغط لاختيار صورة</p>
              </div>
            )}
          </div>

          {/* حقل رفع الملف */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            className="hidden"
          />

          <Button
            variant="outline"
            className="w-full gap-2"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="h-4 w-4" />
            اختيار صورة
          </Button>

          <p className="text-xs text-muted-foreground text-center">
            PNG, JPG, SVG أو WebP (حد أقصى 2MB)
          </p>

          {/* أزرار الحفظ والإلغاء */}
          <div className="flex gap-2 justify-between">
            {currentLogoUrl && (
              <Button
                variant="destructive"
                size="sm"
                onClick={handleRemoveLogo}
                disabled={isLoading}
              >
                <Trash2 className="h-4 w-4 ml-1" />
                حذف
              </Button>
            )}
            <div className="flex gap-2 mr-auto">
              <Button
                variant="ghost"
                onClick={() => setOpen(false)}
                disabled={isLoading}
              >
                <X className="h-4 w-4 ml-1" />
                إلغاء
              </Button>
              <Button
                onClick={handleSave}
                disabled={isLoading || !selectedFile}
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 ml-1 animate-spin" />
                ) : (
                  <Check className="h-4 w-4 ml-1" />
                )}
                حفظ
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default CinemaLogoEditor;

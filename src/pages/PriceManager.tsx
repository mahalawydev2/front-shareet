import { useState, useEffect } from "react";
import {
  ArrowRight,
  Ticket,
  Plus,
  Trash2,
  RotateCcw,
  Save,
  Check,
  Loader2,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  CHAIN_DISPLAY_NAMES,
  CHAIN_KEYS,
  getDefaultPrices,
} from "@/lib/prices";
import { usePrices, useBulkSavePrices } from "@/hooks/usePrices";

const PriceManager = () => {
  const navigate = useNavigate();
  const { data: dbPrices, isLoading } = usePrices();
  const bulkSave = useBulkSavePrices();

  const [prices, setPrices] = useState<Record<string, Record<string, number>>>(
    {}
  );
  const [newEntries, setNewEntries] = useState<
    Record<string, { type: string; price: string }>
  >({});
  const [hasChanges, setHasChanges] = useState(false);

  // Sync from DB on load
  useEffect(() => {
    if (dbPrices) {
      setPrices(structuredClone(dbPrices));
      setHasChanges(false);
    }
  }, [dbPrices]);

  const handlePriceChange = (
    chain: string,
    screenType: string,
    value: string
  ) => {
    const num = parseFloat(value);
    setPrices((prev) => {
      const updated = { ...prev };
      updated[chain] = { ...updated[chain] };
      if (value === "" || isNaN(num)) {
        delete updated[chain][screenType];
      } else {
        updated[chain][screenType] = num;
      }
      return updated;
    });
    setHasChanges(true);
  };

  const handleAddExperience = (chain: string) => {
    const entry = newEntries[chain];
    if (!entry?.type.trim()) {
      toast.error("يرجى إدخال اسم نوع التجربة");
      return;
    }
    const price = parseFloat(entry.price);
    if (isNaN(price) || price < 0) {
      toast.error("يرجى إدخال سعر صحيح");
      return;
    }
    if (prices[chain]?.[entry.type.trim()] !== undefined) {
      toast.error("هذا النوع موجود بالفعل");
      return;
    }

    setPrices((prev) => ({
      ...prev,
      [chain]: {
        ...(prev[chain] || {}),
        [entry.type.trim()]: price,
      },
    }));
    setNewEntries((prev) => ({
      ...prev,
      [chain]: { type: "", price: "" },
    }));
    setHasChanges(true);
    toast.success(`تم إضافة ${entry.type.trim()}`);
  };

  const handleRemoveExperience = (chain: string, screenType: string) => {
    if (
      !confirm(
        `هل أنت متأكد من حذف "${screenType}" من ${CHAIN_DISPLAY_NAMES[chain]}؟`
      )
    )
      return;

    setPrices((prev) => {
      const updated = { ...prev };
      updated[chain] = { ...updated[chain] };
      delete updated[chain][screenType];
      return updated;
    });
    setHasChanges(true);
    toast.success(`تم حذف ${screenType}`);
  };

  const handleSave = async () => {
    try {
      await bulkSave.mutateAsync(prices);
      setHasChanges(false);
      toast.success("تم حفظ الأسعار بنجاح ✅");
    } catch (err) {
      console.error(err);
      toast.error("حدث خطأ أثناء حفظ الأسعار");
    }
  };

  const handleReset = () => {
    if (!confirm("هل أنت متأكد من إعادة الأسعار إلى القيم الافتراضية؟"))
      return;
    const defaults = getDefaultPrices();
    setPrices(defaults);
    setHasChanges(true);
    toast.success("تم إعادة الأسعار — اضغط حفظ لتطبيقها");
  };

  // Color mapping for visual distinction
  const chainColors: Record<
    string,
    { border: string; bg: string; accent: string }
  > = {
    cinescape: {
      border: "border-red-500/30",
      bg: "bg-red-500/5",
      accent: "text-red-400",
    },
    grand: {
      border: "border-amber-500/30",
      bg: "bg-amber-500/5",
      accent: "text-amber-400",
    },
    vox: {
      border: "border-blue-500/30",
      bg: "bg-blue-500/5",
      accent: "text-blue-400",
    },
    sky: {
      border: "border-cyan-500/30",
      bg: "bg-cyan-500/5",
      accent: "text-cyan-400",
    },
    ozone: {
    border: "border-green-500/30",
    bg: "bg-green-500/5",
    accent: "text-green-400",
  },
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-8" dir="rtl">
      {/* Header */}
      <div className="sticky top-0 z-40 bg-background/95 backdrop-blur-sm border-b border-border">
        <div className="container flex items-center justify-between py-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate("/admin")}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary transition-colors hover:bg-secondary/80"
            >
              <ArrowRight className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2">
              <Ticket className="h-6 w-6 text-primary" />
              <h1 className="text-xl font-bold">إدارة أسعار التجارب</h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleReset}
              className="gap-2 text-muted-foreground"
            >
              <RotateCcw className="h-4 w-4" />
              افتراضي
            </Button>
            <Button
              size="sm"
              onClick={handleSave}
              disabled={!hasChanges || bulkSave.isPending}
              className="gap-2"
            >
              {bulkSave.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  جاري الحفظ...
                </>
              ) : hasChanges ? (
                <>
                  <Save className="h-4 w-4" />
                  حفظ التغييرات
                </>
              ) : (
                <>
                  <Check className="h-4 w-4" />
                  محفوظ
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      <div className="container py-6 space-y-6">
        {/* Info banner */}
        <div className="rounded-xl bg-primary/5 border border-primary/20 p-4 text-sm text-muted-foreground">
          <p className="font-medium text-foreground mb-1">💡 ملاحظة</p>
          <p>
            الأسعار محفوظة في قاعدة البيانات وتظهر لجميع المستخدمين. عند
            التعديل، اضغط "حفظ التغييرات" ليتم تطبيقها فورًا.
          </p>
        </div>

        {/* Price cards per chain */}
        {CHAIN_KEYS.map((chain) => {
          const chainPrices = prices[chain] || {};
          const color = chainColors[chain] || chainColors.cinescape;
          const entry = newEntries[chain] || { type: "", price: "" };

          return (
            <Card key={chain} className={cn("border-2", color.border)}>
              <CardHeader className={cn("pb-3", color.bg)}>
                <CardTitle className="text-lg flex items-center gap-3">
                  <div
                    className={cn(
                      "flex h-10 w-10 items-center justify-center rounded-lg",
                      color.bg,
                      "border",
                      color.border
                    )}
                  >
                    <Ticket className={cn("h-5 w-5", color.accent)} />
                  </div>
                  <div>
                    <div className={color.accent}>
                      {CHAIN_DISPLAY_NAMES[chain] || chain}
                    </div>
                    <div className="text-xs text-muted-foreground font-normal">
                      {Object.keys(chainPrices).length} نوع تجربة
                    </div>
                  </div>
                </CardTitle>
              </CardHeader>

              <CardContent className="space-y-4 pt-4">
                {/* Existing prices */}
                <div className="space-y-2">
                  {Object.entries(chainPrices).map(([screenType, price]) => (
                    <div
                      key={screenType}
                      className="flex items-center gap-3 p-3 rounded-lg bg-secondary/50 border border-border"
                    >
                      <Badge
                        variant="outline"
                        className={cn(
                          "min-w-[100px] justify-center",
                          color.border,
                          color.accent
                        )}
                      >
                        {screenType}
                      </Badge>

                      <div className="flex-1" />

                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          step="0.5"
                          min="0"
                          value={price ?? ""}
                          onChange={(e) =>
                            handlePriceChange(
                              chain,
                              screenType,
                              e.target.value
                            )
                          }
                          className="w-24 text-center font-bold bg-background"
                        />
                        <span className="text-xs text-muted-foreground font-medium">
                          د.ك
                        </span>
                      </div>

                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 text-red-400 hover:text-red-500 hover:bg-red-500/10"
                        onClick={() =>
                          handleRemoveExperience(chain, screenType)
                        }
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}

                  {Object.keys(chainPrices).length === 0 && (
                    <div className="text-center py-6 text-muted-foreground text-sm">
                      لا توجد أسعار مسجلة — أضف تجربة جديدة
                    </div>
                  )}
                </div>

                {/* Add new experience */}
                <div className="flex items-center gap-2 p-3 rounded-lg bg-primary/5 border border-dashed border-primary/30">
                  <Input
                    placeholder="اسم التجربة (مثل: IMAX)"
                    value={entry.type}
                    onChange={(e) =>
                      setNewEntries((prev) => ({
                        ...prev,
                        [chain]: { ...entry, type: e.target.value },
                      }))
                    }
                    className="flex-1 bg-background"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddExperience(chain);
                      }
                    }}
                  />
                  <Input
                    type="number"
                    step="0.5"
                    min="0"
                    placeholder="السعر"
                    value={entry.price}
                    onChange={(e) =>
                      setNewEntries((prev) => ({
                        ...prev,
                        [chain]: { ...entry, price: e.target.value },
                      }))
                    }
                    className="w-24 text-center bg-background"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddExperience(chain);
                      }
                    }}
                  />
                  <span className="text-xs text-muted-foreground">د.ك</span>
                  <Button
                    size="icon"
                    onClick={() => handleAddExperience(chain)}
                    className="h-9 w-9"
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default PriceManager;
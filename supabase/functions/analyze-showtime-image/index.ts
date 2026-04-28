import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// دالة لاستخراج أوقات العرض يدوياً من نص JSON معطوب
function extractShowtimesManually(content: string): Array<{movie_title: string | null, show_date: string, show_time: string, screen_type: string}> {
  const showtimes: Array<{movie_title: string | null, show_date: string, show_time: string, screen_type: string}> = [];
  
  // استخراج كل كائن showtime باستخدام regex
  const pattern = /"movie_title":\s*(?:null|"[^"]*"),\s*"show_date":\s*"(\d{4}-\d{2}-\d{2})",\s*"show_time":\s*"(\d{2}:\d{2})"(?:,\s*"screen_type":\s*"([^"]*)")?/g;
  
  let match;
  while ((match = pattern.exec(content)) !== null) {
    showtimes.push({
      movie_title: null,
      show_date: match[1],
      show_time: match[2],
      screen_type: match[3] || "Standard"
    });
  }
  
  return showtimes;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { textContent, cinemaName, branchName, screenType } = await req.json();

    if (!textContent) {
      return new Response(
        JSON.stringify({ error: "لم يتم توفير نص" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // الحصول على تاريخ اليوم والغد
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const todayStr = today.toISOString().split('T')[0];
    const tomorrowStr = tomorrow.toISOString().split('T')[0];

    // استخدام Lovable AI API
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${Deno.env.get("LOVABLE_API_KEY")}`,
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "user",
            content: `أنت مساعد لاستخراج أوقات عروض الأفلام من النصوص.

قم بتحليل هذا النص واستخرج جميع أوقات العروض المتاحة.

النص:
${textContent}

معلومات مهمة:
- السينما: ${cinemaName || "غير محدد"}
- الفرع: ${branchName || "غير محدد"}
- نوع الشاشة الافتراضي: ${screenType || "Standard"}
- تاريخ اليوم: ${todayStr}
- تاريخ الغد: ${tomorrowStr}

أرجع البيانات بتنسيق JSON فقط بدون أي نص إضافي:
{
  "showtimes": [
    {
      "movie_title": "اسم الفيلم",
      "show_date": "YYYY-MM-DD",
      "show_time": "HH:MM",
      "screen_type": "${screenType || "Standard"}"
    }
  ]
}

ملاحظات:
- التاريخ يجب أن يكون بتنسيق YYYY-MM-DD
- الوقت يجب أن يكون بتنسيق 24 ساعة HH:MM
- إذا كان التاريخ "اليوم" أو "today" استخدم: ${todayStr}
- إذا كان التاريخ "غداً" أو "غدا" أو "tomorrow" استخدم: ${tomorrowStr}
- إذا كان التاريخ بتنسيق مختلف (مثل 15/1 أو January 15) حوله إلى YYYY-MM-DD
- استخدم نوع الشاشة: ${screenType || "Standard"} لجميع الأوقات إلا إذا كان محدداً بشكل مختلف في النص`
          }
        ],
        max_tokens: 4096
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI API error:", errorText);
      return new Response(
        JSON.stringify({ error: "فشل في تحليل النص", details: errorText }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || "";
    
    // استخراج JSON من الرد
    let extractedData;
    try {
      // محاولة استخراج JSON من النص
      let jsonString = content;
      
      // إزالة علامات markdown إن وجدت
      const jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/);
      if (jsonMatch) {
        jsonString = jsonMatch[1].trim();
      } else {
        // محاولة إيجاد كائن JSON مباشرة
        const objectMatch = content.match(/\{[\s\S]*\}/);
        if (objectMatch) {
          jsonString = objectMatch[0];
        }
      }
      
      extractedData = JSON.parse(jsonString);
    } catch (parseError) {
      console.error("JSON parse error:", parseError, "Content:", content);
      
      // محاولة استخراج البيانات يدوياً
      const manualExtract = extractShowtimesManually(content);
      if (manualExtract.length > 0) {
        extractedData = { showtimes: manualExtract };
      } else {
        return new Response(
          JSON.stringify({ 
            error: "فشل في تحليل البيانات المستخرجة",
            rawContent: content 
          }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    return new Response(
      JSON.stringify(extractedData),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error: unknown) {
    console.error("Error:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

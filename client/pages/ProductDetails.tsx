import { useEffect, useMemo, useState } from "react";
import { useLocation, useParams, useNavigate } from "react-router-dom";
import { Camera, Search, X } from "lucide-react";
import { CameraDropdown } from "@/components/ui/CameraDropdown";
import { hasAuthSession, tokenStore } from "@/lib/auth";
import { getStoredRestrictions } from "@/lib/restrictionsStore";
import { AnalyzeProductPayload } from "@shared/ai";
import {
  BrowseProductsResponse,
  ProductDetailsData,
  fetchProductDetails,
  fetchHealthVerdict,
  getMeDetails,
  UserDetailsResponse,
} from "@shared/api";

// ✅ УДАЛЕНА локальная fetchHealthVerdict которая шла на /api/v1/product/product-scans/request
// Теперь используем fetchHealthVerdict из @shared/api → /api/ai/health-verdict → Express → AI

type BrowseProduct = BrowseProductsResponse["items"][number];

type OpenFoodFactsProduct = {
  code?: string;
  product_name?: string;
  product_name_en?: string;
  brands?: string;
  ingredients_text?: string;
  ingredients_text_en?: string;
  serving_size?: string;
  categories?: string;
  categories_tags?: string[];
  image_front_url?: string;
  image_url?: string;
  nutriscore_grade?: string;
  nutrition_grades?: string;
  nutriments?: {
    "energy-kcal_serving"?: number;
    "energy-kcal_100g"?: number;
    fat_serving?: number;
    fat_100g?: number;
    "saturated-fat_serving"?: number;
    "saturated-fat_100g"?: number;
    "trans-fat_serving"?: number;
    "trans-fat_100g"?: number;
    cholesterol_serving?: number;
    cholesterol_100g?: number;
    sodium_serving?: number;
    carbohydrates_100g?: number;
    carbohydrates_serving?: number;
    sugars_100g?: number;
    sugars_serving?: number;
    "added-sugars_serving"?: number;
    "added-sugars_100g"?: number;
    fiber_100g?: number;
    fiber_serving?: number;
    proteins_100g?: number;
    proteins_serving?: number;
    sodium_100g?: number;
    salt_100g?: number;
    "vitamin-a_serving"?: number;
    "vitamin-a_100g"?: number;
    "vitamin-c_serving"?: number;
    "vitamin-c_100g"?: number;
    calcium_serving?: number;
    calcium_100g?: number;
    iron_serving?: number;
    iron_100g?: number;
  };
};

type OpenFoodFactsSearchResponse = {
  products?: OpenFoodFactsProduct[];
};

type ProductDetailsState = {
  browseProduct?: BrowseProduct;
};

type NutritionRow = {
  name: string;
  amount: string;
  daily: string;
  bold?: boolean;
  indent?: 1 | 2;
  check?: boolean;
};

type HealthierAlternative = {
  code: string;
  name: string;
  calories: string;
  grade: string;
  image: string;
};

type CommentItem = {
  user: string;
  text: string;
  likes: number;
};

const NUTRI_RANK: Record<string, number> = {
  a: 0,
  b: 1,
  c: 2,
  d: 3,
  e: 4,
};

export default function ProductDetails() {
  const location = useLocation();
  const locationState = location.state as (ProductDetailsState & {
    verdict?: string;
    aiPhotoUrl?: string;
    aiProductName?: string;
  }) | null;
  const [verdict, setVerdict] = useState<string | null>(locationState?.verdict ?? null);
  const [isVerdictLoading, setIsVerdictLoading] = useState(false);
  const [userFile, setUserFile] = useState<File | null>(null);
  const { productId } = useParams<{ productId: string }>();
  const navigate = useNavigate();
  const browseProduct = locationState?.browseProduct;

  const [isLoading, setIsLoading] = useState(true);
  const [, setError] = useState("");
  const [productData, setProductData] = useState<ProductDetailsData | null>(null);
  const [alternatives, setAlternatives] = useState<HealthierAlternative[]>([]);
  const [comments, setComments] = useState<CommentItem[]>([
    { user: "Scan&FitUser", text: "y'all should try this", likes: 0 },
    { user: "Scan&FitUser", text: "ok", likes: 0 },
    { user: "Scan&FitUser", text: "no", likes: 1 },
  ]);
  const [searchQuery, setSearchQuery] = useState("");
  const [commentInput, setCommentInput] = useState("");
  const [expandedRows, setExpandedRows] = useState<Record<number, boolean>>({ 0: true });
  const isLoggedIn = hasAuthSession();
  const accessToken = tokenStore.getAccessToken();

  const isLikelyBarcode = (value: string) => /^\d{8,14}$/.test(value.trim());

  const searchName = useMemo(() => {
    const query = new URLSearchParams(location.search).get("name") ?? "";
    return query.trim() || browseProduct?.name || "";
  }, [location.search, browseProduct?.name]);

  const barcode = useMemo(() => {
    const fromQuery = new URLSearchParams(location.search).get("barcode") ?? "";
    if (isLikelyBarcode(fromQuery)) return fromQuery.trim();
    if (productId && isLikelyBarcode(productId)) return productId.trim();
    return "";
  }, [location.search, productId]);

  useEffect(() => {
    const loadRealProduct = async () => {
      setIsLoading(true);
      setError("");
      try {
        if (!searchName && !barcode) throw new Error("Product name or barcode required");
        const payload = await fetchProductDetails({
          barcode: barcode || undefined,
          name: searchName || undefined,
          brand: browseProduct?.brand || undefined,
          calories:
            typeof browseProduct?.caloriesPerServing === "number"
              ? browseProduct.caloriesPerServing
              : undefined,
        });
        setProductData(payload.product);
        setAlternatives(payload.alternatives);
      } catch (requestError) {
        console.error(requestError);
        setError("Failed to load product details");
        setProductData(null);
        setAlternatives([]);
      } finally {
        setIsLoading(false);
      }
    };
    void loadRealProduct();
  }, [barcode, searchName, browseProduct]);

  useEffect(() => {
    if (!isLoggedIn) {
      setVerdict(null);
      setIsVerdictLoading(false);
      return;
    }

    let ignore = false;

    const loadVerdict = async () => {
      setIsVerdictLoading(true);
      try {
        // Получаем данные пользователя через Vite proxy → Go Gateway
        let userDetails: UserDetailsResponse | null = null;
        try {
          userDetails = await getMeDetails(accessToken);
        } catch (e) {
          console.warn("[verdict] Could not load user details:", e);
        }

        // Проверяем что есть imageUrl — AI-сервис требует его
        const imageUrl =
          browseProduct?.imageUrl || productData?.image || undefined;

        if (!imageUrl || !imageUrl.startsWith("http")) {
          setVerdict("Нет фото продукта для AI-анализа");
          return;
        }

        const restrictions = getStoredRestrictions();

        // ✅ Правильный вызов: фронт → Express /api/ai/health-verdict → AI /analyze-scan-url
        const result = await fetchHealthVerdict({
          product: {
            name: searchName || productData?.name || "Unknown",
            imageUrl,
            brand: browseProduct?.brand || productData?.brand || undefined,
            calories:
              browseProduct?.caloriesPerServing ?? productData?.calories ?? undefined,
            ingredientsText: productData?.ingredientsText || undefined,
          },
          userDetails,
          restrictions,
        });

        if (!ignore) setVerdict(result.verdict);
      } catch (error) {
        console.error("[verdict] Error:", error);
        if (!ignore) setVerdict("AI verdict unavailable");
      } finally {
        if (!ignore) setIsVerdictLoading(false);
      }
    };

    void loadVerdict();
    return () => { ignore = true; };
  }, [accessToken, barcode, browseProduct, isLoggedIn, productData, searchName, userFile]);

  const productName =
    locationState?.aiProductName || browseProduct?.name || productData?.name || "Unknown product";
  const category = productData?.categories?.split(",")[0]?.trim() || "food";
  const imageUrl =
    locationState?.aiPhotoUrl || browseProduct?.imageUrl || productData?.image || "";
  const calories = Math.round(browseProduct?.caloriesPerServing ?? productData?.calories ?? 0);
  const grade = (browseProduct?.grade || productData?.nutriscore || "a").toUpperCase();
  const normalizedGrade: "A" | "B" | "C" | "D" | "E" =
    grade === "A" || grade === "B" || grade === "C" || grade === "D" || grade === "E" ? grade : "C";
  const foodGradeLabel = `${normalizedGrade}-`;
  const likePercent = browseProduct?.likePercent ?? 100;
  const votes = browseProduct?.votes ?? 0;
  const likes = browseProduct?.likes ?? 0;

  const gradeCellIndexByGrade: Record<"A" | "B" | "C" | "D" | "E", number> = { E: 1, D: 3, C: 5, B: 7, A: 8 };
  const gradeToneByGrade: Record<"A" | "B" | "C" | "D" | "E", string> = {
    A: "bg-[#067a66] text-white",
    B: "bg-[#1b9b4d] text-white",
    C: "bg-[#efb531] text-[#1f2b46]",
    D: "bg-[#e98732] text-white",
    E: "bg-[#d45443] text-white",
  };
  const gradeSummaryByGrade: Record<"A" | "B" | "C" | "D" | "E", string> = {
    A: "excellent choice", B: "better than average", C: "average quality", D: "below average", E: "poor quality",
  };
  const gradeCellIndex = gradeCellIndexByGrade[normalizedGrade];
  const scaleCells: Array<"tile" | "good" | "grade"> = Array.from({ length: 10 }, (_, i) => {
    if (i === gradeCellIndex) return "grade";
    return i > gradeCellIndex ? "good" : "tile";
  });

  const buildNutritionRows = (): NutritionRow[] => {
    const data = productData;
    if (!data) {
      if (browseProduct?.caloriesPerServing) {
        return [{ name: "Calories", amount: `${Math.round(browseProduct.caloriesPerServing)}Kcal`, daily: "2%", bold: true }];
      }
      return [];
    }
    const dailyValues = { calories: 2000, fat: 78, saturatedFat: 20, cholesterol: 300, sodium: 2300, carbs: 275, fiber: 25, sugars: 50, addedSugars: 50, protein: 50, vitaminA: 900, vitaminC: 90, calcium: 1300, iron: 18 };
    const percent = (value: number | null, daily: number) => value !== null && daily > 0 ? Math.round((value / daily) * 100) : 0;
    const fmt = (value: number, decimals = 1) => { const fixed = value.toFixed(decimals); return fixed.endsWith(".0") ? String(Math.round(value)) : fixed; };
    const rows: NutritionRow[] = [];
    if (data.calories !== null) rows.push({ name: "Calories", amount: `${Math.round(data.calories)}Kcal`, daily: `${percent(data.calories, dailyValues.calories)}%`, bold: true });
    if (data.fat !== null) rows.push({ name: "Total Fat", amount: `${fmt(data.fat)}g`, daily: `${percent(data.fat, dailyValues.fat)}%`, bold: true });
    if (data.saturatedFat !== null) rows.push({ name: "Saturated Fat", amount: `${fmt(data.saturatedFat)}g`, daily: `${percent(data.saturatedFat, dailyValues.saturatedFat)}%`, indent: 1, check: data.saturatedFat < dailyValues.saturatedFat / 3 });
    if (data.transFat !== null) rows.push({ name: "Trans Fat", amount: `${fmt(data.transFat)}g`, daily: "0%", indent: 1 });
    if (data.cholesterolMg !== null) rows.push({ name: "Cholesterol", amount: `${Math.round(data.cholesterolMg)}mg`, daily: `${percent(data.cholesterolMg, dailyValues.cholesterol)}%`, bold: true, check: data.cholesterolMg <= 20 });
    if (data.sodiumMg !== null) rows.push({ name: "Sodium", amount: `${Math.round(data.sodiumMg)}mg`, daily: `${percent(data.sodiumMg, dailyValues.sodium)}%`, bold: true });
    if (data.carbs !== null) rows.push({ name: "Total Carbohydrate", amount: `${fmt(data.carbs)}g`, daily: `${percent(data.carbs, dailyValues.carbs)}%`, bold: true });
    if (data.fiber !== null) rows.push({ name: "Dietary Fiber", amount: `${fmt(data.fiber)}g`, daily: `${percent(data.fiber, dailyValues.fiber)}%`, indent: 1, check: data.fiber >= 3 });
    if (data.sugars !== null) rows.push({ name: "Total Sugars", amount: `${fmt(data.sugars)}g`, daily: `${percent(data.sugars, dailyValues.sugars)}%`, indent: 1 });
    if (data.addedSugars !== null) rows.push({ name: "Added Sugars", amount: `${fmt(data.addedSugars)}g`, daily: `${percent(data.addedSugars, dailyValues.addedSugars)}%`, indent: 2 });
    if (data.protein !== null) rows.push({ name: "Protein", amount: `${fmt(data.protein)}g`, daily: `${percent(data.protein, dailyValues.protein)}%`, bold: true });
    if (data.vitaminAMcg !== null) rows.push({ name: "Vitamin A", amount: `${Math.round(data.vitaminAMcg)}mcg`, daily: `${percent(data.vitaminAMcg, dailyValues.vitaminA)}%`, check: data.vitaminAMcg >= 100 });
    if (data.vitaminCMg !== null) rows.push({ name: "Vitamin C", amount: `${fmt(data.vitaminCMg)}mg`, daily: `${percent(data.vitaminCMg, dailyValues.vitaminC)}%`, check: data.vitaminCMg >= 10 });
    if (data.calciumMg !== null) rows.push({ name: "Calcium", amount: `${fmt(data.calciumMg)}mg`, daily: `${percent(data.calciumMg, dailyValues.calcium)}%`, check: data.calciumMg >= 130 });
    if (data.ironMg !== null) rows.push({ name: "Iron", amount: `${fmt(data.ironMg)}mg`, daily: `${percent(data.ironMg, dailyValues.iron)}%`, check: data.ironMg >= 2 });
    return rows;
  };

  const nutritionRows = buildNutritionRows();
  const ingredientsFallback = productData?.ingredientsText || "Ingredients not available";

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentInput.trim()) return;
    setComments((prev) => [...prev, { user: "Scan&FitUser", text: commentInput.trim(), likes: 0 }]);
    setCommentInput("");
  };

  const likeComment = (index: number) => {
    setComments((prev) => prev.map((c, i) => (i === index ? { ...c, likes: c.likes + 1 } : c)));
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500 mx-auto mb-4" />
          <p className="text-gray-500">Loading product details...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f5f5f0]">
      <main className="max-w-[820px] mx-auto px-4 py-6">

        {/* Product header */}
        <section className="bg-white rounded-[16px] px-[18px] pt-6 pb-5 shadow mb-4">
          <div className="flex gap-4 items-start">
            {imageUrl && (
              <img src={imageUrl} alt={productName} className="w-[100px] h-[100px] object-contain rounded-[8px] bg-[#f5f5f0] shrink-0" />
            )}
            <div className="flex-1 min-w-0">
              <h1 className="text-[20px] md:text-[28px] font-extrabold text-[#1f2b42] m-0 mb-1">{productName}</h1>
              <p className="text-[13px] md:text-[18px] text-[#6f6f6f] m-0 mb-2">{category}</p>
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`inline-flex items-center justify-center w-10 h-10 rounded-full text-[18px] font-extrabold ${gradeToneByGrade[normalizedGrade]}`}>
                  {normalizedGrade}
                </span>
                <span className="text-[13px] md:text-[18px] text-[#3f4a60]">{gradeSummaryByGrade[normalizedGrade]}</span>
                {calories > 0 && <span className="text-[13px] md:text-[18px] text-[#6f6f6f]">· {calories} kcal</span>}
              </div>
            </div>
          </div>
        </section>

        {/* Health Verdict */}
        {isLoggedIn && (
          <section className="max-w-[820px] mx-auto mt-5">
            <div className="bg-white rounded-[16px] px-[18px] pt-4 pb-[14px] text-[#232d3f] mb-4 shadow">
              <h2 className="m-0 mb-2 text-[14px] md:text-[25px] font-extrabold">Health Verdict</h2>
              <div className="text-[15px] md:text-[20px] font-semibold">
                {isVerdictLoading ? (
                  <span className="text-gray-400">Анализируется... (может занять до 60 секунд)</span>
                ) : (
                  verdict || "AI verdict unavailable"
                )}
              </div>
            </div>
            <div className="rounded-[14px] bg-[#fff7e9] border-l-8 border-[#e95c0b] px-6 py-6 mt-2">
              <div className="text-[18px] md:text-[22px] font-bold text-[#c2410c]">
                This information is for educational purposes only and should not be considered medical advice. Always consult a healthcare professional for dietary concerns.
              </div>
            </div>
          </section>
        )}

        {/* Nutrition table */}
        {nutritionRows.length > 0 && (
          <section className="bg-white rounded-[16px] px-[18px] pt-4 pb-5 shadow mt-4">
            <h2 className="m-0 mb-3 text-[14px] md:text-[25px] font-extrabold text-[#1f2b42]">Nutrition Facts</h2>
            <table className="w-full border-collapse">
              <tbody>
                {nutritionRows.map((row, index) => (
                  <tr key={`${row.name}-${index}`}>
                    <td className={`border-b border-[#cfcfcf] py-[6px] text-[11px] md:text-[23px] text-[#3f3f36] ${row.bold ? "font-extrabold" : ""} ${row.indent === 1 ? "pl-4" : row.indent === 2 ? "pl-8" : ""}`}>
                      {row.name}
                    </td>
                    <td className="border-b border-[#cfcfcf] py-[6px] text-right text-[11px] md:text-[23px] text-[#3f3f36]">{row.amount}</td>
                    <td className="border-b border-[#cfcfcf] py-[6px] text-center text-[11px] md:text-[23px] text-[#3f3f36]">{row.daily}</td>
                    <td className="border-b border-[#cfcfcf] py-[6px] text-center text-[11px] md:text-[23px] font-extrabold text-[#3f3f36]">{row.check ? "✓" : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-3 pt-2 px-4 text-[11px] md:text-[24px] leading-[1.2]">
              <span className="font-bold">Ingredients:</span><br />{ingredientsFallback}
            </div>
          </section>
        )}

        {/* Healthier Alternatives */}
        <section className="max-w-[820px] mx-auto mt-5 bg-white rounded-[16px] px-[18px] pt-4 pb-[14px] text-[#222c3f] shadow">
          <h2 className="m-0 text-[14px] md:text-[25px] font-extrabold">Healthier Alternatives</h2>
          <p className="m-0 mt-[2px] mb-[10px] text-[11px] md:text-[24px] text-[#2e3a4f]">{alternatives.length} other choices</p>
          <ul className="list-none m-0 p-0">
            {alternatives.map((item, index) => (
              <li key={item.code || `${item.name}-${index}`} className={`grid grid-cols-[90px_1fr] gap-[14px] items-center py-[14px] ${index === 0 ? "" : "border-t border-[#d3d3d3]"}`}>
                <img className="w-[56px] h-[56px] object-cover rounded-[2px] bg-[#ddd] ml-[6px]" src={item.image} alt={item.name} />
                <div>
                  <p className="m-0 mb-1 text-[11px] md:text-[24px] font-medium">{item.name}</p>
                  <div className="flex items-center gap-2 text-[#6f6f6f] text-[11px] md:text-[24px]">
                    <span className="w-[26px] h-[26px] rounded-full bg-[#0f7a5b] text-white inline-flex items-center justify-center text-[16px] font-bold">{item.grade}</span>
                    <span>{item.calories}</span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* Comments */}
        <section className="max-w-[820px] mx-auto mt-5 bg-white rounded-[16px] px-5 pt-5 pb-6 text-[#1f2b42] shadow">
          <h2 className="m-0 mb-4 text-[14px] md:text-[25px] font-extrabold">{comments.length} Comments</h2>
          <div className="flex flex-col">
            {comments.map((comment, index) => (
              <article key={`${comment.user}-${index}-${comment.text}`} className="grid grid-cols-[46px_1fr] md:grid-cols-[62px_1fr] gap-3 md:gap-4 py-3">
                <div className="w-[46px] h-[46px] md:w-[62px] md:h-[62px] border-2 border-[#9f9f9f] rounded-full relative">
                  <span className="absolute w-[14px] h-[14px] md:w-[20px] md:h-[20px] border-2 border-[#9f9f9f] rounded-full top-[6px] md:top-[8px] left-1/2 -translate-x-1/2" />
                  <span className="absolute w-[24px] h-[14px] md:w-[34px] md:h-[20px] border-2 border-[#9f9f9f] border-t-0 rounded-b-[18px] bottom-[6px] md:bottom-[8px] left-1/2 -translate-x-1/2" />
                </div>
                <div className={`${index > 0 ? "border-t border-[#d1d1d1] pt-4" : ""}`}>
                  <h3 className="m-0 mb-1 text-[20px] md:text-[24px] font-extrabold">{comment.user}</h3>
                  <p className="m-0 mb-2 text-[18px] md:text-[20px] font-semibold leading-[1.2] break-words">{comment.text}</p>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-4 md:gap-6">
                      <button type="button" className="border-0 bg-transparent p-0 cursor-pointer text-[18px] md:text-[20px] font-bold text-[#1f2b42]">Reply</button>
                      <button type="button" onClick={() => likeComment(index)} className="border-0 bg-transparent p-0 cursor-pointer text-[18px] md:text-[20px] font-bold text-[#1f2b42]">Like</button>
                      <span className="inline-flex items-center gap-1.5 text-[18px] md:text-[20px] font-bold">
                        <span className="text-[14px] md:text-[16px] leading-none">❤</span>
                        <span>{comment.likes}</span>
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-2 text-[14px] md:text-[18px] text-[#3f4a60] select-none">••• <span>▾</span></span>
                  </div>
                </div>
              </article>
            ))}
          </div>
          <form onSubmit={handleCommentSubmit} className="mt-3 border-2 border-[#17b74c] rounded-[14px] bg-white p-2 flex items-center gap-2">
            <input
              id="commentInput"
              type="text"
              value={commentInput}
              onChange={(e) => setCommentInput(e.target.value)}
              placeholder="Add your comment here"
              maxLength={200}
              className="flex-1 border-0 outline-none px-2.5 py-1.5 text-[20px] md:text-[22px] font-bold text-[#1f2b42] placeholder:text-[#b2b2b2]"
            />
            <button type="submit" className="border-0 rounded-full bg-[#17b74c] text-white text-[20px] md:text-[22px] font-extrabold px-5 py-2 hover:bg-[#10963d] cursor-pointer">Post</button>
          </form>
        </section>

      </main>
    </div>
  );
}
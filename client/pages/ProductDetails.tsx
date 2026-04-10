import { useEffect, useMemo, useState } from "react";
import { useLocation, useParams, useNavigate } from "react-router-dom";
import { Camera, Search, X } from "lucide-react";
import { BrowseProductsResponse } from "@shared/api";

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

type OpenFoodFactsMappedProduct = {
  name: string;
  brand: string;
  image: string;
  ingredientsText: string;
  servingSize: string;
  categories: string;
  nutriscore: string;
  calories: number | null;
  fat: number | null;
  saturatedFat: number | null;
  transFat: number | null;
  cholesterolMg: number | null;
  sodiumMg: number | null;
  carbs: number | null;
  fiber: number | null;
  sugars: number | null;
  addedSugars: number | null;
  protein: number | null;
  vitaminAMcg: number | null;
  vitaminCMg: number | null;
  calciumMg: number | null;
  ironMg: number | null;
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

const OFF_PRIMARY_BASE = "https://world.openfoodfacts.org";
const OFF_FALLBACK_BASE = "https://world.openfoodfacts.net";

const looksLikeJson = (input: string) => {
  const trimmed = input.trim();
  return trimmed.startsWith("{") || trimmed.startsWith("[");
};

const normalizeProductName = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const pickBestNameMatch = (products: OpenFoodFactsProduct[], query: string, browseProduct?: BrowseProduct) => {
  if (!products.length) return null;

  const normalizedQuery = normalizeProductName(query);
  const queryWords = normalizedQuery.split(" ").filter(Boolean);
  const browseBrand = normalizeProductName(browseProduct?.brand || "");
  const browseCalories = browseProduct?.caloriesPerServing ?? null;

  const withName = products.filter((product) => !!(product.product_name || product.product_name_en)?.trim());

  const scored = withName
    .map((product) => {
      const name = product.product_name || product.product_name_en || "";
      const normalizedName = normalizeProductName(name);
      let score = 0;

      if (normalizedName === normalizedQuery) score += 400;
      else if (normalizedName.startsWith(normalizedQuery)) score += 250;
      else if (normalizedName.includes(normalizedQuery)) score += 180;

      if (queryWords.length > 0) {
        const coveredWords = queryWords.filter((word) => normalizedName.includes(word)).length;
        score += Math.round((coveredWords / queryWords.length) * 120);
      }

      const brand = normalizeProductName(product.brands || "");
      if (browseBrand && brand && (brand.includes(browseBrand) || browseBrand.includes(brand))) {
        score += 40;
      }

      if (browseCalories !== null && browseCalories > 0) {
        const kcal = product.nutriments?.["energy-kcal_serving"] ?? product.nutriments?.["energy-kcal_100g"];
        if (typeof kcal === "number" && Number.isFinite(kcal)) {
          const delta = Math.abs(kcal - browseCalories);
          if (delta <= 5) score += 55;
          else if (delta <= 15) score += 35;
          else if (delta <= 30) score += 15;
          else score -= 20;
        }
      }

      return { product, score };
    })
    .sort((first, second) => second.score - first.score);

  const best = scored[0];
  if (!best || best.score < 90) {
    return null;
  }

  return best.product;
};

const fetchOpenFoodFactsJson = async <T,>(pathAndQuery: string): Promise<T> => {
  const bases = [OFF_PRIMARY_BASE, OFF_FALLBACK_BASE];

  for (const base of bases) {
    try {
      const response = await fetch(`${base}${pathAndQuery}`, {
        headers: {
          Accept: "application/json",
        },
      });

      if (!response.ok) {
        continue;
      }

      const contentType = response.headers.get("content-type") || "";
      if (contentType.toLowerCase().includes("application/json")) {
        return (await response.json()) as T;
      }

      const text = await response.text();
      if (!looksLikeJson(text)) {
        continue;
      }

      return JSON.parse(text) as T;
    } catch (error) {
      console.error(error);
    }
  }

  throw new Error("Open Food Facts is temporarily unavailable");
};

export default function ProductDetails() {
  const { productId } = useParams<{ productId: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const locationState = location.state as ProductDetailsState | null;
  const browseProduct = locationState?.browseProduct;

  const [isLoading, setIsLoading] = useState(true);
  const [, setError] = useState("");
  const [productData, setProductData] = useState<OpenFoodFactsMappedProduct | null>(null);
  const [currentProductRaw, setCurrentProductRaw] = useState<OpenFoodFactsProduct | null>(null);
  const [alternatives, setAlternatives] = useState<HealthierAlternative[]>([]);
  const [comments, setComments] = useState<CommentItem[]>([
    { user: "Scan&FitUser", text: "y'all should try this", likes: 0 },
    { user: "Scan&FitUser", text: "ok", likes: 0 },
    { user: "Scan&FitUser", text: "no", likes: 1 },
  ]);
  const [searchQuery, setSearchQuery] = useState("");
  const [commentInput, setCommentInput] = useState("");
  const [expandedRows, setExpandedRows] = useState<Record<number, boolean>>({ 0: true });

  const isLikelyBarcode = (value: string) => /^\d{8,14}$/.test(value.trim());

  const mapOpenFoodFactsProduct = (p: OpenFoodFactsProduct): OpenFoodFactsMappedProduct => {
    const n = p.nutriments || {};
    const servingOr100g = (servingValue?: number, value100g?: number) =>
      servingValue ?? value100g ?? null;
    const gramsToMg = (grams?: number) => (typeof grams === "number" && Number.isFinite(grams) ? grams * 1000 : null);

    return {
      name: p.product_name || p.product_name_en || "",
      brand: p.brands || "",
      image: p.image_front_url || p.image_url || "",
      ingredientsText: p.ingredients_text || p.ingredients_text_en || "",
      servingSize: p.serving_size || "100 g",
      categories: p.categories || "",
      nutriscore: (p.nutriscore_grade || p.nutrition_grades || "").toUpperCase(),
      calories: servingOr100g(n["energy-kcal_serving"], n["energy-kcal_100g"]),
      fat: servingOr100g(n.fat_serving, n.fat_100g),
      saturatedFat: servingOr100g(n["saturated-fat_serving"], n["saturated-fat_100g"]),
      transFat: servingOr100g(n["trans-fat_serving"], n["trans-fat_100g"]),
      cholesterolMg: gramsToMg(servingOr100g(n.cholesterol_serving, n.cholesterol_100g) ?? undefined),
      sodiumMg: gramsToMg(servingOr100g(n.sodium_serving, n.sodium_100g) ?? undefined),
      carbs: servingOr100g(n.carbohydrates_serving, n.carbohydrates_100g),
      fiber: servingOr100g(n.fiber_serving, n.fiber_100g),
      sugars: servingOr100g(n.sugars_serving, n.sugars_100g),
      addedSugars: servingOr100g(n["added-sugars_serving"], n["added-sugars_100g"]),
      protein: servingOr100g(n.proteins_serving, n.proteins_100g),
      vitaminAMcg: servingOr100g(n["vitamin-a_serving"], n["vitamin-a_100g"]),
      vitaminCMg: servingOr100g(n["vitamin-c_serving"], n["vitamin-c_100g"]),
      calciumMg: servingOr100g(n.calcium_serving, n.calcium_100g),
      ironMg: servingOr100g(n.iron_serving, n.iron_100g),
    };
  };

  const searchName = useMemo(() => {
    const query = new URLSearchParams(location.search).get("name") ?? "";
    return query.trim() || browseProduct?.name || "";
  }, [location.search, browseProduct?.name]);

  const barcode = useMemo(() => {
    const fromQuery = new URLSearchParams(location.search).get("barcode") ?? "";
    if (isLikelyBarcode(fromQuery)) {
      return fromQuery.trim();
    }

    if (productId && isLikelyBarcode(productId)) {
      return productId.trim();
    }

    return "";
  }, [location.search, productId]);

  const safeNum = (value: unknown, fallback: number) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  };

  const healthScore = (product: OpenFoodFactsProduct) => {
    const nutriments = product.nutriments || {};
    const grade = (product.nutriscore_grade || "e").toLowerCase();
    const kcal = safeNum(nutriments["energy-kcal_100g"], 999);
    const sugar = safeNum(nutriments.sugars_100g, 99);
    const salt = safeNum(nutriments.salt_100g, 9);

    return (NUTRI_RANK[grade] ?? 4) * 100 + kcal * 0.4 + sugar * 2 + salt * 20;
  };

  useEffect(() => {
    const loadRealProduct = async () => {
      setIsLoading(true);
      setError("");

      if (barcode) {
        try {
          const barcodeData = await fetchOpenFoodFactsJson<{ status?: number; product?: OpenFoodFactsProduct }>(
            `/api/v2/product/${encodeURIComponent(barcode)}.json?fields=product_name,brands,categories,ingredients_text,serving_size,image_front_url,image_url,nutriments,nutriscore_grade,categories_tags`,
          );
          if (barcodeData.status === 1 && barcodeData.product) {
            setCurrentProductRaw(barcodeData.product);
            setProductData(mapOpenFoodFactsProduct(barcodeData.product));
            setIsLoading(false);
            return;
          }
        } catch (requestError) {
          console.error(requestError);
        }
      }

      const tryQueries = searchName ? [searchName] : [];

      for (const query of tryQueries) {
        try {
          const path =
            "/cgi/search.pl?" +
            `search_terms=${encodeURIComponent(query)}` +
            "&search_simple=1&action=process&json=1&page_size=25";

          const data = await fetchOpenFoodFactsJson<OpenFoodFactsSearchResponse>(path);
          const foundProduct = pickBestNameMatch(data.products || [], query, browseProduct);

          if (foundProduct) {
            setCurrentProductRaw(foundProduct);
            setProductData(mapOpenFoodFactsProduct(foundProduct));
            setIsLoading(false);
            return;
          }
        } catch (requestError) {
          console.error(requestError);
        }
      }

      setError("Failed to load product details");
      setIsLoading(false);
    };

    void loadRealProduct();
  }, [barcode, searchName, browseProduct]);

  useEffect(() => {
    const loadAlternatives = async () => {
      if (!currentProductRaw) {
        setAlternatives([]);
        return;
      }

      const categoryTag = currentProductRaw.categories_tags?.[0] || "en:fruits";

      try {
        const path =
          "/cgi/search.pl" +
          "?action=process&json=1" +
          "&tagtype_0=categories&tag_contains_0=contains" +
          `&tag_0=${encodeURIComponent(categoryTag)}` +
          "&page_size=200";

        const data = await fetchOpenFoodFactsJson<OpenFoodFactsSearchResponse>(path);
        const candidates = (data.products || [])
          .filter((product) => !!product && !!product.code && !!product.product_name)
          .filter((product) => product.code !== currentProductRaw.code)
          .filter((product) => !!(product.image_front_url || product.image_url))
          .sort((first, second) => healthScore(first) - healthScore(second));

        const mapped = candidates.slice(0, 10).map((product) => {
          const nutriments = product.nutriments || {};
          const kcal = nutriments["energy-kcal_serving"] ?? nutriments["energy-kcal_100g"] ?? "?";
          const serving = product.serving_size || "100g";

          return {
            code: product.code || product.product_name || "unknown",
            name: product.product_name || "Unknown product",
            image: product.image_front_url || product.image_url || "",
            grade: (product.nutriscore_grade || "a").toUpperCase(),
            calories: `${kcal} calories / ${serving}`,
          };
        });

        setAlternatives(mapped);
      } catch (error) {
        console.error(error);
        setAlternatives([]);
      }
    };

    void loadAlternatives();
  }, [currentProductRaw]);

  const productName = browseProduct?.name || productData?.name || "Unknown product";
  const category = productData?.categories.split(",")[0]?.trim() || "food";
  const imageUrl = browseProduct?.imageUrl || productData?.image || "";
  const calories = Math.round(
    browseProduct?.caloriesPerServing ??
    productData?.calories ??
    0,
  );
  const grade = (browseProduct?.grade || productData?.nutriscore || "a").toUpperCase();
  const normalizedGrade: "A" | "B" | "C" | "D" | "E" =
    grade === "A" || grade === "B" || grade === "C" || grade === "D" || grade === "E"
      ? grade
      : "C";
  const foodGradeLabel = `${normalizedGrade}-`;
  const likePercent = browseProduct?.likePercent ?? 100;
  const votes = browseProduct?.votes ?? 0;
  const likes = browseProduct?.likes ?? 0;
  const gradeCellIndexByGrade: Record<"A" | "B" | "C" | "D" | "E", number> = {
    E: 1,
    D: 3,
    C: 5,
    B: 7,
    A: 8,
  };
  const gradeToneByGrade: Record<"A" | "B" | "C" | "D" | "E", string> = {
    A: "bg-[#067a66] text-white",
    B: "bg-[#1b9b4d] text-white",
    C: "bg-[#efb531] text-[#1f2b46]",
    D: "bg-[#e98732] text-white",
    E: "bg-[#d45443] text-white",
  };
  const gradeSummaryByGrade: Record<"A" | "B" | "C" | "D" | "E", string> = {
    A: "excellent choice",
    B: "better than average",
    C: "average quality",
    D: "below average",
    E: "poor quality",
  };
  const gradeCellIndex = gradeCellIndexByGrade[normalizedGrade];
  const scaleCells: Array<"tile" | "good" | "grade"> = Array.from({ length: 10 }, (_, index) => {
    if (index === gradeCellIndex) return "grade";
    return index > gradeCellIndex ? "good" : "tile";
  });

  const buildNutritionRows = (): NutritionRow[] => {
    const data = productData;
    if (!data) {
      if (browseProduct?.caloriesPerServing) {
        return [{ name: "Calories", amount: `${Math.round(browseProduct.caloriesPerServing)}Kcal`, daily: "2%", bold: true }];
      }
      return [];
    }

    const dailyValues = {
      calories: 2000,
      fat: 78,
      saturatedFat: 20,
      cholesterol: 300,
      sodium: 2300,
      carbs: 275,
      fiber: 25,
      sugars: 50,
      addedSugars: 50,
      protein: 50,
      vitaminA: 900,
      vitaminC: 90,
      calcium: 1300,
      iron: 18,
    };

    const percent = (value: number | null, daily: number) =>
      value !== null && daily > 0 ? Math.round((value / daily) * 100) : 0;
    const fmt = (value: number, decimals = 1) => {
      const fixed = value.toFixed(decimals);
      return fixed.endsWith(".0") ? String(Math.round(value)) : fixed;
    };

    const rows: NutritionRow[] = [];

    if (data.calories !== null) {
      rows.push({
        name: "Calories",
        amount: `${Math.round(data.calories)}Kcal`,
        daily: `${percent(data.calories, dailyValues.calories)}%`,
        bold: true,
      });
    }

    if (data.fat !== null) {
      rows.push({
        name: "Total Fat",
        amount: `${fmt(data.fat)}g`,
        daily: `${percent(data.fat, dailyValues.fat)}%`,
        bold: true,
      });
    }

    if (data.saturatedFat !== null) {
      rows.push({
        name: "Saturated Fat",
        amount: `${fmt(data.saturatedFat)}g`,
        daily: `${percent(data.saturatedFat, dailyValues.saturatedFat)}%`,
        indent: 1,
        check: data.saturatedFat < dailyValues.saturatedFat / 3,
      });
    }

    if (data.transFat !== null) {
      rows.push({
        name: "Trans Fat",
        amount: `${fmt(data.transFat)}g`,
        daily: "0%",
        indent: 1,
      });
    }

    if (data.cholesterolMg !== null) {
      rows.push({
        name: "Cholesterol",
        amount: `${Math.round(data.cholesterolMg)}mg`,
        daily: `${percent(data.cholesterolMg, dailyValues.cholesterol)}%`,
        bold: true,
        check: data.cholesterolMg <= 20,
      });
    }

    if (data.sodiumMg !== null) {
      rows.push({
        name: "Sodium",
        amount: `${Math.round(data.sodiumMg)}mg`,
        daily: `${percent(data.sodiumMg, dailyValues.sodium)}%`,
        bold: true,
        check: data.sodiumMg < dailyValues.sodium / 2,
      });
    }

    if (data.carbs !== null) {
      rows.push({
        name: "Total Carbohydrate",
        amount: `${fmt(data.carbs)}g`,
        daily: `${percent(data.carbs, dailyValues.carbs)}%`,
        bold: true,
      });
    }

    if (data.fiber !== null) {
      rows.push({
        name: "Dietary Fiber",
        amount: `${fmt(data.fiber)}g`,
        daily: `${percent(data.fiber, dailyValues.fiber)}%`,
        indent: 1,
        check: data.fiber > dailyValues.fiber / 2,
      });
    }

    if (data.sugars !== null) {
      rows.push({
        name: "Sugars",
        amount: `${fmt(data.sugars)}g`,
        daily: `${percent(data.sugars, dailyValues.sugars)}%`,
        indent: 1,
        check: data.sugars < 5,
      });
    }

    if (data.addedSugars !== null) {
      rows.push({
        name: "Added Sugars",
        amount: `${fmt(data.addedSugars)}g`,
        daily: `${percent(data.addedSugars, dailyValues.addedSugars)}%`,
        indent: 2,
        check: data.addedSugars <= 5,
      });
    }

    if (data.protein !== null) {
      rows.push({
        name: "Protein",
        amount: `${fmt(data.protein)}g`,
        daily: `${percent(data.protein, dailyValues.protein)}%`,
        bold: true,
      });
    }

    if (data.vitaminAMcg !== null) {
      rows.push({
        name: "Vitamin A",
        amount: `${Math.round(data.vitaminAMcg)}mcg`,
        daily: `${percent(data.vitaminAMcg, dailyValues.vitaminA)}%`,
        bold: true,
      });
    }

    if (data.vitaminCMg !== null) {
      rows.push({
        name: "Vitamin C",
        amount: `${fmt(data.vitaminCMg)}mg`,
        daily: `${percent(data.vitaminCMg, dailyValues.vitaminC)}%`,
        bold: true,
      });
    }

    if (data.calciumMg !== null) {
      rows.push({
        name: "Calcium",
        amount: `${Math.round(data.calciumMg)}mg`,
        daily: `${percent(data.calciumMg, dailyValues.calcium)}%`,
        bold: true,
        check: true,
      });
    }

    if (data.ironMg !== null) {
      rows.push({
        name: "Iron",
        amount: `${fmt(data.ironMg, 2)}mg`,
        daily: `${percent(data.ironMg, dailyValues.iron)}%`,
        bold: true,
        check: true,
      });
    }

    return rows.length > 0 ? rows : [];
  };

  const foodGradeRows = [
    {
      icon: "info",
      text: "Keto: net carbs -20g",
      body: "If you are following a ketogenic diet (keto), you need to restrict your daily carbohydrate intake so that your body enters ketosis. For most people, this means less than 50 net carbs per day. Net carbs are calculated by subtracting fiber from total carbs. Example: A product with 26 grams of total carbohydrates and 9 grams of fiber will have 17 grams net carbs. Math equation: 26 - 9 = 17. IMPORTANT: Net carbs are per serving. Make sure you know your serving size or else you may go over your planned intake and exit ketosis.",
    },
    {
      icon: "info",
      text: "For dieters: FoodPoints value is 0",
      body: "FoodPoints and personalized grade in the Scan&Fit style are not provided by Open Food Facts and should be calculated with your own JavaScript formula.",
    },
    {
      icon: "check",
      text: "This product is minimally processed",
      body: "Processing level can be estimated using ingredients and additives from Open Food Facts data.",
    },
    {
      icon: "info",
      text: "VERY high fiber >40% DV. Proceed slowly",
      body: "High fiber can improve satiety, but increasing fiber too quickly may cause digestive discomfort.",
    },
    {
      icon: "info",
      text: "Frozen veggies - healthier than fresh?",
      body: "Frozen produce can retain nutrients very well and is often comparable to fresh alternatives.",
    },
    {
      icon: "info",
      text: "Low sodium veggies? Yes you can!",
      body: "Check sodium per 100g and prefer products with low sodium and no added salt.",
    },
  ];
  const nutritionRows: NutritionRow[] = buildNutritionRows();
  const servingSizeLabel = productData?.servingSize || "100 g";
  const ingredientsFallback = (() => {
    if (productData?.ingredientsText?.trim()) {
      return productData.ingredientsText.trim();
    }

    if (/(vegetable|fruit|produce)/i.test(category) && productName.trim()) {
      return `${productName.trim().toLowerCase()}.`;
    }

    return "Ingredient data not available.";
  })();
  const toggleRow = (index: number) => {
    setExpandedRows((previous) => ({
      ...previous,
      [index]: !previous[index],
    }));
  };

  const likeComment = (index: number) => {
    setComments((previous) =>
      previous.map((comment, commentIndex) =>
        commentIndex === index
          ? { ...comment, likes: comment.likes + 1 }
          : comment,
      ),
    );
  };

  const handleCommentSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const text = commentInput.trim();
    if (!text) {
      return;
    }

    setComments((previous) => [
      ...previous,
      {
        user: "Scan&FitUser",
        text,
        likes: 0,
      },
    ]);
    setCommentInput("");
  };

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-white border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-28 flex items-center justify-between gap-6">
          <a href="/" className="inline-flex items-center shrink-0">
            <img src="/yuka-logo.svg" alt="Scan&Fit" className="h-14 w-auto" />
          </a>

          <div className="hidden lg:flex items-center flex-1 max-w-[600px]">
            <div className="relative w-full">
              <input
                type="text"
                placeholder="Search products by name or barcode number"
                value={searchQuery}
                onChange={(event) => {
                  setSearchQuery(event.target.value);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    const query = searchQuery.trim() || "snickers";
                    navigate(`/search?query=${encodeURIComponent(query)}`);
                  }
                }}
                className="w-full h-12 pl-6 pr-14 text-base text-slate-500 placeholder:text-slate-400 border-2 border-[#4b5679] rounded-full bg-white/70 focus:outline-none focus:ring-0"
              />
              <button
                type="button"
                onClick={() => {
                  const query = searchQuery.trim() || "snickers";
                  navigate(`/search?query=${encodeURIComponent(query)}`);
                }}
                className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 bg-[#4ea2f1] text-white rounded-full flex items-center justify-center hover:bg-[#3e90dd] transition"
              >
                <Search size={22} strokeWidth={2.75} />
              </button>
            </div>
          </div>

          <button className="lg:hidden w-10 h-10 flex flex-col justify-center gap-1.5" aria-label="Toggle navigation" type="button">
            <span className="h-0.5 w-6 bg-slate-700 rounded"></span>
            <span className="h-0.5 w-6 bg-slate-700 rounded"></span>
            <span className="h-0.5 w-6 bg-slate-700 rounded"></span>
          </button>

          <nav className="hidden lg:flex items-center gap-10 text-[17px] font-bold text-slate-700 shrink-0">
            <a href="https://yuka.io/en/team/" className="hover:text-slate-900 transition" title="Team"><Camera size={28} /></a>
            <a href="https://yuka.io/en/app/" className="hover:text-slate-900 transition">Application</a>
            <button type="button" onClick={() => navigate("/")} className="hover:text-slate-900 transition">Browse</button>
            <button
              id="openLoginBtn"
              type="button"
              onClick={() => navigate("/")}
              className="hover:text-slate-900 transition"
            >
              Login
            </button>
          </nav>
        </div>
      </header>

      <div className="h-28"></div>

      {/* Main Content */}
      <main className="flex-1 bg-[#f3f4f6] px-4 py-6">
        <div className="max-w-[1200px] mx-auto mb-4">
          <button onClick={() => navigate(-1)} className="inline-flex items-center text-[#1f2b46] hover:underline text-base" type="button">
            ← Back to products
          </button>
        </div>

      <div className="max-w-[820px] mx-auto bg-[#f0f0f0] rounded-[18px] p-5 grid grid-cols-1 md:grid-cols-[220px_1fr] gap-5">
        {imageUrl ? (
          <img src={imageUrl} alt={productName} className="w-full md:w-[220px] md:h-[220px] object-cover rounded-md bg-[#ddd]" />
        ) : (
          <div className="w-full md:w-[220px] md:h-[220px] rounded-md bg-[#ddd]" />
        )}

        <div className="flex flex-col gap-2">
          <p className="m-0 text-[clamp(14px,2.4vw,24px)] leading-none text-[#4a4d54] font-bold">{category}</p>

          <h1 className="m-0 text-[clamp(18px,3.2vw,30px)] leading-[1.05] text-[#1f2b46] font-extrabold">
            {isLoading ? "Loading..." : productName}
          </h1>

          <span className="inline-block bg-[#08a112] text-white rounded-full px-3 py-1 text-[clamp(11px,2.1vw,20px)] font-bold w-fit">
            Top Product
          </span>

          <div className="mt-1.5 flex items-center gap-3">
            <div className="w-[52px] h-[52px] md:w-[78px] md:h-[78px] rounded-full bg-[#00755f] text-white grid place-items-center text-[19px] md:text-[28px] font-extrabold">
              {grade}
            </div>

            <div className="flex items-end gap-2">
              <div className="text-[clamp(30px,4.8vw,50px)] leading-[0.9] font-extrabold text-[#1f2b46]">{calories}</div>
              <div className="text-[clamp(11px,2.2vw,26px)] leading-[1.05] font-bold text-[#1f2b46]">
                Calories
                <br />
                per serving
              </div>
            </div>
          </div>

          <div className="mt-1.5 flex gap-4 text-[clamp(11px,2.1vw,22px)] text-[#1f2b46]">
            <span>♡ {likePercent}%</span>
            <span>{votes > 0 ? `${likes} of ${votes} like` : "☆ no followers"}</span>
          </div>

          {productData?.brand ? (
            <p className="m-0 mt-1 text-[12px] md:text-[16px] text-[#4a4d54]">
              Brand: <span className="font-semibold">{productData.brand}</span>
            </p>
          ) : null}
        </div>
      </div>

      <section className="max-w-[820px] mx-auto mt-5 bg-[#efefef] rounded-[18px] px-5 pt-5 pb-3">
        <h2 className="m-0 mb-5 text-[14px] md:text-[25px] font-extrabold text-[#243048]">Food Grade</h2>

        <div className="text-center mb-5">
          <div className="text-[12px] md:text-[25px] text-[#4e4e46] mb-3">Personalized Grade</div>

          <div className="flex justify-center items-center gap-3 md:gap-[18px] mb-2">
            <span className="text-[11px] md:text-[22px] text-[#4e4e46]">E</span>

            <div className="flex gap-2">
              {scaleCells.map((cell, index) => (
                <div
                  key={`${cell}-${index}`}
                  className={[
                    "rounded-[6px] md:rounded-[9px]",
                    cell === "grade" ? `w-10 h-7 md:w-[72px] md:h-[54px] text-[10px] md:text-[26px] font-extrabold flex items-center justify-center ${gradeToneByGrade[normalizedGrade]}` : "w-7 h-7 md:w-[54px] md:h-[54px]",
                    cell === "tile" ? "bg-[#e2e2e2]" : "",
                    cell === "good" ? "bg-[#1fb842]" : "",
                  ].join(" ")}
                >
                  {cell === "grade" ? foodGradeLabel : null}
                </div>
              ))}
            </div>

            <span className="text-[11px] md:text-[22px] text-[#4e4e46]">A</span>
          </div>

          <div className="text-[12px] md:text-[30px] font-bold text-[#243048]">{gradeSummaryByGrade[normalizedGrade]}</div>
        </div>

        <ul className="m-0 p-0 list-none border-t border-[#d7d7d7]">
          {foodGradeRows.map((row, index) => {
            const isExpanded = !!expandedRows[index];
            return (
              <li key={row.text} className="border-b border-[#d7d7d7]">
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  onClick={() => {
                    toggleRow(index);
                  }}
                  className="w-full border-0 bg-transparent flex items-center justify-between py-3 md:py-[18px] text-left cursor-pointer text-[11px] md:text-[24px] font-semibold text-[#243048]"
                >
                  <span className="flex items-center gap-2 md:gap-3">
                    <span className={`w-5 md:w-8 inline-flex justify-center font-extrabold ${row.icon === "check" ? "text-[#243048]" : "text-[#b7b7b7]"}`}>
                      {row.icon === "check" ? "✓" : "i"}
                    </span>
                    {row.text}
                  </span>

                  <span className={`text-[11px] md:text-[23px] text-[#888] transition-transform ${isExpanded ? "rotate-180" : "rotate-0"}`}>
                    ⌄
                  </span>
                </button>

                <div className={`overflow-hidden transition-all text-[8px] md:text-[16px] text-[#3b4661] px-[2px] ${isExpanded ? "max-h-[120px] pb-4" : "max-h-0"}`}>
                  {row.body}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="max-w-[820px] mx-auto mt-5 bg-[#efefef] rounded-[16px] px-[18px] pt-4 pb-[14px] text-[#232d3f]">
        <h2 className="m-0 mb-2 text-[14px] md:text-[25px] font-extrabold">Nutrition Facts</h2>
        <div className="text-[11px] md:text-[24px] mb-2">
          <span className="font-bold">Serving Size:</span> {servingSizeLabel}
        </div>

        <table className="w-full table-fixed border-collapse border-t border-[#cfcfcf]">
          <thead>
            <tr>
              <th className="w-[58%] text-left" />
              <th className="w-[19%] text-center text-[11px] md:text-[24px] leading-[1.05] font-medium py-[6px] border-b border-[#cfcfcf]">
                Amount
                <br />
                per
                <br />
                Serving
              </th>
              <th className="w-[19%] text-center text-[11px] md:text-[24px] leading-[1.05] font-medium py-[6px] border-b border-[#cfcfcf]">
                My Daily
                <br />
                Value
              </th>
              <th className="w-[4%] border-b border-[#cfcfcf]" />
            </tr>
          </thead>
          <tbody>
            {nutritionRows.map((row) => (
              <tr key={row.name}>
                <td
                  className={[
                    "border-b border-[#cfcfcf] py-[6px] text-left text-[11px] md:text-[24px]",
                    row.indent === 1 ? "pl-[16px] md:pl-[24px] font-medium" : "",
                    row.indent === 2 ? "pl-[24px] md:pl-[36px] font-medium" : "",
                    !row.indent ? "pl-4" : "",
                    !row.indent && row.bold ? "font-extrabold" : "",
                    !row.indent && !row.bold ? "font-medium" : "",
                  ].join(" ")}
                >
                  {row.name}
                </td>
                <td className="border-b border-[#cfcfcf] py-[6px] text-center whitespace-nowrap text-[11px] md:text-[24px]">
                  {row.amount}
                </td>
                <td className="border-b border-[#cfcfcf] py-[6px] text-center whitespace-nowrap text-[11px] md:text-[24px]">
                  {row.daily}
                </td>
                <td className="border-b border-[#cfcfcf] py-[6px] text-center text-[11px] md:text-[23px] font-extrabold text-[#3f3f36]">
                  {row.check ? "✓" : ""}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-3 pt-2 px-4 text-[11px] md:text-[24px] leading-[1.2]">
          <span className="font-bold">Ingredients:</span>
          <br />
          {ingredientsFallback}
        </div>
      </section>

      <section className="max-w-[820px] mx-auto mt-5 bg-[#efefef] rounded-[16px] px-[18px] pt-4 pb-[14px] text-[#222c3f]">
        <h2 className="m-0 text-[14px] md:text-[25px] font-extrabold">Healthier Alternatives</h2>
        <p className="m-0 mt-[2px] mb-[10px] text-[11px] md:text-[24px] text-[#2e3a4f]">
          {alternatives.length} other choices
        </p>

        <ul className="list-none m-0 p-0">
          {alternatives.map((item, index) => (
            <li
              key={item.code || `${item.name}-${index}`}
              className={`grid grid-cols-[90px_1fr] gap-[14px] items-center py-[14px] ${index === 0 ? "" : "border-t border-[#d3d3d3]"}`}
            >
              <img
                className="w-[56px] h-[56px] object-cover rounded-[2px] bg-[#ddd] ml-[6px]"
                src={item.image}
                alt={item.name}
              />
              <div>
                <p className="m-0 mb-1 text-[11px] md:text-[24px] font-medium">{item.name}</p>
                <div className="flex items-center gap-2 text-[#6f6f6f] text-[11px] md:text-[24px]">
                  <span className="w-[26px] h-[26px] rounded-full bg-[#0f7a5b] text-white inline-flex items-center justify-center text-[16px] font-bold">
                    {item.grade}
                  </span>
                  <span>{item.calories}</span>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="max-w-[820px] mx-auto mt-5 bg-[#efefef] rounded-[16px] px-5 pt-5 pb-6 text-[#1f2b42]">
        <h2 className="m-0 mb-4 text-[14px] md:text-[25px] font-extrabold">
          {comments.length} Comments
        </h2>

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
                    <button type="button" className="border-0 bg-transparent p-0 cursor-pointer text-[18px] md:text-[20px] font-bold text-[#1f2b42]">
                      Reply
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        likeComment(index);
                      }}
                      className="border-0 bg-transparent p-0 cursor-pointer text-[18px] md:text-[20px] font-bold text-[#1f2b42]"
                    >
                      Like
                    </button>
                    <span className="inline-flex items-center gap-1.5 text-[18px] md:text-[20px] font-bold">
                      <span className="text-[14px] md:text-[16px] leading-none">❤</span>
                      <span>{comment.likes}</span>
                    </span>
                  </div>

                  <span className="inline-flex items-center gap-2 text-[14px] md:text-[18px] text-[#3f4a60] select-none">
                    •••
                    <span>▾</span>
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>

        <form
          onSubmit={handleCommentSubmit}
          className="mt-3 border-2 border-[#17b74c] rounded-[14px] bg-white p-2 flex items-center gap-2"
        >
          <input
            id="commentInput"
            type="text"
            value={commentInput}
            onChange={(event) => {
              setCommentInput(event.target.value);
            }}
            placeholder="Add your comment here"
            maxLength={200}
            className="flex-1 border-0 outline-none px-2.5 py-1.5 text-[20px] md:text-[22px] font-bold text-[#1f2b42] placeholder:text-[#b2b2b2]"
          />
          <button
            type="submit"
            className="border-0 rounded-full bg-[#17b74c] text-white text-[20px] md:text-[22px] font-extrabold px-5 py-2 hover:bg-[#10963d] cursor-pointer"
          >
            Post
          </button>
        </form>
      </section>
      </main>

      {/* Footer */}
      <footer className="bg-white pt-12 overflow-hidden">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:justify-between gap-10">
            <div className="text-center lg:text-left">
              <a className="inline-block mb-4" href="/">
                <img src="/yuka-logo.svg" alt="Scan&Fit logo" className="h-14 w-auto inline-block" />
              </a>
              <div className="flex items-center justify-center lg:justify-start gap-2 flex-wrap">
                <a href="https://apps.apple.com/us/app/yuka-food-cosmetic-scanner/id1092799236" className="inline-flex bg-black rounded-xl px-3 py-2">
                  <img src="/app_store_en.svg" alt="Download on the App Store" className="h-7 w-auto" />
                </a>
                <a href="https://play.google.com/store/apps/details?id=io.yuka.android" className="inline-flex bg-black rounded-xl px-3 py-2">
                  <img src="/google_play_en.svg" alt="Get it on Google Play" className="h-7 w-auto" />
                </a>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-12">
              <div>
                <h4 className="text-[#3296ee] font-semibold mb-3">Project</h4>
                <a className="block mb-1 text-[#707070] hover:text-[#4c4c53] transition" href="/en/team">Team</a>
                <a className="block mb-1 text-[#707070] hover:text-[#4c4c53] transition" href="/en/independence">Independence</a>
                <a className="block mb-1 text-[#707070] hover:text-[#4c4c53] transition" href="/en/blog">Blog</a>
              </div>

              <div>
                <h4 className="text-[#3296ee] font-semibold mb-3">Application</h4>
                <a className="block mb-1 text-[#707070] hover:text-[#4c4c53] transition" href="/en/app">Features</a>
                <a className="block mb-1 text-[#707070] hover:text-[#4c4c53] transition" href="/en/premium-member">Premium version</a>
                <a className="block mb-1 text-[#707070] hover:text-[#4c4c53] transition" href="https://help.yuka.io/l/en">Questions ?</a>
              </div>

              <div>
                <h4 className="text-[#3296ee] font-semibold mb-3">Useful links</h4>
                <a className="block mb-1 text-[#707070] hover:text-[#4c4c53] transition" href="/en/contact">Contact us</a>
                <a className="block mb-1 text-[#707070] hover:text-[#4c4c53] transition" href="/en/press">Press</a>
                <a className="block mb-1 text-[#707070] hover:text-[#4c4c53] transition" href="https://help.yuka.io/l/en/article/nlsu1ptphw" target="_blank" rel="noreferrer">Legal notice</a>
              </div>

              <div>
                <div className="text-[#3296ee] font-semibold mb-3">EN</div>
                <a target="_blank" rel="noreferrer" href="https://www.bcorporation.net/en-us/find-a-b-corp/company/yuca-sas/" className="inline-block">
                  <img src="/b-corp-logo.svg" alt="B Corp" className="h-14 w-auto" />
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8">
          <img src="/footer_mobile.svg" alt="Footer background mobile" className="block sm:hidden w-full h-auto" />
          <img src="/footer_tablet.svg" alt="Footer background tablet" className="hidden sm:block lg:hidden w-full h-auto" />
          <img src="/footer_desktop.svg" alt="Footer background desktop" className="hidden lg:block w-full h-auto" />
        </div>
      </footer>
    </div>
  );
}

import { RequestHandler } from "express";

const OFF_BASES = ["https://world.openfoodfacts.org", "https://world.openfoodfacts.net"];
const OFF_TIMEOUT_MS = 8000;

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

type OpenFoodFactsBarcodeResponse = {
  status?: number;
  product?: OpenFoodFactsProduct;
};

type OpenFoodFactsSearchResponse = {
  products?: OpenFoodFactsProduct[];
};

type ProductDetailsData = {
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

type HealthierAlternative = {
  code: string;
  name: string;
  calories: string;
  grade: string;
  image: string;
};

const looksLikeJson = (input: string) => {
  const trimmed = input.trim();
  return trimmed.startsWith("{") || trimmed.startsWith("[");
};

const fetchWithTimeout = async <T,>(url: string): Promise<T | null> => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => {
    controller.abort();
  }, OFF_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });

    if (!response.ok) {
      return null;
    }

    const contentType = response.headers.get("content-type") || "";
    if (contentType.toLowerCase().includes("application/json")) {
      return (await response.json()) as T;
    }

    const text = await response.text();
    if (!looksLikeJson(text)) {
      return null;
    }

    return JSON.parse(text) as T;
  } finally {
    clearTimeout(timeoutId);
  }
};

const fetchOffJson = async <T,>(pathAndQuery: string): Promise<T | null> => {
  for (const base of OFF_BASES) {
    try {
      const payload = await fetchWithTimeout<T>(`${base}${pathAndQuery}`);
      if (payload) {
        return payload;
      }
    } catch (error) {
      console.error(error);
    }
  }

  return null;
};

const normalizeProductName = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const pickBestNameMatch = (
  products: OpenFoodFactsProduct[],
  query: string,
  preferredBrand?: string,
  preferredCalories?: number,
) => {
  if (!products.length) return null;

  const normalizedQuery = normalizeProductName(query);
  const queryWords = normalizedQuery.split(" ").filter(Boolean);
  const normalizedBrand = normalizeProductName(preferredBrand ?? "");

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
      if (normalizedBrand && brand && (brand.includes(normalizedBrand) || normalizedBrand.includes(brand))) {
        score += 40;
      }

      if (typeof preferredCalories === "number" && Number.isFinite(preferredCalories) && preferredCalories > 0) {
        const kcal = product.nutriments?.["energy-kcal_serving"] ?? product.nutriments?.["energy-kcal_100g"];
        if (typeof kcal === "number" && Number.isFinite(kcal)) {
          const delta = Math.abs(kcal - preferredCalories);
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

const mapOpenFoodFactsProduct = (product: OpenFoodFactsProduct): ProductDetailsData => {
  const nutriments = product.nutriments || {};
  const servingOr100g = (servingValue?: number, value100g?: number) => servingValue ?? value100g ?? null;
  const gramsToMg = (grams?: number) => (typeof grams === "number" && Number.isFinite(grams) ? grams * 1000 : null);

  return {
    name: product.product_name || product.product_name_en || "",
    brand: product.brands || "",
    image: product.image_front_url || product.image_url || "",
    ingredientsText: product.ingredients_text || product.ingredients_text_en || "",
    servingSize: product.serving_size || "100 g",
    categories: product.categories || "",
    nutriscore: (product.nutriscore_grade || product.nutrition_grades || "").toUpperCase(),
    calories: servingOr100g(nutriments["energy-kcal_serving"], nutriments["energy-kcal_100g"]),
    fat: servingOr100g(nutriments.fat_serving, nutriments.fat_100g),
    saturatedFat: servingOr100g(nutriments["saturated-fat_serving"], nutriments["saturated-fat_100g"]),
    transFat: servingOr100g(nutriments["trans-fat_serving"], nutriments["trans-fat_100g"]),
    cholesterolMg: gramsToMg(servingOr100g(nutriments.cholesterol_serving, nutriments.cholesterol_100g) ?? undefined),
    sodiumMg: gramsToMg(servingOr100g(nutriments.sodium_serving, nutriments.sodium_100g) ?? undefined),
    carbs: servingOr100g(nutriments.carbohydrates_serving, nutriments.carbohydrates_100g),
    fiber: servingOr100g(nutriments.fiber_serving, nutriments.fiber_100g),
    sugars: servingOr100g(nutriments.sugars_serving, nutriments.sugars_100g),
    addedSugars: servingOr100g(nutriments["added-sugars_serving"], nutriments["added-sugars_100g"]),
    protein: servingOr100g(nutriments.proteins_serving, nutriments.proteins_100g),
    vitaminAMcg: servingOr100g(nutriments["vitamin-a_serving"], nutriments["vitamin-a_100g"]),
    vitaminCMg: servingOr100g(nutriments["vitamin-c_serving"], nutriments["vitamin-c_100g"]),
    calciumMg: servingOr100g(nutriments.calcium_serving, nutriments.calcium_100g),
    ironMg: servingOr100g(nutriments.iron_serving, nutriments.iron_100g),
  };
};

const NUTRI_RANK: Record<string, number> = {
  a: 0,
  b: 1,
  c: 2,
  d: 3,
  e: 4,
};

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

const mapAlternatives = (products: OpenFoodFactsProduct[], currentCode?: string): HealthierAlternative[] => {
  const candidates = products
    .filter((product) => !!product && !!product.code && !!product.product_name)
    .filter((product) => product.code !== currentCode)
    .filter((product) => !!(product.image_front_url || product.image_url))
    .sort((first, second) => healthScore(first) - healthScore(second));

  return candidates.slice(0, 10).map((product) => {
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
};

export const handleProductDetails: RequestHandler = async (req, res) => {
  const barcode = typeof req.query.barcode === "string" ? req.query.barcode.trim() : "";
  const name = typeof req.query.name === "string" ? req.query.name.trim() : "";
  const brand = typeof req.query.brand === "string" ? req.query.brand.trim() : "";
  const caloriesQuery = typeof req.query.calories === "string" ? req.query.calories.trim() : "";
  const preferredCalories = Number(caloriesQuery);

  if (!barcode && !name) {
    res.status(400).json({
      message: "barcode or name query parameter is required",
      product: null,
      alternatives: [],
    });
    return;
  }

  try {
    let foundProduct: OpenFoodFactsProduct | null = null;

    if (barcode) {
      const barcodeResponse = await fetchOffJson<OpenFoodFactsBarcodeResponse>(
        `/api/v2/product/${encodeURIComponent(barcode)}.json?fields=code,product_name,product_name_en,brands,categories,categories_tags,ingredients_text,ingredients_text_en,serving_size,image_front_url,image_url,nutriments,nutriscore_grade,nutrition_grades`,
      );

      if (barcodeResponse?.status === 1 && barcodeResponse.product) {
        foundProduct = barcodeResponse.product;
      }
    }

    if (!foundProduct && name) {
      const searchResponse = await fetchOffJson<OpenFoodFactsSearchResponse>(
        "/cgi/search.pl?" +
          `search_terms=${encodeURIComponent(name)}` +
          "&search_simple=1&action=process&json=1&page_size=25",
      );

      const products = Array.isArray(searchResponse?.products) ? searchResponse?.products : [];
      foundProduct = pickBestNameMatch(products, name, brand || undefined, Number.isFinite(preferredCalories) ? preferredCalories : undefined);
    }

    if (!foundProduct) {
      res.status(404).json({
        message: "Product not found",
        product: null,
        alternatives: [],
      });
      return;
    }

    const categoryTag = foundProduct.categories_tags?.[0] || "en:fruits";
    const alternativesResponse = await fetchOffJson<OpenFoodFactsSearchResponse>(
      "/cgi/search.pl" +
        "?action=process&json=1" +
        "&tagtype_0=categories&tag_contains_0=contains" +
        `&tag_0=${encodeURIComponent(categoryTag)}` +
        "&page_size=200",
    );

    const alternativesProducts = Array.isArray(alternativesResponse?.products)
      ? alternativesResponse.products
      : [];

    res.status(200).json({
      product: mapOpenFoodFactsProduct(foundProduct),
      alternatives: mapAlternatives(alternativesProducts, foundProduct.code),
    });
  } catch (error) {
    console.error(error);
    res.status(502).json({
      message: "Unable to load product details",
      product: null,
      alternatives: [],
    });
  }
};

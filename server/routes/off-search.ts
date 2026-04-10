import { RequestHandler } from "express";

const OFF_BASES = ["https://world.openfoodfacts.org", "https://world.openfoodfacts.net"];
const OFF_TIMEOUT_MS = 8000;

type OpenFoodFactsProduct = {
  code?: string;
  product_name?: string;
  product_name_en?: string;
  image_front_small_url?: string;
  image_small_url?: string;
  image_url?: string;
  quantity?: string;
  serving_size?: string;
  ingredients_n?: number;
  additives_n?: number;
  nutrition_grades?: string;
  nutrition_grade_fr?: string;
  nutriments?: {
    "energy-kcal_serving"?: number;
    "energy-kcal_100g"?: number;
  };
};

type OpenFoodFactsSearchResponse = {
  products?: OpenFoodFactsProduct[];
};

const fetchWithTimeout = async (url: string) => {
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

    return (await response.json()) as OpenFoodFactsSearchResponse;
  } finally {
    clearTimeout(timeoutId);
  }
};

export const handleOpenFoodFactsSearch: RequestHandler = async (req, res) => {
  const query = typeof req.query.query === "string" ? req.query.query.trim() : "";

  if (!query) {
    res.status(400).json({ message: "Query is required", products: [] });
    return;
  }

  const path =
    "/cgi/search.pl" +
    `?search_terms=${encodeURIComponent(query)}` +
    "&search_simple=1&action=process&json=1&page_size=50";

  try {
    let data: OpenFoodFactsSearchResponse | null = null;

    for (const base of OFF_BASES) {
      try {
        data = await fetchWithTimeout(`${base}${path}`);
        if (data) {
          break;
        }
      } catch (error) {
        console.error(error);
      }
    }

    if (!data) {
      res.status(504).json({ message: "Open Food Facts is temporarily unavailable", products: [] });
      return;
    }

    const products = Array.isArray(data.products) ? data.products : [];
    res.status(200).json({ products });
  } catch (error) {
    console.error(error);
    res.status(502).json({ message: "Unable to load Open Food Facts search", products: [] });
  }
};

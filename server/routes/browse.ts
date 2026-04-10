import { RequestHandler } from "express";
import { BrowseProductItem, BrowseProductsResponse, BrowseSort, BrowseSubcategory, BrowseTreeResponse } from "@shared/api";

const FOODUCATE_BROWSE_TREE_URL = "https://www.fooducate.com/internal/chef_client_proxy/get_browse_tree";
const FOODUCATE_BROWSE_QUERY_BASE = "https://www.fooducate.com/internal/chef_client_proxy/get_browse_query";
const BROWSE_TREE_CACHE_TTL_MS = 1000 * 60 * 60;
const DEFAULT_SORTS: BrowseSort[] = ["top_graded", "popular", "recent"];

type RemoteAttributes = Record<string, string | undefined>;

type RemoteBrowseQuery = {
  "@attributes"?: RemoteAttributes;
};

type RemoteBrowseNode = {
  "@attributes"?: RemoteAttributes;
  product_browse_query_list?: {
    product_browse_queries?: RemoteBrowseQuery[];
  };
  product_browse_node_list?: {
    product_browse_nodes?: RemoteBrowseNode[];
  };
};

type RemoteBrowseTreeResponse = {
  response?: {
    body?: {
      product_browse_node_list?: {
        product_browse_nodes?: RemoteBrowseNode[];
      };
    };
  };
};

let browseTreeCache: BrowseTreeResponse | null = null;
let browseTreeCacheExpiresAt = 0;

const fallbackBrowseTree: BrowseTreeResponse = {
  categories: [
    {
      id: "browse-fallback-fruits-vegetables",
      title: "Fruits & Vegetables",
      subcategories: [
        { id: "browse-fallback-just-vegetables", title: "Just Vegetables", availableSorts: ["top_graded", "popular", "recent"] },
        { id: "browse-fallback-just-fruits", title: "Just Fruits", availableSorts: ["top_graded", "popular", "recent"] },
      ],
    },
    {
      id: "browse-fallback-breads-carbs",
      title: "Breads & Carbs",
      subcategories: [
        { id: "browse-fallback-bread", title: "Bread", availableSorts: ["top_graded", "popular", "recent"] },
        { id: "browse-fallback-rice", title: "Rice", availableSorts: ["top_graded", "popular", "recent"] },
      ],
    },
    {
      id: "browse-fallback-beverages",
      title: "Beverages",
      subcategories: [
        { id: "browse-fallback-juice", title: "Juice and Fruit Drinks", availableSorts: ["top_graded", "popular", "recent"] },
        { id: "browse-fallback-tea", title: "Prepared Tea Drinks", availableSorts: ["top_graded", "popular", "recent"] },
      ],
    },
  ],
};

const extractBrowsePathKey = (webUrl?: string) => {
  if (!webUrl) return "";
  const match = webUrl.match(/\/browse\/[^/]+\/([^/]+)\/?$/);
  return match?.[1] ?? "";
};

const normalizeSort = (value?: string): BrowseSort | null => {
  if (value === "grade") return "top_graded";
  if (value === "popular") return "popular";
  if (value === "recent") return "recent";
  return null;
};

const uniqueSorts = (sorts: BrowseSort[]) => {
  const seen = new Set<BrowseSort>();
  return sorts.filter((sort) => {
    if (seen.has(sort)) return false;
    seen.add(sort);
    return true;
  });
};

const extractSorts = (queries: RemoteBrowseQuery[] | undefined) => {
  const sorts = (queries ?? [])
    .map((query) => normalizeSort(query["@attributes"]?.query))
    .filter((sort): sort is BrowseSort => sort !== null);

  return uniqueSorts(sorts).length > 0 ? uniqueSorts(sorts) : DEFAULT_SORTS;
};

const normalizeSubcategory = (node: RemoteBrowseNode, parentId: string, index: number): BrowseSubcategory => {
  const attributes = node["@attributes"] ?? {};
  const queries = node.product_browse_query_list?.product_browse_queries ?? [];
  const pathKey = extractBrowsePathKey(attributes.web_url);
  const queryAttributes = queries[0]?.["@attributes"] ?? {};
  const title = attributes.title ?? attributes.nav_title ?? `Subcategory ${index + 1}`;

  return {
    id: pathKey ? `browse-${pathKey}` : `${parentId}-subcategory-${index + 1}`,
    title,
    imageUrl: attributes.nav_image,
    webUrl: attributes.web_url,
    availableSorts: extractSorts(queries),
    remoteCategoryId: queryAttributes.category_id,
    searchTerm: queryAttributes.search_term,
  };
};

const normalizeCategory = (node: RemoteBrowseNode, index: number) => {
  const attributes = node["@attributes"] ?? {};
  const pathKey = extractBrowsePathKey(attributes.web_url);
  const title = attributes.nav_title ?? attributes.title ?? `Category ${index + 1}`;
  const categoryId = pathKey ? `browse-${pathKey}` : `browse-category-${index + 1}`;
  const children = node.product_browse_node_list?.product_browse_nodes ?? [];

  return {
    id: categoryId,
    title,
    imageUrl: attributes.nav_image,
    webUrl: attributes.web_url,
    subcategories: children.map((child, childIndex) => normalizeSubcategory(child, categoryId, childIndex)),
  };
};

const fetchBrowseTreeFromScanFit = async (): Promise<BrowseTreeResponse> => {
  const response = await fetch(FOODUCATE_BROWSE_TREE_URL, {
    headers: {
      accept: "application/json, text/plain, */*",
    },
  });

  if (!response.ok) {
    throw new Error(`Scan&Fit browse tree request failed with ${response.status}`);
  }

  const payload = (await response.json()) as RemoteBrowseTreeResponse;
  const rootNodes = payload.response?.body?.product_browse_node_list?.product_browse_nodes ?? [];
  const categories = rootNodes
    .map((node, index) => normalizeCategory(node, index))
    .filter((category) => category.subcategories.length > 0);

  if (categories.length === 0) {
    throw new Error("Scan&Fit browse tree returned no categories");
  }

  return { categories };
};

const getBrowseTree = async () => {
  if (browseTreeCache && Date.now() < browseTreeCacheExpiresAt) {
    return browseTreeCache;
  }

  try {
    const tree = await fetchBrowseTreeFromScanFit();
    browseTreeCache = tree;
    browseTreeCacheExpiresAt = Date.now() + BROWSE_TREE_CACHE_TTL_MS;
    return tree;
  } catch (error) {
    if (browseTreeCache) {
      return browseTreeCache;
    }
    console.error(error);
    browseTreeCache = fallbackBrowseTree;
    browseTreeCacheExpiresAt = Date.now() + 1000 * 60 * 5;
    return fallbackBrowseTree;
  }
};

const findSubcategory = (tree: BrowseTreeResponse, subcategoryId: string) => {
  for (const category of tree.categories) {
    const subcategory = category.subcategories.find((item) => item.id === subcategoryId);
    if (subcategory) {
      return { category, subcategory };
    }
  }

  return null;
};

const resolveSort = (requestedSort: string | undefined, availableSorts: BrowseSort[]) => {
  const normalized = requestedSort === "popular" || requestedSort === "recent" ? requestedSort : "top_graded";
  return availableSorts.includes(normalized) ? normalized : availableSorts[0] ?? "top_graded";
};

const asArray = <T,>(value: T | T[] | undefined): T[] => {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
};

const toNumber = (value: unknown, fallback = 0) => {
  const converted = Number(value);
  return Number.isFinite(converted) ? converted : fallback;
};

const scoreToGrade = (score: number): BrowseProductItem["grade"] => {
  if (score >= 8) return "A";
  if (score >= 6) return "B";
  if (score >= 4) return "C";
  if (score >= 2) return "D";
  return "E";
};

const sortToQueryType = (sort: BrowseSort) => {
  if (sort === "top_graded") return "grade";
  return sort;
};

const mapScanFitProduct = (rawProduct: Record<string, unknown>, subcategory: BrowseSubcategory): BrowseProductItem => {
  const productAttributes = (rawProduct["@attributes"] as Record<string, unknown> | undefined) ?? {};
  const servingAttributes = ((rawProduct.serving as Record<string, unknown> | undefined)?.["@attributes"] as Record<string, unknown> | undefined) ?? {};
  const gradeAttributes = ((rawProduct.grade as Record<string, unknown> | undefined)?.["@attributes"] as Record<string, unknown> | undefined) ?? {};
  const communityAttributes = ((rawProduct.community as Record<string, unknown> | undefined)?.["@attributes"] as Record<string, unknown> | undefined) ?? {};
  const communityInfoAttributes = ((rawProduct.community_info as Record<string, unknown> | undefined)?.["@attributes"] as Record<string, unknown> | undefined) ?? {};

  const score = toNumber(gradeAttributes.score);
  const likes = toNumber(communityInfoAttributes.num_vote_positive ?? communityAttributes.positive);
  const dislikes = toNumber(communityInfoAttributes.num_vote_negative ?? communityAttributes.negative);
  const votes = Math.max(0, likes + dislikes);
  const likePercent = votes > 0 ? Math.round((likes / votes) * 100) : 0;
  const productId = String(productAttributes.id ?? "");

  return {
    id: productId || `${subcategory.id}-${Math.random().toString(36).slice(2, 9)}`,
    name: String(productAttributes.name ?? "Unnamed product"),
    imageUrl: String(productAttributes.image ?? subcategory.imageUrl ?? ""),
    grade: scoreToGrade(score),
    caloriesPerServing: toNumber(servingAttributes.calories),
    likes,
    votes,
    likePercent,
    brand: String(productAttributes.brand ?? ""),
    createdAt: new Date().toISOString(),
    popularityScore: likes,
  };
};

export const handleBrowseTree: RequestHandler = async (_req, res) => {
  try {
    const browseTree = await getBrowseTree();
    res.status(200).json(browseTree);
  } catch (error) {
    console.error(error);
    res.status(502).json({ message: "Unable to load Scan&Fit browse tree" });
  }
};

export const handleBrowseProducts: RequestHandler = async (req, res) => {
  const subcategoryId = typeof req.query.subcategoryId === "string" ? req.query.subcategoryId : "";
  const page = Number(req.query.page ?? 1);
  const limit = Number(req.query.limit ?? 20);
  const safePage = Number.isFinite(page) && page > 0 ? page : 1;
  const safeLimit = Number.isFinite(limit) && limit > 0 ? limit : 20;

  try {
    const browseTree = await getBrowseTree();
    const match = findSubcategory(browseTree, subcategoryId);

    if (!match) {
      res.status(404).json({ message: "Unknown browse subcategory" });
      return;
    }

    const sort = resolveSort(typeof req.query.sort === "string" ? req.query.sort : undefined, match.subcategory.availableSorts);
    const queryType = sortToQueryType(sort);
    const offset = (safePage - 1) * safeLimit;
    const requestedCount = safeLimit + 1;
    const categoryId = encodeURIComponent(match.subcategory.remoteCategoryId ?? "");
    const searchText = encodeURIComponent(match.subcategory.searchTerm ?? "");
    const fooducateUrl = `${FOODUCATE_BROWSE_QUERY_BASE}/${queryType}/${offset}/${requestedCount}/descending/${categoryId}/${searchText}`;

    const fooducateResponse = await fetch(fooducateUrl, {
      headers: {
        accept: "application/json, text/plain, */*",
      },
    });

    if (!fooducateResponse.ok) {
      throw new Error(`Scan&Fit browse products request failed with ${fooducateResponse.status}`);
    }

    const payload = (await fooducateResponse.json()) as {
      response?: {
        head?: {
          result?: {
            "@attributes"?: {
              code?: string | number;
            };
          };
        };
        body?: {
          product_list?: {
            "@attributes"?: {
              count?: string | number;
            };
            products?: Record<string, unknown> | Array<Record<string, unknown>>;
          };
        };
      };
    };

    const resultCode = toNumber(payload.response?.head?.result?.["@attributes"]?.code, 500);
    if (resultCode !== 200) {
      throw new Error(`Scan&Fit browse products returned result code ${resultCode}`);
    }

    const productsRaw = asArray(payload.response?.body?.product_list?.products);
    const mappedProducts = productsRaw.map((rawProduct) => mapScanFitProduct(rawProduct, match.subcategory));
    const hasNextPage = mappedProducts.length > safeLimit;
    const items = hasNextPage ? mappedProducts.slice(0, safeLimit) : mappedProducts;
    const total = hasNextPage ? offset + safeLimit + 1 : offset + items.length;

    const response: BrowseProductsResponse = {
      subcategory: match.subcategory,
      sort,
      page: safePage,
      limit: safeLimit,
      total,
      items,
    };

    res.status(200).json(response);
  } catch (error) {
    console.error(error);
    res.status(502).json({ message: "Unable to load browse products" });
  }
};

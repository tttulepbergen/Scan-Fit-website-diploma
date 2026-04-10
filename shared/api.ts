/**
 * Shared code between client and server
 * Useful to share types between client and server
 * and/or small pure JS functions that can be used on both client and server
 */

/**
 * Example response type for /api/demo
 */
export interface DemoResponse {
  message: string;
}

export interface BrowseSubcategory {
  id: string;
  title: string;
  imageUrl?: string;
  webUrl?: string;
  availableSorts: BrowseSort[];
  remoteCategoryId?: string;
  searchTerm?: string;
}

export type BrowseSort = "top_graded" | "popular" | "recent";

export interface BrowseCategory {
  id: string;
  title: string;
  imageUrl?: string;
  webUrl?: string;
  subcategories: BrowseSubcategory[];
}

export interface BrowseTreeResponse {
  categories: BrowseCategory[];
}

export interface BrowseProductItem {
  id: string;
  name: string;
  imageUrl: string;
  grade: "A" | "B" | "C" | "D" | "E";
  caloriesPerServing: number;
  likes: number;
  votes: number;
  likePercent: number;
  brand: string;
  createdAt: string;
  popularityScore: number;
}

export interface BrowsePagination {
  page: number;
  limit: number;
  total: number;
}

export interface BrowseProductsResponse {
  subcategory: BrowseSubcategory;
  sort: BrowseSort;
  page: number;
  limit: number;
  total: number;
  items: BrowseProductItem[];
}

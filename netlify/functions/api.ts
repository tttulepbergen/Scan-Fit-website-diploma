/// <reference types="node" />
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

export interface AuthTokenResponse {
  access_token: string;
  token_type: string;
  refresh_token?: string;
  expires_in?: number;
}

export interface AuthUserResponse {
  email: string;
}

export interface UserProfileResponse {
  id: number;
  email: string;
  username?: string | null;
  birth_date?: string | null;
  photo?: string | null;
  mygoal?: string | null;
}

export interface UserMeasureResponse {
  id: number;
  age?: string | null;
  gender?: string | null;
  height?: number | null;
  weight?: number | null;
  birth_date?: string | null;
  daily_water_goal?: number | null;
  daily_calories_goal?: number | null;
  cholesterol?: number | null;
  blood_pressure?: number | null;
  bmi?: number | null;
  user_id: number;
}

export interface UserDetailsResponse {
  user: UserProfileResponse;
  measure?: UserMeasureResponse | null;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  username: string;
  email: string;
  password: string;
  password_confirmation: string;
}

export interface UpdateUserPayload {
  email?: string;
  username?: string;
  birth_date?: string;
  mygoal?: string;
  photo?: string;
}

export interface UpdateMeasurePayload {
  age?: string;
  gender?: string;
  height?: number;
  weight?: number;
  birth_date?: string;
}

export interface ChangePasswordPayload {
  password: string;
  new_password: string;
  new_password_confirmation: string;
}

interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
}

const DEFAULT_AUTH_API_BASE = "/api/v1";

const resolveAuthApiBase = () => {
  // Netlify functions run in Node.js, so use process.env
  const env =
    typeof process !== "undefined" && process.env && process.env.VITE_AUTH_API_BASE
      ? process.env.VITE_AUTH_API_BASE
      : undefined;

  return (env ?? DEFAULT_AUTH_API_BASE).replace(/\/$/, "");
};

const AUTH_API_BASE = resolveAuthApiBase();

const toErrorMessage = (value: unknown, fallback: string) => {
  if (typeof value === "string" && value.trim().length > 0) {
    return value;
  }

  if (value && typeof value === "object") {
    const payload = value as Record<string, unknown>;
    const nestedMessage = payload.message ?? payload.error ?? payload.detail;
    if (typeof nestedMessage === "string" && nestedMessage.trim().length > 0) {
      return nestedMessage;
    }

    try {
      return JSON.stringify(value);
    } catch {
      return fallback;
    }
  }

  return fallback;
};

async function requestAuth<T>(path: string, init: RequestInit): Promise<T> {
  const response = await fetch(`${AUTH_API_BASE}${path}`, init);
  const body = (await response.json()) as Partial<ApiEnvelope<T>> & Record<string, unknown>;

  if (!response.ok || body.success === false) {
    const fallbackMessage = `Request failed with ${response.status}`;
    throw new Error(toErrorMessage(body.message ?? body.error ?? body, fallbackMessage));
  }

  return body.data as T;
}

const withBearer = (accessToken: string, init?: HeadersInit): HeadersInit => ({
  ...(init ?? {}),
  Authorization: `Bearer ${accessToken}`,
});

export async function login(payload: LoginPayload): Promise<AuthTokenResponse> {
  return requestAuth<AuthTokenResponse>("/auth/login", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
}

export async function register(payload: RegisterPayload): Promise<AuthTokenResponse> {
  return requestAuth<AuthTokenResponse>("/auth/register", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
}

export async function refresh(refreshToken: string): Promise<AuthTokenResponse> {
  return requestAuth<AuthTokenResponse>("/auth/refresh", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ refresh_token: refreshToken }),
  });
}

export async function logout(accessToken: string): Promise<boolean> {
  return requestAuth<boolean>("/auth/logout", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
  });
}

export async function getMe(accessToken: string): Promise<AuthUserResponse> {
  return requestAuth<AuthUserResponse>("/user/me", {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
}

export async function getMeDetails(accessToken: string): Promise<UserDetailsResponse> {
  return requestAuth<UserDetailsResponse>("/user/me/details", {
    method: "GET",
    headers: withBearer(accessToken),
  });
}

export async function updateUser(userId: number, payload: UpdateUserPayload, accessToken: string): Promise<UserProfileResponse> {
  return requestAuth<UserProfileResponse>(`/user/update/${userId}`, {
    method: "PUT",
    headers: withBearer(accessToken, {
      "Content-Type": "application/json",
    }),
    body: JSON.stringify(payload),
  });
}

export async function updateMeasure(payload: UpdateMeasurePayload, accessToken: string): Promise<UserMeasureResponse> {
  return requestAuth<UserMeasureResponse>("/user/measure/update", {
    method: "PUT",
    headers: withBearer(accessToken, {
      "Content-Type": "application/json",
    }),
    body: JSON.stringify(payload),
  });
}

export async function changePassword(payload: ChangePasswordPayload, accessToken: string): Promise<unknown> {
  return requestAuth<unknown>("/auth/password/change", {
    method: "POST",
    headers: withBearer(accessToken, {
      "Content-Type": "application/json",
    }),
    body: JSON.stringify(payload),
  });
}

import type { UserDetailsResponse } from "./api";

export type StoredRestrictionSelection = {
  key: string;
  categoryId: string;
  categoryName: string;
  itemId: string;
  itemName: string;
  uiType: "selection_modal" | "severity_slider" | "simple_toggle";
  severity?: number;
  selectedOptions?: Array<{
    id: string;
    name: string;
  }>;
  triggers?: string[];
};

export type AnalyzeProductPayload = {
  barcode?: string;
  name?: string;
  brand?: string;
  imageUrl?: string;
  categories?: string;
  ingredientsText?: string;
  servingSize?: string;
  nutriscore?: string;
  calories?: number | null;
  fat?: number | null;
  saturatedFat?: number | null;
  transFat?: number | null;
  cholesterolMg?: number | null;
  sodiumMg?: number | null;
  carbs?: number | null;
  fiber?: number | null;
  sugars?: number | null;
  addedSugars?: number | null;
  protein?: number | null;
  vitaminAMcg?: number | null;
  vitaminCMg?: number | null;
  calciumMg?: number | null;
  ironMg?: number | null;
};

export type HealthVerdictResponse = {
  verdict: string;
  raw: unknown;
};

const toIsoOrUndefined = (value?: string | null) => value ?? undefined;
const toNumberOrUndefined = (value?: number | null) =>
  typeof value === "number" && Number.isFinite(value) ? value : undefined;

const mapRestrictionsByCategory = (restrictions: StoredRestrictionSelection[]) => ({
  diets: restrictions
    .filter((item) => item.categoryId === "diets")
    .map((item) => item.itemName),
  allergens: restrictions
    .filter((item) => item.categoryId === "allergens")
    .map((item) => item.itemName),
  medical: restrictions
    .filter((item) => item.categoryId === "medical")
    .map((item) => item.itemName),
});

export function buildUserInformation({
  details,
  restrictions = [],
}: {
  details?: UserDetailsResponse | null;
  restrictions?: StoredRestrictionSelection[];
} = {}) {
  const user = details?.user;
  const measure = details?.measure;
  const groupedRestrictions = mapRestrictionsByCategory(restrictions);

  return {
    user: {
      active_diet_types: groupedRestrictions.diets,
      active_dietary_preferences: groupedRestrictions.allergens,
      active_diseases: [],
      active_health_conditions: groupedRestrictions.medical,
      measure: {
        age: measure?.age ?? undefined,
        birth_date: toIsoOrUndefined(measure?.birth_date ?? user?.birth_date),
        blood_pressure: measure?.blood_pressure ?? undefined,
        bmi: toNumberOrUndefined(measure?.bmi),
        cholesterol: toNumberOrUndefined(measure?.cholesterol),
        created_at: undefined,
        daily_calories_goal: toNumberOrUndefined(measure?.daily_calories_goal),
        daily_water_goal: toNumberOrUndefined(measure?.daily_water_goal),
        gender: measure?.gender ?? undefined,
        height: toNumberOrUndefined(measure?.height),
        id: toNumberOrUndefined(measure?.id),
        updated_at: undefined,
        user_id: toNumberOrUndefined(measure?.user_id ?? user?.id),
        weight: toNumberOrUndefined(measure?.weight),
      },
      user: {
        birth_date: toIsoOrUndefined(user?.birth_date),
        created_at: undefined,
        email: user?.email ?? undefined,
        id: toNumberOrUndefined(user?.id),
        mygoal: user?.mygoal ?? undefined,
        photo: user?.photo ?? undefined,
        role: undefined,
        role_id: undefined,
        updated_at: undefined,
        username: user?.username ?? undefined,
      },
      weight_management: {
        created_at: undefined,
        goal: undefined,
        id: undefined,
        target_date: undefined,
        target_weight: undefined,
        updated_at: undefined,
        user_id: toNumberOrUndefined(user?.id),
        weekly_weight_change: undefined,
      },
    },
    user_calories: {
      calories: undefined,
      carbs: undefined,
      cholesterol: undefined,
      created_at: undefined,
      daily: {
        calories: undefined,
        carbs: undefined,
        cholesterol: undefined,
        created_at: undefined,
        day: undefined,
        fat: undefined,
        fiber: undefined,
        id: undefined,
        proteins: undefined,
        sodium: undefined,
        sugar: undefined,
        updated_at: undefined,
        vitamin_a: undefined,
        vitamin_b12: undefined,
        vitamin_b6: undefined,
        vitamin_b9: undefined,
        vitamin_c: undefined,
        vitamin_d: undefined,
        vitamin_e: undefined,
      },
      day: undefined,
      fat: undefined,
      fiber: undefined,
      id: undefined,
      proteins: undefined,
      sodium: undefined,
      sugar: undefined,
      updated_at: undefined,
      user_id: toNumberOrUndefined(user?.id),
      vitamin_a: undefined,
      vitamin_b12: undefined,
      vitamin_b6: undefined,
      vitamin_b9: undefined,
      vitamin_c: undefined,
      vitamin_d: undefined,
      vitamin_e: undefined,
    },
    user_water: {
      created_at: undefined,
      daily: {
        created_at: undefined,
        day: undefined,
        goal: undefined,
        id: undefined,
        updated_at: undefined,
        water: undefined,
      },
      day: undefined,
      id: undefined,
      updated_at: undefined,
      user_id: toNumberOrUndefined(user?.id),
      water: undefined,
    },
  };
}

export function buildHealthInfo({
  product,
  restrictions = [],
}: {
  product: AnalyzeProductPayload;
  restrictions?: StoredRestrictionSelection[];
}) {
  return {
    product: {
      barcode: product.barcode ?? undefined,
      name: product.name ?? undefined,
      brand: product.brand ?? undefined,
      categories: product.categories ?? undefined,
      ingredients_text: product.ingredientsText ?? undefined,
      serving_size: product.servingSize ?? undefined,
      nutriscore: product.nutriscore ?? undefined,
      calories: product.calories ?? undefined,
      fat: product.fat ?? undefined,
      saturated_fat: product.saturatedFat ?? undefined,
      trans_fat: product.transFat ?? undefined,
      cholesterol_mg: product.cholesterolMg ?? undefined,
      sodium_mg: product.sodiumMg ?? undefined,
      carbs: product.carbs ?? undefined,
      fiber: product.fiber ?? undefined,
      sugars: product.sugars ?? undefined,
      added_sugars: product.addedSugars ?? undefined,
      protein: product.protein ?? undefined,
      vitamin_a_mcg: product.vitaminAMcg ?? undefined,
      vitamin_c_mg: product.vitaminCMg ?? undefined,
      calcium_mg: product.calciumMg ?? undefined,
      iron_mg: product.ironMg ?? undefined,
    },
    restrictions:
      restrictions.length > 0
        ? restrictions.map((item) => ({
            category_id: item.categoryId,
            category_name: item.categoryName,
            item_id: item.itemId,
            item_name: item.itemName,
            severity: item.severity ?? undefined,
            selected_options:
              item.selectedOptions?.map((option) => ({
                id: option.id,
                name: option.name,
              })) ?? undefined,
            triggers: item.triggers ?? undefined,
          }))
        : undefined,
  };
}

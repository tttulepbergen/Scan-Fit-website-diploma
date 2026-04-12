import type { RestrictionCategory } from "./restrictionSchema";
import type { StoredRestrictionSelection } from "@shared/ai";

const RESTRICTIONS_STORAGE_KEY = "scanfit_restrictions";

export function buildStoredRestrictions(params: {
  categories: RestrictionCategory[];
  selected: Set<string>;
  checkSelectionsByItem: Record<string, string[]>;
  severityByItem: Record<string, number>;
}): StoredRestrictionSelection[] {
  const { categories, selected, checkSelectionsByItem, severityByItem } = params;

  return categories.flatMap((category) =>
    category.items.flatMap((item) => {
      const key = `${category.category_id}::${item.id}`;
      if (!selected.has(key)) {
        return [];
      }

      return [
        {
          key,
          categoryId: category.category_id,
          categoryName: category.category_name,
          itemId: item.id,
          itemName: item.name,
          uiType: item.ui_type,
          severity: severityByItem[key],
          selectedOptions: item.sub_options
            ?.filter((option) => (checkSelectionsByItem[key] ?? []).includes(option.id))
            .map((option) => ({
              id: option.id,
              name: option.name,
            })),
          triggers: item.triggers,
        },
      ];
    }),
  );
}

export function saveRestrictions(restrictions: StoredRestrictionSelection[]) {
  window.localStorage.setItem(RESTRICTIONS_STORAGE_KEY, JSON.stringify(restrictions));
}

export function getStoredRestrictions(): StoredRestrictionSelection[] {
  const raw = window.localStorage.getItem(RESTRICTIONS_STORAGE_KEY);
  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed as StoredRestrictionSelection[] : [];
  } catch {
    return [];
  }
}

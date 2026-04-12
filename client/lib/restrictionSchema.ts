import { useState } from "react";

export type RestrictionCategory = {
  category_id: string;
  category_name: string;
  items: RestrictionItem[];
};

export type RestrictionItem = {
  id: string;
  name: string;
  ui_type: "selection_modal" | "severity_slider" | "simple_toggle";
  hint?: string;
  max_levels?: number;
  triggers?: string[];
  sub_options?: SubOption[];
};

export type SubOption = {
  id: string;
  name: string;
};

export type RestrictionsJson = {
  categories: RestrictionCategory[];
};

export function useRestrictionSchema(json: RestrictionsJson) {
  return json.categories;
}

export function getUiType(item: RestrictionItem) {
  return item.ui_type;
}
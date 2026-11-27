export interface RecipeIngredient {
  id: string;
  name: string;
  quantity: string; // Stored cleanly as string/number-compatible text (e.g. "200" or "2.5")
  unit: string;
}

export interface RecipeCategory {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface Recipe {
  id: string;
  name: string;
  categoryId: string;
  ingredients: RecipeIngredient[];
  yieldAmount: string;
  yieldUnit: string;
  instructions: string;
  notes: string;
  isFavorite: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface RecipeBackupData {
  app: 'mr-terapias-receitas';
  version: number;
  exportedAt: string;
  categories: RecipeCategory[];
  recipes: Recipe[];
}

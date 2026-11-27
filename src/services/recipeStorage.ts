import { Recipe, RecipeBackupData, RecipeCategory } from '../types/recipe';

const LS_CATEGORIES_KEY = 'mrterapias_receitas_v1_categories';
const LS_RECIPES_KEY = 'mrterapias_receitas_v1_recipes';
const IDB_NAME = 'mrterapias_receitas_idb';
const IDB_STORE = 'kv';
const STORAGE_EVENT = 'mrterapias_receitas_updated';

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function normalizeText(text: string): string {
  return (text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function parsePortugueseNumber(raw: string): number | null {
  const cleaned = (raw || '').trim().replace(/\s+/g, '');
  if (!cleaned) return null;

  if (/^\d+([.,]\d+)?\/\d+([.,]\d+)?$/.test(cleaned)) {
    const [numStr, denStr] = cleaned.split('/');
    const num = parseFloat(numStr.replace(',', '.'));
    const den = parseFloat(denStr.replace(',', '.'));
    if (!isNaN(num) && !isNaN(den) && den !== 0) {
      return num / den;
    }
  }

  const normalized = cleaned.replace(',', '.');
  if (!/^-?\d+(\.\d+)?$/.test(normalized)) return null;
  const parsed = parseFloat(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

export function formatScaledQuantity(originalQty: string, ratio: number): string {
  const trimmed = (originalQty || '').trim();
  if (!trimmed) return '';

  const numeric = parsePortugueseNumber(trimmed);
  if (numeric === null) {
    return trimmed;
  }

  const scaled = numeric * ratio;
  const rounded = Math.round(scaled * 100) / 100;
  if (Number.isInteger(rounded)) {
    return rounded.toString();
  }
  return rounded.toString().replace('.', ',');
}

function openIdb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    try {
      const request = indexedDB.open(IDB_NAME, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function idbGet<T>(key: string): Promise<T | null> {
  const db = await openIdb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(key);
      req.onsuccess = () => resolve((req.result as T) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function idbSet<T>(key: string, value: T): Promise<void> {
  const db = await openIdb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      store.put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function idbDelete(key: string): Promise<void> {
  const db = await openIdb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      store.delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

function readLocal<T>(key: string, fallback: T): T {
  try {
    if (typeof window === 'undefined') return fallback;
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T): void {
  try {
    if (typeof window === 'undefined') return;
    localStorage.setItem(key, JSON.stringify(value));
    void idbSet(key, value);
    window.dispatchEvent(new CustomEvent(STORAGE_EVENT));
  } catch (err) {
    console.error('Erro ao salvar dados localmente:', err);
  }
}

export class RecipeDatabase {
  static subscribe(listener: () => void): () => void {
    const handler = () => listener();
    if (typeof window !== 'undefined') {
      window.addEventListener(STORAGE_EVENT, handler);
      window.addEventListener('storage', handler);
    }
    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener(STORAGE_EVENT, handler);
        window.removeEventListener('storage', handler);
      }
    };
  }

  // Hydrate from IndexedDB if localStorage was cleared by OS/browser update
  static async hydrateFromIndexedDB(): Promise<void> {
    const lsCats = readLocal<RecipeCategory[] | null>(LS_CATEGORIES_KEY, null);
    const lsRecs = readLocal<Recipe[] | null>(LS_RECIPES_KEY, null);

    if (lsCats === null) {
      const idbCats = await idbGet<RecipeCategory[]>(LS_CATEGORIES_KEY);
      if (Array.isArray(idbCats)) {
        writeLocal(LS_CATEGORIES_KEY, idbCats);
      }
    } else {
      void idbSet(LS_CATEGORIES_KEY, lsCats);
    }

    if (lsRecs === null) {
      const idbRecs = await idbGet<Recipe[]>(LS_RECIPES_KEY);
      if (Array.isArray(idbRecs)) {
        writeLocal(LS_RECIPES_KEY, idbRecs);
      }
    } else {
      void idbSet(LS_RECIPES_KEY, lsRecs);
    }
  }

  // CATEGORIES
  static getCategories(): RecipeCategory[] {
    return readLocal<RecipeCategory[]>(LS_CATEGORIES_KEY, []);
  }

  static createCategory(name: string): RecipeCategory {
    const trimmed = name.trim();
    if (!trimmed) {
      throw new Error('Informe o nome da categoria.');
    }

    const categories = this.getCategories();
    const duplicate = categories.some(
      (c) => normalizeText(c.name) === normalizeText(trimmed)
    );
    if (duplicate) {
      throw new Error('Já existe uma categoria com esse nome.');
    }

    const now = new Date().toISOString();
    const category: RecipeCategory = {
      id: generateId('cat'),
      name: trimmed,
      createdAt: now,
      updatedAt: now,
    };
    writeLocal(LS_CATEGORIES_KEY, [...categories, category]);
    return category;
  }

  static updateCategory(id: string, name: string): RecipeCategory {
    const trimmed = name.trim();
    if (!trimmed) {
      throw new Error('Informe o nome da categoria.');
    }

    const categories = this.getCategories();
    const duplicate = categories.some(
      (c) => c.id !== id && normalizeText(c.name) === normalizeText(trimmed)
    );
    if (duplicate) {
      throw new Error('Já existe outra categoria com esse nome.');
    }

    let updatedCat: RecipeCategory | null = null;
    const next = categories.map((c) => {
      if (c.id === id) {
        updatedCat = {
          ...c,
          name: trimmed,
          updatedAt: new Date().toISOString(),
        };
        return updatedCat;
      }
      return c;
    });

    if (!updatedCat) {
      throw new Error('Categoria não encontrada.');
    }

    writeLocal(LS_CATEGORIES_KEY, next);
    return updatedCat;
  }

  static deleteCategory(id: string): Recipe[] {
    const categories = this.getCategories().filter((c) => c.id !== id);
    writeLocal(LS_CATEGORIES_KEY, categories);

    const recipes = this.getRecipes();
    const affectedRecipes: Recipe[] = [];
    const updatedRecipes = recipes.map((r) => {
      if (r.categoryId === id) {
        const nextR = { ...r, categoryId: '', updatedAt: new Date().toISOString() };
        affectedRecipes.push(nextR);
        return nextR;
      }
      return r;
    });
    writeLocal(LS_RECIPES_KEY, updatedRecipes);
    return affectedRecipes;
  }

  // RECIPES
  static getRecipes(): Recipe[] {
    return readLocal<Recipe[]>(LS_RECIPES_KEY, []);
  }

  static createRecipe(
    input: Omit<Recipe, 'id' | 'createdAt' | 'updatedAt'>
  ): Recipe {
    const now = new Date().toISOString();
    const recipe: Recipe = {
      ...input,
      id: generateId('rec'),
      name: input.name.trim(),
      createdAt: now,
      updatedAt: now,
    };
    const recipes = this.getRecipes();
    writeLocal(LS_RECIPES_KEY, [recipe, ...recipes]);
    return recipe;
  }

  static updateRecipe(
    id: string,
    updates: Partial<Omit<Recipe, 'id' | 'createdAt'>>
  ): Recipe {
    const recipes = this.getRecipes();
    let updated: Recipe | null = null;
    const next = recipes.map((r) => {
      if (r.id === id) {
        updated = {
          ...r,
          ...updates,
          name: updates.name !== undefined ? updates.name.trim() : r.name,
          updatedAt: new Date().toISOString(),
        };
        return updated;
      }
      return r;
    });

    if (!updated) {
      throw new Error('Receita não encontrada.');
    }

    writeLocal(LS_RECIPES_KEY, next);
    return updated;
  }

  static deleteRecipe(id: string): void {
    const recipes = this.getRecipes().filter((r) => r.id !== id);
    writeLocal(LS_RECIPES_KEY, recipes);
  }

  static duplicateRecipe(id: string): Recipe {
    const source = this.getRecipes().find((r) => r.id === id);
    if (!source) {
      throw new Error('Receita não encontrada.');
    }

    const now = new Date().toISOString();
    const cloned: Recipe = {
      ...source,
      id: generateId('rec'),
      name: `${source.name} (Cópia)`,
      ingredients: source.ingredients.map((ing) => ({
        ...ing,
        id: generateId('ing'),
      })),
      isFavorite: false,
      createdAt: now,
      updatedAt: now,
    };

    const recipes = this.getRecipes();
    writeLocal(LS_RECIPES_KEY, [cloned, ...recipes]);
    return cloned;
  }

  static toggleFavorite(id: string): Recipe {
    const source = this.getRecipes().find((r) => r.id === id);
    if (!source) {
      throw new Error('Receita não encontrada.');
    }
    return this.updateRecipe(id, { isFavorite: !source.isFavorite });
  }

  // MERGE CLOUD UPDATES WITHOUT LOSING LOCAL DATA OR DUPLICATING
  static mergeCategoriesFromCloud(cloudCategories: RecipeCategory[]): void {
    const local = this.getCategories();
    const byId = new Map<string, RecipeCategory>();
    for (const c of local) byId.set(c.id, c);

    for (const remote of cloudCategories) {
      const existing = byId.get(remote.id);
      if (!existing) {
        // Avoid duplicating by normalized name if created separately
        const sameName = Array.from(byId.values()).find(
          (c) => normalizeText(c.name) === normalizeText(remote.name)
        );
        if (!sameName) {
          byId.set(remote.id, remote);
        }
      } else if (remote.updatedAt > existing.updatedAt) {
        byId.set(remote.id, remote);
      }
    }

    const merged = Array.from(byId.values()).sort((a, b) =>
      a.createdAt.localeCompare(b.createdAt)
    );
    writeLocal(LS_CATEGORIES_KEY, merged);
  }

  static mergeRecipesFromCloud(cloudRecipes: Recipe[]): void {
    const local = this.getRecipes();
    const byId = new Map<string, Recipe>();
    for (const r of local) byId.set(r.id, r);

    for (const remote of cloudRecipes) {
      const existing = byId.get(remote.id);
      if (!existing || remote.updatedAt > existing.updatedAt) {
        byId.set(remote.id, remote);
      }
    }

    const merged = Array.from(byId.values()).sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt)
    );
    writeLocal(LS_RECIPES_KEY, merged);
  }

  // BACKUP EXPORT & IMPORT
  static exportBackup(): RecipeBackupData {
    return {
      app: 'mr-terapias-receitas',
      version: 1,
      exportedAt: new Date().toISOString(),
      categories: this.getCategories(),
      recipes: this.getRecipes(),
    };
  }

  static importBackup(
    jsonText: string,
    mode: 'merge' | 'replace' = 'merge'
  ): { categoriesCount: number; recipesCount: number } {
    let parsed: any;
    try {
      parsed = JSON.parse(jsonText);
    } catch {
      throw new Error('O arquivo selecionado não é um JSON válido.');
    }

    if (
      !parsed ||
      parsed.app !== 'mr-terapias-receitas' ||
      !Array.isArray(parsed.categories) ||
      !Array.isArray(parsed.recipes)
    ) {
      throw new Error('Arquivo de backup incompatível com o aplicativo MR Terapias.');
    }

    const incomingCategories: RecipeCategory[] = parsed.categories
      .filter((c: any) => c && typeof c.id === 'string' && typeof c.name === 'string' && c.name.trim())
      .map((c: any) => ({
        id: c.id,
        name: c.name.trim(),
        createdAt: typeof c.createdAt === 'string' ? c.createdAt : new Date().toISOString(),
        updatedAt: typeof c.updatedAt === 'string' ? c.updatedAt : new Date().toISOString(),
      }));

    const incomingRecipes: Recipe[] = parsed.recipes
      .filter((r: any) => r && typeof r.id === 'string' && typeof r.name === 'string' && r.name.trim())
      .map((r: any) => ({
        id: r.id,
        name: r.name.trim(),
        categoryId: typeof r.categoryId === 'string' ? r.categoryId : '',
        ingredients: Array.isArray(r.ingredients)
          ? r.ingredients.map((ing: any) => ({
              id: typeof ing?.id === 'string' ? ing.id : generateId('ing'),
              name: typeof ing?.name === 'string' ? ing.name : '',
              quantity: typeof ing?.quantity === 'string' ? ing.quantity : '',
              unit: typeof ing?.unit === 'string' ? ing.unit : '',
            }))
          : [],
        yieldAmount: typeof r.yieldAmount === 'string' ? r.yieldAmount : '',
        yieldUnit: typeof r.yieldUnit === 'string' ? r.yieldUnit : '',
        instructions: typeof r.instructions === 'string' ? r.instructions : '',
        notes: typeof r.notes === 'string' ? r.notes : '',
        isFavorite: Boolean(r.isFavorite),
        createdAt: typeof r.createdAt === 'string' ? r.createdAt : new Date().toISOString(),
        updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt : new Date().toISOString(),
      }));

    if (mode === 'replace') {
      writeLocal(LS_CATEGORIES_KEY, incomingCategories);
      writeLocal(LS_RECIPES_KEY, incomingRecipes);
      return {
        categoriesCount: incomingCategories.length,
        recipesCount: incomingRecipes.length,
      };
    }

    const existingCats = this.getCategories();
    const catMap = new Map<string, RecipeCategory>();
    for (const c of existingCats) catMap.set(c.id, c);
    for (const c of incomingCategories) catMap.set(c.id, c);

    const existingRecs = this.getRecipes();
    const recMap = new Map<string, Recipe>();
    for (const r of existingRecs) recMap.set(r.id, r);
    for (const r of incomingRecipes) recMap.set(r.id, r);

    writeLocal(LS_CATEGORIES_KEY, Array.from(catMap.values()));
    writeLocal(LS_RECIPES_KEY, Array.from(recMap.values()));

    return {
      categoriesCount: incomingCategories.length,
      recipesCount: incomingRecipes.length,
    };
  }
}

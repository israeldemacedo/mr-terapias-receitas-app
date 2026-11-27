import { FirebaseApp, getApps, initializeApp } from 'firebase/app';
import {
  Auth,
  GoogleAuthProvider,
  User,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  Firestore,
  collection,
  deleteDoc,
  doc,
  getDocs,
  getFirestore,
  initializeFirestore,
  onSnapshot,
  persistentLocalCache,
  persistentMultipleTabManager,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { Recipe, RecipeCategory } from '../types/recipe';
import {
  RecipeDatabase,
  idbDelete,
  idbGet,
  idbSet,
  normalizeText,
} from './recipeStorage';

const LS_FIREBASE_CONFIG_KEY = 'mrterapias_firebase_config_v1';
const CLOUD_EVENT = 'mrterapias_cloud_status_updated';

export interface FirebaseClientConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId: string;
  firestoreDatabaseId?: string;
}

export interface CloudSyncStatus {
  isConfigured: boolean;
  isInitialized: boolean;
  userEmail: string | null;
  userName: string | null;
  userId: string | null;
  isSyncActive: boolean;
  lastSyncedAt: string | null;
}

export interface MigrationResult {
  categoriesMigrated: number;
  recipesMigrated: number;
  skippedDuplicates: number;
}

function getEnvFirebaseConfig(): FirebaseClientConfig | null {
  const apiKey = import.meta.env.VITE_FIREBASE_API_KEY;
  const authDomain = import.meta.env.VITE_FIREBASE_AUTH_DOMAIN;
  const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID;
  const appId = import.meta.env.VITE_FIREBASE_APP_ID;

  if (apiKey && authDomain && projectId && appId) {
    return {
      apiKey: String(apiKey),
      authDomain: String(authDomain),
      projectId: String(projectId),
      storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET
        ? String(import.meta.env.VITE_FIREBASE_STORAGE_BUCKET)
        : undefined,
      messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID
        ? String(import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID)
        : undefined,
      appId: String(appId),
      firestoreDatabaseId: import.meta.env.VITE_FIREBASE_DATABASE_ID
        ? String(import.meta.env.VITE_FIREBASE_DATABASE_ID)
        : undefined,
    };
  }
  return null;
}

export function isValidFirebaseConfig(
  cfg: Partial<FirebaseClientConfig> | null | undefined
): cfg is FirebaseClientConfig {
  if (!cfg) return false;
  return Boolean(
    typeof cfg.apiKey === 'string' &&
      cfg.apiKey.trim() &&
      typeof cfg.authDomain === 'string' &&
      cfg.authDomain.trim() &&
      typeof cfg.projectId === 'string' &&
      cfg.projectId.trim() &&
      typeof cfg.appId === 'string' &&
      cfg.appId.trim()
  );
}

/**
 * Parses either JSON or pasted Firebase Console JS object snippet safely without eval.
 */
export function parseFirebaseConfigInput(raw: string): FirebaseClientConfig {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error('Cole a configuração Web do Firebase antes de salvar.');
  }

  let parsedObj: any = null;

  try {
    parsedObj = JSON.parse(trimmed);
  } catch {
    // Try extracting fields from JS snippet (`const firebaseConfig = { apiKey: "...", ... }`)
    const extractField = (key: string): string | undefined => {
      const regex = new RegExp(`["']?${key}["']?\\s*:\\s*["'\`]([^"'\`]+)["'\`]`, 'i');
      const match = trimmed.match(regex);
      return match ? match[1].trim() : undefined;
    };

    parsedObj = {
      apiKey: extractField('apiKey'),
      authDomain: extractField('authDomain'),
      projectId: extractField('projectId'),
      storageBucket: extractField('storageBucket'),
      messagingSenderId: extractField('messagingSenderId'),
      appId: extractField('appId'),
      firestoreDatabaseId: extractField('firestoreDatabaseId'),
    };
  }

  if (!isValidFirebaseConfig(parsedObj)) {
    throw new Error(
      'Configuração inválida. Verifique se apiKey, authDomain, projectId e appId estão preenchidos.'
    );
  }

  return {
    apiKey: parsedObj.apiKey.trim(),
    authDomain: parsedObj.authDomain.trim(),
    projectId: parsedObj.projectId.trim(),
    storageBucket: parsedObj.storageBucket?.trim() || undefined,
    messagingSenderId: parsedObj.messagingSenderId?.trim() || undefined,
    appId: parsedObj.appId.trim(),
    firestoreDatabaseId: parsedObj.firestoreDatabaseId?.trim() || undefined,
  };
}

class FirebaseSyncManager {
  private app: FirebaseApp | null = null;
  private auth: Auth | null = null;
  private db: Firestore | null = null;
  private currentUser: User | null = null;
  private lastSyncedAt: string | null = null;
  private unsubAuth: (() => void) | null = null;
  private unsubCats: (() => void) | null = null;
  private unsubRecs: (() => void) | null = null;

  private notify() {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(CLOUD_EVENT));
    }
  }

  subscribe(listener: () => void): () => void {
    const handler = () => listener();
    if (typeof window !== 'undefined') {
      window.addEventListener(CLOUD_EVENT, handler);
    }
    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener(CLOUD_EVENT, handler);
      }
    };
  }

  getStoredConfig(): FirebaseClientConfig | null {
    try {
      if (typeof window !== 'undefined') {
        const raw = localStorage.getItem(LS_FIREBASE_CONFIG_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (isValidFirebaseConfig(parsed)) return parsed;
        }
      }
    } catch {
      // ignore parse errors
    }
    return getEnvFirebaseConfig();
  }

  getStatus(): CloudSyncStatus {
    const cfg = this.getStoredConfig();
    return {
      isConfigured: Boolean(cfg),
      isInitialized: Boolean(this.app && this.auth && this.db),
      userEmail: this.currentUser?.email || null,
      userName: this.currentUser?.displayName || null,
      userId: this.currentUser?.uid || null,
      isSyncActive: Boolean(this.app && this.db && this.currentUser),
      lastSyncedAt: this.lastSyncedAt,
    };
  }

  async initIfConfigured(): Promise<void> {
    let cfg = this.getStoredConfig();
    if (!cfg) {
      const idbCfg = await idbGet<FirebaseClientConfig>(LS_FIREBASE_CONFIG_KEY);
      if (isValidFirebaseConfig(idbCfg)) {
        cfg = idbCfg;
        localStorage.setItem(LS_FIREBASE_CONFIG_KEY, JSON.stringify(idbCfg));
      }
    }

    if (!cfg || this.app) {
      this.notify();
      return;
    }

    try {
      const existingApps = getApps();
      const appName = 'mr-terapias-receitas-cloud';
      const found = existingApps.find((a) => a.name === appName);
      this.app = found || initializeApp(cfg, appName);
      this.auth = getAuth(this.app);

      try {
        this.db = initializeFirestore(
          this.app,
          {
            localCache: persistentLocalCache({
              tabManager: persistentMultipleTabManager(),
            }),
          },
          cfg.firestoreDatabaseId || undefined
        );
      } catch {
        this.db = getFirestore(this.app, cfg.firestoreDatabaseId || '(default)');
      }

      this.unsubAuth = onAuthStateChanged(this.auth, (user) => {
        this.currentUser = user;
        this.detachSnapshots();
        if (user) {
          this.attachSnapshots(user.uid);
        }
        this.notify();
      });

      this.notify();
    } catch (err) {
      console.warn('Configuração opcional do Firebase ainda não inicializada:', err);
      this.app = null;
      this.auth = null;
      this.db = null;
      this.notify();
    }
  }

  async saveConfig(config: FirebaseClientConfig): Promise<void> {
    if (!isValidFirebaseConfig(config)) {
      throw new Error('Configuração do Firebase incompleta.');
    }
    this.teardown();
    localStorage.setItem(LS_FIREBASE_CONFIG_KEY, JSON.stringify(config));
    await idbSet(LS_FIREBASE_CONFIG_KEY, config);
    await this.initIfConfigured();
  }

  async clearConfig(): Promise<void> {
    if (this.auth && this.currentUser) {
      try {
        await signOut(this.auth);
      } catch {
        // ignore signOut errors when removing config
      }
    }
    this.teardown();
    localStorage.removeItem(LS_FIREBASE_CONFIG_KEY);
    await idbDelete(LS_FIREBASE_CONFIG_KEY);
    this.notify();
  }

  private detachSnapshots() {
    if (this.unsubCats) {
      this.unsubCats();
      this.unsubCats = null;
    }
    if (this.unsubRecs) {
      this.unsubRecs();
      this.unsubRecs = null;
    }
  }

  private teardown() {
    this.detachSnapshots();
    if (this.unsubAuth) {
      this.unsubAuth();
      this.unsubAuth = null;
    }
    this.app = null;
    this.auth = null;
    this.db = null;
    this.currentUser = null;
    this.lastSyncedAt = null;
  }

  private attachSnapshots(uid: string) {
    if (!this.db) return;

    const catsRef = collection(this.db, 'users', uid, 'categories');
    this.unsubCats = onSnapshot(
      catsRef,
      (snapshot) => {
        const cloudCats: RecipeCategory[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: String(data.name || ''),
            createdAt: String(data.createdAt || new Date().toISOString()),
            updatedAt: String(data.updatedAt || new Date().toISOString()),
          };
        });
        if (cloudCats.length > 0) {
          RecipeDatabase.mergeCategoriesFromCloud(cloudCats);
        }
        this.lastSyncedAt = new Date().toISOString();
        this.notify();
      },
      (err) => {
        console.warn('Aviso na sincronização de categorias:', err.message);
      }
    );

    const recsRef = collection(this.db, 'users', uid, 'recipes');
    this.unsubRecs = onSnapshot(
      recsRef,
      (snapshot) => {
        const cloudRecs: Recipe[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: String(data.name || ''),
            categoryId: String(data.categoryId || ''),
            ingredients: Array.isArray(data.ingredients) ? data.ingredients : [],
            yieldAmount: String(data.yieldAmount || ''),
            yieldUnit: String(data.yieldUnit || ''),
            instructions: String(data.instructions || ''),
            notes: String(data.notes || ''),
            isFavorite: Boolean(data.isFavorite),
            createdAt: String(data.createdAt || new Date().toISOString()),
            updatedAt: String(data.updatedAt || new Date().toISOString()),
          };
        });
        if (cloudRecs.length > 0) {
          RecipeDatabase.mergeRecipesFromCloud(cloudRecs);
        }
        this.lastSyncedAt = new Date().toISOString();
        this.notify();
      },
      (err) => {
        console.warn('Aviso na sincronização de receitas:', err.message);
      }
    );
  }

  async signInWithGoogle(): Promise<void> {
    if (!this.auth) {
      await this.initIfConfigured();
    }
    if (!this.auth) {
      throw new Error('Configure o Firebase antes de entrar com a conta Google.');
    }
    const provider = new GoogleAuthProvider();
    await signInWithPopup(this.auth, provider);
  }

  async signOut(): Promise<void> {
    if (!this.auth) return;
    await signOut(this.auth);
  }

  async pushCategory(category: RecipeCategory): Promise<void> {
    if (!this.db || !this.currentUser) return;
    try {
      await setDoc(
        doc(this.db, 'users', this.currentUser.uid, 'categories', category.id),
        category,
        { merge: true }
      );
      this.lastSyncedAt = new Date().toISOString();
      this.notify();
    } catch (err) {
      console.warn('Sincronização em segundo plano (categoria):', err);
    }
  }

  async deleteCategory(categoryId: string): Promise<void> {
    if (!this.db || !this.currentUser) return;
    try {
      await deleteDoc(
        doc(this.db, 'users', this.currentUser.uid, 'categories', categoryId)
      );
      this.lastSyncedAt = new Date().toISOString();
      this.notify();
    } catch (err) {
      console.warn('Sincronização em segundo plano (exclusão categoria):', err);
    }
  }

  async pushRecipe(recipe: Recipe): Promise<void> {
    if (!this.db || !this.currentUser) return;
    try {
      await setDoc(
        doc(this.db, 'users', this.currentUser.uid, 'recipes', recipe.id),
        recipe,
        { merge: true }
      );
      this.lastSyncedAt = new Date().toISOString();
      this.notify();
    } catch (err) {
      console.warn('Sincronização em segundo plano (receita):', err);
    }
  }

  async deleteRecipe(recipeId: string): Promise<void> {
    if (!this.db || !this.currentUser) return;
    try {
      await deleteDoc(
        doc(this.db, 'users', this.currentUser.uid, 'recipes', recipeId)
      );
      this.lastSyncedAt = new Date().toISOString();
      this.notify();
    } catch (err) {
      console.warn('Sincronização em segundo plano (exclusão receita):', err);
    }
  }

  /**
   * Migrates local IndexedDB categories and recipes to Firestore without losing or duplicating records.
   */
  async migrateLocalDataToCloud(): Promise<MigrationResult> {
    if (!this.db || !this.currentUser) {
      throw new Error('Entre com sua conta Google antes de migrar os dados.');
    }

    const uid = this.currentUser.uid;
    const localCats = RecipeDatabase.getCategories();
    const localRecs = RecipeDatabase.getRecipes();

    const cloudCatsSnap = await getDocs(collection(this.db, 'users', uid, 'categories'));
    const cloudRecsSnap = await getDocs(collection(this.db, 'users', uid, 'recipes'));

    const cloudCatById = new Map<string, RecipeCategory>();
    const cloudCatByName = new Map<string, RecipeCategory>();
    for (const d of cloudCatsSnap.docs) {
      const cat = { ...(d.data() as RecipeCategory), id: d.id };
      cloudCatById.set(cat.id, cat);
      cloudCatByName.set(normalizeText(cat.name), cat);
    }

    const cloudRecById = new Map<string, Recipe>();
    const cloudRecSignature = new Set<string>();
    for (const d of cloudRecsSnap.docs) {
      const rec = { ...(d.data() as Recipe), id: d.id };
      cloudRecById.set(rec.id, rec);
      cloudRecSignature.add(`${normalizeText(rec.name)}::${rec.categoryId || ''}`);
    }

    const batch = writeBatch(this.db);
    let categoriesMigrated = 0;
    let recipesMigrated = 0;
    let skippedDuplicates = 0;

    // Map local categoryId -> cloud categoryId in case same category name already existed in cloud
    const categoryRemap = new Map<string, string>();

    for (const cat of localCats) {
      const byId = cloudCatById.get(cat.id);
      const byName = cloudCatByName.get(normalizeText(cat.name));

      if (byId) {
        if (cat.updatedAt > byId.updatedAt) {
          batch.set(doc(this.db, 'users', uid, 'categories', cat.id), cat, { merge: true });
          categoriesMigrated++;
        } else {
          skippedDuplicates++;
        }
      } else if (byName) {
        categoryRemap.set(cat.id, byName.id);
        skippedDuplicates++;
      } else {
        batch.set(doc(this.db, 'users', uid, 'categories', cat.id), cat, { merge: true });
        categoriesMigrated++;
      }
    }

    for (const rec of localRecs) {
      const mappedCatId = categoryRemap.get(rec.categoryId) ?? rec.categoryId;
      const normalizedRec: Recipe =
        mappedCatId !== rec.categoryId ? { ...rec, categoryId: mappedCatId } : rec;

      const byId = cloudRecById.get(normalizedRec.id);
      const sig = `${normalizeText(normalizedRec.name)}::${normalizedRec.categoryId || ''}`;

      if (byId) {
        if (normalizedRec.updatedAt > byId.updatedAt) {
          batch.set(doc(this.db, 'users', uid, 'recipes', normalizedRec.id), normalizedRec, {
            merge: true,
          });
          recipesMigrated++;
        } else {
          skippedDuplicates++;
        }
      } else if (cloudRecSignature.has(sig)) {
        skippedDuplicates++;
      } else {
        batch.set(doc(this.db, 'users', uid, 'recipes', normalizedRec.id), normalizedRec, {
          merge: true,
        });
        recipesMigrated++;
      }
    }

    if (categoriesMigrated > 0 || recipesMigrated > 0) {
      await batch.commit();
    }

    this.lastSyncedAt = new Date().toISOString();
    this.notify();

    return {
      categoriesMigrated,
      recipesMigrated,
      skippedDuplicates,
    };
  }
}

export const FirebaseSyncService = new FirebaseSyncManager();

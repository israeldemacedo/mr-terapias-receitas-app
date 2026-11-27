import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Heart,
  Folder,
  Plus,
  Search,
  Download,
  Copy,
  Edit2,
  WifiOff,
  X,
} from 'lucide-react';
import { Recipe, RecipeCategory } from './types/recipe';
import { RecipeDatabase, normalizeText } from './services/recipeStorage';
import { FirebaseSyncService } from './services/firebaseSync';
import { RecipeFormModal } from './components/recipes/RecipeFormModal';
import { RecipeDetailModal } from './components/recipes/RecipeDetailModal';
import { CategoriesView } from './components/recipes/CategoriesView';
import { BackupAndPublishView } from './components/recipes/BackupAndPublishView';
import { PWAInstallButton } from './components/recipes/PWAInstallButton';
import { useOnlineStatus } from './hooks/useOnlineStatus';

type ActiveTab = 'recipes' | 'favorites' | 'categories' | 'backup';

export default function App() {
  const isOnline = useOnlineStatus();

  const [activeTab, setActiveTab] = useState<ActiveTab>('recipes');
  const [recipes, setRecipes] = useState<Recipe[]>(() => RecipeDatabase.getRecipes());
  const [categories, setCategories] = useState<RecipeCategory[]>(() =>
    RecipeDatabase.getCategories()
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('all');

  // Modals
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null);
  const [viewingRecipeId, setViewingRecipeId] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => {
      setRecipes(RecipeDatabase.getRecipes());
      setCategories(RecipeDatabase.getCategories());
    };

    void RecipeDatabase.hydrateFromIndexedDB().then(() => {
      sync();
      void FirebaseSyncService.initIfConfigured();
    });
    const unsubscribe = RecipeDatabase.subscribe(sync);
    return () => unsubscribe();
  }, []);

  const categoryMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of categories) {
      map.set(c.id, c.name);
    }
    return map;
  }, [categories]);

  const viewingRecipe = useMemo(
    () => recipes.find((r) => r.id === viewingRecipeId) || null,
    [recipes, viewingRecipeId]
  );

  const filteredRecipes = useMemo(() => {
    const q = normalizeText(searchQuery);
    return recipes.filter((r) => {
      if (activeTab === 'favorites' && !r.isFavorite) {
        return false;
      }
      if (selectedCategoryFilter !== 'all' && r.categoryId !== selectedCategoryFilter) {
        return false;
      }
      if (!q) return true;

      const matchesName = normalizeText(r.name).includes(q);
      const matchesIngredient = r.ingredients.some((ing) =>
        normalizeText(ing.name).includes(q)
      );
      return matchesName || matchesIngredient;
    });
  }, [recipes, activeTab, selectedCategoryFilter, searchQuery]);

  const handleOpenNewRecipe = () => {
    setEditingRecipe(null);
    setIsFormOpen(true);
  };

  const handleSaveRecipe = (
    data: Omit<Recipe, 'id' | 'createdAt' | 'updatedAt'>
  ) => {
    if (editingRecipe) {
      const updated = RecipeDatabase.updateRecipe(editingRecipe.id, data);
      void FirebaseSyncService.pushRecipe(updated);
    } else {
      const created = RecipeDatabase.createRecipe(data);
      void FirebaseSyncService.pushRecipe(created);
    }
    setIsFormOpen(false);
    setEditingRecipe(null);
  };

  const handleEditFromDetail = (recipe: Recipe) => {
    setViewingRecipeId(null);
    setEditingRecipe(recipe);
    setIsFormOpen(true);
  };

  const handleDuplicateRecipe = (id: string) => {
    const duplicated = RecipeDatabase.duplicateRecipe(id);
    void FirebaseSyncService.pushRecipe(duplicated);
    setViewingRecipeId(duplicated.id);
  };

  const handleDeleteRecipe = (id: string) => {
    RecipeDatabase.deleteRecipe(id);
    void FirebaseSyncService.deleteRecipe(id);
    setViewingRecipeId(null);
  };

  const handleToggleFavorite = (id: string) => {
    const updated = RecipeDatabase.toggleFavorite(id);
    void FirebaseSyncService.pushRecipe(updated);
  };

  const handleSelectCategoryFromTab = (categoryId: string) => {
    setSelectedCategoryFilter(categoryId);
    setActiveTab('recipes');
  };

  return (
    <div className="min-h-screen bg-[#FFF5F8] text-[#1F2937] font-['Nunito',sans-serif] flex flex-col pb-20 md:pb-8">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#FCE7EF]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4 sm:gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('recipes')}
            className="text-xl sm:text-2xl font-black tracking-tight text-[#1F2937] whitespace-nowrap shrink-0 cursor-pointer"
          >
            MR Terapias
          </button>

          {/* Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-bold text-[#6B7280]">
            <button
              type="button"
              onClick={() => setActiveTab('recipes')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'recipes'
                  ? 'border-[#F8457C] text-[#1F2937]'
                  : 'border-transparent hover:text-[#F8457C]'
              }`}
            >
              Minhas receitas
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('favorites')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'favorites'
                  ? 'border-[#F8457C] text-[#1F2937]'
                  : 'border-transparent hover:text-[#F8457C]'
              }`}
            >
              Favoritos
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('categories')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'categories'
                  ? 'border-[#F8457C] text-[#1F2937]'
                  : 'border-transparent hover:text-[#F8457C]'
              }`}
            >
              Categorias
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('backup')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'backup'
                  ? 'border-[#F8457C] text-[#1F2937]'
                  : 'border-transparent hover:text-[#F8457C]'
              }`}
            >
              Backup e App
            </button>
          </nav>

          {/* Primary Action */}
          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton variant="header" />
            <button
              type="button"
              onClick={handleOpenNewRecipe}
              className="min-h-[40px] sm:min-h-[42px] px-4 py-2 rounded-2xl bg-[#F8457C] hover:bg-[#e0346a] text-white text-xs sm:text-sm font-bold shadow-sm shadow-[#F8457C]/20 flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Nova receita</span>
            </button>
          </div>
        </div>
      </header>

      {/* Offline Status Strip (only visible when offline) */}
      {!isOnline && (
        <div className="bg-[#FCE7EF] text-[#1F2937] text-xs font-semibold py-2 px-4 text-center flex items-center justify-center gap-2 border-b border-[#F8457C]/20">
          <WifiOff className="w-3.5 h-3.5 text-[#F8457C] shrink-0" />
          <span>Modo offline · Suas receitas continuam disponíveis neste aparelho.</span>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {(activeTab === 'recipes' || activeTab === 'favorites') && (
          <div className="space-y-6">
            {/* Heading + Search */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <h1 className="text-2xl font-black text-[#1F2937] text-balance">
                  {activeTab === 'favorites' ? 'Favoritos' : 'Minhas receitas'}
                </h1>
                <p className="text-xs text-[#6B7280] tabular-nums">
                  {filteredRecipes.length === 1
                    ? '1 receita encontrada'
                    : `${filteredRecipes.length} receitas encontradas`}
                </p>
              </div>

              {/* Search Bar */}
              <div className="relative w-full md:w-80">
                <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Pesquisar por nome ou ingrediente..."
                  className="w-full min-h-[44px] pl-10 pr-10 py-2.5 text-sm bg-white border border-[#FCE7EF] rounded-2xl focus:border-[#F8457C] focus:outline-none transition-colors shadow-xs"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Limpar pesquisa"
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-xl text-[#6B7280] hover:text-[#F8457C] flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Category Filter Controls (only when user has created categories) */}
            {categories.length > 0 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setSelectedCategoryFilter('all')}
                  className={`min-h-[40px] px-4 py-2 rounded-2xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedCategoryFilter === 'all'
                      ? 'bg-[#F8457C] text-white shadow-xs'
                      : 'bg-white border border-[#FCE7EF] text-[#6B7280] hover:text-[#1F2937]'
                  }`}
                >
                  Todas
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategoryFilter(cat.id)}
                    className={`min-h-[40px] px-4 py-2 rounded-2xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedCategoryFilter === cat.id
                        ? 'bg-[#F8457C] text-white shadow-xs'
                        : 'bg-white border border-[#FCE7EF] text-[#6B7280] hover:text-[#1F2937]'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            )}

            {/* Empty State vs Recipe Grid */}
            {filteredRecipes.length === 0 ? (
              <div className="bg-white rounded-3xl border border-[#FCE7EF] p-8 sm:p-12 text-center space-y-4 shadow-xs">
                <div className="w-14 h-14 rounded-2xl bg-[#FFF5F8] text-[#F8457C] flex items-center justify-center mx-auto">
                  {activeTab === 'favorites' ? (
                    <Heart className="w-6 h-6" />
                  ) : (
                    <BookOpen className="w-6 h-6" />
                  )}
                </div>

                {recipes.length === 0 ? (
                  <>
                    <div className="space-y-1.5 max-w-md mx-auto">
                      <h2 className="text-lg font-extrabold text-[#1F2937]">
                        Nenhuma receita cadastrada
                      </h2>
                      <p className="text-sm text-[#6B7280] leading-relaxed">
                        Cadastre sua primeira receita da MR Terapias para organizar ingredientes, rendimentos e consultar quando precisar.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleOpenNewRecipe}
                      className="min-h-[44px] px-6 py-2.5 rounded-2xl bg-[#F8457C] hover:bg-[#e0346a] text-white text-sm font-bold inline-flex items-center gap-2 shadow-sm shadow-[#F8457C]/20 transition-colors cursor-pointer"
                    >
                      <Plus className="w-4 h-4 shrink-0" />
                      <span>Nova receita</span>
                    </button>
                  </>
                ) : activeTab === 'favorites' && !searchQuery && selectedCategoryFilter === 'all' ? (
                  <div className="space-y-1.5 max-w-md mx-auto">
                    <h2 className="text-lg font-extrabold text-[#1F2937]">
                      Nenhuma receita favorita
                    </h2>
                    <p className="text-sm text-[#6B7280]">
                      Toque no coração de qualquer receita para acessá-la rapidamente aqui.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3 max-w-md mx-auto">
                    <div className="space-y-1">
                      <h2 className="text-lg font-extrabold text-[#1F2937]">
                        Nenhum resultado encontrado
                      </h2>
                      <p className="text-sm text-[#6B7280]">
                        Tente outro termo na pesquisa ou limpe o filtro de categoria.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setSelectedCategoryFilter('all');
                      }}
                      className="min-h-[40px] px-4 py-2 rounded-2xl bg-[#FFF5F8] hover:bg-[#FCE7EF] text-[#F8457C] text-xs font-bold transition-colors cursor-pointer"
                    >
                      Limpar filtros
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredRecipes.map((recipe) => {
                  const catName = recipe.categoryId
                    ? categoryMap.get(recipe.categoryId)
                    : undefined;
                  const yieldStr = [recipe.yieldAmount, recipe.yieldUnit]
                    .filter(Boolean)
                    .join(' ');
                  const ingCount = recipe.ingredients.length;

                  const metaParts: string[] = [];
                  if (catName) metaParts.push(catName);
                  if (yieldStr) metaParts.push(`Rendimento: ${yieldStr}`);
                  metaParts.push(
                    ingCount === 1 ? '1 ingrediente' : `${ingCount} ingredientes`
                  );

                  return (
                    <article
                      key={recipe.id}
                      className="bg-white rounded-3xl border border-[#FCE7EF] hover:border-[#F8457C]/50 p-5 shadow-xs flex flex-col justify-between gap-4 transition-colors"
                    >
                      <div
                        onClick={() => setViewingRecipeId(recipe.id)}
                        className="space-y-2 cursor-pointer text-left"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h2 className="text-base font-extrabold text-[#1F2937] leading-snug line-clamp-2">
                            {recipe.name}
                          </h2>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleFavorite(recipe.id);
                            }}
                            aria-label={
                              recipe.isFavorite
                                ? 'Remover dos favoritos'
                                : 'Favoritar receita'
                            }
                            className={`min-w-[40px] min-h-[40px] -mt-1 -mr-1 rounded-xl flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                              recipe.isFavorite
                                ? 'text-[#F8457C] bg-[#FFF5F8]'
                                : 'text-[#9CA3AF] hover:text-[#F8457C] hover:bg-[#FFF5F8]'
                            }`}
                          >
                            <Heart
                              className={`w-4 h-4 ${
                                recipe.isFavorite ? 'fill-current' : ''
                              }`}
                            />
                          </button>
                        </div>

                        <p className="text-xs text-[#6B7280] leading-relaxed">
                          {metaParts.join(' · ')}
                        </p>

                        {recipe.ingredients.length > 0 && (
                          <p className="text-xs text-[#4B5563] line-clamp-2">
                            {recipe.ingredients.map((i) => i.name).join(', ')}
                          </p>
                        )}
                      </div>

                      <div className="pt-3 border-t border-[#FCE7EF] flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setViewingRecipeId(recipe.id)}
                          className="min-h-[40px] px-4 py-2 rounded-xl bg-[#FFF5F8] hover:bg-[#FCE7EF] text-[#F8457C] text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Abrir receita
                        </button>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingRecipe(recipe);
                              setIsFormOpen(true);
                            }}
                            aria-label="Editar receita"
                            title="Editar"
                            className="min-w-[40px] min-h-[40px] rounded-xl text-[#6B7280] hover:bg-[#FFF5F8] hover:text-[#F8457C] flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDuplicateRecipe(recipe.id)}
                            aria-label="Duplicar receita"
                            title="Duplicar"
                            className="min-w-[40px] min-h-[40px] rounded-xl text-[#6B7280] hover:bg-[#FFF5F8] hover:text-[#F8457C] flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <Copy className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'categories' && (
          <CategoriesView
            categories={categories}
            recipes={recipes}
            onCreateCategory={(name) => {
              const created = RecipeDatabase.createCategory(name);
              void FirebaseSyncService.pushCategory(created);
            }}
            onUpdateCategory={(id, name) => {
              const updated = RecipeDatabase.updateCategory(id, name);
              void FirebaseSyncService.pushCategory(updated);
            }}
            onDeleteCategory={(id) => {
              const affected = RecipeDatabase.deleteCategory(id);
              void FirebaseSyncService.deleteCategory(id);
              for (const rec of affected) {
                void FirebaseSyncService.pushRecipe(rec);
              }
              if (selectedCategoryFilter === id) {
                setSelectedCategoryFilter('all');
              }
            }}
            onSelectCategoryFilter={handleSelectCategoryFromTab}
          />
        )}

        {activeTab === 'backup' && (
          <BackupAndPublishView
            recipesCount={recipes.length}
            categoriesCount={categories.length}
          />
        )}
      </main>

      {/* Mobile Fixed Bottom Tab Bar */}
      <nav
        aria-label="Navegação principal"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#FCE7EF] grid grid-cols-4 h-16"
      >
        <button
          type="button"
          onClick={() => setActiveTab('recipes')}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-bold transition-colors cursor-pointer ${
            activeTab === 'recipes' ? 'text-[#F8457C]' : 'text-[#6B7280]'
          }`}
        >
          <BookOpen className="w-5 h-5" />
          <span>Receitas</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('favorites')}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-bold transition-colors cursor-pointer ${
            activeTab === 'favorites' ? 'text-[#F8457C]' : 'text-[#6B7280]'
          }`}
        >
          <Heart
            className={`w-5 h-5 ${activeTab === 'favorites' ? 'fill-current' : ''}`}
          />
          <span>Favoritos</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('categories')}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-bold transition-colors cursor-pointer ${
            activeTab === 'categories' ? 'text-[#F8457C]' : 'text-[#6B7280]'
          }`}
        >
          <Folder className="w-5 h-5" />
          <span>Categorias</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('backup')}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-bold transition-colors cursor-pointer ${
            activeTab === 'backup' ? 'text-[#F8457C]' : 'text-[#6B7280]'
          }`}
        >
          <Download className="w-5 h-5" />
          <span>Backup</span>
        </button>
      </nav>

      {/* Modals */}
      {isFormOpen && (
        <RecipeFormModal
          initialRecipe={editingRecipe}
          categories={categories}
          onSave={handleSaveRecipe}
          onClose={() => {
            setIsFormOpen(false);
            setEditingRecipe(null);
          }}
        />
      )}

      {viewingRecipe && (
        <RecipeDetailModal
          recipe={viewingRecipe}
          categoryName={
            viewingRecipe.categoryId
              ? categoryMap.get(viewingRecipe.categoryId)
              : undefined
          }
          onClose={() => setViewingRecipeId(null)}
          onToggleFavorite={handleToggleFavorite}
          onEdit={handleEditFromDetail}
          onDuplicate={handleDuplicateRecipe}
          onDelete={handleDeleteRecipe}
        />
      )}
    </div>
  );
}

import React, { useState } from 'react';
import { Plus, Edit2, Trash2, Check, X, Folder } from 'lucide-react';
import { Recipe, RecipeCategory } from '../../types/recipe';

interface CategoriesViewProps {
  categories: RecipeCategory[];
  recipes: Recipe[];
  onCreateCategory: (name: string) => void;
  onUpdateCategory: (id: string, name: string) => void;
  onDeleteCategory: (id: string) => void;
  onSelectCategoryFilter: (categoryId: string) => void;
}

export const CategoriesView: React.FC<CategoriesViewProps> = ({
  categories,
  recipes,
  onCreateCategory,
  onUpdateCategory,
  onDeleteCategory,
  onSelectCategoryFilter,
}) => {
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      onCreateCategory(newName);
      setNewName('');
    } catch (err: any) {
      setError(err.message || 'Erro ao criar categoria.');
    }
  };

  const handleSaveEdit = (id: string) => {
    setError(null);
    try {
      onUpdateCategory(id, editName);
      setEditingId(null);
      setEditName('');
    } catch (err: any) {
      setError(err.message || 'Erro ao editar categoria.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h2 className="text-xl font-extrabold text-[#1F2937]">Categorias</h2>
        <p className="text-sm text-[#6B7280]">
          Organize suas receitas criando e gerenciando suas próprias categorias.
        </p>
      </div>

      {/* Create Category Form */}
      <form
        onSubmit={handleCreate}
        className="bg-white p-4 sm:p-5 rounded-3xl border border-[#FCE7EF] shadow-xs space-y-3"
      >
        <label className="block text-xs font-bold text-[#1F2937]">
          Nova categoria
        </label>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Nome da categoria"
            className="flex-1 min-h-[44px] px-4 py-2.5 text-sm bg-[#FFF5F8]/50 border border-[#FCE7EF] rounded-2xl focus:bg-white focus:border-[#F8457C] focus:outline-none transition-colors"
          />
          <button
            type="submit"
            className="min-h-[44px] px-5 py-2.5 rounded-2xl bg-[#F8457C] hover:bg-[#e0346a] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-sm shadow-[#F8457C]/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Adicionar categoria</span>
          </button>
        </div>
        {error && (
          <p className="text-xs font-semibold text-rose-600">{error}</p>
        )}
      </form>

      {/* Categories List */}
      {categories.length === 0 ? (
        <div className="bg-white p-8 rounded-3xl border border-[#FCE7EF] text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-[#FFF5F8] text-[#F8457C] flex items-center justify-center mx-auto">
            <Folder className="w-6 h-6" />
          </div>
          <p className="text-sm font-bold text-[#1F2937]">
            Nenhuma categoria cadastrada
          </p>
          <p className="text-xs text-[#6B7280]">
            Use o campo acima para cadastrar sua primeira categoria.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-[#FCE7EF] divide-y divide-[#FCE7EF] overflow-hidden shadow-xs">
          {categories.map((cat) => {
            const count = recipes.filter((r) => r.categoryId === cat.id).length;
            const isEditing = editingId === cat.id;
            const isDeleting = confirmDeleteId === cat.id;

            return (
              <div
                key={cat.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                {isEditing ? (
                  <div className="flex-1 flex items-center gap-2">
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="flex-1 min-h-[44px] px-3.5 py-2 text-sm bg-[#FFF5F8]/50 border border-[#F8457C] rounded-xl focus:bg-white focus:outline-none"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => handleSaveEdit(cat.id)}
                      aria-label="Salvar categoria"
                      className="min-w-[44px] min-h-[44px] rounded-xl bg-[#F8457C] text-white flex items-center justify-center cursor-pointer"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(null);
                        setEditName('');
                      }}
                      aria-label="Cancelar edição"
                      className="min-w-[44px] min-h-[44px] rounded-xl bg-[#F3F4F6] text-[#1F2937] flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => onSelectCategoryFilter(cat.id)}
                      className="text-left flex-1 min-w-0 group cursor-pointer"
                    >
                      <span className="text-sm font-bold text-[#1F2937] group-hover:text-[#F8457C] transition-colors block truncate">
                        {cat.name}
                      </span>
                      <span className="text-xs text-[#6B7280] tabular-nums">
                        {count === 1 ? '1 receita' : `${count} receitas`}
                      </span>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {!isDeleting ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(cat.id);
                              setEditName(cat.name);
                              setConfirmDeleteId(null);
                            }}
                            className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#FCE7EF] text-xs font-bold text-[#1F2937] hover:border-[#F8457C] hover:text-[#F8457C] flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                            <span>Editar</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(cat.id)}
                            className="min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-bold text-[#6B7280] hover:bg-rose-50 hover:text-rose-600 flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Excluir</span>
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteCategory(cat.id);
                              setConfirmDeleteId(null);
                            }}
                            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer"
                          >
                            Confirmar
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#F3F4F6] text-[#1F2937] text-xs font-bold cursor-pointer"
                          >
                            Cancelar
                          </button>
                        </>
                      )}
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

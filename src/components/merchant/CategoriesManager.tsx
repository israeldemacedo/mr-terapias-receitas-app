import React, { useState } from 'react';
import {
  Plus,
  Trash2,
  Edit,
  X,
  Layers,
  Sparkles,
  Flame,
  Wind,
  Leaf,
  Gift,
  Check,
  Save,
} from 'lucide-react';
import { Category, Store } from '../../types';
import { EasyStoreDatabase } from '../../services/storage';

interface CategoriesManagerProps {
  store: Store;
}

export const CategoriesManager: React.FC<CategoriesManagerProps> = ({ store }) => {
  const [categories, setCategories] = useState<Category[]>(() =>
    EasyStoreDatabase.getCategories(store.id)
  );
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [iconName, setIconName] = useState('Sparkles');

  const [feedback, setFeedback] = useState<string | null>(null);
  const [catToDelete, setCatToDelete] = useState<Category | null>(null);

  const reload = () => {
    setCategories(EasyStoreDatabase.getCategories(store.id));
  };

  const handleOpenCreate = () => {
    setEditingCategory(null);
    setName('');
    setDescription('');
    setIconName('Sparkles');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (cat: Category) => {
    setEditingCategory(cat);
    setName(cat.name);
    setDescription(cat.description || '');
    setIconName(cat.iconName || 'Sparkles');
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const slug = name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]/g, '-')
      .replace(/-+/g, '-');

    if (editingCategory) {
      EasyStoreDatabase.updateCategory(editingCategory.id, {
        name: name.trim(),
        slug,
        description: description.trim(),
        iconName,
      });
      setFeedback('Categoria atualizada com sucesso!');
    } else {
      EasyStoreDatabase.createCategory({
        storeId: store.id,
        name: name.trim(),
        slug,
        description: description.trim(),
        iconName,
        orderIndex: categories.length,
        isActive: true,
      });
      setFeedback('Categoria criada com sucesso!');
    }

    setIsModalOpen(false);
    reload();
    setTimeout(() => setFeedback(null), 3000);
  };

  const handleConfirmDelete = () => {
    if (!catToDelete) return;
    EasyStoreDatabase.deleteCategory(catToDelete.id);
    setCatToDelete(null);
    reload();
    setFeedback('Categoria excluída com sucesso.');
    setTimeout(() => setFeedback(null), 3000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-[#1F2937]">Categorias de Produtos</h2>
          <p className="text-xs text-[#6B7280]">
            Organize seu catálogo por categorias para facilitar a navegação.
          </p>
        </div>

        <button
          onClick={handleOpenCreate}
          className="px-4 py-2.5 bg-[#F8457C] hover:bg-[#e0346a] text-white font-bold rounded-xl shadow-md transition-all flex items-center gap-2 text-xs self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Nova Categoria</span>
        </button>
      </div>

      {feedback && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold rounded-xl flex items-center gap-2 animate-in fade-in duration-150">
          <Check className="w-4 h-4 text-emerald-600" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Empty State Banner (Requirement #2: 'Nenhuma categoria cadastrada.') */}
      {categories.length === 0 ? (
        <div className="p-10 bg-white rounded-3xl border border-[#FCE7EF] text-center space-y-4 shadow-xs">
          <div className="w-16 h-16 rounded-3xl bg-[#FFF5F8] text-[#F8457C] border border-[#FCE7EF] flex items-center justify-center mx-auto shadow-inner">
            <Layers className="w-8 h-8" />
          </div>
          <div className="max-w-md mx-auto space-y-1">
            <h3 className="font-extrabold text-base text-[#1F2937]">
              Nenhuma categoria cadastrada.
            </h3>
            <p className="text-xs text-[#6B7280]">
              Cadastre suas categorias para organizar os produtos da loja.
            </p>
          </div>
          <div className="pt-2">
            <button
              onClick={handleOpenCreate}
              className="px-6 py-3 bg-[#F8457C] hover:bg-[#e0346a] text-white font-bold rounded-xl shadow-md text-xs inline-flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>Nova Categoria</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="p-5 bg-white rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between gap-3 hover:border-[#FCE7EF] transition-all"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#FFF5F8] text-[#F8457C] flex items-center justify-center shrink-0">
                  {cat.iconName === 'Flame' && <Flame className="w-5 h-5" />}
                  {cat.iconName === 'Wind' && <Wind className="w-5 h-5" />}
                  {cat.iconName === 'Leaf' && <Leaf className="w-5 h-5" />}
                  {cat.iconName === 'Gift' && <Gift className="w-5 h-5" />}
                  {cat.iconName !== 'Flame' &&
                    cat.iconName !== 'Wind' &&
                    cat.iconName !== 'Leaf' &&
                    cat.iconName !== 'Gift' && <Sparkles className="w-5 h-5" />}
                </div>
                <div>
                  <h4 className="font-bold text-sm text-slate-900">{cat.name}</h4>
                  <span className="text-[11px] text-slate-400 block line-clamp-1">
                    {cat.description || 'Categoria da loja'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => handleOpenEdit(cat)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-[#F8457C] hover:bg-[#FFF5F8]"
                  title="Editar Categoria"
                >
                  <Edit className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setCatToDelete(cat)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50"
                  title="Excluir Categoria"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {catToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full space-y-4 border border-slate-200 shadow-2xl text-center">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-base text-slate-900">Excluir Categoria?</h4>
              <p className="text-xs text-slate-500 mt-1">
                Deseja excluir a categoria "<strong>{catToDelete.name}</strong>"? A exclusão é permanente.
              </p>
            </div>
            <div className="flex gap-2 justify-center pt-2">
              <button
                onClick={() => setCatToDelete(null)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                Cancelar
              </button>
              <button
                onClick={handleConfirmDelete}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-md"
              >
                Confirmar Exclusão
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Category Create/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
            <div className="px-6 py-4 bg-[#FFF5F8] border-b border-[#FCE7EF] flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-sm">
                {editingCategory ? 'Editar Categoria' : 'Nova Categoria'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:bg-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nome da Categoria *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nome da categoria"
                  className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Descrição Breve</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Descrição opcional"
                  className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Ícone Ilustrativo</label>
                <select
                  value={iconName}
                  onChange={(e) => setIconName(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                >
                  <option value="Sparkles">✨ Brilho / Destaque</option>
                  <option value="Leaf">🌿 Ervas & Bem-Estar</option>
                  <option value="Wind">💨 Aromas & Essências</option>
                  <option value="Flame">🔥 Velas & Calor</option>
                  <option value="Gift">🎁 Presentes & Especiais</option>
                </select>
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#F8457C] hover:bg-[#e0346a] text-white font-bold text-xs rounded-xl shadow-md flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Salvar Alterações</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

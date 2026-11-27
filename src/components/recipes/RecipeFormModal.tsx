import React, { useState } from 'react';
import { Plus, Trash2, X, Check } from 'lucide-react';
import { Recipe, RecipeCategory, RecipeIngredient } from '../../types/recipe';

interface RecipeFormModalProps {
  initialRecipe?: Recipe | null;
  categories: RecipeCategory[];
  onSave: (data: Omit<Recipe, 'id' | 'createdAt' | 'updatedAt'>) => void;
  onClose: () => void;
}

function createEmptyIngredient(): RecipeIngredient {
  return {
    id: `ing_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    name: '',
    quantity: '',
    unit: '',
  };
}

export const RecipeFormModal: React.FC<RecipeFormModalProps> = ({
  initialRecipe,
  categories,
  onSave,
  onClose,
}) => {
  const [name, setName] = useState(initialRecipe?.name || '');
  const [categoryId, setCategoryId] = useState(initialRecipe?.categoryId || '');
  const [ingredients, setIngredients] = useState<RecipeIngredient[]>(
    initialRecipe?.ingredients && initialRecipe.ingredients.length > 0
      ? initialRecipe.ingredients.map((i) => ({ ...i }))
      : [createEmptyIngredient()]
  );
  const [yieldAmount, setYieldAmount] = useState(initialRecipe?.yieldAmount || '');
  const [yieldUnit, setYieldUnit] = useState(initialRecipe?.yieldUnit || '');
  const [instructions, setInstructions] = useState(initialRecipe?.instructions || '');
  const [notes, setNotes] = useState(initialRecipe?.notes || '');
  const [error, setError] = useState<string | null>(null);

  const handleAddIngredient = () => {
    setIngredients((prev) => [...prev, createEmptyIngredient()]);
  };

  const handleRemoveIngredient = (id: string) => {
    setIngredients((prev) => prev.filter((item) => item.id !== id));
  };

  const handleIngredientChange = (
    id: string,
    field: 'name' | 'quantity' | 'unit',
    value: string
  ) => {
    setIngredients((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Informe o nome da receita.');
      return;
    }

    const validIngredients = ingredients
      .map((item) => ({
        ...item,
        name: item.name.trim(),
        quantity: item.quantity.trim(),
        unit: item.unit.trim(),
      }))
      .filter((item) => item.name !== '' || item.quantity !== '' || item.unit !== '');

    const hasIncompleteIngredient = validIngredients.some((item) => !item.name);
    if (hasIncompleteIngredient) {
      setError('Preencha o nome de todos os ingredientes adicionados ou remova os campos vazios.');
      return;
    }

    onSave({
      name: name.trim(),
      categoryId,
      ingredients: validIngredients,
      yieldAmount: yieldAmount.trim(),
      yieldUnit: yieldUnit.trim(),
      instructions: instructions.trim(),
      notes: notes.trim(),
      isFavorite: initialRecipe?.isFavorite ?? false,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full sm:max-w-2xl bg-white rounded-t-3xl sm:rounded-3xl border border-[#FCE7EF] shadow-xl flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#FCE7EF] flex items-center justify-between shrink-0">
          <h2 className="text-lg font-extrabold text-[#1F2937]">
            {initialRecipe ? 'Editar receita' : 'Nova receita'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar formulário"
            className="min-w-[44px] min-h-[44px] rounded-xl text-[#6B7280] hover:bg-[#FFF5F8] hover:text-[#F8457C] flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-5">
          {error && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
              {error}
            </div>
          )}

          {/* Nome & Categoria */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#1F2937] mb-1.5">
                Nome da receita *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Digite o nome da receita"
                className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[#FFF5F8]/50 border border-[#FCE7EF] rounded-2xl focus:bg-white focus:border-[#F8457C] focus:outline-none transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1F2937] mb-1.5">
                Categoria
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[#FFF5F8]/50 border border-[#FCE7EF] rounded-2xl focus:bg-white focus:border-[#F8457C] focus:outline-none transition-colors"
              >
                <option value="">Sem categoria</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Rendimento */}
          <div>
            <label className="block text-xs font-bold text-[#1F2937] mb-1.5">
              Rendimento
            </label>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                inputMode="decimal"
                value={yieldAmount}
                onChange={(e) => setYieldAmount(e.target.value)}
                placeholder="Quantidade"
                className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[#FFF5F8]/50 border border-[#FCE7EF] rounded-2xl focus:bg-white focus:border-[#F8457C] focus:outline-none transition-colors tabular-nums"
              />
              <input
                type="text"
                value={yieldUnit}
                onChange={(e) => setYieldUnit(e.target.value)}
                placeholder="Unidade de rendimento"
                list="mr-yield-units"
                className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[#FFF5F8]/50 border border-[#FCE7EF] rounded-2xl focus:bg-white focus:border-[#F8457C] focus:outline-none transition-colors"
              />
              <datalist id="mr-yield-units">
                <option value="unidades" />
                <option value="porções" />
                <option value="ml" />
                <option value="L" />
                <option value="g" />
                <option value="kg" />
                <option value="frascos" />
              </datalist>
            </div>
          </div>

          {/* Ingredientes */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-[#1F2937]">
                Ingredientes
              </label>
              <button
                type="button"
                onClick={handleAddIngredient}
                className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#FFF5F8] hover:bg-[#FCE7EF] border border-[#FCE7EF] text-[#F8457C] text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>Adicionar ingrediente</span>
              </button>
            </div>

            {ingredients.length === 0 ? (
              <div className="p-4 rounded-2xl border border-dashed border-[#FCE7EF] text-center text-xs text-[#6B7280]">
                Nenhum ingrediente adicionado. Toque em "Adicionar ingrediente" para incluir.
              </div>
            ) : (
              <div className="space-y-2">
                {ingredients.map((ing) => (
                  <div
                    key={ing.id}
                    className="grid grid-cols-12 gap-2 items-center"
                  >
                    <input
                      type="text"
                      value={ing.name}
                      onChange={(e) =>
                        handleIngredientChange(ing.id, 'name', e.target.value)
                      }
                      placeholder="Ingrediente"
                      className="col-span-12 sm:col-span-5 min-h-[44px] px-3 py-2 text-sm bg-[#FFF5F8]/50 border border-[#FCE7EF] rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none transition-colors"
                    />
                    <input
                      type="text"
                      inputMode="decimal"
                      value={ing.quantity}
                      onChange={(e) =>
                        handleIngredientChange(ing.id, 'quantity', e.target.value)
                      }
                      placeholder="Quantidade"
                      className="col-span-5 sm:col-span-3 min-h-[44px] px-3 py-2 text-sm bg-[#FFF5F8]/50 border border-[#FCE7EF] rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none transition-colors tabular-nums"
                    />
                    <input
                      type="text"
                      value={ing.unit}
                      onChange={(e) =>
                        handleIngredientChange(ing.id, 'unit', e.target.value)
                      }
                      placeholder="Unidade"
                      list="mr-ingredient-units"
                      className="col-span-5 sm:col-span-3 min-h-[44px] px-3 py-2 text-sm bg-[#FFF5F8]/50 border border-[#FCE7EF] rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none transition-colors"
                    />
                    <div className="col-span-2 sm:col-span-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleRemoveIngredient(ing.id)}
                        aria-label="Remover ingrediente"
                        className="min-w-[44px] min-h-[44px] rounded-xl text-[#6B7280] hover:bg-rose-50 hover:text-rose-600 flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
                <datalist id="mr-ingredient-units">
                  <option value="g" />
                  <option value="kg" />
                  <option value="ml" />
                  <option value="L" />
                  <option value="gota(s)" />
                  <option value="colher(es) de sopa" />
                  <option value="colher(es) de chá" />
                  <option value="xícara(s)" />
                  <option value="unidade(s)" />
                  <option value="%" />
                </datalist>
              </div>
            )}
          </div>

          {/* Modo de fazer */}
          <div>
            <label className="block text-xs font-bold text-[#1F2937] mb-1.5">
              Modo de fazer
            </label>
            <textarea
              rows={5}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Descreva o preparo passo a passo"
              className="w-full px-3.5 py-3 text-sm bg-[#FFF5F8]/50 border border-[#FCE7EF] rounded-2xl focus:bg-white focus:border-[#F8457C] focus:outline-none transition-colors leading-relaxed"
            />
          </div>

          {/* Observações */}
          <div>
            <label className="block text-xs font-bold text-[#1F2937] mb-1.5">
              Observações
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Anotações adicionais"
              className="w-full px-3.5 py-3 text-sm bg-[#FFF5F8]/50 border border-[#FCE7EF] rounded-2xl focus:bg-white focus:border-[#F8457C] focus:outline-none transition-colors leading-relaxed"
            />
          </div>

          {/* Actions */}
          <div className="pt-2 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 border-t border-[#FCE7EF]">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-5 py-2.5 rounded-2xl bg-[#F3F4F6] hover:bg-slate-200 text-[#1F2937] font-bold text-sm transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-6 py-2.5 rounded-2xl bg-[#F8457C] hover:bg-[#e0346a] text-white font-bold text-sm shadow-sm shadow-[#F8457C]/20 flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Check className="w-4 h-4 shrink-0" />
              <span>{initialRecipe ? 'Salvar alterações' : 'Salvar receita'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

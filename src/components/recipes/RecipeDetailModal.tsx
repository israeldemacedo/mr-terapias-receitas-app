import React, { useMemo, useState } from 'react';
import {
  Heart,
  Edit2,
  Copy,
  Trash2,
  Share2,
  FileDown,
  X,
  RotateCcw,
  Calculator,
  Check,
} from 'lucide-react';
import { Recipe } from '../../types/recipe';
import { formatScaledQuantity, parsePortugueseNumber } from '../../services/recipeStorage';
import { exportRecipeToPdf } from '../../services/recipePdf';

interface RecipeDetailModalProps {
  recipe: Recipe;
  categoryName?: string;
  onClose: () => void;
  onToggleFavorite: (id: string) => void;
  onEdit: (recipe: Recipe) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
}

export const RecipeDetailModal: React.FC<RecipeDetailModalProps> = ({
  recipe,
  categoryName,
  onClose,
  onToggleFavorite,
  onEdit,
  onDuplicate,
  onDelete,
}) => {
  const originalYieldNum = useMemo(
    () => parsePortugueseNumber(recipe.yieldAmount),
    [recipe.yieldAmount]
  );

  const [desiredYieldInput, setDesiredYieldInput] = useState<string>(
    recipe.yieldAmount || ''
  );
  const [manualMultiplier, setManualMultiplier] = useState<number>(1);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const scaleRatio = useMemo(() => {
    if (originalYieldNum && originalYieldNum > 0) {
      const targetNum = parsePortugueseNumber(desiredYieldInput);
      if (targetNum !== null && targetNum > 0) {
        return targetNum / originalYieldNum;
      }
      return 1;
    }
    return manualMultiplier > 0 ? manualMultiplier : 1;
  }, [originalYieldNum, desiredYieldInput, manualMultiplier]);

  const isScaled = Math.abs(scaleRatio - 1) > 0.001;

  const displayYieldText = useMemo(() => {
    if (originalYieldNum && originalYieldNum > 0) {
      const targetNum = parsePortugueseNumber(desiredYieldInput);
      const shownNum =
        targetNum !== null && targetNum > 0
          ? formatScaledQuantity(desiredYieldInput, 1)
          : recipe.yieldAmount;
      return [shownNum, recipe.yieldUnit].filter(Boolean).join(' ');
    }
    const base = [recipe.yieldAmount, recipe.yieldUnit].filter(Boolean).join(' ');
    if (!base) return isScaled ? `Proporção ${scaleRatio.toString().replace('.', ',')}×` : '';
    return isScaled ? `${base} (${scaleRatio.toString().replace('.', ',')}×)` : base;
  }, [originalYieldNum, desiredYieldInput, recipe.yieldAmount, recipe.yieldUnit, isScaled, scaleRatio]);

  const handleResetScale = () => {
    setDesiredYieldInput(recipe.yieldAmount || '');
    setManualMultiplier(1);
  };

  const applyQuickFactor = (factor: number) => {
    if (originalYieldNum && originalYieldNum > 0) {
      const next = Math.round(originalYieldNum * factor * 100) / 100;
      setDesiredYieldInput(next.toString().replace('.', ','));
    } else {
      setManualMultiplier(factor);
    }
  };

  const showToast = (msg: string) => {
    setFeedbackMsg(msg);
    setTimeout(() => setFeedbackMsg(null), 2800);
  };

  const handleShare = async () => {
    const lines: string[] = [`${recipe.name} — MR Terapias`];
    if (categoryName) lines.push(`Categoria: ${categoryName}`);
    if (displayYieldText) lines.push(`Rendimento: ${displayYieldText}`);
    lines.push('');

    if (recipe.ingredients.length > 0) {
      lines.push('Ingredientes:');
      for (const ing of recipe.ingredients) {
        const qty = formatScaledQuantity(ing.quantity, scaleRatio);
        const qtyPart = [qty, ing.unit].filter(Boolean).join(' ');
        lines.push(qtyPart ? `- ${qtyPart} de ${ing.name}` : `- ${ing.name}`);
      }
      lines.push('');
    }

    if (recipe.instructions.trim()) {
      lines.push('Modo de fazer:');
      lines.push(recipe.instructions.trim());
      lines.push('');
    }

    if (recipe.notes.trim()) {
      lines.push('Observações:');
      lines.push(recipe.notes.trim());
    }

    const shareText = lines.join('\n');

    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({
          title: `${recipe.name} — MR Terapias`,
          text: shareText,
        });
        return;
      }
    } catch {
      // Fallback to clipboard if share dismissed or unsupported
    }

    try {
      await navigator.clipboard.writeText(shareText);
      showToast('Receita copiada para compartilhar.');
    } catch {
      showToast('Não foi possível copiar automaticamente.');
    }
  };

  const handleExportPdf = () => {
    exportRecipeToPdf({
      recipe,
      categoryName,
      scaleRatio,
      displayYieldText,
    });
    showToast('PDF da receita gerado.');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full sm:max-w-2xl bg-white rounded-t-3xl sm:rounded-3xl border border-[#FCE7EF] shadow-xl flex flex-col max-h-[92vh]">
        {/* Top Header */}
        <div className="px-5 py-4 border-b border-[#FCE7EF] flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0 space-y-1">
            <h2 className="text-xl font-extrabold text-[#1F2937] leading-snug text-balance">
              {recipe.name}
            </h2>
            {(categoryName || displayYieldText) && (
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B7280]">
                {categoryName && <span>{categoryName}</span>}
                {categoryName && displayYieldText && <span aria-hidden="true">·</span>}
                {displayYieldText && <span>Rendimento: {displayYieldText}</span>}
              </div>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onToggleFavorite(recipe.id)}
              aria-label={recipe.isFavorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
              className={`min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                recipe.isFavorite
                  ? 'text-[#F8457C] bg-[#FFF5F8]'
                  : 'text-[#6B7280] hover:bg-[#FFF5F8] hover:text-[#F8457C]'
              }`}
            >
              <Heart className={`w-5 h-5 ${recipe.isFavorite ? 'fill-current' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar receita"
              className="min-w-[44px] min-h-[44px] rounded-xl text-[#6B7280] hover:bg-[#FFF5F8] hover:text-[#F8457C] flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Action Toolbar */}
        <div className="px-5 py-3 border-b border-[#FCE7EF] bg-[#FFF5F8]/50 flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onEdit(recipe)}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white border border-[#FCE7EF] hover:border-[#F8457C] text-[#1F2937] text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Edit2 className="w-3.5 h-3.5 text-[#F8457C]" />
            <span>Editar</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onDuplicate(recipe.id);
              showToast('Receita duplicada.');
            }}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white border border-[#FCE7EF] hover:border-[#F8457C] text-[#1F2937] text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5 text-[#F8457C]" />
            <span>Duplicar</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white border border-[#FCE7EF] hover:border-[#F8457C] text-[#1F2937] text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5 text-[#F8457C]" />
            <span>Compartilhar</span>
          </button>

          <button
            type="button"
            onClick={handleExportPdf}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#F8457C] hover:bg-[#e0346a] text-white text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span>Exportar PDF</span>
          </button>

          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="min-h-[40px] px-3 py-2 rounded-xl text-[#6B7280] hover:bg-rose-50 hover:text-rose-600 text-xs font-bold flex items-center gap-1.5 transition-colors ml-auto whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Excluir</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5 ml-auto">
              <button
                type="button"
                onClick={() => onDelete(recipe.id)}
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Confirmar exclusão
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-[#1F2937] text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          )}
        </div>

        {feedbackMsg && (
          <div className="mx-5 mt-4 p-2.5 rounded-xl bg-[#FFF5F8] border border-[#FCE7EF] text-[#F8457C] text-xs font-bold flex items-center gap-2 shrink-0">
            <Check className="w-4 h-4 shrink-0" />
            <span>{feedbackMsg}</span>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Proportional Yield Calculator */}
          <div className="p-4 rounded-2xl bg-[#FFF5F8] border border-[#FCE7EF] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#1F2937]">
                <Calculator className="w-4 h-4 text-[#F8457C]" />
                <span>Calcular rendimento proporcional</span>
              </div>
              {isScaled && (
                <button
                  type="button"
                  onClick={handleResetScale}
                  className="text-xs font-bold text-[#F8457C] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restaurar original</span>
                </button>
              )}
            </div>

            {originalYieldNum && originalYieldNum > 0 ? (
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="flex-1 flex items-center gap-2">
                  <label className="text-xs text-[#6B7280] whitespace-nowrap">
                    Rendimento desejado:
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={desiredYieldInput}
                    onChange={(e) => setDesiredYieldInput(e.target.value)}
                    className="w-24 min-h-[40px] px-3 py-1.5 text-sm font-bold bg-white border border-[#FCE7EF] rounded-xl focus:border-[#F8457C] focus:outline-none tabular-nums text-[#1F2937]"
                  />
                  {recipe.yieldUnit && (
                    <span className="text-xs font-semibold text-[#6B7280] truncate">
                      {recipe.yieldUnit}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  {[0.5, 1, 2, 3].map((factor) => (
                    <button
                      key={factor}
                      type="button"
                      onClick={() => applyQuickFactor(factor)}
                      className={`min-h-[36px] px-2.5 py-1 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                        Math.abs(scaleRatio - factor) < 0.01
                          ? 'bg-[#F8457C] border-[#F8457C] text-white'
                          : 'bg-white border-[#FCE7EF] text-[#1F2937] hover:border-[#F8457C]'
                      }`}
                    >
                      {factor.toString().replace('.', ',')}×
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-[#6B7280]">
                  Multiplicador dos ingredientes:
                </span>
                <div className="flex items-center gap-1.5">
                  {[0.5, 1, 2, 3, 4].map((factor) => (
                    <button
                      key={factor}
                      type="button"
                      onClick={() => applyQuickFactor(factor)}
                      className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                        Math.abs(scaleRatio - factor) < 0.01
                          ? 'bg-[#F8457C] border-[#F8457C] text-white'
                          : 'bg-white border-[#FCE7EF] text-[#1F2937] hover:border-[#F8457C]'
                      }`}
                    >
                      {factor.toString().replace('.', ',')}×
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Ingredients */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[#F8457C]">
                Ingredientes
              </h3>
              {isScaled && (
                <span className="text-xs font-bold text-[#6B7280] tabular-nums">
                  Proporção {(Math.round(scaleRatio * 100) / 100).toString().replace('.', ',')}×
                </span>
              )}
            </div>

            {recipe.ingredients.length === 0 ? (
              <p className="text-sm text-[#6B7280]">Nenhum ingrediente cadastrado.</p>
            ) : (
              <ul className="divide-y divide-[#FCE7EF] border border-[#FCE7EF] rounded-2xl bg-white">
                {recipe.ingredients.map((ing) => {
                  const scaledQty = formatScaledQuantity(ing.quantity, scaleRatio);
                  const qtyText = [scaledQty, ing.unit].filter(Boolean).join(' ');
                  return (
                    <li
                      key={ing.id}
                      className="px-4 py-3 flex items-center justify-between gap-4 text-sm"
                    >
                      <span className="font-semibold text-[#1F2937]">{ing.name}</span>
                      {qtyText && (
                        <span className="font-bold text-[#F8457C] tabular-nums whitespace-nowrap shrink-0">
                          {qtyText}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Instructions */}
          {recipe.instructions.trim() && (
            <div className="space-y-2">
              <h3 className="text-sm font-extrabold text-[#F8457C]">
                Modo de fazer
              </h3>
              <div className="text-sm text-[#1F2937] leading-relaxed whitespace-pre-line">
                {recipe.instructions}
              </div>
            </div>
          )}

          {/* Notes */}
          {recipe.notes.trim() && (
            <div className="space-y-2 pt-4 border-t border-[#FCE7EF]">
              <h3 className="text-sm font-extrabold text-[#F8457C]">
                Observações
              </h3>
              <div className="text-sm text-[#4B5563] leading-relaxed whitespace-pre-line">
                {recipe.notes}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

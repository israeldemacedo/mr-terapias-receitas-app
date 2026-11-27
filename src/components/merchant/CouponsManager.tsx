import React, { useState } from 'react';
import { Tag, Plus, Trash2, CheckCircle2, XCircle, X } from 'lucide-react';
import { Coupon, Store } from '../../types';
import { EasyStoreDatabase } from '../../services/storage';

interface CouponsManagerProps {
  store: Store;
}

export const CouponsManager: React.FC<CouponsManagerProps> = ({ store }) => {
  const [coupons, setCoupons] = useState<Coupon[]>(() => EasyStoreDatabase.getCoupons(store.id));
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form Fields
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed'>('percentage');
  const [discountValue, setDiscountValue] = useState('10');
  const [minOrderValue, setMinOrderValue] = useState('50');
  const [maxUses, setMaxUses] = useState('100');
  const [validUntil, setValidUntil] = useState('2026-12-31');

  const reload = () => {
    setCoupons(EasyStoreDatabase.getCoupons(store.id));
  };

  const handleCreateCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;

    EasyStoreDatabase.createCoupon({
      storeId: store.id,
      code: code.trim().toUpperCase(),
      discountType,
      discountValue: parseFloat(discountValue) || 10,
      minOrderValue: parseFloat(minOrderValue) || 0,
      maxUses: parseInt(maxUses, 10) || 50,
      validFrom: new Date().toISOString(),
      validUntil,
      isActive: true,
    });

    setIsModalOpen(false);
    setCode('');
    reload();
  };

  const handleDelete = (id: string) => {
    if (confirm('Deseja excluir este cupom de desconto?')) {
      EasyStoreDatabase.deleteCoupon(id);
      reload();
    }
  };

  const handleToggleActive = (coupon: Coupon) => {
    EasyStoreDatabase.updateCoupon(coupon.id, { isActive: !coupon.isActive });
    reload();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-[#1F2937]">Cupons & Promoções</h2>
          <p className="text-xs text-[#6B7280]">
            Crie códigos promocionais em porcentagem ou valor fixo para estimular novas compras.
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="px-4 py-2.5 bg-[#F8457C] hover:bg-[#e0346a] text-white font-bold rounded-xl shadow-md transition-all flex items-center gap-2 text-xs self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Criar Cupom</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {coupons.map((c) => (
          <div
            key={c.id}
            className={`p-5 rounded-2xl border transition-all space-y-3 ${
              c.isActive ? 'bg-white border-slate-200 shadow-xs' : 'bg-slate-50 border-slate-200 opacity-60'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-mono font-black text-sm text-[#F8457C] bg-[#FFF5F8] border border-[#FCE7EF] px-3 py-1 rounded-xl">
                {c.code}
              </span>
              <button
                onClick={() => handleToggleActive(c)}
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  c.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-200 text-slate-600'
                }`}
              >
                {c.isActive ? 'Ativo' : 'Pausado'}
              </button>
            </div>

            <div>
              <span className="text-xl font-black text-slate-900 tabular-nums block">
                {c.discountType === 'percentage' ? `${c.discountValue}% OFF` : `R$ ${c.discountValue.toFixed(2)} OFF`}
              </span>
              <span className="text-[11px] text-slate-500 block">
                {c.minOrderValue > 0
                  ? `Válido em compras acima de R$ ${c.minOrderValue.toFixed(2)}`
                  : 'Sem valor mínimo de compra'}
              </span>
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span className="tabular-nums">
                Usado <strong>{c.usedCount}</strong> de {c.maxUses} vezes
              </span>
              <button
                onClick={() => handleDelete(c.id)}
                className="text-slate-400 hover:text-rose-500 transition-colors p-1"
                title="Excluir cupom"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
            <div className="px-6 py-4 bg-[#FFF5F8] border-b border-[#FCE7EF] flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-sm">Criar Novo Cupom</h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:bg-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateCoupon} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Código do Cupom *</label>
                <input
                  type="text"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="Ex: PROMO15"
                  className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none uppercase font-mono font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Tipo de Desconto</label>
                  <select
                    value={discountType}
                    onChange={(e) => setDiscountType(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                  >
                    <option value="percentage">Porcentagem (%)</option>
                    <option value="fixed">Valor Fixo (R$)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Valor do Desconto *</label>
                  <input
                    type="number"
                    required
                    value={discountValue}
                    onChange={(e) => setDiscountValue(e.target.value)}
                    placeholder="10"
                    className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Pedido Mínimo (R$)</label>
                  <input
                    type="number"
                    value={minOrderValue}
                    onChange={(e) => setMinOrderValue(e.target.value)}
                    placeholder="0"
                    className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Limite de Usos</label>
                  <input
                    type="number"
                    value={maxUses}
                    onChange={(e) => setMaxUses(e.target.value)}
                    placeholder="100"
                    className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Válido Até</label>
                <input
                  type="date"
                  value={validUntil}
                  onChange={(e) => setValidUntil(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                />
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
                  className="px-5 py-2 bg-[#F8457C] hover:bg-[#e0346a] text-white font-bold text-xs rounded-xl shadow-md"
                >
                  Salvar Cupom
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

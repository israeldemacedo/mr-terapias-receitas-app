import React, { useState } from 'react';
import {
  Package,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  Plus,
  Minus,
  Check,
  RefreshCw,
} from 'lucide-react';
import { Store, Product, StockMovement } from '../../types';
import { EasyStoreDatabase } from '../../services/storage';

interface StockManagerProps {
  store: Store;
}

export const StockManager: React.FC<StockManagerProps> = ({ store }) => {
  const [products, setProducts] = useState<Product[]>(() =>
    EasyStoreDatabase.getProducts(store.id)
  );
  const [movements, setMovements] = useState<StockMovement[]>(() =>
    EasyStoreDatabase.getStockMovements(store.id)
  );
  const [activeTab, setActiveTab] = useState<'inventory' | 'history'>('inventory');
  const [editingStockId, setEditingStockId] = useState<string | null>(null);
  const [newStockVal, setNewStockVal] = useState<string>('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const reload = () => {
    setProducts(EasyStoreDatabase.getProducts(store.id));
    setMovements(EasyStoreDatabase.getStockMovements(store.id));
  };

  const handleAdjustStock = (prod: Product, delta: number) => {
    const newStock = Math.max(0, prod.stock + delta);
    EasyStoreDatabase.updateProduct(prod.id, { stock: newStock });
    reload();
    setFeedback(`Estoque de "${prod.name}" ajustado para ${newStock} un.`);
    setTimeout(() => setFeedback(null), 2500);
  };

  const handleZeroStock = (prod: Product) => {
    EasyStoreDatabase.updateProduct(prod.id, { stock: 0 });
    reload();
    setFeedback(`Estoque de "${prod.name}" zerado.`);
    setTimeout(() => setFeedback(null), 2500);
  };

  const handleSaveDirectStock = (prod: Product) => {
    const parsed = parseInt(newStockVal, 10);
    if (!isNaN(parsed) && parsed >= 0) {
      EasyStoreDatabase.updateProduct(prod.id, { stock: parsed });
      reload();
      setFeedback(`Estoque atualizado para ${parsed} un.`);
      setTimeout(() => setFeedback(null), 2500);
    }
    setEditingStockId(null);
  };

  const lowStockCount = products.filter(
    (p) => p.stock <= p.minStockAlert && p.stock > 0
  ).length;
  const outOfStockCount = products.filter((p) => p.stock <= 0).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-[#1F2937]">Controle de Estoque</h2>
          <p className="text-xs text-[#6B7280]">
            Controle de inventário, alertas de reposição e movimentações de vendas.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {(lowStockCount > 0 || outOfStockCount > 0) && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl text-xs font-bold">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span>
                {outOfStockCount > 0 && `${outOfStockCount} esgotado(s)`}
                {outOfStockCount > 0 && lowStockCount > 0 && ' · '}
                {lowStockCount > 0 && `${lowStockCount} baixo(s)`}
              </span>
            </div>
          )}

          <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-bold">
            <button
              onClick={() => setActiveTab('inventory')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                activeTab === 'inventory'
                  ? 'bg-white text-[#F8457C] shadow-xs'
                  : 'text-slate-600'
              }`}
            >
              Inventário ({products.length})
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                activeTab === 'history'
                  ? 'bg-white text-[#F8457C] shadow-xs'
                  : 'text-slate-600'
              }`}
            >
              Histórico ({movements.length})
            </button>
          </div>
        </div>
      </div>

      {feedback && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold rounded-xl flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-600" />
          <span>{feedback}</span>
        </div>
      )}

      {/* TAB 1: INVENTORY */}
      {activeTab === 'inventory' && (
        <>
          {/* Requirement #4: If 0 products, show 'Nenhum produto cadastrado no estoque.' */}
          {products.length === 0 ? (
            <div className="p-10 bg-white rounded-3xl border border-[#FCE7EF] text-center space-y-3 shadow-xs">
              <div className="w-16 h-16 rounded-3xl bg-[#FFF5F8] text-[#F8457C] border border-[#FCE7EF] flex items-center justify-center mx-auto shadow-inner">
                <Package className="w-8 h-8" />
              </div>
              <h3 className="font-extrabold text-base text-[#1F2937]">
                Nenhum produto cadastrado no estoque.
              </h3>
              <p className="text-xs text-[#6B7280] max-w-sm mx-auto">
                Assim que você cadastrar produtos no catálogo da MR Terapias, o controle de estoque aparecerá aqui automaticamente.
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
              <div className="overflow-x-auto min-w-full">
                <table className="w-full text-left text-xs whitespace-nowrap">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="py-3 px-4">Produto</th>
                      <th className="py-3 px-4">SKU</th>
                      <th className="py-3 px-4">Estoque Atual</th>
                      <th className="py-3 px-4">Alerta Mínimo</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Ajuste & Atualização</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {products.map((prod) => {
                      const isLow = prod.stock <= prod.minStockAlert && prod.stock > 0;
                      const isOut = prod.stock <= 0;

                      return (
                        <tr key={prod.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3 px-4 font-bold text-slate-900">{prod.name}</td>
                          <td className="py-3 px-4 font-mono text-slate-500">{prod.sku}</td>
                          <td className="py-3 px-4">
                            {editingStockId === prod.id ? (
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="number"
                                  min="0"
                                  value={newStockVal}
                                  onChange={(e) => setNewStockVal(e.target.value)}
                                  className="w-16 px-2 py-1 text-xs border border-[#F8457C] rounded-lg tabular-nums"
                                  autoFocus
                                />
                                <button
                                  onClick={() => handleSaveDirectStock(prod)}
                                  className="px-2 py-1 bg-[#F8457C] text-white text-[10px] font-bold rounded-md"
                                >
                                  Salvar
                                </button>
                                <button
                                  onClick={() => setEditingStockId(null)}
                                  className="text-[10px] text-slate-400 hover:text-slate-600"
                                >
                                  Cancelar
                                </button>
                              </div>
                            ) : (
                              <div
                                onClick={() => {
                                  setEditingStockId(prod.id);
                                  setNewStockVal(prod.stock.toString());
                                }}
                                className="cursor-pointer hover:underline flex items-center gap-1.5"
                                title="Clique para digitar a quantidade"
                              >
                                <span className="font-black text-sm tabular-nums text-slate-900">
                                  {prod.stock} un
                                </span>
                                <span className="text-[10px] text-slate-400">✏️</span>
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4 text-slate-500 tabular-nums">
                            {prod.minStockAlert} un
                          </td>
                          <td className="py-3 px-4">
                            {isOut ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800">
                                Esgotado
                              </span>
                            ) : isLow ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                                Estoque Baixo
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700">
                                Regular
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                onClick={() => handleAdjustStock(prod, -1)}
                                disabled={prod.stock <= 0}
                                className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 flex items-center justify-center font-bold disabled:opacity-30"
                                title="-1 unidade"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <button
                                onClick={() => handleAdjustStock(prod, 1)}
                                className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-emerald-50 text-slate-600 hover:text-emerald-600 flex items-center justify-center font-bold"
                                title="+1 unidade"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                              <button
                                onClick={() => handleAdjustStock(prod, 5)}
                                className="px-2 h-7 rounded-lg bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 font-bold text-[10px]"
                                title="+5 unidades"
                              >
                                +5
                              </button>
                              <button
                                onClick={() => handleZeroStock(prod)}
                                disabled={prod.stock === 0}
                                className="px-2 h-7 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold text-[10px] disabled:opacity-30 ml-1"
                                title="Zerar Estoque"
                              >
                                Zerar
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* TAB 2: HISTORY */}
      {activeTab === 'history' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto min-w-full">
            <table className="w-full text-left text-xs whitespace-nowrap">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Data e Hora</th>
                  <th className="py-3 px-4">Produto</th>
                  <th className="py-3 px-4">Tipo</th>
                  <th className="py-3 px-4">Quantidade</th>
                  <th className="py-3 px-4">Saldo Final</th>
                  <th className="py-3 px-4">Motivo / Origem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {movements.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-500">
                      Nenhuma movimentação de estoque registrada até o momento.
                    </td>
                  </tr>
                ) : (
                  movements.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 text-slate-500">
                        {new Date(m.createdAt).toLocaleString('pt-BR')}
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-900">{m.productName}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1 font-bold text-[10px] px-2 py-0.5 rounded-full ${
                            m.quantity > 0
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {m.quantity > 0 ? (
                            <ArrowUpRight className="w-3 h-3" />
                          ) : (
                            <ArrowDownRight className="w-3 h-3" />
                          )}
                          {m.type === 'order_deduction' && 'Venda Pedido'}
                          {m.type === 'order_cancellation' && 'Estorno Cancelamento'}
                          {m.type === 'entry' && 'Entrada'}
                          {m.type === 'exit' && 'Saída / Ajuste'}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-black tabular-nums">
                        {m.quantity > 0 ? `+${m.quantity}` : m.quantity}
                      </td>
                      <td className="py-3 px-4 tabular-nums text-slate-600">{m.newStock} un</td>
                      <td className="py-3 px-4 text-slate-500">{m.reason}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

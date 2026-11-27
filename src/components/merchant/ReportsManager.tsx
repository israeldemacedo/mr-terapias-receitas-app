import React from 'react';
import { Download, TrendingUp, DollarSign, ShoppingBag, Users, BarChart3, CheckCircle2 } from 'lucide-react';
import { Store, Order, Product } from '../../types';
import { EasyStoreDatabase } from '../../services/storage';

interface ReportsManagerProps {
  store: Store;
}

export const ReportsManager: React.FC<ReportsManagerProps> = ({ store }) => {
  const orders = EasyStoreDatabase.getOrders(store.id);
  const products = EasyStoreDatabase.getProducts(store.id);
  const customers = EasyStoreDatabase.getCustomers(store.id);

  const approvedOrders = orders.filter((o) => o.paymentStatus === 'approved');
  const totalRevenue = approvedOrders.reduce((sum, o) => sum + o.total, 0);
  const averageTicket = approvedOrders.length > 0 ? totalRevenue / approvedOrders.length : 0;
  const cancelledOrders = orders.filter((o) => o.orderStatus === 'cancelled');

  // Product sales aggregate
  const salesByProduct: Record<string, { name: string; qty: number; revenue: number }> = {};
  orders.forEach((o) => {
    if (o.orderStatus !== 'cancelled') {
      o.items.forEach((it) => {
        if (!salesByProduct[it.productId]) {
          salesByProduct[it.productId] = { name: it.productName, qty: 0, revenue: 0 };
        }
        salesByProduct[it.productId].qty += it.quantity;
        salesByProduct[it.productId].revenue += it.totalPrice;
      });
    }
  });

  const topProducts = Object.values(salesByProduct).sort((a, b) => b.revenue - a.revenue);

  const handleExportCSV = () => {
    const headers = ['Numero do Pedido', 'Data', 'Cliente', 'Email', 'Total (R$)', 'Status do Pedido', 'Status do Pagamento', 'Itens'];
    const rows = orders.map((o) => [
      `#${o.orderNumber}`,
      new Date(o.createdAt).toLocaleDateString('pt-BR'),
      `"${o.customerName}"`,
      o.customerEmail,
      o.total.toFixed(2),
      o.orderStatus,
      o.paymentStatus,
      `"${o.items.map((i) => `${i.quantity}x ${i.productName}`).join('; ')}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `relatorio_vendas_${store.slug}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-[#1F2937]">Relatórios & Desempenho</h2>
          <p className="text-xs text-[#6B7280]">
            Métricas financeiras consolidadas e exportação de dados em planilha CSV.
          </p>
        </div>

        <button
          onClick={handleExportCSV}
          className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-md transition-all flex items-center gap-2 text-xs self-start sm:self-auto"
        >
          <Download className="w-4 h-4" />
          <span>Exportar Relatório (CSV)</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-xs text-slate-500 font-semibold flex items-center gap-1.5">
            <DollarSign className="w-4 h-4 text-emerald-600" /> Faturamento Total
          </span>
          <span className="text-2xl font-black text-slate-900 tabular-nums block">
            R$ {totalRevenue.toFixed(2)}
          </span>
          <span className="text-[10px] text-emerald-600 font-bold block">
            {approvedOrders.length} pedidos faturados
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-xs text-slate-500 font-semibold flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-[#F8457C]" /> Ticket Médio
          </span>
          <span className="text-2xl font-black text-[#F8457C] tabular-nums block">
            R$ {averageTicket.toFixed(2)}
          </span>
          <span className="text-[10px] text-slate-400 block">por pedido pago</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-xs text-slate-500 font-semibold flex items-center gap-1.5">
            <ShoppingBag className="w-4 h-4 text-blue-600" /> Total de Pedidos
          </span>
          <span className="text-2xl font-black text-slate-900 tabular-nums block">
            {orders.length}
          </span>
          <span className="text-[10px] text-slate-400 block">
            {cancelledOrders.length} cancelados
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-xs text-slate-500 font-semibold flex items-center gap-1.5">
            <Users className="w-4 h-4 text-indigo-600" /> Clientes Ativos
          </span>
          <span className="text-2xl font-black text-slate-900 tabular-nums block">
            {customers.length}
          </span>
          <span className="text-[10px] text-slate-400 block">compras cadastradas</span>
        </div>
      </div>

      {/* Top Selling Products */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-sm text-slate-900">Produtos Mais Vendidos</h3>
          <span className="text-xs text-slate-400">Classificado por receita</span>
        </div>
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
            <tr>
              <th className="py-3 px-4">Posição</th>
              <th className="py-3 px-4">Produto</th>
              <th className="py-3 px-4">Qtd. Vendida</th>
              <th className="py-3 px-4 text-right">Receita Gerada</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {topProducts.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-8 text-center text-slate-500">
                  Nenhuma venda computada ainda.
                </td>
              </tr>
            ) : (
              topProducts.map((p, idx) => (
                <tr key={idx} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-bold text-slate-400">#{idx + 1}</td>
                  <td className="py-3 px-4 font-bold text-slate-900">{p.name}</td>
                  <td className="py-3 px-4 tabular-nums text-slate-700">{p.qty} un</td>
                  <td className="py-3 px-4 text-right font-black text-[#F8457C] tabular-nums">
                    R$ {p.revenue.toFixed(2)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import {
  Search,
  Eye,
  Truck,
  CheckCircle2,
  Clock,
  XCircle,
  Package,
  Printer,
  MessageCircle,
  X,
  ExternalLink,
} from 'lucide-react';
import { Order, Store, OrderStatus } from '../../types';
import { EasyStoreDatabase } from '../../services/storage';

interface OrdersManagerProps {
  store: Store;
}

export const OrdersManager: React.FC<OrdersManagerProps> = ({ store }) => {
  const [orders, setOrders] = useState<Order[]>(() => EasyStoreDatabase.getOrders(store.id));
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  // Quick edit status and tracking inside modal
  const [editStatus, setEditStatus] = useState<OrderStatus>('awaiting_payment');
  const [trackingInput, setTrackingInput] = useState('');
  const [savedFeedback, setSavedFeedback] = useState(false);

  const reload = () => {
    setOrders(EasyStoreDatabase.getOrders(store.id));
  };

  const handleOpenDetail = (order: Order) => {
    setSelectedOrder(order);
    setEditStatus(order.orderStatus);
    setTrackingInput(order.trackingCode || '');
    setSavedFeedback(false);
  };

  const handleUpdateOrder = () => {
    if (!selectedOrder) return;
    const updated = EasyStoreDatabase.updateOrderStatus(selectedOrder.id, {
      orderStatus: editStatus,
      trackingCode: trackingInput.trim() || undefined,
      paymentStatus:
        editStatus === 'paid' || editStatus === 'preparing' || editStatus === 'shipped' || editStatus === 'delivered'
          ? 'approved'
          : editStatus === 'cancelled'
            ? 'rejected'
            : editStatus === 'refunded'
              ? 'refunded'
              : selectedOrder.paymentStatus,
    });
    setSelectedOrder(updated);
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 2000);
    reload();
  };

  const filtered = orders.filter((o) => {
    const matchesStatus = statusFilter === 'all' || o.orderStatus === statusFilter;
    const matchesSearch =
      !search ||
      o.orderNumber.includes(search) ||
      o.customerName.toLowerCase().includes(search.toLowerCase()) ||
      o.customerEmail.toLowerCase().includes(search.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  const getStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case 'awaiting_payment':
        return (
          <span className="bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full text-[10px] font-bold">
            Aguardando Pagamento
          </span>
        );
      case 'paid':
        return (
          <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full text-[10px] font-bold">
            Pagamento Aprovado
          </span>
        );
      case 'preparing':
        return (
          <span className="bg-indigo-50 text-indigo-700 border border-indigo-200 px-2 py-0.5 rounded-full text-[10px] font-bold">
            Em Preparação
          </span>
        );
      case 'ready_for_shipping':
        return (
          <span className="bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded-full text-[10px] font-bold">
            Pronto para Envio
          </span>
        );
      case 'shipped':
        return (
          <span className="bg-purple-50 text-purple-700 border border-purple-200 px-2 py-0.5 rounded-full text-[10px] font-bold">
            Enviado (Rastreio)
          </span>
        );
      case 'delivered':
        return (
          <span className="bg-teal-50 text-teal-700 border border-teal-200 px-2 py-0.5 rounded-full text-[10px] font-bold">
            Entregue
          </span>
        );
      case 'cancelled':
        return (
          <span className="bg-rose-50 text-rose-700 border border-rose-200 px-2 py-0.5 rounded-full text-[10px] font-bold">
            Cancelado
          </span>
        );
      case 'refunded':
        return (
          <span className="bg-slate-100 text-slate-700 border border-slate-300 px-2 py-0.5 rounded-full text-[10px] font-bold">
            Reembolsado
          </span>
        );
    }
  };

  const handleWhatsAppContact = (order: Order) => {
    const cleanPhone = order.customerPhone.replace(/\D/g, '');
    const msg = encodeURIComponent(
      `Olá ${order.customerName}! Aqui é da ${store.name}. Estamos entrando em contato sobre o seu pedido #${order.orderNumber}.`
    );
    window.open(`https://wa.me/55${cleanPhone}?text=${msg}`, '_blank');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-[#1F2937]">Gestão de Pedidos</h2>
          <p className="text-xs text-[#6B7280]">
            Acompanhe pagamentos, prepare envios e atualize códigos de rastreamento.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-700">Total de Pedidos:</span>
          <span className="px-2.5 py-1 bg-white border border-slate-200 rounded-xl font-mono text-xs font-bold text-[#F8457C]">
            {orders.length}
          </span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-3.5 rounded-2xl border border-slate-200 flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por #pedido, cliente ou e-mail..."
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-transparent rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          <span className="text-xs text-slate-500 whitespace-nowrap">Status:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:border-[#F8457C] focus:outline-none"
          >
            <option value="all">Todos os Status</option>
            <option value="awaiting_payment">Aguardando Pagamento</option>
            <option value="paid">Pagamento Aprovado</option>
            <option value="preparing">Em Preparação</option>
            <option value="shipped">Enviado</option>
            <option value="delivered">Entregue</option>
            <option value="cancelled">Cancelado</option>
          </select>
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
            <tr>
              <th className="py-3 px-4">Pedido</th>
              <th className="py-3 px-4">Data</th>
              <th className="py-3 px-4">Cliente</th>
              <th className="py-3 px-4">Total</th>
              <th className="py-3 px-4">Pagamento</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-slate-500">
                  Nenhum pedido encontrado com os filtros selecionados.
                </td>
              </tr>
            ) : (
              filtered.map((ord) => (
                <tr key={ord.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-4 font-mono font-bold text-[#F8457C]">
                    #{ord.orderNumber}
                  </td>
                  <td className="py-3 px-4 text-slate-500">
                    {new Date(ord.createdAt).toLocaleDateString('pt-BR')}
                  </td>
                  <td className="py-3 px-4">
                    <span className="font-bold text-slate-800 block">{ord.customerName}</span>
                    <span className="text-[10px] text-slate-400 block">{ord.customerEmail}</span>
                  </td>
                  <td className="py-3 px-4 font-black text-slate-900 tabular-nums">
                    R$ {ord.total.toFixed(2)}
                  </td>
                  <td className="py-3 px-4 uppercase text-[10px] font-bold text-slate-700">
                    {ord.paymentMethod === 'pix' && '⚡ Pix'}
                    {ord.paymentMethod === 'credit_card' && '💳 Cartão'}
                    {ord.paymentMethod === 'boleto' && '📄 Boleto'}
                  </td>
                  <td className="py-3 px-4">{getStatusBadge(ord.orderStatus)}</td>
                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={() => handleOpenDetail(ord)}
                      className="px-3 py-1.5 bg-[#FFF5F8] hover:bg-[#FCE7EF] text-[#F8457C] font-bold rounded-xl text-xs transition-colors inline-flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Detalhes</span>
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col">
            {/* Header */}
            <div className="px-6 py-4 bg-[#FFF5F8] border-b border-[#FCE7EF] flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">
                  Pedido #{selectedOrder.orderNumber}
                </h3>
                <span className="text-[11px] text-slate-500">
                  Realizado em {new Date(selectedOrder.createdAt).toLocaleString('pt-BR')}
                </span>
              </div>
              <button
                onClick={() => setSelectedOrder(null)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:bg-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-5 text-xs">
              {/* Order Status Controller */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                <span className="font-bold text-slate-800 block">Atualizar Andamento do Pedido</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Status Atual
                    </label>
                    <select
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value as any)}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:border-[#F8457C] focus:outline-none font-semibold"
                    >
                      <option value="awaiting_payment">Aguardando Pagamento</option>
                      <option value="paid">Pagamento Aprovado</option>
                      <option value="preparing">Em Preparação</option>
                      <option value="ready_for_shipping">Pronto para Envio</option>
                      <option value="shipped">Enviado (com Rastreio)</option>
                      <option value="delivered">Entregue</option>
                      <option value="cancelled">Cancelado (Estorna Estoque)</option>
                      <option value="refunded">Reembolsado</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Código de Rastreamento
                    </label>
                    <input
                      type="text"
                      value={trackingInput}
                      onChange={(e) => setTrackingInput(e.target.value.toUpperCase())}
                      placeholder="Ex: NL123456789BR"
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:border-[#F8457C] focus:outline-none uppercase font-mono"
                    />
                  </div>
                </div>

                <div className="flex justify-between items-center pt-2 border-t border-slate-200">
                  {savedFeedback ? (
                    <span className="text-emerald-600 font-bold flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" /> Atualizado com sucesso!
                    </span>
                  ) : (
                    <div />
                  )}
                  <button
                    onClick={handleUpdateOrder}
                    className="px-4 py-1.5 bg-[#F8457C] text-white font-bold rounded-xl shadow-xs hover:bg-[#e0346a] transition-all"
                  >
                    Salvar Alterações
                  </button>
                </div>
              </div>

              {/* Items List */}
              <div className="space-y-2">
                <span className="font-bold text-slate-800 block">Itens Solicitados</span>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
                  {selectedOrder.items.map((it, idx) => (
                    <div key={idx} className="p-3 bg-white flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg overflow-hidden bg-slate-100 border border-slate-200">
                          <img src={it.productImage} alt="" className="w-full h-full object-cover" />
                        </div>
                        <div>
                          <span className="font-bold text-slate-900 block">{it.productName}</span>
                          <span className="text-[10px] text-slate-400">SKU: {it.sku}</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-slate-600 font-semibold block">
                          {it.quantity}x R$ {it.unitPrice.toFixed(2)}
                        </span>
                        <span className="font-black text-slate-900 tabular-nums">
                          R$ {it.totalPrice.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Customer and Shipping Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl space-y-1.5">
                  <span className="font-bold text-slate-800 block">Dados do Cliente</span>
                  <p className="text-slate-700">
                    <strong>Nome:</strong> {selectedOrder.customerName}
                  </p>
                  <p className="text-slate-700">
                    <strong>E-mail:</strong> {selectedOrder.customerEmail}
                  </p>
                  <p className="text-slate-700">
                    <strong>WhatsApp:</strong> {selectedOrder.customerPhone}
                  </p>
                  <p className="text-slate-700">
                    <strong>CPF:</strong> {selectedOrder.customerCpf}
                  </p>

                  <button
                    onClick={() => handleWhatsAppContact(selectedOrder)}
                    className="mt-2 text-emerald-700 font-bold flex items-center gap-1 hover:underline"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Conversar no WhatsApp</span>
                  </button>
                </div>

                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl space-y-1.5">
                  <span className="font-bold text-slate-800 block">Entrega & Endereço</span>
                  <p className="text-slate-700">
                    {selectedOrder.shippingAddress.street}, {selectedOrder.shippingAddress.number}{' '}
                    {selectedOrder.shippingAddress.complement}
                  </p>
                  <p className="text-slate-700">
                    {selectedOrder.shippingAddress.neighborhood} · {selectedOrder.shippingAddress.city}/
                    {selectedOrder.shippingAddress.state}
                  </p>
                  <p className="text-slate-700 font-mono">
                    CEP: {selectedOrder.shippingAddress.cep}
                  </p>
                  <p className="text-[#F8457C] font-semibold pt-1">
                    Modalidade: {selectedOrder.shippingMethod}
                  </p>
                </div>
              </div>

              {/* Totals */}
              <div className="p-4 bg-[#FFF5F8] border border-[#FCE7EF] rounded-2xl space-y-1">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="tabular-nums">R$ {selectedOrder.subtotal.toFixed(2)}</span>
                </div>
                {selectedOrder.discount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-semibold">
                    <span>Desconto ({selectedOrder.couponCode || 'Promoção'})</span>
                    <span className="tabular-nums">- R$ {selectedOrder.discount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>Frete</span>
                  <span className="tabular-nums">
                    {selectedOrder.shippingCost === 0
                      ? 'Grátis'
                      : `R$ ${selectedOrder.shippingCost.toFixed(2)}`}
                  </span>
                </div>
                <div className="flex justify-between text-base font-black text-slate-900 pt-1.5 border-t border-[#FCE7EF]">
                  <span>Total do Pedido</span>
                  <span className="text-[#F8457C] tabular-nums">
                    R$ {selectedOrder.total.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-between items-center">
              <button
                onClick={() => window.print()}
                className="px-3.5 py-2 bg-white border border-slate-200 text-slate-700 font-bold rounded-xl flex items-center gap-1.5 hover:bg-slate-100"
              >
                <Printer className="w-4 h-4" />
                <span>Imprimir Pedido</span>
              </button>

              <button
                onClick={() => setSelectedOrder(null)}
                className="px-5 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold rounded-xl"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

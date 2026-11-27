import React, { useState, useEffect } from 'react';
import {
  Search,
  Users,
  Phone,
  Mail,
  MapPin,
  MessageCircle,
  ShoppingBag,
  Download,
  Plus,
  Edit,
  Trash2,
  X,
  Check,
  Calendar,
  DollarSign,
  Package,
  Clock,
  AlertCircle,
  FileSpreadsheet,
} from 'lucide-react';
import { Customer, Store, Order, Address } from '../../types';
import { EasyStoreDatabase } from '../../services/storage';

interface CustomersManagerProps {
  store: Store;
}

export const CustomersManager: React.FC<CustomersManagerProps> = ({ store }) => {
  const [customers, setCustomers] = useState<Customer[]>(() =>
    EasyStoreDatabase.getCustomers(store.id)
  );
  const [orders, setOrders] = useState<Order[]>(() =>
    EasyStoreDatabase.getOrders(store.id)
  );
  const [search, setSearch] = useState('');

  // Modals state
  const [selectedCustomerForOrders, setSelectedCustomerForOrders] = useState<Customer | null>(null);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [isCreatingCustomer, setIsCreatingCustomer] = useState(false);
  const [customerToDelete, setCustomerToDelete] = useState<Customer | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Form fields for New/Edit
  const [formName, setFormName] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formCpf, setFormCpf] = useState('');
  const [formCep, setFormCep] = useState('');
  const [formCity, setFormCity] = useState('');
  const [formState, setFormState] = useState('');
  const [formStreet, setFormStreet] = useState('');
  const [formNumber, setFormNumber] = useState('');
  const [formNeighborhood, setFormNeighborhood] = useState('');

  // Sync with storage events
  useEffect(() => {
    const unsub = EasyStoreDatabase.subscribe(() => {
      setCustomers(EasyStoreDatabase.getCustomers(store.id));
      setOrders(EasyStoreDatabase.getOrders(store.id));
    });
    return () => unsub();
  }, [store.id]);

  const reloadData = () => {
    setCustomers(EasyStoreDatabase.getCustomers(store.id));
    setOrders(EasyStoreDatabase.getOrders(store.id));
  };

  // Filter: search by name, phone, or email
  const cleanSearch = search.trim().toLowerCase();
  const filtered = customers.filter((c) => {
    if (!cleanSearch) return true;
    const matchName = c.name.toLowerCase().includes(cleanSearch);
    const matchEmail = (c.email || '').toLowerCase().includes(cleanSearch);
    const matchPhone = (c.phone || '').replace(/\D/g, '').includes(cleanSearch.replace(/\D/g, '')) ||
                       (c.phone || '').includes(cleanSearch);
    const matchCpf = (c.cpf || '').replace(/\D/g, '').includes(cleanSearch.replace(/\D/g, ''));
    return matchName || matchEmail || matchPhone || matchCpf;
  });

  const totalSpentAll = customers.reduce((sum, c) => sum + (c.totalSpent || 0), 0);
  const avgSpent = customers.length > 0 ? totalSpentAll / customers.length : 0;

  // Open Create Modal
  const handleOpenCreate = () => {
    setFormName('');
    setFormPhone('');
    setFormEmail('');
    setFormCpf('');
    setFormCep('');
    setFormCity('');
    setFormState('');
    setFormStreet('');
    setFormNumber('');
    setFormNeighborhood('');
    setFormError(null);
    setIsCreatingCustomer(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (c: Customer) => {
    setEditingCustomer(c);
    setFormName(c.name);
    setFormPhone(c.phone);
    setFormEmail(c.email || '');
    setFormCpf(c.cpf || '');
    const addr = c.addresses && c.addresses[0];
    setFormCep(addr?.cep || '');
    setFormCity(addr?.city || '');
    setFormState(addr?.state || '');
    setFormStreet(addr?.street || '');
    setFormNumber(addr?.number || '');
    setFormNeighborhood(addr?.neighborhood || '');
    setFormError(null);
  };

  // Save New Customer
  const handleSaveNewCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!formName.trim() || !formPhone.trim()) {
      setFormError('Nome completo e WhatsApp com DDD são obrigatórios.');
      return;
    }

    const addr: Address = {
      cep: formCep.trim(),
      city: formCity.trim(),
      state: formState.trim().toUpperCase(),
      street: formStreet.trim(),
      number: formNumber.trim(),
      neighborhood: formNeighborhood.trim(),
    };

    EasyStoreDatabase.createCustomer({
      storeId: store.id,
      name: formName.trim(),
      phone: formPhone.trim(),
      email: formEmail.trim().toLowerCase(),
      cpf: formCpf.trim(),
      addresses: formCep.trim() ? [addr] : [],
      totalSpent: 0,
      ordersCount: 0,
    });

    setIsCreatingCustomer(false);
    reloadData();
    setFeedback('Cliente cadastrado com sucesso!');
    setTimeout(() => setFeedback(null), 3000);
  };

  // Save Edit Customer
  const handleSaveEditCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCustomer) return;
    setFormError(null);

    if (!formName.trim() || !formPhone.trim()) {
      setFormError('Nome completo e WhatsApp com DDD são obrigatórios.');
      return;
    }

    const addr: Address = {
      cep: formCep.trim(),
      city: formCity.trim(),
      state: formState.trim().toUpperCase(),
      street: formStreet.trim(),
      number: formNumber.trim(),
      neighborhood: formNeighborhood.trim(),
    };

    EasyStoreDatabase.updateCustomer(editingCustomer.id, {
      name: formName.trim(),
      phone: formPhone.trim(),
      email: formEmail.trim().toLowerCase(),
      cpf: formCpf.trim(),
      addresses: formCep.trim() ? [addr] : editingCustomer.addresses,
    });

    setEditingCustomer(null);
    reloadData();
    setFeedback('Informações do cliente atualizadas!');
    setTimeout(() => setFeedback(null), 3000);
  };

  // Delete Customer
  const handleConfirmDelete = () => {
    if (!customerToDelete) return;
    EasyStoreDatabase.deleteCustomer(customerToDelete.id);
    setCustomerToDelete(null);
    reloadData();
    setFeedback('Cliente removido com sucesso.');
    setTimeout(() => setFeedback(null), 3000);
  };

  // Export CSV
  const handleExportCSV = () => {
    if (customers.length === 0) {
      setFeedback('Nenhum cliente disponível para exportar.');
      setTimeout(() => setFeedback(null), 3000);
      return;
    }

    const headers = [
      'Nome Completo',
      'WhatsApp',
      'E-mail',
      'CPF',
      'Data de Cadastro',
      'Última Encomenda',
      'Qtd de Pedidos',
      'Total Gasto (R$)',
      'Cidade',
      'Estado',
    ];

    const rows = customers.map((c) => {
      const addr = c.addresses && c.addresses[0];
      const createdFormatted = c.createdAt
        ? new Date(c.createdAt).toLocaleDateString('pt-BR')
        : '';
      const lastOrderFormatted = c.lastOrderDate
        ? new Date(c.lastOrderDate).toLocaleDateString('pt-BR')
        : 'Nenhuma';

      return [
        `"${c.name.replace(/"/g, '""')}"`,
        `"${(c.phone || '').replace(/"/g, '""')}"`,
        `"${(c.email || '').replace(/"/g, '""')}"`,
        `"${(c.cpf || '').replace(/"/g, '""')}"`,
        `"${createdFormatted}"`,
        `"${lastOrderFormatted}"`,
        c.ordersCount || 0,
        (c.totalSpent || 0).toFixed(2),
        `"${(addr?.city || '').replace(/"/g, '""')}"`,
        `"${(addr?.state || '').replace(/"/g, '""')}"`,
      ].join(';');
    });

    const csvContent = '\uFEFF' + [headers.join(';'), ...rows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `clientes_mr_terapias_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setFeedback('Base de clientes exportada em CSV com sucesso!');
    setTimeout(() => setFeedback(null), 3000);
  };

  // Get orders linked to a customer
  const getCustomerOrders = (c: Customer): Order[] => {
    const cPhoneClean = (c.phone || '').replace(/\D/g, '');
    const cEmailClean = (c.email || '').trim().toLowerCase();

    return orders.filter((o) => {
      if (o.storeId !== store.id) return false;
      const oPhoneClean = (o.customerPhone || '').replace(/\D/g, '');
      const oEmailClean = (o.customerEmail || '').trim().toLowerCase();

      if (cPhoneClean && oPhoneClean && (cPhoneClean === oPhoneClean || cPhoneClean.endsWith(oPhoneClean) || oPhoneClean.endsWith(cPhoneClean))) {
        return true;
      }
      if (cEmailClean && oEmailClean && cEmailClean === oEmailClean) {
        return true;
      }
      return false;
    });
  };

  return (
    <div className="space-y-6">
      {/* Toast Feedback */}
      {feedback && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold rounded-xl flex items-center gap-2 animate-in fade-in duration-150">
          <Check className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Header and Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-[#1F2937]">Base de Clientes</h2>
          <p className="text-xs text-[#6B7280]">
            Cadastro automático durante as encomendas e gestão dos clientes da MR Terapias.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={handleExportCSV}
            className="px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-bold rounded-xl text-xs flex items-center gap-1.5 transition-colors shadow-xs"
            title="Exportar base em formato CSV para Excel/Planilhas"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>Exportar CSV</span>
          </button>

          <button
            onClick={handleOpenCreate}
            className="px-4 py-2 bg-[#F8457C] hover:bg-[#e0346a] text-white font-bold rounded-xl text-xs flex items-center gap-1.5 transition-colors shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Novo Cliente</span>
          </button>
        </div>
      </div>

      {/* 3 Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-xs text-slate-500 font-semibold flex items-center gap-1">
            <Users className="w-4 h-4 text-[#F8457C]" /> Total de Clientes
          </span>
          <span className="text-2xl font-black text-[#1F2937] tabular-nums block">
            {customers.length}
          </span>
          <span className="text-[10px] text-slate-400 block">cadastrados na loja</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-xs text-slate-500 font-semibold flex items-center gap-1">
            <DollarSign className="w-4 h-4 text-emerald-600" /> Total em Encomendas
          </span>
          <span className="text-2xl font-black text-slate-900 tabular-nums block">
            R$ {totalSpentAll.toFixed(2)}
          </span>
          <span className="text-[10px] text-emerald-600 font-bold block">
            pedidos confirmados
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-xs text-slate-500 font-semibold flex items-center gap-1">
            <ShoppingBag className="w-4 h-4 text-purple-600" /> Ticket Médio por Cliente
          </span>
          <span className="text-2xl font-black text-slate-900 tabular-nums block">
            R$ {avgSpent.toFixed(2)}
          </span>
          <span className="text-[10px] text-slate-400 block">por cliente ativo</span>
        </div>
      </div>

      {/* Search Input */}
      <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
        <div className="relative w-full sm:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Pesquisar por nome, telefone ou e-mail..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-transparent rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none"
          />
        </div>
      </div>

      {/* Customers List / Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.length === 0 ? (
          <div className="col-span-full py-16 text-center text-slate-500 bg-white rounded-3xl border border-slate-200 p-8 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#FFF5F8] text-[#F8457C] flex items-center justify-center mx-auto">
              <Users className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-slate-800 text-sm">Nenhum cliente encontrado</h4>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              {search
                ? 'Nenhum resultado corresponde à sua pesquisa por nome, telefone ou e-mail.'
                : 'Os clientes serão cadastrados automaticamente conforme finalizarem suas encomendas sob medida na loja.'}
            </p>
            {search && (
              <button
                onClick={() => setSearch('')}
                className="px-4 py-1.5 bg-[#FFF5F8] text-[#F8457C] font-bold text-xs rounded-xl border border-[#FCE7EF]"
              >
                Limpar Pesquisa
              </button>
            )}
          </div>
        ) : (
          filtered.map((cust) => {
            const customerOrders = getCustomerOrders(cust);
            const createdDateFormatted = cust.createdAt
              ? new Date(cust.createdAt).toLocaleDateString('pt-BR')
              : 'Não informado';
            const lastOrderFormatted = cust.lastOrderDate
              ? new Date(cust.lastOrderDate).toLocaleDateString('pt-BR')
              : customerOrders.length > 0
                ? new Date(customerOrders[0].createdAt).toLocaleDateString('pt-BR')
                : 'Sem encomendas';

            return (
              <div
                key={cust.id}
                className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs hover:border-[#FCE7EF] transition-all space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  {/* Top user badge & financial summary */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-2xl bg-[#FFF5F8] border border-[#FCE7EF] text-[#F8457C] flex items-center justify-center font-black text-sm shrink-0">
                        {cust.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-bold text-sm text-slate-900 leading-snug truncate">
                          {cust.name}
                        </h4>
                        <span className="text-[10px] text-slate-400 font-medium block">
                          Cliente desde {createdDateFormatted}
                        </span>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-xs font-black text-[#F8457C] tabular-nums block">
                        R$ {(cust.totalSpent || 0).toFixed(2)}
                      </span>
                      <span className="text-[10px] text-slate-500 font-semibold block">
                        {cust.ordersCount || customerOrders.length}{' '}
                        {(cust.ordersCount || customerOrders.length) === 1 ? 'encomenda' : 'encomendas'}
                      </span>
                    </div>
                  </div>

                  {/* Contact details */}
                  <div className="space-y-1.5 text-xs text-slate-600 pt-2 border-t border-slate-100">
                    <div className="flex items-center gap-2 truncate">
                      <Phone className="w-3.5 h-3.5 text-[#F8457C] shrink-0" />
                      <span className="font-semibold text-slate-800">{cust.phone || 'Sem telefone'}</span>
                    </div>

                    <div className="flex items-center gap-2 truncate">
                      <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate text-slate-600">
                        {cust.email || <em className="text-slate-400">E-mail não informado</em>}
                      </span>
                    </div>

                    {cust.addresses && cust.addresses[0] && (
                      <div className="flex items-center gap-2 truncate">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate text-slate-600">
                          {cust.addresses[0].city} - {cust.addresses[0].state}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center gap-2 text-[11px] text-slate-500 pt-1">
                      <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                      <span>Última encomenda: <strong>{lastOrderFormatted}</strong></span>
                    </div>
                  </div>
                </div>

                {/* Card actions */}
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => setSelectedCustomerForOrders(cust)}
                      className="py-2 px-2.5 bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors border border-slate-200"
                    >
                      <ShoppingBag className="w-3.5 h-3.5 text-slate-500" />
                      <span>Ver Pedidos</span>
                    </button>

                    <button
                      onClick={() => handleOpenEdit(cust)}
                      className="py-2 px-2.5 bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors border border-slate-200"
                    >
                      <Edit className="w-3.5 h-3.5 text-slate-500" />
                      <span>Editar</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <a
                      href={`https://wa.me/55${(cust.phone || '').replace(/\D/g, '')}?text=${encodeURIComponent(
                        `Olá ${cust.name}! Aqui é da MR Terapias. Como podemos te ajudar hoje? ♡`
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex-1 py-2 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                      <span>WhatsApp</span>
                    </a>

                    <button
                      onClick={() => setCustomerToDelete(cust)}
                      className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors border border-slate-200"
                      title="Excluir cliente"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* MODAL 1: HISTÓRICO INDIVIDUAL DE ENCOMENDAS */}
      {selectedCustomerForOrders && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] flex flex-col justify-between">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#FFF5F8] text-[#F8457C] flex items-center justify-center font-bold">
                  <ShoppingBag className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">
                    Histórico de Encomendas: {selectedCustomerForOrders.name}
                  </h3>
                  <span className="text-xs text-slate-500">
                    WhatsApp: {selectedCustomerForOrders.phone}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setSelectedCustomerForOrders(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-4 overflow-y-auto flex-1 space-y-3">
              {getCustomerOrders(selectedCustomerForOrders).length === 0 ? (
                <div className="text-center py-10 text-slate-500 space-y-1">
                  <Package className="w-8 h-8 text-slate-300 mx-auto" />
                  <p className="text-xs font-bold text-slate-700">Nenhum pedido registrado ainda</p>
                  <p className="text-[11px] text-slate-400">
                    Assim que este cliente realizar uma encomenda pela loja, ela aparecerá aqui.
                  </p>
                </div>
              ) : (
                getCustomerOrders(selectedCustomerForOrders).map((order) => (
                  <div
                    key={order.id}
                    className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-slate-900">
                          #{order.orderNumber}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {new Date(order.createdAt).toLocaleDateString('pt-BR')} às{' '}
                          {new Date(order.createdAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            order.paymentStatus === 'approved'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {order.paymentStatus === 'approved' ? 'Pago' : 'Aguardando Pagamento'}
                        </span>
                        <span className="font-black text-[#F8457C] tabular-nums">
                          R$ {order.total.toFixed(2)}
                        </span>
                      </div>
                    </div>

                    {/* Order items */}
                    <div className="pt-2 border-t border-slate-200/60 space-y-1">
                      {order.items.map((item, idx) => (
                        <div key={idx} className="flex justify-between text-slate-700 text-[11px]">
                          <span>
                            {item.quantity}x {item.productName}
                          </span>
                          <span className="tabular-nums font-semibold">
                            R$ {(item.unitPrice * item.quantity).toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Shipping and payment notes */}
                    <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between text-[10px] text-slate-500">
                      <span>Pagamento: {order.paymentMethod.toUpperCase()}</span>
                      {order.shippingMethod && <span>Envio: {order.shippingMethod}</span>}
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="pt-4 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setSelectedCustomerForOrders(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: EDITAR INFORMAÇÕES DO CLIENTE */}
      {editingCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Edit className="w-5 h-5 text-[#F8457C]" />
                <h3 className="font-bold text-slate-900 text-base">Editar Cliente</h3>
              </div>
              <button
                onClick={() => setEditingCustomer(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditCustomer} className="py-4 space-y-3.5">
              {formError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nome Completo *</label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">WhatsApp com DDD *</label>
                  <input
                    type="tel"
                    required
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">E-mail</label>
                  <input
                    type="email"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Cidade</label>
                  <input
                    type="text"
                    value={formCity}
                    onChange={(e) => setFormCity(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Estado (UF)</label>
                  <input
                    type="text"
                    maxLength={2}
                    value={formState}
                    onChange={(e) => setFormState(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none uppercase"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingCustomer(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#F8457C] hover:bg-[#e0346a] text-white font-bold text-xs rounded-xl shadow-xs"
                >
                  Salvar Alterações
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: CADASTRAR CLIENTE MANUALMENTE */}
      {isCreatingCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Plus className="w-5 h-5 text-[#F8457C]" />
                <h3 className="font-bold text-slate-900 text-base">Novo Cliente Manual</h3>
              </div>
              <button
                onClick={() => setIsCreatingCustomer(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveNewCustomer} className="py-4 space-y-3.5">
              {formError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nome Completo *</label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Nome do cliente"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">WhatsApp com DDD *</label>
                  <input
                    type="tel"
                    required
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    placeholder="(11) 99999-9999"
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">E-mail (opcional)</label>
                  <input
                    type="email"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    placeholder="cliente@email.com"
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Cidade</label>
                  <input
                    type="text"
                    value={formCity}
                    onChange={(e) => setFormCity(e.target.value)}
                    placeholder="São Paulo"
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Estado (UF)</label>
                  <input
                    type="text"
                    maxLength={2}
                    value={formState}
                    onChange={(e) => setFormState(e.target.value.toUpperCase())}
                    placeholder="SP"
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none uppercase"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreatingCustomer(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#F8457C] hover:bg-[#e0346a] text-white font-bold text-xs rounded-xl shadow-xs"
                >
                  Cadastrar Cliente
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: CONFIRMAÇÃO SEGURA DE EXCLUSÃO */}
      {customerToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-base">Remover Cliente?</h3>
              <p className="text-xs text-slate-500 mt-1">
                Deseja realmente remover <strong>{customerToDelete.name}</strong> da sua base de clientes?
              </p>
            </div>
            <div className="flex gap-2 justify-center pt-2">
              <button
                onClick={() => setCustomerToDelete(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl"
              >
                Cancelar
              </button>
              <button
                onClick={handleConfirmDelete}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-xs"
              >
                Confirmar Exclusão
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

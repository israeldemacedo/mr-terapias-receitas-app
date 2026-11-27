import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Store as StoreIcon,
  Palette,
  Package,
  Layers,
  ShoppingBag,
  Users,
  Archive,
  Truck,
  CreditCard,
  Tag,
  BarChart3,
  Settings,
  LogOut,
  ExternalLink,
  Copy,
  Check,
  TrendingUp,
  DollarSign,
  AlertTriangle,
  Clock,
  ArrowRight,
  Sparkles,
  QrCode,
  Menu,
  X,
  Heart,
} from 'lucide-react';
import { Store, User, Order, Product } from '../../types';
import { EasyStoreDatabase } from '../../services/storage';
import { VisualEditor } from './VisualEditor';
import { ProductsManager } from './ProductsManager';
import { CategoriesManager } from './CategoriesManager';
import { OrdersManager } from './OrdersManager';
import { CustomersManager } from './CustomersManager';
import { StockManager } from './StockManager';
import { CouponsManager } from './CouponsManager';
import { ReportsManager } from './ReportsManager';
import { SettingsManager } from './SettingsManager';
import { StoreCoverImageSection } from './StoreCoverImageSection';

interface MerchantDashboardProps {
  user: User;
  store: Store;
  onLogout: () => void;
  onPreviewStore: (slug: string) => void;
}

export type MerchantTab =
  | 'overview'
  | 'my_store'
  | 'visual_editor'
  | 'products'
  | 'categories'
  | 'orders'
  | 'customers'
  | 'stock'
  | 'shipping'
  | 'payments'
  | 'coupons'
  | 'reports'
  | 'settings';

export const MerchantDashboard: React.FC<MerchantDashboardProps> = ({
  user,
  store: initialStore,
  onLogout,
  onPreviewStore,
}) => {
  const [store, setStore] = useState<Store>(initialStore);
  const [activeTab, setActiveTab] = useState<MerchantTab>('overview');
  const [copiedLink, setCopiedLink] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Real Mercado Pago status fetched from server
  const [mpStatus, setMpStatus] = useState<{
    status: 'not_configured' | 'waiting_activation' | 'active' | 'error';
    label: string;
  }>({
    status: 'not_configured',
    label: 'Mercado Pago — Não configurado',
  });

  useEffect(() => {
    fetch('/api/mercadopago/status')
      .then((res) => res.json())
      .then((data) => {
        if (data && data.status) {
          setMpStatus({
            status: data.status,
            label:
              data.label ||
              (data.status === 'active'
                ? 'Ativo'
                : data.status === 'waiting_activation'
                ? 'Aguardando ativação'
                : data.status === 'error'
                ? 'Erro de conexão'
                : 'Mercado Pago — Não configurado'),
          });
        }
      })
      .catch(() => {
        setMpStatus({
          status: 'error',
          label: 'Erro de conexão',
        });
      });
  }, []);

  // Sync state with storage
  useEffect(() => {
    const unsub = EasyStoreDatabase.subscribe(() => {
      const updated = EasyStoreDatabase.getStoreById(store.id);
      if (updated) setStore(updated);
    });
    return () => unsub();
  }, [store.id]);

  const orders = EasyStoreDatabase.getOrders(store.id);
  const products = EasyStoreDatabase.getProducts(store.id);
  const customers = EasyStoreDatabase.getCustomers(store.id);

  const approvedOrders = orders.filter((o) => o.paymentStatus === 'approved');
  const totalRevenue = approvedOrders.reduce((sum, o) => sum + o.total, 0);
  const pendingOrders = orders.filter((o) => o.orderStatus === 'awaiting_payment');

  const storeUrl = typeof window !== 'undefined' ? `${window.location.origin}/#/` : 'https://mrterapias.com.br';

  const handleCopyStoreLink = () => {
    navigator.clipboard.writeText(storeUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const navItems: Array<{
    id: MerchantTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string;
    count?: number;
    alert?: number;
  }> = [
    { id: 'overview', label: 'Visão Geral', icon: LayoutDashboard },
    { id: 'my_store', label: 'Minha Loja', icon: StoreIcon },
    { id: 'visual_editor', label: 'Editor Visual', icon: Palette, badge: 'Popular' },
    { id: 'products', label: 'Produtos', icon: Package },
    { id: 'categories', label: 'Categorias', icon: Layers },
    { id: 'orders', label: 'Pedidos', icon: ShoppingBag, count: pendingOrders.length },
    { id: 'customers', label: 'Clientes', icon: Users, count: customers.length },
    { id: 'coupons', label: 'Cupons', icon: Tag },
    { id: 'reports', label: 'Relatórios', icon: BarChart3 },
    { id: 'settings', label: 'Configurações', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      {/* Mobile Header */}
      <div className="md:hidden bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
          <span className="font-black text-sm text-slate-900">{store.name}</span>
        </div>
        <button
          onClick={() => onPreviewStore(store.slug)}
          className="text-xs font-bold text-[#F8457C] bg-[#FFF5F8] px-2.5 py-1 rounded-lg border border-[#FCE7EF]"
        >
          Ver Loja
        </button>
      </div>

      {/* Sidebar Navigation (260px) */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-slate-200 flex flex-col justify-between transition-transform duration-200 md:static md:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-5 flex-1 overflow-y-auto space-y-6">
          {/* Brand & Store switcher brief */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-[#F8457C] text-white flex items-center justify-center font-bold shadow-xs">
                <Heart className="w-4 h-4 fill-current" />
              </div>
              <div>
                <span className="text-base font-black text-slate-900 tracking-tight">
                  MR <span className="text-[#F8457C]">Terapias</span>
                </span>
                <span className="text-[10px] block font-semibold text-[#F8457C] -mt-1 uppercase">
                  Painel Administrativo
                </span>
              </div>
            </div>

            <div className="p-3 bg-[#FFF5F8] rounded-2xl border border-[#FCE7EF]">
              <span className="text-[10px] uppercase tracking-wider font-bold text-[#F8457C] block">
                Loja Ativa
              </span>
              <span className="font-extrabold text-xs text-slate-900 truncate block mt-0.5">
                {store.name}
              </span>
              <span className="text-[10px] text-slate-500 font-mono block truncate">
                /{store.slug}
              </span>
            </div>
          </div>

          {/* Nav Links */}
          <nav className="space-y-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id as MerchantTab);
                  setMobileMenuOpen(false);
                }}
                className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center justify-between transition-all ${
                  activeTab === item.id
                    ? 'bg-[#F8457C] text-white shadow-sm'
                    : 'text-slate-600 hover:bg-[#FFF5F8] hover:text-[#F8457C]'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <item.icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </div>
                {item.count !== undefined && item.count > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                      activeTab === item.id ? 'bg-white text-[#F8457C]' : 'bg-[#FCE7EF] text-[#F8457C]'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
                {item.badge && activeTab !== item.id && (
                  <span className="px-1.5 py-0.5 rounded-md text-[9px] font-black bg-[#FCE7EF] text-[#F8457C]">
                    {item.badge}
                  </span>
                )}
                {item.alert !== undefined && item.alert > 0 && activeTab !== item.id && (
                  <span className="w-2 h-2 rounded-full bg-rose-500" />
                )}
              </button>
            ))}
          </nav>
        </div>

        {/* User Account footer */}
        <div className="p-4 border-t border-slate-200 bg-slate-50/60 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <div className="truncate">
              <span className="font-bold text-slate-900 block truncate">{user.name}</span>
              <span className="text-[10px] text-slate-400 block truncate">{user.email}</span>
            </div>
            <button
              onClick={onLogout}
              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
              title="Sair da Conta"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Viewport */}
      <main className="flex-1 overflow-y-auto">
        {/* Top Desktop Bar */}
        <div className="hidden md:flex h-16 bg-white border-b border-slate-200 px-8 items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>MR Terapias</span>
            <span>/</span>
            <span className="font-semibold text-slate-800">{store.name}</span>
            <span>/</span>
            <span className="font-bold text-[#F8457C] capitalize">
              {activeTab.replace('_', ' ')}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setActiveTab('visual_editor')}
              className="px-3.5 py-1.5 bg-[#F8457C] hover:bg-[#e0346a] text-white font-bold rounded-xl text-xs flex items-center gap-1.5 transition-all shadow-xs"
            >
              <Palette className="w-3.5 h-3.5" />
              <span>Editar Loja</span>
            </button>

            <button
              onClick={handleCopyStoreLink}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-xs flex items-center gap-1.5 transition-colors"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedLink ? 'Link Copiado!' : 'Copiar Link'}</span>
            </button>

            <button
              onClick={() => onPreviewStore(store.slug)}
              className="px-3.5 py-1.5 bg-[#FFF5F8] hover:bg-[#FCE7EF] border border-[#FCE7EF] text-[#F8457C] font-bold rounded-xl text-xs flex items-center gap-1.5 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Ver Loja no Ar</span>
            </button>
          </div>
        </div>

        {/* Tab Body */}
        <div className="p-4 sm:p-8 max-w-7xl mx-auto">
          {/* TAB 1: OVERVIEW DASHBOARD */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Welcome Banner */}
              <div className="bg-gradient-to-r from-[#FFF5F8] via-[#FCE7EF] to-[#FFF5F8] p-6 rounded-3xl border border-[#FCE7EF] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <span className="text-[11px] font-bold text-[#F8457C] uppercase tracking-wider">
                    Painel Administrativo ♡
                  </span>
                  <h2 className="text-2xl font-black text-[#1F2937]">
                    Olá, {user.name.split(' ')[0]}!
                  </h2>
                  <p className="text-xs text-[#6B7280]">
                    Sua loja <strong>{store.name}</strong> está no ar pronta para receber vendas.
                  </p>
                </div>

                <div className="flex gap-2 flex-wrap">
                  <button
                    onClick={() => setActiveTab('visual_editor')}
                    className="px-4 py-2 bg-[#F8457C] text-white font-bold rounded-xl text-xs shadow-md shadow-[#F8457C]/20 hover:bg-[#e0346a] transition-all flex items-center gap-1.5"
                  >
                    <Palette className="w-4 h-4" />
                    <span>Editar Loja</span>
                  </button>
                  <button
                    onClick={() => setActiveTab('my_store')}
                    className="px-4 py-2 bg-white border border-[#FCE7EF] text-slate-700 font-bold rounded-xl text-xs hover:border-[#F8457C] transition-all flex items-center gap-1.5"
                  >
                    <span>Alterar Imagem da Loja</span>
                  </button>
                  <button
                    onClick={() => setActiveTab('products')}
                    className="px-4 py-2 bg-white border border-[#FCE7EF] text-slate-700 font-bold rounded-xl text-xs hover:border-[#F8457C] transition-all"
                  >
                    + Novo Produto
                  </button>
                  <button
                    onClick={() => setActiveTab('categories')}
                    className="px-4 py-2 bg-white border border-[#FCE7EF] text-slate-700 font-bold rounded-xl text-xs hover:border-[#F8457C] transition-all"
                  >
                    + Nova Categoria
                  </button>
                </div>
              </div>

              {/* 4 KPI Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
                  <span className="text-xs text-slate-500 font-semibold flex items-center gap-1">
                    <DollarSign className="w-4 h-4 text-emerald-600" /> Faturamento
                  </span>
                  <span className="text-2xl font-black text-slate-900 tabular-nums block">
                    R$ {totalRevenue.toFixed(2)}
                  </span>
                  <span className="text-[10px] text-emerald-600 font-bold block">
                    {approvedOrders.length} vendas aprovadas
                  </span>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
                  <span className="text-xs text-slate-500 font-semibold flex items-center gap-1">
                    <ShoppingBag className="w-4 h-4 text-[#F8457C]" /> Total de Pedidos
                  </span>
                  <span className="text-2xl font-black text-[#F8457C] tabular-nums block">
                    {orders.length}
                  </span>
                  <span className="text-[10px] text-amber-600 font-bold block">
                    {pendingOrders.length} aguardando pagamento
                  </span>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
                  <span className="text-xs text-slate-500 font-semibold flex items-center gap-1">
                    <Package className="w-4 h-4 text-blue-600" /> Produtos Ativos
                  </span>
                  <span className="text-2xl font-black text-slate-900 tabular-nums block">
                    {products.length}
                  </span>
                  <span className="text-[10px] text-slate-400 block">no catálogo</span>
                </div>

                <div
                  onClick={() => setActiveTab('customers')}
                  className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1 cursor-pointer hover:border-[#F8457C]/40 transition-all group"
                >
                  <span className="text-xs text-slate-500 font-semibold flex items-center gap-1 group-hover:text-[#F8457C]">
                    <Users className="w-4 h-4 text-purple-600" /> Base de Clientes
                  </span>
                  <span className="text-2xl font-black text-slate-900 tabular-nums block">
                    {customers.length}
                  </span>
                  <span className="text-[10px] text-purple-600 font-bold block">
                    {customers.length === 1 ? '1 cliente cadastrado' : `${customers.length} clientes cadastrados`}
                  </span>
                </div>
              </div>

              {/* Performance Graphics & Latest Orders Split */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Revenue Performance Chart */}
                <div className="lg:col-span-7 bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-sm text-slate-900">Evolução de Vendas</h3>
                      <p className="text-xs text-slate-400">Desempenho diário dos últimos 7 dias</p>
                    </div>
                    <span className="text-xs font-black text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full">
                      {orders.length > 0 ? `${approvedOrders.length} pedidos pagos` : 'Aguardando 1ª venda'}
                    </span>
                  </div>

                  {orders.length === 0 ? (
                    <div className="h-48 flex flex-col items-center justify-center text-center p-6 bg-slate-50/60 rounded-2xl border border-dashed border-slate-200">
                      <TrendingUp className="w-8 h-8 text-slate-300 mb-2" />
                      <p className="text-xs font-bold text-slate-600">Gráfico de Vendas em Tempo Real</p>
                      <p className="text-[11px] text-slate-400 max-w-xs mt-0.5">
                        Assim que suas primeiras vendas forem confirmadas, a curva diária de faturamento será desenhada aqui automaticamente.
                      </p>
                    </div>
                  ) : (
                    <div className="h-48 flex items-end justify-between gap-3 pt-6 border-b border-slate-100">
                      {[
                        { day: 'Seg', val: Math.min(100, (orders.length * 20)), amt: `R$ ${totalRevenue.toFixed(0)}` },
                        { day: 'Ter', val: Math.min(100, (orders.length * 15)), amt: 'R$ 0' },
                        { day: 'Qua', val: Math.min(100, (orders.length * 30)), amt: 'R$ 0' },
                        { day: 'Qui', val: Math.min(100, (orders.length * 25)), amt: 'R$ 0' },
                        { day: 'Sex', val: Math.min(100, (orders.length * 40)), amt: 'R$ 0' },
                        { day: 'Sáb', val: Math.min(100, (orders.length * 60)), amt: 'R$ 0' },
                        { day: 'Dom', val: Math.min(100, (orders.length * 50)), amt: `R$ ${totalRevenue.toFixed(0)}` },
                      ].map((col, i) => (
                        <div key={i} className="flex-1 flex flex-col items-center gap-2 group">
                          <div className="text-[10px] text-slate-500 font-bold opacity-0 group-hover:opacity-100 transition-opacity">
                            {col.amt}
                          </div>
                          <div
                            className="w-full bg-[#FCE7EF] group-hover:bg-[#F8457C] rounded-t-xl transition-all"
                            style={{ height: `${Math.max(12, col.val)}%` }}
                          />
                          <span className="text-[10px] font-semibold text-slate-400">{col.day}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Latest Orders preview */}
                <div className="lg:col-span-5 bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-sm text-slate-900">Últimos Pedidos</h3>
                    <button
                      onClick={() => setActiveTab('orders')}
                      className="text-xs font-bold text-[#F8457C] hover:underline"
                    >
                      Ver todos
                    </button>
                  </div>

                  <div className="space-y-3">
                    {orders.length === 0 ? (
                      <div className="py-10 text-center space-y-2 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200 p-4">
                        <ShoppingBag className="w-8 h-8 text-slate-300 mx-auto" />
                        <p className="text-xs text-slate-600 font-bold">
                          Nenhum pedido recebido ainda
                        </p>
                        <p className="text-[11px] text-slate-400 leading-relaxed">
                          Divulgue seu link para começar a vender com Pix e Cartão de crédito!
                        </p>
                      </div>
                    ) : (
                      orders.slice(0, 4).map((ord) => (
                        <div
                          key={ord.id}
                          className="p-3 bg-slate-50/80 rounded-2xl flex items-center justify-between text-xs"
                        >
                          <div>
                            <span className="font-bold text-slate-900 block">
                              #{ord.orderNumber} · {ord.customerName}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {new Date(ord.createdAt).toLocaleDateString('pt-BR')} · {ord.paymentMethod.toUpperCase()}
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="font-black text-slate-900 tabular-nums block">
                              R$ {ord.total.toFixed(2)}
                            </span>
                            <span
                              className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase ${
                                ord.paymentStatus === 'approved'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {ord.paymentStatus === 'approved' ? 'Pago' : 'Pendente'}
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: MINHA LOJA DETAILS */}
          {activeTab === 'my_store' && (
            <div className="space-y-6">
              <h2 className="text-xl font-black text-[#1F2937]">Minha Loja Online</h2>

              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-[#FFF5F8] border border-[#FCE7EF] text-[#F8457C] flex items-center justify-center font-bold text-lg">
                    {store.name.charAt(0)}
                  </div>
                  <div>
                    <h3 className="font-bold text-base text-slate-900">{store.name}</h3>
                    <span className="text-xs text-slate-500">{store.businessCategory}</span>
                  </div>
                </div>

                <div className="p-4 bg-[#FFF5F8] rounded-2xl border border-[#FCE7EF] space-y-2">
                  <span className="text-xs font-bold text-slate-800 block">Endereço da Loja:</span>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      readOnly
                      value={storeUrl}
                      className="flex-1 px-3 py-2 text-xs bg-white border border-[#FCE7EF] rounded-xl font-mono text-[#F8457C] font-semibold"
                    />
                    <button
                      onClick={handleCopyStoreLink}
                      className="px-4 py-2 bg-[#F8457C] text-white font-bold text-xs rounded-xl shadow-xs hover:bg-[#e0346a]"
                    >
                      {copiedLink ? 'Copiado!' : 'Copiar Endereço'}
                    </button>
                    <button
                      onClick={() => onPreviewStore(store.slug)}
                      className="px-4 py-2 bg-white border border-[#FCE7EF] text-slate-800 font-bold text-xs rounded-xl hover:bg-slate-50"
                    >
                      Abrir Loja
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100 text-xs">
                  <div className="p-4 bg-slate-50 rounded-2xl space-y-1">
                    <span className="font-bold text-slate-800 block">WhatsApp da Loja</span>
                    <p className="text-slate-600">{store.whatsapp || 'Não cadastrado'}</p>
                  </div>
                  <div className="p-4 bg-slate-50 rounded-2xl space-y-1">
                    <span className="font-bold text-slate-800 block">Frete Correios</span>
                    <p className="text-slate-600">
                      Origem: {store.shippingConfig.originCep} · PAC/SEDEX
                    </p>
                  </div>
                  <div className="p-4 bg-slate-50 rounded-2xl space-y-1">
                    <span className="font-bold text-slate-800 block">Mercado Pago</span>
                    <p
                      className={`font-semibold ${
                        mpStatus.status === 'active'
                          ? 'text-emerald-700'
                          : mpStatus.status === 'waiting_activation'
                          ? 'text-amber-700'
                          : mpStatus.status === 'error'
                          ? 'text-rose-700'
                          : 'text-slate-600'
                      }`}
                    >
                      {mpStatus.label}
                    </p>
                  </div>
                </div>
              </div>

              {/* SEÇÃO: ALTERAR IMAGEM DA LOJA */}
              <StoreCoverImageSection
                store={store}
                onUpdateStore={(updated) => setStore(updated)}
                onPreviewStore={onPreviewStore}
              />
            </div>
          )}

          {/* TAB 3: VISUAL EDITOR */}
          {activeTab === 'visual_editor' && (
            <VisualEditor
              store={store}
              onUpdateStore={(updated) => setStore(updated)}
              onPreviewStore={onPreviewStore}
            />
          )}

          {/* TAB 4: PRODUCTS */}
          {activeTab === 'products' && <ProductsManager store={store} />}

          {/* TAB 5: CATEGORIES */}
          {activeTab === 'categories' && <CategoriesManager store={store} />}

          {/* TAB 6: ORDERS */}
          {activeTab === 'orders' && <OrdersManager store={store} />}

          {/* TAB 7: CUSTOMERS */}
          {activeTab === 'customers' && <CustomersManager store={store} />}

          {/* TAB 8: COUPONS */}
          {activeTab === 'coupons' && <CouponsManager store={store} />}

          {/* TAB 10: REPORTS */}
          {activeTab === 'reports' && <ReportsManager store={store} />}

          {/* TAB 11: SETTINGS / SHIPPING / PAYMENTS */}
          {activeTab === 'settings' && (
            <SettingsManager store={store} onUpdateStore={(updated) => setStore(updated)} />
          )}
        </div>
      </main>
    </div>
  );
};

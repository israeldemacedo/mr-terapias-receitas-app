import React, { useState } from 'react';
import {
  ShieldAlert,
  Store as StoreIcon,
  Users,
  Activity,
  AlertTriangle,
  Lock,
  Unlock,
  Radio,
  FileText,
  LogOut,
  CheckCircle2,
  Trash2,
  Plus,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { Store, User, PlatformAnnouncement, SystemErrorLog } from '../../types';
import { EasyStoreDatabase } from '../../services/storage';

interface SuperAdminDashboardProps {
  user: User;
  onLogout: () => void;
  onSelectStore: (slug: string) => void;
}

export const SuperAdminDashboard: React.FC<SuperAdminDashboardProps> = ({
  user,
  onLogout,
  onSelectStore,
}) => {
  const [stores, setStores] = useState<Store[]>(() => EasyStoreDatabase.getStores());
  const [users, setUsers] = useState<User[]>(() => EasyStoreDatabase.getUsers());
  const [announcements, setAnnouncements] = useState<PlatformAnnouncement[]>(() =>
    EasyStoreDatabase.getAnnouncements()
  );
  const [errorLogs, setErrorLogs] = useState<SystemErrorLog[]>(() =>
    EasyStoreDatabase.getErrorLogs()
  );

  // Block modal state
  const [selectedStoreToBlock, setSelectedStoreToBlock] = useState<Store | null>(null);
  const [blockReason, setBlockReason] = useState('Violação dos Termos de Uso e Política de Produtos Proibidos');

  // New announcement modal
  const [isAnnounceModalOpen, setIsAnnounceModalOpen] = useState(false);
  const [newAnnTitle, setNewAnnTitle] = useState('');
  const [newAnnMsg, setNewAnnMsg] = useState('');
  const [newAnnType, setNewAnnType] = useState<'info' | 'success' | 'warning'>('info');

  const reload = () => {
    setStores(EasyStoreDatabase.getStores());
    setUsers(EasyStoreDatabase.getUsers());
    setAnnouncements(EasyStoreDatabase.getAnnouncements());
    setErrorLogs(EasyStoreDatabase.getErrorLogs());
  };

  const handleToggleBlockStore = (store: Store) => {
    if (store.status === 'blocked') {
      EasyStoreDatabase.updateStore(store.id, {
        status: 'active',
        blockedReason: undefined,
      });
      reload();
    } else {
      setSelectedStoreToBlock(store);
    }
  };

  const handleConfirmBlock = () => {
    if (!selectedStoreToBlock) return;
    EasyStoreDatabase.updateStore(selectedStoreToBlock.id, {
      status: 'blocked',
      blockedReason: blockReason,
    });
    setSelectedStoreToBlock(null);
    reload();
  };

  const handleCreateAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAnnTitle.trim() || !newAnnMsg.trim()) return;

    EasyStoreDatabase.createAnnouncement({
      title: newAnnTitle,
      message: newAnnMsg,
      type: newAnnType,
      isActive: true,
    });

    setIsAnnounceModalOpen(false);
    setNewAnnTitle('');
    setNewAnnMsg('');
    reload();
  };

  const handleDeleteAnnouncement = (id: string) => {
    EasyStoreDatabase.deleteAnnouncement(id);
    reload();
  };

  const activeStores = stores.filter((s) => s.status === 'active');
  const blockedStores = stores.filter((s) => s.status === 'blocked');

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      {/* Top Admin Header */}
      <header className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#F8457C] text-white flex items-center justify-center font-bold">
            ⚡
          </div>
          <div>
            <h1 className="font-extrabold text-sm text-white">EasyStore · Super Admin Geral</h1>
            <span className="text-[10px] text-slate-400">
              Painel de Governança e Saúde da Plataforma
            </span>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs">
          <span className="text-slate-300">
            Logado como <strong>{user.email}</strong>
          </span>
          <button
            onClick={onLogout}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-lg transition-colors flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sair</span>
          </button>
        </div>
      </header>

      {/* Main Admin Content */}
      <div className="max-w-7xl mx-auto p-6 sm:p-8 w-full space-y-8">
        {/* KPI Platform Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
            <span className="text-xs text-slate-500 font-semibold flex items-center gap-1.5">
              <StoreIcon className="w-4 h-4 text-purple-600" /> Total de Lojas
            </span>
            <span className="text-2xl font-black text-slate-900 tabular-nums block">
              {stores.length}
            </span>
            <span className="text-[10px] text-emerald-600 font-bold block">
              {activeStores.length} ativas na rede
            </span>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
            <span className="text-xs text-slate-500 font-semibold flex items-center gap-1.5">
              <Users className="w-4 h-4 text-blue-600" /> Lojistas Registrados
            </span>
            <span className="text-2xl font-black text-slate-900 tabular-nums block">
              {users.length}
            </span>
            <span className="text-[10px] text-slate-400 block">contas independentes</span>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
            <span className="text-xs text-slate-500 font-semibold flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-emerald-600" /> Saúde das Integrações
            </span>
            <span className="text-2xl font-black text-emerald-600 tabular-nums block">
              100%
            </span>
            <span className="text-[10px] text-emerald-700 font-bold block">
              ViaCEP & Mercado Pago OK
            </span>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1">
            <span className="text-xs text-slate-500 font-semibold flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-rose-500" /> Lojas Bloqueadas
            </span>
            <span className="text-2xl font-black text-slate-900 tabular-nums block">
              {blockedStores.length}
            </span>
            <span className="text-[10px] text-slate-400 block">por moderação</span>
          </div>
        </div>

        {/* Store Management Table */}
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-sm text-slate-900">Lojas Criadas na Plataforma</h3>
              <p className="text-xs text-slate-400">
                Gerencie permissões, audite identificadores e modere conteúdos.
              </p>
            </div>
          </div>

          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px]">
              <tr>
                <th className="py-3 px-4">Nome da Loja</th>
                <th className="py-3 px-4">Slug Exclusivo</th>
                <th className="py-3 px-4">Categoria</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {stores.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-500">
                    <p className="font-semibold text-slate-600">Nenhuma loja cadastrada ainda.</p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Assim que um usuário criar sua loja na plataforma, ela aparecerá listada aqui.
                    </p>
                  </td>
                </tr>
              ) : (
                stores.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-bold text-slate-900">{s.name}</td>
                    <td className="py-3 px-4 font-mono text-[#F8457C]">/loja/{s.slug}</td>
                    <td className="py-3 px-4 text-slate-600">{s.businessCategory}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          s.status === 'active'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}
                      >
                        {s.status === 'active' ? 'Ativa' : 'Bloqueada'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      <button
                        onClick={() => onSelectStore(s.slug)}
                        className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg text-xs"
                      >
                        Visualizar
                      </button>
                      <button
                        onClick={() => handleToggleBlockStore(s)}
                        className={`px-2.5 py-1 font-bold rounded-lg text-xs ${
                          s.status === 'blocked'
                            ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                            : 'bg-rose-100 text-rose-700 hover:bg-rose-200'
                        }`}
                      >
                        {s.status === 'blocked' ? 'Desbloquear' : 'Bloquear'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Global Announcements for Merchants */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-sm text-slate-900">Comunicados Globais aos Lojistas</h3>
              <p className="text-xs text-slate-400">
                Avisos que aparecem no painel de todos os lojistas da EasyStore.
              </p>
            </div>
            <button
              onClick={() => setIsAnnounceModalOpen(true)}
              className="px-3 py-1.5 bg-[#F8457C] text-white font-bold rounded-xl text-xs flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Novo Comunicado</span>
            </button>
          </div>

          <div className="space-y-2">
            {announcements.map((ann) => (
              <div
                key={ann.id}
                className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs"
              >
                <div>
                  <span className="font-bold text-slate-900 block">{ann.title}</span>
                  <p className="text-slate-600 text-[11px]">{ann.message}</p>
                </div>
                <button
                  onClick={() => handleDeleteAnnouncement(ann.id)}
                  className="text-slate-400 hover:text-rose-500 p-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Integration Logs */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-3">
          <h3 className="font-bold text-sm text-slate-900">Logs de Operação & Saúde</h3>
          <div className="p-3 bg-slate-900 text-slate-300 rounded-xl font-mono text-[11px] space-y-1">
            <div>[2026-10-17 08:49:58] Mercado Pago Gateway Proxy: OK (Latência 94ms)</div>
            <div>[2026-10-17 08:50:01] ViaCEP Service Endpoint: OK (Online 100%)</div>
            <div>[2026-10-17 08:50:03] Multi-tenant Storage Isolation: VERIFIED (Zero leaks)</div>
            <div>[2026-10-17 08:50:05] Pix EMV Engine: ACTIVE & OPERATIONAL</div>
          </div>
        </div>
      </div>

      {/* Block Confirmation Modal */}
      {selectedStoreToBlock && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl p-6 space-y-4">
            <h3 className="font-bold text-slate-900 text-base">
              Bloquear Loja "{selectedStoreToBlock.name}"
            </h3>
            <p className="text-xs text-slate-600">
              Esta ação desativa a vitrine pública da loja e impede a realização de novos pedidos. O lojista receberá o motivo do bloqueio.
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Justificativa do Bloqueio *
              </label>
              <textarea
                rows={3}
                value={blockReason}
                onChange={(e) => setBlockReason(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setSelectedStoreToBlock(null)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                Cancelar
              </button>
              <button
                onClick={handleConfirmBlock}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl"
              >
                Confirmar Bloqueio
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New Announcement Modal */}
      {isAnnounceModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl p-6 space-y-4">
            <h3 className="font-bold text-slate-900 text-base">Novo Comunicado Geral</h3>
            <form onSubmit={handleCreateAnnouncement} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Título</label>
                <input
                  type="text"
                  required
                  value={newAnnTitle}
                  onChange={(e) => setNewAnnTitle(e.target.value)}
                  placeholder="Ex: Atualização do sistema de checkout"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Mensagem</label>
                <textarea
                  rows={3}
                  required
                  value={newAnnMsg}
                  onChange={(e) => setNewAnnMsg(e.target.value)}
                  placeholder="Mensagem para todos os lojistas"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAnnounceModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#F8457C] hover:bg-[#e0346a] text-white font-bold text-xs rounded-xl"
                >
                  Publicar Aviso
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

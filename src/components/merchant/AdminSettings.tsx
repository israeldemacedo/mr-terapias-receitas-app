import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  User,
  Mail,
  Lock,
  KeyRound,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  UserCheck,
  ShieldAlert,
} from 'lucide-react';
import { AuthService } from '../../services/authService';

export const AdminSettings: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<{
    id: string;
    name: string;
    email: string;
    role: string;
    createdAt: string;
    updatedAt: string;
  } | null>(null);

  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // 1. Name change
  const [name, setName] = useState('');
  const [savingName, setSavingName] = useState(false);

  // 2. Email change
  const [newEmail, setNewEmail] = useState('');
  const [emailCurrentPassword, setEmailCurrentPassword] = useState('');
  const [emailCode, setEmailCode] = useState('');
  const [emailStep, setEmailStep] = useState<1 | 2>(1);
  const [requestingEmailCode, setRequestingEmailCode] = useState(false);
  const [confirmingEmail, setConfirmingEmail] = useState(false);

  // 3. Password change
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  // 4. Transfer admin
  const [transferStep, setTransferStep] = useState<1 | 2>(1);
  const [transferCurrentPassword, setTransferCurrentPassword] = useState('');
  const [targetAdminName, setTargetAdminName] = useState('');
  const [targetAdminEmail, setTargetAdminEmail] = useState('');
  const [transferCode, setTransferCode] = useState('');
  const [targetAdminPassword, setTargetAdminPassword] = useState('');
  const [targetAdminPasswordConfirm, setTargetAdminPasswordConfirm] = useState('');
  const [requestingTransfer, setRequestingTransfer] = useState(false);
  const [confirmingTransfer, setConfirmingTransfer] = useState(false);

  const loadProfile = async () => {
    setLoading(true);
    try {
      const data = await AuthService.getAdminProfile();
      setProfile(data);
      setName(data.name || '');
    } catch (err: any) {
      console.error('Error fetching admin profile:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const handleUpdateName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setMessage(null);
    setSavingName(true);
    try {
      const res = await AuthService.updateName(name.trim());
      setMessage({ type: 'success', text: res.message || 'Nome atualizado com sucesso!' });
      await loadProfile();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Erro ao atualizar nome.' });
    } finally {
      setSavingName(false);
    }
  };

  const handleRequestEmailChange = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = newEmail.toLowerCase().trim();
    if (!cleanEmail || !emailCurrentPassword) {
      setMessage({ type: 'error', text: 'Informe sua senha atual e o novo e-mail.' });
      return;
    }

    setMessage(null);
    setRequestingEmailCode(true);
    try {
      const res = await AuthService.requestEmailChange({
        currentPassword: emailCurrentPassword,
        newEmail: cleanEmail,
      });
      setEmailStep(2);
      setMessage({
        type: 'success',
        text: res.message || `Código de confirmação de 6 dígitos enviado para ${cleanEmail}. Válido por 10 minutos.`,
      });
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Erro ao solicitar alteração de e-mail.' });
    } finally {
      setRequestingEmailCode(false);
    }
  };

  const handleConfirmEmailChange = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = newEmail.toLowerCase().trim();
    const cleanCode = emailCode.trim();

    if (!cleanCode) {
      setMessage({ type: 'error', text: 'Digite o código de 6 dígitos recebido por e-mail.' });
      return;
    }

    setMessage(null);
    setConfirmingEmail(true);
    try {
      const res = await AuthService.confirmEmailChange({
        newEmail: cleanEmail,
        code: cleanCode,
      });
      setMessage({ type: 'success', text: res.message || 'E-mail atualizado com sucesso!' });
      setEmailStep(1);
      setNewEmail('');
      setEmailCurrentPassword('');
      setEmailCode('');
      await loadProfile();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Código de confirmação incorreto ou expirado.' });
    } finally {
      setConfirmingEmail(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword || !newPassword) {
      setMessage({ type: 'error', text: 'Informe a senha atual e a nova senha.' });
      return;
    }

    if (newPassword.length < 6) {
      setMessage({ type: 'error', text: 'A nova senha deve ter no mínimo 6 caracteres.' });
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setMessage({ type: 'error', text: 'A confirmação de senha não confere.' });
      return;
    }

    setMessage(null);
    setSavingPassword(true);
    try {
      const res = await AuthService.changePassword({
        currentPassword,
        newPassword,
        confirmNewPassword,
      });
      setMessage({ type: 'success', text: res.message || 'Senha alterada com sucesso!' });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Erro ao alterar senha. Verifique sua senha atual.' });
    } finally {
      setSavingPassword(false);
    }
  };

  const handleRequestTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferCurrentPassword || !targetAdminEmail || !targetAdminName) {
      setMessage({ type: 'error', text: 'Preencha todos os campos para iniciar a transferência.' });
      return;
    }

    setMessage(null);
    setRequestingTransfer(true);
    try {
      const res = await AuthService.requestTransfer({
        currentPassword: transferCurrentPassword,
        newAdminEmail: targetAdminEmail.toLowerCase().trim(),
        newAdminName: targetAdminName.trim(),
      });
      setTransferStep(2);
      setMessage({
        type: 'success',
        text: res.message || `Código de autorização enviado para ${targetAdminEmail}. Válido por 10 minutos.`,
      });
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Erro ao iniciar transferência.' });
    } finally {
      setRequestingTransfer(false);
    }
  };

  const handleConfirmTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferCode.trim() || !targetAdminPassword) {
      setMessage({ type: 'error', text: 'Digite o código de autorização e a senha do novo administrador.' });
      return;
    }

    if (targetAdminPassword.length < 6) {
      setMessage({ type: 'error', text: 'A nova senha deve ter no mínimo 6 caracteres.' });
      return;
    }

    if (targetAdminPassword !== targetAdminPasswordConfirm) {
      setMessage({ type: 'error', text: 'A confirmação da nova senha não confere.' });
      return;
    }

    setMessage(null);
    setConfirmingTransfer(true);
    try {
      const res = await AuthService.confirmTransfer({
        newAdminEmail: targetAdminEmail.toLowerCase().trim(),
        code: transferCode.trim(),
        newAdminPassword: targetAdminPassword.trim(),
      });
      setMessage({
        type: 'success',
        text: 'Transferência de titularidade concluída com sucesso! Redirecionando para a nova sessão...',
      });
      setTimeout(() => {
        window.location.reload();
      }, 1500);
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Código de autorização inválido ou expirado.' });
    } finally {
      setConfirmingTransfer(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
        <RefreshCw className="w-4 h-4 animate-spin text-[#F8457C]" />
        <span>Carregando dados do administrador...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Notifications */}
      {message && (
        <div
          className={`p-4 rounded-2xl border text-xs flex items-center gap-2.5 animate-in fade-in ${
            message.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {message.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span className="font-medium leading-relaxed">{message.text}</span>
        </div>
      )}

      {/* Overview Card */}
      <div className="p-5 bg-gradient-to-r from-[#FFF5F8] via-[#FCE7EF]/60 to-[#FFF5F8] border border-[#FCE7EF] rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[#F8457C] text-white flex items-center justify-center shadow-sm">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-sm text-slate-900">{profile?.name || 'Administrador'}</h3>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                Administrador Principal
              </span>
            </div>
            <p className="text-xs text-slate-600 font-mono mt-0.5">{profile?.email}</p>
            <span className="text-[10px] text-slate-400 mt-0.5 block">
              Cadastrado em {profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString('pt-BR') : '—'}
            </span>
          </div>
        </div>
      </div>

      {/* Grid: Name & Password */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Alterar Nome */}
        <div className="p-5 bg-white border border-slate-200 rounded-2xl space-y-4 shadow-2xs">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-[#F8457C]" />
            <h4 className="font-bold text-xs text-slate-900 uppercase tracking-wider">
              Nome do Administrador
            </h4>
          </div>
          <p className="text-xs text-slate-500">
            Atualize o nome de identificação exibido no painel de controle e nos registros de auditoria.
          </p>

          <form onSubmit={handleUpdateName} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nome Completo</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Seu Nome"
                className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={savingName}
              className="py-2 px-4 bg-[#F8457C] hover:bg-[#e0346a] text-white font-bold text-xs rounded-xl shadow-xs transition-all disabled:opacity-50"
            >
              {savingName ? 'Salvando...' : 'Salvar Alteração de Nome'}
            </button>
          </form>
        </div>

        {/* Alterar Senha */}
        <div className="p-5 bg-white border border-slate-200 rounded-2xl space-y-4 shadow-2xs">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-[#F8457C]" />
            <h4 className="font-bold text-xs text-slate-900 uppercase tracking-wider">
              Alterar Senha de Acesso
            </h4>
          </div>
          <p className="text-xs text-slate-500">
            Requer autenticação recente com a senha atual. Criptografia PBKDF2 com salt seguro.
          </p>

          <form onSubmit={handleChangePassword} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Senha Atual *</label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Digite sua senha atual"
                className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nova Senha *</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Confirmar Senha *</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  placeholder="Repita a nova senha"
                  className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={savingPassword}
              className="py-2 px-4 bg-[#F8457C] hover:bg-[#e0346a] text-white font-bold text-xs rounded-xl shadow-xs transition-all disabled:opacity-50"
            >
              {savingPassword ? 'Atualizando...' : 'Atualizar Senha com Segurança'}
            </button>
          </form>
        </div>
      </div>

      {/* Alterar E-mail de Acesso (Minha Conta -> Alterar E-mail) */}
      <div id="alterar-email" className="p-5 bg-white border border-slate-200 rounded-2xl space-y-4 shadow-2xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Mail className="w-4 h-4 text-[#F8457C]" />
            <h4 className="font-bold text-xs text-slate-900 uppercase tracking-wider">
              Minha Conta · Alterar E-mail de Acesso
            </h4>
          </div>
          <span className="text-[10px] font-bold text-[#F8457C] bg-[#FFF5F8] px-2.5 py-0.5 rounded-full border border-[#FCE7EF]">
            Confirmação no novo e-mail
          </span>
        </div>
        <p className="text-xs text-slate-500 leading-relaxed">
          Para garantir a posse do novo endereço, um <strong>código de verificação de 6 dígitos</strong> (válido por 10 minutos) será enviado ao novo e-mail. A alteração só é concluída após a validação do código com a sua senha atual.
        </p>

        {emailStep === 1 ? (
          <form onSubmit={handleRequestEmailChange} className="space-y-3 max-w-xl">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">E-mail Atual</label>
              <input
                type="text"
                disabled
                value={profile?.email || ''}
                className="w-full px-3.5 py-2 text-xs bg-slate-100 border border-slate-200 rounded-xl font-mono text-slate-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Novo E-mail de Acesso *</label>
              <input
                type="email"
                required
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="novo.email@exemplo.com.br"
                className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Sua Senha Atual (confirmação de segurança) *
              </label>
              <input
                type="password"
                required
                value={emailCurrentPassword}
                onChange={(e) => setEmailCurrentPassword(e.target.value)}
                placeholder="Digite sua senha atual"
                className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={requestingEmailCode}
              className="py-2.5 px-4 bg-[#F8457C] hover:bg-[#e0346a] text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center gap-1.5 disabled:opacity-50"
            >
              <span>{requestingEmailCode ? 'Enviando Código...' : 'Enviar Código para o Novo E-mail'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </form>
        ) : (
          <form onSubmit={handleConfirmEmailChange} className="space-y-3 max-w-md p-4 bg-[#FFF5F8] border border-[#FCE7EF] rounded-2xl animate-in fade-in">
            <span className="font-bold text-xs text-[#1F2937] block">
              Confirmação de Posse do E-mail ({newEmail})
            </span>
            <p className="text-[11px] text-[#6B7280]">
              Digite o código de 6 dígitos enviado para <strong>{newEmail}</strong>. Válido por 10 minutos.
            </p>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Código de 6 dígitos *
              </label>
              <input
                type="text"
                required
                maxLength={6}
                value={emailCode}
                onChange={(e) => setEmailCode(e.target.value.replace(/\D/g, ''))}
                placeholder="000000"
                className="w-full px-3.5 py-2 text-center font-mono font-black text-base tracking-widest bg-white border border-slate-200 rounded-xl focus:border-[#F8457C] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="submit"
                disabled={confirmingEmail}
                className="flex-1 py-2 px-4 bg-[#F8457C] hover:bg-[#e0346a] text-white font-bold text-xs rounded-xl shadow-xs transition-all disabled:opacity-50"
              >
                {confirmingEmail ? 'Confirmando...' : 'Confirmar Novo E-mail'}
              </button>
              <button
                type="button"
                onClick={() => setEmailStep(1)}
                className="py-2 px-3 bg-white border border-slate-200 text-slate-600 hover:text-slate-900 font-semibold text-xs rounded-xl"
              >
                Cancelar
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Transferência do Administrador Principal */}
      <div className="p-5 bg-white border border-amber-200/80 rounded-2xl space-y-4 shadow-2xs">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-amber-600" />
          <h4 className="font-bold text-xs text-amber-950 uppercase tracking-wider">
            Transferir Função de Administrador Principal
          </h4>
        </div>

        <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 leading-relaxed space-y-1">
          <span className="font-bold block flex items-center gap-1.5 text-amber-950">
            ⚠️ Atenção: Procedimento Sensível de Segurança
          </span>
          <p>
            Esta ação transferirá a administração da loja MR Terapias para outra pessoa de sua confiança.
            Um código de autorização será enviado ao e-mail do destinatário.
            <strong> O seu acesso como administrador atual só será revogado após a confirmação definitiva da transferência.</strong>
          </p>
        </div>

        {transferStep === 1 ? (
          <form onSubmit={handleRequestTransfer} className="space-y-3 max-w-xl">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nome do Novo Administrador *
              </label>
              <input
                type="text"
                required
                value={targetAdminName}
                onChange={(e) => setTargetAdminName(e.target.value)}
                placeholder="Ex: Nome da pessoa que assumirá"
                className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                E-mail do Novo Administrador *
              </label>
              <input
                type="email"
                required
                value={targetAdminEmail}
                onChange={(e) => setTargetAdminEmail(e.target.value)}
                placeholder="novo.titular@exemplo.com.br"
                className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Sua Senha Atual (autorização do titular atual) *
              </label>
              <input
                type="password"
                required
                value={transferCurrentPassword}
                onChange={(e) => setTransferCurrentPassword(e.target.value)}
                placeholder="Digite sua senha atual de administrador"
                className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={requestingTransfer}
              className="py-2.5 px-4 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center gap-1.5 disabled:opacity-50"
            >
              <span>{requestingTransfer ? 'Enviando Autorização...' : 'Enviar Código de Autorização para o Novo Titular'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </form>
        ) : (
          <form onSubmit={handleConfirmTransfer} className="space-y-3 max-w-md p-4 bg-amber-50/70 border border-amber-300 rounded-2xl animate-in fade-in">
            <span className="font-bold text-xs text-amber-950 block">
              Confirmar Transferência para {targetAdminName} ({targetAdminEmail})
            </span>
            <p className="text-[11px] text-amber-800 leading-relaxed">
              Digite o código de 6 dígitos enviado para <strong>{targetAdminEmail}</strong> e crie a senha pessoal do novo titular.
            </p>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Código de Autorização (6 dígitos) *
              </label>
              <input
                type="text"
                required
                maxLength={6}
                value={transferCode}
                onChange={(e) => setTransferCode(e.target.value.replace(/\D/g, ''))}
                placeholder="000000"
                className="w-full px-3.5 py-2 text-center font-mono font-black text-base tracking-widest bg-white border border-slate-200 rounded-xl focus:border-[#F8457C] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Senha Inicial do Novo Administrador *
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={targetAdminPassword}
                onChange={(e) => setTargetAdminPassword(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                className="w-full px-3.5 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:border-[#F8457C] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Confirmar Senha do Novo Administrador *
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={targetAdminPasswordConfirm}
                onChange={(e) => setTargetAdminPasswordConfirm(e.target.value)}
                placeholder="Repita a nova senha"
                className="w-full px-3.5 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:border-[#F8457C] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="submit"
                disabled={confirmingTransfer}
                className="flex-1 py-2 px-4 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all disabled:opacity-50"
              >
                {confirmingTransfer ? 'Concluindo Transferência...' : 'Confirmar e Transferir Titularidade'}
              </button>
              <button
                type="button"
                onClick={() => setTransferStep(1)}
                className="py-2 px-3 bg-white border border-slate-200 text-slate-600 hover:text-slate-900 font-semibold text-xs rounded-xl"
              >
                Cancelar
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

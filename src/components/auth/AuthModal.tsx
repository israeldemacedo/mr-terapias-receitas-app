import React, { useState, useEffect } from 'react';
import { X, Lock, Mail, CheckCircle2, ArrowRight, ShieldCheck, KeyRound, UserCheck, AlertCircle } from 'lucide-react';
import { AuthService } from '../../services/authService';
import { EasyStoreDatabase } from '../../services/storage';

interface AuthModalProps {
  isOpen: boolean;
  initialMode?: 'login' | 'setup' | 'forgot';
  onClose: () => void;
  onSuccess: (user: any, store?: any) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  initialMode = 'login',
  onClose,
  onSuccess,
}) => {
  const [mode, setMode] = useState<'login' | 'setup' | 'forgot'>(initialMode);
  const [hasAdmin, setHasAdmin] = useState<boolean>(true);
  const [checkingStatus, setCheckingStatus] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Form fields (start strictly empty without mock pre-fill or example placeholders)
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Password reset step
  const [resetStep, setResetStep] = useState<1 | 2>(1);
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resendAttempts, setResendAttempts] = useState(0);

  // Resend cooldown timer effect
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const interval = setInterval(() => {
      setResendCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [resendCooldown]);

  // Check auth status on open
  useEffect(() => {
    if (!isOpen) return;

    setError(null);
    setSuccessMessage(null);
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    setResetCode('');
    setNewPassword('');
    setConfirmNewPassword('');
    setResetStep(1);

    let isMounted = true;
    setCheckingStatus(true);

    AuthService.getStatus()
      .then((status) => {
        if (!isMounted) return;
        setHasAdmin(status.hasAdmin);
        if (!status.hasAdmin) {
          // If no admin exists yet, prepare setup mode
          if (initialMode === 'setup') {
            setMode('setup');
          } else {
            setMode('login');
          }
        } else {
          setMode(initialMode === 'setup' ? 'login' : initialMode);
        }
      })
      .catch((err) => {
        console.error('Error checking auth status:', err);
      })
      .finally(() => {
        if (isMounted) setCheckingStatus(false);
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, initialMode]);

  if (!isOpen) return null;

  // Handle Standard Login
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const cleanEmail = email.toLowerCase().trim();
    const cleanPassword = password.trim();

    if (!cleanEmail || !cleanPassword) {
      setError('Informe o e-mail e a senha do administrador.');
      setLoading(false);
      return;
    }

    try {
      const res = await AuthService.login(cleanEmail, cleanPassword);
      setSuccessMessage('Acesso autorizado! Carregando painel...');
      const store = EasyStoreDatabase.getPrimaryStore();
      setTimeout(() => {
        onSuccess(res.user, store);
      }, 400);
    } catch (err: any) {
      setError(err.message || 'Credenciais inválidas. Verifique seu e-mail e senha.');
    } finally {
      setLoading(false);
    }
  };

  // Handle Initial Admin Setup (Configurar Meu Acesso)
  const handleSetupAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanEmail = email.toLowerCase().trim();
    const cleanPassword = password.trim();
    const cleanConfirm = confirmPassword.trim();

    if (!cleanEmail || !cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      setError('Informe um endereço de e-mail válido.');
      return;
    }

    if (!cleanPassword || cleanPassword.length < 6) {
      setError('A senha deve conter no mínimo 6 caracteres.');
      return;
    }

    if (cleanPassword !== cleanConfirm) {
      setError('As senhas digitadas não coincidem. Verifique e tente novamente.');
      return;
    }

    setLoading(true);

    try {
      const res = await AuthService.setupAdmin({
        email: cleanEmail,
        password: cleanPassword,
        name: 'Administrador MR Terapias',
      });

      setHasAdmin(true);
      setSuccessMessage('Cadastro realizado com sucesso! Acessando painel...');

      const store = EasyStoreDatabase.getPrimaryStore();
      setTimeout(() => {
        onSuccess(res.user, store);
      }, 500);
    } catch (err: any) {
      setError(err.message || 'Erro ao salvar cadastro do administrador.');
    } finally {
      setLoading(false);
    }
  };

  // Handle Request Password Reset Code
  const handleRequestResetCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanEmail = email.toLowerCase().trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Informe o e-mail cadastrado.');
      return;
    }

    setLoading(true);
    try {
      const res = await AuthService.forgotPassword(cleanEmail);
      setResetStep(2);
      setResendCooldown(60);
      setResendAttempts(1);
      setSuccessMessage(
        res.message ||
          'Se o e-mail estiver cadastrado, as instruções e o código de 6 dígitos foram enviados para sua caixa de entrada.'
      );
    } catch (err: any) {
      setError(err.message || 'Erro ao processar recuperação.');
    } finally {
      setLoading(false);
    }
  };

  // Reenviar Código com limite e cooldown
  const handleResendCode = async () => {
    if (resendCooldown > 0 || resendAttempts >= 3 || loading) return;
    setError(null);
    setLoading(true);
    const cleanEmail = email.toLowerCase().trim();
    try {
      const res = await AuthService.forgotPassword(cleanEmail);
      setResendAttempts((prev) => prev + 1);
      setResendCooldown(60);
      setSuccessMessage(
        res.message ||
          'Um novo código de 6 dígitos foi enviado ao seu e-mail (válido por 10 minutos).'
      );
    } catch (err: any) {
      setError(err.message || 'Erro ao reenviar código.');
    } finally {
      setLoading(false);
    }
  };

  // Handle Reset Password with Code
  const handleConfirmResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanEmail = email.toLowerCase().trim();
    const cleanCode = resetCode.trim();
    const cleanNewPassword = newPassword.trim();
    const cleanConfirm = confirmNewPassword.trim();

    if (!cleanCode) {
      setError('Digite o código de verificação de 6 dígitos recebido por e-mail.');
      return;
    }

    if (!cleanNewPassword || cleanNewPassword.length < 6) {
      setError('A nova senha deve ter no mínimo 6 caracteres.');
      return;
    }

    if (cleanNewPassword !== cleanConfirm) {
      setError('As senhas digitadas não coincidem.');
      return;
    }

    setLoading(true);

    try {
      const res = await AuthService.resetPassword({
        email: cleanEmail,
        code: cleanCode,
        newPassword: cleanNewPassword,
        confirmPassword: cleanConfirm,
      });

      setSuccessMessage('Senha redefinida com sucesso! Acessando painel...');
      const store = EasyStoreDatabase.getPrimaryStore();
      setTimeout(() => {
        onSuccess(res.user, store);
      }, 500);
    } catch (err: any) {
      setError(err.message || 'Código inválido ou expirado.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-[#FCE7EF] overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#FFF5F8] via-[#FCE7EF] to-[#FFF5F8] px-6 py-5 border-b border-[#FCE7EF] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#F8457C] text-white flex items-center justify-center shadow-sm">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-[#1F2937] text-base leading-tight">
                {mode === 'setup'
                  ? 'Configurar Meu Acesso'
                  : mode === 'forgot'
                    ? 'Recuperar Senha'
                    : 'Acesso Administrativo'}
              </h3>
              <p className="text-xs text-[#6B7280]">MR Terapias · Painel Privado</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#6B7280] hover:bg-white/80 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <div className="p-6 overflow-y-auto space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2 animate-in fade-in">
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {successMessage && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl flex items-center gap-2 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          {/* 1. STANDARD LOGIN MODE */}
          {mode === 'login' && (
            <div className="space-y-4">
              {/* Optional initial setup prompt (ONLY shown if no admin is configured yet) */}
              {!checkingStatus && !hasAdmin && (
                <div className="p-4 bg-[#FFF5F8] border border-[#FCE7EF] rounded-2xl space-y-2 text-center animate-in fade-in">
                  <div className="w-8 h-8 rounded-full bg-[#FCE7EF] text-[#F8457C] flex items-center justify-center mx-auto">
                    <UserCheck className="w-4 h-4" />
                  </div>
                  <span className="font-bold text-xs text-[#1F2937] block">
                    Primeiro Acesso ao Sistema
                  </span>
                  <p className="text-[11px] text-[#6B7280] leading-relaxed">
                    Nenhum administrador configurado ainda. Cadastre seu e-mail e crie sua senha pessoal para gerenciar a MR Terapias.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('setup');
                      setError(null);
                    }}
                    className="w-full py-2.5 px-4 bg-[#F8457C] hover:bg-[#e0346a] text-white font-bold rounded-xl text-xs transition-all shadow-sm flex items-center justify-center gap-1.5"
                  >
                    <span>Configurar Meu Acesso</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#1F2937] mb-1">
                    E-mail
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder=""
                      autoComplete="email"
                      className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#F3F4F6] border border-transparent rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none transition-all"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-[#1F2937]">Senha</label>
                    <button
                      type="button"
                      onClick={() => {
                        setMode('forgot');
                        setError(null);
                        setSuccessMessage(null);
                      }}
                      className="text-[11px] text-[#F8457C] hover:underline font-medium"
                    >
                      Esqueceu sua senha?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder=""
                      autoComplete="current-password"
                      className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#F3F4F6] border border-transparent rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none transition-all"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 px-4 bg-[#F8457C] hover:bg-[#e0346a] text-white font-bold rounded-2xl shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 text-sm disabled:opacity-50"
                >
                  {loading ? 'Entrando...' : 'Entrar'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </div>
          )}

          {/* 2. INITIAL SECURE ADMIN SETUP MODE */}
          {mode === 'setup' && (
            <form onSubmit={handleSetupAdmin} className="space-y-4 animate-in fade-in">
              <div className="p-3 bg-[#FFF5F8] border border-[#FCE7EF] rounded-xl text-xs text-[#6B7280] space-y-1">
                <span className="font-bold text-[#F8457C] block">Cadastro Seguro de Administrador</span>
                <p>
                  Defina o seu e-mail e crie sua senha de acesso. A senha será criptografada com salt criptográfico e hash seguro.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1F2937] mb-1">
                  Seu E-mail *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder=""
                    autoComplete="email"
                    className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#F3F4F6] border border-transparent rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1F2937] mb-1">
                  Criar Senha (mínimo 6 caracteres) *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder=""
                    autoComplete="new-password"
                    className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#F3F4F6] border border-transparent rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1F2937] mb-1">
                  Confirmar Senha *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder=""
                    autoComplete="new-password"
                    className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#F3F4F6] border border-transparent rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none transition-all"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 bg-[#F8457C] hover:bg-[#e0346a] text-white font-bold rounded-2xl shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 text-sm disabled:opacity-50"
              >
                {loading ? 'Salvando Cadastro...' : 'Salvar Cadastro e Entrar'}
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                  }}
                  className="text-xs font-semibold text-[#6B7280] hover:text-[#F8457C] transition-colors"
                >
                  Voltar para tela de login
                </button>
              </div>
            </form>
          )}

          {/* 3. PASSWORD RECOVERY MODE */}
          {mode === 'forgot' && (
            <div className="space-y-4 animate-in fade-in">
              {resetStep === 1 ? (
                <form onSubmit={handleRequestResetCode} className="space-y-4">
                  <p className="text-xs text-[#6B7280] leading-relaxed">
                    Informe o e-mail de administrador cadastrado para receber o código seguro de recuperação de senha.
                  </p>
                  <div>
                    <label className="block text-xs font-semibold text-[#1F2937] mb-1">E-mail</label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder=""
                        className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#F3F4F6] border border-transparent rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none transition-all"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 px-4 bg-[#F8457C] hover:bg-[#e0346a] text-white font-bold rounded-2xl text-sm transition-all shadow-xs disabled:opacity-50"
                  >
                    {loading ? 'Gerando Código...' : 'Enviar Código de Recuperação'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleConfirmResetPassword} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#1F2937] mb-1">
                      Código de Recuperação (6 dígitos) *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={6}
                      value={resetCode}
                      onChange={(e) => setResetCode(e.target.value.replace(/\D/g, ''))}
                      placeholder="000000"
                      className="w-full px-3.5 py-2 text-sm bg-[#F3F4F6] border border-transparent rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none font-mono text-center tracking-widest font-black text-lg"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#1F2937] mb-1">
                      Nova Senha *
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder=""
                      className="w-full px-3.5 py-2.5 text-sm bg-[#F3F4F6] border border-transparent rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#1F2937] mb-1">
                      Confirmar Nova Senha *
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      placeholder=""
                      className="w-full px-3.5 py-2.5 text-sm bg-[#F3F4F6] border border-transparent rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none"
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1">
                    <button
                      type="button"
                      onClick={handleResendCode}
                      disabled={loading || resendCooldown > 0 || resendAttempts >= 3}
                      className="font-bold text-[#F8457C] hover:underline disabled:opacity-40 disabled:no-underline flex items-center gap-1"
                    >
                      {resendCooldown > 0
                        ? `Reenviar Código (${resendCooldown}s)`
                        : resendAttempts >= 3
                        ? 'Limite de reenvios atingido'
                        : 'Reenviar Código'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setResetStep(1);
                        setResetCode('');
                        setError(null);
                      }}
                      className="text-slate-500 hover:text-slate-700 text-[11px]"
                    >
                      Alterar e-mail
                    </button>
                  </div>

                  <span className="text-[11px] text-[#6B7280] block text-center">
                    O código possui 6 dígitos, validade de 10 minutos e uso único.
                  </span>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 px-4 bg-[#F8457C] hover:bg-[#e0346a] text-white font-bold rounded-2xl text-sm transition-all shadow-xs disabled:opacity-50"
                  >
                    {loading ? 'Redefinindo...' : 'Redefinir Senha e Entrar'}
                  </button>
                </form>
              )}

              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                    setSuccessMessage(null);
                  }}
                  className="text-xs font-semibold text-[#F8457C] hover:underline"
                >
                  Voltar para login
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

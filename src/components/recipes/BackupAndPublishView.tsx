import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  Upload,
  FileArchive,
  Check,
  AlertCircle,
  BookOpen,
  Smartphone,
  Cloud,
  CloudOff,
  LogIn,
  LogOut,
  RefreshCw,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { RecipeDatabase } from '../../services/recipeStorage';
import {
  CloudSyncStatus,
  FirebaseSyncService,
  parseFirebaseConfigInput,
} from '../../services/firebaseSync';
import { downloadCompleteSourceZip } from '../../services/sourceZip';
import { PWAInstallButton } from './PWAInstallButton';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';

interface BackupAndPublishViewProps {
  recipesCount: number;
  categoriesCount: number;
}

export const BackupAndPublishView: React.FC<BackupAndPublishViewProps> = ({
  recipesCount,
  categoriesCount,
}) => {
  const isOnline = useOnlineStatus();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [downloadingZip, setDownloadingZip] = useState(false);

  // Optional Firebase Cloud Sync state
  const [cloudStatus, setCloudStatus] = useState<CloudSyncStatus>(() =>
    FirebaseSyncService.getStatus()
  );
  const [showFirebaseConfigForm, setShowFirebaseConfigForm] = useState(false);
  const [firebaseConfigInput, setFirebaseConfigInput] = useState('');
  const [cloudBusy, setCloudBusy] = useState(false);
  const [cloudFeedback, setCloudFeedback] = useState<string | null>(null);
  const [cloudError, setCloudError] = useState<string | null>(null);

  useEffect(() => {
    setCloudStatus(FirebaseSyncService.getStatus());
    const unsub = FirebaseSyncService.subscribe(() => {
      setCloudStatus(FirebaseSyncService.getStatus());
    });
    return () => unsub();
  }, []);

  const handleExportBackup = () => {
    setErrorMessage(null);
    const data = RecipeDatabase.exportBackup();
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mr-terapias-receitas-backup-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setStatusMessage('Backup exportado com sucesso.');
    setTimeout(() => setStatusMessage(null), 3500);
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMessage(null);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const text = typeof reader.result === 'string' ? reader.result : '';
        const res = RecipeDatabase.importBackup(text, importMode);
        if (cloudStatus.isSyncActive) {
          await FirebaseSyncService.migrateLocalDataToCloud();
        }
        setStatusMessage(
          `Backup importado: ${res.recipesCount} receita(s) e ${res.categoriesCount} categoria(s).`
        );
        setTimeout(() => setStatusMessage(null), 4000);
      } catch (err: any) {
        setErrorMessage(err.message || 'Falha ao importar o arquivo de backup.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleDownloadZip = async () => {
    setDownloadingZip(true);
    setErrorMessage(null);
    try {
      await downloadCompleteSourceZip();
      setStatusMessage('Código-fonte completo baixado em ZIP.');
      setTimeout(() => setStatusMessage(null), 3500);
    } catch (err: any) {
      setErrorMessage(err.message || 'Erro ao gerar o arquivo ZIP.');
    } finally {
      setDownloadingZip(false);
    }
  };

  const handleSaveFirebaseConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setCloudError(null);
    setCloudFeedback(null);
    setCloudBusy(true);

    try {
      const parsed = parseFirebaseConfigInput(firebaseConfigInput);
      await FirebaseSyncService.saveConfig(parsed);
      setFirebaseConfigInput('');
      setShowFirebaseConfigForm(false);
      setCloudFeedback('Configuração do Firebase salva. Agora você pode entrar com sua conta Google.');
    } catch (err: any) {
      setCloudError(err.message || 'Não foi possível salvar a configuração do Firebase.');
    } finally {
      setCloudBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setCloudError(null);
    setCloudFeedback(null);
    setCloudBusy(true);
    try {
      await FirebaseSyncService.signInWithGoogle();
      setCloudFeedback('Conta Google conectada. A sincronização automática está ativa.');
    } catch (err: any) {
      setCloudError(err.message || 'Não foi possível concluir o login com Google.');
    } finally {
      setCloudBusy(false);
    }
  };

  const handleMigrateToCloud = async () => {
    setCloudError(null);
    setCloudFeedback(null);
    setCloudBusy(true);
    try {
      const res = await FirebaseSyncService.migrateLocalDataToCloud();
      if (res.categoriesMigrated === 0 && res.recipesMigrated === 0) {
        setCloudFeedback('Todos os cadastros locais já estão sincronizados na nuvem.');
      } else {
        setCloudFeedback(
          `Migração concluída sem duplicidade: ${res.recipesMigrated} receita(s) e ${res.categoriesMigrated} categoria(s) enviadas.`
        );
      }
    } catch (err: any) {
      setCloudError(err.message || 'Erro ao migrar os dados para a nuvem.');
    } finally {
      setCloudBusy(false);
    }
  };

  const handleSignOutCloud = async () => {
    setCloudError(null);
    setCloudFeedback(null);
    setCloudBusy(true);
    try {
      await FirebaseSyncService.signOut();
      setCloudFeedback('Conta desconectada. Seus dados locais permanecem salvos neste aparelho.');
    } catch (err: any) {
      setCloudError(err.message || 'Erro ao sair da conta.');
    } finally {
      setCloudBusy(false);
    }
  };

  const handleRemoveFirebaseConfig = async () => {
    setCloudError(null);
    setCloudFeedback(null);
    setCloudBusy(true);
    try {
      await FirebaseSyncService.clearConfig();
      setCloudFeedback('Configuração do Firebase removida. O aplicativo continua salvando localmente em IndexedDB.');
    } catch (err: any) {
      setCloudError(err.message || 'Erro ao remover configuração.');
    } finally {
      setCloudBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        onChange={handleImportBackup}
        className="hidden"
      />

      <div className="space-y-1">
        <h2 className="text-xl font-extrabold text-[#1F2937]">
          Backup, Instalação e Sincronização
        </h2>
        <p className="text-sm text-[#6B7280]">
          Salve seus cadastros em IndexedDB, instale como aplicativo no celular, publique no GitHub Pages e configure a nuvem quando desejar.
        </p>
      </div>

      {statusMessage && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* 1. Sincronização Opcional na Nuvem (Firebase) */}
      <section className="bg-white p-5 sm:p-6 rounded-3xl border border-[#FCE7EF] shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#FFF5F8] text-[#F8457C] flex items-center justify-center shrink-0">
              {cloudStatus.isSyncActive ? (
                <Cloud className="w-5 h-5" />
              ) : (
                <CloudOff className="w-5 h-5" />
              )}
            </div>
            <div className="space-y-0.5">
              <h3 className="text-base font-extrabold text-[#1F2937]">
                Sincronização na nuvem (Firebase)
              </h3>
              <p className="text-xs text-[#6B7280]">
                {cloudStatus.isSyncActive
                  ? `Sincronização ativa · Conta Google: ${cloudStatus.userEmail || 'conectada'}`
                  : cloudStatus.isConfigured
                  ? 'Firebase configurado · Sincronização desativada até entrar com Google'
                  : 'Sincronização desativada · Salvando localmente neste aparelho (IndexedDB)'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setShowFirebaseConfigForm((prev) => !prev);
              setCloudError(null);
            }}
            className="min-h-[40px] px-3.5 py-2 rounded-2xl border border-[#FCE7EF] bg-[#FFF5F8] hover:bg-[#FCE7EF] text-[#F8457C] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>
              {cloudStatus.isConfigured ? 'Gerenciar Firebase' : 'Configurar Firebase'}
            </span>
            {showFirebaseConfigForm ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>
        </div>

        {cloudFeedback && (
          <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" />
            <span>{cloudFeedback}</span>
          </div>
        )}

        {cloudError && (
          <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{cloudError}</span>
          </div>
        )}

        {cloudStatus.isConfigured && !cloudStatus.isSyncActive && (
          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={cloudBusy}
              className="min-h-[44px] px-5 py-2.5 rounded-2xl bg-[#F8457C] hover:bg-[#e0346a] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-sm shadow-[#F8457C]/20 transition-colors cursor-pointer disabled:opacity-60"
            >
              <LogIn className="w-4 h-4 shrink-0" />
              <span>Entrar com Google</span>
            </button>
          </div>
        )}

        {cloudStatus.isSyncActive && (
          <div className="flex flex-col sm:flex-row flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleMigrateToCloud}
              disabled={cloudBusy}
              className="min-h-[44px] px-5 py-2.5 rounded-2xl bg-[#F8457C] hover:bg-[#e0346a] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-sm shadow-[#F8457C]/20 transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className="w-4 h-4 shrink-0" />
              <span>Migrar dados locais para a nuvem</span>
            </button>

            <button
              type="button"
              onClick={handleSignOutCloud}
              disabled={cloudBusy}
              className="min-h-[44px] px-4 py-2.5 rounded-2xl bg-[#FFF5F8] hover:bg-[#FCE7EF] border border-[#FCE7EF] text-[#1F2937] text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
            >
              <LogOut className="w-4 h-4 shrink-0 text-[#F8457C]" />
              <span>Sair da conta Google</span>
            </button>
          </div>
        )}

        {showFirebaseConfigForm && (
          <form
            onSubmit={handleSaveFirebaseConfig}
            className="pt-4 border-t border-[#FCE7EF] space-y-3"
          >
            <div className="space-y-1">
              <label className="block text-xs font-bold text-[#1F2937]">
                Configuração Web do Firebase (JSON ou código do Console Firebase)
              </label>
              <p className="text-xs text-[#6B7280]">
                O aplicativo funciona normalmente sem esta etapa. Cole aqui quando criar seu projeto gratuito no Firebase.
              </p>
            </div>

            <textarea
              rows={5}
              value={firebaseConfigInput}
              onChange={(e) => setFirebaseConfigInput(e.target.value)}
              placeholder="Cole aqui o objeto firebaseConfig (apiKey, authDomain, projectId, appId)"
              className="w-full px-3.5 py-2.5 text-xs font-mono bg-[#FFF5F8]/50 border border-[#FCE7EF] rounded-2xl focus:bg-white focus:border-[#F8457C] focus:outline-none"
            />

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <button
                type="submit"
                disabled={cloudBusy}
                className="min-h-[44px] px-5 py-2 rounded-2xl bg-[#F8457C] hover:bg-[#e0346a] text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
              >
                Salvar configuração do Firebase
              </button>

              {cloudStatus.isConfigured && (
                <button
                  type="button"
                  onClick={handleRemoveFirebaseConfig}
                  disabled={cloudBusy}
                  className="min-h-[44px] px-4 py-2 rounded-2xl bg-[#F3F4F6] hover:bg-slate-200 text-[#1F2937] text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
                >
                  Desativar Firebase neste aparelho
                </button>
              )}
            </div>
          </form>
        )}
      </section>

      {/* 2. Backup Local / Portátil */}
      <section className="bg-white p-5 sm:p-6 rounded-3xl border border-[#FCE7EF] shadow-xs space-y-4">
        <div className="space-y-1">
          <h3 className="text-base font-extrabold text-[#1F2937]">
            Backup e Restauração (IndexedDB)
          </h3>
          <p className="text-xs text-[#6B7280] tabular-nums">
            Armazenamento local ativo · {recipesCount} receita(s) · {categoriesCount} categoria(s) · {isOnline ? 'Conectado' : 'Modo offline'}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={handleExportBackup}
            className="min-h-[44px] px-5 py-2.5 rounded-2xl bg-[#F8457C] hover:bg-[#e0346a] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-sm shadow-[#F8457C]/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>Exportar backup (.json)</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[44px] px-5 py-2.5 rounded-2xl bg-[#FFF5F8] hover:bg-[#FCE7EF] border border-[#FCE7EF] text-[#F8457C] text-sm font-bold flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="w-4 h-4 shrink-0" />
            <span>Importar backup (.json)</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-[#6B7280]">
          <span className="font-semibold text-[#1F2937]">Modo ao importar:</span>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="radio"
              name="importMode"
              checked={importMode === 'merge'}
              onChange={() => setImportMode('merge')}
              className="accent-[#F8457C]"
            />
            <span>Mesclar sem apagar os cadastros atuais</span>
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="radio"
              name="importMode"
              checked={importMode === 'replace'}
              onChange={() => setImportMode('replace')}
              className="accent-[#F8457C]"
            />
            <span>Substituir tudo pelo arquivo</span>
          </label>
        </div>
      </section>

      {/* 3. PWA Instalável */}
      <section className="bg-white p-5 sm:p-6 rounded-3xl border border-[#FCE7EF] shadow-xs space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#FFF5F8] text-[#F8457C] flex items-center justify-center shrink-0">
            <Smartphone className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-extrabold text-[#1F2937]">
              Instalar no Celular (PWA) e Uso Offline
            </h3>
            <p className="text-xs text-[#6B7280] leading-relaxed">
              Instale diretamente pelo navegador sem precisar da Play Store. Funciona sem barra do navegador, exibe o ícone MR Terapias na tela inicial e permite consultar receitas mesmo sem internet.
            </p>
          </div>
        </div>

        <PWAInstallButton variant="card" />
      </section>

      {/* 4. Código-Fonte ZIP & GitHub Pages */}
      <section className="bg-white p-5 sm:p-6 rounded-3xl border border-[#FCE7EF] shadow-xs space-y-4">
        <div className="space-y-1">
          <h3 className="text-base font-extrabold text-[#1F2937]">
            Código-Fonte Completo e GitHub Pages
          </h3>
          <p className="text-xs text-[#6B7280] leading-relaxed">
            Baixe o código-fonte completo pronto para publicar gratuitamente no GitHub Pages e instalar em diferentes celulares pelo mesmo link.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadZip}
          disabled={downloadingZip}
          className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-2xl bg-[#1F2937] hover:bg-black text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
        >
          <FileArchive className="w-4 h-4 text-[#F8457C] shrink-0" />
          <span>{downloadingZip ? 'Gerando ZIP...' : 'Baixar código-fonte completo (ZIP)'}</span>
        </button>

        <div className="pt-4 border-t border-[#FCE7EF] space-y-4 text-xs text-[#4B5563] leading-relaxed">
          <div className="space-y-2">
            <h4 className="font-extrabold text-sm text-[#1F2937] flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-[#F8457C]" />
              <span>Publicação gratuita no GitHub Pages</span>
            </h4>
            <ol className="list-decimal list-inside space-y-1.5">
              <li>Baixe o ZIP completo acima e extraia os arquivos em uma pasta.</li>
              <li>Crie um repositório gratuito no <strong>GitHub</strong> e envie todos os arquivos (incluindo <code className="px-1 py-0.5 bg-[#FFF5F8] rounded text-[#F8457C]">.github/workflows/deploy.yml</code>).</li>
              <li>No repositório do GitHub, abra <strong>Settings → Pages</strong> e em <strong>Source</strong> selecione <strong>GitHub Actions</strong>.</li>
              <li>Assim que a publicação concluir, abra o link gerado nos celulares e toque em <strong>Instalar app</strong>.</li>
            </ol>
          </div>

          <div className="space-y-2 pt-3 border-t border-[#FCE7EF]">
            <h4 className="font-extrabold text-sm text-[#1F2937]">
              Configuração opcional e gratuita do Firebase
            </h4>
            <ol className="list-decimal list-inside space-y-1.5">
              <li>Acesse <strong>console.firebase.google.com</strong> e crie um projeto gratuito (plano Spark).</li>
              <li>Em <strong>Authentication → Sign-in method</strong>, ative <strong>Google</strong> e adicione o domínio do seu GitHub Pages em <strong>Domínios autorizados</strong>.</li>
              <li>Em <strong>Firestore Database</strong>, crie o banco e restrinja cada coleção ao próprio usuário (<code className="px-1 py-0.5 bg-[#FFF5F8] rounded text-[#F8457C]">users/&#123;userId&#125;/...</code> com <code className="px-1 py-0.5 bg-[#FFF5F8] rounded text-[#F8457C]">request.auth != null && request.auth.uid == userId</code>).</li>
              <li>Cole a configuração Web do projeto no botão <strong>Configurar Firebase</strong> acima e faça login com Google para sincronizar e migrar seus dados locais.</li>
            </ol>
          </div>
        </div>
      </section>
    </div>
  );
};

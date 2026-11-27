import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'header' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  if (variant === 'header') {
    if (!isInstallable && !isIOS) {
      return null;
    }

    return (
      <>
        <button
          type="button"
          onClick={handleClick}
          className="min-h-[40px] px-3.5 py-2 rounded-2xl border border-[#FCE7EF] bg-white hover:bg-[#FFF5F8] text-[#F8457C] text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4 shrink-0" />
          <span>Instalar app</span>
        </button>

        {showGuide && (
          <InstallGuideModal isIOS={isIOS} onClose={() => setShowGuide(false)} />
        )}
      </>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-2xl bg-[#F8457C] hover:bg-[#e0346a] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-sm shadow-[#F8457C]/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Smartphone className="w-4 h-4 shrink-0" />
        <span>Instalar no celular ou computador</span>
      </button>

      {showGuide && (
        <InstallGuideModal isIOS={isIOS} onClose={() => setShowGuide(false)} />
      )}
    </>
  );
};

const InstallGuideModal: React.FC<{ isIOS: boolean; onClose: () => void }> = ({
  isIOS,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl border border-[#FCE7EF] p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-extrabold text-[#1F2937]">
            Instalar MR Terapias
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela de instalação"
            className="min-w-[44px] min-h-[44px] rounded-xl text-[#6B7280] hover:bg-[#FFF5F8] hover:text-[#F8457C] flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {isIOS ? (
          <div className="space-y-3 text-sm text-[#4B5563] leading-relaxed">
            <p>Para instalar no iPhone ou iPad usando o navegador Safari:</p>
            <ol className="list-decimal list-inside space-y-2 text-[#1F2937] font-medium">
              <li>Toque no botão <strong>Compartilhar</strong> na barra inferior do Safari.</li>
              <li>Role as opções e toque em <strong>Adicionar à Tela de Início</strong>.</li>
              <li>Confirme tocando em <strong>Adicionar</strong>.</li>
            </ol>
          </div>
        ) : (
          <div className="space-y-3 text-sm text-[#4B5563] leading-relaxed">
            <p>Para instalar este aplicativo no seu celular ou computador:</p>
            <ol className="list-decimal list-inside space-y-2 text-[#1F2937] font-medium">
              <li>No Android (Chrome), toque no menu de 3 pontos no canto superior direito e escolha <strong>Instalar aplicativo</strong>.</li>
              <li>No computador (Chrome ou Edge), clique no ícone de instalação na barra de endereço.</li>
              <li>No iPhone (Safari), toque em <strong>Compartilhar</strong> e depois em <strong>Adicionar à Tela de Início</strong>.</li>
            </ol>
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[44px] py-2.5 rounded-2xl bg-[#FFF5F8] hover:bg-[#FCE7EF] text-[#F8457C] font-bold text-sm transition-colors cursor-pointer"
        >
          Entendi
        </button>
      </div>
    </div>
  );
};

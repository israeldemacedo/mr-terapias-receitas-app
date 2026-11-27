import React, { useState, useRef } from 'react';
import {
  Upload,
  Image as ImageIcon,
  Save,
  Check,
  CheckCircle2,
  RefreshCw,
  Monitor,
  Smartphone,
  Sparkles,
  AlertCircle,
  Eye,
  Trash2,
  HelpCircle,
} from 'lucide-react';
import { Store, VisualBlock } from '../../types';
import { EasyStoreDatabase } from '../../services/storage';

interface StoreCoverImageSectionProps {
  store: Store;
  onUpdateStore?: (updated: Store) => void;
  onPreviewStore?: (slug: string) => void;
  // If editing inside VisualEditor, we can also sync the local blocks state
  blocks?: VisualBlock[];
  onUpdateBlocks?: (updatedBlocks: VisualBlock[]) => void;
}

const DEFAULT_BANNER = '/src/assets/images/boutique_hero_banner_1792254806613.jpg';

export const StoreCoverImageSection: React.FC<StoreCoverImageSectionProps> = ({
  store,
  onUpdateStore,
  onPreviewStore,
  blocks,
  onUpdateBlocks,
}) => {
  // Find current banner image from blocks or store.coverImageUrl
  const heroBlock = (blocks || store.blocks || []).find((b) => b.type === 'hero_banner');
  const currentSavedImage = store.coverImageUrl || heroBlock?.imageUrl || DEFAULT_BANNER;

  // Selected / working image for preview before or after saving
  const [selectedImage, setSelectedImage] = useState<string>(currentSavedImage);
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop');
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [errorStatus, setErrorStatus] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync if store changes externally
  React.useEffect(() => {
    const freshImage = store.coverImageUrl || heroBlock?.imageUrl || DEFAULT_BANNER;
    if (!saveStatus) {
      setSelectedImage(freshImage);
    }
  }, [store.coverImageUrl, heroBlock?.imageUrl]);

  /**
   * Resizes & compresses image on client side to ensure high quality (~1600px width)
   * while keeping file size small (~150-250KB) so it saves instantly and permanently
   * in localStorage without exceeding browser limits.
   */
  const processAndSetImage = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setErrorStatus('Por favor, selecione um arquivo de imagem válido (JPG, PNG, WebP).');
      return;
    }

    setIsProcessing(true);
    setErrorStatus(null);

    try {
      const compressedDataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Erro ao ler arquivo da imagem.'));
        reader.onload = (e) => {
          const img = new Image();
          img.onerror = () => reject(new Error('Falha ao processar o formato da imagem.'));
          img.onload = () => {
            const canvas = document.createElement('canvas');
            const MAX_WIDTH = 1920;
            const MAX_HEIGHT = 1080;
            let width = img.width;
            let height = img.height;

            if (width > MAX_WIDTH) {
              height = Math.round((height * MAX_WIDTH) / width);
              width = MAX_WIDTH;
            }
            if (height > MAX_HEIGHT) {
              width = Math.round((width * MAX_HEIGHT) / height);
              height = MAX_HEIGHT;
            }

            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            if (!ctx) {
              resolve(e.target?.result as string);
              return;
            }

            ctx.drawImage(img, 0, 0, width, height);
            const result = canvas.toDataURL('image/jpeg', 0.88);
            resolve(result);
          };
          img.src = e.target?.result as string;
        };
        reader.readAsDataURL(file);
      });

      setSelectedImage(compressedDataUrl);
      setIsProcessing(false);
    } catch (err: any) {
      setIsProcessing(false);
      setErrorStatus(err.message || 'Erro ao processar imagem.');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processAndSetImage(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processAndSetImage(file);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleSaveImage = () => {
    if (!selectedImage) {
      setErrorStatus('Nenhuma imagem selecionada.');
      return;
    }

    try {
      // 1. Permanently persist image in EasyStoreDatabase (both store.coverImageUrl and hero_banner block)
      const updatedStore = EasyStoreDatabase.updateStoreCoverImage(store.id, selectedImage);

      // 2. If parent provides onUpdateBlocks (e.g. VisualEditor), update its blocks state
      if (onUpdateBlocks) {
        const nextBlocks = (blocks || store.blocks || []).map((b) => {
          if (b.type === 'hero_banner') {
            return { ...b, imageUrl: selectedImage };
          }
          return b;
        });
        onUpdateBlocks(nextBlocks);
      }

      // 3. Inform parent component
      if (onUpdateStore) {
        onUpdateStore(updatedStore);
      }

      setErrorStatus(null);
      setSaveStatus('Imagem da loja salva com sucesso! ♡');
      setTimeout(() => setSaveStatus(null), 4000);
    } catch (err: any) {
      setErrorStatus('Erro ao salvar imagem: ' + (err.message || 'Falha de armazenamento.'));
    }
  };

  const handleRestoreDefault = () => {
    setSelectedImage(DEFAULT_BANNER);
    try {
      const updatedStore = EasyStoreDatabase.updateStoreCoverImage(store.id, DEFAULT_BANNER);
      if (onUpdateBlocks) {
        const nextBlocks = (blocks || store.blocks || []).map((b) => {
          if (b.type === 'hero_banner') {
            return { ...b, imageUrl: DEFAULT_BANNER };
          }
          return b;
        });
        onUpdateBlocks(nextBlocks);
      }
      if (onUpdateStore) {
        onUpdateStore(updatedStore);
      }
      setSaveStatus('Imagem original da MR Terapias restaurada com sucesso! ♡');
      setTimeout(() => setSaveStatus(null), 4000);
    } catch (err: any) {
      setErrorStatus('Erro ao restaurar: ' + err.message);
    }
  };

  const hasUnsavedChanges = selectedImage !== currentSavedImage;

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
      {/* Hidden File Input (works on Mobile camera/gallery and Desktop file explorer) */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept="image/*"
        className="hidden"
      />

      {/* Header */}
      <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-white via-[#FFF5F8] to-white">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FFF5F8] border border-[#FCE7EF] text-[11px] font-bold text-[#F8457C]">
            <Sparkles className="w-3 h-3" />
            <span>Personalização da Loja</span>
          </div>
          <h3 className="text-lg font-black text-[#1F2937] flex items-center gap-2">
            <ImageIcon className="w-5 h-5 text-[#F8457C]" />
            <span>Alterar Imagem da Loja</span>
          </h3>
          <p className="text-xs text-[#6B7280]">
            Atualize a imagem principal (banner de capa) exibida na página inicial da MR Terapias.
          </p>
        </div>

        {/* Action Button: Salvar Imagem */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleSaveImage}
            disabled={isProcessing}
            className={`px-5 py-2.5 rounded-2xl text-xs font-bold transition-all shadow-md flex items-center gap-2 ${
              hasUnsavedChanges
                ? 'bg-[#F8457C] hover:bg-[#e0346a] text-white shadow-[#F8457C]/30 animate-pulse'
                : 'bg-[#F8457C] hover:bg-[#e0346a] text-white shadow-[#F8457C]/20'
            }`}
          >
            <Save className="w-4 h-4" />
            <span>Salvar Imagem</span>
          </button>
        </div>
      </div>

      {/* Feedback Messages */}
      {saveStatus && (
        <div className="mx-6 mt-4 p-3 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs font-bold text-emerald-800 flex items-center justify-between animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{saveStatus}</span>
          </div>
          {onPreviewStore && (
            <button
              onClick={() => onPreviewStore(store.slug)}
              className="text-[11px] underline hover:text-emerald-950 flex items-center gap-1"
            >
              <Eye className="w-3 h-3" />
              <span>Conferir na Loja</span>
            </button>
          )}
        </div>
      )}

      {errorStatus && (
        <div className="mx-6 mt-4 p-3 bg-rose-50 border border-rose-200 rounded-2xl text-xs font-bold text-rose-800 flex items-center gap-2 animate-in fade-in">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorStatus}</span>
        </div>
      )}

      {/* Main Content Area */}
      <div className="p-6 space-y-6">
        {/* Upload Drop Zone & Controls */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Upload buttons & recommendations */}
          <div className="lg:col-span-5 space-y-4">
            {/* Drag & Drop Card */}
            <div
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onClick={() => fileInputRef.current?.click()}
              className={`p-6 border-2 border-dashed rounded-3xl text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-3 ${
                isDragging
                  ? 'border-[#F8457C] bg-[#FFF5F8] scale-[1.01]'
                  : 'border-slate-200 hover:border-[#F8457C] hover:bg-[#FFF5F8]/50 bg-slate-50/60'
              }`}
            >
              <div className="w-12 h-12 rounded-2xl bg-[#FFF5F8] border border-[#FCE7EF] text-[#F8457C] flex items-center justify-center shadow-xs">
                <Upload className="w-6 h-6" />
              </div>

              <div>
                <span className="font-extrabold text-sm text-[#1F2937] block">
                  Clique para carregar imagem
                </span>
                <span className="text-xs text-[#6B7280] block mt-0.5">
                  ou arraste e solte o arquivo aqui
                </span>
              </div>

              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#F8457C] text-white rounded-xl text-xs font-bold shadow-xs hover:bg-[#e0346a] transition-all">
                <Upload className="w-3.5 h-3.5" />
                <span>Escolher do Celular ou Computador</span>
              </div>

              <span className="text-[10px] text-slate-400">
                Suporta JPG, PNG, WEBP (fotos tiradas na câmera ou salvas na galeria)
              </span>
            </div>

            {/* Quick Actions */}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex-1 py-2 px-3 bg-white border border-slate-200 hover:border-[#F8457C] text-slate-700 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-colors shadow-xs"
              >
                <RefreshCw className="w-3.5 h-3.5 text-[#F8457C]" />
                <span>Substituir Imagem</span>
              </button>

              <button
                type="button"
                onClick={handleRestoreDefault}
                className="py-2 px-3 bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 transition-colors"
                title="Voltar para a foto inicial da MR Terapias"
              >
                <span>Restaurar Original</span>
              </button>
            </div>

            {/* Guidelines Card */}
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-2 text-xs">
              <span className="font-bold text-slate-800 flex items-center gap-1.5">
                <HelpCircle className="w-3.5 h-3.5 text-[#F8457C]" />
                <span>Recomendações de Proporção</span>
              </span>
              <ul className="text-[11px] text-slate-600 space-y-1 list-disc list-inside">
                <li>
                  <strong>Computador:</strong> Formato paisagem (horizontal), ideal <strong>1200 × 800px</strong> ou <strong>1920 × 1080px</strong>.
                </li>
                <li>
                  <strong>Celular:</strong> O sistema ajusta automaticamente o enquadramento (object-cover) para nunca distorcer.
                </li>
                <li>
                  A imagem é salva de forma <strong>permanente</strong> no armazenamento da sua loja.
                </li>
              </ul>
            </div>
          </div>

          {/* Right Column: Live Interactive Preview */}
          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Prévia da Imagem Selecionada
                </span>
                {hasUnsavedChanges && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold">
                    Alteração pendente de salvamento
                  </span>
                )}
              </div>

              {/* Viewport switcher: Desktop vs Mobile preview */}
              <div className="flex items-center bg-slate-100 p-0.5 rounded-xl border border-slate-200 text-xs">
                <button
                  type="button"
                  onClick={() => setPreviewMode('desktop')}
                  className={`px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 transition-all ${
                    previewMode === 'desktop'
                      ? 'bg-white text-[#F8457C] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" />
                  <span className="text-[11px]">Computador</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode('mobile')}
                  className={`px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 transition-all ${
                    previewMode === 'mobile'
                      ? 'bg-white text-[#F8457C] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span className="text-[11px]">Celular</span>
                </button>
              </div>
            </div>

            {/* Preview Framing Box */}
            <div className="bg-slate-100/80 p-4 rounded-3xl border border-slate-200 flex items-center justify-center min-h-[300px]">
              {previewMode === 'desktop' ? (
                /* Desktop Aspect Ratio Frame */
                <div className="w-full max-w-xl bg-white rounded-2xl overflow-hidden shadow-md border-2 border-slate-200">
                  <div className="bg-slate-100 px-3 py-1.5 border-b border-slate-200 flex items-center justify-between text-[10px] text-slate-500">
                    <span className="font-semibold flex items-center gap-1">
                      <Monitor className="w-3 h-3" /> Exibição no Computador (Banner da Página Inicial)
                    </span>
                    <span>Proporção Horizontal</span>
                  </div>
                  <div className="relative aspect-video w-full bg-slate-200 overflow-hidden">
                    <img
                      src={selectedImage}
                      alt="Prévia da capa da loja"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute bottom-3 left-3 right-3 bg-black/40 backdrop-blur-xs text-white p-2.5 rounded-xl text-xs flex items-center justify-between">
                      <span className="font-bold truncate">{store.name}</span>
                      <span className="text-[10px] opacity-80">Banner Principal</span>
                    </div>
                  </div>
                </div>
              ) : (
                /* Mobile Aspect Ratio Frame (Mock Smartphone screen) */
                <div className="w-64 bg-slate-900 p-2.5 rounded-[2.5rem] shadow-xl border-4 border-slate-700">
                  <div className="bg-white rounded-[2rem] overflow-hidden flex flex-col">
                    {/* Phone speaker notch */}
                    <div className="h-4 bg-slate-100 flex items-center justify-center">
                      <div className="w-12 h-1 bg-slate-300 rounded-full" />
                    </div>

                    <div className="p-2 border-b border-slate-100 text-[10px] font-bold text-center text-slate-700">
                      {store.name}
                    </div>

                    {/* Banner on mobile */}
                    <div className="relative aspect-4/3 w-full bg-slate-200 overflow-hidden">
                      <img
                        src={selectedImage}
                        alt="Prévia celular"
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="p-3 text-[10px] text-slate-500 text-center">
                      Enquadramento otimizado para celulares
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Save Bar */}
            <div className="pt-2 flex items-center justify-between gap-3">
              <span className="text-xs text-slate-500">
                {hasUnsavedChanges
                  ? 'Clique em "Salvar Imagem" para aplicar à loja.'
                  : 'Imagem atual da loja ativa e sincronizada.'}
              </span>

              <button
                type="button"
                onClick={handleSaveImage}
                disabled={isProcessing}
                className="px-6 py-2.5 bg-[#F8457C] hover:bg-[#e0346a] text-white font-bold text-xs rounded-xl shadow-md shadow-[#F8457C]/25 transition-all flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                <span>Salvar Imagem</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

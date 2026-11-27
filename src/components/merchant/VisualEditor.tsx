import React, { useState, useRef } from 'react';
import {
  Palette,
  Eye,
  Save,
  RotateCcw,
  RotateCw,
  Smartphone,
  Monitor,
  MoveUp,
  MoveDown,
  Trash2,
  Plus,
  Check,
  Sparkles,
  Layers,
  Sliders,
  Type,
  Image as ImageIcon,
  History,
  Upload,
  Edit2,
  Star,
  Heart,
  ShieldCheck,
  Truck,
  Clock,
  Award,
  Gift,
  ThumbsUp,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  EyeOff,
  X,
} from 'lucide-react';
import { Store, VisualBlock, BlockType, StoreTheme } from '../../types';
import { EasyStoreDatabase } from '../../services/storage';
import { StoreCoverImageSection } from './StoreCoverImageSection';

interface VisualEditorProps {
  store: Store;
  onUpdateStore: (updated: Store) => void;
  onPreviewStore: (slug: string) => void;
}

export const VisualEditor: React.FC<VisualEditorProps> = ({
  store,
  onUpdateStore,
  onPreviewStore,
}) => {
  // Device view: 'desktop' or 'mobile'
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [activeTab, setActiveTab] = useState<'blocks' | 'cover_image' | 'theme' | 'versions'>('blocks');

  // Blocks state with Undo/Redo history
  const [blocks, setBlocks] = useState<VisualBlock[]>(store.blocks || []);
  const [theme, setTheme] = useState<StoreTheme>(store.theme);
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(
    blocks[0]?.id || null
  );

  // Undo / Redo history
  const [history, setHistory] = useState<VisualBlock[][]>([store.blocks || []]);
  const [historyIndex, setHistoryIndex] = useState(0);

  // Saved feedback
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [versionLogs, setVersionLogs] = useState<
    { id: string; date: string; title: string; blocks: VisualBlock[] }[]
  >([
    {
      id: 'v_init',
      date: new Date().toLocaleTimeString('pt-BR'),
      title: 'Versão Inicial da Loja',
      blocks: store.blocks,
    },
  ]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Per-block save feedback
  const [blockSaveStatus, setBlockSaveStatus] = useState<string | null>(null);
  const [blockSaveError, setBlockSaveError] = useState<string | null>(null);

  // Live Canvas FAQ preview toggle
  const [previewOpenFaq, setPreviewOpenFaq] = useState<number[]>([0]);

  // FAQ Manager State
  const [isAddingFaq, setIsAddingFaq] = useState(false);
  const [newFaqQuestion, setNewFaqQuestion] = useState('');
  const [newFaqAnswer, setNewFaqAnswer] = useState('');
  const [editingFaqIndex, setEditingFaqIndex] = useState<number | null>(null);
  const [editFaqQuestion, setEditFaqQuestion] = useState('');
  const [editFaqAnswer, setEditFaqAnswer] = useState('');
  const [confirmDeleteFaqIndex, setConfirmDeleteFaqIndex] = useState<number | null>(null);

  // Testimonials Manager State
  const [isAddingTestimonial, setIsAddingTestimonial] = useState(false);
  const [newTestimonialName, setNewTestimonialName] = useState('');
  const [newTestimonialCity, setNewTestimonialCity] = useState('');
  const [newTestimonialText, setNewTestimonialText] = useState('');
  const [newTestimonialRating, setNewTestimonialRating] = useState<number>(5);
  const [newTestimonialImageUrl, setNewTestimonialImageUrl] = useState('');
  const [editingTestimonialIndex, setEditingTestimonialIndex] = useState<number | null>(null);
  const [editTestimonialName, setEditTestimonialName] = useState('');
  const [editTestimonialCity, setEditTestimonialCity] = useState('');
  const [editTestimonialText, setEditTestimonialText] = useState('');
  const [editTestimonialRating, setEditTestimonialRating] = useState<number>(5);
  const [editTestimonialImageUrl, setEditTestimonialImageUrl] = useState('');
  const [confirmDeleteTestimonialIndex, setConfirmDeleteTestimonialIndex] = useState<number | null>(null);

  // Benefits Manager State
  const [isAddingBenefit, setIsAddingBenefit] = useState(false);
  const [newBenefitTitle, setNewBenefitTitle] = useState('');
  const [newBenefitDesc, setNewBenefitDesc] = useState('');
  const [newBenefitIcon, setNewBenefitIcon] = useState('Heart');
  const [editingBenefitIndex, setEditingBenefitIndex] = useState<number | null>(null);
  const [editBenefitTitle, setEditBenefitTitle] = useState('');
  const [editBenefitDesc, setEditBenefitDesc] = useState('');
  const [editBenefitIcon, setEditBenefitIcon] = useState('Heart');
  const [confirmDeleteBenefitIndex, setConfirmDeleteBenefitIndex] = useState<number | null>(null);

  const pushHistory = (newBlocks: VisualBlock[]) => {
    const updatedHistory = history.slice(0, historyIndex + 1);
    updatedHistory.push(newBlocks);
    setHistory(updatedHistory);
    setHistoryIndex(updatedHistory.length - 1);
    setBlocks(newBlocks);
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      const newIdx = historyIndex - 1;
      setHistoryIndex(newIdx);
      setBlocks(history[newIdx]);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const newIdx = historyIndex + 1;
      setHistoryIndex(newIdx);
      setBlocks(history[newIdx]);
    }
  };

  // Block Manipulation
  const handleMoveBlock = (index: number, direction: 'up' | 'down') => {
    if (
      (direction === 'up' && index === 0) ||
      (direction === 'down' && index === blocks.length - 1)
    ) {
      return;
    }
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    const reordered = [...blocks];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIdx, 0, moved);

    const updated = reordered.map((b, i) => ({ ...b, order: i }));
    pushHistory(updated);
  };

  const handleDeleteBlock = (id: string) => {
    const filtered = blocks
      .filter((b) => b.id !== id)
      .map((b, i) => ({ ...b, order: i }));
    pushHistory(filtered);
    if (selectedBlockId === id) {
      setSelectedBlockId(filtered[0]?.id || null);
    }
  };

  const handleAddBlock = (type: BlockType) => {
    const newId = `b_${Date.now()}`;
    let newBlock: VisualBlock = {
      id: newId,
      type,
      title: 'Novo Título da Seção',
      subtitle: 'Subtítulo personalizável para seus clientes.',
      isVisible: true,
      order: blocks.length,
      backgroundColor: '#FFFFFF',
      textColor: '#1F2937',
    };

    if (type === 'hero_banner') {
      newBlock = {
        ...newBlock,
        title: 'Coleção Especial MR Terapias',
        subtitle: 'Descubra produtos para o seu equilíbrio, bem-estar e relaxamento.',
        buttonText: 'Ver Produtos',
        buttonLink: '#produtos',
        imageUrl: '/src/assets/images/boutique_hero_banner_1792254806613.jpg',
        backgroundColor: '#FFF5F8',
      };
    } else if (type === 'announcement') {
      newBlock = {
        ...newBlock,
        title: '♡ Bem-vindo(a) à MR Terapias! Atendimento afetuoso no WhatsApp.',
        backgroundColor: '#FCE7EF',
        textColor: '#F8457C',
      };
    } else if (type === 'benefits_strip') {
      newBlock = {
        ...newBlock,
        items: [
          { icon: 'Truck', title: 'Envio Seguro', description: 'Rastreamento ponta a ponta' },
          { icon: 'ShieldCheck', title: 'Compra Garantida', description: 'Segurança total em seu pedido' },
          { icon: 'Heart', title: 'Atendimento Afetuoso', description: 'Direto no WhatsApp' },
        ],
      };
    } else if (type === 'testimonials') {
      newBlock = {
        ...newBlock,
        title: 'Depoimentos de Clientes',
        subtitle: 'Quem comprou, amou e recomenda!',
        items: [
          {
            name: 'Juliana P.',
            city: 'São Paulo, SP',
            text: 'Adorei os produtos! Chegaram com muito capricho e atendimento impecável.',
            rating: 5,
          },
        ],
      };
    } else if (type === 'faq') {
      newBlock = {
        ...newBlock,
        title: 'Dúvidas Frequentes',
        items: [
          { question: 'Qual o prazo de envio?', answer: 'Postamos em até 24 a 48 horas úteis após a confirmação.' },
        ],
      };
    }

    const updated = [...blocks, newBlock];
    pushHistory(updated);
    setSelectedBlockId(newId);
  };

  const handleUpdateSelectedBlock = (updates: Partial<VisualBlock>) => {
    if (!selectedBlockId) return;
    const updated = blocks.map((b) =>
      b.id === selectedBlockId ? { ...b, ...updates } : b
    );
    setBlocks(updated);
  };

  // Dedicated Save Function per block (Requirement #9)
  const handleSaveCurrentBlock = () => {
    if (!selectedBlock) return;
    setBlockSaveError(null);

    // Field validation
    if (selectedBlock.title !== undefined && selectedBlock.title.trim() === '') {
      setBlockSaveError('O título da seção não pode ficar em branco.');
      return;
    }

    try {
      const updatedStore = EasyStoreDatabase.updateStore(store.id, {
        blocks,
        theme,
      });
      onUpdateStore(updatedStore);

      const newVersion = {
        id: `v_${Date.now()}`,
        date: new Date().toLocaleTimeString('pt-BR'),
        title: `Alteração salva no bloco "${selectedBlock.title || selectedBlock.type}"`,
        blocks: [...blocks],
      };
      setVersionLogs([newVersion, ...versionLogs]);

      setBlockSaveStatus('Bloco salvo com sucesso! ♡');
      setTimeout(() => setBlockSaveStatus(null), 3000);
    } catch (err: any) {
      setBlockSaveError('Erro ao salvar bloco: ' + (err.message || 'Falha de persistência'));
    }
  };

  // Item reordering, visibility and deletion helpers
  const handleMoveItem = (index: number, direction: 'up' | 'down') => {
    if (!selectedBlock || !selectedBlock.items) return;
    const items = [...selectedBlock.items];
    const target = direction === 'up' ? index - 1 : index + 1;
    if (target < 0 || target >= items.length) return;
    const temp = items[index];
    items[index] = items[target];
    items[target] = temp;
    handleUpdateSelectedBlock({ items });
  };

  const handleToggleItemVisibility = (index: number) => {
    if (!selectedBlock || !selectedBlock.items) return;
    const items = [...selectedBlock.items];
    const current = items[index];
    const isCurrentlyHidden = current.visible === false || current.hidden === true;
    items[index] = {
      ...current,
      visible: isCurrentlyHidden,
      hidden: !isCurrentlyHidden,
    };
    handleUpdateSelectedBlock({ items });
  };

  const handleDeleteItem = (index: number) => {
    if (!selectedBlock || !selectedBlock.items) return;
    const items = selectedBlock.items.filter((_, i) => i !== index);
    handleUpdateSelectedBlock({ items });
  };

  // Main Save Function (Requirement #9: prominent pink "Salvar Alterações" button)
  const handleSaveAll = () => {
    const updatedStore = EasyStoreDatabase.updateStore(store.id, {
      blocks,
      theme,
    });
    onUpdateStore(updatedStore);

    const newVersion = {
      id: `v_${Date.now()}`,
      date: new Date().toLocaleTimeString('pt-BR'),
      title: `Alterações Salvas em ${new Date().toLocaleDateString('pt-BR')}`,
      blocks: [...blocks],
    };
    setVersionLogs([newVersion, ...versionLogs]);

    setSaveStatus('Alterações Salvas com Sucesso! ♡');
    setTimeout(() => setSaveStatus(null), 3000);
  };

  // Upload photo from device gallery / computer with optimization
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const resultUrl = reader.result;
        const heroBlock = blocks.find((b) => b.type === 'hero_banner');
        const targetId = selectedBlockId || heroBlock?.id;

        if (targetId) {
          const updated = blocks.map((b) =>
            b.id === targetId || (activeTab === 'cover_image' && b.type === 'hero_banner')
              ? { ...b, imageUrl: resultUrl }
              : b
          );
          setBlocks(updated);
        }
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSaveCoverImage = (imageUrl: string) => {
    try {
      const updatedStore = EasyStoreDatabase.updateStoreCoverImage(store.id, imageUrl);
      const updatedBlocks = blocks.map((b) =>
        b.type === 'hero_banner' ? { ...b, imageUrl } : b
      );
      setBlocks(updatedBlocks);
      onUpdateStore(updatedStore);
      setSaveStatus('Imagem da loja salva com sucesso! ♡');
      setTimeout(() => setSaveStatus(null), 3500);
    } catch (e: any) {
      console.error(e);
    }
  };

  const selectedBlock = blocks.find((b) => b.id === selectedBlockId);

  return (
    <div className="flex flex-col h-[calc(100vh-5rem)] overflow-hidden bg-slate-100">
      {/* Hidden file input for phone / desktop gallery photo replacement */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileUpload}
        accept="image/*"
        className="hidden"
      />

      {/* Top Toolbar */}
      <div className="bg-white px-5 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0 shadow-xs">
        {/* Left: Store status and Undo / Redo */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-sm text-[#1F2937]">Editor Visual</span>
            <span className="text-[10px] bg-emerald-50 text-emerald-700 font-bold px-2 py-0.5 rounded-full border border-emerald-200">
              MR Terapias
            </span>
          </div>

          <div className="h-5 w-px bg-slate-200" />

          <div className="flex items-center gap-1">
            <button
              onClick={handleUndo}
              disabled={historyIndex <= 0}
              title="Desfazer"
              className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-30 transition-all"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              onClick={handleRedo}
              disabled={historyIndex >= history.length - 1}
              title="Refazer"
              className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-30 transition-all"
            >
              <RotateCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Center: Device Switcher (Desktop vs Mobile) */}
        <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
          <button
            onClick={() => setDevice('desktop')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
              device === 'desktop'
                ? 'bg-white text-[#F8457C] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Monitor className="w-4 h-4" />
            <span className="hidden sm:inline">Computador</span>
          </button>
          <button
            onClick={() => setDevice('mobile')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
              device === 'mobile'
                ? 'bg-white text-[#F8457C] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Smartphone className="w-4 h-4" />
            <span className="hidden sm:inline">Celular (Mobile)</span>
          </button>
        </div>

        {/* Right: Actions & Required Pink "Salvar Alterações" Button */}
        <div className="flex items-center gap-2">
          {saveStatus && (
            <span className="text-xs font-bold text-emerald-600 flex items-center gap-1 animate-pulse">
              <Check className="w-4 h-4" /> {saveStatus}
            </span>
          )}

          <button
            onClick={() => onPreviewStore(store.slug)}
            className="px-3.5 py-2 text-xs font-bold text-slate-700 bg-white border border-slate-200 hover:border-[#F8457C] rounded-xl flex items-center gap-1.5 transition-all shadow-xs"
          >
            <Eye className="w-4 h-4 text-[#F8457C]" />
            <span className="hidden md:inline">Ver Loja</span>
          </button>

          <button
            onClick={handleSaveAll}
            className="px-5 py-2 text-xs font-bold text-white bg-[#F8457C] hover:bg-[#e0346a] rounded-xl shadow-md shadow-[#F8457C]/25 transition-all flex items-center gap-1.5"
          >
            <Save className="w-4 h-4" />
            <span>Salvar Alterações</span>
          </button>
        </div>
      </div>

      {/* Main Workspace: Left Inspector + Right Live Canvas */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar / Inspector Panel */}
        <div className="w-80 sm:w-96 bg-white border-r border-slate-200 flex flex-col justify-between shrink-0 shadow-xs z-10">
          {/* Sub Navigation */}
          <div className="flex border-b border-slate-200 bg-slate-50 text-xs font-bold overflow-x-auto">
            <button
              onClick={() => setActiveTab('cover_image')}
              className={`flex-1 py-3 px-2 text-center border-b-2 transition-all flex items-center justify-center gap-1.5 whitespace-nowrap ${
                activeTab === 'cover_image'
                  ? 'border-[#F8457C] text-[#F8457C] bg-white'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>Imagem da Loja</span>
            </button>

            <button
              onClick={() => setActiveTab('blocks')}
              className={`flex-1 py-3 px-2 text-center border-b-2 transition-all flex items-center justify-center gap-1.5 whitespace-nowrap ${
                activeTab === 'blocks'
                  ? 'border-[#F8457C] text-[#F8457C] bg-white'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Blocos ({blocks.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('theme')}
              className={`flex-1 py-3 px-2 text-center border-b-2 transition-all flex items-center justify-center gap-1.5 whitespace-nowrap ${
                activeTab === 'theme'
                  ? 'border-[#F8457C] text-[#F8457C] bg-white'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Palette className="w-3.5 h-3.5" />
              <span>Cores</span>
            </button>

            <button
              onClick={() => setActiveTab('versions')}
              className={`flex-1 py-3 px-2 text-center border-b-2 transition-all flex items-center justify-center gap-1.5 whitespace-nowrap ${
                activeTab === 'versions'
                  ? 'border-[#F8457C] text-[#F8457C] bg-white'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>Histórico</span>
            </button>
          </div>

          {/* TAB: ALTERAR IMAGEM DA LOJA */}
          {activeTab === 'cover_image' && (
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#FFF5F8] border border-[#FCE7EF] text-[10px] font-bold text-[#F8457C]">
                  <Sparkles className="w-3 h-3" />
                  <span>Personalização da Loja</span>
                </div>
                <h3 className="font-extrabold text-sm text-slate-900">
                  Alterar Imagem da Loja
                </h3>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Carregue a foto que aparece em destaque na página inicial da MR Terapias.
                </p>
              </div>

              {/* Current / Selected Image Preview */}
              <div className="space-y-2">
                <span className="text-[11px] font-bold text-slate-700 block">
                  Prévia da Imagem:
                </span>
                <div className="rounded-2xl overflow-hidden aspect-video border-2 border-[#FCE7EF] bg-slate-100 shadow-xs relative group">
                  <img
                    src={
                      blocks.find((b) => b.type === 'hero_banner')?.imageUrl ||
                      store.coverImageUrl ||
                      '/src/assets/images/boutique_hero_banner_1792254806613.jpg'
                    }
                    alt="Capa da Loja"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3 py-1.5 bg-white text-[#F8457C] font-bold text-xs rounded-xl shadow"
                    >
                      Trocar Imagem
                    </button>
                  </div>
                </div>
              </div>

              {/* Upload actions */}
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full py-3 px-4 bg-[#F8457C] hover:bg-[#e0346a] text-white font-bold text-xs rounded-xl shadow-md shadow-[#F8457C]/20 transition-all flex items-center justify-center gap-2"
                >
                  <Upload className="w-4 h-4" />
                  <span>Escolher do Celular ou Computador</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const heroB = blocks.find((b) => b.type === 'hero_banner');
                    const img = heroB?.imageUrl || store.coverImageUrl || '/src/assets/images/boutique_hero_banner_1792254806613.jpg';
                    handleSaveCoverImage(img);
                  }}
                  className="w-full py-2.5 px-4 bg-[#1F2937] hover:bg-black text-white font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-2"
                >
                  <Save className="w-4 h-4 text-[#F8457C]" />
                  <span>Salvar Imagem</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const defaultImg = '/src/assets/images/boutique_hero_banner_1792254806613.jpg';
                    handleSaveCoverImage(defaultImg);
                  }}
                  className="w-full py-2 text-[11px] font-semibold text-slate-500 hover:text-slate-800 transition-colors"
                >
                  Restaurar Foto Original da MR Terapias
                </button>
              </div>

              {/* Info Tips */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5 text-[11px] text-slate-600">
                <span className="font-bold text-slate-800 block">Dicas de Enquadramento:</span>
                <p>• A imagem se adapta proporcionalmente tanto em telas de celular quanto em computadores.</p>
                <p>• Recomendado: foto na horizontal (paisagem) com 1200×800px ou superior.</p>
                <p>• O salvamento é permanente na sua loja.</p>
              </div>
            </div>
          )}

          {/* TAB 1: BLOCKS MANAGER & PROPERTIES */}
          {activeTab === 'blocks' && (
            <div className="flex-1 overflow-y-auto p-4 space-y-5">
              {/* Highlighted Banner / Store Cover Image Quick Access */}
              <div className="p-3.5 bg-gradient-to-r from-[#FFF5F8] to-white border border-[#FCE7EF] rounded-2xl shadow-xs space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-[#1F2937] flex items-center gap-1.5">
                    <ImageIcon className="w-4 h-4 text-[#F8457C]" />
                    <span>Imagem da Loja (Banner)</span>
                  </span>
                  <span className="text-[10px] font-bold text-[#F8457C] bg-[#FCE7EF] px-2 py-0.5 rounded-full">
                    Capa Principal
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-xl overflow-hidden border border-slate-200 shrink-0 bg-slate-100">
                    <img
                      src={
                        blocks.find((b) => b.type === 'hero_banner')?.imageUrl ||
                        store.coverImageUrl ||
                        '/src/assets/images/boutique_hero_banner_1792254806613.jpg'
                      }
                      alt="Capa"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[11px] text-slate-500 leading-tight truncate">
                      Banner de destaque na página inicial
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab('cover_image')}
                      className="mt-1.5 px-3 py-1 bg-[#F8457C] hover:bg-[#e0346a] text-white text-[11px] font-bold rounded-lg shadow-xs transition-colors flex items-center gap-1"
                    >
                      <Upload className="w-3 h-3" />
                      <span>Alterar Imagem da Loja</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Block List with reordering */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Ordem das Seções
                  </span>
                  <span className="text-[11px] text-slate-400">Clique para editar</span>
                </div>

                <div className="space-y-1.5">
                  {blocks.map((block, idx) => (
                    <div
                      key={block.id}
                      onClick={() => setSelectedBlockId(block.id)}
                      className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 text-xs cursor-pointer transition-all ${
                        selectedBlockId === block.id
                          ? 'bg-[#FFF5F8] border-[#F8457C] shadow-xs'
                          : 'bg-white border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2 truncate">
                        <span className="w-5 h-5 rounded-md bg-slate-100 text-slate-600 font-bold flex items-center justify-center text-[10px] shrink-0">
                          {idx + 1}
                        </span>
                        <span className="font-semibold text-slate-800 truncate">
                          {block.type === 'hero_banner' && (block.title || 'Banner Principal')}
                          {block.type === 'announcement' && 'Aviso Superior'}
                          {block.type === 'benefits_strip' && 'Vantagens da Loja'}
                          {block.type === 'featured_products' && 'Vitrine de Produtos'}
                          {block.type === 'categories_strip' && 'Categorias'}
                          {block.type === 'testimonials' && 'Depoimentos'}
                          {block.type === 'faq' && 'Dúvidas Frequentes'}
                        </span>
                      </div>

                      <div
                        className="flex items-center gap-0.5 shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          onClick={() => handleMoveBlock(idx, 'up')}
                          disabled={idx === 0}
                          className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-20"
                          title="Mover para cima"
                        >
                          <MoveUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleMoveBlock(idx, 'down')}
                          disabled={idx === blocks.length - 1}
                          className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-20"
                          title="Mover para baixo"
                        >
                          <MoveDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteBlock(block.id)}
                          className="p-1 text-slate-400 hover:text-rose-500"
                          title="Excluir bloco"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Add New Block Selector */}
              <div>
                <span className="block text-xs font-bold text-slate-800 mb-2 uppercase tracking-wider">
                  Adicionar Nova Seção
                </span>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <button
                    onClick={() => handleAddBlock('hero_banner')}
                    className="p-2.5 bg-slate-50 hover:bg-[#FFF5F8] border border-slate-200 hover:border-[#F8457C] rounded-xl text-left font-semibold text-slate-700 transition-all flex items-center gap-2"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#F8457C]" />
                    <span>Novo Banner</span>
                  </button>
                  <button
                    onClick={() => handleAddBlock('benefits_strip')}
                    className="p-2.5 bg-slate-50 hover:bg-[#FFF5F8] border border-slate-200 hover:border-[#F8457C] rounded-xl text-left font-semibold text-slate-700 transition-all flex items-center gap-2"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#F8457C]" />
                    <span>Benefícios</span>
                  </button>
                  <button
                    onClick={() => handleAddBlock('testimonials')}
                    className="p-2.5 bg-slate-50 hover:bg-[#FFF5F8] border border-slate-200 hover:border-[#F8457C] rounded-xl text-left font-semibold text-slate-700 transition-all flex items-center gap-2"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#F8457C]" />
                    <span>Depoimentos</span>
                  </button>
                  <button
                    onClick={() => handleAddBlock('faq')}
                    className="p-2.5 bg-slate-50 hover:bg-[#FFF5F8] border border-slate-200 hover:border-[#F8457C] rounded-xl text-left font-semibold text-slate-700 transition-all flex items-center gap-2"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#F8457C]" />
                    <span>FAQ / Dúvidas</span>
                  </button>
                </div>
              </div>

              {/* Block Properties Inspector */}
              {selectedBlock && (
                <div className="pt-4 border-t border-slate-200 space-y-3 bg-slate-50/70 p-3.5 rounded-2xl">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#F8457C] uppercase tracking-wider flex items-center gap-1.5">
                      <Sliders className="w-3.5 h-3.5" /> Propriedades do Bloco
                    </span>
                    <label className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedBlock.isVisible}
                        onChange={(e) =>
                          handleUpdateSelectedBlock({ isVisible: e.target.checked })
                        }
                        className="rounded text-[#F8457C] focus:ring-[#F8457C]"
                      />
                      <span>Visível</span>
                    </label>
                  </div>

                  {selectedBlock.title !== undefined && (
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Título do Bloco
                      </label>
                      <input
                        type="text"
                        value={selectedBlock.title || ''}
                        onChange={(e) =>
                          handleUpdateSelectedBlock({ title: e.target.value })
                        }
                        className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:border-[#F8457C] focus:outline-none"
                      />
                    </div>
                  )}

                  {selectedBlock.subtitle !== undefined && (
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Subtítulo / Descrição
                      </label>
                      <textarea
                        rows={2}
                        value={selectedBlock.subtitle || ''}
                        onChange={(e) =>
                          handleUpdateSelectedBlock({ subtitle: e.target.value })
                        }
                        className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:border-[#F8457C] focus:outline-none"
                      />
                    </div>
                  )}

                  {selectedBlock.buttonText !== undefined && (
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          Texto do Botão
                        </label>
                        <input
                          type="text"
                          value={selectedBlock.buttonText || ''}
                          onChange={(e) =>
                            handleUpdateSelectedBlock({ buttonText: e.target.value })
                          }
                          className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:border-[#F8457C] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          Link do Botão
                        </label>
                        <input
                          type="text"
                          value={selectedBlock.buttonLink || ''}
                          onChange={(e) =>
                            handleUpdateSelectedBlock({ buttonLink: e.target.value })
                          }
                          className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:border-[#F8457C] focus:outline-none"
                        />
                      </div>
                    </div>
                  )}

                  {/* Image Selector & Required 'Trocar Foto' / 'Salvar Imagem' Buttons */}
                  {selectedBlock.imageUrl !== undefined && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="block text-[11px] font-bold text-slate-700">
                          Imagem da Loja / Banner
                        </label>
                        <span className="text-[10px] text-slate-400">Proporção 16:9</span>
                      </div>

                      {/* Small preview */}
                      <div className="rounded-xl overflow-hidden aspect-video border border-slate-200 bg-slate-100 relative">
                        <img
                          src={selectedBlock.imageUrl || '/src/assets/images/boutique_hero_banner_1792254806613.jpg'}
                          alt="Prévia"
                          className="w-full h-full object-cover"
                        />
                      </div>

                      <input
                        type="text"
                        value={selectedBlock.imageUrl || ''}
                        onChange={(e) =>
                          handleUpdateSelectedBlock({ imageUrl: e.target.value })
                        }
                        placeholder="URL da foto ou caminho do arquivo"
                        className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:border-[#F8457C] focus:outline-none mb-2"
                      />

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="px-3 py-1.5 bg-[#F8457C] text-white hover:bg-[#e0346a] text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center gap-1.5"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>Trocar Foto (Celular/PC)</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (selectedBlock.imageUrl) {
                              handleSaveCoverImage(selectedBlock.imageUrl);
                            }
                          }}
                          className="px-3 py-1.5 bg-[#1F2937] text-white hover:bg-black text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center gap-1.5"
                        >
                          <Save className="w-3.5 h-3.5 text-[#F8457C]" />
                          <span>Salvar Imagem</span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateSelectedBlock({
                              imageUrl:
                                '/src/assets/images/boutique_hero_banner_1792254806613.jpg',
                            })
                          }
                          className="px-2.5 py-1.5 bg-white border border-slate-200 hover:border-[#F8457C] text-[11px] font-semibold rounded-xl"
                        >
                          Restaurar Original
                        </button>
                      </div>
                    </div>
                  )}

                  {/* 1. GERENCIADOR DE BENEFÍCIOS (Por Que Comprar Conosco) */}
                  {selectedBlock.type === 'benefits_strip' && (
                    <div className="pt-3 border-t border-slate-200 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-slate-800 uppercase tracking-wider">
                          Benefícios ({selectedBlock.items?.length || 0})
                        </span>
                        {!isAddingBenefit && editingBenefitIndex === null && (
                          <button
                            type="button"
                            onClick={() => {
                              setIsAddingBenefit(true);
                              setNewBenefitTitle('');
                              setNewBenefitDesc('');
                              setNewBenefitIcon('Heart');
                            }}
                            className="px-2 py-1 bg-[#FFF5F8] text-[#F8457C] hover:bg-[#FCE7EF] border border-[#FCE7EF] rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors"
                          >
                            <Plus className="w-3 h-3" />
                            <span>+ Adicionar Benefício</span>
                          </button>
                        )}
                      </div>

                      {/* Form: Adicionar Novo Benefício */}
                      {isAddingBenefit && (
                        <div className="p-3 bg-white border border-[#FCE7EF] rounded-xl space-y-2 shadow-xs animate-in fade-in">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold text-[#F8457C]">Novo Benefício</span>
                            <button
                              type="button"
                              onClick={() => setIsAddingBenefit(false)}
                              className="text-slate-400 hover:text-slate-600"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-700 mb-0.5">
                              Título do Benefício *
                            </label>
                            <input
                              type="text"
                              value={newBenefitTitle}
                              onChange={(e) => setNewBenefitTitle(e.target.value)}
                              placeholder="Ex: Envio Rápido & Seguro"
                              className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#F8457C] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-700 mb-0.5">
                              Descrição do Benefício *
                            </label>
                            <input
                              type="text"
                              value={newBenefitDesc}
                              onChange={(e) => setNewBenefitDesc(e.target.value)}
                              placeholder="Ex: Entregas para todo o Brasil com rastreio"
                              className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#F8457C] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-700 mb-0.5">
                              Escolher Ícone
                            </label>
                            <select
                              value={newBenefitIcon}
                              onChange={(e) => setNewBenefitIcon(e.target.value)}
                              className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#F8457C] focus:outline-none"
                            >
                              <option value="Heart">❤️ Heart (Atendimento / Afeto)</option>
                              <option value="ShieldCheck">🛡️ ShieldCheck (Compra Segura)</option>
                              <option value="Truck">🚚 Truck (Frete & Entrega)</option>
                              <option value="Sparkles">✨ Sparkles (Qualidade Excepcional)</option>
                              <option value="Clock">⏱️ Clock (Agilidade / Horário)</option>
                              <option value="Award">🏆 Award (Qualidade Garantida)</option>
                              <option value="Gift">🎁 Gift (Brindes & Mimos)</option>
                              <option value="ThumbsUp">👍 ThumbsUp (Satisfação)</option>
                            </select>
                          </div>
                          <div className="flex justify-end gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => setIsAddingBenefit(false)}
                              className="px-2.5 py-1 text-xs text-slate-500 hover:bg-slate-100 rounded-lg"
                            >
                              Cancelar
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (!newBenefitTitle.trim() || !newBenefitDesc.trim()) {
                                  alert('Preencha o título e a descrição do benefício.');
                                  return;
                                }
                                const currentItems = selectedBlock.items || [];
                                const updated = [
                                  ...currentItems,
                                  {
                                    title: newBenefitTitle.trim(),
                                    description: newBenefitDesc.trim(),
                                    icon: newBenefitIcon,
                                    visible: true,
                                  },
                                ];
                                handleUpdateSelectedBlock({ items: updated });
                                setIsAddingBenefit(false);
                                setNewBenefitTitle('');
                                setNewBenefitDesc('');
                              }}
                              className="px-3 py-1 bg-[#F8457C] text-white font-bold text-xs rounded-lg hover:bg-[#e0346a]"
                            >
                              Salvar Benefício
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Form: Editar Benefício Existente */}
                      {editingBenefitIndex !== null && (
                        <div className="p-3 bg-white border border-[#FCE7EF] rounded-xl space-y-2 shadow-xs animate-in fade-in">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold text-[#F8457C]">Editar Benefício</span>
                            <button
                              type="button"
                              onClick={() => setEditingBenefitIndex(null)}
                              className="text-slate-400 hover:text-slate-600"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-700 mb-0.5">
                              Título do Benefício *
                            </label>
                            <input
                              type="text"
                              value={editBenefitTitle}
                              onChange={(e) => setEditBenefitTitle(e.target.value)}
                              className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#F8457C] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-700 mb-0.5">
                              Descrição do Benefício *
                            </label>
                            <input
                              type="text"
                              value={editBenefitDesc}
                              onChange={(e) => setEditBenefitDesc(e.target.value)}
                              className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#F8457C] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-700 mb-0.5">
                              Ícone
                            </label>
                            <select
                              value={editBenefitIcon}
                              onChange={(e) => setEditBenefitIcon(e.target.value)}
                              className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#F8457C] focus:outline-none"
                            >
                              <option value="Heart">❤️ Heart (Atendimento / Afeto)</option>
                              <option value="ShieldCheck">🛡️ ShieldCheck (Compra Segura)</option>
                              <option value="Truck">🚚 Truck (Frete & Entrega)</option>
                              <option value="Sparkles">✨ Sparkles (Qualidade Excepcional)</option>
                              <option value="Clock">⏱️ Clock (Agilidade / Horário)</option>
                              <option value="Award">🏆 Award (Qualidade Garantida)</option>
                              <option value="Gift">🎁 Gift (Brindes & Mimos)</option>
                              <option value="ThumbsUp">👍 ThumbsUp (Satisfação)</option>
                            </select>
                          </div>
                          <div className="flex justify-end gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => setEditingBenefitIndex(null)}
                              className="px-2.5 py-1 text-xs text-slate-500 hover:bg-slate-100 rounded-lg"
                            >
                              Cancelar
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (!editBenefitTitle.trim() || !editBenefitDesc.trim()) {
                                  alert('Preencha o título e a descrição do benefício.');
                                  return;
                                }
                                const currentItems = [...(selectedBlock.items || [])];
                                currentItems[editingBenefitIndex] = {
                                  ...currentItems[editingBenefitIndex],
                                  title: editBenefitTitle.trim(),
                                  description: editBenefitDesc.trim(),
                                  icon: editBenefitIcon,
                                };
                                handleUpdateSelectedBlock({ items: currentItems });
                                setEditingBenefitIndex(null);
                              }}
                              className="px-3 py-1 bg-[#F8457C] text-white font-bold text-xs rounded-lg hover:bg-[#e0346a]"
                            >
                              Salvar Alterações
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Lista de Benefícios */}
                      <div className="space-y-2">
                        {(selectedBlock.items || []).map((b: any, idx: number) => {
                          const isHidden = b.visible === false || b.hidden === true;
                          const isDeleting = confirmDeleteBenefitIndex === idx;

                          return (
                            <div
                              key={idx}
                              className={`p-2.5 bg-white border rounded-xl text-xs space-y-1.5 transition-all ${
                                isHidden ? 'opacity-60 border-slate-200' : 'border-slate-200 shadow-2xs'
                              }`}
                            >
                              {isDeleting ? (
                                <div className="p-2 bg-rose-50 border border-rose-200 rounded-lg space-y-2">
                                  <p className="text-[11px] font-semibold text-rose-800">
                                    Confirmar exclusão deste benefício?
                                  </p>
                                  <div className="flex justify-end gap-2">
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteBenefitIndex(null)}
                                      className="px-2 py-0.5 text-[11px] text-slate-600 hover:bg-slate-100 rounded"
                                    >
                                      Cancelar
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        handleDeleteItem(idx);
                                        setConfirmDeleteBenefitIndex(null);
                                      }}
                                      className="px-2 py-0.5 bg-rose-600 text-white font-bold text-[11px] rounded hover:bg-rose-700"
                                    >
                                      Excluir
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <>
                                  <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-1.5 min-w-0">
                                      <span className="text-[#F8457C] font-bold shrink-0">
                                        {b.icon === 'Truck' && <Truck className="w-3.5 h-3.5" />}
                                        {b.icon === 'ShieldCheck' && <ShieldCheck className="w-3.5 h-3.5" />}
                                        {b.icon === 'Heart' && <Heart className="w-3.5 h-3.5 fill-current" />}
                                        {b.icon === 'Clock' && <Clock className="w-3.5 h-3.5" />}
                                        {b.icon === 'Award' && <Award className="w-3.5 h-3.5" />}
                                        {b.icon === 'Gift' && <Gift className="w-3.5 h-3.5" />}
                                        {b.icon === 'ThumbsUp' && <ThumbsUp className="w-3.5 h-3.5" />}
                                        {b.icon !== 'Truck' &&
                                          b.icon !== 'ShieldCheck' &&
                                          b.icon !== 'Heart' &&
                                          b.icon !== 'Clock' &&
                                          b.icon !== 'Award' &&
                                          b.icon !== 'Gift' &&
                                          b.icon !== 'ThumbsUp' && (
                                            <Sparkles className="w-3.5 h-3.5" />
                                          )}
                                      </span>
                                      <span className="font-bold text-slate-800 truncate">
                                        {b.title}
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-0.5 shrink-0">
                                      <button
                                        type="button"
                                        disabled={idx === 0}
                                        onClick={() => handleMoveItem(idx, 'up')}
                                        title="Mover para cima"
                                        className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-20"
                                      >
                                        <MoveUp className="w-3 h-3" />
                                      </button>
                                      <button
                                        type="button"
                                        disabled={idx === (selectedBlock.items?.length || 0) - 1}
                                        onClick={() => handleMoveItem(idx, 'down')}
                                        title="Mover para baixo"
                                        className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-20"
                                      >
                                        <MoveDown className="w-3 h-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleToggleItemVisibility(idx)}
                                        title={isHidden ? 'Ativar benefício' : 'Ocultar benefício'}
                                        className={`p-1 ${isHidden ? 'text-slate-400' : 'text-[#F8457C]'}`}
                                      >
                                        {isHidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEditingBenefitIndex(idx);
                                          setEditBenefitTitle(b.title);
                                          setEditBenefitDesc(b.description);
                                          setEditBenefitIcon(b.icon || 'Heart');
                                        }}
                                        title="Editar benefício"
                                        className="p-1 text-slate-500 hover:text-[#F8457C]"
                                      >
                                        <Edit2 className="w-3 h-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteBenefitIndex(idx)}
                                        title="Excluir benefício"
                                        className="p-1 text-slate-400 hover:text-rose-500"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    </div>
                                  </div>
                                  <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                                    {b.description}
                                  </p>
                                  {isHidden && (
                                    <span className="text-[10px] text-amber-600 font-semibold block">
                                      (Benefício oculto na loja)
                                    </span>
                                  )}
                                </>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* 2. GERENCIADOR DE DEPOIMENTOS */}
                  {selectedBlock.type === 'testimonials' && (
                    <div className="pt-3 border-t border-slate-200 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-slate-800 uppercase tracking-wider">
                          Depoimentos ({selectedBlock.items?.length || 0})
                        </span>
                        {!isAddingTestimonial && editingTestimonialIndex === null && (
                          <button
                            type="button"
                            onClick={() => {
                              setIsAddingTestimonial(true);
                              setNewTestimonialName('');
                              setNewTestimonialCity('');
                              setNewTestimonialText('');
                              setNewTestimonialRating(5);
                              setNewTestimonialImageUrl('');
                            }}
                            className="px-2 py-1 bg-[#FFF5F8] text-[#F8457C] hover:bg-[#FCE7EF] border border-[#FCE7EF] rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors"
                          >
                            <Plus className="w-3 h-3" />
                            <span>+ Adicionar Depoimento</span>
                          </button>
                        )}
                      </div>

                      {/* Form: Adicionar Depoimento */}
                      {isAddingTestimonial && (
                        <div className="p-3 bg-white border border-[#FCE7EF] rounded-xl space-y-2 shadow-xs animate-in fade-in">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold text-[#F8457C]">Novo Depoimento</span>
                            <button
                              type="button"
                              onClick={() => setIsAddingTestimonial(false)}
                              className="text-slate-400 hover:text-slate-600"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="block text-[10px] font-bold text-slate-700 mb-0.5">
                                Nome do Cliente *
                              </label>
                              <input
                                type="text"
                                value={newTestimonialName}
                                onChange={(e) => setNewTestimonialName(e.target.value)}
                                placeholder="Ex: Maria Clara"
                                className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#F8457C] focus:outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold text-slate-700 mb-0.5">
                                Cidade / Estado (opcional)
                              </label>
                              <input
                                type="text"
                                value={newTestimonialCity}
                                onChange={(e) => setNewTestimonialCity(e.target.value)}
                                placeholder="Ex: Curitiba, PR"
                                className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#F8457C] focus:outline-none"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-700 mb-0.5">
                              Texto do Depoimento *
                            </label>
                            <textarea
                              rows={2}
                              value={newTestimonialText}
                              onChange={(e) => setNewTestimonialText(e.target.value)}
                              placeholder="Depoimento real do cliente..."
                              className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#F8457C] focus:outline-none"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="block text-[10px] font-bold text-slate-700 mb-0.5">
                                Estrelas (opcional)
                              </label>
                              <select
                                value={newTestimonialRating}
                                onChange={(e) => setNewTestimonialRating(Number(e.target.value))}
                                className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#F8457C] focus:outline-none"
                              >
                                <option value={5}>★★★★★ (5 estrelas)</option>
                                <option value={4}>★★★★☆ (4 estrelas)</option>
                                <option value={3}>★★★☆☆ (3 estrelas)</option>
                                <option value={0}>Sem estrelas</option>
                              </select>
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold text-slate-700 mb-0.5">
                                Foto URL (opcional)
                              </label>
                              <input
                                type="text"
                                value={newTestimonialImageUrl}
                                onChange={(e) => setNewTestimonialImageUrl(e.target.value)}
                                placeholder="URL da foto"
                                className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#F8457C] focus:outline-none"
                              />
                            </div>
                          </div>
                          <div className="flex justify-end gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => setIsAddingTestimonial(false)}
                              className="px-2.5 py-1 text-xs text-slate-500 hover:bg-slate-100 rounded-lg"
                            >
                              Cancelar
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (!newTestimonialName.trim() || !newTestimonialText.trim()) {
                                  alert('Informe o nome e o texto do depoimento.');
                                  return;
                                }
                                const currentItems = selectedBlock.items || [];
                                const updated = [
                                  ...currentItems,
                                  {
                                    name: newTestimonialName.trim(),
                                    city: newTestimonialCity.trim(),
                                    text: newTestimonialText.trim(),
                                    rating: newTestimonialRating,
                                    imageUrl: newTestimonialImageUrl.trim(),
                                    visible: true,
                                  },
                                ];
                                handleUpdateSelectedBlock({ items: updated });
                                setIsAddingTestimonial(false);
                                setNewTestimonialName('');
                                setNewTestimonialCity('');
                                setNewTestimonialText('');
                              }}
                              className="px-3 py-1 bg-[#F8457C] text-white font-bold text-xs rounded-lg hover:bg-[#e0346a]"
                            >
                              Salvar Depoimento
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Form: Editar Depoimento Existente */}
                      {editingTestimonialIndex !== null && (
                        <div className="p-3 bg-white border border-[#FCE7EF] rounded-xl space-y-2 shadow-xs animate-in fade-in">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold text-[#F8457C]">Editar Depoimento</span>
                            <button
                              type="button"
                              onClick={() => setEditingTestimonialIndex(null)}
                              className="text-slate-400 hover:text-slate-600"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="block text-[10px] font-bold text-slate-700 mb-0.5">
                                Nome do Cliente *
                              </label>
                              <input
                                type="text"
                                value={editTestimonialName}
                                onChange={(e) => setEditTestimonialName(e.target.value)}
                                className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#F8457C] focus:outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold text-slate-700 mb-0.5">
                                Cidade / Estado
                              </label>
                              <input
                                type="text"
                                value={editTestimonialCity}
                                onChange={(e) => setEditTestimonialCity(e.target.value)}
                                className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#F8457C] focus:outline-none"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-700 mb-0.5">
                              Texto do Depoimento *
                            </label>
                            <textarea
                              rows={2}
                              value={editTestimonialText}
                              onChange={(e) => setEditTestimonialText(e.target.value)}
                              className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#F8457C] focus:outline-none"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="block text-[10px] font-bold text-slate-700 mb-0.5">
                                Estrelas
                              </label>
                              <select
                                value={editTestimonialRating}
                                onChange={(e) => setEditTestimonialRating(Number(e.target.value))}
                                className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#F8457C] focus:outline-none"
                              >
                                <option value={5}>★★★★★ (5 estrelas)</option>
                                <option value={4}>★★★★☆ (4 estrelas)</option>
                                <option value={3}>★★★☆☆ (3 estrelas)</option>
                                <option value={0}>Sem estrelas</option>
                              </select>
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold text-slate-700 mb-0.5">
                                Foto URL
                              </label>
                              <input
                                type="text"
                                value={editTestimonialImageUrl}
                                onChange={(e) => setEditTestimonialImageUrl(e.target.value)}
                                className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#F8457C] focus:outline-none"
                              />
                            </div>
                          </div>
                          <div className="flex justify-end gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => setEditingTestimonialIndex(null)}
                              className="px-2.5 py-1 text-xs text-slate-500 hover:bg-slate-100 rounded-lg"
                            >
                              Cancelar
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (!editTestimonialName.trim() || !editTestimonialText.trim()) {
                                  alert('Informe o nome e o texto do depoimento.');
                                  return;
                                }
                                const currentItems = [...(selectedBlock.items || [])];
                                currentItems[editingTestimonialIndex] = {
                                  ...currentItems[editingTestimonialIndex],
                                  name: editTestimonialName.trim(),
                                  city: editTestimonialCity.trim(),
                                  text: editTestimonialText.trim(),
                                  rating: editTestimonialRating,
                                  imageUrl: editTestimonialImageUrl.trim(),
                                };
                                handleUpdateSelectedBlock({ items: currentItems });
                                setEditingTestimonialIndex(null);
                              }}
                              className="px-3 py-1 bg-[#F8457C] text-white font-bold text-xs rounded-lg hover:bg-[#e0346a]"
                            >
                              Salvar Alterações
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Lista de Depoimentos */}
                      <div className="space-y-2">
                        {(selectedBlock.items || []).map((t: any, idx: number) => {
                          const isHidden = t.visible === false || t.hidden === true;
                          const isDeleting = confirmDeleteTestimonialIndex === idx;

                          return (
                            <div
                              key={idx}
                              className={`p-2.5 bg-white border rounded-xl text-xs space-y-1.5 transition-all ${
                                isHidden ? 'opacity-60 border-slate-200' : 'border-slate-200 shadow-2xs'
                              }`}
                            >
                              {isDeleting ? (
                                <div className="p-2 bg-rose-50 border border-rose-200 rounded-lg space-y-2">
                                  <p className="text-[11px] font-semibold text-rose-800">
                                    Confirmar exclusão deste depoimento?
                                  </p>
                                  <div className="flex justify-end gap-2">
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteTestimonialIndex(null)}
                                      className="px-2 py-0.5 text-[11px] text-slate-600 hover:bg-slate-100 rounded"
                                    >
                                      Cancelar
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        handleDeleteItem(idx);
                                        setConfirmDeleteTestimonialIndex(null);
                                      }}
                                      className="px-2 py-0.5 bg-rose-600 text-white font-bold text-[11px] rounded hover:bg-rose-700"
                                    >
                                      Excluir
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <>
                                  <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-1.5 min-w-0">
                                      <span className="font-bold text-slate-800 truncate">
                                        {idx + 1}. {t.name}
                                      </span>
                                      {t.rating > 0 && (
                                        <span className="text-amber-500 text-[10px] font-bold shrink-0">
                                          ★ {t.rating}
                                        </span>
                                      )}
                                    </div>
                                    <div className="flex items-center gap-0.5 shrink-0">
                                      <button
                                        type="button"
                                        disabled={idx === 0}
                                        onClick={() => handleMoveItem(idx, 'up')}
                                        title="Mover para cima"
                                        className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-20"
                                      >
                                        <MoveUp className="w-3 h-3" />
                                      </button>
                                      <button
                                        type="button"
                                        disabled={idx === (selectedBlock.items?.length || 0) - 1}
                                        onClick={() => handleMoveItem(idx, 'down')}
                                        title="Mover para baixo"
                                        className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-20"
                                      >
                                        <MoveDown className="w-3 h-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleToggleItemVisibility(idx)}
                                        title={isHidden ? 'Ativar depoimento' : 'Ocultar depoimento'}
                                        className={`p-1 ${isHidden ? 'text-slate-400' : 'text-[#F8457C]'}`}
                                      >
                                        {isHidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEditingTestimonialIndex(idx);
                                          setEditTestimonialName(t.name);
                                          setEditTestimonialCity(t.city || '');
                                          setEditTestimonialText(t.text);
                                          setEditTestimonialRating(typeof t.rating === 'number' ? t.rating : 5);
                                          setEditTestimonialImageUrl(t.imageUrl || '');
                                        }}
                                        title="Editar depoimento"
                                        className="p-1 text-slate-500 hover:text-[#F8457C]"
                                      >
                                        <Edit2 className="w-3 h-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteTestimonialIndex(idx)}
                                        title="Excluir depoimento"
                                        className="p-1 text-slate-400 hover:text-rose-500"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    </div>
                                  </div>
                                  <p className="text-[11px] text-slate-600 italic line-clamp-2 leading-relaxed">
                                    "{t.text}"
                                  </p>
                                  {isHidden && (
                                    <span className="text-[10px] text-amber-600 font-semibold block">
                                      (Depoimento oculto na loja)
                                    </span>
                                  )}
                                </>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* 3. GERENCIADOR DE PERGUNTAS FREQUENTES (FAQ) */}
                  {selectedBlock.type === 'faq' && (
                    <div className="pt-3 border-t border-slate-200 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-slate-800 uppercase tracking-wider">
                          Dúvidas Frequentes ({selectedBlock.items?.length || 0})
                        </span>
                        {!isAddingFaq && editingFaqIndex === null && (
                          <button
                            type="button"
                            onClick={() => {
                              setIsAddingFaq(true);
                              setNewFaqQuestion('');
                              setNewFaqAnswer('');
                            }}
                            className="px-2 py-1 bg-[#FFF5F8] text-[#F8457C] hover:bg-[#FCE7EF] border border-[#FCE7EF] rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors"
                          >
                            <Plus className="w-3 h-3" />
                            <span>+ Adicionar Pergunta</span>
                          </button>
                        )}
                      </div>

                      {/* Form: Adicionar Nova Pergunta */}
                      {isAddingFaq && (
                        <div className="p-3 bg-white border border-[#FCE7EF] rounded-xl space-y-2 shadow-xs animate-in fade-in">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold text-[#F8457C]">Nova Pergunta</span>
                            <button
                              type="button"
                              onClick={() => setIsAddingFaq(false)}
                              className="text-slate-400 hover:text-slate-600"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-700 mb-0.5">
                              Pergunta *
                            </label>
                            <input
                              type="text"
                              value={newFaqQuestion}
                              onChange={(e) => setNewFaqQuestion(e.target.value)}
                              placeholder="Ex: Como é feito o cálculo do frete?"
                              className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#F8457C] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-700 mb-0.5">
                              Resposta *
                            </label>
                            <textarea
                              rows={3}
                              value={newFaqAnswer}
                              onChange={(e) => setNewFaqAnswer(e.target.value)}
                              placeholder="Escreva a resposta completa..."
                              className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#F8457C] focus:outline-none"
                            />
                          </div>
                          <div className="flex justify-end gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => setIsAddingFaq(false)}
                              className="px-2.5 py-1 text-xs text-slate-500 hover:bg-slate-100 rounded-lg"
                            >
                              Cancelar
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (!newFaqQuestion.trim() || !newFaqAnswer.trim()) {
                                  alert('Preencha a pergunta e a resposta.');
                                  return;
                                }
                                const currentItems = selectedBlock.items || [];
                                const updated = [
                                  ...currentItems,
                                  {
                                    question: newFaqQuestion.trim(),
                                    answer: newFaqAnswer.trim(),
                                    visible: true,
                                  },
                                ];
                                handleUpdateSelectedBlock({ items: updated });
                                setIsAddingFaq(false);
                                setNewFaqQuestion('');
                                setNewFaqAnswer('');
                              }}
                              className="px-3 py-1 bg-[#F8457C] text-white font-bold text-xs rounded-lg hover:bg-[#e0346a]"
                            >
                              Salvar Pergunta
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Form: Editar Pergunta Existente */}
                      {editingFaqIndex !== null && (
                        <div className="p-3 bg-white border border-[#FCE7EF] rounded-xl space-y-2 shadow-xs animate-in fade-in">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold text-[#F8457C]">Editar Pergunta</span>
                            <button
                              type="button"
                              onClick={() => setEditingFaqIndex(null)}
                              className="text-slate-400 hover:text-slate-600"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-700 mb-0.5">
                              Pergunta *
                            </label>
                            <input
                              type="text"
                              value={editFaqQuestion}
                              onChange={(e) => setEditFaqQuestion(e.target.value)}
                              className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#F8457C] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-700 mb-0.5">
                              Resposta *
                            </label>
                            <textarea
                              rows={3}
                              value={editFaqAnswer}
                              onChange={(e) => setEditFaqAnswer(e.target.value)}
                              className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#F8457C] focus:outline-none"
                            />
                          </div>
                          <div className="flex justify-end gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => setEditingFaqIndex(null)}
                              className="px-2.5 py-1 text-xs text-slate-500 hover:bg-slate-100 rounded-lg"
                            >
                              Cancelar
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (!editFaqQuestion.trim() || !editFaqAnswer.trim()) {
                                  alert('Preencha a pergunta e a resposta.');
                                  return;
                                }
                                const currentItems = [...(selectedBlock.items || [])];
                                currentItems[editingFaqIndex] = {
                                  ...currentItems[editingFaqIndex],
                                  question: editFaqQuestion.trim(),
                                  answer: editFaqAnswer.trim(),
                                };
                                handleUpdateSelectedBlock({ items: currentItems });
                                setEditingFaqIndex(null);
                              }}
                              className="px-3 py-1 bg-[#F8457C] text-white font-bold text-xs rounded-lg hover:bg-[#e0346a]"
                            >
                              Salvar Alterações
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Lista de Perguntas */}
                      <div className="space-y-2">
                        {(selectedBlock.items || []).map((faq: any, idx: number) => {
                          const isHidden = faq.visible === false || faq.hidden === true;
                          const isDeleting = confirmDeleteFaqIndex === idx;

                          return (
                            <div
                              key={idx}
                              className={`p-2.5 bg-white border rounded-xl text-xs space-y-1.5 transition-all ${
                                isHidden ? 'opacity-60 border-slate-200' : 'border-slate-200 shadow-2xs'
                              }`}
                            >
                              {isDeleting ? (
                                <div className="p-2 bg-rose-50 border border-rose-200 rounded-lg space-y-2">
                                  <p className="text-[11px] font-semibold text-rose-800">
                                    Confirmar exclusão desta pergunta?
                                  </p>
                                  <div className="flex justify-end gap-2">
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteFaqIndex(null)}
                                      className="px-2 py-0.5 text-[11px] text-slate-600 hover:bg-slate-100 rounded"
                                    >
                                      Cancelar
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        handleDeleteItem(idx);
                                        setConfirmDeleteFaqIndex(null);
                                      }}
                                      className="px-2 py-0.5 bg-rose-600 text-white font-bold text-[11px] rounded hover:bg-rose-700"
                                    >
                                      Excluir
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <>
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-bold text-slate-800 line-clamp-1 flex-1">
                                      {idx + 1}. {faq.question}
                                    </span>
                                    <div className="flex items-center gap-0.5 shrink-0">
                                      <button
                                        type="button"
                                        disabled={idx === 0}
                                        onClick={() => handleMoveItem(idx, 'up')}
                                        title="Mover para cima"
                                        className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-20"
                                      >
                                        <MoveUp className="w-3 h-3" />
                                      </button>
                                      <button
                                        type="button"
                                        disabled={idx === (selectedBlock.items?.length || 0) - 1}
                                        onClick={() => handleMoveItem(idx, 'down')}
                                        title="Mover para baixo"
                                        className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-20"
                                      >
                                        <MoveDown className="w-3 h-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleToggleItemVisibility(idx)}
                                        title={isHidden ? 'Ativar pergunta' : 'Ocultar pergunta'}
                                        className={`p-1 ${isHidden ? 'text-slate-400' : 'text-[#F8457C]'}`}
                                      >
                                        {isHidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEditingFaqIndex(idx);
                                          setEditFaqQuestion(faq.question);
                                          setEditFaqAnswer(faq.answer);
                                        }}
                                        title="Editar pergunta"
                                        className="p-1 text-slate-500 hover:text-[#F8457C]"
                                      >
                                        <Edit2 className="w-3 h-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteFaqIndex(idx)}
                                        title="Excluir pergunta"
                                        className="p-1 text-slate-400 hover:text-rose-500"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    </div>
                                  </div>
                                  <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                                    {faq.answer}
                                  </p>
                                  {isHidden && (
                                    <span className="text-[10px] text-amber-600 font-semibold block">
                                      (Pergunta oculta na loja)
                                    </span>
                                  )}
                                </>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Colors for this block */}
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Fundo da Seção
                      </label>
                      <input
                        type="color"
                        value={selectedBlock.backgroundColor || '#FFFFFF'}
                        onChange={(e) =>
                          handleUpdateSelectedBlock({
                            backgroundColor: e.target.value,
                          })
                        }
                        className="w-full h-8 rounded-lg cursor-pointer border border-slate-200 bg-white p-0.5"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Cor do Texto
                      </label>
                      <input
                        type="color"
                        value={selectedBlock.textColor || '#1F2937'}
                        onChange={(e) =>
                          handleUpdateSelectedBlock({ textColor: e.target.value })
                        }
                        className="w-full h-8 rounded-lg cursor-pointer border border-slate-200 bg-white p-0.5"
                      />
                    </div>
                  </div>

                  {/* Dedicated Save Button per block with Validation & Feedback (Requirement #9) */}
                  <div className="pt-2 space-y-2">
                    {blockSaveError && (
                      <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-800 text-[11px] font-semibold rounded-xl flex items-center gap-1.5 animate-in fade-in">
                        <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                        <span>{blockSaveError}</span>
                      </div>
                    )}
                    {blockSaveStatus && (
                      <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold rounded-xl flex items-center gap-1.5 animate-in fade-in">
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>{blockSaveStatus}</span>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={handleSaveCurrentBlock}
                      className="w-full py-2.5 bg-[#F8457C] hover:bg-[#e0346a] text-white text-xs font-bold rounded-xl shadow-md transition-all flex items-center justify-center gap-1.5"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Salvar Alterações Deste Bloco</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: GLOBAL THEME */}
          {activeTab === 'theme' && (
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <span className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
                Cores Oficiais MR Terapias
              </span>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Cor Principal
                  </label>
                  <input
                    type="color"
                    value={theme.primaryColor}
                    onChange={(e) =>
                      setTheme({ ...theme, primaryColor: e.target.value })
                    }
                    className="w-full h-9 rounded-xl border border-slate-200 bg-white p-0.5 cursor-pointer"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Fundo da Loja
                  </label>
                  <input
                    type="color"
                    value={theme.backgroundColor}
                    onChange={(e) =>
                      setTheme({ ...theme, backgroundColor: e.target.value })
                    }
                    className="w-full h-9 rounded-xl border border-slate-200 bg-white p-0.5 cursor-pointer"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Fonte
                </label>
                <select
                  value={theme.fontFamily}
                  onChange={(e) =>
                    setTheme({ ...theme, fontFamily: e.target.value as any })
                  }
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:border-[#F8457C] focus:outline-none"
                >
                  <option value="Nunito">Nunito (Padrão MR Terapias)</option>
                  <option value="Poppins">Poppins</option>
                  <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
                </select>
              </div>

              <div className="pt-3">
                <button
                  type="button"
                  onClick={handleSaveAll}
                  className="w-full py-2.5 bg-[#F8457C] hover:bg-[#e0346a] text-white text-xs font-bold rounded-xl shadow-md transition-all flex items-center justify-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Salvar Alterações de Tema</span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: VERSIONS */}
          {activeTab === 'versions' && (
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              <span className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
                Histórico de Alterações
              </span>
              {versionLogs.map((ver) => (
                <div
                  key={ver.id}
                  className="p-3 bg-white border border-slate-200 rounded-xl text-xs space-y-1.5 shadow-xs"
                >
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-slate-800">{ver.title}</span>
                    <span className="text-[10px] text-slate-400">{ver.date}</span>
                  </div>
                  <button
                    onClick={() => {
                      setBlocks(ver.blocks);
                      pushHistory(ver.blocks);
                      setSaveStatus('Versão restaurada!');
                      setTimeout(() => setSaveStatus(null), 2000);
                    }}
                    className="px-3 py-1 bg-[#FFF5F8] text-[#F8457C] font-bold rounded-lg border border-[#FCE7EF] hover:bg-[#FCE7EF] text-[11px] transition-colors"
                  >
                    Restaurar esta versão
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Live Canvas / Interactive Preview Viewport */}
        <div className="flex-1 overflow-y-auto bg-slate-200/80 p-4 sm:p-8 flex items-start justify-center">
          <div
            className={`transition-all duration-300 shadow-2xl overflow-hidden bg-white ${
              device === 'mobile'
                ? 'w-[375px] min-h-[667px] rounded-[42px] border-[10px] border-slate-900 my-4'
                : 'w-full max-w-5xl rounded-2xl border border-slate-300'
            }`}
            style={{
              backgroundColor: theme.backgroundColor,
              color: theme.textColor,
              fontFamily: theme.fontFamily,
            }}
          >
            {/* Mobile Notch Bar */}
            {device === 'mobile' && (
              <div className="h-6 bg-slate-900 flex items-center justify-center">
                <div className="w-24 h-3.5 bg-black rounded-b-xl" />
              </div>
            )}

            {/* Live Store Header Preview */}
            <div className="px-5 py-4 border-b border-black/5 bg-white flex items-center justify-between">
              <div>
                <span className="font-black text-base tracking-tight text-slate-900">
                  {store.name}
                </span>
                <span className="text-[10px] text-slate-500 block">
                  {store.businessCategory}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[#F8457C] bg-[#FFF5F8] px-2.5 py-1 rounded-full border border-[#FCE7EF]">
                  ♡ Loja Online
                </span>
              </div>
            </div>

            {/* Live Visual Blocks Render */}
            <div className="divide-y divide-black/5">
              {blocks
                .filter((b) => b.isVisible)
                .sort((a, b) => a.order - b.order)
                .map((block) => (
                  <div
                    key={block.id}
                    onClick={() => setSelectedBlockId(block.id)}
                    className={`relative transition-all cursor-pointer group ${
                      selectedBlockId === block.id
                        ? 'ring-2 ring-[#F8457C] ring-offset-2'
                        : ''
                    }`}
                    style={{
                      backgroundColor: block.backgroundColor,
                      color: block.textColor,
                    }}
                  >
                    {selectedBlockId === block.id && (
                      <div className="absolute top-2 right-2 z-20 bg-[#F8457C] text-white text-[10px] font-bold px-2 py-0.5 rounded shadow">
                        Editando
                      </div>
                    )}

                    {block.type === 'announcement' && (
                      <div className="py-2 px-4 text-xs font-semibold text-center">
                        {block.title}
                      </div>
                    )}

                    {block.type === 'hero_banner' && (
                      <div className="p-6 sm:p-10 grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                        <div className="space-y-3">
                          <h2 className="text-2xl sm:text-3xl font-black leading-tight">
                            {block.title}
                          </h2>
                          <p className="text-xs text-slate-600 leading-relaxed">
                            {block.subtitle}
                          </p>
                          {block.buttonText && (
                            <button
                              className="px-5 py-2.5 text-xs font-bold text-white rounded-xl shadow"
                              style={{ backgroundColor: theme.primaryColor }}
                            >
                              {block.buttonText}
                            </button>
                          )}
                        </div>
                        <div className="rounded-2xl overflow-hidden aspect-video bg-slate-100 shadow-sm">
                          <img
                            src={
                              block.imageUrl ||
                              '/src/assets/images/boutique_hero_banner_1792254806613.jpg'
                            }
                            alt=""
                            className="w-full h-full object-cover"
                          />
                        </div>
                      </div>
                    )}

                    {block.type === 'benefits_strip' && (
                      <div className="p-6 bg-white">
                        {block.title && (
                          <h4 className="font-bold text-sm text-center mb-4 text-slate-800">
                            {block.title}
                          </h4>
                        )}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                          {(block.items || [])
                            .filter((it: any) => it.visible !== false && !it.hidden)
                            .map((it: any, i: number) => (
                              <div
                                key={i}
                                className="p-3 rounded-xl bg-slate-50 text-center flex flex-col items-center"
                              >
                                <div className="w-8 h-8 rounded-lg bg-[#FFF5F8] text-[#F8457C] flex items-center justify-center mb-1.5 shrink-0">
                                  {it.icon === 'Truck' && <Truck className="w-4 h-4" />}
                                  {it.icon === 'ShieldCheck' && <ShieldCheck className="w-4 h-4" />}
                                  {it.icon === 'Heart' && <Heart className="w-4 h-4 fill-current" />}
                                  {it.icon === 'Clock' && <Clock className="w-4 h-4" />}
                                  {it.icon === 'Award' && <Award className="w-4 h-4" />}
                                  {it.icon === 'Gift' && <Gift className="w-4 h-4" />}
                                  {it.icon === 'ThumbsUp' && <ThumbsUp className="w-4 h-4" />}
                                  {it.icon !== 'Truck' &&
                                    it.icon !== 'ShieldCheck' &&
                                    it.icon !== 'Heart' &&
                                    it.icon !== 'Clock' &&
                                    it.icon !== 'Award' &&
                                    it.icon !== 'Gift' &&
                                    it.icon !== 'ThumbsUp' && (
                                      <Sparkles className="w-4 h-4" />
                                    )}
                                </div>
                                <span className="font-bold text-xs text-slate-800 block">
                                  {it.title}
                                </span>
                                <span className="text-[10px] text-slate-500 block mt-0.5 leading-snug">
                                  {it.description}
                                </span>
                              </div>
                            ))}
                        </div>
                      </div>
                    )}

                    {block.type === 'categories_strip' && (
                      <div className="p-6 bg-white text-center">
                        <h4 className="font-bold text-sm text-slate-800 mb-1">
                          {block.title}
                        </h4>
                        <p className="text-xs text-slate-500">{block.subtitle}</p>
                      </div>
                    )}

                    {block.type === 'featured_products' && (
                      <div className="p-6 sm:p-8 space-y-3">
                        <div className="text-center">
                          <h3 className="font-extrabold text-lg text-slate-900">
                            {block.title}
                          </h3>
                          <p className="text-xs text-slate-500">{block.subtitle}</p>
                        </div>
                        <div className="p-4 bg-slate-50 rounded-2xl border border-dashed border-slate-200 text-center text-xs text-slate-500">
                          Vitrine dinâmica de produtos sincronizada com seu catálogo real
                        </div>
                      </div>
                    )}

                    {block.type === 'testimonials' && (
                      <div className="p-6 bg-[#FFF5F8]">
                        <h4 className="font-extrabold text-sm text-center mb-3">
                          {block.title}
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {(block.items || [])
                            .filter((it: any) => it.visible !== false && !it.hidden)
                            .map((it: any, i: number) => {
                              const starCount =
                                typeof it.rating === 'number' && it.rating > 0 ? it.rating : 5;
                              const hasRating =
                                it.rating !== 0 && it.rating !== null && it.rating !== undefined;

                              return (
                                <div
                                  key={i}
                                  className="p-3.5 bg-white rounded-xl text-xs space-y-2 shadow-xs border border-[#FCE7EF]"
                                >
                                  {hasRating && (
                                    <div className="flex gap-0.5 text-amber-400">
                                      {[...Array(starCount)].map((_, s) => (
                                        <Star key={s} className="w-3 h-3 fill-current" />
                                      ))}
                                    </div>
                                  )}
                                  <p className="italic text-slate-700 leading-relaxed">
                                    "{it.text}"
                                  </p>
                                  <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
                                    {it.imageUrl ? (
                                      <img
                                        src={it.imageUrl}
                                        alt={it.name}
                                        className="w-7 h-7 rounded-full object-cover border border-[#FCE7EF] shrink-0"
                                      />
                                    ) : (
                                      <div className="w-7 h-7 rounded-full bg-[#FFF5F8] text-[#F8457C] font-bold text-[10px] flex items-center justify-center border border-[#FCE7EF] shrink-0">
                                        {it.name ? it.name.charAt(0).toUpperCase() : 'C'}
                                      </div>
                                    )}
                                    <div>
                                      <span className="font-bold block text-slate-900 leading-tight">
                                        {it.name}
                                      </span>
                                      {it.city && (
                                        <span className="text-[10px] text-slate-400 block">
                                          {it.city}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                        </div>
                      </div>
                    )}

                    {block.type === 'faq' && (
                      <div className="p-6 bg-white space-y-2.5">
                        <h4 className="font-extrabold text-sm text-center mb-3">
                          {block.title}
                        </h4>
                        {(block.items || [])
                          .filter((faq: any) => faq.visible !== false && !faq.hidden)
                          .map((faq: any, i: number) => {
                            const isOpen = previewOpenFaq.includes(i);
                            return (
                              <div
                                key={i}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setPreviewOpenFaq((prev) =>
                                    prev.includes(i) ? prev.filter((idx) => idx !== i) : [...prev, i]
                                  );
                                }}
                                className="p-3 bg-slate-50 rounded-xl text-xs cursor-pointer border border-slate-100 hover:border-[#F8457C] transition-colors select-none"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-bold text-slate-900 block">
                                    {faq.question}
                                  </span>
                                  {isOpen ? (
                                    <ChevronUp className="w-3.5 h-3.5 text-[#F8457C] shrink-0" />
                                  ) : (
                                    <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                  )}
                                </div>
                                {isOpen && (
                                  <span className="text-slate-600 block mt-1.5 pt-1.5 border-t border-slate-200 animate-in fade-in leading-relaxed">
                                    {faq.answer}
                                  </span>
                                )}
                              </div>
                            );
                          })}
                      </div>
                    )}
                  </div>
                ))}
            </div>

            {/* Live Footer Preview */}
            <div className="p-6 bg-white border-t border-black/5 text-center text-xs text-slate-400">
              © {store.name} · Loja Virtual Exclusiva ♡
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

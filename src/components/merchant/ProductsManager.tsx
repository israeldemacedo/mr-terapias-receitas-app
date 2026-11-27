import React, { useState, useRef } from 'react';
import {
  Plus,
  Search,
  Edit,
  Trash2,
  X,
  Package,
  Check,
  AlertCircle,
  Tag,
  Upload,
  Sparkles,
  Save,
  Image as ImageIcon,
} from 'lucide-react';
import { Product, Store, Category, ProductVariation } from '../../types';
import { EasyStoreDatabase } from '../../services/storage';

interface ProductsManagerProps {
  store: Store;
}

export const ProductsManager: React.FC<ProductsManagerProps> = ({ store }) => {
  const [products, setProducts] = useState<Product[]>(() =>
    EasyStoreDatabase.getProducts(store.id)
  );
  const [categories, setCategories] = useState<Category[]>(() =>
    EasyStoreDatabase.getCategories(store.id)
  );
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Form Fields
  const [name, setName] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [promotionalPrice, setPromotionalPrice] = useState('');
  const [sku, setSku] = useState('');
  const [stock, setStock] = useState('10');
  const [minStockAlert, setMinStockAlert] = useState('2');
  const [categoryId, setCategoryId] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [weightKg, setWeightKg] = useState('0.4');
  const [lengthCm, setLengthCm] = useState('15');
  const [widthCm, setWidthCm] = useState('15');
  const [heightCm, setHeightCm] = useState('10');
  const [isFeatured, setIsFeatured] = useState(false);
  const [isActive, setIsActive] = useState(true);

  // Variations
  const [variations, setVariations] = useState<ProductVariation[]>([]);
  const [newVarName, setNewVarName] = useState('');
  const [newVarOptions, setNewVarOptions] = useState('');

  // UI feedback & confirmation dialogs (safe for iFrames, no window.confirm/alert)
  const [feedback, setFeedback] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [itemToDelete, setItemToDelete] = useState<Product | null>(null);
  const [isClearCatalogConfirmOpen, setIsClearCatalogConfirmOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const reloadProducts = () => {
    setProducts(EasyStoreDatabase.getProducts(store.id));
    setCategories(EasyStoreDatabase.getCategories(store.id));
  };

  const handleOpenCreate = () => {
    setEditingProduct(null);
    setName('');
    setShortDescription('');
    setDescription('');
    setPrice('');
    setPromotionalPrice('');
    setSku(`MR-${Math.floor(100 + Math.random() * 900)}`);
    setStock('10');
    setMinStockAlert('2');
    setCategoryId(categories[0]?.id || '');
    setImageUrl('');
    setWeightKg('0.4');
    setLengthCm('15');
    setWidthCm('15');
    setHeightCm('10');
    setIsFeatured(false);
    setIsActive(true);
    setVariations([]);
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (prod: Product) => {
    setEditingProduct(prod);
    setName(prod.name);
    setShortDescription(prod.shortDescription || '');
    setDescription(prod.description || '');
    setPrice(prod.price.toString());
    setPromotionalPrice(prod.promotionalPrice ? prod.promotionalPrice.toString() : '');
    setSku(prod.sku);
    setStock(prod.stock.toString());
    setMinStockAlert(prod.minStockAlert.toString());
    setCategoryId(prod.categoryId || '');
    setImageUrl(prod.images[0] || '');
    setWeightKg(prod.weightKg.toString());
    setLengthCm(prod.lengthCm.toString());
    setWidthCm(prod.widthCm.toString());
    setHeightCm(prod.heightCm.toString());
    setIsFeatured(prod.isFeatured);
    setIsActive(prod.isActive);
    setVariations(prod.variations || []);
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleAddVariation = () => {
    if (!newVarName.trim() || !newVarOptions.trim()) return;
    const opts = newVarOptions.split(',').map((o) => o.trim()).filter(Boolean);
    setVariations([...variations, { name: newVarName.trim(), options: opts }]);
    setNewVarName('');
    setNewVarOptions('');
  };

  const handleRemoveVariation = (idx: number) => {
    setVariations(variations.filter((_, i) => i !== idx));
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanPrice = parseFloat(price.replace(',', '.'));
    const cleanPromo = promotionalPrice ? parseFloat(promotionalPrice.replace(',', '.')) : undefined;

    if (isNaN(cleanPrice) || cleanPrice <= 0) {
      setFormError('Informe um preço válido maior que zero.');
      return;
    }

    if (!name.trim()) {
      setFormError('Informe o nome do produto.');
      return;
    }

    const payload = {
      storeId: store.id,
      name: name.trim(),
      slug: name
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]/g, '-')
        .replace(/-+/g, '-'),
      shortDescription: shortDescription.trim(),
      description: description.trim(),
      price: cleanPrice,
      promotionalPrice: cleanPromo && cleanPromo > 0 ? cleanPromo : undefined,
      sku: sku.trim() || `MR-${Date.now().toString().slice(-4)}`,
      stock: 999,
      minStockAlert: 0,
      categoryId,
      images: imageUrl ? [imageUrl] : ['/src/assets/images/boutique_hero_banner_1792254806613.jpg'],
      variations,
      weightKg: parseFloat(weightKg) || 0.4,
      lengthCm: parseInt(lengthCm, 10) || 15,
      widthCm: parseInt(widthCm, 10) || 15,
      heightCm: parseInt(heightCm, 10) || 10,
      isFeatured,
      isActive,
    };

    if (editingProduct) {
      EasyStoreDatabase.updateProduct(editingProduct.id, payload);
      setFeedback('Produto atualizado com sucesso!');
    } else {
      EasyStoreDatabase.createProduct(payload);
      setFeedback('Produto cadastrado com sucesso!');
    }

    setIsModalOpen(false);
    reloadProducts();
    setTimeout(() => setFeedback(null), 3000);
  };

  const handleConfirmDelete = () => {
    if (!itemToDelete) return;
    EasyStoreDatabase.deleteProduct(itemToDelete.id);
    setItemToDelete(null);
    reloadProducts();
    setFeedback('Produto excluído com sucesso.');
    setTimeout(() => setFeedback(null), 3000);
  };

  const handleConfirmClearCatalog = () => {
    EasyStoreDatabase.clearStoreProducts(store.id);
    setIsClearCatalogConfirmOpen(false);
    reloadProducts();
    setFeedback('Catálogo limpo com sucesso.');
    setTimeout(() => setFeedback(null), 3000);
  };

  const filtered = products.filter((p) => {
    const matchesCat = categoryFilter === 'all' || p.categoryId === categoryFilter;
    const matchesSearch =
      !search ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase());
    return matchesCat && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Hidden file input for photo upload */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileUpload}
        accept="image/*"
        className="hidden"
      />

      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-[#1F2937]">Catálogo de Produtos</h2>
          <p className="text-xs text-[#6B7280]">
            Cadastre e gerencie seus produtos exclusivos da MR Terapias.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {products.length > 0 && (
            <button
              onClick={() => setIsClearCatalogConfirmOpen(true)}
              className="px-3.5 py-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 border border-slate-200 rounded-xl transition-all text-xs font-semibold"
            >
              Limpar Catálogo
            </button>
          )}

          <button
            onClick={handleOpenCreate}
            className="px-4 py-2 bg-[#F8457C] hover:bg-[#e0346a] text-white font-bold rounded-xl shadow-md shadow-[#F8457C]/20 transition-all flex items-center gap-2 text-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Novo Produto</span>
          </button>
        </div>
      </div>

      {/* Toast Feedback */}
      {feedback && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold rounded-xl flex items-center gap-2 animate-in fade-in duration-150">
          <Check className="w-4 h-4 text-emerald-600" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Empty State Banner if 0 products (Requirement #3) */}
      {products.length === 0 && (
        <div className="p-10 bg-white rounded-3xl border border-[#FCE7EF] text-center space-y-4 shadow-xs">
          <div className="w-16 h-16 rounded-3xl bg-[#FFF5F8] text-[#F8457C] border border-[#FCE7EF] flex items-center justify-center mx-auto shadow-inner">
            <Package className="w-8 h-8" />
          </div>
          <div className="max-w-md mx-auto space-y-1">
            <h3 className="font-extrabold text-base text-[#1F2937]">
              Nenhum produto cadastrado. Adicione seu primeiro produto.
            </h3>
            <p className="text-xs text-[#6B7280]">
              Cadastre fotos, preços e descrições para começar a receber encomendas.
            </p>
          </div>
          <div className="pt-2">
            <button
              onClick={handleOpenCreate}
              className="px-6 py-3 bg-[#F8457C] hover:bg-[#e0346a] text-white font-bold rounded-xl shadow-md text-xs inline-flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>Novo Produto</span>
            </button>
          </div>
        </div>
      )}

      {/* Filter and Search Bar */}
      {products.length > 0 && (
        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 flex flex-col sm:flex-row gap-3 items-center justify-between shadow-xs">
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nome ou SKU..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-transparent rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <span className="text-xs text-slate-500 whitespace-nowrap">Categoria:</span>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:border-[#F8457C] focus:outline-none"
            >
              <option value="all">Todas as Categorias</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Products Table (Responsive and overflow-safe) */}
      {products.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto min-w-full">
            <table className="w-full text-left text-xs whitespace-nowrap">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Produto</th>
                  <th className="py-3 px-4">Categoria</th>
                  <th className="py-3 px-4">Preço</th>
                  <th className="py-3 px-4">Condição</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-500">
                      Nenhum produto encontrado com os filtros atuais.
                    </td>
                  </tr>
                ) : (
                  filtered.map((prod) => (
                    <tr key={prod.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl overflow-hidden bg-slate-100 shrink-0 border border-slate-200 flex items-center justify-center">
                            {prod.images[0] ? (
                              <img
                                src={prod.images[0]}
                                alt=""
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <ImageIcon className="w-5 h-5 text-slate-400" />
                            )}
                          </div>
                          <div>
                            <span className="font-bold text-slate-900 block">{prod.name}</span>
                            <span className="text-[10px] text-slate-400 font-mono">SKU: {prod.sku}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {categories.find((c) => c.id === prod.categoryId)?.name || 'Sem Categoria'}
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-black text-slate-900 tabular-nums">
                          R$ {prod.price.toFixed(2)}
                        </span>
                        {prod.promotionalPrice && (
                          <span className="text-[10px] text-emerald-600 font-bold block">
                            Promo: R$ {prod.promotionalPrice.toFixed(2)}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#FFF5F8] text-[#F8457C] border border-[#FCE7EF] inline-flex items-center gap-1">
                          <Sparkles className="w-3 h-3 text-[#F8457C]" />
                          Sob Encomenda
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            prod.isActive
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {prod.isActive ? 'Ativo' : 'Pausado'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleOpenEdit(prod)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-[#F8457C] hover:bg-[#FFF5F8] transition-colors"
                            title="Editar Produto"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setItemToDelete(prod)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                            title="Excluir Produto"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Confirmation Modal for Delete Single Product */}
      {itemToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full space-y-4 border border-slate-200 shadow-2xl text-center">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-base text-slate-900">Excluir Produto?</h4>
              <p className="text-xs text-slate-500 mt-1">
                Tem certeza que deseja excluir "<strong>{itemToDelete.name}</strong>"? Esta ação é definitiva e o produto não reaparecerá.
              </p>
            </div>
            <div className="flex gap-2 justify-center pt-2">
              <button
                onClick={() => setItemToDelete(null)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                Cancelar
              </button>
              <button
                onClick={handleConfirmDelete}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-md"
              >
                Confirmar Exclusão
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal for Clear Catalog */}
      {isClearCatalogConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full space-y-4 border border-slate-200 shadow-2xl text-center">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-base text-slate-900">Limpar Catálogo Completo?</h4>
              <p className="text-xs text-slate-500 mt-1">
                Todos os produtos cadastrados serão removidos permanentemente. O catálogo ficará 100% vazio.
              </p>
            </div>
            <div className="flex gap-2 justify-center pt-2">
              <button
                onClick={() => setIsClearCatalogConfirmOpen(false)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                Cancelar
              </button>
              <button
                onClick={handleConfirmClearCatalog}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-md"
              >
                Sim, Limpar Catálogo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Product Create/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col">
            <div className="px-6 py-4 bg-[#FFF5F8] border-b border-[#FCE7EF] flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-sm">
                {editingProduct ? 'Editar Produto' : 'Novo Produto'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:bg-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="p-6 overflow-y-auto space-y-4">
              {formError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nome do Produto *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nome do produto"
                  className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Categoria</label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none"
                  >
                    <option value="">Sem Categoria</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Código SKU</label>
                  <input
                    type="text"
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    placeholder="MR-001"
                    className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none uppercase font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Preço (R$) *</label>
                  <input
                    type="text"
                    required
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Preço Promo (R$)</label>
                  <input
                    type="text"
                    value={promotionalPrice}
                    onChange={(e) => setPromotionalPrice(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none tabular-nums"
                  />
                </div>
              </div>

              {/* Condição do Produto: Produzido Sob Encomenda */}
              <div className="p-3 bg-[#FFF5F8] border border-[#FCE7EF] rounded-2xl flex items-center justify-between text-xs">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-white border border-[#FCE7EF] flex items-center justify-center text-[#F8457C] shrink-0">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-bold text-[#1F2937] block">
                      Condição: <span className="text-[#F8457C]">Produzido Sob Encomenda</span>
                    </span>
                    <span className="text-[11px] text-[#6B7280] block">
                      Produto artesanal sem bloqueio de estoque, sempre pronto para receber encomendas.
                    </span>
                  </div>
                </div>
                <span className="px-2.5 py-1 bg-white text-[#F8457C] font-extrabold text-[10px] rounded-lg border border-[#FCE7EF]">
                  Artesanal
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Descrição Breve</label>
                <input
                  type="text"
                  value={shortDescription}
                  onChange={(e) => setShortDescription(e.target.value)}
                  placeholder="Resumo do produto para o cartão da loja"
                  className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Descrição Completa</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Detalhes, benefícios, modo de uso..."
                  className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none"
                />
              </div>

              {/* Photo Input & Gallery Picker (Requirement #9 & #3) */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Fotografia do Produto</label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="URL da fotografia ou faça upload abaixo"
                    className="flex-1 px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3.5 py-2 bg-[#F8457C] hover:bg-[#e0346a] text-white font-bold text-xs rounded-xl shadow-xs flex items-center gap-1.5 shrink-0"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Trocar Foto</span>
                  </button>
                </div>

                {imageUrl && (
                  <div className="w-20 h-20 rounded-xl overflow-hidden border border-slate-200 bg-slate-50 mt-1">
                    <img src={imageUrl} alt="Pré-visualização" className="w-full h-full object-cover" />
                  </div>
                )}
              </div>

              {/* Variations */}
              <div className="pt-2 border-t border-slate-200">
                <span className="block text-xs font-bold text-slate-800 mb-1.5">
                  Variações (Ex: Aroma, Tamanho, Cor)
                </span>
                {variations.length > 0 && (
                  <div className="space-y-1.5 mb-2">
                    {variations.map((v, i) => (
                      <div
                        key={i}
                        className="p-2 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs"
                      >
                        <div>
                          <strong>{v.name}:</strong> {v.options.join(', ')}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveVariation(i)}
                          className="text-rose-500 hover:underline text-[11px]"
                        >
                          Remover
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newVarName}
                    onChange={(e) => setNewVarName(e.target.value)}
                    placeholder="Tipo (Ex: Aroma)"
                    className="w-1/3 px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                  />
                  <input
                    type="text"
                    value={newVarOptions}
                    onChange={(e) => setNewVarOptions(e.target.value)}
                    placeholder="Opções separadas por vírgula"
                    className="flex-1 px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                  />
                  <button
                    type="button"
                    onClick={handleAddVariation}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-[#FFF5F8] text-[#F8457C] font-bold text-xs rounded-xl border border-slate-200"
                  >
                    + Adicionar
                  </button>
                </div>
              </div>

              {/* Dimensões e Peso para frete */}
              <div className="grid grid-cols-4 gap-2 pt-2 border-t border-slate-200">
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 mb-0.5">Peso (kg)</label>
                  <input
                    type="text"
                    value={weightKg}
                    onChange={(e) => setWeightKg(e.target.value)}
                    className="w-full px-2 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 mb-0.5">Comp. (cm)</label>
                  <input
                    type="number"
                    value={lengthCm}
                    onChange={(e) => setLengthCm(e.target.value)}
                    className="w-full px-2 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 mb-0.5">Larg. (cm)</label>
                  <input
                    type="number"
                    value={widthCm}
                    onChange={(e) => setWidthCm(e.target.value)}
                    className="w-full px-2 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 mb-0.5">Alt. (cm)</label>
                  <input
                    type="number"
                    value={heightCm}
                    onChange={(e) => setHeightCm(e.target.value)}
                    className="w-full px-2 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg tabular-nums"
                  />
                </div>
              </div>

              <div className="flex items-center gap-6 pt-2">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                    className="rounded text-[#F8457C]"
                  />
                  <span>Destacar na Página Inicial</span>
                </label>

                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="rounded text-[#F8457C]"
                  />
                  <span>Produto Ativo para Venda</span>
                </label>
              </div>

              <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#F8457C] hover:bg-[#e0346a] text-white font-bold text-xs rounded-xl shadow-md flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Salvar Alterações</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

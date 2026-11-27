import React, { useState } from 'react';
import {
  X,
  Plus,
  Minus,
  ShoppingBag,
  Truck,
  ShieldCheck,
  Check,
  Heart,
  Share2,
  AlertCircle,
  MessageCircle,
} from 'lucide-react';
import { Product, Store } from '../../types';
import { lookupCep, calculateShippingOptions, checkShippingConfiguration, FreightOption } from '../../services/freightService';

interface ProductDetailModalProps {
  product: Product | null;
  store: Store;
  onClose: () => void;
  onAddToCart?: (product: Product, quantity: number, variations: Record<string, string>) => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  store,
  onClose,
  onAddToCart,
}) => {
  if (!product) return null;

  const [quantity, setQuantity] = useState(1);
  const [selectedVariations, setSelectedVariations] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    product.variations.forEach((v) => {
      if (v.options && v.options.length > 0) {
        initial[v.name] = v.options[0];
      }
    });
    return initial;
  });

  const [selectedImage, setSelectedImage] = useState(product.images[0] || '');
  const [cep, setCep] = useState('');
  const [shippingLoading, setShippingLoading] = useState(false);
  const [shippingOptions, setShippingOptions] = useState<FreightOption[] | null>(null);
  const [shippingError, setShippingError] = useState<string | null>(null);
  const [addedAnimation, setAddedAnimation] = useState(false);

  const price = product.promotionalPrice || product.price;
  const isOutOfStock = product.stock <= 0;

  const handleCalculateShipping = async (e: React.FormEvent) => {
    e.preventDefault();
    setShippingError(null);

    const shippingStatus = checkShippingConfiguration(store.shippingConfig);
    if (!shippingStatus.isConfigured) {
      setShippingError(shippingStatus.message || 'Cálculo de frete indisponível até configuração pelo administrador.');
      setShippingOptions(null);
      return;
    }

    setShippingLoading(true);

    try {
      const address = await lookupCep(cep);
      if (!address) {
        setShippingError('CEP não encontrado. Verifique os 8 dígitos.');
        setShippingOptions(null);
        return;
      }

      const options = calculateShippingOptions(
        store.shippingConfig,
        address.cep,
        address.state,
        price * quantity,
        product.weightKg || 0.4
      );

      if (options.length === 0) {
        setShippingError('Nenhuma opção de frete disponível no momento para este endereço.');
        setShippingOptions(null);
      } else {
        setShippingOptions(options);
      }
    } catch (err) {
      setShippingError('Erro ao calcular frete no momento.');
    } finally {
      setShippingLoading(false);
    }
  };

  const handleAdd = () => {
    if (onAddToCart) {
      onAddToCart(product, quantity, selectedVariations);
    }
  };

  const waPhone = store.whatsAppConfig?.phoneNumber || store.whatsapp || '';
  const cleanPhone = waPhone.replace(/\D/g, '');
  const showWhatsAppProduct =
    (store.whatsAppConfig?.showProductButton ?? true) && Boolean(cleanPhone);
  const waConsultBtnText =
    store.whatsAppConfig?.consultButtonText || 'Consultar pelo WhatsApp';

  const variationText = Object.entries(selectedVariations)
    .map(([k, v]) => `${k}: ${v}`)
    .join(', ');
  const waProductMessage = encodeURIComponent(
    `Olá ${store.name}! Vi o produto "${product.name}"${variationText ? ` (${variationText})` : ''} por R$ ${price.toFixed(2)} na loja da MR Terapias e gostaria de tirar uma dúvida.`
  );
  const waProductUrl = cleanPhone ? `https://wa.me/55${cleanPhone}?text=${waProductMessage}` : '#';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-[#FCE7EF] overflow-hidden max-h-[92vh] flex flex-col md:flex-row">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-white/80 hover:bg-white text-[#6B7280] hover:text-[#1F2937] flex items-center justify-center shadow-md transition-all"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Gallery / Image Left */}
        <div className="w-full md:w-1/2 bg-[#FFF5F8] p-6 flex flex-col justify-between border-b md:border-b-0 md:border-r border-[#FCE7EF]">
          <div className="rounded-2xl overflow-hidden aspect-square bg-white shadow-inner flex items-center justify-center relative">
            <img
              src={selectedImage || product.images[0]}
              alt={product.name}
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
            {product.promotionalPrice && (
              <span className="absolute top-3 left-3 bg-[#F8457C] text-white text-[11px] font-bold px-2.5 py-1 rounded-full shadow-sm">
                Oferta Especial
              </span>
            )}
          </div>

          {product.images.length > 1 && (
            <div className="flex gap-2 mt-4 overflow-x-auto pb-1">
              {product.images.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setSelectedImage(img)}
                  className={`w-14 h-14 rounded-xl overflow-hidden shrink-0 border-2 transition-all ${
                    selectedImage === img ? 'border-[#F8457C]' : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}

          <div className="mt-4 pt-4 border-t border-[#FCE7EF]/60 flex items-center justify-between text-xs text-[#6B7280]">
            <span className="font-mono">SKU: {product.sku}</span>
            <span>Peso: {(product.weightKg || 0.4).toFixed(2)} kg</span>
          </div>
        </div>

        {/* Details Right */}
        <div className="w-full md:w-1/2 p-6 md:p-8 overflow-y-auto space-y-5 flex flex-col justify-between">
          <div className="space-y-4">
            <div>
              <span className="text-xs font-bold text-[#F8457C] uppercase tracking-wider">
                {store.name}
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-[#1F2937] leading-snug mt-1">
                {product.name}
              </h2>
            </div>

            {/* Price Box */}
            <div className="p-3 bg-[#FFF5F8] rounded-2xl border border-[#FCE7EF] flex items-baseline gap-3">
              <span className="text-2xl font-black text-[#F8457C] tabular-nums">
                R$ {price.toFixed(2)}
              </span>
              {product.promotionalPrice && (
                <span className="text-sm text-[#9CA3AF] line-through tabular-nums">
                  R$ {product.price.toFixed(2)}
                </span>
              )}
              <span className="text-xs text-[#F8457C] font-bold ml-auto bg-white border border-[#FCE7EF] px-2.5 py-0.5 rounded-full">
                Sob Encomenda
              </span>
            </div>

            <p className="text-xs text-[#6B7280] leading-relaxed">
              {product.description || product.shortDescription}
            </p>

            {/* Condição: Produzido Sob Encomenda */}
            <div className="p-3 bg-[#FFF5F8]/80 border border-[#FCE7EF] rounded-2xl flex items-start gap-2.5">
              <Heart className="w-4 h-4 text-[#F8457C] fill-[#F8457C]/20 shrink-0 mt-0.5" />
              <p className="text-xs text-[#4B5563] leading-relaxed">
                Produto artesanal preparado sob encomenda, com cuidado e atenção em cada detalhe.
              </p>
            </div>

            {/* Variations */}
            {product.variations && product.variations.length > 0 && (
              <div className="space-y-3 pt-2">
                {product.variations.map((v, idx) => (
                  <div key={idx}>
                    <label className="block text-xs font-bold text-[#1F2937] mb-1.5">
                      {v.name}: <span className="font-normal text-[#F8457C]">{selectedVariations[v.name]}</span>
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {v.options.map((opt, optIdx) => (
                        <button
                          key={optIdx}
                          type="button"
                          onClick={() => setSelectedVariations({ ...selectedVariations, [v.name]: opt })}
                          className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition-all ${
                            selectedVariations[v.name] === opt
                              ? 'bg-[#F8457C] text-white border-[#F8457C] shadow-sm'
                              : 'bg-white text-[#1F2937] border-slate-200 hover:border-[#F8457C]'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Action buttons: Adicionar ao Carrinho & Pedir pelo WhatsApp */}
            <div className="pt-2 space-y-3">
              <div className="flex items-center gap-3">
                <div className="flex items-center border border-slate-200 rounded-xl bg-white p-1 shrink-0">
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    disabled={quantity <= 1}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-[#6B7280] hover:bg-[#FFF5F8] disabled:opacity-40"
                    title="Diminuir quantidade"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-10 text-center font-bold text-sm text-[#1F2937] tabular-nums">
                    {quantity}
                  </span>
                  <button
                    onClick={() => setQuantity(quantity + 1)}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-[#6B7280] hover:bg-[#FFF5F8]"
                    title="Aumentar quantidade"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    handleAdd();
                    setAddedAnimation(true);
                    setTimeout(() => setAddedAnimation(false), 2000);
                  }}
                  className="flex-1 py-3 px-3 bg-[#F8457C] hover:bg-[#e0346a] text-white font-bold rounded-xl shadow-md shadow-[#F8457C]/25 hover:shadow-lg transition-all flex items-center justify-center gap-2 text-xs sm:text-sm"
                >
                  <ShoppingBag className="w-4 h-4 shrink-0" />
                  <span>{addedAnimation ? 'Adicionado! ♡' : 'Adicionar ao Carrinho'}</span>
                </button>
              </div>

              {/* Botão WhatsApp do Produto */}
              {showWhatsAppProduct && (
                <a
                  href={waProductUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 px-4 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 font-bold rounded-xl text-xs transition-colors flex items-center justify-center gap-2 text-center"
                >
                  <MessageCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Pedir ou Tirar Dúvidas pelo WhatsApp</span>
                </a>
              )}
            </div>

            {/* Freight Simulator (Informative) */}
            <div className="pt-4 border-t border-[#F3F4F6]">
              <span className="block text-xs font-bold text-[#1F2937] mb-2 flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5 text-[#F8457C]" /> Consultar estimativa de frete por CEP
              </span>
              <form onSubmit={handleCalculateShipping} className="flex gap-2">
                <input
                  type="text"
                  maxLength={9}
                  value={cep}
                  onChange={(e) => setCep(e.target.value.replace(/\D/g, '').replace(/^(\d{5})(\d)/, '$1-$2'))}
                  placeholder="00000-000"
                  className="w-36 px-3 py-1.5 text-xs bg-[#F3F4F6] border border-transparent rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none tabular-nums"
                />
                <button
                  type="submit"
                  disabled={shippingLoading}
                  className="px-4 py-1.5 bg-[#FFF5F8] border border-[#FCE7EF] hover:border-[#F8457C] text-[#F8457C] font-bold rounded-xl text-xs transition-all disabled:opacity-50"
                >
                  {shippingLoading ? 'Calculando...' : 'Calcular'}
                </button>
              </form>

              {shippingError && (
                <p className="text-xs text-rose-500 mt-1.5">{shippingError}</p>
              )}

              {shippingOptions && (
                <div className="mt-3 space-y-1.5 bg-[#FFF5F8] p-3 rounded-xl border border-[#FCE7EF] text-xs">
                  {shippingOptions.map((opt) => (
                    <div key={opt.id} className="flex items-center justify-between py-1 border-b border-[#FCE7EF]/60 last:border-none">
                      <div>
                        <span className="font-semibold text-[#1F2937]">{opt.name}</span>
                        <span className="text-[10px] text-[#6B7280] block">
                          {opt.estimatedDays > 0 ? `Entrega em até ${opt.estimatedDays} dias úteis` : opt.description}
                        </span>
                      </div>
                      <span className="font-bold text-[#F8457C] tabular-nums">
                        {opt.price === 0 ? 'Grátis' : `R$ ${opt.price.toFixed(2)}`}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

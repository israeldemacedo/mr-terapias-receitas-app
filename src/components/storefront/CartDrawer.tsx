import React, { useState } from 'react';
import {
  X,
  Trash2,
  Plus,
  Minus,
  ShoppingBag,
  ArrowRight,
  Tag,
  Truck,
  MessageCircle,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { CartItem, Store, Coupon } from '../../types';
import { lookupCep, calculateShippingOptions, checkShippingConfiguration, FreightOption } from '../../services/freightService';
import { EasyStoreDatabase } from '../../services/storage';

interface CartDrawerProps {
  isOpen: boolean;
  store: Store;
  items: CartItem[];
  onClose: () => void;
  onUpdateQuantity: (cartItemId: string, newQty: number) => void;
  onRemoveItem: (cartItemId: string) => void;
  onProceedToCheckout: (shippingOption?: FreightOption, coupon?: Coupon) => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  store,
  items,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onProceedToCheckout,
}) => {
  if (!isOpen) return null;

  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);

  const [cep, setCep] = useState('');
  const [shippingLoading, setShippingLoading] = useState(false);
  const [shippingOptions, setShippingOptions] = useState<FreightOption[] | null>(null);
  const [selectedShipping, setSelectedShipping] = useState<FreightOption | null>(null);
  const [shippingError, setShippingError] = useState<string | null>(null);

  // Math calculations
  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const totalWeight = items.reduce((sum, item) => sum + (item.product.weightKg || 0.4) * item.quantity, 0);

  // Calculate discount
  let discount = 0;
  if (appliedCoupon) {
    if (appliedCoupon.discountType === 'percentage') {
      discount = (subtotal * appliedCoupon.discountValue) / 100;
    } else if (appliedCoupon.discountType === 'fixed') {
      discount = Math.min(subtotal, appliedCoupon.discountValue);
    }
  }

  const shippingCost = selectedShipping ? selectedShipping.price : 0;
  const total = Math.max(0, subtotal - discount + shippingCost);

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError(null);

    const code = couponCode.trim().toUpperCase();
    if (!code) return;

    const available = EasyStoreDatabase.getCoupons(store.id);
    const found = available.find((c) => c.code.toUpperCase() === code && c.isActive);

    if (!found) {
      setCouponError('Cupom inválido ou expirado.');
      setAppliedCoupon(null);
      return;
    }

    if (found.minOrderValue && subtotal < found.minOrderValue) {
      setCouponError(`Valor mínimo para este cupom: R$ ${found.minOrderValue.toFixed(2)}`);
      setAppliedCoupon(null);
      return;
    }

    setAppliedCoupon(found);
    setCouponCode('');
  };

  const handleCalculateShipping = async (e: React.FormEvent) => {
    e.preventDefault();
    setShippingError(null);

    // Verify shipping configuration
    const shippingStatus = checkShippingConfiguration(store.shippingConfig);
    if (!shippingStatus.isConfigured) {
      setShippingError(shippingStatus.message || 'Cálculo indisponível até a configuração do frete.');
      setShippingOptions(null);
      setSelectedShipping(null);
      return;
    }

    setShippingLoading(true);

    try {
      const address = await lookupCep(cep);
      if (!address) {
        setShippingError('CEP não encontrado. Digite 8 dígitos válidos.');
        setShippingOptions(null);
        setSelectedShipping(null);
        return;
      }

      const options = calculateShippingOptions(
        store.shippingConfig,
        address.cep,
        address.state,
        subtotal,
        totalWeight
      );

      if (options.length === 0) {
        setShippingError('Nenhuma opção de frete disponível para este endereço com os dados atuais.');
        setShippingOptions(null);
        setSelectedShipping(null);
      } else {
        setShippingOptions(options);
        setSelectedShipping(options[0]);
      }
    } catch (err) {
      setShippingError('Erro ao consultar frete.');
    } finally {
      setShippingLoading(false);
    }
  };

  // WhatsApp Order payload
  const waPhone = store.whatsAppConfig?.phoneNumber || store.whatsapp || '';
  const cleanPhone = waPhone.replace(/\D/g, '');
  const showWhatsAppButton =
    (store.whatsAppConfig?.showCartButton ?? true) && Boolean(cleanPhone);
  const waButtonText =
    store.whatsAppConfig?.cartOrderButtonText || 'Enviar Pedido pelo WhatsApp';

  const generateWhatsAppOrderLink = () => {
    if (!cleanPhone) return '#';
    const lines = [
      `*Olá, ${store.name}! Quero enviar o seguinte pedido:*`,
      ...items.map(
        (it) =>
          `• ${it.quantity}x ${it.product.name} — R$ ${(it.unitPrice * it.quantity).toFixed(2)}`
      ),
      `*Subtotal:* R$ ${subtotal.toFixed(2)}`,
    ];

    if (discount > 0) {
      lines.push(`*Desconto (${appliedCoupon?.code}):* -R$ ${discount.toFixed(2)}`);
    }

    if (selectedShipping) {
      lines.push(`*Frete (${selectedShipping.name}):* R$ ${selectedShipping.price.toFixed(2)}`);
    } else {
      lines.push(`*Frete:* A calcular`);
    }

    lines.push(`*Total a Pagar:* R$ ${total.toFixed(2)}`);
    lines.push(`Gostaria de confirmar os dados de entrega e o link de pagamento.`);

    return `https://wa.me/55${cleanPhone}?text=${encodeURIComponent(lines.join('\n'))}`;
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white shadow-2xl flex flex-col justify-between border-l border-[#FCE7EF]">
          {/* Header */}
          <div className="p-5 border-b border-[#FCE7EF] bg-[#FFF5F8] flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#F8457C] text-white flex items-center justify-center shadow-sm">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-[#1F2937] text-base leading-tight">Seu Carrinho ♡</h3>
                <span className="text-xs text-[#6B7280]">
                  {items.length} {items.length === 1 ? 'item adicionado' : 'itens adicionados'}
                </span>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full flex items-center justify-center text-[#6B7280] hover:bg-white hover:text-[#1F2937] transition-all"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body items list */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {items.length === 0 ? (
              <div className="text-center py-16 space-y-4">
                <div className="w-16 h-16 rounded-full bg-[#FFF5F8] border border-[#FCE7EF] text-[#F8457C] flex items-center justify-center mx-auto">
                  <ShoppingBag className="w-7 h-7" />
                </div>
                <h4 className="font-bold text-[#1F2937] text-base">Seu carrinho está vazio</h4>
                <p className="text-xs text-[#6B7280] max-w-xs mx-auto">
                  Que tal explorar as novidades perfumadas e artesanais da loja e escolher algo especial?
                </p>
                <button
                  onClick={onClose}
                  className="px-5 py-2.5 bg-[#F8457C] text-white font-bold text-xs rounded-xl shadow-md hover:bg-[#e0346a] transition-all"
                >
                  Continuar Comprando
                </button>
              </div>
            ) : (
              <>
                <div className="space-y-3">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="p-3 bg-[#FFF5F8]/60 border border-[#FCE7EF] rounded-2xl flex gap-3 items-center"
                    >
                      <div className="w-16 h-16 rounded-xl overflow-hidden bg-white shrink-0 border border-[#FCE7EF]">
                        <img
                          src={item.product.images[0] || ''}
                          alt={item.product.name}
                          className="w-full h-full object-cover"
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <h4 className="font-bold text-xs text-[#1F2937] truncate">{item.product.name}</h4>
                        {Object.entries(item.selectedVariations).map(([k, v]) => (
                          <span key={k} className="text-[10px] text-[#6B7280] block">
                            {k}: {v}
                          </span>
                        ))}
                        <span className="text-xs font-black text-[#F8457C] tabular-nums mt-0.5 block">
                          R$ {item.unitPrice.toFixed(2)}
                        </span>
                      </div>

                      <div className="flex flex-col items-end gap-2">
                        <button
                          onClick={() => onRemoveItem(item.id)}
                          className="text-[#9CA3AF] hover:text-rose-500 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>

                        <div className="flex items-center border border-slate-200 rounded-lg bg-white">
                          <button
                            onClick={() => onUpdateQuantity(item.id, item.quantity - 1)}
                            className="w-6 h-6 flex items-center justify-center text-[#6B7280] hover:bg-[#FFF5F8]"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-6 text-center text-xs font-bold text-[#1F2937] tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
                            className="w-6 h-6 flex items-center justify-center text-[#6B7280] hover:bg-[#FFF5F8]"
                            title="Aumentar quantidade"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Cupom de Desconto */}
                <div className="pt-3 border-t border-[#FCE7EF]/70">
                  <span className="block text-xs font-bold text-[#1F2937] mb-1.5 flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 text-[#F8457C]" /> Cupom de Desconto
                  </span>
                  {appliedCoupon ? (
                    <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between text-xs text-emerald-800">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>Cupom <strong>{appliedCoupon.code}</strong> aplicado!</span>
                      </div>
                      <button
                        onClick={() => setAppliedCoupon(null)}
                        className="text-xs text-rose-500 font-bold hover:underline"
                      >
                        Remover
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleApplyCoupon} className="flex gap-2">
                      <input
                        type="text"
                        value={couponCode}
                        onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                        placeholder="Ex: BEMVINDO10"
                        className="flex-1 px-3 py-1.5 text-xs bg-[#F3F4F6] border border-transparent rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none uppercase"
                      />
                      <button
                        type="submit"
                        className="px-3.5 py-1.5 bg-[#FFF5F8] border border-[#FCE7EF] hover:border-[#F8457C] text-[#F8457C] font-bold rounded-xl text-xs transition-all"
                      >
                        Aplicar
                      </button>
                    </form>
                  )}
                  {couponError && (
                    <p className="text-[11px] text-rose-500 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" /> {couponError}
                    </p>
                  )}
                </div>

                {/* Cálculo de Frete no Carrinho */}
                <div className="pt-3 border-t border-[#FCE7EF]/70">
                  <span className="block text-xs font-bold text-[#1F2937] mb-1.5 flex items-center gap-1.5">
                    <Truck className="w-3.5 h-3.5 text-[#F8457C]" /> Calcular Entrega por CEP
                  </span>
                  <form onSubmit={handleCalculateShipping} className="flex gap-2">
                    <input
                      type="text"
                      maxLength={9}
                      value={cep}
                      onChange={(e) => setCep(e.target.value.replace(/\D/g, '').replace(/^(\d{5})(\d)/, '$1-$2'))}
                      placeholder="00000-000"
                      className="flex-1 px-3 py-1.5 text-xs bg-[#F3F4F6] border border-transparent rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none tabular-nums"
                    />
                    <button
                      type="submit"
                      disabled={shippingLoading}
                      className="px-3.5 py-1.5 bg-[#FFF5F8] border border-[#FCE7EF] hover:border-[#F8457C] text-[#F8457C] font-bold rounded-xl text-xs transition-all disabled:opacity-50"
                    >
                      {shippingLoading ? 'Buscando...' : 'Calcular'}
                    </button>
                  </form>

                  {shippingError && (
                    <p className="text-[11px] text-rose-500 mt-1">{shippingError}</p>
                  )}

                  {shippingOptions && shippingOptions.length > 0 && (
                    <div className="mt-2 space-y-1.5 bg-[#FFF5F8] p-2.5 rounded-xl border border-[#FCE7EF]">
                      {shippingOptions.map((opt) => (
                        <label
                          key={opt.id}
                          className="flex items-center justify-between text-xs p-1.5 rounded-lg cursor-pointer hover:bg-white/80 transition-all"
                        >
                          <div className="flex items-center gap-2">
                            <input
                              type="radio"
                              name="cart_shipping"
                              checked={selectedShipping?.id === opt.id}
                              onChange={() => setSelectedShipping(opt)}
                              className="text-[#F8457C] focus:ring-[#F8457C]"
                            />
                            <div>
                              <span className="font-semibold text-[#1F2937] block">{opt.name}</span>
                              <span className="text-[10px] text-[#6B7280]">
                                {opt.estimatedDays > 0 ? `Até ${opt.estimatedDays} dias úteis` : opt.description}
                              </span>
                            </div>
                          </div>
                          <span className="font-bold text-[#F8457C] tabular-nums">
                            {opt.price === 0 ? 'Grátis' : `R$ ${opt.price.toFixed(2)}`}
                          </span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Footer with totals and action buttons */}
          {items.length > 0 && (
            <div className="p-5 bg-white border-t border-[#FCE7EF] space-y-3">
              <div className="space-y-1.5 text-xs text-[#6B7280]">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="tabular-nums font-semibold text-[#1F2937]">R$ {subtotal.toFixed(2)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-emerald-600 font-semibold">
                    <span>Desconto ({appliedCoupon?.code})</span>
                    <span className="tabular-nums">- R$ {discount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Frete</span>
                  <span className="tabular-nums font-semibold text-[#1F2937]">
                    {selectedShipping
                      ? selectedShipping.price === 0
                        ? 'Grátis'
                        : `R$ ${selectedShipping.price.toFixed(2)}`
                      : 'A calcular'}
                  </span>
                </div>
                <div className="flex justify-between text-sm font-black text-[#1F2937] pt-2 border-t border-[#F3F4F6]">
                  <span>Total do Pedido</span>
                  <span className="text-[#F8457C] text-base tabular-nums">R$ {total.toFixed(2)}</span>
                </div>
              </div>

              <button
                onClick={() => onProceedToCheckout(selectedShipping || undefined, appliedCoupon || undefined)}
                className="w-full py-3.5 px-4 bg-[#F8457C] hover:bg-[#e0346a] text-white font-bold rounded-2xl shadow-lg shadow-[#F8457C]/25 transition-all flex items-center justify-center gap-2 text-sm"
              >
                <span>Finalizar Compra</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {showWhatsAppButton && (
                <a
                  href={generateWhatsAppOrderLink()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 px-4 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold rounded-xl text-xs transition-colors flex items-center justify-center gap-2 text-center"
                >
                  <MessageCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{waButtonText}</span>
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import {
  X,
  CheckCircle2,
  Lock,
  ArrowRight,
  ArrowLeft,
  Truck,
  CreditCard,
  QrCode,
  FileText,
  ShieldCheck,
  AlertCircle,
  Sparkles,
  MessageCircle,
} from 'lucide-react';
import { CartItem, Store, Coupon, Order, Address } from '../../types';
import { lookupCep, calculateShippingOptions, checkShippingConfiguration, FreightOption } from '../../services/freightService';
import {
  generatePixPayment,
  generateBoleto,
  calculateInstallments,
  validateLuhn,
  detectCardBrand,
  createMercadoPagoPreference,
} from '../../services/paymentService';
import { EasyStoreDatabase } from '../../services/storage';

interface CheckoutModalProps {
  isOpen: boolean;
  store: Store;
  items: CartItem[];
  preSelectedShipping?: FreightOption;
  appliedCoupon?: Coupon;
  onClose: () => void;
  onOrderCompleted: (order: Order) => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  isOpen,
  store,
  items,
  preSelectedShipping,
  appliedCoupon,
  onClose,
  onOrderCompleted,
}) => {
  if (!isOpen) return null;

  // Multi-step: 1: Identificação, 2: Endereço & Frete, 3: Pagamento, 4: Revisão
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Step 1: Customer identification
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerCpf, setCustomerCpf] = useState('');

  // Step 2: Shipping & Address
  const [cep, setCep] = useState('');
  const [street, setStreet] = useState('');
  const [number, setNumber] = useState('');
  const [complement, setComplement] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [cepLoading, setCepLoading] = useState(false);
  const [shippingOptions, setShippingOptions] = useState<FreightOption[]>([]);
  const [selectedShipping, setSelectedShipping] = useState<FreightOption | null>(preSelectedShipping || null);

  // Step 3: Payment
  const [paymentMethod, setPaymentMethod] = useState<'pix' | 'credit_card' | 'boleto'>('pix');
  const [cardNumber, setCardNumber] = useState('');
  const [cardHolder, setCardHolder] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [installments, setInstallments] = useState(1);

  // Math
  const subtotal = items.reduce((sum, it) => sum + it.unitPrice * it.quantity, 0);
  const totalWeight = items.reduce((sum, it) => sum + (it.product.weightKg || 0.4) * it.quantity, 0);

  let discount = 0;
  if (appliedCoupon) {
    if (appliedCoupon.discountType === 'percentage') {
      discount = (subtotal * appliedCoupon.discountValue) / 100;
    } else if (appliedCoupon.discountType === 'fixed') {
      discount = Math.min(subtotal, appliedCoupon.discountValue);
    }
  }

  // Pix special discount (e.g., 5%)
  const pixDiscount = paymentMethod === 'pix' && store.paymentConfig.pixDiscountPercent > 0
    ? ((subtotal - discount) * store.paymentConfig.pixDiscountPercent) / 100
    : 0;

  const shippingCost = selectedShipping ? selectedShipping.price : 0;
  const grandTotal = Math.max(0, subtotal - discount - pixDiscount + shippingCost);

  // Available installments
  const installmentOptions = calculateInstallments(
    subtotal - discount + shippingCost,
    store.paymentConfig.maxInstallments || 12,
    store.paymentConfig.installmentsWithoutInterest || 3
  );

  const cleanPhone = (store.whatsAppConfig?.phoneNumber || store.whatsapp || '').replace(/\D/g, '');
  const generateWhatsAppOrderLink = () => {
    if (!cleanPhone) return '#';
    const lines = [
      `*Olá, ${store.name}! Gostaria de enviar meu pedido sob encomenda:*`,
      `*Cliente:* ${customerName}`,
      `*WhatsApp:* ${customerPhone}`,
      customerEmail ? `*E-mail:* ${customerEmail}` : '',
      `*Endereço:* ${street}, ${number} ${complement} - ${neighborhood}, ${city}/${state} (CEP: ${cep})`,
      `*Frete:* ${selectedShipping?.name || 'Entrega'} (R$ ${shippingCost.toFixed(2)})`,
      `*Itens:*`,
      ...items.map(
        (it) => `• ${it.quantity}x ${it.product.name} — R$ ${(it.unitPrice * it.quantity).toFixed(2)}`
      ),
      `*Total:* R$ ${grandTotal.toFixed(2)}`,
      `Gostaria de combinar os detalhes da encomenda e o pagamento.`,
    ].filter(Boolean);
    return `https://wa.me/55${cleanPhone}?text=${encodeURIComponent(lines.join('\n'))}`;
  };

  // CEP Lookup Auto-fill
  const handleCepBlur = async () => {
    const cleanCep = cep.replace(/\D/g, '');
    if (cleanCep.length === 8) {
      setCepLoading(true);
      setError(null);

      const shippingStatus = checkShippingConfiguration(store.shippingConfig);
      if (!shippingStatus.isConfigured) {
        setCepLoading(false);
        setError(shippingStatus.message || 'Cálculo de frete indisponível até configuração do CEP de origem.');
        setShippingOptions([]);
        setSelectedShipping(null);
        return;
      }

      const res = await lookupCep(cleanCep);
      setCepLoading(false);
      if (res) {
        setStreet(res.street || street);
        setNeighborhood(res.neighborhood || neighborhood);
        setCity(res.city || city);
        setState(res.state || state);

        const options = calculateShippingOptions(
          store.shippingConfig,
          res.cep,
          res.state,
          subtotal,
          totalWeight
        );
        setShippingOptions(options);
        if (options.length > 0 && !selectedShipping) {
          setSelectedShipping(options[0]);
        }
      }
    }
  };

  const validateStep1 = () => {
    if (!customerName.trim() || !customerPhone.trim()) {
      setError('Por favor, informe seu nome completo e WhatsApp para contato.');
      return false;
    }
    if (customerEmail.trim() && !customerEmail.includes('@')) {
      setError('Informe um e-mail válido (ou deixe em branco).');
      return false;
    }
    setError(null);
    return true;
  };

  const validateStep2 = () => {
    if (!cep.trim() || !street.trim() || !number.trim() || !city.trim() || !state.trim()) {
      setError('Por favor, complete todos os dados de endereço.');
      return false;
    }
    if (!selectedShipping) {
      setError('Por favor, selecione uma modalidade de envio.');
      return false;
    }
    setError(null);
    return true;
  };

  const validateStep3 = () => {
    if (paymentMethod === 'credit_card') {
      const cleanCard = cardNumber.replace(/\D/g, '');
      if (cleanCard.length < 13 || !validateLuhn(cleanCard)) {
        setError('Número de cartão de crédito inválido. Verifique os dígitos.');
        return false;
      }
      if (!cardHolder.trim() || !cardExpiry.trim() || !cardCvv.trim()) {
        setError('Preencha os dados do cartão de crédito.');
        return false;
      }
    }
    setError(null);
    return true;
  };

  const handleNext = () => {
    if (step === 1 && validateStep1()) setStep(2);
    else if (step === 2 && validateStep2()) setStep(3);
    else if (step === 3 && validateStep3()) setStep(4);
  };

  const handleFinalizeOrder = async () => {
    setError(null);
    setSubmitting(true);

    try {
      // Products are handmade made-to-order without stock limit blocks
      const shippingAddress: Address = {
        cep,
        street,
        number,
        complement,
        neighborhood,
        city,
        state,
      };

      const orderItems = items.map((it) => ({
        productId: it.productId,
        productName: it.product.name,
        productImage: it.product.images[0] || '',
        sku: it.product.sku,
        unitPrice: it.unitPrice,
        quantity: it.quantity,
        selectedVariations: it.selectedVariations,
        totalPrice: it.unitPrice * it.quantity,
      }));

      // Generate payment details
      let pixData = undefined;
      let boletoData = undefined;
      let cardLastFour = undefined;

      const tempOrderNumber = Math.floor(1000 + Math.random() * 9000).toString();

      if (paymentMethod === 'pix') {
        const p = generatePixPayment(store.name, grandTotal, tempOrderNumber);
        pixData = p;
      } else if (paymentMethod === 'boleto') {
        boletoData = generateBoleto(tempOrderNumber, grandTotal);
      } else if (paymentMethod === 'credit_card') {
        cardLastFour = cardNumber.replace(/\D/g, '').slice(-4);
      }

      // Generate Official Mercado Pago Checkout Pro Preference if token is configured
      let mpPreferenceId: string | undefined = undefined;
      let mpInitPoint: string | undefined = undefined;

      if (store.paymentConfig.mercadoPagoAccessToken?.trim()) {
        try {
          const mpRes = await createMercadoPagoPreference({
            storeName: store.name,
            orderNumber: tempOrderNumber,
            items: orderItems.map((it) => ({
              title: it.productName,
              unit_price: it.unitPrice,
              quantity: it.quantity,
            })),
            payer: {
              name: customerName,
              email: customerEmail,
              phone: customerPhone,
              cpf: customerCpf,
            },
            accessToken: store.paymentConfig.mercadoPagoAccessToken,
            isTestMode: store.paymentConfig.isTestMode,
          });

          if (mpRes.configured && (mpRes.initPoint || mpRes.sandboxInitPoint)) {
            mpPreferenceId = mpRes.preferenceId;
            mpInitPoint = store.paymentConfig.isTestMode
              ? mpRes.sandboxInitPoint || mpRes.initPoint
              : mpRes.initPoint;
          }
        } catch (mpErr) {
          console.warn('Mercado Pago preference generation note:', mpErr);
        }
      }

      // Create Order in DB
      const createdOrder = EasyStoreDatabase.createOrder({
        storeId: store.id,
        customerId: `cust_${Date.now()}`,
        customerName,
        customerEmail,
        customerPhone,
        customerCpf,
        shippingAddress,
        shippingMethod: selectedShipping?.name || 'Entrega Padrão',
        shippingCost: selectedShipping?.price || 0,
        shippingEstimatedDays: selectedShipping?.estimatedDays || 3,
        items: orderItems,
        subtotal,
        discount: discount + pixDiscount,
        couponCode: appliedCoupon?.code,
        total: grandTotal,
        paymentMethod,
        paymentStatus: 'pending',
        orderStatus: 'awaiting_payment',
        pixQrCode: pixData?.qrCodeSvgDataUrl,
        pixCopiaECola: pixData?.copiaECola,
        cardLastFour,
        cardInstallments: installments,
        boletoBarcode: boletoData?.barcode,
        mercadoPagoPreferenceId: mpPreferenceId,
        mercadoPagoInitPoint: mpInitPoint,
      });

      onOrderCompleted(createdOrder);
    } catch (err: any) {
      setError(err.message || 'Erro ao processar pedido.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-[#FCE7EF] overflow-hidden max-h-[94vh] flex flex-col">
        {/* Header with Steps */}
        <div className="bg-[#FFF5F8] px-6 py-4 border-b border-[#FCE7EF] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#F8457C] text-white flex items-center justify-center shadow-sm">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-[#1F2937] text-base leading-tight">Checkout Seguro ♡</h3>
              <p className="text-[11px] text-[#6B7280]">
                {store.name} · Criptografia e Proteção de Dados
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#6B7280] hover:bg-white transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step indicator */}
        <div className="px-6 py-3 bg-white border-b border-[#F3F4F6] flex items-center justify-between text-xs">
          {[
            { n: 1, title: 'Identificação' },
            { n: 2, title: 'Entrega' },
            { n: 3, title: 'Pagamento' },
            { n: 4, title: 'Confirmação' },
          ].map((st) => (
            <div
              key={st.n}
              className={`flex items-center gap-1.5 font-bold ${
                step === st.n ? 'text-[#F8457C]' : step > st.n ? 'text-emerald-600' : 'text-slate-400'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${
                  step === st.n
                    ? 'bg-[#F8457C] text-white'
                    : step > st.n
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-slate-100 text-slate-400'
                }`}
              >
                {step > st.n ? '✓' : st.n}
              </div>
              <span className="hidden sm:inline">{st.title}</span>
            </div>
          ))}
        </div>

        {/* Body Content */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* STEP 1: IDENTIFICAÇÃO */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-sm text-[#1F2937]">1. Seus Dados de Identificação</h4>
                <span className="text-[11px] text-[#F8457C] font-semibold bg-[#FFF5F8] px-2.5 py-1 rounded-full border border-[#FCE7EF]">
                  Encomenda Sob Medida
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1F2937] mb-1">Nome Completo *</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Seu nome e sobrenome"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F3F4F6] border border-transparent rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1F2937] mb-1">WhatsApp / Telefone com DDD *</label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="(11) 99999-9999"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F3F4F6] border border-transparent rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none"
                  />
                  <span className="text-[10px] text-[#6B7280] mt-0.5 block">Para confirmação e acompanhamento do pedido</span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1F2937] mb-1">E-mail (opcional)</label>
                  <input
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="seu@email.com"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F3F4F6] border border-transparent rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none"
                  />
                  <span className="text-[10px] text-[#6B7280] mt-0.5 block">Para receber notificações da encomenda</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1F2937] mb-1">CPF (opcional)</label>
                <input
                  type="text"
                  maxLength={14}
                  value={customerCpf}
                  onChange={(e) =>
                    setCustomerCpf(
                      e.target.value
                        .replace(/\D/g, '')
                        .replace(/^(\d{3})(\d)/, '$1.$2')
                        .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
                        .replace(/^(\d{3})\.(\d{3})\.(\d{3})(\d)/, '$1.$2.$3-$4')
                    )
                  }
                  placeholder="000.000.000-00 (opcional)"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F3F4F6] border border-transparent rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none tabular-nums"
                />
              </div>

              {/* LGPD & Privacidade */}
              <div className="p-3 bg-[#FFF5F8]/70 border border-[#FCE7EF] rounded-2xl flex items-start gap-2.5 text-xs text-[#6B7280]">
                <ShieldCheck className="w-4 h-4 text-[#F8457C] shrink-0 mt-0.5" />
                <p className="leading-relaxed text-[11px]">
                  <strong className="text-[#1F2937] font-bold block">Proteção de Dados & LGPD ♡</strong>
                  Seus dados são protegidos e utilizados exclusivamente pela MR Terapias para produção e entrega da sua encomenda. Não exigimos criação de senha.
                </p>
              </div>
            </div>
          )}

          {/* STEP 2: ENDEREÇO & FRETE */}
          {step === 2 && (
            <div className="space-y-4">
              <h4 className="font-bold text-sm text-[#1F2937]">2. Endereço de Entrega & Modalidade</h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-1">
                  <label className="block text-xs font-semibold text-[#1F2937] mb-1">CEP *</label>
                  <input
                    type="text"
                    maxLength={9}
                    required
                    value={cep}
                    onChange={(e) => setCep(e.target.value.replace(/\D/g, '').replace(/^(\d{5})(\d)/, '$1-$2'))}
                    onBlur={handleCepBlur}
                    placeholder="00000-000"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F3F4F6] border border-transparent rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none tabular-nums"
                  />
                  {cepLoading && <span className="text-[10px] text-[#F8457C]">Buscando CEP...</span>}
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#1F2937] mb-1">Rua / Logradouro *</label>
                  <input
                    type="text"
                    required
                    value={street}
                    onChange={(e) => setStreet(e.target.value)}
                    placeholder="Nome da rua ou avenida"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F3F4F6] border border-transparent rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1F2937] mb-1">Número *</label>
                  <input
                    type="text"
                    required
                    value={number}
                    onChange={(e) => setNumber(e.target.value)}
                    placeholder="123"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F3F4F6] border border-transparent rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1F2937] mb-1">Complemento</label>
                  <input
                    type="text"
                    value={complement}
                    onChange={(e) => setComplement(e.target.value)}
                    placeholder="Apto 42"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F3F4F6] border border-transparent rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1F2937] mb-1">Bairro *</label>
                  <input
                    type="text"
                    required
                    value={neighborhood}
                    onChange={(e) => setNeighborhood(e.target.value)}
                    placeholder="Bairro"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F3F4F6] border border-transparent rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1F2937] mb-1">Cidade / UF *</label>
                  <input
                    type="text"
                    required
                    value={city ? `${city} - ${state}` : ''}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="São Paulo - SP"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F3F4F6] border border-transparent rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none"
                  />
                </div>
              </div>

              {/* Shipping Method Selector */}
              <div className="pt-2">
                <label className="block text-xs font-bold text-[#1F2937] mb-2 flex items-center gap-1.5">
                  <Truck className="w-3.5 h-3.5 text-[#F8457C]" /> Opção de Entrega
                </label>
                {shippingOptions.length === 0 ? (
                  <p className="text-xs text-[#6B7280] italic">
                    Digite seu CEP acima para carregar as opções de frete (Correios SEDEX, PAC ou Retirada).
                  </p>
                ) : (
                  <div className="space-y-2">
                    {shippingOptions.map((opt) => (
                      <label
                        key={opt.id}
                        className={`p-3 rounded-2xl border flex items-center justify-between cursor-pointer transition-all ${
                          selectedShipping?.id === opt.id
                            ? 'bg-[#FFF5F8] border-[#F8457C]'
                            : 'bg-white border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="radio"
                            name="shipping"
                            checked={selectedShipping?.id === opt.id}
                            onChange={() => setSelectedShipping(opt)}
                            className="text-[#F8457C] focus:ring-[#F8457C]"
                          />
                          <div>
                            <span className="font-bold text-xs text-[#1F2937] block">{opt.name}</span>
                            <span className="text-[11px] text-[#6B7280]">
                              {opt.estimatedDays > 0 ? `Entrega em até ${opt.estimatedDays} dias úteis` : opt.description}
                            </span>
                          </div>
                        </div>
                        <span className="font-black text-xs text-[#F8457C] tabular-nums">
                          {opt.price === 0 ? 'Grátis' : `R$ ${opt.price.toFixed(2)}`}
                        </span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 3: PAGAMENTO */}
          {step === 3 && (
            <div className="space-y-4">
              <h4 className="font-bold text-sm text-[#1F2937]">3. Escolha o Meio de Pagamento</h4>

              {!store.paymentConfig.enabled || !store.paymentConfig.mercadoPagoAccessToken?.trim() ? (
                <div className="p-4 bg-[#FFF5F8] border border-[#FCE7EF] rounded-2xl text-xs space-y-3 animate-in fade-in">
                  <div className="flex items-center gap-2 text-[#1F2937] font-bold">
                    <MessageCircle className="w-4 h-4 text-[#F8457C]" />
                    <span>Pagamentos Online Desativados</span>
                  </div>
                  <p className="text-[#6B7280] leading-relaxed">
                    A loja está recebendo encomendas diretamente pelo atendimento. Seus itens e endereço já estão preenchidos — envie agora pelo WhatsApp oficial da MR Terapias:
                  </p>
                  <a
                    href={generateWhatsAppOrderLink()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition-all flex items-center justify-center gap-2 shadow-sm text-center"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Enviar Encomenda pelo WhatsApp</span>
                  </a>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {store.paymentConfig.enablePix && (
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('pix')}
                      className={`p-3.5 rounded-2xl border text-center transition-all ${
                        paymentMethod === 'pix'
                          ? 'bg-[#FFF5F8] border-[#F8457C] text-[#F8457C] shadow-sm'
                          : 'bg-white border-slate-200 text-[#6B7280] hover:border-slate-300'
                      }`}
                    >
                      <QrCode className="w-5 h-5 mx-auto mb-1 text-[#F8457C]" />
                      <span className="block text-xs font-bold">Pix (Mercado Pago)</span>
                      <span className="text-[10px] text-slate-500 font-medium block">Instantâneo</span>
                    </button>
                  )}

                  {store.paymentConfig.enableCreditCard && (
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('credit_card')}
                      className={`p-3.5 rounded-2xl border text-center transition-all ${
                        paymentMethod === 'credit_card'
                          ? 'bg-[#FFF5F8] border-[#F8457C] text-[#F8457C] shadow-sm'
                          : 'bg-white border-slate-200 text-[#6B7280] hover:border-slate-300'
                      }`}
                    >
                      <CreditCard className="w-5 h-5 mx-auto mb-1 text-[#F8457C]" />
                      <span className="block text-xs font-bold">Cartão de Crédito</span>
                      <span className="text-[10px] text-[#6B7280] block">Até {store.paymentConfig.maxInstallments || 12}x</span>
                    </button>
                  )}
                </div>
              )}

              {/* Pix Details info */}
              {paymentMethod === 'pix' && (
                <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-2xl text-xs space-y-2">
                  <div className="flex items-center gap-2 font-bold text-emerald-900">
                    <Sparkles className="w-4 h-4 text-emerald-600" />
                    <span>Pagamento Instantâneo via Pix</span>
                  </div>
                  <p className="text-emerald-800 leading-relaxed">
                    O QR Code Pix e a chave Copia e Cola serão exibidos na próxima etapa para pagamento direto e seguro.
                  </p>
                </div>
              )}

              {/* Credit card form */}
              {paymentMethod === 'credit_card' && (
                <div className="space-y-3 pt-2">
                  <div>
                    <label className="block text-xs font-semibold text-[#1F2937] mb-1">Número do Cartão *</label>
                    <div className="relative">
                      <CreditCard className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        maxLength={19}
                        value={cardNumber}
                        onChange={(e) =>
                          setCardNumber(
                            e.target.value
                              .replace(/\D/g, '')
                              .replace(/(\d{4})(?=\d)/g, '$1 ')
                          )
                        }
                        placeholder="0000 0000 0000 0000"
                        className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#F3F4F6] border border-transparent rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none tabular-nums font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#1F2937] mb-1">Nome impresso no Cartão *</label>
                    <input
                      type="text"
                      value={cardHolder}
                      onChange={(e) => setCardHolder(e.target.value.toUpperCase())}
                      placeholder="Insira seu nome completo"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#F3F4F6] border border-transparent rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none uppercase"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#1F2937] mb-1">Validade (MM/AA) *</label>
                      <input
                        type="text"
                        maxLength={5}
                        value={cardExpiry}
                        onChange={(e) =>
                          setCardExpiry(
                            e.target.value.replace(/\D/g, '').replace(/^(\d{2})(\d)/, '$1/$2')
                          )
                        }
                        placeholder="MM/AA"
                        className="w-full px-3.5 py-2.5 text-sm bg-[#F3F4F6] border border-transparent rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none tabular-nums text-center"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#1F2937] mb-1">CVV *</label>
                      <input
                        type="password"
                        maxLength={4}
                        value={cardCvv}
                        onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, ''))}
                        placeholder="123"
                        className="w-full px-3.5 py-2.5 text-sm bg-[#F3F4F6] border border-transparent rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none tabular-nums text-center"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#1F2937] mb-1">Parcelamento *</label>
                    <select
                      value={installments}
                      onChange={(e) => setInstallments(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 text-xs bg-[#F3F4F6] border border-transparent rounded-xl focus:bg-white focus:border-[#F8457C] focus:outline-none"
                    >
                      {installmentOptions.map((opt) => (
                        <option key={opt.installment} value={opt.installment}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {paymentMethod === 'boleto' && (
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl text-xs space-y-1.5">
                  <div className="flex items-center gap-2 font-bold text-slate-800">
                    <FileText className="w-4 h-4 text-slate-600" />
                    <span>Boleto Bancário</span>
                  </div>
                  <p className="text-slate-600">
                    O boleto pode levar até 3 dias úteis para compensação. Seu pedido será preparado assim que o banco confirmar o pagamento.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* STEP 4: REVISÃO & CONFIRMAÇÃO */}
          {step === 4 && (
            <div className="space-y-4">
              <h4 className="font-bold text-sm text-[#1F2937]">4. Revise seu Pedido antes de Confirmar</h4>

              {/* Items summary */}
              <div className="p-3 bg-[#FFF5F8] border border-[#FCE7EF] rounded-2xl space-y-2">
                <span className="text-xs font-bold text-[#1F2937] block">Itens da Compra:</span>
                {items.map((it) => (
                  <div key={it.id} className="flex justify-between text-xs py-1 border-b border-[#FCE7EF]/50 last:border-none">
                    <span>
                      {it.quantity}x {it.product.name}
                    </span>
                    <span className="font-bold text-[#1F2937] tabular-nums">
                      R$ {(it.unitPrice * it.quantity).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Delivery and payment recap */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                  <span className="font-bold text-[#1F2937] block">Entrega em:</span>
                  <p className="text-[#6B7280]">
                    {street}, {number} {complement ? `- ${complement}` : ''}
                    <br />
                    {neighborhood} · {city}/{state} · {cep}
                  </p>
                  <span className="text-[#F8457C] font-semibold block">{selectedShipping?.name}</span>
                </div>

                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                  <span className="font-bold text-[#1F2937] block">Pagamento:</span>
                  <p className="text-[#6B7280]">
                    {paymentMethod === 'pix' && 'Pix Instantâneo'}
                    {paymentMethod === 'credit_card' && `Cartão em ${installments}x de R$ ${(grandTotal / installments).toFixed(2)}`}
                    {paymentMethod === 'boleto' && 'Boleto Bancário à vista'}
                  </p>
                  <span className="text-emerald-600 font-semibold block">Checkout 100% Protegido</span>
                </div>
              </div>

              {/* Financial summary */}
              <div className="p-4 bg-white border border-slate-200 rounded-2xl space-y-1.5 text-xs text-[#6B7280]">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="tabular-nums font-semibold text-[#1F2937]">R$ {subtotal.toFixed(2)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-emerald-600">
                    <span>Desconto Cupom ({appliedCoupon?.code})</span>
                    <span className="tabular-nums">- R$ {discount.toFixed(2)}</span>
                  </div>
                )}
                {pixDiscount > 0 && (
                  <div className="flex justify-between text-emerald-600 font-bold">
                    <span>Desconto Pix</span>
                    <span className="tabular-nums">- R$ {pixDiscount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Frete ({selectedShipping?.name})</span>
                  <span className="tabular-nums font-semibold text-[#1F2937]">
                    {selectedShipping?.price === 0 ? 'Grátis' : `R$ ${selectedShipping?.price.toFixed(2)}`}
                  </span>
                </div>
                <div className="flex justify-between text-base font-black text-[#1F2937] pt-2 border-t border-slate-200">
                  <span>Total Final</span>
                  <span className="text-[#F8457C] text-lg tabular-nums">R$ {grandTotal.toFixed(2)}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="px-6 py-4 bg-[#FFF5F8] border-t border-[#FCE7EF] flex items-center justify-between">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((step - 1) as any)}
              className="px-4 py-2 text-xs font-bold text-[#6B7280] hover:text-[#1F2937] flex items-center gap-1.5"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Voltar</span>
            </button>
          ) : (
            <div />
          )}

          {step < 4 ? (
            <button
              type="button"
              onClick={handleNext}
              className="px-6 py-3 bg-[#F8457C] hover:bg-[#e0346a] text-white font-bold rounded-xl shadow-md transition-all flex items-center gap-2 text-xs"
            >
              <span>Avançar</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinalizeOrder}
              disabled={submitting}
              className="px-8 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-xl shadow-lg transition-all flex items-center gap-2 text-sm disabled:opacity-50"
            >
              <CheckCircle2 className="w-5 h-5" />
              <span>{submitting ? 'Gerando Pedido...' : 'Confirmar e Pagar'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

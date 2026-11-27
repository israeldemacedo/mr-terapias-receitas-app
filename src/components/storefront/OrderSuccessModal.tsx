import React, { useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Check,
  MessageCircle,
  ExternalLink,
  QrCode,
  Sparkles,
  Zap,
  ShoppingBag,
  ArrowRight,
} from 'lucide-react';
import { Order, Store } from '../../types';
import { EasyStoreDatabase } from '../../services/storage';

interface OrderSuccessModalProps {
  order: Order | null;
  store: Store;
  onClose: () => void;
  onViewOrderDetails?: (orderId: string) => void;
}

export const OrderSuccessModal: React.FC<OrderSuccessModalProps> = ({
  order,
  store,
  onClose,
}) => {
  if (!order) return null;

  const [copied, setCopied] = useState(false);
  const [currentOrder, setCurrentOrder] = useState<Order>(order);

  // Poll server for official Mercado Pago webhook approval
  React.useEffect(() => {
    if (currentOrder.paymentStatus === 'approved') return;

    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/mercadopago/order-status/${currentOrder.orderNumber}`);
        if (res.ok) {
          const data = await res.json();
          if (data.verified && data.status === 'approved') {
            const updated = EasyStoreDatabase.updateOrderStatus(currentOrder.id, {
              paymentStatus: 'approved',
              orderStatus: 'preparing',
            });
            setCurrentOrder(updated);
          }
        }
      } catch {
        // silent
      }
    }, 4000);

    return () => clearInterval(interval);
  }, [currentOrder.orderNumber, currentOrder.paymentStatus, currentOrder.id]);

  const handleCopyPix = () => {
    if (!currentOrder.pixCopiaECola) return;
    navigator.clipboard.writeText(currentOrder.pixCopiaECola);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSendToWhatsApp = () => {
    if (!store.whatsapp) return;
    const cleanPhone = store.whatsapp.replace(/\D/g, '');
    const itemsText = currentOrder.items
      .map((it) => `• ${it.quantity}x ${it.productName} (R$ ${it.totalPrice.toFixed(2)})`)
      .join('\n');

    const msg = encodeURIComponent(
      `*Olá, ${store.name}! Realizei o Pedido #${currentOrder.orderNumber} no site:*\n\n` +
      `*Cliente:* ${currentOrder.customerName}\n` +
      `*Itens:*\n${itemsText}\n\n` +
      `*Total:* R$ ${currentOrder.total.toFixed(2)}\n` +
      `*Forma de Pagamento:* ${currentOrder.paymentMethod.toUpperCase()}\n` +
      `*Status:* ${currentOrder.paymentStatus === 'approved' ? 'PAGAMENTO APROVADO' : 'AGUARDANDO PAGAMENTO'}\n\n` +
      `Gostaria de acompanhar o andamento do meu pedido! ♡`
    );
    window.open(`https://wa.me/55${cleanPhone}?text=${msg}`, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-[#FCE7EF] overflow-hidden max-h-[92vh] flex flex-col">
        {/* Celebration Banner */}
        <div className="bg-gradient-to-b from-[#FFF5F8] to-white p-6 text-center border-b border-[#FCE7EF]">
          <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-3 shadow-sm">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h3 className="font-extrabold text-xl text-[#1F2937]">Pedido Realizado com Sucesso! ♡</h3>
          <p className="text-xs text-[#6B7280] mt-1">
            Pedido <span className="font-bold text-[#F8457C]">#{currentOrder.orderNumber}</span> na loja{' '}
            <strong>{store.name}</strong>
          </p>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-4">
          {/* Status Alert */}
          <div
            className={`p-3.5 rounded-2xl border text-xs flex items-center justify-between ${
              currentOrder.paymentStatus === 'approved'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-amber-50 border-amber-200 text-amber-800'
            }`}
          >
            <div>
              <span className="font-bold block">
                {currentOrder.paymentStatus === 'approved'
                  ? 'Pagamento Confirmado!'
                  : 'Aguardando Pagamento do Pix'}
              </span>
              <span className="text-[11px]">
                {currentOrder.paymentStatus === 'approved'
                  ? 'Seu pedido já foi enviado para a preparação do pacote.'
                  : 'Pague o Pix para liberar a separação dos produtos.'}
              </span>
            </div>
            <span
              className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                currentOrder.paymentStatus === 'approved'
                  ? 'bg-emerald-200 text-emerald-900'
                  : 'bg-amber-200 text-amber-900'
              }`}
            >
              {currentOrder.paymentStatus === 'approved' ? 'Aprovado' : 'Pendente'}
            </span>
          </div>

          {/* Pix QR Code Display if pending Pix */}
          {currentOrder.paymentMethod === 'pix' && currentOrder.paymentStatus === 'pending' && (
            <div className="bg-[#FFF5F8] p-5 rounded-2xl border border-[#FCE7EF] text-center space-y-3">
              <span className="text-xs font-bold text-[#1F2937] block flex items-center justify-center gap-1.5">
                <QrCode className="w-4 h-4 text-[#F8457C]" /> Escaneie o QR Code no app do seu banco
              </span>

              {currentOrder.pixQrCode && (
                <div className="w-44 h-44 mx-auto bg-white p-2 rounded-2xl shadow-sm border border-[#FCE7EF] flex items-center justify-center">
                  <img
                    src={currentOrder.pixQrCode}
                    alt="QR Code Pix"
                    className="w-full h-full object-contain"
                  />
                </div>
              )}

              {/* Copia e Cola */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold text-[#6B7280] block">Ou copie o código Pix abaixo:</span>
                <div className="flex gap-2">
                  <input
                    type="text"
                    readOnly
                    value={currentOrder.pixCopiaECola || ''}
                    className="flex-1 px-3 py-2 text-xs bg-white border border-[#FCE7EF] rounded-xl text-[#6B7280] font-mono truncate"
                  />
                  <button
                    onClick={handleCopyPix}
                    className="px-4 py-2 bg-[#F8457C] hover:bg-[#e0346a] text-white font-bold text-xs rounded-xl shadow-sm flex items-center gap-1.5 transition-all"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Copiado!' : 'Copiar'}</span>
                  </button>
                </div>
              </div>

              {currentOrder.mercadoPagoInitPoint && (
                <div className="pt-2">
                  <a
                    href={currentOrder.mercadoPagoInitPoint}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2.5 px-3 bg-[#009EE3] hover:bg-[#0081ba] text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all shadow-sm"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Pagar com Checkout Seguro</span>
                  </a>
                </div>
              )}
            </div>
          )}

          {/* Boleto Line */}
          {currentOrder.paymentMethod === 'boleto' && (
            <div className="bg-[#FFF5F8] p-4 rounded-2xl border border-[#FCE7EF] space-y-2">
              <span className="text-xs font-bold text-[#1F2937] block">Linha Digitável do Boleto:</span>
              <p className="font-mono text-xs text-[#1F2937] bg-white p-2.5 rounded-xl border border-[#FCE7EF] select-all">
                {currentOrder.boletoBarcode}
              </p>
              <p className="text-[11px] text-[#6B7280]">
                Vencimento em 3 dias úteis. Compensação bancária automática.
              </p>
            </div>
          )}

          {/* Order Details Brief */}
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 text-xs space-y-1.5">
            <div className="flex justify-between">
              <span className="text-[#6B7280]">Cliente:</span>
              <span className="font-semibold text-[#1F2937]">{currentOrder.customerName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#6B7280]">Destino:</span>
              <span className="font-semibold text-[#1F2937]">
                {currentOrder.shippingAddress.city} - {currentOrder.shippingAddress.state}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#6B7280]">Envio:</span>
              <span className="font-semibold text-[#F8457C]">{currentOrder.shippingMethod}</span>
            </div>
            <div className="flex justify-between text-sm font-bold pt-1.5 border-t border-slate-200">
              <span className="text-[#1F2937]">Total Pago / A Pagar:</span>
              <span className="text-[#F8457C] tabular-nums">R$ {currentOrder.total.toFixed(2)}</span>
            </div>
          </div>

          {/* WhatsApp Notification Share */}
          {store.whatsapp && (
            <button
              onClick={handleSendToWhatsApp}
              className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl shadow-md transition-all flex items-center justify-center gap-2 text-xs"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Enviar Comprovante e Notificar no WhatsApp</span>
            </button>
          )}

          <button
            onClick={onClose}
            className="w-full py-3 px-4 bg-slate-100 hover:bg-slate-200 text-[#1F2937] font-bold rounded-2xl transition-all text-xs"
          >
            Voltar para a Loja
          </button>
        </div>
      </div>
    </div>
  );
};

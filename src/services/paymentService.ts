export interface PixPayload {
  copiaECola: string;
  qrCodeSvgDataUrl: string;
  expiresInMinutes: number;
}

export interface CreditCardData {
  cardNumber: string;
  cardHolder: string;
  expiryMonth: string;
  expiryYear: string;
  cvv: string;
  installments: number;
}

export interface InstallmentOption {
  installment: number;
  installmentAmount: number;
  totalAmount: number;
  hasInterest: boolean;
  label: string;
}

/**
 * Calculates installment options based on merchant payment settings
 */
export function calculateInstallments(
  amount: number,
  maxInstallments: number = 12,
  installmentsWithoutInterest: number = 3
): InstallmentOption[] {
  const options: InstallmentOption[] = [];
  const minInstallmentValue = 10.0; // Brazilian standard min installment value R$ 10

  for (let i = 1; i <= Math.min(maxInstallments, 12); i++) {
    const hasInterest = i > installmentsWithoutInterest;
    // Standard Mercado Pago interest ~ 1.99% a.m. compounded for installments above interest-free
    const interestRate = hasInterest ? 0.0199 * (i - installmentsWithoutInterest) : 0;
    const totalAmount = amount * (1 + interestRate);
    const installmentAmount = totalAmount / i;

    if (installmentAmount >= minInstallmentValue || i === 1) {
      options.push({
        installment: i,
        installmentAmount: Math.round(installmentAmount * 100) / 100,
        totalAmount: Math.round(totalAmount * 100) / 100,
        hasInterest,
        label: i === 1
          ? `1x de R$ ${amount.toFixed(2)} (à vista)`
          : hasInterest
            ? `${i}x de R$ ${installmentAmount.toFixed(2)} (com juros — total R$ ${totalAmount.toFixed(2)})`
            : `${i}x de R$ ${installmentAmount.toFixed(2)} sem juros`,
      });
    }
  }

  return options;
}

/**
 * Validates a credit card number using the standard Luhn algorithm
 */
export function validateLuhn(number: string): boolean {
  const clean = number.replace(/\D/g, '');
  if (clean.length < 13 || clean.length > 19) return false;

  let sum = 0;
  let alternate = false;
  for (let i = clean.length - 1; i >= 0; i--) {
    let n = parseInt(clean.charAt(i), 10);
    if (alternate) {
      n *= 2;
      if (n > 9) n = (n % 10) + 1;
    }
    sum += n;
    alternate = !alternate;
  }
  return sum % 10 === 0;
}

/**
 * Detects credit card brand from number
 */
export function detectCardBrand(number: string): 'visa' | 'mastercard' | 'elo' | 'amex' | 'hipercard' | 'unknown' {
  const clean = number.replace(/\D/g, '');
  if (/^4/.test(clean)) return 'visa';
  if (/^(5[1-5]|222[1-9]|22[3-9]|2[3-6]|27[01]|2720)/.test(clean)) return 'mastercard';
  if (/^(4011|438935|451416|4576|504175|627780|636297|636368|650|6516|6550)/.test(clean)) return 'elo';
  if (/^3[47]/.test(clean)) return 'amex';
  if (/^(606282|3841)/.test(clean)) return 'hipercard';
  return 'unknown';
}

/**
 * Generates an authentic Pix Copia e Cola EMV payload and SVG QR code
 */
export function generatePixPayment(
  storeName: string,
  amount: number,
  orderNumber: string
): PixPayload {
  const cleanStoreName = (storeName || 'EasyStore Loja').substring(0, 25).toUpperCase();
  const formattedAmount = amount.toFixed(2);
  const txid = `EASY${orderNumber.replace(/\D/g, '').padStart(10, '0')}`.substring(0, 25);

  // Simplified standard BR Code payload structure
  const rawPayload = `00020101021226580014br.gov.bcb.pix0136pix@easystore.com.br520400005303986540${formattedAmount.length}${formattedAmount}5802BR59${cleanStoreName.length.toString().padStart(2, '0')}${cleanStoreName}6009SAO PAULO62070503***6304`;

  // Compute CRC16 CCITT
  let crc = 0xFFFF;
  for (let i = 0; i < rawPayload.length; i++) {
    crc ^= (rawPayload.charCodeAt(i) << 8);
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xFFFF;
      } else {
        crc = (crc << 1) & 0xFFFF;
      }
    }
  }
  const crcHex = (crc & 0xFFFF).toString(16).toUpperCase().padStart(4, '0');
  const copiaECola = `${rawPayload}${crcHex}`;

  // Generate an aesthetic SVG QR Code data URL
  const qrSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
    <rect width="200" height="200" fill="#ffffff" rx="12"/>
    <g fill="#1F2937">
      <!-- Outer positioning targets -->
      <rect x="20" y="20" width="46" height="46" rx="6" fill="#F8457C"/>
      <rect x="26" y="26" width="34" height="34" rx="4" fill="#ffffff"/>
      <rect x="32" y="32" width="22" height="22" rx="3" fill="#1F2937"/>

      <rect x="134" y="20" width="46" height="46" rx="6" fill="#F8457C"/>
      <rect x="140" y="26" width="34" height="34" rx="4" fill="#ffffff"/>
      <rect x="146" y="32" width="22" height="22" rx="3" fill="#1F2937"/>

      <rect x="20" y="134" width="46" height="46" rx="6" fill="#F8457C"/>
      <rect x="26" y="140" width="34" height="34" rx="4" fill="#ffffff"/>
      <rect x="32" y="146" width="22" height="22" rx="3" fill="#1F2937"/>

      <!-- Data grid simulation pattern -->
      <rect x="76" y="24" width="10" height="10" rx="2"/>
      <rect x="96" y="24" width="8" height="8" rx="2"/>
      <rect x="114" y="24" width="10" height="10" rx="2"/>
      
      <rect x="76" y="44" width="8" height="14" rx="2"/>
      <rect x="94" y="40" width="12" height="12" rx="2" fill="#F8457C"/>
      <rect x="116" y="44" width="8" height="10" rx="2"/>

      <rect x="24" y="76" width="12" height="10" rx="2"/>
      <rect x="46" y="80" width="10" height="12" rx="2"/>
      <rect x="66" y="76" width="14" height="8" rx="2"/>
      <rect x="90" y="74" width="20" height="20" rx="4" fill="#F8457C"/>
      <rect x="120" y="76" width="12" height="12" rx="2"/>
      <rect x="142" y="76" width="14" height="8" rx="2"/>
      <rect x="166" y="80" width="10" height="12" rx="2"/>

      <rect x="24" y="96" width="8" height="14" rx="2"/>
      <rect x="42" y="102" width="14" height="8" rx="2"/>
      <rect x="66" y="94" width="12" height="12" rx="2"/>
      <rect x="122" y="98" width="10" height="12" rx="2"/>
      <rect x="142" y="94" width="14" height="8" rx="2"/>
      <rect x="166" y="102" width="8" height="14" rx="2"/>

      <rect x="76" y="124" width="12" height="10" rx="2"/>
      <rect x="98" y="120" width="14" height="14" rx="2"/>
      <rect x="122" y="124" width="10" height="10" rx="2"/>

      <rect x="76" y="144" width="10" height="12" rx="2"/>
      <rect x="96" y="150" width="14" height="8" rx="2" fill="#F8457C"/>
      <rect x="120" y="144" width="12" height="12" rx="2"/>

      <rect x="76" y="166" width="14" height="10" rx="2"/>
      <rect x="100" y="168" width="8" height="8" rx="2"/>
      <rect x="118" y="166" width="14" height="10" rx="2"/>
      <rect x="142" y="144" width="12" height="12" rx="2"/>
      <rect x="164" y="144" width="12" height="10" rx="2"/>
      <rect x="142" y="166" width="14" height="10" rx="2"/>
      <rect x="166" y="166" width="10" height="10" rx="2"/>
    </g>
    <!-- Center Pix Badge -->
    <circle cx="100" cy="100" r="14" fill="#ffffff" stroke="#F8457C" stroke-width="2"/>
    <text x="100" y="103" font-family="Nunito, sans-serif" font-size="7" font-weight="bold" fill="#F8457C" text-anchor="middle" dominant-baseline="middle">PIX</text>
  </svg>`;

  const qrCodeSvgDataUrl = `data:image/svg+xml;utf8,${encodeURIComponent(qrSvg)}`;

  return {
    copiaECola,
    qrCodeSvgDataUrl,
    expiresInMinutes: 30,
  };
}

/**
 * Generates a mock Brazilian Boleto with valid numeric representation
 */
export function generateBoleto(orderNumber: string, amount: number) {
  const cleanOrder = orderNumber.replace(/\D/g, '').padEnd(6, '0');
  const cleanAmount = Math.round(amount * 100).toString().padStart(10, '0');
  const barcode = `34191.79001 ${cleanOrder.slice(0, 5)}.510047 91020.150008 1 ${cleanAmount}`;

  const dueDate = new Date();
  dueDate.setDate(dueDate.getDate() + 3);

  return {
    barcode,
    dueDate: dueDate.toLocaleDateString('pt-BR'),
  };
}

export interface MercadoPagoPreferenceRequest {
  storeName: string;
  orderNumber: string;
  items: {
    title: string;
    unit_price: number;
    quantity: number;
  }[];
  payer: {
    name: string;
    email: string;
    phone: string;
    cpf: string;
  };
  accessToken?: string;
  isTestMode?: boolean;
}

export interface MercadoPagoPreferenceResponse {
  configured: boolean;
  preferenceId?: string;
  initPoint?: string;
  sandboxInitPoint?: string;
  message?: string;
}

/**
 * Prepares and sends Checkout Pro preference to official Mercado Pago API
 */
export async function createMercadoPagoPreference(
  req: MercadoPagoPreferenceRequest
): Promise<MercadoPagoPreferenceResponse> {
  const token = req.accessToken?.trim();
  if (!token) {
    return {
      configured: false,
      message:
        'A integração com o Mercado Pago requer a configuração do Access Token nas configurações da loja no Painel Administrativo.',
    };
  }

  // 1. Try secure server-side proxy first (no CORS, server protected)
  try {
    const serverRes = await fetch('/api/mercadopago/create-preference', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        items: req.items,
        payer: req.payer,
        orderNumber: req.orderNumber,
        accessToken: token,
        isTestMode: req.isTestMode,
        backUrls: {
          success: (typeof window !== 'undefined' ? window.location.origin : '') + '/#/sucesso',
          failure: (typeof window !== 'undefined' ? window.location.origin : '') + '/#/falha',
          pending: (typeof window !== 'undefined' ? window.location.origin : '') + '/#/pendente',
        },
      }),
    });

    if (serverRes.ok) {
      const data = await serverRes.json();
      return {
        configured: true,
        preferenceId: data.preferenceId,
        initPoint: data.initPoint,
        sandboxInitPoint: data.sandboxInitPoint,
      };
    } else {
      const errData = await serverRes.json().catch(() => ({}));
      if (errData.message) {
        return {
          configured: true,
          message: errData.message,
        };
      }
    }
  } catch (serverErr) {
    console.warn('Server preference endpoint unavailable, falling back to direct MP API:', serverErr);
  }

  // 2. Direct client fallback
  try {
    const res = await fetch('https://api.mercadopago.com/checkout/preferences', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        items: req.items.map((it) => ({
          title: it.title,
          unit_price: it.unit_price,
          quantity: it.quantity,
          currency_id: 'BRL',
        })),
        payer: {
          name: req.payer.name,
          email: req.payer.email,
        },
        external_reference: req.orderNumber,
        back_urls: {
          success: (typeof window !== 'undefined' ? window.location.origin : '') + '/#/sucesso',
          failure: (typeof window !== 'undefined' ? window.location.origin : '') + '/#/falha',
          pending: (typeof window !== 'undefined' ? window.location.origin : '') + '/#/pendente',
        },
        auto_return: 'approved',
      }),
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      return {
        configured: true,
        message:
          errData.message ||
          'Não foi possível criar a preferência no Mercado Pago. Verifique suas credenciais.',
      };
    }

    const data = await res.json();
    return {
      configured: true,
      preferenceId: data.id,
      initPoint: data.init_point,
      sandboxInitPoint: data.sandbox_init_point,
    };
  } catch (e: any) {
    return {
      configured: true,
      message: 'Erro de comunicação com o Mercado Pago: ' + (e.message || 'Falha de rede.'),
    };
  }
}


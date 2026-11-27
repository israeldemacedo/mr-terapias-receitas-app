import { Address, ShippingConfig } from '../types';

export interface FreightOption {
  id: string;
  name: string;
  service: 'pac' | 'sedex' | 'local' | 'pickup' | 'free';
  price: number;
  estimatedDays: number;
  description: string;
}

export interface FreightStatus {
  isConfigured: boolean;
  message?: string;
}

export function checkShippingConfiguration(config?: ShippingConfig): FreightStatus {
  if (!config) {
    return {
      isConfigured: false,
      message: 'Cálculo de frete indisponível: configurações de envio não encontradas.',
    };
  }

  const cleanOrigin = (config.originCep || '').replace(/\D/g, '');
  if (cleanOrigin.length !== 8) {
    return {
      isConfigured: false,
      message:
        'Cálculo de frete indisponível: CEP de origem não configurado pelo administrador no painel.',
    };
  }

  const hasAnyMethod =
    config.enableCorreiosPac ||
    config.enableCorreiosSedex ||
    config.enableLocalDelivery ||
    config.enablePickup;

  if (!hasAnyMethod) {
    return {
      isConfigured: false,
      message:
        'Cálculo de frete indisponível: nenhuma modalidade de envio está ativada nas configurações.',
    };
  }

  return { isConfigured: true };
}

export async function lookupCep(cep: string): Promise<Address | null> {
  const clean = (cep || '').replace(/\D/g, '');
  if (clean.length !== 8) return null;

  try {
    const res = await fetch(`https://viacep.com.br/ws/${clean}/json/`);
    if (!res.ok) return null;
    const data = await res.json();
    if (data.erro) return null;

    return {
      cep: data.cep || clean,
      street: data.logradouro || '',
      number: '',
      complement: data.complemento || '',
      neighborhood: data.bairro || '',
      city: data.localidade || '',
      state: data.uf || '',
    };
  } catch (err) {
    console.warn('ViaCEP lookup failed, falling back:', err);
    return null;
  }
}

/**
 * Calculates shipping options based on merchant configuration, destination address, and cart total/weight/dimensions.
 * If origin CEP is not configured, returns an empty array.
 */
export function calculateShippingOptions(
  config: ShippingConfig,
  destinationCep: string,
  destinationState: string = '',
  subtotal: number = 0,
  totalWeightKg: number = 0.5,
  dimensions?: { lengthCm?: number; widthCm?: number; heightCm?: number; quantity?: number }
): FreightOption[] {
  // Check if shipping is properly configured
  const status = checkShippingConfiguration(config);
  if (!status.isConfigured) {
    return [];
  }

  const cleanDest = (destinationCep || '').replace(/\D/g, '');
  if (cleanDest.length !== 8) {
    return [];
  }

  const cleanOrigin = (config.originCep || '').replace(/\D/g, '');
  const options: FreightOption[] = [];

  // Determine regional zone
  const isSameRegion = cleanDest.substring(0, 2) === cleanOrigin.substring(0, 2);
  const isSameState =
    destinationState.toUpperCase() === 'SP' ||
    cleanDest.startsWith('0') ||
    cleanDest.startsWith('1') ||
    isSameRegion;

  // Physical & dimensional weight factor
  const length = Math.max(10, dimensions?.lengthCm || 15);
  const width = Math.max(10, dimensions?.widthCm || 15);
  const height = Math.max(5, dimensions?.heightCm || 10);
  const cubicWeightKg = (length * width * height) / 6000;
  const effectiveWeight = Math.max(totalWeightKg, cubicWeightKg);
  const weightFactor = Math.max(1, effectiveWeight * 1.3);

  // Free shipping rule: ONLY valid if threshold is set > 0 AND subtotal reached!
  const isFreeEligible =
    config.freeShippingThreshold > 0 && subtotal >= config.freeShippingThreshold;

  // 1. Store Pickup
  if (config.enablePickup) {
    options.push({
      id: 'pickup',
      name: 'Retirada no Local (MR Terapias)',
      service: 'pickup',
      price: 0,
      estimatedDays: 0,
      description: config.pickupAddress
        ? `Retirar em: ${config.pickupAddress}`
        : 'Disponível em até 1 dia útil após confirmação',
    });
  }

  // 2. Free Shipping if threshold reached
  if (isFreeEligible) {
    options.push({
      id: 'free',
      name: 'Frete Grátis Especial ♡',
      service: 'free',
      price: 0,
      estimatedDays: isSameState ? 3 : 6,
      description: `Benefício exclusivo para compras acima de R$ ${config.freeShippingThreshold.toFixed(
        2
      )}`,
    });
  }

  // 3. Local Delivery
  if (config.enableLocalDelivery) {
    const matchesLocalPrefix = config.localDeliveryCepPrefix
      ? cleanDest.startsWith(config.localDeliveryCepPrefix.replace(/\D/g, ''))
      : isSameRegion;

    if (matchesLocalPrefix) {
      options.push({
        id: 'local',
        name: 'Entrega Expressa Local',
        service: 'local',
        price: config.localDeliveryFee,
        estimatedDays: 1,
        description: 'Entrega via motoboy no mesmo dia ou dia útil seguinte',
      });
    }
  }

  // 4. Correios SEDEX (Express)
  if (config.enableCorreiosSedex) {
    const baseSedex = isSameState ? 24.9 : 42.5;
    const sedexPrice = Math.round(baseSedex * weightFactor * 100) / 100;
    const sedexDays = isSameState ? 2 : 4;

    options.push({
      id: 'sedex',
      name: 'Correios SEDEX Express',
      service: 'sedex',
      price: isFreeEligible ? 0 : sedexPrice,
      estimatedDays: sedexDays,
      description: `Prazo estimado de ${sedexDays} dias úteis com código de rastreamento`,
    });
  }

  // 5. Correios PAC (Economic)
  if (config.enableCorreiosPac) {
    const basePac = isSameState ? 16.9 : 28.9;
    const pacPrice = Math.round(basePac * weightFactor * 100) / 100;
    const pacDays = isSameState ? 5 : 8;

    options.push({
      id: 'pac',
      name: 'Correios PAC Econômico',
      service: 'pac',
      price: isFreeEligible ? 0 : pacPrice,
      estimatedDays: pacDays,
      description: `Prazo estimado de ${pacDays} dias úteis com rastreamento oficial`,
    });
  }

  return options;
}

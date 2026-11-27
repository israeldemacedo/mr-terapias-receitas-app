export type UserRole = 'merchant' | 'admin' | 'customer';

export interface User {
  id: string;
  name: string;
  email: string;
  password?: string;
  role: UserRole;
  storeId?: string;
  createdAt: string;
}

export type BlockType = 
  | 'announcement'
  | 'hero_banner'
  | 'categories_strip'
  | 'featured_products'
  | 'benefits_strip'
  | 'text_banner'
  | 'testimonials'
  | 'faq'
  | 'contact_form'
  | 'social_feed';

export interface VisualBlock {
  id: string;
  type: BlockType;
  title?: string;
  subtitle?: string;
  content?: string;
  buttonText?: string;
  buttonLink?: string;
  imageUrl?: string;
  backgroundColor?: string;
  textColor?: string;
  accentColor?: string;
  items?: any[];
  isVisible: boolean;
  order: number;
}

export interface StoreTheme {
  themeId: string;
  themeName: string;
  primaryColor: string;
  accentColor: string;
  backgroundColor: string;
  textColor: string;
  fontFamily: 'Nunito' | 'Poppins' | 'Plus Jakarta Sans';
  borderRadius: 'rounded-none' | 'rounded-lg' | 'rounded-2xl' | 'rounded-3xl';
  buttonStyle: 'filled' | 'pill' | 'soft';
}

export interface ShippingConfig {
  originCep: string;
  freeShippingThreshold: number; // e.g. 150 (R$ 150)
  enableCorreiosPac: boolean;
  enableCorreiosSedex: boolean;
  enableLocalDelivery: boolean;
  localDeliveryFee: number;
  localDeliveryCepPrefix: string; // e.g. "010"
  enablePickup: boolean;
  pickupAddress: string;
}

export interface PaymentConfig {
  enabled?: boolean;
  mercadoPagoPublicKey: string;
  mercadoPagoAccessToken: string;
  enablePix: boolean;
  pixDiscountPercent: number; // e.g. 0%
  enableCreditCard: boolean;
  maxInstallments: number; // e.g. 12
  installmentsWithoutInterest: number; // e.g. 3
  enableBoleto: boolean;
  isTestMode: boolean;
}

export interface WhatsAppConfig {
  enabled: boolean;
  phoneNumber: string;
  customMessage: string;
  consultButtonText: string;
  cartOrderButtonText: string;
  showFloatingButton: boolean;
  showProductButton: boolean;
  showCartButton: boolean;
}

export interface Store {
  id: string;
  userId: string;
  name: string;
  slug: string;
  businessCategory: string;
  description: string;
  whatsapp: string;
  whatsAppConfig?: WhatsAppConfig;
  email: string;
  logoUrl?: string;
  coverImageUrl?: string;
  faviconUrl?: string;
  customDomain?: string;
  isDomainVerified?: boolean;
  status: 'active' | 'blocked' | 'draft';
  blockedReason?: string;
  theme: StoreTheme;
  shippingConfig: ShippingConfig;
  paymentConfig: PaymentConfig;
  blocks: VisualBlock[];
  instagramUrl?: string;
  facebookUrl?: string;
  tiktokUrl?: string;
  address?: string;
  openingHours?: string;
  policiesText?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProductVariation {
  name: string; // e.g. "Aroma", "Tamanho"
  options: string[]; // e.g. ["Lavanda Francesa", "Capim-Limão", "Canela"]
}

export interface Product {
  id: string;
  storeId: string;
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
  price: number;
  promotionalPrice?: number;
  sku: string;
  stock: number;
  minStockAlert: number;
  categoryId: string;
  images: string[];
  variations: ProductVariation[];
  weightKg: number;
  lengthCm: number;
  widthCm: number;
  heightCm: number;
  isFeatured: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  storeId: string;
  name: string;
  slug: string;
  description?: string;
  iconName?: string;
  imageUrl?: string;
  orderIndex: number;
  isActive: boolean;
}

export interface Address {
  cep: string;
  street: string;
  number: string;
  complement?: string;
  neighborhood: string;
  city: string;
  state: string;
}

export interface CartItem {
  id: string; // unique cart item id
  productId: string;
  product: Product;
  selectedVariations: Record<string, string>; // e.g. { "Aroma": "Lavanda" }
  quantity: number;
  unitPrice: number;
}

export type OrderStatus =
  | 'awaiting_payment'
  | 'paid'
  | 'preparing'
  | 'ready_for_shipping'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'refunded';

export type PaymentMethod = 'pix' | 'credit_card' | 'boleto';

export interface OrderItem {
  productId: string;
  productName: string;
  productImage: string;
  sku: string;
  unitPrice: number;
  quantity: number;
  selectedVariations?: Record<string, string>;
  totalPrice: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  storeId: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerCpf: string;
  shippingAddress: Address;
  shippingMethod: string;
  shippingCost: number;
  shippingEstimatedDays: number;
  trackingCode?: string;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  couponCode?: string;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: 'pending' | 'approved' | 'rejected' | 'refunded';
  orderStatus: OrderStatus;
  pixQrCode?: string;
  pixCopiaECola?: string;
  cardLastFour?: string;
  cardInstallments?: number;
  boletoBarcode?: string;
  mercadoPagoPreferenceId?: string;
  mercadoPagoInitPoint?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Customer {
  id: string;
  storeId: string;
  name: string;
  email: string;
  phone: string;
  cpf: string;
  addresses: Address[];
  totalSpent: number;
  ordersCount: number;
  lastOrderDate?: string;
  createdAt: string;
}

export interface Coupon {
  id: string;
  storeId: string;
  code: string;
  discountType: 'percentage' | 'fixed' | 'free_shipping';
  discountValue: number;
  minOrderValue: number;
  maxUses: number;
  usedCount: number;
  validFrom: string;
  validUntil: string;
  isActive: boolean;
}

export interface StockMovement {
  id: string;
  storeId: string;
  productId: string;
  productName: string;
  type: 'entry' | 'exit' | 'order_deduction' | 'order_cancellation';
  quantity: number;
  previousStock: number;
  newStock: number;
  reason: string;
  orderId?: string;
  createdAt: string;
}

export interface CustomPage {
  id: string;
  storeId: string;
  title: string;
  slug: string;
  content: string;
  isPublished: boolean;
  createdAt: string;
}

export interface PlatformAnnouncement {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning';
  createdAt: string;
  isActive: boolean;
}

export interface SystemErrorLog {
  id: string;
  timestamp: string;
  service: string;
  message: string;
  level: 'error' | 'warning';
}

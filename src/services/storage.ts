import {
  User,
  Store,
  Product,
  Category,
  Order,
  Customer,
  Coupon,
  StockMovement,
  CustomPage,
  VisualBlock,
  PlatformAnnouncement,
  SystemErrorLog,
} from '../types';

const STORAGE_KEY_PREFIX = 'mrterapias_store_v1_';

export const MR_TERAPIAS_STORE_ID = 'store_mr_terapias';
export const MR_TERAPIAS_SLUG = 'mr-terapias';
export const ADMIN_USER_ID = 'user_admin_mr_terapias';

export function getDefaultMRTerapiasStore(): Store {
  return {
    id: MR_TERAPIAS_STORE_ID,
    userId: ADMIN_USER_ID,
    name: 'MR Terapias',
    slug: MR_TERAPIAS_SLUG,
    businessCategory: 'Terapias & Bem-Estar',
    description:
      'Produtos selecionados com dedicação e afeto para o seu bem-estar, relaxamento e equilíbrio.',
    whatsapp: '',
    whatsAppConfig: {
      enabled: true,
      phoneNumber: '',
      customMessage: 'Olá, MR Terapias! Gostaria de tirar algumas dúvidas.',
      consultButtonText: 'Consultar pelo WhatsApp',
      cartOrderButtonText: 'Enviar Pedido pelo WhatsApp',
      showFloatingButton: true,
      showProductButton: true,
      showCartButton: true,
    },
    email: 'contato@mrterapias.com.br',
    coverImageUrl: '/src/assets/images/boutique_hero_banner_1792254806613.jpg',
    status: 'active',
    theme: {
      themeId: 'delicado-rosa',
      themeName: 'Delicado Rosa',
      primaryColor: '#F8457C',
      accentColor: '#FCE7EF',
      backgroundColor: '#FFF5F8',
      textColor: '#1F2937',
      fontFamily: 'Nunito',
      borderRadius: 'rounded-2xl',
      buttonStyle: 'filled',
    },
    shippingConfig: {
      originCep: '', // Starts blank as required
      freeShippingThreshold: 0, // Disabled initially
      enableCorreiosPac: false,
      enableCorreiosSedex: false,
      enableLocalDelivery: false,
      localDeliveryFee: 0,
      localDeliveryCepPrefix: '',
      enablePickup: false,
      pickupAddress: '',
    },
    paymentConfig: {
      mercadoPagoPublicKey: '',
      mercadoPagoAccessToken: '',
      enablePix: true,
      pixDiscountPercent: 0,
      enableCreditCard: true,
      maxInstallments: 12,
      installmentsWithoutInterest: 3,
      enableBoleto: false,
      isTestMode: true,
    },
    blocks: [
      {
        id: 'block_announcement',
        type: 'announcement',
        title: '♡ Bem-vindo(a) à MR Terapias! Cuidado, equilíbrio e bem-estar para você.',
        backgroundColor: '#FCE7EF',
        textColor: '#F8457C',
        isVisible: true,
        order: 0,
      },
      {
        id: 'block_hero',
        type: 'hero_banner',
        title: 'MR Terapias',
        subtitle:
          'Descubra produtos especiais para seu bem-estar, equilíbrio e relaxamento, selecionados com dedicação para você.',
        buttonText: 'Ver Produtos',
        buttonLink: '#produtos',
        imageUrl: '/src/assets/images/boutique_hero_banner_1792254806613.jpg',
        backgroundColor: '#FFF5F8',
        textColor: '#1F2937',
        accentColor: '#F8457C',
        isVisible: true,
        order: 1,
      },
      {
        id: 'block_benefits',
        type: 'benefits_strip',
        title: 'Por Que Comprar Conosco',
        items: [
          {
            icon: 'Heart',
            title: 'Atendimento Afetuoso',
            description: 'Tire suas dúvidas diretamente pelo nosso WhatsApp',
          },
          {
            icon: 'ShieldCheck',
            title: 'Compra 100% Segura',
            description: 'Pagamento protegido e entrega garantida',
          },
          {
            icon: 'Truck',
            title: 'Envio Rápido & Seguro',
            description: 'Cálculo de frete em tempo real para todo o Brasil',
          },
          {
            icon: 'Sparkles',
            title: 'Qualidade Excepcional',
            description: 'Produtos escolhidos e preparados com muito amor',
          },
        ],
        backgroundColor: '#FFFFFF',
        textColor: '#1F2937',
        isVisible: true,
        order: 2,
      },
      {
        id: 'block_categories',
        type: 'categories_strip',
        title: 'Categorias em Destaque',
        subtitle: 'Encontre o que você procura para seu autocuidado',
        isVisible: true,
        order: 3,
      },
      {
        id: 'block_featured',
        type: 'featured_products',
        title: 'Nossos Produtos ♡',
        subtitle: 'Conheça nossa seleção de produtos',
        buttonText: 'Explorar Catálogo',
        buttonLink: '#produtos',
        isVisible: true,
        order: 4,
      },
      {
        id: 'block_testimonials',
        type: 'testimonials',
        title: 'O Que Dizem Nossos Clientes',
        subtitle: 'Depoimentos de quem já comprou e se encantou',
        items: [
          {
            name: 'Cliente MR Terapias',
            city: 'São Paulo, SP',
            text: 'Fiquei encantada com a qualidade e o capricho! Chegou super rápido e o atendimento foi nota 10.',
            rating: 5,
          },
        ],
        backgroundColor: '#FFF5F8',
        isVisible: true,
        order: 5,
      },
      {
        id: 'block_faq',
        type: 'faq',
        title: 'Dúvidas Frequentes',
        subtitle: 'Informações sobre entrega, pagamento e atendimento',
        items: [
          {
            question: 'Como funciona o cálculo de frete?',
            answer:
              'O frete é calculado automaticamente pelo seu CEP através dos Correios e modalidades configuradas pela loja.',
          },
          {
            question: 'Quais as formas de pagamento aceitas?',
            answer:
              'Pagamentos processados com segurança pelo Mercado Pago (Pix e Cartão) ou diretamente pelo WhatsApp.',
          },
        ],
        isVisible: true,
        order: 6,
      },
    ],
    address: '',
    openingHours: 'Segunda a Sexta, das 9h às 18h',
    policiesText:
      'Na MR Terapias, valorizamos o cuidado, a transparência e a qualidade. Nossos produtos são apresentados com atenção aos detalhes, priorizando bem-estar, clareza nas informações e um atendimento próximo aos clientes.',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

// Initial Admin Users: starts empty. The store owner sets up their own secure administrator.
const initialUsers: User[] = [];

// Clean initial state: MR Terapias store with 0 products and 0 categories!
const initialStores: Store[] = [getDefaultMRTerapiasStore()];
const initialCategories: Category[] = [];
const initialProducts: Product[] = [];
const initialCoupons: Coupon[] = [];
const initialOrders: Order[] = [];
const initialCustomers: Customer[] = [];
const initialStockMovements: StockMovement[] = [];
const initialPages: CustomPage[] = [];

function getStored<T>(key: string, defaultValue: T): T {
  try {
    if (typeof window === 'undefined') return defaultValue;
    const item = localStorage.getItem(`${STORAGE_KEY_PREFIX}${key}`);
    return item ? JSON.parse(item) : defaultValue;
  } catch (e) {
    console.error(`Error reading ${key} from storage:`, e);
    return defaultValue;
  }
}

function setStored<T>(key: string, value: T): void {
  try {
    if (typeof window === 'undefined') return;
    localStorage.setItem(`${STORAGE_KEY_PREFIX}${key}`, JSON.stringify(value));
    window.dispatchEvent(
      new CustomEvent('mrterapias_storage_update', { detail: { key } })
    );
  } catch (e) {
    console.error(`Error writing ${key} to storage:`, e);
  }
}

export class EasyStoreDatabase {
  private static listeners: Set<() => void> = new Set();

  static subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    const handler = () => listener();
    if (typeof window !== 'undefined') {
      window.addEventListener('mrterapias_storage_update', handler);
      window.addEventListener('storage', handler);
    }
    return () => {
      this.listeners.delete(listener);
      if (typeof window !== 'undefined') {
        window.removeEventListener('mrterapias_storage_update', handler);
        window.removeEventListener('storage', handler);
      }
    };
  }

  private static notify() {
    this.listeners.forEach((cb) => cb());
  }

  // PRIMARY STORE ACCESS
  static getPrimaryStore(): Store {
    const stores = this.getStores();
    if (stores.length > 0) return stores[0];
    const defaultStore = getDefaultMRTerapiasStore();
    setStored('stores', [defaultStore]);
    return defaultStore;
  }

  // USERS & AUTH
  static getUsers(): User[] {
    const users = getStored<User[]>('users', initialUsers);
    // Remove any legacy demo accounts of Mariana or mock admins
    return users.filter(
      (u) =>
        u.email.toLowerCase() !== 'mariana@mrterapias.com.br' &&
        u.email.toLowerCase() !== 'admin@easystore.com.br' &&
        u.email.toLowerCase() !== 'admin@mrterapias.com.br'
    );
  }

  static getUserById(id: string): User | undefined {
    return this.getUsers().find((u) => u.id === id);
  }

  static getUserByEmail(email: string): User | undefined {
    return this.getUsers().find(
      (u) => u.email.toLowerCase() === email.toLowerCase().trim()
    );
  }

  static createUser(user: Omit<User, 'id' | 'createdAt'>): User {
    const users = this.getUsers();
    const newUser: User = {
      ...user,
      email: user.email.toLowerCase().trim(),
      id: `usr_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      createdAt: new Date().toISOString(),
    };
    users.push(newUser);
    setStored('users', users);
    this.notify();
    return newUser;
  }

  static authenticateUser(
    email: string,
    password?: string
  ): { user: User; store?: Store } {
    const cleanEmail = email.toLowerCase().trim();
    const user = this.getUserByEmail(cleanEmail);

    if (!user) {
      throw new Error('E-mail ou credencial administrativa não encontrada.');
    }

    if (!password || !user.password || user.password !== password) {
      throw new Error('Senha incorreta. Verifique e tente novamente.');
    }

    const store = this.getPrimaryStore();
    return { user, store };
  }

  // STORES
  static getStores(): Store[] {
    const stores = getStored<Store[]>('stores', initialStores);
    if (!stores || stores.length === 0) {
      const def = getDefaultMRTerapiasStore();
      setStored('stores', [def]);
      return [def];
    }

    // Ensure official policies and neutral payment text are active
    const officialPolicies =
      'Na MR Terapias, valorizamos o cuidado, a transparência e a qualidade. Nossos produtos são apresentados com atenção aos detalhes, priorizando bem-estar, clareza nas informações e um atendimento próximo aos clientes.';

    let changed = false;
    stores.forEach((s) => {
      if (!s.policiesText || s.policiesText.includes('7 dias')) {
        s.policiesText = officialPolicies;
        changed = true;
      }
      if (s.blocks) {
        s.blocks.forEach((b) => {
          if (b.type === 'faq' && b.items) {
            b.items.forEach((item) => {
              if (item.answer && (item.answer.includes('5% de desconto') || item.answer.includes('podem ser combinados no atendimento'))) {
                item.answer =
                  'Pagamentos processados com segurança pelo Mercado Pago (Pix e Cartão) ou diretamente pelo WhatsApp.';
                changed = true;
              }
            });
          }
        });
      }
    });

    if (changed) {
      setStored('stores', stores);
    }

    return stores;
  }

  static getStoreById(id: string): Store | undefined {
    return this.getStores().find((s) => s.id === id) || this.getPrimaryStore();
  }

  static getStoreBySlug(slug: string): Store | undefined {
    const clean = slug.toLowerCase().trim();
    const found = this.getStores().find((s) => s.slug.toLowerCase() === clean);
    return found || this.getPrimaryStore();
  }

  static getStoreByUserId(userId: string): Store | undefined {
    return (
      this.getStores().find((s) => s.userId === userId) || this.getPrimaryStore()
    );
  }

  static updateStore(id: string, updates: Partial<Store>): Store {
    const stores = this.getStores();
    const index = stores.findIndex((s) => s.id === id);
    if (index === -1) {
      const primary = this.getPrimaryStore();
      const updated = {
        ...primary,
        ...updates,
        updatedAt: new Date().toISOString(),
      };
      setStored('stores', [updated]);
      this.notify();
      return updated;
    }

    stores[index] = {
      ...stores[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    setStored('stores', stores);
    this.notify();
    return stores[index];
  }

  static updateStoreCoverImage(storeId: string, imageUrl: string): Store {
    const store = this.getStoreById(storeId) || this.getPrimaryStore();
    const updatedBlocks = (store.blocks || []).map((b) => {
      if (b.type === 'hero_banner') {
        return { ...b, imageUrl };
      }
      return b;
    });

    return this.updateStore(store.id, {
      coverImageUrl: imageUrl,
      blocks: updatedBlocks,
    });
  }

  // PRODUCTS — Starts empty, persistent across reloads, deletions are permanent!
  static getProducts(storeId?: string): Product[] {
    const all = getStored<Product[]>('products', initialProducts);
    return storeId ? all.filter((p) => p.storeId === storeId) : all;
  }

  static getProductById(id: string): Product | undefined {
    return this.getProducts().find((p) => p.id === id);
  }

  static createProduct(
    product: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>
  ): Product {
    const products = getStored<Product[]>('products', initialProducts);
    const newProduct: Product = {
      ...product,
      stock: product.stock !== undefined ? product.stock : 999,
      minStockAlert: 0,
      id: `prod_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    products.push(newProduct);
    setStored('products', products);
    this.notify();
    return newProduct;
  }

  static updateProduct(id: string, updates: Partial<Product>): Product {
    const products = getStored<Product[]>('products', initialProducts);
    const index = products.findIndex((p) => p.id === id);
    if (index === -1) throw new Error('Produto não encontrado');

    products[index] = {
      ...products[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    setStored('products', products);
    this.notify();
    return products[index];
  }

  static deleteProduct(id: string): void {
    const products = getStored<Product[]>('products', initialProducts).filter(
      (p) => p.id !== id
    );
    setStored('products', products);
    this.notify();
  }

  static clearStoreProducts(storeId: string): void {
    const products = getStored<Product[]>('products', initialProducts).filter(
      (p) => p.storeId !== storeId
    );
    setStored('products', products);
    this.notify();
  }

  // CATEGORIES — Starts empty, persistent across reloads, deletions are permanent!
  static getCategories(storeId?: string): Category[] {
    const all = getStored<Category[]>('categories', initialCategories);
    return storeId ? all.filter((c) => c.storeId === storeId) : all;
  }

  static getCategoryById(id: string): Category | undefined {
    return this.getCategories().find((c) => c.id === id);
  }

  static createCategory(category: Omit<Category, 'id'>): Category {
    const categories = getStored<Category[]>('categories', initialCategories);
    const newCat: Category = {
      ...category,
      id: `cat_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
    };
    categories.push(newCat);
    setStored('categories', categories);
    this.notify();
    return newCat;
  }

  static updateCategory(id: string, updates: Partial<Category>): Category {
    const categories = getStored<Category[]>('categories', initialCategories);
    const idx = categories.findIndex((c) => c.id === id);
    if (idx === -1) throw new Error('Categoria não encontrada');
    categories[idx] = { ...categories[idx], ...updates };
    setStored('categories', categories);
    this.notify();
    return categories[idx];
  }

  static deleteCategory(id: string): void {
    const categories = getStored<Category[]>(
      'categories',
      initialCategories
    ).filter((c) => c.id !== id);
    setStored('categories', categories);
    this.notify();
  }

  // ORDERS
  static getOrders(storeId?: string): Order[] {
    const all = getStored<Order[]>('orders', initialOrders);
    return storeId ? all.filter((o) => o.storeId === storeId) : all;
  }

  static getOrderById(id: string): Order | undefined {
    return this.getOrders().find((o) => o.id === id);
  }

  static createOrder(
    orderData: Omit<Order, 'id' | 'orderNumber' | 'createdAt' | 'updatedAt'>
  ): Order {
    const orders = getStored<Order[]>('orders', initialOrders);
    const orderNumber = (1000 + orders.length + 1).toString();
    const orderId = `ord_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;

    const newOrder: Order = {
      ...orderData,
      id: orderId,
      orderNumber,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Note: Stock deduction removed - all products are craft items made-to-order
    this.registerCustomerFromOrder(newOrder);

    if (newOrder.couponCode) {
      const coupon = this.getCoupons(newOrder.storeId).find(
        (c) => c.code.toUpperCase() === newOrder.couponCode?.toUpperCase()
      );
      if (coupon) {
        this.updateCoupon(coupon.id, { usedCount: coupon.usedCount + 1 });
      }
    }

    orders.unshift(newOrder);
    setStored('orders', orders);
    this.notify();
    return newOrder;
  }

  static updateOrderStatus(orderId: string, updates: Partial<Order>): Order {
    const orders = getStored<Order[]>('orders', initialOrders);
    const idx = orders.findIndex((o) => o.id === orderId);
    if (idx === -1) throw new Error('Pedido não encontrado');

    const prevOrder = orders[idx];
    orders[idx] = {
      ...prevOrder,
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    // If order was transitioned to paid/approved, update customer totalSpent
    if (
      (updates.paymentStatus === 'approved' || updates.orderStatus === 'paid') &&
      prevOrder.paymentStatus !== 'approved' &&
      prevOrder.orderStatus !== 'paid'
    ) {
      this.registerCustomerFromOrder(orders[idx]);
    }

    setStored('orders', orders);
    this.notify();
    return orders[idx];
  }

  // CUSTOMERS — Made-to-order client database
  static getCustomers(storeId?: string): Customer[] {
    const all = getStored<Customer[]>('customers', initialCustomers);
    return storeId ? all.filter((c) => c.storeId === storeId) : all;
  }

  static getCustomerById(id: string): Customer | undefined {
    return this.getCustomers().find((c) => c.id === id);
  }

  static createCustomer(
    customerData: Omit<Customer, 'id' | 'createdAt'>
  ): Customer {
    const customers = getStored<Customer[]>('customers', initialCustomers);
    const newCustomer: Customer = {
      ...customerData,
      id: `cust_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      createdAt: new Date().toISOString(),
    };
    customers.unshift(newCustomer);
    setStored('customers', customers);
    this.notify();
    return newCustomer;
  }

  static updateCustomer(id: string, updates: Partial<Customer>): Customer {
    const customers = getStored<Customer[]>('customers', initialCustomers);
    const idx = customers.findIndex((c) => c.id === id);
    if (idx === -1) throw new Error('Cliente não encontrado');
    customers[idx] = { ...customers[idx], ...updates };
    setStored('customers', customers);
    this.notify();
    return customers[idx];
  }

  static deleteCustomer(id: string): void {
    const customers = getStored<Customer[]>(
      'customers',
      initialCustomers
    ).filter((c) => c.id !== id);
    setStored('customers', customers);
    this.notify();
  }

  /**
   * Automatic and intelligent customer registration on order completion
   * Prevents duplicates by matching normalized phone digits or email
   */
  static registerCustomerFromOrder(order: Order): Customer {
    const customers = getStored<Customer[]>('customers', initialCustomers);

    const cleanOrderPhone = (order.customerPhone || '').replace(/\D/g, '');
    const cleanOrderEmail = (order.customerEmail || '').trim().toLowerCase();

    const existingIdx = customers.findIndex((c) => {
      if (c.storeId !== order.storeId) return false;
      const cPhone = (c.phone || '').replace(/\D/g, '');
      const cEmail = (c.email || '').trim().toLowerCase();

      // Check match by phone (with DDD)
      if (cleanOrderPhone.length >= 8 && cPhone.length >= 8 && (cPhone === cleanOrderPhone || cPhone.endsWith(cleanOrderPhone) || cleanOrderPhone.endsWith(cPhone))) {
        return true;
      }
      // Or match by email if valid
      if (cleanOrderEmail && cEmail && cEmail === cleanOrderEmail) {
        return true;
      }
      return false;
    });

    if (existingIdx !== -1) {
      const cust = customers[existingIdx];
      // Keep existing addresses and prepend order address if new
      const updatedAddresses = [...(cust.addresses || [])];
      if (order.shippingAddress && order.shippingAddress.cep) {
        const hasAddr = updatedAddresses.some(
          (a) => a.cep === order.shippingAddress.cep && a.number === order.shippingAddress.number
        );
        if (!hasAddr) {
          updatedAddresses.unshift(order.shippingAddress);
        }
      }

      customers[existingIdx] = {
        ...cust,
        name: order.customerName || cust.name,
        phone: order.customerPhone || cust.phone,
        email: cleanOrderEmail || cust.email,
        cpf: order.customerCpf || cust.cpf,
        addresses: updatedAddresses,
        totalSpent: Math.round((cust.totalSpent + order.total) * 100) / 100,
        ordersCount: cust.ordersCount + 1,
        lastOrderDate: order.createdAt,
      };

      setStored('customers', customers);
      this.notify();
      return customers[existingIdx];
    } else {
      const newCust: Customer = {
        id: `cust_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
        storeId: order.storeId,
        name: order.customerName,
        email: order.customerEmail || '',
        phone: order.customerPhone,
        cpf: order.customerCpf || '',
        addresses: order.shippingAddress && order.shippingAddress.cep ? [order.shippingAddress] : [],
        totalSpent: Math.round(order.total * 100) / 100,
        ordersCount: 1,
        lastOrderDate: order.createdAt,
        createdAt: new Date().toISOString(),
      };

      customers.unshift(newCust);
      setStored('customers', customers);
      this.notify();
      return newCust;
    }
  }

  // COUPONS
  static getCoupons(storeId?: string): Coupon[] {
    const all = getStored<Coupon[]>('coupons', initialCoupons);
    return storeId ? all.filter((c) => c.storeId === storeId) : all;
  }

  static createCoupon(coupon: Omit<Coupon, 'id' | 'usedCount'>): Coupon {
    const coupons = getStored<Coupon[]>('coupons', initialCoupons);
    const newCoupon: Coupon = {
      ...coupon,
      code: coupon.code.toUpperCase().trim(),
      id: `coup_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      usedCount: 0,
    };
    coupons.push(newCoupon);
    setStored('coupons', coupons);
    this.notify();
    return newCoupon;
  }

  static updateCoupon(id: string, updates: Partial<Coupon>): Coupon {
    const coupons = getStored<Coupon[]>('coupons', initialCoupons);
    const idx = coupons.findIndex((c) => c.id === id);
    if (idx === -1) throw new Error('Cupom não encontrado');
    coupons[idx] = { ...coupons[idx], ...updates };
    setStored('coupons', coupons);
    this.notify();
    return coupons[idx];
  }

  static deleteCoupon(id: string): void {
    const coupons = getStored<Coupon[]>('coupons', initialCoupons).filter(
      (c) => c.id !== id
    );
    setStored('coupons', coupons);
    this.notify();
  }

  // STOCK MOVEMENTS
  static getStockMovements(storeId?: string): StockMovement[] {
    const all = getStored<StockMovement[]>(
      'stock_movements',
      initialStockMovements
    );
    return storeId ? all.filter((sm) => sm.storeId === storeId) : all;
  }

  static recordStockMovement(
    movement: Omit<StockMovement, 'id' | 'createdAt'>
  ): StockMovement {
    const movements = getStored<StockMovement[]>(
      'stock_movements',
      initialStockMovements
    );
    const newMovement: StockMovement = {
      ...movement,
      id: `sm_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      createdAt: new Date().toISOString(),
    };
    movements.unshift(newMovement);
    setStored('stock_movements', movements);
    return newMovement;
  }

  // PAGES
  static getPages(storeId?: string): CustomPage[] {
    const all = getStored<CustomPage[]>('pages', initialPages);
    return storeId ? all.filter((p) => p.storeId === storeId) : all;
  }

  static createPage(page: Omit<CustomPage, 'id' | 'createdAt'>): CustomPage {
    const pages = getStored<CustomPage[]>('pages', initialPages);
    const newPage: CustomPage = {
      ...page,
      id: `page_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      createdAt: new Date().toISOString(),
    };
    pages.push(newPage);
    setStored('pages', pages);
    this.notify();
    return newPage;
  }

  static updatePage(id: string, updates: Partial<CustomPage>): CustomPage {
    const pages = getStored<CustomPage[]>('pages', initialPages);
    const idx = pages.findIndex((p) => p.id === id);
    if (idx === -1) throw new Error('Página não encontrada');
    pages[idx] = { ...pages[idx], ...updates };
    setStored('pages', pages);
    this.notify();
    return pages[idx];
  }

  static deletePage(id: string): void {
    const pages = getStored<CustomPage[]>('pages', initialPages).filter(
      (p) => p.id !== id
    );
    setStored('pages', pages);
    this.notify();
  }

  // BACKUP & RESTORE DATA (Requirement #13)
  static exportBackupData(): string {
    const backup = {
      store: this.getPrimaryStore(),
      products: this.getProducts(),
      categories: this.getCategories(),
      orders: this.getOrders(),
      customers: this.getCustomers(),
      coupons: this.getCoupons(),
      stockMovements: this.getStockMovements(),
      exportedAt: new Date().toISOString(),
    };
    return JSON.stringify(backup, null, 2);
  }

  static importBackupData(jsonString: string): boolean {
    try {
      const data = JSON.parse(jsonString);
      if (data.store) setStored('stores', [data.store]);
      if (Array.isArray(data.products)) setStored('products', data.products);
      if (Array.isArray(data.categories))
        setStored('categories', data.categories);
      if (Array.isArray(data.orders)) setStored('orders', data.orders);
      if (Array.isArray(data.customers)) setStored('customers', data.customers);
      if (Array.isArray(data.coupons)) setStored('coupons', data.coupons);
      if (Array.isArray(data.stockMovements))
        setStored('stock_movements', data.stockMovements);
      this.notify();
      return true;
    } catch (e) {
      console.error('Failed to import backup data:', e);
      return false;
    }
  }

  // ANNOUNCEMENTS & SYSTEM LOGS (Admin utility)
  static getAnnouncements(): PlatformAnnouncement[] {
    return getStored<PlatformAnnouncement[]>('announcements', []);
  }

  static createAnnouncement(announcement: Omit<PlatformAnnouncement, 'id' | 'createdAt'>): PlatformAnnouncement {
    const list = this.getAnnouncements();
    const created: PlatformAnnouncement = {
      ...announcement,
      id: `ann_${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    list.unshift(created);
    setStored('announcements', list);
    this.notify();
    return created;
  }

  static deleteAnnouncement(id: string): void {
    const list = this.getAnnouncements().filter((a) => a.id !== id);
    setStored('announcements', list);
    this.notify();
  }

  static getErrorLogs(): SystemErrorLog[] {
    return getStored<SystemErrorLog[]>('error_logs', []);
  }

  static logError(error: Omit<SystemErrorLog, 'id' | 'timestamp'>): void {
    const list = this.getErrorLogs();
    list.unshift({
      ...error,
      id: `err_${Date.now()}`,
      timestamp: new Date().toISOString(),
    });
    setStored('error_logs', list.slice(0, 100));
    this.notify();
  }
}

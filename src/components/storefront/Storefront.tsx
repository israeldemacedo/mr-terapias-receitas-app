import React, { useState, useEffect } from 'react';
import {
  ShoppingBag,
  Search,
  Heart,
  MessageCircle,
  Sparkles,
  ChevronRight,
  Filter,
  Check,
  Star,
  Flame,
  Wind,
  Leaf,
  Gift,
  ArrowRight,
  ShieldCheck,
  Truck,
  Plus,
  Lock,
  ChevronDown,
  ChevronUp,
  Clock,
  Award,
  ThumbsUp,
} from 'lucide-react';
import { Store, Product, Category, CartItem, Order, VisualBlock } from '../../types';
import { EasyStoreDatabase } from '../../services/storage';
import { ProductDetailModal } from './ProductDetailModal';
import { CartDrawer } from './CartDrawer';
import { CheckoutModal } from './CheckoutModal';
import { OrderSuccessModal } from './OrderSuccessModal';

interface StorefrontProps {
  storeSlug: string;
  onGoToLanding: () => void;
  onGoToMerchantAdmin?: () => void;
}

export const Storefront: React.FC<StorefrontProps> = ({
  storeSlug,
  onGoToLanding,
  onGoToMerchantAdmin,
}) => {
  const [store, setStore] = useState<Store | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Expandable FAQ state
  const [openFaqIndices, setOpenFaqIndices] = useState<number[]>([0]);

  const toggleFaq = (index: number) => {
    setOpenFaqIndices((prev) =>
      prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index]
    );
  };

  // Modals state
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);
  const [checkoutShippingOption, setCheckoutShippingOption] = useState<any>(undefined);
  const [checkoutCoupon, setCheckoutCoupon] = useState<any>(undefined);

  // Cart state persisted per store in session/local storage
  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    try {
      const stored = localStorage.getItem(`easystore_cart_${storeSlug}`);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const loadStoreData = () => {
    const s = EasyStoreDatabase.getStoreBySlug(storeSlug);
    if (s) {
      setStore(s);
      setProducts(EasyStoreDatabase.getProducts(s.id).filter((p) => p.isActive));
      setCategories(EasyStoreDatabase.getCategories(s.id).filter((c) => c.isActive));
    }
  };

  useEffect(() => {
    loadStoreData();
    const unsubscribe = EasyStoreDatabase.subscribe(loadStoreData);
    return () => unsubscribe();
  }, [storeSlug]);

  useEffect(() => {
    try {
      localStorage.setItem(`easystore_cart_${storeSlug}`, JSON.stringify(cartItems));
    } catch (e) {
      console.error(e);
    }
  }, [cartItems, storeSlug]);

  if (!store) {
    return (
      <div className="min-h-screen bg-[#FFF5F8] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-3xl bg-[#FCE7EF] text-[#F8457C] flex items-center justify-center mb-4">
          <Heart className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold text-[#1F2937] mb-2">Loja não encontrada</h2>
        <p className="text-sm text-[#6B7280] max-w-sm mb-6">
          O endereço que você tentou acessar não pertence a nenhuma loja ativa na EasyStore.
        </p>
        <button
          onClick={onGoToLanding}
          className="px-6 py-3 bg-[#F8457C] text-white font-bold rounded-2xl text-sm shadow-md"
        >
          Voltar para EasyStore
        </button>
      </div>
    );
  }

  // Cart Operations
  const handleAddToCart = (product: Product, quantity: number, variations: Record<string, string>) => {
    const variationKey = Object.entries(variations)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}:${v}`)
      .join('|');
    const cartItemId = `${product.id}_${variationKey}`;

    const existingIndex = cartItems.findIndex((it) => it.id === cartItemId);
    const unitPrice = product.promotionalPrice || product.price;

    if (existingIndex !== -1) {
      const updated = [...cartItems];
      updated[existingIndex].quantity = Math.min(
        product.stock,
        updated[existingIndex].quantity + quantity
      );
      setCartItems(updated);
    } else {
      setCartItems([
        ...cartItems,
        {
          id: cartItemId,
          productId: product.id,
          product,
          selectedVariations: variations,
          quantity,
          unitPrice,
        },
      ]);
    }
    setIsCartOpen(true);
  };

  const handleUpdateQuantity = (cartItemId: string, newQty: number) => {
    if (newQty <= 0) {
      setCartItems(cartItems.filter((it) => it.id !== cartItemId));
    } else {
      setCartItems(
        cartItems.map((it) => (it.id === cartItemId ? { ...it, quantity: newQty } : it))
      );
    }
  };

  const handleRemoveCartItem = (cartItemId: string) => {
    setCartItems(cartItems.filter((it) => it.id !== cartItemId));
  };

  const handleProceedToCheckout = (shippingOption?: any, coupon?: any) => {
    setCheckoutShippingOption(shippingOption);
    setCheckoutCoupon(coupon);
    setIsCartOpen(false);
    setIsCheckoutOpen(true);
  };

  const handleOrderCompleted = (order: Order) => {
    setCompletedOrder(order);
    setIsCheckoutOpen(false);
    setCartItems([]); // clear cart
  };

  // Filtered Products
  const filteredProducts = products.filter((p) => {
    const matchesCategory = selectedCategory === 'all' || p.categoryId === selectedCategory;
    const matchesSearch =
      !searchQuery.trim() ||
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.shortDescription.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const cartTotalCount = cartItems.reduce((acc, it) => acc + it.quantity, 0);

  // Helper for category icons
  const getCatIcon = (name?: string) => {
    switch (name) {
      case 'Flame':
        return <Flame className="w-4 h-4" />;
      case 'Wind':
        return <Wind className="w-4 h-4" />;
      case 'Leaf':
        return <Leaf className="w-4 h-4" />;
      case 'Gift':
        return <Gift className="w-4 h-4" />;
      default:
        return <Sparkles className="w-4 h-4" />;
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{
        backgroundColor: store.theme.backgroundColor || '#FFF5F8',
        color: store.theme.textColor || '#1F2937',
      }}
    >
      {/* 1. Announcement Bar */}
      {store.blocks.find((b) => b.type === 'announcement' && b.isVisible) && (
        <div
          className="text-xs font-semibold py-2 px-4 text-center border-b transition-colors"
          style={{
            backgroundColor:
              store.blocks.find((b) => b.type === 'announcement')?.backgroundColor || '#FCE7EF',
            color: store.blocks.find((b) => b.type === 'announcement')?.textColor || '#F8457C',
            borderColor: '#FCE7EF',
          }}
        >
          {store.blocks.find((b) => b.type === 'announcement')?.title}
        </div>
      )}

      {/* 2. Store Header */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-[#FCE7EF] shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
          {/* Brand MR Terapias */}
          <div className="flex items-center gap-3">
            <div>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[#1F2937]">
                {store.name}
              </h1>
              <p className="text-[11px] text-[#6B7280] hidden sm:block">{store.businessCategory}</p>
            </div>
          </div>

          {/* Search bar */}
          <div className="flex-1 max-w-xs sm:max-w-md hidden md:block">
            <div className="relative">
              <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar produtos na loja..."
                className="w-full pl-10 pr-4 py-2 text-xs bg-[#F3F4F6] border border-transparent rounded-full focus:bg-white focus:border-[#F8457C] focus:outline-none transition-all"
              />
            </div>
          </div>

          {/* Right Actions: Cart & WhatsApp Consultation */}
          <div className="flex items-center gap-2.5 shrink-0">
            {/* Shopping Cart Button */}
            <button
              onClick={() => setIsCartOpen(true)}
              className="relative px-3.5 py-2 bg-[#FFF5F8] hover:bg-[#FCE7EF] border border-[#FCE7EF] text-[#F8457C] font-bold rounded-2xl shadow-xs transition-all flex items-center gap-2 text-xs"
              title="Abrir Carrinho de Compras"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline">Carrinho</span>
              {cartTotalCount > 0 && (
                <span className="w-5 h-5 rounded-full bg-[#F8457C] text-white text-[10px] font-black flex items-center justify-center animate-in zoom-in">
                  {cartTotalCount}
                </span>
              )}
            </button>

            {store.whatsapp && (
              <a
                href={`https://wa.me/55${store.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(
                  store.whatsAppConfig?.customMessage || `Olá ${store.name}! Estou navegando no catálogo e gostaria de um atendimento.`
                )}`}
                target="_blank"
                rel="noreferrer"
                className="px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 font-bold rounded-2xl shadow-xs transition-all flex items-center gap-2 text-xs"
                title="Atendimento pelo WhatsApp"
              >
                <MessageCircle className="w-4 h-4 text-emerald-600" />
                <span className="hidden sm:inline">Atendimento WhatsApp</span>
              </a>
            )}

            {onGoToMerchantAdmin && (
              <button
                onClick={onGoToMerchantAdmin}
                className="p-2 sm:px-3 sm:py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 font-semibold rounded-2xl transition-all flex items-center gap-1.5 text-xs"
                title="Acessar Painel da Loja"
              >
                <Lock className="w-3.5 h-3.5 text-[#F8457C]" />
                <span className="hidden lg:inline">Painel</span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile Search strip */}
        <div className="p-3 border-t border-[#FCE7EF] md:hidden bg-white">
          <div className="relative">
            <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar produtos..."
              className="w-full pl-9 pr-4 py-2 text-xs bg-[#F3F4F6] border border-transparent rounded-full focus:bg-white focus:border-[#F8457C] focus:outline-none"
            />
          </div>
        </div>
      </header>

      {/* Main Content with dynamic Visual Blocks */}
      <main className="flex-1">
        {/* Render blocks in configured order */}
        {store.blocks
          .filter((b) => b.isVisible && b.type !== 'announcement')
          .sort((a, b) => a.order - b.order)
          .map((block) => {
            if (block.type === 'hero_banner') {
              return (
                <section
                  key={block.id}
                  className="py-12 md:py-20 px-4 sm:px-6 lg:px-8 border-b border-[#FCE7EF]/60 relative overflow-hidden"
                  style={{
                    backgroundColor: block.backgroundColor || '#FFF5F8',
                    color: block.textColor || '#1F2937',
                  }}
                >
                  <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                    <div className="lg:col-span-7 space-y-5">
                      <div className="inline-flex items-center gap-2 px-3 py-1 bg-white border border-[#FCE7EF] rounded-full text-xs font-bold text-[#F8457C] shadow-xs">
                        <Sparkles className="w-3.5 h-3.5" />
                        {store.name}
                      </div>

                      <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight text-balance">
                        {block.title}
                      </h2>

                      <p className="text-sm sm:text-base text-[#6B7280] leading-relaxed max-w-xl text-balance">
                        {block.subtitle}
                      </p>

                      <div className="pt-2">
                        <a
                          href={block.buttonLink || '#produtos'}
                          className="px-7 py-3.5 bg-[#F8457C] hover:bg-[#e0346a] text-white font-bold rounded-2xl shadow-lg shadow-[#F8457C]/25 transition-all inline-flex items-center gap-2 text-sm"
                        >
                          <span>{block.buttonText || 'Ver Coleção'}</span>
                          <ArrowRight className="w-4 h-4" />
                        </a>
                      </div>
                    </div>

                    <div className="lg:col-span-5">
                      <div className="rounded-3xl overflow-hidden shadow-xl border-4 border-white bg-white">
                        <img
                          src={block.imageUrl || store.coverImageUrl || '/src/assets/images/boutique_hero_banner_1792254806613.jpg'}
                          alt={block.title}
                          className="w-full h-80 sm:h-96 object-cover"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                    </div>
                  </div>
                </section>
              );
            }

            if (block.type === 'benefits_strip') {
              const visibleBenefits = (block.items || []).filter(
                (it: any) => it.visible !== false && !it.hidden
              );
              if (visibleBenefits.length === 0) return null;

              return (
                <section
                  key={block.id}
                  className="py-10 border-b border-[#FCE7EF]"
                  style={{
                    backgroundColor: block.backgroundColor || '#FFFFFF',
                    color: block.textColor || '#1F2937',
                  }}
                >
                  <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    {block.title && (
                      <h3 className="text-xl font-bold text-center mb-6">{block.title}</h3>
                    )}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                      {visibleBenefits.map((it: any, i: number) => (
                        <div key={i} className="flex items-start gap-3 p-3 rounded-2xl">
                          <div className="w-10 h-10 rounded-xl bg-[#FFF5F8] border border-[#FCE7EF] text-[#F8457C] flex items-center justify-center shrink-0">
                            {it.icon === 'Truck' && <Truck className="w-5 h-5" />}
                            {it.icon === 'ShieldCheck' && <ShieldCheck className="w-5 h-5" />}
                            {it.icon === 'Heart' && <Heart className="w-5 h-5 fill-current" />}
                            {it.icon === 'Clock' && <Clock className="w-5 h-5" />}
                            {it.icon === 'Award' && <Award className="w-5 h-5" />}
                            {it.icon === 'Gift' && <Gift className="w-5 h-5" />}
                            {it.icon === 'ThumbsUp' && <ThumbsUp className="w-5 h-5" />}
                            {it.icon !== 'Truck' &&
                              it.icon !== 'ShieldCheck' &&
                              it.icon !== 'Heart' &&
                              it.icon !== 'Clock' &&
                              it.icon !== 'Award' &&
                              it.icon !== 'Gift' &&
                              it.icon !== 'ThumbsUp' && (
                                <Sparkles className="w-5 h-5" />
                              )}
                          </div>
                          <div>
                            <h4 className="font-bold text-xs leading-tight mb-0.5">
                              {it.title}
                            </h4>
                            <p className="text-[11px] text-[#6B7280] leading-snug">{it.description}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>
              );
            }

            if (block.type === 'testimonials') {
              const visibleTestimonials = (block.items || []).filter(
                (t: any) => t.visible !== false && !t.hidden
              );
              if (visibleTestimonials.length === 0) return null;

              return (
                <section
                  key={block.id}
                  className="py-16 border-b border-[#FCE7EF]"
                  style={{
                    backgroundColor: block.backgroundColor || '#FFF5F8',
                    color: block.textColor || '#1F2937',
                  }}
                >
                  <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center max-w-xl mx-auto mb-10">
                      <h3 className="text-2xl font-black">{block.title}</h3>
                      {block.subtitle && (
                        <p className="text-xs text-[#6B7280] mt-1">{block.subtitle}</p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      {visibleTestimonials.map((t: any, i: number) => {
                        const starCount = typeof t.rating === 'number' && t.rating > 0 ? t.rating : 5;
                        const hasRating = t.rating !== 0 && t.rating !== null && t.rating !== undefined;
                        return (
                          <div
                            key={i}
                            className="bg-white p-6 rounded-3xl border border-[#FCE7EF] shadow-xs space-y-3 flex flex-col justify-between"
                          >
                            <div className="space-y-3">
                              {hasRating && (
                                <div className="flex gap-1 text-amber-400">
                                  {[...Array(starCount)].map((_, s) => (
                                    <Star key={s} className="w-4 h-4 fill-current" />
                                  ))}
                                </div>
                              )}
                              <p className="text-xs text-[#1F2937] italic leading-relaxed">
                                "{t.text}"
                              </p>
                            </div>
                            <div className="pt-3 border-t border-[#F3F4F6] flex items-center gap-3">
                              {t.imageUrl ? (
                                <img
                                  src={t.imageUrl}
                                  alt={t.name}
                                  className="w-10 h-10 rounded-full object-cover border border-[#FCE7EF] shrink-0"
                                />
                              ) : (
                                <div className="w-10 h-10 rounded-full bg-[#FFF5F8] text-[#F8457C] font-bold text-xs flex items-center justify-center border border-[#FCE7EF] shrink-0">
                                  {t.name ? t.name.charAt(0).toUpperCase() : 'C'}
                                </div>
                              )}
                              <div>
                                <span className="font-bold text-xs text-[#1F2937] block">{t.name}</span>
                                {t.city && <span className="text-[10px] text-[#6B7280]">{t.city}</span>}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </section>
              );
            }

            if (block.type === 'faq') {
              const visibleFaq = (block.items || []).filter(
                (faq: any) => faq.visible !== false && !faq.hidden
              );
              if (visibleFaq.length === 0) return null;

              return (
                <section
                  key={block.id}
                  className="py-16 border-b border-[#FCE7EF]"
                  style={{
                    backgroundColor: block.backgroundColor || '#FFFFFF',
                    color: block.textColor || '#1F2937',
                  }}
                >
                  <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center mb-10">
                      <h3 className="text-2xl font-black">{block.title}</h3>
                      {block.subtitle && (
                        <p className="text-xs text-[#6B7280] mt-1">{block.subtitle}</p>
                      )}
                    </div>

                    <div className="space-y-3">
                      {visibleFaq.map((faq: any, i: number) => {
                        const isOpen = openFaqIndices.includes(i);
                        return (
                          <div
                            key={i}
                            className="bg-[#FFF5F8] rounded-2xl border border-[#FCE7EF] overflow-hidden transition-all duration-200"
                          >
                            <button
                              type="button"
                              onClick={() => toggleFaq(i)}
                              className="w-full p-4 text-left flex items-center justify-between gap-3 font-bold text-xs text-[#1F2937] hover:text-[#F8457C] transition-colors cursor-pointer select-none"
                            >
                              <span>{faq.question}</span>
                              {isOpen ? (
                                <ChevronUp className="w-4 h-4 text-[#F8457C] shrink-0" />
                              ) : (
                                <ChevronDown className="w-4 h-4 text-[#9CA3AF] shrink-0" />
                              )}
                            </button>
                            {isOpen && (
                              <div className="px-4 pb-4 pt-1 text-xs text-[#6B7280] leading-relaxed border-t border-[#FCE7EF]/60 animate-in fade-in duration-150">
                                {faq.answer}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </section>
              );
            }

            return null;
          })}

        {/* 3. Product Catalog Section */}
        <section id="produtos" className="py-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#F8457C]">
                Catálogo Exclusivo
              </span>
              <h3 className="text-2xl sm:text-3xl font-black text-[#1F2937] mt-0.5">
                Nossos Produtos ♡
              </h3>
            </div>

            {/* Category Filter Tabs */}
            <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
              <button
                onClick={() => setSelectedCategory('all')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                  selectedCategory === 'all'
                    ? 'bg-[#F8457C] text-white shadow-sm'
                    : 'bg-white text-[#6B7280] border border-[#FCE7EF] hover:border-[#F8457C]'
                }`}
              >
                Todos ({products.length})
              </button>
              {categories.map((cat) => {
                const count = products.filter((p) => p.categoryId === cat.id).length;
                return (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 ${
                      selectedCategory === cat.id
                        ? 'bg-[#F8457C] text-white shadow-sm'
                        : 'bg-white text-[#6B7280] border border-[#FCE7EF] hover:border-[#F8457C]'
                    }`}
                  >
                    {getCatIcon(cat.iconName)}
                    <span>{cat.name}</span>
                    <span className="opacity-70 text-[10px]">({count})</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Products Grid */}
          {products.length === 0 ? (
            <div className="text-center py-20 bg-white rounded-3xl border border-[#FCE7EF] p-8 space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#FFF5F8] text-[#F8457C] flex items-center justify-center mx-auto">
                <Sparkles className="w-6 h-6" />
              </div>
              <h4 className="font-extrabold text-base text-[#1F2937]">Catálogo em Preparação ♡</h4>
              <p className="text-xs text-[#6B7280] max-w-sm mx-auto">
                Nenhum produto cadastrado no momento. Em breve novidades aromáticas e artesanais exclusivas da MR Terapias!
              </p>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-3xl border border-[#FCE7EF] p-8">
              <p className="text-sm font-semibold text-[#6B7280]">
                Nenhum produto encontrado nesta categoria ou busca.
              </p>
              <button
                onClick={() => {
                  setSelectedCategory('all');
                  setSearchQuery('');
                }}
                className="mt-4 px-4 py-2 bg-[#F8457C] text-white font-bold text-xs rounded-xl"
              >
                Limpar Filtros
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {filteredProducts.map((prod) => {
                const activePrice = prod.promotionalPrice || prod.price;

                return (
                  <div
                    key={prod.id}
                    className="bg-white rounded-3xl border border-[#FCE7EF] overflow-hidden shadow-xs hover:shadow-lg transition-all group flex flex-col justify-between"
                  >
                    <div>
                      {/* Product Image */}
                      <div
                        onClick={() => setSelectedProduct(prod)}
                        className="relative aspect-square overflow-hidden bg-[#FFF5F8] cursor-pointer"
                      >
                        <img
                          src={prod.images[0] || '/src/assets/images/easystore_hero_preview_1792252258443.jpg'}
                          alt={prod.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          referrerPolicy="no-referrer"
                        />

                        {prod.promotionalPrice && (
                          <span className="absolute top-3 left-3 bg-[#F8457C] text-white text-[10px] font-extrabold px-2 py-0.5 rounded-full shadow-sm">
                            OFERTA
                          </span>
                        )}

                        <span className="absolute top-3 right-3 bg-white/95 backdrop-blur-xs text-[#F8457C] text-[10px] font-bold px-2 py-0.5 rounded-full shadow-xs border border-[#FCE7EF]">
                          Sob Encomenda
                        </span>
                      </div>

                      {/* Content */}
                      <div className="p-4 space-y-1.5">
                        <span className="text-[10px] font-semibold text-[#9CA3AF] uppercase tracking-wider">
                          {categories.find((c) => c.id === prod.categoryId)?.name || 'Produto'}
                        </span>
                        <h4
                          onClick={() => setSelectedProduct(prod)}
                          className="font-bold text-sm text-[#1F2937] leading-snug cursor-pointer hover:text-[#F8457C] transition-colors line-clamp-2"
                        >
                          {prod.name}
                        </h4>
                        <p className="text-xs text-[#6B7280] line-clamp-2 leading-relaxed">
                          {prod.shortDescription}
                        </p>
                      </div>
                    </div>

                    {/* Bottom Price & Button */}
                    <div className="p-4 pt-0">
                      <div className="flex items-baseline gap-2 mb-3">
                        <span className="text-lg font-black text-[#F8457C] tabular-nums">
                          R$ {activePrice.toFixed(2)}
                        </span>
                        {prod.promotionalPrice && (
                          <span className="text-xs text-[#9CA3AF] line-through tabular-nums">
                            R$ {prod.price.toFixed(2)}
                          </span>
                        )}
                      </div>

                      <div className="space-y-2">
                        <button
                          onClick={() => {
                            if (prod.variations && prod.variations.length > 0) {
                              setSelectedProduct(prod);
                            } else {
                              handleAddToCart(prod, 1, {});
                            }
                          }}
                          className="w-full py-2.5 px-3 bg-[#F8457C] hover:bg-[#e0346a] text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>Adicionar ao Carrinho</span>
                        </button>

                        <div className="grid grid-cols-2 gap-2">
                          <button
                            onClick={() => setSelectedProduct(prod)}
                            className="py-2 px-2 bg-[#FFF5F8] hover:bg-[#FCE7EF] text-[#F8457C] font-bold text-[11px] rounded-xl transition-colors text-center"
                          >
                            Ver Detalhes
                          </button>
                          <a
                            href={
                              store.whatsapp
                                ? `https://wa.me/55${store.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(
                                    `Olá, ${store.name}! Gostaria de pedir o produto "${prod.name}" (R$ ${activePrice.toFixed(2)}) visto na loja da MR Terapias.`
                                  )}`
                                : '#'
                            }
                            target="_blank"
                            rel="noopener noreferrer"
                            className="py-2 px-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-[11px] rounded-xl transition-all flex items-center justify-center gap-1 text-center truncate border border-emerald-200"
                            title="Pedir pelo WhatsApp"
                          >
                            <MessageCircle className="w-3 h-3 shrink-0 text-emerald-600" />
                            <span className="truncate">WhatsApp</span>
                          </a>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* Floating WhatsApp contact button */}
      {store.whatsapp && (
        <a
          href={`https://wa.me/55${store.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(
            `Olá, ${store.name}! Gostaria de tirar algumas dúvidas sobre a sua loja virtual ♡`
          )}`}
          target="_blank"
          rel="noreferrer"
          className="fixed bottom-6 right-6 z-40 w-14 h-14 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white shadow-xl flex items-center justify-center transition-transform hover:scale-110 active:scale-95"
          title="Fale conosco no WhatsApp"
        >
          <MessageCircle className="w-7 h-7" />
        </a>
      )}

      {/* Store Footer */}
      <footer className="bg-white border-t border-[#FCE7EF] py-12 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="space-y-3">
              <h4 className="font-black text-lg text-[#1F2937]">{store.name}</h4>
              <p className="text-xs text-[#6B7280] leading-relaxed">{store.description}</p>
              {store.address && (
                <p className="text-xs text-[#6B7280]">
                  <strong>Endereço:</strong> {store.address}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <h5 className="font-bold text-xs text-[#1F2937] uppercase tracking-wider">Atendimento</h5>
              <p className="text-xs text-[#6B7280]">
                {store.openingHours || 'Segunda a Sexta, das 9h às 18h'}
              </p>
              {store.whatsapp && (
                <p className="text-xs text-[#6B7280]">
                  <strong>WhatsApp:</strong> {store.whatsapp}
                </p>
              )}
              {store.email && (
                <p className="text-xs text-[#6B7280]">
                  <strong>E-mail:</strong> {store.email}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <h5 className="font-bold text-xs text-[#1F2937] uppercase tracking-wider">Políticas & Segurança</h5>
              <p className="text-xs text-[#6B7280] leading-relaxed">
                Na MR Terapias, valorizamos o cuidado, a transparência e a qualidade. Nossos produtos são apresentados com atenção aos detalhes, priorizando bem-estar, clareza nas informações e um atendimento próximo aos clientes.
              </p>
              {onGoToMerchantAdmin && (
                <button
                  onClick={onGoToMerchantAdmin}
                  className="text-[11px] text-[#9CA3AF] hover:text-[#F8457C] transition-colors pt-2 block font-medium"
                >
                  🔒 Área Administrativa
                </button>
              )}
            </div>
          </div>

          <div className="pt-8 border-t border-[#F3F4F6] flex flex-col sm:flex-row items-center justify-between text-xs text-[#9CA3AF] gap-4">
            <div>
              © {new Date().getFullYear()} {store.name}. Todos os direitos reservados.
            </div>
            <div>
              MR Terapias · Aromaterapia, Velas & Cuidados Especiais ♡
            </div>
          </div>
        </div>
      </footer>

      {/* Product Detail Modal */}
      <ProductDetailModal
        product={selectedProduct}
        store={store}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
      />

      {/* Cart Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        store={store}
        items={cartItems}
        onClose={() => setIsCartOpen(false)}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveCartItem}
        onProceedToCheckout={handleProceedToCheckout}
      />

      {/* Checkout Modal (Mercado Pago Checkout Pro / Pix / Cartão / Boleto) */}
      <CheckoutModal
        isOpen={isCheckoutOpen}
        store={store}
        items={cartItems}
        preSelectedShipping={checkoutShippingOption}
        appliedCoupon={checkoutCoupon}
        onClose={() => setIsCheckoutOpen(false)}
        onOrderCompleted={handleOrderCompleted}
      />

      {/* Order Success Modal with Pix QR Code / Mercado Pago confirmation */}
      <OrderSuccessModal
        order={completedOrder}
        store={store}
        onClose={() => setCompletedOrder(null)}
      />
    </div>
  );
};

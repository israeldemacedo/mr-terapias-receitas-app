import React, { useState } from 'react';
import {
  Sparkles,
  Heart,
  ShoppingBag,
  Palette,
  Truck,
  CreditCard,
  Smartphone,
  CheckCircle2,
  ChevronDown,
  ArrowRight,
  ShieldCheck,
  Zap,
  BarChart3,
  ExternalLink,
  Store,
  Layers,
  MessageCircle,
  LayoutDashboard,
  Package,
  DollarSign,
} from 'lucide-react';
import { Store as StoreType } from '../../types';

interface LandingPageProps {
  onOpenRegister: () => void;
  onOpenLogin: () => void;
  onSelectStore: (slug: string) => void;
  featuredStore?: StoreType;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onOpenRegister,
  onOpenLogin,
  onSelectStore,
  featuredStore,
}) => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [demoTab, setDemoTab] = useState<'admin' | 'pedidos' | 'financeiro' | 'loja'>('admin');

  const faqs = [
    {
      q: 'A EasyStore é gratuita?',
      a: 'Não. A EasyStore possui ativação única de R$ 47,00. Não há mensalidade cobrada pela plataforma.',
    },
    {
      q: 'Preciso saber programar ou contratar designer?',
      a: 'De jeito nenhum! Nosso Editor Visual intuitivo permite que você clique nos textos, troque fotos, mude cores e reorganize blocos como se estivesse montando um documento. É fácil e rápido.',
    },
    {
      q: 'Como funciona o cálculo de frete por CEP?',
      a: 'Integramos em tempo real com os Correios (PAC e SEDEX), entrega local e retirada. O cliente digita o CEP na página do produto ou carrinho e o valor e prazo exatos são calculados na hora.',
    },
    {
      q: 'Como recebo o dinheiro das minhas vendas?',
      a: 'Você conecta sua própria conta do Mercado Pago em 1 minuto no painel da loja. O dinheiro de Pix, cartão e boleto cai direto na sua conta bancária, sem intermediários.',
    },
    {
      q: 'Posso usar meu próprio domínio personalizado?',
      a: 'Com certeza! Toda loja ganha um endereço gratuito (ex: easystore.com.br/loja/sualoja) e você pode conectar o seu domínio próprio .com.br com certificado SSL gratuito.',
    },
    {
      q: 'A loja funciona bem no celular?',
      a: 'Perfeitamente! Todas as lojas criadas na EasyStore são mobile-first, com carregamento ultrarrápido, botões confortáveis e checkout otimizado para fechar vendas no WhatsApp e Instagram.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#FFF5F8] text-[#1F2937]">
      {/* Top Header */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-[#FCE7EF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-8">
          {/* Brand */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-10 h-10 rounded-2xl bg-[#F8457C] text-white flex items-center justify-center shadow-md shadow-[#F8457C]/20">
              <Heart className="w-5 h-5 fill-current" />
            </div>
            <div>
              <span className="text-2xl font-black tracking-tight text-[#1F2937]">
                Easy<span className="text-[#F8457C]">Store</span>
              </span>
              <span className="text-[10px] block font-bold text-[#F8457C] -mt-1 tracking-wider uppercase">
                Sua Loja Virtual
              </span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-[#6B7280]">
            <a href="#recursos" className="hover:text-[#F8457C] transition-colors whitespace-nowrap">
              Recursos
            </a>
            <a href="#como-funciona" className="hover:text-[#F8457C] transition-colors whitespace-nowrap">
              Como Funciona
            </a>
            <a href="#editor" className="hover:text-[#F8457C] transition-colors whitespace-nowrap">
              Editor Visual
            </a>
            <a href="#demonstracao" className="hover:text-[#F8457C] transition-colors whitespace-nowrap">
              Demonstração
            </a>
            <a href="#modelos" className="hover:text-[#F8457C] transition-colors whitespace-nowrap">
              Modelos & Segmentos
            </a>
            <a href="#faq" className="hover:text-[#F8457C] transition-colors whitespace-nowrap">
              Dúvidas
            </a>
          </nav>

          {/* Action CTAs */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={onOpenLogin}
              className="px-4 py-2 text-sm font-bold text-[#1F2937] hover:text-[#F8457C] transition-colors whitespace-nowrap"
            >
              Entrar
            </button>
            <button
              onClick={onOpenRegister}
              className="px-5 py-2.5 text-sm font-bold text-white bg-[#F8457C] hover:bg-[#e0346a] rounded-2xl shadow-md shadow-[#F8457C]/25 hover:shadow-lg transition-all flex items-center gap-2 whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4" />
              <span>Criar Minha Loja</span>
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative pt-12 pb-20 md:pt-20 md:pb-32 overflow-hidden">
        {/* Soft Background Blur Blobs */}
        <div className="absolute top-10 left-1/2 -translate-x-1/2 w-[700px] h-[350px] bg-gradient-to-r from-[#FCE7EF] via-[#FFD4E2] to-[#FFF5F8] rounded-full blur-3xl opacity-60 -z-10" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-[#FCE7EF] text-xs font-bold text-[#F8457C] shadow-sm mb-6">
              <Sparkles className="w-3.5 h-3.5" />
              Plataforma 100% Gratuita · Sem taxas sobre vendas
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-[#1F2937] tracking-tight leading-[1.15] mb-6 text-balance">
              Sua loja virtual começa aqui <span className="text-[#F8457C]">♡</span>
            </h1>

            <p className="text-lg sm:text-xl text-[#6B7280] font-normal leading-relaxed text-balance mb-8">
              Crie sua loja online gratuitamente, personalize do seu jeito com nosso editor visual e comece a vender em poucos minutos com Pix, cartão e frete automático.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <button
                onClick={onOpenRegister}
                className="w-full sm:w-auto px-8 py-4 bg-[#F8457C] hover:bg-[#e0346a] text-white text-base font-bold rounded-2xl shadow-xl shadow-[#F8457C]/30 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-3"
              >
                <span>Criar Minha Loja Grátis</span>
                <ArrowRight className="w-5 h-5" />
              </button>

              <button
                onClick={() => {
                  const el = document.getElementById('recursos');
                  el?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="w-full sm:w-auto px-7 py-4 bg-white hover:bg-slate-50 text-[#1F2937] border border-[#FCE7EF] text-base font-bold rounded-2xl shadow-sm hover:shadow transition-all flex items-center justify-center gap-2"
              >
                <Sparkles className="w-5 h-5 text-[#F8457C]" />
                <span>Conhecer Recursos</span>
              </button>
            </div>

            <div className="mt-6 flex items-center justify-center gap-6 text-xs text-[#6B7280]">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Sem cartão de crédito
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Pronta em 3 minutos
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Suporte humanizado
              </span>
            </div>
          </div>

          {/* SaaS Mockup Preview Showcase */}
          <div className="relative max-w-5xl mx-auto rounded-3xl overflow-hidden shadow-2xl border-4 border-white bg-white">
            <img
              src="/src/assets/images/easystore_hero_preview_1792252258443.jpg"
              alt="Painel EasyStore e Loja Mobile"
              className="w-full h-auto object-cover max-h-[580px]"
              referrerPolicy="no-referrer"
            />
            {/* Live Badge Float */}
            <div className="absolute bottom-6 left-6 right-6 md:right-auto bg-white/95 backdrop-blur-md p-4 rounded-2xl border border-[#FCE7EF] shadow-lg flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-[#FFF5F8] border border-[#FCE7EF] flex items-center justify-center text-[#F8457C] shrink-0">
                <Palette className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-bold text-[#F8457C] uppercase tracking-wider">Editor Visual em Tempo Real</p>
                <p className="text-sm font-semibold text-[#1F2937]">Altere cores, fotos e textos sem nenhuma linha de código</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Modelos e Segmentos Atendidos */}
      <section id="modelos" className="py-20 bg-white border-y border-[#FCE7EF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-bold tracking-widest uppercase text-[#F8457C]">Feito para o seu negócio</span>
            <h2 className="text-3xl font-extrabold text-[#1F2937] mt-2 mb-4">
              Modelos Prontos para Qualquer Segmento ♡
            </h2>
            <p className="text-sm text-[#6B7280]">
              Não importa o que você vende: crie sua loja com identidade visual personalizada, vitrine moderna e checkout seguro.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {[
              { title: 'Moda & Acessórios', icon: '👗', desc: 'Roupas, calçados, bolsas e bijuterias' },
              { title: 'Beleza & Cuidados', icon: '✨', desc: 'Cosméticos, skincare e maquiagens' },
              { title: 'Artesanato & Feito à Mão', icon: '🧶', desc: 'Peças artesanais e personalizadas' },
              { title: 'Velas & Decoração', icon: '🕯️', desc: 'Aromas, presentes e artigos para o lar' },
              { title: 'Papelaria Criativa', icon: '📔', desc: 'Planners, cadernos e mimos' },
              { title: 'Doces & Gastronomia', icon: '🧁', desc: 'Bolos, doces finos e delícias' },
            ].map((seg, i) => (
              <div
                key={i}
                className="bg-[#FFF5F8] p-5 rounded-3xl border border-[#FCE7EF] text-center space-y-2 hover:shadow-md transition-all"
              >
                <span className="text-3xl block">{seg.icon}</span>
                <h4 className="font-bold text-xs text-[#1F2937]">{seg.title}</h4>
                <p className="text-[10px] text-[#6B7280]">{seg.desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-12 p-8 bg-gradient-to-r from-[#FFF5F8] via-[#FCE7EF] to-[#FFF5F8] rounded-3xl border border-[#FCE7EF] flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="space-y-1 text-center sm:text-left">
              <h3 className="font-extrabold text-xl text-[#1F2937]">Pronto(a) para abrir sua loja agora?</h3>
              <p className="text-xs text-[#6B7280]">Cadastre-se gratuitamente e receba seu endereço exclusivo em menos de 1 minuto.</p>
            </div>
            <button
              onClick={onOpenRegister}
              className="px-6 py-3.5 bg-[#F8457C] hover:bg-[#e0346a] text-white font-bold rounded-2xl shadow-md text-sm transition-all whitespace-nowrap"
            >
              Criar Minha Loja Grátis ♡
            </button>
          </div>
        </div>
      </section>

      {/* Como Funciona */}
      <section id="como-funciona" className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <span className="text-xs font-bold tracking-widest uppercase text-[#F8457C]">Passo a Passo</span>
            <h2 className="text-3xl font-extrabold text-[#1F2937] mt-2 mb-4">
              Como criar sua loja em 4 passos simples
            </h2>
            <p className="text-sm text-[#6B7280]">
              Tudo foi pensado para que você comece a vender hoje mesmo, sem complicações técnicas.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[
              {
                step: '01',
                title: 'Cadastre sua conta',
                desc: 'Escolha o nome da sua loja e crie seu endereço exclusivo em menos de 1 minuto.',
                icon: Store,
              },
              {
                step: '02',
                title: 'Personalize o visual',
                desc: 'Altere as cores, banners e fontes no editor visual para deixar com a sua identidade.',
                icon: Palette,
              },
              {
                step: '03',
                title: 'Cadastre seus produtos',
                desc: 'Adicione fotos, descrições, preços, variações (aroma, cor, tamanho) e controle de estoque.',
                icon: ShoppingBag,
              },
              {
                step: '04',
                title: 'Comece a faturar',
                desc: 'Compartilhe o link no WhatsApp e Instagram, receba por Pix ou Cartão e envie com frete fácil.',
                icon: Zap,
              },
            ].map((item, idx) => (
              <div
                key={idx}
                className="bg-white rounded-3xl p-6 border border-[#FCE7EF] shadow-sm relative group hover:shadow-md transition-all"
              >
                <div className="text-3xl font-black text-[#FCE7EF] group-hover:text-[#F8457C] transition-colors mb-4">
                  {item.step}
                </div>
                <div className="w-12 h-12 rounded-2xl bg-[#FFF5F8] text-[#F8457C] flex items-center justify-center mb-4">
                  <item.icon className="w-6 h-6" />
                </div>
                <h4 className="font-bold text-[#1F2937] text-lg mb-2">{item.title}</h4>
                <p className="text-xs text-[#6B7280] leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Recursos Principais */}
      <section id="recursos" className="py-20 bg-white border-y border-[#FCE7EF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <span className="text-xs font-bold tracking-widest uppercase text-[#F8457C]">Recursos Poderosos</span>
            <h2 className="text-3xl font-extrabold text-[#1F2937] mt-2 mb-4">
              Tudo o que seu negócio precisa para crescer
            </h2>
            <p className="text-sm text-[#6B7280]">
              Ferramentas completas projetadas especificamente para lojistas de pequeno e médio porte.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <div className="bg-[#FFF5F8] rounded-3xl p-7 border border-[#FCE7EF]">
              <div className="w-12 h-12 rounded-2xl bg-[#F8457C] text-white flex items-center justify-center mb-5 shadow-sm">
                <Truck className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-[#1F2937] mb-2">Cálculo de frete</h3>
              <p className="text-xs text-[#6B7280] leading-relaxed">
                Configure as opções de entrega da sua loja de forma prática para seus clientes.
              </p>
            </div>

            <div className="bg-[#FFF5F8] rounded-3xl p-7 border border-[#FCE7EF]">
              <div className="w-12 h-12 rounded-2xl bg-[#F8457C] text-white flex items-center justify-center mb-5 shadow-sm">
                <CreditCard className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-[#1F2937] mb-2">Pagamento rápido</h3>
              <p className="text-xs text-[#6B7280] leading-relaxed">
                Pagamento com Mercado Pago com Pix, boleto e cartão para facilitar as compras na sua loja.
              </p>
            </div>

            <div className="bg-[#FFF5F8] rounded-3xl p-7 border border-[#FCE7EF]">
              <div className="w-12 h-12 rounded-2xl bg-[#F8457C] text-white flex items-center justify-center mb-5 shadow-sm">
                <Palette className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-[#1F2937] mb-2">Editor Visual com Arrasta e Solta</h3>
              <p className="text-xs text-[#6B7280] leading-relaxed">
                Mude a disposição dos blocos, altere textos diretamente, adicione galerias, depoimentos, FAQs e banners com pré-visualização em computador e celular.
              </p>
            </div>

            <div className="bg-[#FFF5F8] rounded-3xl p-7 border border-[#FCE7EF]">
              <div className="w-12 h-12 rounded-2xl bg-[#F8457C] text-white flex items-center justify-center mb-5 shadow-sm">
                <BarChart3 className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-[#1F2937] mb-2">Controle Automático de Estoque</h3>
              <p className="text-xs text-[#6B7280] leading-relaxed">
                Baixa automática de itens após pedidos confirmados, devolução em caso de cancelamento, alerta de estoque baixo e histórico completo de movimentações.
              </p>
            </div>

            <div className="bg-[#FFF5F8] rounded-3xl p-7 border border-[#FCE7EF]">
              <div className="w-12 h-12 rounded-2xl bg-[#F8457C] text-white flex items-center justify-center mb-5 shadow-sm">
                <MessageCircle className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-[#1F2937] mb-2">Integração Direta com WhatsApp</h3>
              <p className="text-xs text-[#6B7280] leading-relaxed">
                Botão flutuante na loja, botão de tirar dúvidas na página do produto e mensagens pré-preenchidas com o resumo do carrinho para fechar vendas no 1 a 1.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Editor Showcase Feature Section */}
      <section id="editor" className="py-20 bg-gradient-to-b from-[#FFF5F8] to-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <span className="text-xs font-bold tracking-widest uppercase text-[#F8457C]">Sem Programação</span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#1F2937]">
                Um Editor Visual completo feito para você brilhar
              </h2>
              <p className="text-[#6B7280] text-sm leading-relaxed">
                Não fique preso a modelos rígidos. O editor visual da EasyStore oferece controle total sobre o design da sua loja:
              </p>

              <ul className="space-y-3">
                {[
                  'Clique direto no texto para editar títulos, frases e botões.',
                  'Troque imagens e banners com upload instantâneo.',
                  'Alterne paletas de cores, tipografia e formato dos botões com 1 clique.',
                  'Organize a ordem dos blocos: Destaques, Depoimentos, Categorias e FAQ.',
                  'Histórico com Desfazer, Refazer e Rascunho antes de publicar.',
                  'Modo de visualização fiel para Computador e Smartphone.',
                ].map((item, i) => (
                  <li key={i} className="flex items-start gap-3 text-sm text-[#1F2937]">
                    <div className="w-5 h-5 rounded-full bg-[#FCE7EF] text-[#F8457C] flex items-center justify-center shrink-0 mt-0.5">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    </div>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="pt-2">
                <button
                  onClick={onOpenRegister}
                  className="px-6 py-3.5 bg-[#F8457C] hover:bg-[#e0346a] text-white font-bold rounded-2xl shadow-md transition-all flex items-center gap-2 text-sm"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Experimentar o Editor Grátis</span>
                </button>
              </div>
            </div>

            <div className="bg-white rounded-3xl p-6 border border-[#FCE7EF] shadow-xl">
              <div className="flex items-center justify-between pb-4 border-b border-[#FCE7EF] mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-rose-400" />
                  <div className="w-3 h-3 rounded-full bg-amber-400" />
                  <div className="w-3 h-3 rounded-full bg-emerald-400" />
                  <span className="text-xs font-semibold text-[#6B7280] ml-2">Editor Visual EasyStore</span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-[#F8457C] font-bold bg-[#FFF5F8] px-3 py-1 rounded-full border border-[#FCE7EF]">
                  <Layers className="w-3.5 h-3.5" /> 7 Blocos Ativos
                </div>
              </div>

              <div className="space-y-3">
                <div className="p-3 bg-[#FFF5F8] rounded-xl border border-[#FCE7EF] flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#1F2937]">Faixa de Aviso Superior</span>
                  <span className="text-[#F8457C] font-bold">Editando</span>
                </div>
                <div className="p-3 bg-white rounded-xl border-2 border-[#F8457C] shadow-sm flex items-center justify-between text-xs">
                  <span className="font-bold text-[#1F2937]">Banner Principal (Hero)</span>
                  <span className="px-2 py-0.5 bg-[#F8457C] text-white rounded text-[10px] font-bold">Selecionado</span>
                </div>
                <div className="p-3 bg-[#F3F4F6] rounded-xl border border-transparent flex items-center justify-between text-xs text-[#6B7280]">
                  <span>Vantagens & Benefícios</span>
                  <span>Arrastável</span>
                </div>
                <div className="p-3 bg-[#F3F4F6] rounded-xl border border-transparent flex items-center justify-between text-xs text-[#6B7280]">
                  <span>Vitrine de Produtos Mais Desejados</span>
                  <span>Grade 4 cols</span>
                </div>
                <div className="p-3 bg-[#F3F4F6] rounded-xl border border-transparent flex items-center justify-between text-xs text-[#6B7280]">
                  <span>Depoimentos Reais de Clientes</span>
                  <span>Carrossel</span>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-[#FCE7EF] flex items-center justify-between text-xs">
                <span className="text-[#6B7280]">Visualização: Desktop / Mobile</span>
                <span className="text-emerald-600 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Salvo automaticamente
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Seção Demonstração: Conheça a EasyStore por dentro 💗 */}
      <section id="demonstracao" className="py-20 bg-white border-t border-[#FCE7EF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <span className="text-xs font-bold tracking-widest uppercase text-[#F8457C]">
              Demonstração Interativa
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#1F2937] mt-2 mb-4">
              Conheça a EasyStore por dentro 💗
            </h2>
            <p className="text-sm sm:text-base text-[#6B7280]">
              Veja como é simples organizar sua loja, acompanhar pedidos e visualizar suas vendas em um só lugar.
            </p>
          </div>

          {/* Seletor de Telas da Demonstração */}
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-4 mb-8">
            <button
              onClick={() => setDemoTab('admin')}
              className={`px-5 py-3 rounded-2xl font-bold text-xs sm:text-sm transition-all flex items-center gap-2 ${
                demoTab === 'admin'
                  ? 'bg-[#F8457C] text-white shadow-md shadow-[#F8457C]/25 scale-[1.02]'
                  : 'bg-[#FFF5F8] text-[#1F2937] hover:bg-[#FCE7EF] border border-[#FCE7EF]'
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Painel administrativo</span>
            </button>
            <button
              onClick={() => setDemoTab('pedidos')}
              className={`px-5 py-3 rounded-2xl font-bold text-xs sm:text-sm transition-all flex items-center gap-2 ${
                demoTab === 'pedidos'
                  ? 'bg-[#F8457C] text-white shadow-md shadow-[#F8457C]/25 scale-[1.02]'
                  : 'bg-[#FFF5F8] text-[#1F2937] hover:bg-[#FCE7EF] border border-[#FCE7EF]'
              }`}
            >
              <Package className="w-4 h-4" />
              <span>Pedidos</span>
            </button>
            <button
              onClick={() => setDemoTab('financeiro')}
              className={`px-5 py-3 rounded-2xl font-bold text-xs sm:text-sm transition-all flex items-center gap-2 ${
                demoTab === 'financeiro'
                  ? 'bg-[#F8457C] text-white shadow-md shadow-[#F8457C]/25 scale-[1.02]'
                  : 'bg-[#FFF5F8] text-[#1F2937] hover:bg-[#FCE7EF] border border-[#FCE7EF]'
              }`}
            >
              <DollarSign className="w-4 h-4" />
              <span>Financeiro</span>
            </button>
            <button
              onClick={() => setDemoTab('loja')}
              className={`px-5 py-3 rounded-2xl font-bold text-xs sm:text-sm transition-all flex items-center gap-2 ${
                demoTab === 'loja'
                  ? 'bg-[#F8457C] text-white shadow-md shadow-[#F8457C]/25 scale-[1.02]'
                  : 'bg-[#FFF5F8] text-[#1F2937] hover:bg-[#FCE7EF] border border-[#FCE7EF]'
              }`}
            >
              <Store className="w-4 h-4" />
              <span>Loja virtual</span>
            </button>
          </div>

          {/* Janela de Demonstração com Telas Reais */}
          <div className="max-w-5xl mx-auto bg-white rounded-3xl border border-[#FCE7EF] shadow-2xl overflow-hidden">
            {/* Top Bar da Janela */}
            <div className="px-5 py-3.5 bg-[#FFF5F8] border-b border-[#FCE7EF] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-rose-400" />
                <div className="w-3 h-3 rounded-full bg-amber-400" />
                <div className="w-3 h-3 rounded-full bg-emerald-400" />
                <span className="text-xs font-semibold text-[#6B7280] ml-3 hidden sm:inline">
                  {demoTab === 'admin' && 'EasyStore · Painel Administrativo do Lojista'}
                  {demoTab === 'pedidos' && 'EasyStore · Gestão de Pedidos em Tempo Real'}
                  {demoTab === 'financeiro' && 'EasyStore · Financeiro & Conexão Mercado Pago'}
                  {demoTab === 'loja' && 'EasyStore · Vitrine da Loja Virtual no Ar'}
                </span>
              </div>
              <div className="px-3 py-1 bg-white rounded-full border border-[#FCE7EF] text-[11px] font-mono text-[#6B7280]">
                {demoTab === 'admin' && 'easystore.com.br/painel'}
                {demoTab === 'pedidos' && 'easystore.com.br/painel/pedidos'}
                {demoTab === 'financeiro' && 'easystore.com.br/painel/financeiro'}
                {demoTab === 'loja' && 'sualoja.easystore.com.br'}
              </div>
            </div>

            {/* Conteúdo Real de cada Tela da EasyStore */}
            <div className="p-6 sm:p-8 bg-slate-50 min-h-[440px]">
              {demoTab === 'admin' && (
                <div className="space-y-6">
                  {/* Banner do Painel do Lojista */}
                  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <span className="text-xs font-bold text-[#F8457C] uppercase tracking-wider">Painel Administrativo</span>
                      <h3 className="text-lg font-extrabold text-slate-800">Visão Geral da sua Loja ✨</h3>
                      <p className="text-xs text-slate-500">Acompanhe métricas, estoque e pedidos em tempo real</p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> Loja Ativa no Ar
                    </span>
                  </div>

                  {/* Métricas Principais */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                      <p className="text-xs text-slate-500 font-semibold">Faturamento Total</p>
                      <p className="text-xl font-black text-slate-900 mt-1">R$ 3.840,00</p>
                      <span className="text-[10px] text-emerald-600 font-bold">+18% este mês</span>
                    </div>
                    <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                      <p className="text-xs text-slate-500 font-semibold">Pedidos Concluídos</p>
                      <p className="text-xl font-black text-slate-900 mt-1">48</p>
                      <span className="text-[10px] text-emerald-600 font-bold">100% entregues</span>
                    </div>
                    <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                      <p className="text-xs text-slate-500 font-semibold">Ticket Médio</p>
                      <p className="text-xl font-black text-slate-900 mt-1">R$ 80,00</p>
                      <span className="text-[10px] text-slate-400">Por compra</span>
                    </div>
                    <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                      <p className="text-xs text-slate-500 font-semibold">Produtos Ativos</p>
                      <p className="text-xl font-black text-slate-900 mt-1">12 itens</p>
                      <span className="text-[10px] text-[#F8457C] font-bold">Estoque monitorado</span>
                    </div>
                  </div>

                  {/* Atalhos Rápidos */}
                  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">Módulos do Sistema</h4>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-bold text-slate-700">
                      <div className="p-3 bg-[#FFF5F8] border border-[#FCE7EF] rounded-xl flex items-center gap-2 text-[#F8457C]">
                        <ShoppingBag className="w-4 h-4" /> Gestão de Produtos
                      </div>
                      <div className="p-3 bg-slate-100 rounded-xl flex items-center gap-2">
                        <Palette className="w-4 h-4 text-purple-600" /> Editor Visual
                      </div>
                      <div className="p-3 bg-slate-100 rounded-xl flex items-center gap-2">
                        <Package className="w-4 h-4 text-blue-600" /> Painel de Pedidos
                      </div>
                      <div className="p-3 bg-slate-100 rounded-xl flex items-center gap-2">
                        <DollarSign className="w-4 h-4 text-emerald-600" /> Mercado Pago
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {demoTab === 'pedidos' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-extrabold text-base text-slate-900">Gestão de Pedidos em Tempo Real</h4>
                      <p className="text-xs text-slate-500">Notificações automáticas de pagamento e envio</p>
                    </div>
                    <span className="text-xs font-bold text-slate-600 bg-white px-3 py-1.5 rounded-xl border border-slate-200">
                      Atualizado agora
                    </span>
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs divide-y divide-slate-100 text-xs">
                    <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900">Pedido #1042</span>
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-bold text-[10px]">
                            Pago via Pix
                          </span>
                        </div>
                        <p className="text-slate-600 font-medium">Beatriz Lima · 2x Vela Aromática de Lavanda Francesa</p>
                        <p className="text-slate-400 text-[10px]">Entrega via SEDEX · Frete calculado R$ 18,50</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-extrabold text-slate-900 text-sm">R$ 98,00</p>
                        <span className="text-[10px] text-emerald-600 font-bold">Aprovado instantaneamente</span>
                      </div>
                    </div>

                    <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900">Pedido #1041</span>
                          <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 font-bold text-[10px]">
                            Preparando Envio
                          </span>
                        </div>
                        <p className="text-slate-600 font-medium">Camila Duarte · 1x Aromatizador de Ambiente Alecrim</p>
                        <p className="text-slate-400 text-[10px]">Entrega Expressa Motoboy</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-extrabold text-slate-900 text-sm">R$ 68,00</p>
                        <span className="text-[10px] text-blue-600 font-bold">Etiqueta gerada</span>
                      </div>
                    </div>

                    <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900">Pedido #1040</span>
                          <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 font-bold text-[10px]">
                            Em Trânsito
                          </span>
                        </div>
                        <p className="text-slate-600 font-medium">Juliana Prado · 1x Banho de Ervas Relaxante</p>
                        <p className="text-slate-400 text-[10px]">PAC Correios · Código: BR847291039BR</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-extrabold text-slate-900 text-sm">R$ 44,90</p>
                        <span className="text-[10px] text-purple-600 font-bold">Rastreio enviado ao cliente</span>
                      </div>
                    </div>

                    <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900">Pedido #1039</span>
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold text-[10px]">
                            Concluído
                          </span>
                        </div>
                        <p className="text-slate-600 font-medium">Larissa Santos · 1x Kit Bem-Estar Completo</p>
                        <p className="text-slate-400 text-[10px]">Retirada no Local</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-extrabold text-slate-900 text-sm">R$ 152,00</p>
                        <span className="text-[10px] text-emerald-600 font-bold">Entregue com sucesso</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {demoTab === 'financeiro' && (
                <div className="space-y-6">
                  {/* Conexão Mercado Pago */}
                  <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-600">
                        <CreditCard className="w-6 h-6" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-slate-900">Mercado Pago Integrado</h4>
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                            Conectado
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Recebimentos com Pix instantâneo, Cartão de Crédito e Boleto direto na sua conta.
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200">
                      0% de comissão da plataforma
                    </span>
                  </div>

                  {/* Métricas Financeiras */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                      <p className="text-xs text-slate-500 font-medium">Saldo Disponível para Saque</p>
                      <p className="text-2xl font-black text-emerald-600 mt-1">R$ 1.890,50</p>
                      <p className="text-[10px] text-slate-400 mt-1">Transferência Pix instantânea</p>
                    </div>
                    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                      <p className="text-xs text-slate-500 font-medium">A Liberar (Cartão / Boleto)</p>
                      <p className="text-2xl font-black text-slate-900 mt-1">R$ 949,50</p>
                      <p className="text-[10px] text-slate-400 mt-1">Liberação automática em D+14</p>
                    </div>
                    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                      <p className="text-xs text-slate-500 font-medium">Mensalidade EasyStore</p>
                      <p className="text-2xl font-black text-[#F8457C] mt-1">R$ 0,00</p>
                      <p className="text-[10px] text-emerald-600 font-bold mt-1">Sem mensalidade cobrada</p>
                    </div>
                  </div>

                  {/* Segurança e Repasse */}
                  <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-2xl flex items-center gap-3 text-xs text-emerald-800">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    <span>
                      Seu faturamento cai direto na sua conta do Mercado Pago com total transparência e proteção antifraude.
                    </span>
                  </div>
                </div>
              )}

              {demoTab === 'loja' && (
                <div className="space-y-5">
                  {/* Mini Loja Virtual Header */}
                  <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-xl bg-[#F8457C] text-white flex items-center justify-center font-bold text-xs">
                        🌸
                      </div>
                      <div>
                        <p className="font-extrabold text-sm text-slate-900">Boutique & Bem-Estar</p>
                        <p className="text-[10px] text-slate-400">Loja Virtual Personalizada</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold text-[#F8457C] bg-[#FFF5F8] px-3 py-1 rounded-full border border-[#FCE7EF]">
                        Carrinho (2 itens)
                      </span>
                    </div>
                  </div>

                  {/* Banner da Loja Virtual */}
                  <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-xs relative">
                    <img
                      src="/src/assets/images/boutique_hero_banner_1792254806613.jpg"
                      alt="Vitrine da Loja Virtual"
                      className="w-full h-36 sm:h-44 object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-black/40 via-transparent to-transparent flex items-center px-6">
                      <div className="text-white space-y-1">
                        <span className="px-2 py-0.5 rounded bg-[#F8457C] text-[10px] font-bold">Coleção Exclusiva</span>
                        <h4 className="text-base sm:text-xl font-extrabold">Produtos que encantam ♡</h4>
                        <p className="text-xs text-white/90">Frete prático para seus clientes</p>
                      </div>
                    </div>
                  </div>

                  {/* Vitrine de Produtos Reais da Loja */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-3">
                      <img
                        src="/src/assets/images/product_vela_lavanda_1792252259373.jpg"
                        alt="Vela Lavanda"
                        className="w-14 h-14 rounded-xl object-cover"
                      />
                      <div className="space-y-0.5">
                        <p className="font-bold text-xs text-slate-800 line-clamp-1">Vela Lavanda Francesa</p>
                        <p className="text-xs font-black text-[#F8457C]">R$ 49,00</p>
                        <span className="text-[10px] text-slate-400 block">Em estoque</span>
                      </div>
                    </div>

                    <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-3">
                      <img
                        src="/src/assets/images/product_aromatizador_1792252259812.jpg"
                        alt="Aromatizador Alecrim"
                        className="w-14 h-14 rounded-xl object-cover"
                      />
                      <div className="space-y-0.5">
                        <p className="font-bold text-xs text-slate-800 line-clamp-1">Aromatizador Alecrim</p>
                        <p className="text-xs font-black text-[#F8457C]">R$ 68,00</p>
                        <span className="text-[10px] text-slate-400 block">Em estoque</span>
                      </div>
                    </div>

                    <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-3">
                      <img
                        src="/src/assets/images/product_banho_ervas_1792252261288.jpg"
                        alt="Banho Ervas"
                        className="w-14 h-14 rounded-xl object-cover"
                      />
                      <div className="space-y-0.5">
                        <p className="font-bold text-xs text-slate-800 line-clamp-1">Banho de Ervas Natural</p>
                        <p className="text-xs font-black text-[#F8457C]">R$ 34,90</p>
                        <span className="text-[10px] text-slate-400 block">Em estoque</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Botão e Preço da Demonstração */}
          <div className="mt-10 text-center space-y-3">
            <button
              onClick={onOpenRegister}
              className="px-8 py-4 bg-[#F8457C] hover:bg-[#e0346a] text-white font-extrabold rounded-2xl shadow-xl shadow-[#F8457C]/30 hover:scale-[1.02] active:scale-[0.98] transition-all text-base inline-flex items-center gap-2"
            >
              <Sparkles className="w-5 h-5" />
              <span>QUERO MINHA LOJA AGORA</span>
            </button>
            <p className="text-xs sm:text-sm font-bold text-[#6B7280]">
              R$ 47,00 • Pagamento único • Sem mensalidade da EasyStore
            </p>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="py-20 bg-white border-t border-[#FCE7EF]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <span className="text-xs font-bold tracking-widest uppercase text-[#F8457C]">Tire suas Dúvidas</span>
            <h2 className="text-3xl font-extrabold text-[#1F2937] mt-2 mb-4">
              Perguntas Frequentes
            </h2>
            <p className="text-sm text-[#6B7280]">
              Tudo o que você precisa saber sobre como funciona a EasyStore.
            </p>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, idx) => (
              <div
                key={idx}
                className="bg-[#FFF5F8] border border-[#FCE7EF] rounded-2xl overflow-hidden transition-all"
              >
                <button
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 font-bold text-sm text-[#1F2937] hover:text-[#F8457C]"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#F8457C] transition-transform ${openFaq === idx ? 'rotate-180' : ''}`}
                  />
                </button>
                {openFaq === idx && (
                  <div className="px-6 pb-5 pt-1 text-xs text-[#6B7280] leading-relaxed border-t border-[#FCE7EF]/60">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final Call to Action Banner */}
      <section className="py-20 bg-gradient-to-r from-[#FCE7EF] via-[#FFF5F8] to-[#FCE7EF] text-center border-t border-[#FCE7EF]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="w-16 h-16 rounded-3xl bg-[#F8457C] text-white flex items-center justify-center mx-auto mb-6 shadow-lg shadow-[#F8457C]/30">
            <Heart className="w-8 h-8 fill-current" />
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#1F2937] mb-4">
            Pronto(a) para abrir sua loja dos sonhos? ♡
          </h2>
          <p className="text-sm sm:text-base text-[#6B7280] max-w-xl mx-auto mb-8">
            Junte-se aos lojistas que estão transformando suas ideias e marcas artesanais em lojas virtuais de sucesso.
          </p>
          <button
            onClick={onOpenRegister}
            className="px-8 py-4 bg-[#F8457C] hover:bg-[#e0346a] text-white font-bold rounded-2xl shadow-xl shadow-[#F8457C]/30 hover:scale-[1.02] active:scale-[0.98] transition-all text-base inline-flex items-center gap-2"
          >
            <Sparkles className="w-5 h-5" />
            <span>Criar Minha Loja Virtual Grátis Agora</span>
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white border-t border-[#FCE7EF] py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#F8457C] text-white flex items-center justify-center">
                <Heart className="w-4 h-4 fill-current" />
              </div>
              <span className="text-xl font-bold text-[#1F2937]">
                Easy<span className="text-[#F8457C]">Store</span>
              </span>
              <span className="text-xs text-[#6B7280] ml-2">
                · Sua plataforma de e-commerce gratuita
              </span>
            </div>

            <div className="flex items-center gap-6 text-xs text-[#6B7280]">
              <a href="#como-funciona" className="hover:text-[#F8457C]">
                Como Funciona
              </a>
              <button onClick={onOpenLogin} className="hover:text-[#F8457C]">
                Acesso Lojista
              </button>
              <button onClick={onOpenRegister} className="hover:text-[#F8457C]">
                Criar Loja Grátis
              </button>
            </div>
          </div>
          <div className="mt-8 pt-8 border-t border-[#F3F4F6] text-center text-xs text-[#9CA3AF]">
            EasyStore © {new Date().getFullYear()} — Feito com carinho para impulsionar empreendedores e marcas independentes.
          </div>
        </div>
      </footer>
    </div>
  );
};

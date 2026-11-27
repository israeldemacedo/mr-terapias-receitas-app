# MR Terapias

Aplicativo PWA instalável para cadastro, organização, cálculo proporcional de rendimentos, exportação em PDF e consulta offline de receitas da **MR Terapias**.

## Como executar localmente

1. Instale as dependências:
   ```bash
   npm install
   ```
2. Inicie o servidor de desenvolvimento:
   ```bash
   npm run dev
   ```
3. Gere a versão final para produção:
   ```bash
   npm run build
   ```

## Como publicar gratuitamente no GitHub Pages

1. Crie um repositório gratuito no [GitHub](https://github.com).
2. Envie todos os arquivos deste projeto para a branch `main` (incluindo `.github/workflows/deploy.yml`).
3. No repositório do GitHub, acesse **Settings → Pages**.
4. Em **Build and deployment → Source**, selecione **GitHub Actions**.
5. A publicação iniciará automaticamente e gerará o link público gratuito.
6. Abra o link no celular (Android ou iPhone) e toque em **Instalar app** ou **Adicionar à Tela de Início**.

## Como configurar o Firebase gratuito (opcional para sincronização na nuvem)

O aplicativo funciona normalmente sem Firebase, salvando tudo em **IndexedDB** no aparelho. Quando quiser sincronizar entre celulares:

1. Crie um projeto gratuito (plano Spark) em [console.firebase.google.com](https://console.firebase.google.com).
2. Em **Authentication → Sign-in method**, ative **Google**.
3. Em **Authentication → Settings → Domínios autorizados**, adicione o domínio do seu GitHub Pages (ex.: `seu-usuario.github.io`).
4. Em **Firestore Database**, crie o banco de dados em modo produção e aplique as regras de segurança por usuário (`users/{userId}/recipes/{recipeId}` e `users/{userId}/categories/{categoryId}` com `request.auth != null && request.auth.uid == userId`).
5. No aplicativo, abra a aba **Backup e App**, cole a configuração Web do Firebase em **Configurar Firebase** e entre com sua conta Google.

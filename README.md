# DIGITAL TOOLS Mobile (React Native + Expo)

Aplicação mobile Android e iOS da plataforma **DIGITAL TOOLS**, ligada diretamente ao mesmo backend REST (`worker/`) e ao mesmo banco SQLite / Cloudflare D1 da versão Web.

- **Sem banco de dados paralelo**: todos os dados vêm da API REST existente.
- **Sem utilizadores separados**: os clientes entram com a mesma conta criada pelo administrador no painel Web.
- **Sem cadastro público nem pagamentos online**.
- **Moeda**: Kwanza (`Kz` / `AOA`) · **Fuso horário**: `Africa/Luanda` · **Idioma**: Português (Angola).

---

## Estrutura da pasta `mobile/`

```
mobile/
├── app/
│   ├── _layout.tsx            # Providers, guarda de autenticação e proteção offline
│   ├── index.tsx              # Redirecionamento inicial (/login ou /(tabs))
│   ├── login.tsx              # Ecrã de login (email/usuário + senha)
│   ├── (tabs)/
│   │   ├── _layout.tsx        # Barra inferior: Início, Ferramentas, Assinaturas, Perfil
│   │   ├── index.tsx          # Dashboard do cliente
│   │   ├── tools.tsx          # Catálogo (Profissionais / Pessoais) + pesquisa + favoritos
│   │   ├── subscriptions.tsx  # Minhas assinaturas, validades e solicitar renovação
│   │   └── profile.tsx        # Perfil do cliente e menu da conta
│   ├── tools/[slug].tsx       # Validação em tempo real no servidor + renderização da ferramenta
│   ├── change-password.tsx    # Alteração de senha
│   ├── sessions.tsx           # Sessões ativas (Web e Mobile)
│   ├── payments.tsx           # Histórico de pagamentos próprios
│   ├── settings.tsx           # Tema (sistema / claro / escuro) e informações da app
│   └── support.tsx            # Contactos reais configurados do administrador
├── components/
│   ├── tools/                 # 4 ferramentas adaptadas (Produção, Turnos, Finanças, Documentos)
│   ├── AccessBadge.tsx
│   ├── AccessBlockedCard.tsx
│   ├── OfflineScreen.tsx
│   ├── ToolIcon.tsx
│   └── ui.tsx
├── contexts/                  # ThemeContext, AuthContext, NetworkContext
├── hooks/                     # useFavorites
├── services/                  # api.ts, auth.ts, tools.ts, finance.ts, support.ts, documents.ts, storage.ts
├── types/                     # Re-exportação de @shared/types
├── utils/                     # Tema claro/escuro (#2563EB, #1E40AF, #16A34A, #DC2626, #F8FAFC, #0F172A)
├── assets/                    # icon.png, adaptive-icon.png, splash-icon.png, favicon.png
├── app.json
├── eas.json
├── metro.config.js
├── babel.config.js
├── package.json
└── tsconfig.json
```

Os tipos TypeScript, esquemas Zod e funções puras (Kwanza, datas de Luanda, modelos de documentos, cálculos) são partilhados a partir de `../shared/`.

---

## 1. Instalar dependências

No diretório `mobile/`:

```bash
cd mobile
npm install
npx expo install --check
```

> Se preferir garantir versões exatas compatíveis com o seu SDK local do Expo, execute `npx expo install` para alinhar pacotes nativos.

---

## 2. Configurar a URL da API

Copie o ficheiro de exemplo:

```bash
cp .env.example .env
```

Edite `mobile/.env` e defina `EXPO_PUBLIC_API_URL` (sem barra no final):

- **Produção (Cloudflare Workers HTTPS):**
  ```env
  EXPO_PUBLIC_API_URL=https://digital-tools.<seu-subdominio>.workers.dev
  ```
- **Emulador Android (AVD) com backend local na porta 3000:**
  ```env
  EXPO_PUBLIC_API_URL=http://10.0.2.2:3000
  ```
- **Telemóvel físico na mesma rede Wi-Fi:**
  Descubra o IP local do computador (ex.: `ipconfig` no Windows ou `ifconfig` no macOS/Linux) e use:
  ```env
  EXPO_PUBLIC_API_URL=http://192.168.1.XX:3000
  ```
- **NÃO utilize `http://localhost:3000` num telemóvel físico**, pois `localhost` aponta para o próprio telemóvel.
- **APK em telemóvel físico/rede móvel:** use sempre a URL pública HTTPS da API; endereços de emulador (`10.0.2.2`) ou IP privado (`192.168.x.x`) não são acessíveis fora da rede local.

---

## 3. Iniciar o Expo

Certifique-se de que o backend está em execução (na raiz do projeto: `npm run dev`), depois inicie o Expo dentro de `mobile/`:

```bash
npm start
```

As alterações do gerador são carregadas pelo bundle JavaScript do Expo Go; não é necessário gerar um APK para as testar. Se a app continuar a apresentar uma versão antiga, pare o servidor Expo, confirme que está na pasta `mobile/` e reinicie limpando a cache:

```bash
npx expo start --clear
```

Depois, volte a abrir o QR Code no Expo Go ou use **Reload** no menu de desenvolvimento.

---

## 4. Testar no Android

- **Com emulador Android**: prima `a` no terminal do Expo.
- **Com telemóvel físico (Expo Go)**: instale o **Expo Go** na Play Store, ligue o telemóvel à mesma rede Wi-Fi do computador e leia o código QR exibido no terminal.
- **Verificação TypeScript**:
  ```bash
  npm run typecheck
  ```

---

## 5. Gerar APK de testes (Android)

O ficheiro `eas.json` já possui o perfil `preview` configurado com `"buildType": "apk"`.

1. Instale a CLI da Expo EAS e inicie sessão:
   ```bash
   npm install -g eas-cli
   eas login
   ```
2. No projeto EAS, configure `EXPO_PUBLIC_API_URL` como variável pública com a URL HTTPS real do Worker, nos ambientes **preview** e **production**. O URL é incluído no bundle do app e não deve conter credenciais.
3. Gere o APK instalável:
   ```bash
   npm run build:apk
   ```
   *(equivale a `eas build --platform android --profile preview`)*
4. Ao terminar, a EAS fornecerá um link e código QR para descarregar o `.apk`.

---

## 6. Instalar no celular

1. Abra o link gerado pela EAS no navegador do Android e descarregue o ficheiro `.apk`.
2. Autorize a instalação de aplicações a partir do navegador (quando solicitado pelo Android).
3. Instale e abra **DIGITAL TOOLS**.

---

## 7. Testar autenticação

1. Crie um cliente no **Painel Web Administrativo** (ou utilize uma conta existente).
2. Teste no aplicativo:
   - Login incorreto → mensagem de erro real do servidor (`401`).
   - Login correto → token guardado no **Expo SecureStore** e redirecionamento para o Dashboard.
   - Bloqueio do cliente no painel Web → a sessão mobile é invalidada automaticamente na próxima chamada.
   - Alteração de senha em **Perfil → Alterar senha** → encerra outras sessões Web/Mobile.
   - **Perfil → Sessões ativas** → lista dispositivos conectados e permite revogar sessões.
   - **Terminar sessão** → apaga a sessão no servidor e limpa o SecureStore.

---

## 8. Testar ferramentas

1. No painel Web, conceda, expire ou revogue permissões para o cliente de teste.
2. No app mobile, abra a aba **Ferramentas**:
   - **Calculadora de Produção** (`POST /api/tools/calculadora-producao/calculate`) com contador de garrafas, histórico privado sincronizado entre Web e Mobile, cópia para a área de transferência e partilha nativa de cada registo.
   - **Calculadora de Turnos** (`POST /api/tools/calculadora-turnos/calculate`) com ciclos, calendário, alterações e ocorrências persistidos por utilizador e sincronizados entre Web e Mobile.
   - **Gestor Financeiro Pessoal** (`GET/POST/DELETE /api/finance` — dados partilhados com a Web)
   - **Gerador de Documentos** (os mesmos 52 modelos pesquisáveis da Web, campos específicos por tipo de documento, pré-visualização, validação prévia no servidor e geração/partilha de PDF nativo via `expo-print` + `expo-sharing`)
3. Confirme que ferramentas **expiradas**, **revogadas** ou **sem permissão** ficam bloqueadas com ecrã informativo e botão **Solicitar renovação**.

> A persistência das duas ferramentas usa `GET/PUT /api/tools/:slug/user-data` e a migração `0002_tool_user_data.sql`. Antes de publicar a API, aplique as migrações locais ou remotas com `npm run cf:migrate:local` ou `npm run cf:migrate:remote`.

---

## Configuração dos contactos de suporte (opcional)

O ecrã **Suporte e renovação** (`GET /api/support-info`) lê os contactos reais configurados no servidor. Pode defini-los na tabela `settings` do SQLite/D1 ou por variáveis de ambiente no backend/Cloudflare:

- `SUPPORT_EMAIL` (ou chave `support_email`)
- `SUPPORT_PHONE` (ou chave `support_phone`)
- `SUPPORT_WHATSAPP` (ou chave `support_whatsapp`)
- `SUPPORT_HOURS` (ou chave `support_hours`)

Enquanto não estiverem configurados, o app exibe um estado vazio honesto orientando o cliente a contactar presencialmente o administrador.

---

## Builds de produção (Android e iOS)

Para publicar na Google Play Store ou Apple App Store:

1. Atualize `version`, `android.versionCode` e `ios.buildNumber` em `mobile/app.json`.
2. Configure `EXPO_PUBLIC_API_URL` no perfil `production` de `mobile/eas.json` (sempre HTTPS).
3. Execute:
   ```bash
   eas build --platform android --profile production
   eas build --platform ios --profile production
   ```
   *(Requer contas de programador Google Play / Apple Developer.)*

---

## Segurança garantida

- Tokens de sessão guardados apenas em **Expo SecureStore** (Keystore Android / Keychain iOS).
- Nenhuma senha guardada em texto simples.
- Nenhum segredo administrativo ou credencial SQLite/D1 dentro do aplicativo.
- Verificação real de permissões no servidor ao abrir cada ferramenta e antes de cada operação protegida.
- Modo offline informativo que **não permite** contornar autorizações usando cache local.
- Escaping HTML seguro no gerador de PDF mobile (`escapeHtml`).

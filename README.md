# Marca Aí! ⚽📱

Plataforma comunitária moderna de marcação e descoberta de partidas em quadras públicas esportivas no Distrito Federal (Asa Norte, Asa Sul, Parque da Cidade e regiões).

Disponível como **Web App (Vercel)**, **PWA Instalável** e **App Nativo Android (Capacitor / APK)**.

---

## 🚀 Como Executar o Projeto

### 1. Web Local (Python SQLite)
```bash
python server.py
# Acesse no navegador: http://localhost:8000
```

### 2. Produção Web / Vercel
O projeto está configurado para deploy automático na Vercel:
- **URL de Produção:** [https://marca-ai-kappa.vercel.app](https://marca-ai-kappa.vercel.app)
- Arquitetura Serverless com fallback em SQLite e LocalStorage.

---

## 📱 App Nativo Android (Capacitor)

O projeto possui a plataforma Android totalmente gerada e sincronizada na pasta `android/`.

### Requisitos:
- Node.js 22+ e npm (o GitHub Actions usa Node.js 24)
- Java JDK 17 ou 21
- Android Studio ou Android SDK command-line tools

### Sincronizar alterações da Web com o Android:
Sempre que fizer alterações no código web (`public/`):
```bash
npm run cap:sync
```

### Gerar o APK pelo Terminal (Gradle):
```bash
cd android
./gradlew.bat assembleDebug
```
O arquivo APK compilado será gerado em:
`android/app/build/outputs/apk/debug/app-debug.apk`

### Abrir no Android Studio:
```bash
npx cap open android
```
No Android Studio:
1. Conecte o seu celular via USB (com Depuração USB ativada) ou inicie um Emulador Android.
2. Clique no botão verde de **Run (Play)** no topo.
3. Para gerar o instalador APK: Menu **Build > Build Bundle(s) / APK(s) > Build APK(s)**.

---

## 🤖 Compilação Android e assinatura

O GitHub Actions usa Node.js 24 e Java 21. Na branch de teste `dot/marca-ai-android-quadras`, o push ou a execução manual compila um APK de depuração e um AAB **não assinado**, sem publicar na Play Store. O APK serve para instalar e testar; o AAB não assinado serve para validar a compilação.

Para montar o AAB de publicação, mantenha a chave de upload fora do Git e defina no ambiente local `MARCA_AI_KEYSTORE_PATH`, `KEYSTORE_PASSWORD`, `KEY_ALIAS` e `KEY_PASSWORD` antes de rodar `.\gradlew.bat bundleRelease` na pasta `android` (no Linux/macOS, `./gradlew bundleRelease`). Se uma senha anterior do repositório foi usada de verdade, trate-a como exposta. Se a chave de upload já estiver cadastrada na Play Console e precisar ser trocada, siga o procedimento de redefinição de chave de upload da loja.

---

## 🎨 Identidade Visual e Recursos
- **Cores:** Fundo dark elegante (`#090d16`), cartões em ardósia escura (`#0f172a`), com destaques e botões em vermelho esportivo vibrante (`#dc2626` / `#e11d48`).
- **Autenticação Descomplicada:** Login e Cadastro com apenas 3 campos essenciais (Nome/Apelido, E-mail e Senha).
- **Mapa Leaflet / OpenStreetMap:** Totalmente calibrado para Brasília com geolocalização em tempo real e dezenas de quadras mapeadas na Asa Norte, Asa Sul e Parque da Cidade.
- **PWA Ready:** Suporte a instalação direta na tela de início com `manifest.json`, `service-worker.js` e ícones de alta resolução.


## Quadras públicas em outras regiões

A seleção adicional reúne 36 quadras poliesportivas em 12 regiões do DF, com coordenadas em WGS 84 obtidas no [catálogo de mobiliário esportivo do IPEDF](https://catalogo.ipe.df.gov.br/layers/geonode_data:geonode:mobiliario_esporte_lazer/metadata_detail). Cada identificador `df-ipedf-N` corresponde ao `fid` na base. O cadastro é histórico e não comprova acesso, horários, iluminação, modalidade ou estado atual; o mapa informa essa limitação. O navegador não consulta o IPEDF em tempo real.

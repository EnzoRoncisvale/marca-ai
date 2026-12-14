# Marca Aí! · revisão local de 14/12/2026

## Entrega para teste

Branch work/finalizacao, base fca9406, código e testes e410171. Cópia sem hardlinks em marca-ai, ao lado de outputs. O remoto origin é o checkout local. Nenhum push, publicação, instalação em aparelho ou alteração de serviço externo.

| APK debug 1.0.1, código 2 | SHA-256 |
|---|---|
| Original Quadras | 65BE64D3609EA21296810778A8C4275509E8D440D4663CDFD975C4819BCBE0B5 |
| Verde e410171 | 6C8C31FEF70C990D6D8EC1F33ACF9F038629E084C9C43968591E3028811A13CC |

Ambos passaram no apksigner e têm o mesmo certificado de teste e pacote com.marcaai.app.visual.verde. Instalar o novo sobre o verde pode substituir a versão aberta. O pacote de produção com.marcaai.app fica separado. Conferidos o arquivo ZIP, a entrada /explorar.html e sete arquivos de cada APK contra seu commit, incluindo Leaflet e o M verde.

## Verificação reproduzível

Com Node 24, Java 21, Android SDK 36, Python 3.12, Playwright e CHROMIUM_PATH apontando ao Chrome, executar na raiz da cópia.

1. npm ci e npx cap sync android
2. python tests/visual-android-smoke.py
3. python tests/mapa-df-smoke.py
4. python tests/contrato-encontro.py
5. Na pasta android, executar gradlew.bat :app:assembleDebug e verificar o APK com apksigner verify.

Os dois testes originais passaram na base em Chrome. Na revisão, passaram os três testes. O visual usa os arquivos sincronizados e preferência escura em 320 × 568. A regressão do mapa usa 390 × 844. As requisições externas foram bloqueadas nos testes. Nenhuma partida enviada.

- Explorar, filtro, conversa simulada e Meu Ritmo. Mapa com aviso quando as imagens falham. Busca vazia, ceilandia com três resultados, QNO 5/7, endereço, modalidade sem seleção presumida, iluminação desconhecida, Cancelar, Enter, Escape e retorno explícito.
- 64 pontos, dos quais 62 fora da categoria institucional e dois centros. Cief sem ação pública. Limpar funciona também com filtro sem texto. Sem chamadas à API no fluxo visual. A renderização de imagens online não foi validada.
- O contrato em memória verifica duas pessoas no mesmo encontro, leitura da conversa ao reabrir no mesmo processo, recusa de terceiros e de ex-participantes. Não testa identidade, banco ou persistência entre sessões.

**Pendente no Android 16.** Apenas emulator-5576 disponível, com a versão verde anterior aberta. Não instalar sobre ela durante esta revisão. Em futuro ambiente isolado, repetir o percurso com teclado virtual, dispensar teclado, testar Voltar por gesto e botão no formulário, busca, ficha e mapa. Confirmar que não há ciclo de navegação nem envio. O tratamento nativo foi compilado e limitado ao pacote verde. Escape no Chrome verifica a parte web.

## Decisões de produto

Rede local de esportes, primeiro no celular. Explorar e mapa convivem. Preservar o desenho original do M e o verde, Leaflet com OSM e Esri. Sem Google Maps. Feed, conversa e Meu Ritmo usam dados de demonstração. O formulário do mapa apenas simula. O mapa não consulta partidas nem restaura registros antigos no servidor.

1. O encontro livre reúne interessados por quadra, esporte, dia e período. Uma pessoa pode começar, duas ou três já podem jogar. Sem mínimo, time pronto, reserva, confirmação rígida ou hora exata. Domingo na Quadra é um destaque opcional em uma agenda aberta a qualquer dia.
2. Oferecer futebol, futsal, vôlei, basquete e outras modalidades quando houver evidência. Registrar fonte, data, identificador, posição e acesso. Separar piso, cobertura, iluminação, postes, rede instalada e cestas. Dado ausente fica como não informado. Distinguir praça, reserva institucional, aula por matrícula e acesso incerto. Prever correções de usuários com revisão no painel.
3. Priorizar conversa privada por encontro para combinar horário, bola, portão e ponto público. Sem localização ao vivo ou promessa de segurança. Meu Ritmo privado por padrão, com dias e minutos, sem ranking obrigatório. Distância, sensores e calorias estimadas ficam para depois. Fila com prazo, dupla e sugestão de pelada seguem como ideias.

## Próxima etapa e bloqueios de lançamento

- [ ] Após autorização, definir o serviço de identidade e persistência. Supabase continua pausado. Auth, Postgres, políticas por linha e canais privados são uma opção em avaliação. SQLite efêmero na Vercel não garante histórico.
- [ ] Vincular participação única ao par encontro e conta autenticada. Mensagem pertence ao encontro, com autor derivado da sessão e data do servidor. Autorizar leitura, envio e assinatura somente para membros ativos. Revogar ao sair. Validar com duas sessões que trocam mensagens e reabrem o histórico após reiniciar, mais uma terceira sem acesso.
- [ ] Revisar api/index.py e server.py antes de expor dados reais. Restringir origens, validar identidade e autorização em cada operação, inclusive exclusão, e tratar conteúdo de usuários como texto. A API atual aceita dados de participante do cliente e permite origens amplas. Revisar cleartext, backups e dependências externas.
- [ ] Implementar denúncia, bloqueio, moderação, retenção, privacidade e exclusão efetiva de conta e dados. Limpar o perfil local só afeta o dispositivo.
- [ ] Validar versão, pacote, assinatura de release e AAB. Se houve uso de credencial antiga de assinatura, rotacioná-la antes do lançamento. Conferir exigências do teste fechado no console da conta e obter aprovação explícita do Enzo antes de publicar.
